// Conversão aritmética independente do planejador, sem acesso a perfil ou armazenamento.
(() => {
  'use strict';
  const box = document.getElementById('conta-proteina');
  if (!box) return;
  const total = box.querySelector('#proteina-total');
  const peso = box.querySelector('#peso-referencia');
  const saida = box.querySelector('#proporcao-proteina');
  const formatar = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2});
  function ler(campo) {
    const texto = campo.value.trim();
    if (!/^\d{1,3}([,.]\d{1,2})?$/.test(texto)) return NaN;
    return Number(texto.replace(',', '.'));
  }
  function invalidar(campo, msg) {
    campo.setAttribute('aria-invalid', 'true');
    campo.setAttribute('aria-errormessage', saida.id);
    saida.textContent = msg;
    campo.focus();
  }
  function limparResultado() {
    for (const campo of [total, peso]) {
      campo.removeAttribute('aria-invalid');
      campo.removeAttribute('aria-errormessage');
    }
    saida.textContent = '';
  }
  function limpar() {
    total.value = '';
    peso.value = '';
    limparResultado();
  }
  function calcular() {
    limparResultado();
    const g = ler(total);
    const kg = ler(peso);
    if (!Number.isFinite(g) || g > 999) {
      return invalidar(total, 'Informe a proteína em gramas, de 0 a 999, com até duas casas decimais.');
    }
    if (!Number.isFinite(kg) || kg < 1 || kg > 999) {
      return invalidar(peso, 'Informe o peso corporal em quilos, de 1 a 999, com até duas casas decimais.');
    }
    const razao = g / kg;
    const valor = razao > 0 && razao < .01 ? 'menos de 0,01' : formatar.format(razao);
    saida.textContent = 'Resultado da divisão: ' + valor + ' g/kg.';
  }
  box.addEventListener('input', limparResultado);
  box.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && event.target.matches('input')) {
      event.preventDefault();
      calcular();
    }
  });
  box.querySelector('#converter-proteina').addEventListener('click', calcular);
  box.querySelector('#limpar-proteina').addEventListener('click', () => {
    limpar();
    total.focus();
  });
  for (const id of ['startBtn', 'demoBtn', 'eraseBtn']) {
    document.getElementById(id)?.addEventListener('click', limpar);
  }
  window.addEventListener('pagehide', limpar);
  box.hidden = false;
})();
