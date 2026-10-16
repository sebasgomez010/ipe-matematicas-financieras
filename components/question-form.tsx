'use client'

import { useActionState, useEffect, useRef } from 'react'
import { addQuestion } from '@/app/actions/activities'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type State = { error?: string; ok?: boolean } | null

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

// Formulario para que el docente agregue una pregunta de selección múltiple.
export function QuestionForm({ activityId }: { activityId: number }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [state, action, pending] = useActionState<State, FormData>(async (_prev, fd) => addQuestion(fd), null)

  // Limpiar el formulario cuando la pregunta se guardó bien.
  useEffect(() => {
    if (state?.ok && formRef.current) {
      formRef.current.reset()
    }
  }, [state])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nueva pregunta</CardTitle>
        <CardDescription>Selección múltiple. Marca la opción correcta.</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={action} className="flex flex-col gap-3">
          <input type="hidden" name="activityId" value={activityId} />

          <div className="flex flex-col gap-2">
            <Label htmlFor="prompt">Enunciado</Label>
            <Textarea
              id="prompt"
              name="prompt"
              rows={3}
              placeholder="Si inviertes $1.000.000 al 2% mensual simple durante 6 meses, ¿cuánto recibes?"
              required
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">Opciones (mínimo 2)</legend>
            {OPTION_LETTERS.map((letter, index) => (
              <div key={letter} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correctOption"
                  value={index}
                  defaultChecked={index === 0}
                  aria-label={`Marcar opción ${letter} como correcta`}
                  className="size-4 accent-primary"
                />
                <span className="w-4 font-mono text-xs text-muted-foreground">{letter}</span>
                <Input name={`option${index}`} placeholder={`Opción ${letter}`} required={index < 2} />
              </div>
            ))}
          </fieldset>

          <div className="flex flex-col gap-2">
            <Label htmlFor="explanation">Explicación (opcional)</Label>
            <Textarea
              id="explanation"
              name="explanation"
              rows={2}
              placeholder="VF = VP × (1 + i × n) = 1.000.000 × (1 + 0,02 × 6)"
            />
            <p className="text-xs text-muted-foreground">
              Se muestra al estudiante después de responder y se usa como apoyo en las recomendaciones.
            </p>
          </div>

          {state?.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          {state?.ok && <p className="text-sm text-primary">Pregunta agregada.</p>}

          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Agregar pregunta'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
