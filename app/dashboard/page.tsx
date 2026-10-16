import { redirect } from 'next/navigation'
import { requireUser, roleHome } from '@/lib/session'

export default async function DashboardPage() {
  const current = await requireUser()
  if (current.role === 'student' && !current.learningStyle) redirect('/learning-test')
  redirect(roleHome[current.role])
}
