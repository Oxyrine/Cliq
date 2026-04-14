'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { NicknameInput } from '@/components/NicknameInput'
import { generateUserId, saveIdentity } from '@/lib/identity'
import { joinRoom, roomExists } from '@/lib/room'

export default function JoinRoomPage() {
  const router = useRouter()
  const [roomCode, setRoomCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [step, setStep] = useState<'code' | 'nickname'>('code')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCodeSubmit() {
    const code = roomCode.trim().toUpperCase()
    if (code.length !== 6) { setError('Room codes are 6 characters.'); return }
    try {
      const exists = await roomExists(code)
      if (!exists) { setError('Room not found. Check the code and try again.'); return }
      setError('')
      setRoomCode(code)
      setStep('nickname')
    } catch {
      setError('Could not reach server. Please try again.')
    }
  }

  async function handleJoin() {
    setLoading(true)
    try {
      const userId = generateUserId()
      const resolvedNickname = nickname.trim() || 'Anonymous Guest'
      saveIdentity(userId, resolvedNickname, roomCode)
      await joinRoom(roomCode, userId, resolvedNickname)
      router.push(`/room/${roomCode}`)
    } catch {
      setLoading(false)
    }
  }

  if (step === 'nickname') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-6">
        <h1 className="mb-8 text-2xl font-bold">Who are you?</h1>
        <NicknameInput
          value={nickname}
          onChange={setNickname}
          onSubmit={handleJoin}
          submitLabel={loading ? 'Joining…' : 'Join Room'}
        />
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6">
      <h1 className="text-2xl font-bold">Enter Room Code</h1>
      <div className="flex w-full max-w-sm flex-col gap-4">
        <input
          type="text"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          placeholder="ABCD12"
          maxLength={6}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-center text-2xl font-bold tracking-widest text-white placeholder-zinc-600 focus:border-zinc-400 focus:outline-none"
          onKeyDown={(e) => e.key === 'Enter' && handleCodeSubmit()}
          autoFocus
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          onClick={handleCodeSubmit}
          className="rounded-xl bg-white px-6 py-4 text-lg font-semibold text-black hover:bg-zinc-200"
        >
          Find Room
        </button>
      </div>
    </main>
  )
}
