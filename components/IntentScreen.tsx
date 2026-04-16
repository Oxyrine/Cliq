'use client'

import type { ContentType } from '@/types'
import { GlassEffect } from '@/components/ui/liquid-glass'

interface Props {
  onSelect: (contentType: ContentType) => void
}

const OPTIONS: { type: ContentType; label: string; description: string }[] = [
  {
    type: 'movie',
    label: 'Movie Night',
    description: 'Films only — grab the popcorn.',
  },
  {
    type: 'tv',
    label: 'Start a Series',
    description: 'TV shows only — commit to the pilot.',
  },
  {
    type: 'both',
    label: 'Surprise Us',
    description: 'Chaotic mix. For the brave.',
  },
]

export function IntentScreen({ onSelect }: Props) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p className="text-center text-sm text-white/50 mb-1">What's the plan tonight?</p>
      {OPTIONS.map(({ type, label, description }) => (
        <GlassEffect
          key={type}
          onClick={() => onSelect(type)}
          className="rounded-2xl"
        >
          <div className="flex flex-col px-6 py-5 text-left">
            <span className="text-lg font-semibold text-white">{label}</span>
            <span className="mt-1 text-sm text-white/50">{description}</span>
          </div>
        </GlassEffect>
      ))}
    </div>
  )
}
