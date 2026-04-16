'use client'

import { useState, useRef } from 'react'
import { useMotionValue, useTransform, motion } from 'framer-motion'
import type { PanInfo } from 'motion-dom'
import { getPosterUrl, getTitleName, getTitleDetails, formatRuntime, getYear } from '@/lib/tmdb'
import type { TMDbTitle, TMDbTitleDetails } from '@/types'

interface Props {
  title: TMDbTitle
  onLike: () => void
  onPass: () => void
  onVeto?: () => void
  isTop: boolean
}

const SWIPE_THRESHOLD = 100
const VETO_THRESHOLD = 150

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded bg-white/15 ${className ?? ''}`} />
  )
}

export function SwipeCard({ title, onLike, onPass, onVeto, isTop }: Props) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-15, 15])
  const likeOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1])
  const passOpacity = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0])
  // Veto zone fades in as card is pulled down
  const vetoZoneOpacity = useTransform(y, [60, VETO_THRESHOLD], [0, 1])

  const [isFlipped, setIsFlipped] = useState(false)
  const [details, setDetails] = useState<TMDbTitleDetails | null>(null)
  const [detailsError, setDetailsError] = useState(false)
  // When true: card collapses away, then onVeto() is called
  const [vetoAnimating, setVetoAnimating] = useState(false)
  const fetchStartedRef = useRef(false)

  function handleDragEnd(_: unknown, info: PanInfo) {
    const dx = info.offset.x
    const dy = info.offset.y

    // Veto: predominantly downward pull past threshold
    if (onVeto && dy > VETO_THRESHOLD && dy > Math.abs(dx) * 1.5) {
      setVetoAnimating(true)
      return
    }

    if (dx > SWIPE_THRESHOLD) {
      onLike()
    } else if (dx < -SWIPE_THRESHOLD) {
      onPass()
    }
  }

  function handleTap() {
    setIsFlipped((prev) => !prev)
    if (!fetchStartedRef.current) {
      fetchStartedRef.current = true
      const mediaType = title.media_type ?? 'movie'
      getTitleDetails(mediaType, title.id)
        .then(setDetails)
        .catch(() => setDetailsError(true))
    }
  }

  const posterUrl = title.poster_path ? getPosterUrl(title.poster_path) : null
  const topCast = details?.credits?.cast
    .slice()
    .sort((a, b) => a.order - b.order)
    .slice(0, 3)

  // Veto changes drag axis and constraints
  const dragAxis = isTop ? (onVeto ? true : 'x') : false
  const dragConstraints = onVeto
    ? { left: 0, right: 0, top: 0, bottom: 0 }
    : { left: 0, right: 0 }

  return (
    <motion.div
      style={{ x, y: onVeto ? y : undefined, rotate }}
      drag={dragAxis}
      dragConstraints={dragConstraints}
      onDragEnd={handleDragEnd}
      onTap={isTop ? handleTap : undefined}
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
      whileDrag={{ scale: 1.02 }}
    >
      {/* Inner wrapper — handles the veto collapse animation */}
      <motion.div
        className="relative h-full w-full"
        animate={vetoAnimating ? { scale: 0, opacity: 0 } : {}}
        transition={vetoAnimating ? { duration: 0.25, ease: 'easeIn' } : {}}
        onAnimationComplete={() => { if (vetoAnimating) onVeto?.() }}
      >
        {/* 3D perspective container */}
        <div className="relative h-full w-full" style={{ perspective: '1200px' }}>
          <motion.div
            className="relative h-full w-full"
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Front face */}
            <div
              className="absolute inset-0 overflow-hidden rounded-2xl bg-zinc-900"
              style={{ backfaceVisibility: 'hidden' }}
            >
              {posterUrl && (
                <img
                  src={posterUrl}
                  alt={getTitleName(title)}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              )}
              {/* Info bar */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-6">
                <h2 className="text-xl font-bold">{getTitleName(title)}</h2>
                <div className="mt-1 flex items-center gap-2 text-sm text-zinc-300">
                  <span>★ {title.vote_average.toFixed(1)}</span>
                </div>
              </div>
            </div>

            {/* Back face */}
            <div
              className="absolute inset-0 overflow-hidden rounded-2xl border border-white/15 bg-black/70 p-5 backdrop-blur-xl flex flex-col gap-3"
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            >
              {/* Title + year + runtime */}
              <div>
                <h2 className="text-xl font-bold leading-tight">{getTitleName(title)}</h2>
                <div className="mt-1 flex items-center gap-3 text-sm text-zinc-400">
                  {detailsError ? (
                    <span>Details unavailable</span>
                  ) : details ? (
                    <>
                      <span>{getYear(details)}</span>
                      <span>·</span>
                      <span>{formatRuntime(details.runtime, details.episode_run_time)}</span>
                    </>
                  ) : (
                    <>
                      <Skeleton className="h-4 w-10" />
                      <Skeleton className="h-4 w-14" />
                    </>
                  )}
                </div>
              </div>

              {/* Score badge */}
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
                  ★ {title.vote_average.toFixed(1)}
                </span>
              </div>

              {/* Logline */}
              {title.overview ? (
                <p className="flex-1 overflow-hidden text-sm leading-relaxed text-zinc-200 line-clamp-5">
                  {title.overview}
                </p>
              ) : (
                <div className="flex-1 flex flex-col gap-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/6" />
                </div>
              )}

              {/* Cast */}
              <div className="text-sm text-zinc-400">
                {detailsError ? null : details ? (
                  topCast && topCast.length > 0 ? (
                    <span>{topCast.map((c) => c.name).join(' · ')}</span>
                  ) : null
                ) : (
                  <Skeleton className="h-4 w-3/4" />
                )}
              </div>

              {/* Hint */}
              <p className="text-center text-xs text-zinc-600">Tap to flip back · Swipe to decide</p>
            </div>
          </motion.div>
        </div>

        {/* LIKE/PASS overlays — outside flip wrapper, visible on both faces */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          <motion.div
            style={{ opacity: likeOpacity }}
            className="absolute inset-0 flex items-center justify-center bg-green-500/20"
          >
            <span className="rotate-[-20deg] rounded-xl border-4 border-green-400 px-4 py-2 text-4xl font-black text-green-400">
              LIKE
            </span>
          </motion.div>

          <motion.div
            style={{ opacity: passOpacity }}
            className="absolute inset-0 flex items-center justify-center bg-red-500/20"
          >
            <span className="rotate-[20deg] rounded-xl border-4 border-red-400 px-4 py-2 text-4xl font-black text-red-400">
              PASS
            </span>
          </motion.div>
        </div>
      </motion.div>

      {/* Veto zone — peeks below the card as user pulls down */}
      {onVeto && (
        <motion.div
          style={{ opacity: vetoZoneOpacity }}
          className="pointer-events-none absolute left-0 right-0 top-full flex justify-center pt-4"
        >
          <div className="flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/20 px-5 py-2 text-sm font-bold text-red-400">
            <span>🔥</span>
            <span>VETO</span>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
