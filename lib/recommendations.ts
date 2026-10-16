// Fase 4: pedir una recomendación de refuerzo a n8n (que a su vez llama a OpenAI).
//
// Flujo:
//   1. El backend arma un contexto PEDAGÓGICO (sin nombre, correo ni id del estudiante).
//   2. Lo envía por POST al webhook de n8n.
//   3. n8n llama a la IA y responde { "recommendation": "..." }.
//   4. Si algo falla (sin configuración, timeout, error, respuesta inválida)
//      se devuelve un texto de RESPALDO para que el estudiante nunca se quede sin ayuda.
//
// Variables de entorno (ver .env.example):
//   N8N_WEBHOOK_URL     URL del webhook de n8n (Production URL)
//   N8N_WEBHOOK_SECRET  clave compartida que n8n valida en el header "x-ipe-secret"

import type { LearningStyle, RecommendationStatus } from '@/lib/db/schema'

// Tiempo máximo de espera a n8n antes de usar el respaldo.
const REQUEST_TIMEOUT_MS = 20000

// Límites para validar el texto que devuelve la IA.
const MIN_LENGTH = 20
const MAX_LENGTH = 4000

export type FailedQuestion = {
  prompt: string
  options: string[]
  correctAnswer: string
  selectedAnswer: string
  explanation: string | null
}

// Todo lo que se envía a n8n. NO incluir datos personales aquí.
export type RecommendationRequest = {
  requestId: number // id de la recomendación, sirve para rastrear errores en n8n
  topic: string
  activityTitle: string
  activityType: 'activity' | 'evaluation'
  learningStyle: LearningStyle | null
  score: number
  failedQuestions: FailedQuestion[]
}

export type RecommendationResult = {
  status: RecommendationStatus
  content: string
  errorMessage: string | null
}

// Llama a n8n y SIEMPRE devuelve un resultado (nunca lanza error).
export async function generateRecommendation(input: RecommendationRequest): Promise<RecommendationResult> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL

  if (!webhookUrl) {
    return buildFallback(input, 'N8N_WEBHOOK_URL no está configurada.')
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-ipe-secret': process.env.N8N_WEBHOOK_SECRET ?? '',
      },
      body: JSON.stringify({ ...input, language: 'es' }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })

    if (!response.ok) {
      return buildFallback(input, `n8n respondió con estado ${response.status}.`)
    }

    const data = await response.json()
    const text = extractRecommendationText(data)

    if (!text) {
      return buildFallback(input, 'La respuesta de n8n no tiene el formato esperado.')
    }

    return { status: 'ready', content: text, errorMessage: null }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error desconocido'
    return buildFallback(input, `No se pudo contactar a n8n: ${message}`)
  }
}

// Valida la respuesta de n8n. Debe ser { recommendation: string } con un largo razonable.
// n8n a veces envuelve la respuesta en un arreglo, por eso se revisan ambos casos.
export function extractRecommendationText(data: unknown): string | null {
  let body = data

  if (Array.isArray(body)) {
    body = body[0]
  }

  if (!body || typeof body !== 'object') {
    return null
  }

  const value = (body as { recommendation?: unknown }).recommendation
  if (typeof value !== 'string') {
    return null
  }

  const text = value.trim()
  if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) {
    return null
  }

  return text
}

// Texto de respaldo cuando n8n/IA no está disponible.
// Usa las explicaciones que escribió el docente en cada pregunta fallada.
export function buildFallback(input: RecommendationRequest, errorMessage: string): RecommendationResult {
  const lines: string[] = []

  lines.push(`Obtuviste ${input.score}% en "${input.activityTitle}". Repasa estos puntos de ${input.topic}:`)
  lines.push('')

  for (const question of input.failedQuestions) {
    lines.push(`• ${question.prompt}`)
    lines.push(`  Respuesta correcta: ${question.correctAnswer}`)
    if (question.explanation) {
      lines.push(`  Por qué: ${question.explanation}`)
    }
  }

  lines.push('')
  lines.push(styleTip(input.learningStyle))

  return { status: 'fallback', content: lines.join('\n'), errorMessage }
}

function styleTip(style: LearningStyle | null): string {
  if (style === 'visual') {
    return 'Sugerencia: dibuja una línea de tiempo con los valores y fechas antes de aplicar la fórmula.'
  }
  if (style === 'auditivo') {
    return 'Sugerencia: explica en voz alta cada paso de la fórmula, como si se lo enseñaras a alguien.'
  }
  if (style === 'ludico') {
    return 'Sugerencia: vuelve a intentar la actividad como un reto: busca superar tu nota anterior.'
  }
  return 'Sugerencia: vuelve a intentar la actividad cuando hayas repasado los puntos anteriores.'
}
