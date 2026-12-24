// Explanations and guided practice for fluids, fabric, Blackwell and the capstone.
(() => {
  "use strict";
  const section = (title, ...body) => ({title, body});
  const tableSection = (title, table, ...body) => ({title, body, table});
  const diagramSection = (title, diagram, ...body) => ({title, body, diagram});
  const step = (title, text, command, expected, comparison) => ({
    title, body:Array.isArray(text) ? text : [text], command, expected,
    ...(comparison ? {worked:{title:"Compare after your attempt", body:[comparison]}} : {})
  });
  const guide = (intro, sections, practice) => ({intro, sections, practice});
  const lab = ".\\build\\compute\\Release\\compute_lab.exe";
  const flow = "python -B labs/flow/flow.py";
  const knit = "python -B labs/knit/knit.py";
  const vortex = "python -B labs/flow/vortex_refinement.py";
  const pipeline = "python -B labs/pipeline/pipeline.py";
  const scales = "python -B labs/blackwell/probe_scales.py";

  window.LESSON_GUIDES_LATE = {
    "5/0": guide(
      "This week introduces Ink Tunnel (`labs/flow/flow.py`, shown below), a bundled 2D fluid simulator. When you drag the brush in Ink Tunnel, you push fluid into neighboring cells, leaving some cells with more flow leaving than entering. A pressure solver corrects those velocity imbalances before the fluid carries the colored dye forward. Today you will trace two Jacobi pressure sweeps by hand on a grid small enough to verify every number yourself.",
      [
        diagramSection("Find a cell’s four neighbors from its 1D index", {
          caption: "5-point stencil on a 5 × 5 row-major pressure grid",
          svg: "five-point-stencil"
        },
          "Store a 5-column grid in row-major order, numbering cells from 0 left to right, top to bottom. The center cell sits at index 12. Its west and east neighbors are 11 and 13 (−1 and +1), and moving one full row up or down lands on 7 and 17 (−5 and +5). That fixed offset pattern is called a 5-point stencil.",
          "With a general sparse matrix, you would have to store those neighbor column indices for every interior cell. On a regular grid, knowing the row width already tells each thread the exact four addresses to read."),
        section("Why Jacobi uses two separate buffers",
          "For the positive five-point Poisson equation, each interior cell satisfies: 4 × p_center − (p_north + p_south + p_east + p_west) = rhs, where `rhs` is the **right-hand side** (source term) injected at that cell. Solving for p_center gives (neighbors_sum + rhs) / 4. For example, if the four old neighbors sum to 2 and the source term rhs is 6, the updated pressure is (2 + 6) / 4 = 2.",
          "In a Jacobi sweep, every thread reads exclusively from the old pressure array and writes its result into a separate new pressure array. Only after all threads finish the sweep do the two buffers swap roles. Because threads never read freshly written neighbors mid-sweep, information from a source can travel at most one cell per sweep.")
      ], [
        {...step("Trace two sweeps on paper", "Trace two 5-point Jacobi sweeps on a `5 × 5` pressure grid before touching code:"), list: [
          "**Set up three `5 × 5` grids:** Initial pressure (all zeros), Sweep 1 (blank), and Sweep 2 (blank). Keep the outer border ring fixed at `0`, and set the source term `rhs = 4` at the center cell (row 2, col 2, index 12) and `0` everywhere else (`rhs` stays fixed across both sweeps).",
          "**Update all 9 interior cells:** For each sweep, compute `p_new = (p_north + p_south + p_east + p_west + rhs) / 4` reading strictly from the previous grid. Next to each grid, write five values in order: center, north, east, south, and west (you will verify these in Step 3)."
        ]},
        step("Run the installed pressure solver", "Here `poisson 65 49 20` solves a 65-column by 49-row grid for 20 Jacobi sweeps. Unlike your single-source paper grid, this test places two sources of opposite sign (a dipole). Open `labs/compute/other_labs.cuh`, trace `run_poisson` (line 99) into `make_dipole` (`labs/compute/inputs.hpp`, line 116), and note where the two sources sit and how the outer boundary ring is handled. The Python check in the next step matches your 5 × 5 paper grid directly.", lab+" poisson 65 49 20", "The header prints the dipole setup, and each solver variant reports its agreement against a CPU reference along with the remaining equation residual."),
        {title:"Check two pressure sweeps against your drawing", body:["This small Python script runs on the CPU and compares your update against precomputed expected grids, so you can catch indexing or sign mistakes without relying on the GPU solver."], actions:[
          step("Run the starter", "Run the script in Course PowerShell. Notice which test case already passes even though the starter writes 0.0 everywhere, and compare the reported center value against your sweep 1 drawing.", "python -B labs/flow/pressure_oracle.py", "Each test prints PASS or TRY. A TRY line shows the exact coordinate where your output differed, alongside the value your code produced and the expected value."),
          step("Finish one cell update", "Open `labs/flow/pressure_oracle.py` and locate the STUDENT line `new[i] = 0.0` inside `jacobi_sweep` (lines 6–15). The loop has already summed the four old neighbor pressures into `neighbors`. Combine `neighbors` with the cell's source value `rhs[i]` to solve the five-point equation for the new center pressure, then save.", ".\\Edit-CourseFile.ps1 .\\labs\\flow\\pressure_oracle.py"),
          step("Test a second sweep and a different source", "Rerun the oracle. It verifies every cell and prints the five values (center, north, east, south, west) for sweep 1 and sweep 2 of the center-source grid, plus a rectangular grid with a negative source that tests your sign and row stride. Record one observed value from each sweep.", "python -B labs/flow/pressure_oracle.py", "Every case should print PASS. Compare both five-value lists against your hand-drawn grids—if any cell disagrees, recheck its four neighbors in the preceding grid.", "For a center source of 4, sweep 1 produces [1, 0, 0, 0, 0] and sweep 2 produces [1, 0.25, 0.25, 0.25, 0.25]. On every sweep, the center reads only its four old neighbors."),
          step("Export and view the GPU dipole", "Run this snippet in Course PowerShell to save the 65 × 49 GPU pressure field as a PGM image and open a 4× zoomed view in Tk. Record the printed min/max pressure range and note which lobe is positive, which is negative, and where the zero contour sits. Close the image window to return to PowerShell.", "$picture = Join-Path 'build' ('pressure-' + [guid]::NewGuid() + '.pgm')\n"+lab+' poisson 65 49 20 $picture\n'+"python -c \"import sys, tkinter as tk; window=tk.Tk(); picture=tk.PhotoImage(file=sys.argv[1]).zoom(4,4); tk.Label(window,image=picture).pack(); window.mainloop()\" $picture", "The command prints the output image path and the pressure range. Bright and dark lobes show opposite-sign pressure regions.")
        ]},
        {...step("Connect pressure to moving ink", "Compare explicit sparse storage against a regular stencil, then inspect how Ink Tunnel wraps boundary cells:", flow), list: [
          "**Count CSR column IDs:** If you stored this 5-point stencil as a sparse matrix for a `256 × 256` grid (one row per interior cell, listing center + 4 neighbors = 5 column IDs/row), calculate the total column IDs across all interior rows and state whether your count includes outer boundary rows.",
          "**Inspect Ink Tunnel’s periodic boundary:** Launch Ink Tunnel below, drag through the dye, and press `D` to cycle fields. Open `labs/flow/flow.cu`, follow `right_hand_side` (line 63), `project` (line 100), and `advect_dye` (line 106), and trace where a cell on the left edge fetches its west neighbor compared to the fixed-zero outer ring in your paper grid."
        ]}
      ]),
    "5/1": guide(
      "Neighboring threads in a 2D pressure sweep read many of the same old pressure cells. A thread block can load a shared patch once into fast shared memory—but before writing any CUDA code, you need to count the extra border cells that patch has to fetch.",
      [
        tableSection("Map out the shared-memory tile and its halo", {
          caption: "6 × 6 shared-memory tile (4 × 4 interior + 1-cell halo)",
          className: "halo-table",
          rows: [
            [{text: "·", className: "cell-muted"}, {text: "H", className: "cell-halo"}, {text: "H", className: "cell-halo"}, {text: "H", className: "cell-halo"}, {text: "H", className: "cell-halo"}, {text: "·", className: "cell-muted"}],
            [{text: "H", className: "cell-halo"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "H", className: "cell-halo"}],
            [{text: "H", className: "cell-halo"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "H", className: "cell-halo"}],
            [{text: "H", className: "cell-halo"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "H", className: "cell-halo"}],
            [{text: "H", className: "cell-halo"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "I", className: "cell-ok"}, {text: "H", className: "cell-halo"}],
            [{text: "·", className: "cell-muted"}, {text: "H", className: "cell-halo"}, {text: "H", className: "cell-halo"}, {text: "H", className: "cell-halo"}, {text: "H", className: "cell-halo"}, {text: "·", className: "cell-muted"}]
          ],
          note: "`I` = 16 output cells · `H` = 16 halo pressures · `·` = 4 unused corner slots."
        },
          "A 4 × 4 thread block computes 16 output cells (I). Each of its four sides needs 4 neighboring pressures just outside the block, adding 16 halo cells (H). Storing those in a simple 2D shared array takes a 6 × 6 rectangle (36 slots): all 32 needed cells plus 4 unused corner slots.",
          "Loading that shared patch and calling `__syncthreads()` adds overhead. Count pressure reads separately from source (`rhs`) reads and output writes—and remember that counting memory requests in code doesn't tell you how many trips actually miss cache and hit DRAM."),
        section("What changes when you fuse two sweeps—and on partial blocks",
          "Suppose a single kernel tries to run two sweeps in shared memory. To update a cell on the left edge of the block during sweep 2, it needs the sweep-1 value one cell to its left—and computing that cell during sweep 1 required an old pressure two cells outside the block. That means a two-sweep fused kernel needs a 2-cell halo instead of a 1-cell halo.",
          "Also watch out for odd grid sizes that don't divide evenly by the block width. On a partial edge block, threads whose own outputs fall outside the grid still have to reach the `__syncthreads()` barrier (and may still help load halo cells) before exiting.")
      ], [
        {...step("Make a halo-cost table", "For square interior output tiles of width `T = 8, 16, 32` (counting only pressure values, not `rhs`, and assuming each output cell needs its old center plus four orthogonal neighbors), list three counts for each `T`:"), list: [
          "The number of output cells (`T²`).",
          "The number of distinct old-pressure cells those outputs need in total (interior + four 1-cell halo strips).",
          "The number of slots in the smallest rectangular shared-memory array that encloses them — and explain why counts 2 and 3 differ."
        ]},
        {...step("Find the actual loads", "Open `labs/compute/solutions.cuh` and inspect `poisson_shared` (lines 85–101) for a `16 × 16` output tile staged into an `18 × 18` shared array:", ".\\Edit-CourseFile.ps1 .\\labs\\compute\\solutions.cuh"), afterList: [
          "**Trace thread `(0, 0)` in block `(0, 0)`:** For the first two iterations of its cooperative loading loop (`j = 0` and `j = 256`), record the shared-memory slot `(sx, sy)` and global grid coordinate `(gx, gy)` it reads, and note whether each read fetches a real grid cell or substitutes `0`.",
          "**Mark the barrier:** Locate the `__syncthreads()` line that separates loading from computing outputs. (In Step 4 you will edit Ink Tunnel’s kernel, which wraps periodically instead of zero-padding.)"
        ]},
        step("Test incomplete blocks", "Run both odd-sized grids below with the same 20-sweep count. Neither width nor height is a multiple of 16, so both exercise partial edge blocks. Record the median runtime and CPU-comparison check for global Jacobi and shared-halo Jacobi on each size (note that each grid generates its own dipole source).", lab+" poisson 33 19 20\n"+lab+" poisson 257 129 20", "Both grids include partial blocks, and every solver variant must pass its CPU reference check."),
        {...step("Stage one pressure sweep in shared memory", "Open `labs/flow/student.cuh` (`student`, line 4) and `labs/flow/flow.cu` (`baseline` at line 74, `fused` at line 81) below. Rewrite `student` in `student.cuh` so each `16 × 16` thread block stages one pressure tile plus its 1-cell halo in shared memory:", ".\\Edit-CourseFile.ps1 .\\labs\\flow\\student.cuh\n.\\Edit-CourseFile.ps1 .\\labs\\flow\\flow.cu\n"+flow+" --check\n"+flow+" --bench --sweeps 7\n"+flow+" --bench --sweeps 8", "The check suite tests 0, 1, 2, 7, and 34 sweeps including partial tiles (the untouched starter already passes). Quote or sketch the global loads you replaced, show which outputs reuse each shared value, and log your GPU pressure timings. If your shared-memory version runs slower than baseline here, record it honestly—measuring a slowdown is still a valid engineering result."), afterList: [
          "**Keep partial-block threads alive through the barrier:** Keep `STUDENT_SPAN` at `1`, replace the early-returning `PIXEL` macro with `XY` (as in `fused`, line 81), and put `if (x < w && y < h)` only around the final output store so edge threads still load halo cells and reach `__syncthreads()`.",
          "**Load an `18 × 18` periodic patch:** Cooperatively load the `16 × 16` tile plus its 1-cell border into `__shared__` memory using `at(..., w, h)` to preserve Ink Tunnel’s periodic wrap-around, call `__syncthreads()`, and call `jacobi(...)` using the 5 shared entries plus `b[i]`.",
          "**Verify & benchmark 7 vs. 8 sweeps:** Save, run `--check`, then compare `student` vs. `baseline` `pressure_p50_ms` at 7 and 8 sweeps (check `labs/flow/solver.py` lines 74–88 to see how the supplied 2-sweep `fused` kernel handles odd sweep count 7)."
        ], hint: [
          "**1.1 (Replace `PIXEL` with `XY`):** `PIXEL` returns early when `x >= w || y >= h`, which deadlocks `__syncthreads()`. Start with `XY;` and `const int tile = 16, mid = 18;`, computing `lane = threadIdx.y * tile + threadIdx.x`, `left = blockIdx.x * tile`, `top = blockIdx.y * tile`.",
          "**1.2 (Cooperative `18 × 18` load):** Declare `__shared__ float sh[mid * mid];` and loop `for (int j = lane; j < mid * mid; j += tile * tile)` loading `sh[j] = p[at(left + j % mid - 1, top + j / mid - 1, w, h)];`, then call `__syncthreads();`.",
          "**1.3 (Guarded output compute):** Inside `if (x < w && y < h)`, compute `int k = (threadIdx.y + 1) * mid + (threadIdx.x + 1); int i = y * w + x;` and write `out[i] = jacobi(sh[k], sh[k - 1], sh[k + 1], sh[k - mid], sh[k + mid], b[i]);`."
        ], challenging: true}
      ]),
    "5/2": guide(
      "A solver can finish each sweep quickly and still leave a huge error in the pressure equation. Today you will judge each solver by how long it takes to actually reach a target accuracy.",
      [
        section("Residual vs. true error",
          "The residual measures how badly your current guess fails to satisfy the equation. For a simple scalar equation 4p = 6, plugging in the guess p = 1 gives a residual of 6 − 4(1) = 2, even though the true error from the exact answer p = 1.5 is only 0.5. Residual and true error are different quantities with different units.",
          "On a 2D grid, we compute b − Ap at every cell, take the Euclidean (L2) norm of that vector, and divide by the L2 norm of the nonzero source b. A relative residual `||b − Ap|| / ||b||` of 0.1 means the remaining equation mismatch is 10% as large as the source."),
        section("Bracketing a time-to-target threshold",
          "Suppose you want a relative residual at or below 0.10, and your initial samples give 0.12 at 16 sweeps and 0.08 at 32 sweeps. Those two runs bracket the crossing. Test sweep counts between 16 and 32 until you find the exact integer sweep count that passes and verify that the sweep count right before it still misses. Remember that the printed 32-sweep median already covers all 32 sweeps.")
      ], [
        step("Separate the two errors by hand", "Let A = [[2, −1], [−1, 2]], b = [1, 0], and take the guess p = [0.5, 0]. In column 1, compute Ap, find the residual vector r = b − Ap, and calculate its Euclidean length `||r||_2`. In column 2, solve Ax = b for the exact solution x, compute the error vector e = x − p, and calculate `||e||_2`. On a brand-new problem where you only know A, b, and your guess p, which of the two columns can you actually compute?"),
        step("Record a sweep history", "Run the loop below to sample 1, 4, 16, 64, and 256 sweeps on the 65 × 49 grid. For each sweep count, record the final relative residual and the median whole-solve time (in ms) for each variant. Then pick one target residual inside the range you observed.", "foreach ($n in 1,4,16,64,256) { "+lab+" poisson 65 49 $n }", "The line labeled `solver ||b-Ap||/||b||` is the relative residual. The separate CPU comparison line checks that the GPU variants match the CPU implementation after the same sweep count."),
        step("Find the first count that passes", ["Pick two sweep counts from Step 2 whose residuals fall on opposite sides of your chosen target. Keeping the 65 × 49 grid and source unchanged, substitute candidate sweep counts `$n` into the command below (binary search inside your bracket) until you find the smallest count at or below your target.",
            "Record the neighboring miss and pass rows along with each variant's solve time at the passing sweep count. State clearly that this is the first crossing within the interval you tested—claiming it is the global first crossing requires checking earlier counts too."], "$n = 32; "+lab+" poisson 65 49 $n"),
        step("Change the grid and label the boundary", ["Repeat one of your measured sweep counts (64 sweeps below) on a doubled 130 × 98 grid, and note what happens to both the relative residual and the solve time. Because the solver uses unit grid spacing, doubling the grid dimensions also changes the physical domain size and dipole spacing.",
            "Separately, run the two Ink Tunnel benchmarks below and look at the `baseline` rows. Record `rms_div_before` and `rms_div_after` for 7 and 8 sweeps on that periodic grid over the same 5 simulation frames."], lab+" poisson 130 98 64\n"+flow+" --bench --frames 5 --sweeps 7\n"+flow+" --bench --frames 5 --sweeps 8")
      ]),
    "5/3": guide(
      "When a fluid velocity field pushes more flow out of a cell than flows into it, the cell has nonzero divergence. Pressure projection fixes this by adjusting velocities on cell faces—and a single pressure difference across a shared face has to balance the flow budget on both sides at once.",
      [
        section("How one pressure difference fixes two adjacent cells",
          "Picture two cells sitting side by side with solid walls (velocity 0) on the far left and far right, and a flow of +1 moving rightward across the shared middle face. Defining divergence as (right-face outflow − left-face inflow), the left cell has divergence +1 and the right cell has divergence −1.",
          "Subtracting a pressure gradient of +1 on that shared face brings its velocity to 0 and zeroes out divergence in both cells. Notice that adding a constant like +5 to both cell pressures leaves their difference unchanged—pinning the mean pressure simply picks one unique solution out of infinitely many equivalent ones."),
        section("Checking divergence before and after projection",
          "Write D for the discrete divergence operator (cell values computed from face velocities) and G for the discrete gradient operator (face differences computed from cell pressures). Subtracting the pressure gradient from an intermediate velocity `u*` gives `D(u* − Gp) = Du* − DGp`. When your indexing and boundary conditions match across D and G, the pressure equation directly predicts the post-projection divergence.",
          "In a periodic domain like Ink Tunnel, fluid exiting the right edge wraps around into the left edge. Even a single off-by-one wrap bug breaks that identity on the seam while leaving interior cells looking fine.")
      ], [
        step("Label the shared face", "Sketch two cells side by side with face velocities 0 on the left wall, 2 on the shared middle face, and 0 on the right wall (positive means flow to the right). For each cell, compute (right face − left face) and label those two numbers as each cell's divergence before projection."),
        step("Solve for a pressure difference", "Name the two cell pressures `pL` and `pR`, with unit grid spacing. The projected velocity on the shared face is `2 − (pR − pL)`. Solve for the unique values of `pL` and `pR` that make the projected face velocity 0 while satisfying `pL + pR = 0`, and write down the corrected divergence in both cells. Now add 10 to both `pL` and `pR` and recompute the corrected shared-face velocity—what changed?"),
        step("Wrap eight cells into a ring", "Paste this block into Course PowerShell (the `@' ... '@` lines pipe the script directly into Python). Here `u[i]` is the velocity on the right face of cell `i`. Identify both faces used to compute `div[0]`, including the wrapped face Python indexes as `u[-1]`. Record both printed peak divergence values, then predict which one will change if you replace `range(80)` with `range(8)` and rerun to check.", [
          "@'", "u = [2.0] + [0.0] * 7", "n = len(u)", "div = [u[i] - u[i-1] for i in range(n)]", "p = [0.0] * n",
          "for sweep in range(80):", "    j = [(p[i-1] + p[(i+1) % n] - div[i]) / 2 for i in range(n)]",
          "    p = [(old + 2*new) / 3 for old, new in zip(p, j)]",
          "v = [u[i] - (p[(i+1) % n] - p[i]) for i in range(n)]",
          "print('Peak divergence before:', max(abs(x) for x in div))",
          "print('Peak divergence after: ', max(abs(v[i] - v[i-1]) for i in range(n)))", "'@ | python -B -"
        ].join("\n"), "The peak divergence before projection is 2.0, and after 80 sweeps it drops dramatically—record both values before trying 8 sweeps."),
        {...step("Watch the projected field", "Run the checks and open **Ink Tunnel** using the commands below, then measure divergence on a frozen velocity field:", flow+" --check\n"+flow), afterList: [
          "Drag through the dye to create flow, release the mouse, and press `Space` to pause.",
          "Wait for `FROZEN` in the status line, then record the `RMS divergence` pair (`left` = before projection, `right` = after projection).",
          "Press `]` once to add two pressure sweeps on that exact same frozen field and record the new pair, then press `D` to cycle the displayed field.",
          "Note the metric difference: the 8-cell script printed peak absolute divergence (`L∞`), whereas Ink Tunnel reports root-mean-square (`RMS`) divergence across the grid. Explain why the after-projection number moved as it did in each experiment."
        ]}
      ]),
    "5/4": guide(
      "For a smooth Taylor-Green vortex, we know the exact mathematical formula for how the velocity should decay over time. Today you will use that exact answer to test whether refining the grid genuinely makes the simulation more accurate at the same physical time.",
      [
        section("The Taylor-Green vortex and its exact decay",
          "On a periodic square of side 2π, define `u(x,y) = sin(x) cos(y)` and `v(x,y) = −cos(x) sin(y)`. At `(3π/2, 0)`, `u = (−1)(1) = −1` and `v = 0`, so the velocity arrow points straight left. Checking the derivatives shows `∂u/∂x + ∂v/∂y = 0` everywhere (zero divergence), and for both components the Laplacian `∂²/∂x² + ∂²/∂y²` equals −2 times the component itself. Under diffusion with viscosity `ν`, the exact amplitude decays by the factor `exp(−2νt)`.",
          "Keep amplitude and kinetic energy distinct: cutting velocity amplitude in half cuts kinetic energy (which scales as velocity squared) to one quarter. Always check which one your numbers represent."),
        section("Grid refinement and observed order of accuracy",
          "The script `labs/flow/vortex_refinement.py` evolves `u` under diffusion and compares it to the exact analytic field at `t = 1`. Doubling the grid width `N` halves the cell spacing `h`. To keep the stability parameter `α = νΔt / h²` fixed, halving `h` also cuts the time step `Δt` by a factor of 4.",
          "If halving `h` drops the RMS error from 0.004 to 0.001, the error ratio is 4 and the observed order of accuracy is `log₂(4) = 2` (second order). Compute that ratio using the actual errors from your own run.")
      ], [
        step("Predict the field at three points", ["Sketch the `[0, 2π] × [0, 2π]` square and mark the points `(0, 0)`, `(π/2, 0)`, and `(0, π/2)`. Plug each point into `u(x,y)` and `v(x,y)` at `t = 0` and draw the velocity arrow (or mark a zero vector).",
            "Use symmetry to sketch the rotation direction in each quadrant of the square. Write out the partial derivatives showing that the divergence is 0 and that the sum of second spatial derivatives equals `−2u` and `−2v`. Keep your sketch alongside your decay check."]),
        step("Predict the decay, then run the simulation", "With viscosity `ν = 0.1` and final time `t = 1`, calculate by hand what fraction of the initial velocity amplitude should remain (`exp(−2νt)`) and what fraction of the initial kinetic energy should remain. Write both numbers down before running the script—its first output line prints both analytic ratios. Open `labs/flow/vortex_refinement.py` and locate the four periodic neighbor lookups in `diffuse` (line 6) and the shortened final time step in `experiment` (line 21) that makes every grid stop at exactly `t = 1`.", vortex, "Check your hand calculations against the analytic ratios on the top line, then inspect the table showing each grid size and its RMS error against the exact solution."),
        step("Vary space and time separately", "Before running the command below, predict how the RMS error for `N = 32` will change when `α` drops from `0.2` (the default) to `0.1`. Then run it and compare the two `N = 32` rows across runs, followed by the `N = 32` and `N = 64` rows within a single run. Which comparison held the spatial grid spacing `h` fixed?", vortex+" --sizes 16 32 64 --alpha 0.1"),
        {...step("Read the research claim on its own terms", "Open `OpenAI · the forced Navier–Stokes construction and paper` using the link below, read the summary and abstract carefully, and write two side-by-side notebook entries:"), list: [
          "**For the paper:** Record the spatial dimension, forcing/boundary assumptions, and the mathematical result it claims.",
          "**For your Python script:** Record the dimension, exact PDE stepped forward, and the error you measured — then close with one concrete claim your table supports and one research question this 2D diffusion script cannot settle."
        ]}
      ]),
    "6/0": guide(
      "Model a swatch of cloth as vertices connected by distance constraints (stitches). Start with the simplest case: just two vertices connected by one stitch. When they drift too far apart, how far should each vertex move to restore the stitch's resting length?",
      [
        section("Splitting a length correction between two vertices",
          "Suppose a stitch has a resting length of 3, and its two endpoints are currently 5 units apart. We need to remove 2 units of stretch along the line connecting them. If both endpoints have equal mass, each one moves 1 unit inward toward the other. A compressed stitch works with the opposite sign and pushes the endpoints apart."),
        section("Weighting each move by inverse mass",
          "Inverse mass (`w = 1 / mass`) controls how freely a vertex can move. If two endpoints have inverse masses `3` and `1`, the first takes three quarters of the correction and the second takes one quarter. A pinned vertex behaves as infinitely heavy, so its inverse mass is `0` and it never moves.",
          "In a real cloth mesh, every vertex belongs to several stitches at once. The GPU solver gathers the proposed corrections from all attached stitches, averages them, and relaxes the vertex position. Your two-point example gives you an exact check for a single constraint.")
      ], [
        step("Work three versions of one stitch", "Place endpoint `a` at `x = 0` and endpoint `b` at `x = 3` (with `y = 0` for both), and set the resting length to `2`. Work out three cases using the inverse-mass pairs `(w_a, w_b) = (1, 1)`, `(0, 1)`, and `(1, 0.5)`, where `0` pins the vertex. For each case, sketch the two endpoint shifts and calculate the new `x` coordinates of `a` and `b`. The CPU check in Step 4 prints `a` and `b` in that exact order."),
        step("Try a pull near a support", ["Open the browser cloth swatch using the link below with Brush set to Pull. The pale dots along the top edge are pinned vertices. Drag a vertex just below one of the pins sideways, release it, and click Reset mesh.",
            "Now drag a vertex near the middle of the swatch by roughly the same distance. Which nearby stitches visibly stretch in each case? Save one observation for each pull, then come back here for the native GPU viewer in Step 3. (You will return to the browser swatch for the cutting brush on Day 4.)"]),
        {...step("Locate the state on the GPU path", "Launch the native cloth viewer below, then trace one horizontal and one diagonal stitch through the source code:", knit), afterList: [
          "In the viewer, press `D` to display fractional stretch, right-drag a free vertex to see how the mesh reacts, then close the viewer before running Step 4.",
          "Open `labs/knit/physics.py`, locate `Mesh.__init__` (line 21), and pick one horizontal edge and one diagonal edge — note their endpoint indices and how their resting lengths are computed.",
          "Open `labs/knit/cloth.cu`, find where `contribution` (line 30) uses that resting length and where `corrected` (line 43) writes the updated vertex position, and explain why a longer diagonal stitch and a shorter horizontal stitch can both read as unstretched."
        ]},
        {title:"Check one stitch before combining many", body:["This standalone CPU script tests your two-vertex constraint math directly against precomputed answers, including your equal-mass and pinned hand calculations."], actions:[
          step("See which inputs expose the starter", "Run the script in Course PowerShell. Look over the test cases—two pinned endpoints, coincident endpoints, a stitch already at rest, and a stretched stitch—and notice which ones pass even when the starter moves neither vertex.", "python -B labs/knit/edge_oracle.py", "Several degenerate or at-rest cases pass immediately, while an overstretched free stitch fails with a position mismatch."),
          step("Give the correction a size and a share", "Open `labs/knit/edge_oracle.py` and find `project_edge` (lines 6–22; `STUDENT` lines at lines 15–18). Replace the two STUDENT expressions, `stretch` and `share_a`. The starter already computes the unit vector from `a` to `b` and applies the shares to both endpoints. Use your three hand-worked cases to decide the signed length correction and the fraction assigned to endpoint `a`, making sure compressed stitches push outward and pinned endpoints stay fixed, then save.", ".\\Edit-CourseFile.ps1 .\\labs\\knit\\edge_oracle.py"),
          step("Compare positions with the hand calculation", "Rerun the check. On the stretched case, verify both updated endpoint coordinates and the final distance between them. Read the guard for coincident endpoints and note why picking a push-apart direction there would require extra information. Save all eight test results, and write a brief note explaining the endpoint motion for one compressed or diagonal case.", "python -B labs/knit/edge_oracle.py", "All eight tests should pass. Compare the program's `a` and `b` coordinates on your three hand-worked cases against your paper numbers and check their final spacing. (Notice that passing only the pinned-pair test wouldn't prove your formula works, since the untouched starter passed it too.)", "With rest length 2 and endpoints at 0 and 3: equal masses land at 0.5 and 2.5; pinning the left endpoint gives 0 and 2; inverse masses 1 and 0.5 give 2/3 and 8/3.")
        ]}
      ]),
    "6/1": guide(
      "If two GPU threads solve two different stitches at the same time, both can try to update the same shared vertex simultaneously. Today you will trace that write conflict on a three-vertex chain and compare two ways to eliminate the data race.",
      [
        tableSection("Why parallel edge updates collide", {
          caption: "Two edges sharing vertex 1 (rest length = 2 for both edges)",
          headers: ["", "Vertex 0", "Vertex 1 (shared)", "Vertex 2"],
          rows: [
            [{text: "old x", head: true}, "0", "3", "5"],
            [{text: "left-edge move", head: true}, "+0.5", {text: "−0.5", className: "cell-warn"}, {text: "·", className: "cell-muted"}],
            [{text: "right-edge move", head: true}, {text: "·", className: "cell-muted"}, "0", "0"]
          ],
          note: "If the left edge writes first, vertex 1 moves to `2.5`, so the right edge now sees `5 − 2.5 = 2.5` instead of `2`."
        },
          "Take three equal-mass vertices at `x = [0, 3, 5]`, joined by two edges of rest length `2`. Using the initial positions, the left edge wants to pull the middle vertex left by `0.5`, while the right edge is already at rest (`5 − 3 = 2`) and asks for no move. If the left edge updates memory first, the right edge suddenly sees `5 − 2.5 = 2.5` and pulls back. The order of writes changes the problem each thread sees."),
        section("Two race-free strategies: vertex gather vs. edge coloring",
          "In a Jacobi vertex gather, each thread owns one vertex, reads only from a frozen array of old positions, gathers corrections from every active edge attached to it, and writes its single new position to an output buffer. Buffers swap after the sweep.",
          "In edge coloring, edges of the same color share no endpoints, so all edges of one color can safely update vertex positions in place in parallel, running one color after another. Both approaches are race-free, yet they follow different trajectories—so compare both vertex positions and strain after the same number of sweeps.")
      ], [
        step("Trace one simultaneous and one sequential update", "Take three free, equal-mass vertices starting at `x = [0, 2, 4]`, with both edges having rest length `1`. First do a simultaneous (Jacobi-style) pass: compute both endpoint corrections for each edge from the original positions, and sum the two proposed moves on the middle vertex. Then restart from `[0, 2, 4]` and do a sequential pass: apply the left edge's correction immediately, then compute the right edge's correction using the updated middle position. Compare the middle vertex's final `x` value between the two traces."),
        step("Trace a center vertex in the baseline", "Open `labs/knit/cloth.cu` and locate `baseline` (line 54). Pick one free interior vertex and trace its thread: which array holds the neighbors' old positions, where is the vertex's new position written, and what happens if that thread owns a pinned vertex instead? Follow one attached edge through `contribution` (line 30) and `corrected` (line 43). Then launch the native viewer, pull a vertex right below a pin, close the viewer, and record one observation that confirms the pin branch is working.", ".\\Edit-CourseFile.ps1 .\\labs\\knit\\cloth.cu\n"+knit),
        step("Check and compare from the same starting state", ["Run the three commands below. `knit.py --check` verifies each kernel against a scalar CPU reference after six sweeps. `compare_patch.py --gpu --case intact` compares the baseline and gathered paths on a 3 × 3 mesh after one sweep—record `max_pin_drift` (the farthest any pinned vertex moved from its initial spot).",
            "The `--bench --frames 9` command runs five warm-up steps followed by nine timed steps per mode. From the `student` row, record `max_position_delta` (the largest final distance from `baseline` on any vertex) and `rms_strain` (the root-mean-square fractional stretch or compression across surviving edges)."], knit+" --check\npython -B labs/knit/compare_patch.py --gpu --case intact\n"+knit+" --bench --frames 9", "On the intact 3 × 3 patch, `max_pin_drift` must be `0`. In the benchmark output, record the final-step `max_position_delta` and `rms_strain` for each mode."),
        step("Find a conflict the coloring missed", ["Sketch a 3 × 3 grid of vertices numbered `0` through `8` row by row, including horizontal, vertical, and both diagonal edges inside each square. Now test this candidate coloring rule: color an edge **blue** if its smaller endpoint ID is even, and **orange** if its smaller endpoint ID is odd.",
            "Start with diagonal edge `0–4`. Find a second edge of the exact same color that shares vertex `0` or vertex `4`. Write down both endpoint pairs, the shared vertex, and which stored position two threads would race to modify at once. This single counterexample proves the coloring cannot safely run in parallel."])
      ]),
    "6/2": guide(
      "The baseline cloth kernel loops over every edge in the entire mesh just to find the few stitches attached to one vertex. Because a knit has a regular structure, each vertex only ever touches at most eight edges. Today you will switch the solver to that fixed incident-edge table while keeping the physics identical.",
      [
        tableSection("How each vertex reads its 8-slot incident table", {
          caption: "One vertex’s 8-slot incident edge table",
          headers: ["", "Slot 0", "Slot 1", "Slot 2", "Slots 3 … 7"],
          rows: [
            [{text: "edge ID", head: true}, "2", "3", "7", "−1"],
            [{text: "active?", head: true}, {text: "yes", className: "cell-ok"}, {text: "no", className: "cell-warn"}, {text: "yes", className: "cell-ok"}, {text: "·", className: "cell-muted"}],
            [{text: "action", head: true}, "use", "skip", "use", "skip"]
          ],
          note: "Both endpoints of edge 3 read the same `active[3]` flag."
        },
          "Each vertex has an 8-slot row listing the IDs of its attached edges, padded with `−1` for unused slots. Here, a corner vertex has edge IDs `2, 3, 7` followed by five `−1` entries. If edge `3` gets cut, both of its endpoints check `active[3]`, see that it is inactive, and skip it.",
          "Always test for the `−1` sentinel before indexing into `active[]` or the edge arrays, and iterate through slots `0..7` in ascending edge-ID order so floating-point additions stay grouped the same way as the baseline."),
        section("Count candidate checks before timing",
          "On a 3 × 3 mesh (9 vertices), 6 horizontal, 6 vertical, and 8 diagonal links give 20 undirected edges. Scanning all edges per vertex inspects `9 × 20 = 180` vertex-edge pairs per sweep (before pin early-outs), while an 8-slot table caps that at `9 × 8 = 72` checks—and on a large mesh the gap grows dramatically.",
          "Remember that candidate edge checks are only one piece of a full simulation step. Prediction, tearing, integration, and rendering each add their own cost, so benchmark the fixed simulation step separately from the viewer.")
      ], [
        step("Draw the shared edge IDs", ["Sketch the 3 × 3 mesh with vertices numbered `0` through `8` row by row, including horizontal, vertical, and both diagonal edges in each square. By hand, list the neighbor vertex IDs for vertex `0` (corner), vertex `1` (top edge), and vertex `4` (center).",
            "Then run the Python snippet below. Each printed line starts with a vertex ID, followed by `(edge_id, (u, v))` pairs for its incident edges. Find the diagonal edge connecting `0` and `4` in both rows and explain why both vertices store the exact same edge ID."], "@'\nimport sys\nsys.path.insert(0, 'labs/knit')\nfrom physics import Mesh\nmesh = Mesh(3, 3)\nfor vertex in (0, 1, 4):\n    print(vertex, [(edge, mesh.edges[edge][:2]) for edge in mesh.incident[vertex]])\n'@ | python -B -", "Match your three hand-drawn neighbor lists against the printed `(u, v)` pairs, and verify that the shared `0–4` diagonal carries the same edge ID in both lists.", "Vertices 0, 1, and 4 have 3, 5, and 8 neighbors respectively, and the shared diagonal appears under the same original edge ID in both rows."),
        {...step("Give one thread eight lookups", ["Open `labs/knit/student.cuh` and edit the `student` kernel (line 2) so the thread for vertex `i` looks up only its incident table (at most 8 slots, regardless of mesh size) instead of scanning every edge. Check for unused `−1` slots and inactive (cut) edges before indexing, using the shared edge ID from your drawing.",
            "Keep the pin handling, `contribution` call, accumulation order, and final `corrected` write unchanged. Save the file, launch the native viewer, and press `R` to recompile and switch to your `student` kernel."], ".\\Edit-CourseFile.ps1 .\\labs\\knit\\student.cuh\n"+knit, "Pressing `R` recompiles `student.cuh` and activates your student kernel in the live swatch."), hint: [
          "**1.1 (Loop 8 incident slots):** Replace `for (int k = 0; k < edgeCount; ++k)` with `for (int slot = 0; slot < 8; ++slot)`.",
          "**1.2 (Guard `-1` before indexing):** Look up `int k = incident[i * 8 + slot];` and test `if (k >= 0 && active[k])` *before* reading `edges[k]` (unused slots hold `-1`, while edge `0` is valid).",
          "**1.3 (Call `contribution`):** Pass `(i, edges[k], in, pinned, sum, degree)` to `contribution(...)` — the incident table already lists only edges attached to vertex `i`, so you don't need to re-check `e.a == i || e.b == i`."
        ], challenging: true},
        step("Check cuts and boundary vertices", "Close the viewer and run the three checks below. `knit.py --check` verifies your saved `student` kernel across boundary and cut cases. The two `compare_patch.py` runs compare the supplied `baseline` and `gathered` kernels on a displaced 3 × 3 mesh—once intact, and once with edge `4–8` cut. Check that `baseline` and `gathered` agree within each run, then compare `rms_strain` between `intact` and `cut` to see how removing one stitch changes the load.", knit+" --check\npython -B labs/knit/compare_patch.py --gpu --case intact\npython -B labs/knit/compare_patch.py --gpu --case cut", "Both `compare_patch.py` runs should report zero mismatched vertices and zero differing edge IDs, and `knit.py --check` should pass your `student` kernel."),
        step("Measure how the neighbor search scales", "Before running the two benchmarks below (`16 × 20` and `32 × 40` meshes), estimate how many candidate edge checks one sweep attempts under `baseline` versus your 8-slot `student` kernel on each size, stating whether your estimate counts pinned vertices and unused `−1` slots. Then run both benchmarks and record mesh dimensions, vertex count, edge count, `step_p50_ms`, and `max_position_delta` for `baseline` and `student`. Does the runtime drop as sharply as your candidate-check estimate? Use the full-step timing to explain any gap.", knit+" --bench --cols 16 --rows 20 --frames 9\n"+knit+" --bench --cols 32 --rows 40 --frames 9")
      ]),
    "6/3": guide(
      "A cloth swatch can deform smoothly because constraints moved its vertices—or rip abruptly because a stitch exceeded its breaking strain. Today you will separate those two events and test how changing the fracture threshold alters the simulation over time.",
      [
        section("Measuring stretch with dimensionless strain",
          "If a stitch with rest length `10` stretches to `12`, it gained `2` units—a fractional stretch (strain) of `2 / 10 = 0.20` (20%). A rest-length-`20` stitch that grows by the same `2` units has a strain of only `2 / 20 = 0.10` (10%). Because strain is dimensionless, one threshold works cleanly across both horizontal and longer diagonal stitches.",
          "Under a strict greater-than rule (`strain > threshold`), a stitch sitting right at equality stays intact. Compression shortens an edge (negative strain), so a tensile fracture test only triggers on overstretch—even though the strain color view may highlight both stretch and compression."),
        section("How one broken stitch changes every step after it",
          "Each native simulation step predicts new vertex positions, marks any overstretched edges as broken, and then runs constraint sweeps over only the surviving edges. Once a stitch breaks, its load transfers to neighboring stitches on the very next sweep—so two runs that cross the breaking threshold on different steps quickly diverge.",
          "Before blaming a difference on a CUDA kernel, always confirm both runs used the exact same initial state, time step, sweep count, and total step count.")
      ], [
        step("Decide which stitch breaks", "Compare two stitches: Stitch A has rest length `2` and stretches to `2.5`; Stitch B has rest length `4` and stretches to `4.5`. For each stitch, compute the length change, the fractional strain (`ΔL / L_rest`), and whether it breaks under a strict `> 20%` tensile threshold. Finally, predict what happens to a third stitch whose fractional stretch is exactly `0.20`."),
        {...step("Cut a paused patch", "Compare interactive cutting in the native GPU viewer against the browser Fabric brush:", knit), afterList: [
          "In the native viewer, press `Space` to pause and **left-drag** across the mesh once to cut stitches; note the `cuts` count.",
          "Press `Space` to resume and `D` to watch strain redistribute around the slit, inspect `Mesh.cut` (line 46) and `Mesh.strain` (line 59) in `labs/knit/physics.py`, then close the viewer.",
          "Open **Fabric brush (browser swatch)** using the link below, pause if moving, click **Cut center** once, then click **Compare both searches**.",
          "Record whether both edge-search methods find identical hit edges and how many candidates each search tests."
        ]},
        {...step("Exercise a controlled tear", "Predict the `2 × 2` tensile-tear fixture before running `--check` and tearing the live swatch:", ".\\Edit-CourseFile.ps1 .\\labs\\knit\\knit.py\n"+knit+" --check\n"+knit), afterList: [
          "In `labs/knit/knit.py`, find `checks()` (line 23) and read the `2 × 2` tensile-tear fixture (lines 83–105).",
          "Before running `--check`, predict the outcome for three edges: one exactly at the tear threshold, one compressed, and one overstretched.",
          "Run `--check` to verify your predictions, then launch the viewer, press `T` to enable tension tearing, right-drag a free vertex until stitches rip, release, and close the viewer."
        ]},
        step("Compare histories at matching steps", ["Each benchmark run starts from a fresh mesh and executes 5 warm-up steps before timing. The loop below tests `--frames` of `1`, `5`, and `9`—giving total step counts of `6`, `10`, and `14`—at both a `1%` (`0.01`) and `60%` (`0.60`) tear threshold. For the `baseline` row at each total step count, put the `0.01` and `0.60` results side by side and record `broken_edges` (cumulative breaks) and `rms_strain` (strain across still-intact edges).",
            "If `broken_edges` first diverges between two of your sampled frame counts, run the intermediate frame counts in that range to pinpoint the first diverging step. If they already differ at step 6, report “by step 6”; if they match across all samples, report the last step you checked."], "foreach ($strain in 0.01,0.60) { foreach ($frames in 1,5,9) { "+knit+" --bench --frames $frames --tear-strain $strain } }")
      ]),
    "6/textile": guide(
      "In Selvedge (a 3D ray-traced Night Shift fabric scene shown below), dragging the mouse tears the weave — and that tear should stay locked to the exact same stitch when you orbit the camera. Today you will trace a tear from screen pixels into fabric `(u, v)` coordinates, then accelerate the ray tracer by skipping strand groups that a ray can't possibly hit closer.",
      [
        section("Anchoring a tear in fabric (u, v) coordinates",
          "A mouse click starts as a 2D pixel coordinate in the current view. Shooting a camera ray through that pixel hits the curved fabric surface and recovers its material coordinates `(u, v)` along the weave. When you orbit the camera, a different screen pixel now sees that same `(u, v)` spot.",
          "Look for a printed calibration mark near your split. If the split remains right beside that mark from two different camera angles after you release the mouse, you have visual proof that the tear is stored on the fabric surface rather than stuck in screen space."),
        section("Separating interactive tests from fixed-shot benchmarks",
          "The starter `studentVisit` function returns `true` for every group of curved strands, forcing every ray to test every strand in detail. If a ray misses a group's bounding box—or only enters it farther away than the closest hit already found—skipping that group is completely safe. Test your edit with a visible tear on screen to verify the same stitch stays exposed.",
          "Interactive mouse pulls verify tear persistence across camera orbits, while the fixed command-line strain (`0.53`) guarantees repeatable benchmark timings. Keep both records separate and be clear about which evidence supports each claim.")
      ], [
        {...step("Follow one tear through an orbit", "Launch Selvedge at strain `0.15` below and capture two camera angles of the same hand-pulled split:", "python -B labs/nightshift/nightshift.py --scene textile --width 640 --height 360 --time 2 --features 7 --samples 4 --control 0.15"), afterList: [
          "Press `Space` to pause, left-drag a stitch gently and release, then pull farther until it splits.",
          "In `Beauty` mode, click **Save current pass**, choose a filename, and note a nearby printed calibration mark.",
          "Right-drag to orbit to a new angle, save a second image under a new filename, and confirm the split stayed beside that same calibration mark.",
          "Close the viewer before benchmarking."
        ]},
        step("Time a reproducible starting shot", "Run the fixed strain-`0.53` benchmark below using the untouched `student` kernel. Record the `reference` and `student` GPU median times along with the exact shot parameters. Label your two saved screenshots as your interactive tear test and these numbers as your fixed-shot baseline."),
        {...step("Reject unreachable groups", "Open `labs/nightshift/textile.cuh` (`studentVisit`, line 88) below and wire conservative group rejection:", ".\\Edit-CourseFile.ps1 .\\labs\\nightshift\\textile.cuh"), afterList: [
          "**Edit `studentVisit` (line 88):** Replace `return true;` using the supplied `reaches(box, ray, closest)` helper (defined right above at line 81) so a strand group is skipped whenever its box cannot yield a hit closer than `closest`, then save.",
          "**Reload & inspect on a visible tear:** Relaunch Selvedge with Step 1’s command, pull a visible split, press `R` to reload your compiled kernel, compare `Work` in modes `1` and `3`, orbit the camera, press `V` to verify `0` visual differences, and close the viewer before benchmarking."
        ]},
        step("Check interaction and pixels, then measure", "Run the verification and benchmark commands below. The `PASS textile pick` line checks stretch, tear persistence, orbiting, reloading, and reset, while the CSV benchmark times the separate fixed shot at strain `0.53`. Import the full `Notebook CSV` path ending in `textile-after.csv`. Compare the `student` row's `gpu_p50_ms` before and after your edit at those fixed settings, and pair that with your two orbited screenshots to show the tear stayed attached to the weave."),
        step("Explain what was torn", "Place your two screenshots of the split side by side and point out the same torn stitch relative to its nearby calibration mark. Then contrast what the Week 6 knit solver stores when an edge breaks versus what Selvedge stores after a mouse tear. Include one fixed-shot before/after GPU timing pair and the pixel check for that shot, and state clearly which observation proves the split moved with the fabric during the camera orbit.")
      ]),
    "6/4": guide(
      "Two cloth simulations can look nearly identical on screen even when one quietly skipped a stitch. Today you will design a targeted comparison that exposes a missing constraint and proves whether your faster 8-slot gather preserves the material.",
      [
        section("Pick the right metric for each kind of bug",
          "Compare vertex positions one by one. If a single vertex out of four shifts by `0.02` units relative to the reference, the RMS position difference across all four is `0.01`. If that shifted vertex happens to be a pin, `max_pin_drift` is `0.02`. Each metric catches a different failure mode.",
          "Check the active flag for every edge ID individually, too. Two runs can both report 3 broken edges while disagreeing on *which* 3 stitches broke—and always look for the earliest step where they diverge, not just the final frame."),
        section("Design a test where a missing stitch actually matters",
          "If a stitch is already at its rest length, dropping it produces zero error—the bug stays completely invisible. To expose an omitted diagonal stitch, stretch a tiny patch directly along that diagonal, advance the reference and candidate by one step from identical starting positions, and compare the two endpoints. A targeted fixture like that catches bugs that a long, gently hanging benchmark misses.")
      ], [
        step("Time two materials under matched conditions", "Benchmark both the default intact material and a low tear threshold (`--tear-strain 0.01`) over 9 timed frames. Within each material, compare solver modes at the exact same resolution, step count, and sweep count. Keep interactive viewer frame times completely separate from the benchmark's whole-step GPU timings.", knit+" --bench --frames 9\n"+knit+" --bench --frames 9 --tear-strain 0.01"),
        step("Calculate three comparison metrics", ["Suppose a reference and candidate mesh each have 3 vertices. One free vertex differs by `(0, 0.03, 0)`, while the other two vertices—including the pinned vertex—match exactly. Compute the RMS position difference (square each vertex's Euclidean distance, average over all 3 vertices, then take the square root) and the maximum pin drift.",
            "Separately, compare the active-edge flag arrays `[1, 0, 1]` and `[1, 1, 0]` slot by slot: how many original edge IDs disagree? Write down all three hand-calculated answers before opening `labs/knit/compare_patch.py` and running the 3 × 3 GPU fixture (which uses its own mesh data)."], ".\\Edit-CourseFile.ps1 .\\labs\\knit\\compare_patch.py\npython -B labs/knit/compare_patch.py --gpu --case intact", "The fixture outputs `rms_position_delta`, `max_pin_drift`, and `differing edge IDs`. Match each printed metric to the corresponding hand calculation.", "For the 3-vertex example, the RMS distance is `0.03 / √3` and `max_pin_drift` is `0`. Two edge-ID slots disagree even though both arrays have exactly one `0`."),
        step("Show that the comparison fails when it should", "Run the loop below to test the checker itself across three fixtures: `omit` intentionally drops one edge lookup at vertex 4, `swap` places one cut on different edges in the two meshes, and `intact` runs matching meshes from a fresh state. On `omit` and `swap`, `PASS expected comparison` confirms that the checker caught the planted bug—record the exact vertex and edge IDs it flags. On `intact`, `PASS` confirms both kernels agree.", "foreach ($case in 'omit','swap','intact') { python -B labs/knit/compare_patch.py --gpu --case $case }", "Record the `vertices above 1e-6` and `differing edge IDs` lines from all three runs. `omit` and `swap` pass when the checker catches the planted error; `intact` passes when both meshes match."),
        step("Explain the optimization to a graphics programmer", "Write two short paragraphs—one for the cloth solver and one for the Selvedge/worm ray tracer. In each paragraph, name the specific unit of work your edit eliminated, explain how you verified output correctness, and point to a measured input where the speedup shrank or vanished (including the exact input settings and timing boundary). If you didn't hit a slowdown in your runs, describe a workload where you would expect one and label it clearly as a prediction.")
      ]),
    "7/0": guide(
      "A GPU can only execute arithmetic as fast as memory can feed it data. Today you will measure both your NVIDIA GPU's practical memory bandwidth and its FP32 compute rate, then combine them into a Roofline model to see which bottleneck limits each kernel.",
      [
        section("Counting useful bytes in vector addition",
          "In FP32 vector addition `C[i] = A[i] + B[i]`, each thread reads two 4-byte floats and writes one 4-byte float: 12 useful bytes moved for just 1 floating-point add. On a hypothetical 300 GB/s card, memory bandwidth alone caps this kernel at `300 / 12 = 25` billion adds per second (25 GFLOP/s).",
          "Caches can sometimes serve repeated reads without going all the way to DRAM. Always label this count as *useful algorithm bytes*—actual hardware DRAM traffic is a separate quantity that requires profiler counters."),
        section("Arithmetic intensity and the roofline ridge point",
          "Arithmetic intensity is the ratio of useful FLOPs to useful bytes moved across your chosen memory boundary. Multiply intensity by bandwidth to get the bandwidth-limited ceiling; the lower of that number and your GPU's compute ceiling is the Roofline cap. Dividing the compute ceiling (GFLOP/s) by memory bandwidth (GB/s) gives the **ridge point**—the intensity where a kernel switches from memory-bound to compute-bound.")
      ], [
        step("Identify the device and available memory", "Run both commands in Course PowerShell and record your GPU model, compute capability, driver version, free VRAM, and `nvcc` version. Notice how compute capability maps to the `nvcc` architecture flag (for example, `12.0` → `sm_120`, `8.9` → `sm_89`). Keep this Course PowerShell window open—the next steps reuse the PowerShell variables you define here.", "nvidia-smi --query-gpu=name,compute_cap,driver_version,memory.free --format=csv\nnvcc --version"),
        {title:"Measure your parallel vector add",body:["First rerun the five small correctness tests and double-check `add_student` in `labs/launch/first_kernel.cu` (line 14) to be sure each thread computes its own bounds-checked index (not a single-thread loop—both pass the small tests, so verify before scaling up)."],actions:[
          {title:"Check and open the copy",body:["Run the five small correctness tests, copy `first_kernel.cu` into a scratch folder under `build/`, and open the scratch copy in your editor."],command:"python -B labs/launch/check_now.py\n$benchDir = New-Item -ItemType Directory -Path (Join-Path 'build' ('bandwidth-' + [guid]::NewGuid()))\n$source = Join-Path $benchDir.FullName 'bandwidth.cu'\nCopy-Item -LiteralPath 'labs/launch/first_kernel.cu' -Destination $source\n.\\Edit-CourseFile.ps1 $source"},
          {title:"Increase the working set",body:["In your scratch copy's `main` (lines 34–67; `add_student` launch at line 51), set the input sizes list to `{1 << 24}` (192 MiB total across A, B, and C) if you have plenty of free VRAM, or `{1 << 22}` (48 MiB) otherwise. Start the variant loop at `1` so only the parallel kernel runs.",
            "Add one untimed warm-up launch, then bracket a batch of 20 launches with CUDA events and synchronize before reading elapsed time. Print the average milliseconds per launch and useful GB/s while keeping the original copy-back and correctness check intact.",
            "You can expand the supplied timing block below to check your setup or drop it in directly (replace only the single `else` line that launches `add_student`), then save. Record your chosen `n` and note whether cache residency could affect back-to-back launches."],worked:{title:"Compare or use the supplied timing block",language:"CUDA C++ · replacement for the parallel else branch",code:[
            "else {",
            "    const int trials = 20;",
            "    cudaEvent_t begin, end;",
            '    require(cudaEventCreate(&begin), "create begin");',
            '    require(cudaEventCreate(&end), "create end");',
            "    add_student<<<(n + 255) / 256, 256>>>(da, db, dc, n);",
            '    require(cudaEventRecord(begin), "record begin");',
            "    for (int trial = 0; trial < trials; ++trial)",
            "        add_student<<<(n + 255) / 256, 256>>>(da, db, dc, n);",
            '    require(cudaEventRecord(end), "record end");',
            '    require(cudaEventSynchronize(end), "finish batch");',
            "    float ms = 0;",
            '    require(cudaEventElapsedTime(&ms, begin, end), "read time");',
            '    std::printf("Parallel add: %.5f ms/launch, %.3f useful GB/s\\n",',
            "                ms / trials, 12.0 * n * trials / (ms * 1e6));",
            '    require(cudaEventDestroy(begin), "destroy begin");',
            '    require(cudaEventDestroy(end), "destroy end");',
            "}"
          ].join("\n")}},
          {title:"Compile and verify",body:["Compile your scratch copy and run it to measure parallel vector-add bandwidth (replace `sm_120` with your GPU’s `sm_XY` flag from Step 1 if your compute capability is not `12.0`)."],command:"$program = Join-Path $benchDir.FullName 'bandwidth.exe'\nnvcc -std=c++17 -O2 -arch=sm_120 $source -o $program\nif ($LASTEXITCODE -eq 0) { & $program }",expected:"Record your average ms/launch and useful GB/s only after the element-by-element verification passes. (The final PASS line still mentions the serial variant from the starter template, even though only parallel variant 1 ran.)"}
        ]},
        step("Measure an FP32 compute reference", "Run the `1024 × 1024` matrix multiply and locate the `cuBLAS FP32` row. Counting 2 FLOPs per multiply-add (`2 × 1024³` total FLOPs), divide by the median runtime in seconds and then by `1e9` to verify the printed GFLOP/s yourself. Finally, divide that FP32 GFLOP/s ceiling by your vector-add useful GB/s to find your measured ridge point in FLOPs per useful byte.", lab+" gemm 1024 1024 1024"),
        {...step("Place the kernels on the right axes", "Run the two reference workloads below and assemble a Roofline comparison table:", lab+" poisson 257 193 1\n"+lab+" reduce 115008"), afterList: [
          "**Add rows for `tile16` GEMM and 1-sweep global Jacobi:** For each, state your assumed FP32 operation count and useful input/output bytes (for Jacobi, account for interior cell updates separately from boundary stores).",
          "**Classify each FP32 kernel:** Compute arithmetic intensity (`FLOPs/byte`), predicted Roofline ceiling (`GFLOP/s`), and actual measured `GFLOP/s`, then state whether memory bandwidth or FP32 compute limits it.",
          "**Add a separate integer row (`reduce 115008`):** Report input `GB/s` and integer additions per input byte (keeping useful algorithm bytes labeled separately from hardware DRAM counters)."
        ]}
      ]),
    "7/1": guide(
      "In handwritten-digit retrieval, what matters most is which gallery image wins the nearest-neighbor vote. A tiny numerical rounding error can flip a close tie, while a much larger error may leave a clear winner untouched. Today you will measure both raw numerical error and actual classification changes.",
      [
        section("What rounding inputs to TF32 actually loses",
          "Near `1.0`, a floating-point format with 10 mantissa (fraction) bits—like TF32—steps in increments of `2⁻¹⁰`. Any input three quarters of the way between `1` and `1 + 2⁻¹⁰` rounds up before the multiply even begins. Even if the hardware accumulates products in full FP32, it cannot recover precision that was already thrown away in the inputs.",
          "In this lab, cuBLAS exposes two policies: `FP32` and `TF32 allowed`. The second permits faster reduced-precision multiplies, though you should check profiler counters or kernel names before claiming a specific hardware instruction was actually selected."),
        tableSection("When a small score error can (and can’t) flip the winner", {
          caption: "Worst-case score shift when tolerance = ±0.001",
          headers: ["Candidate", "True score", "Worst-case shift", "Shifted score"],
          rows: [
            [{text: "Winner", head: true}, "0.900", "− 0.001", "0.899"],
            [{text: "Runner-up", head: true}, "0.897", "+ 0.001", "0.898"],
            [{text: "Smallest remaining lead", head: true, className: "rdiv"}, {text: "", className: "rdiv"}, {text: "", className: "rdiv"}, {text: "0.001", className: "rdiv cell-ok"}]
          ]
        },
          "Suppose a query's top two similarity scores are `0.900` and `0.897`—a margin (gap) of `0.003`. If every score shifts by at most `±0.001`, even the worst-case opposite shift shrinks the margin to `0.001`, so the winner cannot change. If the error bound is larger than half the gap, a flip becomes possible.",
          "Near zero, always specify an absolute error bound rather than dividing by a tiny reference value. Also track gallery image IDs separately from predicted digit labels—two different gallery images can still show the same digit.")
      ], [
        step("Read the two precision rows for each workload", "Run both workloads below and inspect the `cuBLAS FP32` and `cuBLAS TF32 allowed` rows. Record the median runtime (ms), `rel_L2`, and `max_abs` error for each. Notice that in `digits 1797`, matching overall accuracy (say `343/360`) doesn't prove two policies agreed on every individual query—you will inspect per-query winners in Step 3. Open `labs/compute/gemm.cuh` and check the `cublasGemmEx` compute type passed for each policy (lines 52 and 115).", lab+" digits 1797\n"+lab+" gemm 1024 1024 1024"),
        step("Check a dot product that subtracts nearly equal inputs", "Consider the row `A = [1, 1 + 2⁻¹²]` and column `B = [−1, 1]ᵀ`. Compute `A · B` exactly, then recompute it after rounding both entries of `A` to the nearest 10-fraction-bit grid point near `1`. Predict which entry changes before running the Python snippet below, then record the absolute difference. (This CPU check isolates 10-bit input rounding independently of which kernel cuBLAS chooses on the GPU.)", 'python -c "x=1+2**-12; q=round(x*1024)/1024; print(x-1, q-1)"'),
        {title:"Compare the winning image for each query",body:["Make a scratch copy of `labs/compute` so your main `compute_lab.exe` output stays clean. Your extra logging runs after GPU timing finishes. Remember: an **image ID** identifies a specific handwritten sample, while its **label** is the digit class (`0–9`), so two different image IDs can share the same digit label. Keep the same Course PowerShell window open through all three actions below."],actions:[
          {title:"Create and open a separate project copy",body:["Copy `labs/compute` into a scratch folder under `build/` and open the copied `gemm.cuh` in your editor."],command:"$precisionDir = New-Item -ItemType Directory -Path (Join-Path 'build' ('precision-' + [guid]::NewGuid()))\nCopy-Item -LiteralPath labs/compute -Destination $precisionDir.FullName -Recurse\n.\\Edit-CourseFile.ps1 (Join-Path $precisionDir.FullName 'compute/gemm.cuh')"},
          {title:"Print the winning class and score gap",body:["In your scratch copy of `gemm.cuh`, locate the loop over query rows and find the line that computes `nearest` (line 105). Right after it, print one line per query containing the method name, row index, winning image ID, digit label, and score gap (largest score in the row minus second-largest score, including ties).",
            "Match this exact parser format: `METHOD query=ROW image=ID label=DIGIT gap=GAP` (replacing the uppercase tokens with the row's values). You can expand and use the C++ block below directly, then save before rebuilding."],worked:{title:"Show the readout in the log format",language:"C++",code:[
            "float best[2] = {};",
            "std::partial_sort_copy(first, first + n, best, best + 2,",
            "                       [](float a, float b) { return a > b; });",
            'std::cout << name << " query=" << row << " image=" << nearest',
            '          << " label=" << data.gallery_labels[nearest]',
            '          << " gap=" << best[0] - best[1] << "\\n";'
          ].join("\n")}},
          {title:"Build and search all queries",body:["Build your scratch copy (replace `120` in `-DCMAKE_CUDA_ARCHITECTURES=120` with your GPU’s compute capability if different) and run `compare_rankings.py` to capture per-query winners and score gaps across all 360 queries."],command:"$src = Join-Path $precisionDir.FullName 'compute'\n$out = Join-Path $precisionDir.FullName 'release'\n$nvcc = (Get-Command nvcc.exe).Source\n$cl = (Get-Command cl.exe).Source\ncmake -S $src -B $out -G Ninja \"-DCMAKE_CUDA_COMPILER=$nvcc\" \"-DCMAKE_CXX_COMPILER=$cl\" \"-DCUDAToolkit_ROOT=$env:CUDA_PATH\" -DCMAKE_CUDA_ARCHITECTURES=120 -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=OFF\nif ($LASTEXITCODE) { throw 'Configuration failed.' }\ncmake --build $out --parallel\nif ($LASTEXITCODE) { throw 'Build failed.' }\n$log = Join-Path $precisionDir.FullName ('rankings-' + [guid]::NewGuid() + '.txt')\npython -B labs/compute/compare_rankings.py $log --capture (Join-Path $out 'compute_lab.exe')",expected:"Verify that all 360 query IDs match, and record the counts of changed winning images, changed digit labels, and the five smallest reference score gaps. Save the printed `$log` file path for Day 5. (Finding zero changed labels is a completely valid result.)"}
        ]},
        step("Decide what loss you can accept", "Write down the maximum absolute error, relative L2 error, and number of changed digit labels you would accept for this workload, then test both precision rows against your limits to see which policies pass. Also find where `gemm.cuh` checks for NaN/Inf (nonfinite) outputs (line 94). Unless you captured profiler evidence proving a specific tensor instruction ran, refer to the faster policy accurately as “TF32 allowed”—the policy your code requested.")
      ]),
    "7/2": guide(
      "A 4-bit floating-point number only has 16 possible bit patterns. NVFP4 makes those few levels useful by sharing a per-block scale factor across small groups of neighboring values. Today you will test how block scaling behaves on real handwritten-digit data and inspect how Blackwell's official SM120 CUTLASS example defines its operand and scale types.",
      [
        section("How one shared scale shifts every value in a group",
          "Suppose a teaching block's largest magnitude is `12`, and its highest representable level is `6`. Choosing a shared scale of `12 / 6 = 2` maps the positive levels `0.5, 1, 1.5` to reconstructed values `1, 2, 3`. Now drop a single outlier of `60` into the same block: the scale jumps to `10`, shifting those same levels to `5, 10, 15` and wiping out small values."),
        section("Accounting for data bytes, scale bytes, and two error references",
          "Packing 32 four-bit values takes 16 payload bytes. Using one 8-bit scale per group of 16 values adds 2 scale bytes—18 bytes total before alignment padding. The CPU probe lets you vary group size to test sensitivity; group size `16` matches Blackwell example `79b`.",
          "Keep two different accuracy questions separate: multiplying *already quantized* operands verifies that the GPU kernel implements the math accurately, whereas comparing against *original unquantized* floats measures the information lost during quantization.")
      ], [
        step("Decode the example’s type names", "Open the pinned `79b` source using the link below and search for `ElementA`, `ElementAccumulator`, `ElementD`, `ElementSFD`, and `ArchTag`. Record each one clearly: input layout, alignment requirement, accumulator type, output payload type, and output scale-factor type. Also locate `can_implement` and a validated matrix shape inside the example."),
        step("Quantize a block by hand", ["Using the teaching FP4 levels `0, 0.5, 1, 1.5, 2, 3, 4, 6` and their negatives, choose a single real-valued scale for a group so its largest magnitude maps to level `6`.",
            "Work out `[−3, 1, 6]` by hand: write the group scale, the nearest level for each scaled entry, and the reconstructed values. Then decide how to handle an all-zero group safely without dividing by zero, and check your answers against the teaching quantizer listing."]),
        step("Separate the outlier", ["Run the same hand calculation on `[0.5, 1, 1.5, 2]` and then on `[0.5, 1, 1.5, 64]` (breaking exact ties toward the smaller signed level, matching the teaching code). Record the absolute reconstruction error for each of the first three entries.",
            "Now isolate `64` in its own group and keep `[0.5, 1, 1.5]` together. Which reconstruction errors improve, and how many scales do you need now? Finally, list one real-world format or alignment rule from CUDA example `79b` that this hand calculation simplifies away."]),
        {title:"Test the format and the hardware separately",body:["First calculate by hand how many payload + scale bytes `1,024` values take with one 8-bit scale per 16 values. Then run the CPU quantization probe on the digit dataset, and optionally validate the SM120 CUTLASS example in WSL. (If Linux/WSL isn't available, complete the two CPU runs and source annotations, and mark GPU timing as unmeasured.)"],actions:[
          {title:"Measure reconstruction and retrieval",body:["Run the CPU quantization probe on query 1 at group size 16 and group size 32."],command:scales+" --group 16 --query 1\n"+scales+" --group 32 --query 1",expected:"The byte totals and image reconstruction relative L2 cover all 1,797 digits, while the `Query 1` line reports similarity-score error for that single query. Under `Gallery winners`, record both the 1-based image ID and digit label, and compare every field as group size doubles from 16 to 32."},
          {title:"Optional · validate the device example",body:["Run this from Windows Course PowerShell using the installed `CUDA-Ubuntu` WSL environment. Check that the reference check passes before looking at the average runtime, and record the matrix shapes and precision policy."],command:"wsl -d CUDA-Ubuntu -u learner -- bash -lc 'cd /mnt/g/CUDA-Studio && bash labs/blackwell/run-79b.sh'",expected:"The host reference should print `Disposition: Passed`, confirming the quantized output payload. (The worksheet outlines an optional output-scale check you can add on your own.)"}
        ]}
      ]),
    "7/3": guide(
      "While the GPU scores one batch of digit queries, the PCIe bus can already upload the next batch—provided you synchronize carefully so you never overwrite a scratch buffer before its previous results finish copying back to the host.",
      [
        section("How a pipeline slot coordinates memory, a stream, and an event",
          "Each pipeline slot owns its own page-locked (pinned) host buffer, device buffer, and CUDA stream. Submitting work into that stream queues three steps in strict order: host-to-device copy, scoring kernel, and device-to-host readback—followed by a completion event. Only after that event finishes can the host safely read the returned scores and refill the slot for a new batch."),
        tableSection("Handling the final partial batch safely", {
          caption: "10 queries split across 2 buffer slots (4 queries per slot)",
          headers: ["Batch", "Slot", "Query indices"],
          rows: [
            ["0", "A", "0, 1, 2, 3"],
            ["1", "B", "4, 5, 6, 7"],
            ["2", "A (reused)", "8, 9"]
          ],
          note: "Reuse slot `A` only after batch `0` finishes its readback."
        },
          "Splitting 10 queries into chunks of 4 produces batches of size `4`, `4`, and `2`. Each slot allocates buffer capacity for 4 queries, but the final batch must only copy and score the 2 valid rows—and track its starting global query index so scores land in rows `8` and `9`.",
          "Two streams *allow* copies and kernels to overlap, but wall-clock timing alone doesn't prove overlap happened. Use a GPU timeline capture to confirm actual overlap, and wall-clock time to see whether the end-to-end job finished faster.")
      ], [
        step("Build a three-stage timeline", ["On paper, draw three horizontal lanes: **Upload** (2 ms/chunk), **GPU Compute** (5 ms/chunk), and **Download** (1 ms/chunk). First draw 4 chunks running strictly one after another with zero overlap and note when chunk 4 finishes.",
            "Next, redraw with independent hardware engines per stage and unlimited buffers (each chunk starts a stage as soon as its own previous stage finishes and that engine is free), and record chunk 4's finish time.",
            "Finally, restrict the system to only **two** buffer slots: mark the earliest millisecond when batch 2 can safely start uploading into batch 0's buffer (remember to wait until batch 0's download finishes)."]),
        step("Check all scores and count bytes", "Run the check below and find the section starting with `Queries: 360`. Before looking at the printout, calculate how many queries land in the final partial chunk when chunk size is `64`, and calculate the per-slot buffer size (64 one-byte input pixels + `1,437` four-byte unsigned integer output scores per query for a full 64-query slot). Compare both predictions with `last chunk` and `Per reserved slot` (note that this amount is allocated on both host and device, alongside the gallery on the device).", pipeline+" --check"),
        {title:"Give the second slot work",body:["Inspect `Slot.submit` (line 80) and `Slot.retire` (line 96) in `labs/pipeline/pipeline.py` to locate the CUDA event protecting readback, then inspect `student_slot` in `labs/pipeline/schedule.py` (line 4) and predict which slot IDs the untouched starter picks for the first six chunks."],actions:[
          {title:"Open the host and scheduler",body:["Open both `pipeline.py` and `schedule.py` in your editor using the commands below."],command:".\\Edit-CourseFile.ps1 .\\labs\\pipeline\\pipeline.py\n.\\Edit-CourseFile.ps1 .\\labs\\pipeline\\schedule.py"},
          {title:"Check your edit",body:["Edit only `student_slot` in `labs/pipeline/schedule.py`. Given the zero-based `chunk_index` and `num_slots`, return a valid slot ID so consecutive chunks cycle through every available slot once before wrapping back to slot `0` (and make sure your formula still works when `num_slots == 1`). Save and rerun `--check`."],command:pipeline+" --check",expected:"Under `Queries: 360`, verify that `student`'s first six slot IDs match the two-stream reference *and* that `Exact CPU match` passes. (Notice that a single-slot schedule still produces exact scores while leaving the second slot idle—record both checks before timing.)"}
        ]},
        step("Measure the full round trip", "Run the loop below across chunk sizes `16`, `64`, and `128`, recording `wall p50 ms` and `wall p95 ms` for `serial`, `two-stream`, and `student` within each chunk size. To verify real copy/kernel overlap, capture a short Nsight Systems trace (`nsys profile --trace=cuda,nvtx ...`) and check whether a copy and kernel on different stream IDs overlap in time. If you only run the wall-clock benchmark, report which mode finished sooner and label hardware overlap as unmeasured.", "foreach ($chunk in 16,64,128) { "+pipeline+" --chunk $chunk }")
      ]),
    "7/4": guide(
      "Both the strictest full-precision kernel and the fastest reduced-precision kernel can be the right engineering choice—depending on who is using it. Today you will turn this week's data into concrete recommendations for two users with different accuracy requirements.",
      [
        section("Filter by hard requirements before comparing speed",
          "Suppose a user caps maximum absolute error at `0.002`. Any policy measuring `0.003` is disqualified immediately, no matter how fast it runs. Another user might ignore raw matrix error and simply require zero changed digit predictions on the evaluation set. Always turn requirements into concrete pass/fail thresholds before ranking speeds."),
        section("Spotting dominated options and reading the Pareto frontier",
          "Consider three passing candidates with `(time_ms, error)` of `(2.0, 0.001)`, `(2.4, 0.001)`, and `(1.7, 0.002)`. The second option is **dominated** by the first (same accuracy, slower runtime). The remaining two sit on the Pareto frontier—trading speed against accuracy—and their standing can shift on a different matrix shape or tighter error budget.",
          "Whenever run-to-run timing noise is as large as the gap between two candidates, report the spread and avoid calling a winner from a single lucky trial.")
      ], [
        step("Collect two workload families", "Build two comparison tables—one for `digits 1797` and one for `gemm 1024 1024 1024`. In each table, include `cuBLAS FP32` (your reference), `student`, `tile16`, and `cuBLAS TF32 allowed`, keeping exact printed names beside median timings and error metrics. (Only add an FP4 row if it runs the exact same workload and accounts for input quantization and output scaling.)", lab+" digits 1797\n"+lab+" gemm 1024 1024 1024"),
        step("Filter by the stated contract", ["Write down explicit limits for numerical error, changed predictions, memory footprint, and timing scope. Paste the full Day 2 rankings log path (without quotes) at the prompt below to compare every policy's predicted digit labels against `cuBLAS FP32`—including queries where FP32 itself misclassified. (If you edited `student` since Day 2, rebuild and recapture first.)",
            "On the synthetic `1024 × 1024` GEMM, use numerical checks: record how many FP64 reference dot products were sampled, the worst error among them, and the three full-output sign probes. Keep disqualified rows in your table and note exactly which check ruled them out."], "$log = Read-Host 'Full path to the Day 2 rankings log'\npython -B labs/compute/compare_rankings.py $log --candidate student\npython -B labs/compute/compare_rankings.py $log --candidate tile16\npython -B labs/compute/compare_rankings.py $log"),
        step("Mark the frontier", "Within one workload and one user's acceptance limits at a time, compare all passing rows on both error and runtime. Mark a row as **dominated** if another passing row is at least as good on both metrics and strictly better on at least one, and note which row dominates it. If two runtimes are nearly tied, rerun to check stability before declaring one faster."),
        {...step("Choose for two readers", "Write one concrete recommendation for each client (or, if no candidate met their contract, state which check ruled out each option), including one new input shape or measurement that could overturn your choice:"), list: [
          "**Strict FP32 accuracy client:** Name the winning policy, exact tested shape, error metrics, and conditions needed to reproduce your timing.",
          "**Retrieval speed client:** State the allowed label-change budget, exact observed flips across all 360 matched queries, and winning timing."
        ]}
      ]),
    "8/soundstage": guide(
      "In Soundstage (a 3D ray-traced Night Shift scene shown below), the vintage radio is built from 6,036 triangles, and a camera ray only needs the closest triangle it hits. Today you will change which child bounding box a ray explores first — and prove that reordering the search produces the exact same surface.",
      [
        diagramSection("Why visiting the closer child box first prunes more work", {
          caption: "Near-first BVH traversal: hitting at 7 prunes the far box starting at 9",
          svg: "bvh-prune"
        },
          "A bounding volume hierarchy (BVH) groups triangles inside nested boxes. Suppose a ray enters one child box at distance `3` and the other at distance `9`. If the near child yields a triangle hit at distance `7`, every triangle inside the far child lies at distance `9` or beyond—so the ray can skip the far box completely. (If the ray misses all triangles in the near box, it still checks the far box.)",
          "Because the traversal uses a LIFO stack, pushing box A then box B pops box B first. When a box comes off the stack, compare its entry distance against your closest confirmed hit so far: if the entry distance is already farther away, skip the whole box."),
        section("Separate geometric work counts from full-frame render time",
          "The ray-packet checker fires 257 fixed rays and compares nearest-triangle IDs and hit distances against an exhaustive double-precision CPU reference. Its triangle-test total directly measures how much geometric intersection work your edit removed.",
          "Full-frame beauty rendering also spends time on texture fetches, lighting, and secondary rays. Lock the camera angle for each comparison, then repeat at a second angle—reducing packet triangle tests and reducing full-frame GPU time are two separate questions.")
      ], [
        {...step("Inspect a highlight and the work view", "Launch the Soundstage radio scene below and inspect reflection roughness and intersection work before editing:", "python -B labs/nightshift/nightshift.py --scene soundstage --width 640 --height 360 --time 2 --features 7 --samples 4 --control 0.5"), afterList: [
          "Press `Space` to pause, pick a detail on the front grille, sweep **Roughness** to watch the reflection change, then reset to the starting view.",
          "Switch to the `Work` visualization and compare modes `1` (`reference`) and `2` (`optimized`).",
          "Pick one spot on the radio where you expect near-first traversal to save the most tests, then close the viewer before running timings."
        ]},
        step("Record the untouched traversal", "Run the pre-edit check and benchmark commands below. From the 257-ray packet output, record the triangle-test counts on the `PASS reference` and `PASS student` lines. From the benchmark CSV, record `gpu_p50_ms` for both modes at the same camera settings. Put the packet test counts and full-frame GPU times in clearly labeled separate columns so nobody confuses the two workloads."),
        {...step("Trace the stack, then edit", "Trace LIFO stack ordering by hand first, then edit `labs/nightshift/soundstage.cuh` (`studentNearFirst`, line 20):", ".\\Edit-CourseFile.ps1 .\\labs\\nightshift\\soundstage.cuh"), afterList: [
          "**Trace both LIFO push orders:** Suppose a ray enters the **right** child at `t = 2` (hitting a triangle at `t = 5`) and enters the **left** child at `t = 8` (no hit). Trace pushing left-then-right vs. right-then-left: write each pop sequence and note which box gets pruned without testing its triangles.",
          "**Edit `studentNearFirst(leftEntry, rightEntry)` (line 20):** Inside `trace` (line 36), returning `true` swaps `left` and `right` before pushing `right` first and `left` second onto the LIFO stack. Return the comparison that ensures the closer child pops off first, then save.",
          "**Verify in the viewer:** Relaunch Soundstage with Step 1’s command, press `Space` and `V` to confirm `0` differing pixels from two camera angles, then close the viewer before benchmarking."
        ]},
        step("Repeat at a second camera angle", "Run the packet checker and benchmark both yaw angles below, then import both the front and turned CSVs into the Notebook. Within each CSV, compare `reference` and `student` at the same yaw and compute `reference gpu_p50_ms / student gpu_p50_ms` (values above `1.0` mean your edited traversal ran faster). Confirm `different_pixels` is `0` at both angles, and note which angle gave the smaller speedup."),
        {...step("Draft a four-sentence defense", "Write a tight four-sentence engineering defense of your Soundstage run:"), list: [
          "State which child box your edit visits first.",
          "Give the fixed 257-ray packet count and one locked camera setting.",
          "Cite the independent nearest-hit check and the triangle-test reduction.",
          "Close with a concrete scene or ray direction where near-first ordering offers almost no benefit — and explain why."
        ]}
      ]),
    "8/0": guide(
      "Choose one concrete performance question you genuinely want to answer on your NVIDIA GPU. By the end of today, another engineer should be able to read your proposal and know exactly what you plan to change, what outputs must stay valid, and what result would convince you to keep the baseline.",
      [
        section("Turn a vague goal into a testable decision",
          "“Make cloth faster” isn't testable—there's no clear finish line. Frame a specific decision instead: for example, “Can an 8-slot incident table replace the full-edge scan on a torn patch without changing broken edge IDs or final vertex positions, while cutting full-step GPU time?” Hold the integration order, step count, and material settings fixed.",
          "The exact same template works for pressure solvers, digit retrieval, sparse matrices, or ray tracing: pick one workload family, one algorithmic change, and one clearly defined timing boundary."),
        section("Pick four inputs—including one held-out test",
          "Select three development inputs upfront: a **typical** case, a **boundary** case (such as matrix dimensions one past a tile edge), and an **adversarial** case (such as a tall-skinny shape where your optimization might struggle). Then pick a **fourth** input, write its exact settings down today, and do not run or look at its timings until Day 4.",
          "Lock in your correctness gate before you collect a single speedup number: a reference and numerical tolerances for floating-point kernels, or zero differing pixels on fixed shots for exact rendering changes.")
      ], [
        step("Choose an earlier lab you can already run", "Reopen one earlier lab whose baseline already runs cleanly on your machine (rendering, cloth, fluids, sparse, or matrices). If you pick the worked matrix-chain option below (`chain 96 64 12`), it runs 96 handwritten-digit images (64 pixels each) through 64 hidden units to 12 outputs, comparing `(AB)C` against `A(BC)`. Save the exact baseline command, its output, and the single change you plan to test.", lab+" chain 96 64 12"),
        step("Define a pass and a failure", "Finish the sentence: “I will accept this change if …” with both a concrete speedup threshold and an explicit correctness check. State which output quantity you are checking, what independent reference you compare against, the maximum tolerated error, and at which step or pass the comparison runs."),
        step("Freeze four inputs", ["Give short names to your four inputs: typical, boundary, adversarial (all three for development), and your **held-out** fourth input (saved untouched until Day 4).",
            "Record exact dimensions, scene parameters, seeds, or data files for all four. Also log your GPU model, CUDA/compiler versions, timer start/stop boundaries, warm-up count, and repeat count once if all four share the same harness."]),
        step("Write the one-paragraph proposal", ["In one clear paragraph, state who needs this workload, what redundant work the baseline performs, and the single optimization you will test. Pick one countable work metric (such as triangle tests, edge checks, or scalar multiplications), predict how your edit will change it, and state what evidence would make you stick with the baseline.",
            "If you choose the matrix-chain route, your question is whether dynamically selecting `(AB)C` vs. `A(BC)` from the batch dimensions beats always running `(AB)C`. Note how much disk space to reserve for logs and captures."])
      ]),
    "8/1": guide(
      "You only trust a verification test after watching it catch a real mistake. Today you will construct a tiny input whose answer you can compute by hand, break a scratch copy of your candidate on purpose to prove your checker fails, and save that minimal test case.",
      [
        {...section("Use independent references and input-transformation checks",
          "Try multiplying the matrix `[[1, 2], [3, 4]]` by the column vector `[2, −1]ᵀ` first."),
          after: [
            "The exact answer is `[0, 2]ᵀ`. A buggy store that swaps rows returns `[2, 0]ᵀ`, which still has the exact same sum (`2`)! Checking outputs element by element catches bugs that summary checksums hide.",
            "Combine two styles of checks: an **independent oracle** (computing expected values separately from your GPU code) and **metamorphic / transformation checks** (changing the input in a way whose effect on the output is known—for instance, scaling a linear Poisson source by 2 must double the pressure solution)."
          ]},
        section("Plant a bug your small test will actually catch",
          "An off-by-one guard that drops the last row can vanish inside a giant averaged error metric. A tiny rectangular case with a nonzero expected last row exposes that omission immediately. Log the exact first differing coordinate and value (or the equivalent pixel/hit coordinate for graphics).")
      ], [
        step("Choose a reference and two invariants", "Pick an independent reference that computes expected outputs on small inputs, then design two input-transformation checks where you can predict the new output from the old one. Write each check as a concrete before-and-after test someone else could run (for example, shuffling independent rays changes their output array positions while leaving each ray's hit intact)."),
        step("Compute a tiny answer without the candidate", "Build a test case small enough to solve completely by hand, and write down the full input and predicted output *before* running your CPU reference. For the matrix-chain route, use `A = [2, −1]`, `B = [[1, 2], [3, 1]]`, and `C = [4, 5]ᵀ`: work out both `(AB)C` and `A(BC)` including both intermediates, then feed those exact arrays into your CPU reference. (Note that the native digit benchmark runs a different dataset and checks against FP64.)", undefined, undefined, "`AB = [−1, 3]`, giving `(AB)C = −4 + 15 = 11`. `BC = [14, 17]ᵀ`, giving `A(BC) = 28 − 17 = 11`. If your two answers disagree, compare `AB` and `BC` first to spot the arithmetic slip."),
        step("Make the check fail on purpose", "In a scratch copy of your candidate, introduce one targeted bug—such as dropping an edge or skipping one term—that your tiny input exercises, while keeping the reference and expected output untouched. (For the matrix-chain example, drop the last term of the `(AB) × C` dot product.) Predict the wrong output before running, record the exact first mismatch your checker prints, then undo the bug and confirm the exact same test passes again."),
        step("Write the acceptance rule", "Finalize your written verification spec: reject any NaN/Inf values, set an absolute tolerance near zero and a relative or normwise tolerance for larger values, and use exact equality for discrete IDs (triangles, active edges, or winning indices). Keep your tiny test input and its expected output saved right beside the rule.")
      ]),
    "8/2": guide(
      "With a trusted baseline and a proven checker in place, make one clean optimization whose effect you can count before you time it. Your goal is to explain *why* runtime moved—or why it barely budged.",
      [
        {...section("Predict a countable work metric before timing",
          "Suppose 4 rays each test 12 shapes. Now add bounding-box culling so each ray checks 12 bounding boxes first, leaving only 3 surviving shapes per ray. Before timing a single millisecond, count exactly what changed."),
          after: [
            "Detailed shape tests drop from 48 to 12, at the cost of 48 new box tests.",
            "Pick the matching countable mechanism for your own capstone: intermediate matrix elements and FLOPs in a matrix chain, active edge lookups per cloth sweep, or idle warp lanes across sparse rows."
          ]},
        section("Never time an instrumented kernel",
          "Incrementing a shared diagnostic counter inside a hot kernel adds extra memory traffic and atomic contention—and can distort warp scheduling. Always collect work counts on one run and measure production runtimes on a separate, uninstrumented run with the exact same inputs and settings for both variants.")
      ], [
        step("Capture one baseline mechanism", "Measure your chosen work counter on the untouched baseline for one fixed development input, and save the exact command. (For dense linear algebra, a clearly stated hand count of FLOPs and intermediate bytes works well; for rendering, use the separate Work pass.)"),
        step("Implement one change", ["Sketch out your modified data flow and estimate its work count first, then edit your lab's student kernel (or a clean scratch copy).",
            "For the matrix-chain route, the native executable already benchmarks both parenthesizations—your job is a host selector that chooses `(AB)C` or `A(BC)` from the matrix shapes. Given `A (I × 64)`, `B (64 × H)`, and `C (H × O)`, derive both intermediate shapes and scalar multiplication counts.",
            "Check your formulas on `I = 4, H = 2, O = 3`, reporting each intermediate's size in FP32 bytes and each order's nominal FLOPs (2 FLOPs per multiply-add). Record your rule and its predicted choices for all four inputs *before* touching the held-out timing."], undefined, undefined, "At `I = 4, H = 2, O = 3`: `AB` is `4 × 2` (8 floats), so `(AB)C` takes `512 + 24 = 536` multiplies; `BC` is `64 × 3` (192 floats), so `A(BC)` takes `384 + 768 = 1,152` multiplies. These counts explain what your selector predicts, and GPU timing tests how closely reality follows."),
        step("Run yesterday’s test suite", "Run your Day 2 hand-worked case, both input-transformation checks, and your three development inputs (typical, boundary, adversarial) against the exact same reference and tolerances. If anything fails, log the first differing row, vertex, ray, or time step before editing code again. Keep your fourth (held-out) input untouched until Day 4."),
        step("Compare mechanism and elapsed time", "Rerun your work-count diagnostic on the edited code, then run matched uninstrumented timings for baseline and candidate. Record raw times, work counts, and any slowdowns honestly. If work dropped noticeably while runtime stayed flat, name another bottleneck (launch overhead, memory bandwidth, lighting, or host sync) that could explain it and how you would test that hypothesis.")
      ]),
    "8/3": guide(
      "Today you make sure a single lucky trial cannot fool your conclusions. You will collect matched baseline/candidate pairs under identical conditions, then finally unlock the held-out input you set aside on Day 1.",
      [
        section("Compare matched pairs, not isolated runs",
          "Suppose pair 1 measures `3.0 ms` (baseline) vs. `2.0 ms` (candidate), a speedup ratio of `1.5×`, while pair 2 measures `2.4 ms` vs. `2.5 ms`, a ratio of `0.96×`. Report both ratios and keep the raw millisecond timings alongside them so a reader can see both the magnitude and the spread."),
        section("Keep run-to-run noise separate from workload changes",
          "Alternate baseline and candidate on the exact same input, and summarize the paired ratios within that input. Switching to a new camera angle or matrix shape starts a brand-new group—even when repeat-to-repeat noise is tiny, a held-out shape can reveal an algorithmic limit your development shapes missed.")
      ], [
        step("Collect matched pairs", "Gather at least 5 matched baseline/candidate pairs for each development input using identical warm-up counts and timing boundaries (and reverse the run order in a second batch if your harness allows it). For the matrix-chain route, run `chain_pairs.py` below once for each development shape; each output folder saves five raw logs and `pairs.csv` (9 CUDA event intervals per association inside each invocation). Note explicitly in your report that this binary always times left before right.", "python -B labs/compute/chain_pairs.py 96 64 12 --pairs 5"),
        step("Compute the paired speedups", ["For every pair, log `baseline_ms`, `candidate_ms`, and the paired speedup ratio `baseline_ms / candidate_ms`. On the matrix-chain route, treat `left_ms` as the always-left baseline: if your rule selects left, the speedup is `1.0×`; if it selects right, use `left_over_right` (a ratio like `0.8×` means your chosen path ran slower).",
            "Report the median and min–max range of paired speedups plus the correctness verdict for each input. Note clearly that these ratios measure GPU kernel time—an end-to-end timing would also include the cost of running your selector."]),
        step("Open the held-out input", "Pull out the fourth (held-out) input you froze on Day 1. Before running it, write down which path your frozen rule selects and what outcome you expect. Then run the exact same 5-pair benchmark without tweaking your rule. Did it satisfy both your accuracy gate and your speedup goal? Report the check result and full speedup range honestly—even if your prediction missed."),
        step("Reproduce in a fresh run", "Open a brand-new Course PowerShell window at the repo root and follow your own written instructions from scratch for one test case. Log the exact input, command(s), correctness output, and fresh timing right next to your previously reported range. If the fresh timing lands outside your earlier range, keep the new data and investigate what differed, and list every log, scene, or input file another engineer would need to repeat your run.")
      ]),
    "8/4": guide(
      "Picture another CUDA engineer deciding next month whether to ship your optimization or stick with the baseline. Give them crisp, honest evidence to make that call—and exact commands to verify or challenge your numbers.",
      [
        section("Lead with the decision and the evidence table",
          "Open with one direct sentence naming your GPU, workload, algorithmic change, timing boundary, and correctness gate. Follow with a compact results table showing—for each input—baseline and candidate milliseconds, the work count, the numerical or visual check, and the range of paired speedups.",
          "A faster runtime by itself is just a measurement; showing *what work disappeared* (fewer candidate checks, fewer multiplies, smaller temporary buffers) is what turns a measurement into an engineering explanation."),
        section("Show the limits and the failure cases too",
          "For graphics projects, pair an identical beauty pass from both implementations with the Work view that reveals the pruned tests. For numerical projects, pair your tiny hand-checkable example with the large GPU benchmark. Always include the smallest test that caught your planted bug and the condition where your conclusion is weakest.")
      ], [
        step("Assemble a report or recording", "Put together either a two-page written report or a five-minute screen recording. Lead with your headline decision, then present the baseline, your changed lines, the work-count explanation, correctness checks, repeated paired timings, and at least one honest limitation—plus the exact command and expected output for one small reproducible case. (For an optional shareable portfolio write-up, open **Check & save → Build this case study** to export the report and list attached evidence files.)"),
        {...step("Score the evidence and revise", "Score your report from `0` to `2` on each of the five questions below (`0` = missing, `1` = prose only, `2` = backed by commands, failing output, math, or raw data), then strengthen your lowest-scoring item:"), list: [
          "Can a reader rerun your small verification example?",
          "Can they see your checker reject a planted bug?",
          "Can they verify how your edit changed the work count?",
          "Can they inspect repeated paired timings on the same input?",
          "Can they see how your frozen rule performed on the held-out case?"
        ]},
        {...step("Defend it with the report closed", "Close your report and answer these four prompts aloud in your own words, then reopen your report to confirm every factual claim is backed by a recorded result:"), list: [
          "Which exact operation did your change cut, and on which input?",
          "What measurement shows where time goes afterward — or what would you still need to profile?",
          "What fresh input would make the original baseline win?",
          "Which code did you adapt, and which decision was purely yours?"
        ]},
        step("Write four questions for your future self", "Under **Check & save**, save four spaced-review prompts tagged `+1`, `+3`, `+7`, and `+21` days. Give each prompt a concrete mini-problem: a tile whose arithmetic intensity you can rederive, a new matrix-chain shape, a tiny CSR graph, and a fresh capstone input. When this lesson resurfaces in **Notebook → Recall queue**, click **Reopen**, try solving your saved prompt from memory, and note the first detail you had to look up.")
      ])
  };
})();
