# Lobby QR Code, Export My Likes, Host Kick — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a QR code to the Lobby for frictionless room joining, let users export their liked titles at session end, and let the host drop AFK users from the Waiting State.

**Architecture:** Three independent features. Feature 1 (QR) is pure UI. Feature 2 (Export) writes to sessionStorage in CardDeck and reads it in MatchScreen. Feature 3 (Kick) adds a Firebase `kicked/` path, a self-eviction listener in RoomProvider, and upgrades WaitingState to be context-aware.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind CSS v4, Firebase RTDB, Framer Motion, `react-qr-code` (new dependency)

---

## File Map

| File | Change |
|------|--------|
| `package.json` | Add `react-qr-code` |
| `types/index.ts` | Add `release_date?`, `first_air_date?` to `TMDbTitle` |
| `components/Lobby.tsx` | Add QR code block between room-code display and copy button |
| `components/CardDeck.tsx` | Write `{ title, year }` to `cp_liked_titles` sessionStorage in `handleLike()` |
| `components/MatchScreen.tsx` | Add `ExportButton` component + render it after runners-up accordion |
| `lib/room.ts` | Add `kickedRef` path helper and `kickUser` async function |
| `context/RoomProvider.tsx` | Add self-eviction `onValue` listener for `rooms/{code}/kicked/{userId}` |
| `components/WaitingState.tsx` | Rewrite to use `useRoom()`, show host kick UI vs guest waiting message |

---

## Task 1: Install react-qr-code

**Files:**
- Modify: `frontend/package.json` (via npm install)

- [ ] **Step 1: Install the package**

```bash
cd c:/Documents/CLAUDE/frontend && npm install react-qr-code
```

Expected output: `added 1 package` (or similar). No peer dep warnings.

- [ ] **Step 2: Verify it's in package.json**

```bash
grep react-qr-code c:/Documents/CLAUDE/frontend/package.json
```

Expected: `"react-qr-code": "^x.x.x"` present in dependencies.

- [ ] **Step 3: Commit**

```bash
cd c:/Documents/CLAUDE/frontend && git add package.json package-lock.json && git commit -m "chore: add react-qr-code dependency"
```

---

## Task 2: Add date fields to TMDbTitle

**Files:**
- Modify: `types/index.ts:64-73`

TMDb discover responses include `release_date` (movies) and `first_air_date` (TV) at the list level, but the type doesn't declare them. We need them in `handleLike()` to record the year.

- [ ] **Step 1: Add the two optional fields to TMDbTitle**

In `types/index.ts`, find the `TMDbTitle` interface (line 64). Add the two fields after `media_type`:

```ts
export interface TMDbTitle {
  id: number
  title?: string
  name?: string
  genre_ids: number[]
  poster_path: string
  vote_average: number
  overview: string
  media_type?: 'movie' | 'tv'
  release_date?: string    // movies — e.g. "2024-03-01"
  first_air_date?: string  // TV shows — e.g. "2022-06-17"
}
```

- [ ] **Step 2: Type-check**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add types/index.ts && git commit -m "feat: add release_date and first_air_date to TMDbTitle"
```

---

## Task 3: QR Code in Lobby

**Files:**
- Modify: `components/Lobby.tsx`

- [ ] **Step 1: Add the QRCode import**

At the top of `components/Lobby.tsx`, add after the existing imports:

```ts
import QRCode from 'react-qr-code'
```

- [ ] **Step 2: Insert the QR block between the room code and the copy button**

The current layout in the return has this order (lines 30–40):
1. Room code `<div>` (text-5xl roomCode)
2. Copy Invite Link `<button>`

Insert the QR block between them:

```tsx
<div className="text-center">
  <p className="text-sm text-zinc-400">Room Code</p>
  <p className="mt-1 text-5xl font-bold tracking-widest">{roomCode}</p>
</div>

{shareUrl && (
  <div className="rounded-2xl bg-white p-4">
    <QRCode value={shareUrl} size={200} />
  </div>
)}

<button
  onClick={copyLink}
  className="rounded-xl border border-zinc-700 px-5 py-2 text-sm text-zinc-300 hover:border-zinc-500"
>
  Copy Invite Link
</button>
```

- [ ] **Step 3: Type-check**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add components/Lobby.tsx && git commit -m "feat: add QR code to lobby for frictionless room joining"
```

---

## Task 4: Track liked titles in sessionStorage (CardDeck)

**Files:**
- Modify: `components/CardDeck.tsx:165-172`

