'use client'

import { motion } from 'framer-motion'

export function WaitingState() {
  return (
    <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
      <motion.div
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
        className="text-6xl"
      >
        🍿
      </motion.div>
      <div>
        <p className="text-xl font-semibold">You're done!</p>
        <p className="mt-2 text-zinc-400">Waiting for the slowpokes to catch up…</p>
      </div>
    </div>
  )
}
