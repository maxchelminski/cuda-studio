#!/usr/bin/env node
"use strict";
// Deterministic linter & invariant checker for Fieldwork CUDA Studio.
// Run: node scripts/lint-course.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const STUDIO = path.join(ROOT, "studio");
const errors = [];
const fail = msg => errors.push(msg);

// 1. Syntax check every JS file in studio/ and course-content.js
const studioJs = fs.readdirSync(STUDIO).filter(f => f.endsWith(".js")).sort();
for (const rel of ["course-content.js", ...studioJs.map(f => "studio/" + f)]) {
  try {
    execFileSync(process.execPath, ["--check", path.join(ROOT, rel)], { stdio: "pipe" });
  } catch (err) {
    fail(`Syntax error in ${rel}: ${err.stderr?.toString().trim() || err.message}`);
  }
}

// 2. Regression & hygiene guardrails on studio/ source files
const readingSrc = fs.readFileSync(path.join(STUDIO, "lesson-reading.js"), "utf8");
const legacyManualRefs = readingSrc.match(/labs\/[^"'`\s]+\.html/g) || [];
if (legacyManualRefs.length) {
  fail(`studio/lesson-reading.js still links to legacy lab manuals: ${legacyManualRefs.join(", ")}`);
}

for (const f of ["lesson-weeks-1-4.js", "lesson-weeks-5-8.js"]) {
  const src = fs.readFileSync(path.join(STUDIO, f), "utf8");
  if (/^\s*workbench:\s*"/m.test(src)) {
    fail(`studio/${f} contains dead workbench: fields (not rendered anywhere).`);
  }
}

for (const f of studioJs) {
  const src = fs.readFileSync(path.join(STUDIO, f), "utf8");
  if (/G:\\+CUDA-Studio/i.test(src)) fail(`studio/${f} hardcodes G:\\CUDA-Studio`);
  if (/RTX\s*5070/i.test(src)) fail(`studio/${f} hardcodes RTX 5070 instead of generic GPU wording`);
  if (/\bconsole\.log\s*\(/.test(src)) fail(`studio/${f} contains leftover console.log()`);
}

// 3. Load the full runtime in a clean VM and validate discriminated-union schemas + 49-lesson render
const ctx = {
  window: {},
  addEventListener: () => {},
  document: {
    addEventListener: () => {},
    getElementById: () => null,
    readyState: "complete",
    querySelectorAll: () => [],
    querySelector: () => null
  },
  location: { pathname: "/" },
  sessionStorage: { getItem: () => null, setItem: () => {} },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  console,
  Math, Number, String, Array, Object, Set, Map, RegExp, JSON, Date, parseInt, parseFloat, isNaN, isFinite
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);

const bootFiles = [
  "studio/prediction-check.js",
  "studio/predictions-primer.js",
  "studio/predictions-early.js",
  "studio/predictions-late.js",
  "studio/predictions-labs.js",
  "course-content.js",
  "studio/primer.js",
  "studio/studio-lessons.js",
  "studio/week-path.js",
  "studio/lesson-primer-guides.js",
  "studio/lesson-weeks-1-4.js",
  "studio/lesson-weeks-5-8.js",
  "studio/lesson-reading.js",
  "studio/lesson-drills.js",
  "studio/lesson-evidence.js",
  "studio/lesson-summaries.js",
  "studio/lesson-note-prompts.js",
  "studio/lesson-challenges.js",
  "studio/lesson-reinforcement.js",
  "studio/lesson-diagnostic.js",
  "studio/lesson-reader.js",
  "studio/publication.js",
  "studio/publication-export.js",
  "studio/publication-view.js"
];

for (const rel of bootFiles) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), ctx, { filename: rel });
}

const weeks = vm.runInContext("[PRIMER, ...COURSE_WEEKS]", ctx);
const studiosAll = vm.runInContext("STUDIO_LESSONS", ctx);
const LR = vm.runInContext("LessonReader", ctx);
const guides = vm.runInContext("({...PRIMER_GUIDES, ...LESSON_GUIDES_EARLY, ...LESSON_GUIDES_LATE})", ctx);
const summaries = vm.runInContext("LESSON_SUMMARIES", ctx);
const prompts = vm.runInContext("LESSON_NOTE_PROMPTS", ctx);
const drills = vm.runInContext("LESSON_DRILLS", ctx);
const preds = vm.runInContext("({...PREDICTIONS_PRIMER, ...PREDICTIONS_EARLY, ...PREDICTIONS_LATE})", ctx);

