// Mix & master : mesures d'un morceau (loudness BS.1770, true peak estimé, clipping, stéréo, spectre, résonances),
// attribution des résonances aux stems, profil de genre, conseils classés et vérifications de la checklist.
// Logique pure : prend des tableaux d'échantillons (Float32Array), sans DOM ni Web Audio.
import { LOUD_TARGETS, GPROF } from '../data/serumcoach.js';

export const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const tsec = (s) => { const [a, b] = String(s).split(':').map(Number); return a * 60 + (b || 0); };
const r1 = (x) => Math.round(x * 10) / 10;
const tick = () => new Promise((r) => setTimeout(r, 0));
const NOTES = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
export const noteOf = (f) => { const m = Math.round(69 + 12 * Math.log2(f / 440)); return `${NOTES[(m % 12 + 12) % 12]}${Math.floor(m / 12) - 1}`; };
export const BANDS6 = [['Sub', 20, 60], ['Grave', 60, 250], ['Bas-médium', 250, 1000], ['Médium', 1000, 4000], ['Aigu', 4000, 12000], ['Air', 12000, 20000]];

export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const k = i + j, l = k + len / 2, tr = re[l] * cr - im[l] * ci, ti = re[l] * ci + im[l] * cr;
        re[l] = re[k] - tr; im[l] = im[k] - ti; re[k] += tr; im[k] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}
