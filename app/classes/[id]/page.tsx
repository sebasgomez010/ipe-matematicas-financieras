import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { requireUser } from '@/lib/session'
import { getClassDetail } from '@/app/actions/classes'
import { getClassProgress, getStudentClassProgress } from '@/app/actions/progress'
import { AppShell } from '@/components/app-shell'
import { CreateActivityForm } from '@/components/create-activity-form'
import { ScoreBar } from '@/components/score-bar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const styleLabel = { ludico: 'Lúdico', visual: 'Visual', auditivo: 'Auditivo' } as const

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const classId = Number(id)
  if (!Number.isInteger(classId)) notFound()

  const current = await requireUser()
  const detail = await getClassDetail(classId)
  if (!detail) notFound()
  const { cls, students, activities, isTeacher } = detail

  // Progreso: el docente ve el de toda la clase; el estudiante solo el suyo.
  let classProgress = null
  let myProgress = null
  if (isTeacher) {
    classProgress = await getClassProgress(classId)
  } else {
    myProgress = await getStudentClassProgress(classId)
  }

  return (
    <AppShell user={current}>
      <Link
        href={isTeacher ? '/teacher' : '/student'}
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Volver
      </Link>

      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{cls.name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Grupo {cls.group}</span>
          <span aria-hidden>·</span>
          <span>
            Código: <span className="font-mono text-primary">{cls.code}</span>
          </span>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-8">
          <Card>
            <CardHeader>
              <CardTitle>Actividades y evaluaciones</CardTitle>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {isTeacher ? 'Aún no hay actividades. Crea la primera.' : 'Tu profesor aún no ha publicado actividades.'}
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {activities.map((a) => (
                    <li key={a.id}>
                      <Link
                        href={`/activities/${a.id}`}
                        className="flex items-center justify-between gap-4 rounded-md border border-border p-4 transition-colors hover:border-primary/60"
                      >
                        <div className="flex min-w-0 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium">{a.title}</p>
                            <Badge variant={a.type === 'evaluation' ? 'default' : 'secondary'}>
                              {a.type === 'evaluation' ? 'Evaluación' : 'Actividad'}
                            </Badge>
                            {a.topic && <Badge variant="outline">{a.topic}</Badge>}
                          </div>
                          {a.description && (
                            <p className="text-sm leading-relaxed text-muted-foreground">{a.description}</p>
                          )}
                          {myProgress && myProgress.latestScoreByActivity[a.id] !== undefined && (
                            <p className="text-xs text-muted-foreground">
                              Tu última nota: <span className="font-mono">{myProgress.latestScoreByActivity[a.id]}%</span>
                            </p>
                          )}
                        </div>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {myProgress && (
            <Card>
              <CardHeader>
                <CardTitle>Mi progreso por tema</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {myProgress.topics.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aún no hay actividades con preguntas en esta clase.</p>
                ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      <p className="text-sm font-medium">Promedio general</p>
                      <ScoreBar score={myProgress.overall} label="Promedio general" />
                    </div>
                    <ul className="flex flex-col gap-3">
                      {myProgress.topics.map((t) => (
                        <li key={t.topic} className="flex flex-col gap-1">
                          <div className="flex justify-between text-sm">
                            <span>{t.topic}</span>
                            <span className="text-xs text-muted-foreground">
                              {t.completedActivities}/{t.totalActivities} actividades
                            </span>
                          </div>
                          <ScoreBar score={t.averageScore} label={`Promedio en ${t.topic}`} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {myProgress && myProgress.recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Mis últimas recomendaciones</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-3">
                  {myProgress.recommendations.map((r) => (
                    <li key={r.id} className="flex flex-col gap-1 rounded-md border border-border p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        {r.topic && <Badge variant="outline">{r.topic}</Badge>}
                        <Link href={`/activities/${r.activityId}`} className="text-xs text-primary hover:underline">
                          Ver actividad
                        </Link>
                      </div>
                      <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">{r.content}</p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {classProgress && classProgress.gradableCount > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Progreso de la clase por tema</CardTitle>
              </CardHeader>
              <CardContent>
                {classProgress.topics.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Los estudiantes aún no han resuelto actividades.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {classProgress.topics.map((t) => (
                      <li key={t.topic} className="flex flex-col gap-1">
                        <div className="flex justify-between gap-2 text-sm">
                          <span>{t.topic}</span>
                          <span className="text-xs text-muted-foreground">
                            {t.struggling > 0
                              ? `${t.struggling} de ${t.studentsWithData} con dificultad`
                              : `${t.studentsWithData} ${t.studentsWithData === 1 ? 'estudiante' : 'estudiantes'}`}
                          </span>
                        </div>
                        <ScoreBar score={t.average} label={`Promedio de la clase en ${t.topic}`} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {isTeacher && (
            <Card>
              <CardHeader>
                <CardTitle>Estudiantes ({students.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {students.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Ningún estudiante se ha unido todavía.</p>
                ) : (
                  <ul className="flex flex-col divide-y divide-border">
                    {students.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{s.name}</p>
                          <p className="truncate text-muted-foreground">{s.email}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          {s.learningStyle && <Badge variant="outline">{styleLabel[s.learningStyle]}</Badge>}
                          <StudentAverage studentId={s.id} rows={classProgress?.students ?? []} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {isTeacher && (
          <aside>
            <CreateActivityForm classId={cls.id} />
          </aside>
        )}
      </div>
    </AppShell>
  )
}

// Promedio y avance de un estudiante en la lista de la clase (vista docente).
function StudentAverage({
  studentId,
  rows,
}: {
  studentId: string
  rows: { id: string; completed: number; total: number; average: number | null }[]
}) {
  const row = rows.find((r) => r.id === studentId)
  if (!row || row.total === 0) return null

  return (
    <span className="text-right font-mono text-xs text-muted-foreground">
      {row.average === null ? '—' : `${row.average}%`}
      <br />
      {row.completed}/{row.total}
    </span>
  )
}
