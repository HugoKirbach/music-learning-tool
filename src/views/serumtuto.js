// Tutos Serum 2 pas à pas : liste (tes tutos importés de Serum Coach + l'exemple basse donk) et lecteur.
// Lecteur : pas à pas ou page complète, niveau d'explication, capture annotée, valeurs, sons avant/après,
// étapes à cocher (XP), notes perso, puis pattern MIDI, chaîne Ableton, variantes, « et si… » et macros.
import { el, header, toast } from '../ui.js';
import { recordExercise } from '../store.js';
import { SEC, SKEYS, EXAMPLE } from '../data/serumcoach.js';
import { esc, list, shot, audioBox, LVL, coach, saveCoach, allTutos, aiCard } from './serumkit.js';
import { importButton } from './coach.js';

const LEX = {};
for (const k of SKEYS) for (const [a, b] of Object.entries(SEC[k].p)) for (const n of a.split(/\s*\/\s*|\s+et\s+/)) LEX[n.trim().toLowerCase()] = b;

export function render(root, params) {
  if (params.id) return player(root, params.id);
  return listView(root);
}

function listView(root) {
  let filt = 'Tous', q = '';
  const listBox = el('div'); const chips = el('div.sc-chips');
  const styleOf = (t) => t.style || (t.tags || [])[0] || 'Sans style';
  const paint = () => {
    const all = allTutos();
    const styles = ['Tous', ...new Set(all.map(styleOf))]; if (!styles.includes(filt)) filt = 'Tous';
    chips.replaceChildren(...styles.map((s) => el('button.chip' + (s === filt ? '.on' : ''), { type: 'button', onclick: () => { filt = s; paint(); } }, s)));
    const shown = all.filter((t) => (filt === 'Tous' || styleOf(t) === filt) && (!q || JSON.stringify([t.titre, t.resume, t.tags, t.demande]).toLowerCase().includes(q)));
    const groups = {}; for (const t of shown) (groups[styleOf(t)] ??= []).push(t);
    listBox.innerHTML = Object.entries(groups).map(([g, ts]) => `<h3 class="sc-grp">${esc(g)} (${ts.length})</h3><div class="sc-tlist">${ts.map((t) => {
      const n = (t.etapes || []).length, d = Object.values(t.done || {}).filter(Boolean).length;
      return `<a class="sc-titem" href="#/serumtuto?id=${encodeURIComponent(t.id)}"><b>${esc(t.titre)}</b><span class="small muted">${esc(t.resume)}</span><span class="sc-tags">${(t.tags || []).slice(0, 3).map((x) => `<i>${esc(x)}</i>`).join('')}${t.exemple ? '<i>Exemple</i>' : ''}<i class="${d === n && n ? 'ok' : ''}">${d}/${n} étapes</i></span><span class="sc-mini"><span style="width:${n ? Math.round(d / n * 100) : 0}%"></span></span></a>`;
    }).join('')}</div>`).join('') || '<p class="muted">Aucun tuto ne correspond.</p>';
  };
  root.append(
    header('📘 Mes tutos Serum 2', 'Tes sons pas à pas, rangés par style. L’exemple « basse donk » est là pour commencer.'),
    el('div.card', el('input.sc-search', { type: 'search', placeholder: 'Rechercher un tuto (donk, hoover, acid…)', 'aria-label': 'Rechercher un tuto', oninput: (e) => { q = e.target.value.trim().toLowerCase(); paint(); } }), chips),
    listBox,
    aiCard(),
    el('div.card', el('b', '📥 Importer un tuto généré dans Serum Coach'), importButton(() => paint())),
  );
  paint();
}

