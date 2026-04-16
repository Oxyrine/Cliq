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

export function rankAllByVotes(
  allLikes: Record<string, Record<string, true>>,
  titlesById: Record<number, TMDbTitle>,
  userLikedTitlesMap: Record<string, TMDbTitle[]>,
): number[] {
  const userLikedArrays = Object.values(userLikedTitlesMap)

  return Object.keys(allLikes)
    .map(Number)
    .filter((id) => titlesById[id] !== undefined)
    .sort((a, b) => {
      const likeCountA = Object.keys(allLikes[String(a)]).length
      const likeCountB = Object.keys(allLikes[String(b)]).length
      if (likeCountB !== likeCountA) return likeCountB - likeCountA
      const affinityA = scoreByGenreAffinity(titlesById[a].genre_ids, userLikedArrays)
      const affinityB = scoreByGenreAffinity(titlesById[b].genre_ids, userLikedArrays)
      return affinityB - affinityA
    })
}
