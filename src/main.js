// Point d'entrée : routeur à base de hash, barre de statut, navigation, onboarding.
import { el, clear, modal, segmented, toast } from './ui.js';
import { getState, subscribe, update, today, addPractice, checkBadges } from './store.js';
import { levelFromXp, dayKey, titleFor } from './core/progress.js';
import { transport, ensureAudio, setVolume, playSynth, now } from './core/audio.js';
import { autoEnableMidi, enableMidi, onMidiActivity, midiStatus, midiStatusText, onMidiStatus, onDeviceChange, setMidiFallback, midiSupported } from './midiin.js';
import { presetParams } from './player.js';
import { mountMiniPlayer, MINI_ROUTES } from './miniplayer.js';
import { pushRecent, TABS, HUBS, tabOf, screenById } from './catalog.js';
import { cloudWanted, startCloud, onCloud, cloudStatus } from './cloud.js';
import { applyAudioMode } from './audiomode.js';
import { applyPrefs } from './prefs.js';
applyPrefs();
import { onSocial } from './social.js';
import { showWhatsNew, APP_VERSION } from './whatsnew.js';
import { boltsBalance, challengeById, BOLT, CHEST_BOLTS } from './core/challenges.js';
applyAudioMode();
import { initShortcuts, resetViewKeys, showShortcutHelp } from './shortcuts.js';

const ROUTES = {
  learn: () => import('./views/learn.js'),
  lesson: () => import('./views/lesson.js'),
  certif: () => import('./views/certif.js'),
  certifquiz: () => import('./views/certifquiz.js'),
  certifprac: () => import('./views/certifprac.js'),
  certifmemo: () => import('./views/certifmemo.js'),
  coach: () => import('./views/coach.js'),
  serumtuto: () => import('./views/serumtuto.js'),
  serumlex: () => import('./views/serumlex.js'),
  serumtrain: () => import('./views/serumtrain.js'),
  mixmaster: () => import('./views/mixmaster.js'),
  home: () => import('./views/home.js'),
  play: () => import('./views/play.js'),
  create: () => import('./views/create.js'),
  labs: () => import('./views/create.js'), // ancienne page « Labs » : remplacée par l'onglet Créer
  beat: () => import('./views/beat.js'),
  chords: () => import('./views/chords.js'),
  melody: () => import('./views/melody.js'),
  synth: () => import('./views/synth.js'),
  ear: () => import('./views/ear.js'),
  atlas: () => import('./views/atlas.js'),
  callresponse: () => import('./views/callresponse.js'),
  arrange: () => import('./views/arrange.js'),
  // analyze (Analyse de référence) : désactivée pour l'instant, en attendant une meilleure version
  program: () => import('./views/program.js'),
  hum: () => import('./views/hum.js'),
  basslab: () => import('./views/basslab.js'),
  mixdown: () => import('./views/mixdown.js'),
  remix: () => import('./views/remix.js'),
  bilan: () => import('./views/bilan.js'),
  rush: () => import('./views/rush.js'),
  pads: () => import('./views/pads.js'),
  friends: () => import('./views/friends.js'),
  skills: () => import('./views/skills.js'),
  placement: () => import('./views/placement.js'),
  project: () => import('./views/project.js'),
  critique: () => import('./views/critique.js'),
  listen: () => import('./views/listen.js'),
  challenge: () => import('./views/challenge.js'),
  studio: () => import('./views/studio.js'),
  notebook: () => import('./views/notebook.js'),
  review: () => import('./views/review.js'),
  club: () => import('./views/club.js'),
  progress: () => import('./views/progress.js'),
  collection: () => import('./views/collection.js'),
  path: () => import('./views/path.js'),
  latency: () => import('./views/latency.js'),
  profile: () => import('./views/profile.js'),
  settings: () => import('./views/settings.js'),
  tools: () => import('./views/tools.js'),
  bip: () => import('./views/bip.js'),
};


const view = document.getElementById('view');
const nav = document.getElementById('nav');
const status = document.getElementById('status');
let cleanup = null;
let renderToken = 0;
let currentId = 'learn';
const mini = mountMiniPlayer(document.getElementById('miniplayer'));
const paintMini = () => mini.setVisible(MINI_ROUTES.includes(currentId) && !!getState().settings.onboarded);

