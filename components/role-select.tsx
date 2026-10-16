'use client'

import { useTransition } from 'react'
import { updateUserRole } from '@/app/actions/classes'
import type { Role } from '@/lib/db/schema'

export function RoleSelect({ userId, role, disabled }: { userId: string; role: Role; disabled?: boolean }) {
  const [pending, startTransition] = useTransition()

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const fd = new FormData()
    fd.set('userId', userId)
    fd.set('role', e.target.value)
    startTransition(() => {
      updateUserRole(fd)
    })
  }

  return (
    <select
      aria-label="Rol del usuario"
      defaultValue={role}
      disabled={disabled || pending}
      onChange={onChange}
      className="h-8 rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
    >
      <option value="student">Estudiante</option>
      <option value="teacher">Profesor</option>
      <option value="admin">Administrador</option>
    </select>
  )
}
