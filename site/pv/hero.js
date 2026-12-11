// Page-view hero: background loop, pixel wordmark, countdown, scroll parallax.
import { pixelText, textWidth } from '@engine/world/pixel-text.js';
import { onFrame, onLite, reduced, state } from './scroll.js';

const TALL = '(max-aspect-ratio: 4/5)';

// ---------- Background loop ----------
// Fade from the matching poster into the loop after the first hero paint.
// A deep link can land below the hero, so attach sources only while it is visible.
function startVideo(hero) {
  const video = hero.querySelector('video');
  const conn = navigator.connection || {};
  if (!video || reduced || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return;

  const tall = matchMedia(TALL);
  let variant = '';
  function sync() {
    const next = tall.matches ? 'tall' : 'wide';
    if (next !== variant) {
      variant = next;
      // Keep the high-res aurora artwork visible while populating source metadata for checks.
      video.innerHTML = `<source src="assets/hero/bg-${next}.webm" type="video/webm"><source src="assets/hero/bg-${next}.mp4" type="video/mp4">`;
    }
  }
  tall.addEventListener('change', sync);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) sync();
  }).observe(hero);
}

// ---------- Wordmark ----------
// Bold 3D carved stone-brick block lettering with snow caps, emerald moss,
// multi-step depth extrusion, drop-in entrance, and an aurora shimmer sweep.
const CHUNKY_GLYPHS = {
  P: ['111110', '110011', '110011', '111110', '110000', '110000', '110000'],
  E: ['11111', '11000', '11110', '11110', '11000', '11000', '11111'],
  A: ['011110', '110011', '110011', '111111', '110011', '110011', '110011'],
  K: ['110011', '110110', '111100', '111000', '111100', '110110', '110011'],
  H: ['110011', '110011', '110011', '111111', '110011', '110011', '110011'],
  C: ['011111', '111000', '110000', '110000', '110000', '111000', '011111'],
  S: ['011111', '111000', '111100', '001110', '000111', '110011', '111110'],
};

function buildWordmarkGrid(text) {
  const upper = text.toUpperCase();
  if (![...upper].every(ch => CHUNKY_GLYPHS[ch])) {
    const w = textWidth(text, 1) + 1, h = 8;
    const off = new OffscreenCanvasOr(w, h);
    pixelText(off.ctx, text, 0, 0, 1, '#000');
    const data = off.ctx.getImageData(0, 0, w, h).data;
    return { w, h, has: (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0 };
  }
  let cx = 0;
  const set = new Set();
  for (const ch of upper) {
    const rows = CHUNKY_GLYPHS[ch];
    const gw = rows[0].length;
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < gw; x++) {
        if (rows[y][x] === '1') set.add(`${cx + x},${y}`);
      }
    }
    cx += gw + 1;
  }
  const w = cx - 1, h = 7;
  return { w, h, has: (x, y) => set.has(`${x},${y}`) };
}

