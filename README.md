# Fieldwork · CUDA Studio

A self-paced, 49-session interactive CUDA & C++ course (~155 hours): a 5-session C++ on-ramp, 40 core CUDA engineering days, and 4 real-time **Night Shift** graphics studios. Every session follows three tabs — **1. Learn**, **2. Guided Exercise**, and **3. Check & Save** — with interactive prediction checks, step-level guided notepads, hands-on C++/CUDA coding labs, and a dynamic spaced-repetition review queue.

## Quick start (clone & take the course)

1. **Clone the repository**
   ```powershell
   git clone https://github.com/maxchelminski/cuda-studio.git
   cd cuda-studio
   ```
2. **Check prerequisites** *(Windows + NVIDIA CUDA GPU)*
   - Install the [NVIDIA CUDA Toolkit](https://developer.nvidia.com/cuda-downloads), [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Desktop development with C++), and [Python 3](https://www.python.org/downloads/).
   - Double-click **`Course PowerShell.cmd`** inside the cloned folder and verify your workstation:
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\Check-Setup.ps1 -VerifyLabs
     ```
   - *(Tip: create a personal branch like `git checkout -b my-progress` if you want to commit your own solutions locally without conflicting with future course updates.)*
3. **Open the course in your browser**
   - Double-click **`index.html`** (or **`Start Course.cmd`**) and click **Start the C++ on-ramp**.
   - All lessons, diagrams, interactive explorers, and datasets work offline, and your progress + notes auto-save in your browser.
4. **Work through each session**
   - Read **1. Learn** and answer the quick checks.
   - Switch to **2. Guided Exercise**, run commands in **`Course PowerShell.cmd`**, edit files with `.\Edit-CourseFile.ps1 <file>` (VS Code by default, or run `$env:CUDA_COURSE_EDITOR = 'Notepad++'`), and use each step's **Open notepad** button to save structured measurements and answers.
   - Finish on **3. Check & Save** to review your assembled notes and click **Mark session complete**.

> Keep opening `index.html` from the same folder and browser to preserve your progress, and use **Notebook → Export notebook** periodically to save a local JSON backup (backups are gitignored).

---

## Dynamic spaced reviews

Completed sessions enter the **Dynamic review queue** inside **Notebook** starting the next day. Instead of repeating the exact same static question every day, the built-in parametric generator creates fresh numbers, dimensions, memory layouts, and scenarios each time (and you can click **New question** anytime for another variation). Rate each review **Again**, **Good**, or **Easy** to adjust when it comes back.

If you'd like AI-generated conceptual follow-ups as well, open **Notebook → Review settings · Optional Gemini API** and paste a free Gemini API key (stored only in your browser, never exported in notebook JSON). If the free tier rate-limits or is offline, it automatically falls back to a fresh local question.

## Tracked Night Shift graphics studios

| Scheduled point | Studio session | Focus |
|---|---|---|
| After Week 4, Day 3 | [After the last train](index.html#day/4/lighting) | Ray–box bay culling with puddle reflections |
| After Week 4, Day 4 | [Sluice 09](index.html#day/4/creature) | Hierarchical 5-link culling on a 76-worm colony |
| After Week 6, Day 4 | [Selvedge](index.html#day/6/textile) | UV-anchored fabric tears and ray–patch culling |
| Start of Week 8 | [Signal / Soundstage](index.html#day/8/soundstage) | Near-first BVH traversal and independent ray-packet verification |

Double-click **`Start Night Shift.cmd`** to run the live interactive scenes, or browse captures in the [Night Shift gallery](labs/nightshift/index.html).

## Native CUDA labs & workstation commands

| Lab | Launcher / command | What you optimize |
|---|---|---|
| Abyssal Swarm | `Start Swarm.cmd` / `python -B labs/render/swarm.py` | Tiled capsule culling & shared-memory candidate lists |
| Tension Study (Knit) | `Start Knit.cmd` / `python -B labs/knit/knit.py` | Gathered Jacobi cloth constraints & tearing |
| Ink Tunnel (Flow) | `Start Flow.cmd` / `python -B labs/flow/flow.py` | Shared-memory halo & two-sweep fused Poisson solver |
| Numeric workbench | `.\build\compute\Release\compute_lab.exe` | Matrix chains, tiled GEMM, CSR SpMV, block reductions, Poisson |
| Chunked digit pipeline | `python -B labs/pipeline/pipeline.py` | Double-buffered pinned transfers & dual-stream overlap |
| Blackwell special topic | `labs/blackwell/` | Block-scaled FP4/FP8 quantization & CUTLASS SM 120 |

- Rebuild native C++/CUDA suites from Course PowerShell: `powershell -ExecutionPolicy Bypass -File .\Build-Native.ps1`
- Re-verify installed toolchains & labs: `powershell -ExecutionPolicy Bypass -File .\Check-Setup.ps1 -VerifyLabs`
- Three portfolio milestones (Weeks 2, 4, and 8) let you export a reproducible Markdown write-up directly from the Notebook.
