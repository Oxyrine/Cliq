'use client'

import { GlassEffect } from '@/components/ui/liquid-glass'

interface Props {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  submitLabel: string
  placeholder: string
}

export function NicknameInput({ value, onChange, onSubmit, submitLabel, placeholder }: Props) {

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div>
        <label className="mb-2 block text-sm text-white/50">
          What should we call you?
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={30}
          className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/30 focus:border-white/40 focus:outline-none backdrop-blur-sm"
          onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
          autoFocus
        />
      </div>
      <GlassEffect className="rounded-2xl" onClick={onSubmit}>
        <div className="w-full px-6 py-4 text-center text-lg font-semibold text-white">
          {submitLabel}
        </div>
      </GlassEffect>
    </div>
  )
}