function biq(x, b0, b1, b2, a1, a2) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; } return y; }
/** Pondération K de la norme BS.1770 (formules de libebur128, valables à toute fréquence d'échantillonnage). */
export function kWeight(x, fs) {
  let f = 1681.9744509555319, G = 3.99984385397, Q = 0.7071752369554193, K = Math.tan(Math.PI * f / fs);
  const Vh = 10 ** (G / 20), Vb = Vh ** 0.4996667741545416, a0 = 1 + K / Q + K * K;
  const y = biq(x, (Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
  f = 38.13547087613982; Q = 0.5003270373253953; K = Math.tan(Math.PI * f / fs); const d = 1 + K / Q + K * K;
  return biq(y, 1, -2, 1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d);
}
function lp1(x, fc, fs) { const a = Math.exp(-2 * Math.PI * fc / fs), y = new Float32Array(x.length); let p = 0; for (let i = 0; i < x.length; i++) { p = (1 - a) * x[i] + a * p; y[i] = p; } return y; }
const corrOf = (a, b) => { let ab = 0, aa = 0, bb = 0; for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; } return aa && bb ? ab / Math.sqrt(aa * bb) : 1; };

/** Moments où une bande (1/12 d'octave) dépasse sa médiane de plus de 6 dB : les 3 plus longs, fusionnés à 4 s près. */
export function bandRanges(spec, b, dur) {
  if (b < 0 || !spec.length) return [];
  const v = spec.map((s) => 10 * Math.log10(s.b[b] + 1e-20)); const srt = [...v].sort((a, c) => a - c); const med = srt[Math.floor(srt.length / 2)];
  const hot = v.map((x) => x > med + 6); const out = []; let st = null;
  spec.forEach((s, i) => { if (hot[i] && st === null) st = s.t; if (!hot[i] && st !== null) { out.push([st, s.t]); st = null; } }); if (st !== null) out.push([st, dur]);
  const merged = []; for (const r of out) { const l = merged[merged.length - 1]; if (l && r[0] - l[1] < 4) l[1] = r[1]; else merged.push([...r]); }
  return merged.sort((a, c) => (c[1] - c[0]) - (a[1] - a[0])).slice(0, 3).sort((a, c) => a[0] - c[0]);
}

/**
 * Analyse complète d'un morceau. L, R : canaux (R = L en mono), sr : fréquence d'échantillonnage.
 * Renvoie { m (mesures lisibles), raw (spectrogramme, forme d'onde, clipping, résonances pour l'affichage) }.
 */
export async function analyseMix(L, R, sr, onStep = () => {}) {
  const len = Math.min(L.length, sr * 600); L = L.subarray(0, len); R = R === L || !R ? L : R.subarray(0, len);
  onStep('pics et clipping…'); await tick();
  let peak = 0, tp = 0, clips = 0, dc = 0; const clipT = [];
  for (const ch of (R === L ? [L] : [L, R])) {
    let run = 0;
    for (let i = 0; i < len; i++) {
      const v = ch[i], a = Math.abs(v); dc += v; if (a > peak) peak = a;
      if (a >= 0.999) { run++; if (run === 3) { clips++; if (clipT.length < 400) clipT.push(i / sr); } } else run = 0;
      if (a > 0.5 && i > 0 && i < len - 2) {
        const p0 = ch[i - 1], p1 = v, p2 = ch[i + 1], p3 = ch[i + 2];
        for (let k = 1; k < 4; k++) { const t = k / 4, y = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); if (Math.abs(y) > tp) tp = Math.abs(y); }
      }
      if (a > tp) tp = a;
    }
  }
  clipT.sort((a, b) => a - b); dc /= len * (R === L ? 1 : 2);
  const edge = (from, dir) => { let m = 0; const n = Math.min(len, Math.round(sr * 0.01)); for (let j = 0; j < n; j++) { const i = from + dir * j; m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); } return 20 * Math.log10(m + 1e-9); };
  const startDb = edge(0, 1), endDb = edge(len - 1, -1);
  onStep('loudness (LUFS)…'); await tick();
  const kL = kWeight(L, sr), kR = R === L ? kL : kWeight(R, sr); const nch = R === L ? 1 : 2;
  const blk = Math.round(sr * 0.4), hop = Math.round(sr * 0.1), ms = [];
  const cs = new Float64Array(len + 1); for (let i = 0; i < len; i++) cs[i + 1] = cs[i] + kL[i] * kL[i] + (nch > 1 ? kR[i] * kR[i] : 0);
  for (let s = 0; s + blk <= len; s += hop) ms.push((cs[s + blk] - cs[s]) / blk);
  const lk = (z) => -0.691 + 10 * Math.log10(z + 1e-15);
  const g1 = ms.filter((z) => lk(z) > -70); const m1 = g1.reduce((a, b) => a + b, 0) / (g1.length || 1); const g2 = g1.filter((z) => lk(z) > lk(m1) - 10);
  const lufs = g2.length ? lk(g2.reduce((a, b) => a + b, 0) / g2.length) : -70;
  const st = []; const sb = Math.round(sr * 3); for (let s = 0; s + sb <= len; s += hop) st.push(lk((cs[s + sb] - cs[s]) / sb));
  const stMax = st.length ? Math.max(...st) : lufs; const stMaxAt = st.length ? st.indexOf(stMax) * 0.1 : 0;
  const stG = st.filter((v) => v > -70 && v > lufs - 20).sort((a, b) => a - b); const pc = (q) => (stG.length ? stG[Math.min(stG.length - 1, Math.floor(q * stG.length))] : 0); const lra = pc(0.95) - pc(0.1);
  onStep('stéréo et grave…'); await tick();
  const corr = corrOf(L, R); const lowL = lp1(lp1(L, 150, sr), 150, sr), lowR = R === L ? lowL : lp1(lp1(R, 150, sr), 150, sr); const corrLow = corrOf(lowL, lowR);
  let mid = 0, side = 0; for (let i = 0; i < len; i += 4) { const m = (L[i] + R[i]) / 2, s = (L[i] - R[i]) / 2; mid += m * m; side += s * s; }
  const W = 900, wav = new Float32Array(W); const per = Math.max(1, Math.floor(len / W));
  for (let x = 0; x < W; x++) { let m = 0; const o = x * per; for (let i = o; i < Math.min(len, o + per); i += 2) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); wav[x] = m; }
  onStep('spectre et résonances…'); await tick();
  const N = 8192, win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  const frames = Math.max(1, Math.floor(len / N)); const fstep = Math.max(1, Math.floor(frames / 900));
  const avg = new Float64Array(N / 2); const fmin = 30, fmax = 16000; const NB = Math.floor(12 * Math.log2(fmax / fmin));
  const bandOf = new Int16Array(N / 2).map((_, k) => { const fr = k * sr / N; return fr < fmin || fr >= fmax ? -1 : Math.floor(12 * Math.log2(fr / fmin)); });
  const spec = []; let used = 0;
  for (let f = 0; f < frames; f += fstep) {
    const re = new Float32Array(N), im = new Float32Array(N); const o = f * N;
    for (let i = 0; i < N && o + i < len; i++) re[i] = (L[o + i] + R[o + i]) * 0.5 * win[i];
    fft(re, im);
    const bands = new Float32Array(NB); for (let k = 1; k < N / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; avg[k] += p; const b = bandOf[k]; if (b >= 0) bands[b] += p; }
    spec.push({ t: o / sr, b: bands }); used++; if (used % 60 === 0) await tick();
  }
  const db = new Float64Array(N / 2).map((_, k) => 10 * Math.log10(avg[k] / used + 1e-20));
  const pre = new Float64Array(N / 2 + 1); for (let k = 0; k < N / 2; k++) pre[k + 1] = pre[k] + db[k];
  const smooth = (k) => { const a = Math.max(1, Math.floor(k / 2 ** (1 / 6))), b = Math.min(N / 2 - 1, Math.ceil(k * 2 ** (1 / 6))); return (pre[b + 1] - pre[a]) / (b - a + 1); };
  const res = [];
  for (let k = 3; k < N / 2 - 3; k++) { const fr = k * sr / N; if (fr < 100 || fr > 12000) continue; if (db[k] >= db[k - 1] && db[k] >= db[k + 1] && db[k] >= db[k - 2] && db[k] >= db[k + 2]) { const ex = db[k] - smooth(k); if (ex > 7) res.push({ f: fr, ex, k }); } }
  res.sort((a, b) => b.ex - a.ex); const keep = []; for (const r of res) { if (keep.every((x) => Math.abs(Math.log2(x.f / r.f)) > 1 / 6)) keep.push(r); if (keep.length >= 5) break; }
  const dur = len / sr;
  for (const r of keep) { r.b = bandOf[r.k]; r.ranges = bandRanges(spec, r.b, dur); }
  const be = BANDS6.map(([n, a, b]) => { let e = 0; for (let k = 1; k < N / 2; k++) { const fr = k * sr / N; if (fr >= a && fr < b) e += avg[k]; } return [n, e]; }); const tot = be.reduce((a, b) => a + b[1], 0) || 1;
  const zone = (a, b) => { let s = 0, n = 0; for (let k = 1; k < N / 2; k++) { const fr = k * sr / N; if (fr >= a && fr < b) { s += db[k]; n++; } } return n ? s / n : 0; };
  const m = {
    duree_s: Math.round(dur), lufs_integre: r1(lufs), lufs_court_terme_max: r1(stMax), moment_le_plus_fort: fmtT(stMaxAt), plage_dynamique_LRA: r1(lra),
    pic_dBFS: r1(20 * Math.log10(peak + 1e-9)), true_peak_estime_dBTP: r1(20 * Math.log10(tp + 1e-9)), PLR_dB: r1(20 * Math.log10(tp + 1e-9) - lufs),
    clipping_zones: clips, premier_clipping: clipT.length ? fmtT(clipT[0]) : null, dc_offset: Math.round(dc * 10000) / 10000,
    niveau_debut_dBFS: r1(startDb), niveau_fin_dBFS: r1(endDb), correlation_stereo: Math.round(corr * 100) / 100, correlation_grave_sous_150Hz: Math.round(corrLow * 100) / 100,
    side_vs_mid_dB: r1(10 * Math.log10((side + 1e-12) / (mid + 1e-12))),
    bandes_pourcent: Object.fromEntries(be.map(([n, e]) => [n, Math.round(e / tot * 1000) / 10])), aigus_2_5kHz_vs_500_1kHz_dB: r1(zone(2000, 5000) - zone(500, 1000)),
    resonances: keep.map((r) => ({ frequence_Hz: Math.round(r.f), note: noteOf(r.f), exces_dB: r1(r.ex), moments: r.ranges.map(([a, b]) => (b - a >= 2 ? `${fmtT(a)}–${fmtT(b)}` : fmtT(a))) })),
  };
  return { m, raw: { spec, NB, fmin, fmax, dur, wav, clipT, stMaxAt, res: keep } };
}

