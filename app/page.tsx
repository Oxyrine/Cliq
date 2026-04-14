import Link from 'next/link'

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">StreamPick</h1>
        <p className="mt-2 text-zinc-400">Stop arguing. Start watching.</p>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-4">
        <Link
          href="/room/create"
          className="rounded-xl bg-white px-6 py-4 text-center text-lg font-semibold text-black transition hover:bg-zinc-200"
        >
          Create Room
        </Link>
        <Link
          href="/room/join"
          className="rounded-xl border border-zinc-700 px-6 py-4 text-center text-lg font-semibold text-white transition hover:border-zinc-500"
        >
          Join Room
        </Link>
      </div>
    </main>
  )
}
