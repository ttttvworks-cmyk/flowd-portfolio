// Muted looping clips (event albums, galleries, covers) should play whenever they are on screen.
// iOS sometimes ignores the autoplay attribute on videos added after load, and in Low Power
// Mode it refuses play() until the visitor touches the page, so: play on scroll-into-view,
// pause off screen, and retry right after any touch (a swipe counts).
export function keepClipsPlaying(root) {
  const vids = new Set();
  const seen = new WeakMap();
  const play = (v) => {
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    if (v.paused) v.play()?.catch(() => {});
  };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    seen.set(e.target, e.isIntersecting);
    if (e.isIntersecting) play(e.target); else e.target.pause();
  }), { threshold: 0.15 });
  const scan = () => root.querySelectorAll('video[autoplay]').forEach((v) => {
    if (!vids.has(v)) { vids.add(v); io.observe(v); }
  });
  const prune = () => vids.forEach((v) => { if (!v.isConnected) { io.unobserve(v); vids.delete(v); } });
  const mo = new MutationObserver(() => { prune(); scan(); });
  mo.observe(root, { childList: true, subtree: true });
  scan();
  const retry = () => vids.forEach((v) => { if (seen.get(v) && v.paused) play(v); });
  ['touchend', 'click', 'scrollend'].forEach((t) => addEventListener(t, retry, { passive: true, capture: true }));
  return () => { mo.disconnect(); io.disconnect(); ['touchend', 'click', 'scrollend'].forEach((t) => removeEventListener(t, retry, { capture: true })); };
}
