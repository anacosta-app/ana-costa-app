import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json({ error: 'Erro' }, { status: 500 })
  }
}
