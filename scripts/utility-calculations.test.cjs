'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const training = require('../site/assets/lander-training-engine-v18.js');

const profile = {
  age: 30, height: 175, weight: 70, sex: 'male', goal: 'maintain', dietType: 'omnivore',
  mealsPerDay: 4, trainingsPerWeek: 0, trainingDuration: 0, steps: '4-7k', job: 'seated',
};

test('Energy equations, units, rounding and referral boundaries', async () => {
  const { calculateBMR, calculateTargets } = await import('../site/dieta/nutritionengine.js');
  assert.equal(calculateBMR(profile).bmr, 1648.75);
  assert.equal(calculateBMR({...profile, sex:'female'}).bmr, 1482.75);
  assert.equal(calculateBMR({...profile, bodyFat:20}).bmr, 370 + 21.6 * 56);
  assert.equal(calculateBMR({...profile, bodyFat:20, trainingsPerWeek:3}).bmr, 500 + 22 * 56);
  const t = calculateTargets(profile);
  assert.equal(t.calories, Math.round(1648.75 * 1.25));
  assert.equal(t.bmi, 22.9);
  assert.ok(Math.abs(t.protein*4 + t.carbs*4 + t.fat*9 - t.calories) <= 9);
  for (const patch of [{age:17}, {age:18.5}, {weight:NaN}, {height:Infinity}, {mealsPerDay:3.5}, {trainingsPerWeek:null}]) {
    assert.ok(calculateTargets({...profile, ...patch}).errors.length);
  }
  for (const patch of [{pregnant:true}, {severeAllergy:true}, {weight:40}, {weight:140}]) {
    const result = calculateTargets({...profile, ...patch});
    assert.equal(result.blocked, true);
    assert.equal(result.calories, undefined);
  }
});

test('Weekly check-ins require independent observations and preserve the calorie floor', async () => {
  const { adaptCalories } = await import('../site/dieta/nutritionengine.js');
  const { validCheckin } = await import('../site/dieta/safety.js');
  const row = {weight:70, adherence:90, hunger:3, performance:3, steps:5000, trainings:3};
  const dates = ['2025-01-04', '2025-01-11', '2025-01-18'];
  const history = dates.map(date => ({...row, date}));
  const adjust = (overrides={}) => adaptCalories({currentCalories:1900, bmr:1500, goal:'loss', checkins:history, ...overrides});
  assert.equal(adjust().change, -110);
  assert.equal(adjust({currentCalories:1205, bmr:1200}).next, 1205);
  assert.equal(adjust({currentCalories:1680, bmr:1800}).next, 1680);
  assert.equal(adjust({checkins:[history[0], history[2], history[2]]}).change, 0);
  assert.equal(adjust({checkins:[history[0], {...history[1], date:'invalid'}, history[2]]}).change, 0);
  assert.equal(adjust({checkins:history.map(c=>({...c, performance:1}))}).change, 0);
  for (const patch of [{steps:null}, {steps:false}, {steps:''}, {trainings:2.5}, {date:'2099-01-01'}]) {
    assert.equal(validCheckin({...history[0], ...patch}), false);
  }
});

test('Excluded foods stay excluded through meal fitting and substitutions', async () => {
  const { calculateTargets } = await import('../site/dieta/nutritionengine.js');
  const { generatePlan, planTotals } = await import('../site/dieta/mealgenerator.js');
  const { getSwapCandidates, swapFood } = await import('../site/dieta/substitutionengine.js');
  for (const dietType of ['omnivore', 'vegetarian', 'vegan']) {
    const p = {...profile, dietType, dislikes:['azeite','clara_ovo'], budget:'normal'};
    const targets = calculateTargets(p);
    const plan = generatePlan(p, targets);
    assert.equal(plan.meals.length, p.mealsPerDay);
    assert.deepEqual(planTotals(plan.meals), plan.totals);
    assert.ok(Math.abs(plan.totals.kcal - targets.calories) <= .06 * targets.calories);
    for (const meal of plan.meals) {
      for (const item of meal.items) {
        assert.ok(item.grams > 0 && item.grams % 5 === 0);
        assert.ok(!p.dislikes.includes(item.id));
        assert.ok(getSwapCandidates(item, meal, p).every(c => !p.dislikes.includes(c.food.id)));
      }
    }
    const breakfast = plan.meals[0];
    const [replacement] = getSwapCandidates(breakfast.items[0], breakfast, p);
    assert.ok(replacement);
    const swapped = swapFood(plan, breakfast.id, 0, replacement.food.id, p);
    assert.deepEqual(swapped.totals, planTotals(swapped.meals));
    assert.notEqual(plan.meals[0].items[0].id, swapped.meals[0].items[0].id);
  }
});

test('Workout totals reconcile for every frequency and equipment and honor reported limitations', () => {
  const base = {idade:30, peso:78, altura:180, objetivo:'saude', nivel:'iniciante', cardio:'alto'};
  assert.throws(() => training.plan({...base, dias:3, limitacao:true}), /orientação individual/);
  assert.throws(() => training.plan({...base, dias:4, divisao:'abcde'}), /5 ou 6 dias/);
  for (const equipamentos of ['academia','halteres','corporal']) {
    for(let dias=1; dias<=6; dias++){
      const p=training.plan({...base,dias,equipamentos,divisao:'ppl'});
      assert.equal(p.sessions.length,dias);
      if (dias<=2) assert.equal(p.splitName,'Corpo inteiro');
      const weekly = Object.fromEntries(Object.keys(p.weeklySets).map(group => [group,0]));
      for (const session of p.sessions) {
        assert.ok(session.durationEstimate > session.warmup);
        assert.equal(new Set(session.exercises.map(e=>e.name)).size, session.exercises.length);
        for (const e of session.exercises) weekly[e.group] += e.sets;
      }
      assert.deepEqual(p.weeklySets,weekly);
      assert.equal(p.sessions.reduce((n,s)=>n+s.cardioMinutes,p.cardio.remaining),p.cardio.target);
    }
  }
});
