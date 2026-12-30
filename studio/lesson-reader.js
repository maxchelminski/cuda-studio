// Abstract color-coded relative-length clock dial (single source of truth across lessons, course map, and portfolio).
window.EffortDial = (() => {
  "use strict";
  const TIERS = [
    { key: "quick",    label: "Quick",    max: 55,  deg: 65  },
    { key: "light",    label: "Light",    max: 90,  deg: 135 },
    { key: "standard", label: "Standard", max: 125, deg: 210 },
    { key: "long",     label: "Long",     max: 160, deg: 275 },
    { key: "deep",     label: "Deep",     max: Infinity, deg: 330 }
  ];
  function spec(minutes) {
    const m = Number(minutes) || 75;
    return TIERS.find(t => m <= t.max) || TIERS[TIERS.length - 1];
  }
  function tier(minutes) { return spec(minutes).label; }
  function render(minutes, {showLabel = true} = {}) {
    const { key, label, deg } = spec(minutes);
    const rad = (deg - 90) * Math.PI / 180;
    const ex = +(12 + 9 * Math.cos(rad)).toFixed(2);
    const ey = +(12 + 9 * Math.sin(rad)).toFixed(2);
    const hx = +(12 + 6.8 * Math.cos(rad)).toFixed(2);
    const hy = +(12 + 6.8 * Math.sin(rad)).toFixed(2);
    const largeArc = deg > 180 ? 1 : 0;
    const tip = `Relative length: ${label}`;
    return `<span class="effort-dial is-${key}" title="${tip}" aria-label="${tip}"><svg class="effort-dial-svg" viewBox="0 0 24 24" aria-hidden="true"><circle class="effort-dial-ring" cx="12" cy="12" r="9.5"/><path class="effort-dial-wedge" d="M 12 12 L 12 3 A 9 9 0 ${largeArc} 1 ${ex} ${ey} Z"/><line class="effort-dial-tick" x1="12" y1="2.5" x2="12" y2="5"/><line class="effort-dial-hand" x1="12" y1="12" x2="${hx}" y2="${hy}"/><circle class="effort-dial-pivot" cx="12" cy="12" r="1.45"/></svg>${showLabel ? `<span class="effort-dial-label">${label}</span>` : ""}</span>`;
  }
  return Object.freeze({ tier, render });
})();

