'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useRoom } from '@/context/RoomProvider'
import { deleteRoom } from '@/lib/room'
import { clearIdentity } from '@/lib/identity'
import type { RunnerUp } from '@/types'

function ShareButton({ runnersUp }: { runnersUp: RunnerUp[] }) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const text =
      'Cliq runners-up: ' +
      runnersUp.map((r, i) => `${i + 2}. ${r.title}`).join(' · ')
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ text })
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <button
      onClick={handleShare}
      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-800/50 py-2 text-xs font-medium text-zinc-400 transition hover:bg-zinc-800 active:scale-95"
    >
      {copied ? 'Copied!' : 'Share runners-up'}
    </button>
  )
}

function ExportButton() {
  const [label, setLabel] = useState('Export My Likes')
  const likes =
    typeof window !== 'undefined'
      ? (JSON.parse(
          sessionStorage.getItem('cp_liked_titles') ?? '[]'
        ) as Array<{ title: string; year: string }>)
      : []

  if (likes.length === 0) return null

  async function handleExport() {
    const text =
      'My Cliq picks: ' +
      likes.map((l) => `${l.title} (${l.year})`).join(' · ')
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch {
        // user cancelled or share not supported — fall through to clipboard
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      setLabel('Copied!')
      setTimeout(() => setLabel('Export My Likes'), 2000)
    }
  }

  return (
    <button
      onClick={handleExport}
      className="mt-2 w-full max-w-xs rounded-2xl border border-zinc-700 bg-zinc-800 py-3 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 active:scale-95"
    >
      {label}
    </button>
  )
}

export function MatchScreen() {
  const { match, roomCode, isHost } = useRoom()
  const router = useRouter()
  const confettiRef = useRef(false)

  useEffect(() => {
    if (confettiRef.current || !match) return
    confettiRef.current = true

    let fire: ((opts: Record<string, unknown>) => void) | undefined

    import('canvas-confetti').then((mod) => {
      fire = (mod.default ?? mod) as (opts: Record<string, unknown>) => void
      const duration = 3000
      const end = Date.now() + duration

      const frame = () => {
        fire?.({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#a855f7', '#ec4899', '#6366f1'] })
        fire?.({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#a855f7', '#ec4899', '#6366f1'] })
        if (Date.now() < end) requestAnimationFrame(frame)
      }
      frame()
    })
  }, [match])

  async function handlePickAnother() {
    if (isHost) await deleteRoom(roomCode)
    clearIdentity()
    router.replace('/')
  }

  if (!match) return null

  const stars = Math.round(match.rating / 2)

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-4 py-10 text-white">
      {/* Header */}
      <div className="text-center">
        <p className="text-4xl">🎉</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">It&apos;s a Match!</h1>
        <p className="mt-1 text-sm text-zinc-400">Everyone agrees on tonight&apos;s pick</p>
      </div>

      {/* Poster */}
      {match.poster && (
        <div className="w-48 overflow-hidden rounded-2xl shadow-2xl shadow-purple-900/40 ring-2 ring-purple-500/30">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={match.poster}
            alt={match.title}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Title + rating */}
      <div className="text-center">
        <h2 className="text-xl font-semibold">{match.title}</h2>
        <p className="mt-1 text-sm text-yellow-400">
          {'★'.repeat(Math.max(0, stars))}{'☆'.repeat(Math.max(0, 5 - stars))}
          <span className="ml-1 text-zinc-400">({match.rating.toFixed(1)})</span>
        </p>
      </div>

      {/* Overview */}
      {match.overview && (
        <p className="max-w-sm text-center text-sm leading-relaxed text-zinc-300">
          {match.overview.length > 200 ? match.overview.slice(0, 200) + '…' : match.overview}
        </p>
      )}

      {/* Watch providers */}
      {match.watchOn.length > 0 && (
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-zinc-500">Stream on</p>
          <p className="mt-1 text-sm font-semibold text-purple-300">
            {match.watchOn.join(' · ')}
          </p>
        </div>
      )}

      {/* Runners-up accordion */}
      {match.runnersUp && match.runnersUp.length > 0 && (
        <details className="w-full max-w-sm">
          <summary className="cursor-pointer list-none text-center text-sm text-zinc-500 transition hover:text-zinc-400">
            Also in the running ({match.runnersUp.length}) ›
          </summary>
          <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            {match.runnersUp.map((runner, i) => (
              <div key={runner.tmdbId} className="flex items-center gap-3">
                {runner.poster && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={runner.poster}
                    alt={runner.title}
                    className="h-14 w-10 flex-shrink-0 rounded-lg object-cover"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-white">{runner.title}</p>
                  <p className="mt-0.5 text-xs text-yellow-400">★ {runner.rating.toFixed(1)}</p>
                </div>
                <span className="text-xs text-zinc-600">#{i + 2}</span>
              </div>
            ))}
            <ShareButton runnersUp={match.runnersUp} />
          </div>
        </details>
      )}

      <ExportButton />

      {/* CTA */}
      <button
        onClick={handlePickAnother}
        className="mt-4 w-full max-w-xs rounded-2xl border border-zinc-700 bg-zinc-800 py-3 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 active:scale-95"
      >
        Pick Another Night
      </button>
    </div>
  )
}
