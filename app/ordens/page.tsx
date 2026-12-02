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
  const [tiposServico, setTiposServico] = useState<any[]>([])
  const [lojaId, setLojaId] = useState('')
  const [buscaLoja, setBuscaLoja] = useState('')
  const [buscaOS, setBuscaOS] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [novaLoja, setNovaLoja] = useState(false)
  const [nomeLoja, setNomeLoja] = useState('')
  const [enderecoLoja, setEnderecoLoja] = useState('')
  const [cidadeLoja, setCidadeLoja] = useState('')
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null)
  const [nomeGerente, setNomeGerente] = useState('')
  const [executadoPor, setExecutadoPor] = useState('')
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [itens, setItens] = useState<ItemServico[]>([{ descricao: '', local: '', fotos: [], feito: false }])
  const [osAberta, setOsAberta] = useState<any | null>(null)
  const [userRole, setUserRole] = useState('')
  const [userName, setUserName] = useState('')
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [mensagem, setMensagem] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [novoTipo, setNovoTipo] = useState('')
  const [mostrarTipos, setMostrarTipos] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        const role = data.user.user_metadata?.funcao || 'funcionario'
        const nome = data.user.user_metadata?.nome || data.user.email?.split('@')[0] || 'Usuário'
        setUserRole(role)
        setUserName(nome)
        fetchOrdens(role, nome)
      }
    })
    fetchLojas()
    fetchTiposServico()
  }, [])

  const fetchLojas = async () => {
    const { data } = await supabase.from('lojas').select('id, nome, endereco, cidade').order('nome')
    setLojas(data || [])
  }

  const fetchTiposServico = async () => {
    const { data } = await supabase.from('tipos_servico').select('*').order('nome')
    setTiposServico(data || [])
  }

  const fetchOrdens = async (role?: string, nome?: string) => {
    const currentRole = role || userRole
    const currentNome = nome || userName
    const isAdmin = currentRole === 'ceo' || currentRole === 'gerente'

    let query = supabase
      .from('ordens_servico')
      .select('*, lojas(nome, endereco, cidade)')
      .order('created_at', { ascending: false })

    if (!isAdmin && currentNome) {
      query = query.eq('criado_por', currentNome)
    }

    const { data } = await query
    setOrdens(data || [])
  }

  const lojasFiltradas = lojas.filter(l => 
    l.nome.toLowerCase().includes(buscaLoja.toLowerCase()) ||
    l.endereco?.toLowerCase().includes(buscaLoja.toLowerCase())
  )

  const ordensFiltradas = ordens.filter(os => 
    os.numero?.toLowerCase().includes(buscaOS.toLowerCase()) ||
    os.lojas?.nome?.toLowerCase().includes(buscaOS.toLowerCase()) ||
    os.lojas?.endereco?.toLowerCase().includes(buscaOS.toLowerCase())
  )

  const isAdmin = userRole === 'ceo' || userRole === 'gerente'

  const addTipoServico = async () => {
    if (!novoTipo.trim()) return
    await supabase.from('tipos_servico').insert({ nome: novoTipo.trim() })
    setNovoTipo('')
    fetchTiposServico()
  }

  const excluirTipoServico = async (id: string) => {
    await supabase.from('tipos_servico').delete().eq('id', id)
    fetchTiposServico()
  }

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
      const logo = new Image()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!

      img.onload = () => {
        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)

        logo.onload = () => {
          const logoW = img.width * 0.5
          const logoH = (logo.height / logo.width) * logoW
          const logoX = (img.width - logoW) / 2
          const logoY = (img.height - logoH) / 2
          ctx.globalAlpha = 0.15
          ctx.drawImage(logo, logoX, logoY, logoW, logoH)
          ctx.globalAlpha = 1

          const now = new Date()
          const dataHora = now.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

          ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
          ctx.fillRect(8, img.height - 50, 300, 40)
          ctx.fillStyle = '#ffffff'
          ctx.font = 'bold 20px Arial'
          ctx.fillText(dataHora, 16, img.height - 22)

          canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.92)
        }
        logo.onerror = () => {
          const now = new Date()
          const dataHora = now.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
          ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
          ctx.fillRect(8, img.height - 50, 300, 40)
          ctx.fillStyle = '#ffffff'
          ctx.font = 'bold 20px Arial'
          ctx.fillText(dataHora, 16, img.height - 22)
          canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.92)
        }
        logo.src = '/logo2.png'
      }
      img.src = URL.createObjectURL(file)
    })
  }

  const handleFoto = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const watermarked = await addWatermark(file)
      const url = URL.createObjectURL(watermarked)
      setItens(prev => {
        const novos = [...prev]
        novos[index].fotos = [...novos[index].fotos, url]
        return novos
      })
    }
    e.target.value = ''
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

  const editarOS = (os: any) => {
    setEditandoId(os.id)
    setLojaId(os.loja_id || '')
    setObservacoes(os.observacoes || '')
    setNomeGerente(os.nome_gerente || '')
    setExecutadoPor(os.executado_por || '')
    setAssinatura(os.assinatura || null)
    setItens(os.itens?.length > 0 ? os.itens : [{ descricao: '', local: '', fotos: [], feito: false }])
    setOsAberta(null)
    window.scrollTo(0, 0)
  }

  const excluirOS = async (id: string) => {
    if (!isAdmin) return
    if (confirm('Tem certeza que deseja excluir esta OS?')) {
      await supabase.from('ordens_servico').delete().eq('id', id)
      fetchOrdens()
      if (osAberta?.id === id) setOsAberta(null)
    }
  }

  const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = url
    })
  }

  const addLogoWatermark = async (doc: jsPDF) => {
    try {
      const logo = await loadImage('/logo2.png')
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      canvas.width = 800
      canvas.height = 800
      ctx.globalAlpha = 0.08
      const logoW = 650
      const logoH = (logo.height / logo.width) * logoW
      ctx.drawImage(logo, (800 - logoW) / 2, (800 - logoH) / 2, logoW, logoH)
      const watermarkData = canvas.toDataURL('image/png')
      doc.addImage(watermarkData, 'PNG', 15, 60, 180, 180)
    } catch (e) {}
  }

  const gerarPDF = async (os: any) => {
    const doc = new jsPDF()

    await addLogoWatermark(doc)

    try {
      const logoHeader = await loadImage('/logo2.png')
      doc.addImage(logoHeader, 'PNG', 15, 8, 25, 25)
    } catch (e) {}

    doc.setFontSize(12)
    doc.setTextColor(0)
    doc.setFont('helvetica', 'bold')
    doc.text('Ana Costa Portas de Aço Manuais e Automáticas', 105, 16, { align: 'center' })

    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.text('Rua João Maria Horta, 30 - Catiapoã - São Vicente - SP / CEP: 11370-660', 105, 22, { align: 'center' })
    doc.text('Tel: (13) 3223-3155 / (13) 3321-4341 / (13) 99627-1683', 105, 27, { align: 'center' })
    doc.text('Email: portasdeacoanacosta@gmail.com', 105, 32, { align: 'center' })

    doc.setDrawColor(0)
    doc.setLineWidth(0.2)
    doc.line(20, 38, 190, 38)

    doc.setFontSize(15)
    doc.setFont('helvetica', 'bold')
    doc.text('RELATÓRIO', 105, 48, { align: 'center' })

    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text('Nº ' + os.numero, 105, 55, { align: 'center' })

    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text(os.lojas?.nome || 'Loja', 15, 68)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text('situada na ' + (os.lojas?.endereco || ''), 15, 75)

    let y = 86
    doc.setFont('helvetica', 'bold')
    doc.text('Serviço de serralheria especificamente descrito para:', 15, y)
    y += 8

    doc.setFont('helvetica', 'normal')
    for (let index = 0; index < (os.itens?.length || 0); index++) {
      const item = os.itens[index]
      
      if (y > 250) {
        doc.addPage()
        await addLogoWatermark(doc)
        y = 20
      }

      doc.setTextColor(0)
      doc.text('- ' + (item.descricao || 'Serviço'), 15, y)
      if (item.local) {
        doc.text('  Local: ' + item.local, 20, y + 5)
        y += 5
      }
      y += 8

      if (item.fotos && item.fotos.length > 0) {
        for (let i = 0; i < item.fotos.length; i++) {
          if (y > 210) {
            doc.addPage()
            await addLogoWatermark(doc)
            y = 20
          }
          try {
            const img = await loadImage(item.fotos[i])
            const imgWidth = 80
            const imgHeight = (img.height * imgWidth) / img.width
            doc.addImage(img, 'JPEG', 15, y, imgWidth, Math.min(imgHeight, 60))
            y += Math.min(imgHeight, 60) + 6
          } catch (e) {}
        }
      }
    }

    if (os.observacoes) {
      if (y > 240) {
        doc.addPage()
        await addLogoWatermark(doc)
        y = 20
      }
      y += 5
      doc.setFont('helvetica', 'bold')
      doc.text('Observações:', 15, y)
      doc.setFont('helvetica', 'normal')
      doc.text(os.observacoes, 15, y + 6)
      y += 12
    }

    if (y > 250) {
      doc.addPage()
      await addLogoWatermark(doc)
      y = 20
    }

    y += 10
    if (os.assinatura) {
      try {
        doc.addImage(os.assinatura, 'PNG', 15, y, 50, 25)
        y += 28
      } catch (e) {}
    }

    if (os.nome_gerente) {
      doc.setFont('helvetica', 'bold')
      doc.text('Gerente: ' + os.nome_gerente, 15, y)
      y += 6
    }

    doc.setFont('helvetica', 'normal')
    const dataFormatada = new Date(os.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()
    doc.text(dataFormatada, 15, y)

    doc.save(os.numero + '.pdf')
  }

  const uploadFotosItem = async (osId: string, itemIndex: number, fotos: string[]) => {
    const urls: string[] = []
    for (let i = 0; i < fotos.length; i++) {
      try {
        if (!fotos[i].startsWith('blob:')) {
          urls.push(fotos[i])
          continue
        }
        const response = await fetch(fotos[i])
        const blob = await response.blob()
        const fileName = osId + '/item' + itemIndex + '-' + Date.now() + '-' + i + '.jpg'
        const { data, error } = await supabase.storage.from('fotos-os').upload(fileName, blob, { upsert: true, contentType: 'image/jpeg' })
        if (data && !error) {
          const { data: urlData } = supabase.storage.from('fotos-os').getPublicUrl(fileName)
          urls.push(urlData.publicUrl)
        }
      } catch (e) {}
    }
    return urls
  }

  const addOrdem = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    setMensagem('Salvando...')
    let selectedLojaId = lojaId

    try {
      if (novaLoja && nomeLoja && isAdmin) {
        const { data } = await supabase.from('lojas').insert({
          nome: 'OXXO - ' + nomeLoja,
          endereco: enderecoLoja,
          cidade: cidadeLoja
        }).select().single()
        if (data) selectedLojaId = data.id
        await fetchLojas()
      }

      if (!selectedLojaId && !novaLoja) {
        setMensagem('Selecione uma loja')
        setSalvando(false)
        setTimeout(() => setMensagem(''), 3000)
        return
      }

      if (editandoId) {
        const itensComFotos = []
        for (let i = 0; i < itens.length; i++) {
          const item = itens[i]
          const urls = await uploadFotosItem(editandoId, i, item.fotos)
          itensComFotos.push({
            descricao: item.descricao,
            local: item.local,
            fotos: urls,
            feito: item.feito
          })
        }

        await supabase.from('ordens_servico').update({
          loja_id: selectedLojaId,
          observacoes: observacoes,
          nome_gerente: nomeGerente,
          executado_por: executadoPor,
          assinatura: assinatura,
          itens: itensComFotos
        }).eq('id', editandoId)

        setEditandoId(null)
        setMensagem('OS atualizada com sucesso!')
      } else {
        const numeroOS = 'OS-' + Date.now().toString().slice(-6)

        const { data: osData, error: insertError } = await supabase.from('ordens_servico').insert({ 
          loja_id: selectedLojaId, 
          numero: numeroOS,
          observacoes: observacoes,
          nome_gerente: nomeGerente,
          executado_por: executadoPor,
          assinatura: assinatura,
          criado_por: userName,
          funcao: userRole,
          itens: []
        }).select().single()

        if (insertError) throw insertError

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
          setMensagem('OS criada com sucesso!')
        }
      }

      setLojaId('')
      setBuscaLoja('')
      setObservacoes('')
      setNovaLoja(false)
      setNomeLoja('')
      setEnderecoLoja('')
      setCidadeLoja('')
      setNomeGerente('')
      setExecutadoPor('')
      setAssinatura(null)
      setItens([{ descricao: '', local: '', fotos: [], feito: false }])
      clearAssinatura()
      await fetchOrdens()
    } catch (err) {
      console.error(err)
      setMensagem('Erro ao salvar. Tente novamente.')
    } finally {
      setSalvando(false)
      setTimeout(() => setMensagem(''), 4000)
    }
  }

  const contarFeitos = (os: any) => {
    if (!os.itens) return 0
    return os.itens.filter((item: any) => item.feito).length
  }

  const getStatus = (os: any) => {
    if (!os.itens || os.itens.length === 0) return 'em_andamento'
    const todosFeitos = os.itens.every((item: any) => item.feito)
    return todosFeitos ? 'concluida' : 'em_andamento'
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
        {mensagem && (
          <div className="bg-green-100 text-green-700 p-3 rounded-xl mb-4 text-center text-sm">
            {mensagem}
          </div>
        )}

        {!osAberta ? (
          <>
            {isAdmin && (
              <div className="bg-white rounded-2xl shadow-sm mb-4 p-4">
                <button 
                  type="button" 
                  onClick={() => setMostrarTipos(!mostrarTipos)}
                  className="w-full text-left font-semibold flex justify-between items-center"
                >
                  <span>Tipos de Serviço</span>
                  <span>{mostrarTipos ? '▲' : '▼'}</span>
                </button>
                
                {mostrarTipos && (
                  <div className="mt-3">
                    <div className="flex gap-2 mb-3">
                      <input
                        type="text"
                        placeholder="Novo tipo de serviço"
                        value={novoTipo}
                        onChange={(e) => setNovoTipo(e.target.value)}
                        className="flex-1 border rounded-lg px-3 py-2 text-sm"
                      />
                      <button 
                        type="button" 
                        onClick={addTipoServico}
                        className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm"
                      >
                        Adicionar
                      </button>
                    </div>
                    <div className="space-y-1">
                      {tiposServico.map((t) => (
                        <div key={t.id} className="flex justify-between items-center py-1 border-b">
                          <span className="text-sm">{t.nome}</span>
                          <button 
                            type="button" 
                            onClick={() => excluirTipoServico(t.id)}
                            className="text-red-400 text-sm"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={addOrdem} className="bg-white rounded-2xl shadow-sm mb-4 p-4">
              <h2 className="font-semibold mb-4">{editandoId ? 'Editar Ordem de Serviço' : 'Nova Ordem de Serviço'}</h2>

              <div className="space-y-3">
                {isAdmin && !editandoId && (
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={novaLoja}
                      onChange={(e) => setNovaLoja(e.target.checked)}
                      className="w-4 h-4"
                    />
                    <label className="text-sm">Cadastrar nova loja</label>
                  </div>
                )}

                {novaLoja && isAdmin && !editandoId ? (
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

                {isAdmin && (
                  <input
                    type="text"
                    placeholder="Quem executou o trabalho"
                    value={executadoPor}
                    onChange={(e) => setExecutadoPor(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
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
                        {tiposServico.length > 0 ? (
                          <select
                            value={item.descricao}
                            onChange={(e) => updateItem(index, 'descricao', e.target.value)}
                            className="flex-1 border rounded-lg px-3 py-2 text-sm"
                          >
                            <option value="">Selecione o serviço</option>
                            {tiposServico.map((t) => (
                              <option key={t.id} value={t.nome}>{t.nome}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            placeholder="Nome do serviço"
                            value={item.descricao}
                            onChange={(e) => updateItem(index, 'descricao', e.target.value)}
                            className="flex-1 border rounded-lg px-3 py-2 text-sm"
                          />
                        )}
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
                      <div className="flex gap-2">
                        <label className="bg-orange-500 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer inline-block">
                          Tirar Foto
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => handleFoto(index, e)}
                            className="hidden"
                          />
                        </label>
                        <label className="bg-gray-600 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer inline-block">
                          Escolher Fotos
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => handleFoto(index, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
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

              <button type="submit" disabled={salvando} className="w-full mt-4 bg-orange-500 text-white py-3 rounded-xl font-medium disabled:opacity-50">
                {salvando ? 'Salvando...' : editandoId ? 'Salvar Alterações' : 'Criar OS'}
              </button>
              {editandoId && (
                <button 
                  type="button" 
                  onClick={() => { setEditandoId(null); setItens([{ descricao: '', local: '', fotos: [], feito: false }]); setLojaId(''); setObservacoes(''); setNomeGerente(''); setExecutadoPor(''); }}
                  className="w-full mt-2 border py-2 rounded-xl text-sm"
                >
                  Cancelar
                </button>
              )}
            </form>

            <div className="mb-4">
              <input
                type="text"
                placeholder="Pesquisar OS por número, loja ou endereço..."
                value={buscaOS}
                onChange={(e) => setBuscaOS(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              />
            </div>

            <div className="space-y-3">
              {ordensFiltradas.map((os) => (
                <div key={os.id} className="bg-white rounded-2xl shadow-sm p-4">
                  <div className="flex justify-between items-start">
                    <div onClick={() => setOsAberta(os)} className="cursor-pointer flex-1">
                      <h3 className="font-semibold">{os.numero}</h3>
                      <p className="text-sm text-gray-500">{os.lojas?.nome}</p>
                      <p className="text-xs text-gray-400">{os.lojas?.endereco}</p>
                      {isAdmin && os.criado_por && (
                        <p className="text-xs text-orange-600 mt-1">Criado por: {os.criado_por}</p>
                      )}
                      {isAdmin && os.executado_por && (
                        <p className="text-xs text-blue-600 mt-1">Executado por: {os.executado_por}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={'text-xs px-2 py-1 rounded-full ' + (getStatus(os) === 'concluida' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600')}>
                        {getStatus(os) === 'concluida' ? 'Concluída' : 'Em andamento'}
                      </span>
                      <button onClick={() => editarOS(os)} className="text-xs text-blue-500">Editar</button>
                      <button onClick={() => gerarPDF(os)} className="text-xs text-orange-500">PDF</button>
                      {isAdmin && (
                        <button onClick={() => excluirOS(os.id)} className="text-xs text-red-500">Excluir</button>
                      )}
                    </div>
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
                {isAdmin && osAberta.criado_por && (
                  <p className="text-xs text-orange-600 mt-1">Criado por: {osAberta.criado_por}</p>
                )}
                {isAdmin && osAberta.executado_por && (
                  <p className="text-xs text-blue-600 mt-1">Executado por: {osAberta.executado_por}</p>
                )}
              </div>
              <button onClick={() => setOsAberta(null)} className="text-gray-400 text-2xl">×</button>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <span className={'text-xs px-2 py-1 rounded-full ' + (getStatus(osAberta) === 'concluida' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600')}>
                  {getStatus(osAberta) === 'concluida' ? 'Concluída' : 'Em andamento'}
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
                          <input type="checkbox" checked={item.feito} readOnly className="w-5 h-5" />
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
              <button onClick={() => setOsAberta(null)} className="flex-1 py-2 border rounded-xl text-sm">Fechar</button>
              <button onClick={() => editarOS(osAberta)} className="flex-1 py-2 bg-blue-500 text-white rounded-xl text-sm">Editar</button>
              <button onClick={() => gerarPDF(osAberta)} className="flex-1 py-2 bg-orange-500 text-white rounded-xl text-sm">Gerar PDF</button>
              {isAdmin && (
                <button onClick={() => excluirOS(osAberta.id)} className="py-2 px-3 bg-red-500 text-white rounded-xl text-sm">Excluir</button>
              )}
            </div>
          </div>
        )}
      </main>

      {fotoAmpliada && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50" onClick={() => setFotoAmpliada(null)}>
          <img src={fotoAmpliada} alt="" className="max-w-full max-h-full p-4" />
          <button className="absolute top-4 right-4 text-white text-3xl">×</button>
        </div>
      )}
    </div>
  )
}
