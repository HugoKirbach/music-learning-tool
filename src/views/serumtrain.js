// Entraînement Serum 2 : parcours en 8 modules (maîtrise = quiz + étapes de tutos), quiz sur captures,
// défis de sound design (dont celui de la semaine) et fiches des styles Hard House, Hard Groove, Hard Trance.
import { el, header, segmented, toast, shuffle } from '../ui.js';
import { recordExercise } from '../store.js';
import { SEC, SKEYS, GLOSS, PATH, DEFIS, STYLES, COACH_URL } from '../data/serumcoach.js';
import { esc, shot, audioBox, coach, saveCoach, mastery, ring } from './serumkit.js';

const pick = (a, n) => shuffle([...a]).slice(0, n);
const ATLAS = { 'Hard House': 'hardhouse', 'Hard Trance': 'hardtrance' };

export function makeQuiz(only) {
  const keys = SKEYS.filter((k) => !k.startsWith('osc_') || only); const pool = only ? keys.filter((k) => only.includes(k)) : keys;
  const qs = [];
  for (const k of pick(pool, only ? 3 : 4)) { const opts = pick([k, ...pick(keys.filter((x) => x !== k && !x.startsWith('osc_')), 3)], 4); qs.push({ sec: k, img: k, q: 'Quel module est surligné ?', opts: opts.map((x) => SEC[x].name), a: SEC[k].name, why: SEC[k].what }); }
  const params = []; for (const k of SKEYS) for (const [p, d] of Object.entries(SEC[k].p)) if (!/Mêmes|Astuce/.test(p)) params.push({ k, p, d });
  const pp = only ? params.filter((x) => only.includes(x.k)) : params;
  for (const x of pick(pp, only ? 7 : 4)) { const opts = pick([x.d, ...pick(params.filter((y) => y.d !== x.d), 3).map((y) => y.d)], 4); qs.push({ sec: x.k, q: `Dans ${SEC[x.k].name}, à quoi sert « ${x.p} » ?`, opts, a: x.d, why: SEC[x.k].what }); }
  if (!only) for (const [n, d] of pick(GLOSS, 2)) { const opts = pick([n, ...pick(GLOSS.filter((g) => g[0] !== n), 3).map((g) => g[0])], 4); qs.push({ q: `Quelle notion correspond à : « ${d} »`, opts, a: n, why: d }); }
  return pick(qs, 10);
}

export function weekNo(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return [t.getUTCFullYear(), Math.ceil(((t - y) / 864e5 + 1) / 7)];
}

