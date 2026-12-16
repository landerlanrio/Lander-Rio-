'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const read = file => readFileSync(join(__dirname, '..', 'site', file), 'utf8');
const path = '/conteudos/descanso-entre-series-hipertrofia/';
const canonical = 'https://landerrio.com.br' + path;
const anchor = '#desafio-90';

function challenge(navigator = {}, measurement = null) {
  let now = 0;
  const nodes = {};
  const panel = {
    querySelector: selector => nodes[selector] ??= {
      addEventListener(event, handler) { this[event] = handler; },
      focus() {}, select() {}
    }
  };
  const document = {
    getElementById: id => id === 'desafio-90' ? panel : null,
    querySelector: () => ({ href: canonical })
  };
  const events = [];
  const window = { LanderMeasurement: measurement || { push: event => events.push(event) } };
  vm.runInNewContext(read('assets/desafio-90.js'), { document, window, navigator, Date: { now: () => now } });
  const button = nodes['[data-clock]'];
  const share = nodes['[data-share]'];
  function attempt(ms) {
    button.click();
    assert.equal(share.hidden, true);
    now += ms;
    button.click();
    return nodes['[data-result]'].textContent;
  }
  return { attempt, share, events, copy: nodes['[data-copy]'] };
}

test('home and short link resolve to the public guide and static fallback', () => {
  const guide = read(path.slice(1) + 'index.html');
  assert.ok(read('index.html').includes('href="' + path + anchor + '"'));
  assert.ok(read('_redirects').split(/\r?\n/).includes('/90/ ' + path + anchor + ' 302'));
  assert.equal(guide.split('id="desafio-90"').length, 2);
  assert.ok(guide.includes('href="' + canonical + '"'));
  assert.ok(guide.includes('<p data-manual>'));
  assert.ok(guide.includes('href="/ferramentas/ficha-de-treino-pdf/"'));
  assert.ok(guide.includes('href="/meu-treino/"'));
});

test('early, on target, late, expired and retry', () => {
  const c = challenge();
  assert.match(c.attempt(87600), /2,4 s antes/);
  assert.match(c.attempt(90000), /Na mosca/);
  assert.match(c.attempt(92000), /2,0 s depois/);
  assert.match(c.attempt(610000), /expirou/);
  assert.equal(c.share.hidden, true);
  assert.match(c.attempt(90000), /90,0 s/);
  assert.deepEqual(c.events, []);
});

test('native share only on request, using the clean URL', async () => {
  let sent;
  const c = challenge({ share: async payload => { sent = payload; } });
  c.attempt(74000);
  assert.equal(sent, undefined);
  await c.share.click();
  assert.equal(sent.url, canonical + anchor);
  assert.match(sent.text, /74,0 s/);
  assert.deepEqual(c.events, ['guide_share']);
});

test('cancelling share reports nothing, denied clipboard offers manual copy', async () => {
  const c = challenge({ share: async () => { throw { name: 'AbortError' }; } });
  c.attempt(77000);
  await c.share.click();
  assert.equal(c.copy.hidden, true);
  assert.deepEqual(c.events, []);
  const manual = challenge();
  manual.attempt(72000);
  await manual.share.click();
  assert.equal(manual.copy.hidden, false);
  assert.ok(manual.copy.value.endsWith(canonical + anchor));
  assert.deepEqual(manual.events, []);
});

test('challenge emits only the fixed button actions after opt-in',()=>{
  const calls=[];
  const c=challenge({}, {isEnabled:()=>true,push:(name, props)=>calls.push([name,{...props}])});
  c.attempt(71900);
  assert.deepEqual(calls,[
    ['cta_interaction',{placement:'content',action:'start-rest-challenge'}],
    ['cta_interaction',{placement:'content',action:'finish-rest-challenge'}]
  ]);
  calls.length=0;
  c.attempt(650000);
  assert.equal(calls.length,1);
  assert.equal(calls[0][1].action,'start-rest-challenge');
});

test('a blocked measurement bridge cannot prevent timing or trigger a second share',async()=>{
  let count=0;
  const c=challenge({share:async()=>{count++}},{isEnabled:()=>true,push(){throw Error('blocked')}});
  assert.match(c.attempt(91400),/1,4 s depois/);
  await Promise.all([c.share.click(),c.share.click()]);
  assert.equal(count,1);
  assert.equal(c.copy.hidden,true);
  assert.equal(c.share.disabled,false);
});

test('sheet is available directly in the home tools and the challenge is searchable',()=>{
  const home=read('index.html');
  const tools=home.split('id="ferramentas"')[1].split('</section>')[0];
  assert.match(tools,/data-cta="open-training-sheet"[^>]*href="\/ferramentas\/ficha-de-treino-pdf\/"/);
  assert.ok(home.includes('data-search="90 segundos'));
  assert.match(read(path.slice(1)+'index.html'), /class="ba-article-nav"><a href="#desafio-90">/);
});
