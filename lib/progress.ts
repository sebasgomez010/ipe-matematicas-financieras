// Cálculo de indicadores de progreso (learning analytics descriptivos).
// Este archivo NO toca la base de datos: recibe listas y devuelve resúmenes.
// Ver pruebas en lib/progress.test.ts.

export type ProgressActivity = {
  id: number
  topic: string | null
}

export type ProgressAttempt = {
  activityId: number
  score: number
  createdAt: Date
}

export type TopicProgress = {
  topic: string
  totalActivities: number // actividades con preguntas en ese tema
  completedActivities: number // actividades que el estudiante ya intentó
  averageScore: number | null // promedio de la ÚLTIMA nota de cada actividad (null si no hay intentos)
  totalAttempts: number
}

const NO_TOPIC = 'Sin tema'

// Devuelve la última nota de cada actividad: { idActividad: nota }
export function getLatestScoreByActivity(attempts: ProgressAttempt[]): Record<number, number> {
  const latestDate: Record<number, number> = {}
  const latestScore: Record<number, number> = {}

  for (const attempt of attempts) {
    const time = attempt.createdAt.getTime()
    const previous = latestDate[attempt.activityId]

    if (previous === undefined || time >= previous) {
      latestDate[attempt.activityId] = time
      latestScore[attempt.activityId] = attempt.score
    }
  }

  return latestScore
}

// Agrupa las actividades por tema y calcula el avance de UN estudiante.
export function summarizeByTopic(activities: ProgressActivity[], attempts: ProgressAttempt[]): TopicProgress[] {
  const latestScore = getLatestScoreByActivity(attempts)

  // Contar intentos por actividad
  const attemptsPerActivity: Record<number, number> = {}
  for (const attempt of attempts) {
    const current = attemptsPerActivity[attempt.activityId] ?? 0
    attemptsPerActivity[attempt.activityId] = current + 1
  }

  // Acumular por tema
  const byTopic: Record<string, { total: number; completed: number; scoreSum: number; attempts: number }> = {}

  for (const activity of activities) {
    const topic = activity.topic ?? NO_TOPIC

    if (!byTopic[topic]) {
      byTopic[topic] = { total: 0, completed: 0, scoreSum: 0, attempts: 0 }
    }

    const row = byTopic[topic]
    row.total = row.total + 1
    row.attempts = row.attempts + (attemptsPerActivity[activity.id] ?? 0)

    const score = latestScore[activity.id]
    if (score !== undefined) {
      row.completed = row.completed + 1
      row.scoreSum = row.scoreSum + score
    }
  }

  // Convertir el objeto en una lista ordenada por nombre de tema
  const result: TopicProgress[] = []
  const topicNames = Object.keys(byTopic).sort()

  for (const topic of topicNames) {
    const row = byTopic[topic]
    let averageScore: number | null = null
    if (row.completed > 0) {
      averageScore = Math.round(row.scoreSum / row.completed)
    }

    result.push({
      topic: topic,
      totalActivities: row.total,
      completedActivities: row.completed,
      averageScore: averageScore,
      totalAttempts: row.attempts,
    })
  }

  return result
}

// Promedio general de un estudiante (promedio de la última nota de cada actividad).
export function overallAverage(attempts: ProgressAttempt[]): number | null {
  const latestScore = getLatestScoreByActivity(attempts)
  const scores = Object.values(latestScore)

  if (scores.length === 0) {
    return null
  }

  let sum = 0
  for (const score of scores) {
    sum = sum + score
  }
  return Math.round(sum / scores.length)
}
