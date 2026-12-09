// Certification : QCM. Deux façons de jouer :
//  - examen blanc (m=exam, k=full|mini) : chrono, aucune correction avant la fin, navigation libre, questions marquées,
//    reprise si on quitte l'app, note par compétence et revue des erreurs ;
//  - séries d'entraînement (m=train|mistakes|keys|click|proc) : façon Duolingo, correction immédiate avec explication,
//    les erreurs reviennent en fin de série.
import { el, modal, confetti, showBadges } from '../ui.js';
import { getState, update, recordExercise } from '../store.js';
import { bipReact, bipEnding } from '../learn/bip.js';
import { renderItem, typeLabel } from '../learn/exercises.js';
import { mascot, stopSpec } from '../learn/kit.js';
import { viewKeys } from '../shortcuts.js';
import { COMPS, EXAM, compById } from '../data/certif.js';
import { procById } from '../data/certif-prac.js';
import { certifOf, KINDS, buildExam, examItems, scoreExam, buildTraining, checkItem, recordAnswers, recordExam } from '../core/certif.js';

const RUN_KEY = 'beatforge.certif.run';
/** Examen blanc en cours (gardé sur cet appareil seulement). */
export function savedRun() {
  try { const r = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); return r && Array.isArray(r.ids) && KINDS[r.kind] ? r : null; } catch (e) { return null; }
}
const storeRun = (r) => { try { localStorage.setItem(RUN_KEY, JSON.stringify(r)); } catch (e) { /* stockage plein : tant pis pour la reprise */ } };
const dropRun = () => { try { localStorage.removeItem(RUN_KEY); } catch (e) { /* rien */ } };

const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };
const wideScreen = () => matchMedia('(min-width: 1000px)').matches;
const twoCol = (it) => it.t === 'live' || (it.t === 'mcq' && !!it.visual);
const HOWTO = { live: 'Touche la bonne zone dans la maquette de Live 11 : elle s’allume. Puis « Vérifier ».' };
const compLabel = (c) => { const k = compById(c); return k ? `${k.emoji} ${k.id} · ${k.short}` : ''; };

/** Barre de score d'une compétence, avec le seuil de 50 %. */
export function scoreBar(pct, { color = 'var(--uc)', mark = EXAM.passComp } = {}) {
  const p = Math.max(0, Math.min(100, pct || 0));
  return el('span.cf-bar' + (pct != null && pct < mark ? '.low' : ''), { style: { '--c': color } }, el('i', { style: { width: `${p}%` } }), el('b', { style: { left: `${mark}%` }, 'aria-hidden': 'true' }));
}

export function render(root, params = {}) {
  return params.m === 'exam' ? examView(root, params) : trainView(root, params);
}

