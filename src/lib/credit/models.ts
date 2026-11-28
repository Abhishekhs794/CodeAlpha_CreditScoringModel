import {
  type ConfusionMatrix,
  type ForestModel,
  type LinearModel,
  type ModelMetrics,
  type RocPoint,
  type TreeNode,
} from "./types"
import { mulberry32, type Rng } from "./dataset"

function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z))
  const e = Math.exp(z)
  return e / (1 + e)
}

function dot(a: number[], b: number[]): number {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

export function trainLogisticRegression(
  X: number[][],
  y: number[],
  opts: { epochs?: number; lr?: number; l2?: number } = {},
): LinearModel {
  const epochs = opts.epochs ?? 600
  const lr = opts.lr ?? 0.35
  const l2 = opts.l2 ?? 0.001
  const n = X.length
  const d = X[0].length

  const mean = new Array(d).fill(0)
  const std = new Array(d).fill(0)
  for (const row of X) for (let j = 0; j < d; j++) mean[j] += row[j]
  for (let j = 0; j < d; j++) mean[j] /= n
  for (const row of X) for (let j = 0; j < d; j++) std[j] += (row[j] - mean[j]) ** 2
  for (let j = 0; j < d; j++) std[j] = Math.sqrt(std[j] / n) || 1

  const weights = new Array(d).fill(0)
  let intercept = 0

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array(d).fill(0)
    let gradB = 0
    for (let i = 0; i < n; i++) {
      let z = intercept
      for (let j = 0; j < d; j++) {
        z += weights[j] * ((X[i][j] - mean[j]) / std[j])
      }
      const err = sigmoid(z) - y[i]
      for (let j = 0; j < d; j++) {
        gradW[j] += err * ((X[i][j] - mean[j]) / std[j])
      }
      gradB += err
    }
    for (let j = 0; j < d; j++) {
      weights[j] -= lr * (gradW[j] / n + l2 * weights[j])
    }
    intercept -= lr * (gradB / n)
  }

  return { weights, intercept, mean, std }
}

export function predictLinear(model: LinearModel, x: number[]): number {
  let z = model.intercept
  for (let j = 0; j < model.weights.length; j++) {
    z += model.weights[j] * ((x[j] - model.mean[j]) / model.std[j])
  }
  return sigmoid(z)
}

export function linearContributions(model: LinearModel, x: number[]): number[] {
  return model.weights.map(
    (w, j) => w * ((x[j] - model.mean[j]) / model.std[j]),
  )
}

function gini(pos: number, n: number): number {
  if (n === 0) return 0
  const p = pos / n
  return 1 - p * p - (1 - p) * (1 - p)
}

function candidateThresholds(values: number[], k: number): number[] {
  const sorted = [...values].sort((a, b) => a - b)
  const m = sorted.length
  if (m < 2) return []
  const out: number[] = []
  if (m <= k) {
    for (let i = 1; i < m; i++) {
      if (sorted[i] !== sorted[i - 1]) out.push((sorted[i] + sorted[i - 1]) / 2)
    }
    return out
  }
  for (let i = 1; i <= k; i++) {
    const idx = Math.floor((i * (m - 1)) / (k + 1))
    const lo = sorted[idx]
    const hi = sorted[idx + 1]
    if (hi !== lo) out.push((lo + hi) / 2)
  }
  return out
}

function sampleFeatures(d: number, k: number, rng: Rng): number[] {
  if (k >= d) return Array.from({ length: d }, (_, i) => i)
  const arr = Array.from({ length: d }, (_, i) => i)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr.slice(0, k).sort((a, b) => a - b)
}

export interface TreeOptions {
  maxDepth?: number
  minSamplesLeaf?: number
  minSamplesSplit?: number
  thresholdsPerFeature?: number
  maxFeatures?: number
}

interface TreeContext {
  X: number[][]
  y: number[]
  opts: Required<Omit<TreeOptions, "maxFeatures">> & { maxFeatures?: number }
  importances: number[]
  rng: Rng
}

