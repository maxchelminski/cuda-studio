// Optional AI answer verification for Step Notepads and free-text Quick Checks.
// Supports direct Gemini API calls (key stored locally in browser) or 1-click Copy Prompt mode.
window.AIChecker = (() => {
  "use strict";

  const STORAGE_KEY = "fieldwork.gemini.v1";
  const DEFAULT_MODEL = "gemini-3.5-flash-lite";

  // Curated current Google Gemini text-to-text models (from aistudio.google.com/docs/pricing)
  const MODELS = [
    {id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", free: true,  meta: "Fastest · Reliable free tier"},
    {id: "gemini-4-hydrogen",     name: "Gemini 4 Hydrogen",     free: true,  meta: "General & reasoning · Free tier"},
    {id: "gemini-4-neon",         name: "Gemini 4 Neon",         free: false, meta: "Frontier reasoning · Paid"},
    {id: "gemini-4-carbon",       name: "Gemini 4 Carbon",       free: false, meta: "Deep reasoning · Paid"}
  ];

  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));

  function renderMath(tex, displayMode = false) {
    const clean = String(tex ?? "").trim();
    if (!clean) return "";
    if (typeof window !== "undefined" && window.katex && typeof window.katex.renderToString === "function") {
      try {
        return window.katex.renderToString(clean, {displayMode, throwOnError: false, strict: false});
      } catch {}
    }
    // Lightweight offline fallback if KaTeX CDN is unavailable
    let out = esc(clean)
      .replace(/\\(?:text|mathrm|mathbf|mathit)\{([^{}]*)\}/g, "$1")
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
      .replace(/\\times\b/g, "×")
      .replace(/\\cdot\b/g, "·")
      .replace(/\\div\b/g, "÷")
      .replace(/\\pm\b/g, "±")
      .replace(/\\leq?\b/g, "≤")
      .replace(/\\geq?\b/g, "≥")
      .replace(/\\neq?\b/g, "≠")
      .replace(/\\approx\b/g, "≈")
      .replace(/\\(?:to|rightarrow)\b/g, "→")
      .replace(/\\leftarrow\b/g, "←")
      .replace(/\\lceil\b/g, "⌈")
      .replace(/\\rceil\b/g, "⌉")
      .replace(/\\lfloor\b/g, "⌊")
      .replace(/\\rfloor\b/g, "⌋")
      .replace(/\\infty\b/g, "∞")
      .replace(/\\sum\b/g, "∑")
      .replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>")
      .replace(/\^([A-Za-z0-9])/g, "<sup>$1</sup>")
      .replace(/_\{([^{}]+)\}/g, "<sub>$1</sub>")
      .replace(/_([A-Za-z0-9])/g, "<sub>$1</sub>")
      .replace(/\\([a-zA-Z]+)/g, "$1");
    return `<span class="ai-math${displayMode ? " is-display" : ""}">${out}</span>`;
  }

  const inline = s => {
    const tokens = [];
    const stash = html => `\u0000${tokens.push(html) - 1}\u0000`;
    let text = String(s ?? "")
      .replace(/`([^`\n]+)`/g, (_, c) => stash(`<code>${esc(c)}</code>`))
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => stash(renderMath(tex, true)))
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => stash(renderMath(tex, true)))
      .replace(/\\\(([^\n]+?)\\\)/g, (_, tex) => stash(renderMath(tex, false)))
      .replace(/(^|[^\\$])\$([^\s$](?:[^$\n]*[^\s$])?)\$(?!\d)/g, (_, pre, tex) => pre + stash(renderMath(tex, false)));
    return esc(text)
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=[^\w*]|$)/g, "$1<em>$2</em>")
      .replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[i]);
  };

  const validModelIds = new Set(MODELS.map(m => m.id));

  function getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const p = raw ? JSON.parse(raw) : {};
      const apiKey = String(p.apiKey || "").trim();
      const rawModel = String(p.model || "").trim();
      // Migrate older default model cleanly to current free-tier default
      const model = (!rawModel || rawModel === "gemini-2.5-flash") ? DEFAULT_MODEL : rawModel;
      const mode = p.mode === "copy" ? "copy" : (p.mode === "api" || apiKey ? "api" : "unset");
      return {
        apiKey,
        model,
        mode,
        autoGemini: Boolean(p.autoGemini)
      };
    } catch {
      return {apiKey: "", model: DEFAULT_MODEL, mode: "unset", autoGemini: false};
    }
  }

  function saveSettings(patch) {
    const cur = getSettings();
    const next = {
      apiKey: patch.apiKey !== undefined ? String(patch.apiKey).trim() : cur.apiKey,
      model: patch.model !== undefined ? (String(patch.model).trim() || DEFAULT_MODEL) : cur.model,
      mode: patch.mode !== undefined ? patch.mode : cur.mode,
      autoGemini: patch.autoGemini !== undefined ? Boolean(patch.autoGemini) : cur.autoGemini
    };
    if (next.mode === "api" && !next.apiKey) next.mode = "unset";
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
    syncAllButtons();
    return next;
  }

  function activeModelLabel(modelId) {
    const found = MODELS.find(m => m.id === modelId);
    return found ? `${found.name}${found.free ? " (FREE)" : ""}` : modelId;
  }

  // Pull compact, rich context so the verifier never relies on a shorthand prompt alone.
  function summarizeGuide(day, guide) {
    const lines = [];
    if (day?.title) lines.push(`Lesson: ${day.title}${day.track ? ` (${day.track})` : ""}`);
    if (day?.objective) lines.push(`Objective: ${day.objective}`);
    if (guide?.sections?.length) {
      lines.push("Key concepts taught in this lesson:");
      for (const sec of guide.sections) {
        const text = [...(sec.body || []), ...(sec.after || [])].join(" ").replace(/\s+/g, " ").trim();
        if (text) lines.push(`- ${sec.title}: ${text.slice(0, 420)}`);
      }
    }
    return lines.join("\n");
  }

  function summarizeStep(day, guide, stepIdx) {
    const part = guide?.practice?.[stepIdx];
    if (!part) return "";
    const out = [`Step ${stepIdx + 1}: ${part.title}`];
    const flatList = items => (items || []).flatMap(x => typeof x === "string" ? [x] : [x.text || "", ...(x.items || [])]);
    const body = [...(part.body || []), ...flatList(part.list), ...flatList(part.afterList)].join(" ").replace(/\s+/g, " ").trim();
    if (body) out.push(`Step instructions: ${body.slice(0, 700)}`);
    if (Array.isArray(part.actions) && part.actions.length) {
      const sub = part.actions.map(a => `${a.title}: ${(a.body || []).join(" ")}`).join(" | ").replace(/\s+/g, " ").trim();
      if (sub) out.push(`Sub-steps: ${sub.slice(0, 550)}`);
    }
    if (part.expected) out.push(`Expected outcome: ${String(part.expected).replace(/\s+/g, " ").slice(0, 360)}`);
    if (window.CoursePrediction && day?.id) {
      const qs = window.CoursePrediction.entries(day.id, "practice." + stepIdx);
      if (qs.length) {
        out.push("Reference answers for this step:");
        for (const q of qs) {
          const ans = q.answer !== undefined ? ` Answer: ${Array.isArray(q.answer) ? q.answer.join(", ") : q.answer}.` : "";
          out.push(`- Q: ${q.prompt}${ans} ${q.explain || ""}`.trim());
        }
      }
    }
    return out.join("\n");
  }

  // Discriminated union payload:
  // { kind: "note", day, guide, stepIdx, spec, noteText, priorNotes }
  // { kind: "prediction", day, guide, card, guess, actual }
  // { kind: "portfolio", day, brief, stage, stageIdx, draft, allDraft }
  function buildVerificationPrompt(payload) {
    const systemRules = [
      "You are a concise, technically exact CUDA & C++ course verifier.",
      "Style rules (strict):",
      "- No filler, no praise fluff, no lengthy lectures.",
      "- Judge only technical accuracy and completeness against the prompt and lesson context.",
      "- If the student's answer is correct and covers what was asked, give a 1–2 sentence confirmation.",
      "- If anything is wrong, unclear, or missing, state clearly what is off and what should be correct in 2–4 short sentences.",
      "- When checking a step note, grade completeness against the Full note guidance (not extra background checks from the step instructions that the note guidance did not ask to record).",
      "- For open-ended lab measurements (timings, file paths, hardware-specific counts), check that the numbers, units, and reasoning are self-consistent rather than demanding one machine's exact milliseconds."
    ].join("\n");

    const lessonCtx = payload.kind === "portfolio"
      ? [
          `Portfolio case study: ${payload.brief?.title || ""}`,
          payload.brief?.pitch ? `Goal: ${payload.brief.pitch}` : "",
          payload.day?.title ? `Checkpoint lesson: ${payload.day.title}` : ""
        ].filter(Boolean).join("\n")
      : summarizeGuide(payload.day, payload.guide);
    let taskBlock = "";
    let answerBlock = "";

    if (payload.kind === "portfolio") {
      const stage = payload.stage || {};
      const fieldPrompts = (stage.fields || [])
        .map(f => `- ${f.label}: ${f.prompt || ""}${f.notesPrompt ? ` (${f.notesPrompt})` : ""}`)
        .join("\n");
      const otherDrafts = Object.entries(payload.allDraft || {})
        .filter(([k, v]) => v && !(stage.fields || []).some(f => f.key === k))
        .map(([k, v]) => `[${k}]: ${String(v).slice(0, 320)}`)
        .join("\n");
      taskBlock = [
        `Step ${(payload.stageIdx ?? 0) + 1}: ${stage.title || ""}`,
        stage.body ? `Instructions: ${stage.body}` : "",
        fieldPrompts ? `What this step asks for:\n${fieldPrompts}` : "",
        otherDrafts ? `Student's other drafted sections (for consistency check):\n${otherDrafts}` : ""
      ].filter(Boolean).join("\n");
      answerBlock = `Student's draft for Step ${(payload.stageIdx ?? 0) + 1}:\n"""\n${String(payload.draft || "").trim()}\n"""`;
    } else if (payload.kind === "note") {
      const stepCtx = summarizeStep(payload.day, payload.guide, payload.stepIdx);
      const spec = payload.spec || {};
      const evidence = window.LESSON_EVIDENCE?.[payload.day?.id];
      const parts = [
        stepCtx,
        spec.prompt ? `Short note prompt: ${spec.prompt}` : "",
        spec.guidance ? `Full note guidance: ${spec.guidance}` : "",
        evidence?.length ? `Lesson evidence checklist: ${evidence.join(" ; ")}` : "",
        payload.priorNotes ? `Referenced earlier-lesson notes:\n${payload.priorNotes.slice(0, 500)}` : ""
      ].filter(Boolean);
      taskBlock = parts.join("\n");
      answerBlock = `Student's saved note:\n"""\n${String(payload.noteText || "").trim()}\n"""`;
    } else {
      const card = payload.card || {};
      taskBlock = [
        `Question: ${card.prompt || ""}`,
        card.explain ? `Reference rubric / worked explanation: ${card.explain}` : ""
      ].filter(Boolean).join("\n");
      const lines = [`Student's response:\n"""\n${String(payload.guess || "").trim()}\n"""`];
      if (payload.actual && String(payload.actual).trim()) {
        lines.push(`Student's observed run output:\n"""\n${String(payload.actual).trim()}\n"""`);
      }
      answerBlock = lines.join("\n");
    }

    const clipboardPrompt = [
      systemRules,
      "",
      "Start your reply with either `GOOD JOB:` or `REVISE:`.",
      "",
      "--- COURSE CONTEXT ---",
      lessonCtx,
      "",
      "--- TASK & REFERENCE ---",
      taskBlock,
      "",
      "--- STUDENT ANSWER ---",
      answerBlock
    ].join("\n");

    const apiInstruction = [
      systemRules,
      "",
      'For the initial check, respond ONLY with valid JSON with keys in this exact order: {"work":"...","verdict":"good"|"revise","feedback":"..."}',
      '- Put your brief step-by-step arithmetic and reference check inside "work" BEFORE choosing "verdict". Always trust any provided Reference answers over ad-hoc mental math.',
      '- Use "good" if the answer is technically sound and answers the prompt.',
      '- Use "revise" if there is a factual error, misconception, or missing required item; explain plainly what should be correct.',
      '- Keep "feedback" clean and final (1–3 sentences): never include draft scratch work, self-corrections, or thinking aloud in "feedback".'
    ].join("\n");

    const apiUserTurn = [
      "--- COURSE CONTEXT ---",
      lessonCtx,
      "",
      "--- TASK & REFERENCE ---",
      taskBlock,
      "",
      "--- STUDENT ANSWER ---",
      answerBlock
    ].join("\n");

    return {clipboardPrompt, apiInstruction, apiUserTurn};
  }

  async function callGemini(model, apiKey, systemInstruction, contents, jsonMode = false) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body = {
        systemInstruction: {parts: [{text: systemInstruction}]},
        contents,
        generationConfig: {
          temperature: jsonMode ? 0 : 0.2,
          ...(jsonMode ? {responseMimeType: "application/json"} : {})
        }
      };
      const res = await fetch(url, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        signal: controller.signal,
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        let errDetail = `HTTP ${res.status}`;
        try {
          const j = await res.json();
          if (j?.error?.message) errDetail = j.error.message;
        } catch {}
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          throw new Error(`API key or model rejected (${errDetail}). Open AI settings (▾) to check your key or switch to a FREE model.`);
        }
        if (res.status === 429) {
          throw new Error("Rate limit hit on this model. Try again in a moment, switch models (▾), or copy the prompt instead.");
        }
        throw new Error(`Gemini error: ${errDetail}`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim() || "";
      if (!text) throw new Error("Gemini returned an empty response.");
      return text;
    } catch (err) {
      if (err?.name === "AbortError") throw new Error("Request timed out after 22s. Try again or switch to a faster model.");
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async function verify(payload) {
    const settings = getSettings();
    if (!settings.apiKey) throw new Error("No Gemini API key configured.");
    const {apiInstruction, apiUserTurn} = buildVerificationPrompt(payload);
    const contents = [{role: "user", parts: [{text: apiUserTurn}]}];
    const raw = await callGemini(settings.model, settings.apiKey, apiInstruction, contents, true);
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    let verdict = "revise", feedback = cleaned;
    try {
      const parsed = JSON.parse(cleaned);
      verdict = String(parsed.verdict || "").toLowerCase() === "good" ? "good" : "revise";
      feedback = String(parsed.feedback || "").trim() || (verdict === "good" ? "Looks accurate." : "Needs a quick revision.");
    } catch {
      if (/^\s*good[\s_-]*job\b/i.test(cleaned)) verdict = "good";
      feedback = cleaned.replace(/^\s*(?:good[\s_-]*job|revise)\s*:?\s*/i, "").trim();
    }
    const chatSystem = [
      "You are a concise, direct CUDA & C++ tutor helping a student fix or understand their answer.",
      "Keep every reply short (2–4 sentences unless they explicitly ask for a deeper breakdown). No fluff, no filler.",
      "Always ground answers in the exact course context already provided in the conversation."
    ].join("\n");
    const history = [
      {role: "user", parts: [{text: apiUserTurn}]},
      {role: "model", parts: [{text: `${verdict === "good" ? "Good job" : "Revise"}: ${feedback}`}]}
    ];
    return {verdict, feedback, model: settings.model, chatSystem, history};
  }

  async function followUp(session, userMessage) {
    const settings = getSettings();
    if (!settings.apiKey) throw new Error("Add a Gemini API key in AI settings (▾) to chat.");
    const nextHistory = [...session.history, {role: "user", parts: [{text: userMessage}]}];
    const reply = await callGemini(settings.model, settings.apiKey, session.chatSystem, nextHistory, false);
    session.history = [...nextHistory, {role: "model", parts: [{text: reply}]}];
    return reply;
  }

  async function copyPrompt(payload) {
    const {clipboardPrompt} = buildVerificationPrompt(payload);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(clipboardPrompt);
      return clipboardPrompt;
    }
    const ta = document.createElement("textarea");
    ta.value = clipboardPrompt;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    return clipboardPrompt;
  }

  // Reusable two-part split button: [ Check with AI | ▾ ] (or [ Copy AI prompt | ▾ ])
  function renderSplitButton(idPrefix = "") {
    const s = getSettings();
    const label = s.mode === "copy" ? "Copy AI prompt" : "Check with AI";
    const idAttr = idPrefix ? ` id="${esc(idPrefix)}-btn"` : "";
    const menuIdAttr = idPrefix ? ` id="${esc(idPrefix)}-menu"` : "";
    return `<span class="ai-split" data-ai-split>
      <button type="button" class="sub ai-split-main" data-ai-action${idAttr}>${label}</button>
      <button type="button" class="sub ai-split-arrow" data-ai-settings${menuIdAttr} aria-label="AI check settings" title="AI check settings (model, API key, or copy-prompt mode)">&#9662;</button>
    </span>`;
  }

  function syncAllButtons() {
    const s = getSettings();
    const label = s.mode === "copy" ? "Copy AI prompt" : "Check with AI";
    for (const btn of document.querySelectorAll("[data-ai-action]")) {
      if (!btn.disabled) btn.textContent = label;
    }
  }

  // Shared Settings / First-Time Setup Modal (singleton appended once to <body>)
  let modalEl = null;
  let pendingCallback = null;
  let pendingPayload = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("dialog");
    modalEl.id = "ai-settings-modal";
    modalEl.className = "notepad-dialog ai-settings-dialog";
    modalEl.setAttribute("aria-labelledby", "ai-settings-title");
    modalEl.innerHTML = `<div class="notepad-surface">
      <div class="notepad-header">
        <div>
          <p class="notepad-kicker">AI answer checker · local browser settings</p>
          <h2 id="ai-settings-title">Configure Check with AI</h2>
        </div>
        <button type="button" class="notepad-close" data-ai-close aria-label="Close AI settings">&times;</button>
      </div>
      <div class="ai-setup-section">
        <label class="ai-field-label" for="ai-model-select">Gemini model</label>
        <select id="ai-model-select" class="ai-select">
          ${MODELS.map(m => `<option value="${esc(m.id)}">${esc(m.name)}${m.free ? " [FREE]" : " [Paid]"} — ${esc(m.meta)}</option>`).join("")}
          <option value="__custom__">Custom Gemini model ID…</option>
        </select>
        <input id="ai-custom-model" type="text" placeholder="e.g. gemini-3.5-flash-lite" hidden autocomplete="off" spellcheck="false">
        <p class="small dim ai-pricing-note">Models tagged <strong>FREE</strong> work on Google AI Studio’s free tier. <a href="https://aistudio.google.com/docs/pricing" target="_blank" rel="noopener noreferrer">Pricing &amp; free tier ↗</a></p>
      </div>
      <div class="ai-setup-section">
        <label class="ai-field-label" for="ai-key-input">Gemini API key</label>
        <div class="ai-key-row">
          <input id="ai-key-input" type="password" placeholder="AIza..." autocomplete="off" spellcheck="false">
          <button type="button" class="sub" id="ai-key-clear">Clear</button>
        </div>
        <p class="small dim ai-privacy-note">Stored only in this browser’s <code>localStorage</code> and sent directly to Google’s Gemini API (never to any other server). Get a free key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio ↗</a>.</p>
      </div>
      <div class="ai-divider"><span>or use without an API key</span></div>
      <div class="ai-copy-card">
        <p>Prefer not to paste an API key? Copy the full lesson-aware verification prompt and paste it into any AI chat you already use.</p>
        <label class="ai-toggle-row">
          <input type="checkbox" id="ai-always-copy">
          <span>Always copy prompt when clicking the AI button (skip this popup)</span>
        </label>
      </div>
      <div class="notepad-footer ai-settings-footer">
        <button type="button" class="sub" id="ai-copy-now" hidden>Copy prompt now</button>
        <div class="ai-footer-right">
          <button type="button" class="sub" data-ai-close>Cancel</button>
          <button type="button" id="ai-save-btn">Save settings</button>
        </div>
      </div>
    </div>`;
    document.body.appendChild(modalEl);

    const modelSel = modalEl.querySelector("#ai-model-select");
    const customInput = modalEl.querySelector("#ai-custom-model");
    const keyInput = modalEl.querySelector("#ai-key-input");
    const clearBtn = modalEl.querySelector("#ai-key-clear");
    const alwaysCopy = modalEl.querySelector("#ai-always-copy");
    const copyNowBtn = modalEl.querySelector("#ai-copy-now");
    const saveBtn = modalEl.querySelector("#ai-save-btn");

    const close = () => {
      if (typeof modalEl.close === "function") { if (modalEl.open) modalEl.close(); }
      else modalEl.removeAttribute("open");
      pendingCallback = null;
      pendingPayload = null;
    };

    for (const btn of modalEl.querySelectorAll("[data-ai-close]")) btn.onclick = close;
    modalEl.addEventListener("click", e => { if (e.target === modalEl) close(); });

    modelSel.onchange = () => {
      customInput.hidden = modelSel.value !== "__custom__";
      if (!customInput.hidden) customInput.focus();
    };

    clearBtn.onclick = () => {
      keyInput.value = "";
      saveSettings({apiKey: "", mode: alwaysCopy.checked ? "copy" : "unset"});
    };

    copyNowBtn.onclick = async () => {
      const payload = pendingPayload;
      if (alwaysCopy.checked) saveSettings({mode: "copy"});
      const cb = pendingCallback;
      close();
      if (payload) {
        try {
          await copyPrompt(payload);
          cb?.("copied");
        } catch {
          cb?.("copy-error");
        }
      }
    };

    saveBtn.onclick = () => {
      const chosenModel = modelSel.value === "__custom__" ? customInput.value.trim() : modelSel.value;
      const apiKey = keyInput.value.trim();
      const mode = alwaysCopy.checked ? "copy" : (apiKey ? "api" : "unset");
      const saved = saveSettings({apiKey, model: chosenModel || DEFAULT_MODEL, mode});
      const cb = pendingCallback;
      close();
      cb?.("saved", saved);
    };

    return modalEl;
  }

  function openSettings(opts = {}) {
    const dlg = ensureModal();
    const s = getSettings();
    const modelSel = dlg.querySelector("#ai-model-select");
    const customInput = dlg.querySelector("#ai-custom-model");
    const keyInput = dlg.querySelector("#ai-key-input");
    const alwaysCopy = dlg.querySelector("#ai-always-copy");
    const copyNowBtn = dlg.querySelector("#ai-copy-now");
    const saveBtn = dlg.querySelector("#ai-save-btn");

    if (validModelIds.has(s.model)) {
      modelSel.value = s.model;
      customInput.hidden = true;
      customInput.value = "";
    } else {
      modelSel.value = "__custom__";
      customInput.hidden = false;
      customInput.value = s.model;
    }
    keyInput.value = s.apiKey;
    alwaysCopy.checked = s.mode === "copy";
    pendingPayload = opts.payload || null;
    pendingCallback = opts.onDone || null;
    copyNowBtn.hidden = !pendingPayload;
    saveBtn.textContent = pendingPayload && !s.apiKey ? "Save & check" : "Save settings";

    if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute("open", "");
    }
  }

  return {
    MODELS,
    DEFAULT_MODEL,
    getSettings,
    saveSettings,
    activeModelLabel,
    buildVerificationPrompt,
    verify,
    followUp,
    copyPrompt,
    renderSplitButton,
    syncAllButtons,
    openSettings,
    inline
  };
})();
