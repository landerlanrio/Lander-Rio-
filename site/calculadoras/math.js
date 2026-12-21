'use strict';

const Lab = (() => {
  // Common base for testosterone only, in ng/dL per unit.
  const factors = Object.freeze({
    'ng/dL': 1, 'ng/mL': 100, 'nmol/L': 28.84, 'pg/mL': 0.1, 'pmol/L': 0.02884
  });

  function check(ok, message, field) {
    if (!ok) throw Object.assign(new RangeError(message), {field});
  }

  function positive(...values) {
    check(values.every(v => Number.isFinite(v) && v > 0),
      'Preencha todos os campos com números maiores que zero.');
  }

  function computed(value) {
    check(Number.isFinite(value) && value > 0, 'Valores fora da faixa de cálculo. Confira os números e as unidades.');
    return value;
  }

  function testosterone(totalNgDl, shbgNmolL, albuminGdl) {
    positive(totalNgDl, shbgNmolL, albuminGdl);
    // Vermeulen, using the ISSAM convention (https://issam.ch/freetesuit.html).
    // In nmol/L K_SHBG is numerically 1. Use the stable root of the quadratic.
    const total = computed(totalNgDl / factors['nmol/L']);
    const a = 1 + 36000 * (albuminGdl * 10) / 69000;
    const b = a + shbgNmolL - total;
    const d = Math.sqrt(b * b + 4 * a * total);
    const f = b >= 0 ? (2 * total) / (d + b) : (d - b) / (2 * a);
    const free = computed(f * factors['nmol/L']);
    const bio = computed(free * a);
    const freePct = computed(free / totalNgDl * 100);
    const bioPct = computed(bio / totalNgDl * 100);
    return { free, bio, freePct, bioPct };
  }

  function convert(value, from, to) {
    check(typeof from === 'string' && typeof to === 'string' &&
      Object.prototype.hasOwnProperty.call(factors, from) && Object.prototype.hasOwnProperty.call(factors, to),
      'Selecione duas unidades de testosterona válidas.');
    check(Number.isFinite(value) && value >= 0, 'Informe um valor igual ou maior que zero.');
    if (value === 0) return 0;
    return computed(value * (factors[from] / factors[to]));
  }

  // Exact decimal comparison for the energy ceiling. A difference of two
  // decimal percentages can lose significant digits in binary arithmetic.
  function belowDailyExpense(weight, tdee, currentPct, targetPct, weeks) {
    const parts = [weight, tdee, currentPct, targetPct].map(n => {
      const [mantissa, exponent = '0'] = String(n).split('e');
      const [whole, fraction = ''] = mantissa.split('.');
      return { coefficient: BigInt(whole + fraction), places: fraction.length - Number(exponent) };
    });
    const digits = Math.max(0, ...parts.map(p => p.places));
    const unit = 10n ** BigInt(digits);
    const [w, e, start, end] = parts.map(p => p.coefficient * 10n ** BigInt(digits - p.places));
    return 1100n * w * (start - end) < (100n * unit - end) * BigInt(weeks) * e;
  }

  function deficit(weight, tdee, currentPct, targetPct, weeks) {
    positive(weight, tdee, currentPct, targetPct, weeks);
    check(Number.isSafeInteger(weeks), 'Informe o prazo em semanas inteiras.', 'weeks');
    check(currentPct < 100, 'A gordura atual precisa ser menor que 100%.', 'current');
    check(targetPct < 100, 'A gordura desejada precisa ser menor que 100%.', 'target');
    check(targetPct < currentPct, 'A gordura desejada deve ser menor que a atual.', 'target');
    // Constant lean mass, static energy equivalent of 7,700 kcal per kg.
    const lean = computed(weight * ((100 - currentPct) / 100));
    const target = computed(lean / ((100 - targetPct) / 100));
    const loss = computed(weight * ((currentPct - targetPct) / (100 - targetPct)));
    const daily = computed(loss * 7700 / (weeks * 7));
    check(belowDailyExpense(weight, tdee, currentPct, targetPct, weeks),
      'O déficit atingiria ou ultrapassaria o gasto diário. Confira a meta e o prazo.', 'weeks');
    const share = computed(daily / tdee * 100);
    return { lean, target, loss, daily, share };
  }

  function volume(massMg, finalMl, amountMcg, capacityMl) {
    positive(massMg, finalMl, amountMcg);
    check([0.3, 0.5, 1].includes(capacityMl), 'Selecione uma capacidade de 0,3, 0,5 ou 1 mL.', 'capacity');
    const concentration = computed(massMg / finalMl);
    const amountMg = computed(amountMcg / 1000);
    // Allow for one rounding step at an exact boundary.
    const margin = 1 + 2 * Number.EPSILON;
    check(amountMg <= massMg * margin, 'A quantidade informada supera o conteúdo total do frasco.', 'amount');
    const ml = computed(amountMg / concentration);
    check(ml <= capacityMl * margin, 'O volume ultrapassa a capacidade selecionada.', 'capacity');
    const volume = Math.min(ml, capacityMl, finalMl);
    const scale = computed(volume * 100); // Position on the U-100 scale, not peptide potency.
    return { concentration, volume, scale };
  }

  function curve(halfLifeDays, amount, first, interval, count, days) {
    positive(halfLifeDays, amount);
    check(Number.isSafeInteger(days) && days >= 1 && days <= 365,
      'Informe um período inteiro de 1 a 365 dias.', 'duration');
    check(Number.isSafeInteger(first) && first >= 0 && first <= days,
      'O dia inicial deve ser inteiro, entre zero e o fim do gráfico.', 'initial');
    check(Number.isSafeInteger(interval) && interval >= 1,
      'O intervalo deve ser um número inteiro de dias maior que zero.', 'interval');
    check(Number.isSafeInteger(count) && count >= 1 && count <= 366,
      'Informe uma quantidade inteira de 1 a 366 ocorrências.', 'count');
    const last = first + interval * (count - 1);
    check(last <= days, 'A última ocorrência deve estar dentro do período do gráfico.', 'count');
    const remaining = 2 ** (-1 / halfLifeDays);
    const samples = [];
    let level = 0;
    for (let day = 0; day <= days; day++) {
      level *= remaining;
      if (day >= first && day <= last && (day - first) % interval === 0) level += amount;
      check(Number.isFinite(level), 'A soma ultrapassa a faixa de cálculo. Confira os valores.');
      samples.push(level);
    }
    return samples;
  }

  return Object.freeze({ testosterone, convert, deficit, volume, curve });
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Lab;
