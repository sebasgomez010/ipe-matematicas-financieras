import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { getCurrentUser } from '@/lib/session'

export default async function SignInPage() {
  const current = await getCurrentUser()
  if (current) redirect('/dashboard')
  return <AuthForm mode="sign-in" />
}
