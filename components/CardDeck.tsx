'use client'

import { useState, useEffect, useRef } from 'react'
import { onValue, ref } from 'firebase/database'
import { SwipeCard } from './SwipeCard'
import { WaitingState } from './WaitingState'
import { discoverTitles, getWatchProviders, getTitleName, getPosterUrl } from '@/lib/tmdb'
import { recordLike, removeLike, recordVeto, markDeckFinished, incrementPage, writeMatch } from '@/lib/room'
import { useRoom } from '@/context/RoomProvider'
import { checkStrictMatch, checkCasualMatch, rankAllByVotes } from '@/lib/match'
import { db } from '@/lib/firebase'
import type { TMDbTitle, RoomMatch, RunnerUp } from '@/types'

const PRE_FETCH_THRESHOLD = 5
const UNDO_CAP = 3

export function CardDeck() {
  const { roomCode, userId, isHost, mode, contentType, platforms, dealbreakers, currentPage, users } = useRoom()
  const [deck, setDeck] = useState<TMDbTitle[]>([])
  const [titlesById, setTitlesById] = useState<Record<number, TMDbTitle>>({})
  const [exhausted, setExhausted] = useState(false)
  const [loading, setLoading] = useState(true)
  const prefetchingRef = useRef(false)
  const deckLengthRef = useRef(0)

  // Undo stack — local only, capped at UNDO_CAP
  const [undoStack, setUndoStack] = useState<Array<{ title: TMDbTitle; wasLike: boolean }>>([])

  // Veto — one per session locally, tombstone in Firebase
  const [hasVetoed, setHasVetoed] = useState(false)
  const vetoesRef = useRef<Record<number, true>>({})

  // Load initial deck
  useEffect(() => {
    discoverTitles(contentType, platforms, 1, dealbreakers).then((titles) => {
      setDeck(titles)
      deckLengthRef.current = titles.length
      setTitlesById((prev) => {
        const next = { ...prev }
        titles.forEach((t) => { next[t.id] = t })
        return next
      })
      setLoading(false)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // When host increments currentPage in Firebase, all clients fetch that page
  useEffect(() => {
    if (currentPage <= 1) return
    discoverTitles(contentType, platforms, currentPage, dealbreakers).then((titles) => {
      setDeck((prev) => {
        const next = [...prev, ...titles]
        deckLengthRef.current = next.length
        return next
      })
      setTitlesById((prev) => {
        const next = { ...prev }
        titles.forEach((t) => { next[t.id] = t })
        return next
      })
      setExhausted(false)
    })
  }, [currentPage, contentType, platforms, dealbreakers])

  // Host: listen on vetoes so match-check can skip vetoed titles
  useEffect(() => {
    if (!isHost) return
    return onValue(ref(db, `rooms/${roomCode}/vetoes`), (snap) => {
      vetoesRef.current = snap.exists() ? (snap.val() as Record<number, true>) : {}
    })
  }, [isHost, roomCode])

  // Host: listen on all likes and run match check
  useEffect(() => {
    if (!isHost) return
    return onValue(ref(db, `rooms/${roomCode}/likes`), async (snap) => {
      if (!snap.exists()) return
      const allLikes = snap.val() as Record<string, Record<string, true>>
      const userCount = users.length
      const currentVetoes = vetoesRef.current
      const currentTitlesById = titlesById

      // Build userLikedTitlesMap for genre-affinity scoring
      const userLikedTitlesMap: Record<string, TMDbTitle[]> = {}
      for (const [id, likes] of Object.entries(allLikes)) {
        const t = currentTitlesById[Number(id)]
        if (!t) continue
        for (const uid of Object.keys(likes)) {
          if (!userLikedTitlesMap[uid]) userLikedTitlesMap[uid] = []
          userLikedTitlesMap[uid].push(t)
        }
      }

      if (mode === 'casual') {
        const anyThreshold = Object.values(allLikes).some(
          (likes) => checkCasualMatch(likes, userCount)
        )
        if (!anyThreshold) return

        const ranked = rankAllByVotes(allLikes, currentTitlesById, userLikedTitlesMap)

        // Winner: first threshold-passing, non-vetoed title by rank
        const winnerId = ranked.find(
          (id) => checkCasualMatch(allLikes[String(id)], userCount) && !currentVetoes[id]
        )
        if (winnerId === undefined) return

        const winnerTitle = currentTitlesById[winnerId]
        if (!winnerTitle) return

        // Runners-up: next 2 non-winner titles with at least 1 like, not vetoed
        const runnersUp: RunnerUp[] = ranked
          .filter((id) => id !== winnerId && !currentVetoes[id])
          .slice(0, 2)
          .map((id) => {
            const t = currentTitlesById[id]
            if (!t) return null
            return {
              tmdbId: id,
              title: getTitleName(t),
              poster: getPosterUrl(t.poster_path),
              rating: t.vote_average,
            }
          })
          .filter((r): r is RunnerUp => r !== null)

        const watchOn = await getWatchProviders(winnerId, winnerTitle.media_type ?? 'movie')
        const matchData: RoomMatch = {
          tmdbId: winnerId,
          title: getTitleName(winnerTitle),
          poster: getPosterUrl(winnerTitle.poster_path),
          overview: winnerTitle.overview,
          rating: winnerTitle.vote_average,
          watchOn,
          ...(runnersUp.length > 0 ? { runnersUp } : {}),
        }
        await writeMatch(roomCode, matchData)
      } else {
        // Strict mode: first title where all users liked it, not vetoed
        for (const [tmdbIdStr, likesForTitle] of Object.entries(allLikes)) {
          const tmdbId = Number(tmdbIdStr)
          if (!checkStrictMatch(likesForTitle, userCount)) continue
          if (currentVetoes[tmdbId]) continue

          const winnerTitle = currentTitlesById[tmdbId]
          if (!winnerTitle) continue

          const watchOn = await getWatchProviders(tmdbId, winnerTitle.media_type ?? 'movie')
          const matchData: RoomMatch = {
            tmdbId,
            title: getTitleName(winnerTitle),
            poster: getPosterUrl(winnerTitle.poster_path),
            overview: winnerTitle.overview,
            rating: winnerTitle.vote_average,
            watchOn,
          }
          await writeMatch(roomCode, matchData)
          return
        }
      }
    })
  }, [isHost, roomCode, mode, users.length, titlesById])

  async function handleLike(title: TMDbTitle) {
    setUndoStack((prev) => {
      const entry = { title, wasLike: true }
      return prev.length >= UNDO_CAP ? [...prev.slice(1), entry] : [...prev, entry]
    })
    await recordLike(roomCode, title.id, userId)

    // Persist liked title for post-session Export My Likes
    const year = (title.release_date ?? title.first_air_date ?? '').slice(0, 4) || '—'
    const stored = JSON.parse(
      sessionStorage.getItem('cp_liked_titles') ?? '[]'
    ) as Array<{ title: string; year: string }>
    stored.push({ title: getTitleName(title), year })
    sessionStorage.setItem('cp_liked_titles', JSON.stringify(stored))

    advanceDeck()
  }

  function handlePass(title: TMDbTitle) {
    setUndoStack((prev) => {
      const entry = { title, wasLike: false }
      return prev.length >= UNDO_CAP ? [...prev.slice(1), entry] : [...prev, entry]
    })
    advanceDeck()
  }

  async function handleVeto(title: TMDbTitle) {
    setHasVetoed(true)
    await recordVeto(roomCode, title.id)
    advanceDeck()
  }

  async function handleUndo() {
    const last = undoStack[undoStack.length - 1]
    if (!last) return
    setUndoStack((prev) => prev.slice(0, -1))
    setDeck((prev) => {
      const next = [last.title, ...prev]
      deckLengthRef.current = next.length
      return next
    })
    setExhausted(false)
    if (last.wasLike) {
      await removeLike(roomCode, last.title.id, userId)
    }
  }

  function advanceDeck() {
    setDeck((prev) => {
      const remaining = prev.slice(1)
      deckLengthRef.current = remaining.length

      if (isHost && remaining.length === PRE_FETCH_THRESHOLD && !prefetchingRef.current) {
        prefetchingRef.current = true
        incrementPage(roomCode, currentPage + 1).finally(() => {
          prefetchingRef.current = false
        })
      }

      if (remaining.length === 0) {
        markDeckFinished(roomCode, userId)
        Promise.resolve().then(() => setExhausted(true))
      }

      return remaining
    })
  }

  if (loading) {
    return <p className="text-zinc-400">Loading titles…</p>
  }

  if (exhausted) {
    return <WaitingState />
  }

  const visibleCards = deck.slice(0, 3)

  return (
    <div className="relative h-[70vh] w-full max-w-sm">
      {[...visibleCards].reverse().map((title, i) => {
        const isTopCard = i === visibleCards.length - 1
        return (
          <SwipeCard
            key={title.id}
            title={title}
            isTop={isTopCard}
            onLike={() => handleLike(title)}
            onPass={() => handlePass(title)}
            onVeto={isTopCard && !hasVetoed ? () => handleVeto(title) : undefined}
          />
        )
      })}

      {/* Undo button — bottom-left corner, only when stack is non-empty */}
      {undoStack.length > 0 && (
        <button
          onClick={handleUndo}
          className="absolute bottom-4 left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
          aria-label="Undo last swipe"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7v6h6" />
            <path d="M3 13C5.1 8.9 8.8 6 13 6a9 9 0 0 1 0 18 9 9 0 0 1-8.7-6.7" />
          </svg>
        </button>
      )}
    </div>
  )
}
