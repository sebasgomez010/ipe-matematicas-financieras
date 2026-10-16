'use client'

import { useActionState } from 'react'
import { createActivity } from '@/app/actions/classes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TOPICS } from '@/lib/topics'


type State = { error?: string; ok?: boolean } | null

export function CreateActivityForm({ classId }: { classId: number }) {
  const [state, action, pending] = useActionState<State, FormData>(async (_prev, fd) => createActivity(fd), null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nueva actividad</CardTitle>
        <CardDescription>Después de crearla, ábrela para agregar las preguntas.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="classId" value={classId} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">Título</Label>
            <Input id="title" name="title" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="type">Tipo</Label>
            <select
              id="type"
              name="type"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              defaultValue="activity"
            >
              <option value="activity">Actividad</option>
              <option value="evaluation">Evaluación</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="topic">Tema</Label>
            <select id="topic" name="topic" className="h-9 rounded-md border border-input bg-background px-3 text-sm" defaultValue="">
              <option value="">Sin tema</option>
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea id="description" name="description" rows={3} />
          </div>
          {state?.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Crear'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
