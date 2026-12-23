const TYPES = ['强攻', '敏攻', '控制', '辅助'];
const SIDE = [0, 1, 2, 3, 4, 5, 6, 8, 10, 13, 18];                       // 大草 used on one side at 0级 to 10级: each level costs 1 1 1 1 1 1 2 2 3 5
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

// Second page: ways to gain 1 or 2 stages, as [stages, 相思, 幽香, 望穿, 大草, 小草]. Rules from the WeChat calculator 清念算簿.
function secondPage(level, xFull, cFull) {
  const list = [], add = (...o) => list.push(o);
  const mix = (l, x, y, w, n) => { for (let c = 0; c <= n; c += 2) add(l, x, y, w, c, n - c); };
  if (xFull) { mix(1, 1, 0, 1, 2); add(1, 1, 2, 0, 0, 4); add(2, 2, 3, 0, 0, 8); mix(2, 3, 0, 0, 6); }
  mix(1, 0, 0, 2, 10); mix(2, 0, 0, 4, 18); mix(2, 0, 0, 6, 2);
  if (cFull) { add(1, 0, 0, 0, 20, 5); add(2, 0, 0, 0, 20, 31); add(2, 0, 6, 0, 16, 10); }
  const out = list.filter(o => o[0] >= level), sum = (a, b) => a.map((v, i) => v + b[i]);
  if (level === 2) list.forEach((a, i) => {
    if (a[0] !== 1) return;
    for (const b of list.slice(i + 1)) if (b[0] === 1) out.push(sum(a, b));
    if (a[4] >= 18) out.push(sum(a, [1, 0, 3, 0, 8, 5]));
  });
  return out.map(([, x, y, w, c, d]) => ({ x, y, w, c, d }));
}

// Which slot of a second page takes what, as levels. Pairs are [right, left]. Returns null if a total can't be placed. High levels need a 武魂 of a high level, so they are kept low.
function place2(p) {
  // 望穿: the slot above 相思 can take some of it, so 2 can be 1 below and 1 above instead of 2 below.
  let best = null;
  for (const w of p.x ? { 0: [[0, 0]], 1: [[1, 0]], 2: [[1, 1], [2, 0]], 3: [[2, 1]] }[p.w] || [] : { 0: [[0, 0]], 2: [[2, 0]], 4: [[3, 0]], 6: [[4, 0]] }[p.w] || []) {
    const a = place2with(p, w), v = a && Object.values(a).flat().reduce((s, v) => s + v * v, 0);
    if (a && (!best || v < best.v)) best = { a, v };
  }
  return best && best.a;
}
function place2with(p, w) {
  const far = !p.x && p.y, full = p.c >= 20;
  const [up, arm] = far ? [[0, 0], [0, 0]] : { 0: [[0, 0], [0, 0]], 2: [[1, 1], [1, 1]], 3: [[2, 0], [3, 1]] }[p.y] || [];
  if (!up || p.x && p.y === 3 && p.x < 2) return null;
  const low = far ? [p.y === 6 ? 2 : 0, 2] : [0, 0], hand = far ? [2, 2] : [full ? 2 : 0, 0], k = p.c / 2;
  const c = full ? [8, k - 9] : far ? [4, 4] : [Math.ceil(k / 2), k >> 1];   // 8 costs 18, so 20 is 8 on one side and 1 on the other
  let rest = (p.d - 5 * (hand[0] + hand[1]) / 2) / 2 - arm[0] - arm[1];
  const cap = [0, 1, 2, 3, 3][w[0]], by = [...arm], side = [0, 0], inner = [0, 0], outer = [0, 0];
  // Every level up to 3 costs 2, so they are spread out: always one more level for the lowest slot. High levels need a 武魂 of a high level.
  // Only the plan with 26 left over goes further: 14 for level 5, which opens the slot behind it, then 6 and 6.
  if (rest === 13) { rest = 0; inner[0] = 5; inner[1] = outer[0] = 3; }
  const open = [...(p.y || p.w || !p.x ? [] : [[by, 0, 3], [by, 1, 3]]), [side, 0, cap], [side, 1, cap], [inner, 0, 3], [inner, 1, 3]];
  while (rest > 0) { const free = open.filter(([l, i, n]) => l[i] < n); if (!free.length) break; const [l, i] = free.reduce((a, b) => b[0][b[1]] < a[0][a[1]] ? b : a); l[i]++; rest--; }
  const at = { x: p.x, w: w[0], top: w[1], up, low, c, hand, arm: by, side, inner, outer };
  return rest || c[1] > 6 ? null : at;
}
// How high the levels of a second page are. Levels 0 and 1 are free, 2 counts 1, and each level above that eight times as much as the one before.
const strain = p => { if (!p) return 0; const a = place2(p); return a ? Object.values(a).flat().reduce((s, v) => s + (v > 1 ? 8 ** (v - 2) : 0), 0) : 1e9; };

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
  const id = mode + kind;
  if (buildCache[id]) return buildCache[id];
  let list = [];
  if (kind !== 'two') list = firstPage(mode === 'mix' ? 175 : +mode).map(p => ({ x: p.x, y: p.y, w: 0, c: p.c, d: p.d, level: 0, one: p }));
  if (kind !== 'one') for (const [target, level] of [[140, 1], [108, 2]]) {
    const pages = {};
    for (const p of firstPage(target)) {
      const xf = p.x === 2, cf = p.c === 36;
      for (const s of pages[[xf, cf]] ||= pareto(secondPage(level, xf, cf))) list.push({ x: p.x + s.x, y: p.y + s.y, w: s.w, c: p.c + s.c, d: p.d + s.d, level, one: p, two: s });
    }
  }
  for (const o of list) o.strain = strain(o.two);
  return buildCache[id] = pareto(list.sort((a, b) => a.strain - b.strain));   // of builds that take the same herbs, the one with the lowest levels stays
}