/** Analyse courte d'un son isolé (note dominante, attaque, décroissance, brillance, tempo) : pour le recréer dans Serum. */
export function analyseSound(L, R, sr) {
  const len = Math.min(L.length, sr * 20); L = L.subarray(0, len); R = !R || R === L ? L : R.subarray(0, len);
  const mono = new Float32Array(len); let peak = 0, sq = 0, lr = 0, ll = 0, rr = 0;
  for (let i = 0; i < len; i++) { const m = (L[i] + R[i]) / 2; mono[i] = m; peak = Math.max(peak, Math.abs(m)); sq += m * m; lr += L[i] * R[i]; ll += L[i] * L[i]; rr += R[i] * R[i]; }
  const corr = ll && rr ? lr / Math.sqrt(ll * rr) : 1;
  const N = 4096, hop = 2048, frames = Math.max(1, Math.floor((len - N) / hop)); const avg = new Float32Array(N / 2);
  const win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  for (let f = 0; f < frames; f++) { const re = new Float32Array(N), im = new Float32Array(N); for (let i = 0; i < N && f * hop + i < len; i++) re[i] = mono[f * hop + i] * win[i]; fft(re, im); for (let k = 1; k < N / 2; k++) avg[k] += Math.hypot(re[k], im[k]); }
  const be = BANDS6.map(([n, a, b]) => { let e = 0; for (let k = 1; k < N / 2; k++) { const fr = k * sr / N; if (fr >= a && fr < b) e += avg[k] * avg[k]; } return [n, e]; }); const tot = be.reduce((a, b) => a + b[1], 0) || 1;
  let num = 0, den = 0; for (let k = 1; k < N / 2; k++) { num += k * sr / N * avg[k]; den += avg[k]; }
  let best = 0, bf = 0, bk = 0; for (let k = 1; k < N / 2; k++) { const fr = k * sr / N; if (fr < 30 || fr > 600) continue; if (avg[k] > best) { best = avg[k]; bf = fr; bk = k; } }
  if (bk > 1) { const a = avg[bk - 1], b = avg[bk], c = avg[bk + 1], dd = a - 2 * b + c; if (dd) bf = (bk + 0.5 * (a - c) / dd) * sr / N; }
  const w = Math.round(sr * 0.01), env = []; for (let i = 0; i + w < len; i += w) { let s = 0; for (let j = 0; j < w; j++) s += mono[i + j] * mono[i + j]; env.push(Math.sqrt(s / w)); }
  const emax = Math.max(...env, 1e-9); let onsets = 0, prev = 0; const thr = emax * 0.3; const times = [];
  env.forEach((v, i) => { if (v > thr && prev <= thr) { onsets++; times.push(i * 0.01); } prev = v; });
  const s0 = Math.max(0, env.findIndex((v) => v > emax * 0.1)); let pk = s0; while (pk + 1 < env.length && pk - s0 < 50 && env[pk + 1] >= env[pk] * 0.98) pk++; const atk = (pk - s0) * 10;
  const pm = env.indexOf(emax); let i2 = pm; while (i2 < env.length && env[i2] > emax * 0.25) i2++; const dec = (i2 - pm) * 10;
  let tempo = null; if (times.length > 3) { const d = []; for (let i = 1; i < times.length; i++) d.push(times[i] - times[i - 1]); d.sort((a, b) => a - b); const med = d[Math.floor(d.length / 2)]; if (med > 0) { let b = 60 / med; while (b < 100) b *= 2; while (b > 200) b /= 2; tempo = Math.round(b); } }
  return {
    duree: Math.round(len / sr * 10) / 10, peak_dB: r1(20 * Math.log10(peak + 1e-9)), rms_dB: r1(10 * Math.log10(sq / len + 1e-12)), correlation_stereo: Math.round(corr * 100) / 100,
    centroide_Hz: Math.round(num / (den || 1)), frequence_dominante_grave: bf ? `${Math.round(bf)} Hz (${noteOf(bf)})` : '', attaque_ms: atk, decroissance_ms: dec, attaques_detectees: onsets, tempo_estime: tempo,
    bandes_pourcent: Object.fromEntries(be.map(([n, e]) => [n, Math.round(e / tot * 100)])),
  };
}

