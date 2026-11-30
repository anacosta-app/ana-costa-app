'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const opcoesPermissao = [
  { id: 'ordens', label: 'Ordens de Serviço' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'socorro', label: 'Socorro' },
  { id: 'despesas', label: 'Despesas' },
  { id: 'lojas', label: 'Lojas' },
  { id: 'historico', label: 'Histórico' },
  { id: 'acompanhamento', label: 'Acompanhamento' },
  { id: 'pre-cadastro', label: 'Pré-cadastro' },
]

export default function PreCadastroPage() {
  const [lista, setLista] = useState<any[]>([])
  const [nome, setNome] = useState('')
  const [funcao, setFuncao] = useState('funcionario')
  const [permissoes, setPermissoes] = useState<string[]>(['ordens', 'agenda'])
  const [editando, setEditando] = useState<any | null>(null)

  useEffect(() => {
    fetchLista()
  }, [])

  const fetchLista = async () => {
    const { data } = await supabase.from('pre_cadastro').select('*').order('created_at', { ascending: false })
    setLista(data || [])
  }

  const togglePermissao = (id: string) => {
    if (permissoes.includes(id)) {
      setPermissoes(permissoes.filter(p => p !== id))
    } else {
      setPermissoes([...permissoes, id])
    }
  }

  const addNome = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (editando) {
      await supabase.from('pre_cadastro').update({ nome, funcao, permissoes }).eq('id', editando.id)
      setEditando(null)
    } else {
      await supabase.from('pre_cadastro').insert({ nome, funcao, permissoes })
    }
    
    setNome('')
    setFuncao('funcionario')
    setPermissoes(['ordens', 'agenda'])
    fetchLista()
  }

  const iniciarEdicao = (item: any) => {
    setEditando(item)
    setNome(item.nome)
    setFuncao(item.funcao)
    setPermissoes(item.permissoes || ['ordens', 'agenda'])
  }

  const cancelarEdicao = () => {
    setEditando(null)
    setNome('')
    setFuncao('funcionario')
    setPermissoes(['ordens', 'agenda'])
  }

  const excluir = async (id: string) => {
    if (confirm('Excluir este cadastro?')) {
      await supabase.from('pre_cadastro').delete().eq('id', id)
      fetchLista()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <a href="/dashboard" className="text-orange-400">← Voltar</a>
          <h1 className="font-bold">Pré-cadastro</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6">
        <form onSubmit={addNome} className="bg-white p-6 rounded-xl shadow mb-6">
          <h2 className="font-semibold mb-4">{editando ? 'Editar pessoa' : 'Adicionar pessoa'}</h2>
          
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Nome completo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full border rounded-lg px-4 py-2"
              required
            />
            
            <select
              value={funcao}
              onChange={(e) => setFuncao(e.target.value)}
              className="w-full border rounded-lg px-4 py-2"
            >
              <option value="funcionario">Funcionário</option>
              <option value="terceirizado">Terceirizado</option>
              <option value="gerente">Gerente</option>
              <option value="ceo">CEO</option>
            </select>

            <div>
              <p className="text-sm font-medium mb-2">Permissões de acesso:</p>
              <div className="grid grid-cols-2 gap-2">
                {opcoesPermissao.map((op) => (
                  <label key={op.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={permissoes.includes(op.id)}
                      onChange={() => togglePermissao(op.id)}
                      className="w-4 h-4"
                    />
                    {op.label}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            {editando && (
              <button type="button" onClick={cancelarEdicao} className="flex-1 border py-2 rounded-lg">
                Cancelar
              </button>
            )}
            <button type="submit" className="flex-1 bg-orange-500 text-white py-2 rounded-lg">
              {editando ? 'Salvar' : 'Adicionar'}
            </button>
          </div>
        </form>

        <div className="bg-white rounded-xl shadow">
          <h2 className="font-semibold p-4 border-b">Lista ({lista.length})</h2>
          {lista.map((item) => (
            <div key={item.id} className="p-4 border-b flex justify-between items-center">
              <div>
                <span className="font-medium">{item.nome}</span>
                <span className="ml-2 text-sm text-gray-500">{item.funcao}</span>
                {item.usado && <span className="ml-2 text-xs text-green-500">(cadastrado)</span>}
                <p className="text-xs text-gray-400 mt-1">
                  {item.permissoes?.join(', ') || 'sem permissões'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => iniciarEdicao(item)}
                  className="text-orange-500 text-sm"
                >
                  Editar
                </button>
                <button
                  onClick={() => excluir(item.id)}
                  className="text-red-500 text-sm"
                >
                  Excluir
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-orange-50 rounded-lg">
          <p className="text-sm">
            <strong>Link de cadastro:</strong><br/>
            <code className="bg-white px-2 py-1 rounded text-xs">https://ana-costa-app.portasdeacoanacosta.workers.dev/cadastro</code>
          </p>
        </div>
      </main>
    </div>
  )
}
