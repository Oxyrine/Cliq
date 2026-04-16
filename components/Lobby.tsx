'use client'

import { useState } from 'react'
import QRCode from 'react-qr-code'
import { useRoom } from '@/context/RoomProvider'
import { updateStatus } from '@/lib/room'

export function Lobby() {
  const { roomCode, users, isHost } = useRoom()
  const [starting, setStarting] = useState(false)
  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/room/join?code=${roomCode}`
    : ''

  async function startSession() {
    if (starting) return
    setStarting(true)
    try {
      await updateStatus(roomCode, 'swiping')
    } catch {
      setStarting(false)
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(shareUrl)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-12">
      <div className="text-center">
        <p className="text-sm text-zinc-400">Room Code</p>
        <p className="mt-1 text-5xl font-bold tracking-widest">{roomCode}</p>
      </div>

      {shareUrl && (
        <div className="rounded-2xl bg-white p-4">
          <QRCode value={shareUrl} size={200} />
        </div>
      )}

      <button
        onClick={copyLink}
        className="rounded-xl border border-zinc-700 px-5 py-2 text-sm text-zinc-300 hover:border-zinc-500"
      >
        Copy Invite Link
      </button>

      <div className="w-full max-w-sm">
        <p className="mb-3 text-sm text-zinc-400">
          {users.length} {users.length === 1 ? 'person' : 'people'} in the room
        </p>
        <ul className="flex flex-col gap-2">
          {users.map((user) => (
            <li
              key={user.userId}
              className="flex items-center justify-between rounded-xl border border-zinc-800 px-4 py-3"
            >
              <span className="font-medium">{user.nickname}</span>
              {user.isHost && (
                <span className="text-xs text-zinc-500">Host</span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {isHost ? (
        <button
          onClick={startSession}
          disabled={users.length < 2 || starting}
          className="w-full max-w-sm rounded-xl bg-white px-6 py-4 text-lg font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-40"
        >
          {users.length < 2 ? 'Waiting for others…' : 'Start Session'}
        </button>
      ) : (
        <p className="text-zinc-400">Waiting for the host to start…</p>
      )}
    </div>
  )
}
