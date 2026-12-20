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
    const keys = Array.from(new Set(["title", ...fieldsOf(brief).map(f => f.key)]));
    const pairs = keys
      .filter(key => typeof input[key] === "string" && input[key].trim())
      .map(key => [key, input[key]]);
    return Object.fromEntries(pairs);
  }

  function checkpoint(d, {esc, link}) {
    const brief = window.PUBLICATION_BRIEFS[d.id];
    if (!brief) return "";
    return `<section class="panel tint"><p class="kicker">Optional portfolio milestone · ${brief.minutes} min</p>
      <h2>${esc(brief.title)}</h2><p>${esc(brief.pitch)}</p>
      <p>${link(projectRoute(d.id), "Build this case study →")}</p></section>`;
  }

  function listing({rec, byId, link, esc}) {
    return `<section class="section panel"><h2>Portfolio milestones</h2>
      <p>Turn a checkpoint into a short public case study. Open a draft here or from the checkpoint itself.</p>
      <ul class="links">${Object.entries(window.PUBLICATION_BRIEFS).map(([id, brief]) => {
        const d = byId.get(id);
        const count = Object.keys(draft(id, rec(d).publication)).length;
        return `<li>Week ${d.wi} · ${link(projectRoute(id), brief.title)} <small class="dim">${esc(count ? "· draft started" : "· " + brief.minutes + " min")}</small></li>`;
      }).join("")}</ul></section>`;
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

    const renderField = f => {
      const val = values[f.key] || "";
      const tplBtn = f.template
        ? `<button type="button" class="text-action pub-tpl-btn" data-pub-tpl="${esc(f.key)}">Insert template</button>`
        : "";
      const control = f.kind === "input"
        ? `<input id="pub-${esc(f.key)}" data-pubfield="${esc(f.key)}" aria-describedby="hint-${esc(f.key)}" placeholder="${esc(f.placeholder || "")}" value="${esc(val)}">`
        : `<textarea id="pub-${esc(f.key)}" data-pubfield="${esc(f.key)}" aria-describedby="hint-${esc(f.key)}" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea>`;
      return `<div class="study-field">
        <div class="pub-field-head"><label for="pub-${esc(f.key)}">${fmt(f.label)}</label>${tplBtn}</div>
        <p class="small dim" id="hint-${esc(f.key)}">${fmt(f.prompt)}</p>
        ${control}
      </div>`;
    };

    const stagesHtml = stages.map((stage, i) => {
      const done = stageComplete(stage, values);
      const isLast = i === stages.length - 1;
      const exportUi = isLast ? `
        <div class="pub-export-bar">
          <button type="button" id="download-study">Download ${esc(brief.exportFilename || "README.md")}</button>
          <span class="small dim" id="pub-save-status">Auto-saved in this browser.</span>
        </div>
        <details class="pub-preview-details" id="pub-preview-details">
          <summary>Preview exported ${esc(brief.exportFilename || "README.md")} (includes auto-generated credits &amp; replay)</summary>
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
        ${(stage.fields || []).map(renderField).join("")}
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

    root.innerHTML = crumb("#day/" + d.id, "Week " + d.wi + " checkpoint", "Portfolio") +
      h("Optional case study · " + brief.minutes + " min", brief.title, brief.pitch) +
      `<div class="layout section portfolio pub-layout">
        <div class="stack pub-stages">${stagesHtml}</div>
        <aside class="stack pub-rail">
          <section class="panel pub-progress-card">
            <h2>Case study steps</h2>
            <ol class="pub-progress-list">${progressItems}</ol>
            <button type="button" class="sub pub-rail-nb" id="pub-open-nb"><span>Open course notebook</span><span aria-hidden="true">↗</span></button>
          </section>
          <section class="panel tint pub-folder-card">
            <h2>Your folder to share</h2>
            ${brief.folder ? `<p class="pub-folder-path"><code>${esc(brief.folder)}</code></p>` : ""}
            <ul class="pub-deliverables">${deliverablesHtml}</ul>
            <p class="small dim">Dataset credits, license info, and replay links are added to <code>${esc(brief.exportFilename || "README.md")}</code> automatically when you export.</p>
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

    for (const field of root.querySelectorAll("[data-pubfield]")) {
      field.oninput = () => {
        set(field.dataset.pubfield, field.value);
        if (statusEl) statusEl.textContent = "Saved in this browser.";
        refreshProgress();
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

    root.querySelector("#download-study").onclick = () => {
      const current = get();
      download(window.PublicationExport.markdown(brief, current),
        window.PublicationExport.filename(brief, current), "text/markdown;charset=utf-8");
      notice?.(`Downloaded ${window.PublicationExport.filename(brief, current)}.`);
    };
  }

  return {draft, checkpoint, listing, open};
})();
