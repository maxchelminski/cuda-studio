// Shared interactive prediction & explanation checker for lessons, reviews, and lab manuals.
window.CoursePrediction = (() => {
  "use strict";
  const cards = new Map();
  const bound = new WeakSet();
  const aiSessions = new WeakMap();
  let activeContext = {day: null, guide: null};
  const setContext = (day, guide) => { activeContext = {day, guide}; };
  const escape = text => String(text ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const inline = text => {
    const codes = [];
    return escape(text)
      .replace(/\x60([^\x60\n]+)\x60/g, (_, c) => "\u0000" + (codes.push(c) - 1) + "\u0000")
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=[^\w*]|$)/g, "$1<em>$2</em>")
      .replace(/\u0000(\d+)\u0000/g, (_, i) => "<code>" + codes[i] + "</code>");
  };
  const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

  function parseValue(raw) {
    const parts = raw.split("/");
    if (parts.length > 2 || !parts.every(x => numeric.test(x) && Number.isFinite(Number(x)))) return NaN;
    return parts.length === 1 ? Number(parts[0]) : Number(parts[0]) / Number(parts[1]);
  }

  function result(card) {
    if (card.type === "rubric" || card.type === "observation") return "";
    const answer = Array.isArray(card.answer) ? card.answer.join(", ") : card.answer;
    return '<p><strong>Answer: ' + inline(String(answer)) + (card.unit ? " " + inline(card.unit) : "") + '</strong></p>';
  }

  function view(id, card) {
    cards.set(id, card);
    const exact = !["rubric", "observation"].includes(card.type);
    let controls;
    if (card.type === "choice") {
      controls = '<fieldset><legend class="prediction-sr">Choose an answer</legend>' + card.options.map((option, index) =>
        '<label class="prediction-option"><input type="radio" name="guess" value="' + index + '"> <span>' + inline(option) + '</span></label>'
      ).join("") + '</fieldset>';
    } else if (card.type === "observation" && card.directions) {
      const isTime = /\b(ms|milliseconds?|time|faster|slower)\b/i.test(card.prompt || "");
      const lowLabel = isTime ? "Faster (lower ms)" : "Lower";
      const highLabel = isTime ? "Slower (higher ms)" : "Higher";
      controls = '<label class="prediction-field">Before running: how do you expect the second result to compare to the first?<select name="guess"><option value="">Choose an outcome</option><option value="lower">' + lowLabel + '</option><option value="same">About the same</option><option value="higher">' + highLabel + '</option></select></label>' +
        [['first', isTime ? 'First measured time (ms)' : 'First measured value'], ['second', isTime ? 'Second measured time (ms)' : 'Second measured value']].map(([name, label]) =>
          '<label class="prediction-field">' + label + '<input name="' + name + '" type="text" inputmode="decimal" autocomplete="off"></label>').join('');
    } else if (exact) {
      const label = card.label || (card.type === "list" ? "Enter the numbers in order, separated by commas" : "Your answer");
      controls = '<label class="prediction-field">' + inline(label) + (card.unit ? ' (' + inline(card.unit) + ')' : '') +
        '<input name="guess" type="text" ' + (card.type === "number" ? 'inputmode="decimal" ' : '') +
        'autocomplete="off" spellcheck="false" maxlength="1024"></label>';
    } else {
      const measured = card.type === "observation";
      controls = '<label class="prediction-field">' + (measured ? 'Before running: what do you expect?' : 'Jot down your reasoning (optional)') +
        '<textarea name="guess" rows="2"></textarea></label>' + (measured ?
        '<label class="prediction-field">After running: what did you see?<textarea name="actual" rows="2"></textarea></label>' : '');
    }
    const caption = exact ? "Check answer" : card.type === "observation" ? "Compare with run" : "Compare reasoning";
    const reason = card.type === "observation" ? "How to read the result" : card.type === "rubric" ? "Show worked explanation" : "Show answer & explanation";
    const hideLabel = card.type === "observation" ? "Hide reading guide" : card.type === "rubric" ? "Hide worked explanation" : "Hide answer & explanation";
    const aiSplit = (!exact && !card.directions && window.AIChecker) ? window.AIChecker.renderSplitButton() : "";
    return '<form class="prediction-card" data-prediction="' + escape(id) + '" novalidate>' +
      '<p class="prediction-prompt"><strong>' + inline(card.prompt) + '</strong></p>' +
      controls +
      '<div class="prediction-actions">' +
        '<button type="submit">' + caption + '</button>' +
        aiSplit +
        '<button type="button" class="sub" data-toggle-reason data-show-label="' + escape(reason) + '" data-hide-label="' + escape(hideLabel) + '" aria-expanded="false">' + reason + '</button>' +
      '</div>' +
      '<p class="prediction-status" role="status"></p>' +
      (aiSplit ? '<div class="ai-inline-wrap" data-ai-wrap hidden></div>' : '') +
      '<div class="prediction-reason" hidden>' +
      result(card) + '<p>' + inline(card.explain) + '</p></div>' +
      (!exact && !card.directions ? '<div class="prediction-self" hidden><button type="button" class="sub" data-assess="match">My ' +
        (card.type === "observation" ? 'run matches my prediction' : 'reasoning matches') +
        '</button><button type="button" class="sub" data-assess="revise">I need to revise this</button></div>' : '') +
      '</form>';
  }

  function entries(day, slot) {
    return [window.PREDICTIONS_PRIMER, window.PREDICTIONS_EARLY, window.PREDICTIONS_LATE]
      .flatMap(source => source?.[day]?.[slot] || []);
  }

  function group(day, slot, instance = "", open = false) {
    const slots = Array.isArray(slot) ? slot : [slot];
    const items = slots.flatMap(s => entries(day, s).map((card, i) => ({slot: s, i, card})));
    if (!items.length) return "";
    const countLabel = items.length === 1 ? "Quick check · 1 question" : `Quick check · ${items.length} questions`;
    return '<details class="prediction-group"' + (open ? ' open' : '') + '><summary>' + countLabel + '</summary>' +
      items.map(({slot: s, i, card}) => view([day, s, i, instance].join(":"), card)).join("") + '</details>';
  }

  function evaluate(card, raw) {
    const input = raw.trim().replace(/[−–]/g, "-").replace(/\s*\/\s*/g, "/");
    if (!input) return {message: card.type === "choice" ? "Pick an option first, or click Show answer & explanation." : "Type an answer first, or click Show answer & explanation."};
    if (card.type === "choice") {
      const index = Number(input);
      return {correct: Number.isInteger(index) && card.options[index] === card.answer};
    }
    let values;
    if (card.type === "list") {
      const unwrapped = input.replace(/^\s*[\[(]\s*|\s*[\])]\s*$/g, "");
      if (!unwrapped || /^(empty|none)$/i.test(unwrapped)) values = [];
      else {
        if (/^\s*[,;]|[,;]\s*$|[,;]\s*[,;]/.test(unwrapped)) return {message: "Enter each number separated by commas (for example: 4, 8, 12)."};
        values = unwrapped.split(/[\s,;]+/);
      }
    } else {
      let value = input;
      if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) value = value.replace(/,/g, "");
      values = [value];
    }
    const numbers = values.map(parseValue);
    if (numbers.some(v => !Number.isFinite(v))) return {message: "Enter plain numbers like 0.5 or 1/2 (leave units out)."};
    const expected = Array.isArray(card.answer) ? card.answer : [card.answer];
    if (values.length !== expected.length) return {message: "Expected " + expected.length + (expected.length === 1 ? " number." : " numbers in order, separated by commas (write 1000 without commas for one thousand).")};
    const mismatch = expected.findIndex((target, index) => Math.abs(numbers[index] - target) > (card.tolerance ?? 0) + Math.abs(target) * Number.EPSILON * 4);
    if (mismatch >= 0 && card.type === "list") return {correct: false, message: "Check value #" + (mismatch + 1) + " in your list." + (mismatch ? " The earlier ones are right." : "") + " You can try again or open the explanation."};
    return {correct: mismatch === -1};
  }

  function bind(root) {
    if (!root?.addEventListener || bound.has(root)) return;
    bound.add(root);
    root.addEventListener("input", event => {
      const form = event.target.closest?.("form[data-prediction]");
      if (!form) return;
      const status = form.querySelector(".prediction-status");
      status.textContent = "";
      status.classList.remove("is-ok", "is-wrong");
      const self = form.querySelector(".prediction-self");
      if (self) self.hidden = true;
    });
    root.addEventListener("submit", event => {
      const form = event.target;
      if (!form.matches("form[data-prediction]")) return;
      event.preventDefault();
      const card = cards.get(form.dataset.prediction);
      if (!card) return;
      const field = form.elements.namedItem("guess"), raw = field.value;
      const status = form.querySelector(".prediction-status");
      status.classList.remove("is-ok", "is-wrong");

      if (card.type === "observation" && card.directions) {
        const amounts = ["first", "second"].map(name => form.elements.namedItem(name).value.trim().replace(/−/g, "-"));
        if (!raw || !amounts.every(v => numeric.test(v) && Number.isFinite(Number(v)))) {
          status.textContent = "Pick an outcome and enter both measurements in the same units.";
          status.classList.add("is-wrong");
          return;
        }
        const [first, second] = amounts.map(Number);
        const isTime = /\b(ms|milliseconds?|time|faster|slower)\b/i.test(card.prompt || "");
        const tol = Math.max(Math.abs(first), Math.abs(second)) * 0.02 + Number.EPSILON * 4;
        const direction = Math.abs(second - first) <= tol ? "same" : second < first ? "lower" : "higher";
        const matched = raw === direction;
        const dirText = direction === "same" ? "about the same (within 2%)" : isTime ? (direction === "lower" ? "faster (lower ms)" : "slower (higher ms)") : direction;
        status.textContent = "Your second result was " + dirText + ". " + (matched ? "That matches your prediction." : "That differs from your prediction.") + " Open the explanation below to dig into why.";
        status.classList.add(matched ? "is-ok" : "is-wrong");
        return;
      }

      if (card.type === "observation" || card.type === "rubric") {
        const actual = form.elements.namedItem("actual");
        if (!raw.trim() || (actual && !actual.value.trim())) {
          status.textContent = !raw.trim() ? "Write a quick thought first, or click Show worked explanation to read along." : "Enter what you observed in your run, or open the explanation below.";
          (!raw.trim() ? field : actual).focus();
          return;
        }
        const reasonPanel = form.querySelector(".prediction-reason");
        const toggleBtn = form.querySelector("[data-toggle-reason]");
        if (reasonPanel) reasonPanel.hidden = false;
        if (toggleBtn) {
          toggleBtn.setAttribute("aria-expanded", "true");
          toggleBtn.textContent = toggleBtn.dataset.hideLabel || "Hide explanation";
        }
        form.querySelector(".prediction-self").hidden = false;
        status.textContent = actual ? "Compare your run against the guide below." : "Compare your notes with the worked explanation below.";
        return;
      }

      const res = evaluate(card, raw);
      if (res.message) {
        status.textContent = res.message;
        status.classList.add("is-wrong");
      } else if (res.correct) {
        status.textContent = "Correct! Click Show answer & explanation if you'd like to confirm the reasoning.";
        status.classList.add("is-ok");
      } else {
        status.textContent = "Not quite — give it another try or click Show answer & explanation.";
        status.classList.add("is-wrong");
      }
    });

    async function runCardAI(form) {
      if (!window.AIChecker) return;
      const card = cards.get(form.dataset.prediction);
      if (!card) return;
      const guess = String(form.elements.namedItem("guess")?.value || "").trim();
      const actual = String(form.elements.namedItem("actual")?.value || "").trim();
      const status = form.querySelector(".prediction-status");
      const wrap = form.querySelector("[data-ai-wrap]");
      if (!guess) {
        status.classList.remove("is-ok");
        status.classList.add("is-wrong");
        status.textContent = "Write your answer above first, then click Check with AI.";
        form.elements.namedItem("guess")?.focus();
        return;
      }
      const payload = {kind: "prediction", day: activeContext.day, guide: activeContext.guide, card, guess, actual};
      const settings = window.AIChecker.getSettings();
      if (settings.mode === "copy") {
        try {
          await window.AIChecker.copyPrompt(payload);
          status.classList.remove("is-wrong");
          status.classList.add("is-ok");
          status.textContent = "Verification prompt copied ✓ — paste it into any AI chat.";
        } catch {
          status.classList.add("is-wrong");
          status.textContent = "Could not copy automatically. Open AI settings (▾) to configure Gemini API.";
        }
        return;
      }
      if (settings.mode === "unset" || !settings.apiKey) {
        window.AIChecker.openSettings({
          payload,
          onDone: (action, saved) => {
            if (action === "copied") {
              status.classList.remove("is-wrong");
              status.classList.add("is-ok");
              status.textContent = "Verification prompt copied ✓ — paste it into any AI chat.";
            } else if (action === "saved" && saved?.apiKey && saved?.mode === "api") {
              runCardAI(form);
            }
          }
        });
        return;
      }
      const mainBtn = form.querySelector("[data-ai-action]");
      if (mainBtn) { mainBtn.disabled = true; mainBtn.textContent = "Checking…"; }
      if (wrap) {
        wrap.hidden = false;
        wrap.innerHTML = `<div class="ai-verdict is-loading">Checking with ${escape(window.AIChecker.activeModelLabel(settings.model))}…</div>`;
      }
      try {
        const res = await window.AIChecker.verify(payload);
        aiSessions.set(form, res);
        const good = res.verdict === "good";
        wrap.innerHTML = `<div class="ai-verdict ${good ? "is-good" : "is-revise"}">
          <div class="ai-verdict-head">
            <strong>${good ? "✓ Good job" : "Revise"}</strong>
            <span class="ai-model-tag">${escape(window.AIChecker.activeModelLabel(res.model))}</span>
          </div>
          <p>${window.AIChecker.inline(res.feedback)}</p>
          <div class="ai-verdict-actions">
            <button type="button" class="text-action" data-ai-chat-toggle>${good ? "Ask a follow-up" : "Discuss with AI"}</button>
            <button type="button" class="text-action" data-ai-copy-fallback>Copy prompt</button>
          </div>
          <div class="ai-inline-chat" data-ai-chat-box ${good ? "hidden" : ""}>
            <div class="ai-chat-log" data-ai-log></div>
            <div class="ai-chat-form">
              <input type="text" data-ai-chat-input placeholder="Ask a follow-up question…" autocomplete="off">
              <button type="button" class="sub" data-ai-chat-send>Send</button>
            </div>
          </div>
        </div>`;
      } catch (err) {
        wrap.innerHTML = `<div class="ai-verdict is-err">
          <div class="ai-verdict-head"><strong>Could not verify</strong></div>
          <p>${escape(err.message)}</p>
          <div class="ai-verdict-actions"><button type="button" class="text-action" data-ai-copy-fallback>Copy verification prompt instead</button></div>
        </div>`;
      } finally {
        if (mainBtn) { mainBtn.disabled = false; window.AIChecker.syncAllButtons(); }
      }
    }

    async function sendCardFollowUp(form) {
      const session = aiSessions.get(form);
      const input = form.querySelector("[data-ai-chat-input]");
      const log = form.querySelector("[data-ai-log]");
      const sendBtn = form.querySelector("[data-ai-chat-send]");
      if (!session || !input || !log) return;
      const msg = input.value.trim();
      if (!msg) return;
      input.value = "";
      log.insertAdjacentHTML("beforeend", `<div class="ai-msg is-user">${escape(msg)}</div>`);
      const pending = document.createElement("div");
      pending.className = "ai-msg is-model is-pending";
      pending.textContent = "Thinking…";
      log.appendChild(pending);
      log.scrollTop = log.scrollHeight;
      if (sendBtn) sendBtn.disabled = true;
      try {
        const reply = await window.AIChecker.followUp(session, msg);
        pending.classList.remove("is-pending");
        pending.innerHTML = window.AIChecker.inline(reply);
      } catch (err) {
        pending.classList.remove("is-pending");
        pending.classList.add("is-err");
        pending.textContent = err.message;
      } finally {
        if (sendBtn) sendBtn.disabled = false;
        log.scrollTop = log.scrollHeight;
      }
    }

    root.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target.matches?.("[data-ai-chat-input]")) {
        const form = event.target.closest("form[data-prediction]");
        if (!form) return;
        event.preventDefault();
        sendCardFollowUp(form);
      }
    });

    root.addEventListener("click", event => {
      const aiAction = event.target.closest?.("form[data-prediction] [data-ai-action]");
      if (aiAction) {
        runCardAI(aiAction.closest("form[data-prediction]"));
        return;
      }
      const aiSettings = event.target.closest?.("form[data-prediction] [data-ai-settings]");
      if (aiSettings && window.AIChecker) {
        const form = aiSettings.closest("form[data-prediction]");
        const card = cards.get(form.dataset.prediction);
        const guess = String(form.elements.namedItem("guess")?.value || "").trim();
        const actual = String(form.elements.namedItem("actual")?.value || "").trim();
        window.AIChecker.openSettings({
          payload: guess ? {kind: "prediction", day: activeContext.day, guide: activeContext.guide, card, guess, actual} : null,
          onDone: action => {
            if (action === "copied") {
              const st = form.querySelector(".prediction-status");
              if (st) { st.className = "prediction-status is-ok"; st.textContent = "Verification prompt copied ✓ — paste it into any AI chat."; }
            }
          }
        });
        return;
      }
      const chatToggle = event.target.closest?.("form[data-prediction] [data-ai-chat-toggle]");
      if (chatToggle) {
        const box = chatToggle.closest("form[data-prediction]")?.querySelector("[data-ai-chat-box]");
        if (box) {
          box.hidden = !box.hidden;
          if (!box.hidden) box.querySelector("[data-ai-chat-input]")?.focus();
        }
        return;
      }
      const chatSend = event.target.closest?.("form[data-prediction] [data-ai-chat-send]");
      if (chatSend) {
        sendCardFollowUp(chatSend.closest("form[data-prediction]"));
        return;
      }
      const copyFallback = event.target.closest?.("form[data-prediction] [data-ai-copy-fallback]");
      if (copyFallback && window.AIChecker) {
        const form = copyFallback.closest("form[data-prediction]");
        const card = cards.get(form.dataset.prediction);
        const guess = String(form.elements.namedItem("guess")?.value || "").trim();
        const actual = String(form.elements.namedItem("actual")?.value || "").trim();
        window.AIChecker.copyPrompt({kind: "prediction", day: activeContext.day, guide: activeContext.guide, card, guess, actual}).then(() => {
          copyFallback.textContent = "Copied ✓";
          setTimeout(() => { copyFallback.textContent = "Copy prompt"; }, 1800);
        }).catch(() => {});
        return;
      }
      const toggle = event.target.closest?.("[data-toggle-reason]");
      if (toggle) {
        const form = toggle.closest("form[data-prediction]");
        const panel = form?.querySelector(".prediction-reason");
        if (!panel) return;
        panel.hidden = !panel.hidden;
        toggle.setAttribute("aria-expanded", String(!panel.hidden));
        toggle.textContent = panel.hidden
          ? (toggle.dataset.showLabel || "Show explanation")
          : (toggle.dataset.hideLabel || "Hide explanation");
        return;
      }
      const button = event.target.closest?.("[data-assess]");
      const form = button?.closest("form[data-prediction]");
      if (!form) return;
      const status = form.querySelector(".prediction-status");
      status.classList.remove("is-ok", "is-wrong");
      if (button.dataset.assess === "match") {
        status.textContent = "Great — self-check recorded.";
        status.classList.add("is-ok");
      } else {
        status.textContent = "No problem — edit your answer above and compare again when ready.";
      }
    });
  }

  bind(document);
  return {view, group, entries, bind, evaluate, setContext};
})();