`handleLike()` currently calls `recordLike()` then `advanceDeck()`. We insert a sessionStorage write between them. The year is extracted from the two date fields added in Task 2.

- [ ] **Step 1: Update handleLike to write to sessionStorage**

Find `handleLike` at line 165. Replace the function body with:

```ts
async function handleLike(title: TMDbTitle) {
  setUndoStack((prev) => {
    const entry = { title, wasLike: true }
    return prev.length >= UNDO_CAP ? [...prev.slice(1), entry] : [...prev, entry]
  })
  await recordLike(roomCode, title.id, userId)

  // Persist liked title for post-session Export My Likes
  const year = (title.release_date ?? title.first_air_date ?? '').slice(0, 4) || '—'
  const stored = JSON.parse(
    sessionStorage.getItem('cp_liked_titles') ?? '[]'
  ) as Array<{ title: string; year: string }>
  stored.push({ title: getTitleName(title), year })
  sessionStorage.setItem('cp_liked_titles', JSON.stringify(stored))

  advanceDeck()
}
```

`getTitleName` is already imported on line 7 from `@/lib/tmdb`.

- [ ] **Step 2: Type-check**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/CardDeck.tsx && git commit -m "feat: persist liked titles to sessionStorage for export"
```

---

## Task 5: Export My Likes button in MatchScreen

**Files:**
- Modify: `components/MatchScreen.tsx`

Add an `ExportButton` component (parallel to the existing `ShareButton` at line 10) and render it after the runners-up accordion (after line 145).

- [ ] **Step 1: Add ExportButton component**

In `components/MatchScreen.tsx`, add the following function directly after the existing `ShareButton` function (after its closing `}`, before `export function MatchScreen`):

```tsx
function ExportButton() {
  const [label, setLabel] = useState('Export My Likes')
  const likes =
    typeof window !== 'undefined'
      ? (JSON.parse(
          sessionStorage.getItem('cp_liked_titles') ?? '[]'
        ) as Array<{ title: string; year: string }>)
      : []

  if (likes.length === 0) return null

  async function handleExport() {
    const text =
      'My Cliq picks: ' +
      likes.map((l) => `${l.title} (${l.year})`).join(' · ')
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch {
        // user cancelled or share not supported — fall through to clipboard
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      setLabel('Copied!')
      setTimeout(() => setLabel('Export My Likes'), 2000)
    }
  }

  return (
    <button
      onClick={handleExport}
      className="mt-2 w-full max-w-xs rounded-2xl border border-zinc-700 bg-zinc-800 py-3 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 active:scale-95"
    >
      {label}
    </button>
  )
}
```

`useState` is already imported at line 3. No new imports needed.

- [ ] **Step 2: Render ExportButton after the runners-up accordion**

In `MatchScreen`'s return, find the runners-up accordion block (ends at line 145 with `</details>`) and the CTA block (starts at line 147 with `{/* CTA */}`). Insert `<ExportButton />` between them:

```tsx
      {/* Runners-up accordion */}
      {match.runnersUp && match.runnersUp.length > 0 && (
        <details ...>
          ...
        </details>
      )}

      <ExportButton />

      {/* CTA */}
      <button
        onClick={handlePickAnother}
        ...
      >
        Pick Another Night
      </button>
```

- [ ] **Step 3: Type-check**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add components/MatchScreen.tsx && git commit -m "feat: add Export My Likes button to match screen"
```

---

## Task 6: kickUser helper in lib/room.ts

**Files:**
- Modify: `lib/room.ts:133-134` (insert after `recordVeto`)

`set` and `remove` are already imported from `firebase/database` at line 2. `userRef` is already defined at line 13. No new imports needed.

- [ ] **Step 1: Add kickedRef path helper and kickUser function**

In `lib/room.ts`, find `recordVeto` (ends at line 133). After its closing `}`, insert:

```ts
export const kickedRef = (code: string, userId: string) =>
  ref(db, `rooms/${code}/kicked/${userId}`)

export async function kickUser(code: string, userId: string): Promise<void> {
  await set(kickedRef(code, userId), true)
  await remove(userRef(code, userId))
}
```

