const {readFileSync} = require('node:fs');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');

test('home serves reviewed styles in order, with a cache key for each revision', () => {
  const site = path.join(__dirname, '..', 'site');
  const html = readFileSync(path.join(site, 'index.html'), 'utf8');
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
  const manifest = JSON.parse(readFileSync(path.join(site, 'manifest-local.json')));
  assert.deepEqual(links.map(url => url.split('?')[0]), [
    '/assets/edicao/capa-organic.css',
    '/assets/otimiza/rio-608cbd82682b.css',
    '/assets/rio-leitura-1412.css',
    '/assets/equipe.css',
    '/assets/lander-news/module.css'
  ]);
  for (const url of links) {
    const filename = url.slice(1).split('?')[0];
    const hash = createHash('sha256').update(readFileSync(path.join(site, filename))).digest('hex');
    assert.equal(manifest.files[filename], hash);
    assert.ok(url.includes(hash.slice(0, 12)), filename);
  }
});
