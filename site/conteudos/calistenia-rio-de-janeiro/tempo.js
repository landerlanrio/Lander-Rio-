/* Orçamento de tempo do guia. Não armazena nem transmite valores. */
(() => {
  'use strict';
  const box = document.querySelector('#tempo-rio');
  if (!box) return;
  const fields = [...box.querySelectorAll('input')];
  const result = box.querySelector('output');
  function update() {
    const invalid = fields.find(field => !field.validity.valid);
    fields.forEach(field => field.setAttribute('aria-invalid', String(!field.validity.valid)));
    if (invalid) {
      result.textContent = invalid.labels[0].textContent + ' — use minutos inteiros de ' + invalid.min + ' a ' + invalid.max + '.';
      return;
    }
    const [total, travel, buffer] = fields.map(field => field.valueAsNumber);
    const free = total - travel - buffer;
    result.textContent = free > 0
      ? 'Tempo de treino · ' + free + ' min'
      : 'Sem tempo livre. Revise o deslocamento ou escolha outro horário.';
  }
  box.querySelector('button').addEventListener('click', () => {
    fields.forEach(field => { field.value = field.defaultValue; });
    update();
    fields[0].focus();
  });
  box.addEventListener('input', update);
  window.addEventListener('pageshow', update);
  box.hidden = false;
  update();
})();
