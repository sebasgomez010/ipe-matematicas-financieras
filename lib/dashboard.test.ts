import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_TIMELINE_POINTS,
  buildScoreTimeline,
  buildTeacherKpis,
  countLearningStyles,
  formatShortDate,
  getStudentsNeedingSupport,
  summarizeClass,
  summarizeStudent,
} from './dashboard.ts'

const activities = [
  { id: 1, topic: 'Interés simple' },
  { id: 2, topic: 'Interés simple' },
  { id: 3, topic: 'Anualidades' },
  { id: 4, topic: 'Valor presente' },
]

test('la fecha corta usa la hora de Colombia', () => {
  // 2 a. m. UTC del 6 de noviembre = 9 p. m. del 5 de noviembre en Bogotá
  assert.equal(formatShortDate(new Date('2026-11-06T02:00:00Z')), '05/11')
})

test('la línea de tiempo queda ordenada y con máximo de puntos', () => {
  const attempts = []
  for (let i = 0; i < MAX_TIMELINE_POINTS + 5; i++) {
    attempts.push({ activityTitle: `T${i}`, score: i, createdAt: new Date(2026, 9, 1 + i, 12) })
  }
  attempts.reverse() // desordenados a propósito

  const points = buildScoreTimeline(attempts)
  assert.equal(points.length, MAX_TIMELINE_POINTS)
  assert.equal(points[0].activityTitle, 'T5')
  assert.equal(points[points.length - 1].activityTitle, `T${MAX_TIMELINE_POINTS + 4}`)
})

test('resumen del estudiante: temas dominados y temas por reforzar', () => {
  const summary = summarizeStudent(activities, [
    { activityId: 1, score: 40, createdAt: new Date('2026-10-01') },
    { activityId: 1, score: 90, createdAt: new Date('2026-10-02') }, // última nota de la actividad 1
    { activityId: 2, score: 80, createdAt: new Date('2026-10-02') },
    { activityId: 3, score: 50, createdAt: new Date('2026-10-03') },
  ])

  assert.equal(summary.overall, 73) // (90 + 80 + 50) / 3
  assert.equal(summary.completedActivities, 3)
  assert.equal(summary.totalActivities, 4)
  assert.equal(summary.masteredTopics, 1) // Interés simple (85)
  assert.equal(summary.topicsWithScore, 2) // Valor presente no tiene nota
  assert.deepEqual(summary.weakTopics, [{ topic: 'Anualidades', averageScore: 50 }])
})

test('resumen de la clase, indicadores y estudiantes con dificultad', () => {
  const students = [
    { id: 'a', name: 'Ana', learningStyle: 'visual' as const },
    { id: 'b', name: 'Beto', learningStyle: 'auditivo' as const },
    { id: 'c', name: 'Caro', learningStyle: null },
  ]
  const attempts = [
    { studentId: 'a', activityId: 1, score: 100, createdAt: new Date('2026-10-01') },
    { studentId: 'b', activityId: 1, score: 40, createdAt: new Date('2026-10-01') },
    { studentId: 'b', activityId: 3, score: 60, createdAt: new Date('2026-10-02') },
  ]

  const summary = summarizeClass(students, activities, attempts)
  assert.deepEqual(summary.topics, [
    { topic: 'Anualidades', average: 60, studentsWithData: 1, struggling: 1 },
    { topic: 'Interés simple', average: 70, studentsWithData: 2, struggling: 1 },
  ])

  const kpis = buildTeacherKpis(summary.students)
  assert.deepEqual(kpis, { totalStudents: 3, activeStudents: 2, classAverage: 75, studentsNeedingSupport: 1 })

  const needing = getStudentsNeedingSupport(summary.students)
  assert.equal(needing.length, 1)
  assert.equal(needing[0].name, 'Beto')

  const styles = countLearningStyles(students)
  assert.deepEqual(
    styles.rows.map((r) => r.count),
    [1, 1, 0],
  )
  assert.equal(styles.withoutStyle, 1)
})
