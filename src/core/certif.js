// Préparation à la certification Ableton Live : tirage des examens blancs (même répartition que le vrai QCM),
// séries d'entraînement, corrections, estimation du niveau par compétence, fusion entre appareils.
// Module pur (pas de DOM) : testé dans tests/certif.test.js.
//
// État (s.certif) :
//   date : 'AAAA-MM-JJ' (jour de l'examen) ou null
//   q    : { id: [vues, justes, dernière juste (0/1), horodatage] }   questions, raccourcis, « où cliquer »
//   ex   : [{ t, k: 'full'|'mini', pct, by: { c: [justes, total] }, ms }]   examens blancs (30 derniers)
//   pm   : { procId: [niveau 0|1|2, horodatage] }   auto-évaluation des procédures
//   pd   : { procId: [essais, réussis] }   remise en ordre des étapes
//   px   : [{ t, pct, by: { c: [points, max] } }]   épreuves pratiques blanches (20 dernières)
import { COMPS, EXAM, KEYS } from '../data/certif.js';
import { QCM, CLICKS } from '../data/certif-qcm.js';
import { PROCS, SCENARIOS } from '../data/certif-prac.js';
import { rng, shuffle } from './coursegen.js';

export const COMP_IDS = COMPS.map((c) => c.id);
/** Répartition du vrai QCM : 60 questions. */
export const FULL = Object.fromEntries(COMPS.map((c) => [c.id, c.qcm]));
/** Mini-examen : 20 questions, même équilibre. */
export const MINI = { '1.1': 3, '1.2': 2, '2.1': 3, '2.2': 3, '2.3': 3, '2.4': 2, '3.1': 2, '3.2': 2 };
export const KINDS = {
  full: { name: 'Examen blanc', dist: FULL, minutes: EXAM.qcm.minutes },
  mini: { name: 'Mini-examen', dist: MINI, minutes: 40 },
};

const QBY = new Map(QCM.map((q) => [q.id, q]));
const KBY = new Map(KEYS.map((k) => [`key:${k.keys}`, k]));
const CBY = new Map(CLICKS.map((k) => [k.id, k]));
const PBY = new Map(PROCS.map((p) => [p.id, p]));

export const certifOf = (s) => s?.certif || {};
export const poolOf = (c) => QCM.filter((q) => q.c === c);
export const procsOf = (c) => PROCS.filter((p) => p.c === c);

// ---------- Fabrication des exercices (format de src/learn/exercises.js) ----------

/** Question de QCM : les réponses sont mélangées (la première écrite est la bonne). */
export function qcmItem(q, seed = 1) {
  const order = shuffle(rng(`${seed}:${q.id}`), q.a.map((_, i) => i));
  return {
    t: 'mcq', id: q.id, c: q.c, q: q.q, explain: q.why,
    choices: order.map((i) => q.a[i]), a: order.indexOf(0),
    ...(q.v ? { visual: { k: 'live', show: q.v.show, hl: q.v.hl, version: 11 } } : {}),
  };
}

const modsOf = (k) => k.split('+').slice(0, -1).sort().join('+');
const baseOf = (k) => k.split('+').at(-1);
/** Raccourci : 3 leurres proches (mêmes modificateurs ou même touche). */
export function keyItem(k, seed = 1) {
  const r = rng(`${seed}:key:${k.keys}`);
  const others = [...new Set(KEYS.map((x) => x.keys))].filter((x) => x !== k.keys)
    .map((x) => ({ x, s: (modsOf(x) === modsOf(k.keys) ? 2 : 0) + (baseOf(x) === baseOf(k.keys) ? 2 : 0) + r() * 1.5 }))
    .sort((a, b) => b.s - a.s).slice(0, 3).map((o) => o.x);
  const choices = shuffle(r, [k.keys, ...others]);
  return { t: 'shortcut', id: `key:${k.keys}`, c: null, q: k.action, keys: k.keys, choices, a: choices.indexOf(k.keys), capture: k.capture !== false, explain: k.cat ? `Rubrique « ${k.cat} » du guide de préparation.` : null };
}

/** Où cliquer : maquette de Live 11. */
export const clickItem = (k) => ({ t: 'live', id: k.id, c: k.c, q: k.q, target: k.target, show: k.show, version: 11 });

/** Procédure : remettre les étapes dans l'ordre. */
export function procItem(p, seed = 1) {
  const items = p.steps.map((s) => s[0]);
  return { t: 'order', id: `proc:${p.id}`, c: p.c, q: `Remets dans l’ordre : ${p.title[0].toLowerCase()}${p.title.slice(1)}`, items, words: shuffle(rng(`${seed}:${p.id}`), items), explain: p.steps.map((s, i) => `${i + 1}. ${s[0]} — ${s[1]}`).join('\n') };
}

