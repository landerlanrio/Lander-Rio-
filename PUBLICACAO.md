# LANDERLAN RIO | Desafio dos 90 segundos
A candidata parte da versão lander-rio-20261215-atendimento, com os 607 arquivos do manifesto conferidos contra o commit 988dd518f8e382759d7a81e896e097c58b6189f2. Mantém o diretório com 16 marcas, os formulários e as duas funções de produção. A pasta site isolada é insuficiente para publicar.

O endereço /90/ deve levar ao trecho #desafio-90 do guia de descanso. Confira o redirecionamento temporário em prévia e em produção. O conteúdo tem alternativa manual, ficha para impressão e diário. Com a medição autorizada, os botões usam cta_interaction com start-rest-challenge e finish-rest-challenge. Nenhum resultado do cronômetro vai para a análise. Compartilhamento é opcional. Nunca some essas ações aos contatos.

## Conferência
Antes de publicar, execute também `node --test scripts/desafio-90.test.cjs scripts/posthog-web.test.cjs`. Faça a checagem do celular em 320 e 390 px e em computador. Verifique também a opção sem JavaScript. Preserve a pasta de recibos das versões anteriores.


1. Rode a partir da raiz do projeto, com Python 3.12 e Node 24. Execute `python3 scripts/publicar.py --local`, `python3 scripts/verify_site.py`, `python3 scripts/audit_indexability.py`, `python3 scripts/smoke_http.py` e `python3 scripts/test_publicar.py`. O último comando simula a Netlify sem enviar arquivos. A execução de `publicar.py` sem argumentos agora valida localmente.
2. Confira a versão em https://landerrio.com.br/release.json e o [deploy de referência](https://app.netlify.com/projects/lander-rio-oficial/deploys/6b21f37be04910a46de27d6b). Se a candidata já estiver publicada, encerre. Se a base mudar, reconcilie as diferenças antes de prosseguir.
3. O projeto usa o netlify.toml da raiz, site/ como pasta pública, netlify/functions/ para commercial-health e commercial-lead e os módulos de commercial-capture/ importados pelas funções. O diretório público isolado não inclui as funções. O gerador histórico build_universe.py não é uma etapa da publicação. Mantenha a configuração de ambiente existente fora do pacote e preserve a separação entre prévia e produção.

## Promoção manual

Com Netlify CLI autenticada no projeto lander-rio-oficial e crédito disponível, `python3 scripts/publicar.py --publicar` realiza as verificações de origem, cria uma prévia, compara os arquivos e as funções e promove uma vez. Para conferir exclusivamente uma prévia remota, use `--previa`. Evite repetições. A pasta .lr-operacao guarda o recibo local e deve permanecer privada. O processo não muda chaves, cadastros, banco, DNS ou integrações.

Confira os três endereços antigos, o menu de celular, os dois perfis de atendimento e as três consultas de saúde. Confira a política de privacidade e os eventos por versão, sem enviar dados de teste para produção. A API antiga de Instagram deve continuar em 404.

Se houver falha, confira o ID ativo. Para corrigir uma publicação defeituosa, prepare uma nova versão corrigida sobre o estado em produção, repita as validações e preserve o histórico. Não restaure dados do banco nem limpe o armazenamento dos visitantes.
