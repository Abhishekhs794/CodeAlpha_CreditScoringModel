"use client"

import { useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import { formatINR, formatINRCompact } from "@/lib/credit/format"
import type {
  ApplicantInput,
  FeatureContribution,
  HomeOwnership,
  ModelKey,
  ScoreResult,
} from "@/lib/credit/types"
import { ScoreGauge } from "./score-gauge"

const MODELS: { key: ModelKey; name: string; short: string }[] = [
  { key: "logistic", name: "Logistic Regression", short: "Simple and steady" },
  { key: "tree", name: "Decision Tree", short: "Easy to explain" },
  { key: "forest", name: "Random Forest", short: "Balanced blend" },
]

const MODEL_NAMES: Record<ModelKey, string> = {
  logistic: "Logistic Regression",
  tree: "Decision Tree",
  forest: "Random Forest",
}

const DEFAULT_APPLICANT: ApplicantInput = {
  age: 34,
  annualIncome: 900000,
  employmentYears: 6,
  monthlyDebt: 12000,
  creditUtilization: 0.34,
  latePayments: 1,
  delinquencies: 0,
  openAccounts: 5,
  homeOwnership: "mortgage",
  loanAmount: 500000,
  loanTermMonths: 36,
}

const DECISION_STYLES = {
  approve: {
    label: "Approve",
    text: "text-emerald-700 dark:text-emerald-400",
    badge:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    bar: "bg-emerald-500",
    gauge: "#10b981",
    verdict: "Looks safe to lend to. Income and repayment history are healthy.",
  },
  review: {
    label: "Needs a closer look",
    text: "text-amber-700 dark:text-amber-400",
    badge:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    bar: "bg-amber-500",
    gauge: "#f59e0b",
    verdict: "Some warning signs. Worth a manual check before deciding.",
  },
  decline: {
    label: "Decline",
    text: "text-rose-700 dark:text-rose-400",
    badge:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    bar: "bg-rose-500",
    gauge: "#f43f5e",
    verdict: "Too risky right now. Repayment history or debt levels are a concern.",
  },
} as const

function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
      {hint ? <p className="text-[11px] text-muted-foreground/70">{hint}</p> : null}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {children}
      </span>
      <Separator className="flex-1" />
    </div>
  )
}

