// Certification « Composer et éditer avec Ableton Live » (RS7059, référentiel Live 11) : les 8 compétences,
// les règles de l'examen, les notions clés, les questions d'exemple du guide (avec une réponse modèle)
// et les raccourcis clavier listés par le guide de préparation.
// Module pur (pas de DOM) : utilisé par src/core/certif.js et les écrans src/views/certif*.js.

/** Les règles officielles de l'examen. */
export const EXAM = {
  code: 'RS7059',
  name: 'Composer et éditer avec Ableton Live',
  version: 'Live 11',
  qcm: { questions: 60, minutes: 120, choices: 4 },
  practice: { exercises: 3, minutes: 120 },
  passComp: 50,  // chaque compétence : 50 % en théorie ET 50 % en pratique
  passAvg: 75,   // moyenne théorie + pratique
  retryDays: 30, // délai de carence après un échec
};

/** Les 3 champs du référentiel. */
export const FIELDS = [
  { id: 1, name: 'Configuration et paramétrage de la station de travail et des périphériques' },
  { id: 2, name: 'Création, enregistrement et édition d’échantillons et signaux audionumériques' },
  { id: 3, name: 'Finalisation du rendu sonore, sauvegarde et export des projets' },
];

/**
 * Les 8 compétences. qcm : nombre de questions à l'examen ; wT / wP : part de la note globale (théorie / pratique, en %).
 * tasks : tâches du référentiel ; prac : ce que le candidat fait à l'épreuve pratique ; notions : [terme, définition].
 */
