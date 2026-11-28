"use client"

import {
  CreditCard,
  Database,
  Percent,
  TriangleAlert,
  Users,
  Wallet,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { formatINR, formatINRCompact } from "@/lib/credit/format"
import type { ModelSummary } from "@/lib/credit/types"

const HOME_LABEL: Record<string, string> = {
  rent: "Rent",
  mortgage: "Home loan",
  own: "Own",
}

const FEATURE_INFO: { key: string; formula: string }[] = [
  { key: "debtToIncome", formula: "Debt payments vs income" },
  { key: "loanToIncome", formula: "Loan size vs income" },
  { key: "creditUtilization", formula: "How much credit is used" },
  { key: "latePaymentRate", formula: "How often payments are late" },
  { key: "delinquencies", formula: "Missed or defaulted loans" },
  { key: "employmentYears", formula: "Time at current job" },
  { key: "logIncome", formula: "Income level" },
  { key: "openAccounts", formula: "Number of credit accounts" },
  { key: "loanTermYears", formula: "Repayment period" },
  { key: "age", formula: "Age" },
  { key: "homeRent", formula: "Rents their home" },
  { key: "homeOwn", formula: "Owns their home" },
]

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        <span className="text-[11px] font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? (
        <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export function DatasetPanel({ summary }: { summary: ModelSummary }) {
  const { dataset } = summary
  const goodShare = 1 - dataset.defaultRate

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={Database}
          label="Past applicants"
          value={dataset.total.toLocaleString()}
          hint={`${dataset.train.toLocaleString()} to learn · ${dataset.test.toLocaleString()} to test`}
        />
        <Stat
          icon={TriangleAlert}
          label="Defaults"
          value={`${(dataset.defaultRate * 100).toFixed(1)}%`}
          hint={`${dataset.defaults} defaulted · ${dataset.nonDefaults} repaid`}
        />
        <Stat
          icon={Wallet}
          label="Typical income"
          value={formatINRCompact(dataset.avgIncome)}
          hint={`${formatINR(dataset.avgIncome)} a year`}
        />
        <Stat
          icon={Percent}
          label="Typical debt load"
          value={`${(dataset.avgDebtToIncome * 100).toFixed(1)}%`}
          hint={`of monthly income · ${(dataset.avgUtilization * 100).toFixed(0)}% credit used`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Who’s in the data</CardTitle>
            <CardDescription>How many repaid versus defaulted.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex h-3 w-full overflow-hidden rounded-full">
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${goodShare * 100}%` }}
              />
              <div
                className="h-full bg-rose-500"
                style={{ width: `${dataset.defaultRate * 100}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Repaid
                </div>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {dataset.nonDefaults.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {(goodShare * 100).toFixed(1)}% of records
                </p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="size-2 rounded-full bg-rose-500" />
                  Defaulted
                </div>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {dataset.defaults.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {(dataset.defaultRate * 100).toFixed(1)}% of records
                </p>
              </div>
            </div>
            <div className="space-y-1.5 text-[11px] text-muted-foreground">
              <p className="flex items-center gap-1.5">
                <Users className="size-3.5" /> 70% used for training, 30% for testing
              </p>
              <p className="flex items-center gap-1.5">
                <CreditCard className="size-3.5" /> Based on income, debt,
                payments and loan details
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sample applicants</CardTitle>
            <CardDescription>A peek at the past applicants used.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">Age</TableHead>
                  <TableHead className="text-right">Income</TableHead>
                  <TableHead className="text-right">Debt/mo</TableHead>
                  <TableHead className="text-right">Util.</TableHead>
                  <TableHead className="text-right">Late</TableHead>
                  <TableHead>Home</TableHead>
                  <TableHead className="text-right">Loan</TableHead>
                  <TableHead>Outcome</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.preview.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-right tabular-nums">
                      {row.input.age}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatINR(row.input.annualIncome)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatINR(row.input.monthlyDebt)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {(row.input.creditUtilization * 100).toFixed(0)}%
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.input.latePayments}
                    </TableCell>
                    <TableCell className="text-xs">
                      {HOME_LABEL[row.input.homeOwnership]}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatINR(row.input.loanAmount)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          row.label === 1
                            ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                        )}
                      >
                        {row.label === 1 ? "Defaulted" : "Repaid"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What the model looks at</CardTitle>
          <CardDescription>
            The {summary.features.length} signals used to judge each applicant.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_INFO.map((info) => {
              const feature = summary.features.find((f) => f.key === info.key)
              return (
                <div key={info.key} className="space-y-0.5">
                  <p className="text-sm font-medium">{feature?.label}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {info.formula}
                  </p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
