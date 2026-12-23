// Checks the browser classifier against the probabilities Python (XGBoost) gave for the same strokes.
import { readFileSync } from "node:fs"
import { loadStrokes } from "../src/stroke-model.js"
const at = (p) => new URL(p, import.meta.url)
const get = async (u) => { const b = readFileSync(at(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }
const { strokes, classes, classify } = await loadStrokes("../src/data/", get)
const expected = JSON.parse(readFileSync(at("strokes.expected.json")))
let worst = 0, right = 0, flips = 0
strokes.forEach((s, i) => {
  const p = classify(s), best = p.indexOf(Math.max(...p))
  p.forEach((v, k) => (worst = Math.max(worst, Math.abs(v - expected[i][k]))))
  if (best !== expected[i].indexOf(Math.max(...expected[i]))) flips++
  if (classes[best] === s.label) right++
})
console.log(`${strokes.length} strokes, ${right} right, ${flips} answers differ from Python, largest probability gap ${worst.toFixed(5)}`)
if (flips || worst > 0.02 || right !== 32) process.exit(1)
