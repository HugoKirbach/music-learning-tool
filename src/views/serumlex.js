// Lexique de Serum 2 : chaque zone de l'interface sur capture (rôle + chaque réglage), les notions de sound design,
// et les wavetables, presets et contenus installés.
import { el, header, segmented } from '../ui.js';
import { SEC, SKEYS, GLOSS, TABLES, COUNTS, PRESETCATS } from '../data/serumcoach.js';
import { esc, shot } from './serumkit.js';

export function render(root, params) {
  let tab = ['lex', 'gloss', 'wt'].includes(params.tab) ? params.tab : 'lex'; let q = '';
  const out = el('div');
  const search = el('input.sc-search', { type: 'search', 'aria-label': 'Rechercher', oninput: (e) => { q = e.target.value.trim().toLowerCase(); paint(); } });
  const paint = () => {
    search.placeholder = { lex: 'Rechercher un réglage (WT POS, RES, LFO…)', gloss: 'Rechercher une notion (unison, sidechain…)', wt: 'Rechercher une wavetable (saw, 808, reese…)' }[tab];
    if (tab === 'lex') {
      const keys = SKEYS.filter((k) => { const s = SEC[k]; return !q || JSON.stringify([s.name, s.what, s.p]).toLowerCase().includes(q); });
      out.innerHTML = `<div class="sc-pills">${keys.map((k) => `<a href="#g-${k}" data-g="${k}">${esc(SEC[k].name)}</a>`).join('')}</div>` +
        (keys.map((k) => { const s = SEC[k]; return `<article class="card sc-gitem" id="g-${k}"><div>${shot(k)}</div><div><h3>${esc(s.name)}</h3><p>${esc(s.what)}</p><dl>${Object.entries(s.p).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div></article>`; }).join('') || '<p class="muted">Aucune zone ne correspond.</p>');
    } else if (tab === 'gloss') {
      const g = GLOSS.filter(([a, b]) => !q || (a + ' ' + b).toLowerCase().includes(q));
      out.innerHTML = `<div class="sc-gloss">${g.map(([a, b]) => `<div class="card"><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join('')}</div>` || '';
      if (!g.length) out.innerHTML = '<p class="muted">Aucune notion ne correspond.</p>';
    } else {
      out.innerHTML = `<div class="sc-stat">${COUNTS.map(([n, l]) => `<div class="card"><b>${n}</b>${esc(l)}</div>`).join('')}</div><p class="small muted">Presets : ${esc(PRESETCATS)}</p><div class="sc-wt">${Object.entries(TABLES).map(([g, names]) => { const n = names.split(', ').filter((x) => !q || x.toLowerCase().includes(q)); return n.length ? `<h3>${esc(g)} (${n.length})</h3>${n.map((x) => `<div>${esc(x)}</div>`).join('')}` : ''; }).join('') || '<p class="muted">Aucune wavetable ne correspond.</p>'}</div>`;
    }
  };
  out.addEventListener('click', (e) => { const a = e.target.closest('[data-g]'); if (!a) return; e.preventDefault(); document.getElementById('g-' + a.dataset.g)?.scrollIntoView({ behavior: 'smooth' }); });
  root.append(
    header('🔎 Lexique de Serum 2', 'Chaque zone de l’interface sur une capture de ton Serum 2 (build 2.1.5), avec le rôle de chaque réglage.'),
    el('div.card.sc-bar', segmented([{ value: 'lex', label: '🎛️ Interface' }, { value: 'gloss', label: '📖 Notions' }, { value: 'wt', label: '🌊 Wavetables' }], tab, (v) => { tab = v; paint(); }), search),
    out);
  paint();
  if (params.g) setTimeout(() => document.getElementById('g-' + params.g)?.scrollIntoView(), 80);
}
