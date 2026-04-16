// lib/room.ts
import { ref, set, get, update, remove, onDisconnect } from 'firebase/database'
import { db } from './firebase'
import type {
  RoomMeta, RoomUser, RoomMatch, RoomStatus,
  Platform, ContentType, RoomMode,
} from '@/types'

// ── Ref helpers ──────────────────────────────────────────────────────────────
export const roomRef       = (code: string) => ref(db, `rooms/${code}`)
export const metaRef       = (code: string) => ref(db, `rooms/${code}/meta`)
export const usersRef      = (code: string) => ref(db, `rooms/${code}/users`)
export const userRef       = (code: string, uid: string) => ref(db, `rooms/${code}/users/${uid}`)
export const likesRef      = (code: string) => ref(db, `rooms/${code}/likes`)
export const titleLikesRef = (code: string, tmdbId: number) => ref(db, `rooms/${code}/likes/${tmdbId}`)
export const userLikeRef   = (code: string, tmdbId: number, uid: string) => ref(db, `rooms/${code}/likes/${tmdbId}/${uid}`)
export const matchRef      = (code: string) => ref(db, `rooms/${code}/match`)
export const vetoesRef     = (code: string) => ref(db, `rooms/${code}/vetoes`)
export const titleVetoRef  = (code: string, tmdbId: number) => ref(db, `rooms/${code}/vetoes/${tmdbId}`)

// ── Room lifecycle ────────────────────────────────────────────────────────────
export async function createRoom(
  code: string,
  userId: string,
  nickname: string,
  mode: RoomMode,
  platforms: Platform[],
  contentType: ContentType,
  dealbreakers: number[] = [],
): Promise<void> {
  const meta: RoomMeta = {
    hostId: userId,
    mode,
    contentType,
    platforms,
    status: 'lobby',
    currentPage: 1,
    createdAt: Date.now(),
    ...(dealbreakers.length > 0 ? { dealbreakers } : {}),
  }
  const user: RoomUser = {
    userId,
    nickname,
    isHost: true,
    joinedAt: Date.now(),
    deckFinished: false,
  }
  await set(roomRef(code), { meta, users: { [userId]: user }, likes: {} })
}

export async function joinRoom(
  code: string,
  userId: string,
  nickname: string,
): Promise<void> {
  const user: RoomUser = {
    userId,
    nickname,
    isHost: false,
    joinedAt: Date.now(),
    deckFinished: false,
  }
  await set(userRef(code, userId), user)
}

export async function roomExists(code: string): Promise<boolean> {
  const snap = await get(metaRef(code))
  return snap.exists()
}

export async function getRoomMeta(code: string): Promise<RoomMeta | null> {
  const snap = await get(metaRef(code))
  return snap.exists() ? (snap.val() as RoomMeta) : null
}

export async function deleteRoom(code: string): Promise<void> {
  await remove(roomRef(code))
}

// ── User management ───────────────────────────────────────────────────────────
export async function registerDisconnect(code: string, userId: string): Promise<void> {
  await onDisconnect(userRef(code, userId)).remove()
}

export async function updateHostId(code: string, userId: string): Promise<void> {
  await update(metaRef(code), { hostId: userId })
}

export async function markDeckFinished(code: string, userId: string): Promise<void> {
  await update(userRef(code, userId), { deckFinished: true })
}

// ── Session controls ──────────────────────────────────────────────────────────
export async function updateStatus(code: string, status: RoomStatus): Promise<void> {
  await update(metaRef(code), { status })
}

export async function incrementPage(code: string, nextPage: number): Promise<void> {
  await update(metaRef(code), { currentPage: nextPage })
}

export async function dropToCasual(code: string): Promise<void> {
  await update(metaRef(code), { mode: 'casual' })
}

export async function resetForNewFilters(code: string): Promise<void> {
  await update(roomRef(code), {
    likes: {},
    'meta/status': 'swiping' as RoomStatus,
    'meta/currentPage': 1,
  })
}

// ── Swipe + match ─────────────────────────────────────────────────────────────
export async function recordLike(
  code: string,
  tmdbId: number,
  userId: string,
): Promise<void> {
  await set(userLikeRef(code, tmdbId, userId), true)
}

export async function removeLike(
  code: string,
  tmdbId: number,
  userId: string,
): Promise<void> {
  await remove(userLikeRef(code, tmdbId, userId))
}

export async function recordVeto(code: string, tmdbId: number): Promise<void> {
  await set(titleVetoRef(code, tmdbId), true)
}

export const kickedRef = (code: string, userId: string) =>
  ref(db, `rooms/${code}/kicked/${userId}`)

export async function kickUser(code: string, userId: string): Promise<void> {
  await set(kickedRef(code, userId), true)
  await remove(userRef(code, userId))
}

export async function writeMatch(code: string, matchData: RoomMatch): Promise<void> {
  await update(roomRef(code), {
    match: matchData,
    'meta/status': 'matched' as RoomStatus,
  })
}
