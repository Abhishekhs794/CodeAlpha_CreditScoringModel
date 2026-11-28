import { getModelBundle } from "@/lib/credit/train"
import type { ModelSummary } from "@/lib/credit/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const bundle = getModelBundle()
  const summary: ModelSummary = {
    models: bundle.models,
    features: bundle.features,
    dataset: bundle.dataset,
  }
  return Response.json(summary)
}