export const COMPS = [
  {
    id: '1.1', field: 1, emoji: '🎹', color: '#3d9be9', qcm: 8, wT: 13, wP: 13,
    short: 'Configurer le MIDI',
    title: 'Configurer le logiciel et les périphériques',
    goal: 'Afin d’assurer une capture des évènements MIDI de qualité dans l’objectif d’une sauvegarde, d’une exploitation ou d’un retraitement en post-production.',
    tasks: [
      'Configurer un contrôleur dans les préférences MIDI.',
      'Mettre en place un décompte et un métronome.',
      'Paramétrer les pistes MIDI (armement, entrées/sorties, canaux).',
      'Enregistrer des évènements MIDI en une ou plusieurs passes (overdub).',
      'Configurer une quantification à la volée.',
    ],
    prac: [
      'Configurer un contrôleur MIDI et une piste MIDI pour déclencher les sons du Drum Rack.',
      'Configurer un métronome à la noire avec un décompte de mesures spécifié.',
      'Configurer une piste MIDI pour enregistrer une séquence MIDI.',
      'Enregistrer un motif rythmique dans un clip MIDI sans quantification.',
      'Activer la quantification d’enregistrement selon un paramétrage spécifié.',
    ],
    notions: [
      ['Préférences MIDI', 'Préférences (Ctrl/Cmd + ,) › onglet Link/Tempo/MIDI : Control Surface, Input, Output, puis la liste des ports avec les interrupteurs Track, Sync et Remote.'],
      ['Track / Remote / Sync', 'Track : les notes du port jouent dans les pistes MIDI. Remote : le port pilote les commandes de Live (MIDI Map). Sync : horloge MIDI.'],
      ['Décompte (Count-In)', 'Mesures de clic jouées avant le début réel de l’enregistrement. Réglé dans le menu du métronome (None, 1, 2 ou 4 mesures).'],
      ['Quantification d’enregistrement', 'Edit › Record Quantization : les notes jouées sont calées sur la grille pendant l’enregistrement (No Quantization pour un jeu libre).'],
      ['Overdub', 'Ajouter des notes à un clip sans effacer les précédentes : bouton « + » (MIDI Arrangement Overdub) en Arrangement, Session Record sur un clip qui tourne en Session.'],
      ['Fréquence d’échantillonnage', 'Nombre d’échantillons par seconde (44,1 kHz, 48 kHz…). La moitié donne la fréquence la plus aiguë reproductible (Nyquist).'],
      ['Résolution', 'Nombre de bits par échantillon (16, 24, 32) : environ 6 dB de plage dynamique par bit.'],
      ['Taille de mémoire tampon', 'Buffer en échantillons : petit = peu de latence mais beaucoup de CPU ; grand = plus de latence mais moins de craquements.'],
      ['Latence', 'Retard entre le geste et le son : taille du buffer ÷ fréquence d’échantillonnage (512 à 44,1 kHz ≈ 11,6 ms).'],
      ['Charge CPU', 'Indicateur en haut à droite de Live. Trop haute : craquements. Solutions : buffer plus grand, Freeze, moins d’effets gourmands.'],
    ],
    guideQ: [
      ['Comment configurer un contrôleur MIDI et une piste MIDI dans le but de déclencher les sons du Drum Rack ?',
        'Préférences (Ctrl/Cmd + ,) › Link/Tempo/MIDI : choisir le contrôleur en Control Surface (ou None) avec Input/Output, et activer Track (et Remote) sur son port d’entrée. Créer une piste MIDI (Ctrl/Cmd + Maj + T), y glisser un Drum Rack depuis Drums, régler MIDI From sur le contrôleur (canal All Channels ou celui des pads), armer la piste (ou Monitor In). Les pads du Drum Rack commencent à C1 (note 36).'],
      ['Comment configurer un métronome à la noire avec un décompte de mesure spécifié ?',
        'Ouvrir le menu du métronome (flèche à côté du bouton métronome dans la barre de contrôle) : Count-In sur le nombre de mesures demandé (1, 2 ou 4 Bars), Rhythm sur 1/4 (la noire), puis activer le métronome. Son volume se règle avec le potard Cue de la piste Master.'],
      ['Comment configurer un contrôleur externe dans l’objectif de piloter l’enregistrement d’une séquence MIDI ?',
        'Activer Remote sur le port d’entrée du contrôleur (Préférences › Link/Tempo/MIDI). Entrer en MIDI Map (Ctrl/Cmd + M), cliquer le bouton de Live à piloter (enregistrement Arrangement, Session Record, Play, Stop, slot…), presser le bouton du contrôleur, puis quitter MIDI Map. La piste MIDI doit être armée avec MIDI From sur le contrôleur.'],
      ['Comment enregistrer un motif rythmique dans un clip MIDI en utilisant une quantification ?',
        'Edit › Record Quantization : choisir la valeur (par exemple 1/16). Armer la piste MIDI, activer métronome et décompte, lancer l’enregistrement (F9 en Arrangement, ou Session Record sur un slot vide), jouer : les notes sont calées pendant l’enregistrement. Après coup, on peut aussi sélectionner les notes et faire Ctrl/Cmd + U.'],
    ],
  },
  {
    id: '1.2', field: 1, emoji: '🎙️', color: '#14a89a', qcm: 7, wT: 12, wP: 13,
    short: 'Configurer l’audio',
    title: 'Configurer l’interface et les paramètres du logiciel',
    goal: 'Afin de capturer un ou plusieurs signaux audio dans l’objectif d’un enregistrement de qualité professionnelle en vue d’une sauvegarde ou d’un traitement multipistes.',
    tasks: [
      'Configurer les entrées/sorties de l’interface audio.',
      'Ajuster la latence audio.',
      'Régler les niveaux d’entrée.',
      'Paramétrer les pistes audio (armement, entrées/sorties, canaux).',
      'Enregistrer un signal audio dans les standards de qualité.',
      'Réenregistrer des éléments audio (resampling).',
    ],
    prac: [
      'Configurer le poste pour un enregistrement audio avec un microphone, un câble XLR et l’interface audio.',
      'Ajuster les paramètres des préférences audio de la station de travail.',
      'Régler le niveau d’entrée sur la carte son externe.',
      'Enregistrer un signal audio au micro avec le métronome, en optimisant le niveau de la prise.',
      'Enregistrer le contenu d’un échantillon audio d’une piste vers une nouvelle piste (resampling).',
    ],
    notions: [
      ['Préférences Audio', 'Driver Type, Audio Input/Output Device, Input/Output Config (canaux activés), Sample Rate, Buffer Size et latences.'],
      ['Input Config', 'Active les entrées de l’interface en mono ou en paires stéréo : une entrée désactivée n’apparaît pas dans Audio From.'],
      ['Routing audio', 'Audio From (d’où vient le signal : Ext. In, une autre piste, Resampling) et Audio To (où il va : Master, une autre piste, sorties de l’interface).'],
      ['Points de prise', 'Une piste prise comme source propose Pre FX (avant effets), Post FX (après effets, avant fader) ou Post Mixer (après fader et pan).'],
      ['Monitoring', 'In : on entend toujours l’entrée. Auto : seulement quand la piste est armée. Off : jamais (utile avec l’écoute directe de l’interface).'],
      ['Resampling', 'Audio From : Resampling sur une piste audio enregistre tout ce qui sort de Live (la sortie Master).'],
      ['Niveau d’entrée', 'Se règle au gain du préampli de l’interface, pas au fader de Live. Viser des crêtes vers −12 / −6 dBFS, jamais 0 dBFS.'],
      ['Navigateur', 'Catégories (Sounds, Drums, Instruments, Audio Effects, MIDI Effects, Plug-ins, Clips, Samples, Grooves…) et emplacements (Packs, User Library, Current Project, dossiers ajoutés). Ctrl/Cmd + Alt + B l’affiche.'],
      ['Bibliothèque', 'Core Library : sons fournis avec Live. User Library : tes presets, racks, grooves et modèles. Packs : contenus additionnels.'],
    ],
    guideQ: [
      ['Comment configurer votre poste de travail pour un enregistrement audio avec un microphone via l’interface audio ?',
        'Micro → câble XLR → entrée micro de l’interface (alimentation fantôme 48 V si micro statique), interface en USB. Préférences › Audio : Driver Type, Audio Input/Output Device = l’interface, Input Config : activer l’entrée utilisée. Créer une piste audio (Ctrl/Cmd + T), Audio From : Ext. In › 1 (mono), Monitor Auto, armer. Régler le gain sur l’interface (crêtes vers −12 dB).'],
      ['Où et comment gérer les paramètres audio de la carte son ?',
        'Préférences (Ctrl/Cmd + ,) › Audio : type de pilote (CoreAudio sur Mac, ASIO sur Windows), périphériques d’entrée et de sortie, Input/Output Config pour activer les canaux, Sample Rate, Buffer Size (latence), Driver Error Compensation. Sous Windows en ASIO, la taille du buffer se règle via Hardware Setup.'],
      ['Savez-vous gérer les paramètres de pistes ? Si oui, lesquels ?',
        'Nom (Ctrl/Cmd + R) et couleur, entrée (Audio/MIDI From et canal), sortie (Audio/MIDI To), Monitor (In / Auto / Off), armement, activateur (mute), Solo, volume, panoramique, Sends vers les pistes de retour.'],
      ['Maîtrisez-vous le routing entre les pistes ?',
        'Oui : dans Audio From, on choisit une autre piste comme source (Pre FX, Post FX ou Post Mixer) pour l’enregistrer ou la traiter ; Audio To envoie une piste vers une autre (bus, groupe) ; Resampling enregistre la sortie Master ; les Sends envoient une part du signal vers les pistes de retour.'],
      ['Comment gérer l’armement des pistes ?',
        'Le bouton d’armement (rond) de chaque piste l’active pour l’enregistrement. Avec l’option Exclusive Arm (Préférences › Record/Warp/Launch), armer une piste désarme les autres : Ctrl/Cmd + clic pour en armer plusieurs.'],
      ['Comment utiliser le monitoring d’enregistrement ?',
        'Le sélecteur Monitor de la piste : Auto (on entend l’entrée quand la piste est armée) pour la plupart des prises ; In pour toujours l’entendre (ex. traiter une entrée en direct) ; Off si l’interface fait l’écoute directe, pour éviter d’entendre le son en double et en retard.'],
    ],
  },
  {
    id: '2.1', field: 2, emoji: '〰️', color: '#ee7444', qcm: 8, wT: 13, wP: 10,
    short: 'Éditer l’audio',
    title: 'Éditer un signal audionumérique',
    goal: 'En appliquant des modifications de quantification, découpe et transformation au travers des effets internes, dans l’objectif de modifier les échantillons sonores dans le respect du cahier des charges du projet.',
    tasks: [
      'Manipuler des clips audio en arrangement.',
      'Éditer et quantifier l’audio dans un clip.',
      'Rogner un clip audio.',
      'Transformer un signal à l’aide d’effets audio.',
    ],
    prac: [
      'Déplacer, renommer et dupliquer les clips en vue Arrangement.',
      'Modifier le timing de clips en utilisant l’outil Warp intégré.',
      'Appliquer un traitement d’effet audio sur les clips selon les consignes et restrictions de l’exercice.',
    ],
    notions: [
      ['Warp', 'Étire ou compresse l’audio dans le temps pour le caler sur le tempo du set. Modes : Beats, Tones, Texture, Re-Pitch, Complex, Complex Pro.'],
      ['Warp Markers', 'Ancres qui fixent un point de l’audio sur un temps de la grille. Double-clic dans la forme d’onde pour en créer un, puis glisser.'],
      ['Seg. BPM', 'Tempo d’origine (estimé) de l’audio entre deux Warp Markers.'],
      ['Points de début / fin', 'Marqueurs Start et End du clip : la partie du sample qui est lue. Édition non destructive.'],
      ['Départ et longueur de boucle', 'Loop Position et Length : la zone qui boucle quand Loop est activé (Ctrl/Cmd + L sur une sélection).'],
      ['Insert d’effet', 'Effet placé dans la chaîne de la piste : il traite 100 % du signal, de gauche à droite.'],
      ['Racks', 'Ctrl/Cmd + G regroupe des devices en Rack : chaînes parallèles et Macros qui pilotent plusieurs paramètres.'],
      ['Crop', 'Clic droit › Crop Sample (Ctrl/Cmd + Maj + J) : nouveau fichier qui ne garde que la partie utilisée, rangé dans Samples › Processed.'],
    ],
    guideQ: [
      ['Comment modifier/dupliquer/renommer les clips ?',
        'Sélectionner le clip : Ctrl/Cmd + R pour renommer, Ctrl/Cmd + D pour dupliquer (la copie se place juste après), Ctrl/Cmd + C / X / V pour copier, couper, coller, Ctrl/Cmd + E pour scinder, Ctrl/Cmd + J pour consolider. On le déplace en le glissant ; on le raccourcit en tirant ses bords. Double-clic : vue Clip pour le gain, la transposition, le Warp, la boucle.'],
      ['Comment fonctionne le warping audio ?',
        'Avec Warp activé, Live lit l’audio au tempo du set sans changer sa hauteur (sauf Re-Pitch). Il détecte les transitoires et le tempo d’origine (Seg. BPM). On corrige le calage en créant des Warp Markers (double-clic) et en les glissant sur la grille, ou on quantifie l’audio (Ctrl/Cmd + U). Le mode se choisit selon la matière : Beats (batterie), Tones (voix, basse), Texture (nappes), Re-Pitch (effet vinyle), Complex / Complex Pro (morceaux entiers).'],
      ['Quels effets audio appliquer pour quel objectif de traitement audio ?',
        'Fréquences : EQ Eight (couper, booster), Auto Filter (filtrer, balayer). Dynamique : Compressor, Glue Compressor, Limiter, Gate. Espace : Reverb, Hybrid Reverb, Delay, Echo. Couleur : Saturator, Overdrive, Redux. Modulation : Chorus-Ensemble, Phaser-Flanger, Auto Pan. Outils : Utility (gain, mono, largeur), Tuner, Spectrum.'],
      ['Pourquoi utiliser un compresseur ?',
        'Pour réduire l’écart entre les passages forts et faibles : au-dessus du seuil (Threshold), le niveau est réduit selon le ratio. Le son devient plus régulier et plus présent ; on compense avec le Makeup. Il sert aussi à mettre en avant l’attaque (Attack lente) ou à faire pomper un son avec le sidechain.'],
      ['Dans quel cas utiliser une piste auxiliaire ?',
        'Quand plusieurs pistes doivent partager le même effet (une réverbe commune, un delay) : l’effet est placé sur une piste de retour, à 100 % Wet, et chaque piste y envoie la dose voulue avec son Send. Un seul effet pour tout le monde : espace cohérent et CPU économisé. Elle sert aussi au traitement parallèle.'],
      ['Comment construire un rack d’effets ?',
        'Placer les effets sur la piste, les sélectionner (Maj + clic) puis Ctrl/Cmd + G : ils forment un Audio Effect Rack. Afficher la liste des chaînes pour créer des chaînes parallèles, et assigner les paramètres importants aux Macros (clic droit › Map to Macro). On peut le sauvegarder dans la User Library.'],
    ],
  },
  {
    id: '2.2', field: 2, emoji: '🎼', color: '#d98a00', qcm: 8, wT: 13, wP: 14,
    short: 'Programmer le MIDI',
    title: 'Programmer et éditer des séquences MIDI',
    goal: 'Afin de modifier des captures et enrichir une composition, dans l’objectif d’obtenir un rendu de qualité accrue par rapport à la séquence d’origine.',
    tasks: [
      'Programmer un motif MIDI.',
      'Quantifier des notes MIDI.',
      'Programmer des messages de vélocité.',
      'Appliquer un modèle de Groove.',
      'Enrichir la composition avec les effets MIDI internes.',
    ],
    prac: [
      'Créer un motif rythmique à l’aide d’un contrôleur et à la souris via l’outil Dessin.',
      'Quantifier les notes d’un clip et recaler les notes selon les consignes.',
      'Régler et corriger les vélocités pour modifier les accents du motif rythmique.',
      'Appliquer un modèle de Groove défini et ajuster ses paramètres.',
      'Créer un motif mélodique monophonique par capture et y appliquer un effet MIDI selon l’objectif défini.',
    ],
    notions: [
      ['Fenêtre Clip / Fenêtre Piste', 'Vue Clip : notes, boucle, enveloppes. Vue Piste (Device) : la chaîne d’effets MIDI, d’instrument et d’effets audio. Maj + Tab alterne entre les deux.'],
      ['Outil crayon', 'Touche B : cliquer dessine des notes (ou de l’automation). Sans crayon : double-clic pour créer ou effacer une note.'],
      ['Résolution de grille', 'Ctrl/Cmd + 1 plus fine, Ctrl/Cmd + 2 plus large, Ctrl/Cmd + 3 triolets, Ctrl/Cmd + 4 aimantation on/off.'],
      ['Réglages de quantification', 'Ctrl/Cmd + Maj + U : valeur de grille, début et/ou fin des notes, Amount (force en %). Ctrl/Cmd + U applique.'],
      ['Vélocité', 'Force de frappe de 1 à 127, réglée dans le couloir de vélocité sous les notes : accents forts, ghost notes faibles.'],
      ['Chance (Live 11)', 'Probabilité qu’une note soit jouée à chaque passage, réglée note par note.'],
      ['Groove', 'Modèle de timing et de vélocité (swing, feeling) : Base, Quantize, Timing, Random, Velocity dans le Groove Pool, puis Commit pour l’écrire.'],
      ['Arpégiateur', 'Effet MIDI qui joue une à une les notes d’un accord tenu (Style, Rate, Gate, Steps…).'],
      ['Effets MIDI', 'Placés avant l’instrument : Arpeggiator, Chord, Note Length, Pitch, Random, Scale, Velocity.'],
    ],
    guideQ: [
      ['Comment dessiner, caler, ou quantifier les notes MIDI d’un clip ?',
        'Dessiner : vue Clip, touche B (crayon) puis cliquer dans la grille (ou double-clic sans crayon) ; régler la grille avec Ctrl/Cmd + 1 / 2. Caler : glisser les notes, aimantées à la grille (Ctrl/Cmd + 4). Quantifier : sélectionner les notes (Ctrl/Cmd + A), Ctrl/Cmd + Maj + U pour choisir la valeur, le début/la fin et l’Amount, puis Ctrl/Cmd + U.'],
      ['Qu’est-ce qu’un groove et comment l’utiliser ?',
        'Un modèle de décalages rythmiques et de vélocités (swing d’une MPC, feeling d’un batteur) appliqué à un clip. On glisse un groove du navigateur (Grooves) sur le clip ou on le choisit dans le menu Groove de la boîte Clip ; dans le Groove Pool on règle Base, Quantize, Timing, Random et Velocity (et le Global Amount). Commit l’écrit définitivement dans le clip.'],
      ['Quels effets MIDI appliquer pour quel objectif de traitement ?',
        'Arpeggiator : arpéger un accord tenu. Chord : fabriquer des accords à partir d’une note. Scale : forcer les notes dans une gamme. Pitch : transposer. Note Length : changer la durée des notes. Velocity : compresser, limiter ou randomiser les vélocités. Random : varier la hauteur au hasard. Ils se placent avant l’instrument.'],
    ],
  },
  {
    id: '2.3', field: 2, emoji: '🔁', color: '#a35ee8', qcm: 8, wT: 13, wP: 12,
    short: 'Clips : enveloppes et boucles',
    title: 'Éditer des clips audio et MIDI',
    goal: 'En paramétrant les enveloppes, les boucles et modes de déclenchement, dans le but de transformer le signal et de modifier le comportement des séquences lors de la lecture.',
    tasks: [
      'Automatiser des paramètres avec les enveloppes de clips.',
      'Boucler une région dans le clip.',
      'Rogner un clip audio.',
      'Recadrer un clip MIDI.',
    ],
    prac: [
      'Créer une automation sur au moins un paramètre d’effet à l’aide des enveloppes de clip.',
      'Appliquer une boucle au sein d’un clip afin de créer un motif sonore cyclique.',
      'Rogner un clip audio.',
      'Sélectionner une zone temporelle et rogner le clip sur une durée définie dans les consignes de l’exercice.',
    ],
    notions: [
      ['Enveloppe de clip', 'Automation propre au clip, dans la boîte Envelopes de la vue Clip : elle suit le clip et peut boucler indépendamment (Linked désactivé).'],
      ['Boîte Envelopes', 'Deux menus : le device (Clip, Mixer, un effet, MIDI Ctrl…) puis le paramètre. Cliquer la ligne ajoute un point, cliquer un point le retire.'],
      ['Boucle', 'Loop activé : le clip répète la zone entre Position et Position + Length. Ctrl/Cmd + L boucle la sélection.'],
      ['Sample box', 'Boîte des clips audio : Warp, Seg. BPM, mode de Warp, Gain, Transpose, Detune, Reverse…'],
      ['Notes box', 'Boîte des clips MIDI : Start/End, boucle, transposition et outils de notes (Dupl. Loop pour doubler la boucle…).'],
      ['Modes de lancement', 'Trigger, Gate, Toggle, Repeat, dans la boîte Launch, avec la quantification de lancement et Legato.'],
      ['Rogner / recadrer', 'Crop : ne garder que la partie utilisée du clip (nouveau fichier pour l’audio, notes hors zone supprimées pour le MIDI).'],
    ],
    guideQ: [
      ['Comment utiliser les enveloppes de clip ?',
        'Ouvrir le clip (double-clic), afficher la boîte Envelopes, choisir le device (un effet de la piste, Mixer, Clip ou MIDI Ctrl) puis le paramètre, et dessiner la courbe : clic sur la ligne pour ajouter des points, crayon (B) pour dessiner. Désactiver Linked donne à l’enveloppe sa propre longueur de boucle (modulations plus longues ou décalées).'],
      ['Qu’est-ce qu’une boucle, comment l’utiliser ?',
        'Une zone du clip qui se répète tant qu’il joue. Dans la vue Clip : activer Loop, régler Position (départ) et Length (longueur), ou sélectionner une zone et faire Ctrl/Cmd + L. On peut glisser la barre de boucle pour la déplacer. En Arrangement, la loop brace fait boucler une zone du morceau.'],
    ],
  },
  {
    id: '2.4', field: 2, emoji: '🧱', color: '#e2457b', qcm: 7, wT: 12, wP: 21,
    short: 'Arranger',
    title: 'Arranger une œuvre musicale',
    goal: 'À la volée et/ou après enregistrement, grâce aux fonctions de cartographie et d’automatisation, dans le but d’éditer de façon rapide et ergonomique la structure de la composition originale.',
    tasks: [
      'Capturer un arrangement à la volée à partir de l’écran Session.',
      'Éditer les clips en arrangement (copier, coller, dupliquer, etc.).',
      'Cartographier l’arrangement (repères temporels, etc.).',
      'Éditer les zones temporelles (copier, coller, permuter, etc.).',
      'Appliquer des fondus de volume.',
      'Automatiser des paramètres avec les enveloppes d’automation.',
    ],
    prac: [
      'Capturer un arrangement à la volée à partir des scènes et des clips de l’écran Session.',
      'Réaliser plusieurs opérations de manipulation et d’édition de clips dans la vue Arrangement.',
      'Positionner et renommer des repères temporels sur la séquence en vue Arrangement.',
      'Modifier la structure de l’arrangement avec les commandes d’édition de la zone temporelle.',
      'Appliquer un fondu de volume avec les poignées de fondu entrant ou sortant.',
      'Créer et éditer une automation de piste sur un paramètre de son choix.',
    ],
    notions: [
      ['Enregistrement d’arrangement', 'Bouton d’enregistrement de la barre de contrôle (F9) : tout ce qui est lancé en Session est écrit dans l’Arrangement.'],
      ['Back to Arrangement', 'Bouton qui s’allume quand la Session prend le dessus sur l’Arrangement : un clic rend la lecture à l’Arrangement.'],
      ['Transport global', 'Play / Stop (Espace), position, boucle (loop brace), Punch In/Out, métronome, tempo.'],
      ['Repères (Locators)', 'Bouton Set ou Create › Add Locator, renommer avec Ctrl/Cmd + R, cliquer pour y sauter.'],
      ['Zones temporelles', 'Edit › Duplicate Time, Delete Time, Cut Time, Paste Time, Insert Silence : agissent sur toutes les pistes et décalent la suite du morceau.'],
      ['Automation', 'Touche A pour l’afficher, crayon (B) pour dessiner, Automation Arm pour l’enregistrer en temps réel, Re-Enable Automation pour la rétablir.'],
      ['Fondus', 'Poignées en haut à gauche (fondu entrant) et en haut à droite (fondu sortant) des clips audio, plus une poignée de pente pour la courbe.'],
      ['Raccourcis d’édition', 'Ctrl/Cmd + D dupliquer, + E scinder, + J consolider, + C / X / V, Z zoom sur la sélection, H et W pour optimiser l’affichage.'],
    ],
    guideQ: [
      ['Comment capturer un arrangement à la volée à partir des scènes et des clips de l’écran Session ?',
        'En vue Session, activer l’enregistrement Arrangement (bouton rond de la barre de contrôle ou F9), lancer les scènes et les clips en rythme (la quantification globale les cale sur la mesure), puis Stop. Tab pour passer en Arrangement : la performance y est écrite et se retouche comme des clips normaux.'],
      ['À quoi servent les repères temporels ?',
        'À cartographier le morceau (Intro, Couplet, Refrain, Break…) : on les nomme, on clique dessus pour y sauter pendant le travail ou en direct, ils facilitent la sélection des sections et l’édition de la structure.'],
      ['Comment utiliser les zones temporelles pour structurer un arrangement ?',
        'Sélectionner une zone (par exemple 8 mesures, de repère à repère) puis Edit › Duplicate Time (Ctrl/Cmd + Maj + D) pour répéter une section, Delete Time pour la retirer en recollant la suite, Cut Time / Paste Time pour la déplacer, Insert Silence (Ctrl/Cmd + I) pour ouvrir un espace. Ces commandes agissent sur toutes les pistes.'],
      ['Comment paramétrer les fondus ?',
        'Sur un clip audio en Arrangement : glisser la poignée en haut à gauche pour le fondu entrant, en haut à droite pour le fondu sortant, et la poignée de pente pour la courbe. Deux clips voisins peuvent faire un fondu enchaîné. L’option Create Fades on Clip Edges ajoute de très courts fondus anti-clic.'],
      ['Comment automatiser les enveloppes ?',
        'Touche A (mode automation), choisir le device et le paramètre dans l’en-tête de piste, puis dessiner au crayon (B) ou cliquer pour poser des points. En temps réel : activer Automation Arm, enregistrer et tourner le potard. Si on touche ensuite le paramètre à la main, l’automation est suspendue : Re-Enable Automation la rétablit.'],
    ],
  },
  {
    id: '3.1', field: 3, emoji: '🎚️', color: '#5a78f0', qcm: 7, wT: 12, wP: 11,
    short: 'Mixer',
    title: 'Mixer le projet musical',
    goal: 'En ajustant les paramètres des différentes pistes du mélangeur (volume, égalisation, compression, effets…) dans l’objectif d’une amélioration globale de la cohésion sonore et de gestion de l’espace.',
    tasks: [
      'Réaliser un mix brut avec les curseurs de volume du mélangeur.',
      'Égaliser et compresser les pistes pour améliorer la cohésion sonore.',
      'Définir l’espace sonore avec des effets de réverbération et d’écho.',
      'Partager des effets audio avec les pistes de retour.',
    ],
    prac: [
      'Créer un mix brut sur le projet en utilisant uniquement les curseurs de volume du mélangeur.',
      'Appliquer un effet audio pour modifier le contenu spectral et la dynamique selon les critères définis.',
      'Appliquer les effets audio Reverb et Echo afin de spatialiser le rendu sonore du projet.',
      'Utiliser les pistes de retour pour moduler l’impact des effets audio mis en place dans le projet.',
    ],
    notions: [
      ['EQ Eight', 'Égaliseur 8 bandes : coupe-bas/haut (12 ou 48 dB/oct), shelf, cloche, notch. Fréquence, gain et Q (largeur) par bande.'],
      ['Compressor', 'Threshold (seuil), Ratio, Attack, Release, Knee, Makeup ; sidechain pour réagir à une autre piste.'],
      ['Reverb', 'Espace : Pre-Delay (écart son direct / réverbe), Size, Decay, Diffusion, filtres d’entrée, Dry/Wet.'],
      ['Convolution Reverb', 'Réverbe à réponses impulsionnelles (IR) de lieux réels (Max for Live, Suite). Hybrid Reverb (Live 11) mélange convolution et algorithmique.'],
      ['Delay / Echo', 'Répétitions : temps (synchro ou ms), Feedback (nombre de répétitions), Ping Pong, filtres. Echo ajoute un caractère analogique/bande.'],
      ['Panoramique', 'Place la piste dans l’image stéréo. Live 11 propose aussi le Split Stereo Pan (gauche et droite séparés).'],
      ['Pistes de retour', 'Ctrl/Cmd + Alt + T. Effet à 100 % Wet, dosé par les Sends de chaque piste (Pre ou Post fader).'],
    ],
    guideQ: [
      ['Quelles règles pour gérer le volume des pistes sur un mix brut ?',
        'Partir des faders bas, monter d’abord l’élément principal (kick ou voix) puis construire les autres autour, écouter à volume modéré, garder de la marge sur le Master (crêtes vers −6 dB, jamais dans le rouge), comparer en solo et en mono avec parcimonie, et ne toucher qu’aux faders à ce stade.'],
      ['Quel effet audio pour modifier le contenu spectral et la dynamique d’une piste ?',
        'Le contenu spectral (les fréquences) se modifie avec un égaliseur : EQ Eight (ou Channel EQ, Auto Filter). La dynamique se modifie avec un compresseur : Compressor (ou Glue Compressor, Limiter, Gate). Multiband Dynamics agit sur les deux à la fois, bande par bande.'],
      ['Comment et pourquoi utiliser les pistes de retour ?',
        'Créer une piste de retour (Ctrl/Cmd + Alt + T), y placer l’effet (Reverb, Echo) réglé à 100 % Wet, puis doser avec le Send de chaque piste. Pourquoi : un seul effet partagé donne un espace cohérent, économise le CPU et permet de régler la quantité d’effet piste par piste.'],
    ],
  },
  {
    id: '3.2', field: 3, emoji: '💾', color: '#1f9d55', qcm: 7, wT: 12, wP: 6,
    short: 'Sauver et exporter',
    title: 'Sauver et exporter les projets',
    goal: 'Afin de générer une sauvegarde autonome du projet et un fichier exploitable par un tiers, sous un format standard respectueux de la qualité des échantillons.',
    tasks: [
      'Générer une sauvegarde autonome du projet.',
      'Exporter le projet final vers des fichiers audio AIFF et MP3 de qualité professionnelle.',
    ],
    prac: [
      'Exporter le projet sous la forme d’une sauvegarde autonome exploitable par un tiers (logiciel et/ou collaborateur).',
      'Optimiser les paramètres de sauvegarde pour livrer un fichier respectant le cahier des charges et les standards de qualité professionnelle.',
    ],
    notions: [
      ['Projet Live', 'Dossier qui contient le set (.als), le dossier Samples (Recorded, Processed, Imported) et Backup.'],
      ['Réunir & Sauvegarder', 'File › Collect All and Save : copie dans le projet tous les samples situés ailleurs, pour un projet autonome.'],
      ['Fenêtre Export', 'File › Export Audio/Video (Ctrl/Cmd + Maj + R) : piste rendue, début et longueur, fréquence, format (WAV, AIFF, FLAC), résolution, dither, MP3, normalisation.'],
      ['Formats de fichiers', 'WAV et AIFF : PCM non compressé. FLAC : compressé sans perte. MP3 : compressé avec pertes (320 kb/s dans Live).'],
      ['Dither', 'Bruit très faible ajouté quand on réduit la résolution (24 → 16 bits) : une seule fois, à l’export final.'],
      ['Live Pack', 'Fichier .alp unique qui contient le projet et ses samples, pratique pour l’envoyer.'],
    ],
    guideQ: [
      ['Quels sont les options de sauvegarde de projet ?',
        'Save (Ctrl/Cmd + S), Save Live Set As (Ctrl/Cmd + Maj + S) pour un nouveau nom, Save a Copy pour une copie sans changer le set ouvert, Collect All and Save pour un projet autonome, Live Pack (.alp) pour un fichier unique à envoyer, et le dossier Backup qui garde les versions précédentes.'],
      ['Qu’est-ce qui rend un projet autonome ?',
        'Tous les fichiers qu’il utilise sont dans son dossier de projet : File › Collect All and Save copie les samples situés ailleurs (autres dossiers, autres projets, User Library, Packs selon les options) dans Samples › Imported. On peut alors déplacer ou envoyer le dossier sans fichiers manquants.'],
      ['Quels sont les formats d’export audio et leurs caractéristiques ?',
        'WAV et AIFF : non compressés (PCM), qualité maximale, 16 / 24 / 32 bits ; AIFF est le format d’Apple, WAV celui de Windows, tous deux lus partout. FLAC : compressé sans perte, plus léger. MP3 : compressé avec pertes, très léger, 320 kb/s dans Live, pour l’écoute et la diffusion. Standard CD : 44,1 kHz / 16 bits (avec dither).'],
    ],
  },
];

