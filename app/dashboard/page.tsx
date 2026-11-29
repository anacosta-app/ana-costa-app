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

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      
      setProfile(data)
    }
    getProfile()
  }, [router])

  if (!profile) return <div className="p-8 text-center">Carregando...</div>

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-black text-white px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">Ana Costa</h1>
          <p className="text-orange-500 text-sm">Portas de Aço</p>
        </div>
        <button
          onClick={() => supabase.auth.signOut().then(() => router.push('/login'))}
          className="text-sm text-gray-300 hover:text-white"
        >
          Sair
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <h2 className="text-2xl font-bold mb-6">Olá, {profile.full_name}</h2>
        <p className="text-gray-600 mb-8">Função: {profile.role === 'ceo' ? 'CEO' : profile.role}</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="font-semibold text-lg">Lojas</h3>
            <p className="text-gray-500 text-sm mt-1">Em breve</p>
          </div>
          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="font-semibold text-lg">Ordens de Serviço</h3>
            <p className="text-gray-500 text-sm mt-1">Em breve</p>
          </div>
          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="font-semibold text-lg">Orçamentos</h3>
            <p className="text-gray-500 text-sm mt-1">Em breve</p>
          </div>
        </div>
      </main>
    </div>
  )
}