/** Exercice à partir de son identifiant (révision des erreurs). */
export function itemById(id, seed = 1) {
  if (QBY.has(id)) return qcmItem(QBY.get(id), seed);
  if (KBY.has(id)) return keyItem(KBY.get(id), seed);
  if (CBY.has(id)) return clickItem(CBY.get(id));
  if (id.startsWith('proc:') && PBY.has(id.slice(5))) return procItem(PBY.get(id.slice(5)), seed);
  return null;
}

/** Correction (QCM, raccourci, ordre, clic). */
export function checkItem(item, ans) {
  switch (item.t) {
    case 'mcq': case 'shortcut': return { ok: ans === item.a };
    case 'order': return { ok: Array.isArray(ans) && ans.length === item.items.length && ans.every((x, i) => x === item.items[i]) };
    case 'live': return { ok: [].concat(item.target).includes(ans) };
    default: return { ok: false };
  }
}

// ---------- Priorités : erreurs d'abord, puis le jamais vu, puis le moins bien su ----------
function priority(cs, id, r) {
  const st = cs.q?.[id];
  if (!st) return 1 + r() * 0.5;
  if (!st[2]) return r() * 0.5;
  return 2 + st[1] / Math.max(1, st[0]) + r() * 0.5;
}
const byPriority = (cs, list, idOf, r) => list.map((x) => ({ x, p: priority(cs, idOf(x), r) })).sort((a, b) => a.p - b.p).map((o) => o.x);

// ---------- Examens blancs ----------

/** Tire un examen : n questions par compétence (les moins vues d'abord), mélangées. */
export function buildExam({ kind = 'full', seed = Date.now(), cs = {} } = {}) {
  const K = KINDS[kind] || KINDS.full;
  const r = rng(`exam:${seed}`);
  const ids = [];
  for (const c of COMP_IDS) {
    const pool = shuffle(r, poolOf(c)).map((q) => ({ q, n: cs.q?.[q.id]?.[0] || 0 })).sort((a, b) => a.n - b.n);
    ids.push(...pool.slice(0, K.dist[c] || 0).map((o) => o.q.id));
  }
  return { kind, seed, ids: shuffle(r, ids), minutes: K.minutes };
}

export const examItems = (run) => run.ids.map((id) => QBY.get(id)).filter(Boolean).map((q) => qcmItem(q, run.seed));

/** Note d'un examen : par compétence (seuil 50 %) et au total (objectif 75 %). */
export function scoreExam(items, answers = []) {
  const by = Object.fromEntries(COMP_IDS.map((c) => [c, { ok: 0, n: 0 }]));
  let ok = 0;
  items.forEach((it, i) => {
    const good = answers[i] === it.a;
    if (good) ok++;
    if (by[it.c]) { by[it.c].n++; if (good) by[it.c].ok++; }
  });
  for (const v of Object.values(by)) { v.pct = v.n ? Math.round((100 * v.ok) / v.n) : null; v.pass = v.n ? v.pct >= EXAM.passComp : null; }
  const pct = items.length ? Math.round((100 * ok) / items.length) : 0;
  const pass = Object.values(by).every((v) => v.pass !== false) && pct >= EXAM.passAvg;
  return { ok, n: items.length, pct, by, pass, weak: COMP_IDS.filter((c) => by[c].pass === false) };
}

// ---------- Séries d'entraînement ----------

/**
 * Exercices d'une série. mode :
 *   train (c facultatif) : QCM + « où cliquer » + une procédure ; mistakes : les erreurs à revoir ;
 *   keys : raccourcis ; click : où cliquer ; proc (p) : une procédure et ses raccourcis.
 */
