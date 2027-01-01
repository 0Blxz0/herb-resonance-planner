const TYPES = ['強攻', '敏攻', '控制', '輔助'];
const SIDE = [0, 1, 2, 3, 4, 5, 6, 8, 10, 13, 18];                       // 大草 used on one side at 0級 to 10級: each level costs 1 1 1 1 1 1 2 2 3 5
const SIDE_POINTS = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 8: 14, 10: 16, 13: 27, 18: 50 };
const sideRoom = s => s >= 18 ? 10 : s >= 8 ? 6 : s >= 4 ? 2 : 0;         // 小草 that fit beside it
const Y_ROOM = [0, 6, 12, 18, 24, 27, 30];                                // 小草 beside 幽香, split evenly

// First page: the least 小草 that reaches the target, for every amount of 相思, 幽香 and 大草.
function firstPage(target) {
  const best = new Map();
  for (const a of SIDE) for (const b of SIDE) {
    if (b > a) continue;
    const bonus = [];                                                     // 小草 amounts that give 1 extra point
    let at = 0;
    for (const s of [a, b]) if (s >= 8) bonus.push(at += 3, at += 3);
    bonus.push(at += 10, at += 10);
    for (let x = 0; x <= 2; x++) for (let y = 0; y <= 6; y++) {
      const base = x * 15 + y * 4 + SIDE_POINTS[a] + SIDE_POINTS[b], room = 20 + [0, 6, 9][x] + Y_ROOM[y] + sideRoom(a) + sideRoom(b);
      for (let d = 0; d <= room; d++) {
        const score = base + d + bonus.filter(s => d >= s).length;
        if (score < target) continue;
        const id = x + ',' + y + ',' + (a + b), old = best.get(id);
        if (!old || d < old.d) best.set(id, { x, y, c: a + b, d, score, sides: [a, b] });
        break;
      }
    }
  }
  return [...best.values()];
}

// ---------- The second page (化境) and the third (歸真).
// Points for +1 to +10階. A herb is worth 相思 15, 望穿 8, 天鵝 8, 幽香 4, 大草 1 and 小草 1, so a level is worth the herbs it costs.
// These values fit the calculator 清念算簿, and a board tried in the game: 相思 1, 幽香 2, 望穿 2 and 小草 12 give 2 stages, 小草 10 don't.
const STAGE = [0, 25, 50, 75, 100, 130, 160, 198, 235, 280, 325], POINTS = { x: 15, y: 4, w: 8, t: 8, c: 1, d: 1 };
const pointsOf = p => { let v = 0; for (const h in POINTS) v += POINTS[h] * (p[h] || 0); return v; }, stageOf = p => STAGE.filter(v => v <= pointsOf(p)).length - 1;
// Herbs used up to each level.
const upTo = l => l.reduce((a, v) => [...a, a[a.length - 1] + v], [0]);
const BIG = upTo([2, 2, 2, 2, 2, 2, 2, 4, 4, 5]), RING = upTo([2, 2, 2, 3, 5]), HAND = upTo([2, 3, 5]), TOP = upTo([1, 1, 2, 2]), LEAF = upTo([1, 2, 2]), LEAF3 = upTo([1, 2, 3]);   // 大草; 小草; 小草 beside 大草; 望穿; 幽香; on the third page 望穿, 天鵝 and 幽香
// Each page falls apart into groups of slots that don't depend on each other. One row for every way to fill a group, with its levels in `at`.
// A herb behind a 小草 slot needs that slot on level 1, 3 and 5 for its own levels 1, 2 and 3; behind the slot beside 大草 it needs the same level.
const GROUPS = (() => {
  const g = {}, row = (o, at) => ({ x: 0, y: 0, w: 0, t: 0, c: 0, d: 0, ...o, at }), pairs = cap => { const l = []; for (let a = 0; a <= cap; a++) for (let b = 0; b <= a; b++) l.push([a, b]); return l; };
  const behind = v => v >= 5 ? 3 : v >= 3 ? 2 : v ? 1 : 0;
  const love = third => {                                                    // 相思 with a 小草 on both sides, and 幽香 (third page: 望穿) behind those
    const l = [row({}, { x: 0, arm: [0, 0], up: [0, 0], top: 0 })];
    for (let x = 1; x <= 3; x++) for (const [a, b] of pairs([0, 2, 4, 5][x])) for (let p = 0; p <= behind(a); p++) for (let q = 0; q <= behind(b); q++) for (let top = 0; top <= (third ? 0 : [0, 1, 2, 4][x]); top++)
      l.push(third ? row({ x, w: LEAF3[p] + LEAF3[q], d: RING[a] + RING[b] }, { x, arm: [a, b], up: [p, q], top }) : row({ x, y: LEAF[p] + LEAF[q], w: TOP[top], d: RING[a] + RING[b] }, { x, arm: [a, b], up: [p, q], top }));
    return l;
  };
  const side = leaf => { const l = []; for (let c = 0; c <= 10; c++) for (let h = 0; h <= Math.min(3, c >> 1); h++) for (let y = 0; y <= h; y++) l.push(row({ y: leaf[y], c: BIG[c], d: HAND[h] }, { c, h, y })); return l; };
  const flower = (h, cost, cap) => cost.flatMap((n, v) => pairs(cap[v]).map(([a, b]) => row({ [h]: n, d: RING[a] + RING[b] }, { v, s: [a, b] })));
  g.love2 = love(false); g.side2 = side(LEAF); g.low = flower('w', TOP, [0, 1, 2, 3, 5]);                          // 望穿 at the bottom, between two 小草
  g.free = pairs(5).map(([a, b]) => row({ d: RING[a] + RING[b] }, { s: [a, b] }));                                // two 小草 in a row
  g.love3 = love(true); g.side3 = side(LEAF3); g.swan = flower('t', LEAF3, [0, 2, 4, 5]);                          // 天鵝 between two 小草
  for (const k in g) for (const r of g[k]) r.v = pointsOf(r);
  return g;
})();
// The levels of a whole page from the rows of its groups. Pairs are [right, left].
const layout2 = ([f0, f1, w, k0, k1, l]) => ({ x: l.at.x, w: w.at.v, top: l.at.top, up: l.at.up, low: [k0.at.y, k1.at.y], c: [k0.at.c, k1.at.c], hand: [k0.at.h, k1.at.h], arm: l.at.arm, side: w.at.s, inner: [f0.at.s[0], f1.at.s[0]], outer: [f0.at.s[1], f1.at.s[1]] });
const layout3 = ([s0, s1, k0, k1, l]) => ({ x: l.at.x, up: l.at.up, arm: l.at.arm, c: [k0.at.c, k1.at.c], hand: [k0.at.h, k1.at.h], low: [k0.at.y, k1.at.y], t: [s0.at.v, s1.at.v], ring: [s0.at.s, s1.at.s] });
// How high levels are. Levels 0 and 1 are free, 2 counts 1, and each level above that eight times as much as the one before.
const high = v => v > 1 ? 8 ** (v - 2) : 0, strain = p => p ? Object.values(p.at).flat(2).reduce((s, v) => s + high(v), 0) : 0;
const place2 = p => p.at;

const fullSides = p => (p.sides[0] === 18) + (p.sides[1] === 18);
// 10階 can be reached without high levels, which only a 武魂 of a high 資質 can take: 大草 stays at 5 and 小草 at 3 or less there.
let loose = false;                                                       // true: every level, only for when that saves 自選
const modest = at => Object.entries(at).every(([k, v]) => [v].flat(2).every(n => n <= (RINGS.has(k) ? 3 : 5)));
const RINGS = new Set(['arm', 's', 'h', 'hand', 'side', 'inner', 'outer', 'ring']);                             // the 小草 slots in a layout
// Second pages for 10階. Of the many to choose from, solveHerbs() first goes through those with the lowest levels and the usual ones, which is quick. solveDeep() then looks at the others too.
const USUAL = new Set(['0,0,2', '0,0,4', '0,0,6', '1,0,1', '1,2,0', '1,0,3', '1,2,2', '2,0,2', '2,2,1', '2,3,0', '3,0,0', '0,6,0', '0,3,0']), LOW = 8;
// All pages that gain `level` stages with as little 小草 as possible. 相思 needs both levels of 相思 on the first page. sides: how many sides have 大草 on level 10 there, because only behind those it can be used here.
function secondPage(level, xFull, sides) {
  const need = STAGE[level], none = l => l.slice(0, 1), few = {};
  const lean = l => { const m = new Map(); for (const r of l) { if (r.v > need + 9 || !loose && !modest(r.at)) continue; const s = Object.values(r.at).flat(2).reduce((a, v) => a + high(v), 0), id = [r.x, r.y, r.w, r.c, r.d].join(), o = m.get(id); if (!o || s < o.s) m.set(id, { ...r, s, of: [r] }); } return [...m.values()]; };
  const list = (k, open = true) => few[k + open] ||= lean(open ? GROUPS[k] : none(GROUPS[k]));
  let all = [{ x: 0, y: 0, w: 0, c: 0, d: 0, v: 0, s: 0, of: [] }];
  for (const l of [list('free'), list('free'), list('low'), list('side2', sides > 0), list('side2', sides > 1), list('love2', xFull)]) {
    const m = new Map();
    for (const a of all) for (const b of l) {
      const v = a.v + b.v; if (v > need + 9) continue;
      const s = a.s + b.s, x = a.x + b.x, y = a.y + b.y, w = a.w + b.w, c = a.c + b.c, d = a.d + b.d, id = (((x * 32 + y) * 32 + w) * 128 + c) * 128 + d, o = m.get(id);
      if (!o || s < o.s) m.set(id, { x, y, w, c, d, v, s, of: [...a.of, b.of[0]] });
    }
    all = [...m.values()];
  }
  const best = new Map();
  for (const p of all) if (p.v >= need) { const id = [p.x, p.y, p.w, p.c].join(), o = best.get(id); if (!o || p.d < o.d) best.set(id, p); }
  return [...best.values()].filter(p => loose || p.s <= LOW || USUAL.has([p.x, p.y, p.w].join()) || p.c >= 16).map(({ x, y, w, c, d, of }) => ({ x, y, w, c, d, at: layout2(of) }));
}

// Drop builds that need at least as much of everything as another one.
function pareto(list) {
  const kept = [];
  list.sort((a, b) => a.x + a.y + a.w + a.c + a.d - (b.x + b.y + b.w + b.c + b.d));
  for (const a of list) if (!kept.some(b => b.x <= a.x && b.y <= a.y && b.w <= a.w && b.c <= a.c && b.d <= a.d)) kept.push(a);
  return kept;
}
const buildCache = {};
// kind: 'one' = first page only, 'two' = uses the second page, 'any' = either. x…d are totals over both pages.
function buildsFor(mode, kind) {
  const id = mode + kind + (loose ? '+' : '');
  if (buildCache[id]) return buildCache[id];
  // Every pair of pages as numbers first: only the few that are kept become builds.
  const from = [], num = [], ease = new Map(), add = (one, two, base) => { const s = strain(two); from.push([one, two, base, s]); ease.set(s, 0); num.push(one.x + (two?.x || 0), one.y + (two?.y || 0), two?.w || 0, one.c + (two?.c || 0), one.d + (two?.d || 0)); };
  if (kind !== 'two') for (const p of firstPage(mode === 'mix' ? 175 : +mode)) add(p, undefined, 10);
  if (kind !== 'one') for (const [target, level] of [[140, 1], [108, 2]]) {
    const pages = {};
    for (const p of firstPage(target)) { const xf = p.x === 2, cf = fullSides(p); for (const s of pages[[xf, cf]] ||= pareto(secondPage(level, xf, cf))) add(p, s, 10 - level); }
  }
  [...ease.keys()].sort((a, b) => a - b).forEach((s, i) => ease.set(s, i));
  // In order of the herbs they take, of those that take as many the lowest levels first. A build that needs at least as much of everything as an earlier one is dropped.
  const n = from.length, v = Int32Array.from(num), top = [0, 1, 2, 3].map(h => { let m = 0; for (let i = h; i < v.length; i += 5) if (v[i] > m) m = v[i]; return m + 1; }), [, Y, W, C] = top, S = ease.size * n;
  const line = Float64Array.from(from, (f, i) => (v[5 * i] + v[5 * i + 1] + v[5 * i + 2] + v[5 * i + 3] + v[5 * i + 4]) * S + ease.get(f[3]) * n + i).sort(), least = new Int16Array(top[0] * Y * W * C).fill(32767), out = [];   // least: the fewest 小草 so far for up to that much 大草
  for (const k of line) {
    const i = k % n, q = 5 * i, x = v[q], y = v[q + 1], w = v[q + 2], c = v[q + 3], d = v[q + 4]; let drop = false;
    for (let a = x; a >= 0 && !drop; a--) for (let b = y; b >= 0 && !drop; b--) for (let e = w, at = ((a * Y + b) * W + w) * C + c; e >= 0; e--, at -= C) if (least[at] <= d) { drop = true; break; }
    if (drop) continue;
    for (let at = ((x * Y + y) * W + w) * C + c, end = at - c + C; at < end; at++) if (least[at] > d) least[at] = d;
    const [one, two, base, strain] = from[i];
    out.push(two ? { x, y, w, c, d, t: 0, base, level: 10 - base, top: 0, one, two, strain } : { x, y, w, t: 0, c, d, base, level: 0, top: 0, one, strain });
  }
  return buildCache[id] = out;
}

const flat = set => set.flat5 ||= { n: set.length, d5: Float64Array.from(set.flatMap(o => [o.x, o.y, o.w, o.c, o.d])) };
const NONE = 32767, LATE = 'late', aloneCache = {}, THIN = 250, LEAD = 400, SPARE = 300;                 // SPARE: how long to look for a plan that uses less, once it is settled what has to be opened
const USE = { x: 1, y: 1, w: 5, c: 10, d: 3 };                             // when the stock is enough: how much using one of each herb counts
const WORTH = { x: 15, y: 4, w: 8, c: 1, d: 1 };                         // 大草 and 小草: one 自選 each. The others: roughly how much 小草 it takes to replace one
/* job: { mode: '48'|'73'|'108'|'175'|'mix', own: {x, y, w, types: [{c, d}×4]}, count: [4],
          second: [4: how many builds use the second page, null = free],
          rank: {x, y, w, c, d}: 1 = run short of it first … 5 = protect it most. The same number counts equally. 6 = cannot run short,
          box: {c, d}: 大草自選 and 小草自選 owned; each gives one herb of any type,
          total: how many builds in all, when the planner may choose the split. count is then the least for each type,
          cap: [4] the most for each type (optional, only used with total),
          bar: types that must not need any 自選 (optional),
          less: {t, k, far} (optional): each 自選 for type t counts k times, k whole. far: also those that aren't owned,
          lacks (optional): known from another run that the stock alone isn't enough (unsure: only assumed). least: the smallest shortage known to be possible,
          most (optional): only a plan that owes at most this much is wanted (owe: what a plan opens and still lacks, as returned),
          plain (optional): first look for the smallest shortage as if no 自選 were owned. If those owned cover it, nothing opens fewer. }
   Order of importance: nothing missing after opening the 自選 owned, then fewest 自選 opened. After that a short look for a plan that uses less.
   Each step up in rank makes a herb count three times as much;
   one that cannot run short counts so much that it only does when every plan would. A herb still missing counts as much as opening 100.
   Returns exact: false if time ran out before the plan was proven best, and none: true if it is proven that the stock alone isn't enough. */
// The most 武魂 a type may have when the planner chooses the split.
const capOf = (job, t) => Math.min(job.total, job.cap?.[t] ?? Infinity);
/* Of a long list, the builds that are among the best n for some price of each herb, and the best many for each of the prices given. */
function shortList(set, n, prices, many, also = []) {
  if (set.length < 400) return set;
  const top = (p, n) => { const v = Float64Array.from(set, o => p[0] * o.x + p[1] * o.y + p[2] * o.w + p[3] * o.c + p[4] * o.d), line = Float64Array.from(v).sort()[n - 1], l = []; for (let i = 0; i < v.length && l.length < n; i++) if (v[i] <= line) l.push(i); return l; };
  const keep = new Set(set.tops ||= [4, 15, 45].flatMap(x => [1, 4, 11].flatMap(y => [3, 8, 22].flatMap(w => [.6, 1, 3.3].flatMap(c => top([x, y, w, c, 1], n))))));
  for (const p of prices) for (const i of top(p, many)) keep.add(i);
  set.forEach((o, i) => { if (also.some(b => b.x === o.x && b.y === o.y && b.w === o.w && b.c === o.c && b.d === o.d)) keep.add(i); });
  return [...keep].sort((a, b) => a - b).map(i => set[i]);
}