- [ ] **Step 2: Type-check**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/room.ts && git commit -m "feat: add kickUser Firebase helper with kicked/ path"
```

---

## Task 7: Self-eviction listener in RoomProvider

**Files:**
- Modify: `context/RoomProvider.tsx:100-103`

`onValue` and `ref` are already imported from `firebase/database` at line 11. `router` is already declared. The new `useEffect` goes after the existing `registerDisconnect` effect (line 101–103) and before the `if (!meta || !identity)` guard (line 105).

- [ ] **Step 1: Add the kick listener useEffect**

In `context/RoomProvider.tsx`, find the comment `// Register disconnect cleanup for this user` (line 100) and the block after it (lines 101–103). Insert the new effect directly after line 103:

```ts
  // Register disconnect cleanup for this user
  useEffect(() => {
    if (userId) registerDisconnect(code, userId)
  }, [code, userId])

  // Self-eviction: redirect home if host removes this user
  // Does NOT watch own user node — that disappears on mobile refresh too.
  // Only the kicked/ path is written by an intentional host action.
  useEffect(() => {
    if (!userId) return
    return onValue(ref(db, `rooms/${code}/kicked/${userId}`), (snap) => {
      if (snap.val() === true) router.push('/')
    })
  }, [code, userId, router])

  if (!meta || !identity) return null
```

- [ ] **Step 2: Type-check**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add context/RoomProvider.tsx && git commit -m "feat: redirect kicked users home via kicked/ Firebase listener"
```

---

## Task 8: WaitingState host kick UI

**Files:**
- Modify: `components/WaitingState.tsx` (full rewrite — currently 21 lines)

The component gains `useRoom()` access. For hosts with pending users, it shows a named list with "Drop" buttons. For guests (or when everyone has finished), it shows the original pulsing message.

- [ ] **Step 1: Rewrite WaitingState**

Replace the entire contents of `components/WaitingState.tsx` with:

```tsx
'use client'

import { motion } from 'framer-motion'
import { useRoom } from '@/context/RoomProvider'
import { kickUser } from '@/lib/room'

export function WaitingState() {
  const { users, isHost, roomCode } = useRoom()
  const waiting = users.filter((u) => !u.deckFinished)

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
      <motion.div
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
        className="text-6xl"
      >
        🍿
      </motion.div>

      <div className="w-full max-w-sm">
        <p className="text-xl font-semibold">You're done!</p>

        {isHost && waiting.length > 0 ? (
          <div className="mt-4">
            <p className="mb-3 text-sm text-zinc-400">Waiting for…</p>
            <ul className="flex flex-col gap-2">
              {waiting.map((u) => (
                <li
                  key={u.userId}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 px-4 py-3"
                >
                  <span className="font-medium">{u.nickname}</span>
                  <button
                    onClick={() => kickUser(roomCode, u.userId)}
                    className="rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-400 transition hover:border-red-800 hover:text-red-400"
                  >
                    Drop
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-zinc-400">Waiting for the slowpokes to catch up…</p>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Run all tests to confirm nothing regressed**

```bash
cd c:/Documents/CLAUDE/frontend && npx vitest run
```

Expected: all 26 tests pass.

- [ ] **Step 4: Commit**

```bash
git add components/WaitingState.tsx && git commit -m "feat: host can see and drop AFK users from waiting state"
```

---

## Task 9: Final verification

- [ ] **Step 1: Full type check across all changed files**

```bash
cd c:/Documents/CLAUDE/frontend && npx tsc --noEmit
```

Expected: 0 errors, 0 warnings.

- [ ] **Step 2: Full test run**

```bash
cd c:/Documents/CLAUDE/frontend && npx vitest run
```

Expected: 26 tests pass.

- [ ] **Step 3: Manual smoke test checklist**

Open the dev server (`npm run dev`) and verify:

**QR code:**
- [ ] Create a room → Lobby shows a sharp white QR square between the code and copy-link button
- [ ] Scan with a phone camera → opens the join page with the code pre-filled

**Export My Likes:**
- [ ] Join as guest, swipe right on ≥1 movie → finish swiping → reach Match screen
- [ ] "Export My Likes" button appears below the runners-up accordion
- [ ] On mobile: tapping opens the native share sheet with `My Cliq picks: Title (Year) · ...`
- [ ] On desktop: tapping copies to clipboard, button label changes to "Copied!" for 2s
- [ ] Swipe right on 0 movies → reach Match screen → no Export button visible

**Host kick:**
- [ ] Open two tabs (Host + Guest). Guest finishes deck → WaitingState shows → no kick UI for guest
- [ ] Host finishes deck → WaitingState shows guest's name with "Drop" button
- [ ] Host clicks "Drop" → guest tab redirects to home page
- [ ] Guest refreshes mid-session → does NOT get redirected home (the race condition fix)