const flat = set => set.flat5 ||= { n: set.length, d5: Float64Array.from(set.flatMap(o => [o.x, o.y, o.w, o.c, o.d])) };
const NONE = 32767, LATE = 'late', aloneCache = {}, THIN = 250, LEAD = 400, SPARE = 300;                 // SPARE: how long to look for a plan that uses less, once it is settled what has to be opened
const USE = { x: 1, y: 1, w: 5, c: 10, d: 3 };                             // when the stock is enough: how much using one of each herb counts
const WORTH = { x: 15, y: 4, w: 8, c: 1, d: 1 };                         // 大草 and 小草: one 自选 each. The others: roughly how much 小草 it takes to replace one
/* job: { mode: '48'|'73'|'108'|'175'|'mix', own: {x, y, w, types: [{c, d}×4]}, count: [4],
          second: [4: how many builds use the second page, null = free],
          rank: {x, y, w, c, d}: 1 = run short of it first … 5 = protect it most. The same number counts equally. 6 = cannot run short,
          box: {c, d}: 大草自选 and 小草自选 owned; each gives one herb of any type,
          total: how many builds in all, when the planner may choose the split. count is then the least for each type,
          bar: types that must not need any 自选 (optional),
          less: {t, k, far} (optional): each 自选 for type t counts k times, k whole. far: also those that aren't owned,
          lacks (optional): known from another run that the stock alone isn't enough (unsure: only assumed). least: the smallest shortage known to be possible,
          most (optional): only a plan that owes at most this much is wanted (owe: what a plan opens and still lacks, as returned),
          plain (optional): first look for the smallest shortage as if no 自选 were owned. If those owned cover it, nothing opens fewer. }
   Order of importance: nothing missing after opening the 自选 owned, then fewest 自选 opened. After that a short look for a plan that uses less.
   Each step up in rank makes a herb count three times as much;
   one that cannot run short counts so much that it only does when every plan would. A herb still missing counts as much as opening 100.
   Returns exact: false if time ran out before the plan was proven best, and none: true if it is proven that the stock alone isn't enough. */
/* Of a long list, the builds that are among the best n for some price of each herb, and the best many for each of the prices given. */
function shortList(set, n, prices, many, also = []) {
  if (set.length < 400) return set;
  const top = (p, n) => { const v = Float64Array.from(set, o => p[0] * o.x + p[1] * o.y + p[2] * o.w + p[3] * o.c + p[4] * o.d), line = Float64Array.from(v).sort()[n - 1], l = []; for (let i = 0; i < v.length && l.length < n; i++) if (v[i] <= line) l.push(i); return l; };
  const keep = new Set(set.tops ||= [4, 15, 45].flatMap(x => [1, 4, 11].flatMap(y => [3, 8, 22].flatMap(w => [.6, 1, 3.3].flatMap(c => top([x, y, w, c, 1], n))))));
  for (const p of prices) for (const i of top(p, many)) keep.add(i);
  set.forEach((o, i) => { if (also.some(b => b.x === o.x && b.y === o.y && b.w === o.w && b.c === o.c && b.d === o.d)) keep.add(i); });
  return [...keep].sort((a, b) => a - b).map(i => set[i]);
}

