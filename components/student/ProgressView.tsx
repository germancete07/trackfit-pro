"use client";

import { Trophy } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { LoadProgressTable } from "@/components/student/LoadProgressTable";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { Tabs } from "@/components/ui/Tabs";
import { formatMark, formatNumber, type PersonalRecord, type RecordKind } from "@/lib/metrics";
import type { ProgressData } from "@/lib/progressData";
import { formatDate } from "@/lib/utils";

// recharts pesa ~100 kB: se baja solo al abrir esta vista
const ChartSkeleton = () => <div className="skeleton h-[180px] w-full" aria-hidden />;
const BarSeries = dynamic(() => import("@/components/progress/ProgressCharts").then(m => m.BarSeries), { ssr: false, loading: ChartSkeleton });
const LineSeries = dynamic(() => import("@/components/progress/ProgressCharts").then(m => m.LineSeries), { ssr: false, loading: ChartSkeleton });

const UNITS: Record<RecordKind, string> = { weight: "kg", reps: "reps", time: "s" };
const RECORDS_SHOWN = 6;

type View = "resumen" | "cargas";

export function ProgressView({ data }: { data: ProgressData }) {
  const [view, setView] = useState<View>("resumen");

  if (data.trends.length === 0 && data.records.length === 0) {
    return (
      <Card padding="lg" className="flex flex-col items-center gap-2 py-12 text-center">
        <Trophy className="h-8 w-8 text-ink-muted" aria-hidden />
        <p className="font-semibold text-ink">Todavía no hay registros</p>
        <p className="max-w-xs text-sm text-ink-muted">
          El volumen, los récords y la constancia aparecen acá después del primer entrenamiento.
        </p>
      </Card>
    );
  }

  return (
    <Tabs<View>
      label="Vista de progreso"
      tabs={[{ value: "resumen", label: "Resumen" }, { value: "cargas", label: "Cargas" }]}
      value={view}
      onChange={setView}
    >
      <div className="flex flex-col gap-4 pt-4">
        {view === "resumen" ? <Summary data={data} /> : <Loads data={data} />}
      </div>
    </Tabs>
  );
}

function Summary({ data }: { data: ProgressData }) {
  const current = data.volume[data.volume.length - 1]?.value ?? 0;
  const previous = data.volume[data.volume.length - 2]?.value ?? 0;
  const sessions = data.sessions[data.sessions.length - 1]?.value ?? 0;
  const recordsInPeriod = data.records.filter(r => r.improved && r.date >= data.weeks[0]).length;

  return (
    <>
      <Card className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        <Stat label="Volumen esta semana" value={formatNumber(current)} unit="kg"
          hint={previous > 0 ? `Anterior: ${formatNumber(previous)} kg` : undefined} />
        <Stat label="Entrenamientos" value={sessions} hint="Esta semana" />
        <Stat label="Constancia" value={data.streakWeeks} unit={data.streakWeeks === 1 ? "semana" : "semanas"} hint="Seguidas entrenando" />
        <Stat label="Récords" value={recordsInPeriod} hint="Últimas 8 semanas" />
      </Card>

      <ChartCard title="Volumen semanal" note="Kilos × repeticiones de las series con peso."
        rows={data.volume.map(p => [shortWeek(p.week), `${formatNumber(p.value)} kg`])}>
        <BarSeries points={data.volume.map(p => ({ date: p.week, value: p.value }))} unit="kg" datePrefix="Semana del" highlightLast />
      </ChartCard>

      <ChartCard title="Entrenamientos por semana"
        rows={data.sessions.map(p => [shortWeek(p.week), String(p.value)])}>
        <BarSeries points={data.sessions.map(p => ({ date: p.week, value: p.value }))} unit="entrenamientos" datePrefix="Semana del" height={150} highlightLast />
      </ChartCard>

      <Records records={data.records} />

      {data.rpe.length >= 2 && (
        <ChartCard title="Esfuerzo por entrenamiento" note="RPE promedio de cada sesión, de 1 a 10."
          rows={data.rpe.map(p => [shortWeek(p.date), formatNumber(p.value)])}>
          <LineSeries points={data.rpe} unit="RPE" domain={[0, 10]} height={160} />
        </ChartCard>
      )}
    </>
  );
}

