'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Logo } from '@/components/logo'

type Mode = 'sign-in' | 'sign-up'

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter()
  const [role, setRole] = useState<'student' | 'teacher'>('student')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const data = new FormData(e.currentTarget)
    const email = String(data.get('email') ?? '')
    const password = String(data.get('password') ?? '')
    const name = String(data.get('name') ?? '')

    const result =
      mode === 'sign-up'
        ? await authClient.signUp.email({ email, password, name, role })
        : await authClient.signIn.email({ email, password })

    setLoading(false)
    if (result.error) {
      // Se deja el error real en la consola del navegador (F12) para poder revisarlo.
      console.error('[auth]', result.error)
      setError(getAuthErrorMessage(mode, result.error))
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <Logo />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{mode === 'sign-in' ? 'Iniciar sesión' : 'Crear cuenta'}</CardTitle>
          <CardDescription>
            {mode === 'sign-in' ? 'Ingresa con tu correo y contraseña.' : 'Regístrate como estudiante o profesor.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'sign-up' && (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">Nombre completo</Label>
                  <Input id="name" name="name" required autoComplete="name" />
                </div>
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-sm font-medium">Soy</legend>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup">
                    {(['student', 'teacher'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        role="radio"
                        aria-checked={role === r}
                        onClick={() => setRole(r)}
                        className={`rounded-md border px-3 py-2 text-sm transition-colors ${
                          role === r
                            ? 'border-primary bg-accent text-accent-foreground'
                            : 'border-border bg-card text-muted-foreground hover:bg-secondary'
                        }`}
                      >
                        {r === 'student' ? 'Estudiante' : 'Profesor'}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input id="email" name="email" type="email" required autoComplete="email" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Procesando…' : mode === 'sign-in' ? 'Entrar' : 'Crear cuenta'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {mode === 'sign-in' ? (
              <>
                ¿No tienes cuenta?{' '}
                <Link href="/sign-up" className="text-foreground underline underline-offset-4">
                  Regístrate
                </Link>
              </>
            ) : (
              <>
                ¿Ya tienes cuenta?{' '}
                <Link href="/sign-in" className="text-foreground underline underline-offset-4">
                  Inicia sesión
                </Link>
              </>
            )}
          </p>
        </CardContent>
      </Card>
    </main>
  )
}

// Traduce el error de Better Auth a un mensaje claro para el usuario.
function getAuthErrorMessage(mode: 'sign-in' | 'sign-up', error: { code?: string; status?: number; message?: string }) {
  const code = error.code ?? ''

  if (code === 'USER_ALREADY_EXISTS' || code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
    return 'Ya existe una cuenta con ese correo. Inicia sesión en lugar de registrarte.'
  }
  if (code === 'PASSWORD_TOO_SHORT') {
    return 'La contraseña debe tener al menos 8 caracteres.'
  }
  if (code === 'PASSWORD_TOO_LONG') {
    return 'La contraseña es demasiado larga.'
  }
  if (code === 'INVALID_EMAIL') {
    return 'El correo no es válido.'
  }
  if (code === 'INVALID_ORIGIN' || error.status === 403) {
    return 'El servidor rechazó la petición por la dirección desde la que entraste. Revisa BETTER_AUTH_URL en .env.local.'
  }
  if (mode === 'sign-in') {
    return 'Correo o contraseña incorrectos.'
  }
  if (error.message) {
    return `No se pudo crear la cuenta: ${error.message}`
  }
  return 'No se pudo crear la cuenta. Intenta de nuevo.'
}
