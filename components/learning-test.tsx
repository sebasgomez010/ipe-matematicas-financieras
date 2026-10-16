'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { saveLearningStyle } from '@/app/actions/classes'
import type { LearningStyle } from '@/lib/db/schema'

type Option = { label: string; style: LearningStyle }

const questions: { text: string; options: Option[] }[] = [
  {
    text: 'Cuando aprendes un tema nuevo de finanzas, prefieres…',
    options: [
      { label: 'Resolver un reto o juego con puntos', style: 'ludico' },
      { label: 'Ver un gráfico o esquema del concepto', style: 'visual' },
      { label: 'Escuchar una explicación paso a paso', style: 'auditivo' },
    ],
  },
  {
    text: 'Para recordar la fórmula del interés compuesto te sirve más…',
    options: [
      { label: 'Practicarla en ejercicios interactivos', style: 'ludico' },
      { label: 'Una tabla o diagrama con la fórmula', style: 'visual' },
      { label: 'Repetirla en voz alta o escucharla', style: 'auditivo' },
    ],
  },
  {
    text: 'En clase te concentras mejor cuando…',
    options: [
      { label: 'Hay dinámicas o competencias', style: 'ludico' },
      { label: 'El profesor dibuja en el tablero', style: 'visual' },
      { label: 'El profesor explica hablando', style: 'auditivo' },
    ],
  },
  {
    text: 'Si tienes que estudiar solo, eliges…',
    options: [
      { label: 'Una app con retos y niveles', style: 'ludico' },
      { label: 'Videos o infografías', style: 'visual' },
      { label: 'Un podcast o audio explicativo', style: 'auditivo' },
    ],
  },
]

const results: Record<LearningStyle, { title: string; text: string }> = {
  ludico: { title: 'Aprendes lúdicamente', text: 'Retos, juegos y actividades interactivas son tu fuerte.' },
  visual: { title: 'Aprendes visualmente', text: 'Gráficos, esquemas y ejemplos visuales te ayudan más.' },
  auditivo: { title: 'Aprendes escuchando', text: 'Explicaciones habladas y paso a paso son lo tuyo.' },
}

export function LearningTest() {
  const router = useRouter()
  const [answers, setAnswers] = useState<(LearningStyle | null)[]>(Array(questions.length).fill(null))
  const [result, setResult] = useState<LearningStyle | null>(null)
  const [pending, startTransition] = useTransition()

  const complete = answers.every(Boolean)

  function compute() {
    const counts: Record<LearningStyle, number> = { ludico: 0, visual: 0, auditivo: 0 }
    for (const a of answers) if (a) counts[a]++
    const winner = (Object.keys(counts) as LearningStyle[]).reduce((a, b) => (counts[b] > counts[a] ? b : a))
    setResult(winner)
  }

  function save() {
    if (!result) return
    startTransition(async () => {
      await saveLearningStyle(result)
      router.push('/student')
      router.refresh()
    })
  }

  if (result) {
    return (
      <Card className="w-full max-w-2xl">
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Resultado</p>
          <h2 className="text-xl font-semibold">{results[result].title}</h2>
          <p className="text-muted-foreground">{results[result].text}</p>
          <Button onClick={save} disabled={pending} className="mt-2">
            {pending ? 'Guardando…' : 'Continuar a mi panel'}
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      {questions.map((q, qi) => (
        <fieldset key={qi} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
          <legend className="sr-only">Pregunta {qi + 1}</legend>
          <p className="font-medium">
            <span className="mr-2 font-mono text-xs text-muted-foreground">{qi + 1}/{questions.length}</span>
            {q.text}
          </p>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
            {q.options.map((o) => {
              const selected = answers[qi] === o.style
              return (
                <button
                  key={o.style}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? o.style : a)))}
                  className={`rounded-md border px-3 py-3 text-left text-sm leading-snug transition-colors ${
                    selected
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  {o.label}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
      <Button size="lg" onClick={compute} disabled={!complete}>
        Ver mi resultado
      </Button>
    </div>
  )
}
