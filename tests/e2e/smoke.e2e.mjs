// Tous les écrans s'affichent sans erreur, sur PC et mobile, sans débordement horizontal.
export const ROUTES = ['learn', 'bip', 'lesson?id=u1-l1', 'lesson?practice=1', 'lesson?jump=u4', 'home', 'play', 'create', 'labs', 'settings', 'settings?sec=midi', 'tools', 'beat', 'beat?mode=ear&genre=dnb', 'beat?mode=constraint&genre=trap', 'chords', 'chords?mode=recipe&genre=lofi',
  'melody?genre=house&load=1', 'melody?mode=challenge&genre=ukg', 'melody?mode=dictation&genre=trance', 'synth', 'synth?mode=match',
  'ear', 'ear?mode=intervals', 'ear?mode=chords', 'ear?mode=progressions', 'ear?mode=genre', 'ear?mode=sound', 'ear?mode=review',
  'atlas', 'atlas?g=afrohouse', 'atlas?g=hardtrance', 'atlas?g=hardhouse', 'studio', 'studio?mission=m-euclid', 'studio?dice=1', 'notebook', 'profile', 'callresponse',
  'arrange', 'arrange?challenge=contrast', 'program', 'program?project=2', 'hum', 'hum?mode=response', 'basslab',
  'mixdown', 'remix', 'bilan', 'rush', 'rush?level=house', 'rush?level=synthwave', 'pads', 'pads?level=trap', 'pads?level=triplethats', 'friends',
  'skills', 'placement', 'project', 'critique', 'listen?i=zcassé', 'review', 'progress', 'latency', 'club', 'collection',
  'certif', 'certifquiz?m=train', 'certifquiz?m=train&c=2.4', 'certifquiz?m=keys', 'certifquiz?m=click', 'certifquiz?m=mistakes', 'certifquiz?m=proc&p=p-export', 'certifquiz?m=exam&k=mini&new=1',
  'certifprac', 'certifprac?p=p-warp', 'certifprac?m=mock', 'certifmemo', 'certifmemo?c=1.1', 'certifmemo?c=3.2', 'certifmemo?s=keys', 'certifmemo?s=nums', 'certifmemo?s=day', 'certifmemo?s=live12',
  'coach', 'serumtuto', 'serumtuto?id=exemple-donk', 'serumtuto?id=absent', 'serumlex', 'serumlex?tab=gloss', 'serumlex?tab=wt', 'serumlex?g=filter', 'serumtrain', 'serumtrain?tab=quiz', 'serumtrain?tab=defis', 'serumtrain?tab=styles', 'mixmaster', 'mixmaster?tab=guide', 'mixmaster?tab=ear', 'mixmaster?tab=check'];

async function tour(t, device, theme = null) {
  const page = await t.open({ device });
  if (theme) { await page.store(`s.settings.theme = '${theme}'; s.settings.allModules = true;`); t.assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), theme); }
  const problems = [];
  for (const r of ROUTES) {
    await page.go('#/' + r, 300);
    const info = await page.evaluate(() => ({
      text: document.getElementById('view').innerText.trim().length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      junk: (() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const out = []; for (let n; (n = w.nextNode());) if (/^(null|undefined|NaN)$|\[object |NaN ?%|undefined /.test(n.textContent.trim())) out.push(n.textContent.trim().slice(0, 40)); return out; })(),
    }));
    if (info.junk.length) problems.push(`${r} : texte parasite ${JSON.stringify(info.junk)}`);
    if (info.text < 30) problems.push(`${r} : écran vide`);
    if (info.overflow > 2) problems.push(`${r} : débordement horizontal de ${info.overflow}px`);
  }
  t.assert.deepEqual(problems, []);
}

export const tests = {
  'tous les écrans (PC)': (t) => tour(t, 'pc'),
  'tous les écrans (mobile)': (t) => tour(t, 'mobile'),
  'tous les écrans (mobile, thème clair)': (t) => tour(t, 'mobile', 'light'),
};
