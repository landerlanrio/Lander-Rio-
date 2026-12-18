# LANDERLAN RIO | Atendimento, busca orgânica e guias de treino

## Candidata de 18/12/2026

A versão local `lander-rio-20261218-seo-home-v1` parte da main em `7075885bd80fbd62eaf93f221c03a6e27978e7bb`. A árvore pública de origem é `e244566dbd45bd1e7489b1d7ad5fb46403dab601`. Segundo o registro v9 da sincronização de 17/12, a referência anterior é `lander-rio-20261217-organico-v1`, publicada como `6b249162c7cd8338ac0655b2`. O domínio e o painel da hospedagem não foram consultados para esta entrega. O identificador em scripts/publicar.py usa a última referência documentada. Uma eventual liberação exige autorização específica e nova conferência da base.

O escopo termina nos arquivos e testes locais. Não iniciar prévia remota, publicação, notificação a buscadores ou automação pela preparação desta versão. Os procedimentos remotos ao final são apenas a referência operacional para uma decisão futura.

- 21 páginas revisadas e um guia novo em `/conteudos/calistenia-rio-de-janeiro/`. O caderno de hipertrofia regional mantém o HTML original. A busca interna e um link do caderno de agachamento dirigem o leitor até ele.
- 80 consultas e seus destinos em `tests/busca-80.json`. As 10 consultas de calistenia, praia e peso corporal passaram do planejador para o novo guia com link de volta. As buscas locais por academias levam a critérios de escolha, sem afirmar que a empresa administra unidades ou oferece aulas nesses bairros.
- Três contas feitas no navegador. A de tempo desconta ida, volta e reserva. A de proteína divide um total informado pelo peso. A de força estima a carga de uma repetição pela fórmula de Brzycki entre 2 e 10 repetições. As três têm exemplos estáticos. Nenhuma envia valores, define metas ou grava entradas.
- 112 páginas HTML, 62 URLs no sitemap e 50 páginas mantidas fora da indexação. A data de modificação indica edição local. Foram preservadas as datas de publicação e a política anterior para os endereços existentes.
- O identificador de versão foi atualizado nas rotas instrumentadas. As regras de consentimento e os eventos permaneceram iguais. O guia novo não carrega as tags de medição. O rodapé abre as preferências na página de privacidade.
- A referência de empacotamento passou a usar o nome desta candidata. O arquivo gerado por `scripts/package_organic.py` é reduzido e não contém todas as suítes de teste. Para revisar o código, use a cópia do projeto ou o patch na base indicada.

## Home integrada

A abertura traz a fotografia de treino do Good Vito enviada após a primeira proposta (revisão visual treino-02). Somente as quatro versões preparadas para a web foram adicionadas ao site. O HTML de referência foi conciliado com a edição de SEO. No celular, o enquadramento aproxima o atleta. A camada de contraste sobre a camiseta usa CSS e preserva a fotografia em navegadores sem suporte. A nova data de modificação da home e a data do destaque do guia de descanso refletem as edições de 18/12. O identificador de versão e a chave de cache do script de medição foram sincronizados sem alterar a coleta. As demais imagens da galeria, preferências de privacidade, canais e endereços foram mantidos. Os dois retratos complementares não fazem parte do site.

Em celulares baixos com o aviso aberto, o título usa uma linha quando há espaço. Nos tablets estreitos, o indicador ocupa menos largura. A versão sem o aviso mantém o enquadramento original. A busca da home segue a matriz de 80 destinos dos artigos e das duas áreas da Enciclopédia. Se uma seção mudar de endereço, concilie os destinos em tests/busca-80.json, site/assets/flagship-reference-rc6.js e site/enciclopedia/assets/acervo.js. Revise as chaves de cache e o manifesto. A suíte valida as quatro entradas e o retorno aos links padrão.

Antes de eventual publicação, confirmar a autorização comercial para a fotografia e a imagem do atleta. Nenhum direito adicional é concedido por esta entrega.

## Validação desta edição

Com as dependências de teste disponíveis, use `CHROMIUM=/caminho/do/chromium bash tests/validar.sh`. A opção `--local` no verificador não utiliza rede. As verificações `python3 -B tests/busca_rio.py` e `python3 -B tests/seo_rio.py` usam Python com Playwright e interceptam as requisições. A variável `GUIAS_CAPTURAS` aceita uma pasta de imagens fora de site/. O verificador de publicação usa respostas simuladas nos testes. Assegure que o diretório de resultados e os relatórios fiquem fora da pasta pública.

## Requisitos preservados

O perfil e o assunto acompanham as mudanças de canal em /atacado/ e /varejo/. O guia de descanso mantém o acesso à ficha, ao diário, ao início e às preferências de privacidade. O campo contact_path distingue percurso direto, uso anterior de treino ou dieta e percurso desconhecido. Veja docs/RECONCILIACAO-ATENDIMENTO.md. Apenas confirmação de nova gravação deve contar como commercial_request_saved. Recuperação de protocolo mantém o sucesso para o visitante sem gerar outro evento.

