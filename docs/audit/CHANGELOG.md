# Alterações da candidata

| Prioridade | Mudança | Arquivos ou grupos principais |
|---|---|---|
| P1 | Corrigir versões transitivas sinalizadas na ferramenta de empacotamento e reprovar alertas altos ou críticos no CI | `scripts/commercial-homologation-tools/package*.json`, workflow comercial |
| P2 | Aplicar o limite em bytes durante a leitura da requisição e restringir redirecionamentos no transporte autenticado | Núcleo, pontes, armazenamento, reconciliação e testes em `commercial-capture/` |
| P2 | Fechar o menu ao sair com Tab e permitir alcançar os destinos da Enciclopédia pelo teclado | `experience-rc9.js`, `nav-v23-4.js`, teste de navegador comercial |
| P2 | Limpar sessão após perda de consentimento e corrigir a versão do artefato nos eventos | `measurement-v23-2.js`, testes de contrato e `scripts/qa/audit-consent.cjs` |
| P2 | Reduzir recursos baixados na primeira tela e estabilizar a geometria do hero móvel com o aviso de consentimento | Home, CSS da página, CSS de experiência e favicon |
| P2 | Corrigir a interpretação das duas rotas de confirmação pelo auditor de robots | `site/robots.txt`, teste de indexabilidade |
| P3 | Expressar a revisão visível de seis guias em HTML semântico e em JSON-LD | Seis páginas em `site/conteudos/`, teste editorial |
| P2 | Exigir a identidade dos arquivos servidos, o comportamento de rota inexistente e os contratos de layout no CI | `scripts/smoke_http.py`, `scripts/qa/audit-layout.cjs`, workflow comercial |
| P3 | Distinguir a candidata local da homologação histórica e preservar hashes anteriores | `site/release.json`, overlay da auditoria, verificador de integridade e teste de ancestralidade |

A lista exata de arquivos pode ser obtida com `git diff --name-status 9da1c86582fc3ccab1e2e28704483dba8e071783...HEAD` na branch de auditoria. Os relatórios em `docs/audit/` e as evidências em `docs/audit/evidence/` acompanham o código. [Rollback](ROLLBACK.md)
