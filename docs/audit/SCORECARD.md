# Matriz de aceitação da candidata

A nota expressa a cobertura dos critérios abaixo no escopo auditado. Cada dimensão tem quatro critérios de mesmo peso. Aprovado (A) vale 2,5, parcialmente aprovado (P) vale 1,25, reprovado (R) ou não verificado (NV) vale zero. Uma verificação parcial exige evidência de execução. Um resultado sem medição vale zero para cobertura, mas não comprova defeito. O total em 100 é a soma de peso × nota / 10.

| Dimensão | Peso | Critérios em ordem |
|---|---:|---|
| Arquitetura | 10 | Build e integridade, separação de componentes, testes de contratos, revisão de manutenção |
| Performance | 12 | Performance móvel ≥95 nas rotas amostradas, LCP de laboratório ≤2,5 s, CLS de laboratório ≤0,1, CWV de campo p75 |
| SEO | 12 | Política das 106 páginas, sitemap e canonical, referências e metadados, indexação observada na busca |
| GEO e AEO | 4 | Estrutura de títulos, fontes e autoria, dados estruturados coerentes, descoberta observada |
| Design | 10 | Identidade e ativos, hierarquia e legibilidade, consistência entre jornadas, revisão de capturas |
| UX | 10 | Navegação principal, descoberta e busca, formulários e estados de erro, recuperação em falha |
| Jornada comercial | 6 | Varejo e atacado, protocolo idempotente, persistência e conflito, entrega hospedada ao operador |
| Responsividade | 6 | Nove larguras, ausência de overflow na amostra, interação mobile, cobertura entre motores |
| Segurança | 12 | Varredura de segredos, controles de acesso e validação, dependências auditadas e tratadas, configuração efetiva hospedada |
| Acessibilidade | 6 | Axe na amostra, teclado e foco, formulários e anúncios de estado, validação assistiva manual |
| Analytics | 5 | Consentimento, minimização, atribuição e deduplicação, recebimento em propriedade real |
| Infraestrutura | 4 | Build reproduzível, serviços locais, homologação hospedada, rollback documentado |
| QA | 3 | Testes de regressão, smoke HTTP com identidade de conteúdo, fluxo comercial no navegador, matriz de evidências reproduzível |

## Resultado

As letras seguem a ordem dos quatro critérios definidos acima. A candidata incorpora o PR 34. A tabela mantém a evidência da auditoria anterior para os critérios preservados e incorpora medições específicas de `website-release-20261203`. A matriz de três motores corresponde ao CI da auditoria identificada em TEST-RESULTS.md. Uma nota 10 indica que os quatro critérios operacionais foram satisfeitos no recorte da linha. A amostra, as fontes e as pendências limitam sua generalização.

| Dimensão | Base da auditoria | Auditada (PR 34) | Candidata de publicação | Notas /10 (base → auditada → candidata) | Evidência ou limite |
|---|---|---|---|---|---|
| Arquitetura | A A A P | A A A P | A A A P | 8.75 → 8.75 → 8.75 | Integridade e separação entre site, função e fila. Revisão de manutenção concentrada nos caminhos exercitados. |
| Performance | P R A NV | P R A NV | P P A NV | 3.75 → 3.75 → 5 | Três rotas com mediana ≥95 sob gzip. Sete de nove execuções atingiram 95 e oito atingiram LCP ≤2,5 s. A mediana da home ficou a 0,06 ms do limite. Todas atenderam a CLS. Sem p75 de campo. |
| SEO | P A A NV | A A A NV | A A A NV | 6.25 → 7.5 → 7.5 | 106 URLs em produção aprovadas na verificação pública de HTTP, canônica, sitemap e diretivas. Dados de cobertura da busca continuam indisponíveis. |
| GEO e AEO | A P P NV | A P P NV | A P P NV | 5 → 5 → 5 | Datas de revisão alinhadas em seis guias. Autoria editorial e cobertura das entidades continuam parciais. |
| Design | A P P A | A P P A | A P P A | 7.5 → 7.5 → 7.5 | Sete primeiras telas móveis inspecionadas. Aplicação e julgamento visual fora da amostra permanecem parciais. |
| UX | P A A A | A A A A | A A A A | 8.75 → 10 → 10 | O percurso pelo menu móvel agora permite ver e alcançar o próximo destino nas rotas exercitadas. |
| Jornada comercial | A A A NV | A A A NV | A A A NV | 7.5 → 7.5 → 7.5 | Dois perfis, protocolo e persistência verificados em QA isolado. |
| Responsividade | A A A NV | A A A A | A A A A | 7.5 → 10 → 10 | Nove larguras e interações no Chromium. A matriz da candidata passou também no Firefox e WebKit do CI. |
| Segurança | A P R NV | A A A NV | A A A NV | 3.75 → 7.5 → 7.5 | Validação da entrada, transporte autenticado e auditoria de dependências exercitados no repositório. Cabeçalhos do domínio atual confirmados. A configuração efetiva da candidata nos provedores aguarda deploy. |
| Acessibilidade | A R A NV | A A A NV | A A A NV | 5 → 7.5 → 7.5 | Axe e formulários passaram. Percursos críticos de teclado reprovados na base passaram após correção. |
| Analytics | P A P NV | A A A NV | A A A NV | 5 → 7.5 → 7.5 | Revogação e versão do evento corrigidas no cliente. |
| Infraestrutura | A A NV P | A A NV A | A A NV A | 6.25 → 7.5 → 7.5 | Build, serviços locais e rollback documentados. A homologação ativa respondeu com versão anterior. Deploy da revisão exata e vínculo com os provedores estão pendentes. |
| QA | A R A P | A A A A | A A A A | 6.25 → 10 → 10 | Atribuição correta de conteúdo e 404 passam a ser exigidos no smoke. Matriz de layout passou a ter comando reproduzível e etapa no CI. |

**Pontuação ponderada em 100.** A base obteve 62,38, a revisão do PR 34 obteve 75,50 e a candidata de publicação obteve 77,00. A diferença de 1,50 ponto vem do LCP de laboratório, que passou de reprovado a parcialmente aprovado (12 × 1,25 ÷ 10). Mantivemos a aprovação parcial em Performance pela variabilidade observada. Os GET públicos confirmaram a infraestrutura ativa e seu SEO técnico. A rubrica reserva a cobertura de busca e a validação hospedada da candidata para evidências próprias.

Os pesos somam 100%. A pontuação não substitui os critérios obrigatórios de liberação. [Testes por suíte](TEST-RESULTS.md) · [Home da candidata](evidence/release-performance-home.json) · [Demais rotas](evidence/release-performance-routes.json) · [Domínio publicado](LIVE-VERIFICATION.md)
