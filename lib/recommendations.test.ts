import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildFallback, extractRecommendationText, generateRecommendation } from './recommendations.ts'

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
  assert.deepEqual(result.videos, [])
  assert.match(result.videoSearch, /Interés simple/)
})

test('generateRecommendation guarda los videos que devuelve n8n', async () => {
  const originalFetch = globalThis.fetch
  process.env.N8N_WEBHOOK_URL = 'http://n8n.test/webhook'
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify([
        {
          recommendation: 'Repasa la fórmula del interés compuesto con un ejemplo.',
          videoSearch: 'interés compuesto ejemplo',
          videos: [{ id: 'AAAAAAAAAAA', title: 'Video 1', channel: 'Canal' }, { id: 'malo' }],
        },
      ]),
      { status: 200 },
    )) as typeof fetch

  try {
    const result = await generateRecommendation({
      requestId: 2,
      topic: 'Interés compuesto',
      activityTitle: 'Taller 2',
      activityType: 'activity',
      learningStyle: 'visual',
      score: 50,
      failedQuestions: [],
    })
    assert.equal(result.status, 'ready')
    assert.equal(result.videos.length, 1)
    assert.equal(result.videos[0].id, 'AAAAAAAAAAA')
    assert.equal(result.videoSearch, 'interés compuesto ejemplo')
  } finally {
    globalThis.fetch = originalFetch
    delete process.env.N8N_WEBHOOK_URL
  }
})