function solveExact(job, seconds = 25, onBetter) {
  let begin = Date.now();
  // A split that already adds up to the total is a fixed split, which is quicker to solve.
  if (job.total && job.count.reduce((a, b) => a + b, 0) === job.total) job = { ...job, total: 0, second: job.count.map(n => n > 1 && job.mode === 'mix' ? null : 0) };
  const { own } = job, box = { c: job.box?.c || 0, d: job.box?.d || 0 }, FAR = box.c || box.d ? 100 : 1, FINE = FAR > 1 ? 10 : 1;
  let end = begin + seconds * 400;                                        // moved later for the second stage
  const N = job.total || 0, parts = [];                                   // N > 0: the planner chooses the split
  job.count.forEach((n, t) => {
    const top = N ? capOf(job, t) : n;                                    // the most builds this type may have
    if (!n && !N || !top) return;
    const k = N ? null : job.mode === 'mix' ? job.second[t] : 0;
    const steps = N ? Array(top).fill('any') : k === null ? Array(n).fill('any') : [...Array(k).fill('two'), ...Array(n - k).fill('one')];
    parts.push({ t, n, top, own: own.types[t], steps: steps.map(s => { const set = buildsFor(job.mode, job.mode === 'mix' ? s : 'one'); return job.thin?.[t]?.get(set) || set; }) });
  });
  if (N && parts.reduce((s, p) => s + p.top, 0) < N) return { plan: null, short: Infinity, exact: true, none: true };
  // One weight per herb: 相思, 幽香, 望穿, then 大草 and 小草 for each type.
  const R = 3 + parts.length * 2, have = [own.x, own.y, own.w, ...parts.flatMap(p => [p.own.c, p.own.d])];
  const herb = i => i < 3 ? 'xyw'[i] : i % 2 ? 'c' : 'd';
  const use = have.map((_, i) => USE[herb(i)]);
  const open = {}, gone = {};                                             // price of opening one 自選, and of one herb still missing
  Object.keys(WORTH).forEach(h => { const k = Math.min(job.rank[h], 5), p = WORTH[h] * 3 ** (k - 1) * FINE; gone[h] = p * FAR * (job.rank[h] > 5 ? 200 : 1); open[h] = box[h] ? p : gone[h]; });
  const barred = i => i > 2 && !!job.bar?.includes(parts[(i - 3) >> 1].t);  // no 自選 for this type: running short counts as much as for a herb that cannot run short
  const tilt = have.map((_, i) => i > 2 && job.less?.t === parts[(i - 3) >> 1].t ? (job.less.k - 1) * (job.less.far ? gone : open)[herb(i)] : 0);
  const miss = have.map((_, i) => gone[herb(i)] * (barred(i) && job.rank[herb(i)] < 6 ? 200 : 1) + tilt[i]);   // 大草 and 小草 are adjusted in step 2

  // Cheapest builds under the weights, and how much those would use in total.
  function cheapest(m) {
    const used = new Float64Array(R), low = [], pick = [];
    parts.forEach((p, i) => {
      const [a, b, w] = m, c = m[3 + 2 * i], d = m[4 + 2 * i];
      let last, v, at;
      pick.push([]);
      low.push(p.steps.map(set => {
        if (set !== last) {
          const f = flat(set), { n, d5 } = f;
          let k = 0; v = Infinity;
          for (let j = 0, q = 0; j < n; j++, q += 5) { const z = a * d5[q] + b * d5[q + 1] + w * d5[q + 2] + c * d5[q + 3] + d * d5[q + 4]; if (z < v) { v = z; k = j; } }
          at = set[k]; last = set;
        }
        pick[i].push(at);
        return v;
      }));
    });
    const add = (i, o, n) => { used[0] += n * o.x; used[1] += n * o.y; used[2] += n * o.w; used[3 + 2 * i] += n * o.c; used[4 + 2 * i] += n * o.d; };
    let sum = 0;
    if (!N) {
      low.forEach((l, i) => l.forEach((v, s) => { sum += v; add(i, pick[i][s], 1); }));
      return { sum, used };
    }
    // The minimum of every type first, the others as cheap as their limits allow.
    const each = low.map(l => l[0]);
    let left = N;
    parts.forEach((p, i) => { sum += p.n * each[i]; left -= p.n; add(i, pick[i][0], p.n); });
    for (const i of parts.map((_, i) => i).sort((p, q) => each[p] - each[q])) { const n = Math.min(left, parts[i].top - parts[i].n); sum += n * each[i]; left -= n; add(i, pick[i][0], n); }
    return { sum, used };
  }
  /* Best weights, from a small linear program that allows fractions of builds (simplex, adding builds as needed).
     goal: 'use' = least herbs used within the stock, 'short' = least missing, 'fit' = smallest share of the stock,
     'tie' = least used when S may be missing (rate: what one missing herb is then worth),
     'pool' = least missing with shared 自選 (pool: what one missing 大草 and 小草 then cost). */
  function weights(goal, S) {
    const sets = [], caps = [];                                           // which builds count towards which row; caps: rows for the most of a type
    let M = R;
    const need = [], total = N ? M++ : -1;
    if (N) need[total] = N;
    const top = Math.max(...miss), B = goal === 'tie' ? M++ : -1;           // B: the row that limits how much is missing
    if (B >= 0) need[B] = S / top + 1e-7;
    const pools = goal === 'pool' ? { c: M++, d: M++ } : null;
    if (pools) for (const h in pools) need[pools[h]] = box[h] + 1e-7;
    parts.forEach((p, i) => {
      if (N) { const rows = [total]; if (p.n) { need[M] = p.n; rows.push(M++); } if (p.top < N) { need[M] = p.top + 1e-7; caps[M] = true; rows.push(M++); } sets.push({ i, set: p.steps[0], rows }); }
      else for (const set of new Set(p.steps)) { need[M] = p.steps.filter(q => q === set).length; sets.push({ i, set, rows: [M++] }); }
    });
    const BIG = 1e6, HUGE = Math.max(BIG, goal === 'short' || pools ? 1e3 * top : 0), base = goal === 'use' || goal === 'tie' ? use : have.map(() => 0), extra = goal === 'tie' ? have.map(() => 0) : goal === 'short' ? miss : pools ? have.map((_, i) => barred(i) ? miss[i] : open[herb(i)] + tilt[i]) : have.map(() => BIG);
    let rate = 0;
    const pool = {};
    const inv = Array.from({ length: M }, (_, r) => Float64Array.from({ length: M }, (_, c) => +(r === c))), price = new Float64Array(M), at = new Float64Array(M);
    for (let r = 0; r < M; r++) { at[r] = r < R ? (goal === 'fit' ? 0 : have[r]) + 1e-7 * (r + 1) : need[r]; price[r] = r < R ? 0 : HUGE; }
    let m = null;
    for (let turn = 0; turn < 600; turn++) {
      const pi = new Float64Array(M);
      for (let r = 0; r < M; r++) if (price[r]) for (let c = 0; c < M; c++) pi[c] += price[r] * inv[r][c];
      m = base.map((v, r) => v - pi[r]);                                  // weights including the current shadow prices
      if (B >= 0) rate = Math.max(0, -pi[B] / top);
      if (pools) for (const h in pools) pool[h] = Math.min(gone[h], Math.max(open[h], Math.round(open[h] - pi[pools[h]])));
      let best = -1e-7, col = null;
      const offer = (v, make) => { if (v < best) { best = v; col = make; } };
      for (const { i, set, rows } of sets) {
        const { n, d5 } = flat(set), [a, b, w] = m, c = m[3 + 2 * i], d = m[4 + 2 * i];
        let v = Infinity, k = 0;
        for (let j = 0, q = 0; j < n; j++, q += 5) { const z = a * d5[q] + b * d5[q + 1] + w * d5[q + 2] + c * d5[q + 3] + d * d5[q + 4]; if (z < v) { v = z; k = q; } }
        offer(v - rows.reduce((x, r) => x + pi[r], 0), () => {
          const a = new Float64Array(M); a[0] = d5[k]; a[1] = d5[k + 1]; a[2] = d5[k + 2]; a[3 + 2 * i] = d5[k + 3]; a[4 + 2 * i] = d5[k + 4]; for (const r of rows) a[r] = 1;
          return [a, base[0] * a[0] + base[1] * a[1] + base[2] * a[2] + base[3 + 2 * i] * a[3 + 2 * i] + base[4 + 2 * i] * a[4 + 2 * i]];
        });
      }
      const unit = (r, v) => { const a = new Float64Array(M); a[r] = v; return a; };
      for (let r = 0; r < M; r++) {
        if (r < R) { offer(-pi[r], () => [unit(r, 1), 0]); const q = barred(r) ? undefined : pools?.[herb(r)]; offer(extra[r] + pi[r] - (B >= 0 ? pi[B] * miss[r] / top : 0) - (q ? pi[q] : 0), () => { const a = unit(r, -1); if (B >= 0) a[B] = miss[r] / top; if (q) a[q] = 1; return [a, extra[r]]; }); }   // left over, missing
        else if (r === pools?.c || r === pools?.d) { const h = r === pools.c ? 'c' : 'd'; offer(-pi[r], () => [unit(r, 1), 0]); offer(gone[h] - open[h] + pi[r], () => [unit(r, -1), gone[h] - open[h]]); }
        else if (r === B) offer(-pi[r], () => [unit(r, 1), 0]);
        else if (caps[r]) offer(-pi[r], () => [unit(r, 1), 0]);                                                       // fewer than the most
        else if (N && r !== total) offer(pi[r], () => [unit(r, -1), 0]);                                               // more than the minimum
      }
      if (goal === 'fit') offer(1 + have.reduce((x, v, r) => x + pi[r] * v, 0), () => { const a = new Float64Array(M); have.forEach((v, r) => a[r] = -v); return [a, 1]; });
      if (!col) break;
      const [a, c] = col(), dir = inv.map(row => row.reduce((x, v, k) => x + v * a[k], 0));
      let out = -1, ratio = Infinity;
      for (let r = 0; r < M; r++) if (dir[r] > 1e-9 && at[r] / dir[r] < ratio) { ratio = at[r] / dir[r]; out = r; }
      if (out < 0) break;
      const row = inv[out], f = dir[out];
      for (let k = 0; k < M; k++) row[k] /= f;
      at[out] = ratio; price[out] = c;
      for (let r = 0; r < M; r++) if (r !== out && dir[r]) { const g = dir[r]; for (let k = 0; k < M; k++) inv[r][k] -= g * row[k]; at[r] = Math.max(0, at[r] - g * ratio); }
    }
    if (pools) return pool;
    // Rounding or an early stop can't make the result wrong: the limit is worked out afresh for these weights.
    m = m.map((v, r) => Math.max(base[r], goal === 'short' ? Math.min(miss[r], v) : goal === 'tie' ? Math.min(use[r] + rate * miss[r], v) : v));
    return { m, rate, limit: cheapest(m).sum - m.reduce((x, v, r) => x + (v - base[r]) * have[r], 0) - (rate ? rate * S : 0) };
  }

  /* For each type: the least that k more builds can still cost once c 大草 and d 小草 are used, counting that type's own
     大草 and 小草 limits exactly and pricing the shared herbs at rates ls. Far sharper than plain weights.
     kind: 'use' = herbs used, 'hard' = only whether it fits, 'short' = herbs missing, 'tie' = herbs used plus rate per missing herb. */
  const potCache = {};
  function potential(kind, ls, cap, rate = 1) {
    const id = kind + ls + ',' + rate + (loose ? '+' : ''), old = potCache[id];
    if (old && old.cap.every((v, i) => v >= cap[i])) return old;
    const pot = potCache[id] = { ls, cap, parts: [] };
    parts.forEach((p, i) => {
      const ci = 3 + 2 * i, di = ci + 1, top = p.steps.length, tops = h => p.steps.map(set => set['max' + h] ??= Math.max(...set.map(b => b[h])));
      const upTo = h => { const o = [0]; tops(h).forEach((v, s) => o.push(o[s] + v)); return o; }, uc = upTo('c'), ud = upTo('d');
      const C1 = Math.min(cap[ci], uc[top]), D1 = Math.min(cap[di], ud[top]);
      let g = 1;                                                          // grid step: big tables are rounded in the safe direction
      while ((C1 / g + 1) * (D1 / g + 1) * top > 6e5) g++;
      const C = Math.floor(C1 / g), D = Math.floor(D1 / g), DD = D + 1, counts = kind === 'use' || kind === 'tie', pc = counts ? use[ci] : 0, pd = counts ? use[di] : 0, per = kind === 'short' ? 1 : kind === 'tie' ? rate : 0;
      const f = per ? (c, d) => per * (miss[ci] * Math.max(0, c - have[ci]) + miss[di] * Math.max(0, d - have[di])) : () => 0;
      let prev = new Float64Array((C + 1) * DD);
      if (per) for (let c = 0, at = 0; c <= C; c++) for (let d = 0; d <= D; d++, at++) prev[at] = f(c * g, d * g);
      const A = [prev], lists = new Map();
      const slim = set => {                                               // builds that matter once shared herbs are a single price
        if (lists.has(set)) return lists.get(set);
        const kept = [], by = new Map();
        for (const o of set) { const z = ls[0] * o.x + ls[1] * o.y + ls[2] * o.w + pc * o.c + pd * o.d, c = Math.floor(o.c / g), d = Math.floor(o.d / g), k = c * 512 + d; if (!(by.get(k)?.z <= z)) by.set(k, { c, d, z }); }
        for (const o of [...by.values()].sort((a, b) => a.z - b.z || a.c + a.d - b.c - b.d)) if (!kept.some(q => q.c <= o.c && q.d <= o.d)) kept.push(o);
        // Grouped by 大草, so a whole group can be skipped when even its best case is no improvement.
        kept.sort((a, b) => a.c - b.c || a.z - b.z);
        const start = kept.map((o, j) => j).filter(j => !j || kept[j].c !== kept[j - 1].c), G = start.map((from, j) => { const g = kept.slice(from, start[j + 1]); return { from, to: from + g.length, c: g[0].c, z: g[0].z, d: Math.min(...g.map(o => o.d)) }; });
        const l = { n: kept.length, z: Float64Array.from(kept, o => o.z), d: Int32Array.from(kept, o => o.d), k: Int32Array.from(kept, o => o.c * DD + o.d),
          m: G.length, from: Int32Array.from(G, g => g.from), to: Int32Array.from(G, g => g.to), gc: Int32Array.from(G, g => g.c), gd: Int32Array.from(G, g => g.d), gz: Float64Array.from(G, g => g.z), gk: Int32Array.from(G, g => g.c * DD + g.d) };
        lists.set(set, l);
        return l;
      };
      const one = set => { let v = Infinity; for (const o of set) if (o.c <= C1 && o.d <= D1) v = Math.min(v, ls[0] * o.x + ls[1] * o.y + ls[2] * o.w + pc * o.c + pd * o.d + f(o.c, o.d)); return v; };
      for (let k = 1; k <= top; k++) {
        if (Date.now() > end) { delete potCache[id]; throw LATE; }
        const { z, d: bd, k: bk, m, from, to, gc, gd, gz, gk } = slim(p.steps[top - k]), Ck = Math.min(C, Math.floor(uc[top - k] / g)), Dk = Math.min(D, Math.floor(ud[top - k] / g)), a = new Float64Array((C + 1) * DD).fill(Infinity);
        for (let c = Ck; c >= 0; c--) {
          let best = Infinity;
          for (let d = Dk, at = c * DD + Dk; d >= 0; d--, at--) {
            if (c < Ck && a[at + DD] < best) best = a[at + DD];
            const base = prev[at], mc = C - c, md = D - d;
            for (let g = 0; g < m && gc[g] <= mc; g++) {
              if (gz[g] + base >= best || gd[g] > md || gz[g] + prev[at + gk[g]] >= best) continue;
              for (let q = from[g], e = to[g]; q < e; q++) {
                if (bd[q] > md) continue;
                const v = z[q] + prev[at + bk[q]];
                if (v < best) best = v;
              }
            }
            a[at] = best;
          }
        }
        A.push(prev = a);
      }
      const need = Array((N || job.count.reduce((x, y) => x + y, 0)) + 1).fill(Infinity);
      if (!N) need[p.n] = A[p.n][0]; else for (let n = p.n; n <= top; n++) need[n] = n === 1 ? one(buildsFor(job.mode, 'one')) : A[n][0];
      pot.parts.push({ A, DD, C, D, g, need, value: (c, d) => pc * c + pd * d + f(c, d), pc, pd, slim: slim(p.steps[0]).n });
    });
    return pot;
  }

  /* Exact search over every plan that meets all the limits. limits: [{ m: weights, most: largest allowed weighted total }].
     cap: the most of each herb a plan may use. Returns the cheapest plan or null.
     With beam set, only that many of the most promising totals are kept after each build: quick, but not proven best. */
  function search(limits, cap, cost, beam, most, sharp = [], extra = null) {
    const all = N || parts.reduce((s, p) => s + p.n, 0);
    // Blending two limits gives a third that rules out more than either alone.
    const tests = limits.map(l => ({ m: l.m, most: l.most + 1e-6 }));
    if (tests.length === 2 && tests.every(t => t.most > 0)) tests.push({ m: tests[0].m.map((v, r) => v / tests[0].most + tests[1].m[r] / tests[1].most), most: 2 + 1e-9 });

    // need[i][n]: the least that n builds of type i add to the weighted total. Sharpened once the type has been searched.
    const lowest = (set, w) => { let v = Infinity; for (const o of set) { const q = w[0] * o.x + w[1] * o.y + w[2] * o.w + w[3] * o.c + w[4] * o.d; if (q < v) v = q; } return v; };
    const w5 = (t, i) => [t.m[0], t.m[1], t.m[2], t.m[3 + 2 * i], t.m[4 + 2 * i]];
    const single = N && buildsFor(job.mode, 'one');
    for (const t of tests) t.need = parts.map((p, i) => {
      const w = w5(t, i), out = Array(all + 1).fill(Infinity);
      if (!N) { let v = 0, last, low; for (const set of p.steps) { if (set !== last) low = lowest(last = set, w); v += low; } out[p.n] = v; return out; }
      const v = lowest(p.steps[0], w);
      for (let n = p.n; n <= p.top; n++) out[n] = n === 1 ? lowest(single, w) : n * v;
      return out;
    });
    const join = (a, b) => { const o = Array(all + 1).fill(Infinity); a.forEach((v, i) => { if (v < Infinity) for (let j = 0; i + j <= all; j++) if (v + b[j] < o[i + j]) o[i + j] = v + b[j]; }); return o; };
    const none = [0, ...Array(all).fill(Infinity)];
    const pots = sharp.map(({ kind, ls, most, rate }) => { const p = potential(kind, ls, cap, rate); return { ls, most: most + 1e-6, parts: p.parts, need: p.parts.map(q => [...q.need]) }; });
    const others = (t, i) => t.need.reduce((o, v, j) => j === i ? o : join(o, v), none);
    if ([...tests, ...pots].some(t => t.need.reduce(join, none)[all] > t.most)) return null;

    // Lead with the limit that leaves the fewest builds worth trying.
    if (tests.length > 1) {
      for (const t of tests) {
        t.width = 0;
        parts.forEach((p, i) => {
          const w = w5(t, i), rest = others(t, i), set = p.steps[0], low = lowest(set, w);
          let gap = 0;
          for (let n = 1; n <= all; n++) if (t.need[i][n] < Infinity) gap = Math.max(gap, t.most - rest[all - n] - t.need[i][n]);
          for (const o of set) if (w[0] * o.x + w[1] * o.y + w[2] * o.w + w[3] * o.c + w[4] * o.d - low <= gap) t.width++;
        });
      }
      tests.sort((a, b) => a.width - b.width);
    }
    const every = [...tests, ...pots];                                    // after sorting: grow() reports in this order
    let work = 0;                                                         // give up after most steps, if set
    const max = (steps, f) => { let v = 0; for (const set of steps) v += set['max' + f] ??= Math.max(...set.map(b => b[f])); return v; };

    // Every worthwhile total for type i after each build in steps. final(n) says which build counts can end there.
    function grow(i, steps, final) {
      const X = Math.min(cap[0], max(steps, 'x')) + 1, Y = Math.min(cap[1], max(steps, 'y')) + 1, W = Math.min(cap[2], max(steps, 'w')) + 1, C = Math.min(cap[3 + 2 * i], max(steps, 'c')) + 1, D = Math.min(cap[4 + 2 * i], 32000);
      const sx = W * Y * C, sy = W * C, sw = C, size = X * sx, top = steps.length;
      const sparse = size > 1.2e8;                  // huge table: use a map instead
      const same = steps.every(q => q === steps[0]);
      const T = tests.map(t => {
        const w = w5(t, i), rest = others(t, i), lows = [];
        let last, low; for (const set of steps) { if (set !== last) low = lowest(last = set, w); lows.push(low); }
        const sum = [0]; lows.forEach((v, s) => sum.push(sum[s] + v));
        const gap = sum.map((v, n) => n && final(n) ? t.most - rest[all - n] - v : -Infinity);   // room to spare if type i ends with n builds
        // Largest allowed weighted total after s builds, if it ends there / if more follow.
        return { w, lows, sum, gap, end: gap.map((g, n) => g + sum[n]), more: gap.map((_, s) => Math.max(-Infinity, ...gap.slice(s + 1)) + sum[s]) };
      });
      const L = T[0], [a, b, w, c, d] = L.w, low = L.lows[0];
      // The order of builds doesn't matter, so take them from cheapest to dearest: the first s of n then use at most s/n of the room.
      if (same) L.more = L.gap.map((_, s) => Math.min(L.more[s], L.sum[s] + Math.max(-Infinity, ...L.gap.map((g, n) => n > s ? g * s / n : -Infinity)) + 1e-9));
      const PT = pots.map(t => ({ ...t.parts[i], ls: t.ls, most: t.most, rest: others(t, i) }));
      let keys = Float64Array.of(0), ds = Int16Array.of(0), g = null, m = 0, V, K, BX, BY, BW, BC, BD, last = null;
      const layers = [{ keys, ds }], run = { i, steps, layers, sx, sy, sw, Y, W, C };
      for (let s = 0; s < top; s++) {
        const set = steps[s], done = steps.slice(0, s + 1), Cs = Math.min(C, max(done, 'c') + 1);
        if (set !== last) {
          const wide = Math.max(...L.gap) + L.lows[s];
          const sorted = set.map(o => ({ o, v: a * o.x + b * o.y + w * o.w + c * o.c + d * o.d })).filter(({ o, v }) => v <= wide && o.x < X && o.y < Y && o.w < W && o.c < C && o.d <= D).sort((p, q) => p.v - q.v);
          m = sorted.length; last = set;
          V = Float64Array.from(sorted, q => q.v); K = Float64Array.from(sorted, q => q.o.x * sx + q.o.y * sy + q.o.w * sw + q.o.c);
          [BX, BY, BW, BC, BD] = ['x', 'y', 'w', 'c', 'd'].map(h => Int32Array.from(sorted, q => q.o[h]));
        }
        if (!g) g = sparse ? new Map() : new Int16Array(size); else if (sparse) g.clear();   // stores NONE - 小草, so 0 = empty
        const n = s + 1;
        // What can still follow from each amount of 大草 and 小草 used by this type.
        const Q = PT.map(({ A, DD, C, D, g, ls, most, rest, pc, pd }) => {
          const Cn = Math.min(C, Math.floor((Cs - 1) / g)), stop = new Float64Array((Cn + 1) * DD).fill(-1), more = new Float64Array((Cn + 1) * DD).fill(-1), Dn = Math.min(D, Math.floor(max(done, 'd') / g));   // room left for shared herbs
          for (let k = 0; n + k <= top; k++) {
            if (!final(n + k) || rest[all - n - k] === Infinity) continue;
            const a = A[k], left = most - rest[all - n - k], to = k ? more : stop;
            for (let c = 0; c <= Cn; c++) for (let d = 0, at = c * DD; d <= Dn; d++, at++) if (left - a[at] > to[at]) to[at] = left - a[at];
          }
          const any = more.map((v, j) => Math.max(v, stop[j]));
          return { stop, more, any, g, DD, pc, pd, a: ls[0], b: ls[1], c: ls[2] };
        });
        const ends = [];                                                  // [builds still to add, room] for each count it can end at
        for (let n = s + 1; n <= top; n++) if (L.gap[n] > -Infinity) ends.push([n - s, L.gap[n]]);
        const [q0, q1] = Q, price = q => q && Float64Array.from({ length: m }, (_, j) => q.a * BX[j] + q.b * BY[j] + q.c * BW[j] + q.pc * BC[j] + q.pd * BD[j]), Z0 = price(q0), Z1 = price(q1);
        let x0 = X, x1 = -1, y0 = Y, y1 = -1, w0 = W, w1 = -1, c0 = C, c1 = -1;       // the part of the table in use
        for (let j = 0; j < keys.length; j++) {
          if (!(j & 255) && (most && (work += 256) > most || Date.now() > end || sparse && g.size > 3e6)) throw LATE;
          const key = keys[j], dd = ds[j], x = Math.floor(key / sx), y = Math.floor(key / sy) % Y, ww = Math.floor(key / sw) % W, cc = key % C;
          const over = a * x + b * y + w * ww + c * cc + d * dd - L.sum[s];
          let room = -Infinity, q = 0;
          for (const [n, r] of ends) { const v = same ? (r - over) / n : r - over; if (v > room) room = v; }
          room += L.lows[s] + 1e-9;
          if (same && s) {                                                // the next build is at least as dear as the average so far
            const from = over / s + low - 1e-6;
            let lo = 0, hi = m;
            while (lo < hi) { const h = (lo + hi) >> 1; V[h] < from ? lo = h + 1 : hi = h; }
            q = lo;
          }
          const zs = Q.map(q => q.a * x + q.b * y + q.c * ww + q.pc * cc + q.pd * dd), z0 = zs[0], z1 = zs[1];
          const mx = X - x, my = Y - y, mw = W - ww, mc = C - cc, md = D - dd;
          for (; q < m && V[q] <= room; q++) {
            if (BD[q] > md || BX[q] >= mx || BY[q] >= my || BW[q] >= mw || BC[q] >= mc) continue;
            const v = dd + BD[q], nc = cc + BC[q];
            if (q0 && z0 + Z0[q] > q0.any[Math.floor(nc / q0.g) * q0.DD + Math.floor(v / q0.g)]) continue;
            if (q1 && z1 + Z1[q] > q1.any[Math.floor(nc / q1.g) * q1.DD + Math.floor(v / q1.g)]) continue;
            const at = key + K[q], u = NONE - v;
            if (sparse) { if (u > (g.get(at) ?? 0)) g.set(at, u); }
            else if (u > g[at]) {
              g[at] = u;
              const nx = x + BX[q], ny = y + BY[q], nw = ww + BW[q];
              if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny; if (nw < w0) w0 = nw; if (nw > w1) w1 = nw; if (nc < c0) c0 = nc; if (nc > c1) c1 = nc;
            }
          }
        }
        // Keep only totals that no other total beats on every herb, and that still meet every limit.
        const k3 = T.length, [t0, t1, t2] = T, e0 = t0.end[n], m0 = t0.more[n];
        let nk = [], nd = [], nf = [];                                    // nf: 1 = can end here, 2 = can continue
        const check = (at, x, y, ww, cc, v) => {
          const z = a * x + b * y + w * ww + c * cc + d * v;
          let f = (z <= e0 ? 1 : 0) | (z <= m0 ? 2 : 0);
          for (let k = 1; f && k < k3; k++) { const t = T[k], u = t.w, z = u[0] * x + u[1] * y + u[2] * ww + u[3] * cc + u[4] * v; if (z > t.end[n]) f &= 2; if (z > t.more[n]) f &= 1; }
          if (f && q0) { const z = q0.a * x + q0.b * y + q0.c * ww + q0.pc * cc + q0.pd * v, p = Math.floor(cc / q0.g) * q0.DD + Math.floor(v / q0.g); if (z > q0.stop[p]) f &= 2; if (z > q0.more[p]) f &= 1; }
          if (f && q1) { const z = q1.a * x + q1.b * y + q1.c * ww + q1.pc * cc + q1.pd * v, p = Math.floor(cc / q1.g) * q1.DD + Math.floor(v / q1.g); if (z > q1.stop[p]) f &= 2; if (z > q1.more[p]) f &= 1; }
          if (f) { nk.push(at); nd.push(v); nf.push(f); }
        };
        if (sparse) for (const at of [...g.keys()].sort((a, b) => a - b)) check(at, Math.floor(at / sx), Math.floor(at / sy) % Y, Math.floor(at / sw) % W, at % C, NONE - g.get(at));
        else {
          for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let ww = w0; ww <= w1; ww++) {
            let at = x * sx + y * sy + ww * sw + c0, left = 0;
            for (let cc = c0; cc <= c1; cc++, at++) {                     // the table is turned into "least 小草 at or below" as we go
              let near = left;
              if (ww > w0 && g[at - sw] > near) near = g[at - sw];
              if (y > y0 && g[at - sy] > near) near = g[at - sy];
              if (x > x0 && g[at - sx] > near) near = g[at - sx];
              const u = g[at];
              if (u > near) { check(at, x, y, ww, cc, NONE - u); left = u; } else g[at] = left = near;
            }
          }
          for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let ww = w0; ww <= w1; ww++) { const at = x * sx + y * sy + ww * sw; g.fill(0, at + c0, at + c1 + 1); }
        }
        if (!nk.length) break;
        if (beam && nk.length > beam) {
          const slack = Float64Array.from(nk, (at, j) => {
            const x = Math.floor(at / sx), y = Math.floor(at / sy) % Y, ww = Math.floor(at / sw) % W, cc = at % C;
            let v = Infinity;
            if (Q.length) { Q.forEach((q, h) => { const p = Math.floor(cc / q.g) * q.DD + Math.floor(nd[j] / q.g); v = Math.min(v, (q.any[p] - q.a * x - q.b * y - q.c * ww - q.pc * cc - q.pd * nd[j]) / PT[h].most); }); return v; }
            for (const t of T) { const lim = Math.max(t.end[n], t.more[n]), u = t.w; v = Math.min(v, (lim - u[0] * x - u[1] * y - u[2] * ww - u[3] * cc - u[4] * nd[j]) / (Math.abs(lim) + 1e-9)); }
            return v;
          });
          const line = Float64Array.from(slack).sort()[nk.length - beam], tied = nk.map((_, j) => j).filter(j => slack[j] >= line);
          let stay = tied;
          if (tied.length > beam * 1.5) {                                 // many are equally promising: keep the ones that take the least of what is scarce
            const k = w5({ m: tieBy ||= fit.map((v, r) => v + use[r] * 2e-3 * Math.max(...fit.map((v, r) => v / use[r]))) }, i), uses = j => { const at = nk[j]; return k[0] * Math.floor(at / sx) + k[1] * (Math.floor(at / sy) % Y) + k[2] * (Math.floor(at / sw) % W) + k[3] * (at % C) + k[4] * nd[j]; }, u = nk.map((_, j) => slack[j] > line ? -1 : slack[j] === line ? uses(j) : Infinity), cut = Float64Array.from(u).sort()[beam - 1];
            stay = tied.filter(j => u[j] <= cut);
          }
          nk = stay.map(j => nk[j]); nd = stay.map(j => nd[j]); nf = stay.map(j => nf[j]);
        }
        // Everything is kept for rebuilding the plan, but only totals that can continue are built on.
        layers.push({ keys: Float64Array.from(nk), ds: Int16Array.from(nd), nf });
        if (final(n)) PT.forEach(({ value, ls }, k) => {
          let v = Infinity;
          for (let j = 0; j < nk.length; j++) if (nf[j] & 1) { const at = nk[j], z = ls[0] * Math.floor(at / sx) + ls[1] * (Math.floor(at / sy) % Y) + ls[2] * (Math.floor(at / sw) % W) + value(at % C, nd[j]); if (z < v) v = z; }
          run.need ||= []; (run.need[k + tests.length] ||= [])[n] = v;
        });
        if (final(n)) tests.forEach((t, k) => {
          const u = T[k].w;
          let v = Infinity;
          for (let j = 0; j < nk.length; j++) if (nf[j] & 1) { const at = nk[j], z = u[0] * Math.floor(at / sx) + u[1] * (Math.floor(at / sy) % Y) + u[2] * (Math.floor(at / sw) % W) + u[3] * (at % C) + u[4] * nd[j]; if (z < v) v = z; }
          run.need ||= []; (run.need[k] ||= [])[n] = v;
        });
        const go = nf.map((f, j) => f & 2 ? j : -1).filter(j => j >= 0);
        if (!go.length) break;
        keys = Float64Array.from(go, j => nk[j]); ds = Int16Array.from(go, j => nd[j]);
      }
      return run;
    }

    // Types with the least herbs first: they are quick to search and narrow down the rest.
    const order = parts.map((_, i) => i).sort((p, q) => cap[3 + 2 * p] + cap[4 + 2 * p] - cap[3 + 2 * q] - cap[4 + 2 * q]);
    const runs = parts.map(() => []);
    for (const i of order) {
      const p = parts[i];
      if (N) {
        if (p.n < 2) runs[i].push([grow(i, [single], n => n === 1), 1, 1]);   // a single build of a type can't use the second page
        if (p.top > 1) runs[i].push([grow(i, p.steps, n => n > 1 && n >= p.n), 2, p.top]);
      } else runs[i].push([grow(i, p.steps, n => n === p.n), p.n, p.n]);
      every.forEach((t, k) => {
        for (const [run, from, to] of runs[i]) for (let n = from; n <= to; n++) if (n >= p.n) t.need[i][n] = run.need?.[k]?.[n] ?? Infinity;
      });
      if (every.some(t => t.need.reduce(join, none)[all] > t.most)) { return null; }
      if (every.some(t => t.need.reduce(join, none)[all] > t.most)) return null;
    }
    // Collapse 大草 and 小草 into one cost for each amount of shared herbs.
    const fronts = parts.map((p, i) => {
      const groups = [], U = tests.map(t => ({ u: w5(t, i), rest: others(t, i), most: t.most }));
      const PU = pots.map(t => ({ ls: t.ls, f: t.parts[i].value, rest: others(t, i), most: t.most }));
      if (N && !p.n && [...U, ...PU].every(t => t.rest[all] <= t.most)) groups[0] = [{ n: 0, x: 0, y: 0, w: 0, c: 0, d: 0, C: 0, D: 0, cost: 0 }];
      for (const [run, from, to] of runs[i]) for (let n = from; n <= to; n++) {
        const l = run.layers[n];
        if (n < p.n || !l) continue;
        const cells = new Map(), { sx, sy, sw, Y, W, C } = run;
        let mx = 0, my = 0, mw = 0;
        for (let j = 0; j < l.keys.length; j++) {
          if (!(l.nf[j] & 1)) continue;
          const at = l.keys[j], dd = l.ds[j], cc = at % C, cell = (at - cc) / C, x = Math.floor(at / sx), y = Math.floor(at / sy) % Y, w = cell % W;
          let ok = true;
          for (const { u, rest, most } of U) if (u[0] * x + u[1] * y + u[2] * w + u[3] * cc + u[4] * dd > most - rest[all - n]) { ok = false; break; }
          if (ok) for (const { ls, f, rest, most } of PU) if (ls[0] * x + ls[1] * y + ls[2] * w + f(cc, dd) > most - rest[all - n]) { ok = false; break; }
          if (!ok) continue;
          const v = cost(3 + 2 * i, cc) + cost(4 + 2 * i, dd), old = cells.get(cell);
          if (extra) {                                                    // shared 自選: what each type is short of has to be added up later
            const e = { n, x, y, w, c: cc, d: dd, cost: v, run, C: Math.max(0, cc - have[3 + 2 * i]), D: Math.max(0, dd - have[4 + 2 * i]), used: use[3] * cc + use[4] * dd };
            if (!old) cells.set(cell, [e]);
            else if (!old.some(o => o.C <= e.C && o.D <= e.D && o.used <= e.used)) cells.set(cell, [...old.filter(o => !(e.C <= o.C && e.D <= o.D && e.used <= o.used)), e]);
            continue;
          }
          if (!old) { cells.set(cell, { n, x, y, w, c: cc, d: dd, cost: v, run }); if (x > mx) mx = x; if (y > my) my = y; if (w > mw) mw = w; }
          else if (v < old.cost) { old.c = cc; old.d = dd; old.cost = v; }
        }
        if (!cells.size) continue;
        if (extra) { groups[n] = [...cells.values()].flat().sort((p, q) => p.cost - q.cost); continue; }
        const A = my + 1, B = mw + 1, least = new Float64Array((mx + 1) * A * B).fill(Infinity), mine = [];
        for (const e of cells.values()) least[(e.x * A + e.y) * B + e.w] = e.cost;
        for (let x = 0, at = 0; x <= mx; x++) for (let y = 0; y <= my; y++) for (let w = 0; w <= mw; w++, at++) {
          const near = Math.min(x ? least[at - A * B] : Infinity, y ? least[at - B] : Infinity, w ? least[at - 1] : Infinity);
          if (least[at] < near) mine.push(cells.get((x * Y + y) * W + w)); else least[at] = near;
        }
        groups[n] = mine.sort((p, q) => p.cost - q.cost);
      }
      return { i, t: p.t, groups };
    });
    if (fronts.some(f => !f.groups.some(Boolean))) return null;

    // Combine the types, biggest last: the last one only has to complete the best plan.
    fronts.sort((p, q) => p.groups.reduce((s, g) => s + g.length, 0) - q.groups.reduce((s, g) => s + g.length, 0));
    const least = fronts.map(f => Array.from({ length: all + 1 }, (_, n) => f.groups[n]?.[0].cost ?? Infinity)), after = [none];
    for (let i = fronts.length - 1; i > 0; i--) after.unshift(join(least[i], after[0]));   // after[i][m]: least cost of m builds from the types after i
    let total = [{ n: 0, x: 0, y: 0, w: 0, cost: 0, back: null }], limit = found ? found.cost : Infinity, best = null;
    if (extra) fronts.forEach((f, fi) => {
      const end3 = fi === fronts.length - 1, next = new Map();
      total.forEach((a, ai) => {
        if (!(ai & 63) && Date.now() > end || next.size > 1e6) throw LATE;
        f.groups.forEach((g, m) => {
          const n = a.n + m;
          if (n > all) return;
          const room = limit - after[fi][all - n];
          for (const e of g) {
            const cheap = a.cost + e.cost;                                // 大草 and 小草 only
            if (cheap >= room) break;
            const x = a.x + e.x, y = a.y + e.y, w = a.w + e.w;
            if (x > cap[0] || y > cap[1] || w > cap[2]) continue;
            const v = cheap + cost(0, x) + cost(1, y) + cost(2, w), C = (a.C || 0) + e.C, D = (a.D || 0) + e.D;
            if (v + (C > box.c || D > box.d ? extra(Math.max(C, box.c), Math.max(D, box.d)) : 0) >= room) continue;
            if (end3) { const real = v + extra(C, D); if (real < limit) { limit = real; best = { x, y, w, cost: real, back: a, pick: e }; } continue; }
            const id = ((((n * 256 + x) * 512 + y) * 256 + w) * 1024 + C) * 2048 + D, old = next.get(id);
            if (!old || cheap < old.cost) next.set(id, { n, x, y, w, C, D, cost: cheap, back: a, pick: e });
          }
        });
      });
      total = [...next.values()];
      if (beam && total.length > beam) { const rate = e => e.cost + cost(0, e.x) + cost(1, e.y) + cost(2, e.w) + extra(Math.max(e.C, box.c), Math.max(e.D, box.d)) + after[fi][all - e.n]; total = total.map(e => [rate(e), e]).sort((p, q) => p[0] - q[0]).slice(0, beam).map(p => p[1]); }
    });
    else fronts.forEach((f, fi) => {
      const end3 = fi === fronts.length - 1, ns = f.groups.flatMap((g, n) => g ? [n] : []), size = q => f.groups.reduce((m, g) => g ? g.reduce((m, e) => Math.max(m, e[q]), m) : m, 0);
      const G = ns.map(n => { const g = f.groups[n]; return { n, g, v: Float64Array.from(g, e => e.cost), x: Int32Array.from(g, e => e.x), y: Int32Array.from(g, e => e.y), w: Int32Array.from(g, e => e.w) }; });
      if (end3) {
        // Most promising first: once even the cheapest finish can't beat the best plan so far, nothing after it can.
        const low = Float64Array.from(total, a => a.cost + cost(0, a.x) + cost(1, a.y) + cost(2, a.w) + (f.groups[all - a.n]?.[0].cost ?? Infinity)), line = Array.from(total.keys()).sort((p, q) => low[p] - low[q]);
        for (let li = 0; li < line.length; li++) {
          if (!(li & 255) && Date.now() > end) throw LATE;
          const a = total[line[li]];
          if (low[line[li]] >= limit) break;
          for (const g of G) {
            if (a.n + g.n !== all) continue;
            for (let q = 0; q < g.v.length; q++) {
              const c = a.cost + g.v[q];
              if (c >= limit) break;
              const x = a.x + g.x[q], y = a.y + g.y[q], w = a.w + g.w[q];
              if (x > cap[0] || y > cap[1] || w > cap[2]) continue;
              const v = c + cost(0, x) + cost(1, y) + cost(2, w);
              if (v < limit) { limit = v; best = { x, y, w, cost: v, back: a, pick: g.g[q] }; }
            }
          }
        }
        return;
      }
      const top = q => total.reduce((m, e) => Math.max(m, e[q]), 0) + size(q);
      let X = Math.min(cap[0], top('x')) + 1, Y = Math.min(cap[1], top('y')) + 1, W = Math.min(cap[2], top('w')) + 1;
      const counts = [...new Set(total.flatMap(a => ns.map(n => a.n + n)))].filter(n => n <= all && after[fi][all - n] < Infinity).sort((a, b) => a - b), slot = [];
      counts.forEach((n, k) => slot[n] = k);
      if (!beam && X * Y * W * counts.length > 3e7) throw LATE;
      while (X * Y * W * counts.length > 6e6 && beam) { X = Math.ceil(X * .9); Y = Math.ceil(Y * .9); W = Math.ceil(W * .9); }   // the quick pass may ignore plans that use very many shared herbs
      const sn = X * Y * W, v = new Float64Array(counts.length * sn).fill(Infinity), from = new Int32Array(v.length), pick = new Int32Array(v.length), next = [];
      for (let ai = 0; ai < total.length; ai++) {
        if (!(ai & 255) && Date.now() > end) throw LATE;
        const a = total[ai], base = a.cost + use[0] * a.x + use[1] * a.y + use[2] * a.w;
        for (const g of G) {
          const n = a.n + g.n, k = slot[n];
          if (k === undefined) continue;
          const room = limit - after[fi][all - n] - base;
          for (let q = 0; q < g.v.length && g.v[q] < room; q++) {
            const x = a.x + g.x[q], y = a.y + g.y[q], w = a.w + g.w[q];
            if (x >= X || y >= Y || w >= W) continue;
            const at = k * sn + (x * Y + y) * W + w, c = a.cost + g.v[q];
            if (c < v[at]) { v[at] = c; from[at] = ai; pick[at] = q; }
          }
        }
      }
      const low = new Float64Array(sn);
      counts.forEach((n, k) => {
        for (let x = 0, z = 0, at = k * sn; x < X; x++) for (let y = 0; y < Y; y++) for (let w = 0; w < W; w++, at++, z++) {
          const near = Math.min(x ? low[z - Y * W] : Infinity, y ? low[z - W] : Infinity, w ? low[z - 1] : Infinity);
          if (v[at] < near) { const a = total[from[at]]; next.push({ n, x, y, w, cost: v[at], back: a, pick: f.groups[n - a.n][pick[at]] }); low[z] = v[at]; } else low[z] = near;
        }
      });
      total = next;
    });
    if (!best) return null;
    const plan = [[], [], [], []], used = { x: best.x, y: best.y, w: best.w, types: TYPES.map(() => ({ c: 0, d: 0 })) }, bestCost = best.cost;
    for (const f of [...fronts].reverse()) {
      const e = best.pick, out = plan[f.t], left = { x: e.x, y: e.y, w: e.w, c: e.c, d: e.d };
      used.types[f.t] = { c: e.c, d: e.d };
      for (let s = e.n; s > 0; s--) {
        const { steps, layers, sx, sy, sw } = e.run, { keys, ds } = layers[s - 1], key = left.x * sx + left.y * sy + left.w * sw + left.c;
        const b = steps[s - 1].find(b => {
          if (b.x > left.x || b.y > left.y || b.w > left.w || b.c > left.c || b.d > left.d) return false;
          const want = key - (b.x * sx + b.y * sy + b.w * sw + b.c);
          let lo = 0, hi = keys.length - 1;
          while (lo < hi) { const m = (lo + hi) >> 1; keys[m] < want ? lo = m + 1 : hi = m; }
          return keys[lo] === want && ds[lo] === left.d - b.d;
        });
        out.push(b); for (const h in left) left[h] -= b[h];
      }
      out.sort((a, b) => a.level - b.level || b.c - a.c || b.x - a.x || b.y - a.y);
      best = best.back;
    }
    return { plan, used, cost: bestCost };
  }

  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), fit = weights('fit').m, BEAM = 300;
  let found = null, none = false, tieBy = null;                                         // none: proven that no plan fits the stock
  const attempt = f => { try { return f(); } catch (e) { if (e !== LATE) throw e; return LATE; } };
  const keep = r => { if (r && r !== LATE && (!found || r.cost < found.cost)) { found = r; onBetter?.({ ...r, short: Math.floor(r.cost / 1e6), exact: false, none, early: true }); } return r; };

  // 0. Plenty of everything: if the cheapest build can simply be repeated, nothing can beat that.
  const easy = () => {
    const share = parts.map(p => p.n);
    if (N) for (let left = N - share.reduce((a, b) => a + b, 0); left > 0; left--) {
      const open = share.map((n, i) => i).filter(i => share[i] < parts[i].top), one = open.find(i => share[i] === 1), by = (a, b) => share[a] - share[b];   // avoid leaving a type with a single build
      share[one ?? (left > 1 ? open.filter(i => parts[i].top > 1).sort(by)[0] : undefined) ?? open.sort((a, b) => by(b, a))[0]]++;
    }
    const plan = [[], [], [], []], u = have.map(() => 0);
    parts.forEach((p, i) => {
      const steps = N ? Array(share[i]).fill(share[i] === 1 ? buildsFor(job.mode, 'one') : p.steps[0]) : p.steps, cost = o => use[0] * o.x + use[1] * o.y + use[2] * o.w + use[3 + 2 * i] * o.c + use[4 + 2 * i] * o.d;
      for (const set of steps) { const o = set.reduce((a, b) => cost(b) < cost(a) ? b : a); plan[p.t].push(o); u[0] += o.x; u[1] += o.y; u[2] += o.w; u[3 + 2 * i] += o.c; u[4 + 2 * i] += o.d; }
      plan[p.t].sort((a, b) => a.level - b.level);
    });
    const total = u.reduce((s, v, i) => s + v * use[i], 0);
    if (u.some((v, i) => v > have[i]) || total > cheapest(use).sum) return null;
    const types = TYPES.map(() => ({ c: 0, d: 0 }));
    parts.forEach((p, i) => types[p.t] = { c: u[3 + 2 * i], d: u[4 + 2 * i] });
    return { plan, used: { x: u[0], y: u[1], w: u[2], types }, cost: total, short: 0, exact: true, none: false };
  };
  const quick = easy();
  if (quick) return quick;
  const alone = (p, box) => {
    const id = JSON.stringify([job.mode, own.x, own.y, own.w, p.t, p.n, p.own, job.second[p.t], job.rank, job.less, job.bar, box]);
    return aloneCache[loose + id] ||= solveExact({ ...job, count: job.count.map((n, t) => t === p.t ? n : 0), box, part: true, thin: undefined, start: undefined, plain: false, lacks: false, least: 0, most: undefined }, 2);
  };
  const floorFor = box => parts.length < 2 ? 0 : parts.reduce((v, p) => { const r = alone(p, box); return v + (r.exact ? r.owe || r.short || 0 : 0); }, 0);
  const miss0 = [...miss];
  let prices = null;                                                      // what each herb is worth under this stock
  const priced = () => prices ||= (() => {
    const now = [...miss]; miss0.forEach((v, i) => miss[i] = v);
    const S = Math.max((job.low || 0) * FINE * FAR, Math.ceil(weights('short').limit)), l = [weights('fit').m, weights('short').m, weights('tie', S).m, weights('tie', S * 1.5).m].map(m => { const k = 2e-3 * Math.max(...m.map((v, r) => v / use[r])); return m.map((v, r) => v + k * use[r]); });
    now.forEach((v, i) => miss[i] = v);
    return l;
  })();
  // The exact search on a short list of promising builds: quickly finds a plan that is as good as the best, or nearly.
  const real = ({ used: u }) => { let v = 0, C = 0, D = 0; [u.x, u.y, u.w].forEach((n, i) => v += gone['xyw'[i]] * Math.max(0, n - have[i])); parts.forEach((p, i) => { const c = Math.max(0, u.types[p.t].c - p.own.c), d = Math.max(0, u.types[p.t].d - p.own.d); C += c; D += d; v += c * tilt[3 + 2 * i] + d * tilt[4 + 2 * i]; }); return v + open.c * Math.min(C, box.c) + gone.c * Math.max(0, C - box.c) + open.d * Math.min(D, box.d) + gone.d * Math.max(0, D - box.d); };
  let quickened = false;
  const canQuicken = () => !N && !!job.start && !job.thin && !job.bar && !quickened;
  const shortSets = near => { const thin = {}; parts.forEach((p, i) => thin[p.t] = new Map([...new Set(p.steps)].map(set => [set, shortList(set, 1, priced().map(m => [m[0], m[1], m[2], m[3 + 2 * i], m[4 + 2 * i]]), THIN, [...(alone(p, box).plan?.[p.t] || []), ...near.plan[p.t]])]))); return thin; };
  const quicker = near => {
    if (!canQuicken()) return null;
    quickened = true;
    const thin = shortSets(near);
    const { owe, short, ...r } = solveExact({ ...job, start: near, thin, lacks: true, plain: false, most: undefined }, Math.min(6, seconds / 2));
    return r.plan && real(r) < real(near) - 1e-6 ? r : null;
  };
  // For a fixed split: what each type lacks when it has all the shared herbs to itself (together they can't lack less), and a plan close to the best to start from.
  if (!N && !job.part && !job.start && parts.every(p => job.mode !== 'mix' || job.second[p.t] === (p.n > 1 ? null : 0))) {
    const all = floorFor(box), low = FAR > 1 && all ? floorFor({ c: 0, d: 0 }) : all;
    if (low > 0) { if (FAR === 1 && job.most !== undefined && low > job.most) return { plan: null, short: Infinity, exact: true, none: true }; job = { ...job, lacks: true, least: Math.max(job.least || 0, low), low }; }
    if (job.most === undefined) {                                         // with a limit the answer is mostly no, and finding that out needs no start
    const cheap = [[], [], [], []], good = o => 15 * o.x + 4 * o.y + 8 * o.w + 2 * o.c + o.d, each = h => [0, 1, 2, 3].map(t => { const i = parts.findIndex(p => p.t === t); return open[h] + (i < 0 ? 0 : (barred(3 + 2 * i) ? 200 * gone[h] : 0) + tilt[3 + 2 * i + (h === 'd')]); }), starts = [cheap];
    parts.forEach(p => cheap[p.t] = p.steps.map(set => set.reduce((a, b) => good(b) < good(a) ? b : a)));
    if (parts.length > 1) { const own = [[], [], [], []]; if (parts.every(p => { const r = alone(p, box); return r.plan && (own[p.t] = r.plan[p.t]); })) starts.unshift(own); }
    const fit1 = (own, thin, seconds) => solveExact({ ...job, own, thin, box: { c: 0, d: 0 }, less: undefined, bar: undefined, start: undefined, plain: false, lacks: false, least: 0, low: 0, most: 0, part: true }, seconds);
    let near = null, roomy = null;
    for (const start of starts) { const r = nearby(job, start, { c: each('c'), d: each('d'), over: { c: gone.c - open.c, d: gone.d - open.d }, miss: gone }, 120); if (!near || r.score < near.score) near = r; }
    { const { owe, score, ...r } = near; near = r; }
    job = { ...job, start: near };
    onBetter?.({ ...near, exact: false, none: !!job.lacks, early: true });
    const reach = all && real(near) > all + 1e-6 && weights('short').limit <= low * FINE * FAR + 1e-6;   // or else the shared herbs alone already make them lack more
    if (reach) {
      // If all types fit together once each gets just what it lacks on its own, nothing can beat that.
      const o = roomy = { x: own.x, y: own.y, w: own.w, types: own.types.map(v => ({ ...v })) };
      const ready = parts.every(p => { const u = alone(p, box).used; if (!u) return false; for (const h of 'xyw') o[h] += Math.max(0, u[h] - own[h]); for (const h of 'cd') o.types[p.t][h] = Math.max(o.types[p.t][h], u.types[p.t][h]); return true; });
      if (!ready) roomy = null;
      const r = ready && fit1(o, undefined, 4);
      if (r && r.plan && real(r) < real(near) - 1e-6) { near = { plan: r.plan, used: r.used, cost: r.cost }; job = { ...job, start: near }; onBetter?.({ ...near, exact: false, none: true, early: true }); }
    }
    if (reach && !job.bar && real(near) > all + 1e-6) {
      // The same when one type lacks both 大草 and 小草 and could lack more of one and less of the other for the same price.
      const [p, more] = parts.filter(p => roomy && (roomy.types[p.t].c > p.own.c || roomy.types[p.t].d > p.own.d));
      if (p && !more && !job.less && 'xyw'.split('').every(h => roomy[h] === own[h])) {
        const c = roomy.types[p.t].c, d = roomy.types[p.t].d, thin = shortSets(near), late = Date.now() + 1500;
        for (let k = 1; k < 25 && Date.now() < late && real(near) > all + 1e-6; k++) for (const n of [k, -k]) {
          const types = own.types.map((v, t) => t === p.t ? { c: c + n, d: d - n } : v), used = { x: 0, y: 0, w: 0, types };
          if (types[p.t].c < p.own.c || types[p.t].d < p.own.d || real({ used: { ...used, types: types.map((v, t) => t === p.t ? v : { c: 0, d: 0 }) } }) > all + 1e-6) continue;
          const r = fit1({ x: own.x, y: own.y, w: own.w, types }, thin, 1);
          if (r.plan && real(r) < real(near) - 1e-6) { near = { plan: r.plan, used: r.used, cost: r.cost }; job = { ...job, start: near }; onBetter?.({ ...near, exact: false, none: true, early: true }); break; }
        }
      }
    }
    }
  }
  // That plan, with its cost counted the way the search does it.
  const begun = f => { const u = [job.start.used.x, job.start.used.y, job.start.used.w, ...parts.flatMap(p => [job.start.used.types[p.t].c, job.start.used.types[p.t].d])]; return { ...job.start, u, cost: u.reduce((v, n, i) => v + f(i, n), 0) }; };

  // 1. A plan within the stock that uses the least. Start at the theoretical limit and widen.
  const shared = m => [m[0], m[1], m[2]], bill = m => m[0] * have[0] + m[1] * have[1] + m[2] * have[2], sum3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const count = N || job.count.reduce((a, b) => a + b, 0);
  const floorOf = pot => { let o = [0, ...Array(count).fill(Infinity)]; for (const p of pot.parts) { const q = Array(count + 1).fill(Infinity); o.forEach((v, i) => { if (v < Infinity) for (let j = 0; i + j <= count; j++) q[i + j] = Math.min(q[i + j], v + p.need[j]); }); o = q; } return o[count]; };
  if (!job.lacks && cheapest(fit).sum <= dot(fit, have) + 1e-9) {
    const t = weights('use'), spare = t.m.reduce((s, v, i) => s + (v - use[i]) * have[i], 0), cost = (i, u) => use[i] * u;
    const room = Math.max(0, dot(t.m, have) - spare - t.limit);            // widest gap that can matter
    const ls = shared(t.m), extra = bill(t.m) - sum3(use, have), lf = shared(fit);
    let fits = [];
    if (job.start) { const { u, ...r } = begun(cost); if (u.every((v, i) => v <= have[i])) found = r; }                     // it fits: how little it uses hardly matters
    const go = (gap, beam, most) => { if (found) end = Math.min(end, Date.now() + SPARE); return keep(attempt(() => search([{ m: t.m, most: t.limit + gap + spare }, { m: fit, most: dot(fit, have) }], have, cost, beam, most, [{ kind: 'use', ls, most: t.limit + gap + extra }, ...fits]))); };
    const low = attempt(() => floorOf(potential('use', ls, have)) - extra);
    if (low === Infinity || low !== LATE && low - t.limit > room + 1e-6) none = true;
    else {
      const from = low === LATE ? 0 : Math.max(0, low - t.limit);          // no plan can use less than this
      const settled = gap => found && found.cost <= t.limit + gap + 1e-6;
      // Widen step by step. The first tries are cheap and usually settle it.
      let gap = Math.min(room, from + 8);
      while (go(gap, 0, 2e4) !== LATE) {
        if (settled(gap)) return { ...found, short: 0, exact: true };
        if (gap >= room) { none = true; break; }
        gap = Math.min(from + (gap - from) * 4, found ? found.cost - t.limit : Infinity, room);
      }
      if (!found && !none) {
        fits = [{ kind: 'hard', ls: lf, most: bill(fit) }];
        if (attempt(() => floorOf(potential('hard', lf, have))) > bill(fit) + 1e-6) none = true; else go(room, BEAM);
      }
      if (!none) for (; ; gap = Math.min(from + (gap - from) * 4, room)) {
        if (found) gap = Math.min(gap, found.cost - t.limit);
        if (go(gap) === LATE) { if (found) return { ...found, short: 0, exact: true }; break; }
        if (settled(gap)) return { ...found, short: 0, exact: true };
        if (gap >= room) { none = !found; break; }
      }
    }
  } else none = true;
  const over = exact => ({ plan: null, short: Infinity, exact, none });   // no plan within job.most
  if (job.most === 0) return over(none);
  if (FAR > 1 && job.plain) {
    const r = solveExact({ ...job, box: { c: 0, d: 0 }, plain: false, lacks: true, unsure: !none, least: job.low || 0, most: job.most && Math.floor(job.most / FINE) }, seconds * .8);
    if (!r.plan) { if (r.exact && job.most) return over(true); }   // opening one costs at least FINE times what a missing herb counts there
    else {
      const at = h => parts.reduce((v, p) => v + Math.max(0, r.used.types[p.t][h] - p.own[h]), 0), C = at('c'), D = at('d');
      if (r.used.x <= own.x && r.used.y <= own.y && r.used.w <= own.w && C <= box.c && D <= box.d) return { ...r, owe: open.c * C + open.d * D, none };
    }
  }
  // 2. Not enough, as far as is known: find the smallest shortage, then the least used. This would also find a plan with no shortage.
  end = begin + seconds * 1000;
  const cost = (i, u) => use[i] * u + Math.max(0, u - have[i]) * 1e6 * miss[i], pooled = FAR > 1;
  const wide = gap => have.map((v, i) => v + Math.floor(gap / miss[i])), short = () => found ? Math.floor(found.cost / 1e6) : Infinity;
  let t, f2, rates, first;
  const prepare = () => {
    for (const k in potCache) if (k.startsWith('short')) delete potCache[k];
    t = weights('short');
    const scale = Math.min(...fit.map((v, i) => v ? miss[i] / v : Infinity));
    f2 = fit.map(v => v * scale);
    rates = t.limit > 0 ? shared(t.m) : shared(f2);
    // The smallest shortage that is still possible. The tables only cover plans short by at most gap, so they can't rule out more than that.
    first = Math.max(none && !job.unsure ? 1 : 0, pooled ? 0 : job.least || 0, Math.ceil(t.limit - 1e-6));
    for (let gap = first * 2 + 20; gap < 1e13; gap *= 4) {
      const low = attempt(() => floorOf(potential('short', rates, wide(gap))) - bill(rates));
      if (low === LATE) break;
      first = Math.max(first, Math.ceil(Math.min(low, gap + 1) - 1e-6));
      if (low <= gap) break;
    }
  };
  const near = (gap, beam, cap = wide(gap), extra = null) => attempt(() => search([{ m: f2, most: dot(f2, have) + gap }, { m: t.m, most: dot(t.m, have) + gap }], cap, cost, beam, 0, [{ kind: 'short', ls: rates, most: bill(rates) + gap }], extra));

  // Shared 自選: opening one is cheap until they run out, and then a missing herb is dear. Search with one fixed price in between:
  // that price less a constant is never more than the real one, so a plan where both agree is the best there is.
  const price = { c: gone.c, d: gone.d };
  const away = (h, n) => open[h] * Math.min(n, box[h]) + gone[h] * Math.max(0, n - box[h]) - price[h] * n + (price[h] - open[h]) * box[h];
  const extra = (C, D) => (away('c', C) + away('d', D)) * 1e6;
  const lack = r => { let C = 0, D = 0; parts.forEach((p, i) => { const u = r.used.types[p.t]; C += Math.max(0, u.c - have[3 + 2 * i]); D += Math.max(0, u.d - have[4 + 2 * i]); }); return [C, D]; };
  const offset = () => (price.c - open.c) * box.c + (price.d - open.d) * box.d;
  const total5 = r => [r.used.x, r.used.y, r.used.w, ...parts.flatMap(p => [r.used.types[p.t].c, r.used.types[p.t].d])].reduce((v, u, i) => v + cost(i, u), 0);
  let best = null;                                                        // best by the real price: { r, real }
  const rate = r => { const real = total5(r) + extra(...lack(r)) - offset() * 1e6; if (!best || real < best.real - 1e-3) { best = { r, real }; onBetter?.({ ...r, exact: false, none, early: true }); } };
  const note = r => { if (!pooled) return keep(r); if (r && r !== LATE) { if (!found || r.cost < found.cost) found = r; rate(r); } return r; };
  if (pooled) {
    const cuts = [], set = p => { Object.assign(price, p); have.forEach((_, i) => { if (i > 2 && !barred(i)) miss[i] = price[herb(i)] + tilt[i]; }); };
    const steps = h => box[h] ? Array.from({ length: 61 }, (_, k) => Math.round(open[h] * (gone[h] / open[h]) ** (k / 60))).filter((v, k, a) => v !== a[k - 1]) : [gone[h]];
    let pick = weights('pool');
    // Each round finds a plan for the current price, and the plans so far show which price to try next.
    for (let round = 0; round < 8; round++) {
      set(pick); prepare();
      if (!round && job.start) rate(begun(cost));
      if (job.most && first > job.most + offset() + 1e-6) return over(true);
      let r = null;
      const b = job.start && begun(cost), at = b ? Math.floor(b.cost / 1e6) : Infinity;
      if (at <= first) r = b;                                             // the plan to start from is already as good as it can get
      else for (let gap = first, tries = 0; !r; gap = Math.ceil(gap * 1.25) + FINE) r = near(gap, 400) || (at <= gap || b && ++tries > 7 ? b : null);
      if (b && r !== LATE && b.cost < r.cost) r = b;
      if (r === LATE) break;
      rate(r);
      const [C, D] = lack(r);
      cuts.push({ C, D, v: Math.max(0, r.used.x - have[0]) * miss[0] + Math.max(0, r.used.y - have[1]) * miss[1] + Math.max(0, r.used.w - have[2]) * miss[2]
        + parts.reduce((v, p, i) => v + Math.max(0, r.used.types[p.t].c - have[3 + 2 * i]) * tilt[3 + 2 * i] + Math.max(0, r.used.types[p.t].d - have[4 + 2 * i]) * tilt[4 + 2 * i], 0) });
      if (extra(C, D) < 1) break;
      let top = -Infinity, next = pick;
      for (const c of steps('c')) for (const d of steps('d')) {
        let v = Infinity;
        for (const q of cuts) v = Math.min(v, q.v + c * (q.C - box.c) + d * (q.D - box.d));
        v += open.c * box.c + open.d * box.d;
        if (v > top + 1e-6) { top = v; next = { c, d }; }
      }
      if (next.c === pick.c && next.d === pick.d) break;
      pick = next;
    }
  }
  prepare();
  const last = exact => {
    if (pooled) return best ? { ...best.r, owe: Math.floor(best.real / 1e6 + 1e-6), exact, none } : { plan: null, exact, none };
    return found ? { ...found, short: short(), owe: short(), exact, none: exact ? short() > 0 : none } : { plan: null, short: Infinity, exact, none };
  };
  // When no single price settles it: look at everything that could still beat the best plan so far.
  const sweep = () => {
    end = begin + seconds * 400;
    const real = () => Math.floor(best.real / 1e6) + offset();
    if (!N && !job.thin && !job.part && floorFor(box) >= Math.floor(best.real / 1e6)) {
      // Each type alone already needs this much, so nothing opens or misses less. What is left: the plan that uses the least.
      const gap = real(), most = wide(gap).map((v, i) => i < 3 ? v : Math.min(v, have[i] + box[herb(i)] + Math.floor(Math.max(0, best.real / 1e6) / gone[herb(i)])));
      found = { cost: best.real + offset() * 1e6 };
      end = Math.min(end, Date.now() + SPARE);
      const r = attempt(() => search([{ m: use, most: best.real - Math.floor(best.real / 1e6) * 1e6 }, { m: t.m, most: dot(t.m, have) + gap }], most, cost, 0, 0, [{ kind: 'short', ls: rates, most: bill(rates) + gap }], extra));
      if (r && r !== LATE) rate(r);
      return last(true);
    }
    for (let gap = first, step = FINE, t0 = Date.now(); ; step *= 2, t0 = Date.now()) {
      gap = Math.min(gap, real() - 1);                                    // only plans that open or miss less than the best so far
      const most = wide(gap).map((v, i) => i < 3 ? v : Math.min(v, have[i] + box[herb(i)] + Math.floor(Math.max(0, best.real / 1e6) / gone[herb(i)])));   // no type can lack more than all 自選 and what the best plan so far lacks
      found = { cost: real() * 1e6 };
      const e = end, lead = canQuicken();
      if (lead) end = Math.min(end, Date.now() + LEAD);
      const r = near(gap, 0, most, extra);
      end = e;
      if (r === LATE && lead) {                                           // not settled at once: a better plan first, it leaves less to search
        const t = Date.now(), q = quicker(best.r); if (q) rate(q);
        begin += Date.now() - t; return sweep();
      }
      if (r === LATE) return last(false);
      if (r) rate(r);
      if (real() - 1 <= gap) return last(true);
      gap = !N && Date.now() - t0 > 400 ? real() : gap + step;                  // a slow round is worth doing only once more
    }
  };
  if (pooled && best && extra(...lack(best.r)) > 1) return sweep();
  found = null;
  if (job.start) { const { u, ...r } = begun(cost); note(r); }
  const done = exact => !exact || !pooled || extra(...lack(found)) < 1 ? last(exact) : sweep();
  if (job.most && !pooled) {
    if (first > job.most) return over(true);
    if (note(near(job.most, BEAM)) === LATE) return over(false);
    if (!found) { const r = note(near(job.most)); if (!r || r === LATE) return over(!r); }
  }
  for (let gap = first, tries = 0; short() > gap && (!found || tries++ < 3) && note(near(gap, BEAM)) !== LATE; gap = Math.ceil(gap * 1.4) + 1);
  // Prove that nothing gets by with a smaller shortage...
  for (let gap = first - 1, step = Math.max(1, Math.ceil(first * .004)), t0 = 0, took = 0; gap < short() - 1; step = Math.min(step * 2, Math.max(1, Math.ceil(gap * .04))), took = Date.now() - t0) {
    gap = Math.min(gap === first - 1 ? first : took > 250 ? gap + Math.max(step, open.c, open.d) : gap + step, short() - 1);   // slow rounds go up by a whole 自選 at a time
    t0 = Date.now();
    const e = end, lead = canQuicken() && !pooled;
    if (lead) end = Math.min(end, Date.now() + LEAD);
    let r = note(near(gap));
    end = e;
    if (r === LATE && lead) {                                             // the same here
      const t = Date.now(), q = quicker(found);
      if (q) { job = { ...job, start: q }; const { u, ...o } = begun(cost); note(o); }
      end += Date.now() - t; gap = Math.min(gap, short() - 1);
      r = gap < first ? null : note(near(gap));
    }
    if (r === LATE) return done(false);
    if (short() <= gap) return done(true);                                // everything up to gap has been searched
  }
  if (!found) return last(false);
  // ...then look for a plan with this shortage that uses less, widening as in step 1.
  end = Math.min(end, Date.now() + SPARE);
  const S = short(), used = () => found.cost - S * 1e6, l = weights('tie', S), above = l.m.map((v, r) => (v - use[r]) * have[r]), ls = shared(l.m);
  const plus = l.rate * S + above[0] + above[1] + above[2], plusAll = l.rate * S + above.reduce((a, b) => a + b, 0);
  const from = attempt(() => Math.max(l.limit, floorOf(potential('tie', ls, wide(S), l.rate)) - plus));
  for (let gap = 8; from !== LATE; gap *= 4) {
    const most = Math.min(from + gap, used());
    if (used() > from + 1e-6 && note(attempt(() => search([{ m: l.m, most: most + plusAll }, { m: t.m, most: dot(t.m, have) + S }], wide(S), cost, 0, 0,
      [{ kind: 'tie', ls, most: most + plus, rate: l.rate }, { kind: 'short', ls: rates, most: bill(rates) + S }]))) === LATE) break;
    if (used() <= most + 1e-6) break;
  }
  return done(true);
}

