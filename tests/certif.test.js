// Préparation à la certification : contenu cohérent avec le référentiel, tirage des examens, notes, fusion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMPS, EXAM, KEYS, FIELDS } from '../src/data/certif.js';
import { QCM, CLICKS } from '../src/data/certif-qcm.js';
import { PROCS, SCENARIOS } from '../src/data/certif-prac.js';
import { LIVE_ZONES } from '../src/data/ableton.js';
import {
  FULL, MINI, buildExam, examItems, scoreExam, buildTraining, checkItem, recordAnswers, recordExam, mistakes,
  theoryOf, practiceOf, readiness, setMastery, buildMock, scoreMock, recordMock, mergeCertif, daysUntil, itemById, keyItem,
} from '../src/core/certif.js';
import { mergeStates } from '../src/core/merge.js';

const solve = (it) => (it.t === 'order' ? [...it.items] : it.t === 'live' ? [].concat(it.target)[0] : it.a);

test('le référentiel : 8 compétences, 60 questions, poids à 100 %', () => {
  assert.equal(COMPS.length, 8);
  assert.equal(COMPS.reduce((a, c) => a + c.qcm, 0), EXAM.qcm.questions);
  assert.equal(COMPS.reduce((a, c) => a + c.wT, 0), 100);
  assert.equal(COMPS.reduce((a, c) => a + c.wP, 0), 100);
  for (const c of COMPS) {
    assert.ok(FIELDS.some((f) => f.id === c.field), c.id);
    assert.ok(c.tasks.length && c.prac.length && c.notions.length && c.guideQ.length, c.id);
  }
});

test('chaque question a 4 réponses distinctes, une explication et une compétence connue', () => {
  const ids = new Set();
  for (const q of QCM) {
    assert.ok(!ids.has(q.id), `doublon ${q.id}`); ids.add(q.id);
    assert.ok(COMPS.some((c) => c.id === q.c), q.id);
    assert.equal(q.a.length, 4, q.id);
    assert.equal(new Set(q.a).size, 4, `réponses en double : ${q.id}`);
    assert.ok(q.why && q.why.length > 10, `explication : ${q.id}`);
    if (q.v) { assert.ok(LIVE_ZONES[q.v.hl], `zone ${q.v.hl}`); assert.ok(q.v.show.includes(LIVE_ZONES[q.v.hl].part), `partie affichée : ${q.id}`); }
  }
});

test('assez de questions pour 2 examens blancs complets sans répétition', () => {
  for (const c of COMPS) assert.ok(QCM.filter((q) => q.c === c.id).length >= 2 * c.qcm, `${c.id} : ${QCM.filter((q) => q.c === c.id).length}`);
});

test('« où cliquer » : zones existantes et visibles', () => {
  for (const k of CLICKS) {
    assert.ok(LIVE_ZONES[k.target], k.target);
    assert.ok(k.show.includes(LIVE_ZONES[k.target].part), k.id);
  }
});

test('raccourcis : uniques, et les leurres sont différents de la réponse', () => {
  assert.equal(new Set(KEYS.map((k) => k.keys)).size, KEYS.length);
  for (const k of KEYS) {
    const it = keyItem(k, 7);
    assert.equal(it.choices.length, 4);
    assert.equal(new Set(it.choices).size, 4);
    assert.equal(it.choices[it.a], k.keys);
  }
});

test('procédures : étapes courtes et uniques, raccourcis connus', () => {
  const ids = new Set();
  for (const p of PROCS) {
    assert.ok(!ids.has(p.id)); ids.add(p.id);
    assert.ok(COMPS.some((c) => c.id === p.c), p.id);
    assert.ok(p.steps.length >= 4 && p.steps.length <= 7, `${p.id} : ${p.steps.length} étapes`);
    const labels = p.steps.map((s) => s[0]);
    assert.equal(new Set(labels).size, labels.length, `${p.id} : étapes en double`);
    for (const l of labels) assert.ok(l.length <= 42, `${p.id} : « ${l} » trop long`);
    for (const k of p.keys) assert.ok(KEYS.some((x) => x.keys === k), `${p.id} : raccourci ${k}`);
  }
  for (const c of COMPS) assert.ok(PROCS.some((p) => p.c === c.id), `pas de procédure pour ${c.id}`);
});

