# Snake Rush — chamada de varejo no site institucional

Atualização v3 publicada e verificada em 29/11/2026 (Brasília). O atalho usa HTML, CSS e SVG autoral, sem JavaScript, pixels, cookies ou chamadas próprias de API.

## Texto publicado

- Jogar · Snake Rush
- **Até 15% de desconto**
- **Varejo · consulte no WhatsApp**

A mensagem do jogo é “Jogue e alcance até 15% de desconto nas compras de varejo”. A participação é opcional. Os cinco níveis desbloqueiam 3%, 6%, 9%, 12% e 15%, mediante progresso verificado pelo servidor. O cliente apresenta um código individual ao atendimento; a equipe confere os itens e registra o desconto efetivamente aplicado. Emissão, conversa e venda são eventos distintos.

Códigos novos usam LR-VR-. Códigos DEMO-LR- antigos permanecem sem valor comercial e separados. Medicamentos sob prescrição, anabolizantes, produtos não autorizados e outras categorias restritas estão excluídos do benefício.

## Destino e apresentação

Destino verificado por clique real:

https://resilient-choux-922d9c.netlify.app/?utm_source=landerrio&utm_medium=site&utm_campaign=snake_rush&utm_content=atalho

Na Home, o atalho aparece no canto superior direito da apresentação, abaixo do cabeçalho. Nas demais páginas, fica no canto inferior esquerdo. O estilo preserva foco visível, área de toque ampla, ocultação durante menu/privacidade/diálogo e posicionamento elevado quando a barra comercial móvel está visível. O ROX permanece do lado direito.

## Implantação existente

Projeto Netlify: lander-rio-oficial  
ID: 1632727b-a57d-4edb-85f7-9fc99bc98842

Em Project configuration → Developer settings → Snippet injection existe somente o snippet **LANDER RIO — Snake Rush / acesso v3**, antes de </body>, com o conteúdo de netlify-snippet.html. A versão v2 foi removida após salvar a v3. Exatamente um atalho foi observado na Home pública.

O pacote principal permaneceu **6b035cfa449b9a4d9c9fb5fd**, ready/current, confirmado pela API após a atualização. As funções commercial-health e commercial-lead não foram substituídas. Nenhuma alteração de domínio, plano, permissões ou credenciais foi realizada por esta integração.

O jogo público foi atualizado separadamente para **2026.11.29-snake.4.2.1-retail**, deploy **6b0c18192b3f0ca11aa9bdae**, ready/current.

## Evidências e alcance dos testes

- Home pública https://landerrio.com.br/ com texto v3, atalho único e sem transbordamento horizontal no Chrome remoto.
- Clique real chegou ao jogo e encontrou o botão JOGAR AGORA.
- Quadros de 320, 390 e 768 pixels verificaram a composição móvel sobre cópia do HTML de produção, sem transbordamento ou interseção nos elementos observados. Larguras úteis: 305, 375 e 753 pixels, devido à barra de rolagem.
- Jornada real no jogo percorreu as cinco etapas até Legend/15%, com recuperação de sessão e atualização do mesmo código. A mensagem para o WhatsApp oficial menciona compras de varejo.
- Código de QA revogado ao encerrar o teste; nenhuma compra ou aplicação real de desconto registrada.
- A suíte do projeto do jogo passou em 149 testes Node e 25 verificações SQL. Um teste concorrente confirmou exatamente um resgate de fixture e bloqueou o segundo; fixtures removidas.

Não houve homologação em iPhone/Safari, Android ou navegadores internos físicos. A sessão remota apresentou FPS baixo; não se afirma desempenho de 60 FPS em aparelhos reais. A interface e o destino do WhatsApp foram verificados; nenhum envio de mensagem foi realizado.

## Operação

O painel privado do proprietário confere códigos, registra aplicações efetivamente feitas, revoga códigos e pausa novas emissões. A equipe comercial continua responsável pela conferência dos itens e pela aplicação no pedido. O link “Simulador opcional” dá acesso ao módulo financeiro separado; não é uma etapa obrigatória do jogador.

Condições informadas no jogo: varejo, percentual do nível confirmado, itens elegíveis, uso único, não cumulatividade e validade exibida no código. A emissão não comprova pagamento.

## Rollback

Para remover o acesso institucional, remover somente o snippet **LANDER RIO — Snake Rush / acesso v3**. Para reverter apenas o texto, restaurar netlify-snippet.html do commit anterior e substituir o snippet. Não alterar o pacote principal nem suas funções.

Para suspender novas solicitações do jogo, usar a pausa operacional no painel privado. Revogar códigos específicos quando necessário. O rollback do jogo é independente da chamada institucional; manter a compatibilidade da API e preservar os registros de auditoria.

Referência do mecanismo de publicação: https://docs.netlify.com/build/post-processing/snippet-injection/

## Revisão isolada de 08/12/2026

Na produção de 08/12 o HTML de todas as 60 URLs do sitemap recebeu a chamada e o fallback, inclusive nas páginas de privacidade e educação. O corpo servido, do comentário inicial ao final de noscript, confere com o arquivo v3 sem a quebra de linha final. A configuração do painel não foi exportada nesta conferência.

O comando local `python integrations/snake-rush/prepare-scoped-demo.py /tmp/lander-snake-revisao` exige destino novo e monta uma cópia estática para testes. O link é HTML comum apenas na home. A cópia não é pacote de deploy. A lista proposta é conservadora, sem ampliação para outras rotas. Não publique a cópia, pois a injeção global duplicaria o link e o manifesto de publicação não corresponde a ela. O procedimento protege a versão atual.

Antes de migrar, exporte do painel o texto exato, nome, posição e estado do snippet, compare com a captura, valide o escopo com o titular, incorpore a alteração à fonte numa revisão própria com manifesto aditivo e teste em HML sem injeção global. Em uma janela autorizada, desative a injeção global e promova somente a revisão homologada. Verifique uma única chamada na home e nenhuma nas páginas institucionais ou científicas, com e sem JavaScript. Em caso de reversão previamente autorizada, desfaça primeiro o HTML local e restaure a configuração exata do painel somente após conferir a ausência de duplicidade. O rollback do deploy não reverte o snippet administrado separadamente.