/**
 * Profil d'énergie par bande pour un genre : la moyenne de tes références enregistrées (±5 points, au moins 2 de large),
 * sinon les repères de départ (approximatifs).
 */
export function genreProfile(refs = [], g) {
  const mine = refs.filter((r) => r.genre === g);
  if (mine.length) {
    const o = {};
    for (const n of Object.keys(GPROF[g])) {
      const vs = mine.map((r) => r.m.bandes_pourcent[n] || 0); const a = vs.reduce((x, y) => x + y, 0) / vs.length;
      const pad = mine.length < 2 ? 5 : 3;
      o[n] = [r1(Math.max(0, Math.min(...vs) - pad)), r1(Math.max(...vs) + pad)];
    }
    const lu = mine.map((r) => r.m.lufs_integre), pl = mine.map((r) => r.m.PLR_dB);
    return { bands: o, src: `d'après tes ${mine.length} référence${mine.length > 1 ? 's' : ''} ${g}`, mine: mine.length, lufs: r1(lu.reduce((x, y) => x + y, 0) / lu.length), plr: r1(pl.reduce((x, y) => x + y, 0) / pl.length) };
  }
  return { bands: GPROF[g], src: `repères de départ ${g} (approximatifs : enregistre tes propres références pour les remplacer)`, mine: 0 };
}

