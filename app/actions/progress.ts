'use server'

import { db } from '@/lib/db'
import { activities, attempts, classes, enrollments, questions, recommendations, user } from '@/lib/db/schema'
import { requireUser } from '@/lib/session'
import { getLatestScoreByActivity, overallAverage, summarizeByTopic } from '@/lib/progress'
import type { ProgressAttempt } from '@/lib/progress'
import {
  buildScoreTimeline,
  buildTeacherKpis,
  countLearningStyles,
  getStudentsNeedingSupport,
  summarizeClass,
  summarizeStudent,
} from '@/lib/dashboard'
import type { ClassAttempt, ClassStudent, TimelineAttempt } from '@/lib/dashboard'
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm'

// Solo cuentan las actividades que tienen preguntas, las demás no se pueden resolver.
async function getGradableActivities(classId: number) {
  return getGradableActivitiesInClasses([classId])
}

async function getGradableActivitiesInClasses(classIds: number[]) {
  if (classIds.length === 0) return []

  const classActivities = await db
    .select({ id: activities.id, topic: activities.topic, title: activities.title })
    .from(activities)
    .where(inArray(activities.classId, classIds))

  if (classActivities.length === 0) return []

  const activityIds = classActivities.map((a) => a.id)
  const questionRows = await db
    .select({ activityId: questions.activityId })
    .from(questions)
    .where(inArray(questions.activityId, activityIds))

  const withQuestions = new Set(questionRows.map((q) => q.activityId))
  return classActivities.filter((a) => withQuestions.has(a.id))
}

// Vista del estudiante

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

// Vista del docente

export async function getClassProgress(classId: number) {
  const teacher = await requireUser(['teacher', 'admin'])

  const [cls] = await db.select().from(classes).where(eq(classes.id, classId))
  if (!cls) return null
  if (cls.teacherId !== teacher.id && teacher.role !== 'admin') return null

  const students: ClassStudent[] = await db
    .select({ id: user.id, name: user.name, learningStyle: user.learningStyle })
    .from(enrollments)
    .innerJoin(user, eq(enrollments.studentId, user.id))
    .where(eq(enrollments.classId, classId))
    .orderBy(asc(user.name))

  const gradable = await getGradableActivities(classId)
  const activityIds = gradable.map((a) => a.id)

  let allAttempts: ClassAttempt[] = []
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

  const summary = summarizeClass(students, gradable, allAttempts)

  return { students: summary.students, topics: summary.topics, gradableCount: gradable.length }
}

// Dashboards

// Incluye todas las clases del estudiante.
export async function getStudentDashboard() {
  const student = await requireUser(['student'])

  const enrolledRows = await db
    .select({ classId: enrollments.classId })
    .from(enrollments)
    .where(eq(enrollments.studentId, student.id))
  const classIds = enrolledRows.map((row) => row.classId)

  const gradable = await getGradableActivitiesInClasses(classIds)
  const activityIds = gradable.map((a) => a.id)

  let studentAttempts: ProgressAttempt[] = []
  let recommendationCount = 0

  if (activityIds.length > 0) {
    studentAttempts = await db
      .select({ activityId: attempts.activityId, score: attempts.score, createdAt: attempts.createdAt })
      .from(attempts)
      .where(and(eq(attempts.studentId, student.id), inArray(attempts.activityId, activityIds)))

    const [countRow] = await db
      .select({ total: count() })
      .from(recommendations)
      .where(and(eq(recommendations.studentId, student.id), inArray(recommendations.activityId, activityIds)))
    recommendationCount = countRow?.total ?? 0
  }

  const titleById: Record<number, string> = {}
  for (const activity of gradable) {
    titleById[activity.id] = activity.title
  }

  const timelineAttempts: TimelineAttempt[] = []
  for (const attempt of studentAttempts) {
    timelineAttempts.push({
      activityTitle: titleById[attempt.activityId] ?? 'Actividad',
      score: attempt.score,
      createdAt: attempt.createdAt,
    })
  }

  return {
    summary: summarizeStudent(gradable, studentAttempts),
    timeline: buildScoreTimeline(timelineAttempts),
    totalAttempts: studentAttempts.length,
    recommendationCount: recommendationCount,
  }
}

// classId es opcional para filtrar una sola clase. El admin ve todas.
export async function getTeacherDashboard(classId: number | null) {
  const teacher = await requireUser(['teacher', 'admin'])

  let teacherClasses = await db
    .select({ id: classes.id, name: classes.name, group: classes.group })
    .from(classes)
    .where(eq(classes.teacherId, teacher.id))
    .orderBy(asc(classes.name))

  if (teacher.role === 'admin') {
    teacherClasses = await db
      .select({ id: classes.id, name: classes.name, group: classes.group })
      .from(classes)
      .orderBy(asc(classes.name))
  }

  // Si la clase no es del docente se ignora el filtro
  let selectedClassId: number | null = null
  let classIds = teacherClasses.map((c) => c.id)
  if (classId !== null && classIds.includes(classId)) {
    selectedClassId = classId
    classIds = [classId]
  }

  // Un estudiante puede estar en varias clases, se cuenta una sola vez
  let students: ClassStudent[] = []
  if (classIds.length > 0) {
    const enrolled = await db
      .select({ id: user.id, name: user.name, learningStyle: user.learningStyle })
      .from(enrollments)
      .innerJoin(user, eq(enrollments.studentId, user.id))
      .where(inArray(enrollments.classId, classIds))
      .orderBy(asc(user.name))

    const seen = new Set<string>()
    for (const row of enrolled) {
      if (seen.has(row.id)) continue
      seen.add(row.id)
      students.push(row)
    }
  }

  const gradable = await getGradableActivitiesInClasses(classIds)
  const activityIds = gradable.map((a) => a.id)

  let allAttempts: ClassAttempt[] = []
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

  const summary = summarizeClass(students, gradable, allAttempts)

  return {
    classes: teacherClasses,
    selectedClassId: selectedClassId,
    gradableCount: gradable.length,
    kpis: buildTeacherKpis(summary.students),
    topics: summary.topics,
    studentsNeedingSupport: getStudentsNeedingSupport(summary.students),
    learningStyles: countLearningStyles(students),
  }
}
