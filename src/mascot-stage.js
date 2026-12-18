// น้องโฟลว์ wanders the header strip between the logo and the menu: walks to random
// spots, stops for a moment, and every ~10 s plays one of its tricks.
// Frames come from one pixel sprite sheet (1 sheet pixel = 1 art cell); the canvas draws
// each cell as a whole number of device pixels so the art stays square and sharp.
import sheetUrl from './assets/mascot/sheet.png';
import meta from './assets/mascot/sheet.json';

const TRICKS = ['wave', 'hammer', 'popper', 'jump', 'flower', 'smoke', 'bomb', 'clones'];
const TRICK_EVERY = 10000;

export function mountMascotStage(host) {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const { w: FW, h: FH, cx: CX, anims } = meta;
  const canvas = document.createElement('canvas');
  canvas.className = 'hud__mascot';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.src = sheetUrl;

  let k = 1, dpr = 1, cell = 1;      // device px per cell, css px per cell
  const size = () => {
    dpr = window.devicePixelRatio || 1;
    k = Math.max(1, Math.round((40 * dpr) / 52)); // body is 52 cells tall: aim for ~40 css px
    cell = k / dpr;
    canvas.width = FW * k; canvas.height = FH * k;
    canvas.style.width = `${FW * cell}px`; canvas.style.height = `${FH * cell}px`;
    ctx.imageSmoothingEnabled = false;
  };
  size();
  addEventListener('resize', size);

  // state
  let x = null;             // body centre, in css px from the host's left edge
  let face = 1;             // 1 = right, -1 = left
  let mode = 'idle', anim = 'idle', fi = 0, ft = 0, target = 0, until = 0;
  let lastTrick = performance.now(), prevTrick = '', pending = '';
  const rand = (a, b) => a + Math.random() * (b - a);
  const span = () => {
    const W = host.clientWidth, half = 34 * cell;      // toolbox side reaches ~33 cells from the body centre
    return [half, Math.max(half, W - half)];
  };
  const play = (name) => { anim = name; fi = 0; ft = 0; };
  const pickWalk = () => {
    const [a, b] = span();
    target = rand(a, b);
    if (Math.abs(target - x) < 30) target = x < (a + b) / 2 ? b : a;
    face = target > x ? 1 : -1; mode = 'walk'; play('walk');
  };
  const rest = (now) => { mode = 'idle'; play('idle'); until = now + rand(1200, 3200); };

  let prev = performance.now(), raf = 0, last = -1;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(100, now - prev); prev = now;
    if (!img.complete || !host.clientWidth) return;
    const [a, b] = span();
    if (x === null) { x = rand(a, b); rest(now); }
    x = Math.min(b, Math.max(a, x));

    // frame timing
    const d = anims[anim].d;
    ft += dt;
    while (ft >= d[fi]) {
      ft -= d[fi]; fi += 1;
      if (anim === 'bomb' && fi === anims.bomb.tele) { const [a, b] = span(); x = rand(a, b); face = Math.random() < 0.5 ? -1 : 1; } // vanished: reappear elsewhere
      if (fi >= d.length) {
        fi = 0;
        if (mode === 'trick') { lastTrick = now; rest(now); }
      }
    }
    // behaviour
    const trickDue = now - lastTrick > TRICK_EVERY;
    if (mode === 'walk' && trickDue && !pending) rest(now);  // stop where it is, then do a trick
    if (mode === 'walk') {
      const speed = Math.min(48, Math.max(26, host.clientWidth / 18)); // css px per second
      const step = speed * dt / 1000;
      if (Math.abs(target - x) <= step) {
        x = target;
        if (pending) { mode = 'trick'; play(pending); pending = ''; } else rest(now);
      } else x += step * face;
    } else if (mode === 'idle') {
      if (trickDue) {
        let t; do { t = TRICKS[Math.floor(Math.random() * TRICKS.length)]; } while (t === prevTrick);
        prevTrick = t;
        // the clones need room on both sides: walk to the middle of the strip first
        const mid = (a + b) / 2;
        if (t === 'clones' && Math.abs(x - mid) > 8) { pending = t; target = mid; face = mid > x ? 1 : -1; mode = 'walk'; play('walk'); }
        else { mode = 'trick'; play(t); }
      } else if (now > until) pickWalk();
    }
    // draw (snap to whole cells so pixels never straddle device pixels)
    const sx = Math.round((x - CX * cell * (face > 0 ? 1 : 0) - (FW - CX) * cell * (face < 0 ? 1 : 0)) / cell) * cell;
    canvas.style.transform = `translate3d(${sx}px,0,0)`;
    const key = `${anim}:${fi}:${face}`;
    if (key === last) return; last = key; canvas.dataset.anim = anim;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (face < 0) ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
    const r = anims[anim].row;
    ctx.drawImage(img, fi * FW, r * FH, FW, FH, 0, 0, FW * k, FH * k);
  };
  const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', vis);
  vis();
  return canvas;
}

// A small player for one spot (the loading bar): walk left/right or stand, cropped to the
// character so the element's box hugs it. Mirroring keeps the body in place (crop is centred on it).
export function mountWalker(el) {
  const { w: FW, h: FH, cx: CX, anims } = meta;
  const X0 = CX - 35, CW = 70, Y0 = 28, CH = FH - 28;
  const canvas = document.createElement('canvas');
  canvas.className = 'gate__sprite';
  el.replaceChildren(canvas);
  const ctx = canvas.getContext('2d');
  const img = new Image(); img.src = sheetUrl;
  let k = 1;
  const size = () => {
    const dpr = window.devicePixelRatio || 1;
    k = Math.max(1, Math.round((40 * dpr) / 52));
    canvas.width = CW * k; canvas.height = CH * k;
    canvas.style.width = `${CW * k / dpr}px`; canvas.style.height = `${CH * k / dpr}px`;
    ctx.imageSmoothingEnabled = false;
  };
  size(); addEventListener('resize', size);
  let anim = 'walk', face = 1, fi = 0, ft = 0, prev = performance.now(), last = '', raf = 0, alive = true;
  const tick = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const d = anims[anim].d; ft += Math.min(100, now - prev); prev = now;
    while (ft >= d[fi]) { ft -= d[fi]; fi = (fi + 1) % d.length; }
    if (!img.complete) return;
    const key = `${anim}:${fi}:${face}`; if (key === last) return; last = key;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (face < 0) ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
    ctx.drawImage(img, fi * FW + X0, anims[anim].row * FH + Y0, CW, CH, 0, 0, CW * k, CH * k);
  };
  raf = requestAnimationFrame(tick);
  const set = (a, f = face) => { if (a !== anim) { anim = a; fi = 0; ft = 0; } face = f; };
  return {
    walk: (dir) => set('walk', dir),
    idle: () => set('idle'),
    stop: () => { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', size); },
  };
}
