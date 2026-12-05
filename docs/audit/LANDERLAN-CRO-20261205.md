# Landerlan Rio | Funil de contato — mudança controlada de 05/12/2026

## Situação anterior e restauração
- Repositório: landerlanrio/Lander-Rio-, branch main na revisão `fef126570eaa5e651b93ad0c3490367b254672b6`.
- Produção identificada: Netlify `lander-rio-oficial`, deploy `6b14819faf13db04df0c3c24`.
- Homologação identificada: `lander-rio-commercial-hml-20261122`, deploy `6b1480a9b1988ce5ecb66751`.
- O CI do repositório NÃO publica. Um merge não implica deploy em produção.
- Para desfazer a alteração no código, reverta o commit deste PR, passe pelo quality gate e use o processo manual de `docs/audit/PUBLICACAO.md`. Um deploy Netlify falho não substitui o deploy ativo.

## Base observável
- Painel PostHog: `https://us.posthog.com/project/549264/insights/jVmajBt0`, desde 05/12 18:27 BRT, visitantes com consentimento únicos por página, clique no botão principal até 1h.
- Na consulta: home 2 visitantes e 1 clique; varejo 1 visitante e 0 cliques; atacado 0 visitantes. Base insuficiente para inferir impacto.
- Clique `whatsapp_open_click` não comprova conversa iniciada ou pedido. Não existe integração verificada com conversas e vendas neste PR.
- Número configurado: `+55 21 92004-3538`. Não houve mensagem, cadastro nem teste com cliente.

## Implementação
- Unifica nome atual Landerlan Rio, textos SEO, contato e mensagens pré-preenchidas nas sete rotas de maior relevância para conversão e confiança; mantém os endereços públicos, os formulários e a contagem de páginas.
- Substitui wordmarks textuais legados nos pontos principais, sem redesenhar ou substituir o emblema dourado oficial não disponível no código. Remove do JSON-LD da home o logo antigo que não é o logotipo aprovado.
- Aplica cor ocre `#D6A84A` aos elementos selecionados por CSS aditivo, com contraste no preto, sem alegar reformulação visual integral. Direção aprovada: Brand OS 1.1, Cartaz de rua.
- Ajusta posição `closing` no CTA final da home, permitida pelo esquema existente de eventos, preservando consentimento e links HTML.
- Mensagem editável pelo visitante; nenhuma mensagem é enviada automaticamente. No site, `whatsapp_open_click` permanece um clique, não uma conversão comprovada.
- Mantém intactos o encaminhamento WhatsApp Business/Meta, as funções comerciais, pagamentos, políticas de privacidade e as integrações analíticas. O GA4 conserva seu arquivo com fingerprint auditado (restaurado após falha justificada no CI).

## Critérios e validação
- O quality gate GitHub verifica o manifesto SHA-256 aditivo, 106 HTML existentes, SEO, imagens, JS, CSS, segurança e testes de navegação. O novo teste `scripts/landerlan-cro.test.cjs` cobre 7 rotas, 4 caminhos WA, formulário e sinal de consentimento.
- Requer também testes de navegador em iPhone e desktop em homologação, confirmação visual do cabeçalho/rodapé e verificação da produção após o deploy manual.
- A publicação e o efeito em vendas só podem ser afirmados depois de verificados separadamente. Se o acesso de publicação não estiver disponível, este PR é apenas uma entrega de código pronta para o fluxo de homologação.
