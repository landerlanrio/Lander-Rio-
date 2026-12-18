// A ferramenta usa somente o registro digitado nesta página.
(() => {
  'use strict';
  const grupo = document.getElementById('rm-dados');
  const carga = document.getElementById('rm-carga');
  const repeticoes = document.getElementById('rm-repeticoes');
  const resultado = document.getElementById('rm-resultado');
  const formato = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

  function limparResposta() {
    resultado.textContent = '';
    carga.removeAttribute('aria-invalid');
    repeticoes.removeAttribute('aria-invalid');
  }

  function erro(campo, mensagem) {
    resultado.textContent = mensagem;
    campo.setAttribute('aria-invalid', 'true');
    campo.focus();
  }

  function calcular() {
    limparResposta();
    const texto = carga.value.trim();
    const kg = Number(texto.replace(',', '.'));
    if (!/^\d{1,3}([.,]\d{1,2})?$/.test(texto) || kg < 0.1) {
      return erro(carga, 'Informe de 0,1 a 999,99 kg, com até duas casas decimais.');
    }
    const reps = repeticoes.value.trim();
    if (!/^([2-9]|10)$/.test(reps)) {
      return erro(repeticoes, 'Informe de 2 a 10 repetições completas, em número inteiro.');
    }
    // Brzycki, conforme Oberhofer et al. (2021), tabela 2.
    const estimativa = (kg * 36) / (37 - Number(reps));
    resultado.textContent = '1RM estimada em ' + formato.format(estimativa) + ' kg. Valor aproximado, sem indicação de carga para treino.';
  }

  grupo.addEventListener('input', limparResposta);
  grupo.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && event.target.matches('input')) {
      event.preventDefault();
      calcular();
    }
  });
  document.getElementById('rm-calcular').addEventListener('click', calcular);
  document.getElementById('rm-limpar').addEventListener('click', () => {
    carga.value = repeticoes.value = '';
    limparResposta();
    carga.focus();
  });
  grupo.hidden = false;
})();
