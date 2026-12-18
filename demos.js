/* ==========================================================================
   Interactive figures (vanilla JS, no dependencies)
   Fig. 1  Hierarchical spike routing     (Research)
   Fig. 2  Semantic clustering threshold  (Projects → Semantic Clustering)
   Fig. 3  Cel shading + inverted hull    (Projects → Computer Graphics)
   Fig. 4  JSON Schema validation         (Projects → Boeing)
   Each figure is an original illustration of a concept, not project output.
   ========================================================================== */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const rootStyle = getComputedStyle(document.documentElement);
  const cssVar = (name, fallback) => rootStyle.getPropertyValue(name).trim() || fallback;
  /** '#RRGGBB' → [r, g, b] (for per-pixel rendering). */
  const rgbOf = (name, fallback) => {
    const hex = cssVar(name, fallback).replace('#', '');
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  };

  /** Runs frame(dt, now) every animation frame, only while `el` is on screen. */
  function whileVisible(el, frame) {
    let raf = 0, visible = false, last = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      frame(dt, now);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf || !visible || document.hidden || reduceMotion.matches) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visible ? start() : stop();
    }).observe(el);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    reduceMotion.addEventListener('change', () => (reduceMotion.matches ? stop() : start()));
  }

  function onResize(fn) {
    let t = 0;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fn, 120); });
  }

  /* ------------------------------------------------------------------------
     Fig. 1 — Hierarchical spike routing
     16 cores in 4 groups, a router per group, one top router. A spike either
     stays local, hops through its group router, or climbs to the top router.
     ------------------------------------------------------------------------ */
  (function routing() {
    const canvas = document.querySelector('.route-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const fireBtn = document.querySelector('.route-fire');
    const C = {
      bg: cssVar('--night-2', '#272C26'),
      line: cssVar('--night-rule', '#3B4237'),
      ink: cssVar('--night-ink', '#E8ECE2'),
      ink2: cssVar('--night-ink-2', '#A8B2A0'),
      accent: cssVar('--night-accent', '#A9C09B'),
    };
    const GROUPS = 4, PER = 4, N = GROUPS * PER;
    let W = 0, H = 0, L = null;
    const packets = [];
    const flash = new Map();   // node key -> 0..1
    let spawnIn = 0.4;

    function layout() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const padX = W * 0.07, usable = W - padX * 2, groupW = usable / GROUPS;
      const nodes = { t: { x: W / 2, y: H * 0.17 } };
      for (let g = 0; g < GROUPS; g++) {
        const mx = padX + groupW * (g + 0.5);
        nodes['m' + g] = { x: mx, y: H * 0.45 };
        for (let c = 0; c < PER; c++) {
          nodes['c' + (g * PER + c)] = { x: mx + (c - (PER - 1) / 2) * (groupW * 0.82 / PER), y: H * 0.74 };
        }
      }
      L = { nodes, size: Math.min(groupW * 0.82 / PER * 0.68, H * 0.11) };
    }

    const groupOf = (i) => Math.floor(i / PER);
    function send(from, to) {
      flash.set('c' + from, 1);
      if (from === to) return;                      // local spike: stays in the core
      const path = ['c' + from, 'm' + groupOf(from)];
      if (groupOf(from) !== groupOf(to)) path.push('t', 'm' + groupOf(to));
      path.push('c' + to);
      packets.push({ path, seg: 0, u: 0 });
    }
    function randomSpike(from = Math.floor(Math.random() * N)) {
      const r = Math.random();
      let to = from;
      if (r > 0.35 && r < 0.72) {                   // same group, another core
        const g = groupOf(from);
        do { to = g * PER + Math.floor(Math.random() * PER); } while (to === from);
      } else if (r >= 0.72) {                       // another group
        do { to = Math.floor(Math.random() * N); } while (groupOf(to) === groupOf(from));
      }
      send(from, to);
    }

    function step(dt) {
      spawnIn -= dt;
      if (spawnIn <= 0) { randomSpike(); spawnIn = 0.16 + Math.random() * 0.36; }
      const speed = Math.max(140, H * 0.9);
      for (let k = packets.length - 1; k >= 0; k--) {
        const p = packets[k];
        const a = L.nodes[p.path[p.seg]], b = L.nodes[p.path[p.seg + 1]];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        p.u += (speed * dt) / len;
        while (p.u >= 1) {
          p.u -= 1; p.seg += 1;
          flash.set(p.path[p.seg], 1);
          if (p.seg >= p.path.length - 1) { packets.splice(k, 1); break; }
        }
      }
      flash.forEach((v, key) => { const n = v - dt * 2.2; n <= 0 ? flash.delete(key) : flash.set(key, n); });
    }

    function draw() {
      const { nodes, size } = L;
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);

      // edges
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let g = 0; g < GROUPS; g++) {
        const m = nodes['m' + g];
        ctx.moveTo(m.x, m.y); ctx.lineTo(nodes.t.x, nodes.t.y);
        for (let c = 0; c < PER; c++) {
          const n = nodes['c' + (g * PER + c)];
          ctx.moveTo(n.x, n.y - size / 2); ctx.lineTo(m.x, m.y);
        }
      }
      ctx.stroke();

      // routers
      const router = (key, r) => {
        const n = nodes[key], f = flash.get(key) || 0;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = C.bg; ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = f > 0 ? C.accent : C.ink2;
        ctx.stroke();
        if (f > 0) {
          ctx.beginPath(); ctx.arc(n.x, n.y, r * 0.45, 0, Math.PI * 2);
          ctx.globalAlpha = f; ctx.fillStyle = C.accent; ctx.fill(); ctx.globalAlpha = 1;
        }
      };
      router('t', Math.max(6, size * 0.32));
      for (let g = 0; g < GROUPS; g++) router('m' + g, Math.max(4.5, size * 0.24));

      // cores, each a small grid of neurons
      for (let i = 0; i < N; i++) {
        const n = nodes['c' + i], f = flash.get('c' + i) || 0, s = size;
        const x = n.x - s / 2, y = n.y - s / 2;
        if (f > 0) { ctx.globalAlpha = f * 0.28; ctx.fillStyle = C.accent; ctx.fillRect(x, y, s, s); ctx.globalAlpha = 1; }
        ctx.strokeStyle = f > 0 ? C.accent : C.ink2;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(s), Math.round(s));
        const dot = Math.max(1.2, s * 0.06);
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
          const lit = f > 0 && ((a * 3 + b + i) % 3 === 0);
          ctx.fillStyle = lit ? C.ink : C.line;
          ctx.fillRect(x + s * (0.25 + a * 0.25) - dot / 2, y + s * (0.25 + b * 0.25) - dot / 2, dot, dot);
        }
      }

      // packets
      ctx.fillStyle = C.accent;
      for (const p of packets) {
        const a = nodes[p.path[p.seg]], b = nodes[p.path[p.seg + 1]];
        const x = a.x + (b.x - a.x) * p.u, y = a.y + (b.y - a.y) * p.u;
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }

      // labels
      ctx.font = `400 ${W < 480 ? 9 : 10.5}px "Geist Mono", ui-monospace, monospace`;
      ctx.fillStyle = C.ink2;
      ctx.textAlign = 'center';
      ctx.fillText('TOP ROUTER', nodes.t.x, nodes.t.y - Math.max(6, size * 0.32) - 9);
      ctx.fillText('16 CORES · EACH A POPULATION OF NEURONS', W / 2, nodes.c0.y + size / 2 + 22);
      ctx.textAlign = 'left';
      ctx.fillText('GROUP ROUTERS', W * 0.07 - 2, nodes.m0.y - Math.max(4.5, size * 0.24) - 12);
    }

    // Click a core to fire it (sends several spikes to random targets).
    function coreAt(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const x = clientX - r.left, y = clientY - r.top, s = L.size * 0.75 + 6;
      for (let i = 0; i < N; i++) {
        const n = L.nodes['c' + i];
        if (Math.abs(x - n.x) < s && Math.abs(y - n.y) < s) return i;
      }
      return -1;
    }
    const burst = (i) => { for (let k = 0; k < 4; k++) randomSpike(i); if (reduceMotion.matches) { step(0.25); draw(); } };
    canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = coreAt(e.clientX, e.clientY) >= 0 ? 'pointer' : 'default'; });
    canvas.addEventListener('click', (e) => { const i = coreAt(e.clientX, e.clientY); if (i >= 0) burst(i); });
    fireBtn?.addEventListener('click', () => burst(Math.floor(Math.random() * N)));

    layout();
    for (let k = 0; k < 40; k++) step(1 / 30);       // start mid-activity
    draw();
    onResize(() => { layout(); draw(); });
    whileVisible(canvas, (dt) => { step(dt); draw(); });
  })();

  /* ------------------------------------------------------------------------
     Fig. 2 — Semantic clustering: cut a merge tree at a similarity threshold
     Toy data. Similarities are hand-set, not model output.
     ------------------------------------------------------------------------ */
  (function clustering() {
    const svg = document.querySelector('.dendro');
    const range = document.getElementById('sim-threshold');
    const out = document.getElementById('sim-out');
    const list = document.querySelector('.cluster-out');
    if (!svg || !range) return;

    const NS = 'http://www.w3.org/2000/svg';
    const leaves = ['car', 'automobile', 'vehicle', 'NYC', 'New York City', 'Manhattan', 'happy', 'joyful', 'cheerful'];
    // [childA, childB, similarity]; leaves are 0–8, merge k becomes node 9 + k.
    const merges = [
      [0, 1, 0.92], [6, 7, 0.90], [3, 4, 0.88], [10, 8, 0.84],
      [9, 2, 0.79], [11, 5, 0.68], [13, 14, 0.34], [15, 12, 0.24],
    ];
    const PALETTE = [
      cssVar('--accent', '#4E6B47'), cssVar('--data-2', '#3D6E80'), cssVar('--data-3', '#8A6330'),
      cssVar('--data-4', '#6E557A'), cssVar('--data-5', '#3F7366'),
    ];
    const MUTED = cssVar('--rule-2', '#A9B49F');

    // The viewBox follows the rendered width, so 13px text stays 13px on phones.
    let VB_W, VB_H, X0, X1, pos, elbows, dots, cut, cutLabel;
    const LABEL_X = 112, ROW = 30, TOP = 26, SMIN = 0.2, SMAX = 1;
    const xOf = (s) => X0 + ((SMAX - s) / (SMAX - SMIN)) * (X1 - X0);
    const sOf = (x) => SMAX - ((x - X0) / (X1 - X0)) * (SMAX - SMIN);

    const el = (tag, attrs, parent = svg) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      parent.appendChild(n);
      return n;
    };

    function build() {
    svg.textContent = '';
    VB_W = Math.round(Math.min(600, Math.max(330, svg.getBoundingClientRect().width || 600)));
    VB_H = TOP + ROW * (leaves.length - 1) + 34;
    X0 = LABEL_X + 18; X1 = VB_W - 8;
    svg.setAttribute('viewBox', `0 0 ${VB_W} ${VB_H}`);
    pos = leaves.map((_, i) => ({ x: X0, y: TOP + i * ROW }));
    merges.forEach(([a, b, s]) => pos.push({ x: xOf(s), y: (pos[a].y + pos[b].y) / 2 }));

    // axis
    el('line', { x1: X0, x2: X1, y1: VB_H - 18, y2: VB_H - 18, stroke: MUTED, 'stroke-width': 1 });
    [1, 0.8, 0.6, 0.4, 0.2].forEach((s) => {
      el('line', { x1: xOf(s), x2: xOf(s), y1: VB_H - 21, y2: VB_H - 15, stroke: MUTED });
      const t = el('text', { x: xOf(s), y: VB_H - 2, 'text-anchor': s === 1 ? 'start' : s === 0.2 ? 'end' : 'middle', class: 'd-axis' });
      t.textContent = s.toFixed(1);
    });

    elbows = merges.map(([a, b], k) => {
      const m = pos[9 + k], A = pos[a], B = pos[b];
      return el('path', { d: `M${A.x},${A.y} H${m.x} V${B.y} H${B.x}`, fill: 'none', 'stroke-width': 1.6 });
    });
    dots = leaves.map((_, i) => el('circle', { cx: LABEL_X + 8, cy: pos[i].y, r: 4 }));
    leaves.forEach((name, i) => {
      const t = el('text', { x: LABEL_X, y: pos[i].y + 4.5, 'text-anchor': 'end' });
      t.textContent = name;
    });
    cut = el('line', { y1: 6, y2: VB_H - 18, stroke: PALETTE[0], 'stroke-width': 1.25, 'stroke-dasharray': '4 3' });
    cutLabel = el('text', { y: 12, class: 'd-cut-label' });
    }

    function update() {
      const t = parseFloat(range.value);
      out.textContent = t.toFixed(2);

      // Union nodes whose merge similarity clears the threshold.
      const parent = Array.from({ length: leaves.length + merges.length }, (_, i) => i);
      const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
      merges.forEach(([a, b, s], k) => {
        if (s >= t) { const ra = find(a); parent[find(b)] = ra; parent[9 + k] = ra; }
      });

      const groups = new Map();
      leaves.forEach((_, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
      const color = new Map();
      let c = 0;
      groups.forEach((members, root) => { if (members.length > 1) color.set(root, PALETTE[c++ % PALETTE.length]); });

      merges.forEach(([, , s], k) => {
        elbows[k].setAttribute('stroke', s >= t ? color.get(find(9 + k)) : MUTED);
      });
      leaves.forEach((_, i) => dots[i].setAttribute('fill', color.get(find(i)) || MUTED));
      const x = xOf(t);
      cut.setAttribute('x1', x); cut.setAttribute('x2', x);
      cutLabel.setAttribute('x', x + (x > VB_W - 70 ? -6 : 6));
      cutLabel.setAttribute('text-anchor', x > VB_W - 70 ? 'end' : 'start');
      cutLabel.textContent = `cut at ${t.toFixed(2)}`;

      list.textContent = '';
      let id = 0;
      const singles = [];
      groups.forEach((members, root) => {
        if (members.length < 2) { singles.push(leaves[members[0]]); return; }
        const li = document.createElement('li');
        li.style.setProperty('--c', color.get(root));
        const b = document.createElement('b');
        b.textContent = `cluster_id ${id++}`;
        li.append(b, members.map((m) => leaves[m]).join(' · '));
        list.appendChild(li);
      });
      if (singles.length) {
        const li = document.createElement('li');
        li.className = 'is-single';
        li.textContent = `unclustered: ${singles.join(' · ')}`;
        list.appendChild(li);
      }
    }

    // Drag on the tree to move the cut.
    let dragging = false;
    const setFromPointer = (e) => {
      const p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      const { x } = p.matrixTransform(svg.getScreenCTM().inverse());
      const s = Math.min(+range.max, Math.max(+range.min, sOf(x)));
      range.value = s.toFixed(2);
      update();
    };
    svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); setFromPointer(e); });
    svg.addEventListener('pointermove', (e) => { if (dragging) setFromPointer(e); });
    svg.addEventListener('pointerup', () => { dragging = false; });
    svg.addEventListener('pointercancel', () => { dragging = false; });
    range.addEventListener('input', update);
    build();
    update();
    let lastW = VB_W;
    onResize(() => {
      const w = Math.round(Math.min(600, Math.max(330, svg.getBoundingClientRect().width || 600)));
      if (w !== lastW) { lastW = w; build(); update(); }
    });
  })();

  /* ------------------------------------------------------------------------
     Fig. 3 — Cel shading and inverted-hull outlines, per-pixel in 2D canvas
     Spheres are ray-cast orthographically. The outline is a faithful
     inverted hull: each sphere's enlarged copy contributes only its BACK
     face, depth-tested against everything else.
     ------------------------------------------------------------------------ */
  (function celShading() {
    const canvas = document.querySelector('.cel-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const outlineBox = document.querySelector('.cel-outline');
    const radios = document.querySelectorAll('input[name="cel-bands"]');

    const BG = rgbOf('--stage', '#E8ECE2'), INK = rgbOf('--ink', '#22261F'), HIGHLIGHT = rgbOf('--shape-highlight', '#F7F9F3');
    const spheres = [
      { x: -0.10, y: 0.06, z: 0.00, r: 0.62, c: rgbOf('--shape-1', '#7F9C73') },
      { x: 0.47, y: -0.36, z: 0.55, r: 0.22, c: rgbOf('--shape-2', '#C49A5B') },
      { x: -0.55, y: -0.47, z: 0.45, r: 0.13, c: rgbOf('--shape-3', '#EEF1EA') },
    ];
    const HULL = 0.034;

    let W = 0, H = 0, img = null, unit = 1;
    let light = { x: -0.55, y: -0.65 };
    let lastInput = -Infinity, angle = 2.4, dirty = true, lastRender = 0;
    let maxW = 720, slowFrames = 0;   // resolution adapts to the device's speed

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(1, Math.round(Math.min(r.width * scale, maxW)));
      H = Math.max(1, Math.round(W * (r.height / r.width)));
      canvas.width = W; canvas.height = H;
      img = ctx.createImageData(W, H);
      unit = Math.min(W, H) / 2.1;
      dirty = true;
      render();
    }

    function render() {
      if (!img) return;
      const t0 = performance.now();
      const bands = Number([...radios].find((r) => r.checked)?.value ?? 3);
      const outline = outlineBox ? outlineBox.checked : true;
      let lx = light.x, ly = light.y, lz = 0.8;
      const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
      let hx = lx, hy = ly, hz = lz + 1;                // Blinn half-vector, viewer at +z
      const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;

      const d = img.data;
      const cx = W / 2, cy = H / 2;
      let o = 0;
      for (let py = 0; py < H; py++) {
        const wy = (py + 0.5 - cy) / unit;
        for (let px = 0; px < W; px++, o += 4) {
          const wx = (px + 0.5 - cx) / unit;
          let bestZ = -Infinity, kind = 0, hit = null, nx = 0, ny = 0, nz = 0;
          for (let k = 0; k < spheres.length; k++) {
            const s = spheres[k];
            const dx = wx - s.x, dy = wy - s.y, d2 = dx * dx + dy * dy;
            if (outline) {
              const rh = s.r + HULL;
              if (d2 < rh * rh) {
                const zb = s.z - Math.sqrt(rh * rh - d2); // back face of the hull
                if (zb > bestZ) { bestZ = zb; kind = 2; }
              }
            }
            if (d2 < s.r * s.r) {
              const sq = Math.sqrt(s.r * s.r - d2);
              const zf = s.z + sq;                        // front face of the shape
              if (zf > bestZ) { bestZ = zf; kind = 1; hit = s; nx = dx / s.r; ny = dy / s.r; nz = sq / s.r; }
            }
          }
          let r, g, b;
          if (kind === 0) { [r, g, b] = BG; }
          else if (kind === 2) { [r, g, b] = INK; }
          else {
            const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
            const ndh = Math.max(0, nx * hx + ny * hy + nz * hz);
            let shade, spec;
            if (bands > 0) {
              const level = Math.min(bands - 1, Math.floor(diff * bands));
              shade = 0.36 + 0.64 * (level / (bands - 1));
              spec = ndh > 0.97 ? 1 : 0;
            } else {
              shade = 0.36 + 0.64 * diff;
              spec = Math.pow(ndh, 60) * 0.8;
            }
            r = hit.c[0] * shade; g = hit.c[1] * shade; b = hit.c[2] * shade;
            if (spec) { r += (HIGHLIGHT[0] - r) * spec; g += (HIGHLIGHT[1] - g) * spec; b += (HIGHLIGHT[2] - b) * spec; }
          }
          d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      dirty = false;
      lastRender = performance.now();
      // On slow devices, drop resolution (CSS scales the canvas back up).
      if (lastRender - t0 > 14 && ++slowFrames > 3 && maxW > 320) {
        slowFrames = 0;
        maxW = Math.round(maxW * 0.75);
        requestAnimationFrame(resize);
      }
    }

    const setLight = (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.width / r.width;
      light = {
        x: ((e.clientX - r.left) * sx - W / 2) / unit * 1.3,
        y: ((e.clientY - r.top) * sx - H / 2) / unit * 1.3,
      };
      lastInput = performance.now();
      dirty = true;
      if (reduceMotion.matches) render();
    };
    canvas.addEventListener('pointermove', setLight);
    canvas.addEventListener('pointerdown', setLight);
    const rerender = () => { dirty = true; render(); };
    radios.forEach((r) => r.addEventListener('change', rerender));
    outlineBox?.addEventListener('change', rerender);

    resize();
    onResize(resize);
    // Gently orbit the light when nobody is steering it.
    whileVisible(canvas, (dt, now) => {
      if (now - lastInput > 2500) {
        angle += dt * 0.6;
        light = { x: Math.cos(angle) * 0.9, y: -0.3 + Math.sin(angle) * 0.6 };
        if (now - lastRender < 33) return;          // idle orbit: ~30 fps is plenty
        dirty = true;
      }
      if (dirty) render();
    });
  })();

  /* ------------------------------------------------------------------------
     Fig. 4 — JSON Schema validation with AJV-style messages
     A tiny validator for the keywords used by the toy schema below.
     ------------------------------------------------------------------------ */
  (function validator() {
    const input = document.getElementById('v-input');
    const result = document.querySelector('.v-result');
    const schemaEl = document.querySelector('.v-schema');
    if (!input || !result || !schemaEl) return;

    const schema = {
      type: 'object',
      required: ['partNumber', 'quantity', 'status'],
      properties: {
        partNumber: { type: 'string', pattern: '^[A-Z]{2}-\\d{4}$' },
        quantity: { type: 'integer', minimum: 1 },
        status: { enum: ['open', 'shipped', 'closed'] },
      },
      additionalProperties: false,
    };
    const examples = {
      bad: { partNumber: 'ab-12', quantity: 0, status: 'pending', note: 'rush' },
      good: { partNumber: 'AB-1234', quantity: 12, status: 'shipped' },
    };

    const escapeHtml = (str) => str.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    schemaEl.innerHTML = escapeHtml(JSON.stringify(schema, null, 2))
      .replace(/&quot;([^&]+?)&quot;:/g, '<span class="v-key">&quot;$1&quot;</span>:');

    const typeOf = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : Number.isInteger(x) ? 'integer' : typeof x);

    function validate(s, data, path = '') {
      const errors = [];
      const err = (msg) => errors.push(path ? `${path} ${msg}` : msg);
      if (s.type) {
        const t = typeOf(data);
        if (!(t === s.type || (s.type === 'number' && t === 'integer'))) { err(`must be ${s.type}`); return errors; }
      }
      if (s.enum && !s.enum.includes(data)) err('must be equal to one of the allowed values');
      if (typeof s.minimum === 'number' && typeof data === 'number' && data < s.minimum) err(`must be >= ${s.minimum}`);
      if (s.pattern && typeof data === 'string' && !new RegExp(s.pattern, 'u').test(data)) err(`must match pattern "${s.pattern}"`);
      if (s.type === 'object') {
        for (const key of s.required || []) if (!(key in data)) err(`must have required property '${key}'`);
        if (s.additionalProperties === false) {
          for (const key of Object.keys(data)) if (!(key in (s.properties || {}))) err(`must NOT have additional properties ('${key}')`);
        }
        for (const [key, sub] of Object.entries(s.properties || {})) {
          if (key in data) errors.push(...validate(sub, data[key], `${path}/${key}`));
        }
      }
      return errors;
    }

    function run() {
      result.textContent = '';
      const p = document.createElement('p');
      p.style.margin = '0';
      let data;
      try { data = JSON.parse(input.value); }
      catch (e) {
        p.className = 'v-bad';
        p.textContent = `✕ Not valid JSON: ${e.message}`;
        result.appendChild(p);
        return;
      }
      const errors = validate(schema, data);
      if (!errors.length) {
        p.className = 'v-ok';
        p.textContent = '✓ Valid: the data passes the schema.';
        result.appendChild(p);
        return;
      }
      p.className = 'v-bad';
      p.textContent = `${errors.length} error${errors.length === 1 ? '' : 's'}:`;
      const ul = document.createElement('ul');
      errors.forEach((msg) => { const li = document.createElement('li'); li.textContent = msg; ul.appendChild(li); });
      result.append(p, ul);
    }

    const load = (name) => { input.value = JSON.stringify(examples[name], null, 2); run(); };
    document.querySelectorAll('[data-example]').forEach((b) => b.addEventListener('click', () => load(b.dataset.example)));
    input.addEventListener('input', run);
    load('bad');
  })();
})();
