const Portfolio = (() => {
  "use strict";
  const projectRoute = id => "#publication/" + id;
  const example = "labs/publication-example/index.html";

  function fieldsOf(brief) {
    if (window.PublicationExport?.allFields) return window.PublicationExport.allFields(brief);
    if (Array.isArray(brief?.stages)) return brief.stages.flatMap(s => s.fields || []);
    return Array.isArray(brief?.fields) ? brief.fields : [];
  }

  function inline(text, esc) {
    const codes = [];
    return esc(text)
      .replace(/`([^`\n]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`)
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=[^\w*]|$)/g, "$1<em>$2</em>")
      .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  }

  function draft(id, input) {
    const brief = window.PUBLICATION_BRIEFS[id];
    if (!brief || !input || typeof input !== "object") return {};
    const keys = Array.from(new Set([
      "title",
      ...(brief.envKey ? [brief.envKey] : []),
      ...fieldsOf(brief).map(f => f.key)
    ]));
    const pairs = keys
      .filter(key => typeof input[key] === "string" && input[key].trim())
      .map(key => [key, input[key]]);
    return Object.fromEntries(pairs);
  }

  function checkpoint(d, {esc, link}) {
    const brief = window.PUBLICATION_BRIEFS[d.id];
    if (!brief) return "";
    const dial = window.EffortDial ? ` · ${window.EffortDial.render(brief.minutes, {showLabel: true})}` : "";
    return `<section class="panel tint"><p class="kicker pub-kicker">Optional portfolio milestone${dial}</p>
      <h2>${esc(brief.title)}</h2><p>${esc(brief.pitch)}</p>
      <p>${link(projectRoute(d.id), "Build this case study →")}</p></section>`;
  }

  function listing({rec, byId, link, esc}) {
    return `<section class="section panel"><h2>Portfolio milestones</h2>
      <p>Turn a checkpoint into a short public case study. Open a draft here or from the checkpoint itself.</p>
      <ul class="links">${Object.entries(window.PUBLICATION_BRIEFS).map(([id, brief]) => {
        const d = byId.get(id);
        const count = Object.keys(draft(id, rec(d).publication)).length;
        const meta = count
          ? `<small class="dim">· draft started</small>`
          : (window.EffortDial ? window.EffortDial.render(brief.minutes) : "");
        return `<li>Week ${d.wi} · ${link(projectRoute(id), brief.title)} ${meta}</li>`;
      }).join("")}</ul></section>`;
  }

  // --- Structured Markdown table <-> real interactive table editor ---
  function sanitizeCell(val) {
    return String(val ?? "").replace(/\|/g, "/").replace(/\r?\n/g, " ").trim();
  }

  function tableToMarkdown(columns, rows, notes) {
    const cleanRows = rows.filter(r => r.some(c => String(c ?? "").trim()));
    const hasData = cleanRows.some(r => r.slice(1).some(c => String(c ?? "").trim()));
    const noteText = String(notes ?? "").trim();
    if (!hasData && !noteText) return "";
    const parts = [];
    if (hasData) {
      const header = `| ${columns.map(sanitizeCell).join(" | ")} |`;
      const sep = `| ${columns.map((_, idx) => idx === 0 ? "---" : "---:").join(" | ")} |`;
      const body = cleanRows.map(r =>
        `| ${columns.map((_, idx) => sanitizeCell(r[idx] ?? "")).join(" | ")} |`
      );
      parts.push([header, sep, ...body].join("\n"));
    }
    if (noteText) parts.push(noteText);
    return parts.join("\n\n");
  }

  function parseMarkdownTable(raw, field) {
    const cols = field.columns || [];
    const fallbackRows = (field.defaultRows || []).map(r => cols.map((_, i) => r[i] ?? ""));
    const text = String(raw || "").trim();
    if (!text) return { rows: fallbackRows, notes: "" };

    const lines = text.split(/\r?\n/);
    const rows = [];
    const noteLines = [];
    let inTable = false;
    let sawSep = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (/^\|.*\|$/.test(trimmed)) {
        const cells = trimmed.slice(1, -1).split("|").map(s => s.trim());
        if (!inTable) {
          inTable = true;
          continue; // skip header row
        }
        if (!sawSep && cells.every(c => /^:?-{2,}:?$/.test(c))) {
          sawSep = true;
          continue;
        }
        rows.push(cols.map((_, i) => cells[i] ?? ""));
      } else {
        if (inTable) inTable = false;
        noteLines.push(line);
      }
    }

    return {
      rows: rows.length ? rows : fallbackRows,
      notes: noteLines.join("\n").trim()
    };
  }

  function firstNumber(str) {
    const m = String(str ?? "").match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }

  // --- Auto-parse runs.txt locally in browser ---
  function parseWeek2Runs(raw) {
    const text = String(raw || "").replace(/\r\n?/g, "\n");
    const envMatch = text.match(/^([^\n]*\bsm_\d+\b[^\n]*)/im);
    const envLine = envMatch ? envMatch[1].replace(/\s{2,}/g, " · ").trim() : "";

    const blocks = [];
    const re = /^===[^\n]*===$/gm;
    const markers = [...text.matchAll(re)];
    if (markers.length) {
      for (let i = 0; i < markers.length; i++) {
        const start = markers[i].index;
        const end = i + 1 < markers.length ? markers[i + 1].index : text.length;
        blocks.push({ label: markers[i][0].replace(/^=+\s*|\s*=+$/g, "").trim(), text: text.slice(start, end) });
      }
    } else {
      // Fallback: split on Row-major C[ headers
      const parts = text.split(/(?=^Row-major\s+C\[)/m).filter(p => /Row-major\s+C\[/.test(p));
      for (const p of parts) blocks.push({ label: "", text: p });
    }

    const timingRows = [];
    const checkRows = [];

    for (const blk of blocks) {
      const shapeM = blk.text.match(/Row-major\s+C\[(\d+),(\d+)\]\s*=\s*A\[\d+,(\d+)\][^;\n]*;\s*FP64 dot checks\s+(\d+\/\d+)/i);
      if (!shapeM) continue;
      const [, m, n, k, checks] = shapeM;
      const isDigits = /digits/i.test(blk.label) || /nearest-image label agreement/i.test(blk.text);
      const rowLabel = isDigits
        ? `digits 1797 (${m} × ${n} × ${k})`
        : `random (${m} × ${n} × ${k})`;

      const findMethod = name => {
        const escName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rm = blk.text.match(new RegExp(`^${escName}\\s+([0-9.]+)\\s+ms\\s+\\(min\\s+([0-9.]+),\\s+max\\s+([0-9.]+)\\)`, "mi"));
        return rm ? { med: rm[1], min: rm[2], max: rm[3] } : null;
      };

      const naive = findMethod("naive");
      const student = findMethod("student");
      const tile16 = findMethod("tile16");
      const cublas = findMethod("cuBLAS FP32");

      let ratio = "";
      if (naive && student) {
        const num = parseFloat(naive.med), den = parseFloat(student.med);
        if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
          ratio = `${(num / den).toFixed(2)}×`;
        }
      }

      timingRows.push([
        rowLabel,
        naive ? naive.med : "",
        student ? `${student.med} (${student.min}–${student.max})` : "",
        tile16 ? tile16.med : "",
        cublas ? cublas.med : "",
        ratio
      ]);

      const errM = blk.text.match(/^\s*student:\s+rel_L2=([^\s]+)/mi);
      // Find the nearest-image label agreement right after the student block (or any in the block)
      let labelAgree = isDigits ? "" : "n/a";
      if (isDigits) {
        const studIdx = blk.text.search(/^student\s+/mi);
        const tail = studIdx >= 0 ? blk.text.slice(studIdx) : blk.text;
        const agM = tail.match(/nearest-image label agreement\s+(\d+\/\d+)/i);
        if (agM) labelAgree = agM[1];
      }

      checkRows.push([
        rowLabel,
        checks,
        errM ? errM[1] : "",
        labelAgree
      ]);
    }

    return { envLine, timingRows, checkRows };
  }

  function parseWeek4Runs(raw) {
    const text = String(raw || "").replace(/\r\n?/g, "\n");
    const envMatch = text.match(/^([^\n]*(?:sm_\d+|NVIDIA)[^\n]*)/im);
    const envLine = envMatch ? envMatch[1].replace(/\s{2,}/g, " · ").trim() : "";

    const rows = [];
    for (const gate of ["0.25", "0.8"]) {
      const counterSec = text.match(new RegExp(`===\\s*gate\\s+${gate.replace(".", "\\.")}\\s+counter\\s*===([\\s\\S]*?)(?====|$)`, "i"))?.[1] || "";
      const beautySec = text.match(new RegExp(`===\\s*gate\\s+${gate.replace(".", "\\.")}\\s+beauty\\s*===([\\s\\S]*?)(?====|$)`, "i"))?.[1] || "";
      for (const mode of ["reference", "student"]) {
        const meanM = counterSec.match(new RegExp(`${mode}[^\\n]*?mean\\s*=\\s*([0-9.]+)[^\\n]*?max\\s*=\\s*([0-9.]+)`, "i"));
        const gpuM = beautySec.match(new RegExp(`${mode}[^\\n]*?gpu_p50_ms\\s*=\\s*([0-9.]+)[^\\n]*?gpu_p95_ms\\s*=\\s*([0-9.]+)`, "i"));
        const diffM = beautySec.match(new RegExp(`${mode}[^\\n]*?different_pixels\\s*=\\s*(\\d+)`, "i"));
        const linksStr = meanM ? `${meanM[1]} / ${meanM[2]}` : "";
        const gpuStr = gpuM ? `${gpuM[1]} / ${gpuM[2]}` : "";
        const checkStr = diffM ? `different_pixels=${diffM[1]}` : (/exact|pass/i.test(counterSec) ? "PASS" : "");
        if (linksStr || gpuStr || checkStr) {
          rows.push([`${gate} · ${mode}`, linksStr, gpuStr, checkStr]);
        }
      }
    }
    return { envLine, costRows: rows };
  }

  function stageComplete(stage, values) {
    const req = (stage.fields || []).filter(f => f.required !== false);
    if (!req.length) return false;
    return req.every(f => typeof values[f.key] === "string" && values[f.key].trim().length > 0);
  }

  function open(d, {root, h, crumb, esc, link, get, set, download, notice}) {
    const brief = window.PUBLICATION_BRIEFS[d.id];
    const stages = brief.stages || [];
    const values = get();
    const fmt = s => inline(s, esc);

    const renderPriorBar = refs => {
      if (!refs?.length) return "";
      const buttons = refs.map(ref =>
        `<button type="button" class="sub pub-note-btn" data-pub-prior="${esc(ref.id)}" data-pub-step="${Number(ref.step) || 0}">${esc(ref.label)} ↗</button>`
      ).join("");
      return `<div class="pub-prior-bar"><span class="pub-prior-kicker">Saved notes from earlier</span><div class="pub-prior-btns">${buttons}</div></div>`;
    };

    const renderCommand = (cmd, idx) => {
      if (!cmd) return "";
      return `<div class="pub-cmd-wrap">
        <div class="pub-cmd-head"><span>${esc(cmd.label)}</span><button type="button" class="pub-copy-btn" data-pub-copy="${idx}">Copy</button></div>
        <pre class="pub-cmd-code"><code>${esc(cmd.code)}</code></pre>
      </div>`;
    };

    const renderRunsImporter = stage => {
      if (!stage.runsImport || !brief.runsImport) return "";
      return `<div class="pub-import-bar">
        <div>
          <strong>Auto-fill tables &amp; GPU info from <code>runs.txt</code></strong>
          <p class="small dim">Select <code>${esc(brief.folder)}\\runs.txt</code> after running the command above — parsed locally in your browser.</p>
        </div>
        <label class="pub-import-btn">
          <span>Import runs.txt</span>
          <input type="file" accept=".txt,text/plain" data-runs-import hidden>
        </label>
      </div>
      <div class="pub-import-status small" id="pub-import-status" hidden></div>`;
    };

    const renderTableEditor = f => {
      const parsed = parseMarkdownTable(values[f.key] || "", f);
      const cols = f.columns || [];
      const rowsHtml = parsed.rows.map((row, rIdx) => `<tr>
        ${cols.map((col, cIdx) => `<td><input type="text" class="pub-cell-input ${cIdx === 0 ? "is-label" : ""}" data-tbl-key="${esc(f.key)}" data-row="${rIdx}" data-col="${cIdx}" aria-label="${esc(col)} (row ${rIdx + 1})" value="${esc(row[cIdx] ?? "")}" placeholder="${cIdx === 0 ? "Shape / workload" : "—"}"></td>`).join("")}
      </tr>`).join("");

      const notesHtml = f.notesLabel ? `
        <div class="pub-table-notes">
          <label for="pub-notes-${esc(f.key)}">${fmt(f.notesLabel)}</label>
          ${f.notesPrompt ? `<p class="small dim">${fmt(f.notesPrompt)}</p>` : ""}
          <textarea id="pub-notes-${esc(f.key)}" data-tbl-notes="${esc(f.key)}" placeholder="${esc(f.notesPlaceholder || "")}">${esc(parsed.notes)}</textarea>
        </div>` : "";

      return `<div class="study-field pub-table-field" data-table-wrap="${esc(f.key)}">
        <div class="pub-field-head">
          <label>${fmt(f.label)}</label>
          <button type="button" class="text-action pub-add-row" data-tbl-add="${esc(f.key)}">+ Add row</button>
        </div>
        <p class="small dim">${fmt(f.prompt)}</p>
        <div class="pub-table-scroll">
          <table class="pub-grid-table" data-tbl="${esc(f.key)}">
            <thead><tr>${cols.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        ${notesHtml}
      </div>`;
    };

    const renderField = f => {
      if (f.type === "table") return renderTableEditor(f);
      const val = values[f.key] || "";
      const tplBtn = f.template
        ? `<button type="button" class="text-action pub-tpl-btn" data-pub-tpl="${esc(f.key)}">Insert template</button>`
        : "";
      const control = f.type === "input"
        ? `<input id="pub-${esc(f.key)}" data-pubfield="${esc(f.key)}" aria-describedby="hint-${esc(f.key)}" placeholder="${esc(f.placeholder || "")}" value="${esc(val)}">`
        : `<textarea id="pub-${esc(f.key)}" data-pubfield="${esc(f.key)}" aria-describedby="hint-${esc(f.key)}" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea>`;
      return `<div class="study-field">
        <div class="pub-field-head"><label for="pub-${esc(f.key)}">${fmt(f.label)}</label>${tplBtn}</div>
        <p class="small dim" id="hint-${esc(f.key)}">${fmt(f.prompt)}</p>
        ${control}
      </div>`;
    };

    const renderEnvSummary = () => {
      if (!brief.envKey) return "";
      const envVal = values[brief.envKey] || "";
      return `<div class="pub-env-box">
        <div class="pub-env-head">
          <span class="pub-env-kicker">Auto-included in README.md</span>
          <button type="button" class="text-action" id="pub-env-toggle">${envVal ? "Edit" : "Add manually"}</button>
        </div>
        <p class="small" id="pub-env-display">${envVal ? `<strong>Hardware &amp; runtime:</strong> <code>${esc(envVal)}</code>` : `<span class="dim">Import <code>runs.txt</code> in Step 3 to auto-detect your GPU, CUDA runtime, and driver (or click “Add manually”).</span>`}</p>
        <input type="text" id="pub-env-input" data-pubfield="${esc(brief.envKey)}" placeholder="e.g. NVIDIA GPU · sm_... · runtime ... · driver ..." value="${esc(envVal)}" hidden>
      </div>`;
    };

    const stagesHtml = stages.map((stage, i) => {
      const done = stageComplete(stage, values);
      const isLast = i === stages.length - 1;
      const aiSplit = window.AIChecker ? window.AIChecker.renderSplitButton(`pub-ai-${i}`) : "";
      const stageActions = `<div class="pub-stage-actions">
        ${aiSplit}
        <span class="small dim" data-stage-ai-hint="${i}"></span>
      </div>
      <div class="ai-inline-wrap" data-stage-ai-verdict="${i}" hidden></div>
      <div class="ai-inline-chat" data-stage-ai-chat="${i}" hidden>
        <div class="ai-chat-log" data-stage-ai-log="${i}"></div>
        <div class="ai-chat-form">
          <input type="text" class="ai-chat-input" data-stage-ai-input="${i}" placeholder="Ask a follow-up question about this section...">
          <button type="button" class="sub" data-stage-ai-send="${i}">Send</button>
        </div>
      </div>`;

      const exportUi = isLast ? `
        ${renderEnvSummary()}
        <div class="pub-export-bar">
          <button type="button" id="download-study">Download ${esc(brief.exportFilename || "README.md")}</button>
          <span class="small dim" id="pub-save-status">Auto-saved in this browser.</span>
        </div>
        <details class="pub-preview-details" id="pub-preview-details">
          <summary>Preview exported ${esc(brief.exportFilename || "README.md")} (includes auto-generated hardware, credits &amp; replay)</summary>
          <pre class="pub-preview-pre" id="pub-preview-pre"></pre>
        </details>` : "";

      return `<section class="panel pub-stage ${done ? "is-done" : ""}" id="pub-stage-${i + 1}" data-pub-stage="${i}">
        <div class="pub-stage-head">
          <span class="pub-stage-num" aria-hidden="true">${i + 1}</span>
          <div>
            <h2>${fmt(stage.title)}</h2>
          </div>
          <span class="pub-stage-badge" data-stage-badge="${i}">${done ? "✓ Drafted" : "Step " + (i + 1)}</span>
        </div>
        <p class="pub-stage-body">${fmt(stage.body)}</p>
        ${renderPriorBar(stage.priorNotes)}
        ${renderCommand(stage.command, i)}
        ${renderRunsImporter(stage)}
        ${(stage.fields || []).map(renderField).join("")}
        ${stageActions}
        ${exportUi}
      </section>`;
    }).join("");

    const progressItems = stages.map((stage, i) => {
      const done = stageComplete(stage, values);
      return `<li class="${done ? "is-done" : ""}" data-prog-item="${i}"><a href="#pub-stage-${i + 1}" data-jump-stage="${i + 1}"><span class="pub-prog-dot">${done ? "✓" : i + 1}</span><span>${esc(stage.title)}</span></a></li>`;
    }).join("");

    const deliverablesHtml = (brief.deliverables || []).map(item =>
      `<li><code>${esc(item.file)}</code><span class="small dim"> — ${esc(item.how)}</span></li>`
    ).join("");

    const headerDial = window.EffortDial ? ` · ${window.EffortDial.render(brief.minutes, {showLabel: true})}` : "";
    root.innerHTML = crumb("#day/" + d.id, "Week " + d.wi + " checkpoint", "Portfolio") +
      `<p class="kicker pub-kicker">Optional case study${headerDial}</p><h1>${esc(brief.title)}</h1><p class="lede">${esc(brief.pitch)}</p>` +
      `<div class="layout section portfolio pub-layout">
        <div class="stack pub-stages">${stagesHtml}</div>
        <aside class="stack pub-rail">
          <section class="panel pub-progress-card">
            <h2>Case study steps</h2>
            <ol class="pub-progress-list">${progressItems}</ol>
            <button type="button" class="sub pub-rail-nb" id="pub-open-nb"><span>Open course notebook</span><span aria-hidden="true">↗</span></button>
          </section>
          <section class="panel tint pub-folder-card">
            <h2>Standalone GitHub folder</h2>
            ${brief.folder ? `<p class="pub-folder-path"><code>${esc(brief.folder)}</code></p>` : ""}
            <ul class="pub-deliverables">${deliverablesHtml}</ul>
            <p class="small dim">Push this folder as its own repo or drop it into a CUDA portfolio repo — every referenced file lives inside it.</p>
          </section>
          <section class="panel">
            <h2>Finished example</h2>
            <p class="small">See a completed digit-search write-up with its source archive and replay guide.</p>
            ${link(example, "Inspect the example study ↗")}
          </section>
        </aside>
      </div>
      <p class="section">${link("#day/" + d.id, "← Back to " + d.title)}</p>`;

    const fieldMap = new Map(fieldsOf(brief).map(f => [f.key, f]));
    const previewDetails = root.querySelector("#pub-preview-details");
    const previewPre = root.querySelector("#pub-preview-pre");
    const statusEl = root.querySelector("#pub-save-status");
    const envDisplay = root.querySelector("#pub-env-display");
    const envInput = root.querySelector("#pub-env-input");
    const envToggle = root.querySelector("#pub-env-toggle");

    function updateEnvDisplay(val) {
      if (!envDisplay) return;
      const clean = String(val || "").trim();
      envDisplay.innerHTML = clean
        ? `<strong>Hardware &amp; runtime:</strong> <code>${esc(clean)}</code>`
        : `<span class="dim">Import <code>runs.txt</code> in Step 3 to auto-detect your GPU, CUDA runtime, and driver (or click “Add manually”).</span>`;
      if (envToggle) envToggle.textContent = clean ? "Edit" : "Add manually";
    }

    function refreshProgress() {
      const cur = get();
      stages.forEach((stage, i) => {
        const done = stageComplete(stage, cur);
        const card = root.querySelector(`[data-pub-stage="${i}"]`);
        const badge = root.querySelector(`[data-stage-badge="${i}"]`);
        const prog = root.querySelector(`[data-prog-item="${i}"]`);
        if (card) card.classList.toggle("is-done", done);
        if (badge) badge.textContent = done ? "✓ Drafted" : `Step ${i + 1}`;
        if (prog) {
          prog.classList.toggle("is-done", done);
          const dot = prog.querySelector(".pub-prog-dot");
          if (dot) dot.textContent = done ? "✓" : String(i + 1);
        }
      });
      if (previewDetails?.open && previewPre) {
        previewPre.textContent = window.PublicationExport.markdown(brief, cur);
      }
    }

    // --- Interactive table sync helpers ---
    function syncTableField(key, triggeredCol = null, triggeredRowEl = null) {
      const spec = fieldMap.get(key);
      const tbl = root.querySelector(`table[data-tbl="${key}"]`);
      if (!spec || !tbl) return;

      // Auto-compute naive/student ratio when relevant columns change
      if (spec.autoRatio && triggeredRowEl && (triggeredCol === spec.autoRatio.numCol || triggeredCol === spec.autoRatio.denCol)) {
        const numInput = triggeredRowEl.querySelector(`input[data-col="${spec.autoRatio.numCol}"]`);
        const denInput = triggeredRowEl.querySelector(`input[data-col="${spec.autoRatio.denCol}"]`);
        const outInput = triggeredRowEl.querySelector(`input[data-col="${spec.autoRatio.outCol}"]`);
        if (numInput && denInput && outInput) {
          const num = firstNumber(numInput.value);
          const den = firstNumber(denInput.value);
          if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
            outInput.value = `${(num / den).toFixed(2)}×`;
          }
        }
      }

      const rows = Array.from(tbl.querySelectorAll("tbody tr")).map(tr =>
        Array.from(tr.querySelectorAll("input.pub-cell-input")).map(inp => inp.value)
      );
      const notesEl = root.querySelector(`[data-tbl-notes="${key}"]`);
      const md = tableToMarkdown(spec.columns || [], rows, notesEl ? notesEl.value : "");
      set(key, md);
      if (statusEl) statusEl.textContent = "Saved in this browser.";
      refreshProgress();
    }

    function populateTableDom(key, newRows) {
      const spec = fieldMap.get(key);
      const tbl = root.querySelector(`table[data-tbl="${key}"]`);
      if (!spec || !tbl || !newRows?.length) return;
      const cols = spec.columns || [];
      const tbody = tbl.querySelector("tbody");
      tbody.innerHTML = newRows.map((row, rIdx) => `<tr>
        ${cols.map((col, cIdx) => `<td><input type="text" class="pub-cell-input ${cIdx === 0 ? "is-label" : ""}" data-tbl-key="${esc(key)}" data-row="${rIdx}" data-col="${cIdx}" aria-label="${esc(col)} (row ${rIdx + 1})" value="${esc(row[cIdx] ?? "")}" placeholder="${cIdx === 0 ? "Shape / workload" : "—"}"></td>`).join("")}
      </tr>`).join("");
      syncTableField(key);
    }

    const pubHost = root.querySelector(".pub-layout") || root;
    pubHost.addEventListener("input", e => {
      const cell = e.target.closest("input.pub-cell-input[data-tbl-key]");
      if (cell) {
        syncTableField(cell.dataset.tblKey, Number(cell.dataset.col), cell.closest("tr"));
        return;
      }
      const tblNotes = e.target.closest("textarea[data-tbl-notes]");
      if (tblNotes) {
        syncTableField(tblNotes.dataset.tblNotes);
        return;
      }
      const field = e.target.closest("[data-pubfield]");
      if (field) {
        set(field.dataset.pubfield, field.value);
        if (field.dataset.pubfield === brief.envKey) updateEnvDisplay(field.value);
        if (statusEl) statusEl.textContent = "Saved in this browser.";
        refreshProgress();
      }
    });

    for (const btn of root.querySelectorAll("[data-tbl-add]")) {
      btn.onclick = () => {
        const key = btn.dataset.tblAdd;
        const spec = fieldMap.get(key);
        const tbl = root.querySelector(`table[data-tbl="${key}"]`);
        if (!spec || !tbl) return;
        const tbody = tbl.querySelector("tbody");
        const rIdx = tbody.querySelectorAll("tr").length;
        const cols = spec.columns || [];
        const tr = document.createElement("tr");
        tr.innerHTML = cols.map((col, cIdx) => `<td><input type="text" class="pub-cell-input ${cIdx === 0 ? "is-label" : ""}" data-tbl-key="${esc(key)}" data-row="${rIdx}" data-col="${cIdx}" aria-label="${esc(col)} (row ${rIdx + 1})" value="" placeholder="${cIdx === 0 ? "Shape / workload" : "—"}"></td>`).join("");
        tbody.appendChild(tr);
        tr.querySelector("input")?.focus();
      };
    }

    // --- Import runs.txt ---
    const importInput = root.querySelector("[data-runs-import]");
    const importStatus = root.querySelector("#pub-import-status");
    if (importInput) {
      importInput.onchange = async () => {
        const file = importInput.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          if (brief.runsImport === "week2") {
            const parsed = parseWeek2Runs(text);
            if (!parsed.timingRows.length) {
              throw new Error("Could not find compute_lab GEMM rows in this file. Pick build\\portfolio\\week2-digit-search\\runs.txt.");
            }
            populateTableDom("shapes", parsed.timingRows);
            if (parsed.checkRows.length) populateTableDom("scores", parsed.checkRows);
            if (parsed.envLine && brief.envKey) {
              set(brief.envKey, parsed.envLine);
              if (envInput) envInput.value = parsed.envLine;
              updateEnvDisplay(parsed.envLine);
            }
            if (importStatus) {
              importStatus.hidden = false;
              importStatus.className = "pub-import-status small is-ok";
              importStatus.textContent = `Imported ${parsed.timingRows.length} workloads from ${file.name}${parsed.envLine ? " + auto-detected GPU/driver info" : ""}.`;
            }
            notice?.(`Imported ${parsed.timingRows.length} workloads from ${file.name}.`);
          } else if (brief.runsImport === "week4") {
            const parsed = parseWeek4Runs(text);
            if (!parsed.costRows.length) {
              throw new Error("Could not find Sluice 09 gate rows in this file. Pick build\\portfolio\\week4-sluice09\\runs.txt.");
            }
            populateTableDom("cost", parsed.costRows);
            if (parsed.envLine && brief.envKey) {
              set(brief.envKey, parsed.envLine);
              if (envInput) envInput.value = parsed.envLine;
              updateEnvDisplay(parsed.envLine);
            }
            if (importStatus) {
              importStatus.hidden = false;
              importStatus.className = "pub-import-status small is-ok";
              importStatus.textContent = `Imported ${parsed.costRows.length} rows from ${file.name}.`;
            }
            notice?.(`Imported ${parsed.costRows.length} rows from ${file.name}.`);
          }
          refreshProgress();
        } catch (err) {
          if (importStatus) {
            importStatus.hidden = false;
            importStatus.className = "pub-import-status small is-err";
            importStatus.textContent = err.message;
          }
        } finally {
          importInput.value = "";
        }
      };
    }

    if (envToggle && envInput) {
      envToggle.onclick = () => {
        envInput.hidden = !envInput.hidden;
        if (!envInput.hidden) envInput.focus();
      };
    }

    for (const btn of root.querySelectorAll("[data-pub-tpl]")) {
      btn.onclick = () => {
        const key = btn.dataset.pubTpl;
        const spec = fieldMap.get(key);
        const input = root.querySelector(`[data-pubfield="${key}"]`);
        if (!spec?.template || !input) return;
        input.value = input.value.trim() ? `${input.value.replace(/\s+$/, "")}\n\n${spec.template}` : spec.template;
        set(key, input.value);
        refreshProgress();
        input.focus();
      };
    }

    for (const btn of root.querySelectorAll("[data-pub-copy]")) {
      btn.onclick = async () => {
        const idx = Number(btn.dataset.pubCopy);
        const code = stages[idx]?.command?.code;
        if (!code) return;
        try {
          await navigator.clipboard.writeText(code);
          btn.textContent = "Copied ✓";
          setTimeout(() => { btn.textContent = "Copy"; }, 1600);
          notice?.("Copied PowerShell command.");
        } catch {
          btn.textContent = "Select & copy";
        }
      };
    }

    for (const btn of root.querySelectorAll("[data-pub-prior]")) {
      btn.onclick = () => {
        if (window.FloatingNotebook) {
          window.FloatingNotebook.open(btn.dataset.pubPrior, Number(btn.dataset.pubStep) || 0);
        }
      };
    }

    const openNbBtn = root.querySelector("#pub-open-nb");
    if (openNbBtn) {
      openNbBtn.onclick = () => {
        if (window.FloatingNotebook) window.FloatingNotebook.open(d.id, 0);
      };
    }

    for (const a of root.querySelectorAll("[data-jump-stage]")) {
      a.onclick = e => {
        e.preventDefault();
        const target = root.querySelector(`#pub-stage-${a.dataset.jumpStage}`);
        target?.scrollIntoView({behavior: "smooth", block: "start"});
      };
    }

    if (previewDetails && previewPre) {
      previewDetails.addEventListener("toggle", () => {
        if (previewDetails.open) {
          previewPre.textContent = window.PublicationExport.markdown(brief, get());
        }
      });
    }

    // --- Per-stage Check with AI + inline follow-up chat ---
    if (window.AIChecker) {
      const stageSessions = new Map();
      stages.forEach((stage, i) => {
        const aiBtn = root.querySelector(`#pub-ai-${i}-btn`);
        const aiMenu = root.querySelector(`#pub-ai-${i}-menu`);
        const verdictEl = root.querySelector(`[data-stage-ai-verdict="${i}"]`);
        const chatWrap = root.querySelector(`[data-stage-ai-chat="${i}"]`);
        const chatLog = root.querySelector(`[data-stage-ai-log="${i}"]`);
        const chatInput = root.querySelector(`[data-stage-ai-input="${i}"]`);
        const chatSend = root.querySelector(`[data-stage-ai-send="${i}"]`);
        const hintEl = root.querySelector(`[data-stage-ai-hint="${i}"]`);

        const stageDraftText = () => {
          const cur = get();
          return (stage.fields || [])
            .map(f => cur[f.key] ? `### ${f.label}\n${cur[f.key]}` : "")
            .filter(Boolean)
            .join("\n\n");
        };

        const buildPayload = () => ({
          kind: "portfolio",
          day: d,
          brief,
          stage,
          stageIdx: i,
          draft: stageDraftText(),
          allDraft: get()
        });

        async function runCheck() {
          const text = stageDraftText();
          if (!text.trim()) {
            if (hintEl) hintEl.textContent = "Fill in this step first, then click Check with AI.";
            return;
          }
          if (hintEl) hintEl.textContent = "";
          const payload = buildPayload();
          const settings = window.AIChecker.getSettings();
          if (settings.mode === "copy") {
            try {
              await window.AIChecker.copyPrompt(payload);
              notice?.("Copied verification prompt.");
              if (hintEl) hintEl.textContent = "Prompt copied ✓";
            } catch {}
            return;
          }
          if (settings.mode === "unset" || !settings.apiKey) {
            window.AIChecker.openSettings({
              payload,
              onDone: (action, saved) => {
                if (action === "copied") {
                  notice?.("Copied verification prompt.");
                  if (hintEl) hintEl.textContent = "Prompt copied ✓";
                } else if (action === "saved" && saved?.apiKey && saved?.mode === "api") {
                  runCheck();
                }
              }
            });
            return;
          }
          if (aiBtn) { aiBtn.disabled = true; aiBtn.textContent = "Checking…"; }
          if (verdictEl) {
            verdictEl.hidden = false;
            verdictEl.innerHTML = `<div class="ai-verdict is-loading">Checking with ${esc(window.AIChecker.activeModelLabel(settings.model))}…</div>`;
          }
          try {
            const res = await window.AIChecker.verify(payload);
            stageSessions.set(i, res);
            const good = res.verdict === "good";
            const modelLabel = window.AIChecker.activeModelLabel(res.model);
            if (verdictEl) {
              verdictEl.innerHTML = `<div class="ai-verdict ${good ? "is-good" : "is-revise"}">
                <div class="ai-verdict-head">
                  <strong>${good ? "✓ Good job" : "Revise"}</strong>
                  <span class="ai-model-tag">${esc(modelLabel)}</span>
                </div>
                <p>${window.AIChecker.inline(res.feedback)}</p>
                <div class="ai-verdict-actions">
                  <button type="button" class="text-action" data-pub-chat-toggle="${i}">${good ? "Ask a follow-up" : "Discuss with AI"}</button>
                  <button type="button" class="text-action" data-pub-copy-prompt="${i}">Copy prompt</button>
                </div>
              </div>`;
            }
            if (chatLog) chatLog.innerHTML = "";
            if (chatWrap) chatWrap.hidden = good;
          } catch (err) {
            if (verdictEl) {
              verdictEl.innerHTML = `<div class="ai-verdict is-err">
                <div class="ai-verdict-head"><strong>Could not verify</strong></div>
                <p>${esc(err.message)}</p>
                <div class="ai-verdict-actions"><button type="button" class="text-action" data-pub-copy-prompt="${i}">Copy verification prompt instead</button></div>
              </div>`;
            }
          } finally {
            if (aiBtn) { aiBtn.disabled = false; window.AIChecker.syncAllButtons(); }
          }
        }

        async function sendChat() {
          const session = stageSessions.get(i);
          if (!session || !chatInput || !chatLog) return;
          const msg = chatInput.value.trim();
          if (!msg) return;
          chatInput.value = "";
          chatLog.insertAdjacentHTML("beforeend", `<div class="ai-msg is-user">${esc(msg)}</div>`);
          const pending = document.createElement("div");
          pending.className = "ai-msg is-model is-pending";
          pending.textContent = "Thinking…";
          chatLog.appendChild(pending);
          chatLog.scrollTop = chatLog.scrollHeight;
          if (chatSend) chatSend.disabled = true;
          try {
            const reply = await window.AIChecker.followUp(session, msg);
            pending.classList.remove("is-pending");
            pending.innerHTML = window.AIChecker.inline(reply);
          } catch (err) {
            pending.classList.remove("is-pending");
            pending.classList.add("is-err");
            pending.textContent = err.message;
          } finally {
            if (chatSend) chatSend.disabled = false;
            chatLog.scrollTop = chatLog.scrollHeight;
          }
        }

        if (aiBtn) aiBtn.onclick = runCheck;
        if (aiMenu) {
          aiMenu.onclick = () => window.AIChecker.openSettings({
            payload: stageDraftText().trim() ? buildPayload() : null,
            onDone: action => {
              if (action === "copied") {
                notice?.("Copied verification prompt.");
                if (hintEl) hintEl.textContent = "Prompt copied ✓";
              }
            }
          });
        }
        if (verdictEl) {
          verdictEl.addEventListener("click", e => {
            if (e.target.closest(`[data-pub-chat-toggle="${i}"]`) && chatWrap) {
              chatWrap.hidden = !chatWrap.hidden;
              if (!chatWrap.hidden) chatInput?.focus();
            } else if (e.target.closest(`[data-pub-copy-prompt="${i}"]`)) {
              window.AIChecker.copyPrompt(buildPayload()).then(() => notice?.("Copied verification prompt.")).catch(() => {});
            }
          });
        }
        if (chatSend) chatSend.onclick = sendChat;
        if (chatInput) {
          chatInput.addEventListener("keydown", e => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); }
          });
        }
      });
    }

    root.querySelector("#download-study").onclick = () => {
      const current = get();
      download(window.PublicationExport.markdown(brief, current),
        window.PublicationExport.filename(brief, current), "text/markdown;charset=utf-8");
      notice?.(`Downloaded ${window.PublicationExport.filename(brief, current)}.`);
    };
  }

  return {draft, checkpoint, listing, open, _helpers: {tableToMarkdown, parseMarkdownTable, parseWeek2Runs, parseWeek4Runs}};
})();
