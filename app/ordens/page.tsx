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
  const [observacoes, setObservacoes] = useState('')
  const [nomeGerente, setNomeGerente] = useState('')
  const [executadoPor, setExecutadoPor] = useState('')
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [itens, setItens] = useState([{ descricao: '', local: '', fotos: [] as string[], feito: false }])
  const [userRole, setUserRole] = useState('')
  const [userName, setUserName] = useState('')
  const [mensagem, setMensagem] = useState('')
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
      }
    })
    carregarDados()
  }, [])

  const carregarDados = async () => {
    const { data: lojasData } = await supabase.from('lojas').select('*').order('nome')
    setLojas(lojasData || [])

    const { data: tiposData } = await supabase.from('tipos_servico').select('*').order('nome')
    setTiposServico(tiposData || [])

    const { data: osData } = await supabase.from('ordens_servico').select('*, lojas(nome, endereco)').order('created_at', { ascending: false })
    setOrdens(osData || [])
  }

  const isAdmin = userRole === 'ceo' || userRole === 'gerente'

  const addTipo = async () => {
    if (!novoTipo.trim()) return
    await supabase.from('tipos_servico').insert({ nome: novoTipo.trim() })
    setNovoTipo('')
    carregarDados()
  }

  const addItem = () => {
    setItens([...itens, { descricao: '', local: '', fotos: [], feito: false }])
  }

  const updateItem = (index: number, field: string, value: any) => {
    const novos = [...itens]
    novos[index] = { ...novos[index], [field]: value }
    setItens(novos)
  }

  const addFoto = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string
      const novos = [...itens]
      novos[index].fotos.push(base64)
      setItens(novos)
    }
    reader.readAsDataURL(file)
  }

  const startDraw = (e: any) => {
    setIsDrawing(true)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = e.touches ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = e.touches ? e.touches[0].clientY - rect.top : e.clientY - rect.top
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: any) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = e.touches ? e.touches[0].clientX - rect.left : e.clientX - rect.left
    const y = e.touches ? e.touches[0].clientY - rect.top : e.clientY - rect.top
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const stopDraw = () => {
    setIsDrawing(false)
    if (canvasRef.current) setAssinatura(canvasRef.current.toDataURL())
  }

  const gerarPDF = (os: any) => {
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('RELATÓRIO', 105, 20, { align: 'center' })
    doc.setFontSize(12)
    doc.text('Nº ' + (os.numero || ''), 105, 28, { align: 'center' })
    doc.text(os.lojas?.nome || '', 15, 40)
    doc.text(os.lojas?.endereco || '', 15, 48)
    
    let y = 60
    os.itens?.forEach((item: any, i: number) => {
      doc.text((i+1) + '. ' + (item.descricao || 'Serviço'), 15, y)
      y += 8
    })

    if (os.nome_gerente) {
      doc.text('Gerente: ' + os.nome_gerente, 15, y + 10)
    }
    doc.save((os.numero || 'os') + '.pdf')
  }

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lojaId) {
      setMensagem('Selecione uma loja')
      return
    }

    const numero = 'OS-' + Date.now().toString().slice(-6)
    const { data } = await supabase.from('ordens_servico').insert({
      loja_id: lojaId,
      numero,
      observacoes,
      nome_gerente: nomeGerente,
      executado_por: executadoPor,
      assinatura,
      criado_por: userName,
      itens: itens.filter(i => i.descricao)
    }).select().single()

    if (data) {
      setMensagem('OS criada!')
      setItens([{ descricao: '', local: '', fotos: [], feito: false }])
      setObservacoes('')
      setNomeGerente('')
      setExecutadoPor('')
      carregarDados()
    }
  }

  const lojasFiltradas = lojas.filter(l => 
    l.nome?.toLowerCase().includes(buscaLoja.toLowerCase()) ||
    l.endereco?.toLowerCase().includes(buscaLoja.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white p-4">
        <a href="/dashboard" className="text-orange-400">← Voltar</a>
        <h1 className="text-center font-bold">Ordens de Serviço</h1>
      </header>

      <div className="p-4">
        {mensagem && <div className="bg-green-100 p-3 rounded mb-4 text-center">{mensagem}</div>}

        {isAdmin && (
          <div className="bg-white rounded-xl p-4 mb-4">
            <button onClick={() => setMostrarTipos(!mostrarTipos)} className="font-semibold w-full text-left">
              Tipos de Serviço ({tiposServico.length}) {mostrarTipos ? '▲' : '▼'}
            </button>
            {mostrarTipos && (
              <div className="mt-3">
                <div className="flex gap-2">
                  <input value={novoTipo} onChange={e => setNovoTipo(e.target.value)} placeholder="Novo serviço" className="flex-1 border rounded px-3 py-2" />
                  <button onClick={addTipo} className="bg-orange-500 text-white px-4 rounded">Add</button>
                </div>
                <div className="mt-2 max-h-40 overflow-auto">
                  {tiposServico.map(t => (
                    <div key={t.id} className="py-1 border-b text-sm">{t.nome}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={salvar} className="bg-white rounded-xl p-4 mb-4">
          <h2 className="font-semibold mb-3">Nova OS</h2>
          
          <input value={buscaLoja} onChange={e => setBuscaLoja(e.target.value)} placeholder="Buscar loja..." className="w-full border rounded px-3 py-2 mb-2" />
          <select value={lojaId} onChange={e => setLojaId(e.target.value)} className="w-full border rounded px-3 py-2 mb-3">
            <option value="">Selecione a loja</option>
            {lojasFiltradas.map(l => (
              <option key={l.id} value={l.id}>{l.nome} - {l.endereco}</option>
            ))}
          </select>

          {itens.map((item, i) => (
            <div key={i} className="border rounded p-3 mb-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-orange-100 text-orange-600 w-7 h-7 rounded-full flex items-center justify-center text-sm">{i+1}</span>
                {tiposServico.length > 0 ? (
                  <select value={item.descricao} onChange={e => updateItem(i, 'descricao', e.target.value)} className="flex-1 border rounded px-2 py-1">
                    <option value="">Selecione o serviço</option>
                    {tiposServico.map(t => <option key={t.id} value={t.nome}>{t.nome}</option>)}
                  </select>
                ) : (
                  <input value={item.descricao} onChange={e => updateItem(i, 'descricao', e.target.value)} placeholder="Serviço" className="flex-1 border rounded px-2 py-1" />
                )}
              </div>
              <input value={item.local} onChange={e => updateItem(i, 'local', e.target.value)} placeholder="Local" className="w-full border rounded px-2 py-1 mb-2 text-sm" />
              <label className="bg-orange-500 text-white px-3 py-1 rounded text-sm cursor-pointer inline-block">
                Tirar Foto
                <input type="file" accept="image/*" capture="environment" onChange={e => addFoto(i, e)} className="hidden" />
              </label>
              {item.fotos.length > 0 && <span className="ml-2 text-sm text-green-600">{item.fotos.length} foto(s)</span>}
              <label className="flex items-center gap-2 mt-2 text-sm">
                <input type="checkbox" checked={item.feito} disabled={item.fotos.length === 0} onChange={e => updateItem(i, 'feito', e.target.checked)} />
                Feito
              </label>
            </div>
          ))}
          <button type="button" onClick={addItem} className="text-orange-500 text-sm mb-3">+ Adicionar serviço</button>

          <input value={nomeGerente} onChange={e => setNomeGerente(e.target.value)} placeholder="Nome do gerente" className="w-full border rounded px-3 py-2 mb-2" />
          <input value={executadoPor} onChange={e => setExecutadoPor(e.target.value)} placeholder="Executado por" className="w-full border rounded px-3 py-2 mb-2" />
          <textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} placeholder="Observações" className="w-full border rounded px-3 py-2 mb-2" rows={2} />

          <div className="mb-3">
            <p className="text-sm mb-1">Assinatura:</p>
            <canvas ref={canvasRef} width={280} height={80} className="border rounded w-full" onMouseDown={startDraw} onMouseMove={draw} onMouseUp={stopDraw} onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={stopDraw} />
          </div>

          <button type="submit" className="w-full bg-orange-500 text-white py-3 rounded-xl font-medium">Criar OS</button>
        </form>

        <div className="space-y-2">
          {ordens.map(os => (
            <div key={os.id} className="bg-white rounded-xl p-4">
              <div className="flex justify-between">
                <div>
                  <p className="font-semibold">{os.numero}</p>
                  <p className="text-sm text-gray-500">{os.lojas?.nome}</p>
                  <p className="text-xs text-gray-400">{os.lojas?.endereco}</p>
                </div>
                <button onClick={() => gerarPDF(os)} className="text-orange-500 text-sm">PDF</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
