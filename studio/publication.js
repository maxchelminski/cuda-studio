window.PUBLICATION_BRIEFS = {
  '2/4': {
    title: 'Does tiling pay for a handwritten digit search?',
    minutes: 35,
    pitch: 'A reader draws an 8×8 digit. Finding its closest match in a gallery takes only 64 multiply-adds per candidate. Does shared-memory tiling still beat a naive kernel at K = 64, and how does the answer change when you stretch K to 256?',
    folder: 'build\\portfolio\\week2-digit-search',
    exportFilename: 'README.md',
    envKey: 'rerun',
    runsImport: 'week2',
    deliverables: [
      { file: 'runs.txt', how: 'Auto-saved in Step 3' },
      { file: 'src/', how: 'Your learner.cuh, gemm.cuh & full CMake project (Step 3)' },
      { file: 'build-and-run.ps1', how: 'Standalone Windows+CUDA replay script (Step 3)' },
      { file: 'README.md', how: 'Downloaded in Step 5 (GPU info, credits & replay auto-included)' }
    ],
    exportFooter: [
      '## Reproduce & Credits',
      '',
      '- **Standalone replay:** Run `.\\build-and-run.ps1` from inside this folder on a Windows machine with NVIDIA CUDA Toolkit, Visual Studio C++ Build Tools, CMake, and Ninja — it compiles `src/` cleanly and regenerates `runs.txt`.',
      '- **Inspect the code:** See [`src/learner.cuh`](src/learner.cuh) (`student_gemm`) and [`src/gemm.cuh`](src/gemm.cuh) (`student_grid` launch); raw 9-trial CUDA-event timings and FP64 checks are in [`runs.txt`](runs.txt).',
      '- **Starter vs. author work:** Baseline (`naive`), reference tiled (`tile16`), cuBLAS wrappers, and timing harness come from CUDA Studio; `student_gemm` in `src/learner.cuh` and its launch grid in `src/gemm.cuh` are the author’s edits.',
      '- **Dataset credit:** E. Alpaydin and C. Kaynak, *Optical Recognition of Handwritten Digits*, UCI Machine Learning Repository (CC BY 4.0, DOI `10.24432/C50P49`). Conversion and checksum details are in [`src/data/DIGITS-CREDIT.md`](src/data/DIGITS-CREDIT.md).'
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
            type: 'textarea',
            key: 'retrieval',
            label: 'Your hypothesis before running',
            prompt: 'What does a normalized dot product measure between two 8×8 digits? Across `360×1437×64` (real digits), `360×1437×64` (random), and `360×1437×256` (random), where do you expect tiling to gain the most, and why?',
            placeholder: 'State what normalized dot products measure, whether you expect tiling to pay off at K = 64, and what you expect to change at K = 256...'
          }
        ]
      },
      {
        title: 'Describe the kernels being compared',
        body: 'Open your source files below if you want to check exact indexing or launch-grid sizes (if you edit either file, rebuild once with `powershell -ExecutionPolicy Bypass -File .\\Build-Native.ps1` before Step 3).',
        command: {
          label: 'Open your kernel & launch files to review',
          code: String.raw`.\Edit-CourseFile.ps1 .\labs\compute\learner.cuh
.\Edit-CourseFile.ps1 .\labs\compute\gemm.cuh`
        },
        priorNotes: [
          { id: '2/2', step: 2, label: 'Week 2 · Day 3 · Step 2 notes (shared-memory tiling)' },
          { id: '2/3', step: 2, label: 'Week 2 · Day 4 · Step 2 notes (2-output GEMM)' }
        ],
        fields: [
          {
            type: 'textarea',
            key: 'tile',
            label: 'Implementations compared',
            prompt: 'Introduce the three CUDA kernels in order: **(1) `naive`** (1 output/thread directly from global memory, no shared-memory reuse), **(2) `tile16`** (reference 16×16 shared-memory tiled kernel, 1 output/thread), and **(3) `student`** (your custom kernel in `src/learner.cuh` and launch grid in `src/gemm.cuh` — state block/grid dimensions, how `A` and `B` tiles load into `__shared__` memory, how one loaded value of `A` is reused across outputs, and how partial edge tiles pad out-of-bounds loads with `0.0f` while every thread reaches both `__syncthreads()` barriers). Mention **`cuBLAS FP32`** only as NVIDIA’s strict-FP32 library reference (`CUBLAS_COMPUTE_32F_PEDANTIC`).',
            placeholder: '1. naive: ...\n2. tile16 (reference): ...\n3. student (my custom kernel — block/grid size, shared tiles, A reuse, partial edge tiles & barriers): ...\n4. cuBLAS FP32: strict-FP32 library reference via cublasGemmEx.'
          }
        ]
      },
      {
        title: 'Run benchmarks & build your standalone folder',
        body: 'Run this single command from the course root. It builds the standalone folder `build\\portfolio\\week2-digit-search\\` (containing `src/` with your `learner.cuh` & `gemm.cuh`, `build-and-run.ps1`, and `runs.txt`). Then click **Import `runs.txt`** below to auto-fill the tables in Steps 3 & 4 and your GPU/driver info automatically.',
        command: {
          label: 'Run all 3 workloads & build build\\portfolio\\week2-digit-search\\',
          code: 'powershell -ExecutionPolicy Bypass -File .\\scripts\\build-portfolio.ps1 -Week 2'
        },
        runsImport: true,
        fields: [
          {
            type: 'table',
            key: 'shapes',
            label: 'Measurements by input',
            prompt: 'Click **Import `runs.txt`** above to fill every cell automatically (or type values directly — `naive / student` updates automatically). Keep `cuBLAS TF32 allowed` separate if you mention it in your takeaway.',
            columns: ['Input (M × N × K)', 'naive (ms)', 'student median (min–max ms)', 'tile16 (ms)', 'cuBLAS FP32 (ms)', 'naive / student'],
            defaultRows: [
              ['digits 1797 (360 × 1437 × 64)', '', '', '', '', ''],
              ['random (360 × 1437 × 64)', '', '', '', '', ''],
              ['random (360 × 1437 × 256)', '', '', '', '', '']
            ],
            autoRatio: { numCol: 1, denCol: 2, outCol: 5 },
            notesLabel: 'What each comparison isolates',
            notesPrompt: 'In 1–2 sentences: what does comparing `digits 1797` vs. `random 360×1437×64` isolate, and what does `K = 64` vs. `K = 256` isolate?',
            notesPlaceholder: 'Comparing digits vs. random at 360×1437×64 isolates data distribution; comparing K=64 vs. K=256 isolates inner dot-product length...'
          }
        ]
      },
      {
        title: 'Verify accuracy & write your verdict',
        body: 'Confirm that every `FP64 dot checks` count, `student` `rel_L2` error, and `nearest-image label agreement` passed in `runs.txt` (auto-filled when you import `runs.txt`), then judge whether your Step 1 prediction held up.',
        fields: [
          {
            type: 'table',
            key: 'scores',
            label: 'Numerical and retrieval checks',
            prompt: 'Auto-filled from `runs.txt` (or fill in directly). Random matrices have no digit labels (`n/a`).',
            columns: ['Input (M × N × K)', 'FP64 dot checks', 'student rel_L2', 'Nearest-image label agreement'],
            defaultRows: [
              ['digits 1797 (360 × 1437 × 64)', '', '', ''],
              ['random (360 × 1437 × 64)', '', '', 'n/a'],
              ['random (360 × 1437 × 256)', '', '', 'n/a']
            ],
            notesLabel: 'What label agreement alone could miss',
            notesPrompt: 'Why do you check `rel_L2` against FP64 even when `nearest-image label agreement` looks identical?',
            notesPlaceholder: 'Label agreement only checks the top-1 argmax; small score drift or silent errors on non-winning entries would be missed without rel_L2...'
          },
          {
            type: 'textarea',
            key: 'verdict',
            label: 'What the experiment settled',
            prompt: 'Where did your Step 1 prediction hold or fail? If `student` and `naive` min–max ranges overlapped heavily, state only what the evidence supports, and name one competing explanation or next shape you would test.',
            placeholder: 'Compare your results against Step 1, note any overlapping timing jitter, and name the next shape or bottleneck to test...'
          }
        ]
      },
      {
        title: 'Title & export README.md',
        body: 'Give your case study a concrete title that states your finding, then download `README.md` directly into `build\\portfolio\\week2-digit-search\\`. Your GPU/driver environment (auto-read from `runs.txt`), dataset credits (Alpaydin & Kaynak, CC BY 4.0), and standalone replay instructions are added automatically.',
        fields: [
          {
            type: 'input',
            key: 'title',
            label: 'Case study title',
            prompt: 'Name the result you can defend (e.g. "Shared-memory tiling beats naive GEMM even at K = 64, and widens at K = 256").',
            placeholder: 'Your headline result...'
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
    envKey: 'capture',
    runsImport: 'week4',
    deliverables: [
      { file: 'runs.txt', how: 'Auto-saved in Step 3' },
      { file: 'student-beauty.png, reference-work.png, student-work.png', how: 'Auto-saved in Step 3' },
      { file: 'src/ & run-study.ps1', how: 'Your creature.cuh, renderer & standalone replay script (Step 3)' },
      { file: 'README.md', how: 'Downloaded in Step 5 (credits & replay auto-included)' }
    ],
    exportFooter: [
      '## Reproduce & Credits',
      '',
      '- **Standalone replay:** Run `.\\run-study.ps1` from inside this folder (Python 3.10+ and NVIDIA CUDA Toolkit NVRTC).',
      '- **Inspect the code & captures:** See [`src/creature.cuh`](src/creature.cuh) (`studentVisitsGroup`), raw measurements in [`runs.txt`](runs.txt), and side-by-side renders (`student-beauty.png`, `reference-work.png`, `student-work.png`).',
      '- **Starter vs. author work:** Sluice 09 scene, reference traversal, and harness come from CUDA Studio; `studentVisitsGroup` in `src/creature.cuh` is the author’s edit.',
      '- **Asset credit:** *Painted Concrete* material by Dimitrios Savva and Dario Barresi (CC0, Poly Haven); conversion details are in [`src/assets/painted-concrete-source.txt`](src/assets/painted-concrete-source.txt).'
    ].join('\n'),
    stages: [
      {
        title: 'Predict under shutter compression',
        body: 'This study ray-traces a 3D scene of 76 animated worms (20 capsule links each) compressed under a moving shutter at two gate openings (`0.25` compressed vs. `0.8` open), with camera, time, resolution (`640 × 360`), sampling, and lighting held fixed. Lock in your prediction before measuring.',
        priorNotes: [
          { id: '4/creature', step: 1, label: 'Sluice 09 · Step 1 notes (outer strand vs. center)' },
          { id: '4/creature', step: 5, label: 'Sluice 09 · Step 5 notes (link savings vs. GPU speedup)' }
        ],
        fields: [
          {
            type: 'textarea',
            key: 'gate',
            label: 'Scene setup & prediction',
            prompt: 'Briefly frame the 76-worm shutter scene, then predict which gate opening (`0.25` vs. `0.8`) will require more link tests per primary ray — and whether that same opening will show the larger drop in full-frame beauty time.',
            placeholder: 'Briefly describe the shutter geometry, state which gate opening is harder, and predict whether link-test savings will translate directly to frame time...'
          }
        ]
      },
      {
        title: 'Describe the traversal strategies compared',
        body: 'Open `creature.cuh` below if you want to check exact function names or box-intersection logic.',
        command: {
          label: 'Open your traversal file to review',
          code: '.\\Edit-CourseFile.ps1 .\\labs\\nightshift\\creature.cuh'
        },
        priorNotes: [
          { id: '4/creature', step: 3, label: 'Sluice 09 · Step 3 notes (creature.cuh edit)' }
        ],
        fields: [
          {
            type: 'textarea',
            key: 'groups',
            label: 'Traversal strategies compared',
            prompt: 'Introduce both ray-traversal paths in order: **(1) `reference`** (tests colony and per-worm bounding boxes, then tests all 20 links of every surviving worm) and **(2) `student`** (`studentVisitsGroup` in `src/creature.cuh` — wraps every 5 consecutive links in a group box and skips the group whenever the ray misses the box or enters farther than `closest`, explaining why skipping is safe and why moving boxes are updated each frame).',
            placeholder: '1. reference: ...\n2. student (5-link group boxes, entry > closest rejection rule, and per-frame box updates): ...'
          }
        ]
      },
      {
        title: 'Run benchmarks, export panels & build your standalone folder',
        body: 'Run this single command from the course root. It creates `build\\portfolio\\week4-sluice09\\` with `runs.txt`, all three PNG panels (`student-beauty.png`, `reference-work.png`, `student-work.png`), `src/`, and `run-study.ps1`. Click **Import `runs.txt`** afterward to auto-fill Step 4’s table.',
        command: {
          label: 'Run both gates, export 3 PNGs & build build\\portfolio\\week4-sluice09\\',
          code: 'powershell -ExecutionPolicy Bypass -File .\\scripts\\build-portfolio.ps1 -Week 4 -Gate 0.25'
        },
        runsImport: true,
        fields: [
          {
            type: 'textarea',
            key: 'panels',
            label: 'Three views of one shot',
            prompt: 'State which gate opening you captured, note that `Work` encodes primary-ray link tests on a log scale, and point out one region where work drops noticeably and one where savings fade.',
            template: '![Student beauty](student-beauty.png)\n![Reference work](reference-work.png)\n![Student work](student-work.png)\n\n- Gate opening captured: 0.25 (640×360, time=2, yaw=0, pitch=0)\n- Region where Work drops noticeably:\n- Region where savings fade (and why in Beauty):',
            placeholder: 'Click "Insert template" above to link the three PNGs and write your caption...'
          }
        ]
      },
      {
        title: 'Compare link counts against full-frame GPU time',
        body: 'Compare primary-ray link counts alongside `gpu_p50_ms` and `gpu_p95_ms` (remember GPU time covers preparation + rendering, while host time adds readback), then explain any gap between link-test savings and frame speedup.',
        fields: [
          {
            type: 'table',
            key: 'cost',
            label: 'From link counts to frame time',
            prompt: 'Auto-filled from `runs.txt` (or fill in directly). Compare `reference` and `student` across both openings.',
            columns: ['Gate & Mode', 'Mean / max primary link tests', 'GPU p50 / p95 (ms)', 'Exact-hit & differing pixels'],
            defaultRows: [
              ['0.25 · reference', '', '', ''],
              ['0.25 · student', '', '', ''],
              ['0.8 · reference', '', '', ''],
              ['0.8 · student', '', '', '']
            ],
            notesLabel: 'Most surprising observation',
            notesPrompt: 'Which change between gates `0.25` and `0.8` surprised you most?',
            notesPlaceholder: 'Compare how much link counts dropped vs. how much full-frame GPU p50 changed...'
          },
          {
            type: 'textarea',
            key: 'bounds',
            label: 'Where the shortcut stops helping',
            prompt: 'Name one rendering stage outside the primary-ray link counter (e.g., preparation, shadows, reflections, or shading) and explain how it caps full-frame speedup.',
            placeholder: 'Explain what work remains even when primary-ray link tests drop sharply...'
          }
        ]
      },
      {
        title: 'Title & export README.md',
        body: 'Give your field report a clear title and download `README.md` directly into `build\\portfolio\\week4-sluice09\\`. Credits and standalone replay instructions are appended automatically.',
        fields: [
          {
            type: 'input',
            key: 'title',
            label: 'Case study title',
            prompt: 'Name the result you can defend.',
            placeholder: 'Your headline result...'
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
    envKey: 'replay',
    deliverables: [
      { file: 'runs.txt', how: 'Raw timings & checks for both workloads' },
      { file: 'witness.txt', how: 'Smallest bug-catching witness input & expected check' },
      { file: 'reproduce.ps1 & src/', how: 'Standalone replay script & your edited source' },
      { file: 'README.md', how: 'Downloaded in Step 4 (reproduction footer auto-included)' }
    ],
    exportFooter: [
      '## Reproduce & Provenance',
      '',
      '- **Standalone replay:** Run `.\\reproduce.ps1` from inside this folder (project-relative paths only).',
      '- **Raw outputs:** [`runs.txt`](runs.txt) (matched baseline vs. candidate pairs across representative and held-out stress workloads) and [`witness.txt`](witness.txt) (minimal defect witness and passing corrected output).',
      '- **Attribution:** Clearly distinguishes the author’s single targeted optimization from starter harness and library code.'
    ].join('\n'),
    stages: [
      {
        title: 'State the problem, baseline, and optimization',
        body: 'State the engineering decision, introduce both the baseline and your single targeted optimization in order, and name the held-out stress workload where the baseline could catch up.',
        priorNotes: [
          { id: '8/0', step: 1, label: 'Week 8 · Day 1 notes (capstone contract)' },
          { id: '8/3', step: 1, label: 'Week 8 · Day 4 notes (stress & held-out test)' }
        ],
        fields: [
          {
            type: 'textarea',
            key: 'decision',
            label: 'Problem, baseline, and optimization',
            prompt: 'Introduce **(1) the target decision & baseline** (what problem is being solved and how the baseline executes), **(2) your single targeted optimization** (what you implemented in `src/`), and **(3) the bottleneck mechanism** it should improve.',
            placeholder: '1. Decision & baseline: ...\n2. My optimization: ...\n3. Target bottleneck & expected mechanism: ...'
          },
          {
            type: 'textarea',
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
            type: 'textarea',
            key: 'witness',
            label: 'A check that catches a real mistake',
            prompt: 'Give the smallest witness input, expected answer or tolerance, observed failure on the planted bug, and passing result after fixing it. Why would a weaker check have missed it?',
            placeholder: 'Describe the witness input, planted failure, and repaired pass...'
          }
        ]
      },
      {
        title: 'Record matched-pair evidence & limits',
        body: 'Save your matched-pair runs (`runs.txt`), witness (`witness.txt`), edited code (`src/`), and `reproduce.ps1` inside `build\\portfolio\\week8-capstone\\`, then fill in the table and operating boundary below.',
        priorNotes: [
          { id: '8/2', step: 2, label: 'Week 8 · Day 3 notes (work counter & edit)' },
          { id: '8/3', step: 3, label: 'Week 8 · Day 4 notes (matched-pair timings)' }
        ],
        fields: [
          {
            type: 'table',
            key: 'evidence',
            label: 'What the runs show',
            prompt: 'Record baseline vs. corrected median time, min–max spread, one countable work metric, and quality/error check for both workloads.',
            columns: ['Workload', 'Baseline median (min–max)', 'Candidate median (min–max)', 'Work metric', 'Quality / error check'],
            defaultRows: [
              ['Representative', '', '', '', ''],
              ['Held-out stress', '', '', '', '']
            ],
            notesLabel: 'Timing scope & repetition count',
            notesPrompt: 'State whether times are kernel-only CUDA events or host wall clock, and how many paired trials ran.',
            notesPlaceholder: 'e.g. Median of 9 interleaved CUDA-event trials on device buffers...'
          },
          {
            type: 'textarea',
            key: 'limit',
            label: 'The boundary of the claim',
            prompt: 'Where would you still choose the baseline, or which crossover remains untested? Put explicit numbers on the range you actually measured.',
            placeholder: 'State the exact tested envelope and where the baseline wins or ties...'
          }
        ]
      },
      {
        title: 'Title & export README.md',
        body: 'Give your capstone report a clear verdict title and download `README.md` into `build\\portfolio\\week8-capstone\\`.',
        fields: [
          {
            type: 'input',
            key: 'title',
            label: 'Case study title',
            prompt: 'Name the decision and condition you can defend.',
            placeholder: 'Your headline decision...'
          }
        ]
      }
    ]
  }
};
