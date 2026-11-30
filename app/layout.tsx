import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ana Costa Portas de Aço',
  description: 'Sistema de gestão interno',
  icons: {
    icon: '/logo2.png',
    apple: '/logo2.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="icon" href="/logo2.png" />
        <link rel="apple-touch-icon" href="/logo2.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <meta name="apple-mobile-web-app-title" content="Ana Costa" />
      </head>
      <body>{children}</body>
    </html>
  )
}
