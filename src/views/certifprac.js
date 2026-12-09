// Certification : la pratique dans Live 11.
//  - liste et détail des procédures (étapes, astuces, raccourcis, auto-évaluation) ;
//  - épreuve pratique blanche (m=mock) : 3 sujets tirés au hasard, chrono de 2 h, consignes à cocher
//    en travaillant dans Live sur l'ordinateur, puis auto-correction avec le barème par compétence.
import { el, header, segmented, modal, confetti, showBadges, toast } from '../ui.js';
import { getState, update, recordExercise } from '../store.js';
import { mascot, keycaps, isMac } from '../learn/kit.js';
import { comboLabel } from '../data/ableton.js';
import { COMPS, EXAM, compById } from '../data/certif.js';
import { PROCS, procById } from '../data/certif-prac.js';
import { certifOf, setMastery, masteryOf, buildMock, scenarioById, scoreMock, recordMock } from '../core/certif.js';
import { scoreBar } from './certifquiz.js';

const MOCK_KEY = 'beatforge.certif.mock';
/** Épreuve pratique blanche en cours (sur cet appareil). */
export function savedMock() {
  try { const m = JSON.parse(localStorage.getItem(MOCK_KEY) || 'null'); return m && Array.isArray(m.ids) ? m : null; } catch (e) { return null; }
}
const storeMock = (m) => { try { localStorage.setItem(MOCK_KEY, JSON.stringify(m)); } catch (e) { /* rien */ } };
const dropMock = () => { try { localStorage.removeItem(MOCK_KEY); } catch (e) { /* rien */ } };

const LEVELS = [
  { value: 0, label: '😕 À revoir', chip: 'À revoir' },
  { value: 1, label: '🙂 En cours', chip: 'En cours' },
  { value: 2, label: '😎 Je maîtrise', chip: 'Maîtrisée' },
];
const hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const keyRow = (keys) => (keys.length ? el('div.cf-keys', keys.map((k) => keycaps(comboLabel(k, isMac())))) : null);

export function render(root, params = {}) {
  if (params.m === 'mock') return mockView(root);
  if (params.p) return procView(root, params.p);
  return listView(root);
}

// ---------- Liste ----------
function listView(root) {
  const cs = certifOf(getState());
  const n = PROCS.filter((p) => masteryOf(cs, p.id) === 2).length;
  root.append(el('div.cf-page',
    header('🧭 Procédures pas à pas', `${n}/${PROCS.length} maîtrisées · les gestes de l’épreuve pratique dans Live 11`, '#/certif'),
    el('section.card.cf-howto',
      el('b', 'Comment s’en servir'),
      el('ol',
        el('li', 'Lis la procédure sur ton téléphone.'),
        el('li', 'Refais-la dans Live, sur l’ordinateur, sans regarder.'),
        el('li', 'Note-toi honnêtement : « Je maîtrise » seulement si tu l’as faite sans aide.'))),
    COMPS.map((k) => el('section.cf-pgroup', { style: { '--c': k.color } },
      el('h2.cf-pghead', el('span', { 'aria-hidden': 'true' }, k.emoji), `${k.id} · ${k.short}`),
      PROCS.filter((p) => p.c === k.id).map((p) => {
        const lvl = masteryOf(cs, p.id);
        return el('a.cf-prow', { href: `#/certifprac?p=${p.id}` },
          el('span.cf-prow-text', el('b', p.title), el('span', p.goal)),
          el('span.qchip' + (lvl === 2 ? '.ok' : ''), lvl == null ? 'À faire' : LEVELS[lvl].chip));
      }))),
    el('a.btn3d.primary.wide', { href: '#/certifprac?m=mock' }, '🧪 Passer une épreuve pratique blanche')));
}

// ---------- Détail d'une procédure ----------
function procView(root, id) {
  const p = procById(id);
  if (!p) { root.append(header('Procédure introuvable', null, '#/certifprac')); return; }
  const k = compById(p.c);
  const i = PROCS.indexOf(p);
  const prev = PROCS[i - 1], next = PROCS[i + 1];
  const lvl = masteryOf(certifOf(getState()), p.id);
  root.append(el('div.cf-page', { style: { '--uc': k.color, '--c': k.color } },
    header(p.title, `${k.emoji} ${k.id} · ${k.short}`, '#/certifprac'),
    el('section.card.glow.cf-goal', el('b', '🎯 Objectif'), el('p', p.goal)),
    el('section.card',
      el('h2', 'Les étapes'),
      el('ol.cf-steps', p.steps.map(([label, detail]) => el('li', el('b', label), el('span', detail)))),
      p.tips?.length ? el('div.cf-tips', p.tips.map((t) => el('p.small', '💡 ', t))) : null,
      p.keys.length ? el('div', el('h3.small.muted', 'Raccourcis utiles'), keyRow(p.keys)) : null),
    el('section.card.cf-self',
      el('h2', 'Et toi, tu sais la faire ?'),
      el('p.small.muted', 'Refais-la dans Live sans regarder, puis note-toi. Ça compte dans ton niveau « pratique ».'),
      segmented(LEVELS.map((l) => ({ value: l.value, label: l.label })), lvl, (v) => {
        update((s) => { s.certif = setMastery(certifOf(s), p.id, v); });
        toast(v === 2 ? 'Bravo, procédure maîtrisée 😎' : 'C’est noté', 'good', 1400);
      }, 'cf-seg')),
    el('div.row.gap.wrap',
      el('a.btn3d.primary', { href: `#/certifquiz?m=proc&p=${p.id}` }, '🔢 S’entraîner : ordre des étapes'),
      el('a.btn3d', { href: `#/certifmemo?c=${p.c}` }, `📄 Fiche ${p.c}`)),
    el('div.cf-prevnext',
      prev ? el('a.qchip', { href: `#/certifprac?p=${prev.id}` }, `‹ ${prev.title}`) : el('span'),
      next ? el('a.qchip', { href: `#/certifprac?p=${next.id}` }, `${next.title} ›`) : null)));
}

