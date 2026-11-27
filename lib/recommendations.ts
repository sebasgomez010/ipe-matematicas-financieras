import type { LearningStyle, RecommendationStatus } from '@/lib/db/schema'
import { defaultVideoSearch, extractVideoSearch, extractVideos } from './youtube.ts'
import type { RecommendationVideo } from './youtube.ts'

const REQUEST_TIMEOUT_MS = 20000

const MIN_LENGTH = 20
const MAX_LENGTH = 4000

export type FailedQuestion = {
  prompt: string
  options: string[]
  correctAnswer: string
  selectedAnswer: string
  explanation: string | null
}

// Lo que se manda a n8n. Sin datos personales.
export type RecommendationRequest = {
  requestId: number // id de la recomendación, para rastrear en n8n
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
  videos: RecommendationVideo[]
  videoSearch: string
}

// Nunca lanza error: si n8n falla devuelve el texto de respaldo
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

    // Los videos son opcionales
    const body = unwrapBody(data) as { videos?: unknown; videoSearch?: unknown }
    const videos = extractVideos(body.videos)

    let videoSearch = extractVideoSearch(body.videoSearch)
    if (!videoSearch) {
      videoSearch = defaultVideoSearch(input.topic)
    }

    return { status: 'ready', content: text, errorMessage: null, videos: videos, videoSearch: videoSearch }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error desconocido'
    return buildFallback(input, `No se pudo contactar a n8n: ${message}`)
  }
}

export function extractRecommendationText(data: unknown): string | null {
  const body = unwrapBody(data)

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

// n8n a veces responde [{ ... }] en vez de { ... }
function unwrapBody(data: unknown): object {
  let body = data

  if (Array.isArray(body)) {
    body = body[0]
  }

  if (!body || typeof body !== 'object') {
    return {}
  }

  return body
}

// Se arma con las explicaciones que puso el docente en cada pregunta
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

  return {
    status: 'fallback',
    content: lines.join('\n'),
    errorMessage: errorMessage,
    videos: [],
    videoSearch: defaultVideoSearch(input.topic),
  }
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
