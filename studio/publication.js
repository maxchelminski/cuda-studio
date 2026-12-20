window.PUBLICATION_BRIEFS = {
  '2/4': {
    title: 'Does tiling pay for a handwritten digit search?',
    minutes: 35,
    pitch: 'A reader draws an 8×8 digit. Finding its closest match in a gallery takes only 64 multiply-adds per candidate. Does shared-memory tiling still beat a naive kernel at K = 64, and how does the answer change when you stretch K to 256?',
    folder: 'build\\portfolio\\week2-digit-search',
    exportFilename: 'README.md',
    deliverables: [
      { file: 'runs.txt', how: 'Auto-saved in Step 3' },
      { file: 'digits-sources.zip', how: 'Auto-packaged in Step 3' },
      { file: 'README.md', how: 'Downloaded in Step 5 (credits & replay auto-included)' }
    ],
    exportFooter: [
      '## Reproduce & Credits',
      '',
      '- **Raw benchmark output:** `runs.txt` (9 CUDA-event timings per method on device buffers, FP64 dot checks, and nearest-image label agreement).',
      '- **Source & replay archive:** `digits-sources.zip` — contains the edited `labs/compute/learner.cuh`, `labs/compute/gemm.cuh`, build files, dataset checksum record, and step-by-step `REPRODUCE.md`.',
      '- **Starter vs. author work:** Baseline (`naive`), reference tiled (`tile16`), cuBLAS wrappers, and timing harness come from CUDA Studio; `student_gemm` in `labs/compute/learner.cuh` (and its launch grid in `labs/compute/gemm.cuh`) are the author’s edits.',
      '- **Dataset credit:** E. Alpaydin and C. Kaynak, *Optical Recognition of Handwritten Digits*, UCI Machine Learning Repository (CC BY 4.0, DOI `10.24432/C50P49`). Conversion and checksum details are bundled inside `digits-sources.zip` (`labs/compute/data/DIGITS-CREDIT.md`).'
    ].join('\n'),
    stages: [
      {
        title: 'Predict before measuring',
        body: 'You will compare your Week 2 tiled kernel (`student_gemm`) against `naive`, `tile16`, and `cuBLAS FP32` across three shapes: **real digits** (`360 × 1437 × 64`), **seeded random** at the exact same shape (`360 × 1437 × 64`), and **seeded random** with a longer inner dimension (`360 × 1437 × 256`). Lock in your prediction before running Step 3.',
        priorNotes: [
          { id: '2/0', step: 1, label: 'Week 2 · Day 1 notes (digit cosine similarity)' },
          { id: '2/4', step: 2, label: 'Week 2 · Day 5 · Step 2 notes (benchmark table)' }
        ],
        fields: [
          {
            key: 'retrieval',
            label: 'Your hypothesis before running',
            prompt: 'What does a normalized dot product measure between two 8×8 digits? Across `360×1437×64` (real digits), `360×1437×64` (random), and `360×1437×256` (random), where do you expect tiling to gain the most, and why?',
            placeholder: 'State what normalized dot products measure, whether you expect tiling to pay off at K = 64, and what you expect to change at K = 256...'
          }
        ]
      },
      {
        title: 'Describe your kernel edit',
        body: 'Summarize what you changed in `labs/compute/learner.cuh` (`student_gemm`) and `labs/compute/gemm.cuh` (`student_grid`) relative to the starter `naive` kernel. If you touched either file since Day 5, rebuild once with `powershell -ExecutionPolicy Bypass -File .\\Build-Native.ps1` before Step 3.',
        priorNotes: [
          { id: '2/2', step: 2, label: 'Week 2 · Day 3 · Step 2 notes (shared-memory tiling)' },
          { id: '2/3', step: 2, label: 'Week 2 · Day 4 · Step 2 notes (2-output GEMM)' }
        ],
        fields: [
          {
            key: 'tile',
            label: 'My kernel change',
            prompt: 'Explain your shared-memory tile loads, two-column register reuse (if included), and launch-grid change in plain words. Trace one reused value from `A` and one partial edge tile (why out-of-bounds threads pad with `0.0f` and still hit both `__syncthreads()` barriers).',
            placeholder: 'Describe how your 16×16 block loads A and B tiles, reuses values, and handles partial edge tiles...'
          }
        ]
      },
      {
        title: 'Run all three workloads & package your folder',
        body: 'Run this single PowerShell block from the course root. It creates `build\\portfolio\\week2-digit-search\\`, runs all three benchmarks while automatically saving the complete raw console output to `runs.txt`, and packages your current `learner.cuh`, `gemm.cuh`, build files, dataset credit, and `REPRODUCE.md` into `digits-sources.zip` in that exact same folder.',
        command: {
          label: 'Run benchmarks + create build\\portfolio\\week2-digit-search\\',
          code: String.raw`& .\Course-Environment.ps1 -RuntimeOnly
$out = New-Item -ItemType Directory -Force 'build\portfolio\week2-digit-search'
$lab = '.\build\compute\Release\compute_lab.exe'
@(
  "=== digits 1797 ===";       & $lab digits 1797
  "=== gemm 360 1437 64 ===";  & $lab gemm 360 1437 64
  "=== gemm 360 1437 256 ==="; & $lab gemm 360 1437 256
) | Tee-Object -FilePath (Join-Path $out 'runs.txt')
$zip = Join-Path $out 'digits-sources.zip'
if (Test-Path $zip) { Remove-Item $zip -Force }
python -B labs/publication-example/pack_sources.py 2 --output $zip`
        },
        fields: [
          {
            key: 'shapes',
            label: 'Measurements by input',
            prompt: 'Report one row per workload using median GPU ms (CUDA events on device buffers), the min–max spread across the 9 `student` samples, and `naive / student` speedup at matched strict FP32 precision. Keep `cuBLAS TF32 allowed` separate if you mention it.',
            template: '| Input (M × N × K) | naive (ms) | student median (min–max ms) | tile16 (ms) | cuBLAS FP32 (ms) | naive / student |\n| --- | ---: | ---: | ---: | ---: | ---: |\n| digits 1797 (360 × 1437 × 64) | | | | | |\n| random (360 × 1437 × 64) | | | | | |\n| random (360 × 1437 × 256) | | | | | |\n\n- Comparing `digits 1797` vs. `random 360×1437×64` isolates:\n- Comparing `random 360×1437×64` vs. `random 360×1437×256` isolates:',
            placeholder: 'Click "Insert table template" above to fill in your three measured rows...'
          }
        ]
      },
      {
        title: 'Verify accuracy & write your verdict',
        body: 'Check the printed `FP64 dot checks`, `student` `rel_L2` errors, and `nearest-image label agreement` in `runs.txt`, then judge whether the numbers actually support your Step 1 prediction.',
        fields: [
          {
            key: 'scores',
            label: 'Numerical and retrieval checks',
            prompt: 'Record `FP64 dot checks` coverage and `student` `rel_L2` for all three runs, plus `nearest-image label agreement` on `digits 1797` (random matrices have no digit labels). What mistake could label agreement alone miss?',
            template: '- digits 1797: FP64 checks = , student rel_L2 = , nearest-image label agreement = /360\n- random 360×1437×64: FP64 checks = , student rel_L2 = \n- random 360×1437×256: FP64 checks = , student rel_L2 = \n- What label agreement alone could miss: ',
            placeholder: 'Paste your FP64 check coverage, rel_L2 errors, and label agreement...'
          },
          {
            key: 'verdict',
            label: 'What the experiment settled',
            prompt: 'Where did your Step 1 prediction hold or fail? If `student` and `naive` min–max ranges overlapped heavily, state only what the evidence supports, and name one competing explanation or next shape you would test.',
            placeholder: 'Compare your results against Step 1, note any overlapping timing jitter, and name the next shape/bottleneck to test...'
          }
        ]
      },
      {
        title: 'Title & export README.md',
        body: 'Give your case study a concrete title that states your finding, optionally paste the hardware/driver header from the top of `runs.txt`, and download `README.md` into `build\\portfolio\\week2-digit-search\\`. Dataset credits (Alpaydin & Kaynak, CC BY 4.0) and reproduction links (`runs.txt` + `digits-sources.zip`) are appended automatically.',
        fields: [
          {
            key: 'title',
            kind: 'input',
            label: 'Case study title',
            prompt: 'Name the result you can defend (e.g. "Shared-memory tiling speeds up 8×8 digit search at K = 64 and widens at K = 256").',
            placeholder: 'Your headline result...'
          },
          {
            key: 'rerun',
            label: 'Hardware & run environment (optional)',
            required: false,
            prompt: 'Paste the first GPU/driver line from `runs.txt` (plus any custom `K` if you changed `256`). Credits and replay steps are added automatically on download.',
            placeholder: 'e.g. NVIDIA GPU (sm_...), CUDA runtime ..., driver ..., built via Build-Native.ps1'
          }
        ]
      }
    ]
  },

  '4/4': {
    title: 'What does the shutter hide?',
    minutes: 40,
    pitch: 'In Sluice 09 the same colony squeezes under a moving shutter. Can a reader see where your group-box traversal skips work, and does that saving predict how long the finished frame takes?',
    folder: 'build\\portfolio\\week4-sluice09',
    exportFilename: 'README.md',
    deliverables: [
      { file: 'runs.txt', how: 'Auto-saved in Step 3' },
      { file: 'student-beauty.png, reference-work.png, student-work.png', how: 'Auto-saved in Step 3' },
      { file: 'sluice-sources.zip', how: 'Auto-packaged in Step 3' },
      { file: 'README.md', how: 'Downloaded in Step 5 (credits & replay auto-included)' }
    ],
    exportFooter: [
      '## Reproduce & Credits',
      '',
      '- **Raw measurements & image panels:** `runs.txt` (primary-ray link counts, exact-hit checks, and 9-trial beauty benchmarks at gates `0.25` and `0.8`), plus `student-beauty.png`, `reference-work.png`, and `student-work.png`.',
      '- **Source & replay archive:** `sluice-sources.zip` — contains the edited `labs/nightshift/creature.cuh`, headless renderer, texture assets, and `REPRODUCE.md`.',
      '- **Starter vs. author work:** Sluice 09 scene, reference traversal, and harness come from CUDA Studio; `studentVisitsGroup` in `labs/nightshift/creature.cuh` is the author’s edit.',
      '- **Asset credit:** *Painted Concrete* material by Dimitrios Savva and Dario Barresi (CC0, Poly Haven); source and conversion details are bundled in `sluice-sources.zip` (`labs/nightshift/assets/painted-concrete-source.txt`).'
    ].join('\n'),
    stages: [
      {
        title: 'Predict under shutter compression',
        body: 'You will compare two gate openings (`0.25` compressed vs. `0.8` open) with camera, time, resolution (`640 × 360`), sampling, and lighting effects held strictly fixed. Lock in your prediction before measuring.',
        priorNotes: [
          { id: '4/creature', step: 1, label: 'Sluice 09 · Step 1 notes (outer strand vs. center)' },
          { id: '4/creature', step: 5, label: 'Sluice 09 · Step 5 notes (link savings vs. GPU speedup)' }
        ],
        fields: [
          {
            key: 'gate',
            label: 'Prediction under compression',
            prompt: 'Which gate opening (`0.25` vs. `0.8`) do you expect to leave more link tests per primary ray — and will that same opening show the larger drop in full-frame beauty time? Explain the geometry you have in mind.',
            placeholder: 'State which gate opening is harder and whether link-test savings will translate directly to frame time...'
          }
        ]
      },
      {
        title: 'Describe your traversal change',
        body: 'Summarize your `studentVisitsGroup` edit in `labs/nightshift/creature.cuh` and why skipping a 5-link group box never drops a valid closer hit.',
        priorNotes: [
          { id: '4/creature', step: 3, label: 'Sluice 09 · Step 3 notes (creature.cuh edit)' }
        ],
        fields: [
          {
            key: 'groups',
            label: 'My traversal change',
            prompt: 'Give your rejection rule in plain words or a short snippet. Explain when it is safe to skip a group box even if the ray intersects it (`entry > closest`).',
            placeholder: 'Describe how studentVisitsGroup tests the 5-link group box against closest...'
          }
        ]
      },
      {
        title: 'Measure both openings, capture panels & package your folder',
        body: 'Run this single PowerShell block from the course root. It creates `build\\portfolio\\week4-sluice09\\`, logs both gate benchmarks (`0.25` and `0.8`) to `runs.txt`, exports all three identically framed PNG panels (`student-beauty.png`, `reference-work.png`, `student-work.png` — change `$gate` if you prefer `0.8`), and packages `sluice-sources.zip` in the same folder.',
        command: {
          label: 'Run benchmarks + export 3 PNGs + package build\\portfolio\\week4-sluice09\\',
          code: String.raw`& .\Course-Environment.ps1 -RuntimeOnly
$out = New-Item -ItemType Directory -Force 'build\portfolio\week4-sluice09'
$scene = '.\labs\nightshift\nightshift.py'
$counter = '.\labs\nightshift\creature_counts.py'
$shot = @('--width','640','--height','360','--time','2','--yaw','0','--pitch','0')
@(
  foreach ($g in '0.25','0.8') {
    "=== gate $g counter ==="; python -B $counter @shot --control $g
    if ($LASTEXITCODE) { throw 'Hit check failed.' }
    "=== gate $g beauty ===";  python -B $scene @shot --scene creature --control $g --features 7 --samples 1 --view beauty --bench --trials 9
    if ($LASTEXITCODE) { throw 'Beauty check failed.' }
  }
) | Tee-Object -FilePath (Join-Path $out 'runs.txt')
$gate = '0.25'
foreach ($panel in 'student-beauty','reference-work','student-work') {
  $mode, $view = $panel.Split('-')
  python -B $scene @shot --scene creature --control $gate --features 7 --samples 1 --mode $mode --view $view --save (Join-Path $out ($panel + '.png'))
  if ($LASTEXITCODE) { throw 'Frame export failed.' }
}
$zip = Join-Path $out 'sluice-sources.zip'
if (Test-Path $zip) { Remove-Item $zip -Force }
python -B labs/publication-example/pack_sources.py 4 --output $zip`
        },
        fields: [
          {
            key: 'panels',
            label: 'Three views of one shot',
            prompt: 'Reference your three local PNGs (`student-beauty.png`, `reference-work.png`, `student-work.png`), state the gate opening, note that `Work` shows primary-ray link tests on a log color scale, and point out one spot where your edit saves work and one where it fades.',
            template: '![Student beauty](student-beauty.png)\n![Reference work](reference-work.png)\n![Student work](student-work.png)\n\n- Gate opening captured: 0.25 (640×360, time=2, yaw=0, pitch=0)\n- Region where Work drops noticeably:\n- Region where savings fade (and why in Beauty):',
            placeholder: 'Click "Insert table template" above to link the three PNGs and write your caption...'
          }
        ]
      },
      {
        title: 'Compare link counts against full-frame GPU time',
        body: 'Tabulate primary-ray link counts alongside `gpu_p50_ms` and `gpu_p95_ms` (remember GPU time covers creature preparation + rendering, while host time adds readback), then explain any gap between link-test reduction and frame speedup.',
        fields: [
          {
            key: 'cost',
            label: 'From link counts to frame time',
            prompt: 'Group `reference` and `student` by gate (`0.25` and `0.8`) with mean/max primary link tests, GPU `p50`/`p95` ms, and exact-hit / differing-pixel checks. Which observation surprised you?',
            template: '| Gate | Mode | Mean / max primary link tests | GPU p50 / p95 (ms) | Exact-hit & differing pixels |\n| --- | --- | ---: | ---: | --- |\n| 0.25 | reference | | | |\n| 0.25 | student | | | |\n| 0.8 | reference | | | |\n| 0.8 | student | | | |\n\n- Most surprising observation:',
            placeholder: 'Fill in your two-opening table from runs.txt...'
          },
          {
            key: 'bounds',
            label: 'Where the shortcut stops helping',
            prompt: 'Name one rendering stage outside the primary-ray link counter (e.g., preparation, shadows, reflections, or shading) and explain how it caps full-frame speedup.',
            placeholder: 'Explain what work remains even when primary-ray link tests drop sharply...'
          }
        ]
      },
      {
        title: 'Title & export README.md',
        body: 'Give your field report a clear title, optionally paste your GPU/driver line from `runs.txt`, and download `README.md` into `build\\portfolio\\week4-sluice09\\`. Sluice 09 & Poly Haven CC0 texture credits and replay instructions are appended automatically.',
        fields: [
          {
            key: 'title',
            kind: 'input',
            label: 'Case study title',
            prompt: 'Name the result you can defend.',
            placeholder: 'Your headline result...'
          },
          {
            key: 'capture',
            label: 'Hardware & camera note (optional)',
            required: false,
            prompt: 'Paste your GPU/driver info and any non-default gate or camera angle you captured. Credits and replay links are added automatically on download.',
            placeholder: 'e.g. GPU model, driver, CUDA runtime, gate 0.25...'
          }
        ]
      }
    ]
  },

  '8/4': {
    title: 'The case that could overturn my optimization',
    minutes: 40,
    pitch: 'A stranger should be able to challenge your strongest capstone result. Give them the input most likely to break it, the check that catches a real bug, and a direct route from a fresh run to a verdict.',
    folder: 'build\\portfolio\\week8-capstone',
    exportFilename: 'README.md',
    deliverables: [
      { file: 'runs.txt', how: 'Raw timings & checks for both workloads' },
      { file: 'witness.txt', how: 'Smallest bug-catching witness input & expected check' },
      { file: 'reproduce.ps1 (or reproduce.md)', how: 'Exact project-relative replay commands' },
      { file: 'README.md', how: 'Downloaded in Step 5 (reproduction footer auto-included)' }
    ],
    exportFooter: [
      '## Reproduce & Provenance',
      '',
      '- **Replay commands:** `reproduce.ps1` / `reproduce.md` (project-relative paths, no machine-specific paths).',
      '- **Raw outputs:** `runs.txt` (matched baseline vs. candidate pairs across both representative and held-out stress workloads) and `witness.txt` (minimal defect witness and passing corrected output).',
      '- **Attribution:** Clearly distinguishes the author’s single targeted optimization from starter harness and library code.'
    ].join('\n'),
    stages: [
      {
        title: 'State the decision & stress prediction',
        body: 'Pull your Week 8 Day 1 contract and Day 4 stress-test notes. State who would use your optimization, what single bottleneck you changed, and which held-out stress input could erase the win.',
        priorNotes: [
          { id: '8/0', step: 1, label: 'Week 8 · Day 1 notes (capstone contract)' },
          { id: '8/3', step: 1, label: 'Week 8 · Day 4 notes (stress & held-out test)' }
        ],
        fields: [
          {
            key: 'decision',
            label: 'The decision and my contribution',
            prompt: 'Who would use this result? What was the baseline, what single algorithmic/kernel change did you make, and what mechanism should improve?',
            placeholder: 'State the target decision, baseline, your edit, and expected mechanism...'
          },
          {
            key: 'stress',
            label: 'Two workloads and a prediction',
            prompt: 'Name your representative input and your held-out stress input. What single variable did you change, what stayed fixed, and where did you expect the baseline to catch up?',
            placeholder: 'Describe both workloads and your pre-run prediction...'
          }
        ]
      },
      {
        title: 'Document your bug-catching witness',
        body: 'Use your Week 8 Day 2 deliberately planted defect to prove your correctness oracle can actually fail — then confirm only the repaired kernel is timed.',
        priorNotes: [
          { id: '8/1', step: 2, label: 'Week 8 · Day 2 notes (oracle & planted defect)' }
        ],
        fields: [
          {
            key: 'witness',
            label: 'A check that catches a real mistake',
            prompt: 'Give the smallest witness input, expected answer or tolerance, observed failure on the planted bug, and passing result after fixing it. Why would a weaker check have missed it?',
            placeholder: 'Describe the witness input, planted failure, and repaired pass...'
          }
        ]
      },
      {
        title: 'Record matched-pair evidence & limits',
        body: 'Create `build\\portfolio\\week8-capstone\\` and save your raw matched-pair runs (`runs.txt`), witness output (`witness.txt`), and replay script (`reproduce.ps1`), then summarize the evidence and its exact operating boundary.',
        priorNotes: [
          { id: '8/2', step: 2, label: 'Week 8 · Day 3 notes (work counter & edit)' },
          { id: '8/3', step: 3, label: 'Week 8 · Day 4 notes (matched-pair timings)' }
        ],
        fields: [
          {
            key: 'evidence',
            label: 'What the runs show',
            prompt: 'Report baseline vs. corrected median time, min–max spread, one countable work metric, quality/error check, and timing scope for both workloads.',
            template: '| Workload | Baseline median (min–max) | Candidate median (min–max) | Work metric | Quality / error check |\n| --- | ---: | ---: | ---: | --- |\n| Representative | | | | |\n| Held-out stress | | | | |\n\n- Timing scope & repetition count:',
            placeholder: 'Click "Insert table template" above to record both workloads...'
          },
          {
            key: 'limit',
            label: 'The boundary of the claim',
            prompt: 'Where would you still choose the baseline, or which crossover remains untested? Put explicit numbers on the range you actually measured.',
            placeholder: 'State the exact tested envelope and where the baseline wins or ties...'
          }
        ]
      },
      {
        title: 'Title & export README.md',
        body: 'Give your capstone report a clear verdict title, note your hardware/toolkit versions and data provenance, and download `README.md` into `build\\portfolio\\week8-capstone\\`.',
        fields: [
          {
            key: 'title',
            kind: 'input',
            label: 'Case study title',
            prompt: 'Name the decision and condition you can defend.',
            placeholder: 'Your headline decision...'
          },
          {
            key: 'replay',
            label: 'Hardware, versions & first-run check (optional)',
            required: false,
            prompt: 'List GPU, toolkit/compiler versions, external input credits (if any), and the one check a reader should see pass on their first run.',
            placeholder: 'GPU, CUDA toolkit, compiler, input provenance, and expected first-run PASS check...'
          }
        ]
      }
    ]
  }
};
