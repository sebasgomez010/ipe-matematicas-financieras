import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Check, Trash2, X } from 'lucide-react'
import { deleteQuestion, getActivityPageData } from '@/app/actions/activities'
import { AppShell } from '@/components/app-shell'
import { ActivityQuiz } from '@/components/activity-quiz'
import { QuestionForm } from '@/components/question-form'
import { RecommendationCard } from '@/components/recommendation-card'
import { ScoreBar } from '@/components/score-bar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PASSING_SCORE } from '@/lib/topics'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

function formatDate(date: Date) {
  return date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' })
}

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const activityId = Number(id)
  if (!Number.isInteger(activityId)) notFound()

  const data = await getActivityPageData(activityId)
  if (!data) notFound()

  const { activity, cls, current, isTeacher } = data

  return (
    <AppShell user={current}>
      <Link
        href={`/classes/${cls.id}`}
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> {cls.name}
      </Link>

      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{activity.title}</h1>
          <Badge variant={activity.type === 'evaluation' ? 'default' : 'secondary'}>
            {activity.type === 'evaluation' ? 'Evaluación' : 'Actividad'}
          </Badge>
          {activity.topic && <Badge variant="outline">{activity.topic}</Badge>}
        </div>
        {activity.description && <p className="text-sm text-muted-foreground">{activity.description}</p>}
      </section>

      {isTeacher ? <TeacherView data={data} /> : <StudentView data={data} />}
    </AppShell>
  )
}

type ActivityPageData = NonNullable<Awaited<ReturnType<typeof getActivityPageData>>>

// -------------------------------------------------------------------------
// Vista del docente: preguntas + resultados de los estudiantes
// -------------------------------------------------------------------------
function TeacherView({ data }: { data: ActivityPageData }) {
  const { activity, questions } = data
  const results = data.results ?? []

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Preguntas ({questions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {questions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Agrega preguntas para que los estudiantes puedan resolver esta actividad.
              </p>
            ) : (
              <ol className="flex flex-col gap-4">
                {questions.map((question, index) => (
                  <li key={question.id} className="flex flex-col gap-2 rounded-md border border-border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="whitespace-pre-line font-medium">
                        <span className="mr-2 font-mono text-xs text-muted-foreground">{index + 1}.</span>
                        {question.prompt}
                      </p>
                      <form action={deleteQuestion}>
                        <input type="hidden" name="questionId" value={question.id} />
                        <Button type="submit" variant="ghost" size="icon-sm" aria-label="Eliminar pregunta">
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      </form>
                    </div>
                    <ul className="flex flex-col gap-1 text-sm">
                      {question.options.map((option, optionIndex) => {
                        const isCorrect = optionIndex === question.correctOption
                        return (
                          <li
                            key={optionIndex}
                            className={isCorrect ? 'font-medium text-primary' : 'text-muted-foreground'}
                          >
                            <span className="mr-2 font-mono text-xs">{OPTION_LETTERS[optionIndex]}</span>
                            {option}
                            {isCorrect && ' ✓'}
                          </li>
                        )
                      })}
                    </ul>
                    {question.explanation && (
                      <p className="text-xs text-muted-foreground">Explicación: {question.explanation}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resultados de estudiantes</CardTitle>
          </CardHeader>
          <CardContent>
            {results.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay estudiantes inscritos en la clase.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {results.map((row) => (
                  <li key={row.studentId} className="grid gap-2 py-3 text-sm sm:grid-cols-[1fr_200px] sm:items-center">
                    <div>
                      <p className="font-medium">{row.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.attempts === 1 ? '1 intento' : `${row.attempts} intentos`}
                      </p>
                    </div>
                    <ScoreBar score={row.lastScore} label={`Última nota de ${row.name}`} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <aside>
        <QuestionForm activityId={activity.id} />
      </aside>
    </div>
  )
}

// -------------------------------------------------------------------------
// Vista del estudiante: resultado del último intento + resolver
// -------------------------------------------------------------------------
function StudentView({ data }: { data: ActivityPageData }) {
  const { activity, questions } = data
  const student = data.student
  if (!student) return null

  if (questions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        Tu profesor aún no ha agregado preguntas a esta actividad.
      </p>
    )
  }

  const { lastAttempt, lastAnswers, recommendation, history } = student

  // Las evaluaciones solo se pueden presentar una vez.
  let canAttempt = true
  if (activity.type === 'evaluation' && history.length > 0) {
    canAttempt = false
  }

  // Respuesta elegida por pregunta en el último intento: { idPregunta: opción }
  const selectedByQuestion: Record<number, number> = {}
  for (const answer of lastAnswers) {
    selectedByQuestion[answer.questionId] = answer.selectedOption
  }

  // Al cliente solo se le envía enunciado y opciones (no la respuesta correcta).
  const quizQuestions = questions.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options }))

  return (
    <div className="flex flex-col gap-8">
      {lastAttempt && (
        <Card>
          <CardHeader>
            <CardTitle>Tu último resultado</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <ScoreBar score={lastAttempt.score} label="Tu último puntaje" />
              <p className="text-xs text-muted-foreground">
                {lastAttempt.correctCount} de {lastAttempt.totalQuestions} correctas ·{' '}
                {formatDate(lastAttempt.createdAt)}
                {lastAttempt.score >= PASSING_SCORE ? ' · ¡Buen trabajo!' : ''}
              </p>
            </div>

            <ol className="flex flex-col gap-3">
              {questions.map((question, index) => {
                const selected = selectedByQuestion[question.id]
                if (selected === undefined) return null // pregunta agregada después del intento
                const isCorrect = selected === question.correctOption

                return (
                  <li key={question.id} className="flex flex-col gap-1 rounded-md border border-border p-3 text-sm">
                    <p className="flex items-start gap-2 font-medium">
                      {isCorrect ? (
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-label="Correcta" />
                      ) : (
                        <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Incorrecta" />
                      )}
                      <span className="whitespace-pre-line">
                        {index + 1}. {question.prompt}
                      </span>
                    </p>
                    <p className="pl-6 text-muted-foreground">Tu respuesta: {question.options[selected]}</p>
                    {!isCorrect && (
                      <p className="pl-6 text-primary">Correcta: {question.options[question.correctOption]}</p>
                    )}
                    {!isCorrect && question.explanation && (
                      <p className="pl-6 text-xs text-muted-foreground">{question.explanation}</p>
                    )}
                  </li>
                )
              })}
            </ol>
          </CardContent>
        </Card>
      )}

      {recommendation && <RecommendationCard recommendation={recommendation} />}

      {canAttempt ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{lastAttempt ? 'Intentar de nuevo' : 'Resolver actividad'}</h2>
          <ActivityQuiz activityId={activity.id} questions={quizQuestions} />
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">Ya presentaste esta evaluación. Solo se permite un intento.</p>
      )}

      {history.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Historial de intentos</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2 text-sm">
              {history.map((attempt) => (
                <li key={attempt.id} className="grid grid-cols-[1fr_180px] items-center gap-3">
                  <span className="text-muted-foreground">{formatDate(attempt.createdAt)}</span>
                  <ScoreBar score={attempt.score} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