export const compById = (id) => COMPS.find((c) => c.id === id) || null;

/**
 * Raccourcis à connaître, d'après le guide de préparation (Live 11). « Mod » = Ctrl (Windows) ou Cmd (Mac).
 * capture: false → combinaison gardée par le navigateur ou le système : on répond en la choisissant.
 */
export const KEYS = [
  { keys: 'Mod+,', action: 'Ouvrir les Préférences de Live', cat: 'Interface', capture: false },
  { keys: 'Tab', action: 'Alterner entre la fenêtre Session et la fenêtre Arrangement', cat: 'Interface' },
  { keys: 'Mod+Z', action: 'Annuler', cat: 'Édition' },
  { keys: 'Mod+Shift+Z', action: 'Rétablir', cat: 'Édition' },
  { keys: 'Mod+R', action: 'Renommer', cat: 'Édition', capture: false },
  { keys: 'Mod+A', action: 'Tout sélectionner', cat: 'Édition' },
  { keys: 'Backspace', action: 'Supprimer l’élément sélectionné (clip, piste, scène, note…)', cat: 'Édition', alt: 'Suppr' },
  { keys: 'Mod+C', action: 'Copier', cat: 'Édition' },
  { keys: 'Mod+X', action: 'Couper', cat: 'Édition' },
  { keys: 'Mod+V', action: 'Coller', cat: 'Édition' },
  { keys: 'B', action: 'Activer l’outil Dessin (crayon)', cat: 'Édition' },
  { keys: 'Mod+M', action: 'Mode MIDI Map (assigner le contrôleur)', cat: 'Édition', capture: false },
  { keys: 'Mod+K', action: 'Mode Key Map (assigner le clavier de l’ordinateur)', cat: 'Édition' },
  { keys: 'Mod+D', action: 'Dupliquer l’élément sélectionné (piste, clip, scène, effet, notes…)', cat: 'Édition' },
  { keys: 'Shift+Tab', action: 'Alterner entre la vue Clip et la vue Piste', cat: 'Édition' },
  { keys: 'Mod+G', action: 'Grouper des éléments (effets, pistes)', cat: 'Édition' },
  { keys: '0', action: 'Désactiver un clip ou un effet', cat: 'Édition' },
  { keys: 'Mod+Shift+U', action: 'Ouvrir les réglages de quantification', cat: 'Édition' },
  { keys: 'Mod+U', action: 'Quantifier', cat: 'Édition' },
  { keys: 'Mod+L', action: 'Lire en boucle la sélection', cat: 'Édition', capture: false },
  { keys: 'Mod+T', action: 'Créer une piste audio', cat: 'Pistes', capture: false },
  { keys: 'Mod+Shift+T', action: 'Créer une piste MIDI', cat: 'Pistes', capture: false },
  { keys: 'Mod+Alt+T', action: 'Créer une piste de retour', cat: 'Pistes', capture: false },
  { keys: '+', action: 'Zoom avant', cat: 'Zoom' },
  { keys: '-', action: 'Zoom arrière', cat: 'Zoom' },
  { keys: 'Z', action: 'Zoomer sur la sélection', cat: 'Zoom' },
  { keys: 'X', action: 'Revenir au zoom précédent', cat: 'Zoom' },
  { keys: 'A', action: 'Afficher / masquer l’automation', cat: 'Arrangement' },
  { keys: 'H', action: 'Optimiser la hauteur des pistes', cat: 'Arrangement' },
  { keys: 'W', action: 'Optimiser la largeur du morceau', cat: 'Arrangement' },
  { keys: 'Mod+E', action: 'Scinder un clip (Arrangement) ou supprimer le bouton Stop d’un slot (Session)', cat: 'Arrangement' },
  { keys: 'Mod+I', action: 'Insérer une nouvelle scène (Session)', cat: 'Session', capture: false },
  { keys: 'Mod+Shift+I', action: 'Capturer et insérer une scène avec les clips en cours de lecture', cat: 'Session', capture: false },
  // En plus du guide : les gestes de base de l'examen pratique
  { keys: 'Space', action: 'Lancer / arrêter la lecture', cat: 'Transport', extra: true },
  { keys: 'F9', action: 'Enregistrer dans l’Arrangement', cat: 'Transport', capture: false, extra: true },
  { keys: 'Mod+Shift+M', action: 'Insérer un clip MIDI vide (Arrangement)', cat: 'Arrangement', capture: false, extra: true },
  { keys: 'Mod+J', action: 'Consolider plusieurs clips en un seul', cat: 'Arrangement', capture: false, extra: true },
  { keys: 'Mod+Shift+J', action: 'Rogner (Crop Sample / Crop Clip) le clip sélectionné', cat: 'Arrangement', capture: false, extra: true },
  { keys: 'Mod+1', action: 'Rendre la grille plus fine', cat: 'Édition', capture: false, extra: true },
  { keys: 'Mod+2', action: 'Rendre la grille plus large', cat: 'Édition', capture: false, extra: true },
  { keys: 'Mod+3', action: 'Passer la grille en triolets', cat: 'Édition', capture: false, extra: true },
  { keys: 'Mod+4', action: 'Activer / couper l’aimantation à la grille', cat: 'Édition', capture: false, extra: true },
  { keys: 'Mod+Shift+D', action: 'Dupliquer la zone temporelle (Duplicate Time)', cat: 'Arrangement', capture: false, extra: true },
  { keys: 'Mod+S', action: 'Enregistrer le set', cat: 'Fichier', extra: true },
  { keys: 'Mod+Shift+S', action: 'Enregistrer le set sous un autre nom', cat: 'Fichier', extra: true },
  { keys: 'Mod+Shift+R', action: 'Exporter l’audio (Export Audio/Video)', cat: 'Fichier', capture: false, extra: true },
  { keys: 'Mod+Alt+B', action: 'Afficher / masquer le navigateur', cat: 'Interface', extra: true },
  { keys: 'M', action: 'Activer / couper le clavier MIDI de l’ordinateur', cat: 'Interface', extra: true },
];

