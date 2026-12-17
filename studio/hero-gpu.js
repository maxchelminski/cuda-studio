// Interactive WebGL 3D GPU compute lattice for the CUDA Studio landing hero.
// Zero external dependencies; pauses automatically when scrolled offscreen.
window.HeroGPU = (() => {
  "use strict";

  const VERT = `
    attribute vec3 aPos;
    attribute vec3 aIdx;
    uniform mat4 uMvp;
    uniform float uTime;
    uniform float uMode;
    uniform vec2 uPointer;
    uniform float uDpr;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec3 p = aPos;
      float r = length(p.xz);
      float energy = 0.0;

      if (uMode < 0.5) {
        // Mode 0: smooth 3D parallel harmonic wave field
        float w1 = sin(p.x * 2.8 + uTime * 1.9) * cos(p.z * 2.8 - uTime * 1.4);
        float w2 = sin(r * 4.2 - uTime * 2.4) * 0.55;
        float ptr = exp(-dot(p.xz - uPointer * 1.2, p.xz - uPointer * 1.2) * 1.6) * 0.24;
        float disp = (w1 * 0.14 + w2 * 0.11 + ptr);
        p.y += disp;
        energy = clamp(0.5 + disp * 2.6, 0.0, 1.0);
        vColor = mix(vec3(0.09, 0.56, 0.44), vec3(0.49, 0.96, 0.76), energy);
        vColor = mix(vColor, vec3(0.32, 0.82, 0.96), smoothstep(0.62, 1.0, energy) * 0.65);
      } else if (uMode < 1.5) {
        // Mode 1: synchronized 16-thread tiled GEMM K-phase sweep
        float phase = mod(uTime * 1.35, 3.0);
        float kSlice = floor(aIdx.y * 3.0);
        float activeK = exp(-pow(aIdx.y * 3.0 - phase, 2.0) * 6.5);
        float tileId = floor(aIdx.x * 3.0) + floor(aIdx.z * 3.0);
        float pulse = 0.5 + 0.5 * sin(uTime * 2.2 - tileId * 0.85);
        p.y += activeK * 0.12;
        energy = clamp(0.18 + activeK * 0.82, 0.0, 1.0);
        vec3 baseCol = mix(vec3(0.10, 0.40, 0.34), vec3(0.24, 0.78, 0.58), pulse * 0.5);
        vColor = mix(baseCol, vec3(0.96, 0.75, 0.42), activeK);
        if (kSlice < 0.0) vColor = baseCol;
      } else {
        // Mode 2: 32-thread warp lockstep wavefront sweeping through the volume
        float id = (aIdx.y * 144.0 + aIdx.z * 12.0 + aIdx.x * 12.0) / 1728.0;
        float front = mod(uTime * 0.38, 1.0);
        float d = min(abs(id - front), 1.0 - abs(id - front));
        float warp = exp(-d * d * 180.0);
        p += normalize(p + vec3(0.0001)) * warp * 0.13;
        energy = clamp(0.2 + warp * 0.85, 0.0, 1.0);
        vColor = mix(vec3(0.11, 0.46, 0.42), vec3(0.56, 0.96, 0.80), warp);
        vColor = mix(vColor, vec3(0.98, 0.99, 0.88), smoothstep(0.75, 1.0, warp) * 0.7);
      }

      vec4 clip = uMvp * vec4(p, 1.0);
      gl_Position = clip;
      float depth = clamp(1.0 - (clip.z / clip.w) * 0.35, 0.45, 1.15);
      gl_PointSize = (2.6 + energy * 3.4) * depth * uDpr;
      vAlpha = (0.36 + energy * 0.64) * clamp(depth, 0.4, 1.0);
    }
  `;

  const FRAG = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float d = dot(c, c);
      if (d > 0.25) discard;
      float soft = smoothstep(0.25, 0.02, d);
      gl_FragColor = vec4(vColor, vAlpha * soft);
    }
  `;

  const LINE_VERT = `
    attribute vec3 aPos;
    uniform mat4 uMvp;
    void main() {
      gl_Position = uMvp * vec4(aPos, 1.0);
    }
  `;

  const LINE_FRAG = `
    precision mediump float;
    void main() {
      gl_FragColor = vec4(0.49, 0.92, 0.74, 0.22);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  }

  function link(gl, vsSrc, fsSrc) {
    const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    return prog;
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function buildMvp(aspect, rx, ry) {
    const fov = 0.72, near = 0.1, far = 20.0;
    const f = 1.0 / Math.tan(fov * 0.5);
    const proj = new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) / (near - far), -1,
      0, 0, (2 * far * near) / (near - far), 0
    ]);
    const trans = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, -4.15, 1
    ]);
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const rotX = new Float32Array([
      1, 0, 0, 0,
      0, cx, sx, 0,
      0, -sx, cx, 0,
      0, 0, 0, 1
    ]);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const rotY = new Float32Array([
      cy, 0, -sy, 0,
      0, 1, 0, 0,
      sy, 0, cy, 0,
      0, 0, 0, 1
    ]);
    return mat4Mul(proj, mat4Mul(trans, mat4Mul(rotX, rotY)));
  }

  function mount(container) {
    const canvas = container.querySelector("canvas");
    if (!canvas) return () => {};
    const gl = canvas.getContext("webgl", {alpha: true, antialias: true, powerPreference: "high-performance"});
    if (!gl) return () => {};

    const ptProg = link(gl, VERT, FRAG);
    const lnProg = link(gl, LINE_VERT, LINE_FRAG);
    if (!ptProg || !lnProg) return () => {};

    // Build 12 x 12 x 12 = 1,728 thread lattice points inside [-1, 1]^3
    const N = 12, count = N * N * N;
    const pos = new Float32Array(count * 3);
    const idx = new Float32Array(count * 3);
    let ptr = 0;
    for (let y = 0; y < N; y++) {
      for (let z = 0; z < N; z++) {
        for (let x = 0; x < N; x++) {
          const nx = x / (N - 1), ny = y / (N - 1), nz = z / (N - 1);
          pos[ptr] = (nx - 0.5) * 2.05;
          pos[ptr + 1] = (ny - 0.5) * 2.05;
          pos[ptr + 2] = (nz - 0.5) * 2.05;
          idx[ptr] = nx; idx[ptr + 1] = ny; idx[ptr + 2] = nz;
          ptr += 3;
        }
      }
    }

    // Wireframe cube bounding box (12 edges)
    const s = 1.12;
    const cubeLines = new Float32Array([
      -s,-s,-s,  s,-s,-s,   s,-s,-s,  s, s,-s,   s, s,-s, -s, s,-s,  -s, s,-s, -s,-s,-s,
      -s,-s, s,  s,-s, s,   s,-s, s,  s, s, s,   s, s, s, -s, s, s,  -s, s, s, -s,-s, s,
      -s,-s,-s, -s,-s, s,   s,-s,-s,  s,-s, s,   s, s,-s,  s, s, s,  -s, s,-s, -s, s, s
    ]);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ARRAY_BUFFER, idx, gl.STATIC_DRAW);

    const lineBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, cubeLines, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(ptProg, "aPos");
    const aIdx = gl.getAttribLocation(ptProg, "aIdx");
    const uMvp = gl.getUniformLocation(ptProg, "uMvp");
    const uTime = gl.getUniformLocation(ptProg, "uTime");
    const uMode = gl.getUniformLocation(ptProg, "uMode");
    const uPointer = gl.getUniformLocation(ptProg, "uPointer");
    const uDpr = gl.getUniformLocation(ptProg, "uDpr");

    const lnPos = gl.getAttribLocation(lnProg, "aPos");
    const lnMvp = gl.getUniformLocation(lnProg, "uMvp");

    let mode = 0;
    let rotX = 0.44, rotY = -0.62;
    let velX = 0, velY = 0;
    let dragging = false, lastX = 0, lastY = 0;
    let pointerX = 0, pointerY = 0;
    let visible = true, alive = true, raf = 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    }

    const onDown = e => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
    };
    const onMove = e => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerY = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      velY = dx * 0.008;
      velX = dy * 0.008;
      rotY += velY;
      rotX = Math.max(-1.25, Math.min(1.25, rotX + velX));
    };
    const onUp = () => { dragging = false; };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", resize);

    for (const btn of container.querySelectorAll("[data-gpu-mode]")) {
      btn.onclick = () => {
        mode = Number(btn.dataset.gpuMode);
        container.querySelectorAll("[data-gpu-mode]").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      };
    }

    let io = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(entries => {
        visible = entries[0]?.isIntersecting ?? true;
      }, {threshold: 0.05});
      io.observe(canvas);
    }

    const start = performance.now();
    resize();

    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      resize();

      const t = reduced ? 0.6 : (now - start) * 0.001;
      if (!dragging) {
        rotY += (reduced ? 0 : 0.0032) + velY;
        rotX = Math.max(-1.25, Math.min(1.25, rotX + velX));
        velX *= 0.92;
        velY *= 0.92;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const mvp = buildMvp(canvas.width / Math.max(1, canvas.height), rotX, rotY);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.disable(gl.DEPTH_TEST);

      // Cube wireframe
      gl.useProgram(lnProg);
      gl.uniformMatrix4fv(lnMvp, false, mvp);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.enableVertexAttribArray(lnPos);
      gl.vertexAttribPointer(lnPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);

      // 1,728 GPU thread nodes
      gl.useProgram(ptProg);
      gl.uniformMatrix4fv(uMvp, false, mvp);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uMode, mode);
      gl.uniform2f(uPointer, pointerX, pointerY);
      gl.uniform1f(uDpr, dpr);

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf);
      gl.enableVertexAttribArray(aIdx);
      gl.vertexAttribPointer(aIdx, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, count);
    }

    raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (io) io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", resize);
    };
  }

  return {mount};
})();
