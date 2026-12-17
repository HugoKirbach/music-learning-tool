// Onglet « Coach » : sound design dans Serum 2 et mix/mastering, intégrés depuis Serum Coach.
// Bip résume où tu en es, puis les rubriques : tutos, lexique, entraînement, fiches style, mix & master.
import { el, htile, sectionHead, plural, toast } from '../ui.js';
import { mascot } from '../learn/kit.js';
import { getState, subscribe, recordExercise } from '../store.js';
import { serumOf, parseTuto } from '../core/serumstate.js';
import { MIXGUIDE, DEFIS } from '../data/serumcoach.js';
import { mastery, ring, aiCard, saveCoach, allTutos } from './serumkit.js';

/** Bouton « Importer un tuto » (fichier .json exporté par Serum Coach, ou texte collé). */
export function importButton(after) {
  const input = el('input', { type: 'file', accept: '.json,application/json,text/plain', hidden: true, onchange: async (e) => { const f = e.target.files[0]; if (f) take(await f.text()); e.target.value = ''; } });
  const take = (txt) => {
    try {
      const t = parseTuto(txt);
      let fresh = true;
      saveCoach((c) => { fresh = !c.tutos.some((x) => x.id === t.id); c.tutos = [t, ...c.tutos.filter((x) => x.id !== t.id)]; c.deleted = c.deleted.filter((x) => x !== t.id); });
      if (fresh) recordExercise({ key: 'serum:import', title: 'Tuto Serum importé', xp: 10, skill: 'sound', success: true });
      toast(`Tuto « ${t.titre} » ${fresh ? 'ajouté' : 'mis à jour'} 📘`, 'good');
      after?.(t);
    } catch (x) { toast(x.message, 'bad', 4000); }
  };
  const paste = async () => {
    let txt = '';
    try { txt = await navigator.clipboard.readText(); } catch (e) { /* lecture refusée */ }
    if (!txt.includes('"etapes"')) txt = prompt('Colle ici le tuto copié depuis Serum Coach :') || '';
    if (txt) take(txt);
  };
  return el('div.row.gap.wrap',
    el('button.btn', { type: 'button', onclick: () => input.click() }, '📥 Importer un fichier'),
    el('button.btn', { type: 'button', onclick: paste }, '📋 Coller un tuto'), input);
}

export function render(root) {
  const paint = () => {
    const s = getState(); const c = serumOf(s); const M = mastery(c);
    const tutos = allTutos(c); const stepsDone = tutos.reduce((a, t) => a + Object.values(t.done || {}).filter(Boolean).length, 0);
    const mixN = MIXGUIDE.filter((_, i) => c.mixDone[i]).length; const defN = DEFIS.filter((_, i) => c.defis[i]).length;
    const next = M.rows.find((r) => r.open && r.pts < 40);
    const say = !stepsDone ? ['On fait sonner Serum 2 ensemble ?', 'Commence par le tuto basse donk : 8 étapes, avec les sons avant/après.']
      : next ? [`Module à travailler : ${next.m.n}.`, `${next.pts} % · fais son quiz pour le débloquer.`]
        : ['Tu maîtrises tous les modules de Serum 2 !', 'Passe au mix & master de tes morceaux.'];
    root.replaceChildren(
      el('section.learn-hero.sc-hero', { 'aria-label': 'Mon coach Serum & mix' },
        el('div.lh-top',
          el('div.lh-mascot', mascot(M.total >= 80 ? 'cool' : 'happy', 64)),
          el('div.lh-say', el('p', say[0]), el('small', say[1])),
          ring(M.total, `Maîtrise de Serum 2 : ${M.total} %`)),
        el('div.lh-today',
          el('a.lh-tile', { href: '#/serumtuto' }, el('span.lh-ico', { 'aria-hidden': 'true' }, '📘'), el('div', el('small', 'Tutos'), el('b', plural(tutos.length, 'son')))),
          el('a.lh-tile', { href: '#/serumtrain?tab=defis' }, el('span.lh-ico', { 'aria-hidden': 'true' }, '🎯'), el('div', el('small', 'Défis'), el('b', `${defN}/${DEFIS.length}`))),
          el('a.lh-tile', { href: '#/mixmaster?tab=guide' }, el('span.lh-ico', { 'aria-hidden': 'true' }, '🎚️'), el('div', el('small', 'Mix & master'), el('b', `${mixN}/${MIXGUIDE.length} étapes`)))),
        el('a.btn3d.primary.big.wide', { href: '#/serumtuto?id=exemple-donk' }, stepsDone ? '▶ Continuer un tuto' : '▶ Commencer · basse donk')),

      el('section.home-section', sectionHead('coach-serum', '🎛️ Sound design dans Serum 2', 'Chaque étape te dit où cliquer, la valeur à mettre et pourquoi, sur les captures de ton Serum 2.'),
        el('div.home-tiles',
          htile('#/serumtuto', '📘', 'Mes tutos pas à pas', `${plural(tutos.length, 'tuto')} · ${plural(stepsDone, 'étape faite', 'étapes faites')}`, '.feature'),
          htile('#/serumlex', '🔎', 'Lexique de l’interface', 'Chaque zone de Serum 2 expliquée, sur capture'),
          htile('#/serumtrain', '🧭', 'Parcours et quiz', `8 modules · maîtrise ${M.total} %`),
          htile('#/serumtrain?tab=defis', '🎯', 'Défis sound design', `${defN}/${DEFIS.length} réussis · un défi par semaine`),
          htile('#/serumtrain?tab=styles', '🗂️', 'Fiches style', 'Hard House, Hard Groove, Hard Trance'),
          htile('#/serumlex?tab=wt', '🌊', 'Wavetables', '289 tables (usine et packs), à chercher'))),

      el('section.home-section', sectionHead('coach-mix', '🎚️ Mix & master', 'Rendre ton morceau propre, fort et prêt pour le club ou le streaming.'),
        el('div.home-tiles',
          htile('#/mixmaster', '🩻', 'Analyser mon morceau', 'LUFS, pics, résonances, stems : quoi corriger et où', '.feature'),
          htile('#/mixmaster?tab=guide', '🧭', 'Les étapes dans Ableton', `${mixN}/${MIXGUIDE.length} maîtrisées · tes plugins + gratuits`),
          htile('#/mixmaster?tab=ear', '👂', 'Oreille de mixeur', 'Fréquence boostée, compression, clipping'),
          htile('#/mixmaster?tab=check', '✅', 'Checklist avant export', 'Headroom, true peak, mono, format'))),

      el('section.home-section', sectionHead('coach-ai', '✨ Avec Claude', 'Pour un son que l’app ne connaît pas encore.'),
        aiCard(),
        el('div.card', el('b', '📥 Ramener un tuto généré'), el('p.small.muted', 'Dans Serum Coach, ouvre ton tuto et clique « Exporter vers BeatForge » : copie-le ou télécharge le fichier, puis importe-le ici. Il rejoint tes tutos, avec ta progression synchronisée.'),
          importButton((t) => { location.hash = `#/serumtuto?id=${encodeURIComponent(t.id)}`; }))),
    );
  };
  paint();
  return subscribe(paint);
}