// ---------- Épreuve pratique blanche ----------
function mockView(root) {
  let m = savedMock();
  let t0 = performance.now(), iv = null;
  const limit = EXAM.practice.minutes * 60000;
  const elapsed = () => (m ? m.ms + (m.running ? performance.now() - t0 : 0) : 0);
  const save = () => { if (!m) return; if (m.running) { m.ms = elapsed(); t0 = performance.now(); } storeMock(m); };
  const wrap = el('div.cf-page.cf-mock');
  root.append(wrap);

  const intro = () => {
    wrap.replaceChildren(
      header('🧪 Épreuve pratique blanche', '3 exercices · 2 h · dans Live 11, sur ton ordinateur', '#/certif'),
      el('section.card.glow',
        el('div.cf-introbip', mascot('cool', 64), el('div',
          el('p', el('b', 'Comme le jour J : '), 'un exercice de configuration et d’enregistrement, un d’édition audio et MIDI, un d’arrangement, de mix et d’export.'),
          el('p.small.muted', 'Ouvre Live sur l’ordinateur avec un projet de test (quelques pistes audio et MIDI). Garde ton téléphone à côté : coche chaque consigne réalisée, puis corrige-toi avec le barème.')))),
      el('section.card',
        el('h2', 'Le barème (100 points)'),
        el('div.cf-weights', COMPS.map((k) => el('span.cf-w', { style: { '--c': k.color } }, el('b', k.id), ` ${k.short}`, el('i', `${k.wP} pts`))))),
      el('button.btn3d.primary.big.wide', { type: 'button', onclick: () => { m = { ids: buildMock(Date.now()), ms: 0, running: true, done: {}, grades: {}, phase: 'work' }; t0 = performance.now(); storeMock(m); work(); } }, '🎲 Tirer mes 3 sujets et lancer le chrono'));
  };

  const timerEl = el('span.cf-timer.big');
  const pauseBtn = el('button.btn3d', { type: 'button', onclick: () => { if (m.running) { m.ms = elapsed(); m.running = false; } else { m.running = true; t0 = performance.now(); } save(); paintTimer(); } });
  function paintTimer() {
    const e = elapsed();
    timerEl.textContent = `⏱ ${hms(e)} / ${hms(limit)}`;
    timerEl.classList.toggle('low', limit - e < 15 * 60000);
    pauseBtn.textContent = m.running ? '⏸ Pause' : '▶ Reprendre';
  }
  const howTo = (procId) => {
    const p = procById(procId);
    return p ? el('details.cf-how', el('summary', 'Comment faire ?'), el('ol', p.steps.map(([a, b]) => el('li', el('b', a), ' — ', b))), keyRow(p.keys)) : null;
  };

  function work() {
    const scens = m.ids.map(scenarioById).filter(Boolean);
    wrap.replaceChildren(
      header('🧪 Épreuve pratique blanche', 'Coche chaque consigne réalisée dans Live', '#/certif'),
      el('div.cf-timerbar', timerEl, pauseBtn),
      ...scens.map((s, si) => el('section.card.cf-scen',
        el('small.muted', `Exercice ${si + 1} · environ ${s.minutes} min`),
        el('h2', s.title),
        el('p.cf-brief', s.brief),
        el('ol.cf-tasks', s.tasks.map((t, i) => {
          const key = `${s.id}:${i}`;
          const k = compById(t.c);
          const box = el('input', { type: 'checkbox', checked: !!m.done[key], 'aria-label': `Consigne ${i + 1} faite`, onchange: () => { m.done[key] = box.checked; save(); } });
          return el('li', { style: { '--c': k.color } },
            el('label.cf-task', box, el('span', t.text)),
            el('div.cf-task-meta', el('span.cf-tag', { style: { '--c': k.color } }, `${k.emoji} ${k.id}`), el('span.qchip', `${t.pts} pts`)),
            howTo(t.proc));
        })))),
      el('div.row.gap.wrap',
        el('button.btn3d.primary', { type: 'button', onclick: () => { m.ms = elapsed(); m.running = false; m.phase = 'grade'; storeMock(m); grade(); } }, '✅ J’ai terminé : me corriger'),
        el('button.btn3d.ghost', { type: 'button', onclick: () => abandon() }, 'Abandonner')));
    paintTimer();
    clearInterval(iv);
    iv = setInterval(paintTimer, 1000);
  }

  function grade() {
    clearInterval(iv);
    const scens = m.ids.map(scenarioById).filter(Boolean);
    wrap.replaceChildren(
      header('✅ Auto-correction', 'Sois aussi sévère que le jury : le résultat doit être exactement celui demandé', '#/certif'),
      el('p.small.muted', `Temps passé : ${hms(m.ms)}${m.ms > limit ? ' (au-delà des 2 h de l’examen)' : ''}.`),
      ...scens.map((s, si) => el('section.card.cf-scen',
        el('small.muted', `Exercice ${si + 1}`),
        el('h2', s.title),
        el('ol.cf-tasks', s.tasks.map((t, i) => {
          const key = `${s.id}:${i}`;
          const k = compById(t.c);
          if (m.grades[key] == null) m.grades[key] = m.done[key] ? 1 : 0;
          return el('li', { style: { '--c': k.color } },
            el('p.cf-task', t.text),
            el('div.cf-task-meta', el('span.cf-tag', { style: { '--c': k.color } }, `${k.emoji} ${k.id}`), el('span.qchip', `${t.pts} pts`)),
            segmented([{ value: 1, label: '✓ Réussi' }, { value: 0.5, label: '½ Partiel' }, { value: 0, label: '✗ Raté' }], m.grades[key], (v) => { m.grades[key] = v; storeMock(m); }, 'cf-seg'),
            howTo(t.proc));
        })))),
      el('button.btn3d.primary.big.wide', { type: 'button', onclick: () => results() }, '📊 Voir ma note'));
    storeMock(m);
  }

  function results() {
    const res = scoreMock(m.ids, m.grades);
    update((s) => { s.certif = recordMock(certifOf(s), { res }); });
    const rec = recordExercise({ key: 'certif:mock', title: 'Certif · Épreuve pratique blanche', xp: 20 + Math.round(res.pct / 5), skill: 'autonomie', score: res.pct, success: true });
    dropMock();
    m = null;
    if (res.pass) confetti();
    const weak = COMPS.filter((k) => res.by[k.id] && (100 * res.by[k.id][0]) / res.by[k.id][1] < EXAM.passComp);
    wrap.replaceChildren(
      header('📊 Ta note pratique', `${res.pts} / ${res.max} points`, '#/certif'),
      el('div.cf-result.inline',
        el('div.le-mascot', mascot(res.pass ? 'party' : 'cool', 90, { anim: res.pass ? 'jump' : '' })),
        el('h1', `${res.pct} %`),
        el('p.le-bip', res.pass ? 'Toutes les compétences au-dessus de 50 % : la pratique est solide.' : weak.length ? `À retravailler : ${weak.map((k) => `${k.id} ${k.short}`).join(', ')}.` : `Il faut ${EXAM.passAvg} % : continue !`)),
      el('section.card.cf-bycomp',
        el('h2', 'Par compétence'),
        COMPS.filter((k) => res.by[k.id]).map((k) => {
          const [p, mx] = res.by[k.id];
          const pct = Math.round((100 * p) / mx);
          return el('a.cf-crow', { href: '#/certifprac', style: { '--c': k.color } },
            el('span.cf-cemo', { 'aria-hidden': 'true' }, k.emoji),
            el('span.cf-cname', el('b', k.id), ' ', k.short),
            scoreBar(pct, { color: k.color }),
            el('span.cf-cpct' + (pct >= EXAM.passComp ? '.ok' : '.ko'), `${p}/${mx}`));
        })),
      el('p.small.muted.center', `+${rec.xp} XP · ta note compte pour moitié dans ton niveau « pratique ».`),
      el('div.row.gap.wrap.center',
        el('a.btn3d', { href: '#/certifprac' }, '🧭 Revoir les procédures'),
        el('a.btn3d.primary', { href: '#/certif', 'data-key': 'enter' }, 'Continuer')));
    window.scrollTo(0, 0);
    showBadges(rec.badges);
  }

  function abandon() {
    const close = modal(el('div.center',
      mascot('sad', 80),
      el('h2', 'Abandonner l’épreuve ?'),
      el('p.muted', 'Les sujets et le chrono seront effacés.'),
      el('div.row.gap.wrap.center',
        el('button.btn3d.primary', { type: 'button', onclick: () => close() }, 'Continuer'),
        el('button.btn3d.ghost', { type: 'button', onclick: () => { close(); clearInterval(iv); dropMock(); m = null; intro(); } }, 'Abandonner'))));
  }

  if (!m) intro();
  else if (m.phase === 'grade') grade();
  else work();
  return () => { clearInterval(iv); save(); };
}
