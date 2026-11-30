"use client";

import dynamic from "next/dynamic";
import { Card } from "@/components/ui/Card";
import { formatNumber, type WeekPoint } from "@/lib/metrics";

const BarSeries = dynamic(() => import("@/components/progress/ProgressCharts").then(m => m.BarSeries), {
  ssr: false,
  loading: () => <div className="skeleton h-[180px] w-full" aria-hidden />,
});

export function WeeklyLoadChart({ weeks }: { weeks: WeekPoint[] }) {
  if (weeks.length === 0) return null;
  return (
    <Card className="relative">
      <h2 className="mb-3 text-base font-semibold text-ink">Volumen semanal</h2>
      <div aria-hidden>
        <BarSeries points={weeks.map(w => ({ date: w.week, value: w.value }))} unit="kg" datePrefix="Semana del" highlightLast />
      </div>
      <div className="sr-only"><table>
        <caption>Volumen semanal</caption>
        <tbody>{weeks.map(w => <tr key={w.week}><th scope="row" className="tabular-nums">{w.week}</th><td className="tabular-nums">{formatNumber(w.value)} kg</td></tr>)}</tbody>
      </table></div>
    </Card>
  );
}