function renderNav(current) {
  clear(nav);
  const tab = tabOf(current);
  for (const n of TABS) {
    const active = n.id === tab;
    nav.appendChild(el('a.nav-item' + (active ? '.active' : '') + (n.main ? '.main' : ''), { href: '#/' + n.id, 'aria-current': active ? 'page' : null },
      el('span.nav-icon', { 'aria-hidden': 'true' }, n.icon), el('span.nav-label', n.label)));
  }
  nav.appendChild(el('button.nav-item.nav-kbd.nav-search', { type: 'button', title: 'Rechercher (Ctrl+K)', onclick: () => import('./search.js').then((m) => m.openSearch()) },
    el('span.nav-icon', { 'aria-hidden': 'true' }, '🔍'), el('span.nav-label', 'Rechercher')));
  nav.appendChild(el('button.nav-item.nav-kbd', { type: 'button', title: 'Raccourcis clavier (?)', onclick: showShortcutHelp },
    el('span.nav-icon', { 'aria-hidden': 'true' }, '⌨️'), el('span.nav-label', 'Raccourcis')));
}

function renderStatus() {
  const s = getState();
  const lv = levelFromXp(s.xp);
  const t = today();
  const goal = s.settings.dailyGoal;
  const pct = Math.min(1, t.xp / goal);
  clear(status);
  status.appendChild(el('a.brand', { href: '#/learn' }, el('img.logo-bip', { src: 'icons/bip.svg', alt: '', width: 30, height: 30 }), el('span.brand-name', 'BeatForge')));
  status.appendChild(el('div.status-right',
    el('a.chip.streak' + (s.streak.last === dayKey() ? '.lit' : ''), { href: '#/profile', title: `Série de jours${s.streak.freezes ? ` · ${s.streak.freezes > 1 ? `${s.streak.freezes} jokers` : '1 joker'} 🧊 pour sauver un jour manqué` : ''}` },
      '🔥 ', String(s.streak.count || 0), s.streak.freezes ? el('span.chip-freeze', { 'aria-label': s.streak.freezes > 1 ? `${s.streak.freezes} jokers` : '1 joker' }, s.streak.freezes > 1 ? `🧊${s.streak.freezes}` : '🧊') : null),
    el('a.chip.goal', { href: '#/profile', title: `Objectif du jour : ${t.xp}/${goal} XP` },
      ring(pct), ` ${t.xp}/${goal}`),
    el('a.chip.lvl', { href: '#/profile', title: `${lv.into}/${lv.needed} XP vers le niveau ${lv.level + 1}` },
      `Niv. ${lv.level}`, el('span.mini-bar', el('span', { style: { width: `${Math.round(lv.progress * 100)}%` } }))),
    el('a.chip.bolts', { href: '#/bip', title: 'Tes boulons : défis du jour et garde-robe de Bip' }, `${BOLT} ${boltsBalance(s)}`),
    cloudChip(),
    midiChip,
  ));
}

// ---------- Compte : toujours visible en haut à droite (connexion, ou état de la synchro) ----------
const CLOUD_ICON = { syncing: '🔄', loading: '⏳', pending: '⏳', synced: '✓', offline: '📴', error: '⚠️' };
const CLOUD_TXT = { syncing: 'synchronisation…', loading: 'connexion…', pending: 'modifications en attente', synced: 'synchronisé', offline: 'hors-ligne', error: 'problème de synchro' };
function cloudChip() {
  const st = cloudStatus();
  const href = '#/settings?sec=account';
  if (!st.user && st.known && st.state === 'offline') {
    // Hors-ligne avec un compte mémorisé : on reste « connecté », la synchro attendra le réseau
    const who = st.known.name || st.known.email;
    return el('a.chip.cloud.on.offline', { href, title: `Hors-ligne (${who})${st.pending ? ' — progrès enregistrés sur l’appareil, envoyés au retour du réseau' : ''}` },
      el('span.chip-initial', (who[0] || '?').toUpperCase()), el('span.chip-badge', '📴'));
  }
  if (!st.user) {
    const busy = cloudWanted() && st.state !== 'off';
    return el('a.chip.cloud.signin.' + st.state, { href, title: busy ? `Compte : ${CLOUD_TXT[st.state] || ''}` : 'Se connecter / créer un compte (synchro téléphone ↔ PC)' },
      busy ? CLOUD_ICON[st.state] || '⏳' : '👤', busy ? null : el('span.chip-label', 'Connexion'));
  }
  const who = st.user.name || st.user.email || '';
  return el('a.chip.cloud.on.' + st.state, { href, title: `Connecté : ${who} — ${CLOUD_TXT[st.state] || ''}${st.state === 'offline' && st.pending ? ' (progrès gardés sur l’appareil, envoyés au retour du réseau)' : ''}` },
    st.user.photo ? el('img.chip-avatar', { src: st.user.photo, alt: '', referrerpolicy: 'no-referrer' }) : el('span.chip-initial', (who[0] || '?').toUpperCase()),
    el('span.chip-badge', CLOUD_ICON[st.state] || '☁️'));
}
// Passage hors-ligne / retour du réseau : on prévient une seule fois, sans bloquer
let wasOffline = false;
onCloud((st) => {
  renderStatus();
  if (!cloudWanted()) return;
  if (st.state === 'offline' && !wasOffline) { wasOffline = true; toast('📴 Hors-ligne : continue à jouer, tes progrès seront synchronisés au retour du réseau', 'info', 4000); }
  else if (st.state === 'synced' && wasOffline) { wasOffline = false; toast('✅ Connexion retrouvée : progrès synchronisés', 'good'); }
});

