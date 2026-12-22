'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Lab = require('../site/calculadoras/math.js');
function close(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' != ' + expected);
}
function rejects(fn, ...cases) {
  for (const args of cases) {
    assert.throws(() => fn(...args), e => e instanceof RangeError && e.message.length >= 10);
  }
}

test('Vermeulen, example and ISSAM reference', () => {
  const r = Lab.testosterone(600, 35, 4.5);
  close(r.free, 12.2311363347);
  close(r.bio, 299.3969459321);
  close(r.freePct, 2.0385227225);
  close(r.bioPct, 49.8994909887);
  const ref = Lab.testosterone(288.4, 40, 4.3);
  close(ref.free / 28.84 * 1000, 173.884, 0.001);
  close(ref.bio, 118, 0.5);
});
test('Vermeulen, independent mass balance over both signs of b', () => {
  for (const total of [0.001, 30, 600, 2500, 8000]) {
    for (const shbg of [1, 40, 200]) {
      for (const alb of [2.5, 4.5, 5]) {
        const r = Lab.testosterone(total, shbg, alb);
        const f = r.free / 28.84;
        close(f + (36000 * alb * 10 / 69000 * f) + shbg * f / (1 + f), total / 28.84);
        assert.ok(r.free > 0 && r.free < r.bio && r.bio <= total);
      }
    }
  }
});
test('Testosterone conversion, units and round trips', () => {
  const refs = {'ng/dL': 288.4, 'ng/mL': 2.884, 'nmol/L': 10, 'pg/mL': 2884, 'pmol/L': 10000};
  for (const [from, value] of Object.entries(refs)) {
    for (const [to, expected] of Object.entries(refs)) {
      close(Lab.convert(value, from, to), expected);
      close(Lab.convert(Lab.convert(value, from, to), to, from), value);
      assert.equal(Lab.convert(0, from, to), 0);
    }
  }
  rejects(Lab.convert, [1,'constructor','ng/dL'], [1,'ng/dL','ng'], [-1,'ng/dL','ng/mL'],
    ['1','nmol/L','ng/dL'], [Infinity,'ng/dL','pg/mL'], [Number.MAX_VALUE,'ng/mL','pg/mL']);
});
test('Energy estimate, lean mass conserved and percentage of daily expenditure', () => {
  const r = Lab.deficit(90, 2500, 20, 10, 20);
  close(r.lean, 72);
  close(r.target, 80);
  close(r.loss, 10);
  close(r.daily, 550);
  close(r.share, 22);
  assert.deepEqual(Object.keys(r), ['lean','target','loss','daily','share']);
  rejects(Lab.deficit, [90, 550, 20, 10, 20], [90, 2500, 20, 10, 1], [90, 2000, 100, 10, 20],
    [90, 2000, 20, 20, 10], [90, 2000, 10, 20, 10], [90, 2000, 15, 100, 10]);
});
test('Volume, unit consistency and capacity boundaries', () => {
  assert.deepEqual(Lab.volume(10, 2, 500, 0.3), {concentration:5,volume:0.1,scale:10});
  close(Lab.volume(1, 0.3, 1000, 1).volume, 0.3);
  for (const capacity of [0.3,0.5,1]) {
    const result = Lab.volume(1, 1, 1000*capacity, capacity);
    close(result.volume, capacity);
    close(result.scale, capacity*100);
    rejects(Lab.volume, [2, 2, 1000*capacity + 0.001, capacity]);
  }
  rejects(Lab.volume, [1,0.2,1000.001,1],[10,2,500,0.4],[10,2,500,'0.3']);
});
test('Decay curve, shifted start, overlap, final occurrence and initial day', () => {
  assert.deepEqual(Lab.curve(1,8,2,2,2,5), [0,0,8,4,10,5]);
  assert.deepEqual(Lab.curve(1,8,0,1,2,1), [8,12]);
  assert.deepEqual(Lab.curve(1,8,1,1,1,1), [0,8]);
  assert.equal(Lab.curve(0.5,1,0,1,366,365).length, 366);
  const series = Lab.curve(2.25, 2.7, 3, 5, 5, 28);
  series.forEach((n,day) => close(n,[3,8,13,18,23].filter(start=>start<=day)
    .reduce((sum,start)=>sum + 2.7 * (0.5 ** ((day-start)/2.25)),0)));
});
test('Decay curve, integer bounds, overflow and period mismatch', () => {
  rejects(Lab.curve, [1,8,0,1,1,366],[1,8,0,1,1,0],[1,8,0,1,367,365],
    [1,8,0,1,0,30],[1,8,0,1,1.2,30],[1,8,-1,2,1,30],[1,8,0.2,2,1,30],
    [1,8,0,0,1,30],[1,8,0,1.5,1,30],[1,8,0,1,1,3.5],[1,8,0,1,3,1],
    [1,Number.MAX_VALUE,0,1,2,1],[1,1,31,1,1,30]);
});
test('All numeric inputs reject nonfinite or missing values and invalid zero', () => {
  for (const [fn,valid] of [[Lab.testosterone,[600,35,4.5]],[Lab.deficit,[90,2500,20,10,20]],
      [Lab.volume,[10,2,500,0.3]],[Lab.curve,[1,8,0,1,2,10]]]) {
    valid.forEach((_,i) => {
      for (const bad of [NaN, Infinity, -Infinity, null, undefined, '10', -1, 0]) {
        if (bad === 0 && fn === Lab.curve && i === 2) continue;
        rejects(fn, valid.with(i, bad));
      }
    });
  }
});
