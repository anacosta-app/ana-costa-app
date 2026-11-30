'use client'

import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import jsPDF from 'jspdf'

export default function OrdensPage() {
  const [ordens, setOrdens] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [lojaId, setLojaId] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [novaLoja, setNovaLoja] = useState(false)
  const [nomeLoja, setNomeLoja] = useState('')
  const [enderecoLoja, setEnderecoLoja] = useState('')
  const [cidadeLoja, setCidadeLoja] = useState('')
  const [fotos, setFotos] = useState<string[]>([])
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null)
  const [nomeGerente, setNomeGerente] = useState('')
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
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

  const startDrawing = (e: React.TouchEvent | React.MouseEvent) => {
    setIsDrawing(true)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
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

  const uploadFotos = async (osId: string) => {
    const urls: string[] = []
    for (let i = 0; i < fotos.length; i++) {
      const response = await fetch(fotos[i])
      const blob = await response.blob()
      const fileName = `${osId}/${Date.now()}-${i}.jpg`
      const { data } = await supabase.storage.from('fotos-os').upload(fileName, blob)
      if (data) {
        const { data: urlData } = supabase.storage.from('fotos-os').getPublicUrl(fileName)
        urls.push(urlData.publicUrl)
      }
    }
    return urls
  }

  const gerarPDF = (os: any) => {
    const doc = new jsPDF()
    const data = new Date().toLocaleDateString('pt-BR')
    
    doc.setFontSize(18)
    doc.text('Ana Costa Portas de Aço', 105, 20, { align: 'center' })
    doc.setFontSize(12)
    doc.text('Relatório de Ordem de Serviço', 105, 30, { align: 'center' })
    
    doc.setFontSize(10)
    doc.text(`Número: ${os.numero}`, 20, 45)
    doc.text(`Data: ${data}`, 20, 52)
    doc.text(`Loja: ${os.lojas?.nome || ''}`, 20, 59)
    doc.text(`Endereço: ${os.lojas?.endereco || ''}`, 20, 66)
    doc.text(`Cidade: ${os.lojas?.cidade || ''}`, 20, 73)
    
    if (os.observacoes) {
      doc.text(`Observações: ${os.observacoes}`, 20, 85)
    }
    
    if (os.nome_gerente) {
      doc.text(`Gerente: ${os.nome_gerente}`, 20, 100)
    }
    
    if (os.assinatura) {
      doc.addImage(os.assinatura, 'PNG', 20, 110, 60, 30)
    }
    
    doc.text('Rua João Maria Horta, 30 - São Vicente/SP', 105, 280, { align: 'center' })
    doc.text('Tel: (13) 99627-1683 | portasdeacoanacosta@gmail.com', 105, 287, { align: 'center' })
    
    doc.save(`${os.numero}.pdf`)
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
      observacoes: observacoes,
      nome_gerente: nomeGerente,
      assinatura: assinatura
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
    setNomeGerente('')
    setAssinatura(null)
    clearAssinatura()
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
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFoto}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bg-orange-500 text-white px-4 py-2 rounded-lg"
              >
                Tirar Foto
              </button>
              {fotos.length > 0 && (
                <div className="mt-3 flex gap-2 flex-wrap">
                  {fotos.map((url, i) => (
                    <img 
                      key={i} 
                      src={url} 
                      alt={`Foto ${i+1}`} 
                      className="w-20 h-20 object-cover rounded cursor-pointer"
                      onClick={() => setFotoAmpliada(url)}
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Nome do Gerente</label>
              <input
                type="text"
                placeholder="Nome completo"
                value={nomeGerente}
                onChange={(e) => setNomeGerente(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Assinatura</label>
              <canvas
                ref={canvasRef}
                width={300}
                height={150}
                className="border rounded-lg bg-white touch-none"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
              <button
                type="button"
                onClick={clearAssinatura}
                className="mt-2 text-sm text-gray-500 underline"
              >
                Limpar
              </button>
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
                  {os.nome_gerente && (
                    <p className="text-sm text-gray-600 mt-1">Gerente: {os.nome_gerente}</p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded text-center">
                    {os.status}
                  </span>
                  <button
                    onClick={() => gerarPDF(os)}
                    className="text-xs bg-black text-white px-2 py-1 rounded"
                  >
                    PDF
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {fotoAmpliada && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50"
          onClick={() => setFotoAmpliada(null)}
        >
          <img src={fotoAmpliada} alt="Foto ampliada" className="max-w-full max-h-full p-4" />
          <button 
            className="absolute top-4 right-4 text-white text-3xl"
            onClick={() => setFotoAmpliada(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
