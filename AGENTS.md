# Engineering & AI Guardrails for CUDA Studio

This repo is a **zero-build static web app** (plain HTML, CSS, and vanilla JS served directly on GitHub Pages from `main`) plus local C++/CUDA/Python labs.

## Mandatory Verification Gate
Before committing any change to `studio/`, `course-content.js`, or `index.html`, run:

```powershell
node scripts/lint-course.js
```

Do not commit if `lint-course.js` fails.

## Design & Simplicity Rules
1. **Question every abstraction.** Cut unused wrappers, dead fields, and redundant branches instead of layering workarounds on top of old code.
2. **Use discriminated unions for variant data.** Every structured record with multiple shapes must carry an explicit discriminant tag (e.g. `type: "number" | "list" | "choice" | "rubric" | "observation"`, `type: "preamble" | "step" | "other"`), never overlapping optional boolean flags.
3. **Single source of truth.** Never duplicate parsers, formatters, or lesson copy across files — share helpers cleanly (for example, `LessonReader._stepNoteHelpers`).
4. **Sequential, self-contained lessons.**
   - Never link legacy multi-week lab manuals (`labs/*/README.html`, `labs/nightshift/manual.html`) inside `studio/lesson-reading.js`. Keep hands-on steps inside each lesson's **Guided Exercise**.
   - Never spoil an inline Quick check in the paragraph immediately preceding it; use `section.after` for post-check takeaways.
   - Never hardcode machine-specific paths (`G:\CUDA-Studio`) or a single GPU model (`RTX 5070`) in course UI copy.
5. **Preserve user state & local lab work.**
   - Keep `localStorage` schema (`fieldwork.cuda.1`) 100% backward-compatible.
   - Never stage, commit, or overwrite uncommitted learner lab files under `labs/`.
