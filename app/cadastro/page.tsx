'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function CadastroPage() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro('')
    setMensagem('')

    const { data: preCadastro } = await supabase
      .from('pre_cadastro')
      .select('*')
      .ilike('nome', nome)
      .eq('usado', false)
      .single()

    if (!preCadastro) {
      setErro('Nome não encontrado na lista de pré-cadastro')
      return
    }

    const { error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        data: {
          nome: preCadastro.nome,
          funcao: preCadastro.funcao
        }
      }
    })

    if (error) {
      setErro(error.message)
      return
    }

    await supabase
      .from('pre_cadastro')
      .update({ usado: true })
      .eq('id', preCadastro.id)

    setMensagem('Cadastro realizado! Faça login.')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <form onSubmit={handleCadastro} className="bg-white p-8 rounded-xl shadow w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6 text-center">Cadastro</h1>
        
        {erro && <p className="text-red-500 text-sm mb-4">{erro}</p>}
        {mensagem && <p className="text-green-500 text-sm mb-4">{mensagem}</p>}

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Seu nome completo"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full border rounded-lg px-4 py-2"
            required
          />
          <input
            type="email"
            placeholder="Seu e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded-lg px-4 py-2"
            required
          />
          <input
            type="password"
            placeholder="Crie uma senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="w-full border rounded-lg px-4 py-2"
            required
            minLength={6}
          />
        </div>

        <button type="submit" className="w-full mt-6 bg-orange-500 text-white py-2 rounded-lg">
          Cadastrar
        </button>

        <a href="/" className="block text-center mt-4 text-sm text-gray-500">
          Já tem conta? Faça login
        </a>
      </form>
    </div>
  )
}