function buildTree(indices: number[], depth: number, ctx: TreeContext): TreeNode {
  const { X, y, opts, importances, rng } = ctx
  const n = indices.length
  let pos = 0
  for (const i of indices) pos += y[i]
  const prob = n === 0 ? 0 : pos / n

  if (
    depth >= opts.maxDepth ||
    n < opts.minSamplesSplit ||
    pos === 0 ||
    pos === n
  ) {
    return { kind: "leaf", prob, n }
  }

  const d = X[0].length
  const featureIdx =
    opts.maxFeatures !== undefined
      ? sampleFeatures(d, opts.maxFeatures, rng)
      : Array.from({ length: d }, (_, i) => i)

  const parentImp = gini(pos, n)
  let bestGain = 0
  let bestFeature = -1
  let bestThreshold = 0

  for (const feature of featureIdx) {
    const values = indices.map((i) => X[i][feature])
    const thresholds = candidateThresholds(values, opts.thresholdsPerFeature)
    for (const threshold of thresholds) {
      let leftPos = 0
      let leftN = 0
      for (const i of indices) {
        if (X[i][feature] <= threshold) {
          leftN++
          leftPos += y[i]
        }
      }
      const rightN = n - leftN
      if (leftN < opts.minSamplesLeaf || rightN < opts.minSamplesLeaf) continue
      const rightPos = pos - leftPos
      const gain =
        parentImp -
        (leftN / n) * gini(leftPos, leftN) -
        (rightN / n) * gini(rightPos, rightN)
      if (gain > bestGain + 1e-12) {
        bestGain = gain
        bestFeature = feature
        bestThreshold = threshold
      }
    }
  }

  if (bestFeature < 0) return { kind: "leaf", prob, n }

  importances[bestFeature] += bestGain * n

  const left: number[] = []
  const right: number[] = []
  for (const i of indices) {
    if (X[i][bestFeature] <= bestThreshold) left.push(i)
    else right.push(i)
  }

  return {
    kind: "split",
    feature: bestFeature,
    threshold: bestThreshold,
    left: buildTree(left, depth + 1, ctx),
    right: buildTree(right, depth + 1, ctx),
    prob,
    n,
  }
}

function resolveTreeOptions(opts: TreeOptions) {
  return {
    maxDepth: opts.maxDepth ?? 6,
    minSamplesLeaf: opts.minSamplesLeaf ?? 20,
    minSamplesSplit: opts.minSamplesSplit ?? 40,
    thresholdsPerFeature: opts.thresholdsPerFeature ?? 16,
    maxFeatures: opts.maxFeatures,
  }
}

function normalizeImportances(raw: number[]): number[] {
  const total = raw.reduce((s, v) => s + v, 0)
  if (total <= 0) return raw.map(() => 0)
  return raw.map((v) => v / total)
}

export function trainDecisionTree(
  X: number[][],
  y: number[],
  opts: TreeOptions = {},
): { root: TreeNode; importances: number[] } {
  const importances = new Array(X[0].length).fill(0)
  const ctx: TreeContext = {
    X,
    y,
    opts: resolveTreeOptions(opts),
    importances,
    rng: mulberry32(99),
  }
  const indices = Array.from({ length: X.length }, (_, i) => i)
  const root = buildTree(indices, 0, ctx)
  return { root, importances: normalizeImportances(importances) }
}