/* From a plan that is known, find another one for the same number of each type that comes closest to a wish.
   It changes one or two builds at a time, then shakes the plan a little and tries again. Quick, but not proven best.
   start: [4 lists of builds]. aim: { c: [4], d: [4]: what one 自選 for each type counts, over: {c, d}: what one more than those owned counts on top,
   use: {x, y, w, c, d}: what using one of each herb counts, once the 自選 are settled,
      own: {x, y, w}, box: {c, d}: to be used in place of what is owned, miss: {x, y, w}: what one missing herb counts (optional) } */
function nearby(job, start, aim, ms = 500) {
  if (isDeep(job)) return nearDeep(job, start, aim, ms);
  const own = { ...job.own, ...aim.own }, until = Date.now() + ms, use = { ...USE, ...aim.use }, box = aim.box || job.box || { c: 0, d: 0 }, MISS = 1e9, OPEN = 1e5, max = Math.max, [gx, gy, gw] = [...'xyw'].map(h => aim.miss ? OPEN * aim.miss[h] : MISS * WORTH[h] * 3 ** Math.min(job.rank[h], 5) / 12);
  const sets = start.map(p => !p.length ? null : buildsFor(job.mode, job.mode === 'mix' && p.length > 1 ? 'any' : 'one'));
  // Of a long list, the builds that are among the best for some price of each herb.
  const cols = set => set.cols ||= (() => {
    let l = set;
    if (set.length > 600) {
      const keep = new Set();
      for (const x of [4, 15, 45]) for (const y of [1, 4, 11]) for (const w of [3, 8, 22]) for (const c of [.6, 1, 3.3]) {
        const v = set.map((o, i) => [x * o.x + y * o.y + w * o.w + c * o.c + o.d, i]).sort((a, b) => a[0] - b[0]);
        for (let i = 0; i < 14; i++) keep.add(v[i][1]);
      }
      l = [...keep].map(i => set[i]);
    }
    return { l, n: l.length, ...Object.fromEntries([...'xywcd'].map(h => [h, Int32Array.from(l, o => o[h])])) };
  })();
  const list = start.flatMap((p, t) => p.map(b => ({ t, b: sets[t].find(o => o.x === b.x && o.y === b.y && o.w === b.w && o.c === b.c && o.d === b.d) || b })));
  const sum = l => { const u = { x: 0, y: 0, w: 0, c: [0, 0, 0, 0], d: [0, 0, 0, 0] }; for (const { t, b } of l) { u.x += b.x; u.y += b.y; u.w += b.w; u.c[t] += b.c; u.d[t] += b.d; } return u; };
  const score = u => { let C = 0, D = 0, q = 0, l = use.x * u.x + use.y * u.y + use.w * u.w; for (let t = 0; t < 4; t++) { const c = max(0, u.c[t] - own.types[t].c), d = max(0, u.d[t] - own.types[t].d); C += c; D += d; q += aim.c[t] * c + aim.d[t] * d; l += use.c * u.c[t] + use.d * u.d[t]; }
    return gx * max(0, u.x - own.x) + gy * max(0, u.y - own.y) + gw * max(0, u.w - own.w) + OPEN * (q + aim.over.c * max(0, C - box.c) + aim.over.d * max(0, D - box.d)) + l; };
  // The best pair of builds for places i and j when all the others stay (j < 0: only place i).
  function pair(l, i, j, now) {
    const one = j < 0, p = l[i].t, q = one ? p : l[j].t, u = sum(l.filter((_, k) => k !== i && k !== j)), A = cols(sets[p]), B = one ? { n: 1, l: [null], x: [0], y: [0], w: [0], c: [0], d: [0] } : cols(sets[q]), same = p === q;
    let C0 = 0, D0 = 0, q0 = 0, l0 = use.x * u.x + use.y * u.y + use.w * u.w, best = now - 1e-6, at = null;
    for (let t = 0; t < 4; t++) { l0 += use.c * u.c[t] + use.d * u.d[t]; if (t === p || t === q) continue; const c = max(0, u.c[t] - own.types[t].c), d = max(0, u.d[t] - own.types[t].d); C0 += c; D0 += d; q0 += aim.c[t] * c + aim.d[t] * d; }
    const rx = own.x - u.x, ry = own.y - u.y, rw = own.w - u.w, pc = own.types[p].c - u.c[p], pd = own.types[p].d - u.d[p], qc = own.types[q].c - u.c[q], qd = own.types[q].d - u.d[q];
    const kc = aim.c[p], kd = aim.d[p], hc = aim.c[q], hd = aim.d[q], oc = aim.over.c, od = aim.over.d, bc = box.c - C0, bd = box.d - D0;
    // What each second build costs on its own, cheapest first, so the rest can be skipped once they can't win.
    const own2 = new Float64Array(B.n), order = Array.from({ length: B.n }, (_, k) => k);
    for (let k = 0; k < B.n; k++) own2[k] = use.x * B.x[k] + use.y * B.y[k] + use.w * B.w[k] + use.c * B.c[k] + use.d * B.d[k] + gx * max(0, B.x[k] - rx) + gy * max(0, B.y[k] - ry) + gw * max(0, B.w[k] - rw) + OPEN * (hc * max(0, B.c[k] - qc) + hd * max(0, B.d[k] - qd));
    order.sort((a, b) => own2[a] - own2[b]);
    for (let a = 0; a < A.n; a++) {
      const ax = A.x[a] - rx, ay = A.y[a] - ry, aw = A.w[a] - rw, ac = A.c[a] - pc, ad = A.d[a] - pd, la = l0 + use.x * A.x[a] + use.y * A.y[a] + use.w * A.w[a] + use.c * A.c[a] + use.d * A.d[a], ca = max(0, ac), da = max(0, ad), qa = q0 + (same ? 0 : kc * ca + kd * da), low = la + OPEN * qa;
      for (let o = 0; o < B.n; o++) {
        const k = order[o]; if (low + own2[k] >= best) break;
        const m = gx * max(0, ax + B.x[k]) + gy * max(0, ay + B.y[k]) + gw * max(0, aw + B.w[k]); let c, d, v;
        if (same) { c = max(0, ac + B.c[k]); d = max(0, ad + B.d[k]); v = kc * c + kd * d; } else { const e = max(0, B.c[k] - qc), f = max(0, B.d[k] - qd); c = ca + e; d = da + f; v = hc * e + hd * f; }
        v = m + OPEN * (qa + v + oc * max(0, c - bc) + od * max(0, d - bd)) + la + use.x * B.x[k] + use.y * B.y[k] + use.w * B.w[k] + use.c * B.c[k] + use.d * B.d[k];
        if (v < best) { best = v; at = [A.l[a], B.l[k]]; }
      }
    }
    return at && { v: best, at };
  }
  function settle(l) {
    let now = score(sum(l));
    for (let more = true; more && Date.now() < until;) {
      more = false; const done = new Set();
      for (let i = 0; i < l.length; i++) for (let j = i - 1; j >= -1; j--) {
        const id = l[i].t + ',' + cols(sets[l[i].t]).l.indexOf(l[i].b) + (j < 0 ? '' : '|' + l[j].t + ',' + cols(sets[l[j].t]).l.indexOf(l[j].b)); if (done.has(id)) continue; done.add(id);
        const r = pair(l, i, j, now); if (r) { l[i] = { t: l[i].t, b: r.at[0] }; if (j >= 0) l[j] = { t: l[j].t, b: r.at[1] }; now = r.v; more = true; }
        if (Date.now() > until) return now;
      }
    }
    return now;
  }
  let best = [...list], v = settle(best), seed = 7;
  const dice = n => (seed = seed * 16807 % 2147483647) % n;
  while (Date.now() < until && list.length > 1) {
    const l = [...best]; for (let k = 0; k < 3; k++) { const i = dice(l.length), { n, l: b } = cols(sets[l[i].t]); l[i] = { t: l[i].t, b: b[dice(n)] }; }
    const s = settle(l); if (s < v - 1e-6) { v = s; best = l; }
  }
  const u = sum(best), plan = start.map((_, t) => best.filter(e => e.t === t).map(e => e.b).sort((a, b) => (a.level || 0) - (b.level || 0) || b.c - a.c || b.d - a.d));
  return { plan, used: { x: u.x, y: u.y, w: u.w, t: 0, types: u.c.map((c, t) => ({ c, d: u.d[t] })) }, cost: USE.x * u.x + USE.y * u.y + USE.w * u.w + u.c.reduce((s, c, t) => s + USE.c * c + USE.d * u.d[t], 0), owe: Infinity, score: v, exact: false, none: false };
}

