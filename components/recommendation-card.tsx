import { Lightbulb, PlayCircle, Search } from 'lucide-react'
import { retryRecommendation } from '@/app/actions/activities'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { RecommendationStatus } from '@/lib/db/schema'
import { youtubeEmbedUrl, youtubeSearchUrl } from '@/lib/youtube'
import type { RecommendationVideo } from '@/lib/youtube'

type Recommendation = {
  id: number
  status: RecommendationStatus
  content: string | null
  videos: RecommendationVideo[] | null // null en las recomendaciones viejas
  videoSearch: string | null
}

export function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  let description = 'Generada con inteligencia artificial a partir de tus respuestas. Es un apoyo, no una calificación.'
  if (recommendation.status === 'fallback') {
    description = 'El asistente de IA no estuvo disponible; te dejamos un repaso basado en las explicaciones del docente.'
  }
  if (recommendation.status === 'pending') {
    description = 'Estamos preparando tu recomendación…'
  }

  let videos: RecommendationVideo[] = []
  if (recommendation.videos) {
    videos = recommendation.videos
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

        {videos.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <PlayCircle className="size-4 text-primary" aria-hidden /> Videos para repasar
            </h3>
            <ul className="grid gap-4 md:grid-cols-2">
              {videos.map((video) => (
                <li key={video.id} className="flex flex-col gap-2">
                  <div className="aspect-video overflow-hidden rounded-md border border-border bg-secondary">
                    <iframe
                      src={youtubeEmbedUrl(video.id)}
                      title={video.title}
                      className="size-full"
                      loading="lazy"
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                  <div className="text-sm">
                    <p className="line-clamp-2 font-medium leading-snug">{video.title}</p>
                    {video.channel && <p className="text-xs text-muted-foreground">{video.channel}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {recommendation.videoSearch && (
          <a
            href={youtubeSearchUrl(recommendation.videoSearch)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-fit items-center gap-2 rounded-md border border-border px-3 py-2 text-sm transition-colors hover:border-primary/60"
          >
            <Search className="size-4 text-primary" aria-hidden />
            {videos.length > 0 ? 'Buscar más videos en YouTube' : 'Buscar videos en YouTube'}:
            <span className="text-muted-foreground">“{recommendation.videoSearch}”</span>
          </a>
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
