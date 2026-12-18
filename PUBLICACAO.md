# LANDERLAN RIO | Atendimento, busca orgânica e guias de treino

Candidata local `lander-rio-20261217-organico-v1`. Origem em `db6849e4bf528d40d2048fb2f0bc91e9bc885afd` da main. A versão anterior `lander-rio-20261217-perfis` corresponde aos arquivos estáticos conferidos no pacote de produção `6b241659826672a074a43b24`. Não houve operação de publicação com esta candidata. Uma nova decisão é necessária para liberar qualquer prévia remota ou publicação.

O perfil e o assunto acompanham as mudanças de canal em /atacado/ e /varejo/. O guia de descanso mantém o acesso à ficha, ao diário, ao início e às preferências de privacidade. O campo contact_path distingue percurso direto, uso anterior de treino ou dieta e percurso desconhecido. Veja docs/RECONCILIACAO-ATENDIMENTO.md. Apenas confirmação de nova gravação deve contar como commercial_request_saved. Recuperação de protocolo mantém o sucesso para o visitante sem gerar outro evento.

Preservar as 16 marcas, as 12 fichas de King Pharma e Alpha Pharma Healthcare e o noindex dos dois perfis em revisão.

Para atualizar o conteúdo, edite os dois registros em content/brands.json, rode `python3 scripts/build_review_profiles.py` e confira os resumos e as palavras de busca no diretório e na página inicial. Atualize os hashes da versão. Rode `python3 scripts/test_brand_profiles.py` e `python3 scripts/test_universe.py`. Teste as três linhas, as fontes numeradas e as quatro perguntas em cada perfil, com e sem JavaScript.

Os atalhos antigos `/90` e `/90/` devem responder com 302 em uma única etapa para `/conteudos/descanso-entre-series-hipertrofia/`. Os links internos apontam diretamente para o guia. A seção interativa e os arquivos do cronômetro foram removidos. Preserve o artigo, os links externos já compartilhados e o endereço canônico. Antes de qualquer operação remota, confirme a autorização específica. Após eventual publicação autorizada, valide as duas respostas HTTP e o destino no domínio oficial.

## Revisão orgânica de 17/12
A edição consolida o atendimento v3, a revisão de ficha e RIR, a retirada do cronômetro e os ajustes de busca. O conteúdo que vale para entrega está nos HTMLs estáticos. Os geradores históricos de perfis e de artigos produzem versões anteriores de algumas páginas. Não os execute como etapa automática de publicação. Ao usá-los em desenvolvimento, trabalhe em uma cópia e reconcilie diferenças com o HTML mantido.

Para validar em ambiente isolado, rode `bash tests/validar.sh` com Chromium e Playwright disponíveis. Mantenha a pasta de resultados fora de site/. Confira nos testes locais o acesso à ficha e ao diário, os atalhos antigos, a compra a granel, as embalagens inteiras e o aviso de privacidade. O cálculo de compras fica no navegador e não altera a classificação de uso dos planejadores.

A simulação sem rede comparou os arquivos com a base indicada e chegou a dez mudanças entre 32 rotas monitoradas pelo IndexNow. O resultado operacional dependerá das assinaturas vigentes. Mantenha o limite configurado, a lista de exclusões e o consentimento. Nenhuma notificação a buscadores foi executada. A configuração do campo contact_path no GA4 já foi confirmada e não deve ser repetida.

## Conferência
Antes de publicar, execute também `node --test scripts/guia-descanso.test.cjs scripts/posthog-web.test.cjs`. Faça a checagem do celular em 320 e 390 px e em computador. Verifique também a opção sem JavaScript. Preserve a pasta de recibos das versões anteriores.


1. Rode a partir da raiz do projeto, com Python 3.12 e Node 24. Execute `python3 scripts/publicar.py --local`, `python3 scripts/verify_site.py`, `python3 scripts/audit_indexability.py`, `python3 scripts/smoke_http.py` e `python3 scripts/test_publicar.py`. O último comando simula a Netlify sem enviar arquivos. A execução de `publicar.py` sem argumentos agora valida localmente.
2. Confira a versão em https://landerrio.com.br/release.json e o [deploy de referência](https://app.netlify.com/projects/lander-rio-oficial/deploys/6b241659826672a074a43b24). Se a candidata já estiver publicada, encerre. Se a base mudar, reconcilie as diferenças antes de prosseguir.
3. O projeto usa o netlify.toml da raiz, site/ como pasta pública, netlify/functions/ para commercial-health e commercial-lead e os módulos de commercial-capture/ importados pelas funções. O diretório público isolado não inclui as funções. O gerador histórico build_universe.py não é uma etapa da publicação. Mantenha a configuração de ambiente existente fora do pacote e preserve a separação entre prévia e produção.

## Promoção manual

Com Netlify CLI autenticada no projeto lander-rio-oficial e crédito disponível, `python3 scripts/publicar.py --publicar` realiza as verificações de origem, cria uma prévia, compara os arquivos e as funções e promove uma vez. Para conferir exclusivamente uma prévia remota, use `--previa`. Evite repetições. A pasta .lr-operacao guarda o recibo local e deve permanecer privada. O processo não muda chaves, cadastros, banco, DNS ou integrações.

Confira os três endereços antigos, o menu de celular, os dois perfis de atendimento e as três consultas de saúde. Confira a política de privacidade e os eventos por versão, sem enviar dados de teste para produção. A API antiga de Instagram deve continuar em 404.

Se houver falha, confira o ID ativo. Para corrigir uma publicação defeituosa, prepare uma nova versão corrigida sobre o estado em produção, repita as validações e preserve o histórico. Não restaure dados do banco nem limpe o armazenamento dos visitantes.
