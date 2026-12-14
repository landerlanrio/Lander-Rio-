(() => {
  'use strict';
  const input = document.getElementById('book-query');
  if (!input) return;
  const status = document.getElementById('book-status');
  const normalize = value => value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ignore = new Set(['de','do','da','dos','das','e','a','o','no','na','que','um','uma','como','para','em']);
  const entries = [...document.querySelectorAll('[data-entry]')].map(element => ({
    element, text: normalize(element.textContent + ' ' + element.dataset.terms)
  }));
  function update() {
    const words = normalize(input.value).split(/[^a-z0-9]+/).filter(word => word && !ignore.has(word));
    let count = 0;
    for (const row of entries) {
      row.element.hidden = !words.every(word => row.text.includes(word));
      if (!row.element.hidden) count++;
    }
    status.textContent = count ? count + (count === 1 ? ' entrada' : ' entradas') : 'Nenhum resultado. Tente outro nome ou sigla.';
  }
  document.querySelector('[data-search-box]').hidden = false;
  input.addEventListener('input', update);
  const clear = document.getElementById('book-clear');
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      clear.click();
    } else if (event.key === 'Enter' && input.value.trim()) {
      event.preventDefault();
      document.querySelector('[data-entry]:not([hidden]) a')?.focus();
    }
  });
  clear.addEventListener('click', () => {
    input.value = '';
    update();
    input.focus();
  });
  update();
})();
