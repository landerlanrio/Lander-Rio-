(function () {
  'use strict';
  const toggle = document.querySelector('.ency-menu-toggle');
  const nav = document.getElementById('ency-nav');
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
  }

  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    setOpen(open);
    // The navigation precedes its trigger in the document's tab order.
    if (open) nav.querySelector('a')?.focus();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  function closeWhenOutside(event) {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  }
  document.addEventListener('focusin', closeWhenOutside);
  document.addEventListener('click', closeWhenOutside);
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
})();
