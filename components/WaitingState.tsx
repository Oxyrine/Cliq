'use client'

import { motion } from 'framer-motion'
import { useRoom } from '@/context/RoomProvider'
import { kickUser } from '@/lib/room'

export function WaitingState() {
  const { users, isHost, roomCode } = useRoom()
  const waiting = users.filter((u) => !u.deckFinished)

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
      <motion.div
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
        className="text-6xl"
      >
        🍿
      </motion.div>

      <div className="w-full max-w-sm">
        <p className="text-xl font-semibold">You're done!</p>

        {isHost && waiting.length > 0 ? (
          <div className="mt-4">
            <p className="mb-3 text-sm text-zinc-400">Waiting for…</p>
            <ul className="flex flex-col gap-2">
              {waiting.map((u) => (
                <li
                  key={u.userId}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 px-4 py-3"
                >
                  <span className="font-medium">{u.nickname}</span>
                  <button
                    onClick={() => kickUser(roomCode, u.userId)}
                    className="rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-400 transition hover:border-red-800 hover:text-red-400"
                  >
                    Drop
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-zinc-400">Waiting for the slowpokes to catch up…</p>
        )}
      </div>
    </div>
  )
}
