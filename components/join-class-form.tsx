'use client'

import { useActionState } from 'react'
import { joinClass } from '@/app/actions/classes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type State = { error?: string; ok?: boolean } | null

export function JoinClassForm() {
  const [state, action, pending] = useActionState<State, FormData>(async (_prev, fd) => joinClass(fd), null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Unirme a una clase</CardTitle>
        <CardDescription>Ingresa el código que te dio tu profesor.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="code">Código de clase</Label>
            <Input id="code" name="code" placeholder="MATFIN01ABC" className="font-mono uppercase" required />
          </div>
          {state?.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          {state?.ok && <p className="text-sm text-primary">Te has unido a la clase.</p>}
          <Button type="submit" disabled={pending}>
            {pending ? 'Uniendo…' : 'Unirme'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
