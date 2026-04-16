import type { Metadata } from 'next'
import './globals.css'
import Grainient from '@/components/Grainient'
import { GlassFilter } from '@/components/ui/liquid-glass'
import { Syne } from 'next/font/google'

const syne = Syne({ subsets: ['latin'], weight: ['400', '600', '700', '800'] })

export const metadata: Metadata = {
  title: 'Cliq — Decide Together',
  description: 'Swipe on movies and shows with your group. Match instantly.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${syne.className} min-h-screen text-white antialiased font-semibold`}>
        <GlassFilter />
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: -1 }}>
          <Grainient
            color1="#C084FC"
            color2="#3B0764"
            color3="#7C3AED"
            timeSpeed={0.25}
            grainAmount={0.08}
            contrast={1.4}
            saturation={1.2}
          />
        </div>
        {children}
      </body>
    </html>
  )
}
