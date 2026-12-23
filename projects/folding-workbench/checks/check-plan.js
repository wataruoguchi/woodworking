#!/usr/bin/env node
// Guardrails for saw-station-plan.html. Run: node checks/check-plan.js [--quick] [--if-changed] [--accept-counts]
//  1 cut list vs model      every part named in the model has the size and count its cut-list row says
//  2 cut list vs cut plan   the cutting plan cuts exactly what the cut list lists
//  3 attached               every part is joined to the rest of the bench (face contact, or a bolt or pin through it)
//  4 part counts            no part appears or disappears without the baseline being accepted
//  5 collisions             fold, flip, legs, drawers and lid sweeps hit nothing
//  6 bolt lengths           every pivot bolt and locking pin is long enough for what it passes through
//  7 assembly paths         parts that go in last (like the front flip pin) have a clear path
//  8 render                 the page draws with no NaN and no thrown errors
//  9 numbers in the text     every number tagged data-chk matches the model (checks/claims.js)
// 10 drawings               every part drawn in the 2D drawings matches the model's outline in that view
// Exit 0 = all pass, 1 = failures (printed), 2 = the checker itself broke.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..'), HTML = process.env.CHECK_HTML || path.join(ROOT, 'saw-station-plan.html');
const BASE = path.join(__dirname, 'baseline.json'), HASH = path.join(__dirname, '.last-pass');
const SPEC = require('./spec.js'), CLAIMS = require('./claims.js');
const args = new Set(process.argv.slice(2)), QUICK = args.has('--quick');

const src = fs.readFileSync(HTML, 'utf8');
const hash = crypto.createHash('sha1').update(src + fs.readFileSync(__filename) + fs.readFileSync(path.join(__dirname, 'spec.js')) + fs.readFileSync(path.join(__dirname, 'claims.js'))).digest('hex');
if (!process.env.CHECK_HTML && args.has('--if-changed') && fs.existsSync(HASH) && fs.readFileSync(HASH, 'utf8') === hash + (QUICK ? 'q' : '')) process.exit(0);

// ---------- load the page's script with a stub DOM ----------
function load() {
  const m = src.match(/<script>\n\{([\s\S]*?)\n\}\n<\/script>/);
  if (!m) throw new Error('main <script> block not found');
  const els = {}, mk = id => els[id] || (els[id] = { id, innerHTML: '', textContent: '', className: '', value: '0', checked: false, style: {}, setAttribute() {}, addEventListener() {}, setPointerCapture() {}, tBodies: [{ innerHTML: '' }] });
  let cpo = 0;
  global.window = {};
  global.document = { getElementById: mk, querySelector: q => q.includes('cpo') ? { value: String(cpo) } : q.includes('checked') ? null : mk(q), querySelectorAll: () => [] };
  global.matchMedia = () => ({ matches: false }); global.performance = { now: () => 0 };
  global.requestAnimationFrame = () => 0; global.cancelAnimationFrame = () => 0;
  const X = new Function(m[1] + ';return {parts,hits,OPT,cpParts,cutplan,geo,draw,AXZ,HB,AG,STG:typeof STG=="function"?STG:null};')();
  X.els = els; X.setCpo = v => { cpo = v };
  return X;
}

// ---------- helpers ----------
const FR = { '⅛': .125, '¼': .25, '⅜': .375, '½': .5, '⅝': .625, '¾': .75, '⅞': .875 };
const num = t => { const m = t.match(/(\d*)([⅛¼⅜½⅝¾⅞]?)/); return (m[1] ? +m[1] : 0) + (m[2] ? FR[m[2]] : 0) };
const nums = t => (t.match(/\d+\.\d+|\d+[⅛¼⅜½⅝¾⅞]?|[⅛¼⅜½⅝¾⅞]/g) || []).map(x => /\./.test(x) ? +x : num(x));
const fmt = v => { if (v < -1e-9) return '−' + fmt(-v); const w = Math.floor(v + 1e-6), f = Math.round((v - w) * 16) / 16, F = { .125: '⅛', .25: '¼', .375: '⅜', .5: '½', .625: '⅝', .75: '¾', .875: '⅞' }; return (w || !F[f] ? w : '') + (F[f] || (f ? '+' + (v - w).toFixed(3) : '')) };
const fd = d => d.map(fmt).join(' × ') + '″';
const sortD = d => d.slice().sort((a, b) => b - a);
const fails = [], notes = [];
const fail = (check, msg) => fails.push(`[${check}] ${msg}`);
const strip = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();