/** Gestes à la souris listés par le guide (pas de touche à taper : on les apprend en QCM). */
export const MOUSE = [
  ['Redimensionner toutes les pistes', 'Alt + cliquer-glisser le bord d’une piste'],
  ['Étirer / compresser un clip audio', 'Maj + cliquer-glisser le bord droit supérieur du clip'],
  ['Déplacer la forme d’onde dans le clip', 'Alt + Maj + cliquer-glisser à l’intérieur du clip'],
];

/** Chiffres et formules à savoir par cœur. */
export const NUMBERS = [
  ['Latence d’un buffer', 'taille du buffer ÷ fréquence d’échantillonnage', '256 échantillons à 44,1 kHz ≈ 5,8 ms ; 512 ≈ 11,6 ms ; 128 à 48 kHz ≈ 2,7 ms'],
  ['Fréquence max (Nyquist)', 'fréquence d’échantillonnage ÷ 2', '44,1 kHz → 22,05 kHz ; 48 kHz → 24 kHz'],
  ['Plage dynamique', '≈ 6 dB par bit', '16 bits ≈ 96 dB ; 24 bits ≈ 144 dB'],
  ['Qualité CD', '44,1 kHz / 16 bits / stéréo', 'vidéo : 48 kHz ; enregistrement conseillé : 24 bits'],
  ['Durée d’une noire', '60 000 ÷ BPM (en ms)', '120 BPM → 500 ms ; croche 250 ms ; croche pointée 375 ms'],
  ['Poids d’un WAV / AIFF', 'fréquence × (bits ÷ 8) × canaux × secondes', '1 min stéréo 44,1 kHz / 16 bits ≈ 10,6 Mo'],
  ['Poids d’un MP3 320 kb/s', '320 000 ÷ 8 × secondes', '1 min ≈ 2,4 Mo'],
  ['Compression', 'au-dessus du seuil : dépassement ÷ ratio', '8 dB au-dessus avec 4:1 → 2 dB (6 dB de réduction)'],
  ['Notes MIDI', 'C3 = 60 dans Live', 'premier pad du Drum Rack : C1 = 36 ; vélocité de 1 à 127 ; 16 canaux'],
  ['Niveaux', '0 dBFS = maximum numérique', 'prise de son : crêtes vers −12 / −6 dBFS ; mix brut : Master vers −6 dB'],
];