const allDays = weeks.flatMap((w, wi) => {
  const studios = studiosAll.filter(s => s.wi === wi);
  const week = studios.filter(s => s.afterDay === 0);
  w.days.forEach((d, di) => {
    week.push({ ...d, wi, di, id: `${wi}/${di}` });
    week.push(...studios.filter(s => s.afterDay === di + 1));
  });
  return week;
});

if (allDays.length !== 49) fail(`Expected 49 sessions, found ${allDays.length}`);

// Discriminated-union schema validation for prediction cards
const VALID_PRED_TYPES = new Set(["number", "list", "choice", "rubric", "observation"]);
let predCount = 0;
for (const [dayId, slots] of Object.entries(preds)) {
  for (const [slot, list] of Object.entries(slots)) {
    if (!Array.isArray(list)) { fail(`Predictions ${dayId}.${slot} is not an array`); continue; }
    for (const card of list) {
      predCount++;
      if (!VALID_PRED_TYPES.has(card.type)) fail(`Invalid prediction type "${card.type}" in ${dayId}.${slot}`);
      if (typeof card.prompt !== "string" || !card.prompt.trim()) fail(`Empty prompt in ${dayId}.${slot}`);
      if (typeof card.explain !== "string" || !card.explain.trim()) fail(`Empty explain in ${dayId}.${slot}`);
      switch (card.type) {
        case "number":
          if (typeof card.answer !== "number" || !Number.isFinite(card.answer)) fail(`Bad numeric answer in ${dayId}.${slot}`);
          break;
        case "list":
          if (!Array.isArray(card.answer) || !card.answer.every(n => typeof n === "number" && Number.isFinite(n))) {
            fail(`Bad list answer in ${dayId}.${slot}`);
          }
          break;
        case "choice":
          if (!Array.isArray(card.options) || card.options.length < 2 || !card.options.includes(card.answer)) {
            fail(`Bad choice options/answer in ${dayId}.${slot}`);
          }
          break;
        case "rubric":
        case "observation":
          break;
      }
    }
  }
}

// Validate every lesson renders cleanly and its drills & note prompts match its steps
let totalPromptedSteps = 0;
for (const d of allDays) {
  const g = guides[d.id];
  if (!g) { fail(`Missing guide for ${d.id}`); continue; }
  const sum = summaries[d.id];
  if (!Array.isArray(sum) || !sum.length || !sum.every(s => typeof s === "string" && s.trim())) {
    fail(`Missing or invalid LESSON_SUMMARIES for ${d.id}`);
  }
  const p = prompts[d.id];
  if (!p) { fail(`Missing LESSON_NOTE_PROMPTS for ${d.id}`); continue; }
  for (const k of Object.keys(p).map(Number)) {
    totalPromptedSteps++;
    if (!Number.isInteger(k) || k < 0 || k >= g.practice.length) {
      fail(`Out-of-range note prompt step ${k} in ${d.id}`);
    }
    if (!p[k] || !p[k].prompt || !p[k].guidance) fail(`Missing prompt/guidance for ${d.id} step ${k}`);
  }
  const dayDrills = drills[d.id] || [];
  for (const [idx, q] of dayDrills.entries()) {
    if (typeof q.prompt !== "string" || !q.prompt.trim()) fail(`Empty drill prompt in ${d.id}[${idx}]`);
    if (typeof q.explanation !== "string" || !q.explanation.trim()) fail(`Empty drill explanation in ${d.id}[${idx}]`);
    if (q.options) {
      if (!Array.isArray(q.options) || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) {
        fail(`Bad choice drill in ${d.id}[${idx}]`);
      }
    } else if (!Number.isFinite(Number(q.answer))) {
      fail(`Bad numeric drill in ${d.id}[${idx}]`);
    }
  }

  const html = LR.view(d, { note: "", done: 0, choice: null, steps: [], drills: {} }, {
    crumb: "", storageFailed: false, studio: "", portfolio: "", handoff: "", recall: "", sequence: ""
  });
  if (/>\s*undefined\s*</i.test(html) || /\bundefined\b/.test(html.replace(/undefined behavior/gi, ""))) {
    fail(`Rendered HTML for ${d.id} contains "undefined"`);
  }
  // Ensure every Guided Exercise step places instructions, commands, explorer links, and prior notes BEFORE its Quick check
  for (const [, stepHtml] of html.matchAll(/<li class="practice-item">([\s\S]*?)<\/li>/g)) {
    const checkPos = stepHtml.lastIndexOf('class="prediction-group"');
    if (checkPos === -1) continue;
    for (const marker of ['class="step-links"', 'class="step-embed"', 'class="prior-note-bar"', 'class="step-sublist"']) {
      const mPos = stepHtml.indexOf(marker);
      if (mPos !== -1 && mPos > checkPos) {
        fail(`${d.id} places ${marker} AFTER Quick check instead of before it`);
      }
    }
  }
}

