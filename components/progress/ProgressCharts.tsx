"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatNumber } from "@/lib/metrics";

export interface ChartPoint {
  /** YYYY-MM-DD */
  date: string;
  value: number;
}

interface ChartProps {
  points: ChartPoint[];
  unit: string;
  /** Texto del tooltip antes de la fecha, ej. "Semana del" */
  datePrefix?: string;
  height?: number;
}

const AXIS = { fill: "rgb(var(--ink-muted))", fontSize: 12 };
const ACCENT = "rgb(var(--accent))";

export function shortDate(date: string) {
  const [, month, day] = date.split("-");
  return `${Number(day)}/${Number(month)}`;
}

function ChartTooltip({ active, payload, unit, datePrefix }: {
  active?: boolean;
  payload?: readonly { payload?: ChartPoint }[];
  unit: string;
  datePrefix?: string;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-lg border border-line-strong bg-surface-2 px-3 py-2 shadow-lg shadow-black/20">
      <p className="text-sm font-bold tabular-nums text-ink">{formatNumber(point.value)} {unit}</p>
      <p className="text-xs tabular-nums text-ink-muted">{datePrefix ? `${datePrefix} ` : ""}{shortDate(point.date)}</p>
    </div>
  );
}

const compact = (n: number) => (n >= 1000 ? `${formatNumber(Math.round(n / 100) / 10)}k` : formatNumber(n));

export function BarSeries({ points, unit, datePrefix, height = 180, highlightLast = false }: ChartProps & { highlightLast?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="24%">
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} axisLine={false} tickLine={false} interval="equidistantPreserveStart" />
        <YAxis width={40} tick={AXIS} tickFormatter={compact} axisLine={false} tickLine={false} tickCount={4} allowDecimals={false} />
        <Tooltip cursor={{ fill: "rgb(var(--ink) / 0.06)" }} content={p => <ChartTooltip {...p} unit={unit} datePrefix={datePrefix} />} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
          {points.map((p, i) => (
            <Cell key={p.date} fill={ACCENT} fillOpacity={!highlightLast || i === points.length - 1 ? 1 : 0.55} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LineSeries({ points, unit, datePrefix, height = 200, domain }: ChartProps & { domain?: [number, number] }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} axisLine={false} tickLine={false} interval="equidistantPreserveStart" minTickGap={16} />
        <YAxis
          width={40} tick={AXIS} tickFormatter={compact} axisLine={false} tickLine={false} tickCount={4}
          domain={domain ?? ["auto", "auto"]}
        />
        <Tooltip cursor={{ stroke: "var(--line-strong)" }} content={p => <ChartTooltip {...p} unit={unit} datePrefix={datePrefix} />} />
        <Line
          dataKey="value" type="linear" stroke={ACCENT} strokeWidth={2} isAnimationActive={false}
          dot={{ r: 4, fill: ACCENT, stroke: "rgb(var(--surface))", strokeWidth: 2 }}
          activeDot={{ r: 6, fill: ACCENT, stroke: "rgb(var(--surface))", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
