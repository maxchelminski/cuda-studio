const LessonPractice = (() => {
  "use strict";
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

  function references(d, entries) {
    return entries.map(entry => ({...(d.resources[entry.index] || {}), ...entry}));
  }

  function readingList(items, inline, escape) {
    return '<ul class="reading-picks">' + items.map(item =>
      `<li><a href="${escape(item.url)}" target="_blank" rel="noreferrer">${escape(item.label)} ↗</a><p>${inline(item.focus)}</p></li>`
    ).join("") + "</ul>";
  }

  const isOptionalFocus = text => /^\s*optional\b/i.test(String(text || ""));

  function splitReadings(d) {
    const reading = LESSON_READING[d.id] || {};
    const guided = references(d, [...(reading.before || []), ...(reading.after || [])]);
    const seen = new Set();
    const assigned = [];
    const optional = [];
    for (const item of guided) {
      if (!item.url || seen.has(item.url)) continue;
      seen.add(item.url);
      if (isOptionalFocus(item.focus)) optional.push(item);
      else assigned.push(item);
    }
    for (const item of d.resources || []) {
      if (item.url && !seen.has(item.url)) {
        seen.add(item.url);
        optional.push(item);
      }
    }
    return {assigned, optional};
  }

  function allReadings(d) {
    const {assigned, optional} = splitReadings(d);
    return [...assigned, ...optional];
  }

  function before(d, inline, escape) {
    const reading = LESSON_READING[d.id];
    const bridge = reading.bridge;
    const example = bridge ? `<section class="reading-bridge"><h2>Warm-up: ${escape(bridge.title)}</h2>
      <p>${inline(bridge.context)}</p><div class="bridge-grid"><pre aria-label="C++ example"><code>${escape(bridge.code)}</code></pre>
      <div><p>${inline(bridge.walk)}</p><p>${inline(bridge.question)}</p>
      ${CoursePrediction.group(d.id, "bridge")}<details><summary>Check your trace</summary><p>${inline(bridge.answer)}</p></details></div></div>
      ${bridge.support ? `<details class="bridge-support"><summary>Need a refresher on std::vector syntax?</summary>${readingList([bridge.support], inline, escape)}</details>` : ""}</section>` : "";
    if (d.wi !== 0) return example;
    const picks = references(d, reading.before);
    return example + `<section class="before-reading" aria-label="C++ prep reading"><h2>Read first (C++ prep)</h2>${readingList(picks, inline, escape)}${CoursePrediction.group(d.id, "reading")}</section>`;
  }

  // Assigned reading sits right BEFORE Check your understanding (never marked optional when checked below).
  function assignedReading(d, inline, escape) {
    if (d.wi === 0) return "";
    const {assigned} = splitReadings(d);
    if (!assigned.length) return "";
    return `<section class="lesson-reading" aria-label="Reading for this lesson"><h2>Reading for this lesson</h2>${readingList(assigned, inline, escape)}</section>`;
  }

  // Collapsed drawer at the bottom of Learn for truly optional book chapters, extra references, and worksheets.
  function after(d, inline, escape, tools = []) {
    const {assigned, optional} = splitReadings(d);
    const extraReadings = d.wi === 0
      ? [...assigned.filter(item => !(LESSON_READING[d.id]?.before || []).some(b => (d.resources?.[b.index]?.url || b.url) === item.url)), ...optional]
      : optional;
    const total = extraReadings.length + tools.length;
    if (!total) return "";
    const toolsHtml = tools.length
      ? `<div class="drawer-group"><h4>Interactive tools &amp; worksheets</h4><ul class="links">${tools.map(([url, label]) => `<li><a href="${escape(url)}" target="_blank" rel="noopener">${escape(label)} ↗</a></li>`).join("")}</ul></div>`
      : "";
    const readingsHtml = extraReadings.length
      ? `<div class="drawer-group">${tools.length ? "<h4>Further reading</h4>" : ""}${readingList(extraReadings, inline, escape)}</div>`
      : "";
    const summaryLabel = tools.length && extraReadings.length
      ? `Further reading &amp; worksheets (${total} optional)`
      : tools.length
        ? `Interactive tools &amp; worksheets (${total})`
        : `Further reading (${total} optional)`;
    return `<details class="lesson-reveal reading-drawer"><summary>${summaryLabel}</summary>${toolsHtml}${readingsHtml}</details>`;
  }

  // Concept checks sit strictly AFTER both the concept sections and Reading for this lesson.
  function followupChecks(d) {
    const slots = d.wi === 0 ? ["workbench"] : ["reading", "workbench"];
    const html = CoursePrediction.group(d.id, slots);
    return html ? `<section class="concept-section"><h2>Check your understanding</h2>${html}</section>` : "";
  }

  function transfer(d, inline, snippet) {
    const task = LESSON_TRANSFER[d.id];
    if (!task) return "";
    return `<section class="transfer-task"><h2>Try it on new inputs</h2><h3>${inline(task.title)}</h3>
      <p>${inline(task.prompt)}</p><ul>${task.checks.map(s => "<li>" + inline(s) + "</li>").join("")}</ul>
      ${CoursePrediction.group(d.id, "transfer")}${snippet(task.command, "Run extra checks in Course PowerShell", true)}
      <details class="lesson-reveal"><summary>Why these cases work</summary><p>${inline(task.explanation)}</p></details></section>`;
  }

  function valid(q, value) {
    if (typeof value !== "string" || !value.length || value.length > 64) return false;
    if (q.options) return q.options.some((_, i) => String(i) === value);
    return decimal.test(value) && Number.isFinite(Number(value));
  }

  function correct(q, value) {
    return valid(q, value) && Number(value) === Number(q.answer);
  }

  function saved(id, local, incoming) {
    const result = {};
    LESSON_DRILLS[id].forEach((q, i) => {
      const a = local?.[i], b = incoming?.[i];
      if (valid(q, a) && (!correct(q, b) || correct(q, a))) result[i] = a;
      else if (valid(q, b)) result[i] = b;
    });
    return result;
  }

  function feedback(q, value) {
    if (correct(q, value)) return "Correct! " + q.explanation;
    return "Not quite. " + (q.choiceHints?.[value] || "Give it another try or open the explanation below.");
  }

  function drills(d, record, inline, escape) {
    const questions = LESSON_DRILLS[d.id];
    const items = questions.map((q, i) => {
      const value = record.drills?.[i], attempted = valid(q, value);
      const prompt = q.options
        ? `<fieldset><legend>${inline(q.prompt)}</legend>${q.options.map((option, j) =>
            `<label class="drill-option"><input type="radio" name="drill-${i}" value="${j}" required ${value === String(j) ? "checked" : ""}><span>${inline(option)}</span></label>`).join("")}</fieldset>`
        : `<label for="drill-${i}">${inline(q.prompt)}${q.unit ? ` <span class="drill-unit">(${escape(q.unit)})</span>` : ""}</label>
          <input id="drill-${i}" name="drill-${i}" type="text" inputmode="decimal" autocomplete="off" maxlength="64" required value="${escape(value)}">`;
      return `<form class="drill-item" data-drill="${i}">${prompt}
        <div class="drill-actions">
          <button type="submit">Check answer</button>
          <button type="button" class="sub" data-drill-explain aria-expanded="false">Show explanation</button>
        </div>
        <p id="drill-feedback-${i}" class="drill-feedback" role="status">${attempted ? inline(feedback(q, value)) : ""}</p>
        <div class="drill-reason" hidden><p>${inline(q.explanation)}</p></div></form>`;
    }).join("");
    return `<section class="concept-section extra-drills"><h2>Practice problems</h2><p class="dim">Test yourself with fresh numbers. Your answers save automatically to your notebook.</p>${items}</section>`;
  }

  function bind(root, d, persist, inline) {
    for (const form of root.querySelectorAll("[data-drill]")) {
      const btn = form.querySelector("[data-drill-explain]");
      if (btn) {
        btn.onclick = () => {
          const panel = form.querySelector(".drill-reason");
          if (!panel) return;
          panel.hidden = !panel.hidden;
          btn.setAttribute("aria-expanded", String(!panel.hidden));
          btn.textContent = panel.hidden ? "Show explanation" : "Hide explanation";
        };
      }
      form.onsubmit = event => {
        event.preventDefault();
        const i = Number(form.dataset.drill), q = LESSON_DRILLS[d.id][i];
        const input = form.elements.namedItem("drill-" + i), value = input.value.trim().replace(/^−/, "-");
        const status = root.querySelector("#drill-feedback-" + i);
        if (!valid(q, value)) {
          status.textContent = q.options ? "Pick an option first." : "Enter a plain number (leave out units).";
          if (!q.options) input.focus();
          return;
        }
        persist(i, value);
        status.innerHTML = inline(feedback(q, value));
      };
    }
  }

  function progress(d, record) {
    if (!Object.keys(record.drills || {}).length) return "";
    const questions = LESSON_DRILLS[d.id];
    const passed = questions.filter((q, i) => correct(q, record.drills[i])).length;
    return `<p class="small dim">Practice problems · ${passed} of ${questions.length} correct</p>`;
  }

  return {before, assignedReading, after, allReadings, followupChecks, transfer, saved, correct, drills, bind, progress};
})();
