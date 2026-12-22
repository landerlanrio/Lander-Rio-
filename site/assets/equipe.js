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
  const targets = new Set(document.querySelectorAll(
    '.lr-canais-zap [data-wa],footer,main a[data-wa]:not([data-placement="hero"]):not([data-rox-handoff]),main a[data-wa-web],#solicitacao'
  ));
  targets.delete(first);
  const nearby = new Set(), overlapping = new Set();
  let passed = false, ready = false, observer, guard, observedNotice, geometry;
  const resizeNotice = 'ResizeObserver' in window ? new ResizeObserver(update) : null;

  function watch(offset) {
    const height = Math.max(0, innerHeight - offset);
    const key = [innerWidth, innerHeight, offset].join(':');
    if (geometry === key) return;
    geometry = key;
    observer?.disconnect();
    guard?.disconnect();
    nearby.clear();
    overlapping.clear();
    ready = passed = false;
    dock.hidden = true;
    if (height < 375) return;

    // No celular o aviso ocupa a largura inteira. Um link atrás dele não está visível.
    // No desktop o aviso lateral não oculta toda a largura da página.
    const inset = narrow.matches ? offset : 0;
    observer = new IntersectionObserver((entries, source) => {
      if (source !== observer || geometry !== key) return;
      for (const entry of entries) {
        const node = entry.target;
        if (node === first) {
          passed = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
        } else if (entry.isIntersecting) nearby.add(node);
        else nearby.delete(node);
      }
      update();
    }, { rootMargin: '0px 0px -' + inset + 'px 0px' });
    observer.observe(first);
    targets.forEach(el => observer.observe(el));

    // Protege outros controles na faixa do atalho, inclusive ao rolar sem dar foco.
    // O atalho mede 50–55px mais margem e área segura inferior.
    const controls = document.querySelectorAll(
      '#lander-news,main button,main input,main select,main textarea,main summary,main [role="button"],main a[href]:not([data-wa]):not([data-wa-web])'
    );
    ready = controls.length === 0;
    guard = new IntersectionObserver((entries, source) => {
      if (source !== guard || geometry !== key) return;
      for (const entry of entries) {
        if (entry.isIntersecting) overlapping.add(entry.target);
        else overlapping.delete(entry.target);
      }
      ready = true;
      update();
    }, {rootMargin: '-' + (height - 120) + 'px 0px -' + offset + 'px 0px'});
    controls.forEach(el => guard.observe(el));
  }

  function update() {
    const field = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
    const editing = field?.matches('input,textarea,select,[contenteditable=true]') ||
      (!dock.contains(field) && field?.matches('a:focus-visible,button:focus-visible,summary:focus-visible'));
    const notice = document.getElementById('lr-privacy');
    if (notice !== observedNotice) {
      resizeNotice?.disconnect();
      if (notice) resizeNotice?.observe(notice);
      observedNotice = notice;
    }
    const offset = notice ? Math.max(0, Math.ceil(innerHeight - notice.getBoundingClientRect().top)) : 0;
    watch(offset);
    dock.style.setProperty('--equipe-offset', offset + 'px');
    button.dataset.placement = narrow.matches ? 'mobile-sticky' : 'floating';
    dock.hidden = !ready || !passed || nearby.size > 0 || overlapping.size > 0 || editing || innerHeight - offset < 375;
  }
  update();
  window.addEventListener('resize', update);
  document.addEventListener('focusin', update);
  document.addEventListener('focusout', () => requestAnimationFrame(update));
  window.addEventListener('pageshow',update);
  window.addEventListener('lander:consent',update);
  narrow.addEventListener('change',update);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-privacy-open],[data-choice]')) requestAnimationFrame(update);
  });
})();
