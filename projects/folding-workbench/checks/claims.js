// Numbers stated in the page's text, recomputed from the 3D model.
// In the page, a checked number is wrapped as <span data-chk="key">…</span>; the checker reads the number in it
// and compares it with claims[key].fn(ctx) within claims[key].tol (inches unless the key says otherwise).
// Use a larger tol only where the text says "about" or "≈", and keep it under the rounding the text implies.
// verify[] are joint checks: they read several tagged numbers and test them against the model together.

const T0 = 0.07; // exact: within 1/16″

exports.claims = {
  // ---- tray and table saw ----
  'tray-in-w':     { tol: T0, fn: c => 2 * Math.min(...c.side(c.tbl(), 'Tray sides').map(p => c.bb([p])[1][0])) },
  'tray-in-l':     { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Tray end (bench side)'))[0][0] - c.bb(c.named(L, 'Tray front lip'))[0][1] } },
  'saw-side-gap':  { tol: T0, fn: c => { const L = c.tbl(), w = 2 * Math.min(...c.side(L, 'Tray sides').map(p => c.bb([p])[1][0])), s = c.bb(c.named(L, 'Table saw (envelope)'))[1]; return (w - (s[1] - s[0])) / 2 } },
  'notch-in':      { tol: T0, fn: c => { const n = c.notch(); return n[0][1] - n[0][0] } },
  'notch-down':    { tol: T0, fn: c => { const L = c.tbl(), top = Math.max(...c.side(L, 'Tray sides').map(p => c.bb([p])[2][1])); return top - c.notch()[2][1] } },
  'lip-h':         { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Tray front lip'), 2) },
  'tray-depth':    { tol: T0, fn: c => c.T - c.bb(c.named(c.tbl(), 'Tray floor'))[2][0] },
  'tray-floor-below': { tol: T0, fn: c => c.T - c.bb(c.named(c.tbl(), 'Tray floor'))[2][1] },
  'shelfmode-tray-z': { tol: 0.15, fn: c => c.bb(c.named(c.P(90, 0), 'Tray floor'))[2][0] },
  // ---- shelf 1 leg frame ----
  'legframe-in':   { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Leg frame legs (shelf 1)'))[0][0] - c.bb(c.named(L, 'Tray front lip'))[0][0] } },
  'legframe-width': { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Leg frame legs (shelf 1)'), 1) },
  'stretcher-up':  { tol: T0, fn: c => c.bb(c.named(c.tbl(), 'Leg frame stretcher'))[2][0] },
  'foot-out':      { tol: T0, fn: c => c.bb(c.named(c.tbl(), 'Leg frame legs (shelf 1)'))[2][0] },
  // ---- wings ----
  'wing-leg-y':    { tol: T0, fn: c => Math.min(...c.side(c.P(0, 0, 1), 'Wing legs (option 1)').map(p => c.bb([p])[1][0])) },
  'hook-wing-w':   { tol: T0, fn: c => c.span(c.side(c.P(0, 0, 1), 'Hook-on wings (option 1)'), 1) },
  'slide-wing-w':  { tol: T0, fn: c => c.span(c.side(c.P(0, 0, 2), 'Slide-out wings (option 2)'), 1) },
  'bars-rail-gap': { tol: T0, fn: c => { const L = c.P(0, 0, 2), fz = c.bb(c.named(L, 'Tray floor'))[2][0];
    const under = L.filter(p => p.grp === 'c1' && p.col === 'steel' && !p.cyl && c.bb([p])[2][1] <= fz + 0.01 && c.span([p], 1) > 30);
    return Math.min(...under.map(p => c.bb([p])[2][0])) - Math.max(...L.filter(p => p.grp === 'rl' && p.col === 'rail').map(p => c.bb([p])[2][1])) } },
  // ---- base ----
  'base-z':        { tol: T0, fn: c => c.bb(c.named(c.tbl(), 'Base feet'))[2][0] },
  'width-base':    { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Base feet'), 1) },
  'width-struts':  { tol: 0.75, fn: c => 2 * Math.max(...c.tbl().map(p => Math.max(...c.verts(p).map(v => Math.abs(v[1]))))) },
  'upright-back':  { tol: T0, fn: c => c.uprights()[0] },
  'upright-mid':   { tol: T0, fn: c => c.uprights()[1] },
  'tie-from-end':  { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Front floor tie'))[0][0] - c.bb(c.named(L, 'Base feet'))[0][0] } },
  'caster-spacing': { tol: T0, fn: c => { const xs = c.named(c.tbl(), 'Casters').map(p => { const b = c.bb([p])[0]; return (b[0] + b[1]) / 2 }); return Math.max(...xs) - Math.min(...xs) } },
  'brace-out':     { tol: T0, fn: c => Math.abs(c.braceEnds()[0][1]) },
  'brace-up':      { tol: T0, fn: c => { const e = c.braceEnds(); return e[1][2] - c.bb(c.named(c.tbl(), 'Front floor tie'))[2][1] } },
  'anchor-x':      { tol: T0, fn: c => c.strut(0).a[0] - c.bb(c.named(c.tbl(), 'Base feet'))[0][0] },
  'anchor-z':      { tol: T0, fn: c => c.strut(0).a[2] },
  'anchor-x0':     { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Strut anchor blocks'))[0][0] - c.bb(c.named(L, 'Base feet'))[0][0] } },
  'anchor-x1':     { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Strut anchor blocks'))[0][1] - c.bb(c.named(L, 'Base feet'))[0][0] } },
  // ---- linkage ----
  'rail-holes':    { tol: T0, fn: c => c.g.holes },
  'jig-dx':        { tol: T0, fn: c => { const b = c.bolts('c3'); return Math.abs(b[1][0] - b[0][0]) } },
  'jig-dz':        { tol: T0, fn: c => { const b = c.bolts('c3'); return Math.abs(b[1][2] - b[0][2]) } },
  'rail-below-top': { tol: T0, fn: c => c.T - Math.max(...c.tbl().filter(p => p.grp === 'ru').map(p => c.bb([p])[2][1])) },
  'floor-clear':   { tol: T0, fn: c => Math.min(...c.P(90, 0).filter(p => ['c1', 'ru', 'rl'].includes(p.grp)).flatMap(p => c.verts(p).map(v => v[2]))) },
  'pin-table-behind':  { tol: T0, fn: c => 9 - c.pin(0)[0] },
  'pin-table-railend': { tol: T0, fn: c => c.pin(0)[0] - Math.min(...c.tbl().filter(p => p.grp === 'rl' && p.col === 'rail').flatMap(p => c.verts(p).map(v => v[0]))) },
  'pin-shelf-below':   { tol: T0, fn: c => (c.T - 17) - c.pin(90)[2] },
  'pin-shelf-railend': { tol: T0, fn: c => c.pin(90)[2] - Math.min(...c.P(90, 0).filter(p => p.grp === 'rl' && p.col === 'rail').flatMap(p => c.verts(p).map(v => v[2]))) },
  'strut-min':     { tol: 0.05, fn: c => c.strut(0).l },
  'strut-max':     { tol: 0.05, fn: c => c.strut(90).l },
  'stud-along':    { tol: T0, fn: c => c.strut(0).b[0] - 9 },
  'rear-brace-holes': { tol: 0.1, fn: c => c.named(c.tbl(), 'Rear leg braces')[0].hc },
  'rear-brace-down':  { tol: T0, fn: c => { const [A] = c.barEnds(c.named(c.tbl(), 'Rear leg braces')[0]); return (c.T - 17) - A[2] } },
  'rear-brace-along': { tol: T0, fn: c => { const p = c.named(c.tbl(), 'Rear leg braces')[0], [, E] = c.barEnds(p), leg = c.bb(c.named(c.tbl(), 'Rear leg (shelf 4)')); return (leg[0][0] + leg[0][1]) / 2 - E[0] } },
  // ---- shelf 2 and the flip ----
  'arms-apart':    { tol: T0, fn: c => 2 * Math.min(...c.tbl().filter(p => p.grp === 'fx' && p.n === 'Arm post').map(p => Math.abs(c.bb([p])[1][0]) < Math.abs(c.bb([p])[1][1]) ? Math.abs(c.bb([p])[1][0]) : Math.abs(c.bb([p])[1][1]))) },
  'panel-radius':  { tol: 0.05, fn: c => c.radius() },
  'sweep-dia':     { tol: 0.25, fn: c => 2 * c.radius() },
  'side-strip-y':  { tol: T0, fn: c => Math.min(...c.named(c.tbl(), 'Shelf 2 side strips').map(p => Math.min(...c.verts(p).map(v => Math.abs(v[1]))))) },
  'side-strip-gap': { tol: 0.1, fn: c => Math.min(...c.named(c.tbl(), 'Shelf 2 side strips').map(p => Math.min(...c.verts(p).map(v => Math.abs(v[1]))))) - c.radius() },
  'saw-mount-in':  { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Miter saw base'))[0][0] - c.bb(c.named(L, 'Flip panel'))[0][0] } },
  'saw-mount-front': { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Flip panel'))[0][1] - c.bb(c.named(L, 'Miter saw base'))[0][1] } },
  'inv-hang':      { tol: T0, fn: c => c.T - Math.min(...c.P(0, 180).filter(p => p.grp === 'fl').flatMap(p => c.verts(p).map(v => v[2]))) },
  'inv-hang-floor': { tol: T0, fn: c => Math.min(...c.P(90, 180).filter(p => p.grp === 'fl').flatMap(p => c.verts(p).map(v => v[2]))) },
  'inv-ts-gap':    { tol: T0, fn: c => { const L = c.P(90, 180); return Math.min(...L.filter(p => p.grp === 'fl').flatMap(p => c.verts(p).map(v => v[2]))) - Math.max(...c.named(L, 'Table saw (envelope)').flatMap(p => c.verts(p).map(v => v[2]))) } },
  // ---- shelves, drawers, lid ----
  'case-back-from-edge': { tol: T0, fn: c => { const L = c.tbl().filter(p => p.grp === 'c3'); return c.bb(c.named(L, 'Case backs'))[0][0] - c.bb(c.named(L, 'Shelves 3 and 4'))[0][0] } },
  'lid-front':     { tol: T0, fn: c => { c.O.lid = 0.01; const L = c.P(0, 0); c.O.lid = 0; return c.span(c.named(L, 'Lid (option)'), 0) } },
  'drawer-out-ui': { tol: 0.01, fn: c => +c.src.match(/OPT\.dr=e\.target\.checked\?(\d+(?:\.\d+)?)/)[1] },
  'drawer3-max':   { tol: 0.5, fn: c => c.limit(v => { c.O.dr = v; const h = c.X.hits(c.P(0, 0)).size; c.O.dr = 0; return h === 0 }, 0, 12, 0.1) },
  'lid-shelf-angle': { unit: '°', tol: 3, fn: c => c.limit(v => { c.O.lid = v; const h = c.X.hits(c.P(90, 0)).size; c.O.lid = 0; return h === 0 }, 1, 120, 0.5) },
  'bench-length':  { tol: T0, fn: c => { const xs = c.tbl().filter(p => ['ply', 'tray'].includes(p.col)).flatMap(p => c.verts(p).map(v => v[0])); return Math.max(...xs) - Math.min(...xs) } },
  'outfeed':       { tol: 1, fn: c => { const L = c.tbl(), xs = L.filter(p => ['ply'].includes(p.col)).flatMap(p => c.verts(p).map(v => v[0])); return Math.max(...xs) - c.bb(c.named(L, 'Tray end (bench side)'))[0][1] } },
  'head-limit-saw': { tol: T0, fn: c => c.headLimit().safe - c.bb(c.named(c.tbl(), 'Miter saw base'))[0][0] },
  'head-limit-edge': { tol: T0, fn: c => c.headLimit().safe - c.bb(c.named(c.tbl(), 'Shelf 2 back strip'))[0][0] },
  'head-limit-clear': { tol: 0.25, fn: c => c.headLimit().clear - c.bb(c.named(c.tbl(), 'Shelf 2 back strip'))[0][0] },
  'head-limit-hit': { tol: 0.25, fn: c => c.headLimit().hit - c.bb(c.named(c.tbl(), 'Shelf 2 back strip'))[0][0] },
  'head-start':    { tol: T0, fn: c => { const L = c.tbl(); return c.bb(c.named(L, 'Miter saw head'))[0][0] - c.bb(c.named(L, 'Miter saw base'))[0][0] } },
  'saw-height':    { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Miter saw base'), 2) + c.span(c.named(c.tbl(), 'Miter saw head'), 2) },
  'shelf-width':   { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Shelves 3 and 4').slice(0, 1), 1) },
  'post-base-z':   { tol: T0, fn: c => c.bb(c.named(c.tbl(), 'Front post'))[2][0] },
  'arm-post-len':  { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Arm post').slice(0, 1), 2) },
  'arm-bar-len':   { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Arm top bar').slice(0, 1), 0) },
  'arm-foot-len':  { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Arm foot').slice(0, 1), 0) },
  'hole-from-top': { tol: T0, fn: c => { const L = c.tbl().filter(p => p.grp === 'c3'); return c.bb(c.named(L, 'Arm post'))[2][1] - c.bolts('c3')[0][2] } },
  'hole-from-tip': { tol: T0, fn: c => { const L = c.tbl().filter(p => p.grp === 'c3'); return c.bb(c.named(L, 'Arm foot'))[0][1] - c.bolts('c3')[1][0] } },
  'case-depth':    { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Case bottoms').slice(0, 1), 0) },
  'case-back-3':   { tol: T0, fn: c => c.span(c.named(c.tbl().filter(p => p.grp === 'c3'), 'Case backs'), 2) },
  'case-back-4':   { tol: T0, fn: c => c.span(c.named(c.tbl().filter(p => p.grp === 'c4'), 'Case backs'), 2) },
  'lid-strip':     { tol: T0, fn: c => { c.O.lid = 0.01; const L = c.P(0, 0); c.O.lid = 0; return c.span(c.named(L, 'Shelf 3 fixed strip (lid option)'), 0) } },
  'head-width':    { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Miter saw head'), 0) },
  'miter-w':       { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Miter saw base'), 0) },
  'miter-d':       { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Miter saw base'), 1) },
  'miter-table-h': { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Miter saw base'), 2) },
  'ts-h':          { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Table saw (envelope)'), 2) },
  'ts-w':          { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Table saw (envelope)'), 1) },
  'ts-d':          { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Table saw (envelope)'), 0) },
  'frame-depth':   { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Flip panel'), 2) - 1.5 },
  'bb-h':          { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Back bearing block'), 2) },
  'bb-d':          { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Back bearing block'), 0) },
  'bb-w':          { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Back bearing block'), 1) },
  'hanger-h':      { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Tray hanger blocks').slice(0, 1), 2) },
  'hanger-t':      { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Tray hanger blocks').slice(0, 1), 1) },
  'lock-bolt-x':   { tol: T0, fn: c => { const L = c.tbl(), b = L.find(p => p.grp === 'fl' && p.cyl && p.cyl.ax === 'v' && p.cyl.r < 0.2); return b.cyl.a[0] - c.bb(c.named(L, 'Flip panel'))[0][0] } },
  'outfeed-3':     { tol: 1, fn: c => { const L = c.tbl(); return c.bb(c.named(L.filter(p => p.grp === 'c3'), 'Shelves 3 and 4'))[0][1] - c.bb(c.named(L, 'Tray end (bench side)'))[0][1] } },
  'support-3':     { tol: 0.5, fn: c => c.span(c.named(c.tbl().filter(p => p.grp === 'c3'), 'Shelves 3 and 4'), 0) },
  'head-max-h':    { tol: T0, fn: c => c.span(c.named(c.tbl(), 'Miter saw head'), 2) },
};

// joint checks
exports.verify = {
  // "Even 3″ open, a drawer hits the shelf below partway through the fold"
  'drawer-fold-hit': { keys: ['drawer-fold-hit'], fn: (c, v) => { c.O.dr = v[0]; let hit = false; for (let d = 0; d <= 90 && !hit; d += 1) hit = c.X.hits(c.P(d, 0)).size > 0; c.O.dr = 0; return hit ? null : `a drawer ${v[0]}″ open folds without hitting anything, but the text says it hits` } },
  // the upside-down saw profile limits: a saw exactly at the limits must fold clear, and one 1″ taller must not
  'inv-profile': { keys: ['inv-prof-end', 'inv-prof-mid', 'inv-prof-mid-at', 'inv-prof-full-at'], fn: (c, v) => {
    const [hEnd, hMid, atMid, atFull] = v, full = c.span(c.named(c.tbl(), 'Miter saw base'), 2) + c.span(c.named(c.tbl(), 'Miter saw head'), 2);
    const prof = add => [[0, atMid, hEnd + add], [atMid, atFull, hMid + add], [atFull, atFull + 8, full + add]];
    const ok = add => c.foldClearWithProfile(prof(add));
    const errs = []; if (!ok(0)) errs.push('a saw exactly at the stated upside-down limits hits shelf 1 while folding');
    if (ok(1)) errs.push('a saw 1″ taller than the stated upside-down limits still folds clear, so the limits are looser than the text says');
    return errs.length ? errs.join('; ') : null } },
};
