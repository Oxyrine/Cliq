import { describe, it, expect } from 'vitest'
import {
  checkStrictMatch,
  checkCasualMatch,
  scoreByGenreAffinity,
  rankAllByVotes,
} from '../lib/match'
import type { TMDbTitle } from '../types'

const makeTitle = (id: number, genre_ids: number[]): TMDbTitle => ({
  id,
  genre_ids,
  poster_path: '/test.jpg',
  vote_average: 7,
  overview: 'Test',
  title: `Title ${id}`,
})

describe('checkStrictMatch', () => {
  it('returns true when all users liked', () => {
    expect(checkStrictMatch({ u1: true, u2: true, u3: true }, 3)).toBe(true)
  })
  it('returns false when not all users liked', () => {
    expect(checkStrictMatch({ u1: true, u2: true }, 3)).toBe(false)
  })
  it('returns false for empty likes', () => {
    expect(checkStrictMatch({}, 3)).toBe(false)
  })
  it('returns true for single user liking in 1-person scenario', () => {
    expect(checkStrictMatch({ u1: true }, 1)).toBe(true)
  })
})

describe('checkCasualMatch', () => {
  it('returns true when >= 60% liked: 3 of 4', () => {
    expect(checkCasualMatch({ u1: true, u2: true, u3: true }, 4)).toBe(true)
  })
  it('returns false when < 60% liked: 2 of 4', () => {
    expect(checkCasualMatch({ u1: true, u2: true }, 4)).toBe(false)
  })
  it('requires ceil(2*0.6)=2 likes for 2-person room', () => {
    expect(checkCasualMatch({ u1: true }, 2)).toBe(false)
    expect(checkCasualMatch({ u1: true, u2: true }, 2)).toBe(true)
  })
  it('requires ceil(5*0.6)=3 likes for 5-person room', () => {
    expect(checkCasualMatch({ u1: true, u2: true }, 5)).toBe(false)
    expect(checkCasualMatch({ u1: true, u2: true, u3: true }, 5)).toBe(true)
  })
})

describe('scoreByGenreAffinity', () => {
  it('returns 0 when no users provided', () => {
    expect(scoreByGenreAffinity([28, 12], [])).toBe(0)
  })
  it('scores 1 for each user who liked at least one matching genre', () => {
    const user1Likes = [makeTitle(1, [28, 12])]
    const user2Likes = [makeTitle(2, [35])]
    expect(scoreByGenreAffinity([28], [user1Likes, user2Likes])).toBe(1)
  })
  it('scores all users when all liked matching genres', () => {
    const user1Likes = [makeTitle(1, [28])]
    const user2Likes = [makeTitle(2, [28, 12])]
    expect(scoreByGenreAffinity([28], [user1Likes, user2Likes])).toBe(2)
  })
  it('does not double-count when user liked multiple matching titles', () => {
    const user1Likes = [makeTitle(1, [28]), makeTitle(2, [28])]
    expect(scoreByGenreAffinity([28], [user1Likes])).toBe(1)
  })
})

describe('rankAllByVotes', () => {
  it('ranks by like count descending', () => {
    const allLikes = {
      '1': { u1: true as const },
      '2': { u1: true as const, u2: true as const, u3: true as const },
      '3': { u1: true as const, u2: true as const },
    }
    const titlesById = {
      1: makeTitle(1, [28]),
      2: makeTitle(2, [35]),
      3: makeTitle(3, [12]),
    }
    const result = rankAllByVotes(allLikes, titlesById, {})
    expect(result[0]).toBe(2)
    expect(result[1]).toBe(3)
    expect(result[2]).toBe(1)
  })

  it('uses genre affinity as tiebreaker', () => {
    const allLikes = {
      '1': { u1: true as const, u2: true as const },
      '2': { u1: true as const, u2: true as const },
    }
    const titlesById = {
      1: makeTitle(1, [28]),
      2: makeTitle(2, [35]),
    }
    const userLikedTitlesMap = { u1: [makeTitle(10, [28])] }
    const result = rankAllByVotes(allLikes, titlesById, userLikedTitlesMap)
    expect(result[0]).toBe(1)
  })

  it('excludes titles not in titlesById', () => {
    const allLikes = {
      '1': { u1: true as const },
      '99': { u1: true as const, u2: true as const },
    }
    const titlesById = { 1: makeTitle(1, [28]) }
    const result = rankAllByVotes(allLikes, titlesById, {})
    expect(result).toEqual([1])
  })

  it('returns empty array when no titles match', () => {
    const result = rankAllByVotes({}, {}, {})
    expect(result).toEqual([])
  })
})
