/* Progressive filtering. All destinations and content work without JavaScript. */
(() => {
  'use strict';
  const controls = document.querySelector('[data-enhanced]');
  if (!controls) return;
  const query = document.querySelector('#brand-query');
  const cards = [...document.querySelectorAll('.ba-directory-card')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('#brand-count');
  const empty = document.querySelector('#brand-empty');
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const clear=document.getElementById('lr-clear-brands');
  let selected = 'all';
  function reset(){
    selected='all';query.value='';
    filters.forEach(f=>f.setAttribute('aria-pressed',String(f.dataset.filter==='all')));
    apply();query.focus();
  }
  clear?.addEventListener('click',reset);
  function apply() {
    const term = normalize(query.value);
    const words = term.split(/[^a-z0-9]+/).filter(Boolean);
    let shown = 0;
    cards.forEach(card => {
      const search = normalize(card.dataset.search);
      const match = (selected === 'all' || card.dataset.category === selected) && words.every(word => search.includes(word));
      card.hidden = !match;
      if (match) shown++;
    });
    count.textContent = shown + (shown === 1 ? ' marca encontrada' : ' marcas encontradas');
    empty.hidden = shown !== 0;
    if(clear)clear.hidden=!(term||selected!=='all');
  }
  filters.forEach(button => button.addEventListener('click', () => {
    selected = button.dataset.filter;
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    apply();
  }));
  query.addEventListener('input', apply);
  query.addEventListener('search', apply);
  window.addEventListener('pageshow',apply);
  controls.hidden = false;
})();
