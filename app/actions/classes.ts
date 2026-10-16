'use server'

import { db } from '@/lib/db'
import { activities, classes, enrollments, user } from '@/lib/db/schema'
import { requireUser } from '@/lib/session'
import type { LearningStyle } from '@/lib/db/schema'
import { and, desc, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

function generateCode(name: string, group: string) {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 6)
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase()
  return `${base || 'CLASE'}${group.replace(/\s/g, '').toUpperCase()}${suffix}`
}

export async function saveLearningStyle(style: LearningStyle) {
  const current = await requireUser(['student'])
  await db.update(user).set({ learningStyle: style, updatedAt: new Date() }).where(eq(user.id, current.id))
  revalidatePath('/student')
}

export async function createClass(formData: FormData) {
  const teacher = await requireUser(['teacher', 'admin'])
  const name = String(formData.get('name') ?? '').trim()
  const group = String(formData.get('group') ?? '').trim()
  if (!name || !group) return { error: 'Nombre y grupo son obligatorios.' }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await db.insert(classes).values({ name, group, code: generateCode(name, group), teacherId: teacher.id })
      revalidatePath('/teacher')
      return { ok: true }
    } catch {
      // código duplicado; reintenta con otro sufijo
    }
  }
  return { error: 'No se pudo generar un código único. Intenta de nuevo.' }
}

export async function joinClass(formData: FormData) {
  const student = await requireUser(['student'])
  const code = String(formData.get('code') ?? '').trim().toUpperCase()
  if (!code) return { error: 'Ingresa un código.' }

  const [found] = await db.select().from(classes).where(eq(classes.code, code))
  if (!found) return { error: 'No existe una clase con ese código.' }

  const [existing] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.classId, found.id), eq(enrollments.studentId, student.id)))
  if (existing) return { error: 'Ya perteneces a esta clase.' }

  await db.insert(enrollments).values({ classId: found.id, studentId: student.id })
  revalidatePath('/student')
  return { ok: true }
}

export async function getTeacherClasses() {
  const teacher = await requireUser(['teacher', 'admin'])
  return db.select().from(classes).where(eq(classes.teacherId, teacher.id)).orderBy(desc(classes.createdAt))
}

export async function getStudentClasses() {
  const student = await requireUser(['student'])
  return db
    .select({
      id: classes.id,
      name: classes.name,
      group: classes.group,
      code: classes.code,
      teacherName: user.name,
    })
    .from(enrollments)
    .innerJoin(classes, eq(enrollments.classId, classes.id))
    .innerJoin(user, eq(classes.teacherId, user.id))
    .where(eq(enrollments.studentId, student.id))
    .orderBy(desc(enrollments.joinedAt))
}

export async function getClassDetail(classId: number) {
  const current = await requireUser()
  const [cls] = await db.select().from(classes).where(eq(classes.id, classId))
  if (!cls) return null

  const isTeacher = cls.teacherId === current.id || current.role === 'admin'
  if (!isTeacher) {
    const [enrolled] = await db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(and(eq(enrollments.classId, classId), eq(enrollments.studentId, current.id)))
    if (!enrolled) return null
  }

  const students = await db
    .select({ id: user.id, name: user.name, email: user.email, learningStyle: user.learningStyle })
    .from(enrollments)
    .innerJoin(user, eq(enrollments.studentId, user.id))
    .where(eq(enrollments.classId, classId))

  const items = await db
    .select()
    .from(activities)
    .where(eq(activities.classId, classId))
    .orderBy(desc(activities.createdAt))

  return { cls, students, activities: items, isTeacher }
}

export async function createActivity(formData: FormData) {
  const teacher = await requireUser(['teacher', 'admin'])
  const classId = Number(formData.get('classId'))
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim() || null
  const topic = String(formData.get('topic') ?? '').trim() || null
  const type = formData.get('type') === 'evaluation' ? 'evaluation' : 'activity'
  if (!classId || !title) return { error: 'El título es obligatorio.' }

  const [cls] = await db.select({ teacherId: classes.teacherId }).from(classes).where(eq(classes.id, classId))
  if (!cls || (cls.teacherId !== teacher.id && teacher.role !== 'admin')) return { error: 'Sin permiso.' }

  await db.insert(activities).values({ classId, title, description, topic, type })
  revalidatePath(`/classes/${classId}`)
  return { ok: true }
}

export async function getAdminOverview() {
  await requireUser(['admin'])
  const users = await db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt })
    .from(user)
    .orderBy(desc(user.createdAt))
  const allClasses = await db
    .select({ id: classes.id, name: classes.name, group: classes.group, code: classes.code, teacherName: user.name })
    .from(classes)
    .innerJoin(user, eq(classes.teacherId, user.id))
    .orderBy(desc(classes.createdAt))
  return { users, classes: allClasses }
}

export async function updateUserRole(formData: FormData) {
  await requireUser(['admin'])
  const id = String(formData.get('userId') ?? '')
  const role = String(formData.get('role') ?? '')
  if (!id || !['student', 'teacher', 'admin'].includes(role)) return { error: 'Datos inválidos.' }
  await db.update(user).set({ role: role as 'student' | 'teacher' | 'admin', updatedAt: new Date() }).where(eq(user.id, id))
  revalidatePath('/admin')
  return { ok: true }
}