const LessonReader = (function() {
  "use strict";
  const guides = {...window.PRIMER_GUIDES, ...window.LESSON_GUIDES_EARLY, ...window.LESSON_GUIDES_LATE};
  const stageNames = {learn: "Learn", practice: "Guided Exercise", finish: "Check & Save"};
  const sectionKey = id => "fieldwork.section." + location.pathname + "." + id;

  function lastSection(id) {
    try {
      const stage = window.sessionStorage.getItem(sectionKey(id));
      return Object.hasOwn(stageNames, stage) ? stage : "learn";
    } catch { return "learn"; }
  }

  const escape = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));
  const inline = value => {
    const codes = [];
    return escape(value)
      .replace(/`([^`\n]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`)
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=[^\w*]|$)/g, "$1<em>$2</em>")
      .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  };
  const paragraphs = lines => (lines || []).map(line => `<p>${inline(line)}</p>`).join("");
  const predictions = (day, slot, instance = "", open = false) => CoursePrediction.group(day.id, slot, instance, open);

  // Verified map of every course source file under labs/ so any file reference can offer an exact Course PowerShell open command.
  const COURSE_FILES = {
    "probe_scales.py": "labs/blackwell/probe_scales.py",
    "run-79b.sh": "labs/blackwell/run-79b.sh",
    "chain.cuh": "labs/compute/chain.cuh",
    "chain_pairs.py": "labs/compute/chain_pairs.py",
    "compare_rankings.py": "labs/compute/compare_rankings.py",
    "gemm.cuh": "labs/compute/gemm.cuh",
    "inputs.hpp": "labs/compute/inputs.hpp",
    "learner.cuh": "labs/compute/learner.cuh",
    "main.cu": "labs/compute/main.cu",
    "other_labs.cuh": "labs/compute/other_labs.cuh",
    "practice_now.py": "labs/compute/practice_now.py",
    "solutions.cuh": "labs/compute/solutions.cuh",
    "verification.hpp": "labs/compute/verification.hpp",
    "bcsstk14.mtx": "labs/compute/data/bcsstk14.mtx",
    "karate.mtx": "labs/compute/data/karate.mtx",
    "subwarp-tail.mtx": "labs/compute/data/subwarp-tail.mtx",
    "flow.cu": "labs/flow/flow.cu",
    "flow.py": "labs/flow/flow.py",
    "pressure_oracle.py": "labs/flow/pressure_oracle.py",
    "solver.py": "labs/flow/solver.py",
    "vortex_refinement.py": "labs/flow/vortex_refinement.py",
    "cloth.cu": "labs/knit/cloth.cu",
    "compare_patch.py": "labs/knit/compare_patch.py",
    "edge_oracle.py": "labs/knit/edge_oracle.py",
    "knit.py": "labs/knit/knit.py",
    "physics.py": "labs/knit/physics.py",
    "check_now.py": "labs/launch/check_now.py",
    "first_kernel.cu": "labs/launch/first_kernel.cu",
    "capture.py": "labs/nightshift/capture.py",
    "creature.cuh": "labs/nightshift/creature.cuh",
    "creature_counts.py": "labs/nightshift/creature_counts.py",
    "creature_material.py": "labs/nightshift/creature_material.py",
    "engine.py": "labs/nightshift/engine.py",
    "frame.cu": "labs/nightshift/frame.cu",
    "lighting.cuh": "labs/nightshift/lighting.cuh",
    "nightshift.py": "labs/nightshift/nightshift.py",
    "radio_checks.py": "labs/nightshift/radio_checks.py",
    "soundstage.cuh": "labs/nightshift/soundstage.cuh",
    "soundstage_asset.py": "labs/nightshift/soundstage_asset.py",
    "textile.cuh": "labs/nightshift/textile.cuh",
    "textile_input.py": "labs/nightshift/textile_input.py",
    "textile_probe.cuh": "labs/nightshift/textile_probe.cuh",
    "viewer.py": "labs/nightshift/viewer.py",
    "pipeline.py": "labs/pipeline/pipeline.py",
    "schedule.py": "labs/pipeline/schedule.py",
    "score.cu": "labs/pipeline/score.cu",
    "01_frames.cpp": "labs/primer/01_frames.cpp",
    "02_loop.cpp": "labs/primer/02_loop.cpp",
    "03_matrix.cpp": "labs/primer/03_matrix.cpp",
    "04_buffers.cpp": "labs/primer/04_buffers.cpp",
    "05_threads.cpp": "labs/primer/05_threads.cpp",
    "check.hpp": "labs/primer/check.hpp",
    "extra_checks.cpp": "labs/primer/extra_checks.cpp",
    "ink_profile.hpp": "labs/primer/ink_profile.hpp",
    "study_chain.cpp": "labs/primer/study_chain.cpp",
    "study_compact.cpp": "labs/primer/study_compact.cpp",
    "study_coverage.cpp": "labs/primer/study_coverage.cpp",
    "study_csr_setup.cpp": "labs/primer/study_csr_setup.cpp",
    "study_ink.cpp": "labs/primer/study_ink.cpp",
    "study_lateness.cpp": "labs/primer/study_lateness.cpp",
    "study_sectors.cpp": "labs/primer/study_sectors.cpp",
    "study_transpose.cpp": "labs/primer/study_transpose.cpp",
    "study_tree.cpp": "labs/primer/study_tree.cpp",
    "pack_sources.py": "labs/publication-example/pack_sources.py",
    "reproduce.py": "labs/publication-example/reproduce.py",
    "capsule_oracle.py": "labs/render/capsule_oracle.py",
    "cuda_host.py": "labs/render/cuda_host.py",
    "kernels.cu": "labs/render/kernels.cu",
    "scene.py": "labs/render/scene.py",
    "swarm.py": "labs/render/swarm.py",
    "tile_counts.py": "labs/render/tile_counts.py"
  };

  function resolveCourseFile(rawToken, day) {
    const clean = rawToken.replace(/^[.\\/]+/, "").replace(/\\/g, "/");
    if (clean.startsWith("labs/")) return clean;
    if (clean === "student.cuh") {
      if (day?.file?.endsWith("/student.cuh")) return day.file;
      if (day?.wi === 4) return "labs/render/student.cuh";
      if (day?.wi === 5) return "labs/flow/student.cuh";
      if (day?.wi === 6) return "labs/knit/student.cuh";
      return null;
    }
    if (clean === "common.cuh") {
      return day?.scene ? "labs/nightshift/common.cuh" : "labs/compute/common.cuh";
    }
    return COURSE_FILES[clean] || null;
  }

  const editCmd = relPath => ".\\Edit-CourseFile.ps1 .\\" + relPath.replace(/\//g, "\\");

  function fileOpenSnippets(day, texts, existingCmd = "") {
    const combined = (texts || []).join("\n");
    const matches = combined.match(/(?:labs[\\/][\w./\\-]+|[\w-]+\.(?:cpp|hpp|cuh?|py|sh))\b/gi) || [];
    const seen = new Set();
    const existingNorm = String(existingCmd || "").replace(/\//g, "\\").toLowerCase();
    const commands = [];
    for (const token of matches) {
      const resolved = resolveCourseFile(token, day);
      if (!resolved || /\.mtx$/i.test(resolved) || seen.has(resolved)) continue;
      seen.add(resolved);
      const winRel = resolved.replace(/\//g, "\\").toLowerCase();
      // Skip if this block already opens or prints this exact file.
      if ((existingNorm.includes("edit-coursefile.ps1") || existingNorm.includes("get-content")) && existingNorm.includes(winRel)) continue;
      commands.push({file: resolved.split("/").pop(), cmd: editCmd(resolved)});
    }
    if (!commands.length) return "";
    const label = commands.length === 1
      ? `Open ${commands[0].file} in Course PowerShell`
      : `Open referenced files in Course PowerShell`;
    return snippet(commands.map(c => c.cmd).join("\n"), label, true);
  }

  function snippet(value, label, copy = false, output = false) {
    return `<div class="lesson-snippet${output ? " expected" : ""}"><div class="snippet-label"><span>${escape(label)}</span>${copy ? '<button type="button" class="copy-snippet" data-clip="code">Copy</button>' : ""}</div><pre tabindex="0"><code>${escape(value)}</code></pre></div>`;
  }

  function renderTable(spec) {
    if (!spec) return "";
    const cellObj = c => (typeof c === "object" && c !== null ? c : {text: c});
    const attrs = c => {
      const a = [];
      if (c.span && c.span > 1) a.push(`colspan="${c.span}"`);
      if (c.className) a.push(`class="${escape(c.className)}"`);
      return a.length ? " " + a.join(" ") : "";
    };
    const groupRow = spec.groups
      ? `<tr class="group-row">${spec.groups.map(g => `<th scope="colgroup"${attrs(g)}>${inline(g.label || "")}</th>`).join("")}</tr>`
      : "";
    const headRow = spec.headers
      ? `<tr>${spec.headers.map(h => {
          const o = cellObj(h);
          return `<th scope="col"${attrs(o)}>${inline(o.text ?? "")}</th>`;
        }).join("")}</tr>`
      : "";
    const thead = groupRow || headRow ? `<thead>${groupRow}${headRow}</thead>` : "";
    const tbody = (spec.rows || []).map(row =>
      `<tr>${row.map(cell => {
        const o = cellObj(cell);
        const tag = o.head ? "th" : "td";
        const scope = o.head ? ' scope="row"' : "";
        return `<${tag}${scope}${attrs(o)}>${inline(o.text ?? "")}</${tag}>`;
      }).join("")}</tr>`
    ).join("");
    const cls = spec.className ? ` ${escape(spec.className)}` : "";
    const cap = spec.caption ? `<div class="diagram-caption">${inline(spec.caption)}</div>` : "";
    const note = spec.note ? `<p class="diagram-note">${inline(spec.note)}</p>` : "";
    return `<figure class="lesson-table-card${cls}">${cap}<div class="lesson-table-scroll"><table class="lesson-table">${thead}<tbody>${tbody}</tbody></table></div>${note}</figure>`;
  }

  const SVG_DIAGRAMS = {
    "frame-timeline": `<svg viewBox="0 0 760 162" role="img" aria-label="Frame pipeline from CPU prepare to screen display with kernel, host, and live FPS timer boundaries" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <defs><marker id="arr-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L8 5L0 9Z" fill="#5c7668"/></marker></defs>
      <g font-size="13" font-weight="600" text-anchor="middle">
        <rect x="10" y="14" width="96" height="40" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="58" y="39" fill="#173025">Prepare</text>
        <line x1="106" y1="34" x2="128" y2="34" stroke="#5c7668" stroke-width="2" marker-end="url(#arr-g)"/>
        <rect x="130" y="14" width="92" height="40" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="176" y="39" fill="#173025">Upload</text>
        <line x1="222" y1="34" x2="244" y2="34" stroke="#5c7668" stroke-width="2" marker-end="url(#arr-g)"/>
        <rect x="246" y="14" width="124" height="40" rx="6" fill="#1e5b45" stroke="#154534"/><text x="308" y="39" fill="#ffffff">GPU Render</text>
        <line x1="370" y1="34" x2="392" y2="34" stroke="#5c7668" stroke-width="2" marker-end="url(#arr-g)"/>
        <rect x="394" y="14" width="76" height="40" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="432" y="39" fill="#173025">Wait</text>
        <line x1="470" y1="34" x2="492" y2="34" stroke="#5c7668" stroke-width="2" marker-end="url(#arr-g)"/>
        <rect x="494" y="14" width="106" height="40" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="547" y="39" fill="#173025">Read back</text>
        <line x1="600" y1="34" x2="622" y2="34" stroke="#5c7668" stroke-width="2" marker-end="url(#arr-g)"/>
        <rect x="624" y="14" width="124" height="40" rx="6" fill="#e8f0fb" stroke="#adc4e4"/><text x="686" y="39" fill="#1d4575">Display</text>
      </g>
      <g stroke-width="2" fill="none">
        <path d="M248 64V76H368V64" stroke="#1e5b45"/>
        <path d="M12 96V108H598V96" stroke="#2c6b8e"/>
        <path d="M12 128V140H746V128" stroke="#7a5b2e"/>
      </g>
      <g font-size="12" font-weight="600" text-anchor="middle">
        <text x="308" y="92" fill="#1e5b45">kernel_p50_ms (CUDA events · GPU only)</text>
        <text x="305" y="124" fill="#2c6b8e">host_p50_ms (headless swarm benchmark · ends at readback)</text>
        <text x="379" y="156" fill="#7a5b2e">Live FPS (interactive viewer · includes animation &amp; display)</text>
      </g>
    </svg>`,

    "reduction-tree": `<svg viewBox="0 0 640 184" role="img" aria-label="Balanced binary reduction tree summing 2, 5, 3, 6 in 2 parallel rounds to 16" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <g font-size="12" font-weight="600" fill="#5c6f64">
        <text x="16" y="36">Inputs</text>
        <text x="16" y="102">Round 1 (2 parallel adds)</text>
        <text x="16" y="164">Round 2 (1 final add)</text>
      </g>
      <g stroke="#8aa693" stroke-width="2">
        <line x1="250" y1="48" x2="305" y2="82"/><line x1="360" y1="48" x2="305" y2="82"/>
        <line x1="470" y1="48" x2="525" y2="82"/><line x1="580" y1="48" x2="525" y2="82"/>
        <line x1="305" y1="114" x2="415" y2="144"/><line x1="525" y1="114" x2="415" y2="144"/>
      </g>
      <g font-size="14" font-weight="700" text-anchor="middle" font-family="ui-monospace,Consolas,monospace">
        <rect x="224" y="14" width="52" height="34" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="250" y="36" fill="#173025">2</text>
        <rect x="334" y="14" width="52" height="34" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="360" y="36" fill="#173025">5</text>
        <rect x="444" y="14" width="52" height="34" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="470" y="36" fill="#173025">3</text>
        <rect x="554" y="14" width="52" height="34" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="580" y="36" fill="#173025">6</text>
        <rect x="275" y="80" width="60" height="34" rx="6" fill="#e8f0fb" stroke="#9db9e0"/><text x="305" y="102" fill="#1d4575">7</text>
        <rect x="495" y="80" width="60" height="34" rx="6" fill="#e8f0fb" stroke="#9db9e0"/><text x="525" y="102" fill="#1d4575">9</text>
        <rect x="380" y="142" width="70" height="34" rx="6" fill="#1e5b45" stroke="#154534"/><text x="415" y="164" fill="#ffffff">16</text>
      </g>
    </svg>`,

    "transpose-stride": `<svg viewBox="0 0 700 190" role="img" aria-label="2 by 4 row-major matrix transposed to 4 by 2 showing cell (1,2) moving from flat index 6 to flat index 5" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <defs><marker id="arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L8 5L0 9Z" fill="#1e5b45"/></marker></defs>
      <text x="150" y="22" font-size="13" font-weight="700" text-anchor="middle" fill="#173025">Input · 2 rows × 4 cols (row stride = 4)</text>
      <g font-family="ui-monospace,Consolas,monospace" font-size="13" text-anchor="middle">
        <rect x="30" y="44" width="60" height="44" fill="#f6f9f5" stroke="#b6cab7"/><text x="60" y="71" fill="#173025">idx 0</text>
        <rect x="90" y="44" width="60" height="44" fill="#f6f9f5" stroke="#b6cab7"/><text x="120" y="71" fill="#173025">idx 1</text>
        <rect x="150" y="44" width="60" height="44" fill="#f6f9f5" stroke="#b6cab7"/><text x="180" y="71" fill="#173025">idx 2</text>
        <rect x="210" y="44" width="60" height="44" fill="#f6f9f5" stroke="#b6cab7"/><text x="240" y="71" fill="#173025">idx 3</text>
        <rect x="30" y="88" width="60" height="44" fill="#f6f9f5" stroke="#b6cab7"/><text x="60" y="115" fill="#173025">idx 4</text>
        <rect x="90" y="88" width="60" height="44" fill="#f6f9f5" stroke="#b6cab7"/><text x="120" y="115" fill="#173025">idx 5</text>
        <rect x="150" y="88" width="60" height="44" fill="#1e5b45" stroke="#154534"/><text x="180" y="115" fill="#ffffff" font-weight="700">idx 6</text>
        <rect x="210" y="88" width="60" height="44" fill="#f6f9f5" stroke="#b6cab7"/><text x="240" y="115" fill="#173025">idx 7</text>
      </g>
      <text x="180" y="152" font-size="12" font-weight="600" text-anchor="middle" fill="#1e5b45">(row 1, col 2) → 1×4 + 2 = 6</text>
      <line x1="296" y1="88" x2="394" y2="88" stroke="#1e5b45" stroke-width="2.5" marker-end="url(#arr-t)"/>
      <text x="345" y="78" font-size="12" font-weight="700" text-anchor="middle" fill="#1e5b45">Transpose</text>
      <text x="530" y="22" font-size="13" font-weight="700" text-anchor="middle" fill="#173025">Output · 4 rows × 2 cols (row stride = 2)</text>
      <g font-family="ui-monospace,Consolas,monospace" font-size="12" text-anchor="middle">
        <rect x="460" y="36" width="68" height="32" fill="#f6f9f5" stroke="#b6cab7"/><text x="494" y="57" fill="#173025">idx 0</text>
        <rect x="528" y="36" width="68" height="32" fill="#f6f9f5" stroke="#b6cab7"/><text x="562" y="57" fill="#173025">idx 1</text>
        <rect x="460" y="68" width="68" height="32" fill="#f6f9f5" stroke="#b6cab7"/><text x="494" y="89" fill="#173025">idx 2</text>
        <rect x="528" y="68" width="68" height="32" fill="#f6f9f5" stroke="#b6cab7"/><text x="562" y="89" fill="#173025">idx 3</text>
        <rect x="460" y="100" width="68" height="32" fill="#f6f9f5" stroke="#b6cab7"/><text x="494" y="121" fill="#173025">idx 4</text>
        <rect x="528" y="100" width="68" height="32" fill="#1e5b45" stroke="#154534"/><text x="562" y="121" fill="#ffffff" font-weight="700">idx 5</text>
        <rect x="460" y="132" width="68" height="32" fill="#f6f9f5" stroke="#b6cab7"/><text x="494" y="153" fill="#173025">idx 6</text>
        <rect x="528" y="132" width="68" height="32" fill="#f6f9f5" stroke="#b6cab7"/><text x="562" y="153" fill="#173025">idx 7</text>
      </g>
      <text x="530" y="182" font-size="12" font-weight="600" text-anchor="middle" fill="#1e5b45">(row 2, col 1) → 2×2 + 1 = 5</text>
    </svg>`,

    "roofline-chart": `<svg viewBox="0 0 680 220" role="img" aria-label="Roofline chart showing memory-bandwidth slope, compute peak plateau, and ridge point" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <polygon points="80,176 320,56 320,176" fill="#e8f0fb" opacity="0.65"/>
      <polygon points="320,56 620,56 620,176 320,176" fill="#e4f3e7" opacity="0.65"/>
      <line x1="80" y1="24" x2="80" y2="176" stroke="#364a40" stroke-width="2"/>
      <line x1="80" y1="176" x2="632" y2="176" stroke="#364a40" stroke-width="2"/>
      <polyline points="80,176 320,56 620,56" fill="none" stroke="#1e5b45" stroke-width="3.5"/>
      <line x1="320" y1="56" x2="320" y2="176" stroke="#1e5b45" stroke-dasharray="5 5" stroke-width="1.5"/>
      <circle cx="320" cy="56" r="6" fill="#1e5b45"/>
      <g font-size="12" font-weight="700">
        <text x="192" y="106" fill="#1d4575" text-anchor="middle" transform="rotate(-26.6 192 106)">Bandwidth roof (GB/s × intensity)</text>
        <text x="488" y="42" fill="#164b25" text-anchor="middle">Peak compute ceiling (TFLOP/s)</text>
        <text x="320" y="34" fill="#1e5b45" text-anchor="middle">Ridge point</text>
        <text x="200" y="160" fill="#1d4575" text-anchor="middle">Memory-bound zone</text>
        <text x="470" y="160" fill="#164b25" text-anchor="middle">Compute-bound zone</text>
      </g>
      <text x="356" y="204" font-size="12" font-weight="600" text-anchor="middle" fill="#364a40">Arithmetic Intensity (FLOPs / byte) →</text>
      <text x="26" y="102" font-size="12" font-weight="600" text-anchor="middle" fill="#364a40" transform="rotate(-90 26 102)">Performance (GFLOP/s)</text>
    </svg>`,

    "capsule-clamp": `<svg viewBox="0 0 680 180" role="img" aria-label="Capsule from a to b with radius r showing perpendicular hit and clamped endpoint hit" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <rect x="140" y="46" width="320" height="84" rx="42" fill="#e4f3e7" stroke="#1e5b45" stroke-width="2.5"/>
      <line x1="182" y1="88" x2="418" y2="88" stroke="#1e5b45" stroke-width="2.5" stroke-dasharray="6 4"/>
      <line x1="418" y1="88" x2="540" y2="88" stroke="#b6cab7" stroke-width="1.5" stroke-dasharray="4 4"/>
      <circle cx="182" cy="88" r="5" fill="#173025"/><text x="182" y="112" font-size="12" font-weight="700" text-anchor="middle" fill="#173025">a = (1, 1)</text>
      <circle cx="418" cy="88" r="5" fill="#173025"/><text x="418" y="112" font-size="12" font-weight="700" text-anchor="middle" fill="#173025">b = (4, 1)</text>
      <line x1="339" y1="46" x2="339" y2="88" stroke="#1d4575" stroke-width="2"/>
      <circle cx="339" cy="46" r="5" fill="#1d4575"/><text x="339" y="34" font-size="12" font-weight="700" text-anchor="middle" fill="#1d4575">p₁ = (3, 2) · t = 2/3 (hit)</text>
      <line x1="418" y1="88" x2="460" y2="88" stroke="#8a2c17" stroke-width="2.5"/>
      <circle cx="460" cy="88" r="5" fill="#8a2c17"/><text x="536" y="72" font-size="12" font-weight="700" text-anchor="middle" fill="#8a2c17">p₂ = (5, 1) · raw t &gt; 1</text>
      <text x="536" y="108" font-size="11.5" text-anchor="middle" fill="#5c6f64">clamped to b (t = 1) → dist = r</text>
      <text x="340" y="156" font-size="12" text-anchor="middle" fill="#364a40">Radius r = 1 forms rounded caps past a and b. Clamping t to [0, 1] snaps past-end points onto the nearest endpoint.</text>
    </svg>`,

    "two-bounce-ray": `<svg viewBox="0 0 680 178" role="img" aria-label="Primary camera ray hits wet paving in Bay A and reflects into Bay B to hit the illuminated sign" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <defs>
        <marker id="arr-p" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L8 5L0 9Z" fill="#1e5b45"/></marker>
        <marker id="arr-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L8 5L0 9Z" fill="#2c6b8e"/></marker>
      </defs>
      <rect x="220" y="106" width="180" height="54" rx="6" fill="#e4f3e7" stroke="#7aa384" stroke-dasharray="5 4"/>
      <text x="310" y="150" font-size="11.5" font-weight="600" text-anchor="middle" fill="#164b25">Bay A bounding box (puddle)</text>
      <rect x="448" y="16" width="196" height="66" rx="6" fill="#e8f0fb" stroke="#85a8d4" stroke-dasharray="5 4"/>
      <text x="546" y="34" font-size="11.5" font-weight="600" text-anchor="middle" fill="#1d4575">Bay B bounding box (overhead)</text>
      <rect x="478" y="42" width="136" height="28" rx="4" fill="#1d4575"/><text x="546" y="61" font-size="12" font-weight="700" text-anchor="middle" fill="#ffffff">Illuminated Sign</text>
      <rect x="24" y="46" width="90" height="36" rx="6" fill="#edf3ec" stroke="#b6cab7"/><text x="69" y="69" font-size="13" font-weight="700" text-anchor="middle" fill="#173025">Camera</text>
      <line x1="114" y1="68" x2="298" y2="124" stroke="#1e5b45" stroke-width="2.5" marker-end="url(#arr-p)"/>
      <circle cx="306" cy="126" r="5" fill="#1e5b45"/><text x="306" y="118" font-size="11.5" font-weight="700" text-anchor="middle" fill="#1e5b45">Wet paving hit</text>
      <line x1="312" y1="122" x2="472" y2="60" stroke="#2c6b8e" stroke-width="2.5" stroke-dasharray="6 3" marker-end="url(#arr-r)"/>
      <text x="190" y="112" font-size="12" font-weight="700" fill="#1e5b45">Primary ray</text>
      <text x="394" y="76" font-size="12" font-weight="700" fill="#2c6b8e">Reflected ray</text>
    </svg>`,

    "five-point-stencil": `<svg viewBox="0 0 660 216" role="img" aria-label="5 by 5 row-major pressure grid highlighting cell 12 and its four neighbors 7, 11, 13, and 17" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <g font-family="ui-monospace,Consolas,monospace" font-size="13" text-anchor="middle">
        ${Array.from({length: 25}, (_, i) => {
          const r = Math.floor(i / 5), c = i % 5, x = 24 + c * 54, y = 14 + r * 38;
          const isC = i === 12, isN = i === 7 || i === 11 || i === 13 || i === 17;
          const fill = isC ? "#1e5b45" : isN ? "#e8f0fb" : "#f7faf6";
          const stroke = isC ? "#154534" : isN ? "#6a95cb" : "#d0dcd0";
          const txt = isC ? "#ffffff" : isN ? "#1d4575" : "#6c7f74";
          return `<rect x="${x}" y="${y}" width="50" height="34" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${isC || isN ? 2 : 1}"/><text x="${x + 25}" y="${y + 22}" fill="${txt}" font-weight="${isC || isN ? 700 : 500}">${i}</text>`;
        }).join("")}
      </g>
      <g font-size="13" fill="#173025">
        <text x="328" y="38" font-weight="700">5-point stencil (grid width = 5)</text>
        <text x="328" y="68">Center cell: <tspan font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1e5b45">i = 12</tspan></text>
        <text x="328" y="96">North: <tspan font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1d4575">i − 5 = 7</tspan></text>
        <text x="328" y="122">West:  <tspan font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1d4575">i − 1 = 11</tspan></text>
        <text x="328" y="148">East:  <tspan font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1d4575">i + 1 = 13</tspan></text>
        <text x="328" y="174">South: <tspan font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1d4575">i + 5 = 17</tspan></text>
        <text x="328" y="202" font-size="12" fill="#5c6f64">new[12] = (old[7] + old[11] + old[13] + old[17] + rhs[12]) / 4</text>
      </g>
    </svg>`,

    "pipeline-overlap": `<svg viewBox="0 0 700 162" role="img" aria-label="Double-buffered 3-stage pipeline overlapping upload, GPU compute, and download across Slot A and Slot B" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <g font-size="12" font-weight="700" fill="#364a40">
        <text x="14" y="38">Upload (H2D)</text>
        <text x="14" y="84">GPU Compute</text>
        <text x="14" y="130">Download (D2H)</text>
      </g>
      <g stroke="#dce6d9" stroke-width="1">
        <line x1="120" y1="54" x2="684" y2="54"/><line x1="120" y1="100" x2="684" y2="100"/>
      </g>
      <g font-size="12" font-weight="700" text-anchor="middle">
        <rect x="126" y="18" width="76" height="28" rx="5" fill="#e4f3e7" stroke="#5b966b"/><text x="164" y="37" fill="#164b25">Chunk 0 · A</text>
        <rect x="204" y="64" width="160" height="28" rx="5" fill="#1e5b45"/><text x="284" y="83" fill="#ffffff">Chunk 0 · Slot A</text>
        <rect x="366" y="110" width="54" height="28" rx="5" fill="#e4f3e7" stroke="#5b966b"/><text x="393" y="129" fill="#164b25">0 · A</text>
        <rect x="204" y="18" width="76" height="28" rx="5" fill="#e8f0fb" stroke="#6a95cb"/><text x="242" y="37" fill="#1d4575">Chunk 1 · B</text>
        <rect x="366" y="64" width="160" height="28" rx="5" fill="#2c6b8e"/><text x="446" y="83" fill="#ffffff">Chunk 1 · Slot B</text>
        <rect x="528" y="110" width="54" height="28" rx="5" fill="#e8f0fb" stroke="#6a95cb"/><text x="555" y="129" fill="#1d4575">1 · B</text>
        <rect x="424" y="18" width="76" height="28" rx="5" fill="#e4f3e7" stroke="#5b966b"/><text x="462" y="37" fill="#164b25">Chunk 2 · A</text>
        <rect x="528" y="64" width="144" height="28" rx="5" fill="#1e5b45"/><text x="600" y="83" fill="#ffffff">Chunk 2 · Slot A</text>
      </g>
      <line x1="422" y1="14" x2="422" y2="144" stroke="#8a2c17" stroke-dasharray="4 3" stroke-width="1.5"/>
      <text x="684" y="156" font-size="11.5" font-weight="600" text-anchor="end" fill="#8a2c17">Slot A free only after Chunk 0 finishes download</text>
    </svg>`,

    "bvh-prune": `<svg viewBox="0 0 680 156" role="img" aria-label="Ray hits a triangle at distance 7 inside the near box, pruning the far box starting at distance 9" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,sans-serif">
      <defs><marker id="arr-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L8 5L0 9Z" fill="#173025"/></marker></defs>
      <rect x="176" y="34" width="196" height="68" rx="6" fill="#e4f3e7" stroke="#1e5b45" stroke-width="2"/>
      <rect x="424" y="34" width="196" height="68" rx="6" fill="#f2f4f2" stroke="#9aa8a0" stroke-width="2" stroke-dasharray="6 4"/>
      <line x1="428" y1="38" x2="616" y2="98" stroke="#c0705e" stroke-width="1.8" opacity="0.65"/>
      <line x1="616" y1="38" x2="428" y2="98" stroke="#c0705e" stroke-width="1.8" opacity="0.65"/>
      <line x1="28" y1="68" x2="646" y2="68" stroke="#173025" stroke-width="2" marker-end="url(#arr-b)"/>
      <circle cx="28" cy="68" r="5" fill="#173025"/><text x="60" y="54" font-size="12" font-weight="700" text-anchor="middle" fill="#173025">Ray origin</text>
      <circle cx="176" cy="68" r="4.5" fill="#1e5b45"/><text x="176" y="24" font-size="12" font-weight="700" text-anchor="middle" fill="#1e5b45">entry = 3</text>
      <circle cx="326" cy="68" r="6" fill="#8a2c17"/><text x="326" y="24" font-size="12" font-weight="700" text-anchor="middle" fill="#8a2c17">triangle hit = 7</text>
      <circle cx="424" cy="68" r="4.5" fill="#77887e"/><text x="424" y="24" font-size="12" font-weight="700" text-anchor="middle" fill="#5c6f64">entry = 9</text>
      <text x="274" y="122" font-size="12.5" font-weight="700" text-anchor="middle" fill="#164b25">Near box (visited first → closest = 7)</text>
      <text x="522" y="122" font-size="12.5" font-weight="700" text-anchor="middle" fill="#8a2c17">Far box (entry 9 &gt; 7 → skipped!)</text>
    </svg>`
  };

  function gemmReadout(q, g, p) {
    if (p === null) {
      return `<b>C[${q}, ${g}]</b> = dot product of <b>Query ${q}</b> (row ${q} of A) × <b>Gallery ${g}</b> (col ${g} of B) across pixels <b>p0..p2</b>.`;
    }
    return `<b>A[${q}, ${p}] × B[${p}, ${g}]</b> = matching pixel <b>p${p}</b> of <b>Query ${q}</b> and <b>Gallery ${g}</b> — one term summed into <b>C[${q}, ${g}]</b>.`;
  }

  function renderGemmWidget() {
    const grid = (mat, title, scale, rows, cols, rowPre, colPre) => {
      const head = `<span></span>${Array.from({length: cols}, (_, c) => `<span class="gemm-ax">${colPre}${c}</span>`).join("")}`;
      const cells = Array.from({length: rows}, (_, r) =>
        `<span class="gemm-ax">${rowPre}${r}</span>` +
        Array.from({length: cols}, (_, c) =>
          `<button type="button" class="gemm-cell" data-gemm="${mat}" data-r="${r}" data-c="${c}" aria-label="${mat}[${r}, ${c}]"></button>`
        ).join("")
      ).join("");
      return `<div class="gemm-mat"><div class="gemm-mat-head"><strong>${title}</strong><small>${scale}</small></div><div class="gemm-grid" style="--cols:${cols}">${head}${cells}</div></div>`;
    };
    return `<figure class="gemm-figure" data-gemm-widget>
      <figcaption>Matrix multiplication: A &times; B = C</figcaption>
      <p>Click any cell in A, B, or C to see how rows, columns, and matching pixels line up.</p>
      <div class="gemm-stage">
        ${grid("A", "A · Queries", "360 × 64", 5, 3, "q", "p")}
        <span class="gemm-op" aria-hidden="true">&times;</span>
        ${grid("B", "B · Gallery", "64 × 1,437", 3, 6, "p", "g")}
        <span class="gemm-op" aria-hidden="true">=</span>
        ${grid("C", "C · Scores", "360 × 1,437", 5, 6, "q", "g")}
      </div>
      <p class="gemm-readout" aria-live="polite">${gemmReadout(1, 2, null)}</p>
    </figure>`;
  }

  function updateGemmWidget(fig, q, g, p) {
    fig.dataset.q = String(q);
    fig.dataset.g = String(g);
    for (const cell of fig.querySelectorAll(".gemm-cell")) {
      const m = cell.dataset.gemm, cr = Number(cell.dataset.r), cc = Number(cell.dataset.c);
      const isC = m === "C" && cr === q && cc === g;
      const isPair = p !== null && ((m === "A" && cr === q && cc === p) || (m === "B" && cr === p && cc === g));
      const picked = p === null ? isC : isPair;
      const linked = (!picked && m === "A" && cr === q) || (!picked && m === "B" && cc === g) || (p !== null && isC);
      const hint = m === "C" && cr === q && !isC;
      cell.classList.toggle("is-picked", picked);
      cell.classList.toggle("is-linked", linked);
      cell.classList.toggle("is-hint", hint);
      cell.setAttribute("aria-pressed", String(picked || isC));
    }
    const readout = fig.querySelector(".gemm-readout");
    if (readout) readout.innerHTML = gemmReadout(q, g, p);
  }

  const COSINE_PRESETS = [
    {label: "[2, 2] · 45°", x: 2, y: 2},
    {label: "[1, 0] · 0°", x: 1, y: 0},
    {label: "[0, 2] · 90°", x: 0, y: 2}
  ];

  function renderCosineWidget() {
    const btns = COSINE_PRESETS.map((p, i) =>
      `<button type="button" class="cosine-btn" data-cosine-preset="${i}" aria-pressed="${i === 0}">${escape(p.label)}</button>`
    ).join("");
    const grid = [1, 2, 3, 4].map(n => {
      const gx = 32 + n * 36, gy = 172 - n * 36;
      return `<line x1="${gx}" y1="20" x2="${gx}" y2="172" stroke="rgba(215,235,176,0.1)"/><line x1="32" y1="${gy}" x2="196" y2="${gy}" stroke="rgba(215,235,176,0.1)"/><text x="${gx}" y="186" font-size="10" text-anchor="middle" fill="#89aa9a">${n}</text><text x="22" y="${gy + 3}" font-size="10" text-anchor="end" fill="#89aa9a">${n}</text>`;
    }).join("");
    return `<figure class="cosine-figure" data-cosine-widget>
      <figcaption>Cosine similarity vs. raw dot product</figcaption>
      <div class="cosine-body">
        <svg class="cosine-svg" viewBox="0 0 216 196" role="img" aria-label="2D vector diagram comparing query [1, 0] against a candidate vector and its unit-length normalized direction">
          <defs>
            <marker id="cos-q" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L8 5L0 9Z" fill="#ffffff"/></marker>
            <marker id="cos-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L8 5L0 9Z" fill="#f3bc6c"/></marker>
          </defs>
          ${grid}
          <line x1="32" y1="172" x2="198" y2="172" stroke="#5a8070" stroke-width="1.5"/>
          <line x1="32" y1="172" x2="32" y2="18" stroke="#5a8070" stroke-width="1.5"/>
          <path d="M 68 172 A 36 36 0 0 0 32 136" fill="none" stroke="#7aa891" stroke-width="1.2" stroke-dasharray="4 3"/>
          <text x="58" y="132" font-size="9.5" fill="#9ec0ae">‖v‖ = 1</text>
          <path data-cos-arc fill="none" stroke="#d7ebb0" stroke-width="1.5"/>
          <line x1="32" y1="172" x2="68" y2="172" stroke="#ffffff" stroke-width="2.5" marker-end="url(#cos-q)"/>
          <text x="52" y="164" font-size="10.5" font-weight="700" fill="#ffffff">q</text>
          <line data-cos-vec x1="32" y1="172" x2="104" y2="100" stroke="#f3bc6c" stroke-width="2.5" marker-end="url(#cos-b)"/>
          <circle data-cos-unit cx="57.5" cy="146.5" r="4.5" fill="#d7ebb0" stroke="#10241d" stroke-width="1.5"/>
          <text data-cos-blabel x="110" y="96" font-size="10.5" font-weight="700" fill="#f3bc6c">b</text>
        </svg>
        <div class="cosine-panel">
          <div class="cosine-controls">
            <span class="cosine-label">Candidate vector <b>b</b> (vs. query <b>q = [1, 0]</b>)</span>
            <div class="cosine-presets" role="group" aria-label="Candidate vector">${btns}</div>
          </div>
          <label class="cosine-slider">
            <span>Brightness scale: <b data-cos-scale-val>1.0×</b></span>
            <input type="range" min="0.5" max="2" step="0.5" value="1" data-cos-scale>
          </label>
          <div class="cosine-math" aria-live="polite" data-cos-readout></div>
        </div>
      </div>
    </figure>`;
  }

  function updateCosineWidget(fig, presetIdx, scale) {
    const p = COSINE_PRESETS[presetIdx] || COSINE_PRESETS[0];
    const bx = p.x * scale, by = p.y * scale;
    const norm = Math.hypot(bx, by);
    const ux = bx / norm, uy = by / norm;
    const dot = 1 * bx + 0 * by;
    const cos = dot / norm;
    const deg = Math.round(Math.acos(Math.min(1, Math.max(-1, cos))) * 180 / Math.PI);
    const ox = 32, oy = 172, s = 36;
    const vx = ox + bx * s, vy = oy - by * s;
    const vec = fig.querySelector("[data-cos-vec]");
    if (vec) { vec.setAttribute("x2", vx.toFixed(1)); vec.setAttribute("y2", vy.toFixed(1)); }
    const unit = fig.querySelector("[data-cos-unit]");
    if (unit) { unit.setAttribute("cx", (ox + ux * s).toFixed(1)); unit.setAttribute("cy", (oy - uy * s).toFixed(1)); }
    const lbl = fig.querySelector("[data-cos-blabel]");
    if (lbl) {
      lbl.setAttribute("x", Math.min(182, vx + 8).toFixed(1));
      lbl.setAttribute("y", Math.max(24, vy - 6).toFixed(1));
      lbl.textContent = `b [${bx % 1 ? bx.toFixed(1) : bx}, ${by % 1 ? by.toFixed(1) : by}]`;
    }
    const arc = fig.querySelector("[data-cos-arc]");
    if (arc) {
      const r = 20;
      arc.setAttribute("d", deg > 0 ? `M ${(ox + r).toFixed(1)} ${oy} A ${r} ${r} 0 0 0 ${(ox + ux * r).toFixed(1)} ${(oy - uy * r).toFixed(1)}` : "");
    }
    const scaleOut = fig.querySelector("[data-cos-scale-val]");
    if (scaleOut) scaleOut.textContent = `${scale.toFixed(1)}×`;
    fig.querySelectorAll("[data-cosine-preset]").forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === presetIdx)));
    const fmt = n => Number.isInteger(n) ? String(n) : n.toFixed(1);
    const readout = fig.querySelector("[data-cos-readout]");
    if (readout) {
      readout.innerHTML =
        `<div class="cosine-row"><span>Raw dot <code>q · b</code></span><b>1×${fmt(bx)} + 0×${fmt(by)} = ${dot.toFixed(2)}</b></div>` +
        `<div class="cosine-row"><span>Length <code>‖b‖</code></span><b>√(${fmt(bx)}² + ${fmt(by)}²) = ${norm.toFixed(2)}</b></div>` +
        `<div class="cosine-row is-accent"><span>Cosine <code>(q·b) / (‖q‖·‖b‖)</code></span><b>${dot.toFixed(2)} / ${norm.toFixed(2)} = ${cos.toFixed(3)} (${deg}°)</b></div>`;
    }
  }

  function edgeTileReadout(tx, ty) {
    if (tx === 1) {
      return `<b>Thread (tx=${tx}, ty=${ty})</b>: output <b>C[${ty}, 1]</b> is off-edge, so it cannot write C — <b>but it still must not return early</b>. It loads in-bounds <b>A[${ty}, 1]</b> (needed by neighbor <code>(0, ${ty})</code>!), pads off-edge <b>B[${ty}, 1]</b> with <code>0</code>, hits <code>__syncthreads()</code>, and skips only the final store to C.`;
    }
    return `<b>Thread (tx=${tx}, ty=${ty})</b>: loads in-bounds <b>A[${ty}, 0]</b> and <b>B[${ty}, 0]</b>, hits <code>__syncthreads()</code>, uses <b>A[${ty}, 1]</b> (loaded by off-edge neighbor <code>(1, ${ty})</code>!) to finish its dot product, and stores <b>C[${ty}, 0]</b>.`;
  }

  function renderEdgeTileWidget() {
    const threadBtns = [0, 1].flatMap(ty => [0, 1].map(tx =>
      `<button type="button" class="gemm-cell edge-tbtn" data-et-tx="${tx}" data-et-ty="${ty}" aria-label="Select thread (${tx}, ${ty})">(${tx},${ty})</button>`
    )).join("");
    const mat = (id, title, rows, cols, validCols) => {
      const cells = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const oob = c >= validCols;
        cells.push(`<span class="edge-cell${oob ? " is-oob" : ""}" data-et-m="${id}" data-r="${r}" data-c="${c}">${oob ? "×" : `${id}[${r},${c}]`}</span>`);
      }
      return `<div class="gemm-mat"><div class="gemm-mat-head"><strong>${title}</strong></div><div class="edge-grid">${cells.join("")}</div></div>`;
    };
    return `<figure class="gemm-figure edge-figure" data-edge-tile-widget>
      <figcaption>Edge tile: 2×2 thread block on A (2×2) × B (2×1) = C (2×1)</figcaption>
      <p>Click a thread in the 2×2 block to see what it loads from A and B (dashed <code>×</code> = outside the matrix) and whether it writes to C.</p>
      <div class="edge-stage">
        <div class="gemm-mat"><div class="gemm-mat-head"><strong>Block threads</strong></div><div class="edge-grid edge-threads">${threadBtns}</div></div>
        <span class="gemm-op" aria-hidden="true">→</span>
        ${mat("A", "A (2×2)", 2, 2, 2)}
        <span class="gemm-op" aria-hidden="true">×</span>
        ${mat("B", "B (2×1)", 2, 2, 1)}
        <span class="gemm-op" aria-hidden="true">=</span>
        ${mat("C", "C (2×1)", 2, 2, 1)}
      </div>
      <p class="gemm-readout" aria-live="polite">${edgeTileReadout(1, 0)}</p>
    </figure>`;
  }

  function updateEdgeTileWidget(fig, tx, ty) {
    for (const btn of fig.querySelectorAll("[data-et-tx]")) {
      const on = Number(btn.dataset.etTx) === tx && Number(btn.dataset.etTy) === ty;
      btn.classList.toggle("is-picked", on);
      btn.setAttribute("aria-pressed", String(on));
    }
    for (const cell of fig.querySelectorAll("[data-et-m]")) {
      const m = cell.dataset.etM, r = Number(cell.dataset.r), c = Number(cell.dataset.c);
      const mine = r === ty && c === tx;
      const neededByMe = tx === 0 && m === "A" && r === ty && c === 1;
      cell.classList.toggle("is-mine", mine);
      cell.classList.toggle("is-neighbor-load", neededByMe);
    }
    const out = fig.querySelector(".gemm-readout");
    if (out) out.innerHTML = edgeTileReadout(tx, ty);
  }

  const REG_REUSE_STEPS = [
    {
      label: "Start",
      k: -1,
      aReg: "—",
      acc0: "0",
      acc1: "0",
      loadsA: 0,
      naiveA: 0,
      text: "Before the loop starts, one thread allocates two private register accumulators (<b>acc0 = 0</b>, <b>acc1 = 0</b>) for two columns in the same row of <b>C</b>."
    },
    {
      label: "Step 1 · k = 0",
      k: 0,
      aReg: "2",
      acc0: "0 + 2×3 = 6",
      acc1: "0 + 2×7 = 14",
      loadsA: 1,
      naiveA: 2,
      text: "<b>k = 0</b>: The thread loads <b>A[0] = 2</b> into <code>aReg</code> <b>once</b>, then reuses it for both B columns: <code>acc0 += 2×3</code> (6) and <code>acc1 += 2×7</code> (14). Loads from A: <b>1</b> (vs. <b>2</b> with one output per thread)."
    },
    {
      label: "Step 2 · k = 1",
      k: 1,
      aReg: "4",
      acc0: "6 + 4×5 = 26",
      acc1: "14 + 4×1 = 18",
      loadsA: 2,
      naiveA: 4,
      text: "<b>k = 1</b>: The thread loads <b>A[1] = 4</b> <b>once</b>, adds <code>4×5 = 20</code> and <code>4×1 = 4</code>, finishing with <b>C = [26, 18]</b>. Total loads from A: <b>2</b> (half of the <b>4</b> loads two separate threads would do)."
    }
  ];

  function renderRegisterReuseWidget() {
    const stepBtns = REG_REUSE_STEPS.map((s, i) =>
      `<button type="button" class="cosine-btn" data-rr-step="${i}" aria-pressed="${i === 1}">${escape(s.label)}</button>`
    ).join("");
    return `<figure class="gemm-figure reg-figure" data-reg-reuse-widget>
      <figcaption>One thread, two outputs: reusing each A load in registers</figcaption>
      <p>Step through <code>k = 0</code> and <code>k = 1</code> to watch a single thread load each entry of row <code>A</code> once and feed two running sums.</p>
      <div class="cosine-presets reg-controls" role="group" aria-label="Loop step">${stepBtns}</div>
      <div class="edge-stage reg-stage">
        <div class="gemm-mat">
          <div class="gemm-mat-head"><strong>Row of A</strong><small>1×2</small></div>
          <div class="reg-row-grid">
            <span class="edge-cell" data-rr-a="0">2</span>
            <span class="edge-cell" data-rr-a="1">4</span>
          </div>
        </div>
        <span class="gemm-op" aria-hidden="true">×</span>
        <div class="gemm-mat">
          <div class="gemm-mat-head"><strong>Two cols of B</strong><small>2×2</small></div>
          <div class="edge-grid">
            <span class="edge-cell" data-rr-b="0">3</span>
            <span class="edge-cell" data-rr-b="0">7</span>
            <span class="edge-cell" data-rr-b="1">5</span>
            <span class="edge-cell" data-rr-b="1">1</span>
          </div>
        </div>
        <span class="gemm-op" aria-hidden="true">→</span>
        <div class="gemm-mat">
          <div class="gemm-mat-head"><strong>Thread registers</strong><small>1 thread</small></div>
          <div class="reg-stack">
            <div class="reg-slot" data-rr-slot="a"><span>aReg</span><b data-rr-val="a">2</b></div>
            <div class="reg-slot" data-rr-slot="c0"><span>acc0</span><b data-rr-val="c0">0 + 2×3 = 6</b></div>
            <div class="reg-slot" data-rr-slot="c1"><span>acc1</span><b data-rr-val="c1">0 + 2×7 = 14</b></div>
          </div>
        </div>
      </div>
      <p class="gemm-readout" aria-live="polite">${REG_REUSE_STEPS[1].text}</p>
    </figure>`;
  }

  function updateRegisterReuseWidget(fig, idx) {
    const s = REG_REUSE_STEPS[idx] || REG_REUSE_STEPS[1];
    for (const btn of fig.querySelectorAll("[data-rr-step]")) {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.rrStep) === idx));
    }
    for (const cell of fig.querySelectorAll("[data-rr-a]")) {
      cell.classList.toggle("is-mine", Number(cell.dataset.rrA) === s.k);
    }
    for (const cell of fig.querySelectorAll("[data-rr-b]")) {
      cell.classList.toggle("is-neighbor-load", Number(cell.dataset.rrB) === s.k);
    }
    const setVal = (key, val) => { const el = fig.querySelector(`[data-rr-val="${key}"]`); if (el) el.textContent = val; };
    setVal("a", s.aReg);
    setVal("c0", s.acc0);
    setVal("c1", s.acc1);
    const aSlot = fig.querySelector('[data-rr-slot="a"]');
    if (aSlot) aSlot.classList.toggle("is-active", s.k >= 0);
    const out = fig.querySelector(".gemm-readout");
    if (out) out.innerHTML = s.text;
  }

  // Interactive CSR explorer for Week 3 Day 1 (3x3 clickable matrix -> packed values, columns, offsets)
  const CSR_DEFAULT_MATRIX = [[0, 4, 0], [0, 0, 0], [2, 0, 3]];
  const CSR_TOGGLE_VALS = [[5, 4, 6], [7, 5, 8], [2, 9, 3]];
  const CSR_X = [10, 20, 30];

  function renderCsrWidget() {
    return `<figure class="gemm-figure csr-figure" data-csr-widget>
      <figcaption>Interactive CSR explorer · click a row to trace its slice, or click any cell to toggle a nonzero</figcaption>
      <div class="csr-controls">
        <div class="cosine-presets" role="group" aria-label="Select matrix row">
          <button type="button" class="cosine-btn" data-csr-row="0" aria-pressed="false">Row 0</button>
          <button type="button" class="cosine-btn" data-csr-row="1" aria-pressed="false">Row 1</button>
          <button type="button" class="cosine-btn" data-csr-row="2" aria-pressed="true">Row 2</button>
        </div>
        <button type="button" class="sub csr-reset-btn" data-csr-reset>Reset 3×3</button>
      </div>
      <div class="csr-board" data-csr-board></div>
      <div class="gemm-readout csr-readout" data-csr-readout></div>
    </figure>`;
  }

  function updateCsrWidget(fig, matrix, activeRow) {
    const values = [], columns = [], offsets = [0];
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c] !== 0) {
          values.push(matrix[r][c]);
          columns.push(c);
        }
      }
      offsets.push(values.length);
    }
    const start = offsets[activeRow];
    const end = offsets[activeRow + 1];

    for (const btn of fig.querySelectorAll("[data-csr-row]")) {
      const r = Number(btn.dataset.csrRow);
      const empty = offsets[r] === offsets[r + 1];
      btn.textContent = empty ? `Row ${r} (empty)` : `Row ${r}`;
      btn.setAttribute("aria-pressed", String(r === activeRow));
    }

    const matRows = matrix.map((row, r) => `<tr>
      <th scope="row" class="${r === activeRow ? "is-active-row" : ""}">Row ${r}</th>
      ${row.map((v, c) => `<td class="${r === activeRow ? "is-active-row" : ""}"><button type="button" class="csr-cell ${v !== 0 ? "is-nz" : "is-zero"} ${r === activeRow && v !== 0 ? "is-hit" : ""}" data-csr-cell data-r="${r}" data-c="${c}" title="Click to toggle cell (${r}, ${c})">${v}</button></td>`).join("")}
    </tr>`).join("");

    const valCells = values.length
      ? values.map((v, i) => `<span class="csr-slot ${i >= start && i < end ? "is-hit" : ""}"><em>${i}</em><b>${v}</b></span>`).join("")
      : `<span class="small dim">(all zeros — no entries stored)</span>`;
    const colCells = columns.length
      ? columns.map((c, i) => `<span class="csr-slot ${i >= start && i < end ? "is-hit" : ""}"><em>${i}</em><b>${c}</b></span>`).join("")
      : `<span class="small dim">(empty)</span>`;
    const offCells = offsets.map((o, i) => {
      const isStart = i === activeRow;
      const isEnd = i === activeRow + 1;
      const tag = isStart && isEnd ? "start/end" : isStart ? "start" : isEnd ? "end" : (i === matrix.length ? "total" : `r${i}`);
      return `<span class="csr-slot ${isStart || isEnd ? "is-off-hit" : ""}"><em>${tag}</em><b>${o}</b></span>`;
    }).join("");

    const board = fig.querySelector("[data-csr-board]");
    if (board) {
      board.innerHTML = `<div class="csr-matrix-pane">
        <div class="csr-pane-title">Original 3×3 matrix <span class="small dim">(click any cell)</span></div>
        <table class="csr-mat-table">
          <thead><tr><th></th><th>Col 0</th><th>Col 1</th><th>Col 2</th></tr></thead>
          <tbody>${matRows}</tbody>
        </table>
      </div>
      <div class="csr-arrays-pane">
        <div class="csr-pane-title">Packed CSR arrays <span class="small dim">(zeros stripped)</span></div>
        <div class="csr-arr-row"><span class="csr-arr-name"><code>offsets</code></span><div class="csr-arr-slots">${offCells}</div></div>
        <div class="csr-arr-row"><span class="csr-arr-name"><code>values</code></span><div class="csr-arr-slots">${valCells}</div></div>
        <div class="csr-arr-row"><span class="csr-arr-name"><code>columns</code></span><div class="csr-arr-slots">${colCells}</div></div>
      </div>`;
    }

    const readout = fig.querySelector("[data-csr-readout]");
    if (readout) {
      if (start === end) {
        readout.innerHTML = `<div><strong>Row ${activeRow} slice:</strong> <code>for (int i = ${start}; i &lt; ${end}; ++i)</code> → <strong>0 iterations</strong> (start equals end, so Row ${activeRow} owns no slots in <code>values</code>/<code>columns</code>).</div>
          <div><strong>Product with <code>x = [${CSR_X.join(", ")}]</code>:</strong> <code>y[${activeRow}] = 0</code>. Try clicking a <code>0</code> in Row ${activeRow} to watch <code>offsets</code> shift live!</div>`;
      } else {
        const terms = [];
        let sum = 0;
        for (let i = start; i < end; i++) {
          const v = values[i], c = columns[i], xv = CSR_X[c];
          sum += v * xv;
          terms.push(`${v} × x[${c}] (${v}×${xv})`);
        }
        const indices = Array.from({length: end - start}, (_, k) => start + k).join(", ");
        readout.innerHTML = `<div><strong>Row ${activeRow} slice:</strong> <code>for (int i = ${start}; i &lt; ${end}; ++i)</code> → reads packed position${end - start === 1 ? "" : "s"} <code>${indices}</code> in <code>values</code> &amp; <code>columns</code>.</div>
          <div><strong>Product with <code>x = [${CSR_X.join(", ")}]</code>:</strong> ${terms.join(" + ")} = <strong>${sum}</strong>.</div>`;
      }
    }
  }

  function renderDiagram(spec) {
    if (!spec) return "";
    if (spec.widget === "gemm-shapes") return renderGemmWidget();
    if (spec.widget === "edge-tile") return renderEdgeTileWidget();
    if (spec.widget === "register-reuse") return renderRegisterReuseWidget();
    if (spec.widget === "csr-explorer") return renderCsrWidget();
    const cap = spec.caption ? `<div class="diagram-caption">${inline(spec.caption)}</div>` : "";
    const note = spec.note ? `<p class="diagram-note">${inline(spec.note)}</p>` : "";
    if (spec.svg && SVG_DIAGRAMS[spec.svg]) {
      return `<figure class="lesson-diagram">${cap}<div class="svg-diagram-body">${SVG_DIAGRAMS[spec.svg]}</div>${note}</figure>`;
    }
    const body = Array.isArray(spec.lines) ? spec.lines.join("\n") : spec.lines;
    return `<figure class="lesson-diagram">${cap}<div class="diagram-scroll"><pre class="diagram-pre" tabindex="0"><code>${escape(body)}</code></pre></div>${note}</figure>`;
  }

  function renderVisuals(part) {
    return (part.table ? renderTable(part.table) : "") +
      (part.tables ? `<div class="lesson-table-pair">${part.tables.map(renderTable).join("")}</div>` : "") +
      (part.diagram ? renderDiagram(part.diagram) : "");
  }

  // Interactive 4-item, 3-workers-per-block simulator in Session 5.
  const traceLength = 4, traceWidth = 3, traceBlocks = Math.ceil(traceLength / traceWidth);
  const traceWorkers = traceBlocks * traceWidth;

  function workerFrame(started) {
    return Array.from({length: traceBlocks}, (_, block) => {
      const lanes = Array.from({length: traceWidth}, (_, lane) => {
        const index = block * traceWidth + lane, visited = index < started;
        const state = visited ? (index < traceLength ? "wrote" : "skipped") : "waiting";
        return `<li class="${state}"><span>Lane ${lane}</span><strong>${visited ? `Index ${index} · ${state}` : "Waiting"}</strong></li>`;
      }).join("");
      return `<div><b>Block ${block}</b><ul>${lanes}</ul></div>`;
    }).join("");
  }

  function workerStatus(started) {
    const writes = Math.min(started, traceLength);
    const index = started - 1;
    const event = !started ? "Click Next worker to step through the launch one thread at a time." : index < traceLength
      ? `Global index ${index} passes (${index} &lt; ${traceLength}), so this worker writes to array slot ${index}.`
      : `Global index ${index} fails (${index} &lt; ${traceLength} is false), so this worker skips writing.`;
    return `<p class="trace-counts">Started: <b>${started}</b> · Wrote: <b>${writes}</b> · Skipped: <b>${started - writes}</b></p><p>${event}</p>`;
  }

  function workerTrace() {
    return `<figure class="worker-trace"><figcaption>Interactive trace: 4 array slots, 3 workers per block</figcaption><p>Click <strong>Next worker</strong> to step through both blocks. Watch what happens when Block 1 starts at lane 0, and then at lane 1.</p><div class="trace-blocks" id="worker-frame">${workerFrame(0)}</div><div id="worker-status" role="status" aria-atomic="true">${workerStatus(0)}</div><div class="trace-controls"><button type="button" id="worker-next">Next worker</button><button type="button" class="sub" id="worker-reset" disabled>Reset</button></div></figure>`;
  }

  const flattenList = items => (items || []).flatMap(item =>
    typeof item === "string" ? [item] : [item.text || "", ...(item.items || [])]
  );

  const renderSublist = (items, cls = "step-sublist") => items?.length
    ? `<ol class="${cls}">${items.map(item =>
        typeof item === "string"
          ? `<li>${inline(item)}</li>`
          : `<li>${inline(item.text)}<ul class="step-sublist-nested">${(item.items || []).map(sub => `<li>${inline(sub)}</li>`).join("")}</ul></li>`
      ).join("")}</ol>`
    : "";

  function instructionLead(part, day = null) {
    const existing = [part.command || "", ...(part.actions || []).map(a => a.command || "")].join("\n");
    const autoOpen = day ? fileOpenSnippets(day, [...(part.body || []), ...flattenList(part.list), ...flattenList(part.afterList)], existing) : "";
    return paragraphs(part.body) +
      renderSublist(part.list) +
      renderVisuals(part) +
      (part.code ? snippet(part.code, part.language || "Code", true) : "") +
      (part.visual === "worker-trace" ? workerTrace() + (day ? predictions(day, "trace") : "") : "") +
      autoOpen +
      (part.command ? snippet(part.command, part.commandLabel || "PowerShell command", true) : "") +
      renderSublist(part.afterList);
  }

  function instructionTail(part) {
    return (part.expected ? (part.expected.includes("\n")
        ? snippet(part.expected, "Expected output", false, true)
        : `<div class="expected-note"><strong>What to look for</strong><p>${inline(part.expected)}</p></div>`) : "") +
      (part.hint ? `<details class="lesson-reveal"><summary>Hint for this step</summary>${Array.isArray(part.hint) ? renderSublist(part.hint, "hint-list") : `<p>${inline(part.hint)}</p>`}</details>` : "") +
      (part.worked ? `<details class="lesson-reveal"><summary>${inline(part.worked.title)}</summary>${paragraphs(part.worked.body)}${part.worked.code ? snippet(part.worked.code, part.worked.language || "C++", true) : ""}</details>` : "");
  }

  function instruction(part, day = null) {
    return instructionLead(part, day) + instructionTail(part);
  }

  function collectCode(parts, field) {
    return parts.flatMap(part => [part[field], ...(part.actions || []).map(action => action[field])]).filter(Boolean);
  }

  function rehearsal(task) {
    if (!task) return "";
    return `<div class="primer-rehearsal"><h3>Try predicting it first</h3><p>${inline(task.prompt)}</p>
      <details><summary>Hint</summary><p>${inline(task.hint)}</p></details>
      <details><summary>Show worked answer</summary><p>${inline(task.answer)}</p></details></div>`;
  }

  function inkExample(task) {
    const pixels = Array.from(task.digit, symbol => parseInt(symbol, 17));
    const image = Array.from({length: 8}, (_, row) => {
      const cells = pixels.slice(row * 8, row * 8 + 8).map(value => `<i style="opacity:${value / 16}"></i>`).join("");
      return `<div class="${row === 2 ? "ink-selected-row" : ""}">${cells}</div>`;
    }).join("");
    const row = pixels.slice(16, 24), dark = row.filter(value => value >= task.testCutoff);
    return `<figure class="ink-worked-row"><div class="ink-miniature" aria-hidden="true">${image}</div>
      <figcaption><strong>Example: counting dark pixels in Row 2 of a real handwritten 0</strong>
      <p>The orange box highlights row 2 (counting from 0). Its 8 pixel values are <code>[${row.join(", ")}]</code>. With a cutoff of ${task.testCutoff}, the values ${dark.slice(0, -1).join(", ")} and ${dark.at(-1)} are &ge; ${task.testCutoff}, so there are <strong>${dark.length}</strong> dark pixels. Your function stores <strong>${dark.length}</strong> in <code>counts.at(2)</code>.</p></figcaption></figure>`;
  }

  function inkWorksheet(task) {
    const rows = task.testRows.map((pixels, row) => {
      const start = row * pixels.length;
      return `<tr><th scope="row">Row ${row}<small>Flat indices ${start}–${start + pixels.length - 1}</small></th>
        <td><code>[${pixels.join(", ")}]</code></td>
        <td><label for="ink-guess-${row}"><code>counts.at(${row})</code></label>
        <input id="ink-guess-${row}" name="row${row}" type="number" min="0" max="${pixels.length}" step="1" inputmode="numeric" autocomplete="off"></td></tr>`;
    }).join("");
    return `<h3>Step A · Work out the test output by hand</h3>
      <p>Here is a tiny 2-row &times; 4-column test image. For each row, count how many numbers are <strong>${task.testCutoff} or higher</strong>. Enter the two row counts below so you know exactly what your C++ function should output.</p>
      <details class="ink-row-guide"><summary>Show how to count these two rows</summary><p>Row 0 is <code>[0, 8, 7, 12]</code>. Skip 0, count 8, skip 7, count 12 &rarr; <strong>2</strong> dark pixels, stored in <code>counts.at(0)</code>.</p><p>Row 1 is <code>[11, 2, 0, 3]</code>. Count 11, skip 2, 0, and 3 &rarr; <strong>1</strong> dark pixel, stored in <code>counts.at(1)</code>.</p></details>
      <form id="ink-guesses" novalidate><table class="ink-rows"><thead><tr><th scope="col">Row</th><th scope="col">Pixel values</th><th scope="col">Dark count (&ge; ${task.testCutoff})</th></tr></thead><tbody>${rows}</tbody></table>
      <button type="submit">Check my counts</button><p id="ink-guess-status" role="status" aria-live="polite"></p></form>`;
  }

  function bindInkWorksheet(root, task) {
    const form = root.querySelector("#ink-guesses"), status = root.querySelector("#ink-guess-status");
    form.oninput = () => { status.textContent = ""; };
    form.onsubmit = event => {
      event.preventDefault();
      for (const [row, pixels] of task.testRows.entries()) {
        const field = form.elements.namedItem("row" + row);
        const count = field.valueAsNumber;
        if (!Number.isInteger(count) || count < 0 || count > pixels.length) {
          status.textContent = `For Row ${row}, enter a whole number from 0 to ${pixels.length}.`;
          field.focus();
          return;
        }
        if (count !== pixels.filter(value => value >= task.testCutoff).length) {
          status.textContent = `Double-check Row ${row}: count every pixel that is ${task.testCutoff} or higher.`;
          field.focus();
          return;
        }
      }
      status.textContent = "Spot on! Row 0 has 2 dark pixels and Row 1 has 1. Now write the C++ loop below to compute this for any image size.";
    };
  }

  function checkpoint(task) {
    if (!task) return "";
    return `<section class="primer-checkpoint"><h2 id="ink-checkpoint" tabindex="-1">${inline(task.title)}</h2><p>${inline(task.introduction)}</p>
      ${inkExample(task)}${inkWorksheet(task)}
      ${task.actions.map(part => `<div class="sub-action"><h3>${inline(part.title)}</h3>${instruction(part)}</div>`).join("")}
      <details class="lesson-reveal"><summary>Bonus test: what if you used &gt; instead of &gt;=?</summary><p>Predict which test will fail if a pixel must be strictly above the cutoff instead of at-or-above it. Try changing <code>&gt;=</code> to <code>&gt;</code>, rerun, then change it back and save your results.</p>${CoursePrediction.group('0/4', 'ink.cutoff', '', true)}</details>
      <details class="lesson-reveal"><summary>Compare with a working solution</summary>${snippet(task.solution, "C++ · inside row_profile")}<p>${inline(task.explain)}</p></details>
      <details class="lesson-reveal"><summary>How this maps to GPU threads</summary><p>Instead of one outer loop running row 0 and then row 1, imagine assigning one GPU <strong>thread</strong> to each row. Thread 0 scans the 4 pixels in row 0 and writes its count to <code>counts[0]</code>. Thread 1 scans row 1 and writes to <code>counts[1]</code> at the exact same time.</p><p>What if the GPU launches a 3rd thread (row 2) when the image only has 2 rows? Check below.</p>${CoursePrediction.group('0/4', 'ink.gpu', '', true)}</details>
      <p class="small"><a href="#day/0/1">Review counting</a> · <a href="#day/0/2">Review flat indices</a> · <a href="#day/0/3">Review buffer bounds</a> · <a href="labs/compute/data/SOURCES.html">Digit data source</a></p></section>`;
  }

  function frames(ms) {
    const count = 100 / ms;
    return `<div class="figure-readout"><strong>${1000 / ms}</strong> frames per second</div>
      <div class="frame-strip" aria-hidden="true">${'<i></i>'.repeat(count)}</div>
      <div class="frame-axis" aria-hidden="true"><span>0 ms</span><span>100 ms</span></div>
      <p>${count} frames fit in a 100 ms window when each frame takes ${ms} ms.</p>`;
  }

  const seven = "001agg10009gdg1000005b000003cc50007gga40003bd000000b5000000f0000";
  const rowValues = row => Array.from(seven.slice(row * 8, row * 8 + 8), ch => parseInt(ch, 17));
  function digitReadout(row) {
    return `Row ${row} · flat indices ${8 * row}–${8 * row + 7}<br><b>${rowValues(row).join("  ")}</b>`;
  }

  function visual(d) {
    if (d.id === "0/0") return `<figure class="frame-figure"><figcaption>Interactive: frame time vs. FPS</figcaption>
      <div class="frame-switch" role="group" aria-label="Choose a frame time">${[10, 50].map(ms => `<button type="button" data-frame="${ms}" aria-pressed="${ms === 10}">${ms} ms</button>`).join("")}</div>
      <div id="frame-result" aria-live="polite">${frames(10)}</div></figure>`;
    if (d.id === "0/2") return `<figure class="memory-figure"><figcaption>How a 2D matrix sits in 1D memory</figcaption><div class="memory-block" aria-label="Two rows of three values"><div><small>Row 0</small><b>1</b><b>2</b><b>3</b></div><div><small>Row 1</small><b>4</b><b>5</b><b>6</b></div></div><div class="memory-flat">${[1, 2, 3, 4, 5, 6].map((n, i) => `<div><b>${n}</b><small>${i}</small></div>`).join("")}</div><p>Row 0 comes first, then Row 1 right after it. The small numbers underneath are the flat 0-based array indices.</p></figure>`;
    if (d.id === "2/0") return `<figure class="digit-figure"><figcaption>Inspect a real handwritten 7 (8 &times; 8)</figcaption><p>Click any row to see its 8 ink intensities (0–16) and flat array positions.</p><div class="digit-patch">${Array.from({length: 8}, (_, row) => `<button type="button" aria-label="Inspect row ${row}" aria-pressed="${row === 3}" data-digitrow="${row}">${rowValues(row).map(ink => `<i style="opacity:${ink / 16}"></i>`).join("")}</button>`).join("")}</div><p id="digit-row" aria-live="polite">${digitReadout(3)}</p><small>Query 325 (crossed 7) · <a href="labs/compute/data/SOURCES.html">UCI handwritten digits dataset</a></small></figure>`;
    const svgVisual = {
      "1/4": {svg: "transpose-stride", caption: "How row stride changes when transposing a 2 × 4 matrix to 4 × 2"},
      "2/3": {svg: "roofline-chart", caption: "The Roofline model: memory-bandwidth ceiling vs. compute ceiling"},
      "4/1": {svg: "capsule-clamp", caption: "Point-to-capsule distance: clamping projection parameter t to [0, 1]"},
      "7/0": {svg: "roofline-chart", caption: "Reading a Roofline chart: bandwidth ceiling, compute peak, and ridge point"},
      "7/3": {svg: "pipeline-overlap", caption: "Double-buffered 3-stage pipeline overlapping Upload, GPU Compute, and Download"}
    }[d.id];
    if (svgVisual) return renderDiagram(svgVisual);
    const preview = {
      "1/2": ["labs/render/swarm-preview.jpg", "Preview of the Abyssal Swarm GPU renderer", "This is the worm-swarm scene (`labs/render/swarm.py`) you will time today — both in headless benchmark mode (no window) and in the live interactive viewer.", "#swarm"],
      "4/0": ["labs/render/swarm-preview.jpg", "A rendered worm swarm", "Each curved worm is made of short capsule segments. Today you'll measure how segment tests drive frame time.", "#swarm"],
      "5/0": ["labs/flow/ink-preview.jpg", "Preview of the Ink Tunnel fluid simulator", "This is Ink Tunnel (`labs/flow/flow.py`), where a 2D Jacobi pressure solver corrects fluid velocities before carrying colored dye forward.", "#flow"],
      "5/3": ["labs/flow/ink-preview.jpg", "Dye moving through the simulated flow", "Colored dye shows where the velocity field moves; the divergence metric tells you how well pressure projection fixed it.", "#flow"],
      "6/0": ["labs/knit/cloth-preview.png", "A simulated knit swatch", "Every pair of neighboring vertices shares a distance constraint that the solver works to restore.", "#knit"]
    }[d.id];
    if (!preview) return "";
    return `<figure class="scene-figure"><a href="${preview[3]}"><img src="${preview[0]}" alt="${preview[1]}"></a><figcaption>${inline(preview[2])}</figcaption></figure>`;
  }

  function turnsExample() {
    return `<p>Start with a smaller example: 3 workers (A, B, C) taking turns on a 7-slot array (indices 0–6). After C, wrap back to A:</p><table class="worker-turns"><caption>Round-robin assignment (3 workers, 7 slots)</caption><tbody><tr><th scope="row">Array index</th><td>0</td><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td></tr><tr><th scope="row">Worker</th><td>A</td><td>B</td><td>C</td><td>A</td><td>B</td><td>C</td><td>A</td></tr></tbody></table><p>Reading across for Worker A gives indices <strong>0, 3, and 6</strong> (jumping by 3 each time, which is the total number of workers).</p>`;
  }

  function optionalChallenge(d, copyCommand = false) {
    const challenge = window.LESSON_CHALLENGES?.[d.id];
    if (!challenge) return "";
    const answer = `<details><summary>Show worked answer</summary><p>${inline(challenge.check)}</p></details>`;
    return `<details class="transfer-challenge"><summary>Optional challenge · push it further</summary>
      ${d.id === "0/4" ? turnsExample() : ""}<p>${inline(challenge.prompt)}</p><details><summary>Hint</summary><p>${inline(challenge.hint)}</p></details>${answer}${predictions(d, "challenge", copyCommand ? "lesson" : "review")}
      ${challenge.command ? snippet(challenge.command, "Test your saved C++ in Course PowerShell", copyCommand) : ""}
      </details>`;
  }

  // Exact 0-based step placement for lesson-level hints, reference listings, and code-edit worked answers so nothing sits orphaned out of order at the bottom.
  const STEP_HELP = {
    "0/0": {hint: 1, solution: 1},
    "0/1": {hint: 1, solution: 1},
    "0/2": {hint: 1, solution: 1},
    "0/3": {hint: 1, solution: 1},
    "0/4": {hint: 0, solution: 0},
    "1/0": {hint: 1, code: {step: 2, kind: "preview", label: "2D kernel example to mirror (CUDA C++)"}},
    "1/1": {hint: 0, code: {step: 1, kind: "reference", label: "Worked sector-counting loop (C++)"}},
    "1/2": {hint: 2},
    "1/3": {hint: 3},
    "1/4": {hint: 2, code: {step: 0, kind: "preview", label: "Peek at the buggy loop in study_transpose.cpp (C++)"}},
    "2/0": {hint: 0, code: {step: 0, kind: "preview", label: "How this dot product looks in CUDA C++ (read-only preview)"}},
    "2/1": {hint: 1, code: {step: 1, kind: "reference", label: "Matrix-chain recurrence pseudocode"}},
    "2/2": {code: {step: 1, kind: "reference", label: "Worked tiled GEMM reference (CUDA C++)"}},
    "2/3": {},
    "2/4": {hint: 2},
    "3/0": {hint: 0},
    "3/1": {hint: 0},
    "3/2": {hint: 0},
    "3/3": {hint: 0},
    "3/4": {hint: 0},
    "4/0": {hint: 3},
    "4/1": {hint: 1},
    "4/2": {hint: 0},
    "4/lighting": {hint: 2, solution: 2},
    "4/3": {hint: 3, code: {step: 2, kind: "preview", label: "How partial edge tiles are counted (Python preview)"}},
    "4/creature": {hint: 2, solution: 2},
    "4/4": {hint: 1},
    "5/0": {hint: 0, code: {step: 2, kind: "preview", label: "How one Jacobi cell update looks in C++ (read-only preview)"}},
    "5/1": {hint: 0},
    "5/2": {hint: 0},
    "5/3": {hint: 1},
    "5/4": {hint: 1, code: {step: 1, kind: "preview", label: "How one periodic stencil cell looks in Python (read-only preview)"}},
    "6/0": {hint: 0, code: {step: 3, kind: "preview", label: "How one edge constraint update looks in pseudocode (read-only preview)"}},
    "6/1": {hint: 0},
    "6/2": {hint: 3},
    "6/3": {hint: 0},
    "6/textile": {hint: 2, solution: 2},
    "6/4": {hint: 2},
    "7/0": {hint: 3},
    "7/1": {hint: 1},
    "7/2": {hint: 3, code: {step: 1, kind: "preview", label: "How this block quantizer looks in Python (read-only preview)"}},
    "7/3": {hint: 0},
    "7/4": {hint: 2},
    "8/soundstage": {hint: 2, solution: 2},
    "8/0": {hint: 1},
    "8/1": {hint: 0},
    "8/2": {hint: 0},
    "8/3": {hint: 1},
    "8/4": {hint: 0}
  };

  // Contextual external links placed ONLY inside Guided Exercise steps that explicitly reference an outside reading/source.
  const STEP_LINKS = {
    "1/1": {3: [{match: "coalesced"}, {match: "fregly"}]},
    "1/3": {3: [{match: "harris"}]},
    "3/2": {3: [{match: "prefix sum"}]},
    "5/4": {3: [{match: "openai"}]},
    "7/2": {0: [{match: "79b"}]}
  };

  // Interactive browser explorers embedded directly inside Guided Exercise steps (discriminated by kind).
  const STEP_EMBEDS = {
    "0/2": {2: {kind: "tile", title: "Matrix tile explorer", href: "#matrix", shape: "4,4,4", tile: 2}},
    "2/0": {
      1: {kind: "digits", title: "Handwritten digit explorer", href: "#digits"},
      2: {kind: "digits", title: "Handwritten digit explorer", href: "#digits"}
    },
    "2/1": {
      1: {kind: "chain", title: "Matrix-chain explorer", href: "#chain", dims: "10, 100, 5, 50"},
      2: {kind: "chain", title: "Matrix-chain explorer", href: "#chain", dims: "30, 35, 15, 5, 10, 20, 25"},
      3: {kind: "chain", title: "Matrix-chain explorer", href: "#chain", dims: "1797, 64, 512, 10"}
    },
    "2/2": {0: {kind: "tile", title: "Matrix tile explorer", href: "#matrix", shape: "4,4,4", tile: 2}},
    "2/3": {0: {kind: "tile", title: "Matrix tile explorer", href: "#matrix", shape: "4,4,4", tile: 2}},
    "6/0": {1: {kind: "cloth", title: "Browser cloth swatch", href: "#cloth", showCompare: false}},
    "6/3": {1: {kind: "cloth", title: "Fabric brush (browser swatch)", href: "#cloth", showCompare: true}}
  };

  function renderStepEmbed(dayId, stepIndex) {
    const spec = STEP_EMBEDS[dayId]?.[stepIndex];
    if (!spec) return "";
    return `<section class="step-embed" data-embed-step="${stepIndex}" aria-label="${escape(spec.title)}">
      <div class="step-embed-head"><strong>${escape(spec.title)}</strong><a href="${escape(spec.href)}" target="_blank" rel="noopener">Open standalone ↗</a></div>
      <div class="step-embed-body"></div>
    </section>`;
  }

  function renderStepLinks(d, stepIndex) {
    const specs = STEP_LINKS[d.id]?.[stepIndex];
    if (!specs?.length) return "";
    const readings = LessonPractice.allReadings(d);
    const items = specs.map(spec => {
      if (spec.url) return {url: spec.url, label: spec.label, focus: spec.focus || ""};
      const needle = spec.match.toLowerCase();
      const found = readings.find(r => (r.label || "").toLowerCase().includes(needle) || (r.url || "").toLowerCase().includes(needle));
      return found ? {url: found.url, label: found.label, focus: spec.focus || ""} : null;
    }).filter(Boolean);
    if (!items.length) return "";
    return `<div class="step-links"><strong>Open for this step</strong><ul>` +
      items.map(item => `<li><a href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${escape(item.label)} ↗</a>${item.focus ? `<p>${inline(item.focus)}</p>` : ""}</li>`).join("") +
      `</ul></div>`;
  }

  // Sticky side quick-reference cards for Guided Exercise (viewer hotkeys, formulas, shapes, or contract checklists) so you never have to scroll back up while working through steps.
  const PRACTICE_CARDS = {
    "0/0": {title: "Session 1 quick reference", rows: [
      ["FPS", "1000 / frame_ms  (or seconds_to_ms(1.0f) / ms)"],
      ["Float literal", "Write 40.0f (not 40) for float values"],
      ["Run test", "powershell -ExecutionPolicy Bypass -File .\\labs\\primer\\run.ps1 -Exercise 1"],
      ["Errors", "file:line:col — missing `;` often flags the next line"]
    ]},
    "0/1": {title: "Session 2 quick reference", rows: [
      ["Range-for", "for (int sample : samples) { ... }"],
      ["Strict over", "sample > budget (exact ties do NOT count)"],
      ["Empty list", "Loop body runs 0 times → returns 0"],
      ["Exit code", "return a && b && c && d ? 0 : 1;"]
    ]},
    "0/2": {title: "Session 3 quick reference", rows: [
      ["Flat index", "row * width + col  (0-based)"],
      ["width", "Number of columns in the matrix being indexed"],
      ["A stride", "k steps across row of A → stride 1"],
      ["B stride", "k steps down col of B → stride = cols of B"]
    ]},
    "0/3": {title: "Session 4 quick reference", rows: [
      ["Raw pointer", "float* output — no automatic bounds check"],
      ["Valid slots", "0 .. n − 1  (for (int i = 0; i < n; ++i))"],
      ["Guard value", "Known sentinel at slot n catches off-by-one writes"],
      ["n == 0", "Loop runs 0 times; leaves output[0] untouched"]
    ]},
    "0/4": {title: "Session 5 quick reference", rows: [
      ["Global index", "block * block_size + lane"],
      ["Blocks", "(n + block_size - 1) / block_size  (round up)"],
      ["Bounds guard", "Skip if index >= n (do not write out of bounds)"],
      ["CUDA names", "blockIdx.x · blockDim.x · threadIdx.x"]
    ]},
    "1/0": {title: "CUDA 2D grid & index formulas", rows: [
      ["Global x", "blockIdx.x * blockDim.x + threadIdx.x"],
      ["Global y", "blockIdx.y * blockDim.y + threadIdx.y"],
      ["Flat 1D idx", "y * width + x  (row-major)"],
      ["Blocks", "(n + block_size - 1) / block_size  (ceiling)"],
      ["Guard", "if (x >= width || y >= height) return;"],
      ["1D kernel", "idx = blockIdx.x * blockDim.x + threadIdx.x; if (idx >= n) return;"]
    ]},
    "1/1": {title: "Warp & 32-byte sector rules", rows: [
      ["Warp size", "32 lanes (0 .. 31); threadIdx.x varies fastest"],
      ["Float size", "4 bytes → 8 floats fill one 32-byte sector"],
      ["Sector #", "floor(float_index / 8)  (aligned base)"],
      ["Useful bytes", "32 lanes × 4 bytes = 128 bytes per warp load"],
      ["Sector bytes", "distinct_sectors × 32 bytes (max 32 sectors)"],
      ["GEMM reads", "A[row * K + t]  and  B[t * N + col]"]
    ]},
    "1/3": {title: "Reduction tree & float rules", rows: [
      ["Total adds", "N − 1 additions (same work as serial)"],
      ["Tree depth", "ceil(log₂ N) parallel rounds"],
      ["Multi-pass", "ceil(N / 256) partial sums per pass"],
      ["OOB lanes", "Pad missing lanes with 0 so barriers stay safe"],
      ["Float order", "binary32 rounds every add (1e8 + 1 == 1e8)"]
    ]},
    "1/4": {title: "Transpose index rules", rows: [
      ["Input shape", "rows × cols  (row stride = cols)"],
      ["Source idx", "y * cols + x"],
      ["Output shape", "cols × rows  (row stride = rows)"],
      ["Dest idx", "x * rows + y  (use output width!)"],
      ["Sanitizer", "memcheck (bounds) · racecheck (shared) · synccheck (barriers)"]
    ]},
    "2/0": {title: "Digit retrieval shapes & metrics", rows: [
      ["Split", "360 queries · 1,437 gallery · 64 pixels (8×8)"],
      ["Matrices", "A (360×64) × B (64×1437) = C (360×1437)"],
      ["Raw dot", "sum(A[row*K + k] * B[k*N + col])"],
      ["Cosine", "dot(u, v) / (||u|| · ||v||)  (scale-invariant)"],
      ["Ink range", "Integers 0 .. 16 per cell"]
    ]},
    "2/1": {title: "Matrix-chain cost formulas", rows: [
      ["Join cost", "p[i] × p[k+1] × p[j+1] scalar multiplies"],
      ["Temp bytes", "temp_rows × temp_cols × 4 bytes (FP32)"],
      ["GEMM FLOPs", "2 × M × N × K  (2 FLOPs per multiply-add)"],
      ["CLI shapes", "compute_lab chain <images> <hidden> <out> (K = 64)"]
    ]},
    "2/2": {title: "Tiled GEMM checklist (16×16)", rows: [
      ["Tile loads", "2 × T² floats loaded per K-slice (512 at T=16)"],
      ["Tile FMAs", "T³ multiply-adds per K-slice (4,096 at T=16)"],
      ["Barrier 1", "__syncthreads() after loading As & Bs"],
      ["Barrier 2", "__syncthreads() after dot loop, before next tile"],
      ["Edge tiles", "Load 0.0f if OOB; guard final C store only"]
    ]},
    "2/3": {title: "2-output GEMM & Roofline", rows: [
      ["Thread owns", "2 columns spaced 16 apart: col0 and col0 + 16"],
      ["Block span", "16 rows × 32 cols → gridX = ceil(N / 32)"],
      ["Edge guard", "Check col0 < N and col1 < N separately"],
      ["BW roof", "bandwidth (GB/s) × intensity (FLOPs/B)"],
      ["Ceiling", "min(compute_peak, BW_roof)  (1000 GFLOP/s = 1 TFLOP/s)"]
    ]},
    "2/4": {title: "cuBLAS layout & GFLOP/s rules", rows: [
      ["Free transpose", "Row-major M×N bytes == Col-major N×M"],
      ["cuBLAS trick", "Compute Cᵀ = Bᵀ · Aᵀ (no memory copy)"],
      ["GFLOP/s", "(2 × M × N × K) / (ms × 1e6)"],
      ["Strict FP32", "CUBLAS_COMPUTE_32F_PEDANTIC"],
      ["TF32 mode", "CUBLAS_COMPUTE_32F_FAST_TF32 (track separately)"]
    ]},
    "3/0": {title: "CSR format & graph sizes", rows: [
      ["Row r slice", "positions offsets[r] .. offsets[r+1] − 1"],
      ["Row length", "offsets[r+1] − offsets[r]  (0 if empty)"],
      ["Karate .mtx", "34 nodes · 78 undirected edges (1-based in file)"],
      ["Expanded CSR", "156 nonzeros (both directions) · 35 offsets"],
      ["Dense vs CSR", "N²×4 B dense vs. (2·nnz + N + 1)×4 B CSR"]
    ]},
    "3/1": {title: "Scalar vs. Warp SpMV", rows: [
      ["Scalar CSR", "1 thread walks 1 whole row"],
      ["Warp CSR", "32 lanes stride-32 across 1 row + warp shuffle"],
      ["Subwarp (8)", "4 groups/warp · 16 groups/128-thread block"],
      ["bcsstk14", "1,806 rows · 32,630 stored → 63,454 CSR nonzeros"],
      ["Error ratio", "worst row error / local allowance (must be ≤ 1.0)"]
    ]},
    "3/2": {title: "Exclusive scan & compaction", rows: [
      ["Exclusive", "Sum of keep flags strictly BEFORE index i"],
      ["First slot", "exclusive[0] = 0  (push running BEFORE adding flag)"],
      ["Total kept", "exclusive[last] + flag[last]"],
      ["Multi-block", "global_slot = block_offset + local_slot"],
      ["Blelloch", "Up-sweep + down-sweep: 2(N − 1) adds, 2 log₂N depth"]
    ]},
    "3/3": {title: "Ink reduction sizes & bounds", rows: [
      ["1 pass N", "1,797 digits × 64 pixels = 115,008 pixels"],
      ["Exact sum", "561,718  (max possible = 16 × N)"],
      ["Block size", "256 threads → 450 blocks (449 full + 64 tail)"],
      ["Atomics", "Naive: 115,008 global · Block-tree: 450 global"]
    ]},
    "3/4": {title: "Setup break-even & SpMV model", rows: [
      ["Total time", "P (parse+CSR) + U (upload) + R × t_kernel"],
      ["Break-even", "Solve S₁ + R·t₁ = S₂ + R·t₂ for call count R"],
      ["Shared setup", "When P and U match, faster per-call kernel always wins"],
      ["Compare", "Match matrix, RHS count, and passing error ratio"]
    ]},
    "7/0": {title: "GPU Roofline formulas", rows: [
      ["GPU target", "Match your GPU’s compute_cap (e.g. 12.0 → -arch=sm_120)"],
      ["Vec add bytes", "12 useful B/elem (read A, read B, write C)"],
      ["Useful GB/s", "(bytes_per_elem × n) / (ms × 1e6)"],
      ["GEMM GFLOP/s", "(2 × M × N × K) / (ms × 1e6)"],
      ["Ridge point", "FP32 GFLOP/s ÷ useful bandwidth GB/s"]
    ]},
    "7/1": {title: "Precision & winner-margin rules", rows: [
      ["TF32 grid", "10 mantissa bits → step 2⁻¹⁰ near 1.0"],
      ["Safe bound", "Winner cannot flip if 2 × max_err < score_gap"],
      ["Log format", "METHOD query=ROW image=ID label=DIGIT gap=GAP"],
      ["Track both", "Gallery image IDs vs. digit class labels (0–9)"]
    ]},
    "7/2": {title: "NVFP4 & CUTLASS 79b reference", rows: [
      ["FP4 levels", "0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6"],
      ["Group scale", "max(|x|) / 6  (guard max == 0 → all zeros)"],
      ["Byte cost", "16 values = 8 B payload + 1 B scale = 9 B"],
      ["79b types", "SM120 · E2M1 A/B/D · FP32 accum · UE8M0 scales"]
    ]},
    "7/3": {title: "Double-buffered pipeline rules", rows: [
      ["3 stages", "Upload (H2D) → GPU Compute → Download (D2H)"],
      ["Slot bytes", "chunk × (64 B + 1,437 × 4 B) on host & device"],
      ["Gallery", "1,437 × 64 = 91,968 bytes resident on device"],
      ["Scheduler", "chunk_index % num_slots  (works for num_slots=1)"],
      ["Safety rule", "Wait on slot's done_event before refilling"]
    ]},
    "7/4": {title: "Pareto & policy-approval rules", rows: [
      ["Filter first", "Reject any candidate breaking a hard error/flip cap"],
      ["Dominated", "Another passing row has ≤ error AND < runtime"],
      ["Frontier", "Non-dominated rows trading speed for accuracy"],
      ["API names", "CUBLAS_COMPUTE_32F_PEDANTIC vs. _FAST_TF32"]
    ]},
    "capstone": {title: "Capstone contract checklist", rows: [
      ["4 inputs", "Typical · boundary · adversarial · held-out (Day 4)"],
      ["Oracle", "Independent ref + deliberate planted-bug failure"],
      ["Mechanism", "Counted work metric separate from clean timing"],
      ["Paired runs", "≥5 back-to-back baseline/candidate pairs (median + range)"],
      ["Reproduce", "Fresh PowerShell run from repo root"]
    ]},
    swarm: {
      title: "Abyssal Swarm viewer controls",
      rows: [
        ["1 / 2 / 3", "Switch between baseline, tiled reference, and your student kernel"],
        ["Space", "Freeze or resume the animation clock on one pose"],
        ["Click", "Move the worm colony center (click near a corner to test clipping)"],
        ["+ / −", "Add or remove 8 worms"],
        ["D", "Cycle Beauty colors, winning segment IDs, and candidate Work heatmap"],
        ["V", "Freeze and verify pixel-exact RGB and winner-ID agreement across modes"],
        ["R", "Recompile labs/render/student.cuh from disk and switch to Student"],
        ["H / Esc", "Hide on-screen controls / close viewer"]
      ]
    },
    flow: {
      title: "Ink Tunnel viewer controls",
      rows: [
        ["Drag", "Push fluid and inject colored dye"],
        ["1 / 2 / 3", "Switch between global Jacobi, fused 2-sweep reference, and Student"],
        ["D", "Cycle colored dye, divergence before projection, and divergence after"],
        ["Space", "Freeze the velocity field for repeatable pressure comparisons"],
        ["[ / ]", "Decrease or increase pressure sweeps by 2 (reprojects immediately if frozen)"],
        ["R / N", "Recompile labs/flow/student.cuh / reset the fluid tank"]
      ]
    },
    knit: {
      title: "Tearable Knit viewer controls",
      rows: [
        ["Left-drag", "Cut all warp, weft, and diagonal stitches crossed by the brush"],
        ["Right-drag", "Grab and pull the nearest free vertex (release to let it relax)"],
        ["1 / 2 / 3", "Switch between exhaustive baseline, gathered reference, and Student"],
        ["Space / N", "Freeze the simulation / reset the cloth swatch"],
        ["[ / ]", "Decrease or increase constraint sweeps per step"],
        ["T", "Toggle tension-triggered tearing (default 35% stretch)"],
        ["D", "Color stitches by fractional stretch (strain)"],
        ["R", "Recompile labs/knit/student.cuh and switch to Student"]
      ]
    },
    nightshift: {
      title: "Night Shift viewer controls",
      rows: [
        ["Space", "Freeze or resume animation on one instant"],
        ["Right-drag / Arrows", "Orbit the camera (Home resets camera angle)"],
        ["1 / 2 / 3", "Switch between reference, optimized, and your editable student path"],
        ["R", "Recompile your saved .cuh kernel and switch to Student"],
        ["V", "Freeze and compare Student vs. Reference Beauty pixels"],
        ["Beauty / Normals / Work", "Toggle final render, surface normals, and intersection work heatmap"]
      ]
    }
  };

  const SHELL_HELP_KEY = "fieldwork.hideShellHelp";
  function isShellHelpHidden() {
    try { return window.localStorage.getItem(SHELL_HELP_KEY) === "1"; } catch { return false; }
  }
  function setShellHelpHidden(hidden) {
    try {
      if (hidden) window.localStorage.setItem(SHELL_HELP_KEY, "1");
      else window.localStorage.removeItem(SHELL_HELP_KEY);
    } catch {}
  }

  // Structured step-section sync inside record.note (### Step N · Title) so step popups
  // and the full Check & Save textarea stay 2-way synced with zero localStorage schema changes.
  const STEP_HEADING_RE = /^### Step (\d+)\s*[·:\-]\s*(.*)$/;
  function parseNoteBlocks(fullNote) {
    const text = String(fullNote ?? "").replace(/\r\n/g, "\n");
    const headingRe = /^### .+$/gm;
    const matches = [];
    let m;
    while ((m = headingRe.exec(text)) !== null) {
      matches.push({index: m.index, end: m.index + m[0].length, header: m[0]});
    }
    const blocks = [];
    if (!matches.length) {
      const pre = text.trim();
      if (pre) blocks.push({type: "preamble", text: pre});
      return blocks;
    }
    const pre = text.slice(0, matches[0].index).trim();
    if (pre) blocks.push({type: "preamble", text: pre});
    for (let i = 0; i < matches.length; i++) {
      const cur = matches[i];
      const nextIdx = i + 1 < matches.length ? matches[i + 1].index : text.length;
      const body = text.slice(cur.end, nextIdx).replace(/^\n+/, "").replace(/\n+$/, "");
      const sm = cur.header.match(STEP_HEADING_RE);
      if (sm) blocks.push({type: "step", num: Number(sm[1]), header: cur.header, body});
      else blocks.push({type: "other", header: cur.header, body});
    }
    return blocks;
  }

  const PROMPT_LINE_RE = /^>\s*Prompt:\s*([^\n]*)(?:\n|$)/;
  function splitPromptLine(rawBody) {
    const text = String(rawBody ?? "");
    const pm = text.match(PROMPT_LINE_RE);
    if (!pm) return {prompt: "", body: text};
    return {prompt: pm[1].trim(), body: text.slice(pm[0].length).replace(/^\n+/, "")};
  }
  function stripPromptLine(body) {
    return splitPromptLine(body).body.trim();
  }

  function extractStepNote(fullNote, stepNum) {
    const found = parseNoteBlocks(fullNote).find(b => b.type === "step" && b.num === stepNum);
    return found ? stripPromptLine(found.body) : "";
  }

  function hasStepNote(fullNote, stepNum) {
    return extractStepNote(fullNote, stepNum).length > 0;
  }

  function upsertStepNote(fullNote, stepNum, stepTitle, rawBody, stepPrompt = "") {
    const body = stripPromptLine(String(rawBody ?? "").replace(/\r\n/g, "\n"));
    const cleanPrompt = String(stepPrompt || "").replace(/`/g, "").replace(/\s+/g, " ").trim();
    const formattedBody = body && cleanPrompt ? `> Prompt: ${cleanPrompt}\n${body}` : body;
    const blocks = parseNoteBlocks(fullNote);
    const idx = blocks.findIndex(b => b.type === "step" && b.num === stepNum);
    if (idx !== -1) {
      if (!body) blocks.splice(idx, 1);
      else blocks[idx].body = formattedBody;
    } else if (body) {
      const cleanTitle = String(stepTitle || "").replace(/`/g, "").replace(/\s+/g, " ").trim();
      const entry = {type: "step", num: stepNum, header: `### Step ${stepNum} · ${cleanTitle}`, body: formattedBody};
      const higherIdx = blocks.findIndex(b => b.type === "step" && b.num > stepNum);
      if (higherIdx !== -1) {
        blocks.splice(higherIdx, 0, entry);
      } else {
        let lastStepIdx = -1;
        for (let i = 0; i < blocks.length; i++) if (blocks[i].type === "step") lastStepIdx = i;
        if (lastStepIdx !== -1) blocks.splice(lastStepIdx + 1, 0, entry);
        else {
          const firstOther = blocks.findIndex(b => b.type === "other");
          if (firstOther !== -1) blocks.splice(firstOther, 0, entry);
          else blocks.push(entry);
        }
      }
    }
    return blocks.map(b => b.type === "preamble" ? b.text : `${b.header}\n${b.body}`).join("\n\n");
  }

  function stepNotePrompts(dayId) {
    return (window.LESSON_NOTE_PROMPTS && window.LESSON_NOTE_PROMPTS[dayId]) || {};
  }

  function worksheetTableKey(dayId, stepIdx) {
    return `fieldwork.table.${dayId}.${stepIdx}`;
  }

  function loadWorksheetTable(dayId, stepIdx) {
    try {
      const raw = window.localStorage.getItem(worksheetTableKey(dayId, stepIdx));
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }

  function renderWorksheetTable(dayId, stepIdx, spec) {
    if (!spec || !Array.isArray(spec.columns) || !Array.isArray(spec.rows)) return "";
    const saved = loadWorksheetTable(dayId, stepIdx);
    const cols = spec.columns;
    const rowsHtml = spec.rows.map((label, rIdx) => {
      const inputs = cols.slice(1).map((col, cOffset) => {
        const cIdx = cOffset + 1;
        const val = saved[`${rIdx}:${cIdx}`] ?? "";
        return `<td><input type="text" class="ws-cell-input" data-ws-day="${escape(dayId)}" data-ws-step="${stepIdx}" data-r="${rIdx}" data-c="${cIdx}" aria-label="${escape(label)} — ${escape(col)}" value="${escape(val)}" placeholder="—"></td>`;
      }).join("");
      return `<tr><th scope="row">${escape(label)}</th>${inputs}</tr>`;
    }).join("");
    const hasCheck = Array.isArray(spec.answers) && spec.answers.length > 0;
    return `<div class="ws-table-card" data-ws-table="${escape(dayId)}:${stepIdx}">
      <div class="ws-table-head">
        <strong>${inline(spec.title || "Interactive table")}</strong>
        <div class="ws-table-actions">
          <button type="button" class="text-action" data-ws-copy="${stepIdx}">Copy to Step ${stepIdx + 1} note</button>
          <button type="button" class="sub ws-reset-btn" data-ws-reset="${escape(dayId)}:${stepIdx}">Reset</button>
        </div>
      </div>
      <div class="ws-table-scroll">
        <table class="ws-table">
          <thead><tr>${cols.map(c => `<th scope="col">${escape(c)}</th>`).join("")}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div class="ws-table-foot">
        ${hasCheck ? `<button type="button" class="ws-check-btn" data-ws-check="${escape(dayId)}:${stepIdx}">Check table</button>` : ""}
        <p class="small dim ws-table-status" data-ws-status="${escape(dayId)}:${stepIdx}">Auto-saved in this browser as you type.</p>
      </div>
      <div class="ws-feedback" data-ws-feedback="${escape(dayId)}:${stepIdx}" hidden></div>
    </div>`;
  }

  function renderStepNoteBar(dayId, stepIdx, fullNote) {
    const spec = stepNotePrompts(dayId)[stepIdx];
    if (!spec) return "";
    const stepNum = stepIdx + 1;
    const saved = hasStepNote(fullNote, stepNum);
    return `<div class="step-note-bar${saved ? " is-saved" : ""}" data-note-step="${stepIdx}">
      <div class="step-note-copy">
        <span class="step-note-kicker">Save in lesson notes · Step ${stepNum}</span>
        <p>${inline(spec.prompt)}</p>
      </div>
      <div class="step-note-actions">
        <span class="step-note-badge" ${saved ? "" : "hidden"}>✓ Saved</span>
        <button type="button" class="step-note-btn${saved ? " is-saved" : ""}" data-open-notepad="${stepIdx}">${saved ? "Edit note" : "Open notepad"}</button>
      </div>
    </div>`;
  }

  function renderFinishStepPills(dayId, guide, fullNote) {
    const prompts = stepNotePrompts(dayId);
    const entries = Object.keys(prompts).map(Number).sort((a, b) => a - b);
    if (!entries.length) return "";
    const pills = entries.map(i => {
      const stepNum = i + 1;
      const saved = hasStepNote(fullNote, stepNum);
      const title = guide.practice[i]?.title || `Step ${stepNum}`;
      return `<button type="button" class="finish-note-pill${saved ? " is-saved" : ""}" data-open-notepad="${i}" title="${escape(title)}"><span>Step ${stepNum}</span><span class="pill-state">${saved ? "✓ Saved" : "+ Add"}</span></button>`;
    }).join("");
    return `<div class="finish-step-pills" aria-label="Open guided notepad for any step">
      <span class="finish-pills-label">Open a step notepad for specific guidance:</span>
      <div class="finish-pills-row">${pills}</div>
    </div>`;
  }

  // Cross-lesson note shortcuts: any step that references a saved timing, path, or test case
  // from an earlier lesson renders a one-click popup button right inside the step so you never have to leave the page.
  const STEP_PRIOR_NOTES = {
    "1/4": {4: [{id: "1/2", step: 2, label: "Week 1 · Day 3 · Step 2 notes (swarm timings)"}]},
    "2/3": {
      1: [{id: "2/2", step: 4, label: "Week 2 · Day 3 · Step 4 notes (1-output GEMM timings)"}],
      2: [{id: "2/2", step: 4, label: "Week 2 · Day 3 · Step 4 notes (1-output GEMM timings)"}]
    },
    "3/4": {1: [{id: "3/1", step: 3, label: "Week 3 · Day 2 · Step 3 notes (SpMV runs)"}]},
    "4/4": {3: [{id: "1/2", step: 2, label: "Week 1 · Day 3 · Step 2 notes (early swarm timings)"}]},
    "7/4": {1: [{id: "7/1", step: 3, label: "Week 7 · Day 2 · Step 3 notes (rankings log path)"}]},
    "8/2": {2: [{id: "8/1", step: 2, label: "Week 8 · Day 2 · Step 2 notes (tiny test case)"}]},
    "8/3": {2: [{id: "8/0", step: 3, label: "Week 8 · Day 1 · Step 3 notes (frozen held-out input)"}]},
    "8/4": {0: [
      {id: "8/0", label: "Day 1 proposal"},
      {id: "8/1", label: "Day 2 tests"},
      {id: "8/2", label: "Day 3 change"},
      {id: "8/3", label: "Day 4 pairs"}
    ]}
  };

  function renderPriorNoteRefs(dayId, stepIdx) {
    const refs = STEP_PRIOR_NOTES[dayId]?.[stepIdx];
    if (!refs?.length) return "";
    const btns = refs.map(ref =>
      `<button type="button" class="prior-note-btn" data-open-prior-note="${escape(ref.id)}"${ref.step ? ` data-prior-step="${ref.step}"` : ""}>View ${escape(ref.label)}</button>`
    ).join("");
    return `<div class="prior-note-bar"><span class="prior-note-kicker">Saved notes from earlier</span><div class="prior-note-actions">${btns}</div></div>`;
  }

  function renderNotepadDialog(d) {
    const aiSplit = window.AIChecker ? window.AIChecker.renderSplitButton("notepad-ai") : "";
    return `<aside class="notepad-dialog is-floating" id="step-notepad" role="dialog" aria-modal="false" aria-labelledby="notepad-title" hidden>
      <div class="notepad-layout">
        <div class="notepad-surface notepad-main">
          <div class="notepad-header" data-notepad-drag title="Drag to move notepad">
            <div>
              <p class="notepad-kicker" id="notepad-kicker">${escape(d.title)}</p>
              <h2 id="notepad-title">Step notepad</h2>
            </div>
            <div class="notepad-header-actions">
              <button type="button" class="notepad-dock-btn" data-dock-notepad title="Snap to left edge" aria-label="Snap to left edge">&#8676;</button>
              <button type="button" class="notepad-close" data-close-notepad aria-label="Close notepad">&times;</button>
            </div>
          </div>
          <div class="notepad-guidance">
            <strong>What to save for this step</strong>
            <p id="notepad-guidance-text"></p>
          </div>
          <div class="notepad-toolbar">
            <label for="notepad-text" id="notepad-label">Your note for this step</label>
            <button type="button" class="text-action" id="notepad-template" hidden>Insert fill-in template</button>
          </div>
          <textarea id="notepad-text" rows="8" placeholder="Write or paste your measurements, outputs, or observations for this step..."></textarea>
          <div id="notepad-ai-verdict" class="ai-inline-wrap" hidden></div>
          <div class="notepad-footer">
            <span class="small dim" id="notepad-status">Auto-saved to this lesson's notes as you type.</span>
            <div class="notepad-footer-actions">
              ${aiSplit}
              <button type="button" data-close-notepad>Save &amp; close</button>
            </div>
          </div>
          <details class="notepad-all">
            <summary>View all saved notes for this lesson</summary>
            <pre id="notepad-preview" tabindex="0"></pre>
          </details>
        </div>
        <aside class="notepad-chat" id="notepad-ai-chat" aria-label="Discuss note with AI" hidden>
          <div class="notepad-chat-head">
            <div>
              <strong>Follow-up chat</strong>
              <span class="ai-model-tag" id="notepad-ai-chat-model"></span>
            </div>
            <button type="button" class="notepad-close" id="notepad-ai-chat-close" aria-label="Hide chat">&times;</button>
          </div>
          <div class="ai-chat-log" id="notepad-ai-chat-log" aria-live="polite"></div>
          <div class="ai-chat-form">
            <input type="text" id="notepad-ai-chat-input" placeholder="Ask why or how to fix…" autocomplete="off">
            <button type="button" id="notepad-ai-chat-send">Send</button>
          </div>
        </aside>
      </div>
    </aside>`;
  }

  function practiceRail(d) {
    const key = d.scene ? "nightshift"
      : ["1/2", "4/0", "4/1", "4/2", "4/3", "4/4"].includes(d.id) ? "swarm"
      : ["5/0", "5/1", "5/2", "5/3", "5/4"].includes(d.id) ? "flow"
      : ["6/0", "6/1", "6/2", "6/3", "6/4"].includes(d.id) ? "knit"
      : d.id.startsWith("8/") ? "capstone"
      : PRACTICE_CARDS[d.id] ? d.id
      : null;
    if (!key) return "";
    const spec = PRACTICE_CARDS[key];
    const items = spec.rows.map(([k, a]) =>
      `<div class="hotkey-item"><kbd>${escape(k)}</kbd><span>${escape(a)}</span></div>`
    ).join("");
    return `<aside class="viewer-rail" aria-label="${escape(spec.title)}"><details class="viewer-controls" open><summary>${escape(spec.title)}</summary><div class="viewer-hotkeys">${items}</div></details><button type="button" class="sub rail-notebook-btn" data-open-floating-nb><span>Open course notebook</span><span aria-hidden="true">↗</span></button></aside>`;
  }

  function practice(d, r, guide, pct, stepCount, totalSteps) {
    const commands = collectCode(guide.practice, "command");
    const examples = collectCode(guide.practice, "code").concat(guide.sections.map(s => s.code).filter(Boolean));
    const isPrimer = d.wi === 0;
    const launch = d.run && !isPrimer && !commands.some(c => c.includes(d.run)) ? snippet(d.run, d.scene ? "Launch the viewer in Course PowerShell" : "Run in Course PowerShell", true) : "";
    const help = STEP_HELP[d.id] || {};
    const steps = guide.practice.map((part, i) => {
      const extra = (d.commands || []).filter(block => block.step === i && !commands.includes(block.text));
      const stepLinks = renderStepLinks(d, i);
      const stepEmbed = renderStepEmbed(d.id, i);
      const stepSandbox = window.CodeSandbox ? window.CodeSandbox.render(d.id + "." + i) : "";
      const stepHint = help.hint === i && d.hint && !part.hint
        ? `<details class="lesson-reveal"><summary>Hint for step ${i + 1}</summary><p>${inline(d.hint)}</p></details>`
        : "";
      const stepCode = help.code && help.code.step === i && d.code && !isPrimer && !examples.includes(d.code.text)
        ? `<details class="ref-listing"><summary>${escape(help.code.label)}${help.code.kind === "reference" ? " · open after trying" : ""}</summary>${snippet(d.code.text, d.code.language, help.code.kind === "reference")}</details>`
        : "";
      const stepSolution = help.solution === i && d.solution
        ? `<details class="lesson-reveal"><summary>Worked answer for step ${i + 1} · open after trying</summary><p>${inline(d.solution)}</p></details>`
        : "";
      const stepWorksheet = part.worksheetTable
        ? renderWorksheetTable(d.id, i, part.worksheetTable)
        : "";
      const priorNotes = renderPriorNoteRefs(d.id, i);
      const stepNote = renderStepNoteBar(d.id, i, r.note);
      const stepChallenge = part.challenging
        ? `<p class="step-challenging"><strong>Heads-up · Challenging step</strong> — ${inline(typeof part.challenging === "string" ? part.challenging : "This is a big jump if it’s your first time writing this CUDA pattern. Expect to debug a couple of indexing or barrier bugs, and don’t hesitate to check the hint or reference after an honest try.")}</p>`
        : "";
      return `<li class="practice-item"><div class="task-heading"><span class="step-number" aria-hidden="true">${i + 1}</span><h3>${inline(part.title)}</h3></div>
        ${stepChallenge}${instructionLead(part, d)}${(part.actions || []).map(action => `<div class="sub-action"><h4>${inline(action.title)}</h4>${instruction(action, d)}</div>`).join("")}${extra.map(block => snippet(block.text, "PowerShell commands", true)).join("")}${stepLinks}${stepEmbed}${stepSandbox}${stepWorksheet}${priorNotes}${predictions(d, "practice." + i)}${instructionTail(part)}${stepHint}${stepCode}${stepSolution}${stepNote}
        <label class="step-check"><input type="checkbox" data-step="${i}" ${(r.steps || []).includes(i) ? "checked" : ""}> <span>Mark step ${i + 1} complete</span></label></li>`;
    }).join("");
    const hideHelp = isShellHelpHidden();
    const controlsRail = practiceRail(d);
    const progressStrip = `<div class="exercise-strip">
      <div class="exercise-strip-main">
        <span id="step-status">${stepCount} of ${totalSteps} steps complete</span>
        <div class="progresstrack"><i id="step-bar" style="width:${pct}%"></i></div>
      </div>
      <div class="exercise-strip-actions">
        <button type="button" class="text-action" data-restore-shell-help ${hideHelp ? "" : "hidden"}>PowerShell &amp; editor help</button>
        ${controlsRail ? "" : '<button type="button" class="sub" data-open-floating-nb>Course notebook</button>'}
        <button type="button" class="sub" data-go="notes">Jump to lesson notes</button>
      </div>
    </div>`;
    const shellHelp = `<div class="shell-setup-wrap" data-shell-help ${hideHelp ? "hidden" : ""}>
      <button type="button" class="text-action shell-hide-btn" data-hide-shell-help>Hide permanently</button>
      <details class="shell-help shell-setup-help"><summary>PowerShell &amp; editor help</summary>
        <div class="shell-help-grid">
          ${!isPrimer ? `<div><h4>Where do I run these commands?</h4><p>Open your cloned <code>cuda-studio</code> folder in File Explorer and double-click <code>Course PowerShell.cmd</code>. Wait for the prompt ending in <code>&gt;</code>, paste a command, and press Enter.</p></div>` : ""}
          <div><h4>Switch code editor</h4><p>Edit commands open VS Code by default. To use Notepad++ in this PowerShell window instead, run:</p>${snippet("$env:CUDA_COURSE_EDITOR = 'Notepad++'", "Course PowerShell", true)}</div>
        </div>
      </details>
    </div>`;
    const mainBody = `<h2 class="stage-heading" tabindex="-1">Guided exercise</h2>${progressStrip}${guide.checkpoint ? `<p>This session wraps up with a hands-on C++ exercise on a real handwritten digit image. <button type="button" class="text-action" data-go="checkpoint">Jump to the digit exercise &darr;</button></p>` : ""}${shellHelp}
      <div class="practice-brief"><p><strong>Goal</strong> ${inline(d.objective)}</p><p><strong>What to save</strong> ${inline(d.deliverable)}</p></div>
      ${predictions(d, "general")}${launch}<ol class="practice-sequence">${steps}</ol>
      ${LessonPractice.transfer(d, inline, snippet)}
      ${checkpoint(guide.checkpoint)}
      ${optionalChallenge(d, true)}
      <button type="button" class="stage-next" data-go="finish">Continue to Check &amp; Save &rarr;</button>`;
    if (!controlsRail) return `<div class="lesson-text">${mainBody}</div>`;
    return `<div class="practice-with-controls"><div class="lesson-text">${mainBody}</div>${controlsRail}</div>`;
  }

  function view(d, r, ui) {
    const guide = guides[d.id];
    if (window.CoursePrediction?.setContext) window.CoursePrediction.setContext(d, guide);
    const selected = lastSection(d.id);
    const stepCount = (r.steps || []).length;
    const totalSteps = d.steps.length;
    const tabEntries = [
      ["learn", "1", stageNames.learn],
      ["practice", "2", `${stageNames.practice} (${stepCount}/${totalSteps})`],
      ["finish", "3", stageNames.finish]
    ];
    const tabs = tabEntries.map(([key, num, label]) =>
      `<button type="button" role="tab" id="tab-${key}" aria-controls="part-${key}" aria-selected="${key === selected}" tabindex="${key === selected ? 0 : -1}" data-stage="${key}"><span class="tab-step" aria-hidden="true">${num}</span><span>${label}</span></button>`
    ).join("");

    const sections = guide.sections.map((section, i) => {
      const terms = section.terms ? `<dl class="code-terms">${section.terms.map(({term, meaning}) => `<div><dt><code>${escape(term)}</code></dt><dd>${inline(meaning)}</dd></div>`).join("")}</dl>` : "";
      const openFiles = fileOpenSnippets(d, [...(section.body || []), ...(section.after || [])]);
      const vis = renderVisuals(section);
      const afterWidget = section.afterWidget === "cosine-sim" ? renderCosineWidget() : "";
      return `<section class="concept-section"><h2>${inline(section.title)}</h2>${section.code ? snippet(section.code, section.language || "Example") : ""}${paragraphs(section.body)}${renderSublist(section.list)}${vis}${openFiles}${terms}${rehearsal(section.rehearsal)}${predictions(d, "learn." + i)}${paragraphs(section.after)}${afterWidget}</section>`;
    });

    const readingDrawer = LessonPractice.after(d, inline, escape);

    const reminder = d.id === "0/0" ? "" : `<details class="lesson-reveal"><summary>Quick warm-up recall question</summary><p>${inline(d.recall)}</p>${predictions(d, "recall", "reader")}<details><summary>Show answer</summary><p>${inline(LESSON_RECALL_ANSWERS[d.id])}</p></details></details>`;
    const followup = LessonPractice.followupChecks(d);
    const visualContent = visual(d) || ui.studio;
    const visualBlock = visualContent ? `<div class="lesson-visual">${visualContent}</div>` : "";
    const nextExercise = '<button type="button" class="stage-next" data-go="practice">Start the Guided Exercise &rarr;</button>';

    // Clean, coherent single-column teaching flow: concepts → assigned reading → checks → optional extras.
    const learnMain = [
      ui.recall,
      guide.orientation ? `<p class="primer-orientation">${inline(guide.orientation)}</p>` : "",
      LessonPractice.before(d, inline, escape),
      sections[0] || "",
      visualBlock,
      sections.slice(1).join(""),
      LessonPractice.assignedReading(d, inline, escape),
      followup,
      reminder,
      readingDrawer,
      nextExercise
    ].join("");

    const pct = totalSteps ? Math.round((100 * stepCount) / totalSteps) : 0;

    return `${ui.crumb}
      <div class="reader-heading">
        <p class="reader-meta"><span class="meta-pill">${escape(d.track)}</span>${window.EffortDial.render(d.minutes, {showLabel: true})}${r.done ? '<span class="done-pill">✓ Completed</span>' : ""}</p>
        <h1>${escape(d.title)}</h1>
        <p class="reader-intro">${inline(guide.intro)}</p>
      </div>
      <div class="reader-tabs" role="tablist" aria-label="Lesson stages">${tabs}</div>
      <section id="part-learn" role="tabpanel" aria-labelledby="tab-learn" ${selected === "learn" ? "" : "hidden"}>
        <div class="lesson-text">${learnMain}</div>
      </section>
      <section id="part-practice" role="tabpanel" aria-labelledby="tab-practice" ${selected === "practice" ? "" : "hidden"}>
        ${practice(d, r, guide, pct, stepCount, totalSteps)}
      </section>
      <section id="part-finish" role="tabpanel" aria-labelledby="tab-finish" ${selected === "finish" ? "" : "hidden"}>
        <div class="lesson-text">
          <div class="finish-back"><button type="button" class="sub" data-go="practice">&larr; Back to Guided Exercise</button></div>
          <section class="concept-section">
            <h2>Knowledge check</h2>
            <p>${inline(d.check.question)}</p>
            <div class="quiz">${d.check.options.map((s, i) => `<button type="button" class="${r.choice === i ? (i === d.check.answer ? "right" : "wrong") : ""}" data-choice="${i}" aria-pressed="${r.choice === i}">${escape(s)}</button>`).join("")}</div>
            <div class="feedback" role="status">${r.choice == null ? "" : r.choice === d.check.answer ? "Correct! " + escape(d.check.explanation) : "Not quite — try another option or check the explanation below."}</div>
          </section>
          <details class="lesson-reveal"><summary>Show answer &amp; explanation</summary><p><strong>${inline(d.check.options[d.check.answer])}.</strong> ${inline(d.check.explanation)}</p></details>
          ${LessonPractice.drills(d, r, inline, escape)}
          ${predictions(d, "finish")}
          ${Array.isArray(window.LESSON_SUMMARIES?.[d.id]) && window.LESSON_SUMMARIES[d.id].length ? `<section class="lesson-summary-card">
            <p class="summary-kicker">Key takeaways</p>
            <h2>What to remember from today</h2>
            <ul class="summary-list">${window.LESSON_SUMMARIES[d.id].map(line => `<li>${inline(line)}</li>`).join("")}</ul>
          </section>` : ""}
          <section class="lesson-save">
            <h2>Save your lesson notes</h2>
            <p class="save-lead">Notes you save from the step notepads during <strong>Guided Exercise</strong> assemble here automatically. Review them, open any step below if you want guided prompts, or edit directly.</p>
            ${renderFinishStepPills(d.id, guide, r.note)}
            <label for="note">Your assembled lesson notes</label>
            <textarea id="note" placeholder="Use the step notepads in Guided Exercise — or click any step above — to save structured notes here.">${escape(r.note)}</textarea>
            <p class="small dim" id="saved">${ui.storageFailed ? "Browser storage unavailable — export from Notebook." : "Auto-saved in this browser as you type."}</p>
            ${d.id === "0/0" ? LessonDiagnostic.view() : ""}
          </section>
          ${ui.portfolio}${ui.handoff}
          <div class="finish-complete-bar">
            <button type="button" id="complete" class="${r.done ? "sub" : ""}">${r.done ? "✓ Completed · click to reopen" : "Mark session complete"}</button>
            <a class="btn finish-home-btn" id="finish-home-btn" href="#studio"${r.done ? "" : " hidden"}>Back to home</a>
          </div>
          ${ui.sequence}
        </div>
      </section>
      ${renderNotepadDialog(d)}`;
  }

  function bind(root, notice, d, persist, lookupPriorNote = null) {
    if (window.CodeSandbox) window.CodeSandbox.bind(root);
    LessonPractice.bind(root, d, persist, inline);
    if (d.id === "0/0") LessonDiagnostic.bind(root);
    const shellBox = root.querySelector("[data-shell-help]");
    const hideBtn = root.querySelector("[data-hide-shell-help]");
    const restoreBtn = root.querySelector("[data-restore-shell-help]");
    if (hideBtn && shellBox) {
      hideBtn.onclick = () => {
        setShellHelpHidden(true);
        const det = shellBox.querySelector("details");
        if (det) det.open = false;
        shellBox.hidden = true;
        if (restoreBtn) restoreBtn.hidden = false;
        notice("PowerShell & editor help hidden across lessons.");
      };
    }
    if (restoreBtn && shellBox) {
      restoreBtn.onclick = () => {
        setShellHelpHidden(false);
        shellBox.hidden = false;
        const det = shellBox.querySelector("details");
        if (det) det.open = true;
        restoreBtn.hidden = true;
      };
    }

    // Step-level notepad popup modal (2-way synced with #note)
    const noteEl = root.querySelector("#note");
    const dialog = root.querySelector("#step-notepad");
    const guide = guides[d.id];
    const prompts = stepNotePrompts(d.id);
    if (noteEl && dialog && guide) {
      const kickerEl = dialog.querySelector("#notepad-kicker");
      const titleEl = dialog.querySelector("#notepad-title");
      const guidanceEl = dialog.querySelector("#notepad-guidance-text");
      const labelEl = dialog.querySelector("#notepad-label");
      const templateBtn = dialog.querySelector("#notepad-template");
      const textEl = dialog.querySelector("#notepad-text");
      const statusEl = dialog.querySelector("#notepad-status");
      const previewEl = dialog.querySelector("#notepad-preview");
      const aiVerdictEl = dialog.querySelector("#notepad-ai-verdict");
      const aiBtn = dialog.querySelector("#notepad-ai-btn");
      const aiMenuBtn = dialog.querySelector("#notepad-ai-menu");
      const chatPane = dialog.querySelector("#notepad-ai-chat");
      const chatModelEl = dialog.querySelector("#notepad-ai-chat-model");
      const chatLogEl = dialog.querySelector("#notepad-ai-chat-log");
      const chatInputEl = dialog.querySelector("#notepad-ai-chat-input");
      const chatSendBtn = dialog.querySelector("#notepad-ai-chat-send");
      const chatCloseBtn = dialog.querySelector("#notepad-ai-chat-close");
      let activeStepIdx = null;
      let activeTrigger = null;
      let activeAiSession = null;

      function resetNotepadAI() {
        activeAiSession = null;
        if (aiVerdictEl) { aiVerdictEl.hidden = true; aiVerdictEl.innerHTML = ""; }
        if (chatPane) chatPane.hidden = true;
        if (chatLogEl) chatLogEl.innerHTML = "";
        dialog.classList.remove("has-chat");
      }

      function gatherPriorNotes(stepIdx) {
        if (typeof lookupPriorNote !== "function") return "";
        const refs = STEP_PRIOR_NOTES[d.id]?.[stepIdx];
        if (!refs?.length) return "";
        return refs.map(ref => {
          const info = lookupPriorNote(ref.id);
          return info?.note ? `[${ref.label}]\n${info.note}` : "";
        }).filter(Boolean).join("\n\n");
      }

      function currentNotePayload() {
        if (activeStepIdx === null) return null;
        return {
          kind: "note",
          day: d,
          guide,
          stepIdx: activeStepIdx,
          spec: prompts[activeStepIdx] || {},
          noteText: textEl.value,
          priorNotes: gatherPriorNotes(activeStepIdx)
        };
      }

      function dockNotepadLeft() {
        dialog.style.left = "16px";
        dialog.style.top = "72px";
        dialog.style.right = "";
        dialog.style.width = "";
        dialog.style.height = "";
      }

      function clampNotepadInViewport() {
        if (dialog.hidden) return;
        const rect = dialog.getBoundingClientRect();
        if (dialog.style.left) {
          const maxLeft = Math.max(8, window.innerWidth - Math.min(rect.width, window.innerWidth - 16) - 8);
          const maxTop = Math.max(56, window.innerHeight - 80);
          dialog.style.left = `${Math.max(8, Math.min(parseFloat(dialog.style.left) || 8, maxLeft))}px`;
          dialog.style.top = `${Math.max(56, Math.min(parseFloat(dialog.style.top) || 72, maxTop))}px`;
        }
      }

      function showChatPane(open) {
        if (!chatPane) return;
        chatPane.hidden = !open;
        dialog.classList.toggle("has-chat", open);
        if (open) {
          if (dialog.style.width) dialog.style.width = "";
          clampNotepadInViewport();
          chatInputEl?.focus();
        }
      }

      async function runNotepadAI() {
        if (!window.AIChecker || activeStepIdx === null) return;
        if (!textEl.value.trim()) {
          statusEl.textContent = "Write your note above first, then click Check with AI.";
          textEl.focus();
          return;
        }
        const payload = currentNotePayload();
        const settings = window.AIChecker.getSettings();
        if (settings.mode === "copy") {
          try {
            await window.AIChecker.copyPrompt(payload);
            statusEl.textContent = "Verification prompt copied ✓ — paste it into any AI chat.";
            notice("Copied lesson-aware verification prompt.");
          } catch {
            statusEl.textContent = "Could not copy automatically — open AI settings (▾).";
          }
          return;
        }
        if (settings.mode === "unset" || !settings.apiKey) {
          window.AIChecker.openSettings({
            payload,
            onDone: (action, saved) => {
              if (action === "copied") {
                statusEl.textContent = "Verification prompt copied ✓ — paste it into any AI chat.";
                notice("Copied lesson-aware verification prompt.");
              } else if (action === "saved" && saved?.apiKey && saved?.mode === "api") {
                runNotepadAI();
              }
            }
          });
          return;
        }
        if (aiBtn) { aiBtn.disabled = true; aiBtn.textContent = "Checking…"; }
        if (aiVerdictEl) {
          aiVerdictEl.hidden = false;
          aiVerdictEl.innerHTML = `<div class="ai-verdict is-loading">Checking with ${escape(window.AIChecker.activeModelLabel(settings.model))}…</div>`;
        }
        try {
          const res = await window.AIChecker.verify(payload);
          activeAiSession = res;
          const good = res.verdict === "good";
          const modelLabel = window.AIChecker.activeModelLabel(res.model);
          if (chatModelEl) chatModelEl.textContent = modelLabel;
          if (aiVerdictEl) {
            aiVerdictEl.innerHTML = `<div class="ai-verdict ${good ? "is-good" : "is-revise"}">
              <div class="ai-verdict-head">
                <strong>${good ? "✓ Good job" : "Revise"}</strong>
                <span class="ai-model-tag">${escape(modelLabel)}</span>
              </div>
              <p>${window.AIChecker.inline(res.feedback)}</p>
              <div class="ai-verdict-actions">
                <button type="button" class="text-action" data-notepad-open-chat>${good ? "Ask a follow-up" : "Open side chat"}</button>
                <button type="button" class="text-action" data-notepad-copy-prompt>Copy prompt</button>
              </div>
            </div>`;
          }
          if (chatLogEl) {
            chatLogEl.innerHTML = `<div class="ai-msg is-model"><strong>${good ? "Good job" : "Revise"}:</strong> ${window.AIChecker.inline(res.feedback)}</div>`;
          }
          if (!good) showChatPane(true);
        } catch (err) {
          if (aiVerdictEl) {
            aiVerdictEl.innerHTML = `<div class="ai-verdict is-err">
              <div class="ai-verdict-head"><strong>Could not verify</strong></div>
              <p>${escape(err.message)}</p>
              <div class="ai-verdict-actions"><button type="button" class="text-action" data-notepad-copy-prompt>Copy verification prompt instead</button></div>
            </div>`;
          }
        } finally {
          if (aiBtn) { aiBtn.disabled = false; window.AIChecker.syncAllButtons(); }
        }
      }

      async function sendNotepadChat() {
        if (!window.AIChecker || !activeAiSession || !chatInputEl || !chatLogEl) return;
        const msg = chatInputEl.value.trim();
        if (!msg) return;
        chatInputEl.value = "";
        chatLogEl.insertAdjacentHTML("beforeend", `<div class="ai-msg is-user">${escape(msg)}</div>`);
        const pending = document.createElement("div");
        pending.className = "ai-msg is-model is-pending";
        pending.textContent = "Thinking…";
        chatLogEl.appendChild(pending);
        chatLogEl.scrollTop = chatLogEl.scrollHeight;
        if (chatSendBtn) chatSendBtn.disabled = true;
        try {
          const reply = await window.AIChecker.followUp(activeAiSession, msg);
          pending.classList.remove("is-pending");
          pending.innerHTML = window.AIChecker.inline(reply);
        } catch (err) {
          pending.classList.remove("is-pending");
          pending.classList.add("is-err");
          pending.textContent = err.message;
        } finally {
          if (chatSendBtn) chatSendBtn.disabled = false;
          chatLogEl.scrollTop = chatLogEl.scrollHeight;
        }
      }

      function refreshSavedIndicators() {
        const full = noteEl.value;
        for (const bar of root.querySelectorAll("[data-note-step]")) {
          const idx = Number(bar.dataset.noteStep);
          const saved = hasStepNote(full, idx + 1);
          bar.classList.toggle("is-saved", saved);
          const badge = bar.querySelector(".step-note-badge");
          if (badge) badge.hidden = !saved;
          const btn = bar.querySelector(".step-note-btn");
          if (btn) {
            btn.classList.toggle("is-saved", saved);
            btn.textContent = saved ? "Edit note" : "Open notepad";
          }
        }
        for (const pill of root.querySelectorAll(".finish-note-pill")) {
          const idx = Number(pill.dataset.openNotepad);
          const saved = hasStepNote(full, idx + 1);
          pill.classList.toggle("is-saved", saved);
          const st = pill.querySelector(".pill-state");
          if (st) st.textContent = saved ? "✓ Saved" : "+ Add";
        }
        if (previewEl) {
          previewEl.textContent = full.trim() || "(No notes saved for this lesson yet.)";
        }
      }

      function syncFromPopup() {
        if (activeStepIdx === null) return;
        const stepNum = activeStepIdx + 1;
        const stepTitle = guide.practice[activeStepIdx]?.title || `Step ${stepNum}`;
        const stepPrompt = prompts[activeStepIdx]?.prompt || "";
        noteEl.value = upsertStepNote(noteEl.value, stepNum, stepTitle, textEl.value, stepPrompt);
        noteEl.dispatchEvent(new Event("input", {bubbles: true}));
        statusEl.textContent = textEl.value.trim()
          ? `Saved under "### Step ${stepNum}" in this lesson's notes.`
          : `Step ${stepNum} note cleared.`;
        refreshSavedIndicators();
        if (window.FloatingNotebook) window.FloatingNotebook.refresh();
      }

      function openNotepad(stepIdx, trigger = null) {
        const spec = prompts[stepIdx];
        const part = guide.practice[stepIdx];
        if (!spec || !part) return;
        const wasHidden = dialog.hidden;
        activeStepIdx = stepIdx;
        activeTrigger = trigger;
        resetNotepadAI();
        const stepNum = stepIdx + 1;
        kickerEl.textContent = `${d.title} · Step ${stepNum} of ${guide.practice.length}`;
        titleEl.innerHTML = inline(part.title);
        guidanceEl.innerHTML = inline(spec.guidance);
        labelEl.textContent = `Your note for Step ${stepNum}`;
        templateBtn.hidden = !spec.template;
        textEl.value = extractStepNote(noteEl.value, stepNum);
        statusEl.textContent = textEl.value.trim()
          ? `Loaded from your saved Step ${stepNum} note. Changes auto-save.`
          : "Auto-saved to this lesson's notes as you type.";
        refreshSavedIndicators();
        dialog.hidden = false;
        if (wasHidden && !dialog.style.left) dockNotepadLeft();
        clampNotepadInViewport();
        textEl.focus();
      }

      function closeNotepad() {
        dialog.hidden = true;
        if (activeTrigger && typeof activeTrigger.focus === "function") activeTrigger.focus();
      }

      // Dragging support on the notepad header
      const dragHandle = dialog.querySelector("[data-notepad-drag]");
      if (dragHandle) {
        let dragState = null;
        dragHandle.addEventListener("pointerdown", e => {
          if (e.target.closest("button")) return;
          const rect = dialog.getBoundingClientRect();
          dialog.style.left = `${rect.left}px`;
          dialog.style.top = `${rect.top}px`;
          dialog.style.right = "auto";
          dragState = {dx: e.clientX - rect.left, dy: e.clientY - rect.top, pid: e.pointerId};
          dragHandle.setPointerCapture?.(e.pointerId);
          dialog.classList.add("is-dragging");
          e.preventDefault();
        });
        dragHandle.addEventListener("pointermove", e => {
          if (!dragState) return;
          const maxLeft = Math.max(8, window.innerWidth - 140);
          const maxTop = Math.max(56, window.innerHeight - 64);
          const left = Math.max(8, Math.min(e.clientX - dragState.dx, maxLeft));
          const top = Math.max(56, Math.min(e.clientY - dragState.dy, maxTop));
          dialog.style.left = `${left}px`;
          dialog.style.top = `${top}px`;
        });
        const endDrag = () => {
          if (!dragState) return;
          dragState = null;
          dialog.classList.remove("is-dragging");
        };
        dragHandle.addEventListener("pointerup", endDrag);
        dragHandle.addEventListener("pointercancel", endDrag);
      }

      for (const btn of root.querySelectorAll("[data-open-notepad]")) {
        btn.onclick = () => openNotepad(Number(btn.dataset.openNotepad), btn);
      }
      for (const btn of dialog.querySelectorAll("[data-close-notepad]")) {
        btn.onclick = closeNotepad;
      }
      for (const btn of dialog.querySelectorAll("[data-dock-notepad]")) {
        btn.onclick = dockNotepadLeft;
      }
      dialog.addEventListener("keydown", event => {
        if (event.key === "Escape" && !dialog.hidden) {
          event.stopPropagation();
          closeNotepad();
        }
      });
      textEl.oninput = syncFromPopup;
      templateBtn.onclick = () => {
        if (activeStepIdx === null) return;
        const tpl = prompts[activeStepIdx]?.template;
        if (!tpl) return;
        textEl.value = textEl.value.trim() ? `${textEl.value.replace(/\s+$/, "")}\n\n${tpl}` : tpl;
        syncFromPopup();
        textEl.focus();
      };
      if (aiBtn) aiBtn.onclick = runNotepadAI;
      if (aiMenuBtn && window.AIChecker) {
        aiMenuBtn.onclick = () => window.AIChecker.openSettings({
          payload: textEl.value.trim() ? currentNotePayload() : null,
          onDone: action => {
            if (action === "copied") {
              statusEl.textContent = "Verification prompt copied ✓ — paste it into any AI chat.";
              notice("Copied lesson-aware verification prompt.");
            }
          }
        });
      }
      if (chatCloseBtn) chatCloseBtn.onclick = () => showChatPane(false);
      if (chatSendBtn) chatSendBtn.onclick = sendNotepadChat;
      if (chatInputEl) {
        chatInputEl.addEventListener("keydown", e => {
          if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendNotepadChat(); }
        });
      }
      if (aiVerdictEl) {
        aiVerdictEl.addEventListener("click", e => {
          if (e.target.closest("[data-notepad-open-chat]")) {
            showChatPane(chatPane ? chatPane.hidden : true);
          } else if (e.target.closest("[data-notepad-copy-prompt]") && window.AIChecker) {
            const p = currentNotePayload();
            if (p) window.AIChecker.copyPrompt(p).then(() => notice("Copied verification prompt to clipboard.")).catch(() => {});
          }
        });
      }
      noteEl.addEventListener("input", refreshSavedIndicators);
    }

    // Interactive fill-in worksheet tables (auto-saved in localStorage + cell-level check + 1-click copy into step note)
    for (const card of root.querySelectorAll("[data-ws-table]")) {
      const [dayId, stepStr] = card.dataset.wsTable.split(":");
      const stepIdx = Number(stepStr);
      const statusEl = card.querySelector("[data-ws-status]");
      const feedbackEl = card.querySelector("[data-ws-feedback]");
      const checkBtn = card.querySelector("[data-ws-check]");
      const tblSpec = guides[d.id]?.practice?.[stepIdx]?.worksheetTable;
      const parseCellNum = raw => {
        const cleaned = String(raw ?? "").replace(/,/g, "").replace(/\b(?:bytes?|b|floats?|ints?|elements?)\b/gi, "").trim();
        if (!cleaned) return NaN;
        const n = Number(cleaned);
        return Number.isFinite(n) ? n : NaN;
      };
      const saveAll = () => {
        const data = {};
        for (const inp of card.querySelectorAll("input.ws-cell-input")) {
          if (inp.value.trim()) data[`${inp.dataset.r}:${inp.dataset.c}`] = inp.value;
        }
        try { window.localStorage.setItem(worksheetTableKey(dayId, stepIdx), JSON.stringify(data)); } catch {}
        if (statusEl) statusEl.textContent = "Saved in this browser.";
      };
      card.addEventListener("input", e => {
        if (e.target.matches("input.ws-cell-input")) {
          e.target.classList.remove("is-ok", "is-bad");
          saveAll();
        }
      });
      if (checkBtn && tblSpec?.answers) {
        checkBtn.onclick = () => {
          const misses = [];
          let total = 0, correct = 0;
          for (const inp of card.querySelectorAll("input.ws-cell-input")) {
            const r = Number(inp.dataset.r), c = Number(inp.dataset.c);
            const expected = tblSpec.answers?.[r]?.[c - 1];
            if (expected === undefined || expected === null) continue;
            total++;
            const got = parseCellNum(inp.value);
            const ok = Number.isFinite(got) && Math.abs(got - expected) <= 1e-6;
            inp.classList.toggle("is-ok", ok);
            inp.classList.toggle("is-bad", !ok);
            if (ok) {
              correct++;
            } else {
              const rowLabel = tblSpec.rows?.[r] || `Row ${r + 1}`;
              const colLabel = tblSpec.columns?.[c] || `Col ${c}`;
              const why = tblSpec.explanations?.[r]?.[c - 1] || `Check your calculation for ${rowLabel} (${colLabel}).`;
              misses.push(`<li><strong>${escape(rowLabel)} · ${escape(colLabel)}:</strong> ${inline(why)}</li>`);
            }
          }
          if (feedbackEl) {
            feedbackEl.hidden = false;
            if (!misses.length) {
              feedbackEl.className = "ws-feedback is-ok";
              feedbackEl.innerHTML = `<p><strong>✓ All ${total} cells match.</strong> You can click <strong>Copy to Step ${stepIdx + 1} note</strong> above to save the table in your notes.</p>`;
              checkBtn.textContent = "Check table";
            } else {
              feedbackEl.className = "ws-feedback is-bad";
              feedbackEl.innerHTML = `<p><strong>${correct} of ${total} cells correct.</strong> Fix the highlighted red cell${misses.length === 1 ? "" : "s"} and click <strong>Check again</strong>:</p><ul>${misses.join("")}</ul>`;
              checkBtn.textContent = "Check again";
            }
          }
        };
      }
      const resetBtn = card.querySelector("[data-ws-reset]");
      if (resetBtn) {
        resetBtn.onclick = () => {
          for (const inp of card.querySelectorAll("input.ws-cell-input")) {
            inp.value = "";
            inp.classList.remove("is-ok", "is-bad");
          }
          try { window.localStorage.removeItem(worksheetTableKey(dayId, stepIdx)); } catch {}
          if (feedbackEl) { feedbackEl.hidden = true; feedbackEl.innerHTML = ""; }
          if (checkBtn) checkBtn.textContent = "Check table";
          if (statusEl) statusEl.textContent = "Cleared.";
        };
      }
      const copyBtn = card.querySelector("[data-ws-copy]");
      if (copyBtn) {
        copyBtn.onclick = () => {
          const rows = Array.from(card.querySelectorAll("tbody tr")).map(tr => {
            const label = tr.querySelector("th")?.textContent?.trim() || "";
            const vals = Array.from(tr.querySelectorAll("input.ws-cell-input")).map(i => i.value.trim() || "—");
            return `- ${label}: ${vals.join(" | ")}`;
          });
          const summary = rows.join("\n");
          const noteBox = root.querySelector("#note");
          const part = guides[d.id]?.practice?.[stepIdx];
          const spec = stepNotePrompts(d.id)[stepIdx];
          if (noteBox && part) {
            const existing = extractStepNote(noteBox.value, stepIdx + 1);
            const nextText = existing.trim() ? `${existing.trim()}\n\n${summary}` : summary;
            noteBox.value = upsertStepNote(noteBox.value, stepIdx + 1, part.title, nextText, spec?.prompt || "");
            noteBox.dispatchEvent(new Event("input", {bubbles: true}));
            if (window.FloatingNotebook) window.FloatingNotebook.refresh();
            notice(`Copied table into Step ${stepIdx + 1} note.`);
          }
        };
      }
    }

    // Open non-blocking draggable/resizable floating notebook panel (from prior-note buttons or rail button)
    for (const btn of root.querySelectorAll("[data-open-prior-note]")) {
      btn.onclick = () => {
        if (window.FloatingNotebook) {
          window.FloatingNotebook.open(btn.dataset.openPriorNote, Number(btn.dataset.priorStep) || 0);
        }
      };
    }
    for (const btn of root.querySelectorAll("[data-open-floating-nb]")) {
      btn.onclick = () => {
        if (window.FloatingNotebook) window.FloatingNotebook.open(d.id, 0);
      };
    }

    const tabs = Array.from(root.querySelectorAll("[data-stage]"));

    function switchTo(key, focusTab = false) {
      const target = key === "notes" ? "finish" : key === "checkpoint" ? "practice" : key;
      try { window.sessionStorage.setItem(sectionKey(d.id), target); } catch {}
      for (const tab of tabs) {
        const active = tab.dataset.stage === target;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        root.querySelector("#part-" + tab.dataset.stage).hidden = !active;
      }
      const tab = tabs.find(el => el.dataset.stage === target);
      if (key === "notes") { root.querySelector("#note").focus(); return; }
      if (key === "checkpoint") {
        const heading = root.querySelector("#ink-checkpoint");
        heading.focus({preventScroll: true});
        heading.scrollIntoView({block: "start"});
        return;
      }
      if (focusTab) tab.focus({preventScroll: true});
      window.scrollTo({top: 0, left: 0, behavior: "instant"});
    }

    tabs.forEach((tab, i) => {
      tab.onclick = () => switchTo(tab.dataset.stage, true);
      tab.onkeydown = event => {
        const destination = {ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1}[event.key];
        if (destination === undefined) return;
        event.preventDefault();
        switchTo(tabs[destination].dataset.stage, true);
      };
    });

    for (const btn of root.querySelectorAll("[data-go]")) btn.onclick = () => switchTo(btn.dataset.go, true);

    if (d.id === "0/4") {
      bindInkWorksheet(root, guides[d.id].checkpoint);
      let started = 0;
      const nextWorker = root.querySelector("#worker-next"), reset = root.querySelector("#worker-reset");
      function show(count) {
        started = count;
        root.querySelector("#worker-frame").innerHTML = workerFrame(started);
        root.querySelector("#worker-status").innerHTML = workerStatus(started);
        nextWorker.disabled = started === traceWorkers;
        reset.disabled = started === 0;
      }
      nextWorker.onclick = () => show(Math.min(started + 1, traceWorkers));
      reset.onclick = () => show(0);
    }

    for (const btn of root.querySelectorAll("[data-frame]")) btn.onclick = () => {
      root.querySelector("#frame-result").innerHTML = frames(Number(btn.dataset.frame));
      root.querySelectorAll("[data-frame]").forEach(other => other.setAttribute("aria-pressed", String(other === btn)));
    };

    for (const btn of root.querySelectorAll("[data-digitrow]")) btn.onclick = () => {
      root.querySelector("#digit-row").innerHTML = digitReadout(Number(btn.dataset.digitrow));
      root.querySelectorAll("[data-digitrow]").forEach(other => other.setAttribute("aria-pressed", String(other === btn)));
    };

    for (const fig of root.querySelectorAll("[data-cosine-widget]")) {
      let presetIdx = 0;
      const slider = fig.querySelector("[data-cos-scale]");
      const refresh = () => updateCosineWidget(fig, presetIdx, Number(slider?.value || 1));
      refresh();
      for (const btn of fig.querySelectorAll("[data-cosine-preset]")) btn.onclick = () => {
        presetIdx = Number(btn.dataset.cosinePreset);
        refresh();
      };
      if (slider) slider.oninput = refresh;
    }

    for (const fig of root.querySelectorAll("[data-edge-tile-widget]")) {
      updateEdgeTileWidget(fig, 1, 0);
      for (const btn of fig.querySelectorAll("[data-et-tx]")) btn.onclick = () => {
        updateEdgeTileWidget(fig, Number(btn.dataset.etTx), Number(btn.dataset.etTy));
      };
    }

    for (const fig of root.querySelectorAll("[data-reg-reuse-widget]")) {
      updateRegisterReuseWidget(fig, 1);
      for (const btn of fig.querySelectorAll("[data-rr-step]")) btn.onclick = () => {
        updateRegisterReuseWidget(fig, Number(btn.dataset.rrStep));
      };
    }

    for (const fig of root.querySelectorAll("[data-csr-widget]")) {
      let matrix = CSR_DEFAULT_MATRIX.map(r => r.slice());
      let activeRow = 2;
      const sync = () => updateCsrWidget(fig, matrix, activeRow);
      sync();
      fig.addEventListener("click", e => {
        const rowBtn = e.target.closest("[data-csr-row]");
        if (rowBtn) {
          activeRow = Number(rowBtn.dataset.csrRow);
          sync();
          return;
        }
        const cellBtn = e.target.closest("[data-csr-cell]");
        if (cellBtn) {
          const r = Number(cellBtn.dataset.r), c = Number(cellBtn.dataset.c);
          matrix[r][c] = matrix[r][c] === 0 ? CSR_TOGGLE_VALS[r][c] : 0;
          activeRow = r;
          sync();
          return;
        }
        if (e.target.closest("[data-csr-reset]")) {
          matrix = CSR_DEFAULT_MATRIX.map(r => r.slice());
          activeRow = 2;
          sync();
        }
      });
    }

    for (const fig of root.querySelectorAll("[data-gemm-widget]")) {
      updateGemmWidget(fig, 1, 2, null);
      for (const cell of fig.querySelectorAll(".gemm-cell")) cell.onclick = () => {
        const m = cell.dataset.gemm, r = Number(cell.dataset.r), c = Number(cell.dataset.c);
        const curQ = Number(fig.dataset.q || 1), curG = Number(fig.dataset.g || 2);
        if (m === "C") updateGemmWidget(fig, r, c, null);
        else if (m === "A") updateGemmWidget(fig, r, curG, c);
        else updateGemmWidget(fig, curQ, c, r);
      };
    }

    for (const btn of root.querySelectorAll("[data-clip]")) btn.onclick = async () => {
      const code = btn.closest(".lesson-snippet").querySelector("pre code");
      try {
        await navigator.clipboard.writeText(code.textContent);
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
        if (!document.execCommand("copy")) { notice("Text selected — press Ctrl+C to copy."); return; }
        selection.removeAllRanges();
      }
      const prev = btn.textContent;
      btn.textContent = "Copied ✓";
      setTimeout(() => { btn.textContent = prev; }, 1600);
      notice("Copied to clipboard.");
    };

    const cleanups = [];
    for (const box of root.querySelectorAll("[data-embed-step]")) {
      const spec = STEP_EMBEDS[d.id]?.[Number(box.dataset.embedStep)];
      const body = box.querySelector(".step-embed-body");
      if (!spec || !body) continue;
      switch (spec.kind) {
        case "chain":
          if (typeof AlgebraBench !== "undefined") AlgebraBench.mountChain(body, {initialDims: spec.dims});
          break;
        case "tile":
          if (typeof AlgebraBench !== "undefined") AlgebraBench.mountTile(body, {shape: spec.shape, tile: spec.tile});
          break;
        case "digits":
          if (typeof globalThis.mountDigits === "function") globalThis.mountDigits(body, {embedded: true});
          break;
        case "cloth":
          if (typeof mountCloth === "function") cleanups.push(mountCloth(body, {showCompare: spec.showCompare}));
          break;
      }
    }

    for (const btn of root.querySelectorAll("[data-copy-text]")) btn.onclick = async () => {
      const text = btn.dataset.copyText;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        notice("Copy this command: " + text);
        return;
      }
      const prev = btn.textContent;
      btn.textContent = "Copied ✓";
      setTimeout(() => { btn.textContent = prev; }, 1600);
      notice("Copied Course PowerShell open command.");
    };
    return () => cleanups.forEach(fn => { try { fn(); } catch {} });
  }

  return {view, bind, optionalChallenge, _stepNoteHelpers: {parseNoteBlocks, splitPromptLine, extractStepNote, upsertStepNote, hasStepNote}};
})();
