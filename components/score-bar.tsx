import { PASSING_SCORE } from '@/lib/topics'

// Barra horizontal simple para mostrar un porcentaje (0 a 100).
// Verde (primary) si alcanza la nota mínima, rojo si está por debajo.
export function ScoreBar({ score, label }: { score: number | null; label?: string }) {
  if (score === null) {
    return <p className="text-xs text-muted-foreground">Sin intentos</p>
  }

  let color = 'bg-primary'
  if (score < PASSING_SCORE) {
    color = 'bg-destructive'
  }

  return (
    <div className="flex items-center gap-3">
      <div
        className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        aria-label={label ?? 'Puntaje'}
      >
        <div className={`h-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="w-10 text-right font-mono text-sm">{score}%</span>
    </div>
  )
}