// =====================================================================
// Examen blanc
// =====================================================================
function examView(root, params) {
  const kind = KINDS[params.k] ? params.k : 'mini';
  const K = KINDS[kind];
  let run = savedRun();
  if (!run || run.kind !== kind || params.new) run = { ...buildExam({ kind, cs: certifOf(getState()) }), ans: [], flags: [], ms: 0, pos: 0 };
  const items = examItems(run);
  const n = items.length;
  const limit = K.minutes * 60000;
  let t0 = performance.now(), cur = null, done = false;
  const elapsed = () => run.ms + (performance.now() - t0);
  const save = () => { if (done) return; run.ms = elapsed(); t0 = performance.now(); storeRun(run); };
  storeRun(run);

  const fill = el('div.lp-fill');
  const timer = el('span.cf-timer', { role: 'timer', 'aria-label': 'Temps restant' });
  const top = el('div.lesson-top',
    el('button.lesson-x', { type: 'button', 'aria-label': 'Quitter l’examen', onclick: () => quit() }, '✕'),
    el('div.lp-bar', { role: 'progressbar', 'aria-label': 'Questions répondues' }, fill),
    timer,
    el('button.cf-gridbtn', { type: 'button', title: 'Toutes les questions', onclick: () => openGrid() }, '☰'));
  const head = el('div.lsn-title');
  const body = el('div.lesson-body');
  const flagBtn = el('button.btn3d.ghost.cf-flag', { type: 'button', onclick: () => { run.flags[run.pos] = !run.flags[run.pos]; save(); paint(); } }, '⚑');
  const prev = el('button.btn3d.ghost', { type: 'button', 'aria-label': 'Question précédente', onclick: () => go(run.pos - 1) }, '‹');
  const next = el('button.btn3d.primary.lf-btn', { type: 'button', 'data-key': 'enter', onclick: () => (run.pos < n - 1 ? go(run.pos + 1) : finish()) }, 'Suivante');
  const foot = el('div.lesson-foot.cf-foot', el('div.lf-inner', el('div.lf-btns', flagBtn, prev, next)));
  const shell = el('div.lsn.cf-exam', top, head, body, foot);
  root.append(shell);

  const answered = () => run.ans.filter((a) => a != null && a >= 0).length;
  function paint() {
    fill.style.width = `${Math.round((100 * answered()) / n)}%`;
    head.textContent = `${K.name} · question ${run.pos + 1} sur ${n}`;
    flagBtn.classList.toggle('on', !!run.flags[run.pos]);
    flagBtn.textContent = run.flags[run.pos] ? '⚑ Marquée' : '⚑ Marquer';
    flagBtn.title = 'Marquer pour y revenir avant de terminer';
    prev.disabled = run.pos === 0;
    next.textContent = run.pos < n - 1 ? 'Suivante' : 'Terminer';
  }
  function tick() {
    const left = limit - elapsed();
    timer.textContent = `⏱ ${mmss(left)}`;
    timer.classList.toggle('low', left < 5 * 60000);
    if (left <= 0 && !done) finish(true);
  }
  function show() {
    cur?.destroy();
    stopSpec();
    const it = items[run.pos];
    const api = { setReady: () => { if (!cur) return; run.ans[run.pos] = cur.value(); save(); paint(); }, submit() {}, enter() {} };
    cur = renderItem(it, api);
    const given = run.ans[run.pos];
    if (given != null && given >= 0) cur.node.querySelectorAll('.choice3d')[given]?.click();
    const two = twoCol(it) && wideScreen();
    body.replaceChildren(el('div.ex.t-' + it.t + (two ? '.two' : ''),
      el('div.ex-head', el('span.ex-type', it.visual ? '👀 Observe la capture' : '🤔 Une seule bonne réponse'), el('h2.ex-q', it.q)),
      el('div.ex-content', cur.node)));
    body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter');
    window.scrollTo(0, 0);
    paint();
  }
  function go(i) {
    if (i < 0 || i >= n) return;
    run.pos = i;
    save();
    show();
  }
  function openGrid() {
    const close = modal(el('div.cf-grid-modal',
      el('h2', '🗂️ Toutes les questions'),
      el('p.small.muted', `${answered()} répondues sur ${n}${run.flags.filter(Boolean).length ? ` · ${run.flags.filter(Boolean).length} marquée(s) ⚑` : ''}. Touche un numéro pour y aller.`),
      el('div.cf-navgrid', items.map((_, i) => el('button' + (run.ans[i] != null && run.ans[i] >= 0 ? '.done' : '') + (run.flags[i] ? '.flag' : '') + (i === run.pos ? '.cur' : ''), {
        type: 'button', 'aria-label': `Question ${i + 1}`, onclick: () => { close(); go(i); },
      }, String(i + 1)))),
      el('div.row.gap.wrap.center',
        el('button.btn3d', { type: 'button', onclick: () => close() }, 'Continuer'),
        el('button.btn3d.primary', { type: 'button', onclick: () => { close(); finish(); } }, 'Terminer l’examen'))));
  }
  function quit() {
    save();
    const close = modal(el('div.center',
      mascot('cool', 80),
      el('h2', 'Faire une pause ?'),
      el('p.muted', 'Ton examen est gardé : tu le reprendras là où tu en es, avec le temps qu’il te restait.'),
      el('div.row.gap.wrap.center',
        el('button.btn3d.primary', { type: 'button', onclick: () => close() }, 'Continuer l’examen'),
        el('button.btn3d.ghost', { type: 'button', onclick: () => { close(); location.hash = '#/certif'; } }, 'Pause'))));
  }
  function finish(timeUp = false) {
    if (done) return;
    const left = n - answered();
    if (!timeUp && left > 0) {
      const close = modal(el('div.center',
        mascot('wow', 80),
        el('h2', `${left} question${left > 1 ? 's' : ''} sans réponse`),
        el('p.muted', 'À l’examen, une case vide est un point perdu : réponds au moins au hasard avant de terminer.'),
        el('div.row.gap.wrap.center',
          el('button.btn3d.primary', { type: 'button', onclick: () => { close(); const i = items.findIndex((_, k) => !(run.ans[k] >= 0)); go(i); } }, 'Aller à la première'),
          el('button.btn3d.ghost', { type: 'button', onclick: () => { close(); end(false); } }, 'Terminer quand même'))));
      return;
    }
    end(timeUp);
  }
  function end(timeUp) {
    save();
    done = true;
    clearInterval(iv);
    cur?.destroy(); cur = null;
    dropRun();
    const ms = Math.min(limit, run.ms);
    const res = scoreExam(items, run.ans);
    update((s) => { s.certif = recordExam(recordAnswers(certifOf(s), items.map((it, i) => ({ id: it.id, ok: run.ans[i] === it.a }))), { kind, res, ms }); });
    const xp = Math.round((kind === 'full' ? 60 : 25) * (0.5 + res.pct / 200));
    const rec = recordExercise({ key: 'certif:exam', title: `Certif · ${K.name}`, xp, skill: 'autonomie', score: res.pct, success: true });
    if (res.pass) confetti();
    results({ res, ms, timeUp, xp: rec.xp, rec });
  }
  function results({ res, ms, timeUp, xp, rec }) {
    const wrong = items.map((it, i) => ({ it, i, given: run.ans[i] })).filter((x) => x.given !== x.it.a);
    const weakest = COMPS.map((k) => ({ k, p: res.by[k.id] })).filter((x) => x.p.n).sort((a, b) => a.p.pct - b.p.pct)[0];
    const review = el('div.cf-review', { hidden: true }, wrong.map(({ it, i, given }) => el('section.card.cf-rv',
      el('small.muted', `Question ${i + 1} · ${compLabel(it.c)}`),
      el('h3', it.q),
      given != null && given >= 0 ? el('p.cf-bad', '✕ Ta réponse : ', el('b', it.choices[given])) : el('p.cf-bad', '✕ Sans réponse'),
      el('p.cf-good', '✓ Bonne réponse : ', el('b', it.choices[it.a])),
      it.explain ? el('p.small', '💡 ', it.explain) : null)));
    shell.classList.add('done');
    shell.replaceChildren(el('div.cf-result',
      el('div.le-mascot', mascot(res.pass ? 'party' : res.pct >= 50 ? 'cool' : 'sad', 100, { anim: res.pass ? 'jump' : '' })),
      el('h1', timeUp ? '⏱ Temps écoulé !' : res.pass ? 'Objectif atteint !' : 'Pas encore…'),
      el('p.le-bip', res.pass
        ? 'Toutes les compétences au-dessus de 50 % et plus de 75 % au total : à ce niveau, le QCM est dans la poche.'
        : res.weak.length ? `Il manque ${res.weak.length > 1 ? 'les compétences' : 'la compétence'} ${res.weak.join(', ')} sous les 50 % : une seule suffit à rater la certification.` : `Il faut 75 % au total : encore ${EXAM.passAvg - res.pct} points.`),
      el('div.le-tiles',
        el('div.le-tile.acc', el('small', 'Score'), el('b', `${res.pct} %`)),
        el('div.le-tile.xp', el('small', 'Justes'), el('b', `${res.ok}/${res.n}`)),
        el('div.le-tile.time', el('small', 'Temps'), el('b', mmss(ms)))),
      el('section.card.cf-bycomp',
        el('h2', 'Par compétence'),
        el('p.small.muted', 'Le trait marque le seuil de 50 %.'),
        COMPS.filter((k) => res.by[k.id].n).map((k) => el('a.cf-crow', { href: `#/certifquiz?m=train&c=${k.id}`, style: { '--c': k.color } },
          el('span.cf-cemo', { 'aria-hidden': 'true' }, k.emoji),
          el('span.cf-cname', el('b', k.id), ' ', k.short),
          scoreBar(res.by[k.id].pct, { color: k.color }),
          el('span.cf-cpct' + (res.by[k.id].pass ? '.ok' : '.ko'), `${res.by[k.id].ok}/${res.by[k.id].n}`)))),
      el('p.small.muted.center', `+${xp} XP · ${res.n} questions tirées comme à l’examen.`),
      el('div.row.gap.wrap.center',
        wrong.length ? el('button.btn3d', { type: 'button', onclick: (e) => { review.hidden = !review.hidden; e.currentTarget.textContent = review.hidden ? `📋 Revoir mes ${wrong.length} erreurs` : 'Masquer la correction'; } }, `📋 Revoir mes ${wrong.length} erreurs`) : null,
        weakest && weakest.p.pct < 100 ? el('a.btn3d', { href: `#/certifquiz?m=train&c=${weakest.k.id}` }, `🎯 Travailler la ${weakest.k.id}`) : null,
        el('a.btn3d.primary', { href: '#/certif', 'data-key': 'enter' }, 'Continuer')),
      review));
    window.scrollTo(0, 0);
    showBadges(rec.badges);
  }

  viewKeys({ left: () => go(run.pos - 1), right: () => go(run.pos + 1) });
  window.__bfCertif = { exam: () => ({ items, run }), item: () => (done ? null : items[run.pos]) };
  const onHide = () => { if (document.visibilityState === 'hidden') save(); };
  document.addEventListener('visibilitychange', onHide);
  const iv = setInterval(tick, 1000);
  tick();
  if (run.pos >= n) run.pos = 0;
  if (!done) show();
  return () => { save(); clearInterval(iv); document.removeEventListener('visibilitychange', onHide); cur?.destroy(); stopSpec(); };
}

