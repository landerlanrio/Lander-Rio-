# Snake Rush — acesso no site institucional

Integração de navegação para o jogo público da LANDER RIO, publicada e verificada em 29/11/2026, por volta de 07h24 (Brasília). O arquivo `netlify-snippet.html` usa apenas HTML, CSS e um SVG autoral. Não contém JavaScript, pixels, cookies, chamadas de API ou promessas de desconto real.

## Destino e comportamento

O atalho “Jogar / Snake Rush” abre `https://resilient-choux-922d9c.netlify.app/` com parâmetros UTM fixos de origem. O jogo mantém seu próprio host, API e cookie de progresso. A participação no módulo de benefícios é opcional e continua explicitamente demonstrativa.

Na Home, o atalho aparece no canto superior direito da apresentação, abaixo do cabeçalho, e acompanha a rolagem do conteúdo. Nas demais páginas estáticas, fica no canto inferior esquerdo. Há foco de teclado visível e área de toque de pelo menos 52 px de altura. Oculta-se quando a preferência de privacidade, o menu ou um diálogo estão abertos. Em telas pequenas, acompanha a posição elevada da barra comercial quando essa barra está visível. O widget ROX continua no lado direito. O estilo é limitado ao identificador exclusivo do atalho. Há um link de rodapé alternativo em `noscript` para navegação com JavaScript desativado.

## Publicação

Projeto existente: `lander-rio-oficial`, ID `1632727b-a57d-4edb-85f7-9fc99bc98842`.

Em Project configuration → Developer settings → Snippet injection, manter um único snippet chamado `LANDER RIO — Snake Rush / acesso v2`, com o conteúdo integral antes de `</body>`. A versão v2 substituiu a v1 em 29/11/2026. A interface disponível permite adicionar/remover; a v1 foi removida após a nova versão ser salva, e a Home foi conferida com exatamente um atalho.

O recurso oficial injeta o HTML ao servir as páginas e dispensa republicação do pacote. A base de produção observada é o deploy `6b035cfa449b9a4d9c9fb5fd`, que contém as funções `commercial-health` e `commercial-lead`. Esta integração não substitui esse pacote ou essas funções. A CSP existente permite estilo inline e não precisa ser alterada.

Referência oficial: https://docs.netlify.com/build/post-processing/snippet-injection/ .

## Verificação e rollback

### Evidências da publicação

- Snippet único `LANDER RIO — Snake Rush / acesso v1`, salvo antes de `</body>` no projeto existente.
- Home pública: `https://landerrio.com.br/`; exatamente um atalho, visível, sem transbordamento horizontal, em 1363 × 936 px.
- Clique real no atalho abriu `https://resilient-choux-922d9c.netlify.app/?utm_source=landerrio&utm_medium=site&utm_campaign=snake_rush&utm_content=atalho`. A tela de partida e a pausa foram alcançadas.
- Menu aberto ocultou o atalho; fechamento restaurou sua disponibilidade.
- Página `https://landerrio.com.br/varejo/`: atalho único e visível; formulário de solicitação presente. Não foi enviada solicitação comercial.
- Preview sobre o pacote estático de produção: larguras 320, 390 e 768 px, sem transbordamento e sem interseção do atalho com cabeçalho, CTAs principais e ROX nas posições verificadas. O primeiro posicionamento móvel foi corrigido antes da publicação porque cobria um CTA.
- Em 29/11/2026, 07h24 de Brasília, a API Netlify confirmou que o deploy principal continuava `6b035cfa449b9a4d9c9fb5fd`, em estado `ready/current`, e o deploy do jogo `6b0bdf4ea83e10d43583ec5c` continuava `ready`.
- Captura da Home publicada em `evidence/institutional-live.jpg`; métricas em `evidence/production-qa.json` e `evidence/responsive-qa.json`.

Estes testes usaram Chrome remoto e frames de viewport. Não constituem homologação física de iPhone, Android, Safari ou navegadores internos de redes sociais. A suíte anterior de 69 testes de motor/backend/Worker e as 20 verificações SQL pertencem à entrega do jogo; esta atualização somente acrescenta o acesso institucional.

Depois de salvar, conferir a Home e uma página comercial, testar o foco e o clique, confirmar chegada ao jogo e verificar que há somente um atalho. Conferir que o painel de privacidade e o menu ocultam o atalho e que o ROX não é coberto em telas pequenas.

Rollback: remover somente o snippet identificado acima. Não é necessário restaurar o deploy ou modificar as funções comerciais. Se a integração migrar futuramente para HTML nativo das páginas, remover o snippet antes de publicar o componente equivalente.

## Limite comercial

O pedido do usuário estabelece teto de 15% para a experiência. A publicação deste acesso não ativa descontos reais. A planilha comercial consultada não contém custos/margens preenchidos, e os materiais acessíveis não forneceram lista positiva de SKUs nem regulamento específico aprovado. Os códigos continuam de demonstração até a parametrização comercial verificável.

## Atualização v2 — chamada de benefícios

O botão agora apresenta três linhas: “Jogar · Snake Rush”, “Até 15% em descontos” e “Prévia · sem desconto real”. O percentual recebe acento lime e o esclarecimento permanece visível em 12 pixels. O nome acessível também informa que é uma prévia sem desconto real. Não foram modificados jogo, backend ou condições comerciais.

Conferência executada no Chrome remoto: Home publicada com um único atalho; clique real até a tela do jogo com “JOGAR AGORA”; ausência de transbordamento horizontal em 1363 × 936. Na cópia local do HTML de produção, quadros de 320 e 390 pixels para a Home e 768 pixels para o varejo mostraram a chamada sem transbordamento e sem interseção com os elementos de cabeçalho/título/CTAs verificados. Área útil dos quadros: 305, 375 e 753 pixels devido à barra de rolagem. Não houve teste em aparelho físico. Dados: `evidence/benefit-entry-v2-qa.json`.

Para reverter apenas o texto, recuperar `netlify-snippet.html` do commit anterior à v2 e substituir o snippet atual; não alterar o pacote de produção principal.
