'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function AcompanhamentoPage() {
  const [funcionarios, setFuncionarios] = useState<any[]>([])
  const [selecionado, setSelecionado] = useState<any | null>(null)
  const [agenda, setAgenda] = useState<any[]>([])
  const [ordens, setOrdens] = useState<any[]>([])

  useEffect(() => {
    fetchFuncionarios()
  }, [])

  const fetchFuncionarios = async () => {
    const { data } = await supabase.from('pre_cadastro').select('*').eq('usado', true)
    setFuncionarios(data || [])
  }

  const selecionarFuncionario = async (func: any) => {
    setSelecionado(func)
    
    const { data: agendaData } = await supabase
      .from('agenda')
      .select('*, lojas(nome, endereco)')
      .eq('responsavel', func.nome)
      .order('data', { ascending: false })
    setAgenda(agendaData || [])

    const { data: ordensData } = await supabase
      .from('ordens_servico')
      .select('*, lojas(nome)')
      .order('created_at', { ascending: false })
    setOrdens(ordensData || [])
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Acompanhamento</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="p-4">
        {!selecionado ? (
          <>
            <h2 className="font-semibold mb-4">Selecione o funcionário</h2>
            <div className="space-y-2">
              {funcionarios.map((func) => (
                <div
                  key={func.id}
                  onClick={() => selecionarFuncionario(func)}
                  className="bg-white rounded-xl p-4 cursor-pointer"
                >
                  <h3 className="font-semibold">{func.nome}</h3>
                  <p className="text-sm text-gray-500">{func.funcao}</p>
                </div>
              ))}
              {funcionarios.length === 0 && (
                <p className="text-gray-400 text-center py-8">Nenhum funcionário cadastrado ainda</p>
              )}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => setSelecionado(null)}
              className="text-orange-500 text-sm mb-4"
            >
              ← Voltar
            </button>

            <div className="bg-white rounded-xl p-4 mb-4">
              <h2 className="font-bold text-lg">{selecionado.nome}</h2>
              <p className="text-sm text-gray-500">{selecionado.funcao}</p>
            </div>

            <h3 className="font-semibold mb-2">Agenda ({agenda.length})</h3>
            <div className="space-y-2 mb-6">
              {agenda.map((item) => (
                <div key={item.id} className="bg-white rounded-xl p-3">
                  <div className="flex justify-between">
                    <div>
                      <p className="text-sm">{new Date(item.data).toLocaleDateString('pt-BR')} {item.horario}</p>
                      <p className="font-medium">{item.descricao}</p>
                      {item.lojas && <p className="text-xs text-gray-400">{item.lojas.nome}</p>}
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full h-fit ${
                      item.status === 'concluido' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'
                    }`}>
                      {item.status === 'concluido' ? 'Feito' : 'Pendente'}
                    </span>
                  </div>
                </div>
              ))}
              {agenda.length === 0 && <p className="text-gray-400 text-sm">Nenhum agendamento</p>}
            </div>

            <h3 className="font-semibold mb-2">Ordens de Serviço</h3>
            <div className="space-y-2">
              {ordens.slice(0, 10).map((os) => (
                <div key={os.id} className="bg-white rounded-xl p-3">
                  <div className="flex justify-between">
                    <div>
                      <p className="font-medium">{os.numero}</p>
                      <p className="text-xs text-gray-400">{os.lojas?.nome}</p>
                      <p className="text-xs text-gray-400">{new Date(os.created_at).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full h-fit ${
                      os.status === 'concluida' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'
                    }`}>
                      {os.status === 'concluida' ? 'Concluída' : 'Pendente'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
