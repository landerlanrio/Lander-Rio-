# Rollback

O ponto de partida é `9da1c86582fc3ccab1e2e28704483dba8e071783`, conferido com a referência remota main. A árvore estava limpa. As alterações ficam na branch `audit/website-engineering-2026`.

Antes da integração, basta voltar para a branch de origem com a árvore limpa. Se houver integração, reverta o commit de auditoria com `git revert <sha-da-auditoria>` numa branch de correção. Para uma integração por merge, identifique primeiro qual pai representa a linha de produção. Reexecute a integridade do site, o smoke HTTP e o fluxo comercial com dados fictícios antes da promoção.

A versão publicada tem um identificador próprio no Netlify. Se houver uma publicação futura, registre antes o ID do deploy anterior, o hash do artefato com as funções e o destino do banco. O operador autorizado pode restaurar aquele deploy e conferir as rotas e os handlers. A restauração do frontend deve preservar as solicitações comerciais já gravadas.

O [PR de auditoria nº 34](https://github.com/landerlanrio/Lander-Rio-/pull/34) reúne o commit de implementação `5a6e0ef` e a extensão de CI para três navegadores em `e0f888a`. Para reverter o PR após integração, use o SHA efetivamente incorporado em main e o método de integração registrado no GitHub.
