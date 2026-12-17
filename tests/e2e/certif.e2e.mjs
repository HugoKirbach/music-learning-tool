// Certif Ableton Live : hub, examen blanc (pause, reprise, note), séries d'entraînement, procédures, épreuve pratique blanche, fiches.

const examState = (page) => page.evaluate(() => {
  const x = window.__bfCertif?.exam?.();
  return x ? { items: x.items.map((it) => ({ a: it.a, n: it.choices.length, c: it.c })), pos: x.run.pos, ans: [...x.run.ans] } : null;
});
const item = (page) => page.evaluate(() => window.__bfCertif?.item() || null);
const footBtn = (page) => page.locator('.lf-btn:visible');
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/** Répond à un exercice de série (juste, ou faux si demandé), puis « Vérifier ». */
async function answer(page, it, wrong = false) {
  switch (it.t) {
    case 'mcq': case 'shortcut':
      await page.locator('.ex-choices .choice3d').nth(wrong ? (it.a + 1) % it.choices.length : it.a).click();
      break;
    case 'live': {
      const target = [].concat(it.target)[0];
      await page.locator(wrong ? `.lm [data-zone]:not([data-zone="${target}"]):visible` : `.lm [data-zone="${target}"]:visible`).first().click();
      break;
    }
    case 'order': {
      const seq = wrong ? [...it.items].reverse() : it.items;
      for (const w of seq) await page.locator('.ex-bank .chip3d').nth(it.words.indexOf(w)).click();
      break;
    }
    default: throw new Error(`type inattendu : ${it.t}`);
  }
  await footBtn(page).click();
  await page.waitForSelector('.lesson-foot.good, .lesson-foot.bad', { timeout: 3000 });
}

/** Joue une série jusqu'à l'écran de fin ; `wrongFirst` rate la première question (elle doit revenir). */
async function playSeries(page, t, { wrongFirst = false } = {}) {
  let wronged = false, graded = 0, types = new Set();
  for (let k = 0; k < 60; k++) {
    if (await page.locator('.lesson-end').count()) return { graded, types };
    const it = await item(page);
    if (!it) { await footBtn(page).click(); await page.waitForTimeout(100); continue; }
    const wrong = wrongFirst && !wronged;
    if (wrong) wronged = true;
    await answer(page, it, wrong);
    graded++;
    types.add(it.t);
    t.assert.equal(await page.locator('.lesson-foot.good').count(), wrong ? 0 : 1, `réponse ${wrong ? 'fausse' : 'juste'} attendue : ${it.q}`);
    await page.waitForTimeout(60);
  }
  throw new Error('série sans fin');
}

