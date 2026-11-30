'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function HistoricoPage() {
  const [lojas, setLojas] = useState<any[]>([])
  const [busca, setBusca] = useState('')
  const [lojaSelecionada, setLojaSelecionada] = useState<any | null>(null)
  const [ordens, setOrdens] = useState<any[]>([])

  useEffect(() => {
    fetchLojas()
  }, [])

  const fetchLojas = async () => {
    const { data } = await supabase.from('lojas').select('*').order('nome')
    setLojas(data || [])
  }

  const fetchHistorico = async (lojaId: string) => {
    const { data } = await supabase
      .from('ordens_servico')
      .select('*')
      .eq('loja_id', lojaId)
      .order('created_at', { ascending: false })
    setOrdens(data || [])
  }

  const selecionarLoja = (loja: any) => {
    setLojaSelecionada(loja)
    fetchHistorico(loja.id)
  }

  const lojasFiltradas = lojas.filter(l =>
    l.nome.toLowerCase().includes(busca.toLowerCase()) ||
    l.endereco?.toLowerCase().includes(busca.toLowerCase()) ||
    l.cidade?.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Histórico da Loja</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="p-4">
        {!lojaSelecionada ? (
          <>
            <input
              type="text"
              placeholder="Pesquisar loja por nome, endereço ou cidade..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full border rounded-xl px-4 py-3 mb-4"
            />

            <div className="space-y-2">
              {lojasFiltradas.map((loja) => (
                <div
                  key={loja.id}
                  onClick={() => selecionarLoja(loja)}
                  className="bg-white rounded-xl p-4 cursor-pointer hover:shadow-md"
                >
                  <h3 className="font-semibold">{loja.nome}</h3>
                  <p className="text-sm text-gray-500">{loja.endereco}</p>
                  <p className="text-xs text-gray-400">{loja.cidade}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => setLojaSelecionada(null)}
              className="text-orange-500 text-sm mb-4"
            >
              ← Voltar para lista
            </button>

            <div className="bg-white rounded-xl p-4 mb-4">
              <h2 className="font-bold text-lg">{lojaSelecionada.nome}</h2>
              <p className="text-sm text-gray-500">{lojaSelecionada.endereco}</p>
              <p className="text-xs text-gray-400">{lojaSelecionada.cidade}</p>
            </div>

            <h3 className="font-semibold mb-2">Ordens de Serviço ({ordens.length})</h3>
            
            {ordens.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Nenhuma OS encontrada</p>
            ) : (
              <div className="space-y-3">
                {ordens.map((os) => (
                  <div key={os.id} className="bg-white rounded-xl p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold">{os.numero}</h4>
                        <p className="text-sm text-gray-500">
                          {new Date(os.created_at).toLocaleDateString('pt-BR')}
                        </p>
                        {os.observacoes && (
                          <p className="text-xs text-gray-400 mt-1">{os.observacoes}</p>
                        )}
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        os.status === 'concluida'
                          ? 'bg-green-100 text-green-600'
                          : 'bg-orange-100 text-orange-600'
                      }`}>
                        {os.status === 'concluida' ? 'Concluída' : 'Pendente'}
                      </span>
                    </div>
                    
                    {os.itens?.length > 0 && (
                      <div className="mt-2 pt-2 border-t">
                        <p className="text-xs text-gray-400">{os.itens.length} serviço(s)</p>
                        {os.itens.filter((i: any) => i.feito).length > 0 && (
                          <p className="text-xs text-green-500">
                            {os.itens.filter((i: any) => i.feito).length} concluído(s)
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
