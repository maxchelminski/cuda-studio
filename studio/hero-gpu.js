// Floating transparent-background WebGL 3D CUDA cube with an internal rippling thread lattice.
// Zero external dependencies; theme-aware (dark/light), frame-rate independent, pauses offscreen.
window.HeroGPU = (() => {
  "use strict";

  const PT_VERT = `
    attribute vec3 aPos;
    attribute vec3 aIdx;
    uniform mat4 uMvp;
    uniform float uTime;
    uniform vec2 uPointer;
    uniform float uDpr;
    uniform float uDark;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec3 p = aPos;
      float r = length(p.xz);
      float w1 = sin(p.x * 3.1 + uTime * 1.15) * cos(p.z * 3.1 - uTime * 0.9);
      float w2 = sin(r * 4.4 - uTime * 1.45) * 0.5;
      float ptr = exp(-dot(p.xz - uPointer * 0.9, p.xz - uPointer * 0.9) * 2.2) * 0.14;
      float disp = w1 * 0.075 + w2 * 0.055 + ptr;
      p.y += disp;

      // Traveling compute-tile pulse across Y layers
      float phase = mod(uTime * 0.55, 2.8);
      float slice = exp(-pow(aIdx.y * 2.8 - phase, 2.0) * 6.5) * 0.42;
      float energy = clamp(0.42 + disp * 3.6 + slice, 0.0, 1.0);

      // Dark-mode calm emerald/teal/ice palette vs light-mode deep jewel pine/teal palette
      vec3 darkLow  = vec3(0.14, 0.45, 0.42);
      vec3 darkMid  = vec3(0.28, 0.76, 0.58);
      vec3 darkHigh = vec3(0.70, 0.94, 0.90);
      vec3 darkCol  = mix(darkLow, darkMid, smoothstep(0.05, 0.62, energy));
      darkCol       = mix(darkCol, darkHigh, smoothstep(0.58, 1.0, energy));

      vec3 lightLow  = vec3(0.04, 0.24, 0.18);
      vec3 lightMid  = vec3(0.09, 0.50, 0.36);
      vec3 lightHigh = vec3(0.06, 0.56, 0.62);
      vec3 lightCol  = mix(lightLow, lightMid, smoothstep(0.08, 0.62, energy));
      lightCol       = mix(lightCol, lightHigh, smoothstep(0.58, 1.0, energy));

      vColor = mix(lightCol, darkCol, uDark);

      vec4 clip = uMvp * vec4(p, 1.0);
      gl_Position = clip;
      // Depth factor: front particles are slightly larger and crisper than back particles
      float ndcZ = clip.z / clip.w;
      float depth = clamp(1.18 - ndcZ * 0.55, 0.52, 1.25);
      gl_PointSize = (2.7 + energy * 3.2) * depth * uDpr;
      float baseAlpha = mix(0.68, 0.56, uDark);
      vAlpha = clamp((baseAlpha + energy * 0.40) * clamp(depth, 0.55, 1.0), 0.0, 0.98);
    }
  `;

  const PT_FRAG = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float d = dot(c, c);
      if (d > 0.25) discard;
      float core = smoothstep(0.25, 0.04, d);
      float a = vAlpha * core;
      // Premultiplied RGBA output for clean Porter-Duff source-over compositing
      gl_FragColor = vec4(vColor * a, a);
    }
  `;

  const FACE_VERT = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    uniform mat4 uMvp;
    uniform mat3 uNormalMat;
    varying vec3 vNorm;
    varying vec3 vPos;
    void main() {
      vNorm = normalize(uNormalMat * aNorm);
      vPos = aPos;
      gl_Position = uMvp * vec4(aPos, 1.0);
    }
  `;

  const FACE_FRAG = `
    precision mediump float;
    uniform float uDark;
    uniform float uPass;
    varying vec3 vNorm;
    varying vec3 vPos;
    void main() {
      vec3 n = normalize(vNorm);
      vec3 lightDir = normalize(vec3(0.45, 0.85, 0.65));
      float ndl = max(dot(abs(n), lightDir), 0.0);
      float fresnel = pow(1.0 - abs(n.z), 2.1);

      vec3 darkBase = mix(vec3(0.07, 0.34, 0.27), vec3(0.14, 0.58, 0.50), clamp(vPos.x * 0.5 + 0.5, 0.0, 1.0));
      vec3 darkCol  = mix(darkBase, vec3(0.45, 0.96, 0.78), fresnel * 0.55 + ndl * 0.22);
      float darkA   = mix(0.055, 0.075, uPass) + fresnel * mix(0.09, 0.14, uPass) + ndl * 0.025;

      vec3 lightBase = mix(vec3(0.06, 0.30, 0.22), vec3(0.08, 0.42, 0.38), clamp(vPos.x * 0.5 + 0.5, 0.0, 1.0));
      vec3 lightCol  = mix(lightBase, vec3(0.14, 0.52, 0.42), fresnel * 0.45 + ndl * 0.18);
      float lightA   = mix(0.035, 0.045, uPass) + fresnel * mix(0.06, 0.09, uPass);

      vec3 col = mix(lightCol, darkCol, uDark);
      float a  = mix(lightA, darkA, uDark);
      gl_FragColor = vec4(col * a, a);
    }
  `;

  const LINE_VERT = `
    attribute vec3 aPos;
    uniform mat4 uMvp;
    uniform float uPointSize;
    void main() {
      gl_Position = uMvp * vec4(aPos, 1.0);
      gl_PointSize = uPointSize;
    }
  `;

  const LINE_FRAG = `
    precision mediump float;
    uniform vec4 uColor;
    uniform float uRound;
    void main() {
      float a = uColor.a;
      if (uRound > 0.5) {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = dot(c, c);
        if (d > 0.25) discard;
        a *= smoothstep(0.25, 0.06, d);
      }
      gl_FragColor = vec4(uColor.rgb * a, a);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }

  function link(gl, vsSrc, fsSrc) {
    const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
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

  function buildMatrices(aspect, rx, ry) {
    // Bounding-sphere safe framing: cube half-size 0.86 => corner radius 1.49.
    // At fov = 0.58 rad and distance >= 6.8, projected radius is <= 75% of canvas half-extent.
    const fov = 0.58, near = 0.5, far = 24.0;
    const dist = Math.max(6.8, 6.8 / Math.min(aspect, 1.0));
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
      0, 0, -dist, 1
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
    const rot = mat4Mul(rotX, rotY);
    const normalMat = new Float32Array([
      rot[0], rot[1], rot[2],
      rot[4], rot[5], rot[6],
      rot[8], rot[9], rot[10]
    ]);
    return {mvp: mat4Mul(proj, mat4Mul(trans, rot)), normalMat};
  }

  function buildCubeGeometry(s) {
    // Counter-clockwise winding viewed from outside each face
    const faces = [
      {n: [0, 0, 1], v: [[-s,-s,s], [s,-s,s], [s,s,s], [-s,-s,s], [s,s,s], [-s,s,s]]},
      {n: [0, 0,-1], v: [[s,-s,-s], [-s,-s,-s], [-s,s,-s], [s,-s,-s], [-s,s,-s], [s,s,-s]]},
      {n: [0, 1, 0], v: [[-s,s,s], [s,s,s], [s,s,-s], [-s,s,s], [s,s,-s], [-s,s,-s]]},
      {n: [0,-1, 0], v: [[-s,-s,-s], [s,-s,-s], [s,-s,s], [-s,-s,-s], [s,-s,s], [-s,-s,s]]},
      {n: [1, 0, 0], v: [[s,-s,s], [s,-s,-s], [s,s,-s], [s,-s,s], [s,s,-s], [s,s,s]]},
      {n: [-1,0, 0], v: [[-s,-s,-s], [-s,-s,s], [-s,s,s], [-s,-s,-s], [-s,s,s], [-s,s,-s]]}
    ];
    const verts = [], norms = [];
    for (const f of faces) {
      for (const p of f.v) {
        verts.push(p[0], p[1], p[2]);
        norms.push(f.n[0], f.n[1], f.n[2]);
      }
    }
    const edges = new Float32Array([
      -s,-s,-s,  s,-s,-s,   s,-s,-s,  s, s,-s,   s, s,-s, -s, s,-s,  -s, s,-s, -s,-s,-s,
      -s,-s, s,  s,-s, s,   s,-s, s,  s, s, s,   s, s, s, -s, s, s,  -s, s, s, -s,-s, s,
      -s,-s,-s, -s,-s, s,   s,-s,-s,  s,-s, s,   s, s,-s,  s, s, s,  -s, s,-s, -s, s, s
    ]);
    // Subtle etched 2x2 face subdivisions (echoing the CUDA Studio isometric icon)
    const grid = new Float32Array([
      0,-s, s, 0, s, s,  -s, 0, s, s, 0, s,
      0,-s,-s, 0, s,-s,  -s, 0,-s, s, 0,-s,
      0, s,-s, 0, s, s,  -s, s, 0, s, s, 0,
      0,-s,-s, 0,-s, s,  -s,-s, 0, s,-s, 0,
      s,-s, 0, s, s, 0,   s, 0,-s, s, 0, s,
      -s,-s,0,-s, s, 0,  -s, 0,-s,-s, 0, s
    ]);
    const corners = new Float32Array([
      -s,-s,-s,  s,-s,-s,  -s, s,-s,  s, s,-s,
      -s,-s, s,  s,-s, s,  -s, s, s,  s, s, s
    ]);
    return {verts: new Float32Array(verts), norms: new Float32Array(norms), edges, grid, corners};
  }

  function mount(container) {
    const canvas = container.querySelector("canvas");
    if (!canvas) return () => {};
    const gl = canvas.getContext("webgl", {alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance"});
    if (!gl) return () => {};

    const ptProg = link(gl, PT_VERT, PT_FRAG);
    const faceProg = link(gl, FACE_VERT, FACE_FRAG);
    const lnProg = link(gl, LINE_VERT, LINE_FRAG);
    if (!ptProg || !faceProg || !lnProg) return () => {};

    // 11 x 11 x 11 = 1,331 internal GPU thread nodes safely inset inside the 0.86 cube shell
    const N = 11, count = N * N * N;
    const pos = new Float32Array(count * 3);
    const idx = new Float32Array(count * 3);
    let ptr = 0;
    for (let y = 0; y < N; y++) {
      for (let z = 0; z < N; z++) {
        for (let x = 0; x < N; x++) {
          const nx = x / (N - 1), ny = y / (N - 1), nz = z / (N - 1);
          pos[ptr] = (nx - 0.5) * 1.38;
          pos[ptr + 1] = (ny - 0.5) * 1.38;
          pos[ptr + 2] = (nz - 0.5) * 1.38;
          idx[ptr] = nx; idx[ptr + 1] = ny; idx[ptr + 2] = nz;
          ptr += 3;
        }
      }
    }

    const cube = buildCubeGeometry(0.86);

    const makeBuf = data => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };

    const posBuf = makeBuf(pos);
    const idxBuf = makeBuf(idx);
    const faceVertBuf = makeBuf(cube.verts);
    const faceNormBuf = makeBuf(cube.norms);
    const edgeBuf = makeBuf(cube.edges);
    const gridBuf = makeBuf(cube.grid);
    const cornerBuf = makeBuf(cube.corners);

    const ptLoc = {
      aPos: gl.getAttribLocation(ptProg, "aPos"),
      aIdx: gl.getAttribLocation(ptProg, "aIdx"),
      uMvp: gl.getUniformLocation(ptProg, "uMvp"),
      uTime: gl.getUniformLocation(ptProg, "uTime"),
      uPointer: gl.getUniformLocation(ptProg, "uPointer"),
      uDpr: gl.getUniformLocation(ptProg, "uDpr"),
      uDark: gl.getUniformLocation(ptProg, "uDark")
    };
    const faceLoc = {
      aPos: gl.getAttribLocation(faceProg, "aPos"),
      aNorm: gl.getAttribLocation(faceProg, "aNorm"),
      uMvp: gl.getUniformLocation(faceProg, "uMvp"),
      uNormalMat: gl.getUniformLocation(faceProg, "uNormalMat"),
      uDark: gl.getUniformLocation(faceProg, "uDark"),
      uPass: gl.getUniformLocation(faceProg, "uPass")
    };
    const lnLoc = {
      aPos: gl.getAttribLocation(lnProg, "aPos"),
      uMvp: gl.getUniformLocation(lnProg, "uMvp"),
      uColor: gl.getUniformLocation(lnProg, "uColor"),
      uPointSize: gl.getUniformLocation(lnProg, "uPointSize"),
      uRound: gl.getUniformLocation(lnProg, "uRound")
    };

    let rotX = 0.44, rotY = -0.66;
    let velX = 0, velY = 0;
    let targetPtrX = 0, targetPtrY = 0, ptrX = 0, ptrY = 0;
    let dragging = false, lastX = 0, lastY = 0;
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
      targetPtrX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      targetPtrY = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      velY = dx * 0.0065;
      velX = dy * 0.0065;
      rotY += velY;
      rotX = Math.max(-1.2, Math.min(1.2, rotX + velX));
    };
    const onLeave = () => { targetPtrX = 0; targetPtrY = 0; };
    const onUp = () => { dragging = false; };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", resize);

    let io = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(entries => {
        visible = entries[0]?.isIntersecting ?? true;
      }, {threshold: 0.05});
      io.observe(canvas);
    }

    const start = performance.now();
    let lastNow = start;
    resize();

    function drawFaces(mvp, normalMat, dark, pass) {
      gl.useProgram(faceProg);
      gl.uniformMatrix4fv(faceLoc.uMvp, false, mvp);
      gl.uniformMatrix3fv(faceLoc.uNormalMat, false, normalMat);
      gl.uniform1f(faceLoc.uDark, dark);
      gl.uniform1f(faceLoc.uPass, pass);
      gl.bindBuffer(gl.ARRAY_BUFFER, faceVertBuf);
      gl.enableVertexAttribArray(faceLoc.aPos);
      gl.vertexAttribPointer(faceLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, faceNormBuf);
      gl.enableVertexAttribArray(faceLoc.aNorm);
      gl.vertexAttribPointer(faceLoc.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 36);
    }

    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
      lastNow = now;
      if (!visible) return;
      resize();

      const dark = document.documentElement.dataset.theme === "dark" ? 1.0 : 0.0;
      const t = reduced ? 0.6 : (now - start) * 0.001;
      const lerp = 1 - Math.pow(0.02, dt);
      ptrX += (targetPtrX - ptrX) * lerp;
      ptrY += (targetPtrY - ptrY) * lerp;

      if (!dragging) {
        // Calm, frame-rate independent drift (~45s per full rotation)
        rotY += (reduced ? 0 : dt * 0.14) + velY;
        rotX = Math.max(-1.2, Math.min(1.2, rotX + velX));
        const damp = Math.pow(0.03, dt);
        velX *= damp;
        velY *= damp;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tiltX = rotX + ptrY * 0.075;
      const tiltY = rotY + ptrX * 0.075;
      const {mvp, normalMat} = buildMatrices(canvas.width / Math.max(1, canvas.height), tiltX, tiltY);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);

      // 1. Back cube faces
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      drawFaces(mvp, normalMat, dark, 0.0);
      gl.disable(gl.CULL_FACE);

      // 2. Subtle etched face subdivisions
      gl.useProgram(lnProg);
      gl.uniformMatrix4fv(lnLoc.uMvp, false, mvp);
      gl.uniform1f(lnLoc.uPointSize, 1.0);
      gl.uniform1f(lnLoc.uRound, 0.0);
      if (dark > 0.5) gl.uniform4f(lnLoc.uColor, 0.25, 0.84, 0.64, 0.22);
      else gl.uniform4f(lnLoc.uColor, 0.07, 0.36, 0.27, 0.26);
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
      gl.enableVertexAttribArray(lnLoc.aPos);
      gl.vertexAttribPointer(lnLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);

      // 3. Internal rippling 3D GPU thread lattice
      gl.useProgram(ptProg);
      gl.uniformMatrix4fv(ptLoc.uMvp, false, mvp);
      gl.uniform1f(ptLoc.uTime, t);
      gl.uniform2f(ptLoc.uPointer, ptrX, ptrY);
      gl.uniform1f(ptLoc.uDpr, dpr);
      gl.uniform1f(ptLoc.uDark, dark);

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(ptLoc.aPos);
      gl.vertexAttribPointer(ptLoc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf);
      gl.enableVertexAttribArray(ptLoc.aIdx);
      gl.vertexAttribPointer(ptLoc.aIdx, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, count);

      // 4. Front glass cube faces
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      drawFaces(mvp, normalMat, dark, 1.0);
      gl.disable(gl.CULL_FACE);

      // 5. Crisp outer cube wireframe edges
      gl.useProgram(lnProg);
      gl.uniformMatrix4fv(lnLoc.uMvp, false, mvp);
      gl.uniform1f(lnLoc.uPointSize, 1.0);
      gl.uniform1f(lnLoc.uRound, 0.0);
      if (dark > 0.5) gl.uniform4f(lnLoc.uColor, 0.36, 0.78, 0.64, 0.68);
      else gl.uniform4f(lnLoc.uColor, 0.06, 0.32, 0.24, 0.78);
      gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
      gl.enableVertexAttribArray(lnLoc.aPos);
      gl.vertexAttribPointer(lnLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);

      // 6. Subtle corner vertex anchors
      gl.uniform1f(lnLoc.uPointSize, 5.0 * dpr);
      gl.uniform1f(lnLoc.uRound, 1.0);
      if (dark > 0.5) gl.uniform4f(lnLoc.uColor, 0.76, 0.95, 0.90, 0.90);
      else gl.uniform4f(lnLoc.uColor, 0.05, 0.28, 0.21, 0.92);
      gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
      gl.vertexAttribPointer(lnLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, 8);
    }

    raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (io) io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", resize);
    };
  }

  return {mount};
})();
