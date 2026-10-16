import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Role } from '@/lib/db/schema'

export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const [row] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      learningStyle: user.learningStyle,
    })
    .from(user)
    .where(eq(user.id, session.user.id))
  return row ?? null
}

export async function requireUser(allowed?: Role[]) {
  const current = await getCurrentUser()
  if (!current) redirect('/sign-in')
  if (allowed && !allowed.includes(current.role)) redirect('/dashboard')
  return current
}

export const roleHome: Record<Role, string> = {
  student: '/student',
  teacher: '/teacher',
  admin: '/admin',
}
