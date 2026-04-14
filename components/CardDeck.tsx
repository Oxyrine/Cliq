'use client'

import { useState, useEffect, useRef } from 'react'
import { onValue, ref } from 'firebase/database'
import { SwipeCard } from './SwipeCard'
import { WaitingState } from './WaitingState'
import { discoverTitles, getWatchProviders, getTitleName, getPosterUrl } from '@/lib/tmdb'
import { recordLike, markDeckFinished, incrementPage, writeMatch } from '@/lib/room'
import { useRoom } from '@/context/RoomProvider'
import { checkStrictMatch, checkCasualMatch, pickBestCasualMatch } from '@/lib/match'
import { db } from '@/lib/firebase'
import type { TMDbTitle, RoomMatch } from '@/types'

const PRE_FETCH_THRESHOLD = 5

export function CardDeck() {
  const { roomCode, userId, isHost, mode, contentType, platforms, currentPage, users } = useRoom()
  const [deck, setDeck] = useState<TMDbTitle[]>([])
  const [titlesById, setTitlesById] = useState<Record<number, TMDbTitle>>({})
  const [exhausted, setExhausted] = useState(false)
  const [loading, setLoading] = useState(true)
  const prefetchingRef = useRef(false)
  // Track remaining deck length to avoid stale-closure bugs in callbacks
  const deckLengthRef = useRef(0)

  // Load initial deck on mount
  useEffect(() => {
    discoverTitles(contentType, platforms, 1).then((titles) => {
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
    discoverTitles(contentType, platforms, currentPage).then((titles) => {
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
  }, [currentPage, contentType, platforms])

  // Host listens on all likes and runs match check
  useEffect(() => {
    if (!isHost) return
    return onValue(ref(db, `rooms/${roomCode}/likes`), async (snap) => {
      if (!snap.exists()) return
      const allLikes = snap.val() as Record<string, Record<string, true>>
      const userCount = users.length

      // Check every title that has at least one like
      for (const [tmdbIdStr, likesForTitle] of Object.entries(allLikes)) {
        const tmdbId = Number(tmdbIdStr)

        const isMatch =
          mode === 'strict'
            ? checkStrictMatch(likesForTitle, userCount)
            : checkCasualMatch(likesForTitle, userCount)

        if (!isMatch) continue

        let winnerId: number

        if (mode === 'casual') {
          // Gather all casual-threshold candidates
          const candidates = Object.entries(allLikes)
            .filter(([, likes]) => checkCasualMatch(likes, userCount))
            .map(([id]) => Number(id))

          // Build userLikedTitlesMap from likes data + local titlesById
          const currentTitlesById = titlesById
          const userLikedTitlesMap: Record<string, TMDbTitle[]> = {}
          for (const [id, likes] of Object.entries(allLikes)) {
            const t = currentTitlesById[Number(id)]
            if (!t) continue
            for (const uid of Object.keys(likes)) {
              if (!userLikedTitlesMap[uid]) userLikedTitlesMap[uid] = []
              userLikedTitlesMap[uid].push(t)
            }
          }

          const best = pickBestCasualMatch(candidates, currentTitlesById, userLikedTitlesMap)
          if (best === null) continue
          winnerId = best
        } else {
          winnerId = tmdbId
        }

        const winnerTitle = titlesById[winnerId]
        if (!winnerTitle) continue

        const watchOn = await getWatchProviders(winnerId, winnerTitle.media_type ?? 'movie')

        const matchData: RoomMatch = {
          tmdbId: winnerId,
          title: getTitleName(winnerTitle),
          poster: getPosterUrl(winnerTitle.poster_path),
          overview: winnerTitle.overview,
          rating: winnerTitle.vote_average,
          watchOn,
        }

        await writeMatch(roomCode, matchData)
        return // stop after first match
      }
    })
  }, [isHost, roomCode, mode, users.length, titlesById])

  async function handleLike(title: TMDbTitle) {
    await recordLike(roomCode, title.id, userId)
    advanceDeck()
  }

  function handlePass() {
    advanceDeck()
  }

  function advanceDeck() {
    setDeck((prev) => {
      const remaining = prev.slice(1)
      deckLengthRef.current = remaining.length

      // Host triggers pre-fetch when 5 cards remain
      if (isHost && remaining.length === PRE_FETCH_THRESHOLD && !prefetchingRef.current) {
        prefetchingRef.current = true
        incrementPage(roomCode, currentPage + 1).finally(() => {
          prefetchingRef.current = false
        })
      }

      // Check exhaustion using the just-computed remaining length
      if (remaining.length === 0) {
        markDeckFinished(roomCode, userId)
        // Schedule state update outside of setState callback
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
      {[...visibleCards].reverse().map((title, i) => (
        <SwipeCard
          key={title.id}
          title={title}
          isTop={i === visibleCards.length - 1}
          onLike={() => handleLike(title)}
          onPass={handlePass}
        />
      ))}
    </div>
  )
}
