// Floating transparent-background WebGL 3D CUDA cube with an internal rippling thread lattice.
// Zero external dependencies; pauses automatically when scrolled offscreen.
window.HeroGPU = (() => {
  "use strict";

  const PT_VERT = `
    attribute vec3 aPos;
    attribute vec3 aIdx;
    uniform mat4 uMvp;
    uniform float uTime;
    uniform vec2 uPointer;
    uniform float uDpr;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec3 p = aPos;
      float r = length(p.xz);
      float w1 = sin(p.x * 2.9 + uTime * 1.65) * cos(p.z * 2.9 - uTime * 1.25);
      float w2 = sin(r * 4.0 - uTime * 2.1) * 0.55;
      float ptr = exp(-dot(p.xz - uPointer * 1.15, p.xz - uPointer * 1.15) * 1.8) * 0.22;
      float disp = w1 * 0.13 + w2 * 0.10 + ptr;
      p.y += disp;

      // Subtle traveling compute-tile pulse across layers
      float phase = mod(uTime * 0.85, 3.0);
      float slice = exp(-pow(aIdx.y * 3.0 - phase, 2.0) * 5.0) * 0.35;
      float energy = clamp(0.45 + disp * 2.4 + slice, 0.0, 1.0);

      // Rich emerald -> jade -> cyan palette tuned for light background
      vec3 deep = vec3(0.05, 0.30, 0.23);
      vec3 jade = vec3(0.09, 0.58, 0.43);
      vec3 cyan = vec3(0.14, 0.72, 0.78);
      vec3 mint = vec3(0.32, 0.88, 0.68);
      vColor = mix(deep, jade, smoothstep(0.0, 0.55, energy));
      vColor = mix(vColor, cyan, smoothstep(0.45, 0.85, energy) * 0.75);
      vColor = mix(vColor, mint, smoothstep(0.78, 1.0, energy) * 0.6);

      vec4 clip = uMvp * vec4(p, 1.0);
      gl_Position = clip;
      float depth = clamp(1.05 - (clip.z / clip.w) * 0.45, 0.5, 1.25);
      gl_PointSize = (2.8 + energy * 3.6) * depth * uDpr;
      vAlpha = (0.45 + energy * 0.52) * clamp(depth, 0.45, 1.0);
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
      float core = smoothstep(0.25, 0.03, d);
      gl_FragColor = vec4(vColor, vAlpha * core);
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
    varying vec3 vNorm;
    varying vec3 vPos;
    void main() {
      vec3 n = normalize(vNorm);
      vec3 lightDir = normalize(vec3(0.45, 0.85, 0.6));
      float ndl = max(dot(abs(n), lightDir), 0.0);
      float fresnel = pow(1.0 - abs(n.z), 2.0);
      vec3 tint = mix(vec3(0.11, 0.58, 0.45), vec3(0.16, 0.68, 0.76), clamp(vPos.x * 0.5 + 0.5, 0.0, 1.0));
      vec3 col = mix(tint, vec3(0.65, 0.96, 0.85), ndl * 0.35 + fresnel * 0.3);
      float alpha = 0.055 + fresnel * 0.095 + ndl * 0.03;
      gl_FragColor = vec4(col, alpha);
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
    uniform vec4 uColor;
    void main() {
      gl_FragColor = uColor;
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
    const fov = 0.66, near = 0.1, far = 20.0;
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
      0, 0, -4.35, 1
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
    // Subtle etched grid lines on the outer cube faces (echoing the CUDA Studio icon)
    const grid = new Float32Array([
      0,-s, s, 0, s, s,  -s, 0, s, s, 0, s,
      0,-s,-s, 0, s,-s,  -s, 0,-s, s, 0,-s,
      0, s,-s, 0, s, s,  -s, s, 0, s, s, 0,
      0,-s,-s, 0,-s, s,  -s,-s, 0, s,-s, 0,
      s,-s, 0, s, s, 0,   s, 0,-s, s, 0, s,
      -s,-s,0,-s, s, 0,  -s, 0,-s,-s, 0, s
    ]);
    return {verts: new Float32Array(verts), norms: new Float32Array(norms), edges, grid};
  }

  function mount(container) {
    const canvas = container.querySelector("canvas");
    if (!canvas) return () => {};
    const gl = canvas.getContext("webgl", {alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: "high-performance"});
    if (!gl) return () => {};

    const ptProg = link(gl, PT_VERT, PT_FRAG);
    const faceProg = link(gl, FACE_VERT, FACE_FRAG);
    const lnProg = link(gl, LINE_VERT, LINE_FRAG);
    if (!ptProg || !faceProg || !lnProg) return () => {};

    // 11 x 11 x 11 = 1,331 internal GPU thread nodes
    const N = 11, count = N * N * N;
    const pos = new Float32Array(count * 3);
    const idx = new Float32Array(count * 3);
    let ptr = 0;
    for (let y = 0; y < N; y++) {
      for (let z = 0; z < N; z++) {
        for (let x = 0; x < N; x++) {
          const nx = x / (N - 1), ny = y / (N - 1), nz = z / (N - 1);
          pos[ptr] = (nx - 0.5) * 1.92;
          pos[ptr + 1] = (ny - 0.5) * 1.92;
          pos[ptr + 2] = (nz - 0.5) * 1.92;
          idx[ptr] = nx; idx[ptr + 1] = ny; idx[ptr + 2] = nz;
          ptr += 3;
        }
      }
    }

    const cube = buildCubeGeometry(1.12);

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

    const ptLoc = {
      aPos: gl.getAttribLocation(ptProg, "aPos"),
      aIdx: gl.getAttribLocation(ptProg, "aIdx"),
      uMvp: gl.getUniformLocation(ptProg, "uMvp"),
      uTime: gl.getUniformLocation(ptProg, "uTime"),
      uPointer: gl.getUniformLocation(ptProg, "uPointer"),
      uDpr: gl.getUniformLocation(ptProg, "uDpr")
    };
    const faceLoc = {
      aPos: gl.getAttribLocation(faceProg, "aPos"),
      aNorm: gl.getAttribLocation(faceProg, "aNorm"),
      uMvp: gl.getUniformLocation(faceProg, "uMvp"),
      uNormalMat: gl.getUniformLocation(faceProg, "uNormalMat")
    };
    const lnLoc = {
      aPos: gl.getAttribLocation(lnProg, "aPos"),
      uMvp: gl.getUniformLocation(lnProg, "uMvp"),
      uColor: gl.getUniformLocation(lnProg, "uColor")
    };

    let rotX = 0.46, rotY = -0.68;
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
      velY = dx * 0.008;
      velX = dy * 0.008;
      rotY += velY;
      rotX = Math.max(-1.25, Math.min(1.25, rotX + velX));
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
    resize();

    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      resize();

      const t = reduced ? 0.6 : (now - start) * 0.001;
      ptrX += (targetPtrX - ptrX) * 0.08;
      ptrY += (targetPtrY - ptrY) * 0.08;

      if (!dragging) {
        rotY += (reduced ? 0 : 0.0036) + velY;
        rotX = Math.max(-1.25, Math.min(1.25, rotX + velX));
        velX *= 0.93;
        velY *= 0.93;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tiltX = rotX + ptrY * 0.09;
      const tiltY = rotY + ptrX * 0.09;
      const {mvp, normalMat} = buildMatrices(canvas.width / Math.max(1, canvas.height), tiltX, tiltY);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);

      // 1. Subtle etched face grid
      gl.useProgram(lnProg);
      gl.uniformMatrix4fv(lnLoc.uMvp, false, mvp);
      gl.uniform4f(lnLoc.uColor, 0.09, 0.44, 0.34, 0.14);
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
      gl.enableVertexAttribArray(lnLoc.aPos);
      gl.vertexAttribPointer(lnLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);

      // 2. Internal rippling 3D GPU thread lattice
      gl.useProgram(ptProg);
      gl.uniformMatrix4fv(ptLoc.uMvp, false, mvp);
      gl.uniform1f(ptLoc.uTime, t);
      gl.uniform2f(ptLoc.uPointer, ptrX, ptrY);
      gl.uniform1f(ptLoc.uDpr, dpr);

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(ptLoc.aPos);
      gl.vertexAttribPointer(ptLoc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf);
      gl.enableVertexAttribArray(ptLoc.aIdx);
      gl.vertexAttribPointer(ptLoc.aIdx, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, count);

      // 3. Translucent tinted glass cube faces
      gl.useProgram(faceProg);
      gl.uniformMatrix4fv(faceLoc.uMvp, false, mvp);
      gl.uniformMatrix3fv(faceLoc.uNormalMat, false, normalMat);

      gl.bindBuffer(gl.ARRAY_BUFFER, faceVertBuf);
      gl.enableVertexAttribArray(faceLoc.aPos);
      gl.vertexAttribPointer(faceLoc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, faceNormBuf);
      gl.enableVertexAttribArray(faceLoc.aNorm);
      gl.vertexAttribPointer(faceLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, 36);

      // 4. Crisp outer cube wireframe edges
      gl.useProgram(lnProg);
      gl.uniformMatrix4fv(lnLoc.uMvp, false, mvp);
      gl.uniform4f(lnLoc.uColor, 0.08, 0.42, 0.32, 0.42);
      gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
      gl.enableVertexAttribArray(lnLoc.aPos);
      gl.vertexAttribPointer(lnLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);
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
