import { getLatestScoreByActivity, overallAverage, summarizeByTopic } from './progress.ts'
import type { ProgressActivity, ProgressAttempt } from './progress.ts'
import type { LearningStyle } from './db/schema.ts'
import { PASSING_SCORE } from './topics.ts'

export const MAX_TIMELINE_POINTS = 15

// Estudiante

export type TimelineAttempt = {
  activityTitle: string
  score: number
  createdAt: Date
}

export type TimelinePoint = {
  label: string // "05/11"
  activityTitle: string
  score: number
}

export function buildScoreTimeline(attempts: TimelineAttempt[]): TimelinePoint[] {
  const sorted = [...attempts].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  let recent = sorted
  if (sorted.length > MAX_TIMELINE_POINTS) {
    recent = sorted.slice(sorted.length - MAX_TIMELINE_POINTS)
  }

  const points: TimelinePoint[] = []
  for (const attempt of recent) {
    points.push({
      label: formatShortDate(attempt.createdAt),
      activityTitle: attempt.activityTitle,
      score: attempt.score,
    })
  }
  return points
}

// Hora de Colombia: Vercel corre en UTC y un intento de las 9 p. m. saldría al día siguiente
const shortDateFormat = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  day: '2-digit',
  month: '2-digit',
})

export function formatShortDate(date: Date): string {
  let day = ''
  let month = ''
  for (const part of shortDateFormat.formatToParts(date)) {
    if (part.type === 'day') day = part.value
    if (part.type === 'month') month = part.value
  }
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}`
}

export type StudentSummary = {
  overall: number | null
  completedActivities: number
  totalActivities: number
  masteredTopics: number // promedio >= 70
  topicsWithScore: number
  topics: { topic: string; averageScore: number | null; completedActivities: number; totalActivities: number }[]
  weakTopics: { topic: string; averageScore: number }[] // promedio < 70, de menor a mayor
}

export function summarizeStudent(activities: ProgressActivity[], attempts: ProgressAttempt[]): StudentSummary {
  const topics = summarizeByTopic(activities, attempts)
  const latest = getLatestScoreByActivity(attempts)

  let masteredTopics = 0
  let topicsWithScore = 0
  const weakTopics: { topic: string; averageScore: number }[] = []

  for (const row of topics) {
    if (row.averageScore === null) {
      continue
    }

    topicsWithScore = topicsWithScore + 1

    if (row.averageScore >= PASSING_SCORE) {
      masteredTopics = masteredTopics + 1
    } else {
      weakTopics.push({ topic: row.topic, averageScore: row.averageScore })
    }
  }

  weakTopics.sort((a, b) => a.averageScore - b.averageScore)

  return {
    overall: overallAverage(attempts),
    completedActivities: Object.keys(latest).length,
    totalActivities: activities.length,
    masteredTopics: masteredTopics,
    topicsWithScore: topicsWithScore,
    topics: topics,
    weakTopics: weakTopics,
  }
}

// Docente

export type ClassStudent = {
  id: string
  name: string
  learningStyle: LearningStyle | null
}

export type ClassAttempt = ProgressAttempt & { studentId: string }

export type StudentRow = {
  id: string
  name: string
  completed: number
  total: number
  average: number | null
}

export type TopicRow = {
  topic: string
  average: number
  studentsWithData: number
  struggling: number // estudiantes por debajo de 70
}

// Sirve para una clase o para varias juntas
export function summarizeClass(students: ClassStudent[], activities: ProgressActivity[], attempts: ClassAttempt[]) {
  const studentRows: StudentRow[] = []
  const topicTotals: Record<string, { sum: number; count: number; struggling: number }> = {}

  for (const student of students) {
    const own = attempts.filter((a) => a.studentId === student.id)
    const latest = getLatestScoreByActivity(own)

    studentRows.push({
      id: student.id,
      name: student.name,
      completed: Object.keys(latest).length,
      total: activities.length,
      average: overallAverage(own),
    })

    const byTopic = summarizeByTopic(activities, own)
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

  const topicRows: TopicRow[] = []
  for (const topic of Object.keys(topicTotals).sort()) {
    const totals = topicTotals[topic]
    topicRows.push({
      topic: topic,
      average: Math.round(totals.sum / totals.count),
      studentsWithData: totals.count,
      struggling: totals.struggling,
    })
  }

  return { students: studentRows, topics: topicRows }
}

export type TeacherKpis = {
  totalStudents: number
  activeStudents: number // con al menos un intento
  classAverage: number | null
  studentsNeedingSupport: number
}

export function buildTeacherKpis(rows: StudentRow[]): TeacherKpis {
  let activeStudents = 0
  let sum = 0
  let studentsNeedingSupport = 0

  for (const row of rows) {
    if (row.average === null) continue

    activeStudents = activeStudents + 1
    sum = sum + row.average
    if (row.average < PASSING_SCORE) {
      studentsNeedingSupport = studentsNeedingSupport + 1
    }
  }

  let classAverage: number | null = null
  if (activeStudents > 0) {
    classAverage = Math.round(sum / activeStudents)
  }

  return {
    totalStudents: rows.length,
    activeStudents: activeStudents,
    classAverage: classAverage,
    studentsNeedingSupport: studentsNeedingSupport,
  }
}

export function getStudentsNeedingSupport(rows: StudentRow[]): StudentRow[] {
  const result: StudentRow[] = []
  for (const row of rows) {
    if (row.average !== null && row.average < PASSING_SCORE) {
      result.push(row)
    }
  }
  result.sort((a, b) => (a.average ?? 0) - (b.average ?? 0))
  return result
}

export const LEARNING_STYLE_LABELS: Record<LearningStyle, string> = {
  visual: 'Visual',
  auditivo: 'Auditivo',
  ludico: 'Lúdico',
}

export function countLearningStyles(students: ClassStudent[]) {
  const counts: Record<LearningStyle, number> = { visual: 0, auditivo: 0, ludico: 0 }
  let withoutStyle = 0

  for (const student of students) {
    if (student.learningStyle) {
      counts[student.learningStyle] = counts[student.learningStyle] + 1
    } else {
      withoutStyle = withoutStyle + 1
    }
  }

  const order: LearningStyle[] = ['visual', 'auditivo', 'ludico']
  const rows = []
  for (const style of order) {
    rows.push({ style: style, label: LEARNING_STYLE_LABELS[style], count: counts[style] })
  }

  return { rows: rows, withoutStyle: withoutStyle }
}
