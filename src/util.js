export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = (n) => String(n).padStart(2, '0');
export const paragraphs = (text = '') => text.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
/** Wraps each word in spans so GSAP can slide them up line by line. */
export const splitWords = (text = '') => esc(text).split(/\s+/).map((w) => `<span class="w${/[\u0E00-\u0E7F]/.test(w) ? ' w--th' : ''}"><span>${w}</span></span>`).join(' ');
/** The tagline, one sentence per line so "Keep the flow." and "Make the magic." never break apart. */
export const splitLines = (text = '') => String(text).trim().split(/(?<=[.!?])\s+(?=[^\s"'”’])/).map((l) => `<span class="line">${splitWords(l)}</span>`).join(' ');
/** Like paragraphs(), but a paragraph that is only a short code such as TH or EN becomes an 8-bit label. */
export const prose = (text = '') => paragraphs(text).replace(/<p>([A-Z]{2,3})<\/p>/g, (m, code) => label(code));
/** An 8-bit section label with its rule, e.g. TH, EN, SERVICES. */
export const label = (text, extra = '') => `<p class="about__label" lang="en"><span>${esc(text)}</span><i class="about__rule" aria-hidden="true">${extra}</i></p>`;

/** A menu name the back office may have renamed (settings.menu, keyed by path). */
export const menuName = (ctx, path, fallback) => ctx?.settings?.menu?.[path]?.trim() || fallback;
