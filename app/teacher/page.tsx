import Link from 'next/link'
import { requireUser } from '@/lib/session'
import { getTeacherClasses } from '@/app/actions/classes'
import { getTeacherDashboard } from '@/app/actions/progress'
import { AppShell } from '@/components/app-shell'
import { ClassList } from '@/components/class-list'
import { CreateClassForm } from '@/components/create-class-form'
import { StatTile } from '@/components/dashboard/stat-tile'
import { StyleDistributionChart } from '@/components/dashboard/style-distribution-chart'
import { TopicScoreChart } from '@/components/dashboard/topic-score-chart'
import type { TopicScore } from '@/components/dashboard/topic-score-chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default async function TeacherPage({ searchParams }: { searchParams: Promise<{ clase?: string }> }) {
  const current = await requireUser(['teacher', 'admin'])
  const myClasses = await getTeacherClasses()

  // /teacher?clase=3 filtra por clase
  const params = await searchParams
  let classFilter: number | null = null
  if (params.clase) {
    const parsed = Number(params.clase)
    if (Number.isInteger(parsed)) {
      classFilter = parsed
    }
  }

  const dashboard = await getTeacherDashboard(classFilter)
  const { kpis } = dashboard

  const topicScores: TopicScore[] = []
  for (const row of dashboard.topics) {
    let detail = `${row.studentsWithData} estudiantes con nota`
    if (row.struggling > 0) {
      detail = `${row.struggling} de ${row.studentsWithData} estudiantes con dificultad`
    }
    topicScores.push({ topic: row.topic, score: row.average, detail: detail })
  }

  let averageText = '—'
  if (kpis.classAverage !== null) {
    averageText = `${kpis.classAverage}%`
  }

  return (
    <AppShell user={current}>
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Panel del docente</h1>
        <p className="text-sm text-muted-foreground">Resumen del rendimiento de tus estudiantes.</p>
      </section>

      {dashboard.classes.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="Filtrar por clase">
          <FilterLink href="/teacher" active={dashboard.selectedClassId === null}>
            Todas las clases
          </FilterLink>
          {dashboard.classes.map((c) => (
            <FilterLink key={c.id} href={`/teacher?clase=${c.id}`} active={dashboard.selectedClassId === c.id}>
              {c.name} · {c.group}
            </FilterLink>
          ))}
        </nav>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Resumen">
        <StatTile
          label="Estudiantes"
          value={String(kpis.totalStudents)}
          detail={`${kpis.activeStudents} ya resolvieron actividades`}
        />
        <StatTile label="Promedio de la clase" value={averageText} detail="Promedio de los estudiantes activos" />
        <StatTile
          label="Necesitan apoyo"
          value={String(kpis.studentsNeedingSupport)}
          detail="Estudiantes con promedio menor a 70 %"
        />
        <StatTile label="Actividades" value={String(dashboard.gradableCount)} detail="Con preguntas publicadas" />
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Promedio por tema</CardTitle>
            <CardDescription>Pasa el mouse por una barra para ver cuántos estudiantes tienen dificultad.</CardDescription>
          </CardHeader>
          <CardContent>
            {topicScores.length === 0 ? (
              <p className="text-sm text-muted-foreground">Los estudiantes aún no han resuelto actividades.</p>
            ) : (
              <TopicScoreChart topics={topicScores} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estilos de aprendizaje</CardTitle>
            <CardDescription>Según el test inicial de cada estudiante.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {kpis.totalStudents === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay estudiantes inscritos.</p>
            ) : (
              <StyleDistributionChart rows={dashboard.learningStyles.rows} total={kpis.totalStudents} />
            )}
            {dashboard.learningStyles.withoutStyle === 1 && (
              <p className="text-xs text-muted-foreground">1 estudiante aún no presenta el test.</p>
            )}
            {dashboard.learningStyles.withoutStyle > 1 && (
              <p className="text-xs text-muted-foreground">
                {dashboard.learningStyles.withoutStyle} estudiantes aún no presentan el test.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {dashboard.studentsNeedingSupport.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Estudiantes que necesitan apoyo</CardTitle>
            <CardDescription>Promedio menor a 70 %, del más bajo al más alto.</CardDescription>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 font-medium">Estudiante</th>
                  <th className="py-2 text-right font-medium">Promedio</th>
                  <th className="py-2 text-right font-medium">Actividades</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboard.studentsNeedingSupport.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2">{row.name}</td>
                    <td className="py-2 text-right font-mono">{row.average}%</td>
                    <td className="py-2 text-right font-mono text-muted-foreground">
                      {row.completed}/{row.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight">Mis clases</h2>
          <p className="text-sm text-muted-foreground">Comparte el código de cada clase con tus estudiantes.</p>
        </div>
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <ClassList
            classes={myClasses.map((c) => ({ ...c, subtitle: `Grupo ${c.group}` }))}
            emptyText="Todavía no has creado clases. Crea la primera desde el formulario."
            showCode
          />
          <aside>
            <CreateClassForm />
          </aside>
        </div>
      </section>
    </AppShell>
  )
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  let className = 'rounded-full border px-3 py-1 text-sm transition-colors '
  if (active) {
    className = className + 'border-primary bg-accent text-accent-foreground'
  } else {
    className = className + 'border-border text-muted-foreground hover:bg-secondary'
  }

  return (
    <Link href={href} className={className} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  )
}
