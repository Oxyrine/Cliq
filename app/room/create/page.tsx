'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { NicknameInput } from '@/components/NicknameInput'
import { PlatformPicker } from '@/components/PlatformPicker'
import { IntentScreen } from '@/components/IntentScreen'
import { generateUserId, saveIdentity } from '@/lib/identity'
import { generateRoomCode } from '@/lib/roomCode'
import { createRoom } from '@/lib/room'
import type { Platform, RoomMode, ContentType } from '@/types'

type Step = 'nickname' | 'platforms' | 'intent'

export default function CreateRoomPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('nickname')
  const [nickname, setNickname] = useState('')
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [mode, setMode] = useState<RoomMode>('strict')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function togglePlatform(platform: Platform) {
    setPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    )
  }

  async function handleIntentSelect(contentType: ContentType) {
    setLoading(true)
    try {
      const userId = generateUserId()
      const roomCode = generateRoomCode()
      const resolvedNickname = nickname.trim() || 'Anonymous Host'
      saveIdentity(userId, resolvedNickname, roomCode)
      await createRoom(roomCode, userId, resolvedNickname, mode, platforms, contentType)
      router.push(`/room/${roomCode}`)
    } catch {
      setLoading(false)
      setError('Failed to create room. Please try again.')
      setStep('intent')
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <h1 className="mb-8 text-2xl font-bold">
        {step === 'nickname' && 'Who are you?'}
        {step === 'platforms' && 'What are you watching on?'}
        {step === 'intent' && 'What are we doing tonight?'}
      </h1>

      {step === 'nickname' && (
        <NicknameInput
          value={nickname}
          onChange={setNickname}
          onSubmit={() => setStep('platforms')}
          submitLabel="Continue"
        />
      )}

      {step === 'platforms' && (
        <PlatformPicker
          selected={platforms}
          onToggle={togglePlatform}
          mode={mode}
          onModeChange={setMode}
          onConfirm={() => setStep('intent')}
        />
      )}

      {step === 'intent' && !loading && (
        <IntentScreen onSelect={handleIntentSelect} />
      )}

      {loading && (
        <p className="text-zinc-400">Creating room…</p>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
    </main>
  )
}