/** Différences utiles si le poste d'examen est en Live 12. */
export const LIVE12 = [
  ['Préférences', 'Live 12 les appelle Settings (même raccourci Ctrl/Cmd + ,).'],
  ['Piste Master', 'Live 12 l’appelle Main.'],
  ['Navigateur', 'Live 12 ajoute des étiquettes (tags) et des filtres ; les catégories restent.'],
  ['Gammes', 'Live 12 ajoute le mode Scale dans les clips ; en Live 11, on utilise l’effet MIDI Scale.'],
];

/** Conseils pour le jour de l'examen. */
export const DAY_TIPS = [
  ['⏱️', 'QCM : 2 minutes par question', '60 questions en 2 h. Réponds d’abord à ce que tu sais, marque les doutes et reviens-y à la fin : une question laissée vide est une question perdue.'],
  ['🔎', 'Lis la question jusqu’au bout', 'Les pièges sont dans les mots : « piste MIDI » ou « audio », « Session » ou « Arrangement », « clip » ou « piste », « Live 11 ».'],
  ['📋', 'Pratique : lis tout le sujet avant de commencer', '3 exercices en 2 h : coche chaque consigne, respecte les noms, les valeurs et les formats demandés à la lettre.'],
  ['💾', 'Sauve souvent', 'Ctrl/Cmd + S toutes les 10 minutes. À la fin : File › Collect All and Save pour rendre le projet autonome.'],
  ['📤', 'Garde 15 minutes pour l’export', 'Export Audio/Video : bonne piste (Master), bon début et bonne longueur, bon format (AIFF, MP3), bonne fréquence et résolution, dither si 16 bits.'],
  ['🎯', 'Les seuils', 'Chaque compétence doit atteindre 50 % en théorie et 50 % en pratique, et la moyenne générale 75 %. Une compétence faible peut faire échouer malgré une bonne moyenne.'],
];
