(() => {
  const logos = document.querySelectorAll('template[data-lr-logo]');
  const render = card => {
    const template = card.querySelector('template[data-lr-logo]');
    if (template) template.replaceWith(template.content.cloneNode(true));
  };
  if (!('IntersectionObserver' in window)) {
    logos.forEach(template => render(template.parentElement));
    return;
  }
  const watch = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      render(entry.target);
      watch.unobserve(entry.target);
    }
  }, {rootMargin:'260px 0px'});
  logos.forEach(template => watch.observe(template.closest('a')));
  window.addEventListener('beforeprint', () => logos.forEach(t => { if (t.isConnected) render(t.parentElement); }));
})();