// =====================================================================
// Séries d'entraînement (façon leçon)
// =====================================================================
function trainView(root, params) {
  const mode = ['train', 'mistakes', 'keys', 'click', 'proc'].includes(params.m) ? params.m : 'train';
  const comp = params.c ? compById(params.c) : null;
  const proc = params.p ? procById(params.p) : null;
  const items = buildTraining({ mode, c: comp?.id || null, p: proc?.id || null, n: mode === 'keys' ? 12 : 10, cs: certifOf(getState()), seed: Date.now() });
  const title = mode === 'mistakes' ? 'Mes erreurs à revoir' : mode === 'keys' ? 'Raccourcis du guide' : mode === 'click' ? 'Où cliquer dans Live 11' : mode === 'proc' ? (proc?.title || 'Procédure') : comp ? `${comp.id} · ${comp.short}` : 'Série rapide · toutes compétences';
  const back = proc ? `#/certifprac?p=${proc.id}` : '#/certif';
  const again = `#/certifquiz?${new URLSearchParams({ ...params, r: Date.now() }).toString()}`;
  if (!items.length) {
    root.append(el('div.lsn', el('div.lesson-end',
      mascot(mode === 'mistakes' ? 'party' : 'sad', 96),
      el('h1', mode === 'mistakes' ? 'Aucune erreur à revoir 🎉' : 'Rien à faire ici'),
      el('p.le-sub', mode === 'mistakes' ? 'Toutes tes dernières réponses sont justes. Lance un examen blanc pour en trouver de nouvelles !' : 'Cette série est introuvable.'),
      el('div.row.gap.wrap.center',
        mode === 'mistakes' ? el('a.btn3d', { href: '#/certifquiz?m=exam&k=mini&new=1' }, '📝 Mini-examen') : null,
        el('a.btn3d.primary', { href: back, 'data-key': 'enter' }, 'Retour')))));
    return;
  }

  const queue = items.map((it) => ({ it, retry: false }));
  const total = queue.length;
  let pos = 0, settled = 0, graded = 0, correctFirst = 0, combo = 0, bestCombo = 0, answered = 0, mistakes = 0;
  let cur = null, phase = 'answer', wasWrong = false;
  const t0 = Date.now();

  const fill = el('div.lp-fill');
  const comboEl = el('div.lp-combo');
  const paintTop = () => { fill.style.width = `${Math.round((100 * settled) / total)}%`; comboEl.textContent = combo >= 3 ? `🔥 ${combo}` : ''; };
  const top = el('div.lesson-top',
    el('button.lesson-x', { type: 'button', 'aria-label': 'Quitter la série', onclick: () => quit() }, '✕'),
    el('div.lp-bar', { role: 'progressbar', 'aria-label': 'Progression de la série' }, fill),
    comboEl);
  const body = el('div.lesson-body');
  const msg = el('div.lf-msg');
  const btn = el('button.btn3d.primary.lf-btn', { type: 'button', 'data-key': 'enter', onclick: () => (phase === 'answer' ? check() : next()) }, 'Vérifier');
  const foot = el('div.lesson-foot', el('div.lf-inner', msg, el('div.lf-btns', btn)));
  const shell = el('div.lsn', { style: comp || proc ? { '--uc': compById(comp?.id || proc.c).color } : null }, top, el('div.lsn-title', `🏅 Certif · ${title}`), body, foot);
  root.append(shell);

  function show() {
    cur?.destroy();
    stopSpec();
    if (pos >= queue.length) { finish(); return; }
    const { it, retry } = queue[pos];
    phase = 'answer';
    foot.className = 'lesson-foot';
    msg.replaceChildren();
    const api = { setReady: (b) => { if (phase === 'answer') btn.disabled = !b; }, submit: () => { if (phase === 'answer') check(); }, enter: () => { if (!btn.disabled) btn.click(); } };
    try { cur = renderItem(it, api); } catch (e) { console.error(e); pos++; settled++; show(); return; }
    const two = twoCol(it) && wideScreen();
    body.replaceChildren(el('div.ex.t-' + it.t + (retry ? '.retry' : '') + (two ? '.two' : ''),
      el('div.ex-head',
        el('span.ex-type', retry ? '🔁 On y revient' : it.t === 'order' ? '🧭 Procédure' : typeLabel(it)),
        it.c && !comp ? el('span.cf-tag', { style: { '--c': compById(it.c)?.color } }, compLabel(it.c)) : null,
        el('h2.ex-q', it.q),
        HOWTO[it.t] ? el('p.ex-howto', el('span', { 'aria-hidden': 'true' }, '👉 '), HOWTO[it.t]) : null,
        el('div.ex-explain', { hidden: true })),
      el('div.ex-content', cur.node)));
    btn.textContent = 'Vérifier';
    btn.disabled = cur.ready !== true;
    body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter');
    window.scrollTo(0, 0);
    paintTop();
  }

  function check() {
    if (phase !== 'answer') return;
    const entry = queue[pos];
    const { it } = entry;
    phase = 'feedback';
    answered++;
    let res;
    try { res = checkItem(it, cur.value()); } catch (e) { console.error(e); res = { ok: false }; }
    cur.reveal(res);
    if (!entry.retry) {
      graded++;
      if (res.ok) correctFirst++;
      update((s) => { s.certif = recordAnswers(certifOf(s), [{ id: it.id, ok: res.ok }]); });
    }
    if (res.ok) { combo++; bestCombo = Math.max(bestCombo, combo); settled++; } else {
      mistakes++; combo = 0;
      if (!entry.retry) queue.push({ it, retry: true }); else settled++;
    }
    const answer = res.ok ? null : cur.answerText?.();
    const explain = it.t === 'order' ? null : it.explain || cur.explain?.() || null;
    const lastWrong = wasWrong; wasWrong = !res.ok;
    const party = res.ok && combo >= 3;
    const side = body.querySelector('.ex.two .ex-explain');
    const explainLeft = !!(side && explain);
    if (explainLeft) { side.hidden = false; side.className = 'ex-explain ' + (res.ok ? 'good' : 'bad'); side.replaceChildren(el('b', res.ok ? '✓ Pourquoi' : '✕ À retenir'), el('p', explain)); }
    msg.replaceChildren(
      el('div.lf-bip', mascot(res.ok ? (party ? 'party' : 'happy') : 'sad', 58, { anim: party ? 'jump' : res.ok ? 'hop' : 'droop' }), el('span.lf-icon', res.ok ? '✓' : '✕')),
      el('div',
        el('b.lf-title', `${bipReact({ ok: res.ok, combo, retry: entry.retry, wasWrong: res.ok && lastWrong, hearts: null })}${party ? ` 🔥 ${combo} d’affilée` : ''}`),
        answer ? el('p.lf-answer', 'Bonne réponse : ', el('b', answer)) : null,
        explain && !explainLeft ? el('p.lf-text', explain) : null,
        !res.ok && !entry.retry ? el('p.lf-text.small', '🔁 Elle reviendra à la fin de la série.') : null));
    foot.className = 'lesson-foot ' + (res.ok ? 'good' : 'bad');
    btn.disabled = false;
    btn.textContent = 'Continuer';
    paintTop();
  }

  function next() { pos++; show(); }

  function finish() {
    cur?.destroy(); cur = null;
    const acc = graded ? Math.round((100 * correctFirst) / graded) : 100;
    const perfect = mistakes === 0;
    const rec = recordExercise({ key: `certif:${mode}`, title: `Certif · ${title}`, xp: 6 + correctFirst, skill: 'autonomie', score: acc, success: true });
    if (perfect) confetti();
    const mood = perfect ? 'party' : acc >= 70 ? 'happy' : 'cool';
    shell.classList.add('done');
    shell.replaceChildren(el('div.lesson-end',
      el('div.le-mascot', mascot(mood, 110, { anim: perfect ? 'jump' : '' })),
      el('h1', perfect ? 'Sans faute !' : 'Série terminée !'),
      el('p.le-bip', bipEnding({ kind: 'practice', perfect, acc, layers: 0 })),
      el('div.le-tiles',
        el('div.le-tile.xp', el('small', 'XP gagnés'), el('b', `+${rec.xp}`)),
        el('div.le-tile.acc', el('small', 'Précision'), el('b', `${acc} %`)),
        el('div.le-tile.time', el('small', 'Temps'), el('b', mmss(Date.now() - t0)))),
      bestCombo >= 5 ? el('p.le-badge', `🔥 Meilleure série : ${bestCombo}`) : null,
      el('div.row.gap.wrap.center',
        el('a.btn3d', { href: again }, '🏋️ Encore'),
        el('a.btn3d.primary', { href: back, 'data-key': 'enter' }, 'Continuer'))));
    window.scrollTo(0, 0);
    showBadges(rec.badges);
  }

  function quit() {
    if (!answered || shell.classList.contains('done')) { location.hash = back; return; }
    const close = modal(el('div.center',
      mascot('sad', 80),
      el('h2', 'Quitter la série ?'),
      el('p.muted', 'Tes réponses déjà données sont gardées dans tes statistiques.'),
      el('div.row.gap.wrap.center',
        el('button.btn3d.primary', { type: 'button', onclick: () => close() }, 'Continuer'),
        el('button.btn3d.ghost', { type: 'button', onclick: () => { close(); location.hash = back; } }, 'Quitter'))));
  }

  viewKeys({ space: () => cur?.onSpace?.() });
  window.__bfCertif = { item: () => (phase === 'answer' && queue[pos] ? queue[pos].it : null) };
  show();
  return () => { cur?.destroy(); stopSpec(); };
}