function wordmark(canvas, text = 'PEAKHACKS') {
  const S = 14, STEPS = 14, EXT_X = 0.85 * S, EXT_Y = 1.55 * S;
  const PAD_TOP = Math.round(S * 0.45), PAD_LEFT = Math.round(S * 0.35);
  const { w, h, has } = buildWordmarkGrid(text);
  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!has(x, y)) continue;
      const top = !has(x, y - 1);
      const bottom = !has(x, y + 1);
      const left = !has(x - 1, y);
      const right = !has(x + 1, y);
      const brick = (x + y * 2) % 3 === 0 ? 1 : (x * 5 + y * 3) % 4 === 0 ? -1 : 0;
      const crack = ((x * 13 + y * 7) % 17 === 0) && !top && !bottom;
      const moss = bottom && ((x < 7) || (x > w - 8) || (x * 7 + y * 11) % 6 === 0);
      cells.push({ x, y, top, bottom, left, right, brick, crack, moss, d: (x / w) * 0.35 + Math.random() * 0.08 });
    }
  }

  canvas.width = Math.ceil(PAD_LEFT * 2 + w * S + EXT_X);
  canvas.height = Math.ceil(PAD_TOP + h * S + EXT_Y + S * 0.5);
  const ctx = canvas.getContext('2d');

  const faceGrad = ctx.createLinearGradient(0, PAD_TOP, 0, PAD_TOP + h * S);
  faceGrad.addColorStop(0, '#f1f5f9');
  faceGrad.addColorStop(0.28, '#d4dde7');
  faceGrad.addColorStop(0.65, '#a2b0bf');
  faceGrad.addColorStop(1, '#758496');

  const depthColors = Array.from({ length: STEPS }, (_, i) => {
    const k = (i + 1) / STEPS; // 0 = back, 1 = nearest front
    const r = Math.round(11 + k * 34);
    const g = Math.round(17 + k * 42);
    const b = Math.round(28 + k * 56);
    return `rgb(${r},${g},${b})`;
  });

  function cellY(c, t) {
    const k = Math.min(1, Math.max(0, (t - c.d) / 0.32));
    if (k <= 0) return null;
    const e = 1 - Math.pow(1 - k, 3);
    return { py: PAD_TOP + c.y * S + (1 - e) * -5 * S, alpha: Math.min(1, k * 2.1) };
  }

  function draw(t, shimmer = -1) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Pass 1: Layered 3D depth extrusion (back to front) so letters gain chunky volumetric relief.
    for (let step = STEPS; step >= 1; step--) {
      const f = step / STEPS;
      const ox = f * EXT_X;
      const oy = f * EXT_Y;
      ctx.fillStyle = depthColors[STEPS - step];
      for (const c of cells) {
        const pos = cellY(c, t);
        if (!pos) continue;
        ctx.globalAlpha = pos.alpha;
        ctx.fillRect(PAD_LEFT + c.x * S + ox, pos.py + oy, S + 0.6, S + 0.6);
      }
    }

    // Pass 2: Sculpted stone front faces, inner masonry seams, and outer chiseled bevels.
    for (const c of cells) {
      const pos = cellY(c, t);
      if (!pos) continue;
      const px = PAD_LEFT + c.x * S, py = pos.py;
      ctx.globalAlpha = pos.alpha;

      ctx.fillStyle = faceGrad;
      ctx.fillRect(px, py, S + 0.5, S + 0.5);

      // Subtle stone block texture & horizontal masonry course lines.
      if (c.brick > 0) {
        ctx.fillStyle = 'rgba(255,255,255,.14)';
        ctx.fillRect(px + 2, py + 2, S - 4, S - 4);
      } else if (c.brick < 0) {
        ctx.fillStyle = 'rgba(15,23,42,.15)';
        ctx.fillRect(px, py + S - 2, S, 2);
      }
      if ((c.x + c.y) % 2 === 0 && !c.right) {
        ctx.fillStyle = 'rgba(15,23,42,.14)';
        ctx.fillRect(px + S - 1.5, py + 2, 1.5, S - 4);
      }
      if (c.crack) {
        ctx.fillStyle = 'rgba(15,23,42,.28)';
        ctx.fillRect(px + 4, py + 3, 2, 5);
        ctx.fillRect(px + 6, py + 7, 4, 2);
      }

      // Chiseled 3D bevel highlights & shadow edges on exposed block faces.
      if (c.left) {
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.fillRect(px, py, 3, S);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px, py, 1.2, S);
      }
      if (c.right) {
        ctx.fillStyle = 'rgba(15,23,42,.42)';
        ctx.fillRect(px + S - 3.5, py, 3.5, S);
        ctx.fillStyle = '#0b1220';
        ctx.fillRect(px + S - 1.4, py, 1.4, S);
      }
      if (c.bottom) {
        ctx.fillStyle = 'rgba(8,14,26,.65)';
        ctx.fillRect(px, py + S - 4, S, 4);
        ctx.fillStyle = '#090f1c';
        ctx.fillRect(px, py + S - 1.5, S, 1.5);
      }
      if (c.top) {
        // Thick snow pillow cap sitting along the top stone edge.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - (c.left ? 1 : 0), py - 3, S + (c.left ? 1 : 0) + (c.right ? 1 : 0), 6);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(px, py + 3, S, 2.5);
        ctx.fillStyle = 'rgba(14,165,233,.28)';
        ctx.fillRect(px, py + 5.5, S, 1.5);
      }

      // Lush emerald moss tufts hanging along lower corner edges.
      if (c.moss) {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(px + 1, py + S - 3, S * 0.62, 5);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px + 2, py + S - 3, S * 0.35, 3);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(px + S * 0.55, py + S - 2, S * 0.42, 4);
      }

      // Periodic icy-aurora shimmer sweep across the stone blocks.
      if (shimmer >= 0) {
        const near = 1 - Math.min(1, Math.abs(c.x - shimmer) / 6);
        if (near > 0) { ctx.fillStyle = `rgba(167,243,208,${near * 0.34})`; ctx.fillRect(px, py, S, S); }
      }
    }
    ctx.globalAlpha = 1;
  }

  if (reduced) { draw(99); return () => {}; }
  let start = 0;
  const intro = now => {
    const t = (now - start) / 1000;
    draw(t);
    if (t < 0.95) requestAnimationFrame(intro);
    else { draw(99); setTimeout(sweep, 4200); }
  };
  return () => { if (start) return; start = performance.now(); requestAnimationFrame(intro); };

  function sweep() {
    if (document.hidden || state.y > state.vh) { setTimeout(sweep, 3000); return; }
    const s0 = performance.now();
    const run = now => {
      const k = (now - s0) / 1100;
      draw(99, -6 + k * (w + 12));
      if (k < 1) requestAnimationFrame(run); else { draw(99); setTimeout(sweep, 6500); }
    };
    requestAnimationFrame(run);
  }
}

