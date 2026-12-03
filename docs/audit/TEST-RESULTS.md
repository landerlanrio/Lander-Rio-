# Resultados de validação

A base é `9da1c86582fc3ccab1e2e28704483dba8e071783`. As medições da instância local foram feitas com Python 3.12, Node 24, Chromium 156 e Playwright 1.58.2.

| Verificação | Base | Candidata | Evidência |
|---|---:|---:|---|
| Build e integridade do site | 106 HTML, 320 hashes | 106 HTML, 320 hashes | [Saída do verificador](evidence/integrity.json) |
| Smoke HTTP local | 30 respostas com corpo | 111 respostas comparadas byte a byte e um 404 esperado | [Por rota](evidence/http.json) |
| Suíte Node do quality gate | 236 aprovados, 7 pulados | 238 aprovados, 7 pulados | [Resumo das suítes](evidence/suites.json) |
| Backend com PostgreSQL e função empacotada | 55 aprovados | 56 aprovados | [Comparativo com os serviços ativos](evidence/postgres.json) |
| Jornada comercial no Chromium com PostgreSQL | 19 aprovados | 20 aprovados | [Comparativo com os serviços ativos](evidence/postgres.json) |
| Jornada comercial no Chromium com SQLite | 19 aprovados | 20 aprovados | [Casos da candidata](evidence/commercial-browser-local.json) |
| Matriz responsiva de sete páginas | 63 combinações | 63 combinações | [Antes](evidence/layout-before.json) · [Depois](evidence/layout-after.json) |
| Axe local a 390 e 1440 px, sete páginas | 14 execuções | 14 execuções | Matrizes acima, campo `violations` |
| Suítes Python selecionadas | Gates da base aprovados | 69 aprovados, 1 pulado | [Resumo das suítes](evidence/suites.json) |
| Registro de treino após falha | 6 cenários | 6 cenários | `node scripts/test_workout_registration_retry.mjs` |
| Consentimento e atribuição | Falha reproduzida ao retornar a uma aba | Fluxo passou com transporte interceptado | [Evidência do navegador](evidence/consent-browser.json) |

As sete omissões em Node dependem de banco e pacote ativos. O executor PostgreSQL/PostgREST exercitou esses caminhos separadamente. No Python, a comparação com uma pasta histórica de empacotamento exige uma cópia local opcional daquela candidata. O teste de hashes da árvore atual passou. Os 33 testes de mensuração fazem parte da suíte Node acima.

Para repetir o build, execute na raiz `python3 scripts/verify_site.py && python3 scripts/smoke_http.py`. A lista de comandos das suítes está em [CI](../../.github/workflows/ci.yml). A homologação com banco segue o [procedimento de execução](../commercial-capture/REMOTE_CI.md). Para repetir a matriz com o servidor de QA SQLite na porta 3100, execute o comando abaixo com as ferramentas do ambiente instaladas.

```sh
NODE_PATH=/workspace/lander-commercial-tools/node_modules LR_QA_CHROMIUM_EXECUTABLE=/usr/bin/chromium node scripts/qa/audit-layout.cjs /tmp/lander-layout
```

Os testes dependentes da CDN, integrações hospedadas e dados de campo continuam pendentes. As diferenças de navegador e os limites das ferramentas automáticas constam no [relatório de UX](UX-RESULTS.md).

## GitHub Actions

O quality gate passou e o runner de homologação completou o empacotamento, a persistência em PostgreSQL, os testes comerciais e o cleanup. No mesmo job, a matriz percorreu sete rotas e nove larguras em Chromium, Firefox e WebKit, com axe em duas larguras por rota. São 189 combinações e 42 execuções de axe na candidata. O executor encerra com falha em caso de overflow, erro JavaScript não tratado, resposta inesperada ou violação automática detectada. O GitHub confirmou o upload dos artefatos; o proxy desta máquina recusou o download do ZIP. A confirmação remota vem do estado das etapas no GitHub e dos critérios de saída do código executado. [Etapas confirmadas](evidence/cross-browser.json) · [Execução e artefatos](https://github.com/landerlanrio/Lander-Rio-/actions/runs/47087108689)

## Nova rodada local da candidata `website-release-20261203`

A integridade passou para 327 hashes, 106 páginas HTML, 5.116 referências locais em HTML e 59 URLs do sitemap. O smoke HTTP confrontou os corpos em 111 rotas e confirmou um 404. As suítes Python executaram 70 casos, com uma omissão condicional. A rodada Node passou em 239 casos e omitiu sete que dependem do banco isolado. Os seis cenários de recuperação de cadastro passaram. O CSS gerado para a home corresponde às folhas de origem. As verificações no ambiente hospedado dependem do deploy no projeto reservado. [Entrega da revisão](RELEASE-20261203.md)
