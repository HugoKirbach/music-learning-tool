// Onglet « Certif » : préparation à la certification Ableton Live (QCM 2 h + pratique 2 h).
// Compte à rebours, niveau estimé par compétence (théorie et pratique, seuil 50 %), accès aux examens blancs,
// aux séries ciblées, aux procédures, à l'épreuve pratique blanche et aux fiches.
import { el, modal, toast, sectionHead } from '../ui.js';
import { getState, update } from '../store.js';
import { mascot } from '../learn/kit.js';
import { COMPS, FIELDS, EXAM } from '../data/certif.js';
import { PROCS } from '../data/certif-prac.js';
import { certifOf, readiness, mistakes, daysUntil, KINDS } from '../core/certif.js';
import { savedRun, scoreBar } from './certifquiz.js';
import { savedMock } from './certifprac.js';

function ring(pct, label, size = 92) {
  const r = 30, c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  n.setAttribute('viewBox', '0 0 72 72'); n.setAttribute('width', size); n.setAttribute('height', size);
  n.setAttribute('class', 'lring' + (p >= EXAM.passAvg ? ' full' : ''));
  n.setAttribute('role', 'img'); n.setAttribute('aria-label', `Niveau estimé : ${label}`);
  n.innerHTML = `<circle cx="36" cy="36" r="${r}" class="lring-bg"/><circle cx="36" cy="36" r="${r}" class="lring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c}" transform="rotate(-90 36 36)"/><text x="36" y="${label.length > 3 ? 40 : 42}" text-anchor="middle" class="${label.length > 3 ? 'sm' : ''}">${label}</text>`;
  requestAnimationFrame(() => requestAnimationFrame(() => n.querySelector('.lring-fg')?.setAttribute('stroke-dashoffset', String(c * (1 - p / 100)))));
  return n;
}