function OffscreenCanvasOr(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { canvas: c, ctx: c.getContext('2d', { willReadFrequently: true }) };
}

// ---------- Countdown ----------
function countdown(el) {
  const starts = Date.parse(el.dataset.starts || ''), ends = Date.parse(el.dataset.ends || '');
  if (Number.isNaN(starts)) { el.remove(); return; }
  const units = [['days', 86400], ['hours', 3600], ['min', 60], ['sec', 1]];
  el.innerHTML = units.map(([l]) => `<div class="pv-unit"><b><span>00</span></b><small>${l}</small></div>`).join('');
  const spans = [...el.querySelectorAll('b span')];
  el.addEventListener('animationend', e => { if (e.animationName === 'pv-flip') e.target.classList.remove('flip'); });
  const tick = () => {
    const now = Date.now();
    if (now >= starts) {
      el.innerHTML = `<p class="pv-live">${!Number.isNaN(ends) && now >= ends ? 'That’s a wrap. Thanks for building with us!' : '● Hacking is live right now'}</p>`;
      return;
    }
    let s = Math.floor((starts - now) / 1000);
    units.forEach(([, size], i) => {
      const v = String(i === 0 ? Math.floor(s / size) : Math.floor(s / size) % (i === 1 ? 24 : 60)).padStart(2, '0');
      if (spans[i].textContent !== v) {
        spans[i].textContent = v;
        if (!reduced) spans[i].classList.add('flip');
      }
    });
    setTimeout(tick, 1000 - (now % 1000));
  };
  tick();
}

export function initHero(root) {
  const hero = root.querySelector('.pv-hero');
  if (!hero) return;
  const markCanvas = hero.querySelector('.pv-wordmark canvas');
  const mark = markCanvas ? wordmark(markCanvas) : null;
  countdown(hero.querySelector('.pv-count'));
  initParallax(hero);
  initSnow(hero);
  mark?.();
  requestAnimationFrame(() => {
    hero.classList.add('is-ready');
    requestAnimationFrame(() => startVideo(hero));
  });
}

