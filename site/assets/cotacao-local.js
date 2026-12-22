(() => {
  'use strict';
  const form = document.getElementById('cotacao-form');
  if (!form) return;
  const output = document.getElementById('cotacao-resultado');
  const fields = Array.from(form.querySelectorAll('input'));
  const format = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const reais = cents => format.format(cents / 100);
  // O valor da compra e o frete são armazenados temporariamente em centavos.
  function cents(raw) {
    const value = raw.trim().replace(/^R\$\s*/i, '');
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value) &&
        !/^\d+\.\d{1,2}$/.test(value)) return NaN;
    const normalized = /^\d+\.\d{1,2}$/.test(value) ? value : value.replace(/\./g, '').replace(',', '.');
    const amount = Math.round(Number(normalized) * 100);
    return amount <= 10000000000 ? amount : NaN;
  }
  function read(input) {
    const raw = input.value.trim();
    return input.inputMode === 'numeric'
      ? (/^\d{1,6}$/.test(raw) && Number(raw) <= 100000 ? Number(raw) : NaN)
      : cents(raw);
  }
  function clear() {
    output.replaceChildren();
    output.classList.remove('erro');
    for (const input of fields) input.removeAttribute('aria-invalid');
  }
  function result(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    output.append(node);
  }
  form.addEventListener('input', clear);
  form.addEventListener('reset', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clear();
    const values = fields.map(read);
    const index = values.findIndex((n, i) => !Number.isFinite(n) || n < (i % 3 === 2 ? 0 : 1));
    if (index !== -1) {
      const input = fields[index];
      input.setAttribute('aria-invalid', 'true');
      output.classList.add('erro');
      const hint = [
        'Informe de 1 a 100.000 unidades, em algarismos e sem pontos.',
        'Informe o valor dos itens, de R$ 0,01 a R$ 100.000.000,00.',
        'Informe o frete de R$ 0 a R$ 100.000.000,00. Use 0 se já estiver incluído.'
      ][index % 3];
      output.textContent = (index < 3 ? 'Proposta A. ' : 'Proposta B. ') + hint;
      input.focus();
      return;
    }
    const [qa, pa, fa, qb, pb, fb] = values;
    const a = pa + fa, b = pb + fb;
    // Compara os totais antes do arredondamento. Os limites mantêm os produtos inteiros exatos.
    const difference = a * qb - b * qa;
    const delta = Math.abs(difference) / (qa * qb);
    const gap = delta < 1 ? 'menos de R$ 0,01' : reais(Math.round(delta));
    result('strong', difference === 0 ? 'Mesmo custo por unidade.' :
      'A proposta ' + (difference < 0 ? 'A' : 'B') + ' custa ' + gap + ' a menos por unidade.');
    const unit = (total, units) => total < units ? 'menos de R$ 0,01' : reais(Math.round(total / units));
    result('span', 'A · ' + reais(a) + ' no total, ' + unit(a, qa) + ' por unidade.');
    result('span', 'B · ' + reais(b) + ' no total, ' + unit(b, qb) + ' por unidade.');
    if (difference && (a < b) === (difference > 0) && a !== b) {
      result('span', 'O lote de menor custo unitário exige ' + reais(Math.abs(a - b)) + ' a mais no pedido.');
    }
    if (output.getBoundingClientRect().bottom > innerHeight) output.scrollIntoView({block: 'nearest'});
  });
  form.hidden = false;
  const copy = document.getElementById('cotacao-copiar');
  const template = document.getElementById('cotacao-texto');
  const status = document.getElementById('cotacao-status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(template.textContent.trim());
      status.textContent = 'Modelo copiado. Substitua os campos entre colchetes antes de enviar.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(template);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Texto selecionado. Use a opção Copiar do seu aparelho.';
    }
  });
  copy.hidden = false;
})();
