import { requireUser } from '@/lib/session'
import { getTeacherClasses } from '@/app/actions/classes'
import { AppShell } from '@/components/app-shell'
import { ClassList } from '@/components/class-list'
import { CreateClassForm } from '@/components/create-class-form'

export default async function TeacherPage() {
  const current = await requireUser(['teacher', 'admin'])
  const myClasses = await getTeacherClasses()

  return (
    <AppShell user={current}>
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mis clases</h1>
        <p className="text-sm text-muted-foreground">Comparte el código de cada clase con tus estudiantes.</p>
      </section>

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
    </AppShell>
  )
}
