# Design: Lobby QR Code, Export My Likes, Host Kick

**Date:** 2026-04-15  
**Status:** Approved  
**Features:** 3 independent UX improvements to Cliq

---

## Overview

Three friction points in the couch-session flow:

1. Reading a 4-letter room code aloud is awkward — a QR code removes it entirely.
2. Users discover movies they love but lose them when the session ends — "Export My Likes" captures their personal list.
3. One AFK user holds the entire session hostage — the host can now drop them.

---

## Feature 1: QR Code in Lobby

### What changes
`components/Lobby.tsx` — add a QR code block between the room code display and the "Copy Invite Link" button.

### New dependency
`react-qr-code` — SVG-based, ~4KB gzip, no network requests, SSR-safe.

### Data
Encodes the existing `shareUrl` value already computed in Lobby:
```
${window.location.origin}/room/join?code=${roomCode}
```

### Rendering
- Only renders client-side (`typeof window !== 'undefined'` guard — same pattern as `shareUrl`).
- White rounded square (`bg-white rounded-2xl p-4`) at 200×200px.
- No GlassEffect wrapping the QR — white-on-dark is the intentional contrast. GlassEffect blur would degrade scannability.
- Centered, between room code and copy-link button.

### No new state, no new Firebase reads.

---

## Feature 2: Export My Likes

### Problem
Firebase `likes/{tmdbId}/{uid}: true` stores only IDs. Title names live in CardDeck's local state at swipe time. Fetching them back from TMDb at match time = N+1 API trap.

### Write side — `components/CardDeck.tsx`
In `handleLike()`, after `recordLike()`, append to sessionStorage key `cp_liked_titles`:

```ts
type LikedTitle = { title: string; year: string }
```

Use `getTitleName(card)` and `getYear(card)` — both already in `lib/tmdb.ts`. Only these two fields. No TMDb payload dumping.

```ts
const existing: LikedTitle[] = JSON.parse(sessionStorage.getItem('cp_liked_titles') ?? '[]')
existing.push({ title: getTitleName(card), year: getYear(card) })
sessionStorage.setItem('cp_liked_titles', JSON.stringify(existing))
```

### Read side — `components/MatchScreen.tsx`
Below the Runners-Up accordion, add an "Export My Likes" button.

**Visibility:** Only rendered if `cp_liked_titles` parses to a non-empty array.

**Share string format:**
```
My Cliq picks: Dune: Part Two (2024) · Oppenheimer (2023) · The Bear (2022)
```
Separator: ` · ` (space-middot-space). Year in parens after title.

**Share logic (same pattern as existing ShareButton in MatchScreen):**
1. Try `navigator.share({ text })` — pulls up native iOS/Android share sheet.
2. If `navigator.share` is unavailable or throws (desktop), fall back to `navigator.clipboard.writeText(text)`.
3. Show 2s "Copied!" label on fallback — same as existing ShareButton.

**Scoping:** Shown to all users (host and guests) — the host swipes too.

**SessionStorage lifetime:** Persists for the browser session. Not cleared after export — user may want to share multiple times or to multiple destinations.

---

## Feature 3: Host Kick + WaitingState Upgrade

### Firebase structure addition
```
rooms/{code}/kicked/{userId}: true
```

Written by host when dropping a user. Never written by any other path.

### Race condition: why not watch own user node

Firebase `onDisconnect()` fires on mobile refresh, causing `users/{uid}` to disappear for ~500ms before reconnect rewrites it. Watching own node disappearance → false kick on refresh. The `kicked/` path is only ever written by the host's explicit action — unambiguous.

### `lib/room.ts` additions
```ts
// Path helper
const kickedRef = (code: string, userId: string) =>
  ref(db, `rooms/${code}/kicked/${userId}`)

// Action — two sequential writes, no transaction needed
export async function kickUser(code: string, userId: string) {
  await set(kickedRef(code, userId), true)
  await remove(userRef(code, userId))
}
```

### `context/RoomProvider.tsx` addition
On mount (alongside existing listeners), add:
```ts
const kickedPath = ref(db, `rooms/${code}/kicked/${ownUserId}`)
onValue(kickedPath, (snap) => {
  if (snap.val() === true) router.push('/')
})
```

Cleanup in the existing `useEffect` return. No kicked-user message — silent redirect to `/` (home landing page). User sees the session is gone; intent is clear.

### `components/WaitingState.tsx` upgrade
Component becomes context-aware via `useRoom()`. Two render paths:

**Guest path (unchanged):**
```
🍿 (pulsing)
"You're done!"
"Waiting for the slowpokes to catch up…"
```

**Host path:**
```
🍿 (pulsing)
"You're done!"
"Waiting for…"
[nickname]  [Drop]
[nickname]  [Drop]
```

- Waiting list = `users.filter(u => !u.deckFinished)`
- Each row: nickname left, "Drop" button right — same frosted-glass row style as Lobby user list.
- "Drop" calls `kickUser(roomCode, user.userId)`.
- If waiting list is empty (everyone finished simultaneously), host sees the guest path — no list rendered.

### WaitingState props
Currently takes no props. Post-change it uses `useRoom()` internally — no prop changes needed at the CardDeck call site.

---

## Files Changed

| File | Change |
|------|--------|
| `package.json` | Add `react-qr-code` |
| `components/Lobby.tsx` | Add QR code block |
| `components/CardDeck.tsx` | Append to `cp_liked_titles` on like |
| `components/MatchScreen.tsx` | Add "Export My Likes" button + share logic |
| `components/WaitingState.tsx` | Context-aware host vs guest paths + kick UI |
| `lib/room.ts` | Add `kickedRef`, `kickUser` |
| `context/RoomProvider.tsx` | Add self-eviction listener on `kicked/{ownUserId}` |

## Files NOT changed
- `types/index.ts` — no new types needed (LikedTitle is local to CardDeck/MatchScreen)
- `lib/tmdb.ts` — `getTitleName`, `getYear` already exist
- Firebase rules — `kicked/` path falls under the existing blanket `.read`/`.write: true` on `rooms/$roomCode`

---

## Out of Scope
- Persisting the kicked list across sessions (ephemeral rooms are deleted after 2h anyway)
- Animating the QR code reveal
- Sorting the Export My Likes list (order = swipe order, which is natural)
- Confirming before kick ("Are you sure?") — host intent is unambiguous in context
