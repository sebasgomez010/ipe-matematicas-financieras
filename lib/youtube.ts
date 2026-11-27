export type RecommendationVideo = {
  id: string
  title: string
  channel: string
}

export const MAX_VIDEOS = 3

// El id va dentro de la URL del iframe, por eso se valida
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

export function isValidVideoId(id: unknown): id is string {
  if (typeof id !== 'string') {
    return false
  }
  return VIDEO_ID_PATTERN.test(id)
}

// Descarta lo que no sea válido en vez de lanzar error
export function extractVideos(value: unknown): RecommendationVideo[] {
  if (!Array.isArray(value)) {
    return []
  }

  const videos: RecommendationVideo[] = []

  for (const item of value) {
    if (videos.length >= MAX_VIDEOS) {
      break
    }
    if (!item || typeof item !== 'object') {
      continue
    }

    const raw = item as { id?: unknown; title?: unknown; channel?: unknown }
    if (!isValidVideoId(raw.id)) {
      continue
    }

    let title = 'Video recomendado'
    if (typeof raw.title === 'string' && raw.title.trim() !== '') {
      title = raw.title.trim().slice(0, 200)
    }

    let channel = ''
    if (typeof raw.channel === 'string') {
      channel = raw.channel.trim().slice(0, 100)
    }

    videos.push({ id: raw.id, title: title, channel: channel })
  }

  return videos
}

export function extractVideoSearch(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const text = value.trim()
  if (text.length < 3) {
    return null
  }

  return text.slice(0, 100)
}

export function defaultVideoSearch(topic: string): string {
  return `${topic} matemáticas financieras ejercicio resuelto`
}

export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}

// youtube-nocookie no pone cookies hasta que se le da play
export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}`
}
