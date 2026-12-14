function mountCloth(container, opts = {}) {
  const showCompare = Boolean(opts.showCompare);
  container.innerHTML = `<div class="cloth-tool">
    <div class="instrument"><canvas data-swatch aria-label="Pinned cloth swatch. Use the Cut center button for a keyboard-accessible cut."></canvas><div class="figbar"><b>CPU mesh · 1,225 vertices</b><span data-cuts class="metric"></span></div></div>
    <div class="controls">
      <label>Brush <select data-tool><option value="pull">Pull</option><option value="cut">Cut</option></select></label>
      <label>Search <select data-method><option value="grid">Spatial bins</option><option value="scan">Full scan</option></select></label>
      <button type="button" class="sub" data-pause>Pause</button>
      <button type="button" class="sub" data-center>Cut center</button>
      <button type="button" class="sub" data-reset>Reset mesh</button>
      ${showCompare ? '<button type="button" data-verify>Compare both searches</button>' : ""}
    </div>
    ${showCompare ? '<p data-measurement class="small dim"></p><p class="small" data-compare role="status"></p>' : ""}
  </div>`;
  const q = sel => container.querySelector(sel);
  const c = StudioExperiments.cloth(q("[data-swatch]"), {
    onStats: s => {
      q("[data-cuts]").textContent = `${s.torn} cut links`;
      const m = q("[data-measurement]");
      if (m) m.textContent = s.measured
        ? `${s.candidates} candidates tested · ${s.found} hits. ${s.rebuilt ? "Index build " + s.indexMs.toFixed(3) + " ms" : "No index build this query"}, lookup ${s.queryMs.toFixed(3)} ms (CPU).`
        : "Touch the swatch or cut the center to measure a query.";
    }
  });
  q("[data-pause]").textContent = c.isPaused() ? "Resume" : "Pause";
  q("[data-tool]").onchange = e => c.setMode(e.target.value);
  q("[data-method]").onchange = e => c.setMethod(e.target.value);
  q("[data-pause]").onclick = e => { e.target.textContent = c.toggle() ? "Resume" : "Pause"; };
  q("[data-center]").onclick = () => c.cutCenter();
  q("[data-reset]").onclick = () => { c.reset(); const cmp = q("[data-compare]"); if (cmp) cmp.textContent = ""; };
  const verify = q("[data-verify]");
  if (verify) verify.onclick = () => {
    const v = c.compare();
    q("[data-compare]").textContent = `${v.ok}/${v.tests} identical hit lists, including tie order. Scan tested ${v.scan.toLocaleString()} candidates, bins tested ${v.bins.toLocaleString()}.`;
  };
  return () => c.destroy();
}

function browserBench(page, ui, panel) {
  const {root, h, crumb} = ui;
  if (page === "cloth") {
    root.innerHTML = crumb("#labs", "Lab shelf", "Browser experiment") +
      h("Position-based dynamics", "Fabric brush", "The bright points on the top edge are pinned. Pull a free point and watch how the nearby threads change length. This simulation runs in your browser on the CPU.") +
      `<div class="labgrid section"><div data-cloth-host></div><div class="stack">
      ${panel("Week 6, Day 1 · Compare two pulls", `<p>Leave Brush on Pull and let the cloth move. Drag a free point just below one of the bright pins, release it, then drag a point near the middle.</p>${LabPredictions.render(["cloth-pins"], "swatch-pull")}`)}
      <details class="panel"><summary>Week 6, Day 4 · Cut and compare searches</summary><p>Pause the mesh, press <b>Cut center</b>, then click <b>Compare both searches</b> to compare spatial bins against a full scan.</p></details></div></div>`;
    return mountCloth(root.querySelector("[data-cloth-host]"), {showCompare: true});
  }
}
