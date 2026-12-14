const AlgebraBench = (() => {
  "use strict";
  const label = index => String.fromCharCode(65 + index);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, x => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[x]));

  function chainPlan(dimensions) {
    const count = dimensions.length - 1;
    const table = Array.from({length: count}, () => Array(count));
    for (let i = 0; i < count; i++) {
      table[i][i] = {cost: 0, order: label(i), candidates: []};
    }
    for (let span = 2; span <= count; span++) {
      for (let i = 0; i + span <= count; i++) {
        const j = i + span - 1, candidates = [];
        for (let k = i; k < j; k++) {
          const left = table[i][k], right = table[k + 1][j];
          const multiply = dimensions[i] * dimensions[k + 1] * dimensions[j + 1];
          candidates.push({
            split: k,
            leftOrder: left.order,
            rightOrder: right.order,
            leftShape: `${dimensions[i]}×${dimensions[k + 1]}`,
            rightShape: `${dimensions[k + 1]}×${dimensions[j + 1]}`,
            left: left.cost,
            right: right.cost,
            multiply,
            cost: left.cost + right.cost + multiply,
            order: `(${left.order}·${right.order})`
          });
        }
        const best = candidates.reduce((a, b) => a.cost <= b.cost ? a : b);
        table[i][j] = {cost: best.cost, order: best.order, candidates};
      }
    }
    return table;
  }

  function mountChain(container, opts = {}) {
    const initialDims = opts.initialDims || "10, 100, 5, 50";
    const presets = opts.presets || [
      "10, 100, 5, 50",
      "30, 35, 15, 5, 10, 20, 25",
      "1797, 64, 512, 10",
      "8, 64, 16, 512"
    ];
    container.innerHTML = `<div class="chain-tool">
      <div class="chain-bar">
        <form data-chain-form class="chain-form">
          <label>Dimensions <code>p</code>
            <input data-chain-dims value="${esc(initialDims)}" autocomplete="off">
          </label>
          <button type="submit">Apply</button>
        </form>
        <label class="chain-sub-wrap">Subchain
          <select data-chain-sub></select>
        </label>
      </div>
      <div class="chain-presets" aria-label="Example dimension arrays">
        <span class="small dim">Presets:</span>
        ${presets.map(v => `<button type="button" class="sub chain-chip" data-dims="${esc(v)}">[${esc(v)}]</button>`).join("")}
      </div>
      <p data-chain-error class="bad small" role="alert"></p>
      <p data-chain-shapes class="chain-shapes"></p>
      <div data-chain-result aria-live="polite"></div>
    </div>`;

    const q = sel => container.querySelector(sel);
    let dims, table;

    function renderSubchain() {
      const [i, j] = q("[data-chain-sub]").value.split(",").map(Number);
      const node = table[i][j];
      const subName = `${label(i)}…${label(j)}`;
      const ties = node.candidates.filter(c => c.cost === node.cost).length;
      const rows = node.candidates.map(c => {
        const isBest = c.cost === node.cost;
        const expr = `${c.leftOrder} × ${c.rightOrder}`;
        return `<tr${isBest ? ' class="chain-best-row"' : ""}>
          <td><code>${esc(expr)}</code></td>
          <td><code>${esc(c.leftOrder)}</code> <span class="dim">(${c.leftShape})</span>: <b>${c.left.toLocaleString()}</b></td>
          <td><code>${esc(c.rightOrder)}</code> <span class="dim">(${c.rightShape})</span>: <b>${c.right.toLocaleString()}</b></td>
          <td>${dims[i]}×${dims[c.split + 1]}×${dims[j + 1]} = <b>${c.multiply.toLocaleString()}</b></td>
          <td><b>${c.cost.toLocaleString()}</b>${isBest ? " ✓" : ""}</td>
        </tr>`;
      }).join("");
      q("[data-chain-result]").innerHTML =
        `<p class="chain-summary">Cheapest for <b>${subName}</b>: <code>${esc(node.order)}</code> — <b>${node.cost.toLocaleString()}</b> scalar multiplications${ties > 1 ? ` (${ties} splits tie)` : ""}.</p>
        <div class="tablewrap"><table class="chain-table"><thead><tr>
          <th>Split</th><th>Left sub-product (shape: cost)</th><th>Right sub-product (shape: cost)</th><th>Join multiply</th><th>Total</th>
        </tr></thead><tbody>${rows}</tbody></table></div>`;
    }

    function apply() {
      const raw = q("[data-chain-dims]").value.trim();
      const tokens = raw.split(/[\s,×x[\]]+/).filter(Boolean);
      if (tokens.length < 3 || tokens.length > 9 || tokens.some(x => !/^[0-9]+$/.test(x) || Number(x) < 1 || Number(x) > 10000)) {
        q("[data-chain-error]").textContent = "Enter 3–9 positive integers (1 to 10,000), e.g. 10, 100, 5, 50.";
        return;
      }
      q("[data-chain-error]").textContent = "";
      dims = tokens.map(Number);
      table = chainPlan(dims);
      const count = dims.length - 1;
      const options = [];
      for (let span = count; span > 1; span--) {
        for (let i = 0; i + span <= count; i++) {
          const j = i + span - 1;
          options.push(`<option value="${i},${j}">${label(i)}…${label(j)}${span === count ? ` (all ${count})` : ""}</option>`);
        }
      }
      q("[data-chain-sub]").innerHTML = options.join("");
      q("[data-chain-shapes]").innerHTML = dims.slice(0, -1).map((v, i) => `<span><b>${label(i)}</b> ${v}×${dims[i + 1]}</span>`).join("");
      renderSubchain();
    }

    q("[data-chain-form]").onsubmit = e => { e.preventDefault(); apply(); };
    q("[data-chain-sub]").onchange = renderSubchain;
    for (const b of container.querySelectorAll("[data-dims]")) {
      b.onclick = () => { q("[data-chain-dims]").value = b.dataset.dims; apply(); };
    }
    apply();
  }

  function chainView({root, link, crumb, h}, panel) {
    root.innerHTML = crumb("#labs", "Lab shelf", "Browser experiment") +
      h("Dynamic programming", "Matrix-chain explorer", "Enter a dimension array p to compare every split of a matrix chain and inspect any subchain.") +
      `<section class="panel section" data-chain-host></section>
      <div class="section grid two">${panel("How each row adds up", `<p>Every row splits the subchain into a left side and a right side: <b>Total = Left cost + Right cost + Join multiply</b>. A single matrix is already computed and costs 0.</p>`)}${panel("Week 2, Day 2 · From arithmetic to GPU time", `<p>This table counts scalar multiplications, while the GPU benchmark reports nominal FLOPs (2 per multiply-add).</p><p>${link("#day/2/1", "Open the matrix-chain lesson")}</p>`)}</div>`;
    mountChain(root.querySelector("[data-chain-host]"));
  }

  function partialProduct(rows, inner, cols, tile, br, bc, phase) {
    const A = Array.from({length: rows * inner}, (_, i) => (i * 3 + Math.floor(i / inner) + 1) % 7 - 3);
    const B = Array.from({length: inner * cols}, (_, i) => (i * 5 + Math.floor(i / cols) * 2 + 3) % 9 - 4);
    const C = Array(rows * cols).fill(null), r0 = br * tile, c0 = bc * tile, k0 = phase * tile;
    const r1 = Math.min(r0 + tile, rows), c1 = Math.min(c0 + tile, cols), k1 = Math.min(k0 + tile, inner);
    for (let i = r0; i < r1; i++) for (let j = c0; j < c1; j++) {
      let value = 0;
      for (let k = 0; k < k1; k++) value += A[i * inner + k] * B[k * cols + j];
      C[i * cols + j] = value;
    }
    const height = r1 - r0, width = c1 - c0, depth = k1 - k0;
    return {A, B, C, r0, r1, c0, c1, k0, k1, cooperative: (height + width) * depth, naive: 2 * height * width * depth, products: height * width * depth};
  }

  function mountTile(container, opts = {}) {
    const initialShape = opts.shape || "4,4,4";
    const initialTile = String(opts.tile || 2);
    const showNextCheck = Boolean(opts.showNextCheck);
    container.innerHTML = `<div class="tile-tool">
      ${showNextCheck ? '<div data-tile-next></div>' : ""}
      <div class="controls">
        <label>Shape (M × K × N) <select data-t-shape>
          <option value="4,4,4">4 × 4 × 4</option>
          <option value="3,5,7">3 × 5 × 7</option>
          <option value="8,8,8">8 × 8 × 8</option>
          <option value="1,7,3">1 × 7 × 3</option>
        </select></label>
        <label>Tile width <select data-t-tile><option>2</option><option>4</option></select></label>
        <label>Output tile <select data-t-block></select></label>
        <label>Trace cell <select data-t-cell></select></label>
        <button type="button" data-t-back class="sub">← Back</button>
        <button type="button" data-t-step>Next phase →</button>
      </div>
      <div class="matrixGrid" data-t-matrices></div>
      <p class="small dim">Shaded cells in C form the output tile; outlined cells in A and B feed the traced cell in this phase.</p>
      <p data-t-phase class="meta"></p>
      <p data-t-trace aria-live="polite"></p>
      <p data-t-traffic class="small dim"></p>
    </div>`;

    const q = sel => container.querySelector(sel);
    q("[data-t-shape]").value = initialShape;
    q("[data-t-tile]").value = initialTile;
    let m, n, k, t, phase = 0;

    function selectBlock() {
      phase = 0;
      const [br, bc] = q("[data-t-block]").value.split(",").map(Number);
      const optsHtml = [];
      for (let r = br * t; r < Math.min(m, (br + 1) * t); r++) {
        for (let c = bc * t; c < Math.min(n, (bc + 1) * t); c++) {
          optsHtml.push(`<option value="${r},${c}">(${r}, ${c})</option>`);
        }
      }
      q("[data-t-cell]").innerHTML = optsHtml.join("");
      draw();
    }

    function configure() {
      [m, k, n] = q("[data-t-shape]").value.split(",").map(Number);
      t = Number(q("[data-t-tile]").value);
      const optsHtml = [];
      for (let i = 0; i < Math.ceil(m / t); i++) {
        for (let j = 0; j < Math.ceil(n / t); j++) {
          optsHtml.push(`<option value="${i},${j}">(${i}, ${j})</option>`);
        }
      }
      q("[data-t-block]").innerHTML = optsHtml.join("");
      selectBlock();
    }

    function draw() {
      const [br, bc] = q("[data-t-block]").value.split(",").map(Number);
      const [row, col] = q("[data-t-cell]").value.split(",").map(Number);
      const s = partialProduct(m, k, n, t, br, bc, phase), phases = Math.ceil(k / t);
      q("[data-t-matrices]").innerHTML = [[`A · ${m}×${k}`, s.A, k], [`B · ${k}×${n}`, s.B, n], [`C partial · ${m}×${n}`, s.C, n]].map(([name, values, width], j) =>
        `<div><h3>${name}</h3><div class="matrix" style="grid-template-columns:repeat(${width},1fr)">${values.map((v, i) => {
          const x = i % width, y = Math.floor(i / width);
          const lit = j === 0 ? y >= s.r0 && y < s.r1 && x >= s.k0 && x < s.k1 : j === 1 ? x >= s.c0 && x < s.c1 && y >= s.k0 && y < s.k1 : v !== null;
          const traced = lit && (j === 0 ? y === row : j === 1 ? x === col : y === row && x === col);
          return `<b class="${lit ? (j === 2 ? "active" : "lit") : ""}${traced ? " traced" : ""}">${v ?? "·"}</b>`;
        }).join("")}</div></div>`
      ).join("");
      const terms = [];
      let increment = 0;
      for (let p = s.k0; p < s.k1; p++) {
        const a = s.A[row * k + p], b = s.B[p * n + col];
        terms.push(`(${a} × ${b})`);
        increment += a * b;
      }
      const peek = q("[data-tile-next]");
      if (peek) {
        if (phase + 1 < phases) {
          const next = partialProduct(m, k, n, t, br, bc, phase + 1);
          const pairs = [];
          for (let p = next.k0; p < next.k1; p++) pairs.push(s.A[row * k + p], s.B[p * n + col]);
          const worked = [];
          for (let p = 0; p < pairs.length; p += 2) worked.push(pairs[p] + " × " + pairs[p + 1]);
          const prompt = `For C[${row},${col}] in phase ${phase + 2}, enter the A value then B value for each pair in order.`;
          const explain = `Follow row ${row} of A and column ${col} of B (K = ${next.k0}..${next.k1 - 1}). Products: ${worked.join(" and ")}. Adding to ${s.C[row * n + col]} gives ${next.C[row * n + col]}.`;
          peek.innerHTML = '<details class="prediction-group"><summary>Check the next pairs or read the trace</summary>' + CoursePrediction.view("tile-next-pairs", {type: "list", prompt, answer: pairs, explain}) + '</details>';
        } else {
          peek.innerHTML = "";
        }
      }
      const result = s.C[row * n + col];
      q("[data-t-phase]").textContent = `Phase ${phase + 1} of ${phases} · K indices ${s.k0}–${s.k1 - 1}`;
      q("[data-t-trace]").textContent = `C[${row},${col}] started this phase at ${result - increment}. Add ${terms.join(" + ")} = ${increment}. Running sum: ${result}.`;
      q("[data-t-traffic]").textContent = `Loads this phase: ${s.cooperative} cooperative vs. ${s.naive} naive (${s.products} multiply-adds; ${2 * t * t - s.cooperative} of ${2 * t * t} shared slots zero-filled).`;
      q("[data-t-step]").disabled = phase + 1 === phases;
      q("[data-t-back]").disabled = phase === 0;
    }

    q("[data-t-shape]").onchange = q("[data-t-tile]").onchange = configure;
    q("[data-t-block]").onchange = selectBlock;
    q("[data-t-cell]").onchange = draw;
    q("[data-t-back]").onclick = () => { phase--; draw(); };
    q("[data-t-step]").onclick = () => { phase++; draw(); };
    configure();
  }

  function tileView({root, h, crumb, link}, panel) {
    root.innerHTML = crumb("#labs", "Lab shelf", "Browser experiment") +
      h("Matrix multiplication", "Inside a tile", "An output tile is a group of neighboring cells in C. Computing them together lets a thread block reuse loaded A and B values from shared memory.") +
      `<section class="panel section" data-tile-host></section>
      <details class="panel section"><summary>Week 2, Day 3 · Input loads and edge tiles</summary>
        <p>In ${link("#day/2/2", "A tile earns its keep")} you’ll write the CUDA kernel and time it on your GPU.</p>
        <div class="grid two">${panel("Predict an edge tile", `<p>Choose 3 × 5 × 7 and tile width 4. At output tile (0,1), predict how many inputs the final phase needs, then advance one phase.</p>${LabPredictions.render(["matrix-edge"], "tile-edge")}`)}${panel("Measure on your GPU", `<p>Zero-filled edge slots skip global loads, though threads can still multiply padded values. Compare GPU times in ${link("#day/2/2", "Week 2, Day 3")}.</p>`)}</div>
      </details>
      <details class="panel section"><summary>Week 2, Day 4 · Trace two output columns</summary><p>On 4 × 4 × 4 with tile width 2, compare Trace cell (0, 0) with (0, 1) at phase 1 to see which row of A stays shared.</p>${LabPredictions.render(["matrix-columns"], "tile-columns")}</details>`;
    mountTile(root.querySelector("[data-tile-host]"), {showNextCheck: true});
  }

  return {chainPlan, mountChain, chainView, partialProduct, mountTile, tileView};
})();
