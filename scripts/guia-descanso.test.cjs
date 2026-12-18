'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const site = join(__dirname, '..', 'site');
const read = file => readFileSync(join(site, file), 'utf8');
const path = '/conteudos/descanso-entre-series-hipertrofia/';
const canonical = 'https://landerrio.com.br' + path;
const guide = read(path.slice(1) + 'index.html');
const home = read('index.html');

test('retired short links redirect once, permanently, to an existing clean URL', () => {
  const rules = read('_redirects').trim().split(/\r?\n/).map(line => line.trim().split(/\s+/));
  for (const alias of ['/90', '/90/']) {
    assert.deepEqual(rules.filter(row => row[0] === alias), [[alias, path, '302']]);
  }
  assert.ok(!rules.some(row => row[0] === path || row[0] === path.slice(0, -1)));
  assert.equal(existsSync(join(site, '90')), false);
  assert.ok(guide.includes('<link rel="canonical" href="' + canonical + '">'));
});

test('public code and rendered pages contain no timer, retired link or tracking actions', () => {
  const retired = /desafio[-_ ](?:(?:dos|de) )?90|lr90-|(?:start|finish)-rest-challenge|Testar os 90 segundos|percepção do tempo|(?:href|src)=["'](?:https?:\/\/landerrio\.com\.br)?\/90\/?["'?#]|\bdata-clock\b/i;
  for (const file of readdirSync(site, { recursive: true })) {
    if (!/\.(?:html|css|js|xml|json)$/.test(file)) continue;
    assert.doesNotMatch(file, retired);
    assert.doesNotMatch(read(file), retired, file);
  }
  assert.doesNotMatch(guide, /data-game|data-manual|data-copy|data-share/);
});

test('home highlights the rest guide and makes it searchable, keeping the worksheet shortcut', () => {
  const tools = home.split('id="ferramentas"')[1].split('</section>')[0];
  assert.match(tools, /data-cta="open-training-sheet"[^>]*href="\/ferramentas\/ficha-de-treino-pdf\/"/);
  assert.ok(home.includes('class="lr-jump" href="' + path + '"'));
  const search = read('assets/flagship-reference-rc6.js');
  assert.ok(search.includes('["' + path + '",'));
  assert.equal(home.split('id="search-dialog"')[1].split('</dialog>')[0].includes('href="' + path + '"'), false);
});

test('guide is crawlable with a single canonical, heading and published article', () => {
  assert.equal(guide.match(/rel="canonical"/g)?.length, 1);
  assert.equal(guide.match(/<h1\b/g)?.length, 1);
  assert.match(guide, /<meta name="robots" content="index,follow">/);
  const graph = JSON.parse(guide.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
  const article = graph.filter(node => node['@type'] === 'Article');
  assert.equal(article.length, 1);
  assert.equal(article[0].url, canonical);
  assert.equal(article[0].datePublished, '2026-11-14');
  assert.ok(guide.includes('datetime="' + article[0].dateModified + '"'));
  assert.ok(article[0].citation.length > 0);
  for (const link of article[0].citation) assert.ok(guide.includes('href="' + link + '"'));
});

test('guide navigation retains research, examples and source links, without obsolete fragment targets', () => {
  const links = [...guide.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
  assert.ok(links.includes('o-que-a-revisao-encontrou'));
  assert.ok(links.includes('como-interpretar-o-registro'));
  assert.ok(links.includes('sources-title'));
  for (const anchor of links) assert.equal(guide.split('id="' + anchor + '"').length, 2, anchor);
});

test('guide offers ordinary resource and return links even without JavaScript', () => {
  const actions = guide.match(/<nav class="guia-acoes"[^>]*>([\s\S]*?)<\/nav>/)[1];
  for (const route of ['/ferramentas/ficha-de-treino-pdf/','/meu-treino/','/']) {
    assert.ok(actions.includes('href="' + route + '"'));
    assert.ok(existsSync(join(site, route, 'index.html')));
  }
  assert.match(actions, /data-cta="open-training-sheet"/);
  assert.match(actions, /data-cta="open-diary"/);
  assert.match(guide, /href="\/privacidade#preferencias" data-privacy-open/);
});

test('sitemap names the original guide once and excludes aliases and fragments', () => {
  const sitemap = read('sitemap.xml');
  assert.equal(sitemap.split('<loc>' + canonical + '</loc>').length, 2);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/landerrio\.com\.br\/90\/?(?:[?#]|<)/);
  assert.ok(!sitemap.includes(canonical + '#'));
});
