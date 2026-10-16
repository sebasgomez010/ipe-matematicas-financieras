'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { submitAttempt } from '@/app/actions/activities'
import { Button } from '@/components/ui/button'

// Solo lo que el estudiante necesita ver: SIN la respuesta correcta.
export type QuizQuestion = {
  id: number
  prompt: string
  options: string[]
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

export function ActivityQuiz({ activityId, questions }: { activityId: number; questions: QuizQuestion[] }) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const answeredCount = Object.keys(answers).length
  const allAnswered = answeredCount === questions.length

  function selectOption(questionId: number, optionIndex: number) {
    const next = { ...answers }
    next[questionId] = optionIndex
    setAnswers(next)
  }

  function handleSubmit() {
    setError(null)
    startTransition(async () => {
      const result = await submitAttempt(activityId, answers)
      if (result.error) {
        setError(result.error)
        return
      }
      // Recargar la página para mostrar el resultado guardado en el servidor.
      setAnswers({})
      router.refresh()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {questions.map((question, questionIndex) => (
        <fieldset key={question.id} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
          <legend className="sr-only">Pregunta {questionIndex + 1}</legend>
          <p className="whitespace-pre-line font-medium">
            <span className="mr-2 font-mono text-xs text-muted-foreground">
              {questionIndex + 1}/{questions.length}
            </span>
            {question.prompt}
          </p>
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
            {question.options.map((option, optionIndex) => {
              const selected = answers[question.id] === optionIndex
              return (
                <button
                  key={optionIndex}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => selectOption(question.id, optionIndex)}
                  className={`flex gap-2 rounded-md border px-3 py-3 text-left text-sm leading-snug transition-colors ${
                    selected
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  <span className="font-mono text-xs">{OPTION_LETTERS[optionIndex]}</span>
                  <span>{option}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button size="lg" onClick={handleSubmit} disabled={!allAnswered || pending}>
        {pending ? 'Calificando…' : `Enviar respuestas (${answeredCount}/${questions.length})`}
      </Button>
      {pending && (
        <p className="text-center text-xs text-muted-foreground">
          Si tu nota es baja, también estamos preparando una recomendación de refuerzo. Puede tardar unos segundos.
        </p>
      )}
    </div>
  )
}