test('sujets d’épreuve pratique : barème = poids de la pratique, procédures existantes', () => {
  for (const ex of [1, 2, 3]) assert.ok(SCENARIOS.filter((s) => s.ex === ex).length >= 2);
  const W = Object.fromEntries(COMPS.map((c) => [c.id, c.wP]));
  for (const s of SCENARIOS) {
    const by = {};
    for (const t of s.tasks) { by[t.c] = (by[t.c] || 0) + t.pts; assert.ok(PROCS.some((p) => p.id === t.proc), `${s.id} : ${t.proc}`); }
    for (const [c, pts] of Object.entries(by)) assert.equal(pts, W[c], `${s.id} / ${c}`);
  }
  const ids = buildMock(3);
  const all = Object.fromEntries(ids.flatMap((id) => SCENARIOS.find((s) => s.id === id).tasks.map((t, i) => [`${id}:${i}`, 1])));
  const res = scoreMock(ids, all);
  assert.equal(res.max, 100);
  assert.equal(res.pct, 100);
  assert.ok(res.pass);
  assert.equal(scoreMock(ids, {}).pct, 0);
});

test('examen blanc : 60 questions avec la répartition officielle, sans doublon', () => {
  const run = buildExam({ kind: 'full', seed: 42 });
  assert.equal(run.ids.length, 60);
  assert.equal(new Set(run.ids).size, 60);
  const items = examItems(run);
  for (const [c, n] of Object.entries(FULL)) assert.equal(items.filter((it) => it.c === c).length, n, c);
  // Même graine → même examen (reprise après fermeture de l'app)
  assert.deepEqual(examItems(buildExam({ kind: 'full', seed: 42 })).map((i) => i.choices), items.map((i) => i.choices));
  const mini = buildExam({ kind: 'mini', seed: 1 });
  assert.equal(mini.ids.length, Object.values(MINI).reduce((a, b) => a + b, 0));
  assert.equal(mini.minutes, 40);
  assert.equal(run.minutes, 120);
});

test('les questions déjà vues passent après les nouvelles', () => {
  const first = buildExam({ kind: 'full', seed: 5 });
  const cs = recordAnswers({}, first.ids.map((id) => ({ id, ok: true })));
  const second = buildExam({ kind: 'full', seed: 6, cs });
  assert.equal(second.ids.filter((id) => first.ids.includes(id)).length, 0);
});

test('note : 50 % par compétence et 75 % au total', () => {
  const items = examItems(buildExam({ kind: 'full', seed: 9 }));
  const perfect = scoreExam(items, items.map((it) => it.a));
  assert.equal(perfect.pct, 100);
  assert.ok(perfect.pass);
  // 80 % au total mais une compétence à 0 → échec
  const ans = items.map((it) => (it.c === '3.2' ? (it.a + 1) % 4 : it.a));
  const r = scoreExam(items, ans);
  assert.ok(r.pct >= 75);
  assert.equal(r.by['3.2'].pct, 0);
  assert.equal(r.pass, false);
  assert.deepEqual(r.weak, ['3.2']);
  assert.equal(scoreExam(items, []).pct, 0);
});

