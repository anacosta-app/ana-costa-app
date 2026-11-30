'use client'

import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import jsPDF from 'jspdf'

interface ItemServico {
  descricao: string
  local: string
  fotos: string[]
  feito: boolean
}

export default function OrdensPage() {
  const [ordens, setOrdens] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [lojaId, setLojaId] = useState('')
  const [buscaLoja, setBuscaLoja] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [novaLoja, setNovaLoja] = useState(false)
  const [nomeLoja, setNomeLoja] = useState('')
  const [enderecoLoja, setEnderecoLoja] = useState('')
  const [cidadeLoja, setCidadeLoja] = useState('')
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null)
  const [nomeGerente, setNomeGerente] = useState('')
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [itens, setItens] = useState<ItemServico[]>([{ descricao: '', local: '', fotos: [], feito: false }])
  const [osAberta, setOsAberta] = useState<any | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)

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
      .select('*, lojas(nome, endereco, cidade)')
      .order('created_at', { ascending: false })
    setOrdens(data || [])
  }

  const lojasFiltradas = lojas.filter(l => 
    l.nome.toLowerCase().includes(buscaLoja.toLowerCase()) ||
    l.endereco?.toLowerCase().includes(buscaLoja.toLowerCase())
  )

  const addItem = () => {
    setItens([...itens, { descricao: '', local: '', fotos: [], feito: false }])
  }

  const updateItem = (index: number, field: string, value: any) => {
    const novos = [...itens]
    novos[index] = { ...novos[index], [field]: value }
    setItens(novos)
  }

  const removeItem = (index: number) => {
    if (itens.length > 1) {
      setItens(itens.filter((_, i) => i !== index))
    }
  }

  const addWatermark = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const img = new Image()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      
      img.onload = () => {
        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)
        
        const now = new Date()
        const dataHora = now.toLocaleString('pt-BR')
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
        ctx.fillRect(10, img.height - 50, 280, 40)
        ctx.fillStyle = 'white'
        ctx.font = 'bold 20px Arial'
        ctx.fillText(dataHora, 20, img.height - 25)
        
        canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.9)
      }
      img.src = URL.createObjectURL(file)
    })
  }

  const handleFoto = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    const watermarked = await addWatermark(file)
    const url = URL.createObjectURL(watermarked)
    const novos = [...itens]
    novos[index].fotos = [...novos[index].fotos, url]
    setItens(novos)
  }

  const removeFoto = (itemIndex: number, fotoIndex: number) => {
    const novos = [...itens]
    novos[itemIndex].fotos = novos[itemIndex].fotos.filter((_, i) => i !== fotoIndex)
    setItens(novos)
  }

  const startDrawing = (e: React.TouchEvent | React.MouseEvent) => {
    setIsDrawing(true)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    const rect = canvas.getBoundingClientRect()
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const rect = canvas.getBoundingClientRect()
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const stopDrawing = () => {
    setIsDrawing(false)
    const canvas = canvasRef.current
    if (canvas) {
      setAssinatura(canvas.toDataURL())
    }
  }

  const clearAssinatura = () => {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')!
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      setAssinatura(null)
    }
  }

  const uploadFotosItem = async (osId: string, itemIndex: number, fotos: string[]) => {
    const urls: string[] = []
    for (let i = 0; i < fotos.length; i++) {
      try {
        const response = await fetch(fotos[i])
        const blob = await response.blob()
        const fileName = `${osId}/item${itemIndex}-${Date.now()}-${i}.jpg`
        const { data } = await supabase.storage.from('fotos-os').upload(fileName, blob)
        if (data) {
          const { data: urlData } = supabase.storage.from('fotos-os').getPublicUrl(fileName)
          urls.push(urlData.publicUrl)
        }
      } catch (e) {
        console.error('Erro upload', e)
      }
    }
    return urls
  }

  const addOrdem = async (e: React.FormEvent) => {
    e.preventDefault()
    let selectedLojaId = lojaId
    let nomeLojaFinal = ''

    if (novaLoja && nomeLoja) {
      const { data } = await supabase.from('lojas').insert({
        nome: `OXXO - ${nomeLoja}`,
        endereco: enderecoLoja,
        cidade: cidadeLoja
      }).select().single()
      selectedLojaId = data.id
      nomeLojaFinal = `OXXO - ${nomeLoja}`
      fetchLojas()
    } else {
      nomeLojaFinal = lojas.find(l => l.id === lojaId)?.nome || ''
    }

    const numero = 'OS-' + Date.now().toString().slice(-6)
    
    const { data: osData } = await supabase.from('ordens_servico').insert({ 
      loja_id: selectedLojaId, 
      numero: numero,
      observacoes: observacoes,
      nome_gerente: nomeGerente,
      assinatura: assinatura,
      itens: []
    }).select().single()

    if (osData) {
      const itensComFotos = []
      for (let i = 0; i < itens.length; i++) {
        const item = itens[i]
        if (item.descricao.trim() || item.fotos.length > 0) {
          const urls = await uploadFotosItem(osData.id, i, item.fotos)
          itensComFotos.push({
            descricao: item.descricao,
            local: item.local,
            fotos: urls,
            feito: item.feito
          })
        }
      }
      await supabase.from('ordens_servico').update({ itens: itensComFotos }).eq('id', osData.id)
    }

    await fetch('/api/enviar-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numero: numero,
        loja: nomeLojaFinal,
        email: 'portasdeacoanacosta@gmail.com'
      })
    })

    setLojaId('')
    setBuscaLoja('')
    setObservacoes('')
    setNovaLoja(false)
    setNomeLoja('')
    setEnderecoLoja('')
    setCidadeLoja('')
    setNomeGerente('')
    setAssinatura(null)
    setItens([{ descricao: '', local: '', fotos: [], feito: false }])
    clearAssinatura()
    fetchOrdens()
  }

  const contarFeitos = (os: any) => {
    if (!os.itens) return 0
    return os.itens.filter((item: any) => item.feito).length
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Ordens de Serviço</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="p-4">
        {!osAberta ? (
          <>
            <form onSubmit={addOrdem} className="bg-white rounded-2xl shadow-sm mb-4 p-4">
              <h2 className="font-semibold mb-4">Nova Ordem de Serviço</h2>
              
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={novaLoja}
                    onChange={(e) => setNovaLoja(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <label className="text-sm">Cadastrar nova loja</label>
                </div>

                {novaLoja ? (
                  <div className="space-y-2 p-3 bg-orange-50 rounded-xl">
                    <input
                      type="text"
                      placeholder="Nome da loja"
                      value={nomeLoja}
                      onChange={(e) => setNomeLoja(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Endereço"
                      value={enderecoLoja}
                      onChange={(e) => setEnderecoLoja(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Cidade"
                      value={cidadeLoja}
                      onChange={(e) => setCidadeLoja(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="Pesquisar loja por nome ou endereço..."
                      value={buscaLoja}
                      onChange={(e) => setBuscaLoja(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <select
                      value={lojaId}
                      onChange={(e) => setLojaId(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                      required
                    >
                      <option value="">Selecione a loja ({lojasFiltradas.length})</option>
                      {lojasFiltradas.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.nome} - {l.endereco}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                <div className="border-t pt-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Serviços</span>
                    <button type="button" onClick={addItem} className="text-orange-500 text-sm">
                      + Adicionar
                    </button>
                  </div>
                  
                  {itens.map((item, index) => (
                    <div key={index} className="mb-3 p-3 border rounded-xl">
                      <div className="flex gap-2 mb-2">
                        <div className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <input
                          type="text"
                          placeholder="Nome do serviço"
                          value={item.descricao}
                          onChange={(e) => updateItem(index, 'descricao', e.target.value)}
                          className="flex-1 border rounded-lg px-3 py-2 text-sm"
                        />
                        {itens.length > 1 && (
                          <button type="button" onClick={() => removeItem(index)} className="text-red-400">
                            ×
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder="Local (ex: Cozinha, Entrada)"
                        value={item.local}
                        onChange={(e) => updateItem(index, 'local', e.target.value)}
                        className="w-full border rounded-lg px-3 py-2 text-sm mb-2"
                      />
                      <label className="bg-orange-500 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer inline-block">
                        📷 Tirar Foto
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => handleFoto(index, e)}
                          className="hidden"
                        />
                      </label>
                      {item.fotos.length > 0 && (
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {item.fotos.map((url, i) => (
                            <div key={i} className="relative">
                              <img 
                                src={url} 
                                alt="" 
                                className="w-full h-20 object-cover rounded-lg"
                                onClick={() => setFotoAmpliada(url)}
                              />
                              <button
                                type="button"
                                onClick={() => removeFoto(index, i)}
                                className="absolute top-1 right-1 bg-black bg-opacity-50 text-white w-5 h-5 rounded-full text-xs"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.feito}
                          onChange={(e) => updateItem(index, 'feito', e.target.checked)}
                          disabled={item.fotos.length === 0}
                          className="w-4 h-4"
                        />
                        <span className="text-sm text-gray-500">Feito</span>
                      </div>
                    </div>
                  ))}
                </div>

                <textarea
                  placeholder="Observações"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  rows={2}
                />

                <input
                  type="text"
                  placeholder="Nome do gerente"
                  value={nomeGerente}
                  onChange={(e) => setNomeGerente(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />

                <div>
                  <p className="text-sm mb-1">Assinatura</p>
                  <canvas
                    ref={canvasRef}
                    width={280}
                    height={100}
                    className="border rounded-lg bg-white touch-none w-full"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                  <button type="button" onClick={clearAssinatura} className="text-xs text-gray-400 mt-1">
                    Limpar
                  </button>
                </div>
              </div>

              <button type="submit" className="w-full mt-4 bg-orange-500 text-white py-3 rounded-xl font-medium">
                Criar OS
              </button>
            </form>

            <div className="space-y-3">
              {ordens.map((os) => (
                <div 
                  key={os.id} 
                  className="bg-white rounded-2xl shadow-sm p-4 cursor-pointer"
                  onClick={() => setOsAberta(os)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{os.numero}</h3>
                      <p className="text-sm text-gray-500">{os.lojas?.nome}</p>
                      <p className="text-xs text-gray-400">{os.lojas?.endereco}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      os.status === 'concluida' 
                        ? 'bg-green-100 text-green-600' 
                        : 'bg-orange-100 text-orange-600'
                    }`}>
                      {os.status === 'concluida' ? 'Concluída' : 'Em andamento'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    {contarFeitos(os)} de {os.itens?.length || 0} itens feitos
                  </p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm">
            <div className="p-4 border-b flex justify-between items-center">
              <div>
                <h2 className="font-semibold">{osAberta.numero}</h2>
                <p className="text-sm text-gray-500">{osAberta.lojas?.nome}</p>
                <p className="text-xs text-gray-400">{osAberta.lojas?.endereco}</p>
              </div>
              <button onClick={() => setOsAberta(null)} className="text-gray-400 text-2xl">×</button>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  osAberta.status === 'concluida' 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-orange-100 text-orange-600'
                }`}>
                  {osAberta.status === 'concluida' ? 'Concluída' : 'Em andamento'}
                </span>
                <span className="text-sm text-gray-500">
                  {contarFeitos(osAberta)} de {osAberta.itens?.length || 0} itens feitos
                </span>
              </div>

              {osAberta.itens?.map((item: any, index: number) => (
                <div key={index} className="mb-4 p-4 border rounded-xl">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <div>
                          <h4 className="font-medium">{item.descricao || 'Serviço'}</h4>
                          <p className="text-xs text-gray-400">{item.local}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={item.feito}
                            readOnly
                            className="w-5 h-5"
                          />
                          <span className="text-sm">Feito</span>
                        </div>
                      </div>
                      
                      {item.fotos?.length > 0 && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {item.fotos.map((url: string, i: number) => (
                            <img 
                              key={i}
                              src={url} 
                              alt="" 
                              className="w-full h-32 object-cover rounded-lg cursor-pointer"
                              onClick={() => setFotoAmpliada(url)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {osAberta.nome_gerente && (
                <div className="mt-4 p-3 bg-gray-50 rounded-xl">
                  <p className="text-sm"><strong>Gerente:</strong> {osAberta.nome_gerente}</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t flex gap-2">
              <button className="flex-1 py-2 border border-red-300 text-red-500 rounded-xl text-sm">
                Excluir
              </button>
              <button 
                onClick={() => setOsAberta(null)}
                className="flex-1 py-2 border rounded-xl text-sm"
              >
                Fechar
              </button>
              <button className="flex-1 py-2 bg-orange-500 text-white rounded-xl text-sm">
                Enviar e-mail
              </button>
            </div>
          </div>
        )}
      </main>

      {fotoAmpliada && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50"
          onClick={() => setFotoAmpliada(null)}
        >
          <img src={fotoAmpliada} alt="" className="max-w-full max-h-full p-4" />
          <button className="absolute top-4 right-4 text-white text-3xl">×</button>
        </div>
      )}
    </div>
  )
}
