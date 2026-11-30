'use client'

import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import jsPDF from 'jspdf'

interface ItemServico {
  descricao: string
  fotos: string[]
  feito: boolean
}

export default function OrdensPage() {
  const [ordens, setOrdens] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [lojaId, setLojaId] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [novaLoja, setNovaLoja] = useState(false)
  const [nomeLoja, setNomeLoja] = useState('')
  const [enderecoLoja, setEnderecoLoja] = useState('')
  const [cidadeLoja, setCidadeLoja] = useState('')
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null)
  const [nomeGerente, setNomeGerente] = useState('')
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [itens, setItens] = useState<ItemServico[]>([{ descricao: '', fotos: [], feito: false }])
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

  const addItem = () => {
    setItens([...itens, { descricao: '', fotos: [], feito: false }])
  }

  const updateDescricao = (index: number, value: string) => {
    const novos = [...itens]
    novos[index].descricao = value
    setItens(novos)
  }

  const toggleFeito = (index: number) => {
    const novos = [...itens]
    novos[index].feito = !novos[index].feito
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
        const { data, error } = await supabase.storage.from('fotos-os').upload(fileName, blob)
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

  const gerarPDF = async (os: any) => {
    const doc = new jsPDF()
    const data = new Date().toLocaleDateString('pt-BR')
    
    doc.setFillColor(0, 0, 0)
    doc.rect(0, 0, 210, 35, 'F')
    
    doc.setTextColor(255, 140, 0)
    doc.setFontSize(16)
    doc.text('ANA COSTA PORTAS DE AÇO', 105, 15, { align: 'center' })
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(10)
    doc.text('Relatório de Ordem de Serviço', 105, 25, { align: 'center' })
    
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(11)
    let y = 50
    
    doc.setFont('helvetica', 'bold')
    doc.text('Número:', 20, y)
    doc.setFont('helvetica', 'normal')
    doc.text(os.numero, 50, y)
    
    y += 8
    doc.setFont('helvetica', 'bold')
    doc.text('Data:', 20, y)
    doc.setFont('helvetica', 'normal')
    doc.text(data, 50, y)
    
    y += 8
    doc.setFont('helvetica', 'bold')
    doc.text('Loja:', 20, y)
    doc.setFont('helvetica', 'normal')
    doc.text(os.lojas?.nome || '', 50, y)
    
    y += 8
    doc.setFont('helvetica', 'bold')
    doc.text('Endereço:', 20, y)
    doc.setFont('helvetica', 'normal')
    doc.text(os.lojas?.endereco || '', 50, y)
    
    y += 8
    doc.setFont('helvetica', 'bold')
    doc.text('Cidade:', 20, y)
    doc.setFont('helvetica', 'normal')
    doc.text(os.lojas?.cidade || '', 50, y)
    
    if (os.itens && os.itens.length > 0) {
      for (let i = 0; i < os.itens.length; i++) {
        const item = os.itens[i]
        y += 15
        doc.setFont('helvetica', 'bold')
        const status = item.feito ? '[X]' : '[ ]'
        doc.text(`${status} Serviço ${i + 1}: ${item.descricao}`, 20, y)
        
        if (item.fotos && item.fotos.length > 0) {
          y += 5
          for (let j = 0; j < item.fotos.length; j++) {
            if (y > 250) {
              doc.addPage()
              y = 20
            }
            try {
              const img = await fetch(item.fotos[j]).then(r => r.blob())
              const reader = new FileReader()
              const base64 = await new Promise<string>((resolve) => {
                reader.onloadend = () => resolve(reader.result as string)
                reader.readAsDataURL(img)
              })
              doc.addImage(base64, 'JPEG', 25, y, 60, 45)
              y += 50
            } catch (e) {
              console.error('Erro ao carregar foto', e)
            }
          }
        }
      }
    }
    
    if (os.observacoes) {
      y += 10
      doc.setFont('helvetica', 'bold')
      doc.text('Observações:', 20, y)
      doc.setFont('helvetica', 'normal')
      y += 6
      const lines = doc.splitTextToSize(os.observacoes, 170)
      doc.text(lines, 20, y)
      y += lines.length * 6
    }
    
    if (os.nome_gerente) {
      y += 10
      doc.setFont('helvetica', 'bold')
      doc.text('Gerente:', 20, y)
      doc.setFont('helvetica', 'normal')
      doc.text(os.nome_gerente, 50, y)
    }
    
    if (os.assinatura) {
      y += 10
      doc.setFont('helvetica', 'bold')
      doc.text('Assinatura:', 20, y)
      y += 5
      doc.addImage(os.assinatura, 'PNG', 20, y, 50, 25)
      y += 30
    }
    
    doc.setFillColor(0, 0, 0)
    doc.rect(0, 280, 210, 17, 'F')
    doc.setTextColor(255, 140, 0)
    doc.setFontSize(8)
    doc.text('Rua João Maria Horta, 30 - São Vicente/SP | Tel: (13) 99627-1683', 105, 287, { align: 'center' })
    doc.text('portasdeacoanacosta@gmail.com', 105, 292, { align: 'center' })
    
    doc.save(`${os.numero}.pdf`)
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
    setObservacoes('')
    setNovaLoja(false)
    setNomeLoja('')
    setEnderecoLoja('')
    setCidadeLoja('')
    setNomeGerente('')
    setAssinatura(null)
    setItens([{ descricao: '', fotos: [], feito: false }])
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

            <div>
              <label className="block text-sm font-medium mb-2">Serviços</label>
              {itens.map((item, index) => (
                <div key={index} className="mb-4 p-4 border rounded-lg">
                  <div className="flex gap-2 mb-2 items-center">
                    <input
                      type="checkbox"
                      checked={item.feito}
                      onChange={() => toggleFeito(index)}
                      disabled={item.fotos.length === 0}
                      className="w-5 h-5"
                    />
                    <input
                      type="text"
                      placeholder={`Descrição do serviço ${index + 1}`}
                      value={item.descricao}
                      onChange={(e) => updateDescricao(index, e.target.value)}
                      className="flex-1 border rounded-lg px-4 py-2"
                    />
                    {itens.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-red-500 px-2"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <label className="bg-orange-500 text-white px-3 py-2 rounded-lg text-sm cursor-pointer inline-block">
                    Tirar Foto
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => handleFoto(index, e)}
                      className="hidden"
                    />
                  </label>
                  {item.fotos.length > 0 && (
                    <div className="mt-2 flex gap-2 flex-wrap">
                      {item.fotos.map((url, i) => (
                        <img 
                          key={i} 
                          src={url} 
                          alt={`Foto ${i+1}`} 
                          className="w-16 h-16 object-cover rounded cursor-pointer"
                          onClick={() => setFotoAmpliada(url)}
                        />
                      ))}
                    </div>
                  )}
                  {item.fotos.length === 0 && (
                    <p className="text-xs text-gray-400 mt-1">Tire uma foto para marcar como feito</p>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addItem}
                className="text-sm text-orange-500"
              >
                + Adicionar serviço
              </button>
            </div>

            <textarea
              placeholder="Observações"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              className="w-full border rounded-lg px-4 py-2"
              rows={3}
            />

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
              <label className="block text-sm font-medium mb-2">Assinatura do Gerente</label>
              <canvas
                ref={canvasRef}
                width={300}
                height={150}
                className="border-2 border-gray-300 rounded-lg bg-white touch-none"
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
                Limpar assinatura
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
                  {os.itens && os.itens.length > 0 && (
                    <div className="mt-2">
                      {os.itens.map((item: any, i: number) => (
                        <p key={i} className="text-sm text-gray-500">
                          {item.feito ? '✓' : '○'} {i + 1}. {item.descricao} ({item.fotos?.length || 0} fotos)
                        </p>
                      ))}
                    </div>
                  )}
                  {os.nome_gerente && (
                    <p className="text-sm text-gray-600 mt-1">Gerente: {os.nome_gerente}</p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <span className={`text-xs px-2 py-1 rounded text-center ${
                    os.status === 'concluida' 
                      ? 'bg-green-100 text-green-600' 
                      : 'bg-orange-100 text-orange-600'
                  }`}>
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