export const tests = {
  'certif : hub, onglet, date d’examen et fiches (mobile)': async (t) => {
    const page = await t.open({ device: 'mobile', route: '#/certif' });
    t.assert.equal(await page.locator('.nav-item.active .nav-label').innerText(), 'Extras', 'la Certif est rangée dans Extras');
    t.assert.equal(await page.locator('.cf-comp').count(), 8, '8 compétences du référentiel');
    t.assert.match(await page.locator('.cf-hero').innerText(), /Fixer la date/);
    // Date de l'examen dans 12 jours
    const d = new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10);
    await page.locator('.cf-date').click();
    await page.fill('.modal-card input[type="date"]', d);
    await page.locator('.modal-card button', { hasText: 'Enregistrer' }).click();
    await page.waitForTimeout(250);
    t.assert.equal((await page.state()).certif.date, d);
    t.assert.match(await page.locator('.cf-date').innerText(), /J-1[12]/);
    // Fiche d'une compétence, puis les raccourcis en version Mac
    await page.locator('.cf-comp').first().locator('.cf-sheet').click();
    await page.waitForTimeout(350);
    t.assert.equal(await page.evaluate(() => location.hash), '#/certifmemo?c=1.1');
    t.assert.ok((await page.locator('.cf-notions, .cf-qa').count()) > 0, 'notions et questions du guide');
    t.assert.ok((await page.locator('.cf-fiche').boundingBox()).width > 340, 'la fiche prend toute la largeur');
    await page.go('#/certifmemo?s=keys');
    const before = await page.locator('.cf-page').innerText();
    await page.locator('.seg button', { hasText: 'Mac' }).click();
    t.assert.notEqual(await page.locator('.cf-page').innerText(), before, 'les touches passent en version Mac');
    t.assert.match(await page.locator('.cf-page').innerText(), /⌘/);
    t.assert.ok(await overflow(page) <= 2, 'pas de débordement horizontal');
  },

  'certif : mini-examen avec pause, reprise et note par compétence (PC)': async (t) => {
    const page = await t.open({ route: '#/certif' });
    const xp0 = (await page.state()).xp;
    await page.locator('.cf-tile', { hasText: 'Mini-examen' }).click();
    await page.waitForTimeout(400);
    t.assert.equal(await page.evaluate(() => document.body.dataset.route), 'certifquiz');
    t.assert.equal(await page.locator('.nav').isVisible(), false, 'la barre de navigation se cache pendant l’examen');
    let ex = await examState(page);
    t.assert.equal(ex.items.length, 20, '20 questions');
    t.assert.ok(ex.items.every((x) => x.n === 4), 'quatre réponses par question');
    const counts = {};
    for (const x of ex.items) counts[x.c] = (counts[x.c] || 0) + 1;
    t.assert.deepEqual(counts, { '1.1': 3, '1.2': 2, '2.1': 3, '2.2': 3, '2.3': 3, '2.4': 2, '3.1': 2, '3.2': 2 });
    t.assert.match(await page.locator('.cf-timer').innerText(), /⏱ (40:00|39:5\d)/);
    // 5 réponses justes, la 3e marquée, puis pause
    for (let i = 0; i < 5; i++) {
      await page.locator('.ex-choices .choice3d').nth(ex.items[i].a).click();
      if (i === 2) await page.locator('.cf-flag').click();
      await footBtn(page).click();
      await page.waitForTimeout(60);
    }
    await page.locator('.lesson-x').click();
    await page.locator('.modal-card button', { hasText: 'Pause' }).click();
    await page.waitForTimeout(400);
    t.assert.equal(await page.evaluate(() => location.hash), '#/certif');
    const resume = page.locator('.cf-hero a.btn3d.primary');
    t.assert.match(await resume.innerText(), /Reprendre le mini-examen \(5\/20\)/);
    await resume.click();
    await page.waitForTimeout(400);
    ex = await examState(page);
    t.assert.equal(ex.pos, 5, 'reprise à la 6e question');
    t.assert.equal(ex.ans.filter((a) => a >= 0).length, 5);
    // La grille montre la question marquée ; on y retourne puis on revient
    await page.locator('.cf-gridbtn').click();
    t.assert.equal(await page.locator('.cf-navgrid button.done').count(), 5);
    t.assert.equal(await page.locator('.cf-navgrid button.flag').count(), 1);
    await page.locator('.cf-navgrid button', { hasText: /^3$/ }).click();
    t.assert.match(await page.locator('.lsn-title').innerText(), /question 3 sur 20/i);
    t.assert.equal(await page.locator('.ex-choices .choice3d.sel').count(), 1, 'la réponse donnée est gardée');
    await page.waitForSelector('#modal-root .modal-back', { state: 'detached' });
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    t.assert.match(await page.locator('.lsn-title').innerText(), /question 6 sur 20/i);
    // La suite : deux fautes volontaires (questions 6 et 7), la dernière laissée vide
    for (let i = 5; i < 20; i++) {
      if (i < 19) {
        const x = ex.items[i];
        await page.locator('.ex-choices .choice3d').nth(i < 7 ? (x.a + 1) % 4 : x.a).click();
      }
      await footBtn(page).click();
      await page.waitForTimeout(60);
    }
    t.assert.match(await page.locator('.modal-card').innerText(), /1 question sans réponse/);
    await page.locator('.modal-card button', { hasText: 'Terminer quand même' }).click();
    await page.waitForSelector('.cf-result');
    t.assert.match(await page.locator('.cf-result .le-tile.acc').innerText(), /85 %/);
    t.assert.match(await page.locator('.cf-result .le-tile.xp').innerText(), /17\/20/);
    t.assert.equal(await page.locator('.cf-crow').count(), 8, 'une ligne par compétence');
    await page.locator('.cf-result button', { hasText: 'Revoir mes 3 erreurs' }).click();
    t.assert.equal(await page.locator('.cf-rv').count(), 3);
    t.assert.equal(await page.locator('.cf-rv', { hasText: 'Sans réponse' }).count(), 1);
    const s = await page.state();
    t.assert.equal(s.certif.ex.length, 1);
    t.assert.equal(s.certif.ex[0].pct, 85);
    t.assert.equal(Object.keys(s.certif.q).length, 20, 'les 20 réponses comptent dans les statistiques');
    t.assert.ok(s.xp > xp0, 'XP gagnée');
    t.assert.ok((s.log || []).some((e) => e.key === 'certif:exam'));
    t.assert.equal(await page.evaluate(() => localStorage.getItem('beatforge.certif.run')), null, 'examen en cours effacé');
    // Les erreurs reviennent dans « Mes erreurs »
    await page.locator('.cf-result a', { hasText: 'Continuer' }).click();
    await page.waitForTimeout(400);
    t.assert.doesNotMatch(await page.locator('.cf-hero').innerText(), /Reprendre/);
    t.assert.match(await page.locator('.cf-hist').innerText(), /Mini-examen.*85 %/s);
    await page.locator('.cf-tile', { hasText: 'Mes erreurs' }).click();
    await page.waitForTimeout(400);
    const r = await playSeries(page, t);
    t.assert.equal(r.graded, 3, 'les 3 erreurs de l’examen');
    t.assert.match(await page.locator('.lesson-end h1').innerText(), /Sans faute/);
    await page.go('#/certifquiz?m=mistakes');
    t.assert.match(await page.locator('.lesson-end h1').innerText(), /Aucune erreur à revoir/);
  },

  'certif : séries par compétence, raccourcis, zones de Live et ordre des étapes (mobile)': async (t) => {
    const page = await t.open({ device: 'mobile', route: '#/certif' });
    // Série d'une compétence : la question ratée revient en fin de série
    await page.locator('.cf-comp-main').nth(5).click(); // 2.4
    await page.waitForTimeout(400);
    t.assert.match(await page.locator('.lsn-title').innerText(), /2\.4/);
    let sawRetry = false;
    const watch = setInterval(async () => { try { if (await page.locator('.ex.retry').count()) sawRetry = true; } catch (e) { /* page fermée */ } }, 100);
    const r1 = await playSeries(page, t, { wrongFirst: true });
    clearInterval(watch);
    t.assert.equal(r1.graded, 11, '10 questions + celle qui revient');
    t.assert.ok(sawRetry, 'la question ratée est revenue');
    t.assert.match(await page.locator('.lesson-end').innerText(), /90 %/);
    const s1 = await page.state();
    t.assert.equal(Object.keys(s1.certif.q).length, 10);
    t.assert.ok(Object.keys(s1.certif.q).every((id) => !/^\d\.\d:/.test(id) || id.startsWith('2.4:')), 'que des questions de la 2.4');
    t.assert.ok(Object.keys(s1.certif.q).filter((id) => id.startsWith('2.4:')).length >= 7);
    t.assert.ok((s1.log || []).some((e) => e.key === 'certif:train'));
    // Retour au hub : la compétence 2.4 a progressé
    await page.locator('.lesson-end a', { hasText: 'Continuer' }).click();
    await page.waitForTimeout(400);
    t.assert.notEqual(await page.locator('.cf-comp').nth(5).locator('.cf-bar i').first().getAttribute('style'), 'width: 0%;');
    // Raccourcis (pas de clavier physique sur téléphone : on choisit la combinaison)
    await page.go('#/certifquiz?m=keys');
    t.assert.match(await page.locator('.ex-heard').innerText(), /Choisis la bonne combinaison/);
    const r2 = await playSeries(page, t);
    t.assert.equal(r2.graded, 12);
    t.assert.deepEqual([...r2.types], ['shortcut']);
    // Où cliquer : maquette de Live 11 (Master, pas de Scale)
    await page.go('#/certifquiz?m=click');
    t.assert.match(await page.locator('.lm').first().innerText(), /Ableton Live 11/, 'maquette de Live 11');
    const r3 = await playSeries(page, t);
    t.assert.deepEqual([...r3.types], ['live']);
    // Procédure : remettre les étapes dans l'ordre (faux puis juste)
    await page.go('#/certifquiz?m=proc&p=p-export');
    const r4 = await playSeries(page, t, { wrongFirst: true });
    t.assert.ok(r4.types.has('order'), 'exercice d’ordre des étapes');
    t.assert.ok(await overflow(page) <= 2, 'pas de débordement horizontal');
  },

  'certif : procédure auto-évaluée et épreuve pratique blanche (mobile)': async (t) => {
    const page = await t.open({ device: 'mobile', route: '#/certifprac' });
    t.assert.ok((await page.locator('.cf-prow').count()) >= 30, 'toutes les procédures');
    await page.locator('.cf-prow').first().click();
    await page.waitForTimeout(350);
    t.assert.ok((await page.locator('.cf-steps li').count()) >= 3, 'étapes détaillées');
    const pid = new URLSearchParams(await page.evaluate(() => location.hash.split('?')[1])).get('p');
    await page.locator('.cf-seg button', { hasText: 'Je maîtrise' }).click();
    t.assert.equal((await page.state()).certif.pm[pid][0], 2);
    // Épreuve blanche : 3 sujets, chrono, pause, correction
    await page.go('#/certifprac?m=mock');
    await page.locator('button', { hasText: 'Tirer mes 3 sujets' }).click();
    await page.waitForTimeout(300);
    t.assert.equal(await page.locator('.cf-scen').count(), 3);
    t.assert.doesNotMatch(await page.locator('.cf-mock').innerText(), /\[object |undefined|NaN/);
    t.assert.match(await page.locator('.cf-timer').innerText(), /⏱ 0:00:0\d/);
    await page.locator('.cf-task input[type="checkbox"]').first().check();
    await page.locator('.cf-how summary').first().click();
    t.assert.ok(await page.locator('.cf-how[open] ol li').first().isVisible(), '« Comment faire ? » s’ouvre');
    // Quitter puis revenir : l'épreuve reprend
    await page.go('#/certif');
    await page.go('#/certifprac?m=mock');
    t.assert.equal(await page.locator('.cf-scen').count(), 3, 'épreuve reprise');
    t.assert.ok(await page.locator('.cf-task input[type="checkbox"]').first().isChecked(), 'tâche cochée gardée');
    await page.locator('button', { hasText: 'J’ai terminé' }).click();
    await page.waitForTimeout(250);
    const segs = page.locator('.cf-seg');
    const n = await segs.count();
    t.assert.ok(n >= 6, 'une note par tâche');
    for (let i = 0; i < n; i++) await segs.nth(i).locator('button', { hasText: i === 0 ? 'Partiel' : 'Réussi' }).click();
    await page.locator('button', { hasText: 'Voir ma note' }).click();
    await page.waitForSelector('.cf-result');
    const pct = Number((await page.locator('.cf-result h1').innerText()).replace(/\D/g, ''));
    t.assert.ok(pct >= 90 && pct < 100, `note ${pct} %`);
    const s = await page.state();
    t.assert.equal(s.certif.px.length, 1);
    t.assert.equal(s.certif.px[0].pct, pct);
    t.assert.ok((s.log || []).some((e) => e.key === 'certif:mock'));
    t.assert.equal(await page.evaluate(() => localStorage.getItem('beatforge.certif.mock')), null);
    await page.go('#/certif');
    t.assert.doesNotMatch(await page.locator('.cf-hero').innerText(), /Pratique\s*0 %/, 'la pratique compte dans la préparation');
  },
};
