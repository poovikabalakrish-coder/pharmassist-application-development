import 'server-only'
import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { pharmassistAccess } from '@/lib/db/schema'

export async function getAccess() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  await db.insert(pharmassistAccess).values({ userId: session.user.id }).onConflictDoNothing()
  const [access] = await db.select().from(pharmassistAccess).where(eq(pharmassistAccess.userId, session.user.id)).limit(1)
  if (!access) throw new Error('Access record unavailable')
  return { user: session.user, access }
}

export async function requireApprovedRole(roles: string[]) {
  const current = await getAccess()
  if (!current || current.access.status !== 'approved' || !roles.includes(current.access.role)) throw new Error('Not authorized')
  return current
}
