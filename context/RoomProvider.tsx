'use client'

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { onValue, get, ref } from 'firebase/database'
import { useRouter, usePathname } from 'next/navigation'
import { db } from '@/lib/firebase'
import { loadIdentity } from '@/lib/identity'
import { updateHostId, deleteRoom, registerDisconnect } from '@/lib/room'
import type {
  RoomContextValue, RoomStatus, RoomUser, RoomMeta, RoomMatch,
} from '@/types'

const RoomContext = createContext<RoomContextValue | null>(null)

export function useRoom(): RoomContextValue {
  const ctx = useContext(RoomContext)
  if (!ctx) throw new Error('useRoom must be used inside RoomProvider')
  return ctx
}

const STATUS_SUFFIX: Record<RoomStatus, string> = {
  lobby:    '',
  swiping:  '/swipe',
  matched:  '/match',
  no_match: '/no-match',
}

export function RoomProvider({ code, children }: { code: string; children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [identity] = useState(() => loadIdentity())
  const userId = identity?.userId ?? ''
  const nickname = identity?.nickname ?? ''

  const [meta, setMeta] = useState<RoomMeta | null>(null)
  const [users, setUsers] = useState<RoomUser[]>([])
  const [match, setMatch] = useState<RoomMatch | null>(null)
  const currentHostIdRef = useRef<string>('')
  const pathnameRef = useRef(pathname)

  useEffect(() => {
    pathnameRef.current = pathname
  }, [pathname])

  // Route guard: one-time check on mount
  useEffect(() => {
    get(ref(db, `rooms/${code}/meta/status`)).then((snap) => {
      if (!snap.exists()) { router.replace('/'); return }
      const status = snap.val() as RoomStatus
      const correct = `/room/${code}${STATUS_SUFFIX[status]}`
      if (pathname !== correct) router.replace(correct)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Meta listener: status-driven navigation + age-based cleanup
  useEffect(() => {
    return onValue(ref(db, `rooms/${code}/meta`), (snap) => {
      if (!snap.exists()) return
      const m = snap.val() as RoomMeta
      setMeta(m)
      currentHostIdRef.current = m.hostId

      const correct = `/room/${code}${STATUS_SUFFIX[m.status]}`
      if (pathnameRef.current !== correct) router.push(correct)

      if (Date.now() - m.createdAt > 2 * 60 * 60 * 1000) deleteRoom(code)
    })
  }, [code, router])

  // Users listener + deterministic host transfer
  useEffect(() => {
    return onValue(ref(db, `rooms/${code}/users`), (snap) => {
      if (!snap.exists()) return
      const raw = snap.val() as Record<string, RoomUser>
      const list = Object.values(raw).sort((a, b) => a.joinedAt - b.joinedAt)
      setUsers(list)

      const hostPresent = list.some((u) => u.userId === currentHostIdRef.current)
      if (!hostPresent && list.length > 0 && list[0].userId === userId) {
        updateHostId(code, userId)
      }
    })
  }, [code, userId])

  // Match listener
  useEffect(() => {
    return onValue(ref(db, `rooms/${code}/match`), (snap) => {
      if (snap.exists()) setMatch(snap.val() as RoomMatch)
    })
  }, [code])

  // Register disconnect cleanup for this user
  useEffect(() => {
    if (userId) registerDisconnect(code, userId)
  }, [code, userId])

  // Self-eviction: redirect home if host removes this user.
  // Does NOT watch own user node — that disappears on mobile refresh too.
  // Only kicked/ is written by an intentional host action, making it unambiguous.
  useEffect(() => {
    if (!userId) return
    return onValue(ref(db, `rooms/${code}/kicked/${userId}`), (snap) => {
      if (snap.val() === true) router.push('/')
    })
  }, [code, userId, router])

  if (!meta || !identity) return null

  const value: RoomContextValue = {
    roomCode: code,
    userId,
    nickname,
    isHost: meta.hostId === userId,
    users,
    mode: meta.mode,
    contentType: meta.contentType,
    platforms: meta.platforms,
    dealbreakers: meta.dealbreakers ?? [],
    status: meta.status,
    currentPage: meta.currentPage,
    match,
  }

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>
}
