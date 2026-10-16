import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

type ClassItem = { id: number; name: string; group: string; code: string; subtitle: string }

export function ClassList({
  classes,
  emptyText,
  showCode = false,
}: {
  classes: ClassItem[]
  emptyText: string
  showCode?: boolean
}) {
  if (classes.length === 0) {
    return (
      <div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        {emptyText}
      </div>
    )
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {classes.map((c) => (
        <li key={c.id}>
          <Link
            href={`/classes/${c.id}`}
            className="flex h-full items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/60"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="truncate font-medium">{c.name}</p>
              <p className="text-sm text-muted-foreground">{c.subtitle}</p>
              {showCode && (
                <p className="mt-1 font-mono text-xs tracking-wider text-primary">{c.code}</p>
              )}
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}
