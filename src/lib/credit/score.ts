import { linearContributions, predictForest, predictLinear, predictTree } from "./models"
import {
  engineerFeatures,
  FEATURES,
  type ApplicantInput,
  type Decision,
  type FeatureContribution,
  type ModelBundle,
  type ModelKey,
  type ScoreResult,
} from "./types"

export function scoreApplicant(
  input: ApplicantInput,
  modelKey: ModelKey,
  bundle: ModelBundle,
): ScoreResult {
  const x = engineerFeatures(input)

  const perModel: Record<ModelKey, number> = {
    logistic: predictLinear(bundle.logistic, x),
    tree: predictTree(bundle.tree, x),
    forest: predictForest(bundle.forest, x),
  }

  const probability = perModel[modelKey]

  const contributions: FeatureContribution[] = linearContributions(
    bundle.logistic,
    x,
  ).map((contribution, j) => ({
    key: FEATURES[j].key,
    label: FEATURES[j].label,
    contribution,
    value: x[j],
  }))

  const sorted = [...contributions].sort((a, b) => b.contribution - a.contribution)
  const drivers = sorted.filter((c) => c.contribution > 0).slice(0, 4)
  const protective = sorted
    .filter((c) => c.contribution < 0)
    .sort((a, b) => a.contribution - b.contribution)
    .slice(0, 4)

  const creditScore = Math.round(300 + (1 - probability) * 600)

  const decision: Decision =
    probability <= 0.25 ? "approve" : probability <= 0.5 ? "review" : "decline"

  const riskBand =
    probability < 0.15
      ? "Very low risk"
      : probability < 0.3
        ? "Low risk"
        : probability < 0.5
          ? "Moderate risk"
          : probability < 0.7
            ? "Elevated risk"
            : "High risk"

  return {
    modelUsed: modelKey,
    probability,
    creditScore,
    decision,
    riskBand,
    perModel,
    drivers,
    protective,
  }
}