function player(root, id) {
  let pos = 0;
  const find = () => allTutos().find((t) => t.id === id);
  if (!find()) {
    root.append(header('📘 Tuto introuvable', 'Il a peut-être été supprimé sur un autre appareil.', '#/serumtuto'), el('a.btn3d.primary', { href: '#/serumtuto' }, 'Voir mes tutos'));
    return;
  }
  const box = el('div');
  root.append(box);
  const isEx = id === EXAMPLE.id;
  const setStep = (i, on) => {
    let first = false, finished = false;
    saveCoach((c) => {
      const t = isEx ? c.ex : c.tutos.find((x) => x.id === id); if (!t) return;
      t.done = { ...(t.done || {}) }; first = on && !t.done[i]; t.done[i] = on;
      const n = (find().etapes || []).length; finished = first && Object.values(t.done).filter(Boolean).length === n;
    });
    if (first) recordExercise({ key: 'serum:step', title: 'Étape de tuto Serum', xp: 5, skill: 'sound', success: true });
    if (finished) { recordExercise({ key: 'serum:tuto', title: `Tuto Serum : ${find().titre}`, xp: 25, skill: 'sound', success: true }); toast('Tuto terminé : +25 XP 🎛️', 'good'); }
  };
  let noteT = null;
  const setNote = (i, v) => { clearTimeout(noteT); noteT = setTimeout(() => saveCoach((c) => { const t = isEx ? c.ex : c.tutos.find((x) => x.id === id); if (t) t.notes = { ...(t.notes || {}), [i]: v.slice(0, 1000) }; }), 500); };

  const stepBody = (t, s, i, L) => {
    const sec = SKEYS.includes(s.section) ? s.section : 'header'; const note = (t.notes || {})[i] || '';
    const rows = (s.reglages || []).map((r) => { const d = L === 0 ? LEX[String(r.parametre || '').trim().toLowerCase()] : ''; return `<tr><td data-l="Réglage">${esc(r.parametre)}${d ? `<span class="sc-def">${esc(d)}</span>` : ''}</td><td class="sc-v" data-l="Valeur">${esc(r.valeur)}</td><td data-l="Pourquoi">${esc(r.pourquoi)}</td></tr>`; }).join('');
    return `<div>${shot(sec)}</div><div>
      <div class="sc-sec">${esc(SEC[sec].name)}</div>
      ${s.objectif ? `<p><b>${esc(s.objectif)}</b></p>` : ''}
      ${rows ? `<table class="sc-table"><thead><tr><th>Réglage</th><th>Valeur</th><th>Pourquoi</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
      ${s.explication ? `<p class="muted">${esc(s.explication)}</p>` : ''}
      ${L === 0 && s.pour_debutant ? `<div class="sc-extra deb"><b>Pour bien comprendre :</b> ${esc(s.pour_debutant)}</div>` : ''}
      ${L === 2 && s.pour_avance ? `<div class="sc-extra avc"><b>Pour aller plus loin :</b> ${esc(s.pour_avance)}</div>` : ''}
      ${s.ecoute ? `<div class="sc-listen">👂 <b>Ce que tu dois entendre :</b> ${esc(s.ecoute)}</div>` : ''}
      ${audioBox(s.audio)}
      <label class="sc-tick"><input type="checkbox" data-step="${i}" ${(t.done || {})[i] ? 'checked' : ''}> Étape faite dans Serum</label>
      <details class="sc-notes"${note ? ' open' : ''}><summary>📝 Mes notes${note ? ' (1)' : ''}</summary><textarea data-note="${i}" aria-label="Note perso pour l'étape ${i + 1}" placeholder="Ex. j'ai mis RES à 70 %, ça sonne mieux sur mon kick">${esc(note)}</textarea></details>
    </div>`;
  };

  const endBoxes = (t) => {
    const m = t.midi; const g = Array.isArray(m?.grille) ? m.grille.slice(0, 16) : [];
    const card = (title, body) => `<div class="card sc-box"><h3>${title}</h3>${body}</div>`;
    return [
      t.audio_final?.length ? card('🎧 Le résultat', audioBox(t.audio_final)) : '',
      m ? card(`🎹 Pattern MIDI${m.tempo ? ` · ${esc(m.tempo)}` : ''}${m.longueur ? ` · cases de ${esc(m.longueur)}` : ''}`, `${g.length ? `<div class="sc-grid16" role="img" aria-label="Pattern sur 16 cases">${g.map((n, i) => `<div class="${n ? 'on' : ''} ${i % 4 === 0 ? 'beat' : ''}">${esc(n || (i % 4 === 0 ? i / 4 + 1 : ''))}</div>`).join('')}</div>` : ''}<p>${esc(m.description)}</p>`) : '',
      t.ableton?.length ? card('🎛️ Dans Ableton, après Serum', `<table class="sc-table"><thead><tr><th>Appareil</th><th>Réglages</th><th>Pourquoi</th></tr></thead><tbody>${t.ableton.map((a) => `<tr><td data-l="Appareil">${esc(a.appareil)}</td><td class="sc-v wrap" data-l="Réglages">${esc(a.reglages)}</td><td data-l="Pourquoi">${esc(a.pourquoi)}</td></tr>`).join('')}</tbody></table>`) : '',
      t.jeu ? card('🎼 Comment le jouer', `<p>${esc(t.jeu)}</p>`) : '',
      t.variantes?.length ? card('🧪 Variantes à essayer', list(t.variantes)) : '',
      t.erreurs?.length ? card('⚠️ Erreurs fréquentes', list(t.erreurs)) : '',
      t.et_si?.length ? card('🤔 Et si…', `<div class="sc-etsi">${t.et_si.map((x) => `<div><b>Et si ${esc(String(x.si || '').replace(/^et si\s*/i, ''))}</b><p>${esc(x.alors)}</p></div>`).join('')}</div>`) : '',
      t.macros?.length ? card('🎚️ Les 4 macros à brancher', `<div class="sc-mac">${t.macros.slice(0, 4).map((x, i) => `<div><b>${esc(x.macro || 'Macro ' + (i + 1))} : ${esc(x.nom)}</b><span class="sc-v">${esc(x.cibles)}</span><span class="small muted">${esc(x.usage)}</span></div>`).join('')}</div><p class="small muted">Pour relier : glisse l'anneau d'une macro (en bas à gauche, MACROS) sur chaque réglage, puis règle la plage avec l'arc bleu. Dans Ableton, la macro apparaît comme paramètre automatisable.</p>`) : '',
    ].join('');
  };

  const paint = (scrollTop = false) => {
    const t = find(); const c = coach(); const E = t.etapes || []; const L = c.lvl; const mode = c.mode; const done = t.done || {};
    const n = E.length; pos = Math.min(Math.max(pos, 0), n + 1);
    let body = '';
    if (mode === 'pas') {
      const pct = Math.round(pos / (n + 1) * 100);
      let screen = '';
      if (pos === 0) screen = `<div class="card"><h2>🧰 Avant de commencer</h2>${list(t.preparation) || '<p>Charge « - Init - » dans Serum 2.</p>'}<p class="muted">${n} étapes. Coche chaque étape une fois faite dans Serum : +5 XP, et ta progression est gardée.</p></div>`;
      else if (pos <= n) { const s = E[pos - 1]; screen = `<article class="card sc-step"><h2 class="sc-sttl"><span class="sc-num ${done[pos - 1] ? 'ok' : ''}">${pos}</span> ${esc(s.titre)}</h2><div class="sc-cols">${stepBody(t, s, pos - 1, L)}</div></article>`; }
      else screen = `<div class="card sc-win"><h2>🎉 Ton son est prêt</h2><p class="muted">${Object.values(done).filter(Boolean).length}/${n} étapes cochées.</p></div>${endBoxes(t)}`;
      body = `<div class="small muted">${pos === 0 ? 'Préparation' : pos > n ? 'Fin' : `Étape ${pos} sur ${n}`}</div><div class="sc-prog"><i style="width:${pct}%"></i></div>${screen}
        <div class="sc-nav"><button class="btn3d" type="button" data-go="-1" ${pos === 0 ? 'disabled' : ''}>‹ Précédent</button><button class="btn3d primary" type="button" data-go="1" ${pos > n ? 'disabled' : ''}>${pos === 0 ? 'Commencer' : pos === n ? 'Terminer' : 'Étape suivante ›'}</button></div>`;
    } else {
      body = `${t.preparation?.length ? `<div class="card"><h3>🧰 Avant de commencer</h3>${list(t.preparation)}</div>` : ''}
        ${E.map((s, i) => `<details class="card sc-step sc-fold" ${i === 0 ? 'open' : ''}><summary><span class="sc-num ${done[i] ? 'ok' : ''}">${i + 1}</span><b>${esc(s.titre)}</b></summary><div class="sc-cols">${stepBody(t, s, i, L)}</div></details>`).join('')}
        ${endBoxes(t)}`;
    }
    box.innerHTML = '';
    box.append(
      header(`📘 ${t.titre}`, t.resume, '#/serumtuto'),
      el('div.sc-tags.sc-tagsrow', ...(t.tags || []).map((x) => el('i', x)), t.style ? el('i', t.style) : null, t.exemple ? el('i', 'Exemple') : null),
      el('div.card.sc-bar',
        el('div.seg', ...[['pas', 'Pas à pas'], ['page', 'Page complète']].map(([v, l]) => el('button' + (mode === v ? '.on' : ''), { type: 'button', onclick: () => { saveCoach((cc) => { cc.mode = v; }); paint(); } }, l))),
        el('label.sc-lvl', el('span.small.muted', 'Explications'), el('input', { type: 'range', min: 0, max: 2, step: 1, value: L, 'aria-label': 'Niveau des explications', oninput: (e) => { saveCoach((cc) => { cc.lvl = +e.target.value; }); paint(); } }), el('b', LVL[L]))),
      Object.assign(el('div.sc-body'), { innerHTML: body }),
      t.exemple ? null : el('div.row.gap.wrap.sc-foot',
        el('button.btn.small.ghost', { type: 'button', onclick: () => { if (!confirm(`Supprimer le tuto « ${t.titre} » ?`)) return; saveCoach((cc) => { cc.tutos = cc.tutos.filter((x) => x.id !== id); cc.deleted = [...cc.deleted, id]; }); location.hash = '#/serumtuto'; } }, '🗑️ Supprimer ce tuto')),
      t.exemple ? null : aiCard('Ajuster ce tuto avec Claude', 'Dans Serum Coach, ouvre le même tuto et décris ce qui ne te va pas, puis réimporte-le : ta progression est gardée.'),
    );
    if (scrollTop) window.scrollTo(0, 0);
  };
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; pos += +b.dataset.go; paint(true); });
  box.addEventListener('change', (e) => { const c = e.target.closest('[data-step]'); if (!c) return; setStep(+c.dataset.step, c.checked); c.closest('.sc-step')?.querySelector('.sc-num')?.classList.toggle('ok', c.checked); });
  box.addEventListener('input', (e) => { const a = e.target.closest('[data-note]'); if (a) setNote(+a.dataset.note, a.value); });
  paint();
  return () => clearTimeout(noteT);
}
