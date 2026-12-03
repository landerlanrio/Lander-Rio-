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

As letras seguem a ordem dos quatro critérios definidos acima. Uma nota 10 indica que os quatro critérios operacionais foram satisfeitos no recorte da linha. A amostra, as fontes e as pendências limitam sua generalização.

| Dimensão | Antes | Depois | Nota inicial → final | Evidência ou limite |
|---|---|---|---|---|
| Arquitetura | A A A P | A A A P | 8.75 → 8.75 | Integridade e separação entre site, função e fila. Revisão de manutenção concentrada nos caminhos exercitados. |
| Performance | P R A NV | P R A NV | 3.75 → 3.75 | Uma de três rotas atendeu à meta de Performance. Nenhuma atingiu a mediana de LCP. Todas passaram em CLS. |
| SEO | P A A NV | A A A NV | 6.25 → 7.5 | O verificador agora interpreta as exclusões das duas páginas de confirmação. |
| GEO e AEO | A P P NV | A P P NV | 5 → 5 | Datas de revisão alinhadas em seis guias. Autoria editorial e cobertura das entidades continuam parciais. |
| Design | A P P A | A P P A | 7.5 → 7.5 | Sete primeiras telas móveis inspecionadas. Aplicação e julgamento visual fora da amostra permanecem parciais. |
| UX | P A A A | A A A A | 8.75 → 10 | O percurso pelo menu móvel agora permite ver e alcançar o próximo destino nas rotas exercitadas. |
| Jornada comercial | A A A NV | A A A NV | 7.5 → 7.5 | Dois perfis, protocolo e persistência verificados em QA isolado. |
| Responsividade | A A A NV | A A A A | 7.5 → 10 | Nove larguras e interações no Chromium. A matriz da candidata passou também no Firefox e WebKit do CI. |
| Segurança | A P R NV | A A A NV | 3.75 → 7.5 | Validação do corpo medida em bytes e chamadas autenticadas com destino fixo. Auditoria npm passou após atualização. |
| Acessibilidade | A R A NV | A A A NV | 5 → 7.5 | Axe e formulários passaram. Percursos críticos de teclado reprovados na base passaram após correção. |
| Analytics | P A P NV | A A A NV | 5 → 7.5 | Revogação e versão do evento corrigidas no cliente. |
| Infraestrutura | A A NV P | A A NV A | 6.25 → 7.5 | Existia procedimento de rollback de deploy. Agora há também rollback específico da branch e da candidata. |
| QA | A R A P | A A A A | 6.25 → 10 | Atribuição correta de conteúdo e 404 passam a ser exigidos no smoke. Matriz de layout passou a ter comando reproduzível e etapa no CI. |

**Pontuação ponderada de cobertura e aceitação: 62.38/100 → 75.50/100.**

Os pesos somam 100%. A pontuação não substitui os critérios obrigatórios de liberação. [Testes por suíte](TEST-RESULTS.md) · [Medições repetidas](PERFORMANCE-REPORT.md) · [Relatório técnico](TECHNICAL-AUDIT.md)
