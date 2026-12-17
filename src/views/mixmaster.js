// Mix & master : analyse de ton morceau (et de tes stems, d'une référence) avec visuel cliquable et corrections
// classées, les étapes du mix et du mastering dans Ableton, l'oreille de mixeur et la checklist avant export.
// Tout est calculé sur l'appareil : aucun fichier n'est envoyé.
import { el, header, segmented, toast } from '../ui.js';
import { recordExercise } from '../store.js';
import { decodeFile } from '../core/audio.js';
import { analyseMix, mixTips, genreProfile, stemOf, checkAuto, fmtT, tsec } from '../core/mixmaster.js';
import { MIXGUIDE, MYPLUG, FREEPLUG, LOUD_TARGETS, GPROF, CHECK, EARF, EARHINT, COACH_URL } from '../data/serumcoach.js';
import { esc, list, coach, saveCoach } from './serumkit.js';

// L'analyse reste en mémoire le temps de la session (changer d'onglet ou d'écran ne la perd pas).
const S = { mix: null, ref: null, stems: [], mode: 'master', target: 'club', genre: 'Hard Trance', url: null };

const readBuf = async (f) => { const b = await decodeFile(f); return { buf: b, L: b.getChannelData(0), R: b.numberOfChannels > 1 ? b.getChannelData(1) : b.getChannelData(0), sr: b.sampleRate }; };

