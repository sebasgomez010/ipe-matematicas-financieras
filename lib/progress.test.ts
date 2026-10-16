// Pruebas unitarias de los indicadores de progreso.
// Ejecutar con: pnpm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getLatestScoreByActivity, overallAverage, summarizeByTopic } from './progress.ts'

const activities = [
  { id: 1, topic: 'Interés simple' },
  { id: 2, topic: 'Interés simple' },
  { id: 3, topic: 'Anualidades' },
  { id: 4, topic: null },
]

const attempts = [
  { activityId: 1, score: 40, createdAt: new Date('2026-10-01') },
  { activityId: 1, score: 80, createdAt: new Date('2026-10-02') }, // último intento de la actividad 1
  { activityId: 3, score: 50, createdAt: new Date('2026-10-03') },
]

test('usa el último intento de cada actividad', () => {
  const latest = getLatestScoreByActivity(attempts)
  assert.equal(latest[1], 80)
  assert.equal(latest[3], 50)
  assert.equal(latest[2], undefined)
})

test('resume el avance por tema', () => {
  const summary = summarizeByTopic(activities, attempts)
  const simple = summary.find((row) => row.topic === 'Interés simple')
  const annuities = summary.find((row) => row.topic === 'Anualidades')
  const noTopic = summary.find((row) => row.topic === 'Sin tema')

  assert.deepEqual(simple, {
    topic: 'Interés simple',
    totalActivities: 2,
    completedActivities: 1,
    averageScore: 80,
    totalAttempts: 2,
  })
  assert.equal(annuities?.averageScore, 50)
  assert.equal(noTopic?.averageScore, null)
})

test('promedio general con la última nota de cada actividad', () => {
  assert.equal(overallAverage(attempts), 65)
  assert.equal(overallAverage([]), null)
})
