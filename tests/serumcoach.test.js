// Coach Serum & mix : contenu cohérent, import de tutos (texte seulement), fusion entre appareils, mesures de mix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEC, SKEYS, IMG, EXAMPLE, PATH, DEFIS, MIXGUIDE, CHECK, GPROF, LOUD_TARGETS } from '../src/data/serumcoach.js';
import { serumOf, mergeSerum, parseTuto } from '../src/core/serumstate.js';
import { analyseMix, analyseSound, mixTips, genreProfile, checkAuto, kWeight } from '../src/core/mixmaster.js';
import { mergeStates } from '../src/core/merge.js';

test('contenu : chaque section a sa capture, le tuto exemple et le parcours pointent vers des sections connues', () => {
  for (const k of SKEYS) { assert.ok(IMG[SEC[k].img], k); assert.equal(SEC[k].box.length, 4); }
  for (const s of EXAMPLE.etapes) assert.ok(SKEYS.includes(s.section), s.section);
  for (const m of PATH) for (const k of m.k) assert.ok(SKEYS.includes(k), k);
  assert.equal(EXAMPLE.macros.length, 4);
  for (const s of EXAMPLE.etapes) for (const a of s.audio || []) assert.match(a.src, /^assets\/serum\/audio\/donk-\d-[a-z]+\.mp3$/);
  assert.ok(DEFIS.length >= 9 && MIXGUIDE.length === 11 && CHECK.length === 13);
  assert.deepEqual(Object.keys(GPROF), ['Hard House', 'Hard Groove', 'Hard Trance']);
  assert.ok(LOUD_TARGETS.club.lo > LOUD_TARGETS.stream.hi, 'club plus fort que streaming');
});

test('import : un tuto de Serum Coach est réduit à du texte, les champs inconnus disparaissent', () => {
  const t = parseTuto('voici : ' + JSON.stringify({ id: 'x1', titre: '<img src=x onerror=alert(1)>', etapes: [{ section: 'oscA', titre: 'a', reglages: [{ parametre: 'WT POS', valeur: 5 }] }], audio_final: [{ src: 'https://evil/x.mp3' }], evil: 1 }));
  assert.equal(t.titre, '<img src=x onerror=alert(1)>'); // gardé comme texte, échappé à l'affichage
  assert.equal(t.etapes[0].reglages[0].valeur, '5');
  assert.equal(t.audio_final, undefined);
  assert.equal(t.evil, undefined);
  assert.throws(() => parseTuto('{"titre":"sans étapes"}'), /tuto/);
  assert.throws(() => parseTuto('pas du json'), /JSON/);
});

test('fusion : tutos réunis, étapes faites des deux côtés, suppression respectée, meilleurs scores', () => {
  const a = { tutos: [{ id: 'a', created: '1', done: { 0: true } }, { id: 'gone', created: '0' }], stats: { oscA: { r: 1, t: 2 } }, mixDone: { 0: true } };
  const b = { tutos: [{ id: 'a', created: '1', done: { 1: true } }, { id: 'b', created: '2' }], stats: { oscA: { r: 3, t: 5 } }, deleted: ['gone'], mixDone: { 3: true } };
  const m = mergeSerum(a, b);
  assert.deepEqual(m.tutos.map((t) => t.id), ['b', 'a']);
  assert.deepEqual(m.tutos[1].done, { 0: true, 1: true });
  assert.deepEqual(m.stats.oscA, { r: 3, t: 5 });
  assert.deepEqual(m.mixDone, { 0: true, 3: true });
  const s = mergeStates({ xp: 10, days: { d: {} }, serum: a, updatedAt: 1 }, { xp: 5, days: { d: {} }, serum: b, updatedAt: 2 });
  assert.equal(s.serum.tutos.length, 2);
  assert.equal(serumOf({}).lvl, 1);
});

const sr = 44100;
function signal(sec, fn) { const n = sr * sec, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { const [l, r] = fn(i / sr); L[i] = l; R[i] = r; } return [L, R]; }

test('mesures : sinus 1 kHz à -20 dBFS sur les deux canaux = -20 LUFS (BS.1770 : -23 par canal, +3 dB en stéréo), pas de clipping', async () => {
  const a = 10 ** (-20 / 20);
  const [L, R] = signal(6, (t) => { const v = a * Math.sin(2 * Math.PI * 1000 * t); return [v, v]; });
  const { m } = await analyseMix(L, R, sr);
  assert.ok(Math.abs(m.lufs_integre - -20) < 0.5, `LUFS ${m.lufs_integre}`);
  assert.equal(m.clipping_zones, 0);
  assert.ok(m.correlation_stereo > 0.99);
  assert.equal(checkAuto('clip', m), true);
  assert.equal(checkAuto('loud', m, 'master', 'club'), false);
  assert.equal(checkAuto('headroom', m, 'master'), null);
  assert.ok(kWeight(new Float32Array(10), sr).length === 10);
});

test('mesures : clipping repéré, résonance retrouvée, conseils classés du plus grave au moins grave', async () => {
  const [L, R] = signal(20, (t) => { const k = Math.sin(2 * Math.PI * 55 * t) * Math.exp(-((t * 2.4) % 1) * 6) * 1.2; const lead = t > 8 && t < 14 ? 0.3 * Math.sin(2 * Math.PI * 3150 * t) : 0; return [Math.max(-1, Math.min(1, k + lead)), Math.max(-1, Math.min(1, k * 0.9 + lead))]; });
  const { m } = await analyseMix(L, R, sr);
  assert.ok(m.clipping_zones > 0);
  const r = m.resonances.find((x) => Math.abs(x.frequence_Hz - 3150) < 30);
  assert.ok(r, JSON.stringify(m.resonances));

  const tips = mixTips(m, { mode: 'master', target: 'club', genre: 'Hard Trance' });
  assert.equal(tips[0].lvl, 'err');
  const ord = { err: 0, warn: 1, info: 2, ok: 3 };
  for (let i = 1; i < tips.length; i++) assert.ok(ord[tips[i - 1].lvl] <= ord[tips[i].lvl]);
  assert.ok(tips.some((x) => /31[45]\d Hz/.test(x.t)));
});

test('profil de genre : tes références remplacent les repères, avec une marge plus large pour une seule', () => {
  const ref = (v) => ({ genre: 'Hard House', name: 'r' + v, m: { lufs_integre: -7, PLR_dB: 8, bandes_pourcent: { Sub: v, Grave: 30, 'Bas-médium': 10, Médium: 8, Aigu: 3, Air: 1 } } });
  assert.equal(genreProfile([], 'Hard House').mine, 0);
  const one = genreProfile([ref(30)], 'Hard House');
  assert.deepEqual(one.bands.Sub, [25, 35]);
  const two = genreProfile([ref(30), ref(34)], 'Hard House');
  assert.deepEqual(two.bands.Sub, [27, 37]);
  assert.equal(two.mine, 2);
});

test('son isolé : note grave et tempo d’un donk synthétique', () => {
  const [L, R] = signal(4, (t) => { const ph = (t * 146 / 60 * 2) % 1; const v = ph < 0.3 ? Math.sin(2 * Math.PI * 55 * t) * Math.exp(-ph * 20) : 0; return [v, v]; });
  const m = analyseSound(L, R, sr);
  assert.match(m.frequence_dominante_grave, /^5[4-6] Hz \(La1\)$/);
  assert.ok(m.attaque_ms <= 30);
});