// All builds that can have the lowest levels under some stock: none here has another one that takes no more of anything and has levels as low.
function lowBuilds(kind) {
  if (buildCache['low' + kind]) return buildCache['low' + kind];
  let list = [...buildsFor('mix', 'one')];
  if (kind !== 'one') for (const [target, level] of [[140, 1], [108, 2]]) {
    const pages = {};
    for (const p of firstPage(target)) for (const s of pages[[p.x === 2, fullSides(p)]] ||= secondPage(level, p.x === 2, fullSides(p)).map(s => ({ s, v: strain(s) })).filter((a, i, l) => a.v < 1e9 && !l.some((b, j) => b !== a && b.v <= a.v && 'xywcd'.split('').every(h => b.s[h] <= a.s[h]) && (j < i || b.v < a.v || 'xywcd'.split('').some(h => b.s[h] < a.s[h]))))) list.push({ x: p.x + s.s.x, y: p.y + s.s.y, w: s.s.w, c: p.c + s.s.c, d: p.d + s.s.d, t: 0, base: 10 - level, level, top: 0, one: p, two: s.s, strain: s.v });
  }
  return buildCache['low' + kind] = list;
}
/* The same plan with the lowest levels on the second pages that the stock allows, because a high level needs a 武魂 of a high level.
   Herbs that are there may all be used for it (but not those in save), and it never opens or lacks more of anything. It changes two builds at a time. */
