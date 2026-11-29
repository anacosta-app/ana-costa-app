'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function Dashboard() {
  const [profile, setProfile] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const getProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(data)
    }
    getProfile()
  }, [router])

  if (!profile) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <p className="text-white">Carregando...</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-black text-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center font-bold">AC</div>
            <div>
              <h1 className="font-bold text-lg">Ana Costa</h1>
              <p className="text-orange-400 text-xs">Portas de Aço</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-300">{profile.full_name}</span>
            <button
              onClick={() => supabase.auth.signOut().then(() => router.push('/login'))}
              className="text-sm bg-orange-500 hover:bg-orange-600 px-4 py-2 rounded-lg"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800">Olá, {profile.full_name}</h2>
          <p className="text-orange-500 font-medium">
            {profile.role === 'ceo' ? 'CEO' : profile.role === 'gerente' ? 'Gerente' : 'Usuário'}
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={() => router.push('/lojas')}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition text-left"
          >
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mb-4">
              <span className="text-orange-500 text-xl">🏪</span>
            </div>
            <h3 className="font-semibold text-lg text-gray-800">Lojas</h3>
            <p className="text-gray-500 text-sm mt-1">Gerenciar lojas</p>
          </button>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mb-4">
              <span className="text-orange-500 text-xl">📋</span>
            </div>
            <h3 className="font-semibold text-lg text-gray-800">Ordens de Serviço</h3>
            <p className="text-gray-500 text-sm mt-1">Em breve</p>
          </div>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mb-4">
              <span className="text-orange-500 text-xl">📄</span>
            </div>
            <h3 className="font-semibold text-lg text-gray-800">Orçamentos</h3>
            <p className="text-gray-500 text-sm mt-1">Em breve</p>
          </div>
        </div>
      </main>
    </div>
  )
}