export function buildTraining({ mode = 'train', c = null, p = null, n = 10, cs = {}, seed = Date.now() } = {}) {
  const r = rng(`train:${mode}:${c}:${p}:${seed}`);
  if (mode === 'mistakes') return mistakes(cs).slice(0, 15).map((id) => itemById(id, seed)).filter(Boolean);
  if (mode === 'keys') return byPriority(cs, KEYS, (k) => `key:${k.keys}`, r).slice(0, n).map((k) => keyItem(k, seed));
  if (mode === 'click') return byPriority(cs, c ? CLICKS.filter((k) => k.c === c) : CLICKS, (k) => k.id, r).slice(0, n).map(clickItem);
  if (mode === 'proc') {
    const pr = PBY.get(p);
    if (!pr) return [];
    return [procItem(pr, seed), ...pr.keys.filter((k) => KBY.has(`key:${k}`)).map((k) => keyItem(KBY.get(`key:${k}`), seed))];
  }
  // Série mixte
  const pool = c ? poolOf(c) : QCM;
  let qs = byPriority(cs, pool, (q) => q.id, r);
  if (!c) {
    // Toutes compétences : au plus 2 questions par compétence, les plus faibles d'abord
    const per = {};
    qs = qs.filter((q) => (per[q.c] = (per[q.c] || 0) + 1) <= 2);
  }
  const extra = [];
  const clicks = byPriority(cs, CLICKS.filter((k) => !c || k.c === c), (k) => k.id, r);
  if (clicks.length) extra.push(clickItem(clicks[0]));
  const procs = byPriority(cs, PROCS.filter((x) => !c || x.c === c), (x) => `proc:${x.id}`, r);
  if (procs.length) extra.push(procItem(procs[0], seed));
  const main = qs.slice(0, Math.max(1, n - extra.length)).map((q) => qcmItem(q, seed));
  // Les exercices pratiques au milieu et à la fin, jamais en premier
  const out = [...main];
  if (extra[0]) out.splice(Math.min(out.length, 1 + Math.floor(r() * Math.max(1, out.length - 1))), 0, extra[0]);
  if (extra[1]) out.push(extra[1]);
  return out;
}

// ---------- Enregistrement des réponses ----------

/** Ajoute des réponses [{ id, ok }] aux statistiques. */
export function recordAnswers(cs = {}, results = [], t = Date.now()) {
  const q = { ...(cs.q || {}) };
  const pd = { ...(cs.pd || {}) };
  for (const { id, ok } of results) {
    if (!id) continue;
    if (id.startsWith('proc:')) { const o = pd[id.slice(5)] || [0, 0]; pd[id.slice(5)] = [o[0] + 1, o[1] + (ok ? 1 : 0)]; }
    const o = q[id] || [0, 0, 0, 0];
    q[id] = [o[0] + 1, o[1] + (ok ? 1 : 0), ok ? 1 : 0, t];
  }
  return { ...cs, q, pd };
}

export function recordExam(cs = {}, { kind, res, ms = 0, t = Date.now() }) {
  const by = Object.fromEntries(Object.entries(res.by).filter(([, v]) => v.n).map(([c, v]) => [c, [v.ok, v.n]]));
  return { ...cs, ex: [...(cs.ex || []), { t, k: kind, pct: res.pct, by, ms: Math.round(ms) }].slice(-30) };
}

export const setMastery = (cs = {}, procId, lvl, t = Date.now()) => ({ ...cs, pm: { ...(cs.pm || {}), [procId]: [lvl, t] } });
export const masteryOf = (cs, procId) => cs?.pm?.[procId]?.[0] ?? null;

/** Identifiants dont la dernière réponse était fausse (les plus récentes d'abord). */
export function mistakes(cs = {}) {
  return Object.entries(cs.q || {}).filter(([id, v]) => !v[2] && (QBY.has(id) || KBY.has(id) || CBY.has(id) || (id.startsWith('proc:') && PBY.has(id.slice(5)))))
    .sort((a, b) => (b[1][3] || 0) - (a[1][3] || 0)).map(([id]) => id);
}

// ---------- Niveau estimé ----------

/**
 * Théorie d'une compétence : dernières réponses justes ÷ max(questions vues, 12).
 * Il faut donc avoir vu assez de questions pour monter haut.
 */
export function theoryOf(cs = {}, c) {
  const pool = poolOf(c);
  let seen = 0, ok = 0;
  for (const q of pool) { const st = cs.q?.[q.id]; if (st) { seen++; ok += st[2]; } }
  return { seen, total: pool.length, ok, pct: Math.round((100 * ok) / Math.max(seen, Math.min(pool.length, 12))) };
}

/** Pratique d'une compétence : auto-évaluation des procédures (et dernière épreuve blanche). */
export function practiceOf(cs = {}, c) {
  const ps = procsOf(c);
  const vals = ps.map((p) => {
    const lvl = masteryOf(cs, p.id);
    if (lvl != null) return lvl * 50;
    return cs.pd?.[p.id]?.[1] ? 25 : 0;
  });
  const procPct = ps.length ? Math.round(vals.reduce((a, b) => a + b, 0) / ps.length) : 0;
  const mock = [...(cs.px || [])].reverse().find((x) => x.by?.[c]);
  const mockPct = mock ? Math.round((100 * mock.by[c][0]) / Math.max(1, mock.by[c][1])) : null;
  return { procs: ps.length, mastered: vals.filter((v) => v >= 100).length, procPct, mockPct, pct: mockPct == null ? procPct : Math.round((procPct + mockPct) / 2) };
}