// ---------- Clavier MIDI : pastille d'état dans la barre du haut ----------
const midiChip = el('button.chip.midi', { type: 'button', onclick: () => midiClick() });
function paintMidiChip(st = midiStatus()) {
  midiChip.hidden = st.state === 'unsupported';
  midiChip.className = 'chip midi ' + st.state;
  midiChip.title = `MIDI : ${midiStatusText(st)}`;
  midiChip.replaceChildren('🎹', st.state === 'connected' ? el('span.chip-label', ` ${shortName(st.devices[0])}`) : '');
}
function shortName(n = '') {
  return n.replace(/\s*\(.*\)\s*/g, '').replace(/^(\d+-\s*)/, '').slice(0, 14) || 'MIDI';
}
async function midiClick() {
  if (['off', 'denied'].includes(midiStatus().state)) {
    ensureAudio();
    if (!(await enableMidi())) toast('Accès MIDI refusé : autorise-le via l’icône 🔒 de la barre d’adresse', 'bad', 5000);
    return;
  }
  location.hash = '#/settings?sec=midi';
}
onMidiStatus(paintMidiChip);
onDeviceChange((added, removed) => {
  added.forEach((n) => toast(`🎹 ${n} connecté — joue, l’app t’écoute !`, 'good', 3500));
  removed.forEach((n) => toast(`🔌 ${n} déconnecté`, 'info', 3000));
});
// Sur les écrans sans exercice MIDI, le clavier joue un piano (pour s'échauffer les doigts).
const fallbackVoices = new Map();
setMidiFallback({
  noteOn: (n, v) => { ensureAudio(); fallbackVoices.get(n)?.release(); fallbackVoices.set(n, playSynth(presetParams('piano'), n, now(), null, v, { send: 0.2 })); },
  noteOff: (n) => { fallbackVoices.get(n)?.release(); fallbackVoices.delete(n); },
});
paintMidiChip();

function ring(p) {
  const r = 7, c = 2 * Math.PI * r;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 18 18');
  svg.setAttribute('class', 'ring');
  svg.innerHTML = `<circle cx="9" cy="9" r="${r}" class="ring-bg"/><circle cx="9" cy="9" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 9 9)"/>`;
  return svg;
}

