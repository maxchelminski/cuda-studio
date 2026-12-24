// Focused reading guides for all 49 sessions.
// Each entry tells you exactly where to jump (section heading / Ctrl+F term), what to read, and where to stop.
(() => {
  "use strict";
  const assigned = (index, focus, label, anchor) => ({index, focus, ...(label ? {label} : {}), ...(anchor ? {anchor} : {})});
  const reading = (url, label, focus) => ({url, label, focus});
  const plan = (first, followup) => ({before: [first], after: followup ? [followup] : []});
  const best = (anchor, label, focus) => reading("https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#" + anchor, label, focus);

  window.LESSON_READING = {
    "0/0": {before: [
      assigned(0, "Ctrl+F `An example of a user-defined function`. Read that short program from `main()` into `doPrint()` and back, then stop once you can predict the exact order of printed lines.", "LearnCpp 2.1 · Calling a function"),
      reading("https://www.learncpp.com/cpp-tutorial/function-return-values-value-returning-functions/", "LearnCpp 2.2 · Returning a value", "Ctrl+F `Return values` and read the `returnFive()` example (~2 paragraphs). Notice why `std::cout << returnFive() + 2` prints `7` while a bare `returnFive();` prints nothing, then stop.")
    ], after: [
      reading("https://learn.microsoft.com/en-us/cpp/ide/walkthrough-building-a-project-cpp?view=msvc-170#to-fix-compilation-errors", "Microsoft Learn · Compare two compiler messages", "Jumps directly to `To fix compilation errors`. Skim steps 1–3 only and compare how Microsoft’s example points to a missing semicolon against the error line you saved—no need to build their project.")
    ]},

    "0/1": {bridge: {
      title: "Trace three frame times",
      context: "In Session 1, `fps` took a single frame time. Here, a vector stores three frame times in order. Think of `std::vector<int>` as a resizable list of whole numbers from the C++ standard library, initialized by the values inside the braces.",
      code: "std::vector<int> frames = {12, 19, 16};\nfor (int ms : frames) {\n    if (ms > 16) {\n        std::cout << ms << ' ';\n    }\n}",
      walk: "Read `for (int ms : frames)` as “for each integer `ms` in `frames`.” On the first pass, `ms` is `12`. Because `12 > 16` is false, the loop skips the print statement and moves on. Whenever the condition is true, `std::cout << ms << ' '` prints `ms` followed by a space.",
      question: "Finish tracing the loop. What is `ms` on the second pass, and which numbers get printed? If you change `>` to `>=` (greater than or equal), which extra number appears?",
      answer: "On the second pass, `ms` is `19`, so the loop prints `19`. On the third pass, `ms` is `16`, which ties the budget and fails `>`. Switching to `>=` prints `19` and then `16`. In the lab, you’ll decide what running count to track across iterations.",
      support: reading("https://www.learncpp.com/cpp-tutorial/introduction-to-stdvector-and-list-constructors/", "LearnCpp 16.2 · How the list gets its values", "Ctrl+F `Initializing a std::vector with a list of values` and look at the 4-element `primes` example. Stop once you can spot its variable name, element type, and starting values.")
    }, before: [
      reading("https://www.learncpp.com/cpp-tutorial/introduction-to-if-statements/", "LearnCpp 4.10 · Decide whether a line runs", "Ctrl+F `A sample program using an if statement`. Trace the `if (x == 0)` check for inputs `0` and `5`, then stop before the `If-else` heading."),
      assigned(0, "Ctrl+F `for (int num : fibonacci)`. Read that short example and stop at the `Key insight` box—skip the rest of the page.", "LearnCpp 16.8 · Visit each value in a list")
    ], after: []},

    "0/2": {bridge: {
      title: "Choose a position in yesterday’s trace",
      context: "Yesterday’s loop walked through every value in order. Matrix multiplication needs to jump straight to a specific element using its zero-based index.",
      code: "std::vector<int> frames = {12, 19, 16};\nint pos = 1;\nint chosen = frames.at(pos);\n++pos;",
      walk: "The valid indices are `0`, `1`, and `2`. Line 3 reads index `1` and copies that value into `chosen`. Line 4 increments `pos` by `1`. For any valid index, `frames[pos]` and `frames.at(pos)` return the same value, except `.at()` also checks bounds and throws an error if you go out of range.",
      question: "After the last line runs, what are the values of `chosen` and `pos`? What would a new call to `frames.at(pos)` return?",
      answer: "`chosen` is still `19`, `pos` is now `2`, and calling `frames.at(pos)` now returns `16`. Moving the index changes which element you read next without altering the earlier copy."
    }, before: [
      assigned(0, "Ctrl+F `Accessing array elements using the subscript operator`. Look at the 5-prime sum example, predict `primes[2]`, and stop right after that example.", "LearnCpp 16.2 · Find a value by its position"),
      reading("https://www.learncpp.com/cpp-tutorial/for-statements/", "LearnCpp 8.10 · Follow a loop counter", "Ctrl+F `for (int i{ 1 }; i <= 10; ++i)`. Read the breakdown of initializer, condition, and end-expression, then stop before `Evaluation of for-statements`.")
    ], after: []},

    "0/3": {bridge: {
      title: "Follow one address",
      context: "Picture a variable named `light` as a labeled box holding the number `3`. A pointer is a variable that stores the memory address of that box.",
      code: "int light = 3;\nint* p = &light;\n*p = 8;",
      walk: "In `int* p`, the `*` means `p` holds the address of an `int`. In `&light`, the `&` operator grabs `light`’s address (different from `&` in a parameter list, where it declares a reference). On line 3, `*p` follows that address to `light`’s box and writes `8` inside.",
      question: "After all three lines run, what does printing `light` output, and what does `p` still point to?",
      answer: "`light` now holds `8`, and `p` still points to `light`. Writing through `*p` changed the number inside the box without changing the pointer’s address."
    }, before: [
      assigned(0, "Ctrl+F `*ptr = 6;`. Read just that short code block and its printed output to see how writing through `*ptr` changes `x`, then stop.", "LearnCpp 12.7 · Change a value through its address"),
      reading("https://learn.microsoft.com/en-us/cpp/standard-library/vector-class?view=msvc-170#data", "Microsoft Learn · Where a vector’s data begins", "This link jumps straight to `vector::data`. Look only at `c1_ptr = c1.data();` and `*c1_ptr = 20;` plus the 2-line output below it, then stop.")
    ], after: [
      reading("https://www.learncpp.com/cpp-tutorial/pointer-arithmetic-and-subscripting/", "LearnCpp 17.9 · Start partway through a buffer", "Ctrl+F `&arr[3]`. Read that one short example showing how `ptr[1]` shifts once `ptr` moves to `&arr[3]`, then stop.")
    ]},

    "0/4": {bridge: {
      title: "Follow a counter that starts over",
      context: "Read the outer loop as launching two blocks (`0` and `1`), and the inner loop as stepping through two local workers inside each block. The print statement outputs `block,local`.",
      code: "for (int block = 0; block < 2; ++block) {\n    for (int local = 0; local < 2; ++local) {\n        std::cout << block << ',' << local << '\\n';\n    }\n}",
      walk: "The first printed pair is `0,0`. The inner loop finishes all its iterations for block `0` before the outer loop advances to block `1`.",
      question: "Write down the next three printed pairs. Which line resets the local worker counter back to zero for each new block?",
      answer: "The next pairs are `0,1`, `1,0`, and `1,1`. Each time the outer loop enters the inner loop, `int local = 0` runs fresh. On a CPU these workers print in serial order, while on a GPU the hardware can run them concurrently in any order."
    }, before: [
      assigned(0, "Ctrl+F `Nested for-loops`. Read just the one example that prints `a012` through `e012` (showing how the inner loop resets each time the outer letter advances), then stop.", "LearnCpp 8.10 · Trace a loop inside another loop")
    ], after: [
      reading("https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/intro-to-cuda-cpp.html#triple-chevron-notation", "NVIDIA · Read another GPU launch", "Jumps directly to `Triple Chevron Notation` (Section 2.1.2.2.1). Read just the `vecAdd<<<1, 256>>>` launch line and the paragraph right below it explaining blocks vs. threads per block, then stop."),
      reading("https://www.learncpp.com/cpp-tutorial/arithmetic-operators/", "LearnCpp 6.2 · How many blocks does the array need?", "Ctrl+F `Integer and floating point division`. Read those two short paragraphs showing how C++ drops remainders on `int / int`, then stop.")
    ]},

    "1/0": plan(
      assigned(0, "Jumps directly to `Thread and Grid Index Intrinsics` (Section 2.1.2.3). Read the `vecAdd` indexing formula using `blockIdx.x`, `blockDim.x`, and `threadIdx.x`—notice which variable steps between neighboring threads (`threadIdx.x`) vs. across blocks (`blockIdx.x`). Stop at the end of Section 2.1.2.3.", undefined, "thread-and-grid-index-intrinsics"),
      assigned(2, "Optional book reference: Chapter 6, sections on GPU thread hierarchy (grids, blocks, warps). Skim the thread/block diagram and match it to the launch dimensions you test today.", "Fregly · Chapter 6, GPU thread organization")
    ),
    "1/1": plan(
      assigned(0, "This link jumps directly to `Coalesced Access to Global Memory`. Look at the aligned vs. misaligned 32-byte segment access diagrams right under that heading, then stop before the next major section (`Shared Memory`)."),
      assigned(1, "Optional book reference: opening section of Chapter 7 on global memory coalescing. Compare its coalesced vs. strided diagrams with your lab counts.", "Fregly · Chapter 7, global memory access")
    ),
    "1/2": plan(
      best("timing", "NVIDIA Best Practices · CPU and GPU timing", "This link jumps directly to `Timing`. Read the two short subsections `Using CPU Timers` and `Using CUDA GPU Timers`, noting why CPU timers need `cudaDeviceSynchronize()` while CUDA events sit directly on the stream. Stop before `Bandwidth`."),
      assigned(0, "Jumps directly to `cudaEventElapsedTime` in the Runtime API. Check the `ms` parameter description to confirm the unit (milliseconds) and the requirement that the stop event must have completed first, then stop.", undefined, "_CPPv420cudaEventElapsedTimePf11cudaEvent_t11cudaEvent_t")
    ),
    "1/3": plan(
      assigned(0, "Open the PDF to slides 4–7 (the tree-based reduction diagrams). Look at how pairs combine at each level to cut sequential rounds from `N` to `log2(N)`, then stop—you don’t need the later warp-unrolling slides yet."),
      assigned(1, "Jumps directly to `2.2. Operations and Accuracy`. Skim the short note on rounding and why floating-point addition is not associative, then stop before Section 2.3.", undefined, "operations-and-accuracy")
    ),
    "1/4": plan(
      assigned(0, "Jumps directly to `Compute Sanitizer Tools`. Read only the 1-paragraph bullet summaries for `memcheck`, `racecheck`, and `synccheck` so you know which tool catches out-of-bounds bugs, shared-memory races, and barrier errors. Stop there.", undefined, "compute-sanitizer-tools"),
      assigned(1, "Jumps directly to `Coalesced Transpose via Shared Memory`. Read just that short kernel (~20 lines) to see what goes into `__shared__` and where `__syncthreads()` sits, then stop.", undefined, "coalesced_transpose_via_shared_memory")
    ),

    "2/0": plan(
      assigned(0, "Read only the `Dataset Information` / `Additional Information` blurb (~2 short paragraphs) explaining how 32×32 bitmaps were downsampled into 8×8 grids of integers `0..16`. Stop there—no need to download anything, the dataset is already bundled.")
    ),
    "2/1": plan(
      reading("https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/3484e876d81aba07911a1109f5b5e81e_MIT6_006F11_lec21.pdf#page=2", "MIT 6.006 · Parenthesization, page 2", "Opens directly to page 2. Read only the 3-matrix example (`A·B·C`) comparing `(AB)C` vs. `A(BC)` scalar multiplication counts, then stop at the bottom of page 2.")
    ),
    "2/2": plan(
      assigned(0, "This link jumps directly to `Shared Memory in Matrix Multiplication (C = AB)`. Read the tiled `MatMulKernel` code and the 2-tile diagram right beside it—trace how many threads reuse a single loaded value of `A` before `__syncthreads()` swaps tiles. Stop at the end of that subsection."),
      assigned(2, "Optional book reference: Chapter 7 subsections on shared-memory tiling and bank conflicts. Use them to separate data-reuse wins from bank-conflict overhead.", "Fregly · Chapter 7, tile reuse")
    ),
    "2/3": plan(
      assigned(0, "Open the PDF and read only the Abstract (page 1) and Figure 2 (the first Roofline plot). Note arithmetic intensity (FLOPs/byte) on the X-axis and GFLOP/s on the Y-axis, then stop."),
      assigned(1, "Jumps directly to `2.9. Roofline Charts` in the Nsight Compute Profiling Guide. Read the short overview of how the Roofline chart plots a kernel against memory-bandwidth and compute ceilings, then stop.", undefined, "roofline-charts")
    ),
    "2/4": plan(
      assigned(0, "Jumps directly to `cublasGemmEx` in the cuBLAS docs. Skim just the `computeType` parameter table (comparing `CUBLAS_COMPUTE_32F` vs. `CUBLAS_COMPUTE_32F_FAST_TF32`), then stop.", undefined, "cublasgemmex")
    ),

    "3/0": plan(
      reading("https://docs.nvidia.com/cuda/cusparse/index.html#compressed-sparse-row-csr", "NVIDIA cuSPARSE · Compressed sparse row storage", "Jumps directly to the CSR section. Read the 3-array diagram (`csrRowOffsets`, `csrColInd`, `csrVal`) and verify how `offsets[r+1] - offsets[r]` gives the length of row `r` (including `0` for an empty row). Stop right after the example."),
      assigned(0, "Read only the 1-paragraph Abstract to see what the 34-node karate-club network represents—skip the rest of the paper.")
    ),
    "3/1": plan(
      assigned(1, "Open the PDF to Section 4.3 (`CSR kernel`, pages 15–17). Compare Figure 20 (`spmv_csr_scalar_kernel`, page 16 — 1 thread per row) with Figure 22 (`spmv_csr_vector_kernel`, page 17 — 1 warp of 32 threads per row) and the short paragraph right below Figure 22 on thread divergence vs. short rows, then stop."),
      assigned(0, "Check only the top metadata table on the SuiteSparse page (rows, columns, stored nonzeros, and `Symmetric: yes`) so you can compare stored triangles vs. full symmetric nonzeros.")
    ),
    "3/2": plan(
      assigned(0, "Scroll to `39.1 Introduction` to read the 2-paragraph definition of inclusive vs. exclusive scan, then jump to `39.3.1 Stream Compaction` and read just the 4-row compaction diagram. Stop there—skip the bank-conflict code for now.")
    ),
    "3/3": plan(
      assigned(1, "Open the PDF to slides 8–12 (`Reduction #1` and `Reduction #2`) to see how threads combine partial sums in shared memory before writing one result per block, then stop.")
    ),
    "3/4": plan(
      assigned(2, "Open the PDF to Section 5.2.1 (`Unstructured Matrices — Single Precision`, pages 24–26) and check Figure 31 (page 25) plus the `CSR (vector)` paragraph on page 26 comparing long-row matrices (≥50 nonzeros/row) against short-row ones (`Epidemiology` and `Webbase`, <4 nonzeros/row). Then read the 1-paragraph CSR recap in Section 6.1 (page 29) and stop.")
    ),

    "4/0": plan(
      assigned(1, "Open `32.1` (`broad-phase`) at the top of GPU Gems Chapter 32. Read only the first 3 paragraphs explaining broad-phase (cheap rejection) vs. narrow-phase (exact hit test), then stop.")
    ),
    "4/1": plan(
      assigned(1, "Jumps directly to `2.2. Operations and Accuracy`. Read the 2 paragraphs on rounding error—enough to see why a pixel sitting right on a capsule edge can flip if two formulas round differently.", undefined, "operations-and-accuracy")
    ),
    "4/2": plan(
      assigned(0, "Scroll to `32.2 Spatial Subdivision` in Chapter 32. Read just the opening 2 paragraphs on binning objects into grid cells/tiles and why a conservative (slightly loose) bound is safe while a too-tight bound drops real hits. Stop there.")
    ),
    "4/lighting": plan(
      assigned(0, "Jumps directly to `7.3 Bounding Volume Hierarchies`. Look at the opening BVH tree diagram (Figure 7.2) plus the 2 paragraphs beside it showing how missing a parent box skips its entire subtree. Stop before the build algorithm.", undefined, "sec:bvh"),
      assigned(1, "Skim only the opening 2 paragraphs on how microfacet roughness spreads reflections from mirror-sharp to blurry—skip the distribution equations.")
    ),
    "4/3": plan(
      assigned(0, "Scroll to `32.2 Spatial Subdivision` in Chapter 32 and skim the short note on spatial-grid limitations when many objects cluster into the exact same cell. Stop once you see why dense overlap defeats culling.")
    ),
    "4/creature": plan(
      assigned(0, "Jumps directly to Figure 7.2 inside `7.3 Bounding Volume Hierarchies`. Note the invariant: every parent bounding box must completely enclose all geometry inside its children. Stop there.", undefined, "fig:bvh-concept")
    ),
    "4/4": plan(
      assigned(0, "Jumps directly to `Timeline View` in the Nsight Systems User Guide. Skim the brief overview of how CPU API calls, H2D/D2H copies, and GPU kernels line up on one timeline.", undefined, "timeline-view")
    ),

    "5/0": plan(
      assigned(0, "Scroll to `38.3.5 Solution of Poisson Equations` in GPU Gems Chapter 38. Read just the Jacobi iteration formula (updating each cell from its 4 neighbors + source) and stop before Section 38.3.6.")
    ),
    "5/1": plan(
      assigned(1, "Jumps directly to `2.10. Memory Chart` in the Nsight Compute Profiling Guide to see which memory counters separate global DRAM reads from on-chip shared memory.", undefined, "memory-chart")
    ),
    "5/2": plan(
      assigned(0, "Open the PDF to Section 4 (`Method of Steepest Descent`, page 6). Read the 2-paragraph definition of residual `r = b - Ax` vs. true error `e = x - x*`, then stop—no need to read the proofs.")
    ),
    "5/3": plan(
      assigned(0, "Scroll to `38.3.8 Putting It All Together` (or `Projection` in Section 38.2.4) in GPU Gems Chapter 38. Read the 3-step projection summary: compute divergence, solve Poisson for pressure, subtract pressure gradient. Stop there.")
    ),
    "5/4": plan(
      assigned(1, "Scroll to the `The result` heading on the OpenAI post and read just the first paragraph to note the spatial dimension (3D) and external forcing term—contrasting it with our 2D unforced vortex.")
    ),

    "6/0": plan(
      assigned(0, "Open the PDF to page 3, `Figure 2` (Distance constraint projection) and the 1 paragraph right beside it showing how two vertices move toward/away from each other weighted by inverse mass. Stop there.")
    ),
    "6/1": plan(
      assigned(0, "In the same PDF, look at `Algorithm 1` on page 2 (`projectConstraints` loop) and notice how Gauss–Seidel updates particle positions in place—meaning two constraints sharing a vertex would race if run in parallel. Stop there."),
      assigned(1, "Jumps directly to `Racecheck Tool` in the Compute Sanitizer docs. Read the first paragraph noting that `racecheck` detects shared-memory hazards (not global-memory races). Stop there.", undefined, "racecheck-tool")
    ),
    "6/2": plan(
      assigned(1, "Optional callback: compare the 8-slot neighbor list per vertex with the CSR row-slice idea from Week 3.")
    ),
    "6/3": plan(
      assigned(0, "Revisit `Figure 2` (page 3) to see what stops happening once an edge’s active flag flips to `0`.")
    ),
    "6/textile": plan(
      assigned(0, "Read only the 1-paragraph Abstract on the Eurographics page to separate yarn-level visual shading from our interactive tearing state.")
    ),
    "6/4": plan(
      assigned(0, "Open Section 3.3 (`Solver`) of the Position Based Dynamics PDF and read the two short paragraphs on `stiffness` explaining why fewer solver iterations make cloth look artificially stretchier. Stop there.")
    ),

    "7/0": plan(
      assigned(1, "Open the Roofline PDF to Figure 2 (page 4) and its caption. Verify which ceiling bounds low-arithmetic-intensity kernels (memory bandwidth) vs. high-intensity kernels (peak compute), then stop."),
      assigned(2, "Jumps directly to `Roofline Analysis` in the Nsight Compute Profiling Guide. Read the short bullet list explaining how to read a kernel’s dot on the Roofline chart.", undefined, "roofline-analysis")
    ),
    "7/1": plan(
      assigned(1, "Jumps directly to `2.3. The Fused Multiply-Add` in NVIDIA’s Floating Point paper. Read that 1-page section explaining why `fma(a, b, c)` rounds once instead of twice, then stop.", undefined, "the-fused-multiply-add-fma"),
      assigned(2, "Optional book reference: Chapter 9, reduced-precision section (FP16 / BF16 / TF32 tradeoffs). Connect it to the smallest top-1 vs. runner-up margin in your digit dataset.", "Fregly · Chapter 9, reduced precision")
    ),
    "7/2": plan(
      reading("https://raw.githubusercontent.com/NVIDIA/cutlass/v4.2.1/examples/79_blackwell_geforce_gemm/79b_blackwell_geforce_nvfp4_nvfp4_gemm.cu", "NVIDIA CUTLASS 79b · Read the example source", "Read the top header comment, then find `using ElementA` and `using ElementAccumulator`. Note the FP4 input types, block scale-factor type, and FP32 accumulator, then stop—skip the template boilerplate.")
    ),
    "7/3": plan(
      assigned(1, "Jumps directly to `CUDA Trace` in the Nsight Systems User Guide. Skim the overview showing how `memcpy` and kernel rows overlap across streams.", undefined, "cuda-trace")
    ),
    "7/4": plan(
      assigned(1, "Jumps directly to `cublasGemmEx` in the cuBLAS docs and check the `computeType` flag names so your recommendation cites the exact API mode.", undefined, "cublasgemmex")
    ),

    "8/soundstage": plan(
      assigned(0, "Jumps directly to `BVHAggregate::Intersect` (Section 7.3.5) in PBRT 4ed. Read the short traversal loop where hitting a triangle shrinks `tMax` and lets later bounding boxes be pruned, then stop.", undefined, "BVHAggregate::Intersect"),
      assigned(1, "Jumps directly to `metallicFactor` and `roughnessFactor` in the glTF 2.0 spec so you know which material inputs stay locked during timing.", undefined, "_material_pbrmetallicroughness_metallicfactor")
    ),
    "8/0": plan(
      best("assess-parallelize-optimize-deploy", "NVIDIA Best Practices · Assess the workload", "Jumps directly to `Assess, Parallelize, Optimize, Deploy`. Read only the short `Assess` subsection (~2 paragraphs) and stop before `Parallelize`."),
      assigned(1, "Browse just one chapter folder in the companion GitHub repo to see how baseline and optimized kernels keep input parameters identical.")
    ),
    "8/1": plan(
      best("reference-comparison", "NVIDIA Best Practices · Reference comparison", "Jumps directly to `Reference Comparison`. Read that 1-paragraph rule on validating against a trusted CPU/FP64 baseline, then stop."),
      assigned(0, "Jumps directly to `Compute Sanitizer Tools` and pick the single sub-tool (`memcheck`, `racecheck`, `initcheck`, or `synccheck`) that best matches your capstone kernel.", undefined, "compute-sanitizer-tools")
    ),
    "8/2": plan(
      assigned(0, "Jumps directly to `Kernel Replay` (Section 2.2.3) in the Nsight Compute Profiling Guide. Read just that short paragraph explaining why profiled runs are slower than unprofiled benchmarks, then stop.", undefined, "kernel-replay"),
      assigned(1, "Jumps directly to `CLI Profiling` (`nsys profile`) in the Nsight Systems User Guide to confirm how a quick timeline capture checks whether your kernel dominates wall time.", undefined, "cli-profiling")
    ),
    "8/3": plan(
      best("effective-bandwidth-calculation", "NVIDIA Best Practices · Effective bandwidth", "Jumps directly to `Effective Bandwidth Calculation`. Read the 1-line formula `((Br + Bw) / 10^9) / time` and its example, then stop."),
      assigned(1, "Revisit the single Nsight Compute counter you chose on Day 3 and predict which direction it moves on your adversarial stress input.")
    ),
    "8/4": plan(
      assigned(0, "Look at one `README.md` in the companion repo to model how to write a one-command reproduction block for an outside reader.")
    )
  };
})();