const fmtDate = (d) => { const [y, m, j] = d.split('-').map(Number); return new Date(y, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
const dayStamp = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const tile = (href, emoji, name, desc, cls = '') => el('a.cf-tile' + cls, { href }, el('span.cf-tile-emo', { 'aria-hidden': 'true' }, emoji), el('span.cf-tile-text', el('b', name), desc ? el('span', desc) : null));

function bipLine(R, days, cs) {
  if (days != null && days < 0) return ['Ton examen est passé. Bravo d’être allé au bout !', 'Change la date pour une prochaine session.'];
  if (days === 0) return ['C’est le grand jour ! Relis la fiche « Jour J » et respire.', 'Pas de nouvelles notions aujourd’hui : juste les raccourcis.'];
  if (!R.seen) return ['On prépare ta certification Live ensemble ?', 'Commence par une série rapide : 10 questions, 3 minutes.'];
  const weak = COMPS.find((k) => k.id === R.weak[0]);
  if (R.pass) return ['Tu es au niveau partout. Garde le rythme avec un examen blanc par semaine.', days != null ? `J-${days} : tu es prêt·e.` : 'Pense à fixer la date de ton examen.'];
  const why = R.comps.find((x) => x.id === weak.id);
  const part = why.th <= why.pr ? 'la théorie' : 'la pratique';
  return [`Point faible : ${weak.id} ${weak.short} (${part}).`, days != null ? `J-${days} · ${mistakes(cs).length ? `${mistakes(cs).length} erreurs à revoir` : 'aucune erreur en attente'}` : 'Fixe la date de ton examen pour un compte à rebours.'];
}

function pickDate(cs, done) {
  const input = el('input', { type: 'date', value: cs.date || '', min: new Date().toISOString().slice(0, 10), 'aria-label': 'Date de l’examen' });
  const close = modal(el('div',
    el('h2', '📅 Date de ton examen'),
    el('p.small.muted', 'Elle sert au compte à rebours (rien n’est envoyé à personne).'),
    input,
    el('div.row.gap.wrap', { style: { marginTop: '14px' } },
      el('button.btn3d.primary', { type: 'button', onclick: () => { update((s) => { s.certif = { ...certifOf(s), date: input.value || null }; }); close(); done(); toast(input.value ? 'Date enregistrée 📅' : 'Date retirée', 'good'); } }, 'Enregistrer'),
      cs.date ? el('button.btn3d.ghost', { type: 'button', onclick: () => { update((s) => { s.certif = { ...certifOf(s), date: null }; }); close(); done(); } }, 'Retirer la date') : null,
      el('button.btn3d.ghost', { type: 'button', onclick: () => close() }, 'Annuler'))));
  setTimeout(() => input.focus(), 60);
}

export function render(root) {
  let unsub = null;
  const paint = () => {
    const cs = certifOf(getState());
    const R = readiness(cs);
    const days = daysUntil(cs.date);
    const run = savedRun();
    const mock = savedMock();
    const nMist = mistakes(cs).length;
    const [say, sub] = bipLine(R, days, cs);

    const hero = el('section.learn-hero.cf-hero', { 'aria-label': 'Ma préparation' },
      el('div.lh-top',
        el('div.lh-mascot', mascot(R.pass ? 'cool' : days != null && days <= 3 && days >= 0 ? 'wow' : 'happy', 64, { anim: '' })),
        el('div.lh-say', el('p', say), el('small', sub)),
        ring(R.global, `${R.global}%`, 78)),
      el('div.lh-today',
        el('a.lh-tile.cf-date' + (days != null && days >= 0 && days <= 7 ? '.soon' : ''), { href: '#/certif', onclick: (e) => { e.preventDefault(); pickDate(cs, paint); } },
          el('span.lh-ico', { 'aria-hidden': 'true' }, '📅'),
          el('div', el('small', 'Examen'), el('b', days == null ? 'Fixer la date' : days > 0 ? `J-${days}` : days === 0 ? 'Aujourd’hui' : 'Passé'))),
        el('div.lh-tile', el('span.lh-ico', { 'aria-hidden': 'true' }, '📝'), el('div', el('small', 'Théorie'), el('b', `${R.theory} %`))),
        el('div.lh-tile', el('span.lh-ico', { 'aria-hidden': 'true' }, '🎛️'), el('div', el('small', 'Pratique'), el('b', `${R.practice} %`)))),
      run
        ? el('a.btn3d.primary.big.wide', { href: `#/certifquiz?m=exam&k=${run.kind}` }, `▶ Reprendre le ${KINDS[run.kind].name.toLowerCase()} (${run.ans.filter((a) => a != null && a >= 0).length}/${run.ids.length})`)
        : el('a.btn3d.primary.big.wide', { href: '#/certifquiz?m=train' }, R.seen ? '▶ Série rapide · 10 questions' : '▶ Commencer · 10 questions'),
      days != null && days > 0 ? el('p.small.muted.cf-when', `Examen ${fmtDate(cs.date)}. ${R.seen}/${R.total} questions déjà vues.`) : el('p.small.muted.cf-when', `${R.seen}/${R.total} questions déjà vues · niveau estimé comme le jury : moyenne pondérée théorie + pratique.`));

    const theory = el('section.cf-sec',
      sectionHead('cf-th', '📝 Théorie · QCM', `${EXAM.qcm.questions} questions en ${EXAM.qcm.minutes / 60} h, une seule bonne réponse sur ${EXAM.qcm.choices}.`),
      el('div.cf-tiles',
        tile('#/certifquiz?m=exam&k=full&new=1', '🏁', 'Examen blanc', '60 questions · 2 h · comme le jour J', '.feature'),
        tile('#/certifquiz?m=exam&k=mini&new=1', '⏱️', 'Mini-examen', '20 questions · 40 min'),
        tile('#/certifquiz?m=mistakes', '🔁', 'Mes erreurs', nMist ? `${nMist} à revoir` : 'Rien en attente', nMist ? '.hot' : ''),
        tile('#/certifquiz?m=keys', '⌨️', 'Raccourcis', 'Ceux du guide, Mac et PC'),
        tile('#/certifquiz?m=click', '🖱️', 'Où cliquer ?', 'Dans la maquette de Live 11')));

    const comps = el('section.cf-sec',
      sectionHead('cf-comp', '🎯 Les 8 compétences', 'Touche une compétence pour t’entraîner dessus. Il faut 50 % partout, en théorie et en pratique.'),
      FIELDS.map((f) => el('div.cf-field',
        el('h3.cf-fname', `${f.id}. ${f.name}`),
        COMPS.filter((k) => k.field === f.id).map((k) => {
          const x = R.comps.find((c) => c.id === k.id);
          return el('div.cf-comp' + (x.ok ? '.ok' : ''), { style: { '--c': k.color } },
            el('a.cf-comp-main', { href: `#/certifquiz?m=train&c=${k.id}`, 'aria-label': `S’entraîner : ${k.id} ${k.title}` },
              el('span.cf-cemo', { 'aria-hidden': 'true' }, k.emoji),
              el('span.cf-comp-text',
                el('b', `${k.id} · ${k.short}`),
                el('span.cf-comp-bars',
                  el('span.cf-lbl', 'Théorie'), scoreBar(x.th, { color: k.color }), el('small', `${x.th} %`),
                  el('span.cf-lbl', 'Pratique'), scoreBar(x.pr, { color: k.color }), el('small', `${x.pr} %`)),
                el('span.cf-comp-meta', `QCM : ${k.qcm} questions · ${x.theory.seen}/${x.theory.total} vues`))),
            el('a.cf-sheet', { href: `#/certifmemo?c=${k.id}`, title: `Fiche ${k.id}` }, '📄'));
        }))));

    const mastered = PROCS.filter((p) => cs.pm?.[p.id]?.[0] === 2).length;
    const practice = el('section.cf-sec',
      sectionHead('cf-pr', '🎛️ Pratique · Ableton Live', `${EXAM.practice.exercises} exercices en ${EXAM.practice.minutes / 60} h sur le poste d’examen.`),
      el('div.cf-tiles',
        tile('#/certifprac', '🧭', 'Procédures pas à pas', `${mastered}/${PROCS.length} maîtrisées`, '.feature'),
        tile('#/certifprac?m=mock', '🧪', 'Épreuve pratique blanche', mock ? 'En cours : reprendre' : '3 exercices · 2 h, devant Live', mock ? '.hot' : ''),
        tile('#/certifmemo?s=live12', '🆚', 'Live 11 ou 12 ?', 'Les différences à connaître')));

    const memo = el('section.cf-sec',
      sectionHead('cf-memo', '📚 Révisions', 'Les fiches à relire dans le métro.'),
      el('div.cf-tiles',
        tile('#/certifmemo', '📄', 'Fiches compétences', 'Notions et questions du guide'),
        tile('#/certifmemo?s=keys', '⌨️', 'Tableau des raccourcis', 'Mac (⌘) et PC (Ctrl)'),
        tile('#/certifmemo?s=nums', '🧮', 'Chiffres à savoir', 'Latence, dB, formats, tempo'),
        tile('#/certifmemo?s=day', '🗓️', 'Le jour J', 'Règles, barème, conseils')));

    const ex = [...(cs.ex || [])].reverse().slice(0, 5);
    const px = [...(cs.px || [])].reverse().slice(0, 3);
    const history = ex.length || px.length ? el('section.cf-sec',
      sectionHead('cf-hist', '📈 Mes examens blancs'),
      el('div.cf-hist',
        ex.map((e) => el('div.cf-hrow', el('span', e.k === 'full' ? '🏁' : '⏱️'), el('span.cf-hname', `${KINDS[e.k]?.name || 'Examen'} · ${dayStamp(e.t)}`), el('b.qchip' + (e.pct >= EXAM.passAvg ? '.ok' : ''), `${e.pct} %`))),
        px.map((e) => el('div.cf-hrow', el('span', '🧪'), el('span.cf-hname', `Épreuve pratique · ${dayStamp(e.t)}`), el('b.qchip' + (e.pct >= EXAM.passAvg ? '.ok' : ''), `${e.pct} %`))))) : null;

    root.replaceChildren(el('div.learn.cf-hub',
      hero, theory, comps, practice, memo, history,
      el('p.small.muted.cf-foot', `Préparation à la certification « ${EXAM.name} » (${EXAM.version}), d’après le référentiel de compétences et le guide de préparation. Réussite : 50 % minimum dans chaque compétence en théorie et en pratique, et ${EXAM.passAvg} % de moyenne. En cas d’échec, nouvelle tentative après ${EXAM.retryDays} jours.`)));
  };
  paint();
  // La date et les statistiques peuvent changer (synchro, autre onglet)
  const onFocus = () => { if (document.visibilityState === 'visible') paint(); };
  document.addEventListener('visibilitychange', onFocus);
  unsub = () => document.removeEventListener('visibilitychange', onFocus);
  return () => unsub?.();
}