function gentle(job, r, save = {}, ms = 250, tries = 12) {
  if (!r?.plan || job.mode !== 'mix' || isDeep(job)) return r;
  const until = Date.now() + ms, use = o => USE.x * o.x + USE.y * o.y + USE.w * o.w + USE.c * o.c + USE.d * o.d, price = o => o.price ??= (o.strain ?? strain(o.two)) + 1e-4 * use(o);
  // A short list for a first go: for each height of levels the best build for many different prices of the herbs. Then all builds, lowest first.
  const some = (set, few) => set[few ? 'few' : 'low'] ||= (() => {
    const keep = new Set(few ? [] : set), group = {};
    for (const o of set) (group[Math.min(o.strain ?? 0, 9)] ||= []).push(o);
    if (few) for (const g in group) for (const x of [0, 4, 12, 40]) for (const y of [0, 2, 6, 20]) for (const w of [0, 3, 10, 30]) for (const [c, d] of [[1, 1], [4, 1], [1, 4]]) {
      let a = null, pa = Infinity;
      for (const o of group[g]) { const p = price(o) + x * o.x + y * o.y + w * o.w + c * o.c + d * o.d; if (p < pa) { a = o; pa = p; } }
      keep.add(a);
    }
    return [...keep].sort((a, b) => price(a) - price(b));
  })();
  const pick = few => r.plan.map(p => p.length ? some(lowBuilds(p.length > 1 ? 'any' : 'one'), few) : []); const short = pick(true); let sets = short;
  const l = r.plan.flatMap((p, t) => p.map(b => ({ t, b }))), u = { ...r.used, types: r.used.types.map(v => ({ ...v })) }, l0 = l.map(e => e.b);
  const most = (h, v, own) => h in save ? v : Math.max(v, own), top = { x: most('x', u.x, job.own.x), y: most('y', u.y, job.own.y), w: most('w', u.w, job.own.w), types: u.types.map((v, t) => ({ c: Math.max(v.c, job.own.types[t].c), d: Math.max(v.d, job.own.types[t].d) })) };
  const move = (o, t, k) => { for (const h of 'xyw') u[h] += k * o[h]; for (const h of 'cd') u.types[t][h] += k * o[h]; };
  const settle = () => { for (let more = true; more && Date.now() < until;) {
    more = false;
    for (let i = 0; i < l.length; i++) for (let j = 0; j < Math.max(i, 1); j++) {
      const p = l[i], q = i === j ? null : l[j], a = p.b, b = q?.b, was = price(a) + (q ? price(b) : 0); if (was < .1 || Date.now() > until) continue;
      move(a, p.t, -1); if (q) move(b, q.t, -1);
      const X = top.x - u.x, Y = top.y - u.y, W = top.w - u.w, P = top.types[p.t], pc = P.c - u.types[p.t].c, pd = P.d - u.types[p.t].d, same = q?.t === p.t, Q = q && top.types[q.t], qc = q && Q.c - u.types[q.t].c, qd = q && Q.d - u.types[q.t].d;
      let low = was - 1e-6, at = [a, b];
      const B = q && sets[q.t].filter(e => e.x <= X && e.y <= Y && e.w <= W && e.c <= qc && e.d <= qd), least = B && ['x', 'y', 'w', 'c', 'd'].map(h => B.reduce((v, e) => Math.min(v, e[h]), b[h]));
      for (const o of sets[p.t]) {
        const x = X - o.x, y = Y - o.y, w = W - o.w, v = price(o); if (v >= low) break; if (x < 0 || y < 0 || w < 0 || o.c > pc || o.d > pd) continue;
        if (!q) { low = v; at = [o]; break; }
        const c = same ? pc - o.c : qc, d = same ? pd - o.d : qd;
        if (v + price(b) < low && b.x <= x && b.y <= y && b.w <= w && b.c <= c && b.d <= d) { low = v + price(b); at = [o, b]; }
        if (x < least[0] || y < least[1] || w < least[2] || c < least[3] || d < least[4]) continue;
        for (const e of B) { if (v + price(e) >= low) break; if (e.x <= x && e.y <= y && e.w <= w && e.c <= c && e.d <= d) { low = v + price(e); at = [o, e]; break; } }
      }
      if (at[0] !== a || at[1] !== b) more = true;
      p.b = at[0]; move(p.b, p.t, 1); if (q) { q.b = at[1]; move(q.b, q.t, 1); }
    }
  } return l.reduce((s, e) => s + price(e.b), 0); };
  let best = l.map(e => e.b), high = best.reduce((s, b) => s + price(b), 0), seed = 7;
  const dice = n => (seed = seed * 16807 % 2147483647) % n;
  const put = (e, b) => { move(e.b, e.t, -1); e.b = b; move(b, e.t, 1); }, fits = () => 'xyw'.split('').every(h => u[h] <= top[h]) && u.types.every((v, t) => v.c <= top.types[t].c && v.d <= top.types[t].d);
  for (let k = 0; k <= tries && high >= .1 * l.length && Date.now() < until; k++) {
    if (k === 1) sets = pick(false);
    // Then with all of them, and then shake the plan a little and try again.
    if (k > 1) for (let n = 0; n < 3; n++) { const e = l[dice(l.length)], b = e.b; for (let m = 0; m < 6; m++) { put(e, short[e.t][dice(short[e.t].length)]); if (fits()) break; put(e, b); } }
    const v = settle(); if (v < high - 1e-6) { high = v; best = l.map(e => e.b); }
    l.forEach((e, i) => put(e, best[i]));
  }
  high = +high.toFixed(4);
  if (best.every((b, i) => b === l0[i])) return { ...r, high };
  const plan = r.plan.map((_, t) => l.filter(e => e.t === t).map(e => e.b).sort((a, b) => a.level - b.level || b.c - a.c || b.d - a.d));
  return { ...r, plan, high, used: u, cost: r.cost + plan.flat().reduce((s, o) => s + use(o), 0) - r.plan.flat().reduce((s, o) => s + use(o), 0) };
}

