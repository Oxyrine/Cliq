<div align="center">

# Cliq

### Stop arguing about what to watch. Start watching.

**Cliq** is a real-time group app that turns "what should we watch tonight?" into a 60-second decision. Everyone swipes on movies and TV shows — when the group agrees, you've got your pick.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-frontend--five--beta--30.vercel.app-7c3aed?style=for-the-badge&logo=vercel)](https://frontend-five-beta-30.vercel.app)

</div>

---

## How it works

1. **Host creates a room** — picks platforms, filters, and match mode
2. **Guests join instantly** — scan the QR code on the lobby screen, no account needed
3. **Everyone swipes** — right to like, left to pass, down to veto
4. **Cliq finds the match** — first title the group agrees on wins

> **Strict mode** — everyone has to like it.
> **Casual mode** — 60%+ of the group likes it. Someone's always indecisive.

---

## Features

| | |
|---|---|
| **QR lobby** | Host's screen shows a scannable QR — guests are in the room in two taps |
| **Real-time sync** | Everyone's swipes update live, no refresh needed |
| **Tap to flip** | Tap a card to see the logline, rating, runtime, and cast before you decide |
| **Undo last swipe** | Swiped past something? Hit undo (up to 3 times) |
| **Dealbreakers** | Host can exclude genres the group is sick of |
| **Veto** | Each person gets one nuclear option per session |
| **Runners-up** | Match screen shows what almost won — shareable with one tap |
| **Export My Likes** | Walk away with a personal list of every title you liked, ready to share |
| **Host kick** | Someone put their phone down? Host can drop them and keep the session moving |
| **No account required** | Pick a name (or get a random one), join, swipe |

---

## Stack

- **Next.js 16** — App Router, server components, edge-ready
- **Firebase Realtime Database** — live sync across all devices
- **TMDb API** — movie and TV data, watch providers, cast
- **Framer Motion** — swipe physics and card animations
- **Tailwind CSS v4** — liquid glass UI system
- **OGL** — WebGL animated background
- **Vercel** — hosting and deployment

---

## Running locally

```bash
git clone https://github.com/Oxyrine/Cliq.git
cd Cliq
npm install
```

Create a `.env.local` file:

```env
TMDB_API_KEY=your_tmdb_v3_key

NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_DATABASE_URL=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Firebase rules** — set read/write to true on `rooms/$roomCode` for development.

---

<div align="center">

Built for the couch. Not the algorithm.

</div>
