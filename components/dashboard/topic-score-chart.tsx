'use client'

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltipBox } from '@/components/dashboard/chart-tooltip'
import { CHART_COLORS } from '@/lib/chart-colors'
import { PASSING_SCORE } from '@/lib/topics'

export type TopicScore = {
  topic: string
  score: number
  detail?: string // texto extra del tooltip
}

export function TopicScoreChart({ topics }: { topics: TopicScore[] }) {
  // 40px por tema para que quepan los nombres largos
  const height = Math.max(160, topics.length * 40 + 40)

  return (
    <div className="flex flex-col gap-3">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={topics} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 8 }}>
          <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(value: number) => `${value}%`}
            tick={{ fontSize: 12, fill: CHART_COLORS.axis }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="topic"
            width={130}
            tick={{ fontSize: 12, fill: CHART_COLORS.axis }}
            tickLine={false}
            axisLine={false}
          />
          <ReferenceLine x={PASSING_SCORE} stroke={CHART_COLORS.reference} strokeDasharray="4 4" />
          <Tooltip
            cursor={{ fill: 'rgba(0,0,0,0.04)' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null
              const row = payload[0].payload as TopicScore
              const lines = [`Promedio: ${row.score}%`, row.score >= PASSING_SCORE ? 'Aprobado' : 'Por reforzar']
              if (row.detail) lines.push(row.detail)
              return <ChartTooltipBox title={row.topic} lines={lines} />
            }}
          />
          <Bar
            dataKey="score"
            barSize={20}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
            label={{ position: 'right', fontSize: 12, fill: CHART_COLORS.axis, formatter: (value: unknown) => `${value}%` }}
          >
            {topics.map((row) => (
              <Cell key={row.topic} fill={row.score >= PASSING_SCORE ? CHART_COLORS.ok : CHART_COLORS.warn} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS.ok }} aria-hidden />
          Aprobado (≥ {PASSING_SCORE}%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS.warn }} aria-hidden />
          Por reforzar (&lt; {PASSING_SCORE}%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0 w-4 border-t border-dashed" style={{ borderColor: CHART_COLORS.reference }} aria-hidden />
          Nota mínima
        </span>
      </div>
    </div>
  )
}