// ---------- 12階 to 20階 on all three pages, and 10階 with 天鵝.
// There are far too many builds to list. For any price of each herb the cheapest build is put together page by page and group by group, and a linear program turns that into a bound:
// no plan can need less. The builds it comes across are then combined into whole plans. A plan that reaches the bound is proven best.
const isDeep = job => job.mode[0] === 'n' || job.mode === 'mix' && job.own.t > 0, goalOf = job => job.mode === 'mix' ? 10 : +job.mode.slice(1), ALL = ['x', 'y', 'w', 't', 'c', 'd'];
// Gentler than strain(), because these stages can't do without high levels. By the 資質 a level asks for: 大草 on 10 as much as 小草 on 5.
const EASE = { main: [0, 0, .5, 1, 4, 6, 18, 30, 80, 120, 300], ring: [0, 0, 1, 6, 30, 120] };
const ease = at => Object.entries(at).reduce((s, [k, v]) => s + [v].flat(2).reduce((a, n) => a + EASE[RINGS.has(k) ? 'ring' : 'main'][n], 0), 0);
// Several searches can share a job, each in its own worker: job.lane = { i, n } is number i of n. They start from other builds and other splits, and the page keeps the best answer.
const groups = {}; let luck = 11, lane = { i: 0, n: 1 };
const dice = () => (luck = luck * 16807 % 2147483647) / 2147483647;
const deepGroups = goal => groups[goal > 10 || loose] ||= (() => {
  const tame = goal <= 10 && !loose, make = l => { if (tame) l = l.filter(r => modest(r.at)); const top = Math.max(...l.map(r => r.v)); return { l, n: l.length, top, v: Int16Array.from(l, r => r.v), s: Float64Array.from(l, r => ease(r.at)), h: ALL.map(h => Float64Array.from(l, r => r[h])) }; }, G = GROUPS;
  const ones = {};                                                       // first pages for 10, 9 and 8階, by 相思 full or not and by the number of full 大草 sides
  for (const [a, need] of [[10, 175], [9, 140], [8, 108]]) for (const p of firstPage(need)) (ones[`${a},${+(p.x === 2)},${fullSides(p)}`] ||= []).push({ ...p, w: 0 });
  return { free: make(G.free), low: make(G.low), swan: make(G.swan), side: [G.side2.filter(r => r.at.c < 10), G.side2.filter(r => r.at.c > 9)].map((l, i) => tame && i ? null : make(l)), side3: make(G.side3), no: make(G.love2.slice(0, 1)), love: [G.love2.filter(r => r.at.x < 3), G.love2.filter(r => r.at.x > 2)].map(make), love3: make(G.love3), none: make(G.side2.slice(0, 1)),
    ones: Object.entries(ones).map(([k, l]) => { const [a, xf, n] = k.split(',').map(Number); l = pareto(l); return { a, xf, n, l, h: ALL.map(h => Float64Array.from(l, p => p[h] || 0)) }; }) };
})();
// A build from its first page and the rows of its other pages.
function assemble(base, one, P, Q) {
  const b = { x: one.x, y: one.y, w: 0, t: 0, c: one.c, d: one.d, level: 0, top: 0, base, one: { x: one.x, y: one.y, c: one.c, d: one.d, score: one.score, sides: one.sides }, ease: 0 };
  [[P, layout2, 'two', 'level'], [Q, layout3, 'three', 'top']].forEach(([rows, lay, name, lv]) => { if (!rows) return; const s = Object.fromEntries(ALL.map(h => [h, rows.reduce((a, r) => a + r[h], 0)])); if (!pointsOf(s)) return; b[name] = { ...s, at: lay(rows) }; b[lv] = stageOf(s); b.ease += ease(b[name].at); for (const h of ALL) b[h] += s[h]; });
  return b;
}
// The cheapest builds for the prices p of the six herbs, ease counting `soft`. only: just the first page. Up to `many`, each with other stages per page.
// stir: every way to fill a group costs up to this much more, at random, which brings up builds that are nearly as cheap.
function cheapest(goal, p, soft, only, many = 1, stir = 0) {
  const g = deepGroups(goal), cap = Math.min(10, goal - 8), CAP = STAGE[cap], out = [];
  const first = g.ones.map(o => { let v = Infinity, at = 0; for (let i = 0; i < o.l.length; i++) { const c = p[0] * o.h[0][i] + p[1] * o.h[1][i] + p[4] * o.h[4][i] + p[5] * o.h[5][i] + stir * dice(); if (c < v) { v = c; at = i; } } return { ...o, v, at }; });
  const joined = (o, P, Q) => assemble(o.a, o.l[o.at], P ? P.get() : null, Q ? Q.get() : null);
  if (only) return first.filter(o => o.a >= goal).map(o => ({ v: o.v, make: () => joined(o, 0, 0) })).sort((a, b) => a.v - b.v).slice(0, many);
  // A node holds the lowest cost for each number of points, and what it is made of.
  const leaf = r => { const n = Math.min(r.top, CAP), v = new Float64Array(n + 1).fill(Infinity), k = new Int16Array(n + 1), [x, y, w, t, c, d] = r.h; for (let i = 0; i < r.n; i++) { const e = p[0] * x[i] + p[1] * y[i] + p[2] * w[i] + p[3] * t[i] + p[4] * c[i] + p[5] * d[i] + soft * r.s[i] + stir * dice(), q = Math.min(r.v[i], CAP); if (e < v[q]) { v[q] = e; k[q] = i; } } return { v, k, r }; };
  const join = (a, b) => { const n = Math.min(a.v.length + b.v.length - 2, CAP), v = new Float64Array(n + 1).fill(Infinity), ka = new Int16Array(n + 1), kb = new Int16Array(n + 1), A = a.v, B = b.v, is = [], js = []; for (let i = 0; i < A.length; i++) if (A[i] < Infinity) is.push(i); for (let j = 0; j < B.length; j++) if (B[j] < Infinity) js.push(j);
    for (const i of is) for (const j of js) { const q = i + j > CAP ? CAP : i + j, e = A[i] + B[j]; if (e < v[q]) { v[q] = e; ka[q] = i; kb[q] = j; } } return { v, ka, kb, a, b }; };
  const trace = (n, i, l = []) => { if (n.r) l.push(n.r.l[n.k[i]]); else { trace(n.a, n.ka[i], l); trace(n.b, n.kb[i], l); } return l; };
  // The best of a and b together for at least STAGE[0…cap] points.
  const last = (a, b) => { const n = a.v.length, s = new Float64Array(n), k = new Int16Array(n); for (let i = n - 1, v = Infinity, at = 0; i >= 0; i--) { if (a.v[i] <= v) { v = a.v[i]; at = i; } s[i] = v; k[i] = at; }
    return Array.from({ length: cap + 1 }, (_, q) => { let v = Infinity, i = 0, j = 0; for (let m = 0; m < b.v.length; m++) { const e = b.v[m]; if (e === Infinity) continue; const w = Math.max(0, STAGE[q] - m); if (w < n && e + s[w] < v) { v = e + s[w]; i = k[w]; j = m; } } return { v, get: () => [...trace(a, i), ...trace(b, j)] }; }); };
  const free = leaf(g.free), base = join(join(free, free), leaf(g.low)), s0 = leaf(g.side[0]), s1 = g.side[1] && leaf(g.side[1]), [l0, l1] = g.love.map(leaf), no = leaf(g.no), shut = leaf(g.none);
  // By open 大草 sides, then by how many of them get to level 10 here. The one on level 10 comes first.
  const b1 = join(base, s0), b2 = s1 && join(base, s1), two = [[join(join(base, shut), shut)], [join(b1, shut), b2 && join(b2, shut)], [join(b1, s0), b2 && join(b2, s0), b2 && join(b2, s1)]].map(l => l.filter(Boolean)).map(l => l.map(n => [last(n, no), last(n, l0), last(n, l1)]));
  const swan = leaf(g.swan), c0 = join(swan, swan), k3 = leaf(g.side3), c1 = join(c0, k3), m3 = leaf(g.love3), third = [join(join(c0, shut), shut), join(c1, shut), join(c1, k3)].map(n => [last(n, no), last(n, m3)]);
  for (const o of first) for (let b = Math.max(0, goal - o.a - 10); b <= Math.min(cap, goal - o.a); b++) {
    const c = goal - o.a - b; let v = Infinity, P = 0, Q = 0;
    for (let s = 0; s <= o.n; s++) two[s].forEach((l, m) => l.forEach((r, k) => { if (k && !o.xf) return; const u = third[m][k > 1 ? 1 : 0][c], e = r[b].v + u.v; if (e < v) { v = e; P = r[b]; Q = u; } }));
    if (v < Infinity) out.push({ v: v + o.v, make: () => joined(o, P, Q) });
  }
  return out.sort((a, b) => a.v - b.v).slice(0, many);
}
// Builds seen so far, per goal and type. They stay for the next question.
const seen = {};
const poolOf = (goal, t, only) => seen[[goal, t, !!only, loose]] ||= { l: [], ids: new Map() };
function keep(pool, b) {
  const id = ALL.map(h => b[h]).join(), i = pool.ids.get(id);
  if (i === undefined) { pool.ids.set(id, pool.l.length); pool.l.push(b); return b; }
  if (b.ease < pool.l[i].ease - 1e-9) Object.assign(pool.l[i], b); return pool.l[i];
}
/* aim: { q: {c: [4], d: [4]}: what opening one 自選 for each type costs, over: {c, d}: what one more than those owned costs on top, box: {c, d}: 自選 owned,
          miss: {x, y, w, t}: what a missing herb costs, use: {x, y, w, t, c, d}: what using one of a herb costs }
   n: [4] how many builds of each type, or total: how many in all. */
function bound(goal, own, aim, { n, total, cap, only = [] }, until, fine) {
  const most = t => Math.min(total, cap?.[t] ?? Infinity), types = [0, 1, 2, 3].filter(t => total ? most(t) : n[t]), capped = total ? types.filter(t => most(t) < total) : [], rows = 14, m = rows + (total ? 1 + capped.length : types.length), rowOf = t => total ? rows : rows + types.indexOf(t), capRow = t => rows + 1 + capped.indexOf(t);
  const worthOf = t => y[rowOf(t)] + (capped.includes(t) ? y[capRow(t)] : 0);   // what one more 武魂 of type t is worth
  const rhs = Float64Array.from([own.x, own.y, own.w, own.t || 0, ...own.types.flatMap(v => [v.c, v.d]), aim.box.c, aim.box.d, ...(total ? [total, ...capped.map(most)] : types.map(t => n[t]))], (v, i) => v + (i < rows ? 1e-7 * (i * 7 % 11 + 1) : 0));
  // What a variable takes from each row: a build, s = left over, h = short, v = more 自選 than owned.
  const col = e => { const a = new Float64Array(m); if (e.b) { const b = e.b; a[0] = b.x; a[1] = b.y; a[2] = b.w; a[3] = b.t; a[4 + 2 * e.t] = b.c; a[5 + 2 * e.t] = b.d; a[rowOf(e.t)] = 1; if (capped.includes(e.t)) a[capRow(e.t)] = 1; } else if (e.k === 's') a[e.i] = 1; else if (e.k === 'h') { a[e.i] = -1; if (e.i > 3) a[12 + e.i % 2] = 1; } else a[e.i] = -1; return a; };
  const U = ALL.map(h => aim.use?.[h] || 0), miss = [aim.miss.x, aim.miss.y, aim.miss.w, aim.miss.t]; let K = 1, soft = 0;
  const cost = e => e.b ? K * (U[0] * e.b.x + U[1] * e.b.y + U[2] * e.b.w + U[3] * e.b.t + U[4] * e.b.c + U[5] * e.b.d) + soft * (e.b.ease + .001 * tidy(e.b)) : e.k === 's' ? 0 : K * (e.k === 'v' ? aim.over[e.i > 12 ? 'd' : 'c'] : e.i < 4 ? miss[e.i] : aim.q[e.i % 2 ? 'd' : 'c'][(e.i - 4) >> 1]);
  const others = [...Array(rows).keys()].flatMap(i => i < 12 ? [{ k: 's', i }, { k: 'h', i }] : [{ k: 's', i }, { k: 'v', i }]).concat(capped.map(t => ({ k: 's', i: capRow(t) })));
  const pools = types.map(t => poolOf(goal, t, only[t]));
  const ask = (pi, many = 1, stir = 0) => types.map((t, i) => cheapest(goal, [0, 1, 2, 3, 4 + 2 * t, 5 + 2 * t].map((r, j) => Math.max(0, pi[r]) + K * U[j] + soft * .001 * TIDY[j]), soft, only[t], many, stir).map(o => ({ t, v: o.v, b: keep(pools[i], o.make()) })));
  const base = ask([15, 4, 8, 8, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]).map(l => ({ t: l[0].t, b: l[0].b }));
  // Start: one build of each type (or of the types with most herbs, as many as they may have), and what is short or left over with it.
  const start = [], left = Float64Array.from(rhs), num = [];
  if (total) { let k = total; for (const e of [...base].sort((a, b) => own.types[b.t].c + own.types[b.t].d - own.types[a.t].c - own.types[a.t].d)) if (k > 0) { start.push(e); num.push(Math.min(k, most(e.t))); k -= num[num.length - 1]; } } else base.forEach(e => { start.push(e); num.push(n[e.t]); });
  for (const [j, e] of start.entries()) { const a = col(e), k = num[j]; for (let i = 0; i < rows; i++) left[i] -= k * a[i]; }
  const basis = []; for (let i = 0; i < 12; i++) { const s = left[i] < 0; basis.push({ k: s ? 'h' : 's', i }); if (s && i > 3) left[12 + i % 2] += left[i]; }
  for (const i of [12, 13]) basis.push({ k: left[i] < 0 ? 'v' : 's', i }); basis.push(...start, ...capped.filter(t => { const j = start.findIndex(e => e.t === t); return j < 0 || j === start.length - 1; }).map(t => ({ k: 's', i: capRow(t) })));
  let inv, x;
  const invert = () => {
    const a = basis.map(col), M = Array.from({ length: m }, (_, i) => Float64Array.from({ length: 2 * m }, (_, j) => j < m ? a[j][i] : +(j - m === i)));
    for (let i = 0; i < m; i++) { let k = i; for (let j = i; j < m; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j; [M[i], M[k]] = [M[k], M[i]]; const v = M[i][i]; for (let j = i; j < 2 * m; j++) M[i][j] /= v; for (let r = 0; r < m; r++) if (r !== i && M[r][i]) { const f = M[r][i]; for (let j = i; j < 2 * m; j++) M[r][j] -= f * M[i][j]; } }
    inv = M.map(r => r.slice(m)); x = inv.map(r => r.reduce((s, v, j) => s + v * rhs[j], 0));
  };
  invert(); let low = -Infinity, y, turns = 0, sure = false;
  const run = () => {
    for (sure = false; turns < 6000; turns++) {
      if (turns % 60 === 59) invert();
      const cb = basis.map(cost); y = Float64Array.from({ length: m }, (_, j) => { let s = 0; for (let i = 0; i < m; i++) s += cb[i] * inv[i][j]; return s; });
      const eps = 1e-7 * K; let best = -eps, e = null;
      for (const o of others) { const i = o.i, v = o.k === 's' ? -y[i] : cost(o) + y[i] - (o.k === 'h' && i > 3 ? y[12 + i % 2] : 0); if (v < best) { best = v; e = o; } }
      pools.forEach((p, i) => { const t = types[i], a = 4 + 2 * t, z = worthOf(t); for (const b of p.l) { const v = cost({ b }) - y[0] * b.x - y[1] * b.y - y[2] * b.w - y[3] * b.t - y[a] * b.c - y[a + 1] * b.d - z; if (v < best) { best = v; e = { t, b }; } } });
      if (!e) {
        if (Date.now() > until) return;
        const found = ask(Float64Array.from(y, v => -v), 2).map(l => l[0]), gap = found.map(o => o.v - worthOf(o.t)), all = rhs.reduce((s, v, i) => s + v * y[i], 0);
        if (K === 1) low = Math.max(low, all + (total ? total * Math.min(0, ...gap) : gap.reduce((s, v, i) => s + n[types[i]] * Math.min(0, v), 0)));
        const i = gap.indexOf(Math.min(...gap)); if (gap[i] > -eps * 10) { sure = true; return; }
        e = { t: found[i].t, b: found[i].b }; if (K === 1 && low > (aim.most ?? Infinity) + 1e-6) return;
      }
      const a = col(e), u = inv.map(r => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * a[j]; return s; }); let k = -1, q = Infinity;
      for (let i = 0; i < m; i++) if (u[i] > 1e-9) { const v = Math.max(0, x[i]) / u[i]; if (v < q - 1e-12 || v < q + 1e-12 && u[i] > u[k]) { q = v; k = i; } }
      if (k < 0) return;
      const f = u[k]; for (let j = 0; j < m; j++) inv[k][j] /= f; x[k] = q;
      for (let i = 0; i < m; i++) if (i !== k && u[i]) { const g = u[i]; for (let j = 0; j < m; j++) inv[i][j] -= g * inv[k][j]; x[i] -= g * q; }
      basis[k] = e;
    }
  };
  run(); const stop = low > (aim.most ?? Infinity) + 1e-6, res = { low, sure, stop };
  if (fine && !stop) { K = 1e4; soft = 1; run(); }
  if (!stop) {                                                               // more builds that are nearly as good, for the whole plans
    const pi = Float64Array.from(y, v => -v), unit = Math.max(...pi.slice(4, 12), K * .01), rounds = fine ? aim.wide || 60 : 10;
    for (let k = 0; k < rounds && Date.now() < until; k++) ask(pi.map((v, i) => i < 4 && k % 3 ? (v * 2 + unit * [15, 4, 8, 8][i] * dice()) * dice() : v * (.85 + .3 * dice()) + unit * .02 * dice()), 5, unit * [0, 1, 2, 4][k % 4]);
  }
  const part = basis.map((e, i) => ({ ...e, v: x[i] })).filter(e => e.b && e.v > 1e-7);
  const worse = (t, b) => cost({ b }) - y[0] * b.x - y[1] * b.y - y[2] * b.w - y[3] * b.t - y[4 + 2 * t] * b.c - y[5 + 2 * t] * b.d;
  const price = t => [0, 1, 2, 3, 4 + 2 * t, 5 + 2 * t].map((r, j) => Math.max(0, -y[r]) / K + U[j]);
  return { ...res, part, worse, turns, price };
}
const TIDY = ALL.map(h => ({ ...USE, t: 5 })[h]), tidy = b => TIDY[0] * b.x + TIDY[1] * b.y + TIDY[2] * b.w + TIDY[3] * b.t + TIDY[4] * b.c + TIDY[5] * b.d;
const totals = l => { const u = { x: 0, y: 0, w: 0, t: 0, types: [0, 1, 2, 3].map(() => ({ c: 0, d: 0 })), ease: 0 }; for (const { t, b } of l) { u.x += b.x; u.y += b.y; u.w += b.w; u.t += b.t; u.types[t].c += b.c; u.types[t].d += b.d; u.ease += b.ease + .001 * tidy(b); } return u; };
// What a plan costs under an aim: what has to be opened and is missing, without how high its levels are.
const owes = (u, own, aim) => { let s = 0, o = { c: 0, d: 0 }; for (const h of 'xywt') s += aim.miss[h] * Math.max(0, u[h] - (own[h] || 0)) + (aim.use?.[h] || 0) * u[h]; u.types.forEach((v, t) => { for (const h of 'cd') { const n = Math.max(0, v[h] - own.types[t][h]); o[h] += n; s += aim.q[h][t] * n + (aim.use?.[h] || 0) * v[h]; } }); for (const h of 'cd') s += aim.over[h] * Math.max(0, o[h] - aim.box[h]); return s; };
/* Changes one or two builds of a plan at a time for ones from the lists, as long as it gets better, then shakes it and tries again.
   First comes what owes() counts, then low levels. done(cost): true when it can't get better, and only the levels are left to improve. */
