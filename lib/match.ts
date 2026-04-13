import type { TMDbTitle } from '@/types'

export function checkStrictMatch(
  likesForTitle: Record<string, true>,
  userCount: number
): boolean {
  return Object.keys(likesForTitle).length === userCount
}

export function checkCasualMatch(
  likesForTitle: Record<string, true>,
  userCount: number
): boolean {
  return Object.keys(likesForTitle).length >= Math.ceil(userCount * 0.6)
}

export function scoreByGenreAffinity(
  candidateGenreIds: number[],
  userLikedTitles: TMDbTitle[][]
): number {
  return userLikedTitles.reduce((total, userTitles) => {
    const userGenres = new Set(userTitles.flatMap((t) => t.genre_ids))
    const hasOverlap = candidateGenreIds.some((g) => userGenres.has(g))
    return total + (hasOverlap ? 1 : 0)
  }, 0)
}

export function pickBestCasualMatch(
  candidateIds: number[],
  titlesById: Record<number, TMDbTitle>,
  userLikedTitlesMap: Record<string, TMDbTitle[]>
): number {
  const userLikedTitles = Object.values(userLikedTitlesMap)
  return candidateIds.reduce((bestId, id) => {
    const candidateScore = scoreByGenreAffinity(
      titlesById[id].genre_ids,
      userLikedTitles
    )
    const bestScore = scoreByGenreAffinity(
      titlesById[bestId].genre_ids,
      userLikedTitles
    )
    return candidateScore > bestScore ? id : bestId
  })
}
