import { Lightbulb } from 'lucide-react'
import { retryRecommendation } from '@/app/actions/activities'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { RecommendationStatus } from '@/lib/db/schema'

type Recommendation = {
  id: number
  status: RecommendationStatus
  content: string | null
}

// Muestra la recomendación de refuerzo del último intento.
export function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  let description = 'Generada con inteligencia artificial a partir de tus respuestas. Es un apoyo, no una calificación.'
  if (recommendation.status === 'fallback') {
    description = 'El asistente de IA no estuvo disponible; te dejamos un repaso basado en las explicaciones del docente.'
  }
  if (recommendation.status === 'pending') {
    description = 'Estamos preparando tu recomendación…'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="size-4 text-primary" aria-hidden /> Recomendación de refuerzo
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {recommendation.content && (
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{recommendation.content}</p>
        )}

        {recommendation.status !== 'ready' && (
          <form action={retryRecommendation}>
            <input type="hidden" name="recommendationId" value={recommendation.id} />
            <Button type="submit" variant="outline" size="sm">
              Volver a pedir recomendación con IA
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
