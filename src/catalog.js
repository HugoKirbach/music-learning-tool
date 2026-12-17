// Catalogue des écrans : onglets de la navigation, rubriques des pages Jouer et Créer, libellés,
// bouton retour de chaque écran et historique « Reprendre où j'en étais ».

/**
 * Onglets de la barre de navigation : l'app tourne autour du parcours (Apprendre). Tout le reste (jeux, ateliers,
 * carnet, session express) est rangé dans « Extras » : optionnel, en plus du parcours.
 */
export const TABS = [
  { id: 'home', icon: '🧩', label: 'Extras', hubs: ['home', 'play', 'create', 'notebook', 'certif'] },
  { id: 'learn', icon: '🎓', label: 'Apprendre', hubs: ['learn'], main: true },
  { id: 'coach', icon: '🎛️', label: 'Coach', hubs: ['coach'] },
  { id: 'profile', icon: '👤', label: 'Profil', hubs: ['profile'] },
];

/** Pages-carrefours. `also` : écrans rattachés (bouton retour vers le carrefour). */
export const HUBS = [
  { id: 'learn', icon: '🎓', label: 'Apprendre', also: ['lesson'] },
  { id: 'coach', icon: '🎛️', label: 'Coach Serum & mix', also: ['serumtuto', 'serumlex', 'serumtrain', 'mixmaster'] },
  { id: 'certif', icon: '🏅', label: 'Certif', also: ['certifquiz', 'certifprac', 'certifmemo'] },
  { id: 'home', icon: '🧩', label: 'Extras', also: ['program', 'review', 'listen'] },
  { id: 'play', icon: '🎮', label: 'Jouer', also: ['rush', 'pads', 'club', 'ear', 'callresponse'] },
  { id: 'create', icon: '🎛️', label: 'Créer', also: ['labs', 'beat', 'chords', 'melody', 'basslab', 'hum', 'synth', 'mixdown', 'arrange', 'remix', 'critique', 'atlas', 'studio', 'path', 'project', 'challenge', 'tools'] },
  { id: 'notebook', icon: '📓', label: 'Carnet' },
  { id: 'profile', icon: '👤', label: 'Profil', also: ['progress', 'skills', 'bilan', 'collection', 'friends', 'placement', 'settings', 'latency', 'bip'] },
];

/** Page-carrefour à laquelle appartient un écran (Jouer, Créer, Extras, Profil…). */
export const hubOf = (id) => HUBS.find((t) => t.id === id || t.also?.includes(id))?.id || 'learn';
/** Onglet allumé dans la barre de navigation pour un écran. */
export const tabOf = (id) => { const h = hubOf(id); return TABS.find((t) => t.hubs.includes(h))?.id || 'learn'; };

/** Rubriques des pages Jouer et Créer. */
export const SECTIONS = [
  { id: 'rhythm', tab: 'play', name: 'Jouer en rythme', emoji: '🎹', desc: 'Clavier, pads ou écran : les notes tombent, tu joues.' },
  { id: 'ear', tab: 'play', name: 'Oreille', emoji: '👂', desc: 'Reconnaître intervalles, accords, styles et sons.' },
  { id: 'write', tab: 'create', name: 'Écrire', emoji: '✍️', desc: 'Rythmes, accords, mélodies et basses.' },
  { id: 'sound', tab: 'create', name: 'Son & mix', emoji: '🔊', desc: 'Sound design décodé pour Serum 2, et mixage.' },
  { id: 'develop', tab: 'create', name: 'Développer', emoji: '🧱', desc: 'De la boucle au morceau.' },
  { id: 'studio', tab: 'create', name: 'Dans ton studio', emoji: '🎛️', desc: 'Missions et projets à finir dans Live, Serum ou sur le MPC.' },
];

