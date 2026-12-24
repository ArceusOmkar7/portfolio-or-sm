// Cadence stroke classifier in the browser: 93 features from one 0.8 s sensor window, then 1000 small trees.
// The feature code is Cadence's recorder/src/ml/featuresLive.ts with the types removed; do not change the maths.
// The model is Cadence's recipe (ml/exp3.py, one seed) trained WITHOUT the four recording sets shown on the site,
// so every stroke in data/strokes.bin is one it has never seen. `node test/strokes.test.mjs` checks it against Python.
const FS = 200;
const PK = 96;
const CH = 8;
function sm(x, n = 10) {
  const len = x.length, left = n >> 1, right = n - 1 - left, out = new Float64Array(len);
  const at = (i) => x[Math.min(Math.max(i, 0), len - 1)];
  let acc = 0;
  for (let k = 0; k < n; k++) acc += at(k - left);
  out[0] = acc / n;
  for (let i = 1; i < len; i++) {
    acc += at(i + right) - at(i - 1 - left);
    out[i] = acc / n;
  }
  return out;
}
const maxOf = (a, from = 0, to = a.length) => {
  let m = -Infinity;
  for (let i = from; i < to; i++) if (a[i] > m) m = a[i];
  return m;
};
const minOf = (a, from = 0, to = a.length) => {
  let m = Infinity;
  for (let i = from; i < to; i++) if (a[i] < m) m = a[i];
  return m;
};
const meanOf = (a, from = 0, to = a.length) => {
  let s = 0;
  for (let i = from; i < to; i++) s += a[i];
  return s / (to - from);
};
const sumOf = (a, from, to) => {
  let s = 0;
  for (let i = from; i < to; i++) s += a[i];
  return s;
};
const stdOf = (a) => {
  const m = meanOf(a);
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - m) ** 2;
  return Math.sqrt(s / a.length);
};
function maxAbsDiff(x) {
  let m = 0;
  for (let i = 1; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - x[i - 1]));
  return m;
}
function minDiff(x, from) {
  let m = Infinity;
  for (let i = from + 1; i < x.length; i++) m = Math.min(m, x[i] - x[i - 1]);
  return m;
}
function lastBelow(x, to, lim) {
  let last = -1;
  for (let i = 0; i < to; i++) if (x[i] < lim) last = i;
  return last;
}
function featsLive(w, rows, postMs) {
  const n = Math.min(PK + 1 + Math.trunc(postMs * FS / 1e3), rows), p = PK;
  const col = (c) => {
    const o = new Float64Array(n);
    for (let i = 0; i < n; i++) o[i] = w[i * CH + c];
    return o;
  };
  const g = [col(0), col(1), col(2)], a = [col(3), col(4), col(5)];
  const gm = new Float64Array(n), am = new Float64Array(n), e0 = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    gm[i] = Math.hypot(g[0][i], g[1][i], g[2][i]);
    am[i] = Math.hypot(a[0][i], a[1][i], a[2][i]);
    e0[i] = Math.hypot(gm[i] / 500, am[i] / 2);
  }
  const en = sm(e0), pe = en[p];
  const gs = g.map((x) => sm(x, 6)), as = a.map((x) => sm(x, 6));
  const gsm = new Float64Array(n), asm = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    gsm[i] = Math.hypot(gs[0][i], gs[1][i], gs[2][i]);
    asm[i] = Math.hypot(as[0][i], as[1][i], as[2][i]);
  }
  const f = {};
  const sig = { gx: g[0], gy: g[1], gz: g[2], ax: a[0], ay: a[1], az: a[2], gmag: gm, amag: am };
  for (const [k, x] of Object.entries(sig)) {
    const xs = sm(x);
    f[`imu_${k}_min`] = minOf(xs);
    f[`imu_${k}_max`] = maxOf(xs);
    f[`imu_${k}_atpeak`] = xs[p];
    f[`imu_${k}_mean`] = meanOf(x);
    f[`imu_${k}_std`] = stdOf(x);
  }
  ["gx", "gy", "gz"].forEach((k, i) => {
    f[`imu_${k}_angle_pre`] = sumOf(g[i], 0, p) / FS;
    f[`imu_${k}_angle_post`] = sumOf(g[i], p, n) / FS;
  });
  ["ax", "ay", "az"].forEach((k, i) => {
    f[`imu_${k}_dv_pre`] = sumOf(a[i], 0, p) / FS;
    f[`imu_${k}_dv_post`] = sumOf(a[i], p, n) / FS;
  });
  f.imu_peak_energy = pe;
  f.imu_acc_over_gyro = maxOf(asm) / (maxOf(gsm) / 250 + 1e-6);
  let i0 = p, i1 = p;
  while (i0 > 0 && en[i0 - 1] >= 0.5 * pe) i0--;
  while (i1 < n - 1 && en[i1 + 1] >= 0.5 * pe) i1++;
  f.imu_width50_ms = (i1 - i0 + 1) * 1e3 / FS;
  const lo20 = lastBelow(en, p, 0.2 * pe);
  f.imu_rise_ms = (p - (lo20 >= 0 ? lo20 : 0)) * 1e3 / FS;
  f.imu_windup_ratio = maxOf(en, 0, Math.max(p - 30, 1)) / pe;
  const jerk = (axes) => Math.max(...axes.map((x) => maxAbsDiff(sm(x, 5)))) * FS;
  f.imu_jerk_max = jerk(a);
  f.imu_gyro_jerk_max = jerk(g);
  ["x", "y", "z"].forEach((k, i) => {
    f[`imu_gdir_${k}`] = gs[i][p] / (gsm[p] + 1e-6);
    f[`imu_adir_${k}`] = as[i][p] / (asm[p] + 1e-6);
  });
  const gmax = maxOf(gsm) + 1e-6, u = gs.map((x) => x.map((v) => v / gmax));
  ["x", "y", "z"].forEach((k, i) => {
    f[`nrm_g${k}_peak`] = u[i][p];
    f[`nrm_g${k}_pre`] = meanOf(u[i], Math.max(p - 40, 0), p);
  });
  f.nrm_gy_back_min = minOf(u[1], 0, p - 10);
  f.nrm_gy_back_max = maxOf(u[1], 0, p - 10);
  const low = lastBelow(gsm, p, 0.2 * gmax);
  f.nrm_swing_ms = (p - (low >= 0 ? low : 0)) * 1e3 / FS;
  f.nrm_jerk = maxAbsDiff(sm(am, 5)) * FS / (maxOf(asm) + 1e-6);
  const m = n - p;
  if (m > 3) {
    const q = Math.min(m - 1, 40);
    ["x", "y", "z"].forEach((k, i) => {
      f[`nrm_g${k}_post`] = meanOf(u[i], p, p + q + 1);
    });
    f.nrm_a_decel = minDiff(asm, p) * FS / (maxOf(asm) + 1e-6);
  } else {
    for (const k of "xyz") f[`nrm_g${k}_post`] = 0;
    f.nrm_a_decel = 0;
  }
  ["roll", "pitch"].forEach((k, i) => {
    const xs = sm(col(6 + i)), start = meanOf(xs, 0, 20), end = meanOf(xs, n - 10, n);
    f[`pose_${k}_start`] = start;
    f[`pose_${k}_peak`] = xs[p];
    f[`pose_${k}_end`] = end;
    f[`pose_${k}_delta`] = end - start;
    f[`pose_${k}_min`] = minOf(xs);
    f[`pose_${k}_max`] = maxOf(xs);
    f[`rel_d${k}_peak`] = xs[p] - start;
  });
  return f;
}
export {
  CH,
  FS,
  PK,
  featsLive,
  sm
};

