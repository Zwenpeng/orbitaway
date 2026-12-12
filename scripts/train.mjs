import { samples } from '../models/examples.mjs'
import { features, vector, logits } from '../src/router.js'

// Multinomial logistic regression with deterministic SGD, no runtime dependency.
export function train() {
  const freq = new Map()
  const rows = samples.flatMap((arr, c) => arr.map((text) => ({ text, c })))
  for (const { text } of rows) {
    for (const k of features(text).keys()) freq.set(k, (freq.get(k) || 0) + 1)
  }
  const dict = Object.fromEntries(
    [...freq].map(([k, count], i) => [k, [i, +Math.log(1 + rows.length / (3 + count)).toFixed(3)]]),
  )
  const weights = Array.from(freq, () => Array(samples.length).fill(0))
  const data = rows.map(({ text, c }) => [vector(text, dict), c])
  let seed = 403
  for (let pass = 0; pass < 24; pass++) {
    for (let i = data.length - 1; i > 0; i--) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const k = seed % (i + 1)
      ;[data[i], data[k]] = [data[k], data[i]]
    }
    const rate = 0.7 / (1 + pass / 14)
    for (const [x, target] of data) {
      const prob = logits(x, weights).map(Math.exp)
      const sum = prob.reduce((a, b) => a + b)
      for (const [f, val] of x) {
        for (let c = 0; c < prob.length; c++) {
          weights[f][c] += rate * val * (Number(c === target) - prob[c] / sum)
        }
      }
    }
  }
  return { dict, weights: weights.map((row) => row.map((w) => +w.toFixed(3))), rows: rows.length }
}