test('séries d’entraînement : faisables et ciblées', () => {
  for (const c of COMPS) {
    const items = buildTraining({ c: c.id, seed: 3 });
    assert.equal(items.length, 10);
    assert.ok(items.every((it) => it.c === c.id), c.id);
    assert.ok(items.some((it) => it.t === 'order'), `${c.id} : procédure`);
    for (const it of items) assert.ok(checkItem(it, solve(it)).ok, `${c.id} / ${it.id}`);
  }
  const quick = buildTraining({ seed: 4 });
  assert.equal(quick.length, 10);
  assert.ok(new Set(quick.map((i) => i.c)).size >= 4);
  const keys = buildTraining({ mode: 'keys', n: 12, seed: 2 });
  assert.equal(keys.length, 12);
  assert.ok(keys.every((it) => it.t === 'shortcut' && checkItem(it, it.a).ok));
  const proc = buildTraining({ mode: 'proc', p: 'p-export', seed: 2 });
  assert.equal(proc[0].t, 'order');
  assert.ok(proc.some((it) => it.t === 'shortcut'));
  assert.equal(buildTraining({ mode: 'click', n: 5 }).length, 5);
});

test('erreurs : retrouvées, puis effacées quand on répond juste', () => {
  let cs = recordAnswers({}, [{ id: '1.1:arm', ok: false }, { id: 'key:Mod+U', ok: false }, { id: 'proc:p-metro', ok: false }, { id: '2.1:rev', ok: true }]);
  assert.deepEqual(new Set(mistakes(cs)), new Set(['1.1:arm', 'key:Mod+U', 'proc:p-metro']));
  const items = buildTraining({ mode: 'mistakes', cs });
  assert.equal(items.length, 3);
  assert.ok(items.every((it) => it && checkItem(it, solve(it)).ok));
  assert.deepEqual(cs.pd['p-metro'], [1, 0]);
  cs = recordAnswers(cs, [{ id: '1.1:arm', ok: true }]);
  assert.ok(!mistakes(cs).includes('1.1:arm'));
  assert.equal(itemById('inconnu'), null);
});

test('niveau estimé : il faut avoir vu assez de questions', () => {
  const one = recordAnswers({}, [{ id: '1.1:arm', ok: true }]);
  assert.ok(theoryOf(one, '1.1').pct < 10);
  const all = recordAnswers({}, QCM.filter((q) => q.c === '1.1').map((q) => ({ id: q.id, ok: true })));
  assert.equal(theoryOf(all, '1.1').pct, 100);
  let cs = {};
  for (const p of PROCS.filter((x) => x.c === '3.2')) cs = setMastery(cs, p.id, 2);
  assert.equal(practiceOf(cs, '3.2').pct, 100);
  cs = recordMock(cs, { res: { pct: 50, by: { '3.2': [3, 6] } } });
  assert.equal(practiceOf(cs, '3.2').pct, 75);
  const r = readiness({});
  assert.equal(r.global, 0);
  assert.equal(r.pass, false);
  assert.equal(r.comps.length, 8);
  assert.equal(r.weak.length, 3);
});

test('date de l’examen', () => {
  assert.equal(daysUntil('2026-12-20', new Date(2026, 11, 9)), 11);
  assert.equal(daysUntil('2026-12-09', new Date(2026, 11, 9, 23, 30)), 0);
  assert.equal(daysUntil('', new Date()), null);
});

test('fusion entre appareils : rien n’est perdu', () => {
  const a = recordExam(recordAnswers({ date: '2027-01-10' }, [{ id: '1.1:arm', ok: false }], 100), { kind: 'mini', res: { pct: 60, by: {} }, t: 1 });
  const b = recordExam(setMastery(recordAnswers({}, [{ id: '1.1:arm', ok: true }, { id: '1.1:arm', ok: true }], 200), 'p-metro', 2, 300), { kind: 'full', res: { pct: 80, by: {} }, t: 2 });
  const m = mergeCertif(a, b);
  assert.equal(m.q['1.1:arm'][0], 2);
  assert.equal(m.ex.length, 2);
  assert.equal(m.pm['p-metro'][0], 2);
  assert.equal(m.date, '2027-01-10');
  assert.equal(mergeCertif(a, { ...b, date: null }).date, null);
  // Branché dans la fusion générale des progressions
  const out = mergeStates({ updatedAt: 1, certif: a }, { updatedAt: 2, certif: b });
  assert.equal(out.certif.ex.length, 2);
});