export function trainRandomForest(
  X: number[][],
  y: number[],
  opts: TreeOptions & { nTrees?: number; seed?: number } = {},
): ForestModel {
  const nTrees = opts.nTrees ?? 20
  const rng = mulberry32(opts.seed ?? 7)
  const d = X[0].length
  const n = X.length
  const trees: TreeNode[] = []
  const rawImportances = new Array(d).fill(0)
  const maxFeatures = opts.maxFeatures ?? Math.max(1, Math.round(Math.sqrt(d)))

  for (let t = 0; t < nTrees; t++) {
    const importances = new Array(d).fill(0)
    const indices = Array.from({ length: n }, () => Math.floor(rng() * n))
    const ctx: TreeContext = {
      X,
      y,
      opts: resolveTreeOptions({ ...opts, maxFeatures }),
      importances,
      rng,
    }
    trees.push(buildTree(indices, 0, ctx))
    for (let j = 0; j < d; j++) rawImportances[j] += importances[j]
  }

  return { trees, importances: normalizeImportances(rawImportances) }
}

export function predictTree(node: TreeNode, x: number[]): number {
  let current = node
  while (current.kind === "split") {
    current = x[current.feature] <= current.threshold ? current.left : current.right
  }
  return current.prob
}

export function predictForest(forest: ForestModel, x: number[]): number {
  if (forest.trees.length === 0) return 0.5
  let sum = 0
  for (const tree of forest.trees) sum += predictTree(tree, x)
  return sum / forest.trees.length
}

export function confusionAt(
  probs: number[],
  labels: number[],
  threshold: number,
): ConfusionMatrix {
  let tp = 0
  let fp = 0
  let tn = 0
  let fn = 0
  for (let i = 0; i < probs.length; i++) {
    const pred = probs[i] >= threshold ? 1 : 0
    if (pred === 1 && labels[i] === 1) tp++
    else if (pred === 1 && labels[i] === 0) fp++
    else if (pred === 0 && labels[i] === 0) tn++
    else fn++
  }
  return { tp, fp, tn, fn }
}

export function rocCurve(probs: number[], labels: number[]): RocPoint[] {
  const positives = labels.reduce((s, l) => s + l, 0)
  const negatives = labels.length - positives
  const points: RocPoint[] = [{ fpr: 0, tpr: 0 }, { fpr: 1, tpr: 1 }]

  for (let i = 0; i <= 100; i++) {
    const threshold = 1 - i / 100
    const { tp, fp } = confusionAt(probs, labels, threshold)
    points.push({
      fpr: negatives > 0 ? fp / negatives : 0,
      tpr: positives > 0 ? tp / positives : 0,
    })
  }

  points.sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr)
  const deduped: RocPoint[] = []
  for (const p of points) {
    const last = deduped[deduped.length - 1]
    if (!last || last.fpr !== p.fpr || last.tpr !== p.tpr) deduped.push(p)
  }
  return deduped
}

function aucFromRoc(points: RocPoint[]): number {
  let auc = 0
  for (let i = 1; i < points.length; i++) {
    auc +=
      ((points[i].fpr - points[i - 1].fpr) *
        (points[i].tpr + points[i - 1].tpr)) /
      2
  }
  return auc
}

export function bestThreshold(probs: number[], labels: number[]): number {
  let best = 0.5
  let bestF1 = -1
  for (let i = 5; i <= 95; i++) {
    const threshold = i / 100
    const { tp, fp, fn } = confusionAt(probs, labels, threshold)
    const precision = tp + fp === 0 ? 0 : tp / (tp + fp)
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn)
    const f1 =
      precision + recall === 0
        ? 0
        : (2 * precision * recall) / (precision + recall)
    if (f1 > bestF1) {
      bestF1 = f1
      best = threshold
    }
  }
  return best
}

export function computeMetrics(
  probs: number[],
  labels: number[],
  threshold = 0.5,
): ModelMetrics {
  const confusion = confusionAt(probs, labels, threshold)
  const { tp, fp, tn, fn } = confusion
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp)
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn)
  const f1 =
    precision + recall === 0
      ? 0
      : (2 * precision * recall) / (precision + recall)
  const accuracy = labels.length === 0 ? 0 : (tp + tn) / labels.length
  const roc = rocCurve(probs, labels)
  const rocAuc = aucFromRoc(roc)

  return { accuracy, precision, recall, f1, rocAuc, confusion, roc, threshold }
}