function cutRows(X) {
  const h = X.els['#cuts tbody'].innerHTML;
  return h.split('<tr>').slice(1).map(r => { const td = [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => strip(m[1])); return { name: td[0], qty: +td[1], size: td[2], mat: td[3], note: td[4] } });
}
const isWood = r => /plywood|2x4|2x2|2x6|hardwood/.test(r.mat);
const optOf = name => /\(option 1\)/.test(name) ? 1 : /\(option 2\)/.test(name) ? 2 : 0;
// stock cross-section implied by the material column, for rows that give only a length
function stock(mat) {
  const p = mat.match(/\(([^)]*×[^)]*)\)/); if (p) return nums(p[1]);
  if (/^2x4/.test(mat)) return [1.5, 3.5];
  const h = mat.match(/^([\d⅛¼⅜½⅝¾⅞]+) × ([\d⅛¼⅜½⅝¾⅞]+)″ hardwood/); if (h) return [num(h[1]), num(h[2])];
  const t = mat.match(/^([⅛¼⅜½⅝¾⅞])″ plywood/); if (t) return [num(t[1])];
  return [];
}
// variants of a row: [{q, dims, tag, approx}]
function variants(r) {
  const approx = /≈/.test(r.size), parts = r.size.split(/,\s*/), multi = parts.filter(p => /^\d+ × /.test(p)).length > 1;
  const one = (txt, q) => { const tag = (txt.match(/\((\w+)\)/) || [])[1]; let d = nums(txt.replace(/\([^)]*\)/g, ''));
    const st = stock(r.mat); if (d.length + st.length === 3 && d.length < 3) d = d.concat(st); return { q, dims: d, tag, approx } };
  if (multi) return parts.filter(p => /^\d+ × /.test(p)).map(p => { const q = +p.match(/^(\d+) × /)[1]; return one(p.replace(/^\d+ × /, ''), q) });
  const dimsParts = parts.filter(p => /×/.test(p) && !/^\d+ × /.test(p));
  if (dimsParts.length > 1 && r.qty % dimsParts.length === 0) return dimsParts.map(p => one(p, r.qty / dimsParts.length));
  return [one(parts[0], r.qty)];
}
const tolOf = v => v.approx ? 0.75 : 0.07;
const sameDims = (a, b, tol) => a.length === b.length && sortD(a).every((x, i) => Math.abs(x - sortD(b)[i]) <= tol);
// match a list of measured dims (one per physical part) against the row's variants, as multisets
function matchMultiset(measured, vars) {
  const pool = []; vars.forEach(v => { for (let i = 0; i < v.q; i++) pool.push(v) });
  const bad = [];
  measured.forEach(m => { const i = pool.findIndex(v => sameDims(m, v.dims, tolOf(v))); if (i < 0) bad.push(m); else pool.splice(i, 1) });
  return { bad, left: pool };
}

// geometry
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(...v);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function verts(p) {
  if (p.cyl && p.cyl.ax === 'v') { const { a, b, r } = p.cyl, lo = [0, 1, 2].map(i => Math.min(a[i], b[i]) - r), hi = [0, 1, 2].map(i => Math.max(a[i], b[i]) + r);
    return [[lo[0], lo[1], lo[2]], [hi[0], lo[1], lo[2]], [hi[0], lo[1], hi[2]], [lo[0], lo[1], hi[2]], [lo[0], hi[1], lo[2]], [hi[0], hi[1], lo[2]], [hi[0], hi[1], hi[2]], [lo[0], hi[1], hi[2]]] }
  return p.V;
}
const edges = V => [sub(V[1], V[0]), sub(V[3], V[0]), sub(V[4], V[0])];
const dimsOf = p => edges(verts(p)).map(len);
const aligned = V => edges(V).every(e => e.filter(c => Math.abs(c) > 1e-6).length <= 1);
const bbox = V => [0, 1, 2].map(i => [Math.min(...V.map(v => v[i])), Math.max(...V.map(v => v[i]))]);
function contact(A, B) { // returns {touch, face}
  const VA = verts(A), VB = verts(B);
  if (aligned(VA) && aligned(VB)) {
    const a = bbox(VA), b = bbox(VB), o = [0, 1, 2].map(i => Math.min(a[i][1], b[i][1]) - Math.max(a[i][0], b[i][0]));
    const touch = o.every(x => x >= -0.02), big = o.filter(x => x >= 0.25).length;
    return { touch, face: touch && big >= 2 };
  }
  const eA = edges(VA), eB = edges(VB), ax = [cross(eA[0], eA[1]), cross(eA[0], eA[2]), cross(eA[1], eA[2]), cross(eB[0], eB[1]), cross(eB[0], eB[2]), cross(eB[1], eB[2])];
  eA.forEach(a => eB.forEach(b => ax.push(cross(a, b))));
  for (const n0 of ax) { const l = len(n0); if (l < 1e-9) continue; const n = n0.map(c => c / l);
    const pa = VA.map(v => dot(v, n)), pb = VB.map(v => dot(v, n));
    if (Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) < -0.02) return { touch: false, face: false } }
  return { touch: true, face: true };
}
const label = p => `${p.n || p.col} (${p.grp}) at ${bbox(verts(p)).map(([a, b]) => ((a + b) / 2).toFixed(1)).join(', ')}`;

