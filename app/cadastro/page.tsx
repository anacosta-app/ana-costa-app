'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function CadastroPage() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro('')
    setLoading(true)

    // Busca todos os pré-cadastros não usados
    const { data: preCadastros, error: fetchError } = await supabase
      .from('pre_cadastro')
      .select('*')
      .eq('usado', false)

    if (fetchError) {
      setErro('Erro ao buscar cadastro. Tente novamente.')
      setLoading(false)
      return
    }

    // Procura o nome ignorando maiúsculas/minúsculas e espaços
    const nomeNormalizado = nome.toLowerCase().trim()
    const preCadastro = preCadastros?.find(
      (p: any) => p.nome.toLowerCase().trim() === nomeNormalizado
    )

    if (!preCadastro) {
      setErro('Nome não encontrado no pré-cadastro. Verifique se digitou exatamente igual.')
      setLoading(false)
      return
    }

    // Cria o usuário
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        data: {
          nome: preCadastro.nome,
          funcao: preCadastro.funcao,
          permissoes: preCadastro.permissoes || []
        }
      }
    })

    if (authError) {
      setErro(authError.message)
      setLoading(false)
      return
    }

    // Marca como usado no pré-cadastro
    await supabase
      .from('pre_cadastro')
      .update({ usado: true })
      .eq('id', preCadastro.id)

    setSucesso(true)
    setLoading(false)
  }

  if (sucesso) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-black to-gray-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
          <img src="/logo2.png" alt="Ana Costa" className="h-20 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-green-600 mb-4">Cadastro realizado!</h1>
          <p className="text-gray-600 mb-6">Agora você pode entrar no app.</p>
          <a href="/" className="bg-orange-500 text-white px-6 py-3 rounded-xl inline-block">
            Ir para o login
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-black to-gray-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-6">
          <img src="/logo2.png" alt="Ana Costa" className="h-20 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-800">Cadastro</h1>
          <p className="text-gray-500 text-sm">Primeiro acesso</p>
        </div>

        <form onSubmit={handleCadastro} className="space-y-4">
          {erro && (
            <div className="bg-red-50 text-red-500 text-sm p-3 rounded-lg text-center">
              {erro}
            </div>
          )}

          <div>
            <label className="text-sm text-gray-600 mb-1 block">Nome completo</label>
            <input
              type="text"
              placeholder="Digite seu nome exatamente como foi cadastrado"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div>
            <label className="text-sm text-gray-600 mb-1 block">E-mail</label>
            <input
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div>
            <label className="text-sm text-gray-600 mb-1 block">Senha</label>
            <input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500"
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 text-white py-3 rounded-xl font-medium hover:bg-orange-600 transition disabled:opacity-50"
          >
            {loading ? 'Cadastrando...' : 'Cadastrar'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <a href="/" className="text-sm text-gray-500 hover:text-orange-500">
            Já tem conta? Entrar
          </a>
        </div>
      </div>
    </div>
  )
}