Preservar as 16 marcas, as 12 fichas de King Pharma e Alpha Pharma Healthcare e o noindex dos dois perfis em revisão.

Para atualizar o conteúdo, edite os dois registros em content/brands.json, rode `python3 scripts/build_review_profiles.py` e confira os resumos e as palavras de busca no diretório e na página inicial. Atualize os hashes da versão. Rode `python3 scripts/test_brand_profiles.py` e `python3 scripts/test_universe.py`. Teste as três linhas, as fontes numeradas e as quatro perguntas em cada perfil, com e sem JavaScript.

Os atalhos antigos `/90` e `/90/` devem responder com 302 em uma única etapa para `/conteudos/descanso-entre-series-hipertrofia/`. Os links internos apontam diretamente para o guia. A seção interativa e os arquivos do cronômetro foram removidos. Preserve o artigo, os links externos já compartilhados e o endereço canônico. Antes de qualquer operação remota, confirme a autorização específica. Após eventual publicação autorizada, valide as duas respostas HTTP e o destino no domínio oficial.

## Histórico da revisão orgânica de 17/12
A edição consolida o atendimento v3, a revisão de ficha e RIR, a retirada do cronômetro e os ajustes de busca. O conteúdo que vale para entrega está nos HTMLs estáticos. Os geradores históricos de perfis e de artigos produzem versões anteriores de algumas páginas. Não os execute como etapa automática de publicação. Ao usá-los em desenvolvimento, trabalhe em uma cópia e reconcilie diferenças com o HTML mantido.

Para validar em ambiente isolado, rode `bash tests/validar.sh` com Chromium e Playwright disponíveis. Mantenha a pasta de resultados fora de site/. Confira nos testes locais o acesso à ficha e ao diário, os atalhos antigos, a compra a granel, as embalagens inteiras e o aviso de privacidade. O cálculo de compras fica no navegador e não altera a classificação de uso dos planejadores.

A simulação sem rede comparou os arquivos com a base indicada e chegou a dez mudanças entre 32 rotas monitoradas pelo IndexNow. O resultado operacional dependerá das assinaturas vigentes. Mantenha o limite configurado, a lista de exclusões e o consentimento. Nenhuma notificação a buscadores foi executada. A configuração do campo contact_path no GA4 já foi confirmada e não deve ser repetida.

## Conferência para uma liberação futura e autorizada
Antes de publicar, execute também `node --test scripts/guia-descanso.test.cjs scripts/posthog-web.test.cjs`. Faça a checagem do celular em 320 e 390 px e em computador. Verifique também a opção sem JavaScript. Preserve a pasta de recibos das versões anteriores.


1. Rode a partir da raiz do projeto, com Python 3.12 e Node 24. Execute `python3 scripts/publicar.py --local`, `python3 scripts/verify_site.py`, `python3 scripts/audit_indexability.py`, `python3 scripts/smoke_http.py` e `python3 scripts/test_publicar.py`. O último comando simula a Netlify sem enviar arquivos. A execução de `publicar.py` sem argumentos agora valida localmente.
2. Confira a versão em https://landerrio.com.br/release.json e o [deploy de referência](https://app.netlify.com/projects/lander-rio-oficial/deploys/6b249162c7cd8338ac0655b2). Se a candidata já estiver publicada, encerre. Se a base mudar, reconcilie as diferenças antes de prosseguir.
3. O projeto usa o netlify.toml da raiz, site/ como pasta pública, netlify/functions/ para commercial-health e commercial-lead e os módulos de commercial-capture/ importados pelas funções. O diretório público isolado não inclui as funções. O gerador histórico build_universe.py não é uma etapa da publicação. Mantenha a configuração de ambiente existente fora do pacote e preserve a separação entre prévia e produção.

## Promoção manual após autorização específica

Com Netlify CLI autenticada no projeto lander-rio-oficial e crédito disponível, `python3 scripts/publicar.py --publicar` realiza as verificações de origem, cria uma prévia, compara os arquivos e as funções e promove uma vez. Para conferir exclusivamente uma prévia remota, use `--previa`. Evite repetições. A pasta .lr-operacao guarda o recibo local e deve permanecer privada. O processo não muda chaves, cadastros, banco, DNS ou integrações.

Confira os três endereços antigos, o menu de celular, os dois perfis de atendimento e as três consultas de saúde. Confira a política de privacidade e os eventos por versão, sem enviar dados de teste para produção. A API antiga de Instagram deve continuar em 404.

Se houver falha, confira o ID ativo. Para corrigir uma publicação defeituosa, prepare uma nova versão corrigida sobre o estado em produção, repita as validações e preserve o histórico. Não restaure dados do banco nem limpe o armazenamento dos visitantes.
