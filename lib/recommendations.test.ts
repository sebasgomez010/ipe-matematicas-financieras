// Pruebas unitarias de la validación de respuestas de n8n y del texto de respaldo.
// Ejecutar con: pnpm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildFallback, extractRecommendationText } from './recommendations.ts'

test('acepta { recommendation } y también [{ recommendation }]', () => {
  const text = 'Repasa la fórmula del interés simple con un ejemplo.'
  assert.equal(extractRecommendationText({ recommendation: text }), text)
  assert.equal(extractRecommendationText([{ recommendation: text }]), text)
})

test('rechaza respuestas vacías, muy cortas o con otro formato', () => {
  assert.equal(extractRecommendationText(null), null)
  assert.equal(extractRecommendationText({ recommendation: null }), null)
  assert.equal(extractRecommendationText({ recommendation: 'corta' }), null)
  assert.equal(extractRecommendationText({ text: 'otro campo con suficiente texto aquí' }), null)
})

test('el respaldo usa las explicaciones del docente y no lanza error', () => {
  const result = buildFallback(
    {
      requestId: 1,
      topic: 'Interés simple',
      activityTitle: 'Taller 1',
      activityType: 'activity',
      learningStyle: 'auditivo',
      score: 40,
      failedQuestions: [
        { prompt: 'P1', options: ['a', 'b'], correctAnswer: 'b', selectedAnswer: 'a', explanation: 'Porque sí' },
      ],
    },
    'timeout',
  )
  assert.equal(result.status, 'fallback')
  assert.equal(result.errorMessage, 'timeout')
  assert.match(result.content, /Respuesta correcta: b/)
  assert.match(result.content, /Porque sí/)
  assert.match(result.content, /voz alta/)
})