function units(L, filter) { // one entry per physical part; boxes sharing p.u are merged
  const m = new Map();
  L.filter(p => p.n && !p.hide && (!filter || filter(p))).forEach(p => { const k = p.u ? p.n + '#' + p.u : Symbol(); if (!m.has(k)) m.set(k, []); m.get(k).push(p) });
  return [...m.values()].map(ps => ({ n: ps[0].n, ps, dims: ps.length > 1 ? bbox(ps.flatMap(verts)).map(([a, b]) => b - a) : dimsOf(ps[0]) }));
}

// helpers for checks/claims.js
function mkCtx() {
  const c = { X, O: X.OPT, g: X.AG, T: X.AG.T, AXZ: X.AXZ, src, verts, bbox };
  c.P = (deg, phi, wing = 0) => { const w = c.O.wing; c.O.wing = wing; const L = X.parts(deg, phi); c.O.wing = w; return L };
  c.tbl = () => c.P(0, 0);
  c.named = (L, n) => L.filter(p => p.n && p.n.split('|')[0] === n);
  c.side = (L, n) => c.named(L, n).filter(p => bbox(verts(p))[1][0] >= -0.01);
  c.bb = list => bbox(list.flatMap(verts));
  c.span = (list, ax) => { const B = c.bb(list)[ax]; return B[1] - B[0] };
  c.notch = () => { const ps = c.side(c.tbl(), 'Tray sides').map(p => bbox(verts(p))); return ps.sort((a, b) => a[2][1] - b[2][1])[0] };
  c.uprights = () => { const L = c.tbl(), f0 = c.bb(c.named(L, 'Base feet'))[0][0]; return [...new Set(c.named(L, 'Base uprights').map(p => +(bbox(verts(p))[0][0] - f0).toFixed(3)))].sort((a, b) => a - b) };
  c.barEnds = p => { const V = p.V, m = (a, b) => [0, 1, 2].map(i => (a[i] + b[i]) / 2); return [m(V[0], V[3]), m(V[1], V[2])] };
  c.braceEnds = () => { const p = c.named(c.tbl(), 'Front post braces').find(p => p.V[0][1] > 0), [A, B] = c.barEnds(p); return A[2] < B[2] ? [A, B] : [B, A] };
  c.strut = deg => { const L = c.P(deg, 0).filter(p => p.grp === 'st' && p.cyl && p.cyl.ax === 'v' && p.cyl.a[1] > 0), rod = L.find(p => p.cyl.r < 0.3), body = L.find(p => p.cyl.r >= 0.3);
    return { a: rod.cyl.a, b: body.cyl.b, l: Math.hypot(...[0, 1, 2].map(i => body.cyl.b[i] - rod.cyl.a[i])) } };
  c.bolts = grp => c.tbl().filter(p => p.grp === grp && p.n && /^Pivot bolts/.test(p.n) && p.cyl.a0 > 0).map(p => p.cyl.c).sort((a, b) => b[2] - a[2]);
  c.pin = deg => c.P(deg, 0).find(p => p.n === 'Locking pins' && p.cyl.a0 > 0).cyl.c;
  c.radius = () => Math.max(...c.named(c.tbl(), 'Flip panel').flatMap(p => verts(p).map(v => Math.hypot(v[1], v[2] - c.AXZ))));
  c.limit = (ok, lo, hi, step) => { let last = null; for (let v = lo; v <= hi + 1e-9; v += step) { if (!ok(v)) break; last = v } return last };
  const box = (grp, col, x0, x1, y0, y1, z0, z1) => ({ grp, col, V: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]] });
  const foldClear = (mk, phi) => { for (let d = 0; d <= 90; d += 0.5) { const L = mk(c.P(d, phi)), H = X.hits(L); if ([...H].some(i => L[i].test)) return false } return true };
  c.headLimit = () => { if (c._hl) return c._hl; const h0 = c.bb(c.named(c.tbl(), 'Miter saw head'));
    let clear = null, hit = null;
    for (let xe = h0[0][0] + 4; xe <= 26; xe += 0.25) { const ok = foldClear(L => L.map(p => p.n === 'Miter saw head' ? Object.assign(box('fl', 'saw', h0[0][0], xe, h0[1][0], h0[1][1], h0[2][0], h0[2][1]), { test: true }) : p), 0);
      if (ok) clear = xe; else { hit = xe; break } }
    return c._hl = { clear, hit, safe: clear - 0.5 } };
  c.foldClearWithProfile = prof => { const base = c.bb(c.named(c.tbl(), 'Miter saw base')), x0 = base[0][0], zb = base[2][0], zt = base[2][1], A = c.AXZ;
    const boxes = prof.map(([a, b, h]) => { const q = box('fl', 'saw', x0 + a, x0 + b, -4, 4, zt, zb + h); q.V = q.V.map(([x, y, z]) => [x, -y, 2 * A - z]); q.test = true; return q });
    return foldClear(L => L.filter(p => p.n !== 'Miter saw head').concat(boxes), 180) };
  return c;
}

