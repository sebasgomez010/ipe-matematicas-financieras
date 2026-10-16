import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/session'
import { LearningTest } from '@/components/learning-test'
import { Logo } from '@/components/logo'

export default async function LearningTestPage() {
  const current = await requireUser(['student'])
  if (current.learningStyle) redirect('/student')

  return (
    <main className="flex min-h-dvh flex-col items-center gap-8 px-4 py-10">
      <Logo />
      <div className="w-full max-w-2xl text-center">
        <h1 className="text-balance text-2xl font-semibold tracking-tight">Hola, {current.name.split(' ')[0]}. ¿Cómo aprendes mejor?</h1>
        <p className="mt-2 text-pretty text-muted-foreground">
          Responde estas 4 preguntas rápidas. Usaremos el resultado para adaptar tus actividades.
        </p>
      </div>
      <LearningTest />
    </main>
  )
}
