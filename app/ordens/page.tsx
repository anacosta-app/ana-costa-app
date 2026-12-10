'use client'
import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { jsPDF } from 'jspdf'

export default function OrdensPage() {
  const [ordens, setOrdens] = useState<any[]>([])
  const [lojas, setLojas] = useState<any[]>([])
  const [tiposServico, setTiposServico] = useState<any[]>([])
  const [lojaId, setLojaId] = useState('')
  const [buscaLoja, setBuscaLoja] = useState('')
  const [buscaOS, setBuscaOS] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [nomeGerente, setNomeGerente] = useState('')
  const [executadoPor, setExecutadoPor] = useState('')
  const [dataManual, setDataManual] = useState('')
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [itens, setItens] = useState<any[]>([{ descricao: '', local: '', fotos: [], feito: false }])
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
        setUserRole(data.user.user_metadata?.funcao || '')
        setUserName(data.user.user_metadata?.nome || data.user.email?.split('@')[0] || 'Usuário')
      }
    })
    carregar()
  }, [])

  const carregar = async () => {
    const { data: l } = await supabase.from('lojas').select('*').order('nome')
    setLojas(l || [])
    const { data: t } = await supabase.from('tipos_servico').select('*').order('nome')
    setTiposServico(t || [])
    const { data: o } = await supabase.from('ordens_servico').select('*, lojas(nome, endereco, cidade)').order('created_at', { ascending: false })
    setOrdens(o || [])
  }

  const isAdmin = userRole === 'ceo' || userRole === 'gerente'

  const addTipo = async () => {
    if (!novoTipo.trim()) return
    await supabase.from('tipos_servico').insert({ nome: novoTipo.trim() })
    setNovoTipo('')
    setMensagem('Serviço adicionado')
    setTimeout(() => setMensagem(''), 2000)
    carregar()
  }

  const addItem = () => setItens([...itens, { descricao: '', local: '', fotos: [], feito: false }])

  const removeItem = (i: number) => {
    if (itens.length > 1) setItens(itens.filter((_, idx) => idx !== i))
  }

  const updateItem = (i: number, field: string, value: any) => {
    const n = [...itens]
    n[i] = { ...n[i], [field]: value }
    setItens(n)
  }

  const addFoto = (i: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    Array.from(files).forEach(file => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const maxWidth = 1200
          const scale = Math.min(1, maxWidth / img.width)
          canvas.width = img.width * scale
          canvas.height = img.height * scale
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

          const agora = new Date()
          const dataHora = agora.toLocaleString('pt-BR', { 
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
          })
          ctx.fillStyle = 'rgba(0,0,0,0.6)'
          ctx.fillRect(8, canvas.height - 36, 220, 28)
          ctx.fillStyle = '#fff'
          ctx.font = 'bold 16px Arial'
          ctx.fillText(dataHora, 16, canvas.height - 16)

          const n = [...itens]
          n[i].fotos = [...(n[i].fotos || []), canvas.toDataURL('image/jpeg', 0.8)]
          setItens(n)
        }
        img.src = ev.target?.result as string
      }
      reader.readAsDataURL(file)
    })
  }

  const removeFoto = (itemIndex: number, fotoIndex: number) => {
    const n = [...itens]
    n[itemIndex].fotos = n[itemIndex].fotos.filter((_: any, fi: number) => fi !== fotoIndex)
    if (n[itemIndex].fotos.length === 0) n[itemIndex].feito = false
    setItens(n)
  }

  const startDraw = (e: any) => {
    setIsDrawing(true)
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const r = c.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    const x = clientX - r.left
    const y = clientY - r.top
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: any) => {
    if (!isDrawing) return
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const r = c.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    const x = clientX - r.left
    const y = clientY - r.top
    ctx.lineTo(x, y)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.stroke()
  }

  const stopDraw = () => {
    setIsDrawing(false)
    if (canvasRef.current) setAssinatura(canvasRef.current.toDataURL())
  }

  const limparAssinatura = () => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (ctx) ctx.clearRect(0, 0, c.width, c.height)
    setAssinatura(null)
  }

  const editarOS = (os: any) => {
    setEditandoId(os.id)
    setLojaId(os.loja_id || '')
    setObservacoes(os.observacoes || '')
    setNomeGerente(os.nome_gerente || '')
    setExecutadoPor(os.executado_por || '')
    setDataManual(os.data_manual || '')
    setAssinatura(os.assinatura || null)
    setItens(os.itens?.length > 0 ? os.itens.map((it: any) => ({ ...it, fotos: it.fotos || [] })) : [{ descricao: '', local: '', fotos: [], feito: false }])
    setOsAberta(null)
    window.scrollTo(0, 0)
  }

  const cancelarEdicao = () => {
    setEditandoId(null)
    setLojaId('')
    setObservacoes('')
    setNomeGerente('')
    setExecutadoPor('')
    setDataManual('')
    setAssinatura(null)
    setItens([{ descricao: '', local: '', fotos: [], feito: false }])
    limparAssinatura()
  }

  const excluirOS = async (id: string) => {
    if (!isAdmin) return
    if (confirm('Tem certeza que deseja excluir esta OS?')) {
      await supabase.from('ordens_servico').delete().eq('id', id)
      if (osAberta?.id === id) setOsAberta(null)
      carregar()
    }
  }

  const gerarPDF = async (os: any) => {
    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    const logoImg = new Image()
    logoImg.src = '/logo2.png'
    await new Promise((resolve) => { logoImg.onload = resolve })

    const addWatermark = () => {
      // @ts-ignore
      const gState = doc.GState ? new (doc as any).GState({ opacity: 0.08 }) : null
      if (gState) {
        doc.saveGraphicsState()
        // @ts-ignore
        doc.setGState(gState)
      }
      const wmSize = 120
      doc.addImage(logoImg, 'PNG', (pageWidth - wmSize) / 2, (pageHeight - wmSize) / 2, wmSize, wmSize)
      if (gState) doc.restoreGraphicsState()
    }

    const addHeader = () => {
      doc.addImage(logoImg, 'PNG', 10, 6, 28, 28)
      doc.setTextColor(255, 100, 0)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('PORTAS DE AÇO ANA COSTA', pageWidth / 2 + 10, 16, { align: 'center' })
      doc.setFontSize(8)
      doc.setTextColor(80, 80, 80)
      doc.setFont('helvetica', 'normal')
      doc.text('(13) 99627-1683  •  portasdeacoanacosta@gmail.com', pageWidth / 2 + 10, 24, { align: 'center' })
      doc.text('Rua João Maria Horta, 30 - São Vicente/SP - CEP 11370-660', pageWidth / 2 + 10, 31, { align: 'center' })
      doc.setDrawColor(255, 140, 0)
      doc.setLineWidth(0.8)
      doc.line(10, 40, pageWidth - 10, 40)
    }

    addWatermark()
    addHeader()

    doc.setTextColor(0, 0, 0)
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.text('RELATÓRIO DE ORDEM DE SERVIÇO', pageWidth / 2, 54, { align: 'center' })
    doc.setFontSize(11)
    doc.text('Nº ' + (os.numero || ''), pageWidth / 2, 62, { align: 'center' })

    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text('LOJA:', 14, 74)
    doc.setFont('helvetica', 'normal')
    doc.text(os.lojas?.nome || '', 32, 74)

    doc.setFont('helvetica', 'bold')
    doc.text('ENDEREÇO:', 14, 81)
    doc.setFont('helvetica', 'normal')
    const end = [os.lojas?.endereco, os.lojas?.cidade].filter(Boolean).join(' - ')
    doc.text(end || '', 42, 81)

    let y = 94

    os.itens?.forEach((item: any, idx: number) => {
      if (y > 220) {
        doc.addPage()
        addWatermark()
        y = 20
      }

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      const descricaoTexto = `${idx + 1}. ${item.descricao || 'Serviço'}`
      const linhasDescricao = doc.splitTextToSize(descricaoTexto, 180)
      doc.text(linhasDescricao, 14, y)
      y += linhasDescricao.length * 5.5

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      if (item.local) {
        doc.text(`Local: ${item.local}`, 18, y)
        y += 5
      }
      if (item.feito) {
        doc.setTextColor(0, 120, 0)
        doc.text('✓ Concluído', 18, y)
        doc.setTextColor(0, 0, 0)
        y += 5
      }

      if (item.fotos && item.fotos.length > 0) {
        y += 4
        let x = 14
        const fotoW = 85
        const fotoH = 85
        item.fotos.forEach((foto: string) => {
          if (x + fotoW > pageWidth - 10) {
            x = 14
            y += fotoH + 8
          }
          if (y + fotoH > 250) {
            doc.addPage()
            addWatermark()
            y = 20
            x = 14
          }
          try {
            doc.addImage(foto, 'JPEG', x, y, fotoW, fotoH)
          } catch (e) {}
          x += fotoW + 6
        })
        y += fotoH + 10
      }
      y += 4
    })

    if (os.observacoes) {
      if (y > 230) { doc.addPage(); addWatermark(); y = 20 }
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.text('OBSERVAÇÕES:', 14, y)
      y += 5
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      const lines = doc.splitTextToSize(os.observacoes, 180)
      doc.text(lines, 14, y)
      y += lines.length * 4 + 6
    }

    if (y > 220) { doc.addPage(); addWatermark(); y = 30 }

    let dataOS = new Date().toLocaleDateString('pt-BR')
    if (os.data_manual) {
      dataOS = os.data_manual
    } else if (os.created_at) {
      try {
        const d = new Date(os.created_at)
        if (!isNaN(d.getTime())) {
          dataOS = d.toLocaleDateString('pt-BR')
        }
      } catch (e) {}
    }

    if (os.assinatura) {
      try {
        doc.addImage(os.assinatura, 'PNG', 14, y, 60, 25)
      } catch (e) {}
      y += 30
    }
    doc.line(14, y, 80, y)
    doc.setFontSize(8)
    doc.text('Assinatura do Gerente', 14, y + 4)
    if (os.nome_gerente) {
      doc.text(os.nome_gerente, 14, y + 9)
    }
    doc.text(dataOS, 14, y + 14)

    doc.setFontSize(7)
    doc.setTextColor(140, 140, 140)
    doc.text('Portas de Aço Ana Costa - Documento gerado automaticamente', pageWidth / 2, pageHeight - 8, { align: 'center' })

    doc.save((os.numero || 'relatorio') + '.pdf')
  }

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lojaId) { setMensagem('Selecione uma loja'); return }
    setSalvando(true)
    setMensagem('')

    const dados = {
      loja_id: lojaId,
      observacoes,
      nome_gerente: nomeGerente,
      executado_por: executadoPor,
      data_manual: dataManual || null,
      assinatura,
      itens: itens.filter(i => i.descricao || (i.fotos && i.fotos.length > 0))
    }

    if (editandoId) {
      const { error } = await supabase.from('ordens_servico').update(dados).eq('id', editandoId)
      setSalvando(false)
      if (error) { 
        setMensagem('Erro ao salvar: ' + error.message)
        return 
      }
      setMensagem('OS atualizada com sucesso!')
      cancelarEdicao()
    } else {
      const numero = 'OS-' + Date.now().toString().slice(-6)
      const { error } = await supabase.from('ordens_servico').insert({ ...dados, numero, criado_por: userName })
      setSalvando(false)
      if (error) { 
        setMensagem('Erro ao salvar: ' + error.message)
        return 
      }
      setMensagem('OS criada com sucesso!')
      setItens([{ descricao: '', local: '', fotos: [], feito: false }])
      setObservacoes(''); setNomeGerente(''); setExecutadoPor(''); setDataManual(''); setLojaId('')
    }
    carregar()
  }

  const lojasFiltradas = lojas.filter(l => 
    (l.nome || '').toLowerCase().includes(buscaLoja.toLowerCase()) ||
    (l.endereco || '').toLowerCase().includes(buscaLoja.toLowerCase())
  )

  const ordensFiltradas = ordens.filter(os =>
    (os.numero || '').toLowerCase().includes(buscaOS.toLowerCase()) ||
    (os.lojas?.nome || '').toLowerCase().includes(buscaOS.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-black text-white px-4 py-3 flex justify-between items-center">
        <a href="/dashboard" className="text-orange-400">← Voltar</a>
        <h1 className="font-bold">Ordens de Serviço</h1>
        <div className="w-12"></div>
      </header>

      <div className="p-4">
        {mensagem && (
          <div className={`p-3 rounded-xl mb-4 text-center text-sm ${mensagem.includes('Erro') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {mensagem}
          </div>
        )}

        {isAdmin && (
          <div className="bg-white rounded-2xl shadow-sm mb-4 p-4">
            <button type="button" onClick={() => setMostrarTipos(!mostrarTipos)} className="w-full text-left font-semibold flex justify-between">
              <span>Tipos de Serviço ({tiposServico.length})</span>
              <span>{mostrarTipos ? '▲' : '▼'}</span>
            </button>
            {mostrarTipos && (
              <div className="mt-3">
                <div className="flex gap-2 mb-2">
                  <input value={novoTipo} onChange={e => setNovoTipo(e.target.value)} placeholder="Novo tipo de serviço" className="flex-1 border rounded-lg px-3 py-2 text-sm" />
                  <button type="button" onClick={addTipo} className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm">Adicionar</button>
                </div>
                <div className="max-h-40 overflow-y-auto">
                  {tiposServico.map(t => <div key={t.id} className="py-1 border-b text-sm">{t.nome}</div>)}
                  {tiposServico.length === 0 && <p className="text-sm text-gray-400">Nenhum cadastrado ainda</p>}
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={salvar} className="bg-white rounded-2xl shadow-sm mb-4 p-4">
          <h2 className="font-semibold mb-4">{editandoId ? 'Editar Ordem de Serviço' : 'Nova Ordem de Serviço'}</h2>
          <input value={buscaLoja} onChange={e => setBuscaLoja(e.target.value)} placeholder="Buscar loja..." className="w-full border rounded-lg px-3 py-2 text-sm mb-2" />
          <select value={lojaId} onChange={e => setLojaId(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm mb-3">
            <option value="">Selecione a loja</option>
            {lojasFiltradas.map(l => <option key={l.id} value={l.id}>{l.nome} - {l.endereco}</option>)}
          </select>

          <div className="flex justify-between items-center mb-2">
            <span className="font-medium text-sm">Serviços</span>
            <button type="button" onClick={addItem} className="text-orange-500 text-sm">+ Adicionar</button>
          </div>

          {itens.map((item, i) => (
            <div key={i} className="border rounded-xl p-3 mb-3">
              <div className="flex items-start gap-2 mb-2">
                <div className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm mt-1">{i + 1}</div>
                <div className="flex-1 space-y-2">
                  <select 
                    value={tiposServico.some(t => t.nome === item.descricao) ? item.descricao : ''} 
                    onChange={e => updateItem(i, 'descricao', e.target.value)} 
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-orange-50"
                  >
                    <option value="">▼ Selecionar serviço cadastrado</option>
                    {tiposServico.map(t => <option key={t.id} value={t.nome}>{t.nome}</option>)}
                  </select>
                  <input 
                    value={item.descricao} 
                    onChange={e => updateItem(i, 'descricao', e.target.value)} 
                    placeholder="Ou digite o nome do serviço aqui" 
                    className="w-full border rounded-lg px-3 py-2 text-sm" 
                  />
                </div>
                {itens.length > 1 && (
                  <button type="button" onClick={() => removeItem(i)} className="text-red-400 text-xl mt-1">×</button>
                )}
              </div>
              <input value={item.local} onChange={e => updateItem(i, 'local', e.target.value)} placeholder="Local (opcional)" className="w-full border rounded-lg px-3 py-2 text-sm mb-2" />
              <div className="flex gap-2">
                <label className="bg-orange-500 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer">
                  Tirar Foto
                  <input type="file" accept="image/*" capture="environment" onChange={e => addFoto(i, e)} className="hidden" />
                </label>
                <label className="bg-gray-600 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer">
                  Escolher Fotos
                  <input type="file" accept="image/*" multiple onChange={e => addFoto(i, e)} className="hidden" />
                </label>
              </div>
              {item.fotos && item.fotos.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {item.fotos.map((f: string, fi: number) => (
                    <div key={fi} className="relative">
                      <img src={f} className="w-20 h-20 object-cover rounded" alt="" />
                      <button type="button" onClick={() => removeFoto(i, fi)} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs">×</button>
                    </div>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-2 mt-2 text-sm">
                <input type="checkbox" checked={item.feito} disabled={!item.fotos || item.fotos.length === 0} onChange={e => updateItem(i, 'feito', e.target.checked)} />
                Feito {(!item.fotos || item.fotos.length === 0) && <span className="text-gray-400 text-xs">(precisa de foto)</span>}
              </label>
            </div>
          ))}

          <input value={nomeGerente} onChange={e => setNomeGerente(e.target.value)} placeholder="Nome do gerente" className="w-full border rounded-lg px-3 py-2 text-sm mb-2" />
          <input value={executadoPor} onChange={e => setExecutadoPor(e.target.value)} placeholder="Executado por" className="w-full border rounded-lg px-3 py-2 text-sm mb-2" />
          
          <div className="mb-2">
            <label className="text-sm text-gray-600">Data (opcional - deixe em branco para usar a data automática):</label>
            <input 
              type="date" 
              value={dataManual} 
              onChange={e => setDataManual(e.target.value)} 
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1" 
            />
          </div>

          <textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} placeholder="Observações" className="w-full border rounded-lg px-3 py-2 text-sm mb-2" rows={2} />

          <div className="mb-3">
            <p className="text-sm mb-1">Assinatura do gerente:</p>
            <canvas
              ref={canvasRef}
              width={300}
              height={120}
              className="border rounded-lg bg-white w-full"
              style={{ touchAction: 'none' }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={stopDraw}
              onMouseLeave={stopDraw}
              onTouchStart={(e) => { e.preventDefault(); startDraw(e) }}
              onTouchMove={(e) => { e.preventDefault(); draw(e) }}
              onTouchEnd={(e) => { e.preventDefault(); stopDraw() }}
            />
            <button type="button" onClick={limparAssinatura} className="text-sm text-gray-500 mt-1">Limpar</button>
          </div>

          <button type="submit" disabled={salvando} className="w-full bg-orange-500 text-white py-3 rounded-xl font-medium disabled:opacity-50">
            {salvando ? 'Salvando...' : editandoId ? 'Salvar Alterações' : 'Criar OS'}
          </button>
          {editandoId && (
            <button type="button" onClick={cancelarEdicao} className="w-full mt-2 py-2 border rounded-xl text-sm">Cancelar</button>
          )}
        </form>

        <input value={buscaOS} onChange={e => setBuscaOS(e.target.value)} placeholder="Pesquisar OS..." className="w-full border rounded-lg px-3 py-2 text-sm bg-white mb-4" />

        <div className="space-y-3">
          {ordensFiltradas.map(os => (
            <div key={os.id} className="bg-white rounded-2xl shadow-sm p-4">
              <div className="flex justify-between items-start">
                <div onClick={() => setOsAberta(os)} className="cursor-pointer flex-1">
                  <h3 className="font-semibold">{os.numero}</h3>
                  <p className="text-sm text-gray-500">{os.lojas?.nome}</p>
                  <p className="text-xs text-gray-400">{os.lojas?.endereco}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <button onClick={() => editarOS(os)} className="text-xs text-blue-500">Editar</button>
                  <button onClick={() => gerarPDF(os)} className="text-xs text-orange-500">PDF</button>
                  {isAdmin && (
                    <button onClick={() => excluirOS(os.id)} className="text-xs text-red-500">Excluir</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {osAberta && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md max-h-[80vh] overflow-auto">
              <div className="p-4 border-b flex justify-between items-center">
                <div>
                  <h2 className="font-semibold">{osAberta.numero}</h2>
                  <p className="text-sm text-gray-500">{osAberta.lojas?.nome}</p>
                  <p className="text-xs text-gray-400">{osAberta.lojas?.endereco}</p>
                </div>
                <button onClick={() => setOsAberta(null)} className="text-2xl text-gray-400">×</button>
              </div>
              <div className="p-4">
                {osAberta.itens?.map((item: any, i: number) => (
                  <div key={i} className="mb-3 p-3 border rounded-xl">
                    <p className="font-medium">{i + 1}. {item.descricao}</p>
                    {item.local && <p className="text-sm text-gray-500">Local: {item.local}</p>}
                    {item.feito && <span className="text-xs text-green-600">✓ Feito</span>}
                    {item.fotos && item.fotos.length > 0 && (
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {item.fotos.map((f: string, fi: number) => (
                          <img key={fi} src={f} className="w-20 h-20 object-cover rounded" alt="" />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {osAberta.nome_gerente && <p className="text-sm mt-2"><strong>Gerente:</strong> {osAberta.nome_gerente}</p>}
                {osAberta.executado_por && <p className="text-sm"><strong>Executado por:</strong> {osAberta.executado_por}</p>}
                {osAberta.data_manual && <p className="text-sm"><strong>Data:</strong> {osAberta.data_manual}</p>}
              </div>
              <div className="p-4 border-t flex gap-2">
                <button onClick={() => setOsAberta(null)} className="flex-1 py-2 border rounded-xl text-sm">Fechar</button>
                <button onClick={() => editarOS(osAberta)} className="flex-1 py-2 bg-blue-500 text-white rounded-xl text-sm">Editar</button>
                <button onClick={() => gerarPDF(osAberta)} className="flex-1 py-2 bg-orange-500 text-white rounded-xl text-sm">PDF</button>
                {isAdmin && (
                  <button onClick={() => excluirOS(osAberta.id)} className="py-2 px-3 bg-red-500 text-white rounded-xl text-sm">Excluir</button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
