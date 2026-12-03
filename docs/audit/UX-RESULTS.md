# Navegação, acessibilidade e responsividade

## Foco do teclado

No Chromium 156 a 320 × 568 px, o usuário conseguia abrir o menu da página inicial, do varejo e do atacado pelo teclado. Ao avançar com Tab além da última opção, o foco chegava ao primeiro CTA, mas o menu continuava sobre ele. Nas três páginas, a inspeção do ponto central do CTA identificou um link do menu sobre o alvo. O painel agora fecha quando o foco entra em um elemento externo. O CTA mantém o foco e seu centro fica visível. A captura preserva o banner de consentimento presente durante o teste. **P2 corrigido.**

| Rota | Antes | Depois |
|---|---|---|
| Início | [Menu cobre o CTA](evidence/menu-home-before.png) | [CTA em foco](evidence/menu-home-after.png) |
| Varejo | [Menu cobre Enviar solicitação](evidence/menu-varejo-before.png) | [Enviar solicitação em foco](evidence/menu-varejo-after.png) |
| Atacado | [Menu cobre Enviar solicitação](evidence/menu-atacado-before.png) | [Enviar solicitação em foco](evidence/menu-atacado-after.png) |

A Enciclopédia usa outro menu. Seu botão vem depois dos links na ordem do documento. Ao abri-lo, o Tab seguia diretamente ao breadcrumb “INÍCIO” e pulava a navegação. Agora a abertura leva o foco ao primeiro destino, Revendedores. Tab avança a Varejo e Escape devolve o foco ao botão. O menu recolhe ao sair da navegação. **P2 corrigido.**

O caso `mobile-menu-keyboard-exit` do executor `commercial-capture/browser-qa.cjs` exercita os dois menus na página inicial, varejo, atacado e Enciclopédia. Os atributos e o foco real do DOM são verificados após eventos de teclado.

## Alcance dos testes

- A matriz inicial do Chromium cobriu início, varejo, atacado, treino, dieta, Enciclopédia e contato nas nove larguras de 320 a 2560 px. As 63 combinações carregaram e couberam horizontalmente. Nas 14 varreduras axe a 390 e 1440 px o conjunto de regras WCAG A/AA executado retornou zero violações automáticas. O defeito do menu apareceu no teste interativo.
- A varredura a 320 × 568 px abriu todos os 106 documentos HTML do checkout via HTTP local, mediu a largura após carregar as fontes e registrou exceções de página. Todos retornaram 200, sem transbordamento da raiz ou exceção JavaScript. Isso não cobre cada estado interativo de cada página. [Inventário por URL](evidence/layout-320.json)
- Na página inicial a 375 px, testamos o teclado com movimento reduzido. “treino” retornou um destino na busca, um termo inexistente retornou zero e Escape devolveu o foco ao menu. Limpar o filtro restaurou as 14 marcas. A seta direita alterou a aba e o rótulo do painel. Abrir e fechar o ROX devolveu o foco ao botão que iniciou a interação.
- A inspeção visual das sete primeiras telas móveis encontrou hierarquia legível, com os controles de navegação e os CTAs visíveis acima do aviso de consentimento nas jornadas comerciais. O tratamento preserva o layout e a identidade visual existentes.
- A execução local usou Chromium 156 e Playwright 1.58.2. O ambiente não forneceu motores Firefox ou WebKit. O instalador oficial recebeu HTTP 403 da política de rede ao baixar o primeiro motor. O runner do GitHub instalou os três motores e aprovou a matriz de 63 combinações em cada um. Tecnologias assistivas reais e verificação manual integral da WCAG 2.2 AA seguem pendentes. [Execução do CI](https://github.com/landerlanrio/Lander-Rio-/actions/runs/47087108689)

A suíte de aceitação concluiu 20 casos com SQLite e dados fictícios após as duas correções. A execução verificou a gravação, a resposta duplicada, o conflito, a indisponibilidade e a recuperação, além dos menus, consentimento e atribuição. [Resultado por caso](evidence/commercial-browser-local.json)

As pranchas reúnem as sete primeiras telas a 390 × 900 px. A captura individual dos estados de teclado acima mostra a diferença de interação com maior detalhe. [Sete rotas antes](evidence/mobile-before.webp) · [Sete rotas depois](evidence/mobile-after.webp)
