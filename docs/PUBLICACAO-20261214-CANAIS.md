# LANDERLAN RIO · Registro de publicação de 14/12/2026

A Netlify publicou o conteúdo de `925574e84f30e93731dfb8a22261f45b0f2c27ad` às 22h42 de Brasília no domínio [landerrio.com.br](https://landerrio.com.br/). O envio manual incluiu o diretório público, a configuração e os módulos de captura do pacote. O deploy não contém vínculo automático com um commit do GitHub.

- Deploy efetivo no momento da conferência — `6b209af0d816ea3981fbb5e7`.
- Referência anterior na Netlify — `6b206dbdb2e3b6971c21a5c0`.
- Conteúdo estático anterior reconstruído e conferido em `2defac9ead5909abcc69c97c30cd2d0251ef7f1a`.
- SHA-256 de `site/manifest-local.json` — `9120e0779dac66893b785429b15668c966b3548531fcc283d788ba18a112379e`.
- O manifesto da versão publicada cobre 595 arquivos. Para a comparação com HTTP, o formulário do Radar precisa dos dois atributos que a Netlify consome no processamento.

## Conferência reproduzível

A partir da raiz, com Python 3.12 e Node 24, rode em uma pasta de saída vazia o empacotamento `python3 scripts/package_organic.py ../pacote-local`. Ele verifica a cópia descompactada sem contatar serviços. Não execute o publicador sem argumentos.

Com Playwright instalado, rode `node scripts/qa/audit-canais.cjs` e `node scripts/qa/audit-consent.cjs`. As duas verificações interceptam as solicitações do navegador. Os testes de tela cobrem seis alvos por tamanho em oito tamanhos. Os ensaios verificam a prioridade de campanhas explícitas, a revogação e a ausência de URL de origem bruta.

## Escopo da leitura em produção

Foram conferidos por GET os 61 endereços do sitemap, 12 recursos e 4 respostas de serviço. A rota desativada do Instagram devolveu 404 sem cache como esperado. As duas funções comerciais constaram do deploy. A consulta de saúde confirmou disponibilidade de armazenamento. Essa verificação não grava formulários, não envia mensagens e não demonstra atendimento de clientes. O processo recompilou as funções. Os hashes dos binários diferem dos anteriores, embora as fontes dos módulos no pacote tenham sido preservadas.

O sinal opcional `entry_channel` registra apenas o domínio reconhecido como categoria em uma visita elegível sem marcação explícita. É um indício de referência e não comprova busca orgânica ou campanha. Para a avaliação de tráfego, use a janela a partir da publicação, em separado da versão anterior.

## Operação

A configuração continua manual. Não republique esta versão se ela já estiver ativa. Antes de uma nova entrega, renove o identificador de referência do publicador, confira o conteúdo ativo, os destinos das funções e os testes do pacote. A reversão manual na Netlify exige verificar o deploy anterior e as funções após a troca. Nenhum histórico de dados deve ser restaurado automaticamente.
