// types/index.ts

export type ContentType = 'movie' | 'tv' | 'both'
export type RoomMode = 'strict' | 'casual'
export type RoomStatus = 'lobby' | 'swiping' | 'matched' | 'no_match'
export type Platform = 'netflix' | 'prime' | 'disney' | 'max' | 'hulu' | 'appletv' | 'paramount'

export const PLATFORM_LABELS: Record<Platform, string> = {
  netflix: 'Netflix',
  prime: 'Prime Video',
  disney: 'Disney+',
  max: 'Max',
  hulu: 'Hulu',
  appletv: 'Apple TV+',
  paramount: 'Paramount+',
}

export const PLATFORM_PROVIDER_IDS: Record<Platform, number> = {
  netflix: 8,
  prime: 9,
  disney: 337,
  max: 1899,
  hulu: 15,
  appletv: 350,
  paramount: 531,
}

export interface RoomUser {
  userId: string
  nickname: string
  isHost: boolean
  joinedAt: number
  deckFinished: boolean
}

export interface RoomMeta {
  hostId: string
  mode: RoomMode
  contentType: ContentType
  platforms: Platform[]
  status: RoomStatus
  currentPage: number
  createdAt: number
  dealbreakers?: number[]
}

export interface RunnerUp {
  tmdbId: number
  title: string
  poster: string
  rating: number
}

export interface RoomMatch {
  tmdbId: number
  title: string
  poster: string
  overview: string
  rating: number
  watchOn: string[]
  runnersUp?: RunnerUp[]
}

export interface TMDbTitle {
  id: number
  title?: string
  name?: string
  genre_ids: number[]
  poster_path: string
  vote_average: number
  overview: string
  media_type?: 'movie' | 'tv'
  release_date?: string
  first_air_date?: string
}

export interface TMDbTitleDetails {
  runtime?: number
  episode_run_time?: number[]
  release_date?: string
  first_air_date?: string
  credits?: { cast: Array<{ id: number; name: string; order: number }> }
}

export interface RoomContextValue {
  roomCode: string
  userId: string
  nickname: string
  isHost: boolean
  users: RoomUser[]
  mode: RoomMode
  contentType: ContentType
  platforms: Platform[]
  dealbreakers: number[]
  status: RoomStatus
  currentPage: number
  match: RoomMatch | null
}
