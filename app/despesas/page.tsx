'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function DespesasPage() {
  const [despesas, setDespesas] = useState<any[]>([])
  const [tipo, setTipo] = useState('alimentacao')
  const [valor, setValor] = useState('')
  const [descricao, setDescricao] = useState('')
  const [foto, setFoto] = useState<string | null>(null)

  useEffect(() => {
    fetchDespesas()
  }, [])

  const fetchDespesas = async () => {
    const { data } = await supabase
      .from('despesas')
      .select('*')
      .order('created_at', { ascending: false })
    setDespesas(data || [])
  }

  const handleFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setFoto(url)
  }

  const addDespesa = async (e: React.FormEvent) => {
    e.preventDefault()
    
    let fotoUrl = null
    if (foto) {
      const response = await fetch(foto)
      const blob = await response.blob()
      const fileName = `despesas/${Date.now()}.jpg`
      const { data } = await supabase.storage.from('fotos-os').upload(fileName, blob)
      if (data) {
        const { data: urlData } = supabase.storage.from('fotos-os').getPublicUrl(fileName)
        fotoUrl = urlData.publicUrl
      }
    }

    await supabase.from('despesas').insert({
      tipo,
      valor: parseFloat(valor),
      descricao,
      foto_nota: fotoUrl
    })

    setTipo('alimentacao')
    setValor('')
    setDescricao('')
    setFoto(null)
    fetchDespesas()
  }

  const tipos: Record<string, string> = {
    alimentacao: '🍽️ Alimentação',
    combustivel: '⛽ Combustível',
    pedagio: '🛣️ Pedágio',
    material: '🔧 Material',
    outro: '📝 Outro'
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Despesas</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="p-4">
        <form onSubmit={addDespesa} className="bg-white rounded-2xl shadow-sm mb-4 p-4">
          <h2 className="font-semibold mb-4">Nova despesa</h2>
          <div className="space-y-3">
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            >
              <option value="alimentacao">🍽️ Alimentação</option>
              <option value="combustivel">⛽ Combustível</option>
              <option value="pedagio">🛣️ Pedágio</option>
              <option value="material">🔧 Material</option>
              <option value="outro">📝 Outro</option>
            </select>
            
            <input
              type="number"
              step="0.01"
              placeholder="Valor (R$)"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              required
            />
            
            <input
              type="text"
              placeholder="Descrição (opcional)"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />

            <label className="bg-orange-500 text-white px-3 py-2 rounded-lg text-sm cursor-pointer inline-block">
              📷 Foto da nota
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFoto}
                className="hidden"
              />
            </label>
            
            {foto && (
              <img src={foto} alt="" className="w-full h-32 object-cover rounded-lg" />
            )}
          </div>
          <button type="submit" className="w-full mt-4 bg-orange-500 text-white py-3 rounded-xl font-medium">
            Registrar
          </button>
        </form>

        <div className="space-y-3">
          {despesas.map((d) => (
            <div key={d.id} className="bg-white rounded-2xl shadow-sm p-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-lg">{tipos[d.tipo] || d.tipo}</span>
                  <p className="font-semibold text-lg">R$ {d.valor?.toFixed(2)}</p>
                  {d.descricao && <p className="text-sm text-gray-500">{d.descricao}</p>}
                  <p className="text-xs text-gray-400">
                    {new Date(d.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                {d.foto_nota && (
                  <img src={d.foto_nota} alt="" className="w-16 h-16 object-cover rounded-lg" />
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