/** Stem qui a le plus d'énergie dans la bande d'une résonance du mix, pendant les moments où elle ressort. */
export function stemOf(mix, stems, i) {
  if (!stems?.length || !mix) return null; const r = mix.raw.res[i]; if (!r) return null;
  let best = null, bv = -1;
  for (const s of stems) {
    if (!s.raw || s.raw.NB !== mix.raw.NB) continue; let e = 0; const rg = r.ranges.length ? r.ranges : [[0, mix.raw.dur]];
    for (const f of s.raw.spec) if (rg.some(([a, b]) => f.t >= a && f.t <= b)) e += f.b[r.b];
    if (e > bv) { bv = e; best = s.name; }
  }
  return best;
}

/**
 * Conseils classés (err, warn, info, ok). opts : { mode: 'mix' | 'master', target: 'club' | 'stream', genre, ref (mesures), refs, who(i) }.
 * Chaque conseil : { lvl, t (titre), d (quoi faire), at (moment mm:ss à écouter) }.
 */
export function mixTips(m, { mode = 'master', target = 'club', genre = 'Hard Trance', ref = null, refs = [], who = () => null } = {}) {
  const T = []; const add = (lvl, t, d, at) => T.push({ lvl, t, d, at }); const tg = LOUD_TARGETS[target];
  if (m.clipping_zones > 0) add('err', `Clipping détecté (${m.clipping_zones} zone${m.clipping_zones > 1 ? 's' : ''}, la première vers ${m.premier_clipping})`, "Des échantillons touchent 0 dBFS plusieurs fois de suite : le son est écrêté. Sur un premaster, baisse le Master ou les groupes. Sur un master, baisse le Gain du limiteur ou vérifie que rien n'est placé après lui.", m.premier_clipping);
  if (mode === 'mix') {
    if (m.pic_dBFS > -3) add('warn', `Pas assez de marge : pic à ${m.pic_dBFS} dBFS`, "Pour un premaster, vise des pics entre -6 et -3 dBFS. Baisse tous les groupes d'un même nombre de dB (ou l'Utility du Master) et retire tout limiteur du Master.");
    else add('ok', `Marge correcte : pic à ${m.pic_dBFS} dBFS`, 'Le mastering aura de la place pour travailler.');
  } else {
    if (m.true_peak_estime_dBTP > -1) add(m.true_peak_estime_dBTP > -0.1 ? 'err' : 'warn', `True peak trop haut : ${m.true_peak_estime_dBTP} dBTP (estimé)`, 'Entre les échantillons, le signal dépasse et peut saturer après conversion en MP3 ou en streaming. Limiter : Ceiling à -1 dB, en mode True Peak s’il est proposé (ou LoudMax).');
    else add('ok', `True peak sous contrôle : ${m.true_peak_estime_dBTP} dBTP`, 'Pas de risque de saturation à la conversion.');
    const L = m.lufs_integre;
    if (L < tg.lo) add('warn', `Trop faible pour un master ${tg.n} : ${L} LUFS (cible ${tg.lo} à ${tg.hi})`, `Il manque environ ${r1(tg.lo - L)} dB. Gagne-les en plusieurs étapes : 1 à 2 dB d'écrêtage sur les drums (QuickClipper), un peu de Glue Compressor, puis le Gain du limiteur. Surveille le PLR à chaque étape.`, m.moment_le_plus_fort);
    else if (L > tg.hi) add('warn', `Plus fort que la cible ${tg.n} : ${L} LUFS (cible ${tg.lo} à ${tg.hi})`, target === 'stream' ? 'Sur les plateformes, ton morceau sera baissé de toute façon : tu perds du punch pour rien. Recule le Gain du limiteur.' : 'C’est très fort, même pour un club : vérifie que le kick claque encore et que rien ne distord. Recule le limiteur de 1 dB et compare au même volume.', m.moment_le_plus_fort);
    else add('ok', `Volume dans la cible ${tg.n} : ${L} LUFS`, 'Concentre-toi maintenant sur le punch et l’équilibre.');
    if (m.PLR_dB < 6) add('warn', `Dynamique très écrasée (PLR ${m.PLR_dB} dB)`, "L'écart entre les pics et le volume moyen est faible : le kick risque de perdre son impact. Réduis le Gain du limiteur de 1 à 2 dB, ou gagne du volume plus tôt (écrêtage doux sur le groupe Drums, Glue Compressor léger).");
    else if (m.PLR_dB > 13) add('info', `Beaucoup de pics par rapport au volume (PLR ${m.PLR_dB} dB)`, 'Ce sont probablement les transitoires (kick, claps) qui bloquent le limiteur. Tonehus QuickClipper ou un Saturator en Soft Clip sur les drums retire 1 à 3 dB de pics : tu pourras monter le volume d’autant.');
  }
  if (m.correlation_grave_sous_150Hz < 0.9) add('warn', `Grave pas assez mono (corrélation ${m.correlation_grave_sous_150Hz} sous 150 Hz)`, 'Dans un club, un grave stéréo perd de la puissance et peut s’annuler. Utility avec Bass Mono à 120 Hz sur les basses (ou sur le Master), et vérifie qu’aucune reverb ne descend dans le grave.');
  else add('ok', 'Grave bien centré', 'Le sous-grave est mono, il tiendra en club.');
  if (m.correlation_stereo < 0.2) add('warn', `Risque de problème de phase (corrélation ${m.correlation_stereo})`, 'Une partie du son risque de disparaître en mono. Écoute avec l’Utility du Master à Width 0 % et cherche ce qui s’efface (souvent un élargisseur ou un chorus trop fort). occularScope te montre aussi une image très large ou en croix.');
  if (m.aigus_2_5kHz_vs_500_1kHz_dB > 0) add('warn', `Zone 2 à 5 kHz très présente (+${m.aigus_2_5kHz_vs_500_1kHz_dB} dB par rapport à 500 Hz – 1 kHz)`, 'C’est la zone la plus fatigante pour l’oreille. Cherche les leads ou hats qui y dominent et utilise une cloche large (-1 à -3 dB, Q 1 à 2) sur eux plutôt que sur le Master.');
  m.resonances.slice(0, 5).forEach((r, i) => {
    const w = who(i);
    add('warn', `Résonance vers ${r.frequence_Hz} Hz (${r.note}), +${r.exces_dB} dB`, `Elle ressort surtout ${r.moments.length ? 'vers ' + r.moments.join(', ') : 'sur tout le morceau'}.${w ? ` D'après tes stems, elle vient surtout de « ${w} ».` : ' Fais un solo des pistes à ce moment pour trouver la coupable (ou charge tes stems).'} Puis EQ Eight sur cette piste : cloche à ${r.frequence_Hz} Hz, Q 6 à 10, -2 à -4 dB (ou TDR Nova en dynamique si elle n'apparaît que par moments).`, r.moments[0]?.split('–')[0]);
  });
  if (Math.abs(m.dc_offset) > 0.002) add('warn', 'Décalage continu (DC offset)', 'Le signal n’est pas centré sur zéro, ce qui retire de la marge. Un coupe-bas à 20 Hz (EQ Eight) sur la piste concernée ou le Master le supprime.');
  const prof = genreProfile(refs, genre);
  for (const [n, [lo, hi]] of Object.entries(prof.bands)) {
    const v = m.bandes_pourcent[n];
    if (v < lo - 2) add('info', `${n} plus faible que le profil ${genre} (${v} % contre ${lo} à ${hi} %)`, `Repère : ${prof.src}. Compare à l'oreille avant de corriger.`);
    else if (v > hi + 2) add('info', `${n} plus fort que le profil ${genre} (${v} % contre ${lo} à ${hi} %)`, `Repère : ${prof.src}. Compare à l'oreille avant de corriger.`);
  }
  if (ref) {
    for (const [n, p] of Object.entries(m.bandes_pourcent)) { const v = r1(p - (ref.bandes_pourcent[n] || 0)); if (Math.abs(v) >= 4) add('info', `${n} : ${v > 0 ? '+' : ''}${v} points par rapport à ta référence`, v > 0 ? 'Ton morceau a plus d’énergie que la référence dans cette zone. Vérifie quels éléments la remplissent.' : 'Il manque de l’énergie dans cette zone par rapport à la référence.'); }
    if (mode === 'master') add('info', `Référence : ${ref.lufs_integre} LUFS, PLR ${ref.PLR_dB} dB`, `Toi : ${m.lufs_integre} LUFS, PLR ${m.PLR_dB} dB. ${ref.PLR_dB > m.PLR_dB + 1 ? 'Ta référence est aussi forte avec plus de dynamique : elle a sûrement moins de pics avant le limiteur (écrêtage, mix des drums).' : ''}`);
  }
  const ord = { err: 0, warn: 1, info: 2, ok: 3 }; return T.sort((a, b) => ord[a.lvl] - ord[b.lvl]);
}

/** Vérification automatique d'un point de la checklist : true (OK), false (à corriger) ou null (non mesurable ici). */
export function checkAuto(id, m, mode = 'master', target = 'club') {
  if (!m) return null; const tg = LOUD_TARGETS[target];
  switch (id) {
    case 'headroom': return mode === 'mix' ? m.pic_dBFS <= -3 : null;
    case 'tp': return mode === 'master' ? m.true_peak_estime_dBTP <= -1 : null;
    case 'clip': return m.clipping_zones === 0;
    case 'loud': return mode === 'master' ? m.lufs_integre >= tg.lo - 0.5 && m.lufs_integre <= tg.hi + 0.5 : null;
    case 'mono': return m.correlation_grave_sous_150Hz >= 0.9;
    case 'phase': return m.correlation_stereo >= 0.2;
    case 'dc': return Math.abs(m.dc_offset) <= 0.002;
    case 'fade': return m.niveau_debut_dBFS < -40 && m.niveau_fin_dBFS < -40;
    case 'res': return m.resonances.filter((r) => r.exces_dB > 10).length === 0;
    default: return null;
  }
}
