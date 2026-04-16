const MONIKERS = [
  'The Godfather', 'Jedi Master', 'Couch Potato', 'Top Gun', 'The Dude',
  'Avenger', 'Dark Knight', 'The Mandalorian', 'Ferris Bueller', 'John Wick',
  'The Terminator', 'Captain Marvel', 'Neo', 'Ellen Ripley', 'Jack Sparrow',
  'Indiana Jones', 'The Bride', 'Morpheus', 'Tyler Durden', 'Forrest Gump',
  'The Joker', 'Princess Leia', 'Han Solo', 'Katniss', 'Marty McFly',
  'Hannibal Lecter', 'Verbal Kint', 'Travis Bickle', 'Holly Golightly', 'Vito Corleone',
]

export function getRandomMoniker(): string {
  return MONIKERS[Math.floor(Math.random() * MONIKERS.length)]
}

export function generateUserId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

const KEYS = {
  userId: 'cp_userId',
  nickname: 'cp_nickname',
  roomCode: 'cp_roomCode',
} as const

export function saveIdentity(userId: string, nickname: string, roomCode: string): void {
  sessionStorage.setItem(KEYS.userId, userId)
  sessionStorage.setItem(KEYS.nickname, nickname)
  sessionStorage.setItem(KEYS.roomCode, roomCode)
}

export function loadIdentity(): { userId: string; nickname: string; roomCode: string } | null {
  if (typeof window === 'undefined') return null
  const userId = sessionStorage.getItem(KEYS.userId)
  const nickname = sessionStorage.getItem(KEYS.nickname)
  const roomCode = sessionStorage.getItem(KEYS.roomCode)
  if (userId === null || nickname === null || roomCode === null) return null
  return { userId, nickname, roomCode }
}

export function clearIdentity(): void {
  Object.values(KEYS).forEach((k) => sessionStorage.removeItem(k))
}
