# LANDER RIO · decisão de liberação

**Manter a candidata em revisão.** O site e a captação passaram nos testes locais, inclusive com a função Netlify empacotada gravando em PostgreSQL. A meta móvel de desempenho, o ensaio hospedado da candidata e a autorização para produção continuam pendentes.

A pontuação ponderada de aceitação dos critérios passou de **62,38 para 75,50 em 100**. A matriz reserva zero ponto para verificações sem evidência. As maiores diferenças vieram do controle de dependências, do uso do teclado e do tratamento de consentimento. [Critérios, pesos e cálculo](SCORECARD.md)

| Resultado verificável | Antes | Depois |
|---|---:|---:|
| Alertas npm na ferramenta de homologação | 3 | 0 |
| Solicitações e comportamento do backend, suíte com PostgreSQL | 55 aprovados | 56 aprovados |
| Cenários comerciais de navegador na infraestrutura isolada | 19 aprovados | 20 aprovados |
| Cobertura HTTP dos caminhos estáticos no smoke | 30 respostas verificadas | 111 verificadas byte a byte e um 404 esperado |
| Mediana de Performance móvel na home, para três navegações locais frias | 75 | 77 |
| Transferência na home, mediana local | 861,2 KiB | 797,9 KiB |
| Destinos do sitemap alcançáveis pela home | 59 de 59 | 59 de 59 |

A correção do menu permite que um usuário de teclado saia da navegação e veja o CTA em foco. Na Enciclopédia, o primeiro link passou a receber foco ao abrir o menu. Após a revogação do consentimento em outra aba, a instrumentação também descarta o identificador e a atribuição antigos. Os casos de recuperação comercial confirmam que a repetição de um envio preserva um único protocolo.

As três páginas medidas atingiram a meta laboratorial de CLS. No mesmo perfil móvel, a home e a Enciclopédia ficaram abaixo de 95 em Performance, e as três rotas ficaram acima de 2,5 s em LCP. O CI passou nas 189 combinações de navegador, rota e largura usando Chromium, Firefox e WebKit. A política de rede impediu a leitura direta do domínio publicado. Também faltam dados de campo. Nenhum resultado local atesta indexação no Google, entrega de atendimento ou conversão em venda.

A revisão de produção requer homologação da revisão exata com destino isolado, verificação de CDN, permissões e integrações e autorização específica de publicação. O repositório e o histórico de deploy têm identificadores distintos. [Auditoria técnica](TECHNICAL-AUDIT.md) · [Testes](TEST-RESULTS.md) · [Performance](PERFORMANCE-REPORT.md) · [Capturas comparativas](UX-RESULTS.md) · [Rollback](ROLLBACK.md)
