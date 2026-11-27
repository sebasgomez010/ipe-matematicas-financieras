import { redirect } from 'next/navigation'
import { PlayCircle } from 'lucide-react'
import { requireUser } from '@/lib/session'
import { getStudentClasses } from '@/app/actions/classes'
import { getStudentDashboard } from '@/app/actions/progress'
import { AppShell } from '@/components/app-shell'
import { ClassList } from '@/components/class-list'
import { JoinClassForm } from '@/components/join-class-form'
import { ScoreTimelineChart } from '@/components/dashboard/score-timeline-chart'
import { StatTile } from '@/components/dashboard/stat-tile'
import { TopicScoreChart } from '@/components/dashboard/topic-score-chart'
import type { TopicScore } from '@/components/dashboard/topic-score-chart'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { defaultVideoSearch, youtubeSearchUrl } from '@/lib/youtube'

const styleLabel = { ludico: 'Lúdico', visual: 'Visual', auditivo: 'Auditivo' } as const

export default async function StudentPage() {
  const current = await requireUser(['student'])
  if (!current.learningStyle) redirect('/learning-test')
  const myClasses = await getStudentClasses()
  const dashboard = await getStudentDashboard()
  const { summary } = dashboard

  const topicScores: TopicScore[] = []
  for (const row of summary.topics) {
    if (row.averageScore === null) continue
    topicScores.push({
      topic: row.topic,
      score: row.averageScore,
      detail: `${row.completedActivities} de ${row.totalActivities} actividades resueltas`,
    })
  }

  let overallText = '—'
  if (summary.overall !== null) {
    overallText = `${summary.overall}%`
  }

  return (
    <AppShell user={current}>
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mi panel</h1>
        <p className="text-sm text-muted-foreground">
          Estilo de aprendizaje: <Badge variant="outline">{styleLabel[current.learningStyle]}</Badge>
        </p>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Resumen">
        <StatTile label="Promedio general" value={overallText} detail="Última nota de cada actividad" />
        <StatTile
          label="Actividades resueltas"
          value={`${summary.completedActivities}/${summary.totalActivities}`}
          detail={`${dashboard.totalAttempts} intentos en total`}
        />
        <StatTile
          label="Temas dominados"
          value={`${summary.masteredTopics}/${summary.topicsWithScore}`}
          detail="Temas con promedio de 70 % o más"
        />
        <StatTile label="Recomendaciones" value={String(dashboard.recommendationCount)} detail="Refuerzos recibidos" />
      </section>

      {dashboard.totalAttempts === 0 ? (
        <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Cuando resuelvas tu primera actividad verás aquí tus gráficas de progreso.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Evolución de mis notas</CardTitle>
              <CardDescription>Tus últimos intentos, del más antiguo al más reciente.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScoreTimelineChart points={dashboard.timeline} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Promedio por tema</CardTitle>
              <CardDescription>Pasa el mouse por una barra para ver el detalle.</CardDescription>
            </CardHeader>
            <CardContent>
              <TopicScoreChart topics={topicScores} />
            </CardContent>
          </Card>
        </div>
      )}

      {summary.weakTopics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Temas por reforzar</CardTitle>
            <CardDescription>Empieza por el de menor promedio. Cada tema tiene videos de apoyo en YouTube.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y divide-border">
              {summary.weakTopics.map((row) => (
                <li key={row.topic} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <span>
                    {row.topic} <span className="font-mono text-muted-foreground">· {row.averageScore}%</span>
                  </span>
                  <a
                    href={youtubeSearchUrl(defaultVideoSearch(row.topic))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex shrink-0 items-center gap-1 text-primary hover:underline"
                  >
                    <PlayCircle className="size-4" aria-hidden /> Ver videos
                  </a>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight">Mis clases</h2>
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <ClassList
            classes={myClasses.map((c) => ({ ...c, subtitle: `Profesor: ${c.teacherName}` }))}
            emptyText="Aún no perteneces a ninguna clase. Pide el código a tu profesor e ingrésalo aquí."
          />
          <aside>
            <JoinClassForm />
          </aside>
        </div>
      </section>
    </AppShell>
  )
}