function mingle(own, aim, sets, list, until, done, tries = 1e9) {
  const max = Math.max, HUGE = 1e6, U = ALL.map(h => HUGE * (aim.use?.[h] || 0)), gx = HUGE * aim.miss.x, gy = HUGE * aim.miss.y, gw = HUGE * aim.miss.w, gt = HUGE * aim.miss.t, oc = HUGE * aim.over.c, od = HUGE * aim.over.d, box = aim.box, ownT = own.t || 0;
  const cols = sets.map(l => l && { l, n: l.length, e: Float64Array.from(l, b => b.ease + .001 * tidy(b) + U[0] * b.x + U[1] * b.y + U[2] * b.w + U[3] * b.t + U[4] * b.c + U[5] * b.d), ...Object.fromEntries(ALL.map(h => [h, Int32Array.from(l, b => b[h])])), at: new Map(l.map((b, i) => [b, i])) });
  const EMPTY = { n: 1, l: [null], e: [0], x: [0], y: [0], w: [0], t: [0], c: [0], d: [0] }, score = l => { const u = totals(l); return HUGE * owes(u, own, aim) + u.ease; };
  function pair(l, i, j, now) {
    const one = j < 0, p = l[i].t, q = one ? p : l[j].t, u = totals(l.filter((_, k) => k !== i && k !== j)), A = cols[p], B = one ? EMPTY : cols[q], same = p === q;
    let C0 = 0, D0 = 0, l0 = u.ease + U[0] * u.x + U[1] * u.y + U[2] * u.w + U[3] * u.t, best = now - 1e-6, at = null;
    for (let t = 0; t < 4; t++) { const v = u.types[t], o = own.types[t]; l0 += U[4] * v.c + U[5] * v.d; if (t === p || t === q) continue; const c = max(0, v.c - o.c), d = max(0, v.d - o.d); C0 += c; D0 += d; l0 += HUGE * (aim.q.c[t] * c + aim.q.d[t] * d); }
    const rx = own.x - u.x, ry = own.y - u.y, rw = own.w - u.w, rt = ownT - u.t, pc = own.types[p].c - u.types[p].c, pd = own.types[p].d - u.types[p].d, qc = own.types[q].c - u.types[q].c, qd = own.types[q].d - u.types[q].d;
    const kc = HUGE * aim.q.c[p], kd = HUGE * aim.q.d[p], hc = HUGE * aim.q.c[q], hd = HUGE * aim.q.d[q], bc = box.c - C0, bd = box.d - D0, alone = new Float64Array(B.n), order = Array.from({ length: B.n }, (_, k) => k);
    for (let k = 0; k < B.n; k++) alone[k] = B.e[k] + gx * max(0, B.x[k] - rx) + gy * max(0, B.y[k] - ry) + gw * max(0, B.w[k] - rw) + gt * max(0, B.t[k] - rt) + hc * max(0, B.c[k] - qc) + hd * max(0, B.d[k] - qd);
    order.sort((a, b) => alone[a] - alone[b]);
    for (let a = 0; a < A.n; a++) {
      const ax = A.x[a] - rx, ay = A.y[a] - ry, aw = A.w[a] - rw, aT = A.t[a] - rt, ac = A.c[a] - pc, ad = A.d[a] - pd, ca = max(0, ac), da = max(0, ad), la = l0 + A.e[a], lq = la + (same ? 0 : kc * ca + kd * da), low = la + max(gx * max(0, ax) + gy * max(0, ay) + gw * max(0, aw) + gt * max(0, aT) + kc * ca + kd * da - 0, 0);
      if (low >= best) continue;
      for (let o = 0; o < B.n; o++) {
        const k = order[o]; if (lq + alone[k] >= best) break;
        let v = lq + B.e[k], s = ax + B.x[k]; if (s > 0) v += gx * s; s = ay + B.y[k]; if (s > 0) v += gy * s; s = aw + B.w[k]; if (s > 0) v += gw * s; s = aT + B.t[k]; if (s > 0) v += gt * s; if (v >= best) continue;
        let c, d; if (same) { c = max(0, ac + B.c[k]); d = max(0, ad + B.d[k]); v += kc * c + kd * d; } else { const e = max(0, B.c[k] - qc), f = max(0, B.d[k] - qd); c = ca + e; d = da + f; v += hc * e + hd * f; }
        if (c > bc) v += oc * (c - max(0, bc)); if (d > bd) v += od * (d - max(0, bd));
        if (v < best) { best = v; at = [A.l[a], B.l[k]]; }
      }
    }
    return at;
  }
  const settle = l => {
    let now = score(l);
    for (let more = true; more;) {
      more = false; const tried = new Set();
      for (let i = 0; i < l.length; i++) for (let j = i - 1; j >= -1; j--) {
        const name = e => e.t + ',' + cols[e.t].at.get(e.b), id = name(l[i]) + (j < 0 ? '' : '|' + name(l[j])); if (tried.has(id)) continue; tried.add(id);
        const r = pair(l, i, j, now); if (r) { l[i] = { t: l[i].t, b: r[0] }; if (j >= 0) l[j] = { t: l[j].t, b: r[1] }; const v = score(l); if (v < now - 1e-6) more = true; now = v; }
        if (Date.now() > until()) return now;
      }
    }
    return now;
  };
  let best = [...list], v = settle(best), seed = 7 + 131 * lane.i, still = 0; const dice = n => (seed = seed * 16807 % 2147483647) % n;
  while (Date.now() < until(done?.(v / HUGE)) && list.length > 1 && still < tries) {
    const l = [...best]; for (let k = 0; k < 2 + still % 3; k++) { const i = dice(l.length), { n, l: b } = cols[l[i].t]; l[i] = { t: l[i].t, b: b[dice(n)] }; }
    const s = settle(l); if (s < v - 1e-6) { v = s; best = l; still = 0; } else still++;
  }
  return { list: best, owe: owes(totals(best), own, aim), v };
}
// Fine tuning: changes one or two groups of slots at a time, within a build or between two, while every page keeps its stage. This finds builds that no price brings up.
const tuneRows = goal => { const g = deepGroups(goal); return g.tune ||= (() => {
  const make = l => { const e = l.map(r => ({ r, v: r.v, e: ease(r.at) + .001 * tidy(r), h: ALL.map(h => r[h]) })); return e.filter((a, i) => !e.some((b, j) => i !== j && b.v >= a.v && b.e <= a.e + 1e-9 && b.h.every((n, k) => n <= a.h[k]) && ['x', 'c'].every(k => r0(b.r, k) === r0(a.r, k)) && (j < i || b.v > a.v || b.e < a.e - 1e-9 || b.h.some((n, k) => n < a.h[k])))).sort((a, b) => a.e - b.e); };
  const r0 = (r, k) => k === 'x' ? r.at.x || 0 : (r.at.c || 0) > 9 ? 2 : r.at.c ? 1 : 0, both = l => make(l.filter(Boolean).flatMap(o => o.l)), one = {};
  for (const o of g.ones) (one[o.a] ||= []).push(...o.l.map(p => ({ r: p, v: 0, e: .001 * tidy({ ...p, t: 0 }), h: ALL.map(h => p[h] || 0) })));
  const free = make(g.free.l), side = both(g.side), side3 = make(g.side3.l), swan = make(g.swan.l);
  return { one, two: [free, free, make(g.low.l), side, side, both(g.love)], three: [swan, swan, side3, side3, make(g.love3.l)] };
})(); };
const rowsOf = b => { const f = (l, t) => { const id = JSON.stringify(t); return l.find(r => JSON.stringify(r.at) === id); }, a = b.two?.at, c = b.three?.at, G = GROUPS;
  return [a && [f(G.free, { s: [a.inner[0], a.outer[0]] }), f(G.free, { s: [a.inner[1], a.outer[1]] }), f(G.low, { v: a.w, s: a.side }), ...[0, 1].map(i => f(G.side2, { c: a.c[i], h: a.hand[i], y: a.low[i] })), f(G.love2, { x: a.x, arm: a.arm, up: a.up, top: a.top })],
    c && [f(G.swan, { v: c.t[0], s: c.ring[0] }), f(G.swan, { v: c.t[1], s: c.ring[1] }), ...[0, 1].map(i => f(G.side3, { c: c.c[i], h: c.hand[i], y: c.low[i] })), f(G.love3, { x: c.x, arm: c.arm, up: c.up, top: 0 })]]; };
function tune(goal, own, aim, list, until, only) {
  const T = tuneRows(goal), HUGE = 1e6, U = ALL.map(h => HUGE * (aim.use?.[h] || 0)), M = [aim.miss.x, aim.miss.y, aim.miss.w, aim.miss.t].map(v => HUGE * v), O = [own.x, own.y, own.w, own.t || 0], over = [HUGE * aim.over.c, HUGE * aim.over.d], box = [aim.box.c, aim.box.d], max = Math.max;
  const wrap = r => ({ r, v: r.v || 0, e: (r.at ? ease(r.at) : 0) + .001 * tidy({ ...r, w: r.w || 0, t: r.t || 0 }), h: ALL.map(h => r[h] || 0) });
  const L = list.map(({ t, b }) => { const [p, q] = rowsOf(b); if (p?.some(r => !r) || q?.some(r => !r)) return null; return { t, b, s: [wrap(b.one), ...(p || []).map(wrap), ...(q || []).map(wrap)], p2: !!p, need: [0, STAGE[b.level], STAGE[b.top]], only: only[t] }; });
  if (L.some(e => !e)) return null;
  // slots: which build, which place in it, its page and the rows it may take
  const slots = L.flatMap((e, i) => e.s.map((_, k) => { const page = k ? e.p2 && k < 7 ? 1 : 2 : 0, g = page === 1 ? k - 1 : page ? k - (e.p2 ? 7 : 1) : 0; return { i, k, page, g, rows: page ? T[page === 1 ? 'two' : 'three'][g] : T.one[e.b.base] || [] }; }));
  const link = (e, k, row, m, other) => {                                      // may this row stand here, with `other` in place m?
    const at = n => n === k ? row.r : n === m ? other.r : e.s[n].r, one = at(0), P = e.p2, two = g => P ? at(1 + g).at : null, off = P ? 7 : 1, Q = e.s.length > off, three = g => Q ? at(off + g).at : null;
    if (P) { if (two(5).x && one.x !== 2) return false; for (const j of [0, 1]) if (two(3 + j).c && one.sides[j] !== 18) return false; }
    if (Q) { if (three(4).x && !(P && two(5).x === 3)) return false; for (const j of [0, 1]) if (three(2 + j).c && !(P && two(3 + j).c === 10)) return false; }
    return true;
  };
  const tot = () => { const u = [0, 0, 0, 0], c = [0, 0, 0, 0], d = [0, 0, 0, 0]; let e = 0; for (const o of L) for (const r of o.s) { for (let n = 0; n < 4; n++) u[n] += r.h[n]; c[o.t] += r.h[4]; d[o.t] += r.h[5]; e += r.e; } return { u, c, d, e }; };
  const value = ({ u, c, d, e }) => { let v = e, C = 0, D = 0; for (let n = 0; n < 4; n++) v += M[n] * max(0, u[n] - O[n]) + U[n] * u[n]; for (let t = 0; t < 4; t++) { const a = max(0, c[t] - own.types[t].c), b = max(0, d[t] - own.types[t].d); C += a; D += b; v += HUGE * (aim.q.c[t] * a + aim.q.d[t] * b) + U[4] * c[t] + U[5] * d[t]; } return v + over[0] * max(0, C - box[0]) + over[1] * max(0, D - box[1]); };
  let now = value(tot()), begin = now;
  const pair = (A, B) => {
    const a = L[A.i], b = L[B.i], same = A.i === B.i, ra = a.s[A.k], rb = b.s[B.k], t = tot(), p = a.t, q = b.t; for (let n = 0; n < 4; n++) t.u[n] -= ra.h[n] + rb.h[n]; t.c[p] -= ra.h[4]; t.d[p] -= ra.h[5]; t.c[q] -= rb.h[4]; t.d[q] -= rb.h[5]; t.e -= ra.e + rb.e;
    const sum = (e, pg, skip) => e.s.reduce((s, r, k) => { const page = k ? e.p2 && k < 7 ? 1 : 2 : 0; return page === pg && !skip.includes(k) ? s + r.v : s; }, 0), joint = same && A.page === B.page && A.page;
    const nA = A.page ? a.need[A.page] - sum(a, A.page, same ? [A.k, B.k] : [A.k]) : 0, nB = B.page ? b.need[B.page] - sum(b, B.page, same ? [A.k, B.k] : [B.k]) : 0;
    let ok = l => l; const RA = A.rows.filter(r => (joint || r.v >= nA) && (same || link(a, A.k, r))), RB = B.rows.filter(r => (joint || r.v >= nB) && (same || link(b, B.k, r)));
    let C0 = 0, D0 = 0, base = 0; for (let n = 0; n < 4; n++) if (n !== p && n !== q) { const x = max(0, t.c[n] - own.types[n].c), y = max(0, t.d[n] - own.types[n].d); C0 += x; D0 += y; base += HUGE * (aim.q.c[n] * x + aim.q.d[n] * y); }
    for (let n = 0; n < 4; n++) base += U[4] * t.c[n] + U[5] * t.d[n] + U[n] * t.u[n]; base += t.e;
    const [ux, uy, uw, ut] = t.u.map((v, n) => v - O[n]), pc = t.c[p] - own.types[p].c, pd = t.d[p] - own.types[p].d, qc = t.c[q] - own.types[q].c, qd = t.d[q] - own.types[q].d, kc = HUGE * aim.q.c[p], kd = HUGE * aim.q.d[p], hc = HUGE * aim.q.c[q], hd = HUGE * aim.q.d[q], one = p === q;
    let best = now - 1e-6, at = null;
    for (const r of RA) {
      const [x, y, w, z, c, d] = r.h, e0 = base + r.e + U[0] * x + U[1] * y + U[2] * w + U[3] * z + U[4] * c + U[5] * d;
      const cost = (X, Y, W, Z, c1, d1, c2, d2, e) => { let v = e; X += ux; if (X > 0) v += M[0] * X; Y += uy; if (Y > 0) v += M[1] * Y; W += uw; if (W > 0) v += M[2] * W; Z += ut; if (Z > 0) v += M[3] * Z; let C = C0, D = D0; c1 += pc; if (c1 > 0) { v += kc * c1; C += c1; } d1 += pd; if (d1 > 0) { v += kd * d1; D += d1; } if (!one) { c2 += qc; if (c2 > 0) { v += hc * c2; C += c2; } d2 += qd; if (d2 > 0) { v += hd * d2; D += d2; } } if (C > box[0]) v += over[0] * (C - box[0]); if (D > box[1]) v += over[1] * (D - box[1]); return v; };
      if (cost(x, y, w, z, c, d, 0, 0, e0) >= best) continue;
      for (const s of RB) {
        if (joint && r.v + s.v < nA) continue; const h = s.h, e = e0 + s.e + U[0] * h[0] + U[1] * h[1] + U[2] * h[2] + U[3] * h[3] + U[4] * h[4] + U[5] * h[5]; if (e >= best) { if (!aim.use) break; continue; }
        const v = one ? cost(x + h[0], y + h[1], w + h[2], z + h[3], c + h[4], d + h[5], 0, 0, e) : cost(x + h[0], y + h[1], w + h[2], z + h[3], c, d, h[4], h[5], e);
        if (v < best && (!same || link(a, A.k, r, B.k, s))) { best = v; at = [r, s]; }
      }
    }
    if (at) { a.s[A.k] = at[0]; b.s[B.k] = at[1]; now = value(tot()); return true; }
    return false;
  };
  for (let more = true; more;) { more = false; for (let i = 0; i < slots.length; i++) for (let j = 0; j < i; j++) { if (slots[i].rows.length && slots[j].rows.length && pair(slots[i], slots[j])) more = true; if (Date.now() > until) { more = false; i = slots.length; break; } } }
  if (now > begin - 1e-6) return null;
  const out = L.map(e => ({ t: e.t, b: keep(poolOf(goal, e.t, e.only), assemble(e.b.base, e.s[0].r, e.p2 ? e.s.slice(1, 7).map(r => r.r) : null, e.s.length > (e.p2 ? 7 : 1) ? e.s.slice(e.p2 ? 7 : 1).map(r => r.r) : null)) })), u = totals(out);
  return { list: out, owe: owes(u, own, aim), v: HUGE * owes(u, own, aim) + u.ease };
}
// What counts for a job: 自選 to open, and FAR more for those beyond the ones owned and for herbs that have none.
function wishOf(job) {
  const box = { c: job.box?.c || 0, d: job.box?.d || 0 }, FAR = box.c || box.d ? 100 : 1, r = { t: 4, ...job.rank }, low = Math.min(r.c, r.d, 5), k = h => 3 ** (Math.min(r[h], 5) - low), hard = h => r[h] > 5 ? 200 : 1;
  return { q: { c: [1, 1, 1, 1].map(() => k('c')), d: [1, 1, 1, 1].map(() => k('d')) }, over: { c: k('c') * (FAR * hard('c') - 1), d: k('d') * (FAR * hard('d') - 1) }, box, miss: Object.fromEntries([...'xywt'].map(h => [h, { ...WORTH, t: 8 }[h] * k(h) * FAR * hard(h)])), most: job.most };
}
function solveDeep(job, seconds, onBetter, aim = wishOf(job), from) {
  const goal = goalOf(job), own = { t: 0, ...job.own }, begin = Date.now(), end = begin + 1000 * seconds, whole = job.count.reduce((a, b) => a + b, 0), total = job.total && whole !== job.total ? job.total : 0, solo = n => n === 1, FAIL = { plan: null, short: Infinity, exact: true };
  const fits = n => goal === 10 || !n.some(solo), only = n => n.map(v => goal === 10 && v === 1);              // a single 武魂 of a type can't open the later pages
  if (!total && !fits(job.count) || total === 1 && goal > 10) return FAIL;
  const whole1 = [...Object.values(aim.miss), ...aim.q.c, ...aim.q.d, aim.over.c, aim.over.d].every(Number.isInteger) && !aim.use, up = v => whole1 ? Math.ceil(v - 1e-4) : v;
  const answer = (r, more) => { const u = totals(r.list), plan = [0, 1, 2, 3].map(t => r.list.filter(e => e.t === t).map(e => e.b).sort((a, b) => b.base - a.base || a.level - b.level || b.c - a.c || b.d - a.d)); return { plan, used: { x: u.x, y: u.y, w: u.w, t: u.t, types: u.types }, cost: tidy({ x: u.x, y: u.y, w: u.w, t: u.t, c: u.types.reduce((s, v) => s + v.c, 0), d: u.types.reduce((s, v) => s + v.d, 0) }), high: +plan.flat().reduce((s, b) => s + b.ease, 0).toFixed(3), short: r.owe, owe: r.owe, ...more }; };
  // Builds that fit what one to three builds of a plan leave to each other: what is used too much gets dearer until they fit.
  const refill = (list, o, stopAt) => {
    const made = [], unit = 1e6 * Math.max(1, aim.over.c, aim.over.d);
    for (let k = 0; k < 40 && Date.now() < stopAt; k++) {
      const out = new Set(); while (out.size < Math.min(list.length, 1 + k % 3)) out.add(Math.floor(dice() * list.length));
      const u = totals(list.filter((_, i) => !out.has(i))), mine = [...out].map(i => list[i]), room = [own.x - u.x, own.y - u.y, own.w - u.w, own.t - u.t, ...own.types.flatMap((v, t) => [v.c - u.types[t].c, v.d - u.types[t].d])], p = room.map((_, i) => unit * (i < 4 ? [15, 4, 8, 8][i] : 1) * .01 * (.2 + dice()));
      for (let turn = 0; turn < 7; turn++) {
        const need = room.map(v => -v);
        for (const e of mine) { const b = keep(poolOf(goal, e.t, o[e.t]), cheapest(goal, [p[0], p[1], p[2], p[3], p[4 + 2 * e.t], p[5 + 2 * e.t]], 1, o[e.t])[0].make()); made.push({ t: e.t, b }); need[0] += b.x; need[1] += b.y; need[2] += b.w; need[3] += b.t; need[4 + 2 * e.t] += b.c; need[5 + 2 * e.t] += b.d; }
        need.forEach((v, i) => p[i] = v > 0 ? p[i] * (1.3 + Math.min(1.5, v / 10)) : p[i] * (v < -3 ? .5 : .85));
      }
    }
    return made;
  };
  // Whole plans for a fixed number of each type, from the fractions the linear program ends with.
  const build = (n, part, worse, ms, floor, start) => {
    const o = only(n), t0 = Date.now(), stopAt = Math.min(end, t0 + ms); let hit = 0, extra = [], best = null;
    const pick = () => n.map((v, t) => { if (!v) return null; const l = poolOf(goal, t, o[t]).l, must = [...part, ...start || [], ...best?.list || [], ...extra].filter(e => e.t === t).map(e => e.b); return [...new Set([...must, ...l.map(b => [worse(t, b), b]).sort((a, b) => a[0] - b[0]).slice(0, 380).map(e => e[1])])]; });
    let sets = pick(), list = start || n.flatMap((v, t) => { const l = part.filter(e => e.t === t).sort((a, b) => b.v - a.v), out = []; l.forEach(e => { for (let k = Math.floor(e.v + 1e-6); k > 0 && out.length < v; k--) out.push({ t, b: e.b }); }); l.sort((a, b) => b.v % 1 - a.v % 1); for (let k = 0; out.length < v; k++) out.push({ t, b: (l[k % Math.max(1, l.length)] || { b: sets[t][0] }).b }); return out; });
    const ok = v => v < floor + .5 && up(v - .01) <= floor;
    for (let still = 0; still < 5;) {
      const r = mingle(own, aim, sets, best?.list || list, ok1 => { if (ok1 && !hit) hit = Date.now(); return Math.min(stopAt, hit ? hit + 350 : Infinity); }, ok, 12), z = large || goal > 14 && (!best || r.v < best.v - 1e-3 * best.v) || r.owe <= floor + 1e-6 && Date.now() > t0 + ms / 2 ? null : tune(goal, own, aim, r.list, Math.min(stopAt, Date.now() + 500), o); if (z && z.v < r.v) Object.assign(r, z);
      still = !best || r.v < best.v - 1e-3 * best.v ? 0 : still + 1; if (!best || r.v < best.v) best = r;
      if (Date.now() > Math.min(stopAt, hit ? hit + 350 : Infinity)) break;
      extra = refill(best.list, o, stopAt).concat(extra).slice(0, 900); sets = pick();
    }
    return best;
  };
  // Another try from a plan: one or two builds are swapped for good ones with any spread of stages over the pages, and all is fine tuned again.
  const shake = (best, n, price, until) => {
    const o = only(n), l = [...best.list], size = l.length, all = dice() < (size < 4 ? .7 : size < 6 ? .4 : 0);
    for (let k = 0, m = all ? size : 1 + (dice() < .5 && size > 1); k < m; k++) { const i = all ? k : Math.floor(dice() * size), t = l[i].t, p = price(t).map(v => (v + .02 * dice()) * (.6 + .8 * dice())), c = cheapest(goal, p, 1e-4, o[t], 60, .3 * dice()); l[i] = { t, b: keep(poolOf(goal, t, o[t]), c[Math.floor(c.length * dice() ** 2.5)].make()) }; }
    return tune(goal, own, aim, l, until, o);
  };
  const shakes = (best, n, price, until, floor) => { while (Date.now() < until && best.owe > floor + 1e-6) { const z = shake(best, n, price, Math.min(until, Date.now() + 400)); if (z && z.v < best.v - 1e-6) best = { ...z, n }; } return best; };
  if (from) {                                                                 // from a plan that is known, for other wishes
    const n = from.map(p => p.length), o = only(n), r = bound(goal, own, aim, { n, only: o }, begin + 450 * seconds, true), start = from.flatMap((p, t) => p.map(b => ({ t, b: keep(poolOf(goal, t, o[t]), { ...b, ease: b.ease ?? 0 }) })));
    const a = build(n, r.part, r.worse, 1000 * seconds, -1, start), b = build(n, r.part, r.worse, 500 * seconds, -1); return answer(b.v < a.v ? b : a, { exact: false, none: false, owe: Infinity });
  }
  const large = goal > 10 && (total || whole) > 6;                            // fine tuning takes too long here: whole builds get all the time
  const step1 = whole1 ? .999 : 1e-6;
  const known = job.hint?.flatMap((p, t) => p.map(b => ({ t, b: keep(poolOf(goal, t, only(job.hint.map(l => l.length))[t]), { ...b, w: b.w || 0, t: b.t || 0, top: b.top || 0, ease: b.ease ?? (b.two ? ease(b.two.at) : 0) }) })));
  if (!total) {
    const n = job.count, r = bound(goal, own, aim, { n, only: only(n) }, begin + 600 * seconds, true), floor = up(r.low);
    if (r.stop) return FAIL;
    if (lane.n > 1) onBetter?.({ low: floor, early: true }); const till = begin + (lane.n > 1 ? 950 : 600) * seconds, tell = () => { if (onBetter && best.owe !== told) { told = best.owe; onBetter(answer(best, { exact: false, none: floor > 0, early: true })); } }; let told = 0;
    let best = build(n, r.part, r.worse, (known ? 500 : lane.n > 1 && !large ? 600 : 1000) * seconds, floor); if (known) { const b = build(n, r.part, r.worse, 500 * seconds, floor, known); if (b.v < best.v) best = b; } if (best.owe > floor + 1e-6) tell();
    while (!large && best.owe > floor + 1e-6 && Date.now() < till) { const e = bound(goal, own, aim, { n, only: only(n) }, begin + 700 * seconds, true), b = build(n, e.part, e.worse, 400, floor); if (b.v < best.v) best = b; best = shakes(best, n, e.price, Math.min(till, Date.now() + 500), floor); tell(); }   // again with other builds
    const exact = best.owe <= floor + 1e-6;
    if (best.owe > (job.most ?? Infinity) + 1e-6) return { ...FAIL, exact: floor > job.most };
    return answer(best, { exact, none: floor > 0 });
  }
  // Any split: first the bound for all of them, then the splits nearest to the one it ends with.
  if ([0, 1, 2, 3].reduce((s, t) => s + capOf(job, t), 0) < total) return FAIL;
  const r = bound(goal, own, aim, { total, cap: job.cap }, begin + 400 * seconds, true), floor = up(r.low), mean = [0, 1, 2, 3].map(t => r.part.filter(e => e.t === t).reduce((s, e) => s + e.v, 0)), tried = new Set(); let best = null, given = 0;
  if (r.stop) return FAIL;
  if (lane.n > 1) onBetter?.({ low: floor, early: true });
  const splits = []; for (let a = 0; a <= total; a++) for (let b = 0; a + b <= total; b++) for (let c = 0; a + b + c <= total; c++) { const n = [a, b, c, total - a - b - c]; if (fits(n) && n.every((v, t) => v <= capOf(job, t))) splits.push(n); }
  if (!splits.length) return FAIL;
  const mine = i => splits.length < 20 || i % lane.n === lane.i;               // few splits: all searches look at all of them
  const far = (n, m) => n.reduce((s, v, t) => s + (v - m[t]) ** 2, 0), give = () => { if (onBetter && best && best.owe !== given) { given = best.owe; onBetter(answer(best, { exact: false, none: floor > 0, early: true })); } };
  if (known) best = { list: known, owe: owes(totals(known), own, aim), v: Infinity, n: job.hint.map(l => l.length) };
  const go = n => { tried.add(String(n)); const a = { ...aim, most: best ? best.owe - 1e-6 : undefined }, e = bound(goal, own, a, { n, only: only(n) }, end, false); if (e.stop) return; const b = build(n, e.part, e.worse, 180 * Math.max(1, seconds / 6), floor); if (!best || b.v < best.v) { best = { ...b, n }; give(); } }, v0 = known && best;
  if (v0) { v0.v = 1e6 * v0.owe + totals(known).ease; }
  for (const n of [...splits].sort((a, b) => far(a, mean) - far(b, mean)).slice(0, lane.n > 1 ? 11 : 7).filter((_, i) => mine(i))) { if (best && (best.owe <= floor + 1e-6 || Date.now() > end)) break; go(n); }
  while (Date.now() < end && best.owe > floor + 1e-6) { const n = splits.filter((n, i) => mine(i) && !tried.has(String(n)) && far(n, best.n) <= 6).sort((a, b) => far(a, best.n) - far(b, best.n) || far(a, mean) - far(b, mean))[0]; if (!n) break; go(n); }
  { const e = bound(goal, own, aim, { n: best.n, only: only(best.n) }, Date.now() + 1500, true), b = build(best.n, e.part, e.worse, large ? Math.max(700, end - Date.now()) : 1500, floor, best.list); if (b.v < best.v) best = { ...b, n: best.n }; }
  // Then again with other builds, for the splits whose own bound leaves room for one 自選 less. When there are none left, the plan is proven best.
  const lows = new Map(), had = new Map(); let proven = false;
  for (let k = 0, stop = large ? 0 : end; best.owe > floor + 1e-6 && Date.now() < stop; k++) {
    const l = splits.filter(n => !(lows.get(String(n)) > best.owe - step1 + 1e-6)); if (!l.length) { proven = true; break; }
    const fresh = l.filter(n => !lows.has(String(n)) && mine(splits.indexOf(n))).sort((a, b) => far(a, best.n) - far(b, best.n))[0], old = l.filter(n => lows.has(String(n))).sort((a, b) => lows.get(String(a)) - lows.get(String(b))), n = fresh && (k % 3 || !old.length) ? fresh : (old.length ? old : l)[(lane.i + Math.floor(k / 3)) % (old.length || l.length)];
    const old1 = total < 5 && k % (total < 3 ? 6 : 2) && had.get(String(n));   // a small group mostly goes on from the best plan its split had
    if (old1) { const z = shakes(old1.plan, n, old1.price, Math.min(stop, Date.now() + 500), Math.max(floor, lows.get(String(n)) || 0)); old1.plan = z; if (z.v < best.v) { best = z; give(); } continue; }
    const e = bound(goal, own, { ...aim, most: best.owe - step1 }, { n, only: only(n) }, Math.min(stop, Date.now() + 700), n !== fresh);
    if (e.stop || e.sure) lows.set(String(n), up(e.low)); else if (n === fresh) lows.set(String(n), 0); if (e.stop) continue;
    const f0 = Math.max(floor, lows.get(String(n)) || 0), b0 = { ...build(n, e.part, e.worse, 350, f0), n }, was = had.get(String(n))?.plan, b = was && was.v < b0.v ? was : total < 5 ? b0 : shakes(b0, n, e.price, Math.min(stop, Date.now() + 400), f0); had.set(String(n), { plan: b, price: e.price }); if (b.v < best.v) { best = b; give(); }
  }
  return answer(best, { exact: proven || best.owe <= floor + 1e-6, none: floor > 0, ...lane.n > 1 && { splits: splits.length, lows: [...lows] } });   // the page can prove a plan best with what all of them found out
}
// The same as nearby() for these stages.
function nearDeep(job, start, aim, ms) {
  const w = wishOf(job), OPEN = 1e5, use = Object.fromEntries(Object.entries(aim.use || {}).map(([h, v]) => [h, v / OPEN]));
  return solveDeep({ ...job, total: 0, count: start.map(p => p.length), own: { ...job.own, ...aim.own } }, ms / 1000, null, { q: { c: aim.c, d: aim.d }, over: aim.over, box: aim.box || w.box, miss: Object.fromEntries([...'xywt'].map(h => [h, 1e4 * w.miss[h]])), use: Object.keys(use).length ? use : undefined }, start);
}
// 10階 with 天鵝: one 武魂 that uses 天鵝 is set, for each type in turn, and the exact search does the others. Keeps r unless that opens fewer 自選.
function besideSwan(job, r, ms, onBetter) {
  if (!r.plan || r.exact || r.owe < 1 || (job.total || job.count.reduce((a, b) => a + b, 0)) < 3) return r;
  const until = Date.now() + ms, unit = job.box?.c || job.box?.d ? 10 : 1, own = job.own, n = job.total ? null : job.count, b = bound(10, own, wishOf(job), n ? { n, only: n.map(v => v === 1) } : { total: job.total, cap: job.cap }, Date.now() + 600, true);
  // The best build for each type and number of 天鵝. Those that use most of it go first, because that leaves most of the others.
  const tops = new Map(); for (const t of [0, 1, 2, 3]) if (n ? n[t] > 1 : capOf(job, t) > 1) for (const e of poolOf(10, t, false).l) if (e.t && e.t <= own.t && e.x <= own.x && e.y <= own.y && e.w <= own.w) { const v = b.worse(t, e), id = t + ',' + e.t, o = tops.get(id); if (!o || v < o.v - 1e-6) tops.set(id, { t, b: e, v }); }
  const now = r.plan.flatMap((p, t) => p.filter(b => b.t).map(b => ({ t, b }))), ones = own.t < 10 ? [...tops.values()].sort((a, b) => b.b.t - a.b.t || a.v - b.v).slice(0, 8).filter((_, i) => i % lane.n === lane.i).map(e => [e]) : [];
  for (const set of now.length ? [now, ...ones] : ones) {
    if (Date.now() > until || r.owe < 1) break;
    const u = totals(set), has = [0, 1, 2, 3].map(t => set.filter(e => e.t === t).map(e => e.b));
    const rest = { ...job, most: undefined, total: job.total ? job.total - set.length : 0, cap: job.cap?.map((v, t) => v === null ? null : v - has[t].length), count: job.count.map((v, t) => n ? v - has[t].length : v), own: { x: own.x - u.x, y: own.y - u.y, w: own.w - u.w, t: 0, types: own.types.map((v, t) => ({ c: v.c - u.types[t].c, d: v.d - u.types[t].d })) } };
    const over = [0, 0]; if (rest.own.x < 0 || rest.own.y < 0 || rest.own.w < 0) continue;
    rest.own.types.forEach(v => { over[0] += Math.max(0, -v.c); over[1] += Math.max(0, -v.d); v.c = Math.max(0, v.c); v.d = Math.max(0, v.d); });
    if (over[0] + over[1] >= r.owe || !(job.total ? rest.total : rest.count.some(Boolean))) continue;
    const q = solveExact(rest, Math.min(1.2, Math.max(.5, (until - Date.now()) / 1000))); if (!q.plan) continue;
    const plan = q.plan.map((p, t) => [...has[t], ...p]); if (has.some((l, t) => l.length && plan[t].length < 2)) continue;   // a single 武魂 of a type can't open the third page
    const d = solveDeep({ ...job, most: undefined, hint: plan }, .3);
    if (d.plan && d.owe < r.owe - 1e-6) { r = d; onBetter?.({ ...d, exact: false, early: true }); }
  }
  if (r.owe >= 1 && until - Date.now() > 300) { const d = solveDeep({ ...job, most: undefined, hint: r.plan }, (until - Date.now()) / 1000); if (d.plan && d.owe < r.owe - 1e-6) r = d; }
  return r;
}
/* The answer for a job. 4階 to 10階 on the first page and 10階 without 天鵝 go through the exact search of solveExact(), everything else through solveDeep().
   The exact search leaves out some second pages. When a plan of it still opens 自選 and the bound says there may be one that opens fewer, solveDeep() goes on from it with all of them. */
