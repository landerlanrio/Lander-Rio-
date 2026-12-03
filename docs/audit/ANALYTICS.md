# Consentimento, atribuição e eventos

No Chromium, a recusa inicial produziu zero requisições de medição. Depois da autorização, um clique no link de WhatsApp da home gerou uma abertura de WhatsApp no transporte PostHog e uma no `dataLayer` do GA4. O clique recebeu a origem normalizada `instagram` e a campanha fictícia `lr-261203`. A revogação bloqueou o evento seguinte. A página foi servida a partir dos arquivos da candidata, o navegador interceptou todas as URLs e a navegação para o WhatsApp foi cancelada. [Eventos observados](evidence/consent-browser.json)

## Correções

- **P2 — revogação entre abas.** A sessão analítica de uma aba podia sobreviver se o consentimento fosse revogado em outra aba enquanto a primeira estava em uma página sem o listener. Ao retornar a uma página instrumentada, a escolha já era lida como revogada, mas o identificador e a campanha antigos ficavam disponíveis para reutilização. O carregamento agora remove as duas chaves quando a autorização está ausente ou negada. O teste reproduziu a permanência de `old-session` no baseline e verificou a criação de uma sessão nova sem a campanha anterior depois de uma nova autorização. [Teste de regressão](../../scripts/measurement-contract.test.cjs)
- **P2 — segmentação por versão.** Os eventos enviados ao PostHog identificavam a versão `digital-flagship-2026-rc14.2` até quando o artefato declarava outra versão. A candidata usa sua versão de release. A suíte compara o valor do evento ao manifesto de release para detectar divergências em futuras alterações. [Contrato da versão](../../scripts/measurement-flagship.test.cjs)

## Contrato observado

| Evento | Gatilho | Parâmetros ou restrições |
| --- | --- | --- |
| `site_visit` / `page_view` | Primeira visita permitida ao documento | Tipo de página. O GA4 recebe a URL sem consulta ou fragmento. |
| `cta_interaction`, `profile_selected` | Clique no CTA ou seleção de perfil | Perfil, posição e ação de listas fechadas, quando presentes. |
| `whatsapp_open_click` | Clique no link WhatsApp | Perfil e posição. Conversas efetivamente iniciadas e vendas exigem evidência própria. |
| `commercial_request_saved` | API confirma a gravação e o cliente valida o formato do protocolo | Perfil comercial. O protocolo, o e-mail e o nome ficam fora do evento. |
| `utility_registration_confirmed` / `generate_lead` | Cadastro de ferramenta confirmado pelo backend | No GA4 usa `lead_type=utility_registration`. Uma confirmação por documento. |
| `web_vital` | Observador de desempenho com autorização | Métrica, valor, classe de tela, faixa e versão no PostHog. |

Os parâmetros de campanha aceitam conjuntos delimitados de origem, meio, campanha e conteúdo. A integração GA4 exige origem e meio válidos para sobrepor a aquisição. A camada de captação mantém a origem operacional da solicitação em chaves separadas de sessão, conforme a política publicada. O formulário guarda os campos de contato para o atendimento e os exclui do payload analítico.

## Cobertura e limites

A suíte de contratos exercita a atribuição permitida, revogação, exclusão de rotas sensíveis, descarte de parâmetros livres, ausência de conversão de venda no clique e confirmação do cadastro. O teste de navegador comercial também verifica indisponibilidade do banco, nova tentativa e emissão de um único evento após a confirmação. Os 33 testes das três suítes passaram na candidata. O teste de navegador usa o Chromium e o Playwright preparados para este ambiente. Execute a partir da raiz do repositório.

```sh
node --test scripts/measurement-contract.test.cjs scripts/measurement-flagship.test.cjs scripts/ga4-attribution.test.cjs
LR_QA_CHROMIUM_EXECUTABLE=/usr/bin/chromium NODE_PATH=/workspace/lander-commercial-tools/node_modules node scripts/qa/audit-consent.cjs
```

Os dados disponíveis cobrem o cliente e os argumentos entregues ao transporte. Recebimento pelos provedores, configuração administrativa de medição aprimorada, política de retenção, atribuição em sessões reais, abandono e fechamento no CRM ficaram sem verificação. Não houve acesso a propriedades autenticadas de GA4, Search Console ou PostHog.
