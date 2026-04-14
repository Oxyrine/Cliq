'use client'

import { useEffect, useState } from 'react'
import { getRandomMoniker } from '@/lib/identity'

interface Props {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  submitLabel: string
}

export function NicknameInput({ value, onChange, onSubmit, submitLabel }: Props) {
  const [placeholder, setPlaceholder] = useState('')

  useEffect(() => {
    setPlaceholder(getRandomMoniker())
  }, [])

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div>
        <label className="mb-2 block text-sm text-zinc-400">
          What should we call you?
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={30}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-600 focus:border-zinc-400 focus:outline-none"
          onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
          autoFocus
        />
      </div>
      <button
        onClick={onSubmit}
        className="rounded-xl bg-white px-6 py-4 text-lg font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-40"
      >
        {submitLabel}
      </button>
    </div>
  )
}
