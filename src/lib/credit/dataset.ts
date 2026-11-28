import {
  engineerFeatures,
  type ApplicantInput,
  type DatasetRow,
  type HomeOwnership,
} from "./types"

export type Rng = () => number

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gaussian(rng: Rng): number {
  let u = 0
  let v = 0
  while (u === 0) u = rng()
  while (v === 0) v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

function pick<T>(rng: Rng, values: T[], weights: number[]): T {
  const total = weights.reduce((s, w) => s + w, 0)
  let r = rng() * total
  for (let i = 0; i < values.length; i++) {
    r -= weights[i]
    if (r <= 0) return values[i]
  }
  return values[values.length - 1]
}

function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z))
  const e = Math.exp(z)
  return e / (1 + e)
}

function homeOwnershipFor(rng: Rng, income: number): HomeOwnership {
  const r = rng()
  if (income > 1500000) return r < 0.24 ? "rent" : r < 0.7 ? "mortgage" : "own"
  if (income > 800000) return r < 0.42 ? "rent" : r < 0.84 ? "mortgage" : "own"
  return r < 0.64 ? "rent" : r < 0.94 ? "mortgage" : "own"
}

function makeApplicant(rng: Rng): { input: ApplicantInput; label: number } {
  const age = Math.round(clamp(gaussian(rng) * 12 + 42, 21, 75))
  const maxTenure = Math.max(0, age - 18)
  const employmentYears = Math.round(
    clamp(gaussian(rng) * 4 + maxTenure * 0.42, 0, maxTenure),
  )
  const annualIncome = Math.round(
    clamp(Math.exp(gaussian(rng) * 0.55 + 12.75), 150000, 10000000),
  )
  const monthlyIncome = annualIncome / 12
  const debtRatio = clamp(gaussian(rng) * 0.13 + 0.22, 0.02, 0.85)
  const monthlyDebt = Math.round(monthlyIncome * debtRatio)
  const creditUtilization = clamp(gaussian(rng) * 0.24 + 0.42, 0.01, 0.99)
  const latePayments = Math.round(
    clamp(
      gaussian(rng) * 2.2 + 1.2 + creditUtilization * 4 + debtRatio * 6,
      0,
      18,
    ),
  )
  const delinquencies = Math.round(
    clamp(gaussian(rng) * 0.7 + latePayments * 0.15, 0, 6),
  )
  const openAccounts = Math.round(clamp(gaussian(rng) * 3 + 5, 0, 18))
  const homeOwnership = homeOwnershipFor(rng, annualIncome)
  const loanAmount = Math.round(
    clamp(
      gaussian(rng) * annualIncome * 0.12 + annualIncome * 0.25,
      25000,
      2500000,
    ),
  )
  const loanTermMonths = pick(rng, [12, 24, 36, 48, 60], [0.15, 0.25, 0.3, 0.2, 0.1])

  const input: ApplicantInput = {
    age,
    annualIncome,
    employmentYears,
    monthlyDebt,
    creditUtilization,
    latePayments,
    delinquencies,
    openAccounts,
    homeOwnership,
    loanAmount,
    loanTermMonths,
  }

  const f = engineerFeatures(input)
  const [dti, lti, util, lateRate, delinq, tenure, logIncome, , termYears, ageF, rent, own] =
    f

  const z =
    -4.35 +
    2.6 * dti +
    1.5 * lti +
    1.85 * util +
    3.4 * lateRate +
    0.5 * delinq +
    0.4 * termYears -
    0.012 * (ageF - 40) +
    0.85 * rent -
    0.3 * own -
    0.35 * (logIncome - Math.log(300000)) -
    0.055 * tenure +
    gaussian(rng) * 0.85

  const p = sigmoid(z)
  const label = rng() < p ? 1 : 0

  return { input, label }
}

export function generateDataset(size = 2400, seed = 42): DatasetRow[] {
  const rng = mulberry32(seed)
  const rows: DatasetRow[] = []
  for (let i = 0; i < size; i++) {
    const { input, label } = makeApplicant(rng)
    rows.push({ input, label, features: engineerFeatures(input) })
  }
  return rows
}
