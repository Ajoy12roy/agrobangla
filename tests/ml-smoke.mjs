import fs from 'fs'; import assert from 'assert';
const m = JSON.parse(fs.readFileSync('src/ml/cropModel.json'));
assert.equal(m.trees.length, 300); assert.equal(m.classes.length, 22);
const pred = (v) => { const t = new Array(m.classes.length).fill(0);
  for (const tr of m.trees) { let n = tr; while (!Array.isArray(n[0])) n = v[n[0]] <= n[1] ? n[2] : n[3];
    for (const [c, p] of n) t[c] += p; }
  return m.classes.map((c, i) => [c, t[i] / m.trees.length]).sort((a, b) => b[1] - a[1]); };
const ex = pred([90, 42, 43, 20.9, 82, 6.5, 202.9]);
assert.equal(ex[0][0], 'rice'); assert.ok(Math.abs(ex[0][1] - 0.95) < 0.001);
assert.equal(ex[1][0], 'jute'); assert.ok(Math.abs(ex[1][1] - 0.05) < 0.001);
const sum = pred([50, 50, 50, 25, 80, 6.5, 100]).reduce((a, r) => a + r[1], 0);
assert.ok(Math.abs(sum - 1) < 1e-6, 'probabilities sum to 1');
const tex = fs.readFileSync('src/soilTexture.ts', 'utf8');
const rows = [...tex.matchAll(/sand: ([\d.]+), silt: ([\d.]+), clay: ([\d.]+)/g)];
assert.equal(rows.length, 64);
for (const r of rows) { const s = +r[1] + +r[2] + +r[3]; assert.ok(s > 99 && s < 101, `texture sum ${s}`); }
const votes = (v) => { const c = {}; let mass = 0;
  for (const tr of m.trees) { let n = tr; while (!Array.isArray(n[0])) n = v[n[0]] <= n[1] ? n[2] : n[3];
    const best = n.reduce((a, b) => b[1] > a[1] ? b : a, n[0]); c[m.classes[best[0]]] = (c[m.classes[best[0]]] ?? 0) + 1;
    mass += n.find(([cls]) => m.classes[cls] === 'rice')?.[1] ?? 0; }
  return { c, mass }; };
const ev = votes([90, 42, 43, 20.9, 82, 6.5, 202.9]);
assert.equal(ev.c.rice, 285); assert.equal(ev.c.jute, 15); assert.ok(Math.abs(ev.mass - 285) < 1e-9);

const explain = (v) => { const c = {}; const mass = {};
  for (const tr of m.trees) { let n = tr; while (!Array.isArray(n[0])) n = v[n[0]] <= n[1] ? n[2] : n[3];
    const best = n.reduce((a, b) => b[1] > a[1] ? b : a, n[0]);
    c[m.classes[best[0]]] = (c[m.classes[best[0]]] ?? 0) + 1;
    for (const [cls, p] of n) mass[m.classes[cls]] = (mass[m.classes[cls]] ?? 0) + p; }
  return { c, mass }; };
const cases = [
  [[78, 46, 40, 24.97, 79.47, 6.71, 175.59], 'jute', 298],
  [[76, 48.5, 20, 22.84, 65.3, 6.26, 83.47], 'maize', 300],
  [[100.5, 81, 50, 27.44, 80.22, 5.99, 105.01], 'banana', 299],
];
for (const [v, crop, votesExpected] of cases) {
  const top = pred(v)[0];
  assert.equal(top[0], crop, `top crop for ${crop} profile`);
  const e = explain(v);
  assert.equal(e.c[crop], votesExpected, `${crop} vote count`);
  assert.equal(Object.values(e.c).reduce((a, b) => a + b, 0), 300, 'all 300 trees vote');
  assert.ok(Math.abs(e.mass[crop] - votesExpected) < 1e-9, `${crop} vote mass`);
  assert.ok(Math.abs(top[1] - votesExpected / 300) < 1e-9, `${crop} probability = votes/300`);
}
const how = fs.readFileSync('src/HowItWorks.tsx', 'utf8');
assert.ok(how.includes('useState(false)') && how.includes('toggleSound'), 'narration toggle, default off');
assert.ok(how.includes('modalTitle') && how.includes('cropName(topCrop)'), 'modal title follows predicted crop');
console.log('ml-smoke: any-crop how-it-works + narration checks passed');

console.log('ml-smoke: all tests passed');
