# SEO técnico e descoberta por sistemas de resposta

Em 3 de dezembro de 2026, a política local e os HTML concordavam nas 106 páginas do inventário. O sitemap principal contém as 59 URLs canônicas destinadas à indexação. As outras 47 têm exclusão intencional. Partindo da home e seguindo links HTML do próprio domínio, foi possível alcançar todas as 59 páginas indexáveis.

| Critério | Antes | Depois | Estado |
| --- | ---: | ---: | --- |
| URLs indexáveis no sitemap, sem duplicações | 59/59 | 59/59 | Aprovado |
| Páginas com exclusão intencional preservada | 47/47 | 47/47 | Aprovado |
| Rotas de confirmação corretamente identificadas como bloqueadas pelo verificador de rastreamento | 0/2 | 2/2 | Aprovado |
| Guias com a revisão de 6 de novembro no texto visível, em `time` e em `Article.dateModified` | 0/6 | 6/6 | Aprovado |
| Canônicas, códigos HTTP e diretrizes no domínio publicado | Sem leitura inicial | 106/106 URLs verificadas | Aprovado |
| Aliases no domínio publicado | Sem leitura inicial | 17/19 redirecionam, 2 apontam a canônica no HTML | Parcialmente aprovado |
| Indexação observada no Google | Sem dados | Sem dados | Não verificado |

## Correções

**P2 · Interpretação do robots.txt.** O arquivo começava com uma permissão geral seguida por duas exclusões específicas. O interpretador Python usado pelo verificador parava na primeira regra aplicável e registrava ambas as confirmações como rastreáveis. Removemos o `Allow: /` redundante. As páginas de entrada continuam permitidas e as duas confirmações agora aparecem como bloqueadas também no relatório local. Um teste verifica as quatro rotas. O bloqueio de rastreamento é independente da diretiva HTML de exclusão do índice.

**P3 · Revisão editorial legível por máquina.** Seis guias exibiam a revisão editorial de 06/11/2026 em texto simples. Cada um agora expressa essa data também no atributo `datetime` e em `Article.dateModified`. O teste confere a equivalência com a data visível. As páginas são os guias sobre academia lotada, acompanhamento do progresso, alimento cru e cozido, leitura da ficha, organização da semana e RIR.

## Evidências locais

- **HTML e navegação.** Os 106 HTML passaram pela verificação de títulos e canônicas únicos, meta description, H1 único e sequência de headings. A verificação de links e fragmentos internos passou. No inventário complementar, as 106 páginas têm `lang`, cartão Twitter, `og:url` igual à canônica e nenhum elemento `img` sem atributo `alt`. A adequação editorial de cada descrição alternativa ainda admite revisão humana.
- **Dados estruturados.** 88 páginas incluem JSON-LD e 25 declaram um artigo. Os 12 cadernos relacionam o título ao H1 e a citação à fonte visível. Os testes também verificam posição e destino de breadcrumbs nas páginas de marcas e no acervo editorial selecionado. As consultas conferem a correspondência interna da fonte. A qualidade científica e a atribuição de autoria exigem revisão editorial. Nos 12 cadernos o nó Article não identifica um autor e a coleta não estabeleceu quem escreveu cada texto.
- **Produção e ferramentas externas.** Após a liberação de rede, as 106 URLs públicas responderam e passaram pelo gate de diretivas. O caminho inexistente devolveu HTTP 404. As versões de termos e privacidade com sufixo .html devolveram HTTP 200 com canônicas sem extensão. Cobertura real no índice, cliques, canibalização por consulta e citações em respostas de IA permanecem sem dados. [Verificação pública e comparação de versões](LIVE-VERIFICATION.md)

A auditoria de diretivas pode ser repetida com `python3 scripts/audit_indexability.py`. As regressões passaram em `python3 scripts/test_indexability.py` (11 testes), `python3 scripts/test_universe.py` (11) e `python3 scripts/test_integrity.py` (4).

[Diretivas por URL](evidence/indexability.json) · [Inventário de links e dados estruturados](evidence/seo-inventory.json)
