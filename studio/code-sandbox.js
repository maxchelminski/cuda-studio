// Reusable inline C++ code sketch editor & in-browser bounds-checked test runner.
// Zero external dependencies; saves drafts locally under fieldwork.sketch.<key>.
window.CodeSandbox = (() => {
  "use strict";

  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));
  const inlineCode = s => esc(s).replace(/`([^`\n]+)`/g, "<code>$1</code>");
  const storageKey = id => "fieldwork.sketch." + id;

  // Single-pass C++ syntax highlighter (comments, keywords, types, math calls, numbers)
  const CPP_TOKEN_RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|\b(?:for|while|if|else|return|break|continue|true|false)\b|\b(?:void|int|float|double|bool|const|unsigned|signed|long|short|size_t|int32_t|int64_t|auto|constexpr)\b|\b(?:std::(?:min|max|abs|sqrt|clamp)|fminf|fmaxf|fmin|fmax|fabsf|fabs|sqrtf|sqrt)\b|\b(?:\d+\.\d*|\.\d+|\d+)[fF]?\b)/g;
  const CPP_KW = new Set(["for", "while", "if", "else", "return", "break", "continue", "true", "false"]);
  const CPP_TYPE = new Set(["void", "int", "float", "double", "bool", "const", "unsigned", "signed", "long", "short", "size_t", "int32_t", "int64_t", "auto", "constexpr"]);

  function highlightCpp(src) {
    let out = "", last = 0, m;
    CPP_TOKEN_RE.lastIndex = 0;
    while ((m = CPP_TOKEN_RE.exec(src)) !== null) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      const tok = m[0];
      let cls = "tok-num";
      if (tok.startsWith("//") || tok.startsWith("/*")) cls = "tok-com";
      else if (CPP_KW.has(tok)) cls = "tok-kw";
      else if (CPP_TYPE.has(tok)) cls = "tok-type";
      else if (/^[A-Za-z_]/.test(tok)) cls = "tok-fn";
      out += `<span class="${cls}">${esc(tok)}</span>`;
      last = m.index + tok.length;
    }
    if (last < src.length) out += esc(src.slice(last));
    return out;
  }

  function loadDraft(id, fallback) {
    try {
      const saved = localStorage.getItem(storageKey(id));
      return saved !== null ? saved : fallback;
    } catch { return fallback; }
  }

  function saveDraft(id, text) {
    try { localStorage.setItem(storageKey(id), text); } catch {}
  }

  function clearDraft(id) {
    try { localStorage.removeItem(storageKey(id)); } catch {}
  }

  // Convert small C/C++ numeric loop sketches into executable JS.
  function transpileCpp(src) {
    let code = String(src || "")
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/\/\/[^\n]*/g, "");
    // Strip C++ float literal suffixes (0.0f, 1.f, .5f, 2f)
    code = code.replace(/(^|[^\w.])(\d+\.\d*|\.\d+|\d+)[fF]\b/g, "$1$2");
    // Map common C++/CUDA math helpers to JS Math
    code = code
      .replace(/\b(?:std::min|fminf|fmin)\s*\(/g, "Math.min(")
      .replace(/\b(?:std::max|fmaxf|fmax)\s*\(/g, "Math.max(")
      .replace(/\b(?:std::abs|fabsf|fabs)\s*\(/g, "Math.abs(")
      .replace(/\b(?:std::sqrt|sqrtf|sqrt)\s*\(/g, "Math.sqrt(")
      .replace(/\b(?:std::clamp)\s*\(/g, "__clamp(");
    // Convert C/C++ scalar variable declarations to JS `let`
    code = code.replace(
      /\b(?:const\s+)?(?:unsigned\s+|signed\s+)?(?:long\s+long|long|short|int|float|double|bool|size_t|int32_t|int64_t)\s+(?=[A-Za-z_])/g,
      "let "
    );
    // Inject a lightweight iteration guard into `for (...; cond; ...)` and `while (cond)`
    code = code.replace(/\bfor\s*\(([^;]*);([^;]*);([^)]*)\)/g, (_, init, cond, step) => {
      const safeCond = cond.trim() ? `(__tick() && (${cond}))` : "__tick()";
      return `for (${init}; ${safeCond}; ${step})`;
    });
    code = code.replace(/\bwhile\s*\(([^)]+)\)/g, (_, cond) => `while (__tick() && (${cond}))`);
    return code;
  }

  function guardedArray(name, values, opts = {}) {
    const data = Array.from(values);
    const stats = {reads: 0, writes: 0};
    const readonly = Boolean(opts.readonly);
    const proxy = new Proxy(data, {
      get(target, prop) {
        if (prop === "length") return target.length;
        if (typeof prop === "symbol") return target[prop];
        const idx = Number(prop);
        if (!Number.isInteger(idx)) return target[prop];
        if (idx < 0 || idx >= target.length) {
          throw new Error(`Out-of-bounds read from ${name}[${idx}] (valid indices are 0..${target.length - 1}).`);
        }
        stats.reads++;
        return target[idx];
      },
      set(target, prop, value) {
        const idx = Number(prop);
        if (!Number.isInteger(idx)) return true;
        if (readonly) throw new Error(`Cannot write to read-only input ${name}[${idx}].`);
        if (idx < 0 || idx >= target.length) {
          throw new Error(`Out-of-bounds write to ${name}[${idx}] (valid indices are 0..${target.length - 1}).`);
        }
        stats.writes++;
        target[idx] = value;
        return true;
      }
    });
    return {proxy, data, stats};
  }

  function compileBody(params, source) {
    const js = transpileCpp(source);
    let ticks = 0;
    const __tick = () => {
      if (++ticks > 50000) throw new Error("Loop exceeded 50,000 iterations — check your loop step (e.g. j += 2, ++k).");
      return true;
    };
    const __clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const fn = new Function(...params, "__tick", "__clamp", `"use strict";\n${js}`);
    return (...args) => {
      ticks = 0;
      return fn(...args, __tick, __clamp);
    };
  }

  // Registry of inline step sandboxes keyed by "<lessonId>.<stepIndex>"
  const SANDBOXES = {
    "2/3.0": {
      title: "Interactive C++ sketch · Two-column row multiply",
      lead: "Fill in the three TODOs so one row of A (length K) multiplies B (shape K × N) into one row of C (width N), two columns at a time.",
      header: "void row_gemm_2col(const float* A, const float* B, float* C, int K, int N) {",
      footer: "}",
      params: ["A", "B", "C", "K", "N"],
      starter: [
        "    for (int j = 0; j < N; j += 2) {",
        "        float acc0 = 0.0f, acc1 = 0.0f;",
        "        for (int k = 0; k < K; ++k) {",
        "            // TODO 1: Load A[k] once into a local float (e.g. float aVal = ...;)",
        "            ",
        "            // TODO 2: Add aVal * B[k * N + j] to acc0,",
        "            //         and if (j + 1 < N), add aVal * B[k * N + (j + 1)] to acc1.",
        "            ",
        "        }",
        "        // TODO 3: Store acc0 in C[j], and if (j + 1 < N), store acc1 in C[j + 1].",
        "        ",
        "    }"
      ].join("\n"),
      hint: "Inside the k loop, read `float aVal = A[k];` once, then update `acc0 += aVal * B[k * N + j];` and `if (j + 1 < N) acc1 += aVal * B[k * N + (j + 1)];`. After the k loop, store `C[j] = acc0;` and `if (j + 1 < N) C[j + 1] = acc1;`.",
      solution: [
        "    for (int j = 0; j < N; j += 2) {",
        "        float acc0 = 0.0f, acc1 = 0.0f;",
        "        for (int k = 0; k < K; ++k) {",
        "            float aVal = A[k];",
        "            if (j < N)     acc0 += aVal * B[k * N + j];",
        "            if (j + 1 < N) acc1 += aVal * B[k * N + (j + 1)];",
        "        }",
        "        if (j < N)     C[j] = acc0;",
        "        if (j + 1 < N) C[j + 1] = acc1;",
        "    }"
      ].join("\n"),
      run(source) {
        const exec = compileBody(this.params, source);
        const cases = [
          {label: "Width N = 1 (odd edge)", K: 3, N: 1, A: [2, 4, -1], B: [3, 5, 2]},
          {label: "Width N = 2 (exact pair)", K: 2, N: 2, A: [2, 4], B: [3, 7, 5, 1]},
          {label: "Width N = 3 (odd trailing col)", K: 3, N: 3, A: [1, -2, 3], B: [2, 0, 4, 1, 5, -1, 3, 2, 1]},
          {label: "Width N = 4 (two full pairs)", K: 4, N: 4, A: [2, -1, 3, 1], B: [1, 2, 0, -1, 3, 1, 4, 2, -2, 0, 1, 3, 1, -1, 2, 0]}
        ];
        return cases.map(tc => {
          const expected = Array.from({length: tc.N}, (_, j) => {
            let sum = 0;
            for (let k = 0; k < tc.K; k++) sum += tc.A[k] * tc.B[k * tc.N + j];
            return sum;
          });
          const A = guardedArray("A", tc.A, {readonly: true});
          const B = guardedArray("B", tc.B, {readonly: true});
          const C = guardedArray("C", Array(tc.N).fill(NaN));
          try {
            exec(A.proxy, B.proxy, C.proxy, tc.K, tc.N);
            for (let j = 0; j < tc.N; j++) {
              if (!Number.isFinite(C.data[j])) return {ok: false, label: tc.label, detail: `C[${j}] was never written (expected ${expected[j]}).`};
              if (Math.abs(C.data[j] - expected[j]) > 1e-4) return {ok: false, label: tc.label, detail: `C[${j}] = ${C.data[j]}, expected ${expected[j]}.`};
            }
            const maxLoadsA = Math.ceil(tc.N / 2) * tc.K;
            if (tc.N >= 2 && A.stats.reads > maxLoadsA) {
              return {ok: false, label: tc.label, detail: `Outputs match (${expected.join(", ")}), but A was read ${A.stats.reads} times (expected ≤ ${maxLoadsA}). Load A[k] once into a local variable and reuse it.`};
            }
            return {ok: true, label: tc.label, detail: `C = [${expected.join(", ")}] · ${A.stats.reads} A-loads`};
          } catch (err) {
            return {ok: false, label: tc.label, detail: err.message};
          }
        });
      }
    },

    "3/0.0": {
      title: "Interactive C++ sketch · One CSR row dot product",
      lead: "Compute y[row] for a single row stored in CSR arrays (offsets, columns, values), including empty rows where start == end.",
      header: "float csr_row_dot(const int* offsets, const int* columns, const float* values, const float* x, int row) {",
      footer: "}",
      params: ["offsets", "columns", "values", "x", "row"],
      starter: [
        "    float sum = 0.0f;",
        "    // TODO 1: Read the half-open slice [start, end) from offsets[row] and offsets[row + 1]",
        "    ",
        "    // TODO 2: Loop k from start to end - 1 and accumulate values[k] * x[columns[k]]",
        "    ",
        "    return sum;"
      ].join("\n"),
      hint: "Set `int start = offsets[row]; int end = offsets[row + 1];`, then `for (int k = start; k < end; ++k) sum += values[k] * x[columns[k]];`. When a row is empty, `start == end`, so the loop runs 0 times and returns `0`.",
      solution: [
        "    float sum = 0.0f;",
        "    int start = offsets[row];",
        "    int end = offsets[row + 1];",
        "    for (int k = start; k < end; ++k) {",
        "        sum += values[k] * x[columns[k]];",
        "    }",
        "    return sum;"
      ].join("\n"),
      run(source) {
        const exec = compileBody(this.params, source);
        const offsets = [0, 2, 2, 5, 5];
        const columns = [0, 3, 1, 2, 3];
        const values = [3, -1, 2, 4, 0.5];
        const x = [2, 5, -1, 4];
        const cases = [
          {label: "Row 0 (2 nonzeros)", row: 0, want: 3 * 2 + (-1) * 4},
          {label: "Row 1 (empty row)", row: 1, want: 0},
          {label: "Row 2 (3 nonzeros)", row: 2, want: 2 * 5 + 4 * (-1) + 0.5 * 4},
          {label: "Row 3 (trailing empty row)", row: 3, want: 0}
        ];
        return cases.map(tc => {
          const o = guardedArray("offsets", offsets, {readonly: true});
          const c = guardedArray("columns", columns, {readonly: true});
          const v = guardedArray("values", values, {readonly: true});
          const xv = guardedArray("x", x, {readonly: true});
          try {
            const got = exec(o.proxy, c.proxy, v.proxy, xv.proxy, tc.row);
            if (!Number.isFinite(got)) return {ok: false, label: tc.label, detail: `Returned ${got} (expected ${tc.want}).`};
            if (Math.abs(got - tc.want) > 1e-4) return {ok: false, label: tc.label, detail: `Returned ${got}, expected ${tc.want}.`};
            return {ok: true, label: tc.label, detail: `y[${tc.row}] = ${got}`};
          } catch (err) {
            return {ok: false, label: tc.label, detail: err.message};
          }
        });
      }
    },

    "3/2.0": {
      title: "Interactive C++ sketch · Stream compaction via exclusive prefix sum",
      lead: "Keep only entries where flags[i] == 1, writing each kept item to its exclusive-scan output slot and returning the total count kept.",
      header: "int compact_items(const int* flags, const int* items, int* out, int N) {",
      footer: "}",
      params: ["flags", "items", "out", "N"],
      starter: [
        "    int writePos = 0; // running exclusive prefix sum of flags",
        "    for (int i = 0; i < N; ++i) {",
        "        // TODO: If flags[i] == 1, write items[i] into out[writePos] and increment writePos",
        "        ",
        "    }",
        "    return writePos;"
      ].join("\n"),
      hint: "Inside the loop: `if (flags[i] == 1) { out[writePos] = items[i]; ++writePos; }` (or `writePos += flags[i]` after the conditional write).",
      solution: [
        "    int writePos = 0;",
        "    for (int i = 0; i < N; ++i) {",
        "        if (flags[i] == 1) {",
        "            out[writePos] = items[i];",
        "            ++writePos;",
        "        }",
        "    }",
        "    return writePos;"
      ].join("\n"),
      run(source) {
        const exec = compileBody(this.params, source);
        const cases = [
          {label: "Mixed flags (5 items)", flags: [1, 0, 1, 0, 1], items: [10, 20, 30, 40, 50], want: [10, 30, 50]},
          {label: "All zeros (keep none)", flags: [0, 0, 0, 0], items: [4, 5, 6, 7], want: []},
          {label: "All ones (keep all)", flags: [1, 1, 1], items: [9, 8, 7], want: [9, 8, 7]},
          {label: "Single trailing keep", flags: [0, 0, 1], items: [1, 2, 42], want: [42]}
        ];
        return cases.map(tc => {
          const f = guardedArray("flags", tc.flags, {readonly: true});
          const it = guardedArray("items", tc.items, {readonly: true});
          const out = guardedArray("out", Array(tc.flags.length).fill(NaN));
          try {
            const count = exec(f.proxy, it.proxy, out.proxy, tc.flags.length);
            if (count !== tc.want.length) return {ok: false, label: tc.label, detail: `Returned count ${count}, expected ${tc.want.length}.`};
            for (let i = 0; i < tc.want.length; i++) {
              if (out.data[i] !== tc.want[i]) return {ok: false, label: tc.label, detail: `out[${i}] = ${out.data[i]}, expected ${tc.want[i]}.`};
            }
            return {ok: true, label: tc.label, detail: `kept ${count}: [${tc.want.join(", ")}]`};
          } catch (err) {
            return {ok: false, label: tc.label, detail: err.message};
          }
        });
      }
    },

    "4/1.0": {
      title: "Interactive C++ sketch · Clamped point-to-capsule hit test",
      lead: "Project point (px, py) onto segment a→b, clamp parameter t to [0, 1], and return true if the distance to the closest point is ≤ r.",
      header: "bool capsule_hit(float px, float py, float ax, float ay, float bx, float by, float r) {",
      footer: "}",
      params: ["px", "py", "ax", "ay", "bx", "by", "r"],
      starter: [
        "    float vx = bx - ax, vy = by - ay;",
        "    float lenSq = vx * vx + vy * vy;",
        "    // TODO 1: Compute raw projection t = dot(p - a, v) / lenSq (0.0f if lenSq == 0.0f),",
        "    //         then clamp t into [0.0f, 1.0f].",
        "    ",
        "    // TODO 2: Find closest point (cx, cy) = a + t * v and squared distance to (px, py).",
        "    ",
        "    // TODO 3: Return true if distSq <= r * r.",
        "    return false;"
      ].join("\n"),
      hint: "Compute `float t = lenSq > 0.0f ? ((px - ax) * vx + (py - ay) * vy) / lenSq : 0.0f;`, clamp with `t = fmaxf(0.0f, fminf(1.0f, t));`, then `float dx = px - (ax + t * vx), dy = py - (ay + t * vy); return dx * dx + dy * dy <= r * r;`.",
      solution: [
        "    float vx = bx - ax, vy = by - ay;",
        "    float lenSq = vx * vx + vy * vy;",
        "    float t = lenSq > 0.0f ? ((px - ax) * vx + (py - ay) * vy) / lenSq : 0.0f;",
        "    t = fmaxf(0.0f, fminf(1.0f, t));",
        "    float dx = px - (ax + t * vx);",
        "    float dy = py - (ay + t * vy);",
        "    return dx * dx + dy * dy <= r * r;"
      ].join("\n"),
      run(source) {
        const exec = compileBody(this.params, source);
        const cases = [
          {label: "Mid-segment hit", args: [2, 0.5, 0, 0, 4, 0, 1], want: true},
          {label: "Past-end cap hit (clamped t = 1)", args: [4.8, 0.2, 0, 0, 4, 0, 1], want: true},
          {label: "Past-end miss (needs clamping)", args: [5.5, 0, 0, 0, 4, 0, 1], want: false},
          {label: "Before-start miss (clamped t = 0)", args: [-1.2, 0.5, 0, 0, 4, 0, 1], want: false},
          {label: "Diagonal segment hit", args: [1.5, 1.5, 0, 0, 3, 3, 0.5], want: true}
        ];
        return cases.map(tc => {
          try {
            const got = Boolean(exec(...tc.args));
            if (got !== tc.want) return {ok: false, label: tc.label, detail: `Returned ${got}, expected ${tc.want}.`};
            return {ok: true, label: tc.label, detail: `returned ${got}`};
          } catch (err) {
            return {ok: false, label: tc.label, detail: err.message};
          }
        });
      }
    },

    "4/2.0": {
      title: "Interactive C++ sketch · 2D box–tile overlap test",
      lead: "Return true if two inclusive 2D rectangles [ax0, ax1] × [ay0, ay1] and [bx0, bx1] × [by0, by1] overlap or touch on an edge.",
      header: "bool boxes_overlap(float ax0, float ay0, float ax1, float ay1, float bx0, float by0, float bx1, float by1) {",
      footer: "}",
      params: ["ax0", "ay0", "ax1", "ay1", "bx0", "by0", "bx1", "by1"],
      starter: [
        "    // TODO: Return true only if the X intervals overlap AND the Y intervals overlap (inclusive).",
        "    return false;"
      ].join("\n"),
      hint: "Two closed intervals `[a0, a1]` and `[b0, b1]` overlap iff `a0 <= b1 && b0 <= a1`. Check both X and Y.",
      solution: [
        "    bool xOverlap = (ax0 <= bx1) && (bx0 <= ax1);",
        "    bool yOverlap = (ay0 <= by1) && (by0 <= ay1);",
        "    return xOverlap && yOverlap;"
      ].join("\n"),
      run(source) {
        const exec = compileBody(this.params, source);
        const cases = [
          {label: "Interior overlap", args: [0, 0, 10, 10, 4, 4, 12, 12], want: true},
          {label: "Shared vertical edge (touching)", args: [0, 0, 10, 10, 10, 3, 14, 8], want: true},
          {label: "Separated in X only", args: [0, 0, 10, 10, 12, 2, 18, 8], want: false},
          {label: "Separated in Y only", args: [0, 0, 10, 10, 2, -5, 8, -1], want: false}
        ];
        return cases.map(tc => {
          try {
            const got = Boolean(exec(...tc.args));
            if (got !== tc.want) return {ok: false, label: tc.label, detail: `Returned ${got}, expected ${tc.want}.`};
            return {ok: true, label: tc.label, detail: `returned ${got}`};
          } catch (err) {
            return {ok: false, label: tc.label, detail: err.message};
          }
        });
      }
    },

    "5/0.0": {
      title: "Interactive C++ sketch · 5-point Jacobi pressure sweep",
      lead: "Update every interior cell (1..W-2, 1..H-2) from its 4 orthogonal neighbors plus rhs divided by 4, leaving boundary cells at 0.",
      header: "void jacobi_sweep(const float* oldP, const float* rhs, float* newP, int W, int H) {",
      footer: "}",
      params: ["oldP", "rhs", "newP", "W", "H"],
      starter: [
        "    for (int y = 0; y < H; ++y) {",
        "        for (int x = 0; x < W; ++x) {",
        "            int i = y * W + x;",
        "            if (x == 0 || y == 0 || x == W - 1 || y == H - 1) {",
        "                newP[i] = 0.0f;",
        "            } else {",
        "                // TODO: Average north, south, west, east from oldP plus rhs[i], divided by 4.0f",
        "                ",
        "            }",
        "        }",
        "    }"
      ].join("\n"),
      hint: "For an interior flat index `i = y * W + x`, the 4 neighbors are `oldP[i - W]` (north), `oldP[i + W]` (south), `oldP[i - 1]` (west), and `oldP[i + 1]` (east). Store `(oldP[i - W] + oldP[i + W] + oldP[i - 1] + oldP[i + 1] + rhs[i]) * 0.25f` in `newP[i]`.",
      solution: [
        "    for (int y = 0; y < H; ++y) {",
        "        for (int x = 0; x < W; ++x) {",
        "            int i = y * W + x;",
        "            if (x == 0 || y == 0 || x == W - 1 || y == H - 1) {",
        "                newP[i] = 0.0f;",
        "            } else {",
        "                newP[i] = (oldP[i - W] + oldP[i + W] + oldP[i - 1] + oldP[i + 1] + rhs[i]) * 0.25f;",
        "            }",
        "        }",
        "    }"
      ].join("\n"),
      run(source) {
        const exec = compileBody(this.params, source);
        const W = 4, H = 4;
        const rhs = Array(W * H).fill(0);
        rhs[1 * W + 1] = 8;
        const p0 = Array(W * H).fill(0);
        const results = [];
        // Sweep 1
        const old1 = guardedArray("oldP", p0, {readonly: true});
        const r1 = guardedArray("rhs", rhs, {readonly: true});
        const new1 = guardedArray("newP", Array(W * H).fill(NaN));
        try {
          exec(old1.proxy, r1.proxy, new1.proxy, W, H);
          const want1 = Array(W * H).fill(0);
          want1[5] = 2;
          let err = "";
          for (let i = 0; i < W * H; i++) {
            if (!Number.isFinite(new1.data[i]) || Math.abs(new1.data[i] - want1[i]) > 1e-4) {
              err = `Sweep 1: newP[${i}] = ${new1.data[i]}, expected ${want1[i]}.`;
              break;
            }
          }
          results.push(err ? {ok: false, label: "Sweep 1 from zero grid (4×4)", detail: err} : {ok: true, label: "Sweep 1 from zero grid (4×4)", detail: "interior source updated to 2, borders stayed 0"});
          // Sweep 2 using output of sweep 1
          const old2 = guardedArray("oldP", want1, {readonly: true});
          const r2 = guardedArray("rhs", rhs, {readonly: true});
          const new2 = guardedArray("newP", Array(W * H).fill(NaN));
          exec(old2.proxy, r2.proxy, new2.proxy, W, H);
          const want2 = Array(W * H).fill(0);
          want2[5] = 2; want2[6] = 0.5; want2[9] = 0.5;
          let err2 = "";
          for (let i = 0; i < W * H; i++) {
            if (!Number.isFinite(new2.data[i]) || Math.abs(new2.data[i] - want2[i]) > 1e-4) {
              err2 = `Sweep 2: newP[${i}] = ${new2.data[i]}, expected ${want2[i]}.`;
              break;
            }
          }
          results.push(err2 ? {ok: false, label: "Sweep 2 neighbor spread (4×4)", detail: err2} : {ok: true, label: "Sweep 2 neighbor spread (4×4)", detail: "east & south neighbors received 0.5, borders stayed 0"});
        } catch (e) {
          results.push({ok: false, label: "Jacobi sweep execution", detail: e.message});
        }
        return results;
      }
    }
  };

  function has(key) {
    return Object.hasOwn(SANDBOXES, key);
  }

  function render(key) {
    const spec = SANDBOXES[key];
    if (!spec) return "";
    const initial = loadDraft(key, spec.starter);
    return `<section class="code-sandbox" data-sandbox-key="${esc(key)}" aria-label="${esc(spec.title)}">
      <div class="code-sandbox-head">
        <div>
          <strong>${esc(spec.title)}</strong>
          ${spec.lead ? `<p class="code-sandbox-lead">${esc(spec.lead)}</p>` : ""}
        </div>
        <button type="button" class="sub code-sandbox-reset" data-sb-reset>Reset</button>
      </div>
      <div class="code-sandbox-editor">
        <div class="code-sandbox-shell" aria-hidden="true">${highlightCpp(spec.header)}</div>
        <div class="code-sandbox-stage">
          <pre class="code-sandbox-highlight" data-sb-hl aria-hidden="true"><code>${highlightCpp(initial) + "\n"}</code></pre>
          <textarea class="code-sandbox-input" data-sb-input wrap="off" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" rows="${Math.max(8, initial.split("\n").length + 1)}" aria-label="C++ sketch editor">${esc(initial)}</textarea>
        </div>
        <div class="code-sandbox-shell" aria-hidden="true">${esc(spec.footer)}</div>
      </div>
      <div class="code-sandbox-bar">
        <button type="button" data-sb-run>Run &amp; check</button>
        ${spec.hint ? `<button type="button" class="sub" data-sb-hint-btn aria-expanded="false">Hint</button>` : ""}
        ${spec.solution ? `<button type="button" class="sub" data-sb-sol-btn aria-expanded="false">Show solution</button>` : ""}
        <span class="code-sandbox-saved" data-sb-saved>Auto-saved in browser</span>
        <span class="code-sandbox-status" data-sb-status role="status" aria-live="polite"></span>
      </div>
      ${spec.hint ? `<div class="code-sandbox-note" data-sb-hint hidden><strong>Hint:</strong> ${inlineCode(spec.hint)}</div>` : ""}
      ${spec.solution ? `<div class="code-sandbox-note" data-sb-sol hidden><strong>Reference sketch:</strong><pre><code>${highlightCpp(spec.header + "\n" + spec.solution + "\n" + spec.footer)}</code></pre></div>` : ""}
      <ul class="code-sandbox-results" data-sb-results hidden></ul>
    </section>`;
  }

  function matchingBraceIndent(textBeforeLine) {
    let depth = 0;
    for (let i = textBeforeLine.length - 1; i >= 0; i--) {
      const ch = textBeforeLine[i];
      if (ch === "}") depth++;
      else if (ch === "{") {
        if (depth === 0) {
          const openStart = textBeforeLine.lastIndexOf("\n", i - 1) + 1;
          return textBeforeLine.slice(openStart, i).match(/^[ \t]*/)[0];
        }
        depth--;
      }
    }
    return null;
  }

  // IDE-style auto-indent, Shift+Tab outdent, brace-matched closing-brace align, and 4-space Backspace
  function handleEditorKey(e, input, onSave) {
    const val = input.value;
    const s = input.selectionStart, end = input.selectionEnd;

    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      return "run";
    }

    if (e.key === "Tab") {
      e.preventDefault();
      if (s === end && !e.shiftKey) {
        input.value = val.slice(0, s) + "    " + val.slice(end);
        input.selectionStart = input.selectionEnd = s + 4;
      } else {
        const lineStart = val.lastIndexOf("\n", s - 1) + 1;
        const lineEndIdx = val.indexOf("\n", end);
        const blockEnd = lineEndIdx === -1 ? val.length : lineEndIdx;
        const lines = val.slice(lineStart, blockEnd).split("\n");
        let deltaFirst = 0, deltaTotal = 0;
        const nextLines = lines.map((line, idx) => {
          if (e.shiftKey) {
            const remove = Math.min(4, line.match(/^ */)[0].length);
            if (idx === 0) deltaFirst = -remove;
            deltaTotal -= remove;
            return line.slice(remove);
          }
          if (idx === 0) deltaFirst = 4;
          deltaTotal += 4;
          return "    " + line;
        });
        input.value = val.slice(0, lineStart) + nextLines.join("\n") + val.slice(blockEnd);
        input.selectionStart = Math.max(lineStart, s + deltaFirst);
        input.selectionEnd = Math.max(lineStart, end + deltaTotal);
      }
      onSave();
      return;
    }

    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const lineStart = val.lastIndexOf("\n", s - 1) + 1;
      const beforeCursor = val.slice(lineStart, s);
      const afterCursor = val.slice(end);
      const baseIndent = beforeCursor.match(/^[ \t]*/)[0];
      const opensBrace = /\{\s*$/.test(beforeCursor);
      const closesBrace = /^\s*\}/.test(afterCursor);
      const nextIndent = opensBrace ? baseIndent + "    " : baseIndent;
      if (opensBrace && closesBrace) {
        const insert = "\n" + nextIndent + "\n" + baseIndent;
        input.value = val.slice(0, s) + insert + afterCursor;
        input.selectionStart = input.selectionEnd = s + 1 + nextIndent.length;
      } else {
        const insert = "\n" + nextIndent;
        input.value = val.slice(0, s) + insert + afterCursor;
        input.selectionStart = input.selectionEnd = s + insert.length;
      }
      onSave();
      return;
    }

    if (e.key === "}" && s === end) {
      const lineStart = val.lastIndexOf("\n", s - 1) + 1;
      const beforeCursor = val.slice(lineStart, s);
      if (/^[ \t]*$/.test(beforeCursor)) {
        const target = matchingBraceIndent(val.slice(0, lineStart));
        if (target !== null) {
          e.preventDefault();
          input.value = val.slice(0, lineStart) + target + "}" + val.slice(end);
          input.selectionStart = input.selectionEnd = lineStart + target.length + 1;
          onSave();
          return;
        }
      }
    }

    if (e.key === "Backspace" && s === end && s > 0) {
      const lineStart = val.lastIndexOf("\n", s - 1) + 1;
      const beforeCursor = val.slice(lineStart, s);
      if (/^ {4,}$/.test(beforeCursor) && beforeCursor.length % 4 === 0) {
        e.preventDefault();
        input.value = val.slice(0, s - 4) + val.slice(end);
        input.selectionStart = input.selectionEnd = s - 4;
        onSave();
        return;
      }
    }

    // Typing on a completely blank line automatically inherits the previous non-empty line's indent
    if (s === end && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== " ") {
      const lineStart = val.lastIndexOf("\n", s - 1) + 1;
      const nextNl = val.indexOf("\n", s);
      const lineEnd = nextNl === -1 ? val.length : nextNl;
      if (lineStart === lineEnd && lineStart > 0) {
        const prevLines = val.slice(0, lineStart - 1).split("\n");
        let indent = "    ";
        for (let i = prevLines.length - 1; i >= 0; i--) {
          if (prevLines[i].trim()) {
            const base = prevLines[i].match(/^[ \t]*/)[0];
            indent = /\{\s*$/.test(prevLines[i]) ? base + "    " : base;
            break;
          }
        }
        e.preventDefault();
        input.value = val.slice(0, s) + indent + e.key + val.slice(end);
        input.selectionStart = input.selectionEnd = s + indent.length + 1;
        onSave();
      }
    }
  }

  function bind(root) {
    for (const box of root.querySelectorAll("[data-sandbox-key]")) {
      const key = box.dataset.sandboxKey;
      const spec = SANDBOXES[key];
      if (!spec) continue;
      const input = box.querySelector("[data-sb-input]");
      const hlPre = box.querySelector("[data-sb-hl]");
      const hlCode = hlPre?.querySelector("code");
      const runBtn = box.querySelector("[data-sb-run]");
      const resetBtn = box.querySelector("[data-sb-reset]");
      const status = box.querySelector("[data-sb-status]");
      const list = box.querySelector("[data-sb-results]");
      const hintBtn = box.querySelector("[data-sb-hint-btn]");
      const hintBox = box.querySelector("[data-sb-hint]");
      const solBtn = box.querySelector("[data-sb-sol-btn]");
      const solBox = box.querySelector("[data-sb-sol]");

      const syncHighlight = () => {
        if (hlCode) hlCode.innerHTML = highlightCpp(input.value) + "\n";
        if (hlPre) {
          hlPre.scrollTop = input.scrollTop;
          hlPre.scrollLeft = input.scrollLeft;
        }
      };

      const runChecks = () => {
        status.className = "code-sandbox-status";
        list.hidden = false;
        let results;
        try {
          results = spec.run(input.value);
        } catch (err) {
          status.textContent = "Syntax error";
          status.classList.add("is-fail");
          list.innerHTML = `<li class="is-fail"><span class="sb-mark" aria-hidden="true">✗</span><span><strong>Could not parse sketch:</strong> ${esc(err.message)}</span></li>`;
          return;
        }
        const passed = results.filter(r => r.ok).length;
        const allOk = passed === results.length;
        status.textContent = allOk ? `All ${passed}/${results.length} checks passed ✓` : `${passed}/${results.length} checks passed`;
        status.classList.add(allOk ? "is-pass" : "is-fail");
        list.innerHTML = results.map(r =>
          `<li class="${r.ok ? "is-pass" : "is-fail"}"><span class="sb-mark" aria-hidden="true">${r.ok ? "✓" : "✗"}</span><span><strong>${esc(r.label)}</strong> — ${esc(r.detail)}</span></li>`
        ).join("");
      };

      const persist = () => {
        saveDraft(key, input.value);
        syncHighlight();
      };
      input.addEventListener("input", persist);
      input.addEventListener("scroll", () => {
        if (hlPre) {
          hlPre.scrollTop = input.scrollTop;
          hlPre.scrollLeft = input.scrollLeft;
        }
      });
      input.addEventListener("keydown", e => {
        if (handleEditorKey(e, input, persist) === "run") {
          e.preventDefault();
          runChecks();
        }
      });

      runBtn.onclick = runChecks;
      resetBtn.onclick = () => {
        clearDraft(key);
        input.value = spec.starter;
        syncHighlight();
        status.textContent = "";
        status.className = "code-sandbox-status";
        list.hidden = true;
        list.innerHTML = "";
      };

      if (hintBtn && hintBox) {
        hintBtn.onclick = () => {
          hintBox.hidden = !hintBox.hidden;
          hintBtn.setAttribute("aria-expanded", String(!hintBox.hidden));
        };
      }
      if (solBtn && solBox) {
        solBtn.onclick = () => {
          solBox.hidden = !solBox.hidden;
          solBtn.setAttribute("aria-expanded", String(!solBox.hidden));
          solBtn.textContent = solBox.hidden ? "Show solution" : "Hide solution";
        };
      }
    }
  }

  return {has, render, bind, run: (key, src) => SANDBOXES[key]?.run(src), keys: () => Object.keys(SANDBOXES)};
})();
