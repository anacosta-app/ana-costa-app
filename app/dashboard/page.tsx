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

  if (!user) return <div className="min-h-screen flex items-center justify-center bg-gray-50">Carregando...</div>

  const isAdmin = role === 'ceo' || role === 'gerente'

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white px-6 py-3">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="/logo2.png" alt="Ana Costa" className="h-12" />
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs bg-orange-500 px-2 py-1 rounded">{role}</span>
            <button onClick={handleLogout} className="text-sm text-gray-300 hover:text-white">Sair</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Dashboard</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {isAdmin && (
            <a href="/lojas" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
              <div className="text-3xl mb-2">🏪</div>
              <h3 className="font-semibold text-gray-800">Lojas</h3>
            </a>
          )}
          
          <a href="/ordens" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
            <div className="text-3xl mb-2">📋</div>
            <h3 className="font-semibold text-gray-800">Ordens de Serviço</h3>
          </a>
          
          <a href="/agenda" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
            <div className="text-3xl mb-2">📅</div>
            <h3 className="font-semibold text-gray-800">Agenda</h3>
          </a>
          
          {role !== 'terceirizado' && (
            <a href="/socorro" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-red-500">
              <div className="text-3xl mb-2">🚨</div>
              <h3 className="font-semibold text-gray-800">Socorro</h3>
            </a>
          )}
          
          {isAdmin && (
            <a href="/historico" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
              <div className="text-3xl mb-2">📊</div>
              <h3 className="font-semibold text-gray-800">Histórico</h3>
            </a>
          )}
          
          {isAdmin && (
            <a href="/acompanhamento" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
              <div className="text-3xl mb-2">📈</div>
              <h3 className="font-semibold text-gray-800">Acompanhamento</h3>
            </a>
          )}
          
          {role !== 'terceirizado' && (
            <a href="/despesas" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
              <div className="text-3xl mb-2">💰</div>
              <h3 className="font-semibold text-gray-800">Despesas</h3>
            </a>
          )}
          
          {isAdmin && (
            <a href="/pre-cadastro" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
              <div className="text-3xl mb-2">👥</div>
              <h3 className="font-semibold text-gray-800">Pré-cadastro</h3>
            </a>
          )}
          
          {isAdmin && (
            <a href="/cadastro" className="bg-white p-6 rounded-2xl shadow hover:shadow-lg transition border-l-4 border-orange-500">
              <div className="text-3xl mb-2">➕</div>
              <h3 className="font-semibold text-gray-800">Cadastro</h3>
            </a>
          )}
        </div>
      </main>
    </div>
  )
}
