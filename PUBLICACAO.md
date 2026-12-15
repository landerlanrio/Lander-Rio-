# LANDERLAN RIO • Canais e navegação móvel

Esta versão corrige o acesso aos controles da galeria em telas pequenas e separa a categoria da origem da visita de uma campanha marcada. O arquivo de validação na raiz se destina ao IndexNow. Antes de publicar, confira se esta versão já está ativa em /release.json. Se estiver, não a publique de novo. Não arraste o ZIP para a área de upload estático. O diretório público é apenas `site/`. O projeto também contém o `netlify.toml` da raiz, o código das duas funções, os módulos locais de captação e os scripts de conferência. A configuração histórica em `site/netlify.toml` não substitui a da raiz. Não publique a raiz como conteúdo do site.

## Validação sem publicar

1. Compare o SHA-256 do arquivo com o recibo fornecido separadamente. Descompacte em uma pasta vazia. Use Python 3.12 e Node 24. Trabalhe na raiz descompactada.
2. Execute `python3 scripts/publicar.py --local`, `python3 scripts/verify_site.py`, `python3 scripts/smoke_http.py` e `python3 scripts/test_publicar.py`. O último simula as chamadas à Netlify e as falhas. Nenhum desses comandos deve alterar serviços.
3. Confirme no painel a produção `lander-rio-oficial`, domínio `landerrio.com.br`, deploy ativo `6b206dbdb2e3b6971c21a5c0`. Se mudou, interrompa e reconcilie o código antes de promover. Confira a função de saúde, as funções instaladas e os destinos existentes. Não mude chaves, CRM, templates, integrações, DNS ou o banco. A linha de base do conteúdo tem 594 hashes e não atesta os binários privados das funções.

## Somente com autorização de publicação e orçamento

A prévia Netlify e a promoção podem consumir créditos. As etapas seguintes não foram executadas. A aplicação precisa das variáveis mantidas na conta, fora do pacote. Não ative deploy por Git. Revise as regras de `site/_headers` e `site/_redirects`, inclusive a proteção de `/meu-treino/`, formulários e as duas rotas de API externas. As migrações Supabase não fazem parte desta entrega.

Use a Netlify CLI autenticada, de versão verificada (referência do repositório 27.22.0). Após autorização específica, `python3 scripts/publicar.py --publicar` cria uma prévia no projeto oficial e confere site, conteúdo e funções antes de tentar a promoção. Não execute sem argumentos durante testes locais, pois o padrão cria uma prévia remota. Esse comando não é um publicador para o projeto comercial de homologação. As variáveis de produção não devem ser copiadas para prévias. Não use as opções de gerenciamento de snippets.

Registre o ID das duas versões e os hashes. Confira a resposta HTTP de uma rota inválida, os dois PDFs, as tags de privacidade, os dois sitemaps, os links de atendimento, o carregamento da calculadora, a persistência do diário e o estado de saúde comercial. Verifique em ambiente autorizado o consentimento e a entrega de eventos sem enviar mensagens ou pedidos. Clique no WhatsApp não demonstra conversa ou venda.

## Reversão

Se houver perda de funções, resposta de formulário incorreta, erro de privacidade ou quebra de navegação, interrompa a promoção. Após publicação, com autorização, volte ao deploy anterior no [painel da Netlify](https://app.netlify.com/projects/lander-rio-oficial/deploys/6b206dbdb2e3b6971c21a5c0) pela opção de publicar esse deploy. Confirme o ID que estava ativo imediatamente antes da mudança. Refaça as verificações. A reversão do site não restaura bancos nem altera dados de clientes. Não limpe o armazenamento dos visitantes. No Git, reverta a integração por um novo commit, sem reescrever o histórico. A cópia estática exata da produção de referência está no commit `2defac9ead5909abcc69c97c30cd2d0251ef7f1a`.