function makeFlakeSprite(rgb) {
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(12, 12, 0.5, 12, 12, 11.5);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(0.38, `rgba(${rgb}, 0.72)`);
  grad.addColorStop(0.75, `rgba(${rgb}, 0.18)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 24, 24);
  return c;
}

function initSnow(hero) {
  const bg = hero.querySelector('.pv-hero-bg');
  if (!bg || reduced) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'pv-hero-snow';
  canvas.setAttribute('aria-hidden', 'true');
  bg.append(canvas);

  const ctx = canvas.getContext('2d');
  const sprites = [
    makeFlakeSprite('246, 250, 255'),
    makeFlakeSprite('214, 240, 255'),
    makeFlakeSprite('209, 250, 229'),
  ];
  let w = 0, h = 0, dpr = 1;

  const flakes = [];
  const mobile = matchMedia('(max-width: 760px)').matches;
  function spawn(f, randomPos = false) {
    const depth = 0.32 + Math.random() * 0.68;
    f.depth = depth;
    f.size = (mobile ? 2.8 : 3.2) + depth * (mobile ? 5.2 : 6.4);
    f.vy = 18 + depth * 32;
    f.phase = Math.random() * Math.PI * 2;
    f.freq = 0.7 + Math.random() * 1.35;
    f.sway = 10 + (1 - depth) * 14 + Math.random() * 10;
    f.alpha = 0.28 + depth * 0.62;
    f.sprite = sprites[Math.random() < 0.18 ? 2 : Math.random() < 0.45 ? 1 : 0];
    if (randomPos) {
      f.x = Math.random() * (w + 80) - 40;
      f.y = Math.random() * (h + 40) - 20;
    } else if (Math.random() < 0.38) {
      // Enter from the windward left edge for continuous sideways drift.
      f.x = -f.size - Math.random() * 40;
      f.y = Math.random() * h * 0.88;
    } else {
      f.x = Math.random() * (w + 60) - 40;
      f.y = -f.size - Math.random() * 24;
    }
    return f;
  }

  function resize() {
    const rect = bg.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width));
    h = Math.max(1, Math.round(rect.height));
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const targetCount = mobile
      ? Math.min(44, Math.max(26, Math.round((w * h) / 14000)))
      : Math.min(82, Math.max(46, Math.round((w * h) / 19000)));
    while (flakes.length < targetCount) flakes.push(spawn({}, true));
    if (flakes.length > targetCount) flakes.length = targetCount;
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(bg);

  let elapsed = 0;
  const stop = onFrame(dt => {
    if (document.hidden || state.y > h + 80) return;
    elapsed += dt;
    // Smooth, organic mountain wind gusts blowing left-to-right with gentle swirl.
    const gust = 46 + Math.sin(elapsed * 0.42) * 26 + Math.sin(elapsed * 1.12) * 11;
    const scrollLift = state.vy * 0.04;

    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const wave = Math.sin(elapsed * f.freq + f.phase);
      const vx = gust * (0.42 + f.depth * 0.85) + wave * f.sway;
      const vy = f.vy + Math.cos(elapsed * (f.freq * 0.8) + f.phase) * 7 - scrollLift * f.depth;
      f.x += vx * dt;
      f.y += vy * dt;

      if (f.y > h + f.size || f.x > w + f.size + 40 || f.x < -f.size - 80 || f.y < -f.size - 60) {
        spawn(f, false);
        continue;
      }

      const twinkle = 0.78 + Math.sin(elapsed * 2.1 + f.phase) * 0.22;
      ctx.globalAlpha = f.alpha * twinkle;
      // Foreground flakes get a subtle silky wind streak during gusts.
      if (f.depth > 0.76 && vx > 58) {
        ctx.strokeStyle = 'rgba(235, 246, 255, 0.34)';
        ctx.lineWidth = Math.max(1, f.size * 0.16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x - vx * 0.032, f.y - vy * 0.032);
        ctx.stroke();
      }
      const half = f.size * 0.5;
      ctx.drawImage(f.sprite, f.x - half, f.y - half, f.size, f.size);
    }
    ctx.globalAlpha = 1;
    return true;
  });

  onLite(() => {
    stop();
    ro.disconnect();
    canvas.remove();
  });
}

function initParallax(hero) {
  // Scrolling away zooms gently into the scene while keeping the background rock-steady on cursor moves.
  const media = hero.querySelector('.pv-hero-media');
  const inner = hero.querySelector('.pv-hero-inner');
  const cue = hero.querySelector('.pv-cue');
  if (reduced) return;
  const dim = document.createElement('i');
  dim.className = 'pv-hero-dim';
  dim.setAttribute('aria-hidden', 'true');
  media.append(dim);
  let shown = -1, k = 0, heroH = hero.offsetHeight;
  addEventListener('resize', () => { heroH = hero.offsetHeight; });
  onFrame(dt => {
    if (state.y > heroH * 1.2 && shown > 0.99) return;
    const target = Math.min(1, Math.max(0, state.y / Math.max(1, heroH)));
    k += (target - k) * Math.min(1, dt * 10);
    if (Math.abs(k - shown) <= 0.0005 || k > 1.01) return;
    shown = k;
    media.style.transform = `scale(${(1 + k * 0.14).toFixed(4)})`;
    dim.style.opacity = (k * 0.28).toFixed(3);
    inner.style.transform = `translate3d(0, ${k * -8}vh, 0) scale(${1 - k * 0.06})`;
    inner.style.opacity = String(Math.max(0, 1 - k * 1.45));
    if (cue) cue.style.opacity = String(Math.max(0, 1 - k * 5));
  });
}
