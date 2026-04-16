import Link from 'next/link'
import { GooeyText } from '@/components/ui/gooey-text-morphing'
import { GlassEffect } from '@/components/ui/liquid-glass'

export default function LandingPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-6">
      <p className="absolute top-6 text-sm font-bold uppercase tracking-[0.3em] text-white/40">cliq</p>

      <GooeyText
        texts={["Stop arguing.", "Start watching.", "Swipe together.", "Match instantly."]}
        morphTime={0.7}
        cooldownTime={1.2}
        className="h-56 w-full max-w-lg"
        textClassName="font-extrabold text-white"
      />

      <div className="mt-4 flex w-full max-w-sm flex-col gap-3">
        <GlassEffect className="rounded-2xl w-full">
          <Link href="/room/create" className="block w-full px-6 py-4 text-center text-lg font-semibold text-white">
            Create Room
          </Link>
        </GlassEffect>
        <GlassEffect className="rounded-2xl w-full">
          <Link href="/room/join" className="block w-full px-6 py-4 text-center text-lg font-semibold text-white/80">
            Join Room
          </Link>
        </GlassEffect>
      </div>
    </main>
  )
}
