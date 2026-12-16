// No clock on screen, no stored results. Share only when the visitor asks.
(() => {
  'use strict';
  const panel = document.getElementById('desafio-90');
  if (!panel) return;
  const get = selector => panel.querySelector(selector);
  const toggle = get('[data-clock]');
  const status = get('[data-result]');
  const share = get('[data-share]');
  const fallback = get('[data-copy]');
  const url = document.querySelector('link[rel="canonical"]').href + '#desafio-90';
  const format = ticks => (ticks / 10).toFixed(1).replace('.', ',') + ' s';
  // Only two fixed button actions reach the existing opt-in bridge.
  function action(name) {
    try {
      if (window.LanderMeasurement?.isEnabled?.())
        window.LanderMeasurement.push('cta_interaction', {placement: 'content', action: name});
    } catch { /* The test must also work offline or with tracking blocked. */ }
  }
  let start = null;
  let message = '';

  toggle.addEventListener('click', () => {
    if (start === null) {
      start = Date.now();
      message = fallback.value = '';
      action('start-rest-challenge');
      share.textContent = navigator.share ? 'Desafiar alguém' : 'Copiar desafio';
      share.hidden = fallback.hidden = true;
      toggle.textContent = 'Parar';
      status.textContent = 'Valendo. Pare quando achar que passaram 90 segundos.';
      return;
    }
    // Wall time includes screen lock. Do not count interval callbacks.
    const elapsed = Date.now() - start;
    start = null;
    toggle.textContent = 'Tentar de novo';
    if (elapsed < 0 || elapsed > 600000) {
      status.textContent = 'A tentativa expirou. Comece outra quando quiser.';
      return;
    }
    const ticks = Math.round(elapsed / 100);
    const delta = ticks - 900;
    const verdict = delta === 0 ? 'Na mosca!' :
      format(Math.abs(delta)) + (delta < 0 ? ' antes.' : ' depois.');
    status.textContent = format(ticks) + ' · ' + verdict;
    message = 'Tentei marcar 90 segundos de cabeça e parei em ' + format(ticks) +
      '. Quanto dá no seu relógio?';
    share.hidden = false;
    action('finish-rest-challenge');
  });

  share.addEventListener('click', async () => {
    if (start !== null || !message || share.disabled) return;
    share.disabled = true;
    try {
      const text = message;
      const copy = text + ' ' + url;
      if (navigator.share) {
        try {
          await navigator.share({ text, url });
          try { window.LanderMeasurement?.push('guide_share', { placement: 'content' }); } catch {}
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(copy);
        if (message === text && start === null) share.textContent = 'Copiado!';
      } catch {
        if (message !== text || start !== null) return;
        fallback.value = copy;
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
      }
    } finally { share.disabled = false; }
  });

  get('[data-manual]').hidden = true;
  get('[data-game]').hidden = false;
})();
