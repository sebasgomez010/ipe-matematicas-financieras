import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/logo'
import { getCurrentUser, roleHome } from '@/lib/session'

const features = [
  {
    title: 'Clases con código',
    text: 'El profesor crea la clase y comparte un código. El estudiante lo ingresa y queda inscrito.',
  },
  {
    title: 'Actividades y evaluaciones',
    text: 'Interés simple y compuesto, anualidades, amortización, VP/VF y más temas de Matemáticas Financieras.',
  },
  {
    title: 'Calificación automática',
    text: 'Las evaluaciones están estructuradas para corregirse al instante y mostrar el progreso.',
  },
  {
    title: 'Estilo de aprendizaje',
    text: 'Un breve test identifica si el estudiante aprende mejor jugando, viendo o escuchando.',
  },
]

export default async function HomePage() {
  const current = await getCurrentUser()
  if (current) redirect(roleHome[current.role])

  return (
    <main className="min-h-dvh flex flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4">
          <Logo />
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/sign-in">Iniciar sesión</Link>
            </Button>
            <Button asChild>
              <Link href="/sign-up">Registrarse</Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-12 px-4 py-16 md:py-24">
        <div className="flex max-w-2xl flex-col gap-6">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Matemáticas Financieras</p>
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
            Evalúa, califica y acompaña a tus estudiantes sin hojas de cálculo.
          </h1>
          <p className="text-pretty text-lg leading-relaxed text-muted-foreground">
            FinMath es una plataforma para profesores y estudiantes: crea clases, publica actividades y
            evaluaciones, y obtén calificación automática.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/sign-up">Crear cuenta</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/sign-in">Ya tengo cuenta</Link>
            </Button>
          </div>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f.title} className="rounded-lg border border-border bg-card p-5">
              <h2 className="font-medium">{f.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
