/* Cálculo local, com valores inteiros na mesma unidade. Nenhum dado é guardado. */
(() => {
  'use strict';
  const box = document.querySelector('[data-lista-calculo]');
  if (!box) return;
  const inputs = [...box.querySelectorAll('input')];
  const unit = box.querySelector('select');
  const out = box.querySelector('output');
  const detail = box.querySelector('[data-explicacao]');
  const fmt = n => n.toLocaleString('pt-BR');
  const render = () => {
    const suffix = unit.value;
    const qty = n => fmt(n) + ' ' + (suffix === 'un' ? (n === 1 ? 'unidade' : 'unidades') : suffix);
    const [plan, stock, size] = inputs.map((el, i) => {
      const value = el.value.trim();
      const optional = i === 2 && value === '';
      const ok = optional || (/^\d{1,6}$/.test(value) && (i === 1 || Number(value) > 0));
      el.setAttribute('aria-invalid', String(!ok));
      return ok ? Number(value) : NaN;
    });
    const invalid = inputs.find(el => el.getAttribute('aria-invalid') === 'true');
    if (invalid) {
      out.textContent = 'Confira o campo “' + invalid.labels[0].textContent + '”.';
      detail.textContent = 'Use um número inteiro de ' + (invalid === inputs[1] ? '0' : '1') + ' a 999.999, sem pontos ou vírgulas.';
      return;
    }
    const missing = Math.max(0, plan - stock);
    out.textContent = missing ? 'Comprar ' + qty(missing) : 'Você já tem o suficiente.';
    if (!missing || !size) {
      detail.textContent = missing ? 'Planejado menos o que você já tem em casa.' :
        (stock === plan ? 'O estoque cobre exatamente o planejado.' : 'Após o uso, sobram ' + qty(stock - plan) + '.');
      if (stock - plan === 1) detail.textContent = 'Após o uso, sobra ' + qty(1) + '.';
      return;
    }
    const count = Math.ceil(missing / size);
    const extra = count * size - missing;
    detail.textContent = fmt(count) + (count === 1 ? ' pacote de ' : ' pacotes de ') + qty(size) +
      (extra ? (extra === 1 ? '. Sobra ' : '. Sobram ') + qty(extra) + '.' : '. Sem sobra.');
  };
  box.addEventListener('input', render);
  box.addEventListener('change', render);
  box.querySelector('button').addEventListener('click', () => {
    unit.selectedIndex = 0;
    inputs.forEach(el => { el.value = el.defaultValue; });
    render();
    inputs[0].focus();
  });
  render();
  box.hidden = false;
})();
