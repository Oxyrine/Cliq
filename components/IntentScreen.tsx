'use client'

import type { ContentType } from '@/types'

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
    <div className="flex w-full max-w-sm flex-col gap-4">
      <p className="text-center text-sm text-zinc-400">What's the plan tonight?</p>
      {OPTIONS.map(({ type, label, description }) => (
        <button
          key={type}
          onClick={() => onSelect(type)}
          className="flex flex-col rounded-xl border border-zinc-700 px-6 py-5 text-left transition hover:border-zinc-400"
        >
          <span className="text-lg font-semibold">{label}</span>
          <span className="mt-1 text-sm text-zinc-400">{description}</span>
        </button>
      ))}
    </div>
  )
}