async function route() {
  const token = ++renderToken;
  const hash = location.hash || '#/learn';
  const [path, query = ''] = hash.slice(2).split('?');
  const id = ROUTES[path] ? path : 'learn';
  document.body.dataset.route = id;
  // La boucle du mini-lecteur continue entre les écrans d'édition ; tout le reste s'arrête.
  const keep = transport.owner === 'mini' && MINI_ROUTES.includes(id);
  if (!keep) transport.stop();
  if (getState().settings.onboarded) document.getElementById('modal-root').replaceChildren();
  transport.guard = keep ? 'mini' : null;
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  transport.guard = null;
  resetViewKeys();
  currentId = id;
  paintMini();
  if (getState().recent?.[0] !== id && pushRecent([], id).length) update((s) => { s.recent = pushRecent(s.recent, id); });
  renderNav(id);
  const label = HUBS.find((x) => x.id === id)?.label || screenById(id)?.name;
  document.title = label && id !== 'learn' ? `${label} · BeatForge` : 'BeatForge';
  let mod;
  try {
    mod = await ROUTES[id]();
  } catch (e) {
    console.error(e);
    clear(view).appendChild(el('div.card', 'Erreur de chargement. Recharge la page.'));
    return;
  }
  if (token !== renderToken) return;
  clear(view);
  view.scrollTop = 0;
  window.scrollTo(0, 0);
  const params = Object.fromEntries(new URLSearchParams(query));
  const res = mod.render(view, params);
  cleanup = typeof res === 'function' ? res : null;
}

function onboarding() {
  const s = getState();
  if (s.settings.onboarded) return;
  let goal = 150, start = 'u1';
  const close = modal(el('div.onboard',
    el('div.onboard-logo', el('img', { src: 'icons/bip.svg', alt: 'Bip, la mascotte de BeatForge', width: 84, height: 84 })),
    el('h2', 'Bienvenue dans BeatForge'),
    el('p', 'Un parcours pas à pas pour apprendre Ableton Live, le sound design au synthé et ton clavier MIDI : des bases du rythme jusqu’à ton premier morceau exporté.'),
    el('ol.onboard-steps',
      el('li', el('b', '🎓 Apprendre'), ' — des leçons de 3 à 5 minutes, de plus en plus poussées : clavier, MIDI, Live, accords, synthé, mix.'),
      el('li', el('b', '🎛️ Pratiquer'), ' — chaque unité t’envoie dans un atelier de l’app et te donne une mission à faire dans Live.'),
      el('li', el('b', '🧩 Extras'), ' — jeux, ateliers libres et carnet d’idées : optionnels, en plus du parcours, quand tu veux.'),
    ),
    el('p', el('b', 'Tu en es où ?')),
    segmented([
      { value: 'u1', label: 'Je débute' }, { value: 'u4', label: 'Je joue un peu du clavier' }, { value: 'u7', label: 'J’utilise déjà Live' },
    ], start, (v) => { start = v; }),
    el('p', el('b', 'Objectif quotidien :')),
    segmented([
      { value: 100, label: 'Cool · 100 XP' }, { value: 150, label: 'Régulier · 150' }, { value: 250, label: 'Intense · 250' },
    ], goal, (v) => { goal = v; }),
    el('button.btn.primary.wide', {
      onclick: () => {
        ensureAudio();
        update((st) => { st.settings.onboarded = true; st.settings.dailyGoal = goal; st.settings.seenVersion = APP_VERSION; });
        close();
        if (start !== 'u1') location.hash = `#/lesson?jump=${start}`;
      },
    }, 'C’est parti 🎧'),
    el('p.small.muted', 'Tu pourras toujours sauter des unités avec « ⏩ Sauter ici » sur le parcours.'),
  ), { dismissable: false });
}

// Débloque l'audio au premier geste (politique autoplay des navigateurs).
const unlock = () => { ensureAudio(); setVolume(getState().settings.volume); window.removeEventListener('pointerdown', unlock); };
window.addEventListener('pointerdown', unlock);

// ---------- Temps de pratique : compté quand l'app est visible et qu'on s'en sert (ou qu'un son joue) ----------
let lastInput = Date.now(), practiced = 0;
const touchInput = () => { lastInput = Date.now(); };
['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, touchInput, { passive: true, capture: true }));
const flushPractice = () => { if (practiced >= 1) { addPractice(practiced); practiced = 0; } };
setInterval(() => {
  if (document.visibilityState !== 'visible') return;
  if (Date.now() - lastInput < 90000 || transport.playing) practiced += 15;
  if (practiced >= 60) flushPractice();
}, 15000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushPractice(); });
onMidiActivity(touchInput);