function solveHerbs(job, seconds = 25, onBetter) {
  if (job.total && [0, 1, 2, 3].reduce((s, t) => s + capOf(job, t), 0) < job.total) return { plan: null, short: Infinity, exact: true, none: true };
  if (job.brief) return isDeep(job) || job.mode !== 'mix' || job.less || job.bar || job.unsure ? solveHerbs({ ...job, brief: false }, seconds) : briefly(job);
  // Without a type that has two 武魂 there are only first pages: the exact search settles that by itself.
  if (job.mode === 'mix' && (job.total ? job.total === 1 : job.count.every(n => n < 2)) && !(job.less || job.bar || job.unsure)) { const one = r => { if (r.used) r.used.t = 0; return r; }; return one(solveExact({ ...job, lane: undefined }, seconds, onBetter && (r => onBetter(one(r))))); }
  if (job.lane) { lane = job.lane; luck = 11 + 7919 * lane.i; try { return oneLane({ ...job, lane: undefined }, seconds, onBetter); } finally { lane = { i: 0, n: 1 }; } }
  if (isDeep(job)) {
    if (goalOf(job) > 10) return solveDeep(job, Math.min(seconds, 8), onBetter);
    const s = Math.min(1, seconds / 8), r = solveDeep(job, 2 * s, onBetter); if (!r.plan || r.owe < 1) return r;
    const least = leastOf(job); if (least > r.owe - .999) return { ...r, exact: true };
    const d = freely(() => besideSwan(job, { ...r, exact: false }, 5500 * s, onBetter)); return { ...d, exact: least > d.owe - .999 };
  }
  const out = r => { if (r.used) r.used.t = 0; return r; };
  if (job.mode !== 'mix') return out(solveExact(job, seconds, onBetter && (r => onBetter(out(r)))));
  const unit = job.box?.c || job.box?.d ? 10 : 1, n = job.total ? null : job.count, plain = job.less || job.bar || job.unsure || n && !n.some(Boolean);   // unit: solveExact() counts in tenths when 自選 are owned
  const floor = plain ? 0 : leastOf(job);
  if (floor > (job.most ?? Infinity) / unit + .001) return { plan: null, short: Infinity, exact: true, none: true };
  const r = out(solveExact(job, floor > .001 ? Math.min(seconds * .7, 4) : Math.min(seconds, 8), onBetter && (r => onBetter(out(r))))), owe = r.plan ? r.owe ?? r.short : Infinity;
  if (!owe || plain) return r;
  const most = Math.min(owe, job.most ?? Infinity) / unit; if (floor > most - .999) return r.plan ? { ...r, exact: r.exact || floor > owe / unit - .999 } : r;
  const d = solveDeep({ ...job, most: job.most === undefined ? undefined : job.most / unit, hint: r.plan }, Math.min(2.5, seconds / 3));
  const low = !d.plan ? { ...r, exact: r.exact && !!d.exact } : d.owe * unit < owe - 1e-6 ? { ...d, short: d.short * unit, owe: d.owe * unit } : { ...r, exact: !!d.exact }, left = low.plan ? low.owe ?? low.short : most * unit;
  // 10階 again with every level, kept only when that opens fewer 自選.
  if (floor > left / unit - .999) return { ...low, exact: true };
  const h = freely(() => solveExact({ ...job, most: undefined }, Math.min(2.5, seconds / 3))), more = h.plan ? h.owe ?? h.short : Infinity;
  return more < left - .5 * unit && more <= (job.most ?? Infinity) ? { ...out(h), exact: floor > more / unit - .999 } : { ...low, exact: false };
}
// Whether the herbs and the 自選 owned are enough for this job. First whether that can be ruled out, which is quick. gap: then find the nearest plan all the same, to see what is missing.
const enough = (job, r) => !!r.plan && [...'xywt'].every(h => !(r.used[h] > job.own[h])) && ['c', 'd'].every(h => r.used.types.reduce((s, u, t) => s + Math.max(0, u[h] - job.own.types[t][h]), 0) <= (job.box?.[h] || 0));
function rung(job, gap, seconds) {
  const ones = v => ({ c: v, d: v }), goal = isDeep(job) || job.mode === 'mix' ? goalOf(job) : 0, aim = { q: { c: [0, 0, 0, 0], d: [0, 0, 0, 0] }, over: ones(1), box: { ...ones(0), ...job.box }, miss: { x: 1, y: 1, w: 1, t: 1 } };
  if (goal && !gap && freely(() => bound(goal, { t: 0, ...job.own }, aim, job.total ? { total: job.total, cap: job.cap } : { n: job.count, only: job.count.map(v => goal === 10 && v === 1) }, Date.now() + 900, false).low) > .001) return { able: false };
  const r = solveHerbs(job, seconds), able = enough(job, r); return { able, r };
}
const freely = f => { loose = true; try { return f(); } finally { loose = false; } };
// The fewest 自選 any 10階 plan can open, whatever its levels.
const leastOf = job => freely(() => bound(10, { t: 0, ...job.own }, wishOf(job), job.total ? { total: job.total, cap: job.cap } : { n: job.count, only: job.count.map(v => v === 1) }, Date.now() + 700, false).low);
// One of several searches for the same job. For 10階 without 天鵝 each goes another way: the exact search or solveDeep(), with low levels or with every level.
function oneLane(job, seconds, onBetter) {
  if (goalOf(job) > 10 && isDeep(job)) return solveDeep(job, seconds, onBetter);
  const end = Date.now() + 1000 * seconds, left = () => (end - Date.now()) / 1000, way = lane.i % 4, unit = !isDeep(job) && (job.box?.c || job.box?.d) ? 10 : 1;
  const out = r => { if (r.used && !isDeep(job)) r.used.t = 0; return r; }, scaled = r => r.plan ? out({ ...r, short: r.short * unit, owe: r.owe * unit }) : r, owe = r => r.plan ? r.owe ?? r.short : Infinity;
  if (isDeep(job)) {
    const r = solveDeep(job, .4 * seconds, onBetter); if (!r.plan || r.owe < 1) return r;
    const least = leastOf(job); if (least > r.owe - .999) return { ...r, exact: true };
    const d = freely(() => besideSwan(job, { ...r, exact: false }, 1000 * left(), onBetter)); return { ...d, exact: least > d.owe - .999 };
  }
  const least = leastOf(job); onBetter?.({ low: least, early: true });
  let r = way === 1 ? out(freely(() => solveExact(job, seconds))) : way > 1 ? scaled(way === 2 ? solveDeep(job, seconds) : freely(() => solveDeep(job, seconds))) : out(solveExact(job, seconds, onBetter && (r => onBetter(out(r)))));
  if (!owe(r)) return r;
  if (least > owe(r) / unit - .999) return { ...r, exact: true };
  if (way < 2 && r.plan && left() > .4) { const go = () => solveDeep({ ...job, hint: r.plan }, left()), d = scaled(way ? freely(go) : go()); if (owe(d) < owe(r) - .5 * unit) r = d; }
  return { ...r, exact: least > owe(r) / unit - .999 };
}
// A quick plan for fixed numbers of each type, for the other 方案: a short exact search, then every level from what it found. On average as cheap as the long way.
function briefly(job) {
  const unit = job.box?.c || job.box?.d ? 10 : 1, most = (job.most ?? Infinity) / unit, out = r => { if (r.used) r.used.t = 0; return r; }, least = leastOf(job);
  if (least > most + .001) return { plan: null, short: Infinity, exact: true, none: true };
  const r = out(solveExact({ ...job, most: undefined }, .8)), owe = r.plan ? (r.owe ?? r.short) / unit : Infinity; if (least > owe - .999) return r;
  const d = freely(() => solveDeep({ ...job, most: undefined, hint: r.plan || undefined }, .8)); return d.plan && d.owe < owe - .5 ? out({ ...d, short: d.short * unit, owe: d.owe * unit }) : r;
}

