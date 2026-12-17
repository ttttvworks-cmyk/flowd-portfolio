import gsap from 'gsap';
import { pad } from './util.js';

// Phones get fixed, full-screen pages: swipe sideways inside a page, up/down to change page.
export const phoneMQ = matchMedia('(max-width: 767px)');
export const isPhone = () => phoneMQ.matches;

/** A fixed full-screen page whose content is a row of panels swiped sideways. */
export function panelsHTML({ kicker, view, panels }) {
  return `<section class="ph" data-ph="${view}">
    <header class="ph__head">
      <p class="ph__kicker">${kicker}</p>
      <p class="ph__count"><b data-ph-idx>01</b> / ${pad(panels.length)}</p>
    </header>
    <div class="ph__track" data-ph-track>
      ${panels.map((p, i) => `<div class="ph__panel ${p.cls || ''}" data-i="${i}">${p.html}</div>`).join('')}
    </div>
    <div class="ph__dots" aria-hidden="true">${panels.map(() => '<i></i>').join('')}</div>
  </section>`;
}

export function mountPanels(el) {
  const track = el.querySelector('[data-ph-track]');
  if (!track) return () => {};
  const panels = [...track.children];
  const dots = [...el.querySelectorAll('.ph__dots i')];
  const idx = el.querySelector('[data-ph-idx]');
  let active = -1, raf = 0;
  gsap.from(track, { xPercent: 12, opacity: 0, duration: 1.1, ease: 'expo.out', delay: 0.15, clearProps: 'transform,opacity' });
  let idle = 0;
  const update = () => {
    raf = 0;
    const x = track.scrollLeft / Math.max(1, track.clientWidth);
    // every panel gets its offset (far ones clamped), so none is left half-shifted from an earlier swipe
    panels.forEach((p, j) => { const d = Math.max(-1.5, Math.min(1.5, j - x)); p.style.setProperty('--d', Math.abs(d) < 0.004 ? '0' : d.toFixed(3)); });
    const i = Math.max(0, Math.min(panels.length - 1, Math.round(x)));
    if (i === active) return;
    active = i;
    idx.textContent = pad(i + 1);
    dots.forEach((d, j) => d.classList.toggle('is-on', j === i));
  };
  // Side swipes are finished by hand: iPhone Safari's own snapping can stop between two panels or
  // drift back slowly. On release, pick the panel (flick or past 15% goes on, else back) and glide
  // there in ~0.2s, as quick as the bounce at the first and last panel.
  let tween = 0, touch = null;
  const glide = (to, dur = 220) => {
    cancelAnimationFrame(tween);
    const from = track.scrollLeft, t0 = performance.now();
    track.style.scrollSnapType = 'none';
    track.style.overflowX = 'hidden'; // stops the browser's own momentum
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
      track.scrollLeft = from + (to - from) * e;
      if (k < 1) tween = requestAnimationFrame(step);
      else { tween = 0; track.style.overflowX = ''; track.style.scrollSnapType = ''; update(); }
    };
    tween = requestAnimationFrame(step);
  };
  const nearest = () => {
    const w = Math.max(1, track.clientWidth), x = track.scrollLeft / w;
    return [w, x, Math.max(0, Math.min(panels.length - 1, Math.round(x)))];
  };
  const settle = () => {
    idle = 0;
    if (touch || tween) return;
    const [w, x, i] = nearest();
    if (Math.abs(x - i) > 0.004) glide(i * w, 180); else update();
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
    if (tween || touch) return;
    clearTimeout(idle); idle = setTimeout(settle, 90);
  };
  const onEnd = () => { if (touch || tween) return; clearTimeout(idle); idle = setTimeout(settle, 20); };
  track.addEventListener('touchstart', (e) => {
    cancelAnimationFrame(tween); tween = 0; track.style.overflowX = ''; track.style.scrollSnapType = ''; clearTimeout(idle);
    const t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, s: track.scrollLeft, i: nearest()[2], vx: 0, lx: t.clientX, lt: e.timeStamp };
  }, { passive: true });
  track.addEventListener('touchmove', (e) => {
    if (!touch) return;
    const t = e.touches[0], dt = Math.max(1, e.timeStamp - touch.lt);
    touch.vx = 0.7 * ((t.clientX - touch.lx) / dt) + 0.3 * touch.vx; touch.lx = t.clientX; touch.lt = e.timeStamp;
  }, { passive: true });
  const release = () => {
    const t = touch; touch = null;
    if (!t) return;
    const [w] = nearest(), moved = track.scrollLeft - t.s;
    if (Math.abs(moved) < 2) { settle(); return; } // a tap or a vertical swipe
    let i = t.i;
    if (moved > w * 0.15 || (moved > 12 && t.vx < -0.3)) i = t.i + 1;
    else if (moved < -w * 0.15 || (moved < -12 && t.vx > 0.3)) i = t.i - 1;
    i = Math.max(0, Math.min(panels.length - 1, i));
    glide(i * w);
  };
  track.addEventListener('touchend', release, { passive: true });
  track.addEventListener('touchcancel', release, { passive: true });
  track.addEventListener('scroll', onScroll, { passive: true });
  track.addEventListener('scrollend', onEnd, { passive: true });
  addEventListener('resize', onScroll);
  update();
  return () => { cancelAnimationFrame(raf); cancelAnimationFrame(tween); clearTimeout(idle); removeEventListener('resize', onScroll); };
}
