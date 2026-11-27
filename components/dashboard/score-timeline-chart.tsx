'use client'

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltipBox } from '@/components/dashboard/chart-tooltip'
import { CHART_COLORS } from '@/lib/chart-colors'
import type { TimelinePoint } from '@/lib/dashboard'
import { PASSING_SCORE } from '@/lib/topics'

export function ScoreTimelineChart({ points }: { points: TimelinePoint[] }) {
  // Se usa el índice como llave porque dos intentos pueden tener la misma fecha
  const data = points.map((point, index) => ({ ...point, key: index }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: -16 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis
          dataKey="key"
          tickFormatter={(index: number) => data[index]?.label ?? ''}
          tick={{ fontSize: 12, fill: CHART_COLORS.axis }}
          tickLine={false}
          axisLine={{ stroke: CHART_COLORS.grid }}
        />
        <YAxis
          domain={[0, 100]}
          ticks={[0, 25, 50, 75, 100]}
          tickFormatter={(value: number) => `${value}%`}
          tick={{ fontSize: 12, fill: CHART_COLORS.axis }}
          tickLine={false}
          axisLine={false}
        />
        <ReferenceLine
          y={PASSING_SCORE}
          stroke={CHART_COLORS.reference}
          strokeDasharray="4 4"
          label={{ value: `Meta ${PASSING_SCORE}%`, position: 'insideTopRight', fontSize: 11, fill: CHART_COLORS.axis }}
        />
        <Tooltip
          cursor={{ stroke: CHART_COLORS.reference }}
          content={({ active, payload }) => {
            if (!active || !payload || payload.length === 0) return null
            const point = payload[0].payload as TimelinePoint
            return <ChartTooltipBox title={point.activityTitle} lines={[`Nota: ${point.score}%`, `Fecha: ${point.label}`]} />
          }}
        />
        <Line
          type="linear"
          dataKey="score"
          stroke={CHART_COLORS.line}
          strokeWidth={2}
          dot={{ r: 4, strokeWidth: 2, stroke: '#ffffff', fill: CHART_COLORS.line }}
          activeDot={{ r: 6, strokeWidth: 2, stroke: '#ffffff' }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