// ---------- run ----------
let X;
try { X = load(); X.draw(); } catch (e) { console.error('checker could not load the page: ' + e.stack); process.exit(2) }
const O = X.OPT, rows = cutRows(X), byName = Object.fromEntries(rows.map(r => [r.name, r]));
const reset = () => { O.wing = 0; O.dr = 0; O.lid = 0; O.lt = undefined };

// 1 cut list vs model
for (const o of [0, 1, 2]) {
  reset(); O.wing = o; const L = X.parts(0, 0); if (o === 0) { O.lid = 30; L.push(...X.parts(0, 0).filter(p => p.n === 'Lid (option)')); O.lid = 0 }
  const U = units(L), names = [...new Set(U.map(u => u.n.split('|')[0]))];
  for (const nm of names) {
    if (SPEC.noRow[nm]) continue;
    const r = byName[nm]; if (!r) { fail('cut list vs model', `model part "${nm}" has no cut-list row`); continue }
    if (optOf(nm) !== o && optOf(nm) !== 0) continue; if (optOf(nm) === 0 && o !== 0) continue;
    const us = U.filter(u => u.n.split('|')[0] === nm), vars = variants(r), want = vars.reduce((s, v) => s + v.q, 0);
    if (us.length !== want) fail('cut list vs model', `${nm}: the cut list says ${want}, the model has ${us.length}`);
    if (!isWood(r) || SPEC.sizeNotChecked[nm] || /^Pivot|^Locking/.test(nm)) continue;
    const meas = us.map(u => SPEC.modelToCut[nm] ? SPEC.modelToCut[nm](u.dims, u.ps[0]) : u.dims);
    const { bad } = matchMultiset(meas, vars);
    bad.forEach(d => fail('cut list vs model', `${nm}: model part is ${fd(sortD(d))}, cut list says ${vars.map(v => (vars.length > 1 ? v.q + ' × ' : '') + fd(sortD(v.dims))).join(', ')}`));
  }
}
// composites
{ reset(); const L = X.parts(0, 0), panel = units(L, p => p.n === 'Flip panel')[0], sk = variants(byName['Flip panel skins'])[0].dims, depth = nums(byName['Flip panel frame'].size)[0];
  const want = [sk[0], sk[1], 2 * sk[2] + depth];
  if (!sameDims(panel.dims, want, 0.07)) fail('cut list vs model', `Flip panel: model is ${fd(sortD(panel.dims))}, two skins on a ${fmt(depth)}″ frame make ${fd(sortD(want))}`);
}