function Loads({ data }: { data: ProgressData }) {
  const [selected, setSelected] = useState(data.trends[0]?.name ?? "");
  const trend = data.trends.find(t => t.name === selected) ?? data.trends[0];
  if (!trend) return <p className="py-8 text-center text-ink-muted">Sin registros en las últimas 8 semanas.</p>;

  const first = trend.points[0].value;
  const last = trend.points[trend.points.length - 1].value;
  const diff = Math.round((last - first) * 10) / 10;

  return (
    <>
      <Card className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
          Ejercicio
          <select
            value={trend.name}
            onChange={e => setSelected(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-ink"
          >
            {data.trends.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
          </select>
        </label>
        <div className="flex items-end justify-between gap-4">
          <Stat label="Mejor marca semanal" value={formatNumber(last)} unit={UNITS[trend.kind]} />
          {trend.points.length > 1 && (
            <p className="text-sm tabular-nums text-ink-muted">
              {diff === 0 ? "Sin cambios" : `${diff > 0 ? "+" : "−"}${formatNumber(Math.abs(diff))} ${UNITS[trend.kind]}`} en el período
            </p>
          )}
        </div>
        {trend.points.length > 1
          ? <LineSeries points={trend.points.map(p => ({ date: p.week, value: p.value }))} unit={UNITS[trend.kind]} datePrefix="Semana del" />
          : <p className="py-4 text-sm text-ink-muted">La evolución aparece cuando haya registros de al menos dos semanas.</p>}
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-ink">Mejor marca por semana</h2>
        <LoadProgressTable trends={data.trends} weeks={data.weeks.slice(-6)} />
      </Card>
    </>
  );
}

function Records({ records }: { records: PersonalRecord[] }) {
  const [all, setAll] = useState(false);
  const shown = useMemo(() => (all ? records : records.slice(0, RECORDS_SHOWN)), [all, records]);
  if (records.length === 0) return null;

  return (
    <Card>
      <h2 className="text-base font-semibold text-ink">Mejores marcas</h2>
      <ul className="mt-2 divide-y divide-line">
        {shown.map(r => (
          <li key={r.exerciseName} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{r.exerciseName}</p>
              <p className="text-xs tabular-nums text-ink-muted">
                {formatDate(r.date + "T12:00:00")}{r.oneRepMax ? ` · 1RM est. ${formatNumber(r.oneRepMax)} kg` : ""}
              </p>
            </div>
            {r.improved && <Trophy className="h-4 w-4 flex-shrink-0 text-warning" aria-label="Récord superado" />}
            <span className="flex-shrink-0 text-base font-bold tabular-nums text-ink">{formatMark(r)}</span>
          </li>
        ))}
      </ul>
      {records.length > RECORDS_SHOWN && (
        <Button variant="ghost" className="mt-1 w-full" onClick={() => setAll(v => !v)}>
          {all ? "Ver menos" : `Ver las ${records.length}`}
        </Button>
      )}
    </Card>
  );
}

function shortWeek(date: string) {
  const [, m, d] = date.split("-");
  return `${Number(d)}/${Number(m)}`;
}

/** Gráfico con su tabla equivalente para lectores de pantalla. */
function ChartCard({ title, note, rows, children }: { title: string; note?: string; rows: string[][]; children: React.ReactNode }) {
  return (
    <Card className="relative">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-ink-muted">{note}</p>}
      <div className="mt-3" aria-hidden>{children}</div>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <tbody>{rows.map(([k, v], i) => <tr key={i}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
        </table>
      </div>
    </Card>
  );
}