/** Bilan : par compétence, moyenne pondérée comme l'examen, réussite, points faibles. */
export function readiness(cs = {}) {
  const comps = COMPS.map((k) => {
    const th = theoryOf(cs, k.id), pr = practiceOf(cs, k.id);
    return { id: k.id, th: th.pct, pr: pr.pct, theory: th, practice: pr, ok: th.pct >= EXAM.passComp && pr.pct >= EXAM.passComp };
  });
  const sumT = COMPS.reduce((a, k) => a + k.wT, 0), sumP = COMPS.reduce((a, k) => a + k.wP, 0);
  const theory = Math.round(COMPS.reduce((a, k, i) => a + k.wT * comps[i].th, 0) / sumT);
  const practice = Math.round(COMPS.reduce((a, k, i) => a + k.wP * comps[i].pr, 0) / sumP);
  const global = Math.round((theory + practice) / 2);
  const seen = QCM.filter((q) => cs.q?.[q.id]).length;
  return {
    comps, theory, practice, global, seen, total: QCM.length,
    pass: comps.every((x) => x.ok) && global >= EXAM.passAvg,
    weak: [...comps].sort((a, b) => Math.min(a.th, a.pr) - Math.min(b.th, b.pr)).slice(0, 3).map((x) => x.id),
  };
}

// ---------- Épreuve pratique blanche ----------

/** Un sujet par exercice (configuration, édition, arrangement-mix-export). */
export function buildMock(seed = Date.now()) {
  const r = rng(`mock:${seed}`);
  return [1, 2, 3].map((ex) => { const list = SCENARIOS.filter((s) => s.ex === ex); return list[Math.floor(r() * list.length)].id; });
}
export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id) || null;

/** Note d'une épreuve blanche : grades { 'scénario:index': 0 | 0.5 | 1 }. */
export function scoreMock(ids, grades = {}) {
  const by = {};
  let pts = 0, max = 0;
  for (const s of ids.map(scenarioById).filter(Boolean)) {
    s.tasks.forEach((t, i) => {
      const g = grades[`${s.id}:${i}`] || 0;
      by[t.c] = by[t.c] || [0, 0];
      by[t.c][0] += g * t.pts; by[t.c][1] += t.pts;
      pts += g * t.pts; max += t.pts;
    });
  }
  const pct = max ? Math.round((100 * pts) / max) : 0;
  return { pts, max, pct, by, pass: Object.values(by).every(([p, m]) => (100 * p) / m >= EXAM.passComp) && pct >= EXAM.passAvg };
}

export const recordMock = (cs = {}, { res, t = Date.now() }) => ({ ...cs, px: [...(cs.px || []), { t, pct: res.pct, by: res.by }].slice(-20) });

// ---------- Date de l'examen ----------

/** Jours restants avant 'AAAA-MM-JJ' (0 = aujourd'hui, négatif = passé). */
export function daysUntil(date, today = new Date()) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [y, m, d] = date.split('-').map(Number);
  const a = Date.UTC(y, m - 1, d);
  const b = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((a - b) / 86400000);
}

// ---------- Synchro entre appareils ----------

/** Fusion (older, newer) : rien de ce qui a été travaillé n'est perdu. */
export function mergeCertif(a = {}, b = {}) {
  a = a || {}; b = b || {};
  const q = { ...(a.q || {}) };
  for (const [id, v] of Object.entries(b.q || {})) { const o = q[id]; if (!o || v[0] > o[0] || (v[0] === o[0] && (v[3] || 0) >= (o[3] || 0))) q[id] = v; }
  const pm = { ...(a.pm || {}) };
  for (const [id, v] of Object.entries(b.pm || {})) { const o = pm[id]; if (!o || (v[1] || 0) >= (o[1] || 0)) pm[id] = v; }
  const pd = { ...(a.pd || {}) };
  for (const [id, v] of Object.entries(b.pd || {})) { const o = pd[id]; if (!o || v[0] >= o[0]) pd[id] = v; }
  const union = (x = [], y = [], max) => { const m = new Map(); [...x, ...y].forEach((e) => m.set(e.t, e)); return [...m.values()].sort((u, v) => u.t - v.t).slice(-max); };
  return { ...a, ...b, date: 'date' in b ? b.date : a.date ?? null, q, pm, pd, ex: union(a.ex, b.ex, 30), px: union(a.px, b.px, 20) };
}
