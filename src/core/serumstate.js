// Données du coach Serum & mix dans la sauvegarde (s.serum) : tutos importés, étapes faites, notes, quiz,
// défis, parcours du mix, checklist, oreille et références de mastering. Lecture tolérante + fusion entre appareils.

/** État du coach, avec des valeurs par défaut pour chaque clé. */
export function serumOf(s) {
  const c = s?.serum || {};
  return {
    tutos: Array.isArray(c.tutos) ? c.tutos : [], // tutos générés par Claude puis importés : { id, created, titre, etapes, done, notes… }
    ex: c.ex || {}, // tuto exemple : { done: {i: true}, notes: {i: 'texte'} }
    stats: c.stats || {}, // quiz : { section: { r: bonnes réponses, t: total } }
    defis: c.defis || {}, // défis réussis : { index: 'AAAA-MM-JJ' }
    mixDone: c.mixDone || {}, // étapes du parcours mix/master maîtrisées
    check: c.check || {}, // checklist avant export cochée à la main
    ear: c.ear || {}, // oreille : { freq|comp|clip: { r, t } }
    refs: Array.isArray(c.refs) ? c.refs : [], // références de mastering : { name, genre, m }
    deleted: Array.isArray(c.deleted) ? c.deleted : [], // ids de tutos supprimés (pour la fusion)
    lvl: c.lvl ?? 1, // niveau d'explication 0 débutant, 1 intermédiaire, 2 avancé
    mode: c.mode || 'pas', // affichage des tutos : pas à pas ou page complète
  };
}

const maxBy = (a = {}, b = {}, better) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = k in o ? better(o[k], v) : v; return o; };
const bestScore = (x, y) => ((y?.t || 0) > (x?.t || 0) ? y : x);

/** Fusion de deux appareils : rien de gagné n'est perdu (union des tutos, des étapes faites, meilleurs scores). */
export function mergeSerum(a, b) {
  if (!a) return b; if (!b) return a;
  const A = serumOf({ serum: a }), B = serumOf({ serum: b });
  const deleted = [...new Set([...A.deleted, ...B.deleted])].slice(-200);
  const byId = new Map();
  for (const t of [...A.tutos, ...B.tutos]) {
    if (!t?.id || deleted.includes(t.id)) continue;
    const o = byId.get(t.id);
    byId.set(t.id, o ? { ...o, ...t, done: { ...(o.done || {}), ...(t.done || {}) }, notes: { ...(o.notes || {}), ...(t.notes || {}) } } : t);
  }
  const refs = new Map(); for (const r of [...A.refs, ...B.refs]) refs.set(`${r.genre}|${r.name}`, r);
  return {
    ...A, ...B,
    tutos: [...byId.values()].sort((x, y) => String(y.created).localeCompare(String(x.created))),
    ex: { done: { ...(A.ex.done || {}), ...(B.ex.done || {}) }, notes: { ...(A.ex.notes || {}), ...(B.ex.notes || {}) } },
    stats: maxBy(A.stats, B.stats, bestScore), ear: maxBy(A.ear, B.ear, bestScore),
    defis: { ...A.defis, ...B.defis }, mixDone: { ...A.mixDone, ...B.mixDone }, check: { ...A.check, ...B.check },
    refs: [...refs.values()], deleted,
  };
}

/**
 * Lit un tuto exporté par Serum Coach (fichier .json ou texte collé). Renvoie le tuto prêt à ranger, ou lève une erreur
 * lisible. On ne garde que des champs connus, en texte : rien de ce fichier n'est interprété comme du code ou du HTML.
 */
export function parseTuto(text) {
  let j;
  try { const a = text.indexOf('{'), b = text.lastIndexOf('}'); j = JSON.parse(text.slice(a, b + 1)); } catch (e) { throw new Error('Ce n’est pas un tuto Serum Coach (JSON illisible).'); }
  if (j && Array.isArray(j.tutos)) j = j.tutos[0];
  if (!j || !Array.isArray(j.etapes) || !j.titre) throw new Error('Ce fichier ne contient pas de tuto (titre ou étapes manquants).');
  const str = (v, max = 2000) => (v == null ? '' : String(v).slice(0, max));
  const arr = (v, f, max = 30) => (Array.isArray(v) ? v.slice(0, max).map(f) : []);
  const strs = (v) => arr(v, (x) => str(x, 600));
  return {
    id: str(j.id, 60) || 'i' + Date.now(), created: str(j.created, 30) || new Date().toISOString(), titre: str(j.titre, 160), resume: str(j.resume, 800),
    tags: strs(j.tags).slice(0, 6), style: str(j.style, 60), niveau: str(j.niveau, 30), demande: str(j.demande, 600), preparation: strs(j.preparation),
    etapes: arr(j.etapes, (s) => ({
      section: str(s?.section, 40), titre: str(s?.titre, 160), objectif: str(s?.objectif, 600), explication: str(s?.explication), pour_debutant: str(s?.pour_debutant), pour_avance: str(s?.pour_avance), ecoute: str(s?.ecoute, 600),
      reglages: arr(s?.reglages, (r) => ({ parametre: str(r?.parametre, 120), valeur: str(r?.valeur, 200), pourquoi: str(r?.pourquoi, 600) }), 20),
    }), 20),
    jeu: str(j.jeu), variantes: strs(j.variantes), erreurs: strs(j.erreurs),
    midi: j.midi ? { tempo: str(j.midi.tempo, 30), longueur: str(j.midi.longueur, 20), description: str(j.midi.description, 800), grille: arr(j.midi.grille, (x) => str(x, 6), 16) } : null,
    ableton: arr(j.ableton, (a) => ({ appareil: str(a?.appareil, 80), reglages: str(a?.reglages, 400), pourquoi: str(a?.pourquoi, 400) }), 10),
    et_si: arr(j.et_si, (x) => ({ si: str(x?.si, 200), alors: str(x?.alors, 600) }), 8),
    macros: arr(j.macros, (x) => ({ macro: str(x?.macro, 30), nom: str(x?.nom, 60), cibles: str(x?.cibles, 300), usage: str(x?.usage, 400) }), 4),
    done: {}, notes: typeof j.notes === 'object' && j.notes ? Object.fromEntries(Object.entries(j.notes).slice(0, 20).map(([k, v]) => [k, str(v, 1000)])) : {},
  };
}
