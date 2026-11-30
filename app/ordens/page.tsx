'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function OrdensPage() {
  const [ordens, setOrdens] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [lojaId, setLojaId] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [novaLoja, setNovaLoja] = useState(false)
  const [nomeLoja, setNomeLoja] = useState('')
  const [enderecoLoja, setEnderecoLoja] = useState('')
  const [cidadeLoja, setCidadeLoja] = useState('')
  const [fotos, setFotos] = useState<File[]>([])

  useEffect(() => {
    fetchOrdens()
    fetchLojas()
  }, [])

  const fetchLojas = async () => {
    const { data } = await supabase.from('lojas').select('id, nome, endereco, cidade').order('nome')
    setLojas(data || [])
  }

  const fetchOrdens = async () => {
    const { data } = await supabase
      .from('ordens_servico')
      .select('*, lojas(nome, endereco)')
      .order('created_at', { ascending: false })
    setOrdens(data || [])
  }

  const uploadFotos = async (osId: string) => {
    const urls: string[] = []
    for (const foto of fotos) {
      const fileName = `${osId}/${Date.now()}-${foto.name}`
      const { data } = await supabase.storage.from('fotos-os').upload(fileName, foto)
      if (data) {
        const { data: urlData } = supabase.storage.from('fotos-os').getPublicUrl(fileName)
        urls.push(urlData.publicUrl)
      }
    }
    return urls
  }

  const addOrdem = async (e: React.FormEvent) => {
    e.preventDefault()
    let selectedLojaId = lojaId

    if (novaLoja && nomeLoja) {
      const { data } = await supabase.from('lojas').insert({
        nome: `OXXO - ${nomeLoja}`,
        endereco: enderecoLoja,
        cidade: cidadeLoja
      }).select().single()
      selectedLojaId = data.id
      fetchLojas()
    }

    const numero = 'OS-' + Date.now().toString().slice(-6)
    const { data: osData } = await supabase.from('ordens_servico').insert({ 
      loja_id: selectedLojaId, 
      numero: numero,
      observacoes: observacoes 
    }).select().single()

    if (osData && fotos.length > 0) {
      const urls = await uploadFotos(osData.id)
      await supabase.from('ordens_servico').update({ fotos: urls }).eq('id', osData.id)
    }

    setLojaId('')
    setObservacoes('')
    setNovaLoja(false)
    setNomeLoja('')
    setEnderecoLoja('')
    setCidadeLoja('')
    setFotos([])
    fetchOrdens()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Ordens de Serviço</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        <form onSubmit={addOrdem} className="bg-white p-6 rounded-xl shadow mb-6">
          <h2 className="font-semibold mb-4">Nova Ordem de Serviço</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={novaLoja}
                onChange={(e) => setNovaLoja(e.target.checked)}
              />
              <label className="text-sm">Cadastrar nova loja</label>
            </div>

            {novaLoja ? (
              <div className="space-y-3 p-4 bg-orange-50 rounded-lg">
                <input
                  type="text"
                  placeholder="Nome da loja"
                  value={nomeLoja}
                  onChange={(e) => setNomeLoja(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                  required
                />
                <input
                  type="text"
                  placeholder="Endereço"
                  value={enderecoLoja}
                  onChange={(e) => setEnderecoLoja(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
                <input
                  type="text"
                  placeholder="Cidade"
                  value={cidadeLoja}
                  onChange={(e) => setCidadeLoja(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>
            ) : (
              <select
                value={lojaId}
                onChange={(e) => setLojaId(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
                required
              >
                <option value="">Selecione a loja</option>
                {lojas.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome} - {l.endereco}
                  </option>
                ))}
              </select>
            )}

            <textarea
              placeholder="Observações"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              className="w-full border rounded-lg px-4 py-2"
              rows={3}
            />

            <div>
              <label className="block text-sm font-medium mb-2">Fotos</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setFotos(Array.from(e.target.files || []))}
                className="w-full border rounded-lg px-4 py-2"
              />
              {fotos.length > 0 && (
                <p className="text-sm text-gray-500 mt-1">{fotos.length} foto(s) selecionada(s)</p>
              )}
            </div>
          </div>
          <button type="submit" className="mt-4 bg-orange-500 text-white px-6 py-2 rounded-lg">
            Criar OS
          </button>
        </form>

        <div className="space-y-3">
          {ordens.map((os) => (
            <div key={os.id} className="bg-white p-4 rounded-xl shadow">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{os.numero}</h3>
                  <p className="text-sm text-gray-600">{os.lojas?.nome}</p>
                  <p className="text-xs text-gray-400">{os.lojas?.endereco}</p>
                  <p className="text-sm text-gray-500 mt-1">{os.observacoes}</p>
                </div>
                <span className="text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded">
                  {os.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
