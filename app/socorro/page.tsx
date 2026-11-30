'use client'

import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'

export default function SocorroPage() {
  const [socorros, setSocorros] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [lojaId, setLojaId] = useState('')
  const [buscaLoja, setBuscaLoja] = useState('')
  const [descricao, setDescricao] = useState('')
  const [fotos, setFotos] = useState<string[]>([])
  const [nomeGerente, setNomeGerente] = useState('')
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [observacoes, setObservacoes] = useState('')
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)

  useEffect(() => {
    fetchSocorros()
    fetchLojas()
  }, [])

  const fetchSocorros = async () => {
    const { data } = await supabase
      .from('socorro')
      .select('*, lojas(nome, endereco, cidade)')
      .order('created_at', { ascending: false })
    setSocorros(data || [])
  }

  const fetchLojas = async () => {
    const { data } = await supabase.from('lojas').select('id, nome, endereco, cidade').order('nome')
    setLojas(data || [])
  }

  const lojasFiltradas = lojas.filter(l => 
    l.nome.toLowerCase().includes(buscaLoja.toLowerCase()) ||
    l.endereco?.toLowerCase().includes(buscaLoja.toLowerCase())
  )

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

  const handleFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    const watermarked = await addWatermark(file)
    const url = URL.createObjectURL(watermarked)
    setFotos([...fotos, url])
  }

  const removeFoto = (index: number) => {
    setFotos(fotos.filter((_, i) => i !== index))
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

  const uploadFotos = async (socorroId: string) => {
    const urls: string[] = []
    for (let i = 0; i < fotos.length; i++) {
      try {
        const response = await fetch(fotos[i])
        const blob = await response.blob()
        const fileName = `socorro/${socorroId}-${Date.now()}-${i}.jpg`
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

  const addSocorro = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const numero = 'SOC-' + Date.now().toString().slice(-6)
    const agora = new Date()
    
    const { data: socorroData } = await supabase.from('socorro').insert({
      numero,
      loja_id: lojaId,
      descricao,
      nome_gerente: nomeGerente,
      assinatura,
      observacoes,
      fotos: []
    }).select().single()

    if (socorroData && fotos.length > 0) {
      const urls = await uploadFotos(socorroData.id)
      await supabase.from('socorro').update({ fotos: urls }).eq('id', socorroData.id)
    }

    setLojaId('')
    setBuscaLoja('')
    setDescricao('')
    setFotos([])
    setNomeGerente('')
    setAssinatura(null)
    setObservacoes('')
    clearAssinatura()
    fetchSocorros()
  }

  const marcarConcluido = async (id: string) => {
    await supabase.from('socorro').update({ status: 'concluido' }).eq('id', id)
    fetchSocorros()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <div className="flex items-center gap-2">
            <img src="/logo2.png" alt="" className="h-8" />
            <h1 className="font-bold">Socorro</h1>
          </div>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="p-4 max-w-2xl mx-auto">
        <form onSubmit={addSocorro} className="bg-white rounded-2xl shadow-sm mb-6 p-5 border-l-4 border-red-500">
          <h2 className="font-semibold mb-4 text-gray-800">🚨 Novo Socorro</h2>
          
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Loja</label>
              <input
                type="text"
                placeholder="Pesquisar loja..."
                value={buscaLoja}
                onChange={(e) => setBuscaLoja(e.target.value)}
                className="w-full border rounded-xl px-3 py-2 text-sm mb-2"
              />
              <select
                value={lojaId}
                onChange={(e) => setLojaId(e.target.value)}
                className="w-full border rounded-xl px-3 py-2 text-sm"
                required
              >
                <option value="">Selecione a loja ({lojasFiltradas.length})</option>
                {lojasFiltradas.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome} - {l.endereco}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-1 block">Descrição do problema</label>
              <textarea
                placeholder="Descreva o problema..."
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full border rounded-xl px-3 py-2 text-sm"
                rows={3}
                required
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-1 block">Fotos</label>
              <label className="bg-red-500 text-white px-4 py-2 rounded-xl text-sm cursor-pointer inline-block">
                📷 Tirar Foto
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFoto}
                  className="hidden"
                />
              </label>
            </div>

            {fotos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {fotos.map((url, i) => (
                  <div key={i} className="relative">
                    <img 
                      src={url} 
                      alt="" 
                      className="w-full h-20 object-cover rounded-lg cursor-pointer"
                      onClick={() => setFotoAmpliada(url)}
                    />
                    <button
                      type="button"
                      onClick={() => removeFoto(i)}
                      className="absolute top-1 right-1 bg-black bg-opacity-50 text-white w-5 h-5 rounded-full text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="text-xs text-gray-500 mb-1 block">Observações</label>
              <textarea
                placeholder="Observações adicionais..."
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                className="w-full border rounded-xl px-3 py-2 text-sm"
                rows={2}
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-1 block">Nome do gerente/responsável</label>
              <input
                type="text"
                placeholder="Nome do gerente"
                value={nomeGerente}
                onChange={(e) => setNomeGerente(e.target.value)}
                className="w-full border rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-1 block">Assinatura do gerente</label>
              <canvas
                ref={canvasRef}
                width={280}
                height={100}
                className="border rounded-xl bg-white touch-none w-full"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
              <button type="button" onClick={clearAssinatura} className="text-xs text-gray-400 mt-1">
                Limpar assinatura
              </button>
            </div>
          </div>

          <button type="submit" className="w-full mt-4 bg-red-500 text-white py-3 rounded-xl font-medium">
            Registrar Socorro
          </button>
        </form>

        <div className="space-y-3">
          {socorros.map((soc) => (
            <div key={soc.id} className="bg-white rounded-2xl shadow-sm p-4 border-l-4 border-red-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-red-500 font-medium">{soc.numero}</p>
                  <h3 className="font-semibold text-gray-800">{soc.lojas?.nome}</h3>
                  <p className="text-xs text-gray-400">{soc.lojas?.endereco}</p>
                  <p className="text-xs text-gray-400">{soc.lojas?.cidade}</p>
                  <p className="text-sm text-gray-600 mt-2">{soc.descricao}</p>
                  {soc.observacoes && (
                    <p className="text-xs text-gray-500 mt-1">Obs: {soc.observacoes}</p>
                  )}
                  {soc.nome_gerente && (
                    <p className="text-xs text-gray-500 mt-1">Gerente: {soc.nome_gerente}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(soc.created_at).toLocaleString('pt-BR')}
                  </p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  soc.status === 'concluido' 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-red-100 text-red-600'
                }`}>
                  {soc.status === 'concluido' ? 'Concluído' : 'Pendente'}
                </span>
              </div>
              
              {soc.fotos?.length > 0 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {soc.fotos.map((url: string, i: number) => (
                    <img 
                      key={i}
                      src={url} 
                      alt="" 
                      className="w-full h-16 object-cover rounded-lg cursor-pointer"
                      onClick={() => setFotoAmpliada(url)}
                    />
                  ))}
                </div>
              )}

              {soc.assinatura && (
                <div className="mt-3">
                  <p className="text-xs text-gray-400">Assinatura:</p>
                  <img src={soc.assinatura} alt="Assinatura" className="h-12 border rounded" />
                </div>
              )}

              {soc.status !== 'concluido' && (
                <button
                  onClick={() => marcarConcluido(soc.id)}
                  className="mt-3 text-sm text-green-600 font-medium"
                >
                  ✓ Marcar como concluído
                </button>
              )}
            </div>
          ))}
        </div>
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
