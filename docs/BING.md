# Descoberta e medição no Bing

O site continua com publicação manual. A rotina IndexNow consulta a produção real em https://landerrio.com.br/ e independe da versão que estiver no Git. Nenhum dos scripts publica o site.

## IndexNow

A lista revisada em `scripts/bing_indexnow.py` cobre a página inicial, ferramentas, artigos e cadernos de treino. Para incluir uma página nova, revise o caminho em `PATHS`. O sitemap completo continua anunciado em `robots.txt`. A chave de comprovação do protocolo é um arquivo público na raiz do domínio. Não use credenciais do painel do Bing.

A primeira execução sem estado cria a referência sem disparar uma submissão. As seguintes comparam os hashes do manifesto e o conteúdo principal. O título e a descrição entram na comparação. Mudanças isoladas de script, rodapé, navegação e estilo não geram aviso. O limite por envio é de dez páginas. A rotina recusa lote amplo, troca de publicação durante a leitura, divergências de integridade, bloqueios de indexação e canonical incorreto. Um status HTTP 200 ou 202 do protocolo registra recebimento, sem garantir que a página entre no índice.

Execute os testes com `python3 -m unittest discover -s scripts -p 'test_bing_indexnow.py'`. Para uma simulação use `python3 scripts/bing_indexnow.py --state bing-state.json`. A opção `--submit` atualiza o estado e permite o envio público ao endpoint do IndexNow. Conserve o estado entre execuções, inclusive em caso de erro. Se houver `pending`, confirme o envio nos registros antes de retirar o bloqueio. Se o estado for perdido, uma nova referência é criada sem reenvio. Confira as mudanças do período sem histórico separadamente.

## Medição com consentimento

A rotina local `python3 scripts/aplicar_bing.py site` verifica a cópia, os hashes e as referências aos scripts. A opção `--apply` aplica a mudança apenas aos arquivos locais. Execute em uma cópia completa da versão a publicar. As duas versões compatíveis são `lander-rio-20261214-canais-v2` e `lander-rio-20261215-marcas`. Em uma versão posterior, confira as diferenças antes de adaptar a migração. Para repetir os testes execute `node scripts/test_bing.cjs site` na cópia corrigida e `node --test scripts/ga4-attribution.test.cjs`.

Com consentimento e apenas em páginas elegíveis, o PostHog recebe `entry_channel=bing` em `site_visit`. O GA4 recebe a origem HTTPS de bing.com ou www.bing.com, sem caminho ou pesquisa. Campanhas marcadas, identificadores de anúncio e áreas privadas ficam fora da classificação automática. O mesmo ajuste inclui o aviso de privacidade. A correção só produz efeito após publicação da cópia validada. Compare cliques do Bing, sessões consentidas e eventos de visita separadamente.
