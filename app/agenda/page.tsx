'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function AgendaPage() {
  const [agenda, setAgenda] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [usuarios, setUsuarios] = useState<any[]>([])
  const [data, setData] = useState('')
  const [horario, setHorario] = useState('')
  const [descricao, setDescricao] = useState('')
  const [lojaId, setLojaId] = useState('')
  const [userId, setUserId] = useState('')

  useEffect(() => {
    fetchAgenda()
    fetchLojas()
    fetchUsuarios()
  }, [])

  const fetchAgenda = async () => {
    const { data } = await supabase
      .from('agenda')
      .select('*, lojas(nome, endereco)')
      .order('data', { ascending: true })
    setAgenda(data || [])
  }

  const fetchLojas = async () => {
    const { data } = await supabase.from('lojas').select('id, nome, endereco').order('nome')
    setLojas(data || [])
  }

  const fetchUsuarios = async () => {
    const { data } = await supabase.from('pre_cadastro').select('*').eq('usado', true)
    setUsuarios(data || [])
  }

  const addAgenda = async (e: React.FormEvent) => {
    e.preventDefault()
    await supabase.from('agenda').insert({
      data,
      horario,
      descricao,
      loja_id: lojaId || null,
      user_id: userId || null
    })
    setData('')
    setHorario('')
    setDescricao('')
    setLojaId('')
    setUserId('')
    fetchAgenda()
  }

  const marcarFeito = async (id: string) => {
    await supabase.from('agenda').update({ status: 'concluido' }).eq('id', id)
    fetchAgenda()
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Agenda</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="p-4">
        <form onSubmit={addAgenda} className="bg-white rounded-2xl shadow-sm mb-4 p-4">
          <h2 className="font-semibold mb-4">Novo agendamento</h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="time"
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Descrição do serviço"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              required
            />
            <select
              value={lojaId}
              onChange={(e) => setLojaId(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Selecione a loja (opcional)</option>
              {lojas.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nome} - {l.endereco}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full mt-4 bg-orange-500 text-white py-3 rounded-xl font-medium">
            Agendar
          </button>
        </form>

        <div className="space-y-3">
          {agenda.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl shadow-sm p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-gray-500">
                    {new Date(item.data).toLocaleDateString('pt-BR')} {item.horario && `às ${item.horario}`}
                  </p>
                  <h3 className="font-semibold">{item.descricao}</h3>
                  {item.lojas && (
                    <p className="text-xs text-gray-400">{item.lojas.nome} - {item.lojas.endereco}</p>
                  )}
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  item.status === 'concluido' 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-orange-100 text-orange-600'
                }`}>
                  {item.status === 'concluido' ? 'Concluído' : 'Pendente'}
                </span>
              </div>
              {item.status !== 'concluido' && (
                <button
                  onClick={() => marcarFeito(item.id)}
                  className="mt-2 text-sm text-green-600"
                >
                  Marcar como feito
                </button>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
