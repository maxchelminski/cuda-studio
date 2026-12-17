// Reusable inline C++ code sketch editor & in-browser bounds-checked test runner.
// Zero external dependencies; saves drafts locally under fieldwork.sketch.<key>.
window.CodeSandbox = (() => {
  "use strict";

  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));
  const inlineCode = s => esc(s).replace(/`([^`\n]+)`/g, "<code>$1</code>");
  const storageKey = id => "fieldwork.sketch." + id;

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
    const fn = new Function(...params, "__tick", `"use strict";\n${js}`);
    return (...args) => {
      ticks = 0;
      return fn(...args, __tick);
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
        "",
        "            // TODO 2: Add aVal * B[k * N + j] to acc0,",
        "            //         and if (j + 1 < N), add aVal * B[k * N + (j + 1)] to acc1.",
        "",
        "        }",
        "        // TODO 3: Store acc0 in C[j], and if (j + 1 < N), store acc1 in C[j + 1].",
        "",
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
        const results = [];
        for (const tc of cases) {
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
            let bad = "";
            for (let j = 0; j < tc.N; j++) {
              if (!Number.isFinite(C.data[j])) {
                bad = `C[${j}] was never written (expected ${expected[j]}).`;
                break;
              }
              if (Math.abs(C.data[j] - expected[j]) > 1e-4) {
                bad = `C[${j}] = ${C.data[j]}, expected ${expected[j]}.`;
                break;
              }
            }
            const maxLoadsA = Math.ceil(tc.N / 2) * tc.K;
            if (!bad && tc.N >= 2 && A.stats.reads > maxLoadsA) {
              bad = `Outputs match (${expected.join(", ")}), but A was read ${A.stats.reads} times (expected ≤ ${maxLoadsA}). Load A[k] once into a local variable and reuse it for both acc0 and acc1.`;
            }
            if (bad) {
              results.push({ok: false, label: tc.label, detail: bad});
            } else {
              results.push({ok: true, label: tc.label, detail: `C = [${expected.join(", ")}] · ${A.stats.reads} A-loads`});
            }
          } catch (err) {
            results.push({ok: false, label: tc.label, detail: err.message});
          }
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
        <div class="code-sandbox-shell" aria-hidden="true">${esc(spec.header)}</div>
        <textarea class="code-sandbox-input" data-sb-input spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" rows="${Math.max(8, initial.split("\n").length + 1)}" aria-label="C++ sketch editor">${esc(initial)}</textarea>
        <div class="code-sandbox-shell" aria-hidden="true">${esc(spec.footer)}</div>
      </div>
      <div class="code-sandbox-bar">
        <button type="button" data-sb-run>Run &amp; check</button>
        ${spec.hint ? `<button type="button" class="sub" data-sb-hint-btn aria-expanded="false">Hint</button>` : ""}
        ${spec.solution ? `<button type="button" class="sub" data-sb-sol-btn aria-expanded="false">Show solution</button>` : ""}
        <span class="code-sandbox-status" data-sb-status role="status" aria-live="polite"></span>
      </div>
      ${spec.hint ? `<div class="code-sandbox-note" data-sb-hint hidden><strong>Hint:</strong> ${inlineCode(spec.hint)}</div>` : ""}
      ${spec.solution ? `<div class="code-sandbox-note" data-sb-sol hidden><strong>Reference sketch:</strong><pre><code>${esc(spec.header + "\n" + spec.solution + "\n" + spec.footer)}</code></pre></div>` : ""}
      <ul class="code-sandbox-results" data-sb-results hidden></ul>
    </section>`;
  }

  function bind(root) {
    for (const box of root.querySelectorAll("[data-sandbox-key]")) {
      const key = box.dataset.sandboxKey;
      const spec = SANDBOXES[key];
      if (!spec) continue;
      const input = box.querySelector("[data-sb-input]");
      const runBtn = box.querySelector("[data-sb-run]");
      const resetBtn = box.querySelector("[data-sb-reset]");
      const status = box.querySelector("[data-sb-status]");
      const list = box.querySelector("[data-sb-results]");
      const hintBtn = box.querySelector("[data-sb-hint-btn]");
      const hintBox = box.querySelector("[data-sb-hint]");
      const solBtn = box.querySelector("[data-sb-sol-btn]");
      const solBox = box.querySelector("[data-sb-sol]");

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

      input.addEventListener("input", () => saveDraft(key, input.value));
      input.addEventListener("keydown", e => {
        if (e.key === "Tab") {
          e.preventDefault();
          const s = input.selectionStart, end = input.selectionEnd;
          input.value = input.value.slice(0, s) + "    " + input.value.slice(end);
          input.selectionStart = input.selectionEnd = s + 4;
          saveDraft(key, input.value);
        } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          runChecks();
        }
      });

      runBtn.onclick = runChecks;
      resetBtn.onclick = () => {
        clearDraft(key);
        input.value = spec.starter;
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

  return {has, render, bind, run: (key, src) => SANDBOXES[key]?.run(src)};
})();
