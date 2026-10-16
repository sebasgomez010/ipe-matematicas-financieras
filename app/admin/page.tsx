import { requireUser } from '@/lib/session'
import { getAdminOverview } from '@/app/actions/classes'
import { AppShell } from '@/components/app-shell'
import { RoleSelect } from '@/components/role-select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default async function AdminPage() {
  const current = await requireUser(['admin'])
  const { users, classes } = await getAdminOverview()
  const counts = {
    students: users.filter((u) => u.role === 'student').length,
    teachers: users.filter((u) => u.role === 'teacher').length,
    classes: classes.length,
  }

  return (
    <AppShell user={current}>
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Administración</h1>
        <p className="text-sm text-muted-foreground">Usuarios, roles y clases de la plataforma.</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Estudiantes', counts.students],
          ['Profesores', counts.teachers],
          ['Clases', counts.classes],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-3xl font-semibold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Usuarios</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr className="border-b border-border">
                <th className="py-2 pr-4 font-medium">Nombre</th>
                <th className="py-2 pr-4 font-medium">Correo</th>
                <th className="py-2 font-medium">Rol</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4">{u.name}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{u.email}</td>
                  <td className="py-2">
                    <RoleSelect userId={u.id} role={u.role} disabled={u.id === current.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Clases</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {classes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay clases creadas.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-4 font-medium">Clase</th>
                  <th className="py-2 pr-4 font-medium">Grupo</th>
                  <th className="py-2 pr-4 font-medium">Código</th>
                  <th className="py-2 font-medium">Profesor</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4">{c.name}</td>
                    <td className="py-2 pr-4">{c.group}</td>
                    <td className="py-2 pr-4 font-mono">{c.code}</td>
                    <td className="py-2 text-muted-foreground">{c.teacherName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </AppShell>
  )
}
