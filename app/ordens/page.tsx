'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

export default function Ordens() {
  const [lojas, setLojas] = useState([])
  const [lojaId, setLojaId] = useState('')
  const [servicos, setServicos] = useState([{ descricao: '', fotos: [], feito: false }])
  const [nomeGerente, setNomeGerente] = useState('')

  useEffect(() => {
    fetchLojas()
  }, [])

  async function fetchLojas() {
    const { data } = await supabase.from('lojas').select('*')
    setLojas(data || [])
  }

  function addServico() {
    setServicos([...servicos, { descricao: '', fotos: [], feito: false }])
  }

  function updateServico(index, field, value) {
    const novos = [...servicos]
    novos[index][field] = value
    setServicos(novos)
  }

  function addFotos(index, e) {
    const files = Array.from(e.target.files)
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        setServicos(prev => {
          const novos = [...prev]
          novos[index].fotos.push({ url: ev.target.result, file })
          return novos
        })
      }
      reader.readAsDataURL(file)
    })
  }

  function deletarFoto(servicoIndex, fotoIndex) {
    const novos = [...servicos]
    novos[servicoIndex].fotos.splice(fotoIndex, 1)
    setServicos(novos)
  }

  async function salvar() {
    alert('OS salva!')
  }

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">Ordem de Serviço</h1>
      
      <select value={lojaId} onChange={(e) => setLojaId(e.target.value)} className="w-full p-2 border mb-4">
        <option value="">Selecione a loja</option>
        {lojas.map(l => <option key={l.id} value={l.id}>{l.nome} - {l.endereco}</option>)}
      </select>

      {servicos.map((s, i) => (
        <div key={i} className="border p-3 mb-4">
          <input 
            placeholder="Descrição do serviço" 
            value={s.descricao}
            onChange={(e) => updateServico(i, 'descricao', e.target.value)}
            className="w-full p-2 border mb-2"
          />
          
          <input 
            type="file" 
            accept="image/*" 
            multiple 
            capture="environment"
            onChange={(e) => addFotos(i, e)} 
            className="mb-2" 
          />
          
          <div className="flex flex-wrap gap-2">
            {s.fotos.map((foto, fi) => (
              <div key={fi} className="relative">
                <img src={foto.url} className="w-24 h-24 object-cover" />
                <button 
                  onClick={() => deletarFoto(i, fi)}
                  className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 text-sm"
                >×</button>
              </div>
            ))}
          </div>
          
          <label className="flex items-center mt-2">
            <input type="checkbox" checked={s.feito} onChange={(e) => updateServico(i, 'feito', e.target.checked)} />
            <span className="ml-2">Feito</span>
          </label>
        </div>
      ))}

      <button onClick={addServico} className="bg-blue-500 text-white p-2 mb-4">+ Serviço</button>

      <input placeholder="Nome do gerente" value={nomeGerente} onChange={(e) => setNomeGerente(e.target.value)} className="w-full p-2 border mb-2" />
      
      <button onClick={salvar} className="bg-green-500 text-white p-2 w-full">Salvar</button>
    </div>
  )
}
