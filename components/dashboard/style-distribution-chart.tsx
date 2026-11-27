'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltipBox } from '@/components/dashboard/chart-tooltip'
import { CHART_COLORS } from '@/lib/chart-colors'

type StyleRow = { label: string; count: number }

export function StyleDistributionChart({ rows, total }: { rows: StyleRow[]; total: number }) {
  // Recharts pasa los campos de cada fila como props de la barra, y un campo "style" rompe React
  const data: StyleRow[] = rows.map((row) => ({ label: row.label, count: row.count }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 20, right: 8, bottom: 4, left: -24 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 12, fill: CHART_COLORS.axis }}
          tickLine={false}
          axisLine={{ stroke: CHART_COLORS.grid }}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: CHART_COLORS.axis }} tickLine={false} axisLine={false} />
        <Tooltip
          cursor={{ fill: 'rgba(0,0,0,0.04)' }}
          content={({ active, payload }) => {
            if (!active || !payload || payload.length === 0) return null
            const row = payload[0].payload as StyleRow
            let percent = 0
            if (total > 0) percent = Math.round((row.count / total) * 100)
            return <ChartTooltipBox title={row.label} lines={[`${row.count} estudiantes (${percent}%)`]} />
          }}
        />
        <Bar
          dataKey="count"
          fill={CHART_COLORS.ok}
          barSize={48}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
          label={{ position: 'top', fontSize: 12, fill: CHART_COLORS.axis }}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
