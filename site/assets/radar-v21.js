/* A inscrição só é confirmada após uma resposta bem-sucedida do formulário. */
(() => {
  'use strict';
  const form = document.querySelector('#radar-form');
  if (!form || form.hasAttribute('data-qa-disabled')) return;
  const status = document.querySelector('#radar-status');
  const name = form.elements.first_name;
  const email = form.elements.email;
  const button = form.querySelector('button[type=submit]');
  const label = button.firstChild;
  const defaultLabel = label.textContent;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity() || form.elements.website.value.trim()) return;
    name.value = name.value.trim();
    if (name.value.length < 2) {
      status.textContent = 'Informe seu nome com pelo menos dois caracteres.';
      name.focus();
      return;
    }
    // HTML permite endereços de intranet. O Radar precisa de um domínio de e-mail público.
    if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.value)) {
      status.textContent = 'Confira o endereço de e-mail. Inclua o domínio completo, como nome@exemplo.com.br.';
      email.focus();
      return;
    }
    button.disabled = true;
    label.textContent = 'Confirmando registro…';
    status.textContent = '';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch('/radar-performance/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams(new FormData(form)).toString(),
        credentials: 'same-origin',
        signal: controller.signal
      });
      if (!response.ok) throw Error();
      form.reset();
      status.textContent = 'Interesse registrado. Os envios dependem da ativação do canal editorial.';
      status.tabIndex = -1;
      status.focus();
    } catch {
      status.textContent = 'Registro ainda não confirmado. Confira a conexão e tente de novo. Os campos continuam preenchidos.';
    } finally {
      clearTimeout(timer);
      button.disabled = false;
      label.textContent = defaultLabel;
    }
  });
})();
