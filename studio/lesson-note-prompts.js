// Step-level note prompts, guidance, and fill-in-the-blank templates for every lesson.
// Keyed by session id ("0/0" .. "8/4") and 0-based Guided Exercise step index.
window.LESSON_NOTE_PROMPTS = {
  "0/0": {
    0: {
      prompt: "Save your hand-predicted FPS for 20 ms and 8 ms frames.",
      guidance: "Before editing any code, jot down your two FPS predictions using `1000 / ms` so you can compare them with the program's output.",
      template: "20 ms frame -> predicted FPS: \n8 ms frame -> predicted FPS: "
    },
    1: {
      prompt: "Paste the PASS lines for your 8 ms and 25 ms tests.",
      guidance: "After fixing `fps()` and adding the 25 ms test, paste the `PASS` lines showing both `got 125, expected 125` and `got 40, expected 40`.",
      template: "8 ms test output: \n25 ms test output: "
    },
    2: {
      prompt: "Paste the real compiler error from your missing-semicolon build.",
      guidance: "Copy the compiler error line containing `01_frames.cpp`, the line number, and the message—then confirm the clean rebuild after putting the semicolon back.",
      template: "Missing-semicolon compiler error:\n\nClean rebuild status after fix: "
    }
  },
  "0/1": {
    0: {
      prompt: "Record your hand running totals for `{10, 16, 25, 17}` and `total({})`.",
      guidance: "Write the running total after each element and your prediction for the empty list before running Exercise 2.",
      template: "Running totals for {10, 16, 25, 17}: \ntotal({}) prediction: "
    },
    2: {
      prompt: "Compare strict (`>`) vs. inclusive (`>=`) counts on `[16, 17, 16, 18]`.",
      guidance: "Note which frames are counted under a 16 ms budget for `>` vs. `>=`, and paste your final passing check output.",
      template: "Budget = 16 ms on [16, 17, 16, 18]:\n- Strict (>) count & frames: \n- Inclusive (>=) count & frames: \n- Empty trace count: \nFinal check output: "
    }
  },
  "0/2": {
    0: {
      prompt: "Save your hand-worked 2 × 2 matrix `C` and the flat index pairs for `C(1, 0)`.",
      guidance: "Record all four entries of `C`, and list the three `(A_flat, B_flat)` index pairs multiplied and summed to produce `C(1, 0)`.",
      template: "Hand-worked C = [[ , ], [ , ]]\nC(1, 0) flat index pairs (A_idx, B_idx) and products:\n1: \n2: \n3: \nSum = "
    },
    1: {
      prompt: "Record your passing Exercise 3 output for `index_of`, `C(1,1)`, and `C(1,0)`.",
      guidance: "Paste the passing lines after fixing `index_of(row, col, width)` to `row * width + col`.",
      template: "Fixed index_of() check output:\n"
    }
  },
  "0/3": {
    0: {
      prompt: "Save your hand predictions for `copy_first` and the 5-slot `out` buffer.",
      guidance: "Write down `output` after `copy_first` for `n = 0` and `n = 1`, plus your expected 5 values in `out` (confirming slot 4 stays `99`).",
      template: "copy_first n=0 -> output: \ncopy_first n=1 -> output: \nExpected 5-slot out buffer: [ , , , , ]"
    },
    2: {
      prompt: "Paste your 4 `short_out` check lines and answer the two boundary questions.",
      guidance: "Paste the passing output for slots 0–3, then explain in one line each what bug leaves `output[0] == 7` vs. overwrites `output[2]` with `0`.",
      template: "short_out check output:\n\nIf output[0] stayed 7, the loop skipped: \nIf output[2] became 0 instead of 9, the loop: "
    }
  },
  "0/4": {
    1: {
      prompt: "Record `started / wrote / skipped` counts for your test lengths (including 0 and 9).",
      guidance: "Log `started`, `wrote`, and `skipped` for each tested length and verify `wrote + skipped = started`.",
      template: "Length 0 -> started: , wrote: , skipped: \nLength 4 -> started: , wrote: , skipped: \nLength 9 -> started: , wrote: , skipped: "
    },
    2: {
      prompt: "Save the 257-element GPU PASS line, why index 256 matters, and the race note.",
      guidance: "Record the `PASS` line from `check_now.py`, one sentence on why index 256 is the critical boundary test, and what each thread reads/writes in the two-thread race.",
      template: "GPU checker 257-element PASS line:\n\nWhy index 256 matters:\n\nTwo-thread race (start = 0):\n- Thread A reads/writes: \n- Thread B reads/writes: \n- Expected final value without race: "
    }
  },
  "1/0": {
    0: {
      prompt: "Record the coordinates and ownership rule for pixel `(4, 2)` on your `5 × 3` grid.",
      guidance: "Write pixel `(4, 2)`'s block coordinates, local thread coordinates, flat 1D index, and one sentence explaining why another block finishing first cannot overwrite it.",
      template: "5x3 image with 4x2 blocks:\n- Pixel (4, 2) -> block: ( , ), thread: ( , ), flat index: \n- Why block execution order cannot overwrite it: "
    },
    1: {
      prompt: "Save your CPU coverage check counts (launched threads vs. pixels written once).",
      guidance: "Paste the passing summary from `study_coverage.cpp` confirming all 15 pixels were written once out of 32 launched threads.",
      template: "CPU coverage check output:\n"
    },
    2: {
      prompt: "Log the failing indices when skipping 255 and 256, then your clean GPU PASS line.",
      guidance: "Record which index failed during each temporary skip test, then save the clean `PASS` output after restoring the normal bounds guard.",
      template: "Skip element 255 -> failed index: \nSkip element 256 -> failed index: \nRestored clean GPU PASS output:\n"
    },
    3: {
      prompt: "Save your fresh-grid predictions for a `17 × 9` image with `4 × 2` blocks.",
      guidance: "Write your predicted grid dimensions, inactive thread count, and largest valid flat index, and confirm against the CPU study output.",
      template: "17x9 image, 4x2 blocks:\n- Grid dims (blocks_x x blocks_y): \n- Inactive threads: \n- Largest valid flat index: "
    }
  },
  "1/1": {
    0: {
      prompt: "Save your 3-row sector table (`lane`, `lane + 1`, `lane * 8`).",
      guidance: "Record the number of 32-byte sectors touched by a 32-lane warp for stride 1, offset +1, and stride 8 on a 32-byte-aligned float array.",
      template: "Aligned float array (8 floats per 32-byte sector):\n- lane (stride 1, offset 0):  sectors\n- lane + 1 (stride 1, offset 1):  sectors\n- lane * 8 (stride 8, offset 0):  sectors"
    },
    1: {
      prompt: "Paste your verified C++ sector table from `study_sectors.cpp`.",
      guidance: "After adding stride support, paste the output table confirming your hand sector counts.",
      template: "study_sectors.cpp output:\n"
    },
    2: {
      prompt: "Log the `A` and `B` addresses requested by lanes 0, 15, 16, and 31 in `student_gemm`.",
      guidance: "For `m = 2, n = 32, k = 8, t = 2` in block `(0, 0)`, list which `a[...]` and `b[...]` indices lanes 0, 15, 16, and 31 read and how many sectors each array touches.",
      template: "student_gemm warp 0 (m=2, n=32, k=8, t=2):\n- Lane 0  -> row, col: ( , ) | a[ ], b[ ]\n- Lane 15 -> row, col: ( , ) | a[ ], b[ ]\n- Lane 16 -> row, col: ( , ) | a[ ], b[ ]\n- Lane 31 -> row, col: ( , ) | a[ ], b[ ]\nSectors touched -> A: , B: "
    },
    3: {
      prompt: "Describe one concrete case where a sector from your trace later hits in cache.",
      guidance: "Explain which sector from your trace gets reused by another warp (or next inner-loop step) and why a cache hit does not eliminate extra memory-transaction pressure inside a single warp instruction.",
      template: "Cache reuse example from trace:\n"
    }
  },
  "1/2": {
    0: {
      prompt: "Save your one-frame timeline marking where each of the 3 clocks starts and stops.",
      guidance: "List the 5 frame milestones in order and state clearly which span is covered by `kernel_p50_ms`, `host_p50_ms`, and live-window FPS.",
      template: "Frame milestones: 1) Prepare/upload -> 2) Kernel start -> 3) Kernel end -> 4) Readback done -> 5) Display\n- kernel_p50_ms covers: \n- host_p50_ms covers: \n- Live viewer FPS covers: "
    },
    1: {
      prompt: "Save your GPU, scene settings, 5 timing batches, and live FPS (on its own line).",
      guidance: "Keep `kernel_p50_ms`, `host_p50_ms`, and live viewport FPS strictly separated so you never compare mismatched clocks.",
      template: "GPU & settings: <your GPU>, 320x180, 16 worms\n5 headless batches (kernel_p50_ms / host_p50_ms):\n1: \n2: \n3: \n4: \n5: \nLive interactive viewer FPS (separate): "
    },
    2: {
      prompt: "Save your median, mean, throughput, and average-FPS answers for `[8, 8, 9, 9, 16]` ms.",
      guidance: "Record all four numbers and explain in 1–2 sentences why total throughput (`frames / total_seconds`) differs from the average of per-frame FPS values.",
      template: "Frames [8, 8, 9, 9, 16] ms:\n1) Median:  ms\n2) Mean:  ms\n3) Overall throughput (5 / total s):  FPS\n4) Average of per-frame FPS:  FPS\nWhy (3) and (4) differ: "
    },
    3: {
      prompt: "Save the `nsys stats` kernel summary, profiled vs. unprofiled overhead, and one CPU→GPU launch pair.",
      guidance: "Paste the `CUDA GPU Kernel Summary` table printed by `nsys stats` in PowerShell, note whether profiling shifted `host_p50_ms` vs. your 5 unprofiled batches, and record one linked pair from Timeline View (the CPU launch call in `CUDA API` and the GPU kernel it triggered in `Kernels`).",
      template: "nsys stats GPU Kernel Summary (from PowerShell):\n\nProfiled vs. unprofiled baseline host_p50_ms:\n\nTimeline View launch pair:\n- CPU call (CUDA API): \n- GPU kernel (Kernels): "
    }
  },
  "1/3": {
    0: {
      prompt: "Record every layer of your 8-element reduction tree for `[3, 1, 4, 1, 5, 9, 2, 6]`.",
      guidance: "Write out the values at each level, the total additions, the number of levels, and verify the sum matches left-to-right addition (`31`).",
      template: "Input:   [3, 1, 4, 1, 5, 9, 2, 6]\nLevel 1: \nLevel 2: \nLevel 3: \nTotal additions:  | Layers:  | Sum: "
    },
    1: {
      prompt: "Record the zero-padded 8-lane reduction for `[3, 1, 4, 1, 5, 0, 0, 0]`.",
      guidance: "Write each level showing how the three zero-padded lanes disappear without changing the final total (`14`).",
      template: "Input:   [3, 1, 4, 1, 5, 0, 0, 0]\nLevel 1: \nLevel 2: \nLevel 3: \nFinal sum: "
    },
    2: {
      prompt: "Compare serial vs. balanced floating-point results from `study_tree.cpp`.",
      guidance: "Paste the four cancellation rows after fixing `balanced()` and note why floating-point addition order changed the result.",
      template: "study_tree.cpp cancellation rows:\n\nWhy serial and balanced differ in FP32:\n"
    },
    3: {
      prompt: "Save your multi-pass block count for 65,537 elements and `compute_lab.exe reduce 65537` output.",
      guidance: "Note how many 256-thread blocks each pass needs to reduce 65,537 values to 1, and record the exact sum and whether all GPU variants matched.",
      template: "Multi-pass block counts for 65,537 (256/block): Pass 1 = , Pass 2 = , Pass 3 = \ncompute_lab.exe reduce 65537 exact sum & match status:\n"
    }
  },
  "1/4": {
    0: {
      prompt: "Record the first out-of-bounds write from the starter study and why `2 × 2` hid it.",
      guidance: "Log the failing source `(x, y)` coordinate and bad destination index on the `2 × 3` matrix, then explain why a square matrix passes the buggy formula.",
      template: "Starter 2x3 failure -> source (x, y): , bad dest index: \nWhy 2x2 hid the bug: "
    },
    2: {
      prompt: "Save your passing output across all 5 shapes (including your added `3 × 2` test).",
      guidance: "Paste the verified `PASS` lines after fixing `destination_index` and confirm the flat `2 × 3` output is `[1, 4, 2, 5, 3, 6]`.",
      template: "Repaired 5-test output:\n"
    },
    3: {
      prompt: "Document one failing rectangular element from `study_transpose.cpp` and why a square test passed.",
      guidance: "Pick one rectangular test that failed, compare the failing `(x, y)` coordinate under both the buggy and corrected formulas, and explain why a square test passed despite the bug.",
      template: "Input shape & failing (x, y): \nBuggy formula index vs. corrected index: \nWhy a square test passed: "
    },
    4: {
      prompt: "Copy one Day 3 `baseline` timing and write one performance question that the timing alone cannot answer.",
      guidance: "Click **View Week 1 · Day 3 · Step 2 notes** to copy one `baseline` timing (keeping its `ms` unit and what that clock covered), then write one open performance question that timing alone cannot answer.",
      template: "Day 3 baseline timing (value, unit, what clock covered):\n\nOne performance question that the timing alone cannot answer:\n"
    }
  },
  "2/0": {
    0: {
      prompt: "Save your hand-worked `2 × 2` matrix product `C` and winning gallery column for query 0.",
      guidance: "Write out the dot product for all four cells of `C` (`[[4, 6], [1, 7]]`) and identify which gallery column wins for query 0.",
      template: "C(0,0) = \nC(0,1) = \nC(1,0) = \nC(1,1) = \nWinning gallery column for query 0: "
    },
    1: {
      prompt: "Record the FP64 dot-check fraction, label agreement, and matrix shapes (`A`, `B`, `C`).",
      guidance: "Copy both fractions with their labels from `compute_lab.exe digits` and write the exact dimensions of the query, gallery, and score matrices.",
      template: "FP64 dot checks: \nNearest-image label agreement: \nMatrix shapes -> A (queries): , B (gallery^T): , C (scores): "
    },
    2: {
      prompt: "Log one query where raw dot product and cosine similarity disagree.",
      guidance: "Record the query index, true digit label, raw-dot winner label, cosine winner label, and one visual stroke note explaining the difference.",
      template: "Disagreement query #: \nTrue label: \nRaw dot winner:  | Cosine winner: \nVisual stroke observation: "
    },
    3: {
      prompt: "Explain how a buggy kernel can pass nearest-label accuracy yet fail full-score checks.",
      guidance: "Log the `17 × 9 × 5` `FP64 dot checks` fraction and write 1–2 sentences on why checking only the argmax winner can miss bad non-winning scores.",
      template: "17x9x5 FP64 dot checks: \nWhy nearest-label check alone can miss bugs:\n"
    }
  },
  "2/1": {
    0: {
      prompt: "Compare `(AB)C` vs. `A(BC)` for `100 × 5`, `5 × 100`, `100 × 5`.",
      guidance: "Record each order's intermediate matrix shape, element count, step-by-step multiplications, and total multiplications.",
      template: "(AB)C -> temp shape:  ( elems), mults:  +  = \nA(BC) -> temp shape:  ( elems), mults:  +  = "
    },
    1: {
      prompt: "Confirm your fixed `join_cost` expression and passing C++ study output.",
      guidance: "Note the sub-product shapes `(p[i] × p[k+1])` and `(p[k+1] × p[j+1])` and save the passing study check.",
      template: "Fixed join_cost formula: \nstudy_chain.cpp output: "
    },
    2: {
      prompt: "Save the 6-matrix result (`30,35,15,5,10,20,25`) and your `{4, 8, 3, 9, 2}` test.",
      guidance: "Record the winning parenthesization (top-level split) and total multiplications for `30,35,15,5,10,20,25`, plus the passing result from your added `{4, 8, 3, 9, 2}` test in `study_chain.cpp`.",
      template: "30,35,15,5,10,20,25 -> parenthesization: , total mults: \n{4, 8, 3, 9, 2} test -> optimal order & PASS output: "
    },
    3: {
      prompt: "Record GPU timings for both orders and compare FLOPs vs. runtime.",
      guidance: "Log the intermediate buffer bytes, left-associated vs. right-associated GPU medians, and whether the lower-FLOP order actually ran faster.",
      template: "Command & dims: \nPredicted temp bytes -> left: , right: \nMeasured GPU time -> left:  ms, right:  ms\nDid lower FLOPs win? "
    }
  },
  "2/2": {
    0: {
      prompt: "Record your hand trace of the `2 × 2` output tile across phases 1 and 2.",
      guidance: "Note which `C` cells share `A[0, 1]` in phase 1, one cell's phase 1 partial sum, and what phase 2 adds to it.",
      template: "Phase 1 cells reading A[0,1]: \nSample cell partial sum (phase 1): \nWhat phase 2 adds: "
    },
    1: {
      prompt: "Summarize your tiled `student_gemm` indexing and confirm all 11/11 build tests passed.",
      guidance: "In your own words, note what one thread `(tx, ty)` loads in parallel on phase `k0` (with its bounds check and row stride), what each of the two `__syncthreads()` barriers protects, and confirm `Build-Native.ps1` passed 11/11.",
      template: "What thread (tx, ty) loads on phase k0:\n- aTile[ty][tx]: \n- bTile[ty][tx]: \nWhy 2 __syncthreads() barriers are needed:\nBuild-Native.ps1 CTest result: "
    },
    2: {
      prompt: "Save your passing partial-edge-tile checks (`17×19×5` and `31×33×35`) and barrier note.",
      guidance: "Confirm `323/323` and `1,023/1,023` matched, note the last valid cell on each shape, and write one sentence on why out-of-bounds threads must still hit `__syncthreads()`.",
      template: "17x19x5 check:  (last valid cell: )\n31x33x35 check:  (last valid cell: )\nWhy OOB threads must still participate in loading/barriers:\n"
    },
    3: {
      prompt: "Log `student`, `naive`, and `tile16` medians & ranges at `256`, `512`, and `1024`.",
      guidance: "Record the median and min–max range for all three kernels at each size, plus the block count at `256×256` vs. `17×19`.",
      template: "256x256  -> student:  | naive:  | tile16: \n512x512  -> student:  | naive:  | tile16: \n1024x1024 -> student:  | naive:  | tile16: \n16x16 blocks -> 256x256:  vs. 17x19: "
    }
  },
  "2/3": {
    0: {
      prompt: "Note the two `A` values shared by `C[0, 0]` and `C[0, 1]`, and how separate bounds checks handle widths `N = 1, 2, 3`.",
      guidance: "Record the two `A` entries reused across `(0, 0)` and `(0, 1)` in phase 1, and note why checking `j < N` and `j + 1 < N` separately prevents writing past the right edge on odd widths.",
      template: "Shared A values between C[0,0] and C[0,1]: \nPer-column bounds check (N = 1, 2, 3): "
    },
    2: {
      prompt: "Compare 1-output vs. 2-output at `1024 × 1024 × 1024` and note which measurement would test your hypothesis.",
      guidance: "Record grid dimensions, `student` median GPU ms, and `rel_L2` error for both variants, state which ran faster, and name which measurement (**memory traffic** vs. **registers/thread & occupancy**) would verify why.",
      template: "1024^3 comparison:\n- 1-output/thread -> grid: , median ms: , rel_L2: \n- 2-output/thread -> grid: , median ms: , rel_L2: \nHypothesis & what to measure to test it: "
    },
    3: {
      prompt: "Save your hand Roofline limits at 8 FLOP/byte and 80 FLOP/byte.",
      guidance: "For a 400 GB/s, 20 TFLOP/s GPU, list the bandwidth ceiling, compute ceiling, achieved limit, and bottleneck for both intensities.",
      template: "400 GB/s, 20 TFLOP/s GPU:\n- 8 FLOP/B  -> BW roof: , compute roof: , limiter: \n- 80 FLOP/B -> BW roof: , compute roof: , limiter: "
    }
  },
  "2/4": {
    0: {
      prompt: "Map the `M=2, N=3, K=4` row-major matrices to cuBLAS's column-major argument order.",
      guidance: "Write the transposed shapes cuBLAS sees for `A`, `B`, and `C` so `C^T = B^T A^T` produces row-major `C` in memory.",
      template: "Row-major A(2x4), B(4x3), C(2x3):\n- cuBLAS sees A as: \n- cuBLAS sees B as: \n- cuBLAS computes C^T of shape: "
    },
    1: {
      prompt: "Build your multi-method GEMM benchmark table across all three workloads.",
      guidance: "For each workload, put the matrix shape and `FP64 dot checks` on the header line, then list each method (`naive`, `student`, `tile16`, `cuBLAS FP32`, and `cuBLAS TF32-allowed` flagged separately) with its median GPU ms and `rel_L2` error (plus `nearest-image label agreement` on digits).",
      template: "Workload 1 (256x256x256) | FP64 dot checks: \n- naive: \n- student: \n- tile16: \n- cuBLAS FP32: \n- cuBLAS TF32-allowed (separate precision): \nWorkload 2 (1024x1024x1024) | FP64 dot checks: \n- naive: \n- student: \n- tile16: \n- cuBLAS FP32: \n- cuBLAS TF32-allowed (separate precision): \nWorkload 3 (digits 1797, shape: ) | FP64 dot checks: \n- naive: \n- student: \n- tile16: \n- cuBLAS FP32: \n- cuBLAS TF32-allowed (separate precision): "
    },
    2: {
      prompt: "Show one verified GFLOP/s unit conversion from your measured table.",
      guidance: "Confirm `512^3` in `1 ms` equals `~268.44 GFLOP/s`, then write out `2MNK / (ms * 1e-3) / 1e9` for one of your own rows.",
      template: "Reference check: 2 * 512^3 / 0.001 / 1e9 = 268.44 GFLOP/s\nMy row check: 2 * ( * * ) / ( s) / 1e9 =  GFLOP/s"
    },
    3: {
      prompt: "Save both swapped rectangular checks and your two Step 2 benchmark comparisons.",
      guidance: "Record `FP64 dot checks` for `17×19×5` and `19×17×5`, then write two short comparisons from your Step 2 table (`digits 1797` and either `256³` or `1024³`) citing median ms, precision mode, error checks, and any case where another method won or timing ranges overlapped.",
      template: "Non-square checks (FP64 dot checks):\n- 17x19x5: \n- 19x17x5: \nStep 2 comparisons:\n- digits 1797 (median ms, precision, rel_L2, label agreement, min-max range):\n  - method 1: \n  - method 2: \n- square GEMM 256^3 or 1024^3 (median ms, precision, rel_L2, min-max range):\n  - method 1: \n  - method 2: \n- Where another method won or timing ranges overlapped: "
    }
  },
  "3/0": {
    0: {
      prompt: "Save your hand-encoded CSR arrays for `A` and product `y = Ax` (`x = [1, 2, 3, 4]`).",
      guidance: "For `A = [[0, 2, 0, 0], [0, 0, 0, 0], [1, 0, 0, 3], [0, 0, 0, 0]]`, write `values`, `columns`, and `row_offsets` (including the final end offset), then record the 4-entry product `y = Ax` for `x = [1, 2, 3, 4]`.",
      template: "A = [[0, 2, 0, 0], [0, 0, 0, 0], [1, 0, 0, 3], [0, 0, 0, 0]]\nvalues:      [ ]\ncolumns:     [ ]\nrow_offsets: [ ]\nProduct y = Ax (x = [1, 2, 3, 4]): [ ]"
    },
    1: {
      prompt: "Record the `karate.mtx` dimensions, undirected edges, and expanded nonzero count.",
      guidance: "Log the header size line and explain why the expanded symmetric CSR stores `156` nonzeros (`2 × 78` edges) and has degree sum `156`.",
      template: "karate.mtx header: \nExpanded CSR nnz & degree sum: \nDegree min / median / max: "
    },
    2: {
      prompt: "Confirm your independent PowerShell degree tally matches `y[0]` and the club totals.",
      guidance: "Record `y[0]` from `compute_lab.exe` alongside the PowerShell `Vertex 1 degree`, plus the club-wide `Count` (34), `Sum` (156), `Minimum`, and `Maximum` degrees.",
      template: "compute_lab y[0]:  | PowerShell Vertex 1 degree: \nClub totals — Count:  | Sum:  | Min:  | Max: "
    },
    3: {
      prompt: "Build the dense vs. CSR byte-storage table for the 34 × 34 karate graph.",
      guidance: "List element counts and byte sizes (4 B per float/int) separately for dense `34×34`, CSR `values`, CSR `columns`, and CSR `offsets`.",
      template: "34x34 karate graph storage (4 B/elem):\n- Dense (34x34):  elems =  B\n- CSR values:     elems =  B\n- CSR columns:    elems =  B\n- CSR offsets:    elems =  B\n- CSR total:      B"
    }
  },
  "3/1": {
    0: {
      prompt: "Trace the 32-lane warp passes on a 65-entry row (`32`, `32`, `1` active lanes).",
      guidance: "Write down each stride-32 pass through the 65-entry row and compare active lane utilization against 1-thread-per-row on rows `[1, 2, 4, 65]`.",
      template: "65-entry row with 32-lane warp:\n- Pass 1 (entries 0..31):  active lanes\n- Pass 2 (entries 32..63):  active lanes\n- Pass 3 (entry 64):  active lane\n1-thread-per-row bottleneck on [1, 2, 4, 65]: "
    },
    1: {
      prompt: "Log the CSR indices read by lanes 0, 1, 31 in `spmv_warp` and the shuffle/write lines.",
      guidance: "List the entries read by lanes 0, 1, and 31 on a 65-entry row starting at offset 0, plus which lane writes the final row sum.",
      template: "spmv_warp trace (65-entry row from offset 0):\n- Lane 0 reads: \n- Lane 1 reads: \n- Lane 31 reads: \n- Warp shuffle reduction: \n- Lane that writes output: "
    },
    2: {
      prompt: "Save `scalar CSR` vs. `warp per row` medians on `karate` and `bcsstk14` at 1, 16, 256 RHS.",
      guidance: "Record each matrix's `nnz`, `row nnz min/median/max`, row-accuracy check status, and both kernel medians at 1, 16, and 256 RHS.",
      template: "karate.mtx (nnz= , min/med/max= ):\n- RHS 1:   scalar=  ms | warp=  ms | check=\n- RHS 16:  scalar=  ms | warp=  ms | check=\n- RHS 256: scalar=  ms | warp=  ms | check=\nbcsstk14.mtx (nnz= , min/med/max= ):\n- RHS 1:   scalar=  ms | warp=  ms | check=\n- RHS 16:  scalar=  ms | warp=  ms | check=\n- RHS 256: scalar=  ms | warp=  ms | check="
    }
  },
  "3/2": {
    0: {
      prompt: "Save your hand exclusive/inclusive prefix sums and compacted letters for `[1,0,1,1,0,0,1]`.",
      guidance: "Write both scans side by side and list the compacted output slots and original indices for items A–G.",
      template: "Flags:     [1, 0, 1, 1, 0, 0, 1]\nExclusive: [ ]\nInclusive: [ ]\nCompacted letters & orig indices: "
    },
    1: {
      prompt: "Confirm your fixed `study_compact.cpp` output across all edge cases (and 78 karate edges).",
      guidance: "Record the passing outputs for empty `[]`, all-zero `[]`, all-one, mixed flags, and the `col > row` karate filter (`78` kept edges).",
      template: "Bug fixed in exclusive_scan: \nEdge-case checks (empty / all-0 / all-1 / karate 78):\n"
    },
    2: {
      prompt: "Record your two-block local scans, block offset, and global destination index per survivor.",
      guidance: "Show Block 0's local exclusive scan, Block 1's local exclusive scan, the single offset added to Block 1, and each surviving letter's final global destination index (A, C, D, G).",
      template: "Block 0 [1,0,1,1] local exclusive:  | block total: \nBlock 1 [0,0,1]   local exclusive:  | added offset: \nGlobal destination index per survivor (A, C, D, G): "
    },
    3: {
      prompt: "Log Blelloch's addition count & tree depth for `N = 8`, plus why zero-padding is safe.",
      guidance: "Count total additions in up-sweep + down-sweep for 8 elements and explain in one sentence why zero-padding a short final block creates no false outputs.",
      template: "N=8 Blelloch scan -> up-sweep adds: , down-sweep adds: , total: , depth: \nWhy zero-padding a short block emits no spurious items:\n"
    }
  },
  "3/3": {
    0: {
      prompt: "Save the exact 1-pass ink sum (`561,718`) and mean ink per pixel / per digit.",
      guidance: "Record the exact CPU/GPU sum over `115,008` pixels, mean ink per pixel (`sum / 115,008`), and mean total ink per digit (`sum / 1,797`).",
      template: "Exact 1-pass sum (115,008 px): \nMean ink / pixel: \nMean ink / digit (1,797 digits): "
    },
    1: {
      prompt: "Compare global atomic counts in `baseline::reduce` vs. `reduce_tree` for 115,008 pixels.",
      guidance: "Note how many global `atomicAdd` calls each kernel makes, how many blocks launch (450), and how the final 64-element tail block is handled.",
      template: "Global atomicAdd calls (N=115,008):\n- baseline::reduce: \n- reduce_tree (256 threads/block): \nFinal partial block (64 real pixels) handling: "
    },
    2: {
      prompt: "Tabulate `N`, max bound (`16N`), exact sum, and reduction timings up to 10× gallery.",
      guidance: "Verify that 10× gallery (`1,150,080` pixels) sums to `5,617,180` and note clearly that larger `N` repeats the gallery.",
      template: "N=1         -> max 16N: , exact sum: , times: \nN=257       -> max 16N: , exact sum: , times: \nN=115,008   -> max 16N: , exact sum: , times: \nN=1,150,080 -> max 16N: , exact sum: , times: "
    },
    3: {
      prompt: "Confirm the Python exact-sum check and explain why launching a GPU kernel for `N = 1` is slow.",
      guidance: "Record the Python verification sum, your final benchmark median/range, and one sentence on launch-overhead dominance at tiny `N`.",
      template: "Python exact sum check: \nFinal benchmark median (min-max): \nWhy GPU for N=1 is slower than CPU: "
    }
  },
  "3/4": {
    0: {
      prompt: "Save your break-even solution for `0.1 + 0.06R` vs. `2.1 + 0.02R`.",
      guidance: "Record the exact break-even `R` and the smallest whole number of calls where Method B is strictly faster.",
      template: "Exact break-even R = \nSmallest whole R where B < A: "
    },
    1: {
      prompt: "Log all 6 per-call GPU medians (`karate` & `bcsstk14` at 1, 16, 256 RHS) + error ratios.",
      guidance: "Put each run's `scalar CSR` and `warp per row` median (ms) alongside its `worst row error / local allowance`.",
      template: "karate   RHS 1/16/256 -> scalar:  | warp:  | error check: \nbcsstk14 RHS 1/16/256 -> scalar:  | warp:  | error check: "
    },
    2: {
      prompt: "Record `parse + CSR median` (`P`) and your multi-call total model `S + R × t`.",
      guidance: "Log `P` for both matrices and note why shared setup cost `S` can never flip which mapping is faster as call count `R` grows.",
      template: "karate parse+CSR P =  ms\nbcsstk14 parse+CSR P =  ms\nMulti-call total check (S + R*t) & why shared S doesn't flip the winner: "
    },
    3: {
      prompt: "Summarize which mapping won on each matrix and what to test next.",
      guidance: "Place `karate.mtx` and `bcsstk14.mtx` side by side at one RHS count with row-length stats and state clearly where warp-per-row helped.",
      template: "Side-by-side at RHS = :\n- karate   (med/max row len: ) -> winner: \n- bcsstk14 (med/max row len: ) -> winner: \nWhy & what to test next: "
    }
  },
  "4/0": {
    0: {
      prompt: "Note one region where `Work` got much darker while `Beauty` stayed pixel-identical.",
      guidance: "After freezing with `Space` and toggling modes `1`/`2` and `D`, record one visual observation explaining why `tiled` does less work in empty or sparse regions.",
      template: "Frozen Beauty check (mode 1 vs 2): \nRegion where Work got much darker: "
    },
    1: {
      prompt: "Trace one pixel center through `baseline` in `kernels.cu` and `scene.py`.",
      guidance: "Note the `testSegment` and `writePixel` calls in `baseline`, the exact winner check line inside `testSegment`, and where `scene.py` assigns segment radius and 24 segments per worm.",
      template: "kernels.cu baseline -> test call: , color write: \nWinner-update line in testSegment: \nscene.py -> radius lines & segments/worm: "
    },
    2: {
      prompt: "Log `kernel_p50_ms` for all four resolution / worm-count benchmarks.",
      guidance: "Keep all 4 rows cleanly labeled with resolution, worm count, and `baseline` `kernel_p50_ms`.",
      template: "320x180, 4 worms -> baseline kernel_p50_ms: \n640x360, 4 worms -> baseline kernel_p50_ms: \n320x180, 8 worms -> baseline kernel_p50_ms: \n640x360, 8 worms -> baseline kernel_p50_ms: "
    },
    3: {
      prompt: "Compare brute-force test scaling (`width × height × worms × 24`) against measured GPU times.",
      guidance: "Compute the exact test count for `320×180, 4 worms`, the predicted `4×` and `2×` scaling ratios, and how closely your measured times tracked them.",
      template: "320x180, 4 worms tests = 320 * 180 * 96 = \nDoubling W & H -> predicted ratio: 4x | measured ratio: \nDoubling worms -> predicted ratio: 2x | measured ratio: "
    }
  },
  "4/1": {
    0: {
      prompt: "Save your hand capsule tests for `(2,1)`, `(5,0)`, `(6,0)`, and `(-0.5, 0.5)`.",
      guidance: "For each point against `(0,0)→(4,0)` radius `1`, record unclamped `t`, clamped `t`, squared distance, and hit/miss.",
      template: "Segment (0,0)->(4,0), r=1:\n- (2, 1):    raw t= , clamped t= , dist^2= , hit?\n- (5, 0):    raw t= , clamped t= , dist^2= , hit?\n- (6, 0):    raw t= , clamped t= , dist^2= , hit?\n- (-0.5,0.5): raw t= , clamped t= , dist^2= , hit?"
    },
    1: {
      prompt: "Confirm all 7 `capsule_oracle.py` cases pass after adding the `[0, 1]` clamp.",
      guidance: "Note which two starter cases failed before clamping and confirm all 7 horizontal, vertical, and zero-length cases pass afterward.",
      template: "Starter failing cases: \nPost-fix capsule_oracle.py output: "
    },
    2: {
      prompt: "Name one segment-invariant quantity to precompute and its byte cost per segment.",
      guidance: "From `testSegment`, identify values that depend only on `(a, b, r)` (such as `ab = b - a` or `inv_len2`) and count bytes per segment (`4 B` per float).",
      template: "Segment-invariant value(s) to precompute: \nExtra storage per segment (bytes): "
    },
    3: {
      prompt: "Save your order-independent overlap trace (ID 4 vs. ID 9) and CPU/GPU check.",
      guidance: "For `(2.5, 0.5)` and `(0.5, 0.5)`, list every covering ID and the winning ID under both orders `(4,9)` and `(9,4)`—confirming largest original ID wins.",
      template: "(2.5, 0.5) -> covering IDs: , winner: \n(0.5, 0.5) -> covering IDs: , winner: \nOrder independence verified? "
    }
  },
  "4/2": {
    0: {
      prompt: "Save your hand keep/reject decisions for the three boxes against tile `[0, 15] × [0, 15]`.",
      guidance: "For each rejection, name the separating axis (`x` or `y`); for each keep, name one shared `(x, y)` point.",
      template: "Tile [0,15] x [0,15]:\n- [17,21] x [2,8]:   keep/reject -> reason/point: \n- [15,17] x [2,8]:   keep/reject -> reason/point: \n- [-2,-1] x [-4,20]: keep/reject -> reason/point: "
    },
    1: {
      prompt: "Note the 3 shared-memory culling checkpoints inside `tiled` in `kernels.cu`.",
      guidance: "Record where `tiled` resets the shared count to 0, appends surviving segment + original ID, and synchronizes before per-pixel testing.",
      template: "1) Reset shared count: \n2) Append survivor + orig ID: \n3) __syncthreads() barriers: "
    },
    3: {
      prompt: "Save `--check` status and `321 × 181` student vs. baseline results at 8 and 48 worms.",
      guidance: "Confirm `0` differing pixels in both ID and RGB buffers (including odd-dimension partial edge tiles) and log timings for both worm densities.",
      template: "--check status (diff pixels ID / RGB): \n321x181,  8 worms -> baseline:  | tiled:  | student: \n321x181, 48 worms -> baseline:  | tiled:  | student: \nGPU-vs-GPU exact match vs. Work heatmap note: "
    }
  },
  "4/lighting": {
    0: {
      prompt: "Save your two-ray reflection sketch description (`camera → puddle → neon sign`).",
      guidance: "Identify the tracked sign letter, confirm toggling Reflections hides/restores it, and trace both ray segments in words.",
      template: "Tracked letter: \nPrimary ray (camera -> paving): \nReflected ray (paving -> sign): "
    },
    1: {
      prompt: "Record your before-edit baseline `student` and `reference` `gpu_p50_ms`.",
      guidance: "Log both medians from the untouched starter benchmark on the exact locked shot.",
      template: "Before-edit baseline (locked shot):\n- reference gpu_p50_ms: \n- student   gpu_p50_ms: "
    },
    2: {
      prompt: "Save your hand slab-intersection interval for `[2,8]`, `[5,9]`, `[3,7]` at `closest = 4` and `6`.",
      guidance: "Write `[t_enter, t_exit]` and state whether the bay can be skipped when `closest = 4` and when `closest = 6`.",
      template: "Overlap interval [t_enter, t_exit]: [ , ]\nCan skip if closest = 4? (yes/no & why): \nCan skip if closest = 6? (yes/no & why): "
    },
    3: {
      prompt: "Record frozen Beauty diff pixel counts at both camera angles and save `lighting-after.csv`.",
      guidance: "Confirm `0` differing pixels at the starting angle and second orbited angle, and record the CSV path + enabled effects.",
      template: "Angle 1 diff pixels: \nAngle 2 diff pixels: \nlighting-after.csv path & enabled effects: "
    },
    4: {
      prompt: "Compute `reference / student` speedup and explain what `Work` leaves out.",
      guidance: "Show both medians from `lighting-after.csv`, their ratio, and why a darker `Work` region doesn't guarantee an identical end-to-end speedup.",
      template: "After-edit reference gpu_p50_ms:  | student gpu_p50_ms: \nSpeedup (ref / student):  x\nWhat the Work heatmap leaves out:\n"
    }
  },
  "4/3": {
    0: {
      prompt: "Record starting resolution/worm count and how crowded vs. offscreen-clipped frames behaved.",
      guidance: "Note what changed in the Work view as you increased worms with `+` and shifted the colony offscreen.",
      template: "Start (res, worms): \nCrowded vs. offscreen-clipped observation: "
    },
    1: {
      prompt: "Save your tile-size table (`side = 8, 16, 32`) from `tile_counts.py`.",
      guidance: "Record surviving candidate counts (quietest, busiest, and total pixel candidates) at widths 8, 16, and 32, and confirm the accept-all sanity total.",
      template: "tile_counts.py results (8 / 48 worms):\n- side=8:  \n- side=16: \n- side=32: \nAccept-all sanity check (= real_pixels * total_segments): "
    },
    2: {
      prompt: "Describe your worst-case overlapping-box scene and predicted winning tile size.",
      guidance: "Explain the hostile geometry, its box-classification count (`tiles × segments`), its exact pixel tests, and which tile size should win.",
      template: "Hostile scene design:\nBox tests vs. pixel tests:\nPredicted winning tile size & why: "
    },
    3: {
      prompt: "Compare `pixel_candidates` savings against measured GPU speedups at `161 × 91`.",
      guidance: "Pair the `side = 16` survivor reduction with measured `baseline` vs. `tiled`/`student` timings at 8 and 48 worms.",
      template: "161x91,  8 worms -> candidate reduction:  | GPU speedup: \n161x91, 48 worms -> candidate reduction:  | GPU speedup: "
    }
  },
  "4/creature": {
    0: {
      prompt: "Record your prediction and `Work` observation comparing an outer strand vs. crowded center.",
      guidance: "Note which pixel skipped more 5-link groups in the Work view and whether it confirmed or surprised your prediction.",
      template: "Prediction (outer strand vs. center): \nActual Work view observation: "
    },
    1: {
      prompt: "Save baseline link-test counts, GPU timings at gate `0.25`, and your hand group-skip calculation.",
      guidance: "Record pre-edit primary link tests and `gpu_p50_ms` at gate `0.25`, plus how many link tests are skipped if a ray enters only 1 of a worm's 5-link groups.",
      template: "Baseline at gate 0.25:\n- Link tests (ref / opt / student): \n- gpu_p50_ms (ref / opt / student): \nHand calculation (1 group hit): "
    },
    3: {
      prompt: "Save verification status (`different_pixels = 0`) and CSV paths for gates `0.25` and `0.8`.",
      guidance: "Confirm exact per-pixel geometry checks and `0` differing Beauty pixels at both gate openings, and log both saved CSV paths.",
      template: "Gate 0.25 -> geom check: , diff_pixels: , CSV: \nGate 0.80 -> geom check: , diff_pixels: , CSV: "
    },
    4: {
      prompt: "Compare link-test elimination fraction against measured GPU speedup at both gates.",
      guidance: "Put `reference`, `optimized`, and `student` side by side for both gates, compute the fraction of eliminated link tests, and note which gate/angle gained less.",
      template: "Gate 0.25 -> link tests (ref/opt/stu):  | gpu_p50_ms:  | speedup: \nGate 0.80 -> link tests (ref/opt/stu):  | gpu_p50_ms:  | speedup: \nFraction of link tests eliminated vs. GPU speedup:\n"
    }
  },
  "4/4": {
    0: {
      prompt: "Save your 101-frame `kernel` and `host` `p50`/`p95` tables for 8 and 48 worms.",
      guidance: "Record the locked settings, raw CSV paths under `build/`, and `p50`/`p95` for `baseline`, `tiled`, and `student` at both worm densities.",
      template: "Locked settings & CSV paths:\n8 worms (kernel p50/p95 | host p50/p95):\n- baseline: \n- tiled:    \n- student:  \n48 worms (kernel p50/p95 | host p50/p95):\n- baseline: \n- tiled:    \n- student:  "
    },
    1: {
      prompt: "Verify `p50` (rank 51), `p95` (rank 96), and average FPS (`101,000 / sum_ms`) from raw samples.",
      guidance: "Record the 1-based ranks and zero-based indices for `N = 101` and confirm your recomputed `p95` and throughput match the PowerShell summary.",
      template: "N=101 sorted host_ms:\n- Median (rank 51, idx 50):  ms\n- p95 (rank 96, idx 95):     ms\n- Avg FPS (101000 / sum_ms): "
    },
    2: {
      prompt: "Save `--check` status, your RGB diff check, and live viewer FPS (labeled separately).",
      guidance: "Confirm `--check` passed, answer the `[20,40,70]` vs. `[20,38,71]` channel diff, and record 8-worm live FPS separately from headless throughput.",
      template: "--check result: \nRGB diff [20,40,70] vs [20,38,71] -> changed channels: , max diff: \nLive viewer FPS (320x180, 8 worms, mode 3): "
    },
    3: {
      prompt: "Draft your 3 concise figure captions summarizing your 8-worm and 48-worm findings.",
      guidance: "State exact scene settings, which tests culling eliminated, where speedup was strong vs. small, and why headless throughput differs from live FPS.",
      template: "Caption 1 (Correctness & setup):\n\nCaption 2 (8-worm vs. 48-worm scaling):\n\nCaption 3 (Where speedup shrank & live FPS scope):\n"
    }
  },
  "5/0": {
    0: {
      prompt: "Save your hand-traced `5 × 5` pressure grids after Sweep 1 and Sweep 2.",
      guidance: "With center `rhs = 4` and zero border, confirm Sweep 1 sets center `(2,2)` to `1`, and Sweep 2 keeps center at `1` while setting its 4 direct neighbors to `0.25`.",
      template: "Sweep 1 center & neighbors: \nSweep 2 center & 4 orthogonal neighbors: "
    },
    1: {
      prompt: "Record the dipole source locations in `make_dipole` and your `poisson 65 49 20` output.",
      guidance: "Note where the positive and negative dipole sources sit, the zero contour between them, and the printed timing/check output.",
      template: "make_dipole positive & negative source locations: \npoisson 65 49 20 output:\n"
    },
    2: {
      prompt: "Confirm `pressure_oracle.py` passes and record your exported GPU dipole image range.",
      guidance: "Save the passing `pressure_oracle.py` check against your hand sweeps plus the exported dipole PGM pressure range, lobes, and zero contour.",
      template: "pressure_oracle.py output: \nGPU dipole PGM -> min/max pressure range: , positive/negative lobes & zero contour: "
    },
    3: {
      prompt: "Calculate total sparse column IDs for `256 × 256` and trace Ink Tunnel's left-edge wrap.",
      guidance: "Count interior cells (`254 × 254`), multiply by 5 column IDs per row, and contrast Ink Tunnel's periodic left-edge west neighbor with your fixed-zero outer ring.",
      template: "Interior cells (254x254): \nColumn IDs stored (x5): \nInk Tunnel left-edge west neighbor vs. fixed-zero border: "
    }
  },
  "5/1": {
    0: {
      prompt: "Save your halo-cost table for tile widths `T = 8, 16, 32`.",
      guidance: "For each `T`, list output cells (`T²`), distinct stencil inputs (`T² + 4T`), allocated shared slots (`(T+2)²`), and halo overhead ratio.",
      template: "T=8  -> out: , distinct reads: , shared slots: \nT=16 -> out: , distinct reads: , shared slots: \nT=32 -> out: , distinct reads: , shared slots: "
    },
    1: {
      prompt: "Trace thread `(0, 0)`'s first two shared-memory loads in `poisson_shared`.",
      guidance: "For each iteration, record destination `(sx, sy)` in shared memory and source `(gx, gy)` in the global grid.",
      template: "poisson_shared thread (0,0) on 16x16 tile:\n- Iter 1 -> shared (sx, sy): , global (gx, gy): \n- Iter 2 -> shared (sx, sy): , global (gx, gy): "
    },
    2: {
      prompt: "Log global vs. shared-halo Jacobi timings & CPU checks on `33 × 19` and `257 × 129`.",
      guidance: "Record the median runtime and CPU-agreement pass status for both odd-sized grids at 20 sweeps.",
      template: "33x19   (20 sweeps) -> global:  ms | shared:  ms | CPU check: \n257x129 (20 sweeps) -> global:  ms | shared:  ms | CPU check: "
    },
    3: {
      prompt: "Record your periodic Ink Tunnel `student.cuh` verification and 7- vs. 8-sweep timings.",
      guidance: "Confirm `STUDENT_SPAN = 1` with periodic wrap-around passes `--check` and log `baseline` vs. `student` `pressure_p50_ms` at 7 and 8 sweeps.",
      template: "Ink Tunnel --check status: \n7 sweeps -> baseline:  ms | student:  ms\n8 sweeps -> baseline:  ms | student:  ms"
    }
  },
  "5/2": {
    0: {
      prompt: "Save your hand calculation separating residual `||r||_2` from true error `||e||_2`.",
      guidance: "For `A = [[2,-1],[-1,2]]`, `b = [1,0]`, `p = [0.5, 0]`, record `Ap`, `r = b - Ap`, `||r||_2`, exact `x`, `e = x - p`, and `||e||_2`.",
      template: "Ap = [ , ] | r = b - Ap = [ , ] | ||r||_2 = \nExact x = [ , ] | e = x - p = [ , ] | ||e||_2 = "
    },
    1: {
      prompt: "Log your sweep history (1, 4, 16, 64, 256 sweeps on `65 × 49`) and chosen target residual.",
      guidance: "Record final relative residual and whole-solve median ms at each sweep count, then state the target residual you chose.",
      template: "65x49 sweep history (sweeps -> rel_res | global ms | shared ms):\n1:   \n4:   \n16:  \n64:  \n256: \nChosen target residual: "
    },
    2: {
      prompt: "Record the exact miss vs. pass sweep counts around your target residual.",
      guidance: "Log the highest sweep count that missed your target and the first count that passed, with each variant's whole-solve time.",
      template: "Target residual: \nLast miss (sweeps= ): rel_res= \nFirst pass (sweeps= ): rel_res= , global ms= , shared ms= "
    },
    3: {
      prompt: "Compare `65 × 49` vs. `130 × 98` at 64 sweeps, plus Ink Tunnel `rms_div` at 7 and 8 sweeps.",
      guidance: "Record how residual and solve time changed on the doubled grid, and separately log Ink Tunnel `baseline` `rms_div_before` and `rms_div_after` for 7 and 8 sweeps.",
      template: "64 sweeps on 65x49  -> rel_res: , ms: \n64 sweeps on 130x98 -> rel_res: , ms: \nInk Tunnel baseline (5 frames):\n- 7 sweeps -> rms_div_before: , rms_div_after: \n- 8 sweeps -> rms_div_before: , rms_div_after: "
    }
  },
  "5/3": {
    0: {
      prompt: "Save your 2-cell initial divergences (`+2` and `−2`).",
      guidance: "With face velocities `0`, `2`, `0`, record `right - left` for both cells.",
      template: "Left cell div (right - left): \nRight cell div (right - left): "
    },
    1: {
      prompt: "Record `pL`, `pR`, and verify shifting both pressures by `+10` keeps velocity unchanged.",
      guidance: "Solve `2 - (pR - pL) = 0` with `pL + pR = 0`, and check `2 - ((pR+10) - (pL+10))`.",
      template: "pL = , pR = , (pR - pL) = \nAfter adding +10 to both -> projected face velocity = "
    },
    2: {
      prompt: "Log both peak divergences on the 8-cell periodic ring and your `range(8)` prediction.",
      guidance: "Identify the two faces entering `div[0]` (`u[0]` and wrapped `u[-1]`), record before/after peak divergence, and note what changes with fewer sweeps.",
      template: "div[0] uses faces: \nBefore projection peak div:  | After (80 sweeps): \nEffect of reducing to 8 sweeps: "
    },
    3: {
      prompt: "Record Ink Tunnel's frozen `RMS divergence` pair at two pressure-sweep counts.",
      guidance: "Wait for `FROZEN`, record `(before, after)` RMS divergence at the initial sweep count, press `]` to add 2 sweeps, and log the updated pair.",
      template: "Sweep count 1 (sweeps= ): RMS div before= , after= \nSweep count 2 (sweeps= ): RMS div before= , after= "
    }
  },
  "5/4": {
    0: {
      prompt: "Record the Taylor–Green velocity arrows at `(0,0)`, `(π/2,0)`, and `(0,π/2)`.",
      guidance: "Write `(u, v)` at all three points at `t = 0` and note the vortex rotation sense in each quadrant.",
      template: "At t=0:\n- (0, 0):    (u, v) = \n- (pi/2, 0): (u, v) = \n- (0, pi/2): (u, v) = \nQuadrant rotation pattern: "
    },
    1: {
      prompt: "Save your hand decay ratios (`exp(-0.2)`, `exp(-0.4)`) and simulation output.",
      guidance: "Verify both analytic decay ratios at `ν = 0.1, t = 1` against the printed script output.",
      template: "Predicted amplitude ratio exp(-0.2) = \nPredicted energy ratio exp(-0.4) = \nScript measured output: "
    },
    2: {
      prompt: "Log RMS error across `α = 0.2` vs. `0.1` and compute refinement order `log₂(e_32 / e_64)`.",
      guidance: "Record grid spacing, time step, final time, RMS error for `N = 32` and `N = 64`, and the observed convergence order.",
      template: "alpha=0.2 -> N=32 RMS err:  | N=64 RMS err:  | order log2(e32/e64): \nalpha=0.1 -> N=32 RMS err:  | N=64 RMS err:  | order: "
    },
    3: {
      prompt: "Contrast the OpenAI Navier–Stokes paper against your 2D Taylor–Green experiment.",
      guidance: "Place dimension, forcing/boundary conditions, and main claim side by side for the paper vs. your 2D periodic decay test.",
      template: "OpenAI paper -> dim: , forcing/BC: , main claim: \nMy 2D experiment -> dim: 2D periodic, forcing: none, verified claim: "
    }
  },
  "6/0": {
    0: {
      prompt: "Save your hand stitch updates for `(w_a, w_b) = (1,1)`, `(0,1)`, and `(1, 0.5)`.",
      guidance: "For `a = (0,0)`, `b = (3,0)`, `L_rest = 2`, record the new positions `(x_a', x_b')` for all three inverse-mass pairs.",
      template: "a=0, b=3, L_rest=2:\n- (1, 1)   -> x_a'= , x_b'= \n- (0, 1)   -> x_a'= , x_b'= \n- (1, 0.5) -> x_a'= , x_b'= "
    },
    1: {
      prompt: "Record your browser cloth observations: pull near a pin vs. pull near the center.",
      guidance: "Write one concise sentence for each pull describing how the pinned top edge constrained motion.",
      template: "Pull near top pin: \nPull near center: "
    },
    2: {
      prompt: "Annotate one horizontal and one diagonal mesh edge from `labs/knit/physics.py`.",
      guidance: "Record each edge's endpoint vertex IDs, pin flags, and how its rest length is computed (`1` vs. `√2` times spacing).",
      template: "Horizontal edge -> endpoints: , pins: , rest length formula: \nDiagonal edge   -> endpoints: , pins: , rest length formula: "
    },
    3: {
      prompt: "Confirm all 8 isolated-edge tests pass in `edge_oracle.py`.",
      guidance: "Save the passing output covering equal-mass, pinned, compression, diagonal, double-pinned, and zero-length cases.",
      template: "edge_oracle.py 8-case output:\n"
    }
  },
  "6/1": {
    0: {
      prompt: "Save your simultaneous vs. sequential updates on `[0, 2, 4]` (rest lengths `1`).",
      guidance: "Show both edge corrections on the middle vertex under Jacobi (simultaneous) vs. Gauss–Seidel (sequential) ordering.",
      template: "Start x = [0, 2, 4], L_rest = 1:\n- Simultaneous (Jacobi) -> new x: [ , , ]\n- Sequential (edge 0-1 then 1-2) -> new x: [ , , ]\nWhich positions fed edge 1-2 in each? "
    },
    1: {
      prompt: "Trace one interior vertex in `baseline` (`cloth.cu`) and record your viewer observation.",
      guidance: "Note which buffer holds old neighbor positions, where the updated position is written, how pinned vertices stay fixed, and one pull observation below a pin.",
      template: "cloth.cu baseline -> old pos buffer: , write target: , pin guard: \nViewer pull below pin observation: "
    },
    2: {
      prompt: "Log `knit.py --check`, `compare_patch.py` (`max_pin_drift`), and `--bench --frames 9` (`student`).",
      guidance: "Confirm `max_pin_drift = 0` on the intact `3 × 3` patch, and from `knit.py --bench --frames 9` record `student`'s `max_position_delta` and `rms_strain`.",
      template: "knit.py --check: \ncompare_patch.py (intact) -> max_pin_drift: , rms_error: \nknit.py --bench --frames 9 (student) -> max_position_delta: , rms_strain: "
    },
    3: {
      prompt: "Identify one same-color conflict pair missed by the even/odd candidate coloring.",
      guidance: "Write both conflicting edge endpoint pairs, their shared vertex, and which stored position two threads would race to modify.",
      template: "Conflicting same-color edges: ( , ) and ( , )\nShared vertex: \nRace condition: "
    }
  },
  "6/2": {
    0: {
      prompt: "List incident neighbor/edge counts for corner `0`, side `1`, and center `4` on the `3 × 3` mesh.",
      guidance: "Confirm counts of `3`, `5`, and `8` neighbors, and explain why both vertices `0` and `4` store the exact same diagonal edge ID.",
      template: "3x3 mesh neighbors -> vertex 0 (corner):  (3), vertex 1 (edge):  (5), vertex 4 (center):  (8)\nWhy vertices 0 and 4 share the same edge ID: "
    },
    2: {
      prompt: "Save your passing `knit.py --check` and intact/cut `compare_patch.py` outputs.",
      guidance: "Confirm your 8-slot `student` kernel matches the reference on boundary vertices and disabled (cut) edges.",
      template: "knit.py --check: \ncompare_patch.py (intact & cut): "
    },
    3: {
      prompt: "Compare estimated edge checks vs. measured `step_p50_ms` on `16×20` and `32×40` meshes.",
      guidance: "Record mesh dimensions, vertex count, edge count, predicted checks/sweep, `step_p50_ms`, and `max_position_delta` for both sizes.",
      template: "16x20 (V= , E= ): pred checks (base vs stu)=  | step_p50_ms (base/ref/stu)=  | max_delta= \n32x40 (V= , E= ): pred checks (base vs stu)=  | step_p50_ms (base/ref/stu)=  | max_delta= "
    }
  },
  "6/3": {
    0: {
      prompt: "Compute fractional strain (`ΔL / L_rest`) and break outcome for Stitches A, B, and exact `0.20`.",
      guidance: "Under a strict `> 20%` threshold, show `ΔL`, strain, and break/intact for Stitches A and B plus the boundary case at exact `0.20` strain.",
      template: "Stitch A (2 -> 2.5):    dL= , strain= , breaks (>20%)? \nStitch B (4 -> 4.5):    dL= , strain= , breaks (>20%)? \nStitch C (exact 0.20):  breaks (>20%)? "
    },
    1: {
      prompt: "Log your native `cuts` count, `Mesh.cut` behavior, and browser `Compare both searches` counts.",
      guidance: "Record the native drag `cuts` count, how `Mesh.cut` disables edges in `physics.py`, and whether the browser swatch's two edge searches returned identical hits with fewer binned candidates.",
      template: "Native cuts count & strain redistribution: \nHow Mesh.cut marks a cut in physics.py: \nBrowser swatch Compare both searches -> same hits? , candidate counts: "
    },
    2: {
      prompt: "Save your predictions and `--check` output for the `2 × 2` tensile-tear fixture.",
      guidance: "Confirm exact-threshold and compressed edges stay intact while strictly overstretched edges break.",
      template: "Predictions -> at threshold: , compressed: , overstretched: \nknit.py --check output: "
    },
    3: {
      prompt: "Compare `0.01` vs. `0.60` tear-threshold histories at total steps `6`, `10`, and `14`.",
      guidance: "Put `broken_edges` and `rms_strain` side by side at each total step count and note the earliest step where the two histories diverge.",
      template: "Step  6 (1 frame) -> 0.01: broken= , strain=  | 0.60: broken= , strain= \nStep 10 (5 frames)-> 0.01: broken= , strain=  | 0.60: broken= , strain= \nStep 14 (9 frames)-> 0.01: broken= , strain=  | 0.60: broken= , strain= \nEarliest divergence window: "
    }
  },
  "6/textile": {
    0: {
      prompt: "Log your two saved tear screenshot filenames and the nearby calibration mark.",
      guidance: "Note both screenshot filenames (before/after camera orbit) and which calibration mark proves the tear stayed fixed to the same fabric spot.",
      template: "Screenshot 1 (front): \nScreenshot 2 (orbited): \nNearby calibration mark: "
    },
    1: {
      prompt: "Record your before-edit `reference` and `student` GPU medians on the strain-`0.53` shot.",
      guidance: "Log both medians along with the exact locked shot parameters.",
      template: "Before-edit strain-0.53 baseline:\n- Shot params: \n- reference gpu_p50_ms:  | student gpu_p50_ms: "
    },
    3: {
      prompt: "Save `PASS textile pick`, `textile-after.csv` path, and after-edit GPU medians.",
      guidance: "Confirm stretch, tear persistence, orbit, reload, and reset all passed, and log the strain-`0.53` speedup from `textile-after.csv`.",
      template: "PASS textile pick status: \ntextile-after.csv path: \nAfter-edit gpu_p50_ms -> reference: , student: , speedup: "
    },
    4: {
      prompt: "Contrast how Week 6 knit vs. Selvedge stores a torn stitch.",
      guidance: "Point out the same torn stitch in both screenshots relative to its calibration mark, then explain in 1–2 sentences how each codebase flags a disabled stitch.",
      template: "Same torn stitch across both angles: \nWeek 6 knit broken-edge state vs. Selvedge mouse-tear state:\n"
    }
  },
  "6/4": {
    0: {
      prompt: "Log matched 9-frame step timings on intact vs. damaged (`--tear-strain 0.01`) cloth.",
      guidance: "Record `baseline`, `gathered`, and `student` step medians at identical resolution, step count, and sweep count (keeping interactive FPS separate).",
      template: "Intact (9 frames)  -> baseline:  | gathered:  | student: \nDamaged (0.01, 9f) -> baseline:  | gathered:  | student: "
    },
    1: {
      prompt: "Save your hand-calculated RMS error, max pin drift, and active-edge diff for the 3-vertex case.",
      guidance: "Write all three answers before running the 3 × 3 GPU fixture.",
      template: "3-vertex hand check:\n- RMS position error: \n- Max pin drift: \n- Active-edge mismatch: "
    },
    2: {
      prompt: "Record the checker outputs on `omit`, `swap`, and `intact`.",
      guidance: "Log the first mismatched vertex on `omit`, the mismatched edge IDs on `swap`, and confirm `intact` passes.",
      template: "omit   -> first mismatched vertex: \nswap   -> mismatched edge IDs (same total count!): \nintact -> status: "
    },
    3: {
      prompt: "Write your two concise optimization paragraphs (cloth solver + Selvedge/worm ray tracer).",
      guidance: "In each paragraph, name the eliminated work unit, how correctness was verified, and one input where speedup shrank.",
      template: "Cloth solver paragraph:\n\nRay tracer (Selvedge / Swarm) paragraph:\n"
    }
  },
  "7/0": {
    0: {
      prompt: "Save your GPU model, compute capability, driver, free VRAM, and `nvcc` version.",
      guidance: "Record the exact workstation hardware and compiler details from both commands.",
      template: "GPU model: \nCompute capability / arch: \nDriver version:  | Free VRAM: \nnvcc version: "
    },
    1: {
      prompt: "Log your vector-add average time (`ms/launch`) and computed useful bandwidth (`GB/s`).",
      guidance: "Record your chosen `N` (`1 << 24` or `1 << 22`), confirm `12 bytes/elem` (`2` reads + `1` write), and log average `ms/launch` and useful `GB/s`.",
      template: "N =  (12 B/elem):\n- Avg time:  ms/launch\n- Useful bandwidth:  GB/s"
    },
    2: {
      prompt: "Record `1024³` `cuBLAS FP32` GFLOP/s and compute your GPU's Roofline ridge point.",
      guidance: "Verify `2 * 1024^3 / (ms * 1e-3) / 1e9`, then divide FP32 GFLOP/s by useful bandwidth GB/s to get `FLOP/byte`.",
      template: "cuBLAS FP32 (1024^3) -> median ms: , GFLOP/s: \nMeasured ridge point (GFLOP/s / GB/s):  FLOP/byte"
    },
    3: {
      prompt: "Build your Roofline table placing `tile16` GEMM, 1-sweep Jacobi, and `reduce 115008`.",
      guidance: "For each FP32 kernel, state FLOPs, bytes, arithmetic intensity, and regime; add a separate integer row for `reduce 115008` (`input GB/s` and integer adds/byte).",
      template: "tile16 GEMM   -> FLOPs: , bytes: , AI (FLOP/B): , regime: \nGlobal Jacobi -> FLOPs/cell: , bytes/cell: , AI (FLOP/B): , regime: \nreduce 115008 (int, separate) -> input GB/s: , int adds/byte: "
    }
  },
  "7/1": {
    0: {
      prompt: "Log `cuBLAS FP32` vs. `cuBLAS TF32 allowed` runtime, `rel_L2`, and `max_abs` on both workloads.",
      guidance: "Record exact metrics for both `1024^3` GEMM and `digits 1797`.",
      template: "1024^3 GEMM:\n- FP32: ms= , rel_L2= , max_abs= \n- TF32: ms= , rel_L2= , max_abs= \ndigits 1797:\n- FP32: ms= , rel_L2= , max_abs= \n- TF32: ms= , rel_L2= , max_abs= "
    },
    1: {
      prompt: "Save your hand cancellation check (`[1, 1 + 2^-12] · [-1, 1]`) and Python result.",
      guidance: "Confirm exact dot product is `2^-12`, TF32 10-bit rounding drops it to `0`, and record the absolute difference.",
      template: "Exact dot product: 2^-12 = \nAfter 10-bit mantissa rounding: \nAbsolute difference: "
    },
    2: {
      prompt: "Record your rankings log path, flipped-label count, and one narrow-margin query.",
      guidance: "Distinguish gallery image IDs from digit class labels (`0–9`), save the full log path for Day 5, and log one close-margin query's winners and gap.",
      template: "Rankings log path: \nChanged image IDs:  | Changed digit labels: \nNarrow-margin query # -> FP32 winner (img/label): , TF32 winner: , gap: "
    },
    3: {
      prompt: "State your accuracy/flip acceptance limits, which policies pass, and where NaN/Inf is checked.",
      guidance: "Write your explicit caps for `max_abs`, `rel_L2`, and flipped digit labels, test both policies, and cite the nonfinite check in `gemm.cuh`.",
      template: "Acceptance limits -> max_abs <= , rel_L2 <= , flipped labels <= \nPassing policies: \nNaN/Inf check location in gemm.cuh: "
    }
  },
  "7/2": {
    0: {
      prompt: "Decode CUTLASS `79b`'s types (`ElementA`, `ElementAccumulator`, `ElementD`, `ElementSFD`, `ArchTag`).",
      guidance: "Record input payload type/layout, alignment, accumulator type, output payload type, scale-factor type, and target architecture.",
      template: "CUTLASS 79b types:\n- ArchTag: \n- ElementA / B: \n- ElementAccumulator: \n- ElementD: \n- ElementSFD (scales): "
    },
    1: {
      prompt: "Save your hand FP4 quantization of `[-3, 1, 6]` and the all-zero block check.",
      guidance: "Write the group scale (`max(|x|)/6`), nearest FP4 levels, reconstructed values, and confirm an all-zero block stays exact `0`.",
      template: "[-3, 1, 6] -> scale= , levels= , reconstructed= \nAll-zero block guard: "
    },
    2: {
      prompt: "Compare reconstruction errors on `[0.5, 1, 1.5]` with vs. without the `64` outlier.",
      guidance: "Record absolute reconstruction error on the first three entries before and after moving `64` into its own group.",
      template: "[0.5, 1, 1.5, 2]  -> scale= , errors on first 3: \n[0.5, 1, 1.5, 64] -> scale= , errors on first 3: \nAfter isolating 64 -> errors on first 3: "
    },
    3: {
      prompt: "Log `1,024`-value byte cost, CPU probe results (`group = 16` vs. `32`), and optional WSL run.",
      guidance: "Record payload + scale bytes, reconstruction error, and winning gallery label at group sizes 16 and 32 (plus WSL SM120 check if available).",
      template: "1,024 values (group=16): payload B + scale B =  B\nCPU probe (same query):\n- group=16 -> bytes: , recon err: , winning label: \n- group=32 -> bytes: , recon err: , winning label: \nOptional WSL SM120 check: "
    }
  },
  "7/3": {
    0: {
      prompt: "Save your 4-chunk timeline finish times (serial vs. overlapped) and 2-slot reuse time.",
      guidance: "With Upload=2 ms, Compute=5 ms, Download=1 ms per chunk, record when Chunk 4 finishes serially vs. ideally overlapped, plus the earliest ms when Batch 2 can start uploading into Slot 0 with only 2 slots.",
      template: "4 chunks (2 ms H2D, 5 ms GPU, 1 ms D2H):\n- Serial finish time:  ms\n- Ideal overlapped finish time:  ms\n- 2-slot earliest upload for Batch 2 into Slot 0:  ms"
    },
    1: {
      prompt: "Verify tail chunk size (`40` queries) and memory breakdown (gallery + per-slot host/device bytes).",
      guidance: "Compare your hand calculations against `pipeline.py --check` and confirm all 360 integer score rows match.",
      template: "360 queries, chunk=64 -> final tail chunk:  queries\nResident gallery bytes: \nPer-slot bytes (host & device): \n--check match status: "
    },
    2: {
      prompt: "Note where `Slot.retire` guards slot reuse and confirm your edited `student_slot` passes.",
      guidance: "Record the CUDA event protecting readback in `pipeline.py` and the slot sequence for chunks 0–5 before vs. after editing `schedule.py`.",
      template: "Readback protection event in pipeline.py: \nChunks 0..5 slot IDs -> starter:  | edited: \n--check status: "
    },
    3: {
      prompt: "Log `wall p50` and `wall p95` across chunk sizes `16`, `64`, `128` for all 3 schedules.",
      guidance: "Record `serial`, `two-stream`, and `student` timings at each chunk size and mark whether your overlap evidence is profiler-traced or sketched.",
      template: "Chunk 16  -> serial:  | two-stream:  | student: \nChunk 64  -> serial:  | two-stream:  | student: \nChunk 128 -> serial:  | two-stream:  | student: \nTimeline source (Nsight trace or sketch): "
    }
  },
  "7/4": {
    0: {
      prompt: "Assemble your two workload tables (`digits 1797` and `gemm 1024^3`).",
      guidance: "Include `cuBLAS FP32`, `student`, `tile16`, and `cuBLAS TF32 allowed` with exact names, median ms, and error metrics.",
      template: "digits 1797 (policy -> ms | rel_L2 | max_abs | flips):\n- cuBLAS FP32: \n- student: \n- tile16: \n- cuBLAS TF32 allowed: \ngemm 1024^3 (policy -> ms | rel_L2 | max_abs):\n- cuBLAS FP32: \n- student: \n- tile16: \n- cuBLAS TF32 allowed: "
    },
    1: {
      prompt: "Record your hard acceptance contract and which candidates survive filtering.",
      guidance: "List explicit caps on error, label flips, and memory, plus the output of comparing your Day 2 rankings log against `cuBLAS FP32`.",
      template: "Contract limits (error / flips / memory / scope):\nPassing rows (digits): \nPassing rows (gemm): "
    },
    2: {
      prompt: "Mark the Pareto frontier and identify any dominated passing rows.",
      guidance: "List nondominated (frontier) rows for each workload and note which row dominates any eliminated row—plus whether timing jitter could flip a close call.",
      template: "Pareto frontier (digits):  | Dominated: \nPareto frontier (gemm):    | Dominated: \nTiming-jitter sensitivity note: "
    },
    3: {
      prompt: "Write your two client recommendations (strict FP32 vs. retrieval speed) and overturn condition.",
      guidance: "For each reader, name the winning policy, tested shape, reproduction settings, and one new input or measurement that could change your recommendation.",
      template: "Reader 1 (strict FP32): winner= , shape/settings= , could overturn if: \nReader 2 (retrieval speed): winner= , allowed flips= , could overturn if: "
    }
  },
  "8/soundstage": {
    0: {
      prompt: "Record your `Roughness` observation and pick one grille spot where near-first traversal should help.",
      guidance: "Note how `Work` differs between modes `1` and `2` and predict where visiting the closer child box first will prune the farther box.",
      template: "Roughness / reflection note: \nTarget spot on radio & near-first prediction: "
    },
    1: {
      prompt: "Log untouched 257-ray triangle tests and baseline `gpu_p50_ms`.",
      guidance: "Record pre-edit triangle counts on `PASS reference` and `PASS student`, plus baseline `gpu_p50_ms` at the same camera angle.",
      template: "Untouched 257-ray triangle tests -> ref: , student: \nUntouched gpu_p50_ms -> ref: , student: "
    },
    2: {
      prompt: "Save both LIFO stack traces (push left-then-right vs. right-then-left).",
      guidance: "Show the pop order for each push order and confirm why pushing the far box first pops the near box first, letting hit `t = 5` prune the box starting at `8`.",
      template: "Push left (entry 8) then right (entry 2) -> pop order: , pruned box: \nPush right (entry 2) then left (entry 8) -> pop order: , pruned box: "
    },
    3: {
      prompt: "Record packet checks, Beauty diffs, CSV paths, and speedups at `yaw = 0` and `yaw = 0.45`.",
      guidance: "Confirm `0` differing Beauty pixels and exact nearest hits at both angles, compute `ref / student` speedup at each yaw, and note which angle gained less.",
      template: "yaw = 0.00 -> tri tests (ref/stu): , diff_px: , gpu_p50_ms (ref/stu): , speedup: , CSV: \nyaw = 0.45 -> tri tests (ref/stu): , diff_px: , gpu_p50_ms (ref/stu): , speedup: , CSV: \nAngle with smaller gain: "
    },
    4: {
      prompt: "Draft your tight 4-sentence Soundstage engineering defense.",
      guidance: "(1) Which child box your edit visits first, (2) 257-ray packet & camera setting, (3) nearest-hit check & triangle-test drop, (4) a concrete scene or ray direction where near-first ordering offers almost no benefit and why.",
      template: "1) Child order change: \n2) Packet & camera: \n3) Correctness & triangle-test drop: \n4) Case where near-first gives little benefit & why: "
    }
  },
  "8/0": {
    0: {
      prompt: "Record your chosen capstone lab, exact baseline command, output, and planned single change.",
      guidance: "Save the runnable baseline command you verified today and state clearly the ONE optimization you plan to test.",
      template: "Chosen lab: \nVerified baseline command & output:\n\nSingle planned optimization: "
    },
    1: {
      prompt: "Write your explicit pass/fail acceptance contract.",
      guidance: "Complete 'I will accept this change if ...' with a concrete speedup threshold, output quantity, independent reference, error cap, and when you will keep the baseline.",
      template: "I will accept this change if:\n- Speedup gate: \n- Correctness quantity & reference: \n- Max error / exact ID rule: \n- Keep-baseline condition: "
    },
    2: {
      prompt: "Freeze your 4 named inputs (typical, boundary, adversarial, held-out) + machine specs.",
      guidance: "Record exact dimensions, parameters, seeds, or filenames for all four inputs—keep the held-out input untouched until Day 4.",
      template: "Machine/GPU/build: \n1) Typical: \n2) Boundary: \n3) Adversarial: \n4) Held-out (frozen until Day 4): "
    },
    3: {
      prompt: "Write your 1-paragraph capstone proposal, work metric, and disk budget.",
      guidance: "State who needs this workload, the redundant baseline work, your single edit, the countable work metric you expect to move, and space reserved for logs.",
      template: "One-paragraph proposal:\n\nCountable work metric & prediction: \nLog/capture disk budget: "
    }
  },
  "8/1": {
    0: {
      prompt: "Document your independent reference and two concrete input-transformation invariants.",
      guidance: "Write each invariant as an executable before-and-after test someone else can run.",
      template: "Independent reference: \nInvariant 1 (before -> after): \nInvariant 2 (before -> after): "
    },
    1: {
      prompt: "Save your tiny hand-worked input and predicted output before running code.",
      guidance: "Write the full small input and hand-computed answer so you can recheck it on Day 3 and Day 5.",
      template: "Tiny input: \nHand-worked expected output: \nCPU reference match? "
    },
    2: {
      prompt: "Log your deliberate planted bug and the exact first mismatch your checker caught.",
      guidance: "Record the bug you planted in a scratch copy, the exact differing index/ID (expected vs. observed), and confirm restoring the code passes.",
      template: "Planted bug: \nChecker failure (first index/ID, expected vs. observed): \nRestored version passes? "
    },
    3: {
      prompt: "Finalize your written verification spec (NaN/Inf, tolerances, exact ID rules).",
      guidance: "Lock down the exact verification rules you will apply unchanged to all development and held-out runs.",
      template: "Verification spec:\n- NaN/Inf rule: \n- Abs / rel tolerance: \n- Exact discrete IDs: "
    }
  },
  "8/2": {
    0: {
      prompt: "Record your baseline work counter and exact measurement command.",
      guidance: "Log the untouched baseline's work count on your fixed development input before editing code.",
      template: "Dev input: \nWork-counter command: \nBaseline work count: "
    },
    1: {
      prompt: "Note your modified data flow, predicted work count, and edited file(s).",
      guidance: "Summarize the single code change you implemented and what work count you predicted before running.",
      template: "Edited file(s) & change summary:\nPredicted new work count: "
    },
    2: {
      prompt: "Log Day 2 test-suite results across your tiny case, invariants, and 3 dev inputs.",
      guidance: "Record pass/fail on every check (and if anything failed first, log the first differing row/vertex/ray before fixing).",
      template: "Tiny hand case: \nInvariants 1 & 2: \nTypical / Boundary / Adversarial checks: "
    },
    3: {
      prompt: "Compare before/after work counts against matched unprofiled runtimes.",
      guidance: "Record raw times, work counts, and any slowdowns honestly—if work fell but time didn't, name the remaining bottleneck.",
      template: "Work count -> before:  | after:  (change: )\nUnprofiled time -> baseline:  ms | candidate:  ms\nBottleneck explanation if speedup < work drop:\n"
    }
  },
  "8/3": {
    0: {
      prompt: "Save your ≥5 matched `(baseline, candidate)` timing pairs per dev input.",
      guidance: "Record identical warm-up/timing scope, run-order note (e.g., always left before right), and all 5 pairs per input.",
      template: "Timing scope & run-order note:\nTypical pairs (base / cand ms): \nBoundary pairs (base / cand ms): \nAdversarial pairs (base / cand ms): "
    },
    1: {
      prompt: "Compute paired speedups (`baseline_ms / candidate_ms`), median, and min–max range.",
      guidance: "Log each input's paired speedup list, median speedup, min–max range, and highlight any case where speedup shrank or reversed.",
      template: "Typical     -> paired speedups:  | med:  (min–max: )\nBoundary    -> paired speedups:  | med:  (min–max: )\nAdversarial -> paired speedups:  | med:  (min–max: )\nWeakest / reversed case: "
    },
    2: {
      prompt: "Record your held-out prediction first, then its untouched 5-pair correctness & timing results.",
      guidance: "Write which path your frozen rule selects and what you expect BEFORE running, then record whether it passed both gates without tweaking.",
      template: "Held-out prediction (before running): \nHeld-out correctness pass? \nHeld-out 5 pairs & median speedup: \nMet original contract? "
    },
    3: {
      prompt: "Log your fresh-window reproduction run from the repo root.",
      guidance: "Record the exact input, command(s), correctness output, and fresh timing side by side with your earlier range.",
      template: "Fresh PowerShell run from the course folder:\n- Input & command: \n- Correctness output: \n- Fresh timing vs. prior range: "
    }
  },
  "8/4": {
    0: {
      prompt: "Outline or link your final 2-page report or 5-minute walkthrough.",
      guidance: "Record your headline decision, report/recording location, and confirm it includes reproduction commands, correctness gate, and at least one honest limit/failure.",
      template: "Headline decision:\nReport / recording file or link:\nIncluded weak/failed case: "
    },
    1: {
      prompt: "Score your report `0–2` on all 5 rubric items (total out of 10) and note revisions.",
      guidance: "Score (1) rerun tiny example, (2) planted-bug failure, (3) work-count change, (4) paired timings, (5) held-out case performance — and confirm your total out of 10.",
      template: "Rubric self-score (0–2 each):\n1) Rerun tiny example: \n2) Planted-bug rejection: \n3) Work-count explanation: \n4) Repeated paired timings: \n5) Held-out case performance: \nTotal:  / 10\nRevision made: "
    },
    2: {
      prompt: "Jot down brief closed-report defense notes after answering the 4 prompts aloud.",
      guidance: "Capture your crisp 1-line answers to what operation was cut, where time goes next, what fresh input makes the baseline win, and which code you adapted vs. your own decision.",
      template: "1) Operation cut & input: \n2) Remaining bottleneck / next to profile: \n3) Fresh input where baseline wins: \n4) Adapted code vs. own decision: "
    },
    3: {
      prompt: "Save your four spaced-review prompts tagged `+1`, `+3`, `+7`, and `+21` days.",
      guidance: "Include four concrete mini-problems: (1) tile arithmetic intensity, (2) matrix-chain shape, (3) tiny CSR graph, and (4) fresh capstone input.",
      template: "+1 day  (tile arithmetic intensity): \n+3 days (matrix-chain shape): \n+7 days (tiny CSR graph): \n+21 days (fresh capstone input): "
    }
  }
};
