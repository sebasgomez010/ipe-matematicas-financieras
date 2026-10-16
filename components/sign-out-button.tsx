'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'

export function SignOutButton() {
  const router = useRouter()
  async function handleSignOut() {
    await authClient.signOut()
    router.push('/sign-in')
    router.refresh()
  }
  return (
    <Button variant="outline" size="sm" onClick={handleSignOut}>
      <LogOut className="size-4" aria-hidden />
      <span className="sr-only sm:not-sr-only">Salir</span>
    </Button>
  )
}