// ---------- Jokers de série : gagné (7 jours d'affilée) ou utilisé (jour manqué rattrapé) ----------
let streakSeen = { ...getState().streak };
subscribe((s) => {
  const st = s.streak || {};
  if (st.last && st.last !== streakSeen.last) {
    if (st.saved) toast(`🧊 Joker utilisé : ${st.saved > 1 ? `${st.saved} jours manqués rattrapés` : 'le jour manqué est rattrapé'}, ta série de ${st.count} jours continue !`, 'good', 5000);
    else if ((st.freezes || 0) > (streakSeen.freezes || 0)) toast(`🧊 ${st.count} jours d’affilée : tu gagnes un joker ! Il sauvera ta série un jour où tu ne pourras pas jouer.`, 'good', 5000);
  }
  streakSeen = { ...st };
});

// ---------- Défis du jour réussis hors leçon (jeux, ateliers) : annoncés par un message ----------
const claimsOf = (s) => { const d = s.days?.[dayKey()] || {}; return { ids: Object.keys(d.claim || {}), chest: !!d.chest }; };
let claimsSeen = claimsOf(getState());
subscribe((s) => {
  const now = claimsOf(s);
  if (currentId !== 'lesson' && currentId !== 'certifquiz') {
    const fresh = now.ids.filter((id) => !claimsSeen.ids.includes(id)).map(challengeById).filter(Boolean);
    // Le coffre d'abord (un seul message avec le total), sinon un message par défi
    if (now.chest && !claimsSeen.chest) toast(`🎁 Coffre du jour ouvert ! Les 3 défis sont réussis · +${fresh.reduce((a, c) => a + c.bolts, CHEST_BOLTS)} ${BOLT}`, 'good', 5000);
    else fresh.forEach((c) => toast(`🎯 Défi du jour réussi : ${c.name} · +${c.bolts} ${BOLT}`, 'good', 4200));
  }
  claimsSeen = now;
});

// ---------- Nouveau certificat (à chaque nouveau titre) ----------
let certsSeen = Object.keys(getState().certs || {}).length;
subscribe((s) => {
  const n = Object.keys(s.certs || {}).length;
  if (n > certsSeen) {
    const L = Math.max(...Object.keys(s.certs).map(Number));
    toast(`🎓 Certificat « ${titleFor(L)} » débloqué ! Profil › Mes progrès pour le partager`, 'good', 5000);
  }
  certsSeen = n;
});

window.addEventListener('hashchange', route);
subscribe(renderStatus);
subscribe(paintMini);
initShortcuts(mini);
renderStatus();
route();
// Retire l'écran de démarrage une fois le premier écran affiché
requestAnimationFrame(() => { const sp = document.getElementById('splash'); if (sp) { sp.classList.add('gone'); setTimeout(() => sp.remove(), 400); } });
onboarding();
setTimeout(() => { if (!document.querySelector('#modal-root .modal-back')) showWhatsNew(); }, 800);
// Succès déjà remplis (nouveaux succès d'une mise à jour) et cartes de légende dues : attribués au démarrage
setTimeout(() => { if (getState().settings.onboarded) import('./ui.js').then(({ showBadges }) => showBadges(checkBadges())); }, 2500);
if (midiSupported()) {
  autoEnableMidi().then(() => {
    if (getState().settings.midiOut?.enabled) import('./midiout.js').then((m) => m.applyMidiOut());
  });
  import('./midisync.js');
}
if (cloudWanted()) startCloud();
if (getState().settings.reminders?.enabled) import('./reminders.js').then((m) => m.writeReminderData());
// Pseudo : demandé à la 1re connexion (ou au prochain démarrage pour un compte existant), une fois par session.
let pseudoAsked = false;
onSocial((p) => {
  if (!p || p.pseudo || pseudoAsked || !getState().settings.onboarded) return;
  pseudoAsked = true;
  // attend qu'aucune autre fenêtre ne soit ouverte (accueil, « Quoi de neuf »…) ni la visite guidée
  const ask = (tries = 0) => {
    if (document.querySelector('.tour-bubble') || (document.querySelector('#modal-root .modal-back') && tries < 30)) { setTimeout(() => ask(tries + 1), 1000); return; }
    import('./views/friends.js').then(({ askPseudo }) => askPseudo());
  };
  ask();
});

// Installation de l'app (Android / PC) : le navigateur propose l'invite, on la garde pour un bouton « Installer »
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__bfInstall = e; window.dispatchEvent(new Event('bf-installable')); });
window.addEventListener('appinstalled', () => { window.__bfInstall = null; toast('📲 BeatForge est installée : retrouve-la sur ton écran d’accueil', 'good', 4000); });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
