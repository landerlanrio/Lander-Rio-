/* Start scripts/browser_qa_server.py on port 3000. No external requests. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = 'http://127.0.0.1:3000';
const root = path.resolve(__dirname, '../site');

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
  try {
    const ctx = await browser.newContext({viewport: {width: 375, height: 812}, reducedMotion:'reduce'});
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin && route.request().method() === 'GET' ? route.continue() : route.abort();
    });
    const errors = [];
    const page = await ctx.newPage();
    page.setDefaultTimeout(7000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push([response.status(),response.url()]);
    });
    const files = fs.readdirSync(root,{recursive:true}).filter(name => name.endsWith('.html'));
    for (const filename of files) {
      const route = '/' + filename.replace(/index\.html$/,'');
      const response = await page.goto(origin + route);
      assert.equal(response.status(),200,route);
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('h1').count(),1,route);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,route);
    }
    assert.deepEqual(errors,[]);
    console.log(files.length,'HTML pages rendered at 375px');
    await page.goto(origin);
    await page.locator('[data-choice=denied]').first().click();
    await page.locator('.search-toggle').first().click();
    const cases = {
      'indufar paraguai':'/marcas/indufar/',
      'laboratório indufar':'/marcas/indufar/',
      'oxygen kw pharma é de onde':'/marcas/oxygen-kw-pharma/',
      'cooperpharma':'/marcas/cooper-pharma/',
      'biomecânica do agachamento':'/enciclopedia/cadernos/alavancas-no-agachamento/',
      'ficha de treino pdf':'/ferramentas/ficha-de-treino-pdf/',
      'sono e recuperação muscular':'/enciclopedia/guias/recuperacao/',
      'lista de compras saudável pdf':'/conteudos/planejar-compras-refeicoes-semana/'
    };
    for (const [q,target] of Object.entries(cases)) {
      await page.locator('#site-query').fill(q);
      await page.locator('.search-links a[href="'+target+'"]:visible').first().waitFor();
    }
    for (const name of ['treino','dieta','marcas','atacado','varejo','ferramentas','enciclopedia','contato']) {
      await page.locator('#site-query').fill(name);
      const top = page.locator('.search-links a:visible').first();
      assert.equal(await top.getAttribute('href'), '/' + name + '/');
    }
    await page.keyboard.press('Escape');
    await page.locator('[data-foto="1"]').click();
    assert.equal(await page.locator('.origem-cenas').getAttribute('data-view'),'1');
    console.log('Search targets and gallery OK');
    await page.goto(origin+'/meu-treino/');
    await page.locator('button[data-page=stats]:visible').first().click();
    await page.locator('#rp-goal').selectOption('5');
    await page.reload();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lr.performance.v1')).goal),5);
    assert.deepEqual(errors,[]);
    console.log('Diary saved the synthetic weekly goal across reload');
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1});
