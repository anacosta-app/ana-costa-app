'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function Ordens() {
  const [lojas, setLojas] = useState<any[]>([])
  const [ordens, setOrdens] = useState<any[]>([])
  const [busca, setBusca] = useState('')
  const [lojaId, setLojaId] = useState('')
  const [servicos, setServicos] = useState<any[]>([{ descricao: '', fotos: [], feito: false }])
  const [nomeGerente, setNomeGerente] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)

  useEffect(() => {
    fetchLojas()
    fetchOrdens()
  }, [])

  async function fetchLojas() {
    const { data } = await supabase.from('lojas').select('*')
    setLojas(data || [])
  }

  async function fetchOrdens() {
    const { data } = await supabase.from('ordens').select('*, lojas(nome, endereco)').order('created_at', { ascending: false })
    setOrdens(data || [])
  }

  const lojasFiltradas = lojas.filter(l => 
    l.nome?.toLowerCase().includes(busca.toLowerCase()) || 
    l.endereco?.toLowerCase().includes(busca.toLowerCase())
  )

  function addServico() {
    setServicos([...servicos, { descricao: '', fotos: [], feito: false }])
  }

  function updateServico(index: number, field: string, value: any) {
    const novos = [...servicos]
    novos[index][field] = value
    setServicos(novos)
  }

  function addFotos(index: number, e: any) {
    const files = Array.from(e.target.files || [])
    const agora = new Date().toLocaleString('pt-BR')
    files.forEach((file: any) => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        setServicos(prev => {
          const novos = [...prev]
          novos[index].fotos.push({ 
            url: ev.target?.result, 
            file, 
            dataHora: agora 
          })
          return novos
        })
      }
      reader.readAsDataURL(file)
    })
    e.target.value = ''
  }

  function deletarFoto(servicoIndex: number, fotoIndex: number) {
    const novos = [...servicos]
    novos[servicoIndex].fotos.splice(fotoIndex, 1)
    setServicos(novos)
  }

  function editarOS(os: any) {
    setEditandoId(os.id)
    setLojaId(os.loja_id)
    setServicos(os.servicos || [{ descricao: '', fotos: [], feito: false }])
    setNomeGerente(os.nome_gerente || '')
    setMostrarForm(true)
  }

  async function salvar() {
    if (!lojaId) return alert('Selecione a loja')
    
    const dados = {
      loja_id: lojaId,
      servicos: servicos,
      nome_gerente: nomeGerente,
      status: 'pendente'
    }

    let error
    if (editandoId) {
      const res = await supabase.from('ordens').update(dados).eq('id', editandoId)
      error = res.error
    } else {
      const res = await supabase.from('ordens').insert(dados)
      error = res.error
    }

    if (error) alert('Erro: ' + error.message)
    else {
      alert('OS salva!')
      setMostrarForm(false)
      setEditandoId(null)
      setServicos([{ descricao: '', fotos: [], feito: false }])
      setNomeGerente('')
      setLojaId('')
      fetchOrdens()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <h1 className="text-2xl font-bold mb-4">Ordem de Serviço</h1>
      
      {!mostrarForm && (
        <>
          <button onClick={() => { setMostrarForm(true); setEditandoId(null) }} className="bg-blue-500 text-white p-3 rounded-lg mb-4 w-full">
            + Nova OS
          </button>
          
          <div className="space-y-3">
            {ordens.map((os: any) => (
              <div key={os.id} className="bg-white p-4 rounded-lg border">
                <div className="font-medium">{os.lojas?.nome}</div>
                <div className="text-sm text-gray-500">{os.lojas?.endereco}</div>
                <div className="text-sm mt-1">Status: {os.status}</div>
                <button onClick={() => editarOS(os)} className="text-blue-500 text-sm mt-2">Editar</button>
              </div>
            ))}
          </div>
        </>
      )}

      {mostrarForm && (
        <>
          <button onClick={() => setMostrarForm(false)} className="text-blue-500 mb-3">← Voltar</button>
          
          <input 
            placeholder="Pesquisar loja (nome ou endereço)" 
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full p-3 border rounded-lg mb-3"
          />

          <select value={lojaId} onChange={(e) => setLojaId(e.target.value)} className="w-full p-3 border rounded-lg mb-4 bg-white">
            <option value="">Selecione a loja</option>
            {lojasFiltradas.map((l: any) => <option key={l.id} value={l.id}>{l.nome} - {l.endereco}</option>)}
          </select>

          {servicos.map((s: any, i: number) => (
            <div key={i} className="bg-white border rounded-lg p-4 mb-4">
              <input 
                placeholder="Descrição do serviço" 
                value={s.descricao}
                onChange={(e) => updateServico(i, 'descricao', e.target.value)}
                className="w-full p-3 border rounded mb-3"
              />
              
              <div className="flex gap-2 mb-3">
                <label className="bg-gray-200 px-3 py-2 rounded text-sm cursor-pointer">
                  Escolher fotos
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFotos(i, e)} />
                </label>
                <label className="bg-gray-200 px-3 py-2 rounded text-sm cursor-pointer">
                  Tirar foto
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFotos(i, e)} />
                </label>
              </div>
              
              <div className="flex flex-wrap gap-2 mb-3">
                {s.fotos.map((foto: any, fi: number) => (
                  <div key={fi} className="relative">
                    <img src={foto.url} className="w-20 h-20 object-cover rounded" />
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 text-center">
                      {foto.dataHora}
                    </div>
                    <button 
                      onClick={() => deletarFoto(i, fi)}
                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs"
                    >×</button>
                  </div>
                ))}
              </div>
              
              <label className="flex items-center">
                <input type="checkbox" checked={s.feito} onChange={(e) => updateServico(i, 'feito', e.target.checked)} className="mr-2" />
                <span>Feito</span>
              </label>
            </div>
          ))}

          <button onClick={addServico} className="bg-blue-500 text-white px-4 py-2 rounded mb-4">+ Serviço</button>

          <input placeholder="Nome do gerente" value={nomeGerente} onChange={(e) => setNomeGerente(e.target.value)} className="w-full p-3 border rounded-lg mb-3" />
          
          <button onClick={salvar} className="bg-green-500 text-white p-3 rounded-lg w-full">
            {editandoId ? 'Atualizar' : 'Salvar'}
          </button>
        </>
      )}
    </div>
  )
}
