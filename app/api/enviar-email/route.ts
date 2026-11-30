import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const { numero, loja, email } = await request.json()
  
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: 'Ana Costa <onboarding@resend.dev>',
      to: email || 'portasdeacoanacosta@gmail.com',
      subject: `OS ${numero} - ${loja}`,
      html: `<h2>Nova Ordem de Serviço</h2><p>Número: ${numero}</p><p>Loja: ${loja}</p><p>Acesse o app para ver os detalhes.</p>`
    })
  })
  
  const data = await res.json()
  return NextResponse.json(data)
}
