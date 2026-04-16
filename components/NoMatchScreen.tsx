'use client'

import { useState } from 'react'
import { useRoom } from '@/context/RoomProvider'
import { dropToCasual, resetForNewFilters, writeMatch } from '@/lib/room'
import { checkCasualMatch } from '@/lib/match'
import { get, ref } from 'firebase/database'
import { db } from '@/lib/firebase'
import type { TMDbTitle, RoomMatch } from '@/types'
import { getWatchProviders, getTitleName, getPosterUrl } from '@/lib/tmdb'

export function NoMatchScreen() {
  const { roomCode, isHost, users, mode } = useRoom()
  const [loading, setLoading] = useState<'lower' | 'change' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleLowerStandards() {
    setLoading('lower')
    setError(null)
    try {
      // Drop to casual mode
      await dropToCasual(roomCode)

      // Re-check past swipes with casual threshold
      const snap = await get(ref(db, `rooms/${roomCode}/likes`))
      if (!snap.exists()) {
        // No likes at all — nothing to recalculate, stay on no-match
        setLoading(null)
        return
      }

      const allLikes = snap.val() as Record<string, Record<string, true>>
      const userCount = users.length

      const candidates = Object.entries(allLikes)
        .filter(([, likes]) => checkCasualMatch(likes, userCount))
        .map(([id]) => Number(id))

      if (candidates.length === 0) {
        // Still no casual match — reset to swiping with fresh filters
        await resetForNewFilters(roomCode)
        setLoading(null)
        return
      }

      // Build titlesById from all liked entries (we need genre info)
      // We'll fetch each needed title from TMDB by id via a simple map approach
      // Since we stored TMDb data in likes (only the boolean), we need another approach:
      // We can't recover genre_ids from Firebase alone. Use casual pick by like count instead.
      // Pick the candidate with the most likes.
      let bestId = candidates[0]
      let bestCount = Object.keys(allLikes[bestId] ?? {}).length
      for (let i = 1; i < candidates.length; i++) {
        const count = Object.keys(allLikes[candidates[i]] ?? {}).length
        if (count > bestCount) {
          bestId = candidates[i]
          bestCount = count
        }
      }

      // Fetch watch providers for winner
      const watchOn = await getWatchProviders(bestId, 'movie')

      // Fetch title details from TMDb proxy
      const res = await fetch(`/api/tmdb/movie/${bestId}?language=en-US`)
      let winnerTitle: TMDbTitle | null = null
      if (res.ok) {
        const data = await res.json()
        winnerTitle = {
          id: data.id,
          title: data.title,
          name: data.name,
          genre_ids: (data.genres ?? []).map((g: { id: number }) => g.id),
          poster_path: data.poster_path ?? '',
          vote_average: data.vote_average ?? 0,
          overview: data.overview ?? '',
          media_type: 'movie',
        }
      }

      // Try TV if movie fetch failed
      if (!winnerTitle) {
        const tvRes = await fetch(`/api/tmdb/tv/${bestId}?language=en-US`)
        if (tvRes.ok) {
          const data = await tvRes.json()
          winnerTitle = {
            id: data.id,
            title: data.title,
            name: data.name,
            genre_ids: (data.genres ?? []).map((g: { id: number }) => g.id),
            poster_path: data.poster_path ?? '',
            vote_average: data.vote_average ?? 0,
            overview: data.overview ?? '',
            media_type: 'tv',
          }
        }
      }

      const matchData: RoomMatch = {
        tmdbId: bestId,
        title: winnerTitle ? getTitleName(winnerTitle) : `Title #${bestId}`,
        poster: winnerTitle ? getPosterUrl(winnerTitle.poster_path) : '',
        overview: winnerTitle?.overview ?? '',
        rating: winnerTitle?.vote_average ?? 0,
        watchOn,
      }

      await writeMatch(roomCode, matchData)
    } catch {
      setError('Something went wrong. Try again.')
      setLoading(null)
    }
  }

  async function handleChangeFilters() {
    setLoading('change')
    setError(null)
    try {
      await resetForNewFilters(roomCode)
    } catch {
      setError('Something went wrong. Try again.')
      setLoading(null)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-6 text-white">
      {/* Icon + heading */}
      <div className="text-center">
        <p className="text-5xl">😬</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">No Match Yet</h1>
        <p className="mt-2 text-sm text-zinc-400">
          {isHost
            ? "Couldn't find something everyone loves. Here's what you can do:"
            : 'Waiting for the host to decide what to do next…'}
        </p>
      </div>

      {/* Host-only actions */}
      {isHost && (
        <div className="flex w-full max-w-xs flex-col gap-3">
          {/* Lower Standards — only show if currently in strict mode */}
          {mode === 'strict' && (
            <button
              onClick={handleLowerStandards}
              disabled={loading !== null}
              className="w-full rounded-2xl bg-purple-600 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-50 active:scale-95"
            >
              {loading === 'lower' ? 'Recalculating…' : 'Lower Standards'}
            </button>
          )}
          <p className="text-center text-xs text-zinc-600">
            {mode === 'strict' ? 'Switches to 60% majority and rechecks past swipes' : ''}
          </p>

          {/* Change Filters */}
          <button
            onClick={handleChangeFilters}
            disabled={loading !== null}
            className="w-full rounded-2xl border border-zinc-700 bg-zinc-800 py-3 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 disabled:opacity-50 active:scale-95"
          >
            {loading === 'change' ? 'Resetting…' : 'Change Filters'}
          </button>
          <p className="text-center text-xs text-zinc-600">
            Clears all swipes and restarts from page 1
          </p>

          {error && (
            <p className="text-center text-xs text-red-400">{error}</p>
          )}
        </div>
      )}

      {/* Guest waiting indicator */}
      {!isHost && (
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-zinc-500" />
          The host is deciding what to do next
        </div>
      )}
    </div>
  )
}
