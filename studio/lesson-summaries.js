// Concise "What to remember from today" takeaways shown in Check & Save for all 49 sessions.
window.LESSON_SUMMARIES = {
  "0/0": [
    "**Frame time ↔ FPS:** `FPS = 1000.0 / ms` — always use floating-point division (`1000.0`), because integer division (`1000 / 16`) silently truncates decimals.",
    "**Read compiler errors top-down:** the compiler often flags the line *after* a missing semicolon; fix the first error and recompile before chasing cascading messages."
  ],
  "0/1": [
    "**Boundary operators matter:** strict (`>`) excludes frames equal to the budget, while inclusive (`>=`) counts them — always test exact-boundary and empty-input cases.",
    "**Loops over `std::vector`:** initialize your accumulator before the loop, iterate cleanly across all elements, and verify behavior on empty inputs."
  ],
  "0/2": [
    "**Row-major indexing:** in a `rows × cols` matrix stored flat in memory, element `(row, col)` sits at `row * cols + col` — stride is always the matrix's **width** (number of columns).",
    "**Matrix-multiply access pattern:** advancing `k` steps by `+1` across a row of `A` (`row * K + k`) and jumps by `+N` down a column of `B` (`k * N + col`)."
  ],
  "0/3": [
    "**Pointers & lengths travel together:** a raw C/C++ pointer does not know how long its buffer is, so every function taking `T*` must also receive and respect `n`.",
    "**Sentinel values catch off-by-one bugs:** placing a known guard value right past the end of an output buffer immediately exposes out-of-bounds writes."
  ],
  "0/4": [
    "**1D global thread index:** `idx = blockIdx.x * blockDim.x + threadIdx.x` maps each launched worker to one array slot without a sequential loop.",
    "**Ceiling block count + bounds guard:** launch `(n + blockSize - 1) / blockSize` blocks to cover partial tail blocks, and guard every memory access with `if (idx < n)` so extra workers do nothing."
  ],
  "1/0": [
    "**2D CUDA mapping:** `x = blockIdx.x * blockDim.x + threadIdx.x` (column) and `y = blockIdx.y * blockDim.y + threadIdx.y` (row), flattened to `y * width + x`.",
    "**Guard both axes before touching memory:** edge blocks overhang non-multiple image sizes; checking `x < width && y < height` keeps inactive threads from corrupting memory."
  ],
  "1/1": [
    "**32-byte memory sectors:** a 32-lane warp fetches aligned 32-byte chunks (8 floats per sector); contiguous aligned reads touch 4 sectors, unaligned shifts add an extra boundary sector, and strided reads multiply traffic.",
    "**Separate useful vs. transferred bytes:** analyze one load instruction at a time and keep requested payload separate from total bytes fetched by the memory subsystem."
  ],
  "1/2": [
    "**Match the timer to the question:** `kernel_p50_ms` measures GPU execution only, `host_p50_ms` adds CPU prep/transfers/sync, and live FPS also includes animation and display.",
    "**Watch the tail, not just the median:** `p50` shows a typical frame while `p95` catches stutters; cutting kernel time in half only speeds up the whole frame by the fraction of time spent on the GPU."
  ],
  "1/3": [
    "**Parallel reduction turns `O(N)` depth into `O(log₂ N)`:** a binary tree still performs `N − 1` total additions, but executes them in `log₂ N` synchronized stages (padding non-powers-of-two with the identity `0`).",
    "**Floating-point addition isn't associative:** regrouping sums changes rounding on floats even when integers stay exact — check float results with tolerances, not bitwise equality."
  ],
  "1/4": [
    "**Test rectangles, not just squares:** square inputs hide swapped `width`/`height` and row-stride bugs (`y * width + x` vs. `x * height + y`) that immediately fail on non-square shapes like `2 × 3`.",
    "**Correctness before timing:** confirm every output cell against an independent reference before trusting any benchmark number."
  ],
  "2/0": [
    "**Dot products score similarity at scale:** stacking `M` query vectors (`M × K`) and `N` gallery vectors (`K × N`) turns `M × N` similarity comparisons into a single matrix multiplication (`C = AB`).",
    "**Normalize before comparing:** raw dot products favor higher-magnitude (brighter/heavier-ink) inputs; L2-normalizing each vector turns the dot product into cosine similarity."
  ],
  "2/1": [
    "**Algorithmic order beats kernel micro-tuning:** matrix multiplication is associative (`(AB)C = A(BC)`), but choosing a smaller intermediate matrix can cut scalar multiplications by orders of magnitude before you touch CUDA.",
    "**Matrix-chain DP:** build optimal split costs from shorter subchains up, scoring each split `k` as `cost(i..k) + cost(k+1..j) + p[i] × p[k+1] × p[j+1]`."
  ],
  "2/2": [
    "**Shared-memory tiling multiplies reuse by `T`:** loading two `T × T` tiles cooperatively into `__shared__` memory cuts global input loads per K-phase from `2T³` down to `2T²` while keeping `2T³` FLOPs identical.",
    "**Two barriers, zero early returns:** every thread in the block must pad out-of-bounds loads with `0.0f` and reach both `__syncthreads()` barriers (load→compute and compute→next-load), checking `row < m && col < n` only on the final store to `C`."
  ],
  "2/3": [
    "**Register tiling trades registers for reuse:** holding two output columns (`col0`, `col1 = col0 + 16`) per thread lets each `A` value feed two multiply-adds, while halving `gridX` to `ceil(N / 32)` and guarding both stores separately.",
    "**Roofline & occupancy:** more registers per thread can lower SM occupancy, so measure actual runtime; the Roofline ceiling is `min(compute_peak, bandwidth × arithmetic_intensity)`."
  ],
  "2/4": [
    "**cuBLAS & zero-copy transpose:** cuBLAS (NVIDIA's tuned GPU linear-algebra library) expects column-major matrices; reading row-major buffers as column-major transposes them for free, so computing `Cᵀ = Bᵀ Aᵀ` writes row-major `C` directly with no copy.",
    "**Apples-to-apples benchmarks:** always pair median GPU ms with exact `(M, N, K)`, precision policy (keep `TF32-allowed` separate from strict `FP32`), GFLOP/s (`2MNK / (s × 10⁹)`), and numerical verification (`rel_L2` + rectangular checks)."
  ],
  "3/0": [
    "**CSR packs only nonzeros:** Compressed Sparse Row stores `values`, `columns`, and `row_offsets` (length `rows + 1`, ending with total `nnz`); row `r` spans `row_offsets[r] .. row_offsets[r + 1] − 1`, and equal adjacent offsets mark an empty row.",
    "**Sparse scales with nonzeros, not `N²`:** undirected graph edges appear twice in a symmetric adjacency matrix (`2 × edges`), and multiplying by an all-ones vector gives every vertex's degree."
  ],
  "3/1": [
    "**Match thread mapping to row lengths:** one thread per row works well on short, uniform rows, while one 32-lane warp per row avoids severe warp divergence on long or skewed rows.",
    "**Separate matrix structure from batch width:** keep the graph's row-length distribution distinct from the number of right-hand-side vectors when explaining sparse timings."
  ],
  "3/2": [
    "**Exclusive scan turns flags into conflict-free addresses:** running an exclusive prefix sum on `0/1` keep flags gives every surviving item its exact output slot with zero atomic contention.",
    "**Scale across blocks in three stages:** scan within each block, scan the per-block totals, and add each block's offset back — always verifying empty, all-zero, and all-one edge cases."
  ],
  "3/3": [
    "**Never hammer one global atomic:** having every thread call `atomicAdd` on a single address serializes the GPU; reduce inside warps/blocks in registers or shared memory first so each block issues at most one global atomic.",
    "**Choose a safe accumulator type:** check the worst-case sum bound against integer overflow or float precision loss before optimizing speed."
  ],
  "3/4": [
    "**Model setup vs. reuse explicitly:** total time is `setup + R × per_call`; preprocessing only pays back when repeated calls `R` exceed the break-even crossover (and identical setup costs never flip the winner).",
    "**Tie claims to structure and scope:** report matrix source, row-length skew, RHS count, and row-by-row accuracy so another engineer knows exactly where your crossover holds."
  ],
  "4/0": [
    "**Count work before chasing FPS:** brute-force shading runs `width × height × total_segments` pixel–segment tests per frame; separating work counts from milliseconds reveals whether scaling overhead is geometric or fixed.",
    "**Use the right debug view:** `Beauty` verifies final shading, `IDs` catches hidden front-to-back ordering bugs, and `Work` exposes where per-pixel test counts concentrate."
  ],
  "4/1": [
    "**Clamp capsule projection to `[0, 1]`:** projecting onto the infinite line causes false hits past the endpoints; clamping `t` snaps the closest point onto the finite segment (including degenerate zero-length circles).",
    "**Keep overlap order-independent:** picking the covering segment with the highest original segment ID guarantees identical results regardless of the order candidates are visited."
  ],
  "4/2": [
    "**Conservative tile culling:** expanding each capsule's bounding box by its radius lets a block reject faraway segments once per tile in `__shared__` memory — false positives only add work, while false negatives clip silhouettes.",
    "**Preserve IDs and barrier participation:** store each surviving segment's original ID in the shared list, and keep overhanging edge threads participating in batch culling and `__syncthreads()` barriers."
  ],
  "4/lighting": [
    "**Every bounce needs its own ray–box test:** primary, shadow, and reflected rays travel from different origins in different directions, so a box skipped by a primary ray can still hold a reflection.",
    "**Reject against `closest`:** intersect the x, y, z slab intervals to get `[entry, exit]` and skip a bay only when `exit < 0` or `entry > closest` — and verify full `Beauty` agreement since `Work` only counts primary rays."
  ],
  "4/3": [
    "**Culling overhead can outweigh savings in dense scenes:** tile culling pays `tiles × segments` box tests upfront; when almost every segment overlaps every tile, you pay list-building overhead without cutting exact pixel tests.",
    "**Inspect the busiest tile, not just the mean:** a few crowded tiles can keep SMs busy long after empty background tiles finish, and tile size trades off fewer box tests against longer survivor lists."
  ],
  "4/creature": [
    "**Keep moving bounding boxes in sync:** grouping 5 consecutive worm links under one box skips 5 exact tests at once, as long as the preparation kernel refreshes every box whenever the colony moves.",
    "**Primary work counts aren't full frame time:** even huge drops in primary link tests only accelerate the fraction of the frame spent there — preparation, shadows, and reflections still remain."
  ],
  "4/4": [
    "**Report distributions, not single numbers:** nearest-rank `p95` (`ceil(0.95 × N)`-th sorted sample) exposes frame stutters hidden by `p50` or average FPS, and headless timings stay strictly separate from live display FPS.",
    "**Verify both colors and winner IDs:** pixel-exact RGB and winner-ID agreement under fixed camera, resolution, and frame time proves your speedup didn't change the render."
  ],
  "5/0": [
    "**Matrix-free stencils replace explicit matrices:** on a regular grid, each cell's 4 neighbors sit at `±1` and `±width` in flat memory, so you apply the operator directly without storing a sparse matrix.",
    "**Jacobi needs double buffering:** reading from `old` and writing to `new` keeps every cell using the same iteration's values so parallel updates never race."
  ],
  "5/1": [
    "**Shared-memory halos enable stencil reuse:** staging a tile plus its 1-cell border lets interior cells share neighbor loads on-chip, while fusing two sweeps needs a wider halo and careful edge-block guards.",
    "**Measure whether the halo pays off:** extra halo loads, indexing, and barriers can erase gains on small stencils or strong hardware L1 caches — verify with real timings."
  ],
  "5/2": [
    "**Benchmark time-to-target, not fixed sweeps:** different solvers make different progress per iteration, so compare wall time to cross the same residual threshold.",
    "**Residual is not true error:** a small residual `‖Ax − b‖` proves consistency with the discrete equations, not necessarily closeness to the exact solution — always track both when an exact reference exists."
  ],
  "5/3": [
    "**Discrete operators must match:** velocity projection removes divergence cleanly only when the discrete pressure gradient is the exact counterpart of the discrete divergence operator.",
    "**Verify the physical invariant:** check maximum and L2 divergence both before and after projection to prove the pressure solve actually enforced incompressibility."
  ],
  "5/4": [
    "**Verify solvers against exact analytic solutions:** the Taylor–Green vortex decays at a known exact rate, letting you measure true numerical error rather than guessing.",
    "**Grid refinement checks order of accuracy:** halving grid spacing should shrink error by `2ᵖ` (4× for second-order schemes); if the observed order drops, suspect a boundary or stencil bug."
  ],
  "6/0": [
    "**Position-based constraint projection:** each stitch corrects its length error along the segment direction, splitting the displacement between its two endpoints.",
    "**Inverse mass handles pins cleanly:** weighting each endpoint's move by `w = 1 / mass` (with `w = 0` for pinned vertices) makes anchored points immovable without special-case branches."
  ],
  "6/1": [
    "**Scattering across edges races on shared vertices:** updating two stitches that meet at the same vertex in parallel corrupts positions unless synchronized.",
    "**Two race-free parallel patterns:** **vertex gather** (each thread owns one vertex and reads its incident stitches, Jacobi-style) and **graph coloring** (independent non-adjacent edge batches updated per color)."
  ],
  "6/2": [
    "**Exploit regular topology:** on a structured knit grid, replacing an all-edges scan with an 8-slot per-vertex incident table turns `O(E)` work per vertex into `O(1)`.",
    "**Verify candidate counts before timing:** confirm the expected drop in per-vertex edge checks matches your model before attributing speedups to the lookup table."
  ],
  "6/3": [
    "**Keep performance edits separate from physics edits:** changing tear thresholds or strain definitions alters when stitches snap, which cascades into a completely different simulation.",
    "**Dimensionless strain:** measuring fractional stretch `(length − rest) / rest` makes tear criteria scale-independent, and any kernel optimization must preserve exact tear topology."
  ],
  "6/textile": [
    "**Anchor edits in surface `(u, v)` coordinates:** defining a tear in intrinsic fabric coordinates keeps it locked to the exact same yarns as the cloth bends and the camera orbits.",
    "**Separate interactive exploration from benchmarks:** use interactive orbiting to inspect visual fidelity, then lock camera and pose for reproducible fixed-shot timing and pixel-exact `V` checks."
  ],
  "6/4": [
    "**Match verification metrics to failure modes:** vertex-position error catches subtle drift, while stitch-topology checks catch a single missing or prematurely broken stitch that average error hides.",
    "**Test where defects actually show up:** design a load or tear scenario where dropping one constraint visibly changes the cloth instead of testing only slack rest states."
  ],
  "7/0": [
    "**Measure empirical ceilings on your own GPU:** use a streaming vector add (counting actual read + write bytes) for practical bandwidth and strict FP32 cuBLAS GEMM for practical compute peak.",
    "**Empirical ridge point = `compute_peak / bandwidth`:** kernels below that arithmetic intensity are bandwidth-bound; kernels above it are compute-bound — and logical bytes can differ from hardware DRAM traffic."
  ],
  "7/1": [
    "**Precision is part of the engineering spec:** TF32-allowed mode only grants cuBLAS permission to narrow FP32 inputs to 10 mantissa bits on Tensor Cores; the matrix shape and library decide which kernel runs.",
    "**Combine error metrics with task accuracy:** relative error blows up near zero (catastrophic cancellation), so pair absolute error, relative L2 error, and downstream label agreement."
  ],
  "7/2": [
    "**Block-scaled low-precision formats (like NVFP4):** packing values into 4 bits with a shared scale factor per small group slashes memory footprint, but you must account for both data bytes and scale-factor bytes.",
    "**Use two error references:** compare against both an unquantized FP32/FP64 reference and a dequantized-input reference to separate quantization loss from kernel math bugs."
  ],
  "7/3": [
    "**Double-buffered streams hide transfer latency:** alternating two pinned host buffers, two CUDA streams, and events lets chunk `i + 1` copy while the GPU computes chunk `i` under a fixed memory budget.",
    "**Guard the final partial chunk:** never launch or copy past the total input length when the last batch is smaller than the slot size."
  ],
  "7/4": [
    "**Filter hard requirements before ranking speed:** disqualify any precision or kernel path that fails your accuracy, memory, or reproducibility constraints first.",
    "**Read the Pareto frontier:** an option is dominated if another valid choice is both faster and more accurate; recommend the fastest non-dominated point that fits your device and error budget."
  ],
  "8/soundstage": [
    "**Ordered BVH traversal prunes more tree:** visiting the nearer child bounding box first tightens `closest` earlier, allowing the farther child box to be skipped outright.",
    "**Pair geometric counts with frame time:** verify exact nearest hits against an independent FP64 CPU oracle and report node/triangle test reductions alongside full-frame GPU medians."
  ],
  "8/0": [
    "**Start with a falsifiable contract:** state the exact workload, baseline, target metric, and correctness bar up front so your experiment can genuinely disprove your hypothesis.",
    "**Include a held-out input:** test typical, boundary, adversarial, and held-out inputs so you don't accidentally overfit an optimization to one benchmark shape."
  ],
  "8/1": [
    "**Prove your oracle actually catches bugs:** an independent reference check only earns trust after you deliberately plant a bug and watch the test fail right where expected.",
    "**Combine exact references with invariants:** small exact checks plus input-transformation checks catch edge-case defects that large averaged metrics miss."
  ],
  "8/2": [
    "**Predict a countable work metric first:** before measuring milliseconds, verify that your single targeted optimization actually moves the underlying counter (loads, tests, or blocks) as expected.",
    "**Never time instrumented code:** collect work counters and clean timing benchmarks in separate runs so counter overhead never pollutes your speedups."
  ],
  "8/3": [
    "**Compare matched pairs, not isolated runs:** interleave baseline and candidate back-to-back across multiple trials and report both median and min–max range to separate real wins from thermal or OS jitter.",
    "**Seek out where your optimization loses:** testing held-out and boundary cases reveals the honest operating envelope of your speedup."
  ],
  "8/4": [
    "**Lead with the decision and auditable evidence:** put your recommendation, exact reproduction command, timings, precision/accuracy checks, and hardware context up front.",
    "**Show the limits as clearly as the wins:** documenting where your approach slows down or falls within noise is what turns a demo into a credible engineering report."
  ]
};