export function render(root, params) {
  let tab = ['path', 'quiz', 'defis', 'styles'].includes(params.tab) ? params.tab : 'path';
  let quiz = { qs: makeQuiz(), i: 0, ok: 0, ans: null, mod: null };
  let sCur = Object.keys(STYLES).includes(params.s) ? params.s : 'Hard Trance';
  const out = el('div');
  let seg;
  const go = (t) => { tab = t; seg.replaceWith(seg = mkSeg()); paint(); };
  const mkSeg = () => segmented([{ value: 'path', label: '🧭 Parcours' }, { value: 'quiz', label: '❓ Quiz' }, { value: 'defis', label: '🎯 Défis' }, { value: 'styles', label: '🗂️ Fiches style' }], tab, (v) => { tab = v; paint(); });
  seg = mkSeg();

  const paintPath = () => {
    const M = mastery();
    out.replaceChildren(
      el('div.card.sc-pathhead', ring(M.total, `Maîtrise de Serum 2 : ${M.total} %`, 64), el('div', el('h3', 'Maîtrise de Serum 2'), el('p.small.muted', 'Points : 10 par bonne réponse au quiz du module, 6 par étape de tuto cochée. Un module se débloque quand le précédent atteint 40 %.'))),
      ...M.rows.map(({ m, i, qr, st, pts, open }) => el('div.card.sc-mod' + (open ? '' : '.lock'),
        ring(open ? pts : 0, `${m.n} : ${pts} %`, 52),
        el('div', el('b', `${i + 1}. ${m.n}`), el('p.small.muted', `${m.d} · ${qr} bonne${qr > 1 ? 's' : ''} réponse${qr > 1 ? 's' : ''}, ${st} étape${st > 1 ? 's' : ''} faite${st > 1 ? 's' : ''}`), el('div.sc-mini', el('span', { style: { width: `${pts}%` } }))),
        open ? el('div.row.gap.wrap',
          el('button.btn.small', { type: 'button', onclick: () => { quiz = { qs: makeQuiz(m.k), i: 0, ok: 0, ans: null, mod: m.n }; go('quiz'); } }, '❓ Quiz'),
          el('a.btn.small.ghost', { href: `#/serumlex?g=${m.k[0]}` }, '🔎 Lexique')) : el('span.small.muted', '🔒 Verrouillé'))));
  };

  const paintQuiz = () => {
    const { qs, i, ok, ans } = quiz;
    if (i >= qs.length) {
      out.replaceChildren(el('div.card.sc-win', el('div.sc-score', `${ok} / ${qs.length}`),
        el('p', `${ok === qs.length ? 'Parfait, tu connais Serum 2 sur le bout des doigts.' : ok >= 7 ? 'Très bien. Relis le lexique pour les questions ratées.' : 'Passe un moment dans le lexique, puis retente.'} Tes bonnes réponses comptent dans ton parcours.`),
        el('button.btn3d.primary', { type: 'button', onclick: () => { quiz = { qs: makeQuiz(), i: 0, ok: 0, ans: null, mod: null }; paint(); } }, 'Nouveau quiz')));
      return;
    }
    const q = qs[i];
    const card = el('div.card');
    card.innerHTML = `<div class="small muted">${quiz.mod ? esc(quiz.mod) + ' · ' : ''}Question ${i + 1} sur ${qs.length} · ${ok} bonne${ok > 1 ? 's' : ''} réponse${ok > 1 ? 's' : ''}</div><div class="sc-prog"><i style="width:${i / qs.length * 100}%"></i></div>
      ${q.img ? `<div class="sc-qshot">${shot(q.img, '?')}</div>` : ''}<h3>${esc(q.q)}</h3>
      <div class="sc-qopts">${q.opts.map((o, j) => `<button type="button" class="btn answer ${ans !== null ? (o === q.a ? 'right' : j === ans ? 'wrong' : '') : ''}" data-o="${j}" ${ans !== null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${ans !== null ? `<p class="muted">${q.opts[ans] === q.a ? '✅ Bonne réponse.' : '❌ Réponse : ' + esc(q.a) + '.'} ${esc(q.why)}</p><button class="btn3d primary" type="button" data-next>${i + 1 < qs.length ? 'Question suivante' : 'Voir mon score'}</button>` : ''}`;
    card.addEventListener('click', (e) => {
      const b = e.target.closest('[data-o]');
      if (b && quiz.ans === null) {
        quiz.ans = +b.dataset.o; const good = q.opts[quiz.ans] === q.a; if (good) quiz.ok++;
        if (q.sec) saveCoach((c) => { const s = c.stats[q.sec] || { r: 0, t: 0 }; c.stats = { ...c.stats, [q.sec]: { r: s.r + (good ? 1 : 0), t: s.t + 1 } }; });
        if (quiz.i + 1 >= quiz.qs.length) recordExercise({ key: 'serum:quiz', title: 'Quiz Serum 2', xp: 10 + quiz.ok * 2, skill: 'sound', success: quiz.ok >= 7, score: Math.round(quiz.ok / quiz.qs.length * 100) });
        paintQuiz(); out.querySelector('[data-next]')?.focus(); return;
      }
      if (e.target.closest('[data-next]')) { quiz.i++; quiz.ans = null; paintQuiz(); }
    });
    out.replaceChildren(card);
  };

  const defiCard = (d, i, weekly) => {
    const c = coach(); const when = c.defis[i];
    return el('div.card.sc-defi' + (weekly ? '.weekly' : ''),
      weekly ? el('div.small.muted', `🏆 Défi de la semaine ${weekNo()[1]}`) : null,
      el('h3', d.t), el('p', d.d), el('p.small.muted', el('b', 'Contrainte : '), d.c),
      d.audio ? Object.assign(el('div'), { innerHTML: audioBox([{ src: d.audio, label: d.audioLabel || 'Référence :' }], '') }) : null,
      when ? el('div.sc-ok', `✅ Réussi le ${when}`) : null,
      el('div.row.gap.wrap',
        el('button.btn.small' + (when ? '' : '.good'), { type: 'button', onclick: () => {
          saveCoach((cc) => { const x = { ...cc.defis }; if (x[i]) delete x[i]; else x[i] = new Date().toISOString().slice(0, 10); cc.defis = x; });
          if (!when) { recordExercise({ key: 'serum:defi', title: `Défi Serum : ${d.t}`, xp: 30, skill: 'sound', success: true }); toast('Défi réussi : +30 XP 🎯', 'good'); }
          paint();
        } }, when ? 'Annuler' : '✓ J’ai réussi'),
        el('a.btn.small.ghost', { href: COACH_URL, target: '_blank', rel: 'noopener', title: 'Ouvre Serum Coach (ton propre compte Claude)' }, '✨ Solution avec Claude ↗')));
  };
  const paintDefis = () => {
    const c = coach(); const [y, w] = weekNo(); const wi = (y * 53 + w) % DEFIS.length; const n = DEFIS.filter((_, i) => c.defis[i]).length;
    const fams = [...new Set(DEFIS.map((d) => d.f))];
    out.replaceChildren(defiCard(DEFIS[wi], wi, true),
      el('p.muted', `Recrée le son à la main dans Serum 2, en respectant la contrainte. ${n}/${DEFIS.length} défis réussis. Coincé ? « Solution avec Claude » ouvre Serum Coach, qui écrit le tuto (avec ton compte Claude).`),
      ...fams.flatMap((f) => [el('h3.sc-grp', f), el('div.sc-tlist', ...DEFIS.map((d, i) => (d.f === f ? defiCard(d, i) : null)).filter(Boolean))]));
  };

  const paintStyles = () => {
    const s = STYLES[sCur]; const tot = s.structure.reduce((a, x) => a + x[1], 0);
    const fiche = el('div.sc-fiche');
    fiche.innerHTML = `<div class="card"><h2>${esc(sCur)}</h2>
      <div class="sc-metrics"><div>Tempo<b>${esc(s.bpm)}</b></div><div>Tonalité<b>${esc(s.tonalite)}</b></div></div>
      <h3>Groove</h3><p>${esc(s.groove)}</p>
      <h3>Structure type (en mesures)</h3><div class="sc-struct">${s.structure.map(([n, m]) => `<div class="${/Drop|Groove/.test(n) ? 'drop' : ''}" style="flex:${m}" title="${esc(n)} : ${m} mesures">${esc(n)}<br>${m}</div>`).join('')}</div><p class="small muted">${tot} mesures au total, environ ${Math.round(tot * 4 / parseInt(s.bpm, 10) * 10) / 10} minutes.</p>
      <h3>Mix</h3><p>${esc(s.mix)}</p></div>
      <div class="card"><h3>Sons typiques</h3><div class="sc-chips">${s.sons.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <p class="small muted">Le tuto de chacun s'écrit dans Serum Coach (avec ton compte Claude), puis s'importe dans tes tutos.</p>
      <h3>Artistes</h3><p>${s.artistes.map(esc).join(', ')}</p></div>`;
    out.replaceChildren(
      segmented(Object.keys(STYLES), sCur, (v) => { sCur = v; paintStyles(); }),
      fiche,
      el('div.row.gap.wrap.sc-foot',
        el('a.btn3d.primary', { href: COACH_URL, target: '_blank', rel: 'noopener' }, '✨ Tuto d’un son typique ↗'),
        ATLAS[sCur] ? el('a.btn3d', { href: `#/atlas?g=${ATLAS[sCur]}` }, `🗺️ ${sCur} dans l’Atlas (démo, maquette)`) : null));
  };

  const paint = () => ({ path: paintPath, quiz: paintQuiz, defis: paintDefis, styles: paintStyles })[tab]();
  root.append(header('🧭 Entraînement Serum 2', 'Parcours, quiz sur les captures, défis de sound design et fiches de tes styles.'), el('div.sc-segrow', seg), out);
  paint();
}
