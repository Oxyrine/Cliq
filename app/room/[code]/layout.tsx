export const dynamic = 'force-dynamic'

import { RoomProvider } from '@/context/RoomProvider'

export default async function RoomLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  return <RoomProvider code={code}>{children}</RoomProvider>
}
