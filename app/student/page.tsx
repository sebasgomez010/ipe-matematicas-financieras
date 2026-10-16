import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/session'
import { getStudentClasses } from '@/app/actions/classes'
import { AppShell } from '@/components/app-shell'
import { ClassList } from '@/components/class-list'
import { JoinClassForm } from '@/components/join-class-form'
import { Badge } from '@/components/ui/badge'

const styleLabel = { ludico: 'Lúdico', visual: 'Visual', auditivo: 'Auditivo' } as const

export default async function StudentPage() {
  const current = await requireUser(['student'])
  if (!current.learningStyle) redirect('/learning-test')
  const myClasses = await getStudentClasses()

  return (
    <AppShell user={current}>
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mis clases</h1>
        <p className="text-sm text-muted-foreground">
          Estilo de aprendizaje: <Badge variant="outline">{styleLabel[current.learningStyle]}</Badge>
        </p>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <ClassList
          classes={myClasses.map((c) => ({ ...c, subtitle: `Profesor: ${c.teacherName}` }))}
          emptyText="Aún no perteneces a ninguna clase. Pide el código a tu profesor e ingrésalo aquí."
        />
        <aside>
          <JoinClassForm />
        </aside>
      </div>
    </AppShell>
  )
}