// 2 cut list vs cutting plan
const G = X.geo('41'), STK = { P34: [.75], P12: [.5], P14: [.25], L24: [1.5, 3.5], H15: [1.5, 1.5], H34: [1.5, .75], H25: [1.5, 2.5] };
for (const o of [0, 1, 2]) {
  const P = X.cpParts(G, o), got = {};
  for (const [k, list] of Object.entries(P)) list.forEach(it => {
    if (!(it.n in SPEC.planToRow)) { fail('cut list vs cut plan', `cutting plan part "${it.n}" isn't mapped to a cut-list row (checks/spec.js planToRow)`); return }
    const row = SPEC.planToRow[it.n]; if (!row) return;
    (got[row] = got[row] || []).push(it.l != null ? [it.l, ...STK[k]] : [it.w, it.h, ...STK[k]]);
  });
  for (const r of rows) {
    if (!isWood(r)) continue; const ro = optOf(r.name); if (ro && ro !== o) continue;
    if (SPEC.notInPlan[r.name]) continue;
    if (!got[r.name]) { fail('cut list vs cut plan', `option ${o}: "${r.name}" is in the cut list but not in the cutting plan`); continue }
    const vars = variants(r), { bad, left } = matchMultiset(got[r.name], vars);
    bad.forEach(d => fail('cut list vs cut plan', `option ${o}: cutting plan cuts ${r.name} at ${fd(sortD(d))}, the cut list says ${vars.map(v => (vars.length > 1 ? v.q + ' × ' : '') + fd(sortD(v.dims))).join(', ')}`));
    if (left.length && !bad.length) fail('cut list vs cut plan', `option ${o}: cutting plan has ${got[r.name].length} of ${r.name}, the cut list says ${got[r.name].length + left.length}`);
  }
  for (const row of Object.keys(got)) if (!byName[row]) fail('cut list vs cut plan', `cutting plan maps to "${row}", which isn't a cut-list row`);
  // composites
  const cnt = n => Object.values(P).flat().filter(i => i.n === n);
  { const hb = variants(byName['Tray hanger blocks'])[0].dims, lay = cnt('Tray hanger layer'), sh = cnt('Hanger block shim'), q = byName['Tray hanger blocks'].qty;
    const thick = lay.length / q * 1.5 + sh.length / q * .5;
    if (!lay.length || !sameDims([thick, 3.5, lay[0].l], hb, 0.07)) fail('cut list vs cut plan', `Tray hanger blocks: the plan's layers make ${fd(sortD([thick, 3.5, (lay[0] || {}).l || 0]))}, the cut list says ${fd(sortD(hb))}`) }
  { const bb = variants(byName['Back bearing block'])[0].dims, lay = cnt('Bearing block layer (glue 3, plane to 4″)');
    const glued = [lay.length * 1.5, 2.5, lay.length ? lay[0].l : 0], want = sortD(bb), have = sortD(glued);
    if (!have.every((h, i) => h >= want[i] - 0.01 && h - want[i] <= 0.75)) fail('cut list vs cut plan', `Back bearing block: the plan's glue-up is ${fd(have)}, which can't be planed to ${fd(want)}`) }
  { const sk = variants(byName['Flip panel skins'])[0].dims, lo = cnt('Flip frame, long (rip 2¾″)'), sh = cnt('Flip frame, short (rip 2¾″)');
    const L0 = Math.max(sk[0], sk[1]), S0 = Math.min(sk[0], sk[1]) - 3;
    if (lo.some(i => Math.abs(i.l - L0) > .07) || sh.some(i => Math.abs(i.l - S0) > .07)) fail('cut list vs cut plan', `Flip panel frame: pieces should be ${fmt(L0)}″ and ${fmt(S0)}″ for ${fd(sortD(sk))} skins`) }
}

// 3 attached: one connected bench in table mode (each option) and shelf mode
for (const [deg, o] of [[0, 0], [0, 1], [0, 2], [90, 0]]) {
  reset(); O.wing = o; const L = X.parts(deg, 0).filter(p => !p.hide), n = L.length, par = [...Array(n).keys()];
  const find = i => par[i] === i ? i : (par[i] = find(par[i])), uni = (a, b) => { par[find(a)] = find(b) };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const A = L[i], B = L[j], c = contact(A, B); if (!c.touch) continue;
    if (c.face || A.hw || B.hw || A.cyl || B.cyl) uni(i, j);
  }
  const groups = {}; L.forEach((p, i) => (groups[find(i)] = groups[find(i)] || []).push(p));
  const comps = Object.values(groups).sort((a, b) => b.length - a.length);
  comps.slice(1).forEach(c => fail('attached', `${deg ? 'shelf' : 'table'} mode${o ? ', wings ' + o : ''}: ${c.length} part(s) not joined to the bench: ${c.slice(0, 4).map(label).join('; ')}${c.length > 4 ? ' …' : ''}`));
}

