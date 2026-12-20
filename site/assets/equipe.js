/* Um único link. O controlador de comércio atualiza a mensagem e mede o clique. */
(() => {
  'use strict';
  const reels=document.querySelector('.rio-girar');
  if(reels){
    const notes=[...document.querySelectorAll('[data-recibo]')];
    let current=0;
    reels.hidden=false;
    reels.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
      current=(current+Number(b.dataset.girar)+notes.length)%notes.length;
      notes.forEach((note,i)=>note.hidden=i!==current);
      reels.querySelector('span').textContent=String(current+1).padStart(2,'0')+' / '+String(notes.length).padStart(2,'0');
    }));
  }
  const button = document.querySelector('a.lr-equipe');
  if (!button || !('IntersectionObserver' in window)) return;
  const dock = button.closest('.lr-equipe-dock');
  const collapse = dock.querySelector('button');
  collapse.addEventListener('click', () => {
    const compact = dock.classList.toggle('lr-compacto');
    collapse.setAttribute('aria-expanded', String(!compact));
    collapse.setAttribute('aria-label', (compact ? 'Expandir' : 'Recolher') + ' atalho de atendimento');
  });
  const hero = document.querySelector('[data-wa][data-placement="hero"]');
  const first = hero || document.querySelector('main h1');
  if (!first) return;
  const narrow = matchMedia('(max-width: 760px)');
  const nearby = new Set();
  let passed = false;
  function update() {
    const field = document.activeElement;
    const editing = field?.matches('input,textarea,select,[contenteditable=true]') ||
      (!dock.contains(field) && field?.matches('a:focus-visible,button:focus-visible,summary:focus-visible'));
    const notice = document.getElementById('lr-privacy');
    const offset = notice ? Math.max(0, innerHeight - notice.getBoundingClientRect().top) : 0;
    dock.style.setProperty('--equipe-offset', offset + 'px');
    button.dataset.placement = narrow.matches ? 'mobile-sticky' : 'floating';
    dock.hidden = !passed || nearby.size > 0 || editing || innerHeight - offset < 375;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const node = entry.target;
      if (node === first) {
        passed = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
      } else if (entry.isIntersecting) nearby.add(node);
      else nearby.delete(node);
    }
    update();
  });
  observer.observe(first);
  // Se os atalhos de perfil quebrarem linha, espere sair o último.
  document.querySelectorAll('.lr-canais-zap [data-wa]').forEach(el => {
    if (el !== first) observer.observe(el);
  });
  document.querySelectorAll('footer,main a[data-wa]:not([data-placement="hero"]):not([data-rox-handoff]),#solicitacao').forEach(el => observer.observe(el));
  document.addEventListener('focusin', update);
  document.addEventListener('focusout', () => requestAnimationFrame(update));
  window.addEventListener('pageshow',update);
  window.addEventListener('lander:consent',update);
  narrow.addEventListener('change',update);
  const notice = document.getElementById('lr-privacy');
  if (notice && 'ResizeObserver' in window) new ResizeObserver(update).observe(notice);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-privacy-open],[data-choice]')) requestAnimationFrame(update);
  });
})();