export function render(root, params) {
  let tab = ['ana', 'guide', 'ear', 'check'].includes(params.tab) ? params.tab : 'ana';
  const panes = { ana: el('div'), guide: el('div'), ear: el('div'), check: el('div') };
  const show = () => { for (const [k, p] of Object.entries(panes)) p.hidden = k !== tab; if (tab !== 'ear') earStop(); ({ ana: () => {}, guide: paintGuide, ear: () => (ear.q ? paintEar() : earNew()), check: paintCheck })[tab](); };
  root.append(
    header('🎚️ Mix & master', 'Rendre ton morceau propre, fort et prêt pour le club ou le streaming : mesurer, trouver d’où viennent les problèmes, corriger dans Ableton.'),
    el('div.sc-segrow', segmented([{ value: 'ana', label: '🩻 Analyser' }, { value: 'guide', label: '🧭 Étapes' }, { value: 'ear', label: '👂 Oreille' }, { value: 'check', label: '✅ Checklist' }], tab, (v) => { tab = v; show(); })),
    panes.ana, panes.guide, panes.ear, panes.check);

  // ---------- Analyser ----------
  const status = el('p.small.sc-status', { role: 'status' });
  const player = el('audio.sc-player', { controls: true, hidden: !S.url, src: S.url || undefined });
  const res = el('div'); const stemBox = el('div'); const refLib = el('div');
  const targetInfo = el('p.small.muted');
  const targetWrap = el('div');
  const keepBtn = el('button.btn.small', { type: 'button', hidden: true, onclick: () => {
    if (!S.ref) return; const { resonances, ...m } = S.ref.m;
    saveCoach((c) => { c.refs = [...c.refs.filter((r) => !(r.name === S.ref.name && r.genre === S.genre)), { name: S.ref.name, genre: S.genre, m }]; });
    keepBtn.hidden = true; toast('Référence gardée : ton profil de genre est calculé dessus', 'good'); paintRefLib(); paintRes();
  } }, '⭐ Garder comme référence du genre');

  const fileBtn = (label, opts, onFiles) => {
    const input = el('input', { type: 'file', accept: 'audio/*,.wav,.mp3,.flac,.aiff,.m4a', hidden: true, multiple: !!opts.multiple, onchange: (e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) onFiles(f); } });
    return el('span', el('button.btn', { type: 'button', onclick: () => input.click() }, label), input);
  };
  const analyse = async (f, who) => { const a = await readBuf(f); const r = await analyseMix(a.L, a.R, a.sr, (s) => { status.textContent = `${who} : ${s}`; }); return { ...r, buf: a.buf, name: f.name }; };
  const onMix = async ([f]) => {
    if (S.url) URL.revokeObjectURL(S.url); S.url = URL.createObjectURL(f); player.src = S.url; player.hidden = false;
    try { S.mix = await analyse(f, 'Analyse'); status.textContent = ''; recordExercise({ key: 'mix:analyse', title: 'Analyse mix/master', xp: 20, skill: 'sound', success: true }); } catch (e) { S.mix = null; status.textContent = 'Je n’arrive pas à lire ce fichier. Essaie un WAV ou un MP3.'; }
    paintRes();
  };
  const onRef = async ([f]) => { try { S.ref = await analyse(f, 'Référence'); keepBtn.hidden = false; status.textContent = ''; } catch (e) { S.ref = null; status.textContent = 'Référence illisible.'; } paintRes(); };
  const onStems = async (files) => {
    S.stems = files.map((f) => ({ name: f.name.replace(/\.[^.]+$/, '') })); paintStems();
    for (let i = 0; i < files.length; i++) { const s = S.stems[i]; try { const r = await analyse(files[i], `Stem ${i + 1}/${files.length} (${s.name})`); s.m = r.m; s.raw = r.raw; } catch (e) { s.err = 'Fichier illisible'; } paintStems(); }
    status.textContent = ''; paintRes();
  };
  const paintTarget = () => {
    targetWrap.replaceChildren(...(S.mode === 'master' ? [el('b.small', 'Cible de volume'), segmented([{ value: 'club', label: '🔊 Club (-8 à -6 LUFS)' }, { value: 'stream', label: '🎧 Streaming (-11 à -9 LUFS)' }], S.target, (v) => { S.target = v; paintTarget(); paintRes(); }), targetInfo] : []));
    targetInfo.textContent = LOUD_TARGETS[S.target].d;
  };
  const paintRefLib = () => {
    const mine = coach().refs.filter((r) => r.genre === S.genre);
    refLib.replaceChildren(mine.length
      ? el('div', el('p.small.muted', `Tes références ${S.genre} (le profil du genre est calculé dessus) :`), el('div.sc-tags', ...mine.map((r) => el('i', `${r.name} · ${r.m.lufs_integre} LUFS `, el('button.sc-x', { type: 'button', 'aria-label': `Retirer ${r.name}`, onclick: () => { saveCoach((c) => { c.refs = c.refs.filter((x) => !(x.name === r.name && x.genre === S.genre)); }); paintRefLib(); paintRes(); } }, '×')))))
      : el('p.small.muted', `Aucune référence ${S.genre} gardée : charge un morceau du commerce que tu aimes en référence, puis « Garder ». Avec 2 ou 3 références, le profil du genre devient le tien.`));
  };
  const paintStems = () => {
    if (!S.stems.length) { stemBox.replaceChildren(); return; }
    stemBox.innerHTML = `<table class="sc-table"><thead><tr><th>Stem</th><th>Pic</th><th>Loudness</th><th>Grave mono</th><th>Zone dominante</th><th>Résonances</th></tr></thead><tbody>${S.stems.map((s) => {
      const m = s.m; if (!m) return `<tr><td>${esc(s.name)}</td><td colspan="5">${esc(s.err || 'analyse…')}</td></tr>`;
      const top = Object.entries(m.bandes_pourcent).sort((a, b) => b[1] - a[1])[0];
      return `<tr><td data-l="Stem"><b>${esc(s.name)}</b></td><td data-l="Pic">${m.pic_dBFS} dBFS${m.clipping_zones ? ' <b class="sc-bad">clip</b>' : ''}</td><td data-l="Loudness">${m.lufs_integre} LUFS</td><td data-l="Grave mono">${m.correlation_grave_sous_150Hz < 0.9 && m.bandes_pourcent.Sub + m.bandes_pourcent.Grave > 30 ? `<span class="sc-warn">non (${m.correlation_grave_sous_150Hz})</span>` : 'oui'}</td><td data-l="Zone">${esc(top[0])} (${top[1]} %)</td><td data-l="Résonances">${m.resonances.slice(0, 2).map((r) => `${r.frequence_Hz} Hz`).join(', ') || '–'}</td></tr>`;
    }).join('')}</tbody></table><p class="small muted">Les stems doivent démarrer au même endroit que le mix (exporte-les depuis le début du morceau) pour que je retrouve d'où vient chaque résonance.</p>`;
  };
  const seek = (t) => { if (!player.src) return; player.currentTime = Math.max(0, t - 1); player.play().catch(() => {}); };
  const viewer = (a) => {
    const { raw } = a; const W = 900, H1 = 90, H2 = 240; const wrap = el('div.sc-viewer');
    const cv = el('canvas', { width: W, height: H1 + H2, 'aria-label': 'Forme d’onde et spectrogramme : clique pour écouter à ce moment' }); const g = cv.getContext('2d');
    g.fillStyle = '#0b0b14'; g.fillRect(0, 0, W, H1 + H2);
    const dur = raw.dur, X = (t) => t / dur * W;
    g.fillStyle = 'rgba(255,184,77,.2)'; g.fillRect(X(raw.stMaxAt), 0, Math.max(2, X(3)), H1);
    g.fillStyle = '#b388ff'; for (let x = 0; x < W; x++) { const h = raw.wav[x] * (H1 / 2 - 4); g.fillRect(x, H1 / 2 - h, 1, Math.max(1, 2 * h)); }
    g.fillStyle = '#f87171'; for (const t of raw.clipT) g.fillRect(X(t), 0, 1.5, H1);
    const { spec, NB, fmin } = raw; let mx = -200; const sdb = spec.map((s) => Array.from(s.b, (v) => { const d = 10 * Math.log10(v + 1e-20); if (d > mx) mx = d; return d; }));
    const cw = W / sdb.length;
    sdb.forEach((col, x) => { for (let i = 0; i < NB; i++) { const v = Math.max(0, Math.min(1, (col[i] - mx + 70) / 70)); if (v < 0.05) continue; g.fillStyle = `hsl(${260 - v * 200},85%,${10 + v * 55}%)`; g.fillRect(x * cw, H1 + H2 - (i + 1) / NB * H2, Math.ceil(cw) + 1, Math.ceil(H2 / NB) + 1); } });
    const Y = (f) => H1 + H2 - Math.log2(f / fmin) * 12 / NB * H2;
    g.font = '12px sans-serif'; for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { g.fillStyle = '#9a9ab8'; g.fillText(f >= 1000 ? f / 1000 + 'k' : f, 4, Y(f) - 2); g.fillRect(28, Y(f), 6, 1); }
    g.strokeStyle = '#ffb84d'; g.setLineDash([4, 4]);
    for (const r of raw.res) { const y = Y(r.f); g.beginPath(); g.moveTo(36, y); g.lineTo(W, y); g.stroke(); g.fillStyle = 'rgba(255,184,77,.4)'; for (const [a2, b2] of r.ranges) g.fillRect(X(a2), y - 4, Math.max(3, X(b2) - X(a2)), 8); }
    g.setLineDash([]); for (let s = 0; s < dur; s += dur > 240 ? 60 : 30) { g.fillStyle = '#9a9ab8'; g.fillText(fmtT(s), X(s) + 2, H1 - 4); }
    wrap.append(cv);
    const mk = (t, yPct, cls, label) => wrap.append(el('button.sc-mk.' + cls, { type: 'button', title: label, 'aria-label': label, style: { left: `${Math.min(97, t / dur * 100)}%`, top: `${yPct}%` }, onclick: () => seek(t) }));
    if (raw.clipT.length) mk(raw.clipT[0], 10, 'err', `Premier clipping à ${fmtT(raw.clipT[0])} : écouter`);
    mk(raw.stMaxAt, 10, 'hot', `Passage le plus fort à ${fmtT(raw.stMaxAt)} : écouter`);
    raw.res.forEach((r, i) => { const t = (r.ranges[0]?.[0] ?? 0) + i * dur * 0.012; mk(t, (Y(r.f) / (H1 + H2)) * 100, 'res', `Résonance ${Math.round(r.f)} Hz à ${fmtT(t)} : écouter`); });
    cv.addEventListener('click', (e) => { const b = cv.getBoundingClientRect(); seek((e.clientX - b.left) / b.width * dur); });
    return wrap;
  };
  const paintRes = () => {
    if (!S.mix) { res.replaceChildren(); return; }
    const m = S.mix.m, rf = S.ref?.m, prof = genreProfile(coach().refs, S.genre), tg = LOUD_TARGETS[S.target];
    const cell = (l, v, u, rv) => `<div>${l}<b>${v}${u}</b>${rf && rv !== undefined ? `<span class="small muted">réf. ${rv}${u}</span>` : ''}</div>`;
    const pos = (x) => Math.max(0, Math.min(100, (x + 20) / 16 * 100));
    const top = el('div.card');
    top.innerHTML = `<h3>📊 ${esc(S.mix.name)}</h3><div class="sc-metrics">${cell('Loudness intégrée', m.lufs_integre, ' LUFS', rf?.lufs_integre)}${cell('Max court terme', m.lufs_court_terme_max, ' LUFS', rf?.lufs_court_terme_max)}${cell('True peak (estimé)', m.true_peak_estime_dBTP, ' dBTP', rf?.true_peak_estime_dBTP)}${cell('Pic', m.pic_dBFS, ' dBFS', rf?.pic_dBFS)}${cell('PLR (pic − loudness)', m.PLR_dB, ' dB', rf?.PLR_dB)}${cell('Variation de volume (LRA)', m.plage_dynamique_LRA, ' LU', rf?.plage_dynamique_LRA)}${cell('Clipping', m.clipping_zones, '', rf?.clipping_zones)}${cell('Grave mono (&lt; 150 Hz)', m.correlation_grave_sous_150Hz, '', rf?.correlation_grave_sous_150Hz)}</div>
      ${S.mode === 'master' ? `<div class="sc-lmeter" role="img" aria-label="Loudness ${m.lufs_integre} LUFS, cible ${tg.lo} à ${tg.hi}"><i class="zone" style="left:${pos(tg.lo)}%;width:${(tg.hi - tg.lo) / 16 * 100}%"></i><i class="cur" style="left:${pos(m.lufs_integre)}%"></i>${rf ? `<i class="ref" style="left:${pos(rf.lufs_integre)}%"></i>` : ''}<span style="left:0">-20</span><span style="left:50%">-12</span><span style="right:0">-4 LUFS</span></div><p class="small muted">Zone verte : cible ${tg.n}. Trait blanc : ton morceau${rf ? ', trait orange : ta référence' : ''}.</p>` : ''}
      <h3>Équilibre des fréquences</h3><div class="sc-bands">${Object.entries(m.bandes_pourcent).map(([n, p]) => { const [lo, hi] = prof.bands[n]; return `<div><span>${esc(n)}</span><i class="bar"><b style="left:${lo}%;width:${Math.max(1, hi - lo)}%"></b><em style="width:${Math.max(1, p)}%"></em></i><span>${p} %${rf ? ` · réf. ${rf.bandes_pourcent[n]} %` : ''}</span></div>`; }).join('')}</div>
      <p class="small muted">Barre violette : ton morceau. Zone grise : ${esc(prof.src)}.</p>`;
    const vis = el('div.card', el('h3', '🔍 Forme d’onde et spectre'), el('p.small.muted', 'Clique n’importe où pour écouter à ce moment. Pastilles : rouge = clipping, orange = passage le plus fort, jaune = résonance. Les lignes pointillées marquent les fréquences qui ressortent, les zones pleines leurs moments.'), viewer(S.mix));
    const tips = mixTips(m, { mode: S.mode, target: S.target, genre: S.genre, ref: rf, refs: coach().refs, who: (i) => stemOf(S.mix, S.stems, i) });
    const LV = { err: '🔴', warn: '🟠', info: '🔵', ok: '🟢' };
    const tipBox = el('div.card', el('h3', '🎯 Corrections, de la plus importante à la moins importante'),
      ...tips.map((x) => el('div.sc-tip.' + x.lvl, el('b', `${LV[x.lvl]} ${x.t}`), el('p', x.d), x.at ? el('button.btn.small', { type: 'button', onclick: () => seek(tsec(x.at)) }, `▶ Écouter à ${x.at}`) : null)),
      el('p.small.muted', 'Mesures faites sur ton appareil : loudness selon la norme BS.1770 (comme Youlean), true peak estimé par interpolation. À confirmer à l’oreille.'));
    const ai = el('div.card.sc-ai', el('b', '✨ Un plan de correction complet, avec une chaîne de master'), el('p.small.muted', 'Serum Coach (page à part sur claude.ai, avec ton propre compte Claude) reprend ces mesures et écrit un plan détaillé, étape par étape.'), el('a.btn', { href: COACH_URL + '#mix', target: '_blank', rel: 'noopener' }, 'Ouvrir Serum Coach ↗'));
    res.replaceChildren(top, vis, tipBox, ai);
  };
  panes.ana.append(
    el('div.card',
      el('b', '1. Ce que tu analyses'),
      segmented([{ value: 'mix', label: 'Un mix (avant mastering)' }, { value: 'master', label: 'Un master' }], S.mode, (v) => { S.mode = v; paintTarget(); paintRes(); }),
      targetWrap,
      el('b', '2. Ton style'),
      segmented(Object.keys(GPROF), S.genre, (v) => { S.genre = v; paintRefLib(); paintRes(); }),
      el('b', '3. Tes fichiers'),
      el('div.row.gap.wrap', fileBtn('🎵 Mon morceau', {}, onMix), fileBtn('🎧 Une référence', {}, onRef), fileBtn('🧩 Mes stems', { multiple: true }, onStems), keepBtn),
      player, status, refLib,
      el('p.small.muted', 'Exporte en WAV depuis Live (Fichier › Exporter audio/vidéo), Normaliser désactivé. Rien n’est envoyé sur internet.')),
    stemBox, res);
  paintTarget(); paintRefLib(); paintStems(); paintRes();

  // ---------- Étapes ----------
  const paintGuide = () => {
    const c = coach(); const n = MIXGUIDE.filter((_, i) => c.mixDone[i]).length; const open = [...panes.guide.querySelectorAll('details')].map((d) => d.open);
    const g = el('div');
    g.innerHTML = `<div class="small muted">${n} étape${n > 1 ? 's' : ''} sur ${MIXGUIDE.length}</div><div class="sc-prog"><i style="width:${Math.round(n / MIXGUIDE.length * 100)}%"></i></div>` +
      ['Mix', 'Master'].map((p) => `<h3 class="sc-grp">${p === 'Mix' ? '🎛️ Les étapes du mix' : '💎 Les étapes du mastering'}</h3>` + MIXGUIDE.map((s, i) => (s.p !== p ? '' : `<details class="card sc-step sc-fold"><summary><span class="sc-num ${c.mixDone[i] ? 'ok' : ''}">${i + 1}</span><b>${esc(s.t)}</b></summary><p><b>${esc(s.o)}</b></p><div class="sc-sec">Dans Ableton</div>${list(s.a)}<div class="sc-listen">👂 <b>Ce que tu dois entendre :</b> ${esc(s.e)}</div><div class="sc-extra avc"><b>Erreur fréquente :</b> ${esc(s.x)}</div><label class="sc-tick"><input type="checkbox" data-mdone="${i}" ${c.mixDone[i] ? 'checked' : ''}> Je sais le faire</label></details>`)).join('')).join('') +
      `<h3 class="sc-grp">🔌 Tes plugins utiles au mix</h3><div class="sc-mac">${MYPLUG.map(([a, b]) => `<div><b>${esc(a)}</b><span class="small muted">${esc(b)}</span></div>`).join('')}</div>
      <h3 class="sc-grp">🎁 Plugins gratuits conseillés</h3><div class="sc-mac">${FREEPLUG.map(([a, b]) => `<div><b>${esc(a)}</b><span class="small muted">${esc(b)}</span></div>`).join('')}</div><p class="small muted">Vérifie le prix sur le site de l'éditeur avant d'installer : une version gratuite peut changer.</p>`;
    g.querySelectorAll('details').forEach((d, i) => { d.open = !!open[i]; });
    panes.guide.replaceChildren(g);
  };
  panes.guide.addEventListener('change', (e) => {
    const c = e.target.closest('[data-mdone]'); if (!c) return; const i = c.dataset.mdone;
    saveCoach((cc) => { cc.mixDone = { ...cc.mixDone, [i]: c.checked }; });
    if (c.checked) recordExercise({ key: 'mix:step', title: `Mix & master : ${MIXGUIDE[i].t}`, xp: 10, skill: 'autonomie', success: true });
    paintGuide();
  });

  // ---------- Oreille ----------
  const ear = { ctx: null, src: null, buf: null, srcName: 'donk', ex: 'freq', q: null };
  const earStop = () => { try { ear.src?.stop(); } catch (e) { /* déjà arrêté */ } ear.src = null; panes.ear.querySelectorAll('[data-play]').forEach((b) => b.classList.remove('on')); };
  const earBuffer = async () => {
    if (!ear.ctx) ear.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ear.buf && ear.buf._n === ear.srcName) return ear.buf;
    let b;
    if (ear.srcName === 'mine' && S.mix?.buf) { const s = S.mix.buf, sr = s.sampleRate, start = Math.floor(Math.max(0, tsec(S.mix.m.moment_le_plus_fort) - 2) * sr), n = Math.min(s.length - start, sr * 8); b = ear.ctx.createBuffer(s.numberOfChannels, n, sr); for (let c = 0; c < s.numberOfChannels; c++) b.copyToChannel(s.getChannelData(c).subarray(start, start + n), c); }
    else if (ear.srcName === 'pink') { const sr = ear.ctx.sampleRate, n = sr * 4; b = ear.ctx.createBuffer(1, n, sr); const d = b.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.08; b6 = w * 0.115926; } }
    else { const r = await fetch('assets/serum/audio/donk-4-final.mp3'); b = await ear.ctx.decodeAudioData(await r.arrayBuffer()); }
    b._n = ear.srcName; ear.buf = b; return b;
  };
  const earChain = (kind) => {
    const c = ear.ctx, q = ear.q; const inG = c.createGain(); let out = inG;
    if (kind === 'B' || kind === q.proc) {
      if (q.type === 'freq' && kind === 'B') { const f = c.createBiquadFilter(); f.type = 'peaking'; f.frequency.value = q.f; f.Q.value = 1.4; f.gain.value = 9; inG.connect(f); out = f; }
      if (q.type === 'comp') { const k = c.createDynamicsCompressor(); k.threshold.value = -35; k.ratio.value = 12; k.attack.value = 0.001; k.release.value = 0.08; k.knee.value = 0; const g = c.createGain(); g.gain.value = 2.2; inG.connect(k); k.connect(g); out = g; }
      if (q.type === 'clip') { const pre = c.createGain(); pre.gain.value = 4; const ws = c.createWaveShaper(); ws.curve = new Float32Array(1024).map((_, i) => { const x = i / 511.5 - 1; return Math.max(-0.5, Math.min(0.5, x)); }); const post = c.createGain(); post.gain.value = 0.9; inG.connect(pre); pre.connect(ws); ws.connect(post); out = post; }
    }
    const vol = c.createGain(); vol.gain.value = q.type === 'freq' && kind === 'B' ? 0.5 : (q.type !== 'freq' && kind === q.proc ? (q.type === 'clip' ? 0.55 : 0.6) : 0.9); out.connect(vol); vol.connect(c.destination); return inG;
  };
  const earNew = () => { const t = ear.ex; ear.q = { type: t, ans: null }; if (t === 'freq') ear.q.f = EARF[Math.floor(Math.random() * EARF.length)]; else ear.q.proc = Math.random() < 0.5 ? 'A' : 'B'; paintEar(); };
  const paintEar = () => {
    const q = ear.q, sc = coach().ear[ear.ex] || { r: 0, t: 0 }; const good = q.type === 'freq' ? q.f : q.proc;
    const intro = { freq: 'B est A avec une bande de fréquences poussée de +9 dB. Laquelle ?', comp: 'Un des deux est fortement compressé (volumes égalisés). Lequel ?', clip: 'Un des deux est écrêté (clippé). Lequel ?' }[ear.ex];
    const choices = ear.ex === 'freq' ? EARF.map((f) => [f, f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz']) : [['A', 'A'], ['B', 'B']];
    const right = q.ans !== null && String(q.ans) === String(good);
    panes.ear.replaceChildren(el('div.card',
      el('b', 'Exercice'), segmented([{ value: 'freq', label: 'Fréquence boostée' }, { value: 'comp', label: 'Compression' }, { value: 'clip', label: 'Clipping' }], ear.ex, (v) => { ear.ex = v; earStop(); earNew(); }),
      el('b', 'Son de départ'), segmented([{ value: 'donk', label: 'Le donk' }, { value: 'pink', label: 'Bruit rose' }, { value: 'mine', label: 'Mon morceau' }], ear.srcName, (v) => { if (v === 'mine' && !S.mix) { toast('Analyse d’abord ton morceau (onglet Analyser)', 'bad'); paintEar(); return; } ear.srcName = v; earStop(); }),
      el('p', intro),
      el('div.row.gap.wrap', ...['A', 'B'].map((k) => el('button.btn.play', { type: 'button', 'data-play': k, onclick: async (e) => { const btn = e.currentTarget; earStop(); try { const b = await earBuffer(); await ear.ctx.resume(); const s = ear.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(earChain(k)); s.start(); ear.src = s; btn.classList.add('on'); } catch (x) { toast('Lecture impossible ici', 'bad'); } } }, `▶ ${k}${k === 'A' && q.type === 'freq' ? ' (original)' : ''}`)), el('button.btn', { type: 'button', onclick: earStop }, '■ Stop')),
      el('div.sc-qopts', ...choices.map(([v, l]) => el('button.btn.answer' + (q.ans !== null && String(v) === String(good) ? '.right' : q.ans !== null && String(v) === String(q.ans) ? '.wrong' : ''), { type: 'button', disabled: q.ans !== null, onclick: () => {
        q.ans = v; const ok = String(v) === String(good);
        saveCoach((c) => { const s = c.ear[ear.ex] || { r: 0, t: 0 }; c.ear = { ...c.ear, [ear.ex]: { r: s.r + (ok ? 1 : 0), t: s.t + 1 } }; });
        recordExercise({ key: 'mix:ear', title: 'Oreille de mixeur', xp: ok ? 8 : 2, skill: 'oreille', success: ok });
        paintEar();
      } }, l))),
      q.ans !== null ? el('p.sc-earres' + (right ? '.ok' : '.ko'), `${right ? '✅ Bien joué !' : '❌ Raté.'} ${q.type === 'freq' ? `C'était ${q.f >= 1000 ? q.f / 1000 + ' kHz' : q.f + ' Hz'}. ${EARHINT[q.f]}.` : `C'était ${q.proc}. ${q.type === 'comp' ? 'Indice : l’attaque du kick est plus molle et le fond remonte entre les coups.' : 'Indice : une distorsion râpeuse apparaît sur les attaques, le son devient plus plat.'}`}`) : null,
      q.ans !== null ? el('button.btn3d.primary', { type: 'button', onclick: () => { earStop(); earNew(); } }, 'Suivant') : null,
      el('p.small.muted', `Score : ${sc.r}/${sc.t}. Baisse le volume avant d’écouter : la version B peut être plus forte.`)));
  };

  // ---------- Checklist ----------
  const paintCheck = () => {
    const m = S.mix?.m; const c = coach();
    panes.check.replaceChildren(el('div.card',
      el('p.muted', m ? `Les points mesurables sont vérifiés sur « ${S.mix.name} ». Coche le reste à la main.` : 'Analyse ton morceau dans « Analyser » : je coche ce qui se mesure. Coche le reste à la main.'),
      el('ul.sc-check', ...CHECK.map((it) => {
        const a = checkAuto(it.id, m, S.mode, S.target);
        return el('li' + (a === true ? '.ok' : a === false ? '.ko' : ''), el('label', el('input', { type: 'checkbox', checked: !!(c.check[it.id] || a === true), onchange: (e) => saveCoach((cc) => { cc.check = { ...cc.check, [it.id]: e.target.checked }; }) }), ' ', it.t),
          a === true ? el('span', 'mesuré : OK') : a === false ? el('span', 'mesuré : à corriger') : null);
      })),
      el('button.btn.small.ghost', { type: 'button', onclick: () => { saveCoach((cc) => { cc.check = {}; }); paintCheck(); } }, 'Tout décocher')));
  };

  show();
  return () => earStop();
}
