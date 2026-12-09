/* Opening + My path as one live 3D space (three.js r128, no model files, no video).
   A procedural spiral galaxy of ~80k shader points that really rotates, a camera that flies through its core,
   and beyond it the career line: a glowing sine tube that draws itself stop by stop, with five shaded planets.
   World.update({ from, cur, dt, step, t }) drives the camera; World.project(i) gives slide pixels for planet i. */
window.World = (() => {
  const T = THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 16 / 9, 2, 40000);
  scene.background = new T.Color('#050507');
  let z = 7; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647, gs = () => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) / 1.15; };
  const C = (h) => new T.Color(h), mixC = (a, b, k) => a.clone().lerp(b, k);
  const prism = () => { const h = rnd(); return new T.Color(.5 + .5 * Math.cos(6.283 * h), .5 + .5 * Math.cos(6.283 * (h + .33)), .5 + .5 * Math.cos(6.283 * (h + .67))); }; /* holographic: cyan, magenta, gold */
  const uni = { uT: { value: 0 }, uPR: { value: Math.min(2, devicePixelRatio || 1) }, uDim: { value: 1 }, uStar: { value: 1 } };

  /* ---------- points shader: soft discs, twinkle, differential rotation for the galaxy ---------- */
  const ptsMat = (spin) => new T.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 col; attribute float sz; attribute float ph; uniform float uT; uniform float uPR; uniform float uDim; uniform float uStar; varying vec3 vC; varying float vA; varying float vB;
      void main(){ vB = step(6.0, sz); vec3 p = position; ${spin ? 'float r = length(p.xz); float a = uT * 18.0 / (r + 260.0); float c = cos(a), s = sin(a); p.xz = mat2(c, -s, s, c) * p.xz;' : ''}
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float tw = 0.75 + 0.25 * sin(uT * (1.5 + ph * 3.0) + ph * 40.0);
        float ps = sz * uPR * 900.0 / -mv.z; gl_PointSize = clamp(ps * (1.0 + vB * 2.2), 0.0, mix(18.0, 46.0, vB) * uPR); vC = col * tw * ${spin ? 'uDim' : 'uStar'}; vA = smoothstep(0.0, 1.2, gl_PointSize) * smoothstep(4.0, 40.0, -mv.z) / (1.0 + max(0.0, ps / uPR - 6.0) * 0.06); }`,
    fragmentShader: `varying vec3 vC; varying float vA; varying float vB; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; float a = exp(-r * r * mix(5.0, 40.0, vB)) * (1.0 - smoothstep(0.85, 1.0, r));
        a += vB * (exp(-abs(d.x) * 90.0) * exp(-abs(d.y) * 7.0) + exp(-abs(d.y) * 90.0) * exp(-abs(d.x) * 7.0)) * (1.0 - smoothstep(0.6, 1.0, r)) * 0.9;
        gl_FragColor = vec4(vC * a * vA, 1.0); }` });
  const cloud = (list, spin) => { const g = new T.BufferGeometry(), P = [], Cc = [], S = [], Ph = [];
    list.forEach(([x, y, zz, c, s]) => { P.push(x, y, zz); Cc.push(c.r, c.g, c.b); S.push(s); Ph.push(rnd()); });
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('col', new T.Float32BufferAttribute(Cc, 3));
    g.setAttribute('sz', new T.Float32BufferAttribute(S, 1)); g.setAttribute('ph', new T.Float32BufferAttribute(Ph, 1));
    const m = new T.Points(g, ptsMat(spin)); m.frustumCulled = false; return m; };

  /* ---------- the galaxy ---------- */
  const gal = new T.Group(); scene.add(gal);
  { const L = [], core = C('#FFE2B0'), mid = C('#FFB868'), arm = C('#9AA6FF'), out = C('#6C7BFF'), pink = C('#FF8FB8'), R0 = 1500;
    for (let i = 0; i < 70000; i++) { const k = i % 3, r = 60 + Math.pow(rnd(), 1.35) * R0, f = r / R0,
        th = k * 2.0944 + Math.log(r / 60) * 2.1 + gs() * (0.16 + 0.22 * f), y = gs() * (8 + 40 * (1 - f) * (1 - f));
      let c = f < .25 ? mixC(core, mid, f / .25) : f < .6 ? mixC(mid, arm, (f - .25) / .35) : mixC(arm, out, (f - .6) / .4);
      if (rnd() < .025) c = pink.clone(); if (rnd() < .3) c.lerp(prism(), .45); c.multiplyScalar(.35 + rnd() * .5 * (1 - f * .4));
      const big = rnd() < .012; L.push([Math.cos(th) * r, y, Math.sin(th) * r, big ? c.clone().multiplyScalar(2.2) : c, big ? 7 + rnd() * 7 : 1.6 + rnd() * 2.6]); }
    for (let i = 0; i < 14000; i++) { const r = Math.abs(gs()) * 190, a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1);   /* bulge */
      L.push([Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r * .55, Math.sin(b) * Math.sin(a) * r, mixC(C('#FFF3DA'), mid, rnd() * .5).multiplyScalar(.45 + rnd() * .4), 1.8 + rnd() * 3]); }
    for (let i = 0; i < 2600; i++) { const r = 200 + rnd() * 1500, a = rnd() * 6.283;                                     /* loose halo stars, the fly-through confetti */
      L.push([Math.cos(a) * r, gs() * 160, Math.sin(a) * r, mixC(C('#FFFFFF'), arm, rnd()).multiplyScalar(.6 + rnd() * .5), 2 + rnd() * 3]); }
    gal.add(cloud(L, true)); }
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.45)'); r.addColorStop(.5, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const glow = (col, size, op) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); s.scale.setScalar(size); return s; };
  const cores = [glow('#FFC98A', 1100, .55), glow('#FFF1D8', 300, .9), glow('#7C6BFF', 3600, .16)]; gal.add(...cores); cores.forEach((c) => { c.userData.o = c.material.opacity; });
  gal.rotation.set(.32, 0, -.12);

  /* ---------- deep field, all around ---------- */
  { const L = []; for (let i = 0; i < 9000; i++) { const a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1), r = 9000 + rnd() * 12000;
      L.push([Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r - 3000, mixC(C('#FFFFFF'), C(rnd() > .5 ? '#9FB0FF' : '#FFD7A0'), rnd() * .6).multiplyScalar(.35 + rnd() * .6), 10 + rnd() * 22]); }
    scene.add(cloud(L, false)); }

  /* ---------- the quiet space (dim slides), black and clean, after trawa and ochi: no galaxy, only faint hints of gradient at the edges,
     one smooth gradient curve, and a tilted hairline grid with small glowing nodes under the 3D model ---------- */
  scene.add(cam); const quiet = new T.Group(); cam.add(quiet); const qMats = [];
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };
  const qPlane = (tex, w, h, x, y, z, o, rot = 0) => { const m = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    m.userData.o = o; qMats.push(m); const pl = new T.Mesh(new T.PlaneGeometry(w, h), m); pl.position.set(x, y, z); pl.rotation.z = rot; quiet.add(pl); return pl; };
  { const field = (col) => canvasTex(512, 512, (g, w) => { const r = g.createRadialGradient(256, 256, 0, 256, 256, 256);
      r.addColorStop(0, col + '0.9)'); r.addColorStop(.35, col + '0.45)'); r.addColorStop(.7, col + '0.1)'); r.addColorStop(1, col + '0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const Z = -6000, k = 6000 * Math.tan(17 * Math.PI / 180) / 450;   /* world units per slide pixel at depth Z */
    qPlane(field('rgba(76,92,255,'), 1500 * k, 1500 * k, -820 * k, -520 * k, Z, .3);          /* violet-blue, bleeding in from bottom left */
    qPlane(field('rgba(64,170,255,'), 900 * k, 900 * k, -900 * k, 80 * k, Z - 10, .12);          /* a cooler blue along the left edge */
    qPlane(field('rgba(255,160,80,'), 1100 * k, 1100 * k, 860 * k, 560 * k, Z - 20, .1);       /* a faint amber, top right */
    const bell = canvasTex(1024, 512, (g, w, h) => { g.filter = 'blur(18px)'; const gr = g.createLinearGradient(0, 120, 0, h); gr.addColorStop(0, 'rgba(150,140,255,.9)'); gr.addColorStop(1, 'rgba(150,140,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 100; i++) { const u = i / 100; g.lineTo(u * w, h - (h - 140) * Math.exp(-Math.pow((u - .42) / .16, 2))); } g.lineTo(w, h); g.fill(); });
    qPlane(bell, 1300 * k, 650 * k, -120 * k, -260 * k, Z + 40, .14); }                         /* one smooth gradient curve rising behind the model */
  const qGrid = new T.Group(); quiet.add(qGrid);
  { const N = 9, S = 220, pts = [], cols = [], c0 = C('#7E8290');
    const fade = (u) => Math.pow(Math.sin(Math.PI * u), 1.4);       /* hairlines fade at their ends */
    for (let i = 0; i <= N; i++) for (let j = 0; j < 40; j++) { const u0 = j / 40, u1 = (j + 1) / 40, x = (i - N / 2) * S;
      pts.push(x, (u0 - .5) * N * S, 0, x, (u1 - .5) * N * S, 0); pts.push((u0 - .5) * N * S, x, 0, (u1 - .5) * N * S, x, 0);
      const f0 = fade(u0) * fade(i / N), f1 = fade(u1) * fade(i / N); [f0, f1, f0, f1].forEach((f) => cols.push(c0.r * f, c0.g * f, c0.b * f)); }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); gg.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    const lm = new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }); lm.userData.o = .55; qMats.push(lm); qGrid.add(new T.LineSegments(gg, lm));
    const np = [], nc = []; for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) { const f = fade(i / N) * fade(j / N); if (f < .35 || (i * 7 + j * 3) % 4) continue; const hot = (i + j) % 5 === 0;
      np.push((i - N / 2) * S, (j - N / 2) * S, 0); const c = C('#FFFFFF').multiplyScalar(Math.min(1, f * 1.3)); nc.push(c.r, c.g, c.b); }
    const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute(np, 3)); ng.setAttribute('color', new T.Float32BufferAttribute(nc, 3));
    const nm = new T.PointsMaterial({ size: 5, vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: false }); nm.userData.o = 1; qMats.push(nm); qGrid.add(new T.Points(ng, nm));
    qGrid.rotation.set(-1.08, 0, -.56); }

  /* ---------- the career line ---------- */
  /* the path lives far beyond the galaxy: the opening zoom dives through the disk and comes out in a different, quieter place */
  const A_P = new T.Vector3(-80, 980, 2900), A_T = new T.Vector3(-420, -160, 0), LB_P = new T.Vector3(800, 420, 1500), LB_T = new T.Vector3(-200, 70, -100), FAR = 3600;
  const LS = .12, line = new T.Group(); scene.add(line);
  { const d = A_T.clone().sub(A_P).normalize(), vL = LB_T.clone().sub(LB_P).normalize(), o = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    const q1 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(o, vL, up)), q2 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(o, d, up));
    line.quaternion.copy(q2.multiply(q1.invert())); line.scale.setScalar(LS);
    line.position.copy(A_T).addScaledVector(d, FAR).sub(LB_T.clone().multiplyScalar(LS).applyQuaternion(line.quaternion)); }
  { const L = []; for (let i = 0; i < 9000; i++) { const a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1), r = 22000 + rnd() * 60000, big = rnd() < .03;
      L.push([Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r, mixC(C('#FFFFFF'), C(rnd() > .5 ? '#BFC8FF' : '#FFE2C0'), rnd() * .4).multiplyScalar(big ? 1.6 : .45 + rnd() * .6), big ? 70 + rnd() * 50 : 16 + rnd() * 26]); }
    line.add(cloud(L, false)); }
  /* the space between: stars scattered along the whole route, near and far, so the dive reads as travel (parallax, no effects) */
  { const d = A_T.clone().sub(A_P).normalize(), s1 = new T.Vector3(1, 0, 0).cross(d).normalize(), s2 = d.clone().cross(s1), L = [];
    for (let i = 0; i < 9000; i++) { const along = -2200 + rnd() * (FAR + 3200), a = rnd() * 6.283, r = 60 + Math.pow(rnd(), .7) * 2200, big = rnd() < .02;
      const q = A_T.clone().addScaledVector(d, along).addScaledVector(s1, Math.cos(a) * r).addScaledVector(s2, Math.sin(a) * r);
      L.push([q.x, q.y, q.z, mixC(C('#FFFFFF'), rnd() < .3 ? prism() : C(rnd() > .5 ? '#9FB0FF' : '#FFD7A0'), rnd() * .6).multiplyScalar(big ? 1.4 : .35 + rnd() * .55), big ? 6 + rnd() * 6 : 1.2 + rnd() * 2.4]); }
    scene.add(cloud(L, false)); }
  const lp = (u) => new T.Vector3(-1000 + 2000 * u, -215 + Math.sin(u * 3 * Math.PI) * 85, Math.sin((u - .1) * 3 * Math.PI) * 170);
  const curve = new T.CatmullRomCurve3([...Array(241)].map((_, i) => lp(i / 240)));
  const lineU = { uT: uni.uT, uRev: { value: 0 } }; const V0 = (x, y, zz) => new T.Vector3(x, y, zz);
  const lineMat = (base, pulse, op, w) => new T.ShaderMaterial({ uniforms: lineU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uRev; varying vec2 vU;
      void main(){ float u = vU.x; float head = smoothstep(uRev, uRev - 0.015, u);
        float p = exp(-pow((u - fract(uT * 0.07)) * 26.0, 2.0)) + 0.6 * exp(-pow((u - fract(uT * 0.07 + 0.5)) * 34.0, 2.0));
        float tip = exp(-pow((u - uRev) * 90.0, 2.0)) * step(0.001, uRev) * step(uRev, 0.999);
        vec3 c = ${base} + ${pulse} * (p + tip * 3.0) * head;
        gl_FragColor = vec4(c * mix(0.13, 1.0, head) * ${op}, 1.0); }` });
  /* the river: ~140k glittering prismatic particles flowing along the path. Dense bright core, sparse wide edges,
     streamline hairlines through it. The path lives in a float texture so the flow runs entirely on the GPU. */
  const NT = 1024, ctr = new Float32Array(NT * 4), sid = new Float32Array(NT * 4);
  for (let i = 0; i < NT; i++) { const u = i / (NT - 1), p = curve.getPointAt(u), tg = curve.getTangentAt(u), sd = V0(-tg.z, 0, tg.x).normalize().applyAxisAngle(tg, Math.sin(u * 9.4) * .35);
    ctr.set([p.x, p.y, p.z, 1], i * 4); sid.set([sd.x, sd.y, sd.z, 1], i * 4); }
  const dtex = (a) => { const t = new T.DataTexture(a, NT, 1, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };
  const riverU = { uT: uni.uT, uPR: uni.uPR, uRev: lineU.uRev, uC: { value: dtex(ctr) }, uS: { value: dtex(sid) }, uFocus: { value: 1750 } };
  const river = (() => { const N = 90000, A = new Float32Array(N * 4), Cc = new Float32Array(N * 3), Sz = new Float32Array(N), P = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const core = rnd() < .3, x = core ? gs() * .12 : gs() * .6, hgt = gs() * (core ? 3 : 14);
      A.set([rnd(), x, hgt, (.006 + rnd() * .014) * (core ? 1.3 : .8)], i * 4);
      const spark = rnd() < .04, c = mixC(C('#FFF4E2'), prism(), core ? .3 + rnd() * .5 : .65 + rnd() * .35).multiplyScalar(spark ? 1.2 + rnd() * .8 : core ? .25 + rnd() * .35 : .1 + rnd() * .2); Cc.set([c.r, c.g, c.b], i * 3);
      Sz[i] = (rnd() < .02 ? 5 + rnd() * 5 : .8 + rnd() * 1.8); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('a', new T.BufferAttribute(A, 4)); g.setAttribute('col', new T.BufferAttribute(Cc, 3)); g.setAttribute('sz', new T.BufferAttribute(Sz, 1));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: riverU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 a; attribute vec3 col; attribute float sz; uniform sampler2D uC; uniform sampler2D uS; uniform float uT; uniform float uPR; uniform float uRev; uniform float uFocus; varying vec3 vC; varying float vA; varying float vSoft;
        void main(){ float u = fract(a.x + uT * a.w); float tx = (u * ${NT - 1}.0 + 0.5) / ${NT}.0; vec3 c = texture2D(uC, vec2(tx, 0.5)).xyz; vec3 sd = texture2D(uS, vec2(tx, 0.5)).xyz;
          float w = 230.0 * (0.75 + 0.25 * sin(u * 5.1 + 1.0)) * (0.55 + 0.45 * sin(3.14159 * u));
          float wob = sin(u * 40.0 + a.y * 9.0 + uT * 0.6) * 0.04; vec3 p = c + sd * (a.y + wob) * w * 0.34 + vec3(0.0, abs(a.z) * 0.25 + 12.0, 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float z = -mv.z;
          float coc = abs(z - uFocus) / uFocus;                         /* depth of field: out of focus grows into soft bokeh */
          float ps = sz * uPR * 108.0 / z; float size = ps + coc * 18.0 * uPR * step(3.0, sz); gl_PointSize = clamp(size, 0.0, 30.0 * uPR);
          float head = smoothstep(uRev + 0.004, uRev - 0.01, u); float ends = smoothstep(0.0, 0.03, u) * smoothstep(1.0, 0.97, u);
          float tw = 0.7 + 0.3 * sin(uT * 3.0 + a.x * 200.0);
          vC = col * tw; vA = ends * mix(0.04, 1.0, head) * min(1.0, ps * ps / max(size * size, 0.0001) + 0.15); vSoft = clamp(coc * 2.0, 0.0, 1.0); }`,
      fragmentShader: `varying vec3 vC; varying float vA; varying float vSoft; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0;
          float a = mix(exp(-r * r * 6.0), smoothstep(1.0, 0.82, r) * (0.55 + 0.45 * smoothstep(0.5, 0.95, r)), vSoft) * (1.0 - smoothstep(0.9, 1.0, r));
          gl_FragColor = vec4(vC * a * vA, 1.0); }` }));
    m.frustumCulled = false; m.renderOrder = 3; m.visible = false; line.add(m); return m; })(); /* drawn after the roads, so the stream sits on top */
  /* streamlines: hairlines riding the same river, the flow made visible */
  const strandMat = new T.ShaderMaterial({ uniforms: lineU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute float u; attribute vec3 col; varying float vU; varying vec3 vC; void main(){ vU = u; vC = col; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uRev; varying float vU; varying vec3 vC;
      void main(){ float head = smoothstep(uRev, uRev - 0.02, vU); float fl = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(vU * 50.0 - uT * 1.4 + vC.g * 30.0), 3.0);
        float env = smoothstep(0.0, 0.05, vU) * smoothstep(1.0, 0.95, vU); gl_FragColor = vec4(vC * fl * env * mix(0.03, 1.0, head), 1.0); }` });
  { const P = [], Uu = [], Cc = [], NS = 140, NP = 400;
    for (let j = 0; j < NS; j++) { const x0 = gs() * .4, y0 = gs() * 22, ph = rnd() * 6.283, fr = 2 + rnd() * 5, col = mixC(C('#EFE6FF'), prism(), rnd() * .5).multiplyScalar(.07 + rnd() * .2); let q = null;
      for (let i = 0; i <= NP; i++) { const u = i / NP, k = Math.min(NT - 1, Math.round(u * (NT - 1))), w = 230 * (.75 + .25 * Math.sin(u * 5.1 + 1)) * (.55 + .45 * Math.sin(Math.PI * u)), x = x0 + Math.sin(u * fr * Math.PI + ph) * .08;
        const p = V0(ctr[k * 4] + sid[k * 4] * x * w, ctr[k * 4 + 1] + sid[k * 4 + 1] * x * w + y0 * (.6 + .4 * Math.sin(u * fr * 2.1 + ph)) * (.55 + .45 * Math.sin(Math.PI * u)), ctr[k * 4 + 2] + sid[k * 4 + 2] * x * w);
        if (q) { P.push(q.x, q.y, q.z, p.x, p.y, p.z); Uu.push((i - 1) / NP, u); Cc.push(col.r, col.g, col.b, col.r, col.g, col.b); } q = p; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('u', new T.Float32BufferAttribute(Uu, 1)); g.setAttribute('col', new T.Float32BufferAttribute(Cc, 3));
    const L = new T.LineSegments(g, strandMat); L.frustumCulled = false; line.add(L); }
  { const L = []; for (let i = 0; i < 1400; i++) { const u = rnd(), p = lp(u); L.push([p.x + gs() * 40, p.y + gs() * 30 + 8, p.z + gs() * 70, mixC(C('#FFE6C0'), prism(), rnd() * .5).multiplyScalar(.25 + rnd() * .5), (1 + rnd() * 1.8) * LS]); }
    line.add(cloud(L, false)); }   /* fine dust riding the strands */
  const flow = () => {};

  /* ---------- roads: matte slabs with coloured edges (lilac top, teal and rose sides), grainy like paint ---------- */
  const roadTex = new T.TextureLoader().load('../deck-v3/m3d/road.jpg', (t) => { t.wrapS = T.RepeatWrapping; roadU.uHas.value = 1; }, undefined, () => {});
  const roadU = { uT: uni.uT, uRev: lineU.uRev, uHas: { value: 0 }, uMap: { value: roadTex }, uStop: { value: new T.Vector4() } };
  const slabMat = (rev) => new T.ShaderMaterial({ uniforms: rev ? roadU : { ...roadU, uRev: { value: 1.2 }, uStop: { value: new T.Vector4() } }, transparent: true, side: T.DoubleSide,
    vertexShader: 'attribute float side; varying vec2 vU; varying float vS; varying vec3 vN; varying vec3 vW; void main(){ vU = uv; vS = side; vN = normalize(normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vW = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT; uniform float uRev; uniform float uHas; uniform sampler2D uMap; uniform vec4 uStop; varying vec2 vU; varying float vS; varying vec3 vN; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ float u = vU.x, v = vU.y; float head = smoothstep(uRev, uRev - 0.06, u);
        float grain = h(gl_FragCoord.xy) * 0.12 + h(floor(gl_FragCoord.xy / 3.0)) * 0.06;
        vec3 top = mix(vec3(0.6, 0.5, 0.78), vec3(0.38, 0.5, 0.86), 0.5 + 0.5 * sin(u * 5.0 + v * 0.8));
        if (uHas > 0.5) top = texture2D(uMap, vec2(u * 1.4, v)).rgb * 0.74;
        vec3 sideC = vS < 0.5 ? vec3(0.12, 0.52, 0.5) : vec3(0.7, 0.26, 0.33);
        vec3 c = vS > -0.5 && vS < 1.5 ? sideC : top;
        float nl = dot(normalize(vN), normalize(vec3(0.45, 1.0, 0.35)));
        float light = 0.22 + 0.78 * max(nl, 0.0) + 0.1 * max(-nl, 0.0);                           /* key from above: the ribbon turns through light and shade */
        vec4 du = (vec4(u) - vec4(0.1, 0.4, 0.66, 0.9)) * 11.0; vec4 pl = uStop * exp(-du * du);   /* each lit window pours light on the road below */
        float pool = (pl.x + pl.y + pl.z + pl.w) * (0.55 + 0.45 * smoothstep(0.0, 0.5, 1.0 - abs(v - 0.5) * 2.0));
        vec3 lit = c * light * 0.86 + c * pool * 0.3 + vec3(1.0, 0.9, 0.78) * pool * 0.04;
        vec3 dark = c * (0.05 + 0.08 * max(nl, 0.0));                                             /* not reached yet: in shadow, the form still there */
        float tip = exp(-pow((u - uRev) * 70.0, 2.0)) * step(0.001, uRev) * step(uRev, 0.999);     /* the light front */
        c = mix(dark, lit, head) + c * tip * 0.4 + (grain - 0.09) * mix(0.25, 0.7, head);
        float fog = smoothstep(9000.0, 2000.0, length(vW) / ${LS.toFixed(2)});
        float a = smoothstep(0.0, 0.015, u) * smoothstep(1.0, 0.985, u);
        gl_FragColor = vec4(c * mix(0.35, 1.0, fog), a); }` });
  const slab = (cv, W, Hh, mat, bank = .35) => { const NP = 500, P = [], UV = [], S = [], I = [], up = V0(0, 1, 0); let n = 0;
    const ring = []; for (let i = 0; i <= NP; i++) { const u = i / NP, p = cv.getPointAt(u), tg = cv.getTangentAt(u), sd = tg.clone().cross(Math.abs(tg.y) > .8 ? V0(0, 0, 1) : up).normalize().applyAxisAngle(tg, Math.sin(u * 9.4) * bank), w = W, dn = sd.clone().cross(tg).normalize().multiplyScalar(-Hh);
      ring.push([p.clone().addScaledVector(sd, -w / 2), p.clone().addScaledVector(sd, w / 2), p.clone().addScaledVector(sd, -w / 2).add(dn), p.clone().addScaledVector(sd, w / 2).add(dn), u]); }
    const quad = (k0, k1, side, v0, v1) => { for (let i = 0; i <= NP; i++) { const r = ring[i]; P.push(...r[k0].toArray(), ...r[k1].toArray()); UV.push(r[4], v0, r[4], v1); S.push(side, side); if (i) { const a = n + (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } n += (NP + 1) * 2; };
    quad(0, 1, 3, 0, 1); quad(0, 2, 0, 0, 1); quad(1, 3, 1, 0, 1);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('side', new T.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); line.add(m); return m; };
  /* two more roads crossing at other heights, far and near, for depth (ref: the road overpasses) */

  /* ---------- star chart: gold hairline circles, radials and ticks, centred off frame toward the core ---------- */
  const chart = new T.Group(), chartMats = []; /* star chart parked: roads and windows lead now */
  { const gold = C('#D8B06A'), hl = (pts, o, dashed) => { const g = new T.BufferGeometry().setFromPoints(pts), m = dashed ? new T.LineDashedMaterial({ color: gold, dashSize: 6, gapSize: 14 }) : new T.LineBasicMaterial({ color: gold });
      Object.assign(m, { transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending }); m.userData.o = o; chartMats.push(m); const l = new T.Line(g, m); if (dashed) l.computeLineDistances(); chart.add(l); return l; };
    const O = V0(1700, 1200, -900); for (let k = 0; k < 7; k++) { const R = 1250 + k * 260, pts = []; for (let i = 0; i <= 360; i++) { const a = i / 360 * 6.283; pts.push(V0(O.x + Math.cos(a) * R, O.y + Math.sin(a) * R * .92, O.z)); } hl(pts, k % 3 === 1 ? .16 : .085, k === 4); }
    for (let k = 0; k < 9; k++) { const a = 3.45 + k * .085; hl([V0(O.x + Math.cos(a) * 900, O.y + Math.sin(a) * 900, O.z), V0(O.x + Math.cos(a) * 3400, O.y + Math.sin(a) * 3400, O.z)], .05); }
    { const R = 1250 + 260 * 2; for (let i = 0; i < 120; i++) { const a = 3.2 + i * .012, l = i % 10 ? 12 : 34; hl([V0(O.x + Math.cos(a) * R, O.y + Math.sin(a) * R * .92, O.z), V0(O.x + Math.cos(a) * (R - l), O.y + Math.sin(a) * (R - l) * .92, O.z)], .2); } } }

  /* ---------- planets: small dark bodies, rim-lit in gold, each inside its own set of fine orbits ---------- */
  const planetMat = (tint, seed) => new T.ShaderMaterial({ uniforms: { uT: uni.uT, Tn: { value: C(tint) }, Sd: { value: seed }, uOp: { value: 1 } }, transparent: true,
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT; uniform vec3 Tn; uniform float Sd; uniform float uOp; varying vec3 vN; varying vec3 vP; varying vec3 vV;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){ vec3 p = normalize(vP); float w = n3(p * 4.0 + Sd) * 0.6 + n3(p * 11.0 + Sd) * 0.4; float band = 0.5 + 0.5 * sin(p.y * 9.0 + w * 3.0);
        vec3 alb = mix(vec3(0.035, 0.03, 0.028), Tn * 0.22, band * 0.6);
        float fr = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); float key = pow(max(dot(vN, normalize(vec3(0.55, 0.5, -0.45))), 0.0), 1.5);
        vec3 c = alb * (0.25 + 1.4 * key) + vec3(1.0, 0.78, 0.45) * (fr * 1.6 + pow(key, 6.0) * 0.9) + Tn * fr * 0.5;
        gl_FragColor = vec4(c, uOp); }` });
  const U = [.1, .4, .66, .9];
  const PL = [ /* radius, tint, orbits, glints, moons */
    [17, '#FFC98A', 4, 0, 1], [24, '#8EA2FF', 9, 2, 0], [21, '#C9A2FF', 7, 2, 0], [18, '#FFB070', 5, 1, 6]];
  const goldA = C('#E8C48A');
  /* ---------- planets: little orbs of light, each inside its own set of hairline orbits ---------- */
  const orbMat = (tint) => new T.ShaderMaterial({ uniforms: { uT: uni.uT, uOp: { value: 1 }, Tn: { value: C(tint) } }, transparent: true,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = normalize(position); vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT; uniform float uOp; uniform vec3 Tn; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = max(dot(vN, vV), 0.0), fr = pow(1.0 - f, 2.5);
        vec3 pr = 0.5 + 0.5 * cos(6.283 * (vP.y * 0.6 + uT * 0.05 + vec3(0.0, 0.33, 0.67)));      /* a soft prismatic sheen */
        vec3 c = mix(Tn * 0.5, vec3(1.0, 0.96, 0.9), pow(f, 3.0) * 0.7) * (0.45 + 0.55 * f) + mix(Tn, pr, 0.35) * fr * 1.1;
        gl_FragColor = vec4(c * uOp, uOp); }` });
  const camL = LB_P;
  const planets = PL.map(([r, tint, no, ng, moons], i) => { const g = new T.Group(), home = lp(U[i]); g.position.copy(home).add(V0(0, 34, 0)); home.copy(g.position); line.add(g);
    r = [12, 18, 16, 15][i];
    const body = new T.Mesh(new T.SphereGeometry(r, 48, 32), orbMat(tint)); g.add(body);
    const halo = glow(tint, r * 9, .32); halo.material.userData.o = .32; g.add(halo);
    const mats = [body.material, halo.material], ms = [];
    for (let k = 0; k < no; k++) { const R = r * (2 + k * (.45 + rnd() * .2)), q = new T.Quaternion().setFromEuler(new T.Euler(.3 + gs() * .3, gs() * .6, gs() * .3)), pts = [];
      for (let a = 0; a <= 220; a++) { const t = a / 220 * 6.283; pts.push(V0(Math.cos(t) * R, 0, Math.sin(t) * R).applyQuaternion(q)); }
      const m = new T.LineBasicMaterial({ color: mixC(goldA, prism(), .25), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .2 }); m.userData.o = k % 3 === 0 ? .5 : .16 + rnd() * .16;
      g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), m)); mats.push(m);
      if (k < ng) { const b = glow('#FFE7BC', r * .8, .9); b.material.userData.o = .9; g.add(b); mats.push(b.material);
        ms.push({ m: b, f: (t, out) => out.set(Math.cos(t) * R, 0, Math.sin(t) * R).applyQuaternion(q), sp: (.5 + rnd() * .4) * (k % 2 ? 1 : -1) * 18 / R, ph: rnd() * 6.283 }); } }
    if (moons === 1) { const R = r * 4.2, q = new T.Quaternion().setFromEuler(new T.Euler(.55, .3, -.2)), mg = new T.Group(), pts = [];   /* Lucerne: Bezalel's little moon */
      for (let a = 0; a <= 220; a++) { const t = a / 220 * 6.283; pts.push(V0(Math.cos(t) * R, 0, Math.sin(t) * R).applyQuaternion(q)); }
      const om = new T.LineBasicMaterial({ color: '#A9C8FF', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .3 }); om.userData.o = .35; g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), om));
      const mb = new T.Mesh(new T.SphereGeometry(4.5, 24, 16), orbMat('#A9C8FF')), mh = glow('#A9C8FF', 40, .4); mh.material.userData.o = .4; mg.add(mb, mh); g.add(mg);
      mats.push(om, mb.material, mh.material); ms.unshift({ m: mg, f: (t, out) => out.set(Math.cos(t) * R, 0, Math.sin(t) * R).applyQuaternion(q), sp: .25, ph: 2.2 }); }
    return { g, home, r: r * 2.6, mats, ms, v: 0, body }; });
  /* ---------- 3D type: canvas text on planes, living in the scene ---------- */
  const OS = 3, FONTS = ['400 110px "Instrument Sans"', '400 12px "IBM Plex Mono"'];
  function textPlane(w, h, paint, anchor = 'tl') { const c = document.createElement('canvas'); c.width = w * OS; c.height = h * OS; const g = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.anisotropy = 8;
    const draw = () => { g.setTransform(OS, 0, 0, OS, 0, 0); g.clearRect(0, 0, w, h); g.textBaseline = 'alphabetic'; paint(g); tex.needsUpdate = true; };
    draw(); if (document.fonts) { document.fonts.ready.then(draw); FONTS.forEach((f) => document.fonts.load(f).then(draw)); }
    const geo = new T.PlaneGeometry(w, h); geo.translate(anchor === 'tl' ? w / 2 : 0, anchor === 'b' ? h / 2 : -h / 2, 0);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })); m.layers.set(1); return m; }
  const say = (g, txt, x, y, font, col, ls = 0, align = 'left') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.letterSpacing = `${ls}px`; g.fillText(txt, x, y); return g.measureText(txt).width; };

  /* ---------- camera choreography: one smooth zoom from the whole galaxy into the arm where the line lives ---------- */
  const V = (x, y, zz) => new T.Vector3(x, y, zz);
  scene.updateMatrixWorld(true);
  const UP_A = V(0, 1, 0), UP_B = V(0, 1, 0).applyQuaternion(line.quaternion);
  const LB = { p: LB_P.clone(), t: LB_T.clone() };                                 /* a little above the disk: the galaxy is a glow along the top */                                 /* my path pose, in line space */
  const A = { p: A_P.clone(), t: A_T.clone() };                            /* opening: the galaxy from above its plane, right of the type */
  const B = { p: line.localToWorld(LB.p.clone()), t: line.localToWorld(LB.t.clone()) };
  const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const ease = (p) => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
  const FLY = 4.4, tgt = V(0, 0, 0), tmp = V(0, 0, 0), up = V(0, 1, 0), dir = V(0, 0, 0);
  const dA = A.p.clone().sub(A.t), dB = B.p.clone().sub(B.t), lA = Math.log(dA.length()), lB = Math.log(dB.length());
  const qA = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dA.clone().normalize()), qB = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dB.clone().normalize()), qq = new T.Quaternion();
  const PO = new T.PerspectiveCamera(), pose = (p, t, u) => { const o = PO; o.position.copy(p); o.up.copy(u); o.lookAt(t); o.updateMatrixWorld(); return o; };
  const pin = (m, o, sx, sy, depth) => { const u = 2 * depth * Math.tan(cam.fov * Math.PI / 360) / 900; m.position.copy(V((sx - 800) * u, (450 - sy) * u, -depth).applyQuaternion(o.quaternion).add(o.position)); m.quaternion.copy(o.quaternion); m.scale.setScalar(u); scene.add(m); };
  const T0 = textPlane(1000, 150, (g) => say(g, 'Light, mostly.', 4, 112, '400 110px "Instrument Sans"', '#F3F5F8', -1.6));
  pin(T0, pose(A.p, A.t, UP_A), 66, 690, dA.length() * .3);
  const T1 = textPlane(940, 180, (g) => { const f = '400 72px "Instrument Sans"'; let x = 2; x += say(g, 'Almost ', x, 70, f, '#F3F5F8', -1); x += say(g, 'ten years', x, 70, f, '#FFC93C', -1); say(g, ' of motion', x, 70, f, '#F3F5F8', -1); say(g, 'and brand design.', 2, 148, f, '#F3F5F8', -1); });
  pin(T1, pose(B.p, B.t, UP_B), 68, 126, dB.length() * .45);
  const LBL = [['Before', 'Bezalel', 'Visual communication'], ['2017–22', 'Lightricks', 'Design Team Lead'], ['2022–26', 'AI21 Labs', 'Marketing design + video'], ['2026–', 'Freelance', 'Tech and security clients', 'Notch · Island · Noma · Dappas · Elementor · qbiq']];
  const upx = 2 * 1750 * Math.tan(cam.fov * Math.PI / 360) / 900;                     /* line units per slide pixel at the my-path distance */
  planets.forEach((pl, i) => { const L = LBL[i], above = true, m = textPlane(320, L[3] ? 108 : 86, (g) => {
      say(g, L[0].toUpperCase(), 160, 14, '400 12px "IBM Plex Mono"', '#FFC93C', 1.2, 'center'); say(g, L[1], 160, 46, '400 26px "Instrument Sans"', '#F3F5F8', -.3, 'center');
      say(g, L[2], 160, 70, '400 15px "Instrument Sans"', 'rgba(243,245,248,.62)', 0, 'center'); if (L[3]) say(g, L[3].toUpperCase(), 160, 96, '400 9.5px "IBM Plex Mono"', 'rgba(243,245,248,.55)', .6, 'center'); }, above ? 'b' : 't');
    m.scale.setScalar(upx); m.position.y = above ? pl.r + 16 * upx : -(pl.r + 52 * upx); m.renderOrder = 5; pl.g.add(m); pl.label = m; });
  { const moon = planets[0].ms[0].m, w = textPlane(200, 40, (g) => { say(g, 'LUCERNE', 4, 14, '400 10px "IBM Plex Mono"', '#A9C8FF', 1.2); say(g, 'A semester abroad', 4, 32, '400 13px "Instrument Sans"', 'rgba(243,245,248,.6)'); });
    w.scale.setScalar(upx); w.position.set(40, -30, 0); moon.add(w); planets[0].moonLabel = w; } /* Bezalel's little moon: the semester in Lucerne, a wink */
  let focus = 0, lastT = 0, kNow = 0;

  function update({ from, cur, dt, step, t, out, ang = 0, end = false, sx = 0, dim = 0, grid = null }) {   /* dim: 0..1, the galaxy steps back to a quiet starscape */   /* ang: orbit around the galaxy for the ending slides; end: no opening or path type */   /* from/cur are 0 or 1 when inside the world; out: 0..1 push toward the next slide */
    uni.uT.value = t; const fdt = Math.min(.1, Math.max(0, t - lastT)); lastT = t; const ez = (r) => 1 - Math.exp(-fdt * r);
    const flying = from + cur === 1 && dt < FLY, p = flying ? ease(Math.min(1, dt / FLY)) : 1; let k = flying ? (cur === 1 ? p : 1 - p) : (cur === 0 ? 0 : 1); const FK = new URLSearchParams(location.search).get('fk');
    if (FK !== null) k = +FK; /* testing: freeze the flight */ kNow = k;
    /* my path's live pose: trucks toward the newest stop, breathes a little */
    if (cur === 1) { const fx = step > 0 ? lp(U[step - 1]).x : 0; focus += (fx - focus) * ez(1.4); } else focus -= focus * ez(3);
    const bp = line.localToWorld(V(LB.p.x + focus * .28 + Math.sin(t * .17) * 40, LB.p.y + Math.sin(t * .23) * 14, LB.p.z)), bt = line.localToWorld(V(LB.t.x + focus * .18, LB.t.y, LB.t.z));
    /* opening's live pose: a slow orbit */
    const ap = A.t.clone().add(A.p.clone().sub(A.t).applyAxisAngle(UP_A, ang)).applyAxisAngle(UP_A, Math.sin(t * .05) * .08); ap.y += Math.sin(t * .23) * 24;
    pin(T0, pose(ap, A.t, UP_A), 66, 690, dA.length() * .3); pin(T1, pose(bp, bt, UP_B), 68, 126, dB.length() * .45); /* type rides with its end pose */
    /* the zoom: target glides, distance shrinks exponentially, the view direction and horizon turn into the disk */
    const kt = sm(0, .8, k), kd = sm(.15, 1, k);
    tgt.copy(A.t).lerp(bt, kt);
    const da = ap.clone().sub(A.t), db = bp.clone().sub(bt);
    qq.setFromUnitVectors(V(0, 0, 1), da.normalize()); const qb = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), db.clone().normalize()); qq.slerp(qb, kd);
    /* the dive: the camera rides one curve from the opening pose, through the galaxy's arm and out the far side, to the path */
    if (k <= 0) cam.position.copy(ap); else if (k >= 1) cam.position.copy(bp);
    else { const dv = A.t.clone().sub(A.p).normalize(); new T.CatmullRomCurve3([ap, A.t.clone().addScaledVector(dv, -700), A.t.clone().addScaledVector(dv, 120), A.t.clone().addScaledVector(dv, 1100), bp], false, 'centripetal').getPointAt(k, cam.position); }
    dir.copy(cam.position).sub(tgt); const dist = dir.length(); dir.normalize(); up.copy(UP_A).lerp(UP_B, kd).normalize(); cam.up.copy(up);
    cam.fov = 34 + 10 * sm(.3, 1, k); cam.updateProjectionMatrix();      /* a slightly wider lens on the path, for depth */
    if (out) { const o = ease(out); cam.position.addScaledVector(dir, -o * dist * .8); }
    cam.lookAt(tgt);
    if (sx) cam.setViewOffset(1600, 900, sx, 0, 1600, 900); else cam.clearViewOffset(); /* the ending: slide the galaxy clear of the type */
    T0.material.opacity = 1 - sm(0, .3, k); T0.visible = k < .3; T1.material.opacity = sm(.7, 1, k); T1.visible = k > .7; if (end) T0.visible = T1.visible = false;
    /* line draws to the newest stop; planets fly in on their step */
    const want = cur === 1 ? (step ? U[step - 1] + (step === U.length ? .1 : .03) : 0) : cur > 1 ? 1 : 0;
    lineU.uRev.value += (want - lineU.uRev.value) * ez(2.2);
    const iq = new T.Quaternion();
    planets.forEach((pl, i) => { const on = cur === 1 ? (step > i ? 1 : 0) : (cur > 1 ? 1 : 0); pl.v += (on - pl.v) * ez(2.6); const e = ease(Math.max(0, Math.min(1, pl.v))); roadU.uStop.value.setComponent(i, e);
      const here = sm(.6, 1, k) * (cur > 1 ? 1 : 1), lit = here * (.28 + .72 * e); /* the planets are already there; a step lights one up */
      pl.g.visible = here > .005; pl.g.scale.setScalar(.86 + .14 * e); pl.g.position.copy(pl.home);
      pl.mats.forEach((m) => { if (m.uniforms) m.uniforms.uOp.value = lit; else m.opacity = lit * (m.userData.o ?? .32); }); 
      pl.label.material.opacity = sm(.5, 1, e) * sm(.85, 1, k); { const dd = line.worldToLocal(cam.position.clone()).distanceTo(pl.home), px = 2 * dd * Math.tan(cam.fov * Math.PI / 360) / 900 / pl.g.scale.x; pl.label.scale.setScalar(px); pl.label.position.y = pl.r + 16 * px; if (pl.moonLabel) { pl.moonLabel.scale.setScalar(px); pl.moonLabel.position.set(10 * px, 14 * px, 0); } } pl.g.getWorldQuaternion(iq).invert(); pl.label.quaternion.copy(iq.multiply(cam.quaternion));
      if (pl.moonLabel) { pl.moonLabel.material.opacity = sm(.6, 1, e) * sm(.85, 1, k); pl.moonLabel.parent.getWorldQuaternion(iq).invert(); pl.moonLabel.quaternion.copy(iq.multiply(cam.quaternion)); }
      pl.ms.forEach(({ m, f, sp, ph }) => f(t * sp + ph, m.position)); });
    riverU.uFocus.value = cam.position.distanceTo(line.localToWorld(V0(0, -60, 0))) / LS; chartMats.forEach((m) => { m.opacity = m.userData.o * sm(.6, 1, k); });
    { const dc = cam.position.length(); cores.forEach((c) => { c.material.opacity = c.userData.o * sm(250, 1500, dc) * (1 - dim); }); uni.uDim.value = 1 - dim; uni.uStar.value = 1 - dim * .45; }
    quiet.visible = dim > .01; if (quiet.visible) { qMats.forEach((m) => { m.opacity = m.userData.o * dim; }); qGrid.visible = !!grid;
      if (grid) { const Zg = -2600, kg = 2600 * Math.tan(17 * Math.PI / 180) / 450; qGrid.position.set((grid[0] + sx - 800) * kg, (450 - grid[1]) * kg, Zg); qGrid.rotation.z = -.56 + Math.sin(t * .05) * .02; } }
  }
  function project(i) { const v = planets[i].g.getWorldPosition(new T.Vector3()); const r = planets[i].r * LS * planets[i].g.scale.x; v.project(cam);
    const d = planets[i].g.getWorldPosition(new T.Vector3()).distanceTo(cam.position), rs = r / (d * Math.tan(cam.fov * Math.PI / 360)) * 450;
    return { x: (v.x + 1) * 800, y: (1 - v.y) * 450, r: rs, on: planets[i].v }; }
  let comp = null;
  function render(R) { if (!comp && THREE.EffectComposer && THREE.UnrealBloomPass) { comp = new THREE.EffectComposer(R); comp.addPass(new THREE.RenderPass(scene, cam));
      comp.addPass(new THREE.UnrealBloomPass(new T.Vector2(1600, 900), .6, .55, .62)); }
    if (comp) comp.render(); else R.render(scene, cam);
    const ac = R.autoClear, bg = scene.background; R.autoClear = false; scene.background = null; R.clearDepth(); cam.layers.set(1); R.render(scene, cam); cam.layers.set(0); scene.background = bg; R.autoClear = ac; } /* type on layer 1: crisp, outside the bloom */
  return { scene, cam, update, project, render, get k() { return kNow; } };
})();