function solveHerbs(job, seconds = 25, onBetter) {
  let begin = Date.now();
  // A split that already adds up to the total is a fixed split, which is quicker to solve.
  if (job.total && job.count.reduce((a, b) => a + b, 0) === job.total) job = { ...job, total: 0, second: job.count.map(n => n > 1 && job.mode === 'mix' ? null : 0) };
  const { own } = job, box = { c: job.box?.c || 0, d: job.box?.d || 0 }, FAR = box.c || box.d ? 100 : 1, FINE = FAR > 1 ? 10 : 1;
  let end = begin + seconds * 400;                                        // moved later for the second stage
  const N = job.total || 0, parts = [];                                   // N > 0: the planner chooses the split
  job.count.forEach((n, t) => {
    if (!n && !N) return;
    const k = N ? null : job.mode === 'mix' ? job.second[t] : 0;
    const steps = N ? Array(N).fill('any') : k === null ? Array(n).fill('any') : [...Array(k).fill('two'), ...Array(n - k).fill('one')];
    parts.push({ t, n, own: own.types[t], steps: steps.map(s => { const set = buildsFor(job.mode, job.mode === 'mix' ? s : 'one'); return job.thin?.[t]?.get(set) || set; }) });
  });
  // One weight per herb: 相思, 幽香, 望穿, then 大草 and 小草 for each type.
  const R = 3 + parts.length * 2, have = [own.x, own.y, own.w, ...parts.flatMap(p => [p.own.c, p.own.d])];
  const herb = i => i < 3 ? 'xyw'[i] : i % 2 ? 'c' : 'd';
  const use = have.map((_, i) => USE[herb(i)]);
  const open = {}, gone = {};                                             // price of opening one 自选, and of one herb still missing
  Object.keys(WORTH).forEach(h => { const k = Math.min(job.rank[h], 5), p = WORTH[h] * 3 ** (k - 1) * FINE; gone[h] = p * FAR * (job.rank[h] > 5 ? 200 : 1); open[h] = box[h] ? p : gone[h]; });
  const barred = i => i > 2 && !!job.bar?.includes(parts[(i - 3) >> 1].t);  // no 自选 for this type: running short counts as much as for a herb that cannot run short
  const tilt = have.map((_, i) => i > 2 && job.less?.t === parts[(i - 3) >> 1].t ? (job.less.k - 1) * (job.less.far ? gone : open)[herb(i)] : 0);
  const miss = have.map((_, i) => gone[herb(i)] * (barred(i) && job.rank[herb(i)] < 6 ? 200 : 1) + tilt[i]);   // 大草 and 小草 are adjusted in step 2

  // Cheapest builds under the weights, and how much those would use in total.
  // rest(i, s, done): the least the remaining builds can cost once type i has s builds (done: it gets no more).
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
      return { sum, used, rest: (i, s) => { let v = sum; for (let j = 0; j < s; j++) v -= low[i][j]; return v; } };
    }
    const each = low.map(l => l[0]), least = Math.min(...each), best = each.indexOf(least);
    let left = N;
    parts.forEach((p, i) => { sum += p.n * each[i]; left -= p.n; add(i, pick[i][0], p.n); });
    sum += left * least; add(best, pick[best][0], left);
    const other = each.map((_, i) => Math.min(...each.filter((_, j) => j !== i)));
    return { sum, used, rest: (i, s, done) => {
      const own = Math.max(0, parts[i].n - s);
      if (done && own) return Infinity;
      let v = own * each[i], n = N - s - own;
      parts.forEach((p, j) => { if (j !== i) { v += p.n * each[j]; n -= p.n; } });
      return n < 0 ? Infinity : n ? v + n * (done ? other[i] : least) : v;
    } };
  }
  /* Best weights, from a small linear program that allows fractions of builds (simplex, adding builds as needed).
     goal: 'use' = least herbs used within the stock, 'short' = least missing, 'fit' = smallest share of the stock,
     'tie' = least used when S may be missing (rate: what one missing herb is then worth),
     'pool' = least missing with shared 自选 (pool: what one missing 大草 and 小草 then cost). */
  function weights(goal, S) {
    const sets = [];                                                      // which builds count towards which row
    let M = R;
    const need = [], total = N ? M++ : -1;
    if (N) need[total] = N;
    const top = Math.max(...miss), B = goal === 'tie' ? M++ : -1;           // B: the row that limits how much is missing
    if (B >= 0) need[B] = S / top + 1e-7;
    const pools = goal === 'pool' ? { c: M++, d: M++ } : null;
    if (pools) for (const h in pools) need[pools[h]] = box[h] + 1e-7;
    parts.forEach((p, i) => {
      if (N) { const rows = [total]; if (p.n) { need[M] = p.n; rows.push(M++); } sets.push({ i, set: p.steps[0], rows }); }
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
    const id = kind + ls + ',' + rate, old = potCache[id];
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
      if (!N) need[p.n] = A[p.n][0]; else for (let n = p.n; n <= N; n++) need[n] = n === 1 ? one(buildsFor(job.mode, 'one')) : A[n][0];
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
      for (let n = p.n; n <= all; n++) out[n] = n === 1 ? lowest(single, w) : n * v;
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
        if (N > 1) runs[i].push([grow(i, p.steps, n => n > 1 && n >= p.n), 2, N]);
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
          if (extra) {                                                    // shared 自选: what each type is short of has to be added up later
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
      const one = share.indexOf(1);                                       // avoid leaving a type with a single build
      share[one >= 0 ? one : left > 1 ? share.indexOf(Math.min(...share)) : share.indexOf(Math.max(...share))]++;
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
    return aloneCache[id] ||= solveHerbs({ ...job, count: job.count.map((n, t) => t === p.t ? n : 0), box, part: true, thin: undefined, start: undefined, plain: false, lacks: false, least: 0, most: undefined }, 2);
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
    const { owe, short, ...r } = solveHerbs({ ...job, start: near, thin, lacks: true, plain: false, most: undefined }, Math.min(6, seconds / 2));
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
    const fit1 = (own, thin, seconds) => solveHerbs({ ...job, own, thin, box: { c: 0, d: 0 }, less: undefined, bar: undefined, start: undefined, plain: false, lacks: false, least: 0, low: 0, most: 0, part: true }, seconds);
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
    const r = solveHerbs({ ...job, box: { c: 0, d: 0 }, plain: false, lacks: true, unsure: !none, least: job.low || 0, most: job.most && Math.floor(job.most / FINE) }, seconds * .8);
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

  // Shared 自选: opening one is cheap until they run out, and then a missing herb is dear. Search with one fixed price in between:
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
      const most = wide(gap).map((v, i) => i < 3 ? v : Math.min(v, have[i] + box[herb(i)] + Math.floor(Math.max(0, best.real / 1e6) / gone[herb(i)])));   // no type can lack more than all 自选 and what the best plan so far lacks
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
    gap = Math.min(gap === first - 1 ? first : took > 250 ? gap + Math.max(step, open.c, open.d) : gap + step, short() - 1);   // slow rounds go up by a whole 自选 at a time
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
   start: [4 lists of builds]. aim: { c: [4], d: [4]: what one 自选 for each type counts, over: {c, d}: what one more than those owned counts on top,
   use: {x, y, w, c, d}: what using one of each herb counts, once the 自选 are settled,
      own: {x, y, w}, box: {c, d}: to be used in place of what is owned, miss: {x, y, w}: what one missing herb counts (optional) } */
function nearby(job, start, aim, ms = 500) {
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
  return { plan, used: { x: u.x, y: u.y, w: u.w, types: u.c.map((c, t) => ({ c, d: u.d[t] })) }, cost: USE.x * u.x + USE.y * u.y + USE.w * u.w + u.c.reduce((s, c, t) => s + USE.c * c + USE.d * u.d[t], 0), owe: Infinity, score: v, exact: false, none: false };
}

// All builds that can have the lowest levels under some stock: none here has another one that takes no more of anything and has levels as low.
function lowBuilds(kind) {
  if (buildCache['low' + kind]) return buildCache['low' + kind];
  let list = [...buildsFor('mix', 'one')];
  if (kind !== 'one') for (const [target, level] of [[140, 1], [108, 2]]) {
    const pages = {};
    for (const p of firstPage(target)) for (const s of pages[[p.x === 2, p.c === 36]] ||= secondPage(level, p.x === 2, p.c === 36).map(s => ({ s, v: strain(s) })).filter((a, i, l) => a.v < 1e9 && !l.some((b, j) => b !== a && b.v <= a.v && 'xywcd'.split('').every(h => b.s[h] <= a.s[h]) && (j < i || b.v < a.v || 'xywcd'.split('').some(h => b.s[h] < a.s[h]))))) list.push({ x: p.x + s.s.x, y: p.y + s.s.y, w: s.s.w, c: p.c + s.s.c, d: p.d + s.s.d, level, one: p, two: s.s, strain: s.v });
  }
  return buildCache['low' + kind] = list;
}
/* The same plan with the lowest levels on the second pages that the stock allows, because a high level needs a 武魂 of a high level.
   Herbs that are there may all be used for it (but not those in save), and it never opens or lacks more of anything. It changes two builds at a time. */
function gentle(job, r, save = {}, ms = 250, tries = 12) {
  if (!r?.plan || job.mode !== 'mix') return r;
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

