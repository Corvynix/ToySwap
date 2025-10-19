import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/components/auth/AuthProvider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ToySwap - Give Toys a Second Life',
  description: 'Swap toys with other families, reduce waste, and give children access to more play experiences.',
  keywords: 'toy swap, toy exchange, children toys, sustainable play, toy sharing',
  authors: [{ name: 'ToySwap Team' }],
  openGraph: {
    title: 'ToySwap - Give Toys a Second Life',
    description: 'Swap toys with other families, reduce waste, and give children access to more play experiences.',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ToySwap - Give Toys a Second Life',
    description: 'Swap toys with other families, reduce waste, and give children access to more play experiences.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
