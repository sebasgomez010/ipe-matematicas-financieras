'use client'

import { useActionState } from 'react'
import { createClass } from '@/app/actions/classes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type State = { error?: string; ok?: boolean } | null

export function CreateClassForm() {
  const [state, action, pending] = useActionState<State, FormData>(async (_prev, fd) => createClass(fd), null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nueva clase</CardTitle>
        <CardDescription>El código se genera automáticamente.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nombre</Label>
            <Input id="name" name="name" placeholder="Matemáticas Financieras" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="group">Grupo</Label>
            <Input id="group" name="group" placeholder="01" required />
          </div>
          {state?.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? 'Creando…' : 'Crear clase'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
