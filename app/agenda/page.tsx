'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function AgendaPage() {
  const [agenda, setAgenda] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [funcionarios, setFuncionarios] = useState<any[]>([])
  const [data, setData] = useState('')
  const [horario, setHorario] = useState('')
  const [descricao, setDescricao] = useState('')
  const [lojaId, setLojaId] = useState('')
  const [responsavel, setResponsavel] = useState('')
  const [userRole, setUserRole] = useState('')
  const [userName, setUserName] = useState('')

  useEffect(() => {
    checkUser()
    fetchLojas()
    fetchFuncionarios()
  }, [])

  const checkUser = async () => {
    const { data } = await supabase.auth.getUser()
    if (data.user) {
      const role = data.user.user_metadata?.funcao || 'funcionario'
      const nome = data.user.user_metadata?.nome || ''
      setUserRole(role)
      setUserName(nome)
      fetchAgenda(role, nome)
    }
  }

  const fetchAgenda = async (role: string, nome: string) => {
    let query = supabase
      .from('agenda')
      .select('*, lojas(nome, endereco), ordens_servico(numero, status)')
      .order('data', { ascending: true })
    
    if (role !== 'ceo' && role !== 'gerente') {
      query = query.eq('responsavel', nome)
    }
    
    const { data } = await query
    setAgenda(data || [])
  }

  const fetchLojas = async () => {
    const { data } = await supabase.from('lojas').select('id, nome, endereco').order('nome')
    setLojas(data || [])
  }

  const fetchFuncionarios = async () => {
    const { data } = await supabase.from('pre_cadastro').select('*')
    setFuncionarios(data || [])
  }

  const addAgenda = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const numero = 'OS-' + Date.now().toString().slice(-6)
    
    const { data: osData } = await supabase.from('ordens_servico').insert({
      loja_id: lojaId || null,
      numero: numero,
      observacoes: descricao,
      itens: [{ descricao: descricao, local: '', fotos: [], feito: false }]
    }).select().single()

    await supabase.from('agenda').insert({
      data,
      horario,
      descricao,
      loja_id: lojaId || null,
      os_id: osData?.id,
      responsavel
    })

    setData('')
    setHorario('')
    setDescricao('')
    setLojaId('')
    setResponsavel('')
    fetchAgenda(userRole, userName)
  }

  const marcarFeito = async (id: string) => {
    await supabase.from('agenda').update({ status: 'concluido' }).eq('id', id)
    fetchAgenda(userRole, userName)
  }

  const isAdmin = userRole === 'ceo' || userRole === 'gerente'

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <div className="flex items-center gap-2">
            <img src="/logo2.png" alt="" className="h-8" />
            <h1 className="font-bold">Agenda</h1>
          </div>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="p-4 max-w-2xl mx-auto">
        {isAdmin && (
          <form onSubmit={addAgenda} className="bg-white rounded-2xl shadow-sm mb-6 p-5 border-l-4 border-orange-500">
            <h2 className="font-semibold mb-4 text-gray-800">Novo agendamento</h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Data</label>
                  <input
                    type="date"
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Horário</label>
                  <input
                    type="time"
                    value={horario}
                    onChange={(e) => setHorario(e.target.value)}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Descrição</label>
                <input
                  type="text"
                  placeholder="Descrição do serviço"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Loja</label>
                <select
                  value={lojaId}
                  onChange={(e) => setLojaId(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  required
                >
                  <option value="">Selecione a loja</option>
                  {lojas.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nome} - {l.endereco}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Funcionário</label>
                <select
                  value={responsavel}
                  onChange={(e) => setResponsavel(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  required
                >
                  <option value="">Selecione o funcionário</option>
                  {funcionarios.map((f) => (
                    <option key={f.id} value={f.nome}>
                      {f.nome} ({f.funcao})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="w-full mt-4 bg-orange-500 text-white py-3 rounded-xl font-medium hover:bg-orange-600 transition">
              Agendar
            </button>
          </form>
        )}

        <div className="space-y-3">
          {agenda.length === 0 && (
            <div className="text-center py-12">
              <div className="text-4xl mb-2">📅</div>
              <p className="text-gray-400">Nenhum agendamento</p>
            </div>
          )}
          {agenda.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl shadow-sm p-4 border-l-4 border-orange-500">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-sm text-orange-500 font-medium">
                    {new Date(item.data).toLocaleDateString('pt-BR')} {item.horario && `• ${item.horario}`}
                  </p>
                  <h3 className="font-semibold text-gray-800 mt-1">{item.descricao}</h3>
                  {item.lojas && (
                    <p className="text-xs text-gray-400 mt-1">📍 {item.lojas.nome}</p>
                  )}
                  {isAdmin && item.responsavel && (
                    <p className="text-xs text-gray-500 mt-1">👤 {item.responsavel}</p>
                  )}
                  {item.ordens_servico && (
                    <a 
                      href={`/ordens?os=${item.os_id}`}
                      className="text-xs text-orange-500 mt-2 inline-block"
                    >
                      Ver OS: {item.ordens_servico.numero} →
                    </a>
                  )}
                </div>
                <span className={`text-xs px-3 py-1 rounded-full ${
                  item.status === 'concluido' 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-orange-100 text-orange-600'
                }`}>
                  {item.status === 'concluido' ? '✓ Feito' : 'Pendente'}
                </span>
              </div>
              {item.status !== 'concluido' && (
                <button
                  onClick={() => marcarFeito(item.id)}
                  className="mt-3 text-sm text-green-600 font-medium"
                >
                  ✓ Marcar como feito
                </button>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
