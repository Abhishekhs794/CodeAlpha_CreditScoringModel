"use client"

export function ScoreGauge({ score, color }: { score: number; color: string }) {
  const min = 300
  const max = 900
  const pct = Math.min(1, Math.max(0, (score - min) / (max - min)))
  const radius = 78
  const circumference = 2 * Math.PI * radius

  return (
    <div className="relative h-48 w-48">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          strokeWidth="14"
          className="stroke-muted"
        />
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          stroke={color}
          strokeDasharray={`${circumference * pct} ${circumference}`}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tabular-nums tracking-tight">
          {score}
        </span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
          Credit score
        </span>
        <span className="text-[10px] text-muted-foreground/70">300 – 900 · CIBIL</span>
      </div>
    </div>
  )
}
