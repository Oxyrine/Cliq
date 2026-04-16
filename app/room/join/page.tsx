'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { NicknameInput } from '@/components/NicknameInput'
import { generateUserId, saveIdentity, getRandomMoniker } from '@/lib/identity'
import { joinRoom, roomExists } from '@/lib/room'
import { GlassEffect } from '@/components/ui/liquid-glass'

export default function JoinRoomPage() {
  const router = useRouter()
  const [roomCode, setRoomCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [placeholder] = useState(getRandomMoniker)
  const [step, setStep] = useState<'code' | 'nickname'>('code')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Auto-advance when the share link includes ?code=XXXX
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')?.toUpperCase()
    if (!code) return
    setRoomCode(code)
    setLoading(true)
    roomExists(code)
      .then((exists) => {
        setLoading(false)
        if (exists) {
          setStep('nickname')
        } else {
          setError('Room not found or has already ended.')
        }
      })
      .catch(() => {
        setLoading(false)
        setError('Could not reach server. Please try again.')
      })
  }, [])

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
      const resolvedNickname = nickname.trim() || placeholder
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
          placeholder={placeholder}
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
          className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center text-2xl font-bold tracking-widest text-white placeholder-white/30 focus:border-white/40 focus:outline-none backdrop-blur-sm"
          onKeyDown={(e) => e.key === 'Enter' && handleCodeSubmit()}
          autoFocus
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <GlassEffect className="rounded-2xl" onClick={handleCodeSubmit}>
          <div className="w-full px-6 py-4 text-center text-lg font-semibold text-white">
            Find Room
          </div>
        </GlassEffect>
      </div>
    </main>
  )
}
