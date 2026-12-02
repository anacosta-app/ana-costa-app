import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const { numero, loja, gerente } = await request.json()

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`
    },
    body: JSON.stringify({
      from: 'Ana Costa <onboarding@resend.dev>',
      to: 'portasdeacoanacosta@gmail.com',
      subject: `OS Concluída - ${numero}`,
      html: `
        <h2>Ordem de Serviço Concluída</h2>
        <p><strong>Número:</strong> ${numero}</p>
        <p><strong>Loja:</strong> ${loja}</p>
        <p><strong>Gerente:</strong> ${gerente}</p>
        <p>A OS foi concluída e está disponível no app.</p>
      `
    })
  })

  return NextResponse.json({ ok: true })
}
