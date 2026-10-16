'use server'

// Consultas de progreso (Fase 3). La lógica de cálculo vive en lib/progress.ts;
// aquí solo se leen los datos de la base de datos y se validan permisos.

import { db } from '@/lib/db'
import { activities, attempts, classes, enrollments, questions, recommendations, user } from '@/lib/db/schema'
import { requireUser } from '@/lib/session'
import { getLatestScoreByActivity, overallAverage, summarizeByTopic } from '@/lib/progress'
import type { ProgressAttempt } from '@/lib/progress'
import { PASSING_SCORE } from '@/lib/topics'
import { and, asc, desc, eq, inArray } from 'drizzle-orm'

// Actividades de la clase que ya tienen al menos una pregunta.
// (Una actividad sin preguntas no se puede resolver, así que no cuenta para el progreso.)
async function getGradableActivities(classId: number) {
  const classActivities = await db
    .select({ id: activities.id, topic: activities.topic })
    .from(activities)
    .where(eq(activities.classId, classId))

  if (classActivities.length === 0) return []

  const activityIds = classActivities.map((a) => a.id)
  const questionRows = await db
    .select({ activityId: questions.activityId })
    .from(questions)
    .where(inArray(questions.activityId, activityIds))

  const withQuestions = new Set(questionRows.map((q) => q.activityId))
  return classActivities.filter((a) => withQuestions.has(a.id))
}

// ---------------------------------------------------------------------------
// Vista del estudiante
// ---------------------------------------------------------------------------

export async function getStudentClassProgress(classId: number) {
  const student = await requireUser(['student'])

  const [enrolled] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.classId, classId), eq(enrollments.studentId, student.id)))
  if (!enrolled) return null

  const gradable = await getGradableActivities(classId)
  const activityIds = gradable.map((a) => a.id)

  let studentAttempts: ProgressAttempt[] = []
  if (activityIds.length > 0) {
    studentAttempts = await db
      .select({ activityId: attempts.activityId, score: attempts.score, createdAt: attempts.createdAt })
      .from(attempts)
      .where(and(eq(attempts.studentId, student.id), inArray(attempts.activityId, activityIds)))
  }

  let latestRecommendations: { id: number; topic: string | null; content: string | null; createdAt: Date; activityId: number }[] = []
  if (activityIds.length > 0) {
    latestRecommendations = await db
      .select({
        id: recommendations.id,
        topic: recommendations.topic,
        content: recommendations.content,
        createdAt: recommendations.createdAt,
        activityId: recommendations.activityId,
      })
      .from(recommendations)
      .where(and(eq(recommendations.studentId, student.id), inArray(recommendations.activityId, activityIds)))
      .orderBy(desc(recommendations.createdAt))
      .limit(3)
  }

  return {
    topics: summarizeByTopic(gradable, studentAttempts),
    overall: overallAverage(studentAttempts),
    latestScoreByActivity: getLatestScoreByActivity(studentAttempts),
    recommendations: latestRecommendations,
  }
}

// ---------------------------------------------------------------------------
// Vista del docente
// ---------------------------------------------------------------------------

export async function getClassProgress(classId: number) {
  const teacher = await requireUser(['teacher', 'admin'])

  const [cls] = await db.select().from(classes).where(eq(classes.id, classId))
  if (!cls) return null
  if (cls.teacherId !== teacher.id && teacher.role !== 'admin') return null

  const students = await db
    .select({ id: user.id, name: user.name })
    .from(enrollments)
    .innerJoin(user, eq(enrollments.studentId, user.id))
    .where(eq(enrollments.classId, classId))
    .orderBy(asc(user.name))

  const gradable = await getGradableActivities(classId)
  const activityIds = gradable.map((a) => a.id)

  let allAttempts: (ProgressAttempt & { studentId: string })[] = []
  if (activityIds.length > 0) {
    allAttempts = await db
      .select({
        studentId: attempts.studentId,
        activityId: attempts.activityId,
        score: attempts.score,
        createdAt: attempts.createdAt,
      })
      .from(attempts)
      .where(inArray(attempts.activityId, activityIds))
  }

  // Resumen por estudiante
  const studentRows = []
  // Acumulado por tema para toda la clase
  const topicTotals: Record<string, { sum: number; count: number; struggling: number }> = {}

  for (const student of students) {
    const own = allAttempts.filter((a) => a.studentId === student.id)
    const latest = getLatestScoreByActivity(own)

    studentRows.push({
      id: student.id,
      name: student.name,
      completed: Object.keys(latest).length,
      total: gradable.length,
      average: overallAverage(own),
    })

    const byTopic = summarizeByTopic(gradable, own)
    for (const row of byTopic) {
      if (row.averageScore === null) continue

      if (!topicTotals[row.topic]) {
        topicTotals[row.topic] = { sum: 0, count: 0, struggling: 0 }
      }
      topicTotals[row.topic].sum = topicTotals[row.topic].sum + row.averageScore
      topicTotals[row.topic].count = topicTotals[row.topic].count + 1
      if (row.averageScore < PASSING_SCORE) {
        topicTotals[row.topic].struggling = topicTotals[row.topic].struggling + 1
      }
    }
  }

  const topicRows = []
  for (const topic of Object.keys(topicTotals).sort()) {
    const totals = topicTotals[topic]
    topicRows.push({
      topic,
      average: Math.round(totals.sum / totals.count),
      studentsWithData: totals.count,
      struggling: totals.struggling,
    })
  }

  return { students: studentRows, topics: topicRows, gradableCount: gradable.length }
}
