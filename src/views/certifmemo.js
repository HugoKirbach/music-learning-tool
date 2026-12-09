// Certification : fiches de révision (à relire sur téléphone).
//   (sans paramètre) sommaire · c=1.1 fiche d'une compétence · s=keys raccourcis · s=nums chiffres · s=day jour J · s=live12 différences.
import { el, header, segmented } from '../ui.js';
import { getState } from '../store.js';
import { keycaps, isMac } from '../learn/kit.js';
import { comboLabel } from '../data/ableton.js';
import { COMPS, FIELDS, EXAM, KEYS, MOUSE, NUMBERS, LIVE12, DAY_TIPS, compById } from '../data/certif.js';
import { PROCS } from '../data/certif-prac.js';
import { certifOf, theoryOf, practiceOf, masteryOf } from '../core/certif.js';

export function render(root, params = {}) {
  if (params.c && compById(params.c)) return compSheet(root, compById(params.c));
  if (params.s === 'keys') return keysSheet(root);
  if (params.s === 'nums') return numsSheet(root);
  if (params.s === 'day') return daySheet(root);
  if (params.s === 'live12') return live12Sheet(root);
  return index(root);
}

function index(root) {
  root.append(el('div.cf-page',
    header('📚 Fiches de révision', 'Le référentiel, compétence par compétence', '#/certif'),
    FIELDS.map((f) => el('section.cf-sec',
      el('h2.cf-fname', `${f.id}. ${f.name}`),
      el('div.cf-tiles', COMPS.filter((k) => k.field === f.id).map((k) => el('a.cf-tile', { href: `#/certifmemo?c=${k.id}`, style: { '--c': k.color } },
        el('span.cf-tile-emo', { 'aria-hidden': 'true' }, k.emoji),
        el('span.cf-tile-text', el('b', `${k.id} · ${k.short}`), el('span', k.title))))))),
    el('section.cf-sec',
      el('h2.cf-fname', 'Mémos'),
      el('div.cf-tiles',
        el('a.cf-tile', { href: '#/certifmemo?s=keys' }, el('span.cf-tile-emo', '⌨️'), el('span.cf-tile-text', el('b', 'Raccourcis'), el('span', 'Le tableau du guide, et quelques extras'))),
        el('a.cf-tile', { href: '#/certifmemo?s=nums' }, el('span.cf-tile-emo', '🧮'), el('span.cf-tile-text', el('b', 'Chiffres et formules'), el('span', 'Latence, dB, formats, tempo'))),
        el('a.cf-tile', { href: '#/certifmemo?s=day' }, el('span.cf-tile-emo', '🗓️'), el('span.cf-tile-text', el('b', 'Le jour J'), el('span', 'Déroulé, barème, conseils'))),
        el('a.cf-tile', { href: '#/certifmemo?s=live12' }, el('span.cf-tile-emo', '🆚'), el('span.cf-tile-text', el('b', 'Live 11 ou 12'), el('span', 'Si le poste n’est pas en Live 11')))))));
}

function compSheet(root, k) {
  const cs = certifOf(getState());
  const th = theoryOf(cs, k.id), pr = practiceOf(cs, k.id);
  const i = COMPS.indexOf(k);
  const prev = COMPS[i - 1], next = COMPS[i + 1];
  root.append(el('div.cf-page.cf-fiche', { style: { '--uc': k.color, '--c': k.color } },
    header(`${k.emoji} ${k.id} · ${k.title}`, `Champ ${k.field} · ${FIELDS.find((f) => f.id === k.field).name}`, '#/certifmemo'),
    el('div.cf-sheet-stats',
      el('span.cf-stat', el('small', 'QCM'), el('b', `${k.qcm} questions`)),
      el('span.cf-stat', el('small', 'Poids théorie'), el('b', `${k.wT} %`)),
      el('span.cf-stat', el('small', 'Poids pratique'), el('b', `${k.wP} %`)),
      el('span.cf-stat', el('small', 'Ton niveau'), el('b', `${th.pct} % · ${pr.pct} %`))),
    el('section.card.glow', el('b', '🎯 Pourquoi'), el('p', k.goal)),
    el('section.card',
      el('h2', 'Ce que tu dois savoir faire'),
      el('ul.cf-list', k.tasks.map((t) => el('li', t))),
      el('h3', 'À l’épreuve pratique'),
      el('ul.cf-list.prac', k.prac.map((t) => el('li', t)))),
    el('section.card',
      el('h2', 'Notions clés'),
      el('dl.cf-notions', k.notions.map(([term, def]) => [el('dt', term), el('dd', def)]))),
    el('section.card',
      el('h2', 'Questions du guide'),
      el('p.small.muted', 'Les exemples donnés par le guide de préparation. Réponds dans ta tête, puis ouvre la réponse.'),
      k.guideQ.map(([q, a]) => el('details.cf-qa', el('summary', q), el('p', a)))),
    el('section.card',
      el('h2', 'Procédures'),
      PROCS.filter((p) => p.c === k.id).map((p) => { const lvl = masteryOf(cs, p.id); return el('a.cf-prow', { href: `#/certifprac?p=${p.id}` }, el('span.cf-prow-text', el('b', p.title), el('span', p.goal)), el('span.qchip' + (lvl === 2 ? '.ok' : ''), lvl === 2 ? 'Maîtrisée' : lvl === 1 ? 'En cours' : lvl === 0 ? 'À revoir' : 'À faire')); })),
    el('div.row.gap.wrap',
      el('a.btn3d.primary', { href: `#/certifquiz?m=train&c=${k.id}` }, `🎯 10 questions sur la ${k.id}`),
      el('a.btn3d', { href: `#/certifquiz?m=click&c=${k.id}` }, '🖱️ Où cliquer')),
    el('div.cf-prevnext',
      prev ? el('a.qchip', { href: `#/certifmemo?c=${prev.id}` }, `‹ ${prev.id} ${prev.short}`) : el('span'),
      next ? el('a.qchip', { href: `#/certifmemo?c=${next.id}` }, `${next.id} ${next.short} ›`) : null)));
}

