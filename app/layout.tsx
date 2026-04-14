import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'StreamPick — Decide Together',
  description: 'Swipe on movies and shows with your group. Match instantly.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black text-white antialiased">
        {children}
      </body>
    </html>
  )
}
