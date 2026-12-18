/* ==========================================================================
   Priya Pandit — Portfolio scripts (vanilla JS, no dependencies)
   ========================================================================== */

/* --------------------------------------------------------------------------
   PROFILE LINKS — edit these. Leave a value empty ("") and every link that
   uses it shows as a visible "placeholder" instead of a broken link.
   -------------------------------------------------------------------------- */
const PROFILE = {
  github:   'https://github.com/panditpriya2006',
  linkedin: 'https://www.linkedin.com/in/priya-pandit-055029223',
  email:    'priya20061@gmail.com',
};

(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Profile links ---------------------------------------------------- */
  const prettyUrl = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

  document.querySelectorAll('[data-profile]').forEach((link) => {
    const key = link.dataset.profile;
    const value = (PROFILE[key] || '').trim();
    if (value) {
      link.href = key === 'email' ? `mailto:${value}` : value;
      link.classList.remove('is-placeholder');
      link.removeAttribute('aria-disabled');
    } else {
      link.removeAttribute('href');
      link.classList.add('is-placeholder');
      link.setAttribute('aria-disabled', 'true');
      link.title = `Placeholder — set PROFILE.${key} in script.js`;
    }
  });
  document.querySelectorAll('[data-profile-text]').forEach((el) => {
    const key = el.dataset.profileText;
    const value = (PROFILE[key] || '').trim();
    if (value) el.textContent = key === 'email' ? value : prettyUrl(value);
  });

  /* ---- Footer year ------------------------------------------------------ */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---- Navigation: scrolled state, mobile menu --------------------------- */
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  const toggleLabel = toggle.querySelector('.nav-toggle-label');

  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const setMenu = (open, { focusToggle = false } = {}) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
    if (!open && focusToggle) toggle.focus();
  };

  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false, { focusToggle: true });
  });
  // Keep keyboard focus inside the open mobile menu.
  nav.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !nav.classList.contains('is-open')) return;
    const focusables = [toggle, ...menu.querySelectorAll('a')];
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === first) { e.preventDefault(); focusables[1].focus(); }
    else if (e.shiftKey && active === focusables[1]) { e.preventDefault(); first.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  });
  window.matchMedia('(min-width: 921px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });

  /* ---- Active section in nav --------------------------------------------- */
  const navLinks = new Map(
    [...document.querySelectorAll('[data-nav-link]')].map((a) => [a.dataset.navLink, a])
  );
  const sections = [...document.querySelectorAll('[data-section]')];

  const setActive = (key) => {
    navLinks.forEach((a, k) => {
      const on = k === key;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };

  // The active section is the last one whose top has passed 40% of the viewport.
  let ticking = false;
  const updateActive = () => {
    ticking = false;
    const line = window.innerHeight * 0.4;
    let current = sections[0];
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= line) current = s;
    }
    // At the very bottom, the last section wins even if it is short.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = sections[sections.length - 1];
    }
    setActive(current.dataset.section);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
  }, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();

  /* ---- Reveal on scroll --------------------------------------------------- */
  const reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    // Stagger the hero's first paint.
    document.querySelectorAll('.hero .reveal').forEach((el, i) => el.style.setProperty('--d', `${i * 0.07}s`));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---- Looping project videos ---------------------------------------------
     Play only while on screen; with reduced motion, keep the poster frame. */
  document.querySelectorAll('video[data-autoplay]').forEach((video) => {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !reduceMotion.matches) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.25 }).observe(video);
  });

  /* ---- Project filters ----------------------------------------------------- */
  const filterButtons = document.querySelectorAll('.filter');
  const projects = document.querySelectorAll('.project[data-cat]');
  const status = document.getElementById('filter-status');
  const empty = document.querySelector('.filter-empty');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      projects.forEach((p) => {
        const match = f === 'all' || p.dataset.cat.split(/\s+/).includes(f);
        p.hidden = !match;
        if (match) {
          shown += 1;
          p.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-in'));
          if (p.classList.contains('reveal')) p.classList.add('is-in');
        }
      });
      empty.hidden = shown !== 0;
      status.textContent = `Showing ${shown} project${shown === 1 ? '' : 's'}${f === 'all' ? '' : ` in ${btn.textContent}`}.`;
    });
  });

  /* ---- Hero spike raster ---------------------------------------------------
     A small, original visualization: each row is a neuron; each tick a spike.
     Neurons fire at random (Poisson), and every few seconds a volley sweeps
     across the population, drawn in the accent colour. The pointer excites
     nearby neurons. Pauses when offscreen; static under reduced motion.
     ------------------------------------------------------------------------ */
  const canvas = document.querySelector('.raster-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const INK = css.getPropertyValue('--ink').trim() || '#22261F';
    const ACCENT = css.getPropertyValue('--accent').trim() || '#4E6B47';
    const SPEED = 46;          // px per second
    const BASE_RATE = 0.55;    // spikes per second per neuron

    let W = 0, H = 0, dpr = 1, rows = 0, rowH = 0;
    let neurons = [];
    let pointer = null;        // { x, y } in canvas px
    let nextVolley = 2.2;
    let volley = null;         // { t, origin, speed }
    let last = 0, raf = 0, visible = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width; H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = W < 600 ? 16 : 26;
      if (target !== rows) {
        rows = target;
        neurons = Array.from({ length: rows }, () => ({
          rate: BASE_RATE * (0.35 + Math.random() * 1.3),
          spikes: [],          // { x, hot }
          refractory: 0,
        }));
      }
      rowH = H / rows;
    };

    const fire = (n, hot) => {
      if (n.refractory > 0) return;
      n.spikes.push({ x: W + 2, hot });
      n.refractory = 0.06;
    };

    const step = (dt) => {
      const dx = SPEED * dt;

      // Volleys: a wave that travels across rows from a random origin.
      nextVolley -= dt;
      if (nextVolley <= 0 && !volley) {
        volley = { t: 0, origin: Math.floor(Math.random() * rows), speed: 55 + Math.random() * 40, done: new Set() };
        nextVolley = 4 + Math.random() * 4;
      }
      if (volley) {
        volley.t += dt;
        neurons.forEach((n, i) => {
          if (volley.done.has(i)) return;
          const reachAt = Math.abs(i - volley.origin) / volley.speed * 1.6;
          if (volley.t >= reachAt) {
            volley.done.add(i);
            if (Math.random() < 0.88) fire(n, true);
          }
        });
        if (volley.done.size === rows) volley = null;
      }

      neurons.forEach((n, i) => {
        n.refractory = Math.max(0, n.refractory - dt);
        if (Math.random() < n.rate * dt) fire(n, false);
        // The pointer stimulates nearby neurons: they fire right under the
        // cursor (in the accent colour), so the response is visible where you move.
        if (pointer && pointer.x > 0 && pointer.x < W) {
          const d = Math.abs((i + 0.5) * rowH - pointer.y) / rowH;
          const drive = 16 * Math.exp(-(d * d) / 5);
          if (Math.random() < drive * dt) {
            n.spikes.push({ x: pointer.x + (Math.random() - 0.5) * 18, hot: true });
          }
        }
        for (const s of n.spikes) s.x -= dx;
        n.spikes = n.spikes.filter((s) => s.x > -2);
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const tick = Math.max(4, rowH * 0.62);
      const fade = W * 0.18;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'butt';
      neurons.forEach((n, i) => {
        const cy = (i + 0.5) * rowH;
        for (const s of n.spikes) {
          const a = s.x < fade ? Math.max(0, s.x / fade) : 1;
          ctx.globalAlpha = a * (s.hot ? 1 : 0.72);
          ctx.strokeStyle = s.hot ? ACCENT : INK;
          ctx.beginPath();
          ctx.moveTo(Math.round(s.x) + 0.5, cy - tick / 2);
          ctx.lineTo(Math.round(s.x) + 0.5, cy + tick / 2);
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
    };

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (raf || reduceMotion.matches || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    // Pre-fill the raster so it never starts empty.
    const prefill = () => {
      const steps = Math.ceil(W / SPEED / (1 / 30));
      for (let k = 0; k < steps; k++) step(1 / 30);
      draw();
    };

    resize();
    prefill();

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const oldW = W;
        resize();
        if (Math.abs(W - oldW) > 1) prefill(); else draw();
      }, 120);
    });

    // With "reduce motion" on, nothing scrolls; spikes still appear in place
    // under the cursor so the figure responds without moving.
    let stillQueued = false;
    const stimulateStill = () => {
      stillQueued = false;
      if (!pointer) return;
      neurons.forEach((n, i) => {
        const d = Math.abs((i + 0.5) * rowH - pointer.y) / rowH;
        if (Math.random() < 0.9 * Math.exp(-(d * d) / 5)) {
          n.spikes.push({ x: pointer.x + (Math.random() - 0.5) * 18, hot: true });
          const hot = n.spikes.filter((s) => s.hot);
          if (hot.length > 14) n.spikes.splice(n.spikes.indexOf(hot[0]), 1);
        }
      });
      draw();
    };

    const setPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (reduceMotion.matches && !stillQueued) { stillQueued = true; requestAnimationFrame(stimulateStill); }
    };
    canvas.addEventListener('pointermove', setPointer);
    canvas.addEventListener('pointerdown', setPointer);
    canvas.addEventListener('pointerleave', () => { pointer = null; });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        visible ? start() : stop();
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    reduceMotion.addEventListener('change', () => (reduceMotion.matches ? stop() : start()));

    start();
  }
})();
