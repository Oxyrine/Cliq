// app/api/tmdb/[...path]/route.ts
import { type NextRequest } from 'next/server'

const TMDB_BASE = 'https://api.themoviedb.org/3'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params
  const pathStr = path.join('/')

  const searchParams = new URLSearchParams(request.nextUrl.searchParams)
  searchParams.set('api_key', process.env.TMDB_API_KEY!)

  const url = `${TMDB_BASE}/${pathStr}?${searchParams.toString()}`

  const revalidate = pathStr.startsWith('discover') ? 43200 : 3600

  const res = await fetch(url, { next: { revalidate } })
  const data = await res.json()

  return Response.json(data, { status: res.status })
}
