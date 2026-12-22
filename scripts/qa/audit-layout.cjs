/* Run from the repository root with the local SQLite QA server on port 3100. */
const { chromium, firefox, webkit } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.LR_QA_LAYOUT_PORT || 3100);
assert.ok(Number.isInteger(port) && port > 0 && port < 65536);
const origin = 'http://127.0.0.1:' + port;
const guide = '/conteudos/descanso-entre-series-hipertrofia/';
const sheet = '/ferramentas/ficha-de-treino-pdf/';
const routes = ['/', '/varejo/', '/atacado/', '/treino/', '/dieta/', '/enciclopedia/', '/contato/', guide, sheet,
  '/conteudos/', '/conteudos/como-ler-ficha-treino/', '/conteudos/diario-de-treino-como-registrar/',
  '/conteudos/rir-o-que-significa/', '/conteudos/planejar-compras-refeicoes-semana/', '/ferramentas/',
  '/perguntas-frequentes/', '/sobre/', '/politica-editorial/', '/equipe/'];
const widths = [320, 375, 390, 430, 768, 1024, 1440, 1920, 2560];

async function run() {
  const output = process.argv[2];
  assert.ok(output, 'Pass an output directory');
  fs.mkdirSync(output, { recursive: true });
  const engine = process.argv[3] || 'chromium';
  const browsers = { chromium, firefox, webkit };
  assert.ok(Object.hasOwn(browsers, engine), 'Choose chromium, firefox or webkit');
  const options = engine === 'chromium' ? { executablePath: process.env.LR_QA_CHROMIUM_EXECUTABLE } : {};
  const browser = await browsers[engine].launch(options);
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const axe = fs.readFileSync('scripts/browser-qa/axe.min.js', 'utf8');
    const rows = [];
    // Verify the actual home link without enabling analytics or following an external URL.
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(origin + '/');
    const entry = page.locator('a.lr-jump[href="' + guide + '"]');
    await entry.evaluate(a=>a.scrollIntoView({block:'center',behavior:'instant'}));
    await entry.click({ timeout: 8000 });
    await page.waitForURL(origin + guide);
    assert.equal(await page.locator('#desafio-90,[data-clock]').count(), 0);
    const manual = await browser.newContext({javaScriptEnabled: false, viewport: {width:320,height:640}});
    try {
      await manual.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
      const offline = await manual.newPage();
      await offline.goto(origin + guide);
      assert.equal(await offline.locator('article.ba-prose h2').first().isVisible(), true);
      assert.equal(await offline.locator('[data-clock]').isVisible(), false);
      assert.equal(await offline.locator('.guia-acoes a[href="' + sheet + '"]').isVisible(), true);
    } finally { await manual.close(); }
    for (const route of routes) {
      for (const width of widths) {
        errors.length = 0;
        await page.setViewportSize({ width, height: 900 });
        const response = await page.goto(origin + route);
        await page.evaluate(() => document.fonts.ready.then(() => true));
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        const row = { engine, version: browser.version(), route, width, http: response.status(), overflow };
        if ([390, 1440].includes(width)) {
          const name = route.replaceAll('/', '') || 'home';
          await page.screenshot({ path: path.join(output, name + '-' + width + '.png') });
          await page.evaluate(axe + '\n;void 0');
          row.violations = await page.evaluate(async () => {
            const results = await window.axe.run({ runOnly: { type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
            return results.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) }));
          });
        }
        if (route === guide) {
          const links = page.locator('.guia-acoes');
          assert.equal(await page.locator('#desafio-90,[data-clock],[data-game]').count(), 0);
          assert.equal(await links.locator('a[href="' + sheet + '"]').count(), 1);
          assert.equal(await links.locator('a[href="/meu-treino/"]').count(), 1);
          assert.equal(await links.locator('a[href="/"]').count(), 1);
          await links.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
          if ([320,390,1440].includes(width))
            await links.screenshot({path:path.join(output, 'guia-' + width + '.png')});
          row.guide = 'article-pdf-diary-home';
          row.overflow = Math.max(row.overflow, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
        }
        row.pageErrors = [...errors];
        rows.push(row);
      }
    }
    fs.writeFileSync(path.join(output, 'matrix.json'), JSON.stringify(rows, null, 2) + '\n');
    const failures = rows.filter(r => r.http !== 200 || r.overflow > 0 || r.pageErrors.length || r.violations?.length);
    assert.equal(failures.length, 0, JSON.stringify(failures));
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