// 4. Unit test 2-way step note sync helpers
const h = LR._stepNoteHelpers;
const saved = h.upsertStepNote("", 2, "Measure batches", "p50 = 0.084 ms", "Record `p50` median.");
if (!saved.includes("> Prompt: Record p50 median.")) fail("upsertStepNote failed to write > Prompt: line");
if (h.extractStepNote(saved, 2) !== "p50 = 0.084 ms") fail("extractStepNote failed to strip > Prompt: line");
if (!h.hasStepNote(saved, 2)) fail("hasStepNote returned false for saved step");
const parsed = h.parseNoteBlocks(saved);
if (parsed.length !== 1 || parsed[0].type !== "step" || parsed[0].num !== 2) fail("parseNoteBlocks discriminated union failed");

// 5. Validate Portfolio milestones, table editor, runs.txt parser & Markdown export
const pubBriefs = vm.runInContext("PUBLICATION_BRIEFS", ctx);
const pubExport = vm.runInContext("PublicationExport", ctx);
const pubPortfolio = vm.runInContext("Portfolio", ctx);
const VALID_PUB_FIELD_TYPES = new Set(["input", "textarea", "table"]);
for (const [id, brief] of Object.entries(pubBriefs)) {
  if (!Array.isArray(brief.stages) || brief.stages.length < 3) fail(`Portfolio ${id} missing sequential stages`);
  for (const field of pubExport.allFields(brief)) {
    if (!VALID_PUB_FIELD_TYPES.has(field.type)) fail(`Portfolio ${id} field "${field.key}" has invalid type "${field.type}"`);
  }
  const md = pubExport.markdown(brief, { title: "Test study", [brief.envKey || "rerun"]: "Test GPU · sm_120" });
  if (!md.includes("# Test study")) fail(`Portfolio ${id} markdown missing title`);
  if (brief.exportFooter && !md.includes("## Reproduce")) fail(`Portfolio ${id} markdown missing auto-generated Reproduce & Credits footer`);
  if (brief.envKey && !md.includes("Test GPU · sm_120")) fail(`Portfolio ${id} markdown missing auto-injected hardware line`);
}
const sampleRun = [
  "=== digits 1797 ===",
  "NVIDIA GeForce GPU  sm_120  runtime 12080  driver API 13050  median of 9 CUDA event measurements",
  "Row-major C[360,1437] = A[360,64] B[64,1437]; FP64 dot checks 1028/517320",
  "naive               0.0720 ms (min 0.0680, max 0.0920)  917.2 GFLOP/s",
  "  naive: rel_L2=5.1e-08 max_abs=2.3e-07",
  "  nearest-image label agreement 352/360",
  "student             0.0360 ms (min 0.0320, max 0.0510)  1834.4 GFLOP/s",
  "  student: rel_L2=5.2e-08 max_abs=2.4e-07",
  "  nearest-image label agreement 352/360",
  "tile16              0.0380 ms (min 0.0350, max 0.0550)  1737.8 GFLOP/s",
  "cuBLAS FP32         0.0150 ms (min 0.0140, max 0.0210)  4402.5 GFLOP/s"
].join("\n");
const parsedRun = pubPortfolio._helpers.parseWeek2Runs(sampleRun);
if (parsedRun.timingRows.length !== 1 || parsedRun.timingRows[0][5] !== "2.00×" || parsedRun.checkRows[0][3] !== "352/360" || !parsedRun.envLine.includes("sm_120")) {
  fail("Portfolio parseWeek2Runs failed unit check");
}

if (errors.length) {
  console.error(`LINT FAILED (${errors.length} issue${errors.length === 1 ? "" : "s"}):`);
  for (const e of errors) console.error("  -", e);
  process.exit(1);
}

console.log(`ALL CHECKS PASSED: ${allDays.length} sessions, ${totalPromptedSteps} note prompts, ${predCount} prediction cards, 0 legacy manual links, 0 hygiene issues.`);
