// Briques partagées des écrans du coach Serum & mix : captures annotées de Serum 2, lecteurs audio,
// sauvegarde dans l'état de l'app, maîtrise par module et lien vers la page « Générer avec Claude ».
import { el } from '../ui.js';
import { getState, update } from '../store.js';
import { serumOf } from '../core/serumstate.js';
import { SEC, IMG, PATH, EXAMPLE, COACH_URL } from '../data/serumcoach.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const list = (a) => (a && a.length ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
export const LVL = ['Débutant', 'Intermédiaire', 'Avancé'];

/** Capture de Serum 2 avec la zone de la section surlignée (HTML). */
export function shot(key, label) {
  const s = SEC[key] || SEC.header; const [x, y, w, h] = s.box;
  const tagTop = y > 12 ? `top:calc(${y}% - 28px)` : `top:calc(${y + h}% + 6px)`;
  return `<div class="sc-shot"><img src="${IMG[s.img]}" alt="Capture de Serum 2, zone ${esc(s.name)} surlignée" loading="lazy"><div class="sc-hl" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></div><span class="sc-tag" style="left:${Math.min(x, 70)}%;${tagTop}">${esc(label || s.name)}</span></div>`;
}

/** Lecteurs audio avant / après (HTML). Seuls les fichiers de l'app sont acceptés. */
export function audioBox(a, note = 'Enregistré dans Serum 2, motif donk à 145 BPM.') {
  const ok = (Array.isArray(a) ? a : []).filter((x) => /^assets\/serum\/audio\/[\w-]+\.mp3$/.test(x?.src || ''));
  if (!ok.length) return '';
  return `<div class="sc-audio">${ok.map((x) => `<div><span>${esc(x.label)}</span><audio controls preload="none" src="${x.src}"></audio></div>`).join('')}${note ? `<p class="small muted">${esc(note)}</p>` : ''}</div>`;
}

export const coach = () => serumOf(getState());
/** Modifie l'état du coach et l'enregistre (synchronisé avec le compte comme le reste). */
export function saveCoach(fn) { update((s) => { const c = serumOf(s); fn(c); s.serum = c; }); }

/** Tous les tutos : les tiens (importés de Serum Coach) puis l'exemple, avec les étapes faites de l'exemple. */
export function allTutos(c = coach()) {
  return [...c.tutos, { ...EXAMPLE, done: c.ex.done || {}, notes: c.ex.notes || {} }];
}

/** Maîtrise de chaque module du parcours Serum : 10 pts par bonne réponse au quiz, 6 pts par étape de tuto faite. */
export function mastery(c = coach()) {
  const tutos = allTutos(c); let prevOk = true;
  const rows = PATH.map((m, i) => {
    let qr = 0; for (const k of m.k) qr += c.stats[k]?.r || 0;
    let st = 0; for (const t of tutos) (t.etapes || []).forEach((s, j) => { if (t.done?.[j] && m.k.includes(s.section)) st++; });
    const pts = Math.min(100, qr * 10 + st * 6); const open = prevOk; prevOk = pts >= 40;
    return { m, i, qr, st, pts, open };
  });
  return { rows, total: Math.round(rows.reduce((a, r) => a + r.pts, 0) / PATH.length) };
}

/** Anneau de progression (même dessin que le parcours). */
export function ring(pct, label, size = 72) {
  const r = 30, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
  const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  n.setAttribute('viewBox', '0 0 72 72'); n.setAttribute('width', size); n.setAttribute('height', size); n.setAttribute('class', 'lring');
  n.setAttribute('role', 'img'); n.setAttribute('aria-label', label);
  n.innerHTML = `<circle cx="36" cy="36" r="${r}" class="lring-bg"/><circle cx="36" cy="36" r="${r}" class="lring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}" transform="rotate(-90 36 36)"/><text x="36" y="42" text-anchor="middle">${Math.round(p)}%</text>`;
  return n;
}

/**
 * Carte « Générer avec Claude » : ouvre Serum Coach dans une page à part. L'IA y tourne sur le compte Claude
 * de la personne connectée, jamais sur celui du propriétaire de l'app.
 */
export function aiCard(what = 'Générer un tuto pour n’importe quel son', sub = 'Décris un son, un morceau ou envoie un preset : Claude écrit le tuto pas à pas, puis tu l’importes ici.') {
  return el('div.card.sc-ai',
    el('div.sc-ai-top', el('span.sc-ai-ico', { 'aria-hidden': 'true' }, '✨'), el('div', el('b', what), el('p.small.muted', sub))),
    el('a.btn3d.primary', { href: COACH_URL, target: '_blank', rel: 'noopener' }, 'Ouvrir Serum Coach ↗'),
    el('p.small.muted.sc-ai-note', '🔐 Page à part sur claude.ai : connecte-toi avec ton propre compte Claude. L’IA utilise ton compte, pas celui de l’auteur de BeatForge. Le reste de l’app marche sans compte.'));
}
