'use client'

import { PLATFORM_LABELS, type Platform, type RoomMode } from '@/types'
import { GlassEffect } from '@/components/ui/liquid-glass'

const ALL_PLATFORMS = Object.keys(PLATFORM_LABELS) as Platform[]

const DEALBREAKER_GENRES = [
  { id: 27, label: 'Horror' },
  { id: 10749, label: 'Romance' },
  { id: 99, label: 'Documentary' },
  { id: 10402, label: 'Musical' },
] as const

interface Props {
  selected: Platform[]
  onToggle: (platform: Platform) => void
  mode: RoomMode
  onModeChange: (mode: RoomMode) => void
  dealbreakers: number[]
  onToggleDealbreaker: (id: number) => void
  onConfirm: () => void
}

export function PlatformPicker({ selected, onToggle, mode, onModeChange, dealbreakers, onToggleDealbreaker, onConfirm }: Props) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div>
        <p className="mb-3 text-sm text-white/50">Select streaming platforms</p>
        <div className="grid grid-cols-2 gap-3">
          {ALL_PLATFORMS.map((platform) => {
            const active = selected.includes(platform)
            return (
              <GlassEffect
                key={platform}
                onClick={() => onToggle(platform)}
                className="rounded-2xl"
                style={active ? { background: "rgba(255,255,255,0.25)", boxShadow: "0 0 0 2px rgba(255,255,255,0.7), 0 6px 6px rgba(0,0,0,0.2)" } : {}}
              >
                <div className="px-4 py-3 flex items-center justify-center gap-2 text-sm font-medium text-white">
                  {active && <span className="text-white text-base leading-none">✓</span>}
                  {PLATFORM_LABELS[platform]}
                </div>
              </GlassEffect>
            )
          })}
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm text-white/50">Dealbreakers — exclude genres</p>
        <div className="flex flex-wrap gap-2">
          {DEALBREAKER_GENRES.map(({ id, label }) => {
            const active = dealbreakers.includes(id)
            return (
              <GlassEffect
                key={id}
                onClick={() => onToggleDealbreaker(id)}
                className="rounded-full"
                style={active ? { background: 'rgba(239,68,68,0.35)', boxShadow: '0 0 0 2px rgba(239,68,68,0.7)' } : {}}
              >
                <div className="px-4 py-2 text-sm font-medium text-white">
                  {active && <span className="mr-1">✕</span>}
                  {label}
                </div>
              </GlassEffect>
            )
          })}
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm text-white/50">Match mode</p>
        <div className="grid grid-cols-2 gap-3">
          {(['strict', 'casual'] as RoomMode[]).map((m) => (
            <GlassEffect
              key={m}
              onClick={() => onModeChange(m)}
              className="rounded-2xl"
              style={mode === m ? { background: "rgba(255,255,255,0.25)", boxShadow: "0 0 0 2px rgba(255,255,255,0.7), 0 6px 6px rgba(0,0,0,0.2)" } : {}}
            >
              <div className="px-4 py-3 flex items-center justify-center gap-2 text-sm font-medium text-white">
                {mode === m && <span className="text-white text-base leading-none">✓</span>}
                {m === 'strict' ? 'Strict (all agree)' : 'Casual (majority)'}
              </div>
            </GlassEffect>
          ))}
        </div>
      </div>

      <GlassEffect
        onClick={selected.length === 0 ? undefined : onConfirm}
        className={`rounded-2xl ${selected.length === 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
      >
        <div className="w-full px-6 py-4 text-center text-lg font-semibold text-white">
          Next
        </div>
      </GlassEffect>
    </div>
  )
}