// 4 part counts
{ const now = {};
  for (const o of [0, 1, 2]) { reset(); O.wing = o; const c = {}; X.parts(0, 0).forEach(p => { const k = `${p.grp}/${p.col}/${(p.n || '-').split('|')[0]}`; c[k] = (c[k] || 0) + 1 }); now['wings' + o] = c }
  if (!process.env.CHECK_HTML && (args.has('--accept-counts') || !fs.existsSync(BASE))) { fs.writeFileSync(BASE, JSON.stringify(now, null, 1)); notes.push('part-count baseline written to checks/baseline.json') }
  else { const old = JSON.parse(fs.readFileSync(BASE, 'utf8'));
    for (const k of Object.keys(now)) for (const key of new Set([...Object.keys(now[k]), ...Object.keys(old[k] || {})])) {
      const a = (old[k] || {})[key] || 0, b = now[k][key] || 0;
      if (a !== b) fail('part counts', `${k}: ${key} was ${a}, now ${b}. If that's intended, run node checks/check-plan.js --accept-counts`) } }
}

// 5 collisions
{ const st = QUICK ? { flip: 3, fold: 1, legs: 0.05 } : { flip: 0.5, fold: 0.25, legs: 0.02 };
  const desc = (L, H) => [...new Set([...H].map(i => label(L[i])))].slice(0, 4).join('; ');
  const once = (what, L) => { const H = X.hits(L); if (H.size) { fail('collisions', `${what}: ${desc(L, H)}`); return true } return false };
  for (const o of [0, 1, 2]) {
    reset(); O.wing = o; const w = o ? `wings ${o}, ` : '';
    for (let f = 0; f <= 180; f += st.flip) if (once(`${w}flip at ${f}°`, X.parts(0, f))) break;
    for (const f of [0, 180]) for (let d = 0; d <= 90; d += st.fold) if (once(`${w}fold at ${d}°, saw ${f ? 'upside down' : 'upright'}`, X.parts(d, f))) break;
    for (let t = 0; t <= 1.0001; t += st.legs) { O.lt = Math.min(1, t); const L = X.parts(0, 0).map(p => p.mv ? Object.assign({}, p, { grp: p.grp + '-mv' }) : p); if (once(`${w}legs ${Math.round(t * 100)}% folded`, L)) break }
    O.lt = undefined;
  }
  reset(); O.dr = 7; once('drawers out 7″, table mode', X.parts(0, 0)); O.dr = 12; once('drawers fully out, shelf mode', X.parts(90, 0));
  reset(); for (const a of [30, 80]) { O.lid = a; once(`lid open ${a}°`, X.parts(0, 0)) }
  reset(); let zmin = 1e9; X.parts(90, 0).filter(p => p.grp === 'c1').forEach(p => verts(p).forEach(v => zmin = Math.min(zmin, v[2])));
  if (zmin < 0.5) fail('collisions', `shelf 1 clears the floor by only ${zmin.toFixed(2)}″ in shelf mode`);
}

// 6 bolt lengths: every bolt and locking pin needs (what it passes through) + ⅜″ … + 1½″
for (const [deg, tag] of [[0, 'table'], [90, 'shelf']]) {
  reset(); const L = X.parts(deg, 0), solid = L.filter(p => !p.hw && !p.cyl && !p.hide);
  L.filter(p => p.n && /^(Pivot bolts|Locking pins)/.test(p.n) && p.cyl && p.cyl.ax === 'y' && p.cyl.c[1] === 0 && p.cyl.a0 > 0).forEach(b => {
    const [px, , pz] = b.cyl.c, [nm, t] = b.n.split('|'), r = byName[nm]; if (!r) return;
    const mine = solid.filter(p => p.grp === b.grp || p.grp === 'ru' || p.grp === 'rl');
    const v = variants(r).find(v => !t || v.tag === t); if (!v) { fail('bolt lengths', `${nm}: no "${t}" size in the cut list`); return }
    const L0 = Math.max(...v.dims);
    let ys = mine.map(p => bbox(verts(p))).filter(([X0, Y0, Z0]) => px > X0[0] + .01 && px < X0[1] - .01 && pz > Z0[0] + .01 && pz < Z0[1] - .01 && Y0[1] > 20 && Y0[0] < 30 && Y0[0] >= b.cyl.a0 - 0.01 - 1.5).map(B => B[1]);
    ys.sort((a, c) => a[0] - c[0]); let lo = b.cyl.a0, hi = lo; for (const [a, c] of ys) if (a <= hi + 0.01) hi = Math.max(hi, c);
    const stack = hi - lo;
    if (L0 < stack + 0.375) fail('bolt lengths', `${nm}${t ? ' (' + t + ')' : ''} at x ${px.toFixed(1)}, ${tag} mode: passes ${fmt(stack)}″ of parts, so it needs at least ${fmt(stack + 0.375)}″; the cut list says ${fmt(L0)}″`);
    else if (L0 > stack + 1.5) fail('bolt lengths', `${nm}${t ? ' (' + t + ')' : ''} at x ${px.toFixed(1)}: ${fmt(L0)}″ for ${fmt(stack)}″ of parts sticks out more than 1⅛″`);
  });
}

