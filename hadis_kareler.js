// hadis_hikaye.py kullanır: node hadis_kareler.js sayfa.html klasör kareSayısı fps [işçi]
// Yazı katmanını saydam PNG kareler olarak çizer (playwright gerekir).
const { chromium } = require('playwright');
const [, , sayfa, klasor, kare, fps, isci = '4'] = process.argv;
(async () => {
  const b = await chromium.launch();
  await Promise.all([...Array(+isci).keys()].map(async (i) => {
    const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
    await p.goto('file://' + sayfa);
    await p.evaluate(() => document.fonts.ready);
    if (i === 0 && await p.evaluate(() => tasan())) throw new Error('Yazı güvenli alana sığmıyor');
    for (let n = i; n < +kare; n += +isci) {
      await p.evaluate((t) => git(t), n / +fps);
      await p.screenshot({ path: `${klasor}/${String(n).padStart(5, '0')}.png`, omitBackground: true });
    }
  }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
