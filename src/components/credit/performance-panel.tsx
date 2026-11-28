"use client"

import { useMemo, useState } from "react"
import {
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { ModelKey, ModelSummary, RocPoint } from "@/lib/credit/types"

const MODEL_KEYS: ModelKey[] = ["logistic", "tree", "forest"]

const rocConfig: ChartConfig = {
  logistic: { label: "Logistic Regression", color: "var(--chart-1)" },
  tree: { label: "Decision Tree", color: "var(--chart-2)" },
  forest: { label: "Random Forest", color: "var(--chart-3)" },
  baseline: { label: "Random baseline", color: "var(--muted-foreground)" },
}

function interpolateTpr(points: RocPoint[], fpr: number): number {
  if (fpr <= points[0].fpr) return points[0].tpr
  for (let i = 1; i < points.length; i++) {
    if (points[i].fpr >= fpr) {
      const a = points[i - 1]
      const b = points[i]
      const span = b.fpr - a.fpr || 1
      return a.tpr + ((fpr - a.fpr) / span) * (b.tpr - a.tpr)
    }
  }
  return points[points.length - 1].tpr
}

function MetricTile({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="rounded-lg border bg-muted/20 px-3 py-2.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums">{value}</p>
      {hint ? (
        <p className="text-[10px] text-muted-foreground/70">{hint}</p>
      ) : null}
    </div>
  )
}

export function PerformancePanel({ summary }: { summary: ModelSummary }) {
  const [selected, setSelected] = useState<ModelKey>("logistic")
  const report = summary.models[selected]
  const metrics = report.metrics

  const rocData = useMemo(() => {
    const grid = Array.from({ length: 51 }, (_, i) => i / 50)
    return grid.map((fpr) => ({
      fpr,
      baseline: fpr,
      logistic: interpolateTpr(summary.models.logistic.metrics.roc, fpr),
      tree: interpolateTpr(summary.models.tree.metrics.roc, fpr),
      forest: interpolateTpr(summary.models.forest.metrics.roc, fpr),
    }))
  }, [summary])

  const importance = summary.features
    .map((f, i) => ({ label: f.label, value: report.importances[i] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
  const maxImportance = Math.max(0.001, ...importance.map((i) => i.value))

  const best = {
    accuracy: Math.max(...MODEL_KEYS.map((k) => summary.models[k].metrics.accuracy)),
    precision: Math.max(...MODEL_KEYS.map((k) => summary.models[k].metrics.precision)),
    recall: Math.max(...MODEL_KEYS.map((k) => summary.models[k].metrics.recall)),
    f1: Math.max(...MODEL_KEYS.map((k) => summary.models[k].metrics.f1)),
    rocAuc: Math.max(...MODEL_KEYS.map((k) => summary.models[k].metrics.rocAuc)),
  }

  const pct = (v: number) => `${(v * 100).toFixed(1)}%`

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          We tested each model on {summary.dataset.test.toLocaleString()} past
          applicants it had never seen. Higher numbers mean better predictions.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {MODEL_KEYS.map((key) => {
          const m = summary.models[key]
          const active = key === selected
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={cn(
                "rounded-xl border p-4 text-left transition-colors",
                active
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "bg-card hover:bg-muted/50",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{m.name}</span>
                {active ? (
                  <Badge variant="secondary" className="text-[10px]">
                    Viewing
                  </Badge>
                ) : null}
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold tabular-nums">
                  {m.metrics.rocAuc.toFixed(3)}
                </span>
                <span className="text-[11px] text-muted-foreground">accuracy score</span>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                F1 {pct(m.metrics.f1)} · Acc {pct(m.metrics.accuracy)}
              </p>
            </button>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">How well it separates good from bad</CardTitle>
            <CardDescription>
              A curve closer to the top-left corner means better predictions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={rocConfig} className="aspect-[4/3] w-full">
              <LineChart
                data={rocData}
                margin={{ top: 8, right: 12, bottom: 4, left: -18 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="fpr"
                  type="number"
                  domain={[0, 1]}
                  ticks={[0, 0.25, 0.5, 0.75, 1]}
                  tickFormatter={(v: number) => v.toFixed(2)}
                />
                <YAxis
                  domain={[0, 1]}
                  ticks={[0, 0.25, 0.5, 0.75, 1]}
                  tickFormatter={(v: number) => v.toFixed(2)}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      labelFormatter={(v) =>
                        `FPR ${Number(v).toFixed(2)}`
                      }
                    />
                  }
                />
                <Line
                  type="linear"
                  dataKey="baseline"
                  stroke="var(--color-baseline)"
                  strokeDasharray="4 4"
                  strokeWidth={1}
                  dot={false}
                  isAnimationActive={false}
                />
                {MODEL_KEYS.map((key) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={`var(--color-${key})`}
                    strokeWidth={key === selected ? 2.5 : 1.5}
                    strokeOpacity={key === selected ? 1 : 0.45}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Accuracy on unseen applicants</CardTitle>
            <CardDescription>{report.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <MetricTile label="Accuracy" value={pct(metrics.accuracy)} hint="All calls correct" />
              <MetricTile label="Precision" value={pct(metrics.precision)} hint="Declines that were right" />
              <MetricTile label="Recall" value={pct(metrics.recall)} hint="Defaults caught" />
              <MetricTile label="F1 score" value={pct(metrics.f1)} hint="Balance of both" />
              <MetricTile
                label="Accuracy score"
                value={metrics.rocAuc.toFixed(3)}
                hint="Overall separation"
              />
              <MetricTile
                label="Defaults in data"
                value={pct(summary.dataset.defaultRate)}
                hint="Of past applicants"
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Where it got things right and wrong
              </p>
              <div className="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-center text-xs">
                <div />
                <div className="pb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                  Said: default
                </div>
                <div className="pb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                  Said: will repay
                </div>

                <div className="flex items-center pr-2 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Actually defaulted
                </div>
                <div className="rounded-md border border-rose-500/20 bg-rose-500/10 py-2">
                  <div className="font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                    {metrics.confusion.tp}
                  </div>
                  <div className="text-[10px] text-muted-foreground">caught</div>
                </div>
                <div className="rounded-md border border-amber-500/20 bg-amber-500/10 py-2">
                  <div className="font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                    {metrics.confusion.fn}
                  </div>
                  <div className="text-[10px] text-muted-foreground">missed</div>
                </div>

                <div className="flex items-center pr-2 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Actually repaid
                </div>
                <div className="rounded-md border border-amber-500/20 bg-amber-500/10 py-2">
                  <div className="font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                    {metrics.confusion.fp}
                  </div>
                  <div className="text-[10px] text-muted-foreground">false alarm</div>
                </div>
                <div className="rounded-md border border-emerald-500/20 bg-emerald-500/10 py-2">
                  <div className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {metrics.confusion.tn}
                  </div>
                  <div className="text-[10px] text-muted-foreground">correct</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">What matters most</CardTitle>
            <CardDescription>
              The details {report.name} leans on the most.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {importance.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="tabular-nums text-muted-foreground/80">
                    {(item.value * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground/60"
                    style={{
                      width: `${Math.max(2, (item.value / maxImportance) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Models side by side</CardTitle>
            <CardDescription>
              Best score in each column is in bold.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Model</TableHead>
                  <TableHead className="text-right">Accuracy</TableHead>
                  <TableHead className="text-right">Precision</TableHead>
                  <TableHead className="text-right">Recall</TableHead>
                  <TableHead className="text-right">F1</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MODEL_KEYS.map((key) => {
                  const m = summary.models[key].metrics
                  return (
                    <TableRow key={key}>
                      <TableCell className="font-medium">
                        {summary.models[key].name}
                      </TableCell>
                      {(
                        [
                          ["accuracy", m.accuracy],
                          ["precision", m.precision],
                          ["recall", m.recall],
                          ["f1", m.f1],
                          ["rocAuc", m.rocAuc],
                        ] as const
                      ).map(([metricKey, value]) => (
                        <TableCell
                          key={metricKey}
                          className={cn(
                            "text-right tabular-nums",
                            Math.abs(value - best[metricKey]) < 1e-9 &&
                              "font-semibold text-foreground",
                          )}
                        >
                          {metricKey === "rocAuc"
                            ? value.toFixed(3)
                            : pct(value)}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/70">
              These results come from a practice dataset of past applicants, not
              real borrowers.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