// 7 assembly paths: parts marked with p.out must slide out that way by their own length without hitting anything
{ reset(); const L = X.parts(0, 0);
  L.filter(p => p.out).forEach(p => { const B = bbox(verts(p)), ax = p.out.findIndex(v => v), d = p.out[ax], l = B[ax][1] - B[ax][0];
    const R = B.map(x => x.slice()); if (d > 0) { R[ax][0] = B[ax][1]; R[ax][1] = B[ax][1] + l } else { R[ax][1] = B[ax][0]; R[ax][0] = B[ax][0] - l }
    const blk = L.filter(q => q !== p && !q.hide).filter(q => { const C = bbox(verts(q)); return [0, 1, 2].every(i => Math.min(R[i][1], C[i][1]) - Math.max(R[i][0], C[i][0]) > 0.02) });
    if (blk.length) fail('assembly paths', `${p.n}: can't come out ${'xyz'[ax]}${d > 0 ? '+' : '−'}, blocked by ${blk.slice(0, 3).map(label).join('; ')}`) });
}

// 8 render
{ for (const o of [0, 1, 2]) { X.setCpo(o); try { X.draw() } catch (e) { fail('render', `draw() threw with cutting option ${o}: ${e.message}`) }
    const bad = Object.values(X.els).filter(e => /NaN|undefined/.test(e.innerHTML || '')).map(e => e.id);
    if (bad.length) fail('render', `NaN or undefined in: ${bad.join(', ')}`) } }

// 9 numbers in the text
{ const ctx = mkCtx(), found = {};
  for (const m of src.matchAll(/<t?span data-chk=\\?"([\w-]+)\\?">([^<]*)<\/t?span>/g)) (found[m[1]] = found[m[1]] || []).push(m[2]);
  for (const [key, texts] of Object.entries(found)) {
    if (CLAIMS.verify[key] || Object.values(CLAIMS.verify).some(v => v.keys.includes(key))) continue;
    const cl = CLAIMS.claims[key]; if (!cl) { fail('numbers in the text', `"${key}" is tagged in the page but has no claim in checks/claims.js`); continue }
    let want; try { reset(); want = cl.fn(ctx); reset() } catch (e) { fail('numbers in the text', `${key}: claim threw ${e.message}`); continue }
    const W = [].concat(want), u = cl.unit || '″';
    texts.forEach(t => { const got = nums(t); if (got.length < W.length || W.some((w, i) => !(Math.abs(got[i] - w) <= cl.tol)))
      fail('numbers in the text', `${key}: the page says "${t}", the model gives ${W.map(w => u === '″' ? fmt(Math.round(w * 16) / 16) + '″' + (Math.abs(w * 16 - Math.round(w * 16)) > 0.05 ? ' (' + w.toFixed(2) + ')' : '') : w.toFixed(1) + u).join(', ')}`) });
  }
  for (const [vk, v] of Object.entries(CLAIMS.verify)) {
    if (!v.keys.every(k => found[k])) { if (v.keys.some(k => found[k])) fail('numbers in the text', `${vk}: only some of ${v.keys.join(', ')} are tagged`); continue }
    try { reset(); const e = v.fn(ctx, v.keys.map(k => nums(found[k][0])[0])); reset(); if (e) fail('numbers in the text', `${vk}: ${e}`) } catch (e) { fail('numbers in the text', `${vk}: check threw ${e.message}`) }
  }
  const unused = Object.keys(CLAIMS.claims).filter(k => !found[k]); if (unused.length) notes.push(`claims not tagged anywhere in the page: ${unused.join(', ')}`);
  const prose = src.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<t?span data-chk[^>]*>[^<]*<\/t?span>/g, '').replace(/<[^>]+>/g, ' ');
  notes.push(`${Object.values(found).flat().length} numbers in the text are checked; ${(prose.match(/\d+[⅛¼⅜½⅝¾⅞]?″|\d+°/g) || []).length} other inch and degree figures in the static text are not`);
}

