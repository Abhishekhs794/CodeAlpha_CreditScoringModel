import { generateDataset, mulberry32 } from "./dataset"
import {
  bestThreshold,
  computeMetrics,
  predictForest,
  predictLinear,
  predictTree,
  trainDecisionTree,
  trainLogisticRegression,
  trainRandomForest,
} from "./models"
import {
  FEATURES,
  type DatasetRow,
  type ModelBundle,
  type ModelKey,
  type ModelReport,
} from "./types"

function normalizeAbs(values: number[]): number[] {
  const total = values.reduce((s, v) => s + Math.abs(v), 0)
  if (total <= 0) return values.map(() => 0)
  return values.map((v) => Math.abs(v) / total)
}

function summarize(rows: DatasetRow[], trainSize: number, testSize: number) {
  const total = rows.length
  const defaults = rows.reduce((s, r) => s + r.label, 0)
  const avgIncome = rows.reduce((s, r) => s + r.input.annualIncome, 0) / total
  const avgDebtToIncome = rows.reduce((s, r) => s + r.features[0], 0) / total
  const avgUtilization = rows.reduce((s, r) => s + r.features[2], 0) / total
  return {
    total,
    train: trainSize,
    test: testSize,
    defaults,
    nonDefaults: total - defaults,
    defaultRate: defaults / total,
    avgIncome,
    avgDebtToIncome,
    avgUtilization,
    preview: [
      ...rows.filter((r) => r.label === 1).slice(0, 4),
      ...rows.filter((r) => r.label === 0).slice(0, 4),
    ].map((r) => ({ input: r.input, label: r.label })),
  }
}

function trainAll(): ModelBundle {
  const rows = generateDataset(2400, 42)
  const rng = mulberry32(2024)
  const shuffled = [...rows]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  const split = Math.floor(shuffled.length * 0.7)
  const train = shuffled.slice(0, split)
  const test = shuffled.slice(split)

  const Xtr = train.map((r) => r.features)
  const ytr = train.map((r) => r.label)
  const Xte = test.map((r) => r.features)
  const yte = test.map((r) => r.label)

  const logistic = trainLogisticRegression(Xtr, ytr)
  const { root: tree, importances: treeImportances } = trainDecisionTree(Xtr, ytr, {
    maxDepth: 8,
    minSamplesLeaf: 12,
    thresholdsPerFeature: 24,
  })
  const forest = trainRandomForest(Xtr, ytr, {
    nTrees: 22,
    maxDepth: 8,
    minSamplesLeaf: 10,
    thresholdsPerFeature: 20,
    seed: 7,
  })

  const predict = {
    logistic: (x: number[]) => predictLinear(logistic, x),
    tree: (x: number[]) => predictTree(tree, x),
    forest: (x: number[]) => predictForest(forest, x),
  }

  const trainProbs = {
    logistic: Xtr.map(predict.logistic),
    tree: Xtr.map(predict.tree),
    forest: Xtr.map(predict.forest),
  }
  const testProbs = {
    logistic: Xte.map(predict.logistic),
    tree: Xte.map(predict.tree),
    forest: Xte.map(predict.forest),
  }
  const thresholds = {
    logistic: bestThreshold(trainProbs.logistic, ytr),
    tree: bestThreshold(trainProbs.tree, ytr),
    forest: bestThreshold(trainProbs.forest, ytr),
  }

  const models: Record<ModelKey, ModelReport> = {
    logistic: {
      key: "logistic",
      name: "Logistic Regression",
      description: "L2-regularized linear model with standardized features.",
      metrics: computeMetrics(testProbs.logistic, yte, thresholds.logistic),
      importances: normalizeAbs(logistic.weights),
    },
    tree: {
      key: "tree",
      name: "Decision Tree",
      description: "CART tree using Gini impurity, depth-limited to 6.",
      metrics: computeMetrics(testProbs.tree, yte, thresholds.tree),
      importances: treeImportances,
    },
    forest: {
      key: "forest",
      name: "Random Forest",
      description: "20 bootstrapped trees with random feature subsets.",
      metrics: computeMetrics(testProbs.forest, yte, thresholds.forest),
      importances: forest.importances,
    },
  }

  return {
    models,
    logistic,
    tree,
    forest,
    features: FEATURES,
    dataset: summarize(rows, train.length, test.length),
  }
}

let cached: ModelBundle | null = null

export function getModelBundle(): ModelBundle {
  if (!cached) cached = trainAll()
  return cached
}