function keysSheet(root) {
  let mac = isMac();
  const table = el('div.cf-keytable');
  const cats = [...new Set(KEYS.map((k) => k.cat))];
  const paint = () => table.replaceChildren(...cats.map((cat) => el('section.card',
    el('h2', cat),
    KEYS.filter((k) => k.cat === cat).map((k) => el('div.cf-keyrow' + (k.extra ? '.extra' : ''),
      el('span', k.action, k.extra ? el('small.muted', ' (en plus du guide)') : null),
      el('span.cf-keycap', keycaps(comboLabel(k.keys, mac)), k.alt ? el('small.muted', ` ou ${k.alt}`) : null))))),
  el('section.card',
    el('h2', 'Gestes à la souris'),
    MOUSE.map(([a, g]) => el('div.cf-keyrow', el('span', a), el('span.small', g.replace(/Alt/g, mac ? 'Option' : 'Alt').replace(/Maj/g, mac ? 'Shift' : 'Maj'))))));
  paint();
  root.append(el('div.cf-page',
    header('⌨️ Raccourcis à connaître', 'D’après le tableau du guide de préparation', '#/certifmemo'),
    el('div.row.gap.wrap', segmented([{ value: false, label: '🪟 PC (Ctrl)' }, { value: true, label: '🍎 Mac (⌘ Cmd)' }], mac, (v) => { mac = v; paint(); }),
      el('a.btn3d.primary', { href: '#/certifquiz?m=keys' }, '⌨️ S’entraîner')),
    table));
}

function numsSheet(root) {
  root.append(el('div.cf-page',
    header('🧮 Chiffres et formules', 'Ce qui tombe souvent dans les QCM', '#/certifmemo'),
    NUMBERS.map(([title, rule, ex]) => el('section.card.cf-num', el('h3', title), el('p.cf-rule', rule), el('p.small.muted', ex))),
    el('a.btn3d.primary.wide', { href: '#/certifquiz?m=train' }, '🎯 Série rapide')));
}

function daySheet(root) {
  root.append(el('div.cf-page',
    header('🗓️ Le jour J', `Certification ${EXAM.code} · ${EXAM.name}`, '#/certifmemo'),
    el('section.card.glow',
      el('h2', 'Le déroulé'),
      el('ul.cf-list',
        el('li', el('b', 'Théorie : '), `QCM de ${EXAM.qcm.questions} questions en ${EXAM.qcm.minutes / 60} h, une seule bonne réponse sur ${EXAM.qcm.choices} (questions tirées au hasard dans les 8 compétences : 8, 7, 8, 8, 8, 7, 7, 7).`),
        el('li', el('b', 'Pratique : '), `${EXAM.practice.exercises} exercices en ${EXAM.practice.minutes / 60} h sur un poste équipé de Live, d’une interface audio, d’un micro et d’un contrôleur MIDI.`),
        el('li', el('b', 'Jury : '), 'un formateur certifié Ableton et un membre pédagogique ; les copies sont anonymisées.'),
        el('li', el('b', 'Réussite : '), `au moins ${EXAM.passComp} % dans chaque compétence, en théorie et en pratique, et ${EXAM.passAvg} % de moyenne.`),
        el('li', el('b', 'Échec : '), `nouvelle tentative possible après ${EXAM.retryDays} jours.`))),
    el('section.card',
      el('h2', 'Le barème'),
      el('div.cf-wtable',
        el('div.cf-wrow.head', el('span', 'Compétence'), el('span', 'QCM'), el('span', 'Théorie'), el('span', 'Pratique')),
        COMPS.map((k) => el('div.cf-wrow', { style: { '--c': k.color } }, el('span', `${k.emoji} ${k.id} ${k.short}`), el('span', String(k.qcm)), el('span', `${k.wT} %`), el('span', `${k.wP} %`))))),
    el('p.small.muted', 'La compétence 2.4 (arranger) pèse 21 % de la pratique : c’est elle qui rapporte le plus de points le jour J.'),
    DAY_TIPS.map(([emo, t, d]) => el('section.card.cf-tip', el('span.cf-tip-emo', { 'aria-hidden': 'true' }, emo), el('div', el('b', t), el('p', d))))));
}

function live12Sheet(root) {
  root.append(el('div.cf-page',
    header('🆚 Live 11 ou Live 12 ?', 'Le référentiel est écrit pour Live 11', '#/certifmemo'),
    el('section.card.glow', el('p', 'Toutes les questions et procédures de cette préparation suivent Live 11. Si le poste d’examen est en Live 12, presque tout reste identique ; voici ce qui change de nom ou de place.')),
    LIVE12.map(([t, d]) => el('section.card', el('h3', t), el('p', d))),
    el('p.small.muted', 'Le parcours « Apprendre » de l’app suit Live 12 : la maquette de Live y affiche Main au lieu de Master, et le Scale Mode dans les clips.')));
}
