# Verificação pública de produção e homologação

Em 3 de dezembro de 2026, a partir de 08h05 de Brasília, consultas HTTPS de leitura confirmaram as diretivas das 106 páginas da produção. O artefato servido corresponde quase integralmente à árvore histórica `8cb0e1d` após descontar o snippet do Snake Rush inserido pelo Netlify. O identificador administrativo do deploy exige confirmação no histórico de publicação.

## Produção

| Verificação | Resultado observado |
| --- | --- |
| 106 canônicas | 106 respostas HTTP 200. Destinos finais e canônicas corretos. 59 páginas indexáveis e 47 com exclusão intencional. |
| Sitemap principal | Inventário público e política local coincidem nas 59 URLs. |
| 19 aliases em `site/_redirects` | 17 com um redirecionamento até o destino esperado, incluindo a regra com coringa. Termos e privacidade com extensão .html responderam diretamente com HTTP 200 e canônica sem extensão. |
| 404 | Um caminho inexistente recebeu HTTP 404. A rota explícita /404.html recebeu HTTP 200, como permite a política da página. |
| Transporte e cabeçalhos | Na home, HTTP/2 por HTTPS, verificação TLS do cliente concluída e HSTS de 31.536.000 segundos. A resposta incluiu CSP, nosniff, SAMEORIGIN, Permissions-Policy e Referrer-Policy. A inspeção usou o caminho de rede do ambiente. |
| Cache | A home respondeu com `public,max-age=0,must-revalidate`. Os cabeçalhos observados de JS e release estão na evidência por rota. |
| PageSpeed público | A API oficial devolveu HTTP 429 por limite de consultas diárias. Esta execução ficou sem os percentis 75 de campo para LCP, INP e CLS. |

Os dois aliases jurídicos constituem divergência entre a regra declarada e o comportamento hospedado. As duas versões entregam canônica coerente. A eficácia de indexação e o desempenho por consulta continuam dependentes de dados de Search Console. [Respostas e cabeçalhos](evidence/live-urls.json)

## Identificação do artefato

Foram consultados todos os caminhos estáticos do inventário combinado da base e da candidata. Os HTML foram lidos pela canônica. Os três arquivos de configuração de hospedagem foram excluídos da comparação de bytes. Houve 339 respostas HTTP 200 e um HTTP 404 para o manifesto exclusivo da candidata `manifest-website-audit-20261203.json`.

| Referência Git | Respostas idênticas nos 339 recursos | Correspondência após retirar o snippet exato do Snake Rush |
| --- | ---: | ---: |
| `8cb0e1d` | 233 | 338 |
| `df12a96` | 230 | 334 |
| Início da auditoria `9da1c86` | 221 | 296 |
| Candidata medida `debf1f3` | 216 | 285 |

Os 106 HTML continham a entrada v3 do Snake Rush. A segunda coluna de comparação remove exclusivamente a sequência literal de bytes da integração versionada. Para a referência `8cb0e1d`, o único arquivo restante foi a página do Radar. Os 47 bytes ausentes correspondem exatamente aos atributos `data-netlify='true'` e `netlify-honeypot='website'` do formulário. Esse resultado é compatível com o processamento do Netlify Forms e precisa ser considerado na comparação de um pacote anterior.

Entre a base `9da1c86` e o HTML servido, há diferenças no texto principal das duas páginas comerciais, treino, contato, Indufar, acervo de conteúdos e guia de procedência. Também há diferenças em JS, CSS e metadados de release. A página de treino apresenta diferença nos atributos básicos dos formulários. Os dois sitemaps e o robots.txt entregues correspondem em bytes a `8cb0e1d` e `9da1c86`. Um GET adicional ao manifesto histórico exclusivo de `df12a96` devolveu HTTP 404. O pacote da candidata deve ser reconciliado com as funções, formulários e configuração do deploy que o operador escolher como base. [Diferenças por caminho e revisão](evidence/hosted-differences.json)

Em uma consulta complementar, o manifesto histórico `manifest-ga4-attribution-20261202.json` respondeu HTTP 200. Ele estava fora do inventário original de 340 caminhos e foi restaurado na candidata. As cópias publicada, histórica (`8cb0e1d`) e restaurada têm o mesmo SHA-256, registrado na evidência. As contagens da tabela referem-se à candidata inicialmente medida.

## Homologação e alcance

O domínio de homologação comercial cadastrado no repositório devolveu HTTP 200 na home, no robots.txt, no JS de mensuração e no release.json. O robots.txt bloqueia rastreamento geral e a versão declarada é `commercial-capture-20261122`. Esses quatro GET demonstram acesso aos arquivos estáticos. O teste de gravação da candidata requer um deploy de homologação vinculado à revisão exata e um destino de armazenamento confirmado como isolado. [Evidência de homologação](evidence/live-urls.json)
