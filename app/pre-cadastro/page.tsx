'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function PreCadastroPage() {
  const [lista, setLista] = useState<any[]>([])
  const [nome, setNome] = useState('')
  const [funcao, setFuncao] = useState('funcionario')

  useEffect(() => {
    fetchLista()
  }, [])

  const fetchLista = async () => {
    const { data } = await supabase.from('pre_cadastro').select('*').order('created_at', { ascending: false })
    setLista(data || [])
  }

  const addNome = async (e: React.FormEvent) => {
    e.preventDefault()
    await supabase.from('pre_cadastro').insert({ nome, funcao })
    setNome('')
    fetchLista()
  }

  const excluir = async (id: string) => {
    if (confirm('Excluir este cadastro?')) {
      await supabase.from('pre_cadastro').delete().eq('id', id)
      fetchLista()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Pré-cadastro</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6">
        <form onSubmit={addNome} className="bg-white p-6 rounded-xl shadow mb-6">
          <h2 className="font-semibold mb-4">Adicionar nome</h2>
          <div className="flex gap-4 flex-wrap">
            <input
              type="text"
              placeholder="Nome completo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="flex-1 border rounded-lg px-4 py-2"
              required
            />
            <select
              value={funcao}
              onChange={(e) => setFuncao(e.target.value)}
              className="border rounded-lg px-4 py-2"
            >
              <option value="funcionario">Funcionário</option>
              <option value="terceirizado">Terceirizado</option>
              <option value="gerente">Gerente</option>
              <option value="ceo">CEO</option>
            </select>
            <button type="submit" className="bg-orange-500 text-white px-4 py-2 rounded-lg">
              Adicionar
            </button>
          </div>
        </form>

        <div className="bg-white rounded-xl shadow">
          <h2 className="font-semibold p-4 border-b">Lista de nomes</h2>
          {lista.map((item) => (
            <div key={item.id} className="p-4 border-b flex justify-between items-center">
              <div>
                <span>{item.nome}</span>
                <span className={`ml-2 text-sm ${item.usado ? 'text-green-500' : 'text-gray-400'}`}>
                  {item.funcao} {item.usado ? '(cadastrado)' : ''}
                </span>
              </div>
              <button
                onClick={() => excluir(item.id)}
                className="text-red-500 text-sm"
              >
                Excluir
              </button>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-orange-50 rounded-lg">
          <p className="text-sm">
            <strong>Link de cadastro:</strong> Envie este link para os funcionários:<br/>
            <code className="bg-white px-2 py-1 rounded">https://ana-costa-app.portasdeacoanacosta.workers.dev/cadastro</code>
          </p>
        </div>
      </main>
    </div>
  )
}
