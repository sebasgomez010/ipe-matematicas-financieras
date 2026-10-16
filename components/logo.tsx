import Link from 'next/link'
import { Sigma } from 'lucide-react'

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold">
      <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Sigma className="size-4" aria-hidden />
      </span>
      FinMath
    </Link>
  )
}
