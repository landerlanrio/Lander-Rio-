# LANDER RIO · decisão de liberação

**A publicação em produção foi autorizada. O ensaio hospedado da candidata ainda está pendente.** Na última consulta, produção e homologação serviam a revisão anterior. Os dois serviços responderam ao teste de saúde com projetos de banco distintos e envio externo desativado. A promoção de `website-release-20261203` depende de acesso operacional a Netlify e Supabase, confirmação do artefato exato em homologação, gravação com dados fictícios e recuperação dos respectivos protocolos.

| Etapa | Pontuação de aceitação |
|---|---:|
| Base da auditoria, `9da1c86` | 62,38/100 |
| Auditoria integrada pelo PR 34 | 75,50/100 |
| Candidata de publicação, `website-release-20261203` | **77,00/100** |

O ganho de 1,50 ponto da candidata vem da melhora no LCP de laboratório. As medianas de Performance móvel com gzip foram **97 na home, 97 no varejo e 98 na Enciclopédia**. Na home, as três execuções deram 44, 97 e 97 pontos. Os LCPs foram 5.471, 2.414 e 2.500 ms (arredondados). A mediana exata foi 2.499,94 ms. O varejo teve LCP mediano de 2.220 ms e a Enciclopédia, de 1.967 ms. As nove medições ficaram dentro da meta de CLS. A execução com 44 pontos e as oscilações de LCP limitam a aprovação dos critérios de desempenho. O p75 dos usuários reais continua indisponível. [Pontuação e critérios](SCORECARD.md) · [Home](evidence/release-performance-home.json) · [Varejo e Enciclopédia](evidence/release-performance-routes.json)

A consulta de produção validou **106 URLs canônicas**, com 59 presentes no sitemap e 47 com exclusão intencional. Dos 19 aliases, 17 redirecionaram, e dois jurídicos apontaram para a canônica no HTML. Um caminho inexistente recebeu 404. Os 106 HTML públicos incluíam o snippet do Snake Rush. O manifesto histórico da atribuição do Google foi restaurado com o mesmo SHA-256 do arquivo hospedado. [Verificação pública](LIVE-VERIFICATION.md)

O PR 34 já havia corrigido a navegação por teclado, o tratamento do consentimento e a validação da captação. Naquela auditoria, a suíte com PostgreSQL passou em 56 testes, a jornada isolada passou em 20 cenários de navegador e o CI cobriu 189 combinações de rota, largura e motor. A rodada de publicação acrescentou verificação de identidade da versão antes de qualquer envio sintético ao destino hospedado. A entrega ao operador e a versão efetivamente ativa das funções permanecem pendentes na candidata. [Testes da auditoria](TEST-RESULTS.md) · [Entrega para publicação](RELEASE-20261203.md) · [Rollback](ROLLBACK.md)