// 10 drawings
{ for (const [id, d] of Object.entries(SPEC.drawings)) {
    const html = (X.els[id] || {}).innerHTML || ''; if (!html) { fail('drawings', `${id}: drawing is empty`); continue }
    const seen = new Set();
    for (const m of html.matchAll(/data-part="([^"]+)" data-m="([^"]+)"/g)) {
      const [names, flip] = m[1].split('@'), [a, b, w, h] = m[2].split(' ').map(Number), want = [[a, a + w], [b, b + h]];
      const N = names.split('+').map(n => n.split('#')), want_g = Object.fromEntries(N.map(([n, g]) => [n, g])); N.forEach(([n]) => seen.add(n));
      reset(); const L = X.parts(d.deg, flip ? +flip : d.phi).filter(p => p.n && p.n.split('|')[0] in want_g && (!want_g[p.n.split('|')[0]] || p.grp === want_g[p.n.split('|')[0]]));
      const proj = L.map(p => { const B = bbox(verts(p)); return [B[d.axes[0]], B[d.axes[1]]] });
      const over = proj.filter(P => [0, 1].every(i => Math.min(P[i][1], want[i][1]) - Math.max(P[i][0], want[i][0]) > 0.02));
      if (!over.length) { fail('drawings', `${id}: "${m[1]}" is drawn at ${fd([w, h])} where the model has no such part`); continue }
      const U = [0, 1].map(i => [Math.min(...over.map(P => P[i][0])), Math.max(...over.map(P => P[i][1]))]);
      const off = [0, 1].flatMap(i => [U[i][0] - want[i][0], U[i][1] - want[i][1]]);
      if (off.some(o => Math.abs(o) > 0.07)) fail('drawings', `${id}: "${m[1]}" is drawn ${'xyz'[d.axes[0]]} ${fmt(want[0][0])}…${fmt(want[0][1])}, ${'xyz'[d.axes[1]]} ${fmt(want[1][0])}…${fmt(want[1][1])}; the model has ${'xyz'[d.axes[0]]} ${fmt(U[0][0])}…${fmt(U[0][1])}, ${'xyz'[d.axes[1]]} ${fmt(U[1][0])}…${fmt(U[1][1])}`);
    }
    d.must.filter(n => !seen.has(n)).forEach(n => fail('drawings', `${id}: doesn't show "${n}" (or it isn't tagged with data-part)`));
  } }

// 11. build-step pictures: every part is fitted in some build step, and the parts in the
//     table-mode picture of the last step don't collide (the stage cut-offs are the steps' order)
{ if (!X.STG) fail('step pictures', 'STG() (which build step fits each part) is missing from the page');
  else for (const o of [0, 1, 2]) { reset(); X.OPT.wing = o; X.OPT.lid = 0.01;
    const L = X.parts(0, 0).concat(X.parts(90, 0)).filter(p => !p.hide);
    const none = [...new Set(L.filter(p => !(X.STG(p) >= 1 && X.STG(p) <= 13)).map(label))];
    if (none.length) fail('step pictures', `wings ${o}: ${none.length} part(s) belong to no build step (give them a name, a .k kind or a group STG() knows): ${none.slice(0, 5).join('; ')}${none.length > 5 ? ' …' : ''}`) }
  reset();
  const ids = [...src.matchAll(/id="stepimg(\d+)"/g)].map(m => +m[1]), hs = [...src.matchAll(/<h3>(\d+)\. /g)].map(m => +m[1]);
  hs.filter(h => !ids.includes(h)).forEach(h => fail('step pictures', `build step ${h} has no picture`)) }

// ---------- report ----------
notes.forEach(n => console.log('note: ' + n));
if (fails.length) {
  console.error(`saw-station-plan.html: ${fails.length} check(s) failed${QUICK ? ' (quick mode)' : ''}\n` + fails.map(f => ' - ' + f).join('\n'));
  if (!process.env.CHECK_HTML) try { fs.unlinkSync(HASH) } catch (e) {}
  process.exit(1);
}
if (!process.env.CHECK_HTML) fs.writeFileSync(HASH, hash + (QUICK ? 'q' : ''));
console.log(`saw-station-plan.html: all 11 checks pass${QUICK ? ' (quick mode)' : ''}`);
