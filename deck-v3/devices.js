/* Device mockups: the devices are a Blender still with the screens rendered black (blender/devices.py --holes), and
   the real site images (or scroll recordings) sit over each screen, mapped onto it with a projective transform, clipped to its rounded
   corners, with the phone's island or the laptop's notch drawn back on top, and scrolled here.
   The browser draws the site pixels directly, so the colours are exactly the site's. */
(() => {
  const D = {"maestro":{"size":[2000,1280],"loop_s":20.0,"screens":[{"img":"maestro-site-full.jpg","corners":[[266.99,262.67],[1183.77,253.5],[1215.1,815.52],[286.66,850.54]],"f":0.10979,"smax":0.32065,"aspect":1.60638,"loop":20.0},{"img":"maestro-site-phone.jpg","corners":[[1398.22,495.4],[1650.52,499.84],[1639.65,1033.76],[1391.63,1024.2]],"f":0.08443,"smax":0.23975,"aspect":0.46212,"loop":20.0}]},"jamba":{"size":[2000,1280],"loop_s":20.0,"screens":[{"img":"jamba-site-full.jpg","corners":[[266.99,262.67],[1183.77,253.5],[1215.1,815.52],[286.66,850.54]],"f":0.13911,"smax":0.42013,"aspect":1.60638,"loop":20.0},{"img":"jamba-site-phone.jpg","corners":[[1398.22,495.4],[1650.52,499.84],[1639.65,1033.76],[1391.63,1024.2]],"f":0.11245,"smax":0.32941,"aspect":0.46212,"loop":20.0}]},"qbiq":{"size":[2000,1280],"loop_s":20.0,"screens":[{"video":"qbiq-desk-a.mp4","corners":[[266.99,262.67],[1183.77,253.5],[1215.1,815.52],[286.66,850.54]],"aspect":1.60638},{"video":"qbiq-phone-a.mp4","corners":[[1398.22,495.4],[1650.52,499.84],[1639.65,1033.76],[1391.63,1024.2]],"aspect":0.46212}]},"ltx-artleap":{"size":[640,1280],"holes":"ltx-phone-holes.png","screens":[{"video":"ltx-intro-artleap.mp4","shape":"phone","corners":[[57.28,71.5],[582.72,71.5],[582.72,1208.51],[57.28,1208.51]],"aspect":0.46212}]},"ltx-beatleap":{"size":[640,1280],"holes":"ltx-phone-holes.png","screens":[{"video":"ltx-intro-beatleap.mp4","shape":"phone","corners":[[57.28,71.5],[582.72,71.5],[582.72,1208.51],[57.28,1208.51]],"aspect":0.46212}]},"ltx-photoleap":{"size":[640,1280],"holes":"ltx-phone-holes.png","screens":[{"video":"ltx-intro-photoleap.mp4","shape":"phone","corners":[[57.28,71.5],[582.72,71.5],[582.72,1208.51],[57.28,1208.51]],"aspect":0.46212}]},"ltx-motionleap":{"size":[640,1280],"holes":"ltx-phone-holes.png","screens":[{"video":"ltx-intro-motionleap.mp4","shape":"phone","corners":[[57.28,71.5],[582.72,71.5],[582.72,1208.51],[57.28,1208.51]],"aspect":0.46212}]},"ltx-videoleap":{"size":[640,1280],"holes":"ltx-phone-holes.png","screens":[{"video":"ltx-intro-videoleap.mp4","shape":"phone","corners":[[57.28,71.5],[582.72,71.5],[582.72,1208.51],[57.28,1208.51]],"aspect":0.46212}]}};
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // unit square -> quad (Heckbert), returned as a CSS matrix3d for a box of w x h
  function mat(q, w, h) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
    return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`;
  }
  const grow = (q, px) => { const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4;
    return q.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy); return [x + (x - cx) / l * px, y + (y - cy) / l * px]; }); };
  // screen shapes from devices.py, in Blender units: width, corner radius, and the island / notch (w, h, centre from top)
  const SHAPE = { full: { sw: 3.02, r: 0.035, cut: [0.21, 0.07, 0.02, 0.03] }, phone: { sw: 0.671, r: 0.092, cut: [0.126, 0.037, 0.078, 0.0185] } };
  const all = [];
  document.querySelectorAll('.dev[data-dev]').forEach((el) => {
    const d = D[el.dataset.dev], k = parseFloat(el.style.width) / d.size[0];
    const boxes = [];
    d.screens.forEach((s) => {
      const vid = !!s.video, box = document.createElement('div'), im = vid ? document.createElement('video') : new Image();
      if (vid) { im.muted = true; im.loop = true; im.playsInline = true; im.preload = 'metadata'; im.src = 'mv/' + s.video; } else { im.src = 'mv/' + s.img; im.decoding = 'async'; }
      const ready = () => {
        const w = vid ? im.videoWidth : im.naturalWidth, h = w / s.aspect, sh = SHAPE[s.shape || ((s.img || s.video).includes('phone') ? 'phone' : 'full')], u = w / sh.sw;
        box.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;overflow:hidden;border-radius:${sh.r * u}px;transform-origin:0 0;background:#000;transform:${mat(s.corners.map(([x, y]) => [x * k, y * k]), w, h)}`;
        im.style.cssText = vid ? `display:block;width:${w}px;height:${h}px;object-fit:cover` : `display:block;width:${w}px;height:auto;will-change:transform`;
        const [cw, ch, cy, cr] = sh.cut, cut = document.createElement('div');
        cut.style.cssText = `position:absolute;left:${(w - cw * u) / 2}px;top:${(cy - ch / 2) * u}px;width:${cw * u}px;height:${ch * u}px;border-radius:${cr * u}px;background:#050506`;
        box.appendChild(cut);
        all.push({ el, im, s, h, vid });
      };
      if (vid) im.addEventListener('loadedmetadata', ready, { once: true }); else im.onload = ready;
      box.appendChild(im); boxes.push(box);
    });
    const top = new Image(); top.src = 'mv/' + (d.holes || `${el.dataset.dev}-devices-holes.png`);   // one phone render can frame several screens
    top.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    el.appendChild(top); boxes.forEach((b) => el.appendChild(b));   // sites over the black screens
  });
  const t0 = new Map();
  (function tick(now) {
    for (const o of all) {
      const on = o.el.closest('.sl')?.classList.contains('on');
      if (o.vid) { if (on && o.im.paused) o.im.play().catch(() => {}); if (!on && !o.im.paused) { o.im.pause(); o.im.currentTime = 0; } continue; }   // scroll recordings play as they are
      if (!on) { t0.delete(o.el); o.im.style.transform = ''; continue; }
      if (!t0.has(o.el)) t0.set(o.el, now);
      const t = (((now - t0.get(o.el)) / 1000) % o.s.loop) / o.s.loop;
      const sc = o.s.smax * (ss(0.1, 0.8, t) - ss(0.86, 0.98, t));
      o.im.style.transform = `translateY(${-(1 - o.s.f) * sc * o.h / o.s.f}px)`;
    }
    requestAnimationFrame(tick);
  })(performance.now());
})();
