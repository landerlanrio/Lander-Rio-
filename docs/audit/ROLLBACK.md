# Rollback

## Auditoria do PR 34

O ponto de partida é `9da1c86582fc3ccab1e2e28704483dba8e071783`, conferido com a referência remota main. A árvore estava limpa. As alterações ficam na branch `audit/website-engineering-2026`.

Antes da integração, basta voltar para a branch de origem com a árvore limpa. Se houver integração, reverta o commit de auditoria com `git revert <sha-da-auditoria>` numa branch de correção. Para uma integração por merge, identifique primeiro qual pai representa a linha de produção. Reexecute a integridade do site, o smoke HTTP e o fluxo comercial com dados fictícios antes da promoção.

A versão publicada tem um identificador próprio no Netlify. Se houver uma publicação futura, registre antes o ID do deploy anterior, o hash do artefato com as funções e o destino do banco. O operador autorizado pode restaurar aquele deploy e conferir as rotas e os handlers. A restauração do frontend deve preservar as solicitações comerciais já gravadas.

O [PR de auditoria nº 34](https://github.com/landerlanrio/Lander-Rio-/pull/34) reúne o commit de implementação `5a6e0ef` e a extensão de CI para três navegadores em `e0f888a`. Para reverter o PR após integração, use o SHA efetivamente incorporado em main e o método de integração registrado no GitHub.

## Versão de publicação de 3 de dezembro

A base Git da candidata `website-release-20261203` é `e412a6eccaed51681d6dd47e7f33c19e47f4fb17`. Uma reversão de código usa o commit efetivamente integrado em `main` e passa novamente pelo CI. No domínio, o ponto de retorno é o último deploy ativo registrado na Netlify e a revisão da função registrada no Supabase imediatamente antes da promoção. O campo de versão do site sozinho não identifica essas duas revisões. Se a publicação falhar após atualizar apenas um provedor, restaure o componente alterado e confira o conteúdo e o health no domínio. [Procedimento de publicação](PUBLICACAO.md)
