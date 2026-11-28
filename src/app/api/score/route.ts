import { z } from "zod"
import { scoreApplicant } from "@/lib/credit/score"
import { getModelBundle } from "@/lib/credit/train"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const applicantSchema = z.object({
  age: z.number().min(18).max(100),
  annualIncome: z.number().min(0).max(1_000_000_000),
  employmentYears: z.number().min(0).max(80),
  monthlyDebt: z.number().min(0).max(100_000_000),
  creditUtilization: z.number().min(0).max(1),
  latePayments: z.number().min(0).max(100),
  delinquencies: z.number().min(0).max(50),
  openAccounts: z.number().min(0).max(100),
  homeOwnership: z.enum(["rent", "mortgage", "own"]),
  loanAmount: z.number().min(0).max(1_000_000_000),
  loanTermMonths: z.number().min(1).max(600),
})

const requestSchema = z.object({
  applicant: applicantSchema,
  model: z.enum(["logistic", "tree", "forest"]),
})

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = requestSchema.safeParse(body)

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid applicant data", issues: parsed.error.issues },
      { status: 400 },
    )
  }

  const bundle = getModelBundle()
  const result = scoreApplicant(
    parsed.data.applicant,
    parsed.data.model,
    bundle,
  )
  return Response.json(result)
}