export const SCREENS = [
  { id: 'rush', sec: 'rhythm', href: '#/rush', emoji: '🎹', name: 'Piano Rush', desc: 'Les notes tombent, joue-les en rythme : de la ronde au jazz.', keys: 'piano tiles clavier notes niveaux' },
  { id: 'pads', sec: 'rhythm', href: '#/pads', emoji: '🔲', name: 'Pad Rush', desc: 'Finger drumming sur tes pads : grooves, vélocité, roulements.', keys: 'mpc batterie finger drumming pads' },
  { id: 'callresponse', minLevel: 2, sec: 'rhythm', href: '#/callresponse', emoji: '🔁', name: 'Call & Response', desc: 'L’app joue une phrase, tu réponds en rythme.', keys: 'question réponse improvisation' },
  { id: 'ear', sec: 'ear', href: '#/ear', emoji: '👂', name: 'Quiz d’oreille', desc: 'Intervalles, accords, progressions, styles, paramètres.', keys: 'intervalles accords oreille quiz' },
  { id: 'club', sec: null, href: '#/club', emoji: '🪩', name: 'Nuit au club', desc: 'Mini-jeux express, salles, vinyles.', keys: 'jeu mini-jeux warioware vinyles sans le son silencieux' },
  { id: 'beat', sec: 'write', href: '#/beat', emoji: '🥁', name: 'Lab Beat', desc: 'Boîte à rythmes 16 pas, euclidien, défis.', keys: 'batterie drums séquenceur rythme' },
  { id: 'chords', sec: 'write', href: '#/chords', emoji: '🎼', name: 'Lab Accords', desc: 'Degrés, modes, emprunts, voicings.', keys: 'harmonie progression accords' },
  { id: 'melody', sec: 'write', href: '#/melody', emoji: '🎵', name: 'Lab Mélodie', desc: 'Piano roll en gamme, variations, Catchy-mètre.', keys: 'hook mélodie piano roll catchy' },
  { id: 'basslab', minLevel: 2, sec: 'write', href: '#/basslab', emoji: '🎸', name: 'Labo de basse', desc: 'Ta basse critiquée comme par un prof.', keys: 'basse bassline' },
  { id: 'hum', minLevel: 2, sec: 'write', href: '#/hum', emoji: '🎤', name: 'Fredonne → MIDI', desc: 'Chante une idée : elle devient des notes.', keys: 'voix chanter siffler micro' },
  { id: 'synth', sec: 'sound', href: '#/synth', emoji: '🔊', name: 'Lab Synthé', desc: 'Synthé décodé pour Serum 2, son mystère.', keys: 'serum preset sound design filtre enveloppe' },
  { id: 'mixdown', minLevel: 4, sec: 'sound', href: '#/mixdown', emoji: '🎚️', name: 'Mixdown express', desc: 'Une boucle mal mixée à corriger.', keys: 'mix eq volume sidechain' },
  { id: 'arrange', minLevel: 3, sec: 'develop', href: '#/arrange', emoji: '🧱', name: 'Lab Arrangement', desc: 'De la boucle au morceau de 64 mesures.', keys: 'structure intro drop break' },
  { id: 'remix', minLevel: 3, sec: 'develop', href: '#/remix', emoji: '🧬', name: 'Remix ton idée', desc: 'Style, mode, réharmonisation, half-time…', keys: 'variation transformer' },
  { id: 'critique', minLevel: 4, sec: 'develop', href: '#/critique', emoji: '🩺', name: 'Critique de ma prod', desc: 'Ton export Live analysé : 3 actions.', keys: 'analyse mix export wav' },
  { id: 'studio', sec: 'studio', href: '#/studio', emoji: '🎯', name: 'Missions studio', desc: 'Des gestes concrets sur Live, MPC et Serum.', keys: 'ableton live mpc serum missions' },
  { id: 'project', sec: 'studio', href: '#/project', emoji: '🏁', name: 'Projet de la semaine', desc: 'Un morceau en 7 étapes, exporté vers Live.', keys: 'projet morceau export' },
  { id: 'challenge', sec: 'studio', href: '#/challenge', emoji: '🏆', name: 'Défi de la semaine', desc: 'Une contrainte pour tout le monde.', keys: 'défi communauté contrainte' },
  { id: 'tools', sec: 'studio', href: '#/tools', emoji: '🧰', name: 'Boîte à outils', desc: 'Tap tempo, delays en ms, roue Camelot, accordage du kick.', keys: 'bpm delay ms camelot tonalité fréquence hz kick accorder calcul' },
  { id: 'atlas', sec: 'studio', href: '#/atlas', emoji: '🗺️', name: 'Atlas des styles', desc: 'Ingrédients, maquettes, références.', keys: 'styles genres house techno trance' },
  // Écrans hors rubriques (recherche et « Reprendre »)
  { id: 'learn', href: '#/learn', emoji: '🎓', name: 'Parcours : apprendre pas à pas', keys: 'apprendre parcours leçons duolingo cours ableton live synthé clavier midi débutant unités' },
  { id: 'home', href: '#/home', emoji: '⚡', name: 'Extras : session express, jeux, ateliers', keys: 'accueil session express quêtes entraînement libre extras bonus' },
  { id: 'program', href: '#/program', emoji: '📅', name: 'Programme 4 semaines', keys: 'programme parcours débutant' },
  { id: 'placement', href: '#/placement', emoji: '🧪', name: 'Test de la semaine', keys: 'test niveau lundi' },
  { id: 'skills', href: '#/skills', emoji: '🌳', name: 'Arbre de compétences', keys: 'compétences' },
  { id: 'bilan', href: '#/bilan', emoji: '📈', name: 'Bilan & coach', keys: 'bilan semaine coach' },
  { id: 'progress', href: '#/progress', emoji: '📊', name: 'Mes progrès', keys: 'courbes statistiques objectifs certificats' },
  { id: 'review', href: '#/review', emoji: '🔁', name: 'Révisions', keys: 'révisions répétition espacée' },
  { id: 'bip', href: '#/bip', emoji: '🤖', name: 'Bip : défis du jour et garde-robe', keys: 'bip mascotte compagnon défis du jour boulons récompenses garde-robe accessoires tenue astuces' },
  { id: 'collection', href: '#/collection', emoji: '🏅', name: 'Ma collection', keys: 'succès badges cartes vinyles' },
  { id: 'friends', href: '#/friends', emoji: '👥', name: 'Amis', keys: 'amis classement pseudo' },
  { id: 'notebook', href: '#/notebook', emoji: '📓', name: 'Carnet d’idées', keys: 'idées sauvegarde midi' },
  { id: 'settings', href: '#/settings', emoji: '⚙️', name: 'Réglages', keys: 'compte synchro thème midi audio sauvegarde rappels' },
  { id: 'latency', href: '#/latency', emoji: '⏱️', name: 'Calibrer la latence', keys: 'latence retard bluetooth' },
  { id: 'coach', href: '#/coach', emoji: '🎛️', name: 'Coach Serum & mix : tutos, lexique, mastering', keys: 'serum 2 coach tuto sound design donk hoover supersaw mix mastering' },
  { id: 'serumtuto', href: '#/serumtuto', emoji: '📘', name: 'Serum : mes tutos pas à pas', keys: 'serum tuto étape réglages valeurs basse donk preset' },
  { id: 'serumlex', href: '#/serumlex', emoji: '🔎', name: 'Serum : lexique de l’interface et wavetables', keys: 'serum interface oscillateur filtre enveloppe lfo matrice effets wavetable glossaire' },
  { id: 'serumtrain', href: '#/serumtrain', emoji: '🎯', name: 'Serum : parcours, quiz, défis et fiches style', keys: 'serum quiz défi parcours hard house hard groove hard trance fiche style' },
  { id: 'mixmaster', href: '#/mixmaster', emoji: '🎚️', name: 'Mix & master : analyser mon morceau', keys: 'mix mastering lufs true peak loudness clipping résonance stems eq limiteur club streaming checklist export oreille' },
  { id: 'mixguide', href: '#/mixmaster?tab=guide', emoji: '🧭', name: 'Mix & master : les étapes dans Ableton', keys: 'étapes mix master ableton kickstart quickclipper youlean' },
  { id: 'mixcheck', href: '#/mixmaster?tab=check', emoji: '✅', name: 'Checklist avant export', keys: 'export checklist headroom true peak mono phase fade wav mp3' },
  { id: 'certif', href: '#/certif', emoji: '🏅', name: 'Certif Ableton Live : préparation à l’examen', keys: 'certification examen certificat ableton live 11 qcm théorie pratique rs7059 référentiel compétences jury' },
  { id: 'certifexam', href: '#/certifquiz?m=exam&k=full&new=1', emoji: '🏁', name: 'Certif : examen blanc (60 questions, 2 h)', keys: 'certification examen blanc qcm 60 questions chrono' },
  { id: 'certifmini', href: '#/certifquiz?m=exam&k=mini&new=1', emoji: '⏱️', name: 'Certif : mini-examen (20 questions)', keys: 'certification mini examen qcm 20 questions' },
  { id: 'certifkeys', href: '#/certifmemo?s=keys', emoji: '⌨️', name: 'Certif : tableau des raccourcis de Live', keys: 'raccourcis clavier ableton live ctrl cmd certification guide' },
  { id: 'certifprac', href: '#/certifprac', emoji: '🧭', name: 'Certif : procédures pas à pas dans Live', keys: 'pratique procédure étapes enregistrer exporter warp groove automation repères' },
  { id: 'certifmock', href: '#/certifprac?m=mock', emoji: '🧪', name: 'Certif : épreuve pratique blanche', keys: 'épreuve pratique blanche examen exercices 2 h' },
  { id: 'certifmemo', href: '#/certifmemo', emoji: '📚', name: 'Certif : fiches de révision', keys: 'fiches révision notions questions guide jour j barème' },
];

export const screenById = (id) => SCREENS.find((s) => s.id === id);

/** Écran visible avec ce niveau (navigation progressive, ou « Tout afficher » dans les Réglages). */
export const isOpen = (x, lv, all = false) => all || !x.minLevel || lv >= x.minLevel;

/** Écrans qu'on reprend (ateliers et jeux), pas les pages de réglages ou de suivi. */
export const resumable = (x) => !!x && (!!x.sec || ['club', 'program'].includes(x.id));

/** Ajoute un écran à l'historique (plus récent en tête, sans doublon, 6 max). */
export function pushRecent(list = [], id) {
  if (!resumable(screenById(id))) return list;
  return [id, ...list.filter((x) => x !== id)].slice(0, 6);
}
