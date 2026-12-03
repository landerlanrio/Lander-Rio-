# Auditoria técnica de 3 de dezembro de 2026

A origem HTTPS do checkout é `landerlanrio/Lander-Rio-`. O commit local de partida coincidiu com o SHA anunciado por `refs/heads/main`. A árvore estava limpa e os testes iniciais do site e da captação passaram. A branch de trabalho é `audit/website-engineering-2026`. Os três anexos recebidos tinham o mesmo SHA-256.

## Componentes e fronteiras verificadas

| Componente | Responsabilidade e verificação |
|---|---|
| `site/` | HTML estático e scripts progressivos, utilitários de treino e dieta e diretórios editoriais. Manifestos sobrepostos preservam a cadeia de hashes. O build verifica HTML, CSS, sitemap, JSON e entrega HTTP do diretório. |
| `commercial-capture/`, `netlify/functions/`, `supabase/functions/` | Entrada HTTP, validação, fila durável e consulta autenticada. Duas implementações de QA exercitam a interface com SQLite e o caminho empacotado com PostgREST/PostgreSQL. |
| `site/assets/`, `revenue-intelligence/` | Atribuição, preferências, mensuração e reconciliação. Os contratos separam clique, protocolo salvo e sincronização no CRM. |
| `integrations/snake-rush/` | O snippet tem implantação própria na hospedagem. Renderizar o checkout local não comprova que o snippet ativo no domínio corresponde ao versionado. |
| `scripts/`, `.github/workflows/` | Python verifica a integridade e a indexabilidade. Node executa contratos e o Playwright exercita o navegador. Os workflows versionados têm permissões de leitura e publicam artefatos de teste. |

## Decisões de implementação

Mantivemos a geração estática, a separação da fila comercial e o mecanismo de overlays. A candidata tem versão própria em `release.json`, escopo de validação local e proveniência a partir do commit inicial. O manifesto novo registra o digest anterior e o atual dos arquivos alterados. Os manifestos históricos continuam disponíveis para comparação.

A verificação HTTP passou a percorrer todo o HTML, comparar os bytes com o arquivo esperado e exigir tipo HTML nas páginas. Ela exige 404 para um destino inexistente no servidor estático. O teste anterior aceitava qualquer corpo não vazio com 200 nas 30 rotas amostradas. A matriz de layout e axe passa a rodar também no fluxo comercial isolado do CI.

As intervenções nos menus, medição, recursos da primeira tela e limites da API derivam de falhas específicas ou medições repetidas. O inventário de integridade abrange a árvore pública inteira. A inspeção de interação e a análise de desempenho usam amostras documentadas. Perfil de heap em sessão prolongada, navegação com leitores de tela reais, experiência de usuários recorrentes, taxa de conversão e latência de rede da operação hospedada permanecem sem medições representativas.

## Integrações e requisitos de liberação

Os testes usam dados fictícios. A infraestrutura hospedada exige destino de homologação confirmado e acesso de operador a Netlify e Supabase. O checkout inclui um exemplo de alvo, e a execução local não forneceu uma configuração confirmada para esta candidata. Produção, mensageria, cobrança, recuperação de backups reais e entrega de eventos em propriedades externas ficam fora do resultado local.

[Achados por prioridade](CHANGELOG.md) · [Testes](TEST-RESULTS.md) · [Segurança](SECURITY-REPORT.md) · [Desempenho](PERFORMANCE-REPORT.md) · [SEO e GEO](SEO-REPORT.md) · [Experiência e teclado](UX-RESULTS.md) · [Analytics](ANALYTICS.md) · [Rollback](ROLLBACK.md)
