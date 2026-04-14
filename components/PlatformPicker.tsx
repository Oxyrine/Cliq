'use client'

import { PLATFORM_LABELS, type Platform, type RoomMode } from '@/types'

const ALL_PLATFORMS = Object.keys(PLATFORM_LABELS) as Platform[]

interface Props {
  selected: Platform[]
  onToggle: (platform: Platform) => void
  mode: RoomMode
  onModeChange: (mode: RoomMode) => void
  onConfirm: () => void
}

export function PlatformPicker({ selected, onToggle, mode, onModeChange, onConfirm }: Props) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div>
        <p className="mb-3 text-sm text-zinc-400">Select streaming platforms</p>
        <div className="grid grid-cols-2 gap-3">
          {ALL_PLATFORMS.map((platform) => {
            const active = selected.includes(platform)
            return (
              <button
                key={platform}
                onClick={() => onToggle(platform)}
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  active
                    ? 'border-white bg-white text-black'
                    : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {PLATFORM_LABELS[platform]}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm text-zinc-400">Match mode</p>
        <div className="grid grid-cols-2 gap-3">
          {(['strict', 'casual'] as RoomMode[]).map((m) => (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              className={`rounded-xl border px-4 py-3 text-sm font-medium capitalize transition ${
                mode === m
                  ? 'border-white bg-white text-black'
                  : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'
              }`}
            >
              {m === 'strict' ? 'Strict (all must agree)' : 'Casual (majority rules)'}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={onConfirm}
        disabled={selected.length === 0}
        className="rounded-xl bg-white px-6 py-4 text-lg font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  )
}
