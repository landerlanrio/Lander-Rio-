'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const key = 'lr_measurement_consent_v20';
const sid = 'lr_measurement_session_v20';
const attr = 'lr_attribution_v20';
const message = 'Olá! Exemplo de teste.\nMinha cidade: São Paulo.';
function context(commerce) {
  const listeners = () => {
    const events = new Map();
    return {
      addEventListener(name, fn) { events.set(name, [...events.get(name) || [], fn]); },
      dispatchEvent(event) { for (const fn of events.get(event.type) || []) fn(event); }
    };
  };
  const storage = () => {
    const m = new Map();
    return {getItem: k => m.get(k) ?? null, setItem: (k,v) => m.set(k,v), removeItem: k => m.delete(k)};
  };
  const window = {...listeners(), localStorage: storage(), sessionStorage: storage()};
  window.localStorage.setItem(key, 'granted');
  const link = (href, kind) => ({
    href, dataset: {}, hasAttribute: name => name === kind,
    closest(selector) { return selector === 'a' || selector === '.site-head' ? this : null; }
  });
  const links = [
    link('https://wa.me/000?text=' + encodeURIComponent(message), 'data-wa'),
    link('https://web.whatsapp.com/send?phone=000&text=' + encodeURIComponent(message), 'data-wa-web')
  ];
  const untouched = 'https://wa.me/000?text=Exemplo%0ARef.%20LR-' + 'A'.repeat(32);
  let banner;
  const document = {
    ...listeners(), head: { appendChild() {} },
    body: {dataset:{}, insertAdjacentElement(_, el) { banner = el; }},
    querySelector: sel => sel === '#lr-privacy' ? banner : null,
    querySelectorAll: () => [...links, {href:'invalid'}, {set href(value){assert.fail(value)}, get href(){return untouched}}],
    createElement: () => ({...listeners(), setAttribute() {}, contains() { return false; }, remove() { banner = null; }})
  };
  const requests = [];
  let sequence = 0;
  const browser = vm.createContext({
    window, document, location:{hostname:'landerrio.com.br', pathname:'/contato/', search:'?utm_source=ig&utm_medium=social'},
    crypto: {randomUUID:() => 'abcdef12-000' + (++sequence) + '-4000-b000-000000000000'},
    URL, URLSearchParams, CustomEvent, Event,
    fetch: async (_, options) => requests.push(JSON.parse(options.body).event)
  });
  for (const filename of ['measurement-v23-2.js','ga4-config.js','ga4-intent.js',commerce]) {
    vm.runInContext(readFileSync(path.join(__dirname,'../site/assets/',filename),'utf8'),browser,{filename});
  }
  const click = () => links.forEach(target => document.dispatchEvent({type:'click',target}));
  const choose = choice => {
    window.LanderMeasurement.showPreferences();
    banner.dispatchEvent({type:'click',target:{closest:()=>({dataset:{choice}})}});
  };
  return {window, links, requests, click, choose};
}

for (const commerce of ['commerce-v21.js','commerce-v23-1.js']) {
  for (const method of ['local','storage','pageshow']) {
    test(commerce + ' removes session references on revocation before another click (' + method + ')', () => {
      const {window, links, requests, click, choose} = context(commerce);
      const texts = () => links.map(a => new URL(a.href).searchParams.get('text'));
      click();
      for (const text of texts()) assert.equal(text, message + '\nRef. LR-ABCDEF120001');
      if (method === 'local') choose('denied');
      else {
        window.localStorage.setItem(key, 'denied');
        window.dispatchEvent({type:method, key, persisted:true});
      }
      assert.deepEqual(texts(), [message,message]);
      assert.equal(new URL(links[1].href).searchParams.get('phone'), '000');
      assert.equal(window.sessionStorage.getItem(sid), null);
      assert.equal(window.sessionStorage.getItem(attr), null);
      assert.equal(window.LanderGA4.getStatus().consent, 'denied');
      click();
      assert.deepEqual(texts(), [message,message]);
      assert.equal(requests.filter(e => e === 'whatsapp_open_click').length, 2);
      assert.equal(window.dataLayer.filter(e => e[0] === 'event' && e[1] === 'whatsapp_open_click').length, 2);
      choose('granted');
      assert.deepEqual(texts(), [message,message]);
      click();
      for (const text of texts()) assert.equal(text, message + '\nRef. LR-ABCDEF120002');
      if (method === 'pageshow') {
        // A second page in this tab revoked, then accepted a new session while this page was frozen.
        window.sessionStorage.setItem(sid, '99999999-0003-4000-b000-000000000000');
        window.dispatchEvent({type:'pageshow', persisted:true});
        assert.deepEqual(texts(), [message,message]);
        click();
        for (const text of texts()) assert.equal(text, message + '\nRef. LR-999999990003');
      }
      assert.equal(requests.filter(e => e === 'site_visit').length, 1);
    });
  }
}
