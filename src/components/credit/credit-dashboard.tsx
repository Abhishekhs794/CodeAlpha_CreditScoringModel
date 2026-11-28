"use client"

import { useCallback, useEffect, useState } from "react"
import {
  Activity,
  Database,
  Landmark,
  Loader2,
  RefreshCw,
  ShieldCheck,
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
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ModelSummary } from "@/lib/credit/types"
import { DatasetPanel } from "./dataset-panel"
import { PerformancePanel } from "./performance-panel"
import { ScoringPanel } from "./scoring-panel"

export function CreditDashboard() {
  const [summary, setSummary] = useState<ModelSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/model")
      if (!res.ok) throw new Error("Failed to load model")
      const data = (await res.json()) as ModelSummary
      setSummary(data)
    } catch {
      setError("The model could not be loaded. Please retry.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <Landmark className="size-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight">CreditLens</p>
              <p className="text-[11px] text-muted-foreground">
                Simple credit checks
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            {summary ? (
              <Badge variant="outline" className="text-[11px]">
                {summary.dataset.total.toLocaleString()} past applicants
              </Badge>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Will they repay?
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Enter a few financial details to get a credit score, the chance of
              default, and the reasons behind the call.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            disabled={loading}
            className="w-fit"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Refresh
          </Button>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : summary ? (
          <Tabs defaultValue="score">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="score" className="gap-1.5">
                <ShieldCheck className="size-4" />
                Check applicant
              </TabsTrigger>
              <TabsTrigger value="performance" className="gap-1.5">
                <Activity className="size-4" />
                How accurate
              </TabsTrigger>
              <TabsTrigger value="dataset" className="gap-1.5">
                <Database className="size-4" />
                The data
              </TabsTrigger>
            </TabsList>
            <TabsContent value="score" className="mt-6">
              <ScoringPanel />
            </TabsContent>
            <TabsContent value="performance" className="mt-6">
              <PerformancePanel summary={summary} />
            </TabsContent>
            <TabsContent value="dataset" className="mt-6">
              <DatasetPanel summary={summary} />
            </TabsContent>
          </Tabs>
        ) : null}
      </main>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-2 h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-16">
          <Skeleton className="size-40 rounded-full" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground lg:col-span-2">
        <Loader2 className="size-4 animate-spin" />
        Getting things ready…
      </div>
    </div>
  )
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Couldn’t load</CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={onRetry} variant="outline">
          <RefreshCw className="size-4" />
          Try again
        </Button>
      </CardContent>
    </Card>
  )
}
