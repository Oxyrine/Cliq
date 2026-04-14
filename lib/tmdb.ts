// lib/tmdb.ts
import type { ContentType, Platform, TMDbTitle } from '@/types'
import { PLATFORM_PROVIDER_IDS } from '@/types'

export const POSTER_BASE = 'https://image.tmdb.org/t/p/w500'

export function getPosterUrl(path: string): string {
  return `${POSTER_BASE}${path}`
}

async function proxyFetch(path: string, params: Record<string, string> = {}): Promise<any> {
  const qs = new URLSearchParams(params).toString()
  const url = `/api/tmdb/${path}${qs ? `?${qs}` : ''}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TMDb request failed: ${res.status}`)
  return res.json()
}

export async function discoverTitles(
  contentType: ContentType,
  platforms: Platform[],
  page: number,
): Promise<TMDbTitle[]> {
  const providerIds = platforms
    .map((p) => PLATFORM_PROVIDER_IDS[p])
    .filter(Boolean)
    .join('|')

  if (!providerIds) return []

  const mediaTypes: Array<'movie' | 'tv'> =
    contentType === 'both' ? ['movie', 'tv']
    : contentType === 'movie' ? ['movie']
    : ['tv']

  const results = await Promise.all(
    mediaTypes.map((type) =>
      proxyFetch(`discover/${type}`, {
        with_watch_providers: providerIds,
        watch_region: 'US',
        sort_by: 'popularity.desc',
        page: String(page),
      }).then((data) =>
        (data.results as TMDbTitle[]).map((t) => ({ ...t, media_type: type }))
      )
    )
  )

  if (mediaTypes.length === 2) {
    const [movies, shows] = results
    const interleaved: TMDbTitle[] = []
    const max = Math.max(movies.length, shows.length)
    for (let i = 0; i < max; i++) {
      if (movies[i]) interleaved.push(movies[i])
      if (shows[i]) interleaved.push(shows[i])
    }
    return interleaved.slice(0, 20)
  }

  return results[0].slice(0, 20)
}

export async function getWatchProviders(
  tmdbId: number,
  mediaType: 'movie' | 'tv' = 'movie',
): Promise<string[]> {
  const data = await proxyFetch(`${mediaType}/${tmdbId}/watch/providers`)
  const us = data?.results?.US
  if (!us) return []
  const providers = [...(us.flatrate ?? []), ...(us.free ?? [])]
  return [...new Set<string>(providers.map((p: any) => p.provider_name))]
}

export function getTitleName(title: TMDbTitle): string {
  return title.title ?? title.name ?? 'Unknown'
}
