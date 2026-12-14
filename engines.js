/* B&B - bulmaca üreticileri ve çözücüler.
   Her üretici tek çözümlü bulmaca döndürür. */
(function (root) {
  'use strict';

  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function range(n) { const a = []; for (let i = 0; i < n; i++) a.push(i); return a; }
  const NBC = {};
  function nbrs(n) { // her kutunun yatay/dikey komşuları
    if (NBC[n]) return NBC[n];
    const L = [];
    for (let i = 0; i < n * n; i++) {
      const r = (i / n) | 0, c = i % n, o = [];
      if (r > 0) o.push(i - n);
      if (c < n - 1) o.push(i + 1);
      if (r < n - 1) o.push(i + n);
      if (c > 0) o.push(i - 1);
      L.push(o);
    }
    return (NBC[n] = L);
  }

  // ---------------------------------------------------------------
  // YILDIZLAR: her satır, sütun ve bölgede 1 yıldız; yıldızlar değmez
  // ---------------------------------------------------------------
  const Stars = {
    sizes: [6, 8, 9, 10],
    randomSol(n) {
      const cur = new Array(n), used = new Uint8Array(n);
      (function rec(r, prev) {
        if (r === n) return true;
        for (const c of shuffle(range(n))) {
          if (used[c] || (prev >= 0 && Math.abs(c - prev) <= 1)) continue;
          used[c] = 1; cur[r] = c;
          if (rec(r + 1, c)) return true;
          used[c] = 0;
        }
        return false;
      })(0, -1);
      return cur;
    },
    grow(n, sol) {
      const N = n * n, reg = new Array(N).fill(-1), w = [];
      for (let r = 0; r < n; r++) { reg[r * n + sol[r]] = r; w.push(0.3 + Math.random() * 1.2); }
      const NB = nbrs(n), tw = w.reduce((a, b) => a + b, 0);
      let left = N - n;
      while (left > 0) {
        let x = Math.random() * tw, k = 0;
        while (k < n - 1 && (x -= w[k]) > 0) k++;
        const opts = [];
        for (let i = 0; i < N; i++) if (reg[i] === k) for (const j of NB[i]) if (reg[j] === -1) opts.push(j);
        if (!opts.length) continue;
        reg[opts[rnd(opts.length)]] = k;
        left--;
      }
      return reg;
    },
    connected(n, reg, k) {
      const N = n * n, NB = nbrs(n);
      let start = -1, total = 0;
      for (let i = 0; i < N; i++) if (reg[i] === k) { total++; if (start < 0) start = i; }
      if (!total) return false;
      const seen = new Uint8Array(N), st = [start];
      seen[start] = 1;
      let cnt = 0;
      while (st.length) {
        const i = st.pop(); cnt++;
        for (const j of NB[i]) if (!seen[j] && reg[j] === k) { seen[j] = 1; st.push(j); }
      }
      return cnt === total;
    },
    solve(n, reg, limit, sol) {
      const usedCol = new Uint8Array(n), usedReg = new Uint8Array(n), cur = new Array(n);
      const lastRow = new Array(n).fill(0);
      for (let i = 0; i < n * n; i++) lastRow[reg[i]] = Math.max(lastRow[reg[i]], (i / n) | 0);
      let count = 0, alt = null;
      (function rec(r, prev) {
        if (r === n) {
          count++;
          if (sol && !alt && cur.some((c, i) => c !== sol[i])) alt = cur.slice();
          return count >= limit;
        }
        // yıldızı olmayan bir bölge artık geride kaldıysa bu dal boşuna
        for (let g = 0; g < n; g++) if (!usedReg[g] && lastRow[g] < r) return false;
        for (let c = 0; c < n; c++) {
          if (usedCol[c] || (prev >= 0 && Math.abs(c - prev) <= 1)) continue;
          const g = reg[r * n + c];
          if (usedReg[g]) continue;
          usedCol[c] = usedReg[g] = 1; cur[r] = c;
          if (rec(r + 1, c)) return true;
          usedCol[c] = usedReg[g] = 0;
        }
        return false;
      })(0, -1);
      return { count, alt };
    },
    repair(n, reg, sol, alt) {
      const NB = nbrs(n), cells = [];
      for (let r = 0; r < n; r++) if (alt[r] !== sol[r]) cells.push(r * n + alt[r]);
      shuffle(cells);
      for (const i of cells) {
        const old = reg[i];
        const opts = shuffle([...new Set(NB[i].map((j) => reg[j]).filter((g) => g !== old))]);
        for (const g of opts) {
          reg[i] = g;
          if (this.connected(n, reg, old)) return true;
          reg[i] = old;
        }
      }
      return false;
    },
    minRegion(n, reg) {
      const sz = new Array(n).fill(0);
      for (const g of reg) sz[g]++;
      return Math.min(...sz);
    },
    generate(level) {
      const n = this.sizes[level], minSize = n >= 8 ? 3 : 2;
      for (;;) {
        const sol = this.randomSol(n), reg = this.grow(n, sol);
        for (let it = 0; it < 150; it++) {
          const res = this.solve(n, reg, 2, sol);
          if (res.count === 1) {
            if (this.minRegion(n, reg) < minSize) break;
            const perm = shuffle(range(n));
            return { n, reg: reg.map((g) => perm[g]), sol };
          }
          if (!res.alt || !this.repair(n, reg, sol, res.alt)) break;
        }
      }
    }
  };

  // ---------------------------------------------------------------
  // DENGE: iki şekil, satır/sütunda eşit sayı, yan yana en fazla 2,
  // = (aynı) ve × (farklı) işaretleri
  // ---------------------------------------------------------------
  const Bin = {
    cfg: [{ n: 6, keep: 0.4, marks: 3 }, { n: 6, keep: 0, marks: 10 }, { n: 8, keep: 0, marks: 14 }, { n: 10, keep: 0, marks: 20 }],
    ctx(n, marks) {
      const mk = Array.from({ length: n * n }, () => []);
      for (const m of marks) { mk[m.a].push(m); mk[m.b].push(m); }
      return mk;
    },
    ok(n, g, mk, i, v) {
      const r = (i / n) | 0, c = i % n, h = n / 2;
      let rc = 0, cc = 0;
      for (let k = 0; k < n; k++) { if (g[r * n + k] === v) rc++; if (g[k * n + c] === v) cc++; }
      if (rc >= h || cc >= h) return false;
      const at = (y, x) => (y === r && x === c ? v : g[y * n + x]);
      for (let s = c - 2; s <= c; s++)
        if (s >= 0 && s + 2 < n && at(r, s) === v && at(r, s + 1) === v && at(r, s + 2) === v) return false;
      for (let s = r - 2; s <= r; s++)
        if (s >= 0 && s + 2 < n && at(s, c) === v && at(s + 1, c) === v && at(s + 2, c) === v) return false;
      for (const m of mk[i]) {
        const w = g[m.a === i ? m.b : m.a];
        if (w >= 0 && (m.t === 0) !== (w === v)) return false;
      }
      return true;
    },
    propagate(n, g, mk) {
      let changed = true;
      while (changed) {
        changed = false;
        for (let i = 0; i < n * n; i++) {
          if (g[i] >= 0) continue;
          const a = this.ok(n, g, mk, i, 0), b = this.ok(n, g, mk, i, 1);
          if (!a && !b) return false;
          if (a !== b) { g[i] = a ? 0 : 1; changed = true; }
        }
      }
      return true;
    },
    // maxNodes aşılırsa "tek değil" sayılır (üretim hızlı ve kararlı kalsın)
    count(n, g0, mk, limit, rand, maxNodes) {
      let count = 0, sol = null, nodes = 0;
      const rec = (g) => {
        if (maxNodes && ++nodes > maxNodes) { count = limit; return true; }
        if (!this.propagate(n, g, mk)) return false;
        const i = g.indexOf(-1);
        if (i < 0) { count++; if (!sol) sol = g.slice(); return count >= limit; }
        const vs = rand && Math.random() < 0.5 ? [1, 0] : [0, 1];
        for (const v of vs) {
          if (!this.ok(n, g, mk, i, v)) continue;
          const h = g.slice(); h[i] = v;
          if (rec(h)) return true;
        }
        return false;
      };
      rec(g0.slice());
      return { count, sol };
    },
    generate(level) {
      const { n, keep, marks: maxMarks } = this.cfg[level], N = n * n, NB = nbrs(n);
      const sol = this.count(n, new Array(N).fill(-1), this.ctx(n, []), 1, true).sol;
      const g = sol.slice(), marks = [];
      const minGiven = Math.round(keep * N);
      const unique = () => this.count(n, g, this.ctx(n, marks), 2, false, 400).count === 1;
      let given = N;
      for (const i of shuffle(range(N))) {
        if (given <= minGiven) break;
        const v = g[i];
        g[i] = -1;
        if (unique()) { given--; continue; }
        let ok = false;
        if (marks.length < maxMarks) {
          for (const j of shuffle(NB[i].slice())) {
            const a = Math.min(i, j), b = Math.max(i, j);
            if (marks.some((m) => m.a === a && m.b === b)) continue;
            marks.push({ a, b, t: sol[a] === sol[b] ? 0 : 1 });
            if (unique()) { ok = true; break; }
            marks.pop();
          }
        }
        if (ok) given--; else g[i] = v;
      }
      for (let k = marks.length - 1; k >= 0; k--) {
        const m = marks.splice(k, 1)[0];
        if (!unique()) marks.splice(k, 0, m);
      }
      return { n, giv: g, marks, sol };
    }
  };

  // ---------------------------------------------------------------
  // SUDOKU 6x6 (2x3 kutular)
  // ---------------------------------------------------------------
  const Sud6 = {
    clues: [[18, 20], [13, 15], [0, 0]],
    box(i) { const r = (i / 6) | 0, c = i % 6; return ((r / 2) | 0) * 2 + ((c / 3) | 0); },
    solve(g0, limit, rand) {
      const ALL = 126, g = g0.slice(), rm = new Array(6).fill(0), cm = new Array(6).fill(0), bm = new Array(6).fill(0);
      const BCN = (m) => { let k = 0; while (m) { k += m & 1; m >>= 1; } return k; };
      for (let i = 0; i < 36; i++) if (g[i]) {
        const bit = 1 << g[i], r = (i / 6) | 0, c = i % 6, b = this.box(i);
        if ((rm[r] | cm[c] | bm[b]) & bit) return { count: 0, sol: null };
        rm[r] |= bit; cm[c] |= bit; bm[b] |= bit;
      }
      let count = 0, sol = null;
      const rec = () => {
        let best = -1, bestMask = 0, bestCnt = 9;
        for (let i = 0; i < 36; i++) {
          if (g[i]) continue;
          const m = ALL & ~(rm[(i / 6) | 0] | cm[i % 6] | bm[this.box(i)]), k = BCN(m);
          if (!k) return false;
          if (k < bestCnt) { bestCnt = k; best = i; bestMask = m; if (k === 1) break; }
        }
        if (best < 0) { count++; if (!sol) sol = g.slice(); return count >= limit; }
        const ds = [];
        for (let d = 1; d <= 6; d++) if (bestMask & (1 << d)) ds.push(d);
        if (rand) shuffle(ds);
        const r = (best / 6) | 0, c = best % 6, b = this.box(best);
        for (const d of ds) {
          const bit = 1 << d;
          g[best] = d; rm[r] |= bit; cm[c] |= bit; bm[b] |= bit;
          if (rec()) return true;
          rm[r] &= ~bit; cm[c] &= ~bit; bm[b] &= ~bit;
        }
        g[best] = 0;
        return false;
      };
      rec();
      return { count, sol };
    },
    generate(level) {
      const sol = this.solve(new Array(36).fill(0), 1, true).sol;
      const [lo, hi] = this.clues[level], target = lo + rnd(hi - lo + 1);
      const g = sol.slice();
      let cnt = 36;
      for (const i of shuffle(range(36))) {
        if (cnt <= target) break;
        const v = g[i];
        g[i] = 0;
        if (this.solve(g, 2).count === 1) cnt--; else g[i] = v;
      }
      return { giv: g, sol };
    }
  };

  // ---------------------------------------------------------------
  // PATİKA: 1'den başlayıp numaralara sırayla uğrayan, her kutudan
  // bir kez geçen tek çizgi
  // ---------------------------------------------------------------
  const Path = {
    cfg: [{ n: 5, keep: 9 }, { n: 6, keep: 8 }, { n: 7, keep: 0 }, { n: 8, keep: 0 }],
    randomPath(n) {
      const N = n * n, NB = nbrs(n);
      let p = [];
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) p.push(r * n + (r % 2 ? n - 1 - k : k));
      if (Math.random() < 0.5) p = p.map((i) => (i % n) * n + ((i / n) | 0));
      const pos = new Int32Array(N);
      const reindex = () => { for (let k = 0; k < N; k++) pos[p[k]] = k; };
      reindex();
      for (let s = 0; s < N * 40; s++) {
        if (Math.random() < 0.5) { p.reverse(); reindex(); }
        const cand = NB[p[0]].filter((x) => pos[x] !== 1);
        const k = pos[cand[rnd(cand.length)]];
        for (let a = 0, b = k - 1; a < b; a++, b--) { const t = p[a]; p[a] = p[b]; p[b] = t; }
        for (let q = 0; q < k; q++) pos[p[q]] = q;
      }
      return p;
    },
    // Çözüm sayısı (limit'e kadar); arama çok uzarsa -1
    count(n, nums, K, limit, maxNodes) {
      const N = n * n, NB = nbrs(n), vis = new Uint8Array(N), stamp = new Int32Array(N), stack = new Int32Array(N);
      const start = nums.indexOf(1), end = nums.indexOf(K);
      let st = 0, count = 0, nodes = 0, aborted = false;
      const feasible = (head, remaining) => {
        if (remaining === 0) return true;
        for (let u = 0; u < N; u++) {
          if (vis[u]) continue;
          let d = 0;
          const L = NB[u];
          for (let k = 0; k < L.length; k++) if (!vis[L[k]] || L[k] === head) d++;
          if (u === end ? d === 0 : d <= 1) return false;
        }
        st++;
        let sp = 0, reached = 0;
        stack[sp++] = head; stamp[head] = st;
        while (sp) {
          const L = NB[stack[--sp]];
          for (let k = 0; k < L.length; k++) {
            const w = L[k];
            if (!vis[w] && stamp[w] !== st) { stamp[w] = st; reached++; stack[sp++] = w; }
          }
        }
        return reached === remaining;
      };
      const rec = (cur, steps, next) => {
        if (++nodes > maxNodes) { aborted = true; return true; }
        if (steps === N) { count++; return count >= limit; }
        const L = NB[cur];
        for (let k = 0; k < L.length; k++) {
          const v = L[k];
          if (vis[v]) continue;
          const z = nums[v];
          if (z && z !== next) continue;
          if (v === end && steps + 1 !== N) continue;
          vis[v] = 1;
          if (feasible(v, N - steps - 1) && rec(v, steps + 1, z ? next + 1 : next)) { vis[v] = 0; return true; }
          vis[v] = 0;
        }
        return false;
      };
      vis[start] = 1;
      rec(start, 1, 2);
      return aborted ? -1 : count;
    },
    generate(level) {
      const { n, keep } = this.cfg[level], N = n * n;
      const p = this.randomPath(n), on = new Uint8Array(N).fill(1);
      const build = () => {
        const nums = new Array(N).fill(0);
        let k = 0;
        for (let q = 0; q < N; q++) if (on[q]) nums[p[q]] = ++k;
        return { nums, K: k };
      };
      let cnt = N;
      for (const q of shuffle(range(N - 2).map((x) => x + 1))) {
        if (cnt <= keep) break;
        on[q] = 0;
        const b = build();
        if (this.count(n, b.nums, b.K, 2, 20000) === 1) cnt--; else on[q] = 1;
      }
      const b = build();
      return { n, nums: b.nums, K: b.K, sol: p };
    }
  };

  // ---------------------------------------------------------------
  // BÖLMECE: tabloyu dikdörtgenlere böl; her dikdörtgende 1 sayı,
  // sayı = dikdörtgenin alanı
  // ---------------------------------------------------------------
  const Rects = {
    cfg: [{ n: 5, maxA: 6 }, { n: 7, maxA: 9 }, { n: 8, maxA: 12 }, { n: 10, maxA: 16 }],
    partition(n, maxA) {
      const out = [];
      const split = (r, c, h, w) => {
        const a = h * w, cuts = [];
        for (let k = 1; k < h; k++) if (k * w >= 2 && (h - k) * w >= 2) cuts.push([0, k]);
        for (let k = 1; k < w; k++) if (k * h >= 2 && (w - k) * h >= 2) cuts.push([1, k]);
        const stop = a <= maxA && (a <= 2 || Math.random() < 0.2 + 0.55 * (1 - a / maxA));
        if (!cuts.length || stop) { out.push({ r, c, h, w }); return; }
        let pool = cuts.filter((x) => (x[0] === 0) === (h > w));
        if (!pool.length || h === w || Math.random() < 0.25) pool = cuts;
        const [dir, k] = pool[rnd(pool.length)];
        if (dir === 0) { split(r, c, k, w); split(r + k, c, h - k, w); }
        else { split(r, c, h, k); split(r, c + k, h, w - k); }
      };
      split(0, 0, n, n);
      return out;
    },
    count(n, clues, limit) {
      const N = n * n, clueAt = new Int16Array(N).fill(-1);
      clues.forEach((cl, k) => { clueAt[cl.i] = k; });
      const byCell = Array.from({ length: N }, () => []);
      clues.forEach((cl, k) => {
        const r0 = (cl.i / n) | 0, c0 = cl.i % n;
        for (let h = 1; h <= cl.a; h++) {
          if (cl.a % h) continue;
          const w = cl.a / h;
          if (h > n || w > n) continue;
          for (let r = r0 - h + 1; r <= r0; r++) for (let c = c0 - w + 1; c <= c0; c++) {
            if (r < 0 || c < 0 || r + h > n || c + w > n) continue;
            const cells = [];
            let bad = false;
            for (let y = r; y < r + h && !bad; y++) for (let x = c; x < c + w; x++) {
              const i = y * n + x;
              if (clueAt[i] >= 0 && clueAt[i] !== k) { bad = true; break; }
              cells.push(i);
            }
            if (!bad) { const rc = { k, cells }; for (const i of cells) byCell[i].push(rc); }
          }
        }
      });
      const cov = new Uint8Array(N);
      let count = 0;
      const fits = (rc) => { for (const i of rc.cells) if (cov[i]) return false; return true; };
      const rec = () => {
        let bestOpts = null;
        for (let i = 0; i < N; i++) {
          if (cov[i]) continue;
          const opts = byCell[i].filter(fits);
          if (!opts.length) return false;
          if (!bestOpts || opts.length < bestOpts.length) { bestOpts = opts; if (opts.length === 1) break; }
        }
        if (!bestOpts) { count++; return count >= limit; }
        for (const rc of bestOpts) {
          for (const i of rc.cells) cov[i] = 1;
          if (rec()) return true;
          for (const i of rc.cells) cov[i] = 0;
        }
        return false;
      };
      rec();
      return count;
    },
    generate(level) {
      const { n, maxA } = this.cfg[level];
      for (;;) {
        const rects = this.partition(n, maxA);
        for (let t = 0; t < 12; t++) {
          const clues = rects.map((rc) => ({ i: (rc.r + rnd(rc.h)) * n + rc.c + rnd(rc.w), a: rc.h * rc.w }));
          if (this.count(n, clues, 2) === 1) return { n, clues, sol: rects };
        }
      }
    }
  };

  // ---------------------------------------------------------------
  // SUDOKU 9x9 (Çok Zor): ilk Sudoku uygulamasının üreticisi
  // ---------------------------------------------------------------
  var Engine = (function () {
    'use strict';
    var ALL = 0x3FE; // 1..9 rakamları için bitler
    var BC = new Uint8Array(1024), DIG = new Int8Array(1024);
    for (var m = 1; m < 1024; m++) BC[m] = BC[m >> 1] + (m & 1);
    for (var d = 1; d <= 9; d++) DIG[1 << d] = d;
    var ROW = [], COL = [], BOX = [], UNITS = [], PEERS = [];
    for (var i = 0; i < 81; i++) {
      ROW[i] = (i / 9) | 0; COL[i] = i % 9;
      BOX[i] = ((ROW[i] / 3) | 0) * 3 + ((COL[i] / 3) | 0);
    }
    for (var u = 0; u < 27; u++) UNITS.push([]);
    for (i = 0; i < 81; i++) {
      UNITS[ROW[i]].push(i); UNITS[9 + COL[i]].push(i); UNITS[18 + BOX[i]].push(i);
    }
    for (i = 0; i < 81; i++) {
      PEERS[i] = [];
      for (var j = 0; j < 81; j++)
        if (j !== i && (ROW[j] === ROW[i] || COL[j] === COL[i] || BOX[j] === BOX[i])) PEERS[i].push(j);
    }
  
    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
  
    // Çözüm sayar (limit'e ulaşınca durur). randomize: rastgele tam tablo üretmek için.
    function solve(grid, limit, randomize) {
      var g = grid.slice(), rm = new Int16Array(9), cm = new Int16Array(9), bm = new Int16Array(9);
      for (var i = 0; i < 81; i++) if (g[i]) {
        var bit = 1 << g[i];
        if ((rm[ROW[i]] | cm[COL[i]] | bm[BOX[i]]) & bit) return { count: 0, solution: null };
        rm[ROW[i]] |= bit; cm[COL[i]] |= bit; bm[BOX[i]] |= bit;
      }
      var count = 0, sol = null;
      function rec() {
        var best = -1, bestMask = 0, bestCnt = 10;
        for (var i = 0; i < 81; i++) {
          if (g[i]) continue;
          var m = ALL & ~(rm[ROW[i]] | cm[COL[i]] | bm[BOX[i]]), c = BC[m];
          if (c === 0) return false;
          if (c < bestCnt) { bestCnt = c; best = i; bestMask = m; if (c === 1) break; }
        }
        if (best < 0) { count++; if (!sol) sol = g.slice(); return count >= limit; }
        var ds = [];
        for (var d = 1; d <= 9; d++) if (bestMask & (1 << d)) ds.push(d);
        if (randomize) shuffle(ds);
        var r = ROW[best], cc = COL[best], b = BOX[best];
        for (var k = 0; k < ds.length; k++) {
          var bit = 1 << ds[k];
          g[best] = ds[k]; rm[r] |= bit; cm[cc] |= bit; bm[b] |= bit;
          if (rec()) return true;
          rm[r] &= ~bit; cm[cc] &= ~bit; bm[b] &= ~bit;
        }
        g[best] = 0;
        return false;
      }
      rec();
      return { count: count, solution: sol };
    }
  
    // İnsan gibi çözmeye çalışır; gereken en zor tekniği döndürür.
    // 1: tek aday  2: gizli tek  3: kilitli adaylar  4: çift/üçlü  5: X-Wing/XY-Wing  6: tahmin gerekir
    function grade(puzzle) {
      var v = puzzle.slice(), cand = new Uint16Array(81), left = 0, level = 0, i, k, d;
      for (i = 0; i < 81; i++) if (!v[i]) {
        left++;
        var used = 0;
        for (k = 0; k < 20; k++) if (v[PEERS[i][k]]) used |= 1 << v[PEERS[i][k]];
        cand[i] = ALL & ~used;
      }
      function place(i, d) {
        v[i] = d; cand[i] = 0; left--;
        var nb = ~(1 << d), P = PEERS[i];
        for (var k = 0; k < 20; k++) cand[P[k]] &= nb;
      }
      function locked() {
        var changed = false, b, d, k, bit;
        for (b = 0; b < 9; b++) {
          var U = UNITS[18 + b];
          for (d = 1; d <= 9; d++) {
            bit = 1 << d;
            var r = -1, c = -1, n = 0, sameR = true, sameC = true;
            for (k = 0; k < 9; k++) {
              var x = U[k];
              if (cand[x] & bit) {
                n++;
                if (r < 0) { r = ROW[x]; c = COL[x]; }
                else { if (ROW[x] !== r) sameR = false; if (COL[x] !== c) sameC = false; }
              }
            }
            if (n < 2) continue;
            var L = sameR ? UNITS[r] : sameC ? UNITS[9 + c] : null;
            if (L) for (k = 0; k < 9; k++) {
              var y = L[k];
              if (BOX[y] !== b && (cand[y] & bit)) { cand[y] &= ~bit; changed = true; }
            }
          }
        }
        if (changed) return true;
        for (var u = 0; u < 18; u++) {
          var U2 = UNITS[u];
          for (d = 1; d <= 9; d++) {
            bit = 1 << d;
            var bx = -1, n2 = 0, same = true;
            for (k = 0; k < 9; k++) {
              var z = U2[k];
              if (cand[z] & bit) { n2++; if (bx < 0) bx = BOX[z]; else if (BOX[z] !== bx) same = false; }
            }
            if (n2 < 2 || !same) continue;
            var B = UNITS[18 + bx];
            for (k = 0; k < 9; k++) {
              var w = B[k], inUnit = u < 9 ? ROW[w] === u : COL[w] === u - 9;
              if (!inUnit && (cand[w] & bit)) { cand[w] &= ~bit; changed = true; }
            }
          }
        }
        return changed;
      }
      function elimExcept(E, idx, mask) {
        var ch = false;
        for (var k = 0; k < E.length; k++) {
          if (idx.indexOf(k) >= 0) continue;
          if (cand[E[k]] & mask) { cand[E[k]] &= ~mask; ch = true; }
        }
        return ch;
      }
      function keepOnly(E, posMask, digMask) {
        var ch = false;
        for (var k = 0; k < E.length; k++)
          if ((posMask & (1 << k)) && (cand[E[k]] & ~digMask)) { cand[E[k]] &= digMask; ch = true; }
        return ch;
      }
      function subsets() {
        for (var u = 0; u < 27; u++) {
          var E = [], a, b, c, k, d;
          for (k = 0; k < 9; k++) if (!v[UNITS[u][k]]) E.push(UNITS[u][k]);
          var n = E.length;
          if (n < 3) continue;
          for (a = 0; a < n; a++) {
            var ma = cand[E[a]];
            if (BC[ma] > 3) continue;
            for (b = a + 1; b < n; b++) {
              var mb = ma | cand[E[b]];
              if (BC[mb] > 3) continue;
              if (BC[mb] === 2 && elimExcept(E, [a, b], mb)) return true;
              for (c = b + 1; c < n; c++) {
                var mc = mb | cand[E[c]];
                if (BC[mc] === 3 && elimExcept(E, [a, b, c], mc)) return true;
              }
            }
          }
          var pos = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], D = [];
          for (k = 0; k < n; k++) for (d = 1; d <= 9; d++) if (cand[E[k]] & (1 << d)) pos[d] |= 1 << k;
          for (d = 1; d <= 9; d++) if (pos[d]) D.push(d);
          for (a = 0; a < D.length; a++) {
            var pa = pos[D[a]];
            if (BC[pa] > 3) continue;
            for (b = a + 1; b < D.length; b++) {
              var pb = pa | pos[D[b]];
              if (BC[pb] > 3) continue;
              if (BC[pb] === 2 && keepOnly(E, pb, (1 << D[a]) | (1 << D[b]))) return true;
              for (c = b + 1; c < D.length; c++) {
                var pc = pb | pos[D[c]];
                if (BC[pc] === 3 && keepOnly(E, pc, (1 << D[a]) | (1 << D[b]) | (1 << D[c]))) return true;
              }
            }
          }
        }
        return false;
      }
      function seen(a, b) { return ROW[a] === ROW[b] || COL[a] === COL[b] || BOX[a] === BOX[b]; }
      function wings() {
        var d, dir, a, b, k, o, x;
        // X-Wing (satır ve sütun)
        for (d = 1; d <= 9; d++) {
          var bit = 1 << d;
          for (dir = 0; dir < 2; dir++) {
            var pm = [];
            for (a = 0; a < 9; a++) {
              var m = 0;
              for (k = 0; k < 9; k++) if (cand[dir ? k * 9 + a : a * 9 + k] & bit) m |= 1 << k;
              pm.push(m);
            }
            for (a = 0; a < 9; a++) {
              if (BC[pm[a]] !== 2) continue;
              for (b = a + 1; b < 9; b++) {
                if (pm[b] !== pm[a]) continue;
                var ch = false;
                for (k = 0; k < 9; k++) if (pm[a] & (1 << k))
                  for (o = 0; o < 9; o++) {
                    if (o === a || o === b) continue;
                    x = dir ? k * 9 + o : o * 9 + k;
                    if (cand[x] & bit) { cand[x] &= ~bit; ch = true; }
                  }
                if (ch) return true;
              }
            }
          }
        }
        // XY-Wing
        for (var p = 0; p < 81; p++) {
          var mp = cand[p];
          if (BC[mp] !== 2) continue;
          var P = PEERS[p];
          for (a = 0; a < 20; a++) {
            var A = P[a], ma = cand[A], sa = ma & mp;
            if (BC[ma] !== 2 || ma === mp || BC[sa] !== 1) continue;
            var z = ma & ~mp, want = (mp & ~sa) | z;
            for (b = 0; b < 20; b++) {
              var B = P[b];
              if (b === a || cand[B] !== want) continue;
              var ch2 = false, PA = PEERS[A];
              for (k = 0; k < 20; k++) {
                x = PA[k];
                if (x !== B && x !== p && (cand[x] & z) && seen(x, B)) { cand[x] &= ~z; ch2 = true; }
              }
              if (ch2) return true;
            }
          }
        }
        return false;
      }
      while (left > 0) {
        var prog = false;
        for (i = 0; i < 81; i++) if (!v[i]) {
          if (cand[i] === 0) return { solved: false, level: 6 };
          if (BC[cand[i]] === 1) { place(i, DIG[cand[i]]); prog = true; }
        }
        if (prog) { if (level < 1) level = 1; continue; }
        for (var uu = 0; uu < 27 && !prog; uu++) {
          var U = UNITS[uu];
          for (d = 1; d <= 9; d++) {
            var bit = 1 << d, at = -1, n = 0;
            for (k = 0; k < 9; k++) if (cand[U[k]] & bit) { n++; at = U[k]; }
            if (n === 1) { place(at, d); prog = true; }
          }
        }
        if (prog) { if (level < 2) level = 2; continue; }
        if (locked()) { if (level < 3) level = 3; continue; }
        if (subsets()) { if (level < 4) level = 4; continue; }
        if (wings()) { if (level < 5) level = 5; continue; }
        return { solved: false, level: 6 };
      }
      return { solved: true, level: level, grid: v };
    }
  
    // Çözümden simetrik şekilde rakam siler; tek çözüm bozulursa geri koyar.
    function dig(solution, target) {
      var p = solution.slice(), clues = 81, order = [];
      for (var i = 0; i <= 40; i++) order.push(i);
      shuffle(order);
      for (var k = 0; k < order.length && clues > target; k++) {
        var a = order[k], b = 80 - a, va = p[a], vb = p[b];
        p[a] = 0; p[b] = 0;
        if (solve(p, 2, false).count !== 1) { p[a] = va; p[b] = vb; }
        else clues -= a === b ? 1 : 2;
      }
      return { puzzle: p, clues: clues };
    }
  
    var LEVELS = [
      { name: 'Kolay', min: 38, max: 42,
        accept: function (g) { return g.solved && g.level <= 2; },
        score: function (g) { return g.solved ? 10 - g.level : 0; } },
      { name: 'Orta', min: 30, max: 34,
        accept: function (g) { return g.solved && g.level <= 2; },
        score: function (g) { return g.solved ? 10 - g.level : 0; } },
      { name: 'Zor', min: 25, max: 29,
        accept: function (g) { return g.solved && g.level === 3; },
        score: function (g) { return g.solved ? (g.level >= 3 ? 10 - g.level : g.level) : 0; } },
      { name: 'Çok Zor', min: 0, max: 0, // mümkün olduğunca az ipucu
        accept: function (g) { return g.solved && g.level >= 4; },
        score: function (g, clues) { return (g.solved ? g.level * 100 : 350) - clues; } }
    ];
  
    function attempt(l) {
      var L = LEVELS[l];
      var solution = solve(new Array(81).fill(0), 1, true).solution;
      var target = L.min + Math.floor(Math.random() * (L.max - L.min + 1));
      var d = dig(solution, target), g = grade(d.puzzle);
      return { puzzle: d.puzzle, solution: solution, clues: d.clues, grade: g,
        ok: L.accept(g, d.clues), score: L.score(g, d.clues) };
    }
  
    // Arayüzü dondurmadan parça parça dener.
    function generateAsync(l, cb, budget) {
      budget = budget || 4000;
      var start = Date.now(), best = null, tries = 0;
      (function step() {
        var t0 = Date.now();
        while (Date.now() - t0 < 50) {
          var r = attempt(l); tries++;
          r.tries = tries;
          if (r.ok) return cb(r);
          if (!best || r.score > best.score) best = r;
          if (Date.now() - start > budget) { best.tries = tries; return cb(best); }
        }
        setTimeout(step, 0);
      })();
    }
  
    return { LEVELS: LEVELS, PEERS: PEERS, ROW: ROW, COL: COL, BOX: BOX, BC: BC,
      solve: solve, grade: grade, attempt: attempt, generateAsync: generateAsync };
  })();
  const Sud9 = {
    box(i) { const r = (i / 9) | 0, c = i % 9; return ((r / 3) | 0) * 3 + ((c / 3) | 0); },
    generate() {
      let best = null;
      for (let k = 0; k < 400; k++) {
        const r = Engine.attempt(2);
        if (r.ok) return { giv: r.puzzle, sol: r.solution };
        if (!best || r.score > best.score) best = r;
      }
      return { giv: best.puzzle, sol: best.solution };
    }
  };

  // ---------------------------------------------------------------
  // BİRLEŞ: yan yana duran iki aynı sayıyı birleştir (toplamları
  // bırakılan kutuda kalır); sonunda tek sayı kalmalı
  // ---------------------------------------------------------------
  const Merge = {
    cfg: [{ n: 5, t: 6, p: 1 }, { n: 5, t: 8, p: 0.6 }, { n: 6, t: 11, p: 0.35 }, { n: 6, t: 14, p: 0.2 }],
    moves(n, v) {
      const NB = nbrs(n), out = [];
      for (let i = 0; i < n * n; i++) if (v[i]) for (const j of NB[i]) if (v[j] === v[i]) out.push([i, j]);
      return out;
    },
    // Kazandıran hamle listesi; çözüm yoksa null
    solve(n, v0, maxNodes) {
      const memo = new Set(), v = v0.slice(), path = [];
      let tiles = 0, nodes = 0;
      for (const x of v) if (x) tiles++;
      const rec = () => {
        if (tiles <= 1) return true;
        const key = v.join(',');
        if (memo.has(key) || ++nodes > (maxNodes || 300000)) return false;
        for (const [i, j] of this.moves(n, v)) {
          const a = v[i], b = v[j];
          v[j] = a + b; v[i] = 0; tiles--; path.push([i, j]);
          if (rec()) return true;
          path.pop(); v[i] = a; v[j] = b; tiles++;
        }
        memo.add(key);
        return false;
      };
      return rec() ? path : null;
    },
    playout(n, v0) {
      const v = v0.slice();
      let tiles = 0;
      for (const x of v) if (x) tiles++;
      for (;;) {
        if (tiles <= 1) return true;
        const m = this.moves(n, v);
        if (!m.length) return false;
        const [i, j] = m[rnd(m.length)];
        v[j] += v[i]; v[i] = 0; tiles--;
      }
    },
    generate(level) {
      const { n, t, p } = this.cfg[level], N = n * n, NB = nbrs(n);
      let best = null;
      for (let tries = 0; tries < 80; tries++) {
        const base = [1, 3, 3, 5, 5, 7][rnd(6)], a = Math.ceil(Math.log2(t)) + 2 + rnd(2);
        const v = new Array(N).fill(0);
        const mid = (n - 1) / 2, start = Math.round(mid - 1 + rnd(3)) * n + Math.round(mid - 1 + rnd(3));
        v[start] = base * (1 << a);
        let cnt = 1, ok = true;
        while (cnt < t) {
          const cands = [];
          for (let i = 0; i < N; i++) {
            if (!v[i] || v[i] % 2) continue;
            const em = NB[i].filter((j) => !v[j]);
            if (em.length) cands.push([i, em]);
          }
          if (!cands.length) { ok = false; break; }
          const [i, em] = cands[rnd(cands.length)], s = em[rnd(em.length)];
          v[i] /= 2; v[s] = v[i]; cnt++;
        }
        if (!ok) continue;
        let wins = 0;
        for (let q = 0; q < 40; q++) if (this.playout(n, v)) wins++;
        const pr = wins / 40;
        if (pr <= p) return { n, v };
        if (!best || pr < best.p) best = { n, v, p: pr };
      }
      return { n: best.n, v: best.v };
    }
  };

  // ---------------------------------------------------------------
  // OKLAR: oka dokununca baktığı yöne kayıp çıkar; önü kapalıysa çıkamaz
  // yön: 0 yukarı, 1 sağ, 2 aşağı, 3 sol
  // ---------------------------------------------------------------
  const Arrows = {
    // pow: uzun yolu olan okları seçme eğilimi (büyüdükçe başta serbest ok azalır)
    cfg: [{ n: 5, fill: 0.8, pow: 0 }, { n: 6, fill: 0.85, pow: 1 }, { n: 7, fill: 0.9, pow: 2 }, { n: 8, fill: 0.92, pow: 3 }],
    D: [[-1, 0], [0, 1], [1, 0], [0, -1]],
    // Önündeki ilk okun kutusu; yol açıksa -1
    blocker(n, a, i, d) {
      const [dr, dc] = this.D[d];
      let r = ((i / n) | 0) + dr, c = (i % n) + dc;
      while (r >= 0 && r < n && c >= 0 && c < n) {
        if (a[r * n + c] >= 0) return r * n + c;
        r += dr; c += dc;
      }
      return -1;
    },
    free(n, a) {
      const out = [];
      for (let i = 0; i < n * n; i++) if (a[i] >= 0 && this.blocker(n, a, i, a[i]) < 0) out.push(i);
      return out;
    },
    generate(level) {
      const { n, fill, pow } = this.cfg[level], N = n * n, target = Math.round(fill * N);
      const rayLen = (i, d) => [((i / n) | 0), n - 1 - (i % n), n - 1 - ((i / n) | 0), i % n][d];
      let best = null;
      for (let tries = 0; tries < 25; tries++) {
        const a = new Array(N).fill(-1);
        let placed = 0;
        while (placed < target) {
          const cands = [];
          let tot = 0;
          for (let i = 0; i < N; i++) {
            if (a[i] >= 0) continue;
            for (let d = 0; d < 4; d++) if (this.blocker(n, a, i, d) < 0) {
              const w = Math.pow(rayLen(i, d) + 1, pow);
              cands.push([i, d, w]); tot += w;
            }
          }
          if (!cands.length) break;
          let x = Math.random() * tot, k = 0;
          while (k < cands.length - 1 && (x -= cands[k][2]) > 0) k++;
          const [i, d] = cands[k];
          a[i] = d; placed++;
        }
        const score = placed * 10 - this.free(n, a).length;
        if (!best || score > best.score) best = { a, score };
        if (placed >= target) break;
      }
      return { n, a: best.a };
    }
  };

  // Aynı gün herkese aynı bulmaca için tohumlu rastgelelik
  function seeded(seed, fn) {
    const R = Math.random;
    let s = seed >>> 0;
    Math.random = function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try { return fn(); } finally { Math.random = R; }
  }

  const api = { Stars, Bin, Sud6, Sud9, Path, Rects, Merge, Arrows, seeded };
  root.BBEngines = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
