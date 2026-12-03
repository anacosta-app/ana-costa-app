'use client'
import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { jsPDF } from 'jspdf'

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
        const role = data.user.user_metadata?.funcao || ''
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
    const { data, error } = await supabase.from('tipos_servico').select('*').order('nome')
    if (!error && data) {
      setTiposServico(data)
    }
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
      query = query.or(`criado_por.eq.${currentNome},executado_por.eq.${currentNome}`)
    }

    const { data } = await query
    setOrdens(data || [])
  }

  const lojasFiltradas = lojas.filter(l => 
    l.nome.toLowerCase().includes(buscaLoja.toLowerCase()) ||
    (l.endereco || '').toLowerCase().includes(buscaLoja.toLowerCase())
  )

  const ordensFiltradas = ordens.filter(os => 
    (os.numero || '').toLowerCase().includes(buscaOS.toLowerCase()) ||
    (os.lojas?.nome || '').toLowerCase().includes(buscaOS.toLowerCase()) ||
    (os.lojas?.endereco || '').toLowerCase().includes(buscaOS.toLowerCase())
  )

  const isAdmin = userRole === 'ceo' || userRole === 'gerente'

  const addTipoServico = async () => {
    if (!novoTipo.trim()) return
    const { error } = await supabase.from('tipos_servico').insert({ nome: novoTipo.trim() })
    if (error) {
      setMensagem('Erro ao salvar serviço: ' + error.message)
      setTimeout(() => setMensagem(''), 4000)
      return
    }
    setNovoTipo('')
    setMensagem('Serviço adicionado!')
    setTimeout(() => setMensagem(''), 2000)
    fetchTiposServico()
  }

  const excluirTipoServico = async (id: string) => {
    await supabase.from('tipos_servico').delete().eq('id', id)
    fetchTiposServico()
  }

  const addItem = () => {
    setItens([...itens, { descricao: '', local: '', fotos: [], feito: false }])
  }

  const removeItem = (index: number) => {
    if (itens.length > 1) {
      setItens(itens.filter((_, i) => i !== index))
    }
  }

  const updateItem = (index: number, field: keyof ItemServico, value: any) => {
    const novos = [...itens]
    novos[index] = { ...novos[index], [field]: value }
    setItens(novos)
  }

  const addFotoItem = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    for (let i = 0; i < files.length; i++) {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const base64 = ev.target?.result as string
        setItens(prev => {
          const novos = [...prev]
          novos[index] = { ...novos[index], fotos: [...novos[index].fotos, base64] }
          return novos
        })
      }
      reader.readAsDataURL(files[i])
    }
  }

  const removeFotoItem = (itemIndex: number, fotoIndex: number) => {
    const novos = [...itens]
    novos[itemIndex].fotos = novos[itemIndex].fotos.filter((_, i) => i !== fotoIndex)
    if (novos[itemIndex].fotos.length === 0) {
      novos[itemIndex].feito = false
    }
    setItens(novos)
  }

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top
    ctx.lineTo(x, y)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  const stopDraw = () => {
    setIsDrawing(false)
    const canvas = canvasRef.current
    if (canvas) setAssinatura(canvas.toDataURL())
  }

  const clearAssinatura = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
    setAssinatura(null)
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

  const addLogoWatermark = async (doc: jsPDF) => {
    try {
      const response = await fetch('/logo-ana-costa.png')
      const blob = await response.blob()
      const reader = new FileReader()
      return new Promise<void>((resolve) => {
        reader.onloadend = () => {
          const base64 = reader.result as string
          const pageWidth = doc.internal.pageSize.getWidth()
          const pageHeight = doc.internal.pageSize.getHeight()
          doc.saveGraphicsState()
          doc.setGState(new (doc as any).GState({ opacity: 0.08 }))
          const logoWidth = 80
          const logoHeight = 80
          const x = (pageWidth - logoWidth) / 2
          const y = (pageHeight - logoHeight) / 2
          doc.addImage(base64, 'PNG', x, y, logoWidth, logoHeight)
          doc.restoreGraphicsState()
          resolve()
        }
        reader.readAsDataURL(blob)
      })
    } catch (e) {}
  }

  const gerarPDF = async (os: any) => {
    const doc = new jsPDF()
    await addLogoWatermark(doc)

    doc.setFontSize(15)
    doc.setFont('helvetica', 'bold')
    doc.text('RELATÓRIO', 105, 48, { align: 'center' })

    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text('Nº ' + (os.numero || ''), 105, 55, { align: 'center' })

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
    }

    if (os.observacoes) {
      if (y > 240) {
        doc.addPage()
        await addLogoWatermark(doc)
        y = 20
      }
      doc.setFont('helvetica', 'bold')
      doc.text('Observações:', 15, y)
      doc.setFont('helvetica', 'normal')
      doc.text(os.observacoes, 15, y + 6)
      y += 12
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

    doc.save((os.numero || 'relatorio') + '.pdf')
  }

  const uploadFotosItem = async (osId: string, itemIndex: number, fotos: string[]) => {
    const urls: string[] = []
    for (let i = 0; i < fotos.length; i++) {
      try {
        if (fotos[i].startsWith('http')) {
          urls.push(fotos[i])
          continue
        }
        const response = await fetch(fotos[i])
        const blob = await response.blob()
        const fileName = osId + '/item' + itemIndex + '-' + Date.now() + '-' + i + '.jpg'
        const { data, error } = await supabase.storage.from('fotos-os').upload(fileName, blob, { upsert: true, contentType: 'image/jpeg' })
        if (data && !error) {
          const { data: urlData } = supabase.storage.from('fotos-os').getPublicUrl(fileName)
          if (urlData?.publicUrl) urls.push(urlData.publicUrl)
        }
      } catch (e) {}
    }
    return urls
  }

  const addOrdem = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    setMensagem('Salvando...')

    try {
      let selectedLojaId = lojaId

      if (novaLoja && nomeLoja && isAdmin) {
        const { data } = await supabase.from('lojas').insert({
          nome: 'OXXO - ' + nomeLoja,
          endereco: enderecoLoja,
          cidade: cidadeLoja
        }).select().single()
        if (data) {
          selectedLojaId = data.id
          fetchLojas()
        }
      }

      if (!selectedLojaId) {
        setMensagem('Selecione uma loja')
        setSalvando(false)
        return
      }

      if (editandoId) {
        const itensComFotos = []
        for (let i = 0; i < itens.length; i++) {
          const item = itens[i]
          if (item.descricao.trim() || item.fotos.length > 0) {
            const urls = await uploadFotosItem(editandoId, i, item.fotos)
            itensComFotos.push({
              descricao: item.descricao,
              local: item.local,
              fotos: urls,
              feito: item.feito
            })
          }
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
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-black text-white px-4 py-3">
        <div className="flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Ordens de Serviço</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <div className="p-4">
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
                  <span>Tipos de Serviço ({tiposServico.length})</span>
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
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {tiposServico.map((t) => (
                        <div key={t.id} className="flex justify-between items-center py-1 border-b">
                          <span className="text-sm">{t.nome}</span>
                          <button 
                            type="button" 
                            onClick={() => excluirTipoServico(t.id)}
                            className="text-red-400 text-sm px-2"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {tiposServico.length === 0 && (
                        <p className="text-sm text-gray-400">Nenhum serviço cadastrado ainda</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={addOrdem} className="bg-white rounded-2xl shadow-sm mb-4 p-4">
              <h2 className="font-semibold mb-4">{editandoId ? 'Editar Ordem de Serviço' : 'Nova Ordem de Serviço'}</h2>

              <div className="space-y-3">
                {isAdmin && !editandoId && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={novaLoja} onChange={(e) => setNovaLoja(e.target.checked)} />
                    Cadastrar nova loja
                  </label>
                )}

                {novaLoja && isAdmin ? (
                  <>
                    <input type="text" placeholder="Nome da loja" value={nomeLoja} onChange={(e) => setNomeLoja(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                    <input type="text" placeholder="Endereço" value={enderecoLoja} onChange={(e) => setEnderecoLoja(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                    <input type="text" placeholder="Cidade" value={cidadeLoja} onChange={(e) => setCidadeLoja(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="Buscar loja por nome ou endereço..."
                      value={buscaLoja}
                      onChange={(e) => setBuscaLoja(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <select value={lojaId} onChange={(e) => setLojaId(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                      <option value="">Selecione a loja</option>
                      {lojasFiltradas.map((l) => (
                        <option key={l.id} value={l.id}>{l.nome} - {l.endereco}</option>
                      ))}
                    </select>
                  </>
                )}

                <div className="border-t pt-3 mt-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-sm">Serviços</span>
                    <button type="button" onClick={addItem} className="text-orange-500 text-sm">+ Adicionar</button>
                  </div>

                  {itens.map((item, index) => (
                    <div key={index} className="border rounded-xl p-3 mb-3">
                      <div className="flex items-center gap-2 mb-2">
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
                          <button type="button" onClick={() => removeItem(index)} className="text-red-400">×</button>
                        )}
                      </div>

                      <input
                        type="text"
                        placeholder="Local (opcional)"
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
                            onChange={(e) => addFotoItem(index, e)}
                            className="hidden"
                          />
                        </label>
                        <label className="bg-gray-600 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer inline-block">
                          Escolher Fotos
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => addFotoItem(index, e)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {item.fotos.length > 0 && (
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {item.fotos.map((foto, fotoIndex) => (
                            <div key={fotoIndex} className="relative">
                              <img src={foto} className="w-16 h-16 object-cover rounded" />
                              <button type="button" onClick={() => removeFotoItem(index, fotoIndex)} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs">×</button>
                            </div>
                          ))}
                        </div>
                      )}

                      <label className="flex items-center gap-2 mt-2 text-sm">
                        <input 
                          type="checkbox" 
                          checked={item.feito} 
                          disabled={item.fotos.length === 0}
                          onChange={(e) => updateItem(index, 'feito', e.target.checked)} 
                        />
                        Feito {item.fotos.length === 0 && <span className="text-gray-400 text-xs">(precisa de foto)</span>}
                      </label>
                    </div>
                  ))}
                </div>

                <input type="text" placeholder="Nome do gerente" value={nomeGerente} onChange={(e) => setNomeGerente(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                <input type="text" placeholder="Executado por" value={executadoPor} onChange={(e) => setExecutadoPor(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />

                <textarea placeholder="Observações" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />

                <div>
                  <p className="text-sm mb-1">Assinatura do gerente:</p>
                  <canvas
                    ref={canvasRef}
                    width={300}
                    height={100}
                    className="border rounded-lg bg-white w-full"
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                  />
                  <button type="button" onClick={clearAssinatura} className="text-sm text-gray-500 mt-1">Limpar</button>
                </div>
              </div>

              <button type="submit" disabled={salvando} className="w-full mt-4 bg-orange-500 text-white py-3 rounded-xl font-medium disabled:opacity-50">
                {salvando ? 'Salvando...' : editandoId ? 'Salvar Alterações' : 'Criar OS'}
              </button>
              {editandoId && (
                <button type="button" onClick={() => { setEditandoId(null); setItens([{ descricao: '', local: '', fotos: [], feito: false }]) }} className="w-full mt-2 py-2 border rounded-xl text-sm">Cancelar</button>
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
                      <p className="font-medium">{item.descricao || 'Serviço'}</p>
                      {item.local && <p className="text-sm text-gray-500">Local: {item.local}</p>}
                      {item.feito && <span className="text-xs text-green-600">✓ Feito</span>}
                    </div>
                  </div>
                  {item.fotos?.length > 0 && (
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {item.fotos.map((foto: string, fotoIndex: number) => (
                        <img key={fotoIndex} src={foto} className="w-20 h-20 object-cover rounded" />
                      ))}
                    </div>
                  )}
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
      </div>
    </div>
  )
}
