// lib/tmdb.ts
import type { ContentType, Platform, TMDbTitle, TMDbTitleDetails } from '@/types'
import { PLATFORM_PROVIDER_IDS } from '@/types'

export const POSTER_BASE = 'https://image.tmdb.org/t/p/w500'

export function getPosterUrl(path: string): string {
  return `${POSTER_BASE}${path}`
}

async function proxyFetch(path: string, params: Record<string, string> = {}, signal?: AbortSignal): Promise<any> {
  const qs = new URLSearchParams(params).toString()
  const url = `/api/tmdb/${path}${qs ? `?${qs}` : ''}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`TMDb request failed: ${res.status}`)
  return res.json()
}

export async function discoverTitles(
  contentType: ContentType,
  platforms: Platform[],
  page: number,
  dealbreakers?: number[],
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

  const baseParams: Record<string, string> = {
    with_watch_providers: providerIds,
    watch_region: 'US',
    sort_by: 'popularity.desc',
    page: String(page),
  }
  if (dealbreakers && dealbreakers.length > 0) {
    baseParams.without_genres = dealbreakers.join(',')
  }

  const results = await Promise.all(
    mediaTypes.map((type) =>
      proxyFetch(`discover/${type}`, baseParams).then((data) =>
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

export async function getTitleDetails(mediaType: 'movie' | 'tv', id: number): Promise<TMDbTitleDetails> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)
  try {
    const data = await proxyFetch(`${mediaType}/${id}`, { append_to_response: 'credits' }, controller.signal)
    clearTimeout(timer)
    return data as TMDbTitleDetails
  } catch (e) {
    clearTimeout(timer)
    throw e
  }
}

export function formatRuntime(minutes?: number, episodeRuntimes?: number[]): string {
  const mins = minutes ?? episodeRuntimes?.[0]
  if (!mins) return '—'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function getYear(details: TMDbTitleDetails): string {
  const date = details.release_date ?? details.first_air_date
  return date ? date.slice(0, 4) : '—'
}
