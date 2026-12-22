const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const site = path.join(root, 'site');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('the homepage has a direct WhatsApp link and keeps both service paths', () => {
  const home = read('site/index.html');
  const start = home.indexOf('<nav class="lfx-hero-actions ');
  assert.ok(start >= 0);
  const hero = home.slice(start, home.indexOf('</div>', start));
  const links = [...hero.matchAll(/<a ([^>]+)>(.*?)<\/a>/gs)];
  assert.equal(links.length, 3);
  const [, first, label] = links[2];
  const target = new URL(first.match(/href="([^"]+)"/)[1]);
  assert.equal(target.origin, 'https://wa.me');
  assert.equal(target.pathname, '/5521920043538');
  assert.match(target.searchParams.get('text'), /Vim pelo site da LANDERLAN RIO/);
  assert.match(label, /Pedir orçamento pelo WhatsApp/i);
  for (const attr of ['data-wa=""', 'data-placement="hero"', 'data-profile="geral"']) {
    assert.ok(first.includes(attr));
  }
  assert.match(links[0][1], /href="\/atacado\/"/);
  assert.match(links[1][1], /href="\/varejo\/"/);
  assert.match(first, /rel="noopener noreferrer"/);
  assert.match(first, /target="_blank"/);
});

test('each service page leads with its WhatsApp draft and keeps the email form', () => {
  for (const profile of ['atacado', 'varejo']) {
    const page = read('site/' + profile + '/index.html');
    const start = page.indexOf('<div class="r2-actions">');
    assert.ok(start >= 0);
    const actions = page.slice(start, page.indexOf('</div>', start));
    const links = [...actions.matchAll(/<a ([^>]+)>(.*?)<\/a>/gs)];
    assert.equal(links.length, 3);
    const attrs = links[0][1];
    assert.ok(attrs.includes('data-profile="' + profile + '"'));
    assert.match(attrs, /data-placement="hero"/);
    assert.match(attrs, /data-wa=/);
    const target = new URL(attrs.match(/href="([^"]+)"/)[1]);
    assert.equal(target.origin + target.pathname, 'https://wa.me/5521920043538');
    assert.ok(target.searchParams.get('text').includes(profile));
    assert.match(links[0][2], /WhatsApp/);
    assert.match(links[1][1], /href="#solicitacao"/);
    assert.match(links[2][1], /href="#consulta"/);
    assert.match(page, /data-commercial-request/);
  }
});

test('16 brand cards lead to individual informational profiles', () => {
  const home = read('site/index.html');
  const brands = [...home.matchAll(/<a class="marca-item"[^>]+href="(\/marcas\/[^"]+)"/g)].map(m => m[1]);
  assert.equal(brands.length, 16);
  assert.equal(new Set(brands).size, 16);
  for (const slug of ['king-pharma', 'alpha-pharma']) {
    const url = '/marcas/' + slug + '/';
    assert.ok(brands.includes(url), url);
    const profile = read('site' + url + 'index.html');
    assert.match(profile, /data-informational="true"/);
    assert.match(profile, /Catálogo em verificação/);
    assert.doesNotMatch(profile, /data-wa\b|wa\.me|checkout|comprar agora|finalizar compra/i);
  }
  for (const url of brands) {
    assert.ok(fs.existsSync(path.join(site, url, 'index.html')), url);
  }
  assert.match(home, /A presença de uma marca aqui não indica parceria oficial ou disponibilidade/);
});

test('the editorial addition retains its 12 cadernos and navigable indexes', () => {
  const dir = path.join(site, 'enciclopedia/cadernos');
  const dirs = fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory());
  assert.equal(dirs.length, 12);
  for (const d of dirs) assert.ok(fs.existsSync(path.join(dir, d.name, 'index.html')));
  for (const route of ['/enciclopedia/guias/', '/enciclopedia/cadernos/', '/enciclopedia/']) {
    assert.ok(fs.existsSync(path.join(site, route, 'index.html')), route);
  }
});

test('commercial measurement records a click, not a completed conversation', () => {
  const commerce = read('site/assets/commerce-v21.js');
  const measurement = read('site/assets/measurement-v23-2.js');
  const ga4 = read('site/assets/ga4-intent.js');
  assert.match(commerce, /whatsapp_open_click/);
  assert.match(measurement, /'whatsapp_open_click'/);
  assert.match(ga4, /window\.LanderMeasurement\?\.isEnabled\(\)===true/);
  assert.match(ga4, /if\(event==='utility_registration_confirmed'\)event='generate_lead'/);
  assert.doesNotMatch(ga4, /if\(event==='whatsapp_open_click'\)event='generate_lead'/);
});

test('site conversion remains privacy-conscious and separates the commerce preview', () => {
  const home = read('site/index.html');
  assert.match(home, /data-privacy-open/);
  assert.doesNotMatch(home, /lander-rio-commerce-preview\.netlify\.app/);
  assert.doesNotMatch(home, /checkout|comprar agora|finalizar compra/i);
});