export const POST_MS = 160

/** Loads the recorded strokes and the model. Channels: gx gy gz (deg/s), ax ay az (g), roll pitch (deg), curl x5 (0..1). */
export async function loadStrokes(base = new URL("./data/", import.meta.url).href, get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.arrayBuffer() })) {
  const [metaBuf, strokeBuf, modelBuf] = await Promise.all(["strokes.json", "strokes.bin", "stroke-model.bin"].map((f) => get(base + f)))
  const meta = JSON.parse(new TextDecoder().decode(metaBuf))
  const raw = new Int16Array(strokeBuf)
  const { n, samples, channels, scale, trees, base: margin0 } = meta
  const T = new Float32Array(modelBuf, 0, trees * 7)
  const V = new Float32Array(modelBuf, trees * 28, trees * 8)
  const F = new Uint8Array(modelBuf, trees * 60, trees * 7)
  const strokes = Array.from({ length: n }, (_, i) => ({
    id: i,
    label: meta.classes[meta.labels[i]],
    ch: Array.from({ length: channels }, (_, c) => Float32Array.from(raw.subarray((i * channels + c) * samples, (i * channels + c + 1) * samples), (v) => (v / 32767) * scale[c])),
  }))
  function classify(stroke) {
    const w = new Float32Array(samples * CH)
    for (let s = 0; s < samples; s++) for (let c = 0; c < CH; c++) w[s * CH + c] = stroke.ch[c][s]
    const f = featsLive(w, samples, POST_MS)
    const x = Float32Array.from(meta.features, (k) => f[k])
    const m = margin0.slice()
    for (let t = 0; t < trees; t++) {
      let node = 0
      for (let d = 0; d < 3; d++) node = 2 * node + (x[F[t * 7 + node]] < T[t * 7 + node] ? 1 : 2)
      m[t % 5] += V[t * 8 + node - 7]
    }
    const top = Math.max(...m)
    const e = m.map((v) => Math.exp(v - top))
    const sum = e.reduce((a, b) => a + b)
    return e.map((v) => v / sum)
  }
  return { meta, strokes, classes: meta.classes, classify }
}
