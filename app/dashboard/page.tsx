'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [role, setRole] = useState<string>('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        window.location.href = '/'
      } else {
        setUser(data.user)
        setRole(data.user.user_metadata?.funcao || 'funcionario')
      }
    })
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  if (!user) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>

  const isAdmin = role === 'ceo' || role === 'gerente'

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="font-bold text-orange-400">Ana Costa</h1>
          <div className="flex items-center gap-4">
            <span className="text-xs text-gray-400">{role}</span>
            <button onClick={handleLogout} className="text-sm text-gray-300">Sair</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <h2 className="text-2xl font-bold mb-6">Dashboard</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {isAdmin && (
            <a href="/lojas" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
              <div className="text-3xl mb-2">🏪</div>
              <h3 className="font-semibold">Lojas</h3>
            </a>
          )}
          
          <a href="/ordens" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
            <div className="text-3xl mb-2">📋</div>
            <h3 className="font-semibold">Ordens de Serviço</h3>
          </a>
          
          <a href="/agenda" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
            <div className="text-3xl mb-2">📅</div>
            <h3 className="font-semibold">Agenda</h3>
          </a>
          
          {isAdmin && (
            <a href="/historico" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
              <div className="text-3xl mb-2">📊</div>
              <h3 className="font-semibold">Histórico</h3>
            </a>
          )}
          
          {isAdmin && (
            <a href="/acompanhamento" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
              <div className="text-3xl mb-2">📈</div>
              <h3 className="font-semibold">Acompanhamento</h3>
            </a>
          )}
          
          <a href="/despesas" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
            <div className="text-3xl mb-2">💰</div>
            <h3 className="font-semibold">Despesas</h3>
          </a>
          
          {isAdmin && (
            <a href="/pre-cadastro" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
              <div className="text-3xl mb-2">👥</div>
              <h3 className="font-semibold">Pré-cadastro</h3>
            </a>
          )}
          
          {isAdmin && (
            <a href="/cadastro" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
              <div className="text-3xl mb-2">➕</div>
              <h3 className="font-semibold">Cadastro</h3>
            </a>
          )}
        </div>
      </main>
    </div>
  )
}
