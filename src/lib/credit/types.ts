export type HomeOwnership = "rent" | "mortgage" | "own"

export interface ApplicantInput {
  age: number
  annualIncome: number
  employmentYears: number
  monthlyDebt: number
  creditUtilization: number
  latePayments: number
  delinquencies: number
  openAccounts: number
  homeOwnership: HomeOwnership
  loanAmount: number
  loanTermMonths: number
}

export type ModelKey = "logistic" | "tree" | "forest"

export interface FeatureDef {
  key: string
  label: string
  short: string
}

export const FEATURES: FeatureDef[] = [
  { key: "debtToIncome", label: "Debt-to-income ratio", short: "DTI" },
  { key: "loanToIncome", label: "Loan-to-income ratio", short: "LTI" },
  { key: "creditUtilization", label: "Credit utilization", short: "Utilization" },
  { key: "latePaymentRate", label: "Late payment rate", short: "Late rate" },
  { key: "delinquencies", label: "Delinquencies", short: "Delinquencies" },
  { key: "employmentYears", label: "Employment tenure", short: "Tenure" },
  { key: "logIncome", label: "Income level", short: "Income" },
  { key: "openAccounts", label: "Open accounts", short: "Accounts" },
  { key: "loanTermYears", label: "Loan term", short: "Term" },
  { key: "age", label: "Age", short: "Age" },
  { key: "homeRent", label: "Rents home", short: "Rent" },
  { key: "homeOwn", label: "Owns home", short: "Own" },
]

export const FEATURE_COUNT = FEATURES.length

export function engineerFeatures(a: ApplicantInput): number[] {
  const monthlyIncome = Math.max(1, a.annualIncome / 12)
  const debtToIncome = a.monthlyDebt / monthlyIncome
  const loanToIncome = a.loanAmount / Math.max(1, a.annualIncome)
  const latePaymentRate = a.latePayments / 24
  const logIncome = Math.log(Math.max(1000, a.annualIncome))
  const homeRent = a.homeOwnership === "rent" ? 1 : 0
  const homeOwn = a.homeOwnership === "own" ? 1 : 0

  return [
    debtToIncome,
    loanToIncome,
    a.creditUtilization,
    latePaymentRate,
    a.delinquencies,
    a.employmentYears,
    logIncome,
    a.openAccounts,
    a.loanTermMonths / 12,
    a.age,
    homeRent,
    homeOwn,
  ]
}

export interface DatasetRow {
  features: number[]
  label: number
  input: ApplicantInput
}

export interface ConfusionMatrix {
  tp: number
  fp: number
  tn: number
  fn: number
}

export interface RocPoint {
  fpr: number
  tpr: number
}

export interface ModelMetrics {
  accuracy: number
  precision: number
  recall: number
  f1: number
  rocAuc: number
  confusion: ConfusionMatrix
  roc: RocPoint[]
  threshold: number
}

export interface ModelReport {
  key: ModelKey
  name: string
  description: string
  metrics: ModelMetrics
  importances: number[]
}

export interface LinearModel {
  weights: number[]
  intercept: number
  mean: number[]
  std: number[]
}

export type TreeNode =
  | { kind: "leaf"; prob: number; n: number }
  | {
      kind: "split"
      feature: number
      threshold: number
      left: TreeNode
      right: TreeNode
      prob: number
      n: number
    }

export interface ForestModel {
  trees: TreeNode[]
  importances: number[]
}

export interface DatasetSummary {
  total: number
  train: number
  test: number
  defaults: number
  nonDefaults: number
  defaultRate: number
  avgIncome: number
  avgDebtToIncome: number
  avgUtilization: number
  preview: { input: ApplicantInput; label: number }[]
}

export interface ModelBundle {
  models: Record<ModelKey, ModelReport>
  logistic: LinearModel
  tree: TreeNode
  forest: ForestModel
  features: FeatureDef[]
  dataset: DatasetSummary
}

export type ModelSummary = Pick<ModelBundle, "models" | "features" | "dataset">

export interface FeatureContribution {
  key: string
  label: string
  contribution: number
  value: number
}

export type Decision = "approve" | "review" | "decline"

export interface ScoreResult {
  modelUsed: ModelKey
  probability: number
  creditScore: number
  decision: Decision
  riskBand: string
  perModel: Record<ModelKey, number>
  drivers: FeatureContribution[]
  protective: FeatureContribution[]
}
