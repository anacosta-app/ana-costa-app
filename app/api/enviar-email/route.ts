import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { numero, loja, gerente, pdfBase64, tipo } = body

    if (!numero || !pdfBase64) {
      return NextResponse.json({ error: 'Dados incompletos' }, { status: 400 })
    }

    const pdfBuffer = Buffer.from(pdfBase64, 'base64')

    const { data, error } = await resend.emails.send({
      from: 'Ana Costa Portas <portasdeacoanacosta@gmail.com>',
      to: ['portasdeacoanacosta@gmail.com'],
      subject: `${tipo === 'socorro' ? 'Socorro' : 'Ordem de Serviço'} Concluída - ${numero}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f97316;">${tipo === 'socorro' ? 'Socorro / Emergência' : 'Ordem de Serviço'} Concluída</h2>
          <p><strong>Número:</strong> ${numero}</p>
          <p><strong>Loja:</strong> ${loja || 'Não informado'}</p>
          <p><strong>Gerente:</strong> ${gerente || 'Não informado'}</p>
          <p>O relatório em PDF está em anexo.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">Ana Costa Portas de Aço Manuais e Automáticas</p>
        </div>
      `,
      attachments: [
        {
          filename: `${numero}.pdf`,
          content: pdfBuffer,
        },
      ],
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, id: data?.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao enviar email' }, { status: 500 })
  }
}
