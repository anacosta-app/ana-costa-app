'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function LojasPage() {
  const [lojas, setLojas] = useState<any[]>([])
  const [filtered, setFiltered] = useState<any[]>([])
  const [nome, setNome] = useState('')
  const [endereco, setEndereco] = useState('')
  const [cidade, setCidade] = useState('')
  const [busca, setBusca] = useState('')

  useEffect(() => {
    fetchLojas()
  }, [])

  useEffect(() => {
    if (!busca) {
      setFiltered(lojas)
    } else {
      const term = busca.toLowerCase()
      setFiltered(lojas.filter(l => 
        l.nome?.toLowerCase().includes(term) ||
        l.endereco?.toLowerCase().includes(term) ||
        l.cidade?.toLowerCase().includes(term)
      ))
    }
  }, [busca, lojas])

  const fetchLojas = async () => {
    const { data } = await supabase.from('lojas').select('*').order('nome')
    setLojas(data || [])
  }

  const addLoja = async (e: React.FormEvent) => {
    e.preventDefault()
    await supabase.from('lojas').insert({ 
      nome: `OXXO - ${nome}`, 
      endereco, 
      cidade 
    })
    setNome('')
    setEndereco('')
    setCidade('')
    fetchLojas()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Lojas</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        <form onSubmit={addLoja} className="bg-white p-6 rounded-xl shadow mb-6">
          <h2 className="font-semibold mb-4">Adicionar Loja</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Nome da loja"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="border rounded-lg px-4 py-2"
              required
            />
            <input
              type="text"
              placeholder="Endereço"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              className="border rounded-lg px-4 py-2"
            />
            <input
              type="text"
              placeholder="Cidade"
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              className="border rounded-lg px-4 py-2"
            />
          </div>
          <button type="submit" className="mt-4 bg-orange-500 text-white px-6 py-2 rounded-lg">
            Salvar
          </button>
        </form>

        <div className="mb-4">
          <input
            type="text"
            placeholder="Pesquisar por nome, endereço ou cidade..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full border rounded-lg px-4 py-2"
          />
        </div>

        <div className="space-y-3">
          {filtered.map((loja) => (
            <div key={loja.id} className="bg-white p-4 rounded-xl shadow">
              <h3 className="font-semibold">{loja.nome}</h3>
              <p className="text-sm text-gray-500">{loja.endereco}</p>
              <p className="text-sm text-orange-500">{loja.cidade}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
