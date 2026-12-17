import gsap from 'gsap';
import { esc, pad, prose, label, splitLines } from '../util.js';
import mascotUrl from '../assets/FlowD-Mascot-Idle.gif';
import mascotStill from '../assets/FlowD-Mascot-Master.svg';

// pixel sparkle (7x7), drawn in currentColor
const SPARK = '<svg viewBox="0 0 7 7" shape-rendering="crispEdges"><path fill="currentColor" d="M3 0h1v2h1v1h2v1H5v1H4v2H3V5H2V4H0V3h2V2h1z"/></svg>';
const sparks = '<span class="sparks" aria-hidden="true"><i class="spark spark--a">' + SPARK + '</i><i class="spark spark--b">' + SPARK + '</i><i class="spark spark--c">' + SPARK + '</i></span>';
/** Tagline with sparkles after its first line. */
const statement = (t) => splitLines(t).replace('</span></span></span> ', '</span></span>' + sparks + '</span> ');
/** About text; the first label (TH) gets the pixel mascot standing on its rule. */
const aboutText = (t) => prose(t).replace('<i class="about__rule" aria-hidden="true">',
  `<span class="mascot"><picture><source media="(prefers-reduced-motion: reduce)" srcset="${mascotStill}"><img src="${mascotUrl}" width="66" height="52" alt="น้องโฟลว์ถือกล่องเครื่องมือ"></picture></span><i class="about__rule about__rule--lead" aria-hidden="true">`);
const dots = '<span class="about__dots" aria-hidden="true"><i></i><i class="on"></i><i></i><i></i></span>';
import { isPhone, panelsHTML, mountPanels } from '../phone.js';

export const about = {
  mode: 'about',
  title: () => 'About',
  render(ctx) {
    const s = ctx.settings;
    if (isPhone()) return panelsHTML({ view: 'about', kicker: '05 / About', panels: [
      { cls: 'ph-about ph-about--lead', html: `<h1 class="about__statement">${statement(s.tagline)}</h1><p class="ph__swipe">ปัดซ้ายเพื่ออ่านต่อ →</p>` },
      { cls: 'ph-about ph-about--text', html: `<p class="page__kicker">About</p><div class="about__text">${aboutText(s.about)}</div>` },
      { cls: 'ph-about', html: `${label('Services')}<ol class="ph-services">${(s.services || []).map((x, i) => `<li><span>${pad(i + 1)}</span>${esc(x)}</li>`).join('')}</ol>` },
      { cls: 'ph-about ph-about--cta', html: `<a class="project__next" href="/contact" data-link><span class="page__kicker">Next</span><span class="project__next-title">Let's talk <span class="arrow">→</span></span></a>` },
    ] });
    return `<section class="page about">
      <header class="page__head">
        <p class="page__kicker">05 / About</p>${dots}
        <h1 class="about__statement">${statement(s.tagline)}</h1>
      </header>
      <div class="about__grid">
        <div class="about__text" data-reveal>${aboutText(s.about)}</div>
        <div class="about__services">
          ${label('Services')}
          <ol>${(s.services || []).map((x, i) => `<li data-reveal><span>${pad(i + 1)}</span>${esc(x)}</li>`).join('')}</ol>
        </div>
      </div>
      <a class="project__next" href="/contact" data-link><span class="page__kicker">Next</span><span class="project__next-title">Let's talk <span class="arrow">→</span></span></a>
    </section>`;
  },
  mount(el) {
    const off = el.querySelector('[data-ph]') ? mountPanels(el) : null;
    gsap.from(el.querySelectorAll('.about__statement .w > span'), { yPercent: 110, duration: 1.3, stagger: 0.05, ease: 'expo.out', delay: 0.15 });
    return off;
  },
};