function ContributionList({
  title,
  items,
  maxAbs,
  tone,
}: {
  title: string
  items: FeatureContribution[]
  maxAbs: number
  tone: "risk" | "protective"
}) {
  const Icon = tone === "risk" ? TrendingUp : TrendingDown
  const bar = tone === "risk" ? "bg-rose-500/80" : "bg-emerald-500/80"
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium">
        <Icon
          className={cn(
            "size-3.5",
            tone === "risk" ? "text-rose-500" : "text-emerald-500",
          )}
        />
        {title}
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nothing notable.</p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{item.label}</span>
                <span className="tabular-nums text-muted-foreground/70">
                  {item.contribution > 0 ? "+" : ""}
                  {item.contribution.toFixed(2)}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full", bar)}
                  style={{
                    width: `${Math.max(4, (Math.abs(item.contribution) / maxAbs) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ResultPanel({ result }: { result: ScoreResult }) {
  const style = DECISION_STYLES[result.decision]
  const maxAbs =
    Math.max(
      0.001,
      ...[...result.drivers, ...result.protective].map((c) =>
        Math.abs(c.contribution),
      ),
    )

  return (
    <Card className="overflow-hidden">
      <div className={cn("h-1.5 w-full", style.bar)} />
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Result</CardTitle>
          <Badge variant="outline" className={cn("gap-1", style.badge)}>
            <span className={cn("size-1.5 rounded-full", style.bar)} />
            {style.label}
          </Badge>
        </div>
        <CardDescription>Scored with {MODEL_NAMES[result.modelUsed]}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <ScoreGauge score={result.creditScore} color={style.gauge} />
          <div className="space-y-1.5 text-center sm:text-left">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Chance of default
            </p>
            <p className={cn("text-3xl font-semibold tabular-nums", style.text)}>
              {(result.probability * 100).toFixed(1)}%
            </p>
            <p className="text-sm font-medium">{result.riskBand}</p>
            <p className="max-w-[15rem] text-xs leading-relaxed text-muted-foreground">
              {style.verdict}
            </p>
          </div>
        </div>

        <Separator />

        <div className="grid gap-4 sm:grid-cols-2">
          <ContributionList
            title="Pushes risk up"
            items={result.drivers}
            maxAbs={maxAbs}
            tone="risk"
          />
          <ContributionList
            title="Pulls risk down"
            items={result.protective}
            maxAbs={maxAbs}
            tone="protective"
          />
        </div>

        <Separator />

        <div className="space-y-2.5">
          <p className="text-xs font-medium text-muted-foreground">
            What other models say
          </p>
          {MODELS.map((m) => {
            const p = result.perModel[m.key]
            return (
              <div key={m.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={cn(
                      m.key === result.modelUsed
                        ? "font-medium text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {m.name}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {(p * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      m.key === result.modelUsed ? "bg-foreground/70" : "bg-foreground/25",
                    )}
                    style={{ width: `${Math.min(100, p * 100)}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyResult() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-muted">
          <ShieldCheck className="size-7 text-muted-foreground" />
        </div>
        <div className="space-y-1.5">
          <p className="font-medium">No result yet</p>
          <p className="mx-auto max-w-xs text-sm text-muted-foreground">
            Fill in the details on the left and hit check to see the credit
            score and the reasons behind it.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export function ScoringPanel() {
  const [applicant, setApplicant] = useState<ApplicantInput>(DEFAULT_APPLICANT)
  const [model, setModel] = useState<ModelKey>("logistic")
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function setField<K extends keyof ApplicantInput>(
    key: K,
    value: ApplicantInput[K],
  ) {
    setApplicant((prev) => ({ ...prev, [key]: value }))
  }

  function setNumber(key: keyof ApplicantInput, raw: string) {
    const value = raw === "" ? 0 : Number(raw)
    if (Number.isNaN(value)) return
    setApplicant((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicant, model }),
      })
      if (!res.ok) throw new Error("Scoring request failed")
      const data = (await res.json()) as ScoreResult
      setResult(data)
    } catch {
      setError("Could not score this applicant. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const utilizationPct = Math.round(applicant.creditUtilization * 100)

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Applicant details</CardTitle>
          <CardDescription>Tell us about the person applying for credit.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <SectionTitle>About them</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Age">
                <Input
                  type="number"
                  min={18}
                  max={100}
                  value={applicant.age}
                  onChange={(e) => setNumber("age", e.target.value)}
                />
              </Field>
              <Field label="Years at current job">
                <Input
                  type="number"
                  min={0}
                  max={80}
                  value={applicant.employmentYears}
                  onChange={(e) => setNumber("employmentYears", e.target.value)}
                />
              </Field>
              <Field label="Housing" className="col-span-2">
                <Select
                  value={applicant.homeOwnership}
                  onValueChange={(v) =>
                    setField("homeOwnership", v as HomeOwnership)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rent">Renting</SelectItem>
                    <SelectItem value="mortgage">Paying a home loan</SelectItem>
                    <SelectItem value="own">Owns home</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <SectionTitle>Money</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Yearly income (₹)"
                hint={`≈ ${formatINRCompact(applicant.annualIncome)}`}
              >
                <Input
                  type="number"
                  min={0}
                  step={10000}
                  value={applicant.annualIncome}
                  onChange={(e) => setNumber("annualIncome", e.target.value)}
                />
              </Field>
              <Field
                label="Monthly debt payments (₹)"
                hint={`≈ ${formatINRCompact(applicant.monthlyDebt)} a month`}
              >
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  value={applicant.monthlyDebt}
                  onChange={(e) => setNumber("monthlyDebt", e.target.value)}
                />
              </Field>
              <Field label="Open credit accounts">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={applicant.openAccounts}
                  onChange={(e) => setNumber("openAccounts", e.target.value)}
                />
              </Field>
              <Field label="Credit card usage">
                <div className="flex h-9 items-center rounded-md border border-input px-3 text-sm tabular-nums text-muted-foreground">
                  {utilizationPct}%
                </div>
              </Field>
              <div className="col-span-2 -mt-1">
                <Slider
                  value={[utilizationPct]}
                  onValueChange={([v]) => setField("creditUtilization", v / 100)}
                  min={0}
                  max={100}
                  step={1}
                />
              </div>
            </div>

            <SectionTitle>Repayment history</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Late payments (last 2 years)">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={applicant.latePayments}
                  onChange={(e) => setNumber("latePayments", e.target.value)}
                />
              </Field>
              <Field label="Missed or defaulted loans">
                <Input
                  type="number"
                  min={0}
                  max={50}
                  value={applicant.delinquencies}
                  onChange={(e) => setNumber("delinquencies", e.target.value)}
                />
              </Field>
            </div>

            <SectionTitle>Loan</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Amount wanted (₹)"
                hint={`≈ ${formatINRCompact(applicant.loanAmount)}`}
              >
                <Input
                  type="number"
                  min={0}
                  step={10000}
                  value={applicant.loanAmount}
                  onChange={(e) => setNumber("loanAmount", e.target.value)}
                />
              </Field>
              <Field label="Pay back over">
                <Select
                  value={String(applicant.loanTermMonths)}
                  onValueChange={(v) => setField("loanTermMonths", Number(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[12, 24, 36, 48, 60].map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {m} months
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <SectionTitle>Model</SectionTitle>
            <div className="grid grid-cols-3 gap-2">
              {MODELS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setModel(m.key)}
                  className={cn(
                    "rounded-lg border p-2.5 text-left transition-colors",
                    model === m.key
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border hover:bg-muted/60",
                  )}
                >
                  <div className="text-xs font-medium leading-tight">
                    {m.name}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-tight text-muted-foreground">
                    {m.short}
                  </div>
                </button>
              ))}
            </div>

            {error ? (
              <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                {error}
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Checking…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  Check credit score
                </>
              )}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground/70">
              Sample data · {formatINR(applicant.annualIncome)} yearly income
            </p>
          </form>
        </CardContent>
      </Card>

      <div className="lg:sticky lg:top-6">
        {result ? <ResultPanel result={result} /> : <EmptyResult />}
      </div>
    </div>
  )
}
