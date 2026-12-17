// Draggable, resizable floating course notebook pinned to the right-side whitespace.
// Non-blocking: lets you browse any week/lesson/step note while continuing to work in a lesson.
window.FloatingNotebook = (() => {
  "use strict";

  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));
  const GEOM_KEY = "fieldwork.floatingNotebook.geom";

  let provider = null;
  let panel = null;
  let currentLessonId = "";
  let currentStep = 0; // 0 = all steps
  let onlySaved = false;
  let currentCopyText = "";

  function configure(opts) {
    provider = opts || null;
  }

  function loadGeom() {
    try {
      const raw = sessionStorage.getItem(GEOM_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function saveGeom() {
    if (!panel || panel.hidden) return;
    try {
      const rect = panel.getBoundingClientRect();
      sessionStorage.setItem(GEOM_KEY, JSON.stringify({
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      }));
    } catch {}
  }

  function clampToViewport() {
    if (!panel || panel.hidden) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = Math.min(panel.offsetWidth || 380, Math.max(280, vw - 24));
    const h = Math.min(panel.offsetHeight || 520, Math.max(240, vh - 24));
    let left = parseFloat(panel.style.left);
    let top = parseFloat(panel.style.top);
    if (!Number.isFinite(left)) left = Math.max(12, vw - w - 20);
    if (!Number.isFinite(top)) top = 76;
    left = Math.max(12, Math.min(left, vw - w - 12));
    top = Math.max(12, Math.min(top, vh - Math.min(h, 120) - 12));
    panel.style.left = left + "px";
    panel.style.top = top + "px";
  }

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement("aside");
    panel.id = "floating-notebook";
    panel.className = "floating-nb";
    panel.setAttribute("aria-label", "Course notebook");
    panel.hidden = true;
    panel.innerHTML = `
      <div class="floating-nb-head" data-fnb-drag title="Drag to move">
        <div class="floating-nb-title">
          <span class="floating-nb-grip" aria-hidden="true">⋮⋮</span>
          <strong>Course notebook</strong>
        </div>
        <div class="floating-nb-head-actions">
          <button type="button" class="floating-nb-icon" data-fnb-dock title="Snap to right side" aria-label="Snap to right side">⇥</button>
          <button type="button" class="floating-nb-icon" data-fnb-close title="Close notebook" aria-label="Close notebook">&times;</button>
        </div>
      </div>
      <div class="floating-nb-nav">
        <div class="floating-nb-select-row">
          <select class="floating-nb-select" data-fnb-lesson aria-label="Select lesson"></select>
        </div>
        <div class="floating-nb-filter-row">
          <label class="floating-nb-check"><input type="checkbox" data-fnb-only-saved> Only lessons with notes</label>
          <span class="floating-nb-count" data-fnb-count></span>
        </div>
        <div class="floating-nb-steps" data-fnb-steps hidden></div>
      </div>
      <div class="floating-nb-body" data-fnb-body tabindex="0"></div>
      <div class="floating-nb-foot">
        <a class="text-action" data-fnb-link href="#notes">Open lesson ↗</a>
        <button type="button" class="sub" data-fnb-copy>Copy</button>
      </div>
    `;
    document.body.appendChild(panel);

    const head = panel.querySelector("[data-fnb-drag]");
    const selectEl = panel.querySelector("[data-fnb-lesson]");
    const onlySavedEl = panel.querySelector("[data-fnb-only-saved]");
    const stepsEl = panel.querySelector("[data-fnb-steps]");
    const copyBtn = panel.querySelector("[data-fnb-copy]");
    const closeBtn = panel.querySelector("[data-fnb-close]");
    const dockBtn = panel.querySelector("[data-fnb-dock]");

    // Smooth pointer-capture dragging from header bar
    let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
    head.addEventListener("pointerdown", e => {
      if (e.target.closest("button")) return;
      dragging = true;
      const rect = panel.getBoundingClientRect();
      origLeft = rect.left;
      origTop = rect.top;
      startX = e.clientX;
      startY = e.clientY;
      panel.style.right = "auto";
      panel.style.left = origLeft + "px";
      panel.style.top = origTop + "px";
      head.setPointerCapture?.(e.pointerId);
      panel.classList.add("is-dragging");
    });
    head.addEventListener("pointermove", e => {
      if (!dragging) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      const w = panel.offsetWidth || 380;
      const nextLeft = Math.max(8, Math.min(origLeft + (e.clientX - startX), vw - Math.min(w, 160) - 8));
      const nextTop = Math.max(8, Math.min(origTop + (e.clientY - startY), vh - 60));
      panel.style.left = nextLeft + "px";
      panel.style.top = nextTop + "px";
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      panel.classList.remove("is-dragging");
      saveGeom();
    };
    head.addEventListener("pointerup", endDrag);
    head.addEventListener("pointercancel", endDrag);

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => saveGeom()).observe(panel);
    }
    window.addEventListener("resize", clampToViewport);

    dockBtn.onclick = () => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const w = Math.min(390, Math.max(300, vw - 24));
      const h = Math.min(580, Math.round(vh * 0.76));
      panel.style.width = w + "px";
      panel.style.height = h + "px";
      panel.style.left = Math.max(12, vw - w - 20) + "px";
      panel.style.top = "76px";
      panel.style.right = "auto";
      saveGeom();
    };

    closeBtn.onclick = () => close();

    selectEl.onchange = () => {
      currentLessonId = selectEl.value;
      currentStep = 0;
      renderContent();
    };

    onlySavedEl.onchange = () => {
      onlySaved = onlySavedEl.checked;
      renderContent();
    };

    stepsEl.addEventListener("click", e => {
      const btn = e.target.closest("[data-fnb-step]");
      if (!btn) return;
      currentStep = Number(btn.dataset.fnbStep) || 0;
      renderContent();
    });

    copyBtn.onclick = async () => {
      if (!currentCopyText) {
        provider?.notice?.("Nothing saved to copy for this selection yet.");
        return;
      }
      try {
        await navigator.clipboard.writeText(currentCopyText);
        provider?.notice?.("Copied notes to clipboard.");
      } catch {
        provider?.notice?.("Select and copy the text from the notebook panel.");
      }
    };

    return panel;
  }

  function renderNoteCard(heading, rawBody, highlight = false) {
    const helpers = window.LessonReader?._stepNoteHelpers;
    const {prompt, body} = helpers ? helpers.splitPromptLine(rawBody) : {prompt: "", body: rawBody};
    const promptHtml = prompt ? `<p class="fnb-card-prompt">${esc(prompt)}</p>` : "";
    return `<div class="fnb-card${highlight ? " is-target" : ""}">
      <h4>${esc(heading)}</h4>
      ${promptHtml}
      ${body ? `<pre class="fnb-card-pre">${esc(body)}</pre>` : ""}
    </div>`;
  }

  function renderContent() {
    if (!panel || !provider) return;
    const catalog = provider.getCatalog();
    const allItems = catalog.flatMap(g => g.items);
    const savedCount = allItems.filter(it => it.note.trim()).length;

    const selectEl = panel.querySelector("[data-fnb-lesson]");
    const countEl = panel.querySelector("[data-fnb-count]");
    const stepsEl = panel.querySelector("[data-fnb-steps]");
    const bodyEl = panel.querySelector("[data-fnb-body]");
    const linkEl = panel.querySelector("[data-fnb-link]");
    const onlySavedEl = panel.querySelector("[data-fnb-only-saved]");

    if (onlySavedEl) onlySavedEl.checked = onlySaved;
    if (countEl) countEl.textContent = `${savedCount} saved`;

    // Ensure selected lesson exists
    if (!currentLessonId || !allItems.some(it => it.id === currentLessonId)) {
      const firstSaved = allItems.find(it => it.note.trim());
      currentLessonId = (firstSaved || allItems[0])?.id || "";
    }

    // Build Week -> Lesson optgroups
    const groupsHtml = catalog.map(g => {
      const items = onlySaved
        ? g.items.filter(it => it.note.trim() || it.id === currentLessonId)
        : g.items;
      if (!items.length) return "";
      const opts = items.map(it => {
        const mark = it.note.trim() ? "● " : "";
        return `<option value="${esc(it.id)}"${it.id === currentLessonId ? " selected" : ""}>${mark}${esc(it.label)}</option>`;
      }).join("");
      return `<optgroup label="${esc(g.name)}">${opts}</optgroup>`;
    }).join("");
    selectEl.innerHTML = groupsHtml || `<option value="">No saved notes yet</option>`;
    selectEl.value = currentLessonId;

    const item = allItems.find(it => it.id === currentLessonId);
    if (!item) {
      stepsEl.hidden = true;
      bodyEl.innerHTML = `<p class="dim">No lessons available.</p>`;
      currentCopyText = "";
      return;
    }

    linkEl.href = item.route;
    linkEl.textContent = "Go to lesson ↗";

    const raw = String(item.note || "").replace(/\r\n/g, "\n").trim();
    if (!raw) {
      stepsEl.hidden = true;
      stepsEl.innerHTML = "";
      bodyEl.innerHTML = `<p class="fnb-empty">No notes saved for <strong>${esc(item.fullLabel)}</strong> yet.</p>`;
      currentCopyText = "";
      return;
    }

    const helpers = window.LessonReader?._stepNoteHelpers;
    if (!helpers || !/^### /m.test(raw)) {
      stepsEl.hidden = true;
      stepsEl.innerHTML = "";
      bodyEl.innerHTML = `<pre class="fnb-card-pre">${esc(raw)}</pre>`;
      currentCopyText = raw;
      return;
    }

    const blocks = helpers.parseNoteBlocks(raw);
    const stepBlocks = blocks.filter(b => b.type === "step");

    if (stepBlocks.length > 0) {
      stepsEl.hidden = false;
      const pills = [
        `<button type="button" class="fnb-pill${currentStep === 0 ? " is-active" : ""}" data-fnb-step="0">All (${stepBlocks.length})</button>`,
        ...stepBlocks.map(b =>
          `<button type="button" class="fnb-pill${currentStep === b.num ? " is-active" : ""}" data-fnb-step="${b.num}">Step ${b.num}</button>`
        )
      ];
      stepsEl.innerHTML = pills.join("");
    } else {
      stepsEl.hidden = true;
      stepsEl.innerHTML = "";
    }

    const targetBlock = currentStep ? stepBlocks.find(b => b.num === currentStep) : null;
    if (targetBlock) {
      bodyEl.innerHTML = renderNoteCard(targetBlock.header.replace(/^### /, ""), targetBlock.body, true);
      currentCopyText = `${targetBlock.header}\n${targetBlock.body}`;
    } else {
      bodyEl.innerHTML = `<div class="fnb-list">${blocks.map(b =>
        b.type === "preamble"
          ? `<pre class="fnb-card-pre">${esc(b.text)}</pre>`
          : renderNoteCard(b.header.replace(/^### /, ""), b.body, false)
      ).join("")}</div>`;
      currentCopyText = raw;
    }
  }

  function open(lessonId = "", stepNum = 0) {
    if (!provider) return;
    const p = ensurePanel();
    if (lessonId) {
      currentLessonId = lessonId;
      currentStep = Number(stepNum) || 0;
    }
    const wasHidden = p.hidden;
    p.hidden = false;
    if (wasHidden) {
      const saved = loadGeom();
      if (saved && saved.width >= 260 && saved.height >= 220) {
        p.style.width = saved.width + "px";
        p.style.height = saved.height + "px";
        p.style.left = saved.left + "px";
        p.style.top = saved.top + "px";
        p.style.right = "auto";
      } else {
        const vw = window.innerWidth, vh = window.innerHeight;
        const w = Math.min(390, Math.max(300, vw - 24));
        const h = Math.min(560, Math.round(vh * 0.74));
        p.style.width = w + "px";
        p.style.height = h + "px";
        p.style.left = Math.max(12, vw - w - 20) + "px";
        p.style.top = "76px";
        p.style.right = "auto";
      }
      clampToViewport();
    }
    renderContent();
  }

  function close() {
    if (panel) panel.hidden = true;
  }

  function refresh() {
    if (panel && !panel.hidden) renderContent();
  }

  return {configure, open, close, refresh};
})();
