'use client'

import { useMotionValue, useTransform, motion } from 'framer-motion'
import type { PanInfo } from 'motion-dom'
import { getPosterUrl, getTitleName } from '@/lib/tmdb'
import type { TMDbTitle } from '@/types'

interface Props {
  title: TMDbTitle
  onLike: () => void
  onPass: () => void
  isTop: boolean
}

const SWIPE_THRESHOLD = 100

export function SwipeCard({ title, onLike, onPass, isTop }: Props) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-15, 15])
  const likeOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1])
  const passOpacity = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0])

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x > SWIPE_THRESHOLD) {
      onLike()
    } else if (info.offset.x < -SWIPE_THRESHOLD) {
      onPass()
    }
  }

  const posterUrl = title.poster_path ? getPosterUrl(title.poster_path) : null

  return (
    <motion.div
      style={{ x, rotate }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
      whileDrag={{ scale: 1.02 }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-2xl bg-zinc-900">
        {posterUrl && (
          <img
            src={posterUrl}
            alt={getTitleName(title)}
            className="h-full w-full object-cover"
            draggable={false}
          />
        )}

        {/* Like overlay */}
        <motion.div
          style={{ opacity: likeOpacity }}
          className="absolute inset-0 flex items-center justify-center bg-green-500/20"
        >
          <span className="rotate-[-20deg] rounded-xl border-4 border-green-400 px-4 py-2 text-4xl font-black text-green-400">
            LIKE
          </span>
        </motion.div>

        {/* Pass overlay */}
        <motion.div
          style={{ opacity: passOpacity }}
          className="absolute inset-0 flex items-center justify-center bg-red-500/20"
        >
          <span className="rotate-[20deg] rounded-xl border-4 border-red-400 px-4 py-2 text-4xl font-black text-red-400">
            PASS
          </span>
        </motion.div>

        {/* Info bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-6">
          <h2 className="text-xl font-bold">{getTitleName(title)}</h2>
          <div className="mt-1 flex items-center gap-2 text-sm text-zinc-300">
            <span>★ {title.vote_average.toFixed(1)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
