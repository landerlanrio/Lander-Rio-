# Uso dos artefatos de promoção LANDER RIO

Os dois arquivos com `project` no nome são árvores independentes que as CLIs podem ler depois de extraídas. Os dois arquivos com `review` no nome são a referência para comparar os bytes do site e das funções compiladas. O diretório público é exclusivamente `site/` nos projetos. A raiz inclui módulos privados e nunca deve ser selecionada como diretório público. Cada árvore Supabase contém somente a função correspondente ao destino e suas dependências, em `supabase/functions/`, além de configuração com verificação JWT ativa.

`project-proof.json` registra os testes executados após extrair os arquivos. O build compara os arquivos de funções compiladas com o material de revisão e repete os testes de isolamento na árvore de staging. O guia contém comandos para o operador autorizado. Sua inclusão no pacote não executa nenhuma operação nos provedores.

## Gerar e conferir os pacotes

Use um checkout contendo a revisão a publicar. Na raiz do repositório, com Git, Bash, tar, unzip, sha256sum, Node.js 24, npm e Python 3.12, selecione o SHA completo. Os arquivos da revisão, inclusive os scripts e as instruções operacionais, serão lidos a partir do objeto Git. Instale as ferramentas em um diretório próprio para que o lockfile da revisão governe o empacotador.

```sh
ref=$(git rev-parse HEAD)
export LR_QA_TOOLS_DIR=$(mktemp -d)
git show "$ref:scripts/commercial-homologation-tools/package.json" > "$LR_QA_TOOLS_DIR/package.json"
git show "$ref:scripts/commercial-homologation-tools/package-lock.json" > "$LR_QA_TOOLS_DIR/package-lock.json"
npm ci --prefix "$LR_QA_TOOLS_DIR" --no-audit --no-fund
npm audit --prefix "$LR_QA_TOOLS_DIR" --audit-level=high
destino="$(mktemp -d)/lander-rio-$ref"
bash scripts/website-release/build-review.sh "$ref" "$destino"
(cd "$destino" && sha256sum -c SHA256SUMS)
```

Quem já possui uma instalação conferida pelo mesmo lockfile pode informar o diretório como terceiro argumento do script. A saída inclui quatro ZIPs, a prova de integridade, as provas da homologação e da extração, o guia desta revisão e os hashes. Para verificar a reprodução na mesma plataforma e nas mesmas versões das ferramentas, execute novamente para um diretório novo e compare os arquivos `SHA256SUMS`.

## Identidade e liberação

Registre o site ID, o deploy Netlify vigente, os commits e os checksums dos dois sistemas, as versões atuais das funções Supabase, o inventário de rotas/funções, as configurações de formulários e o estado do snippet Snake Rush antes de promover. A declaração de versão textual do health pode ser igual entre revisões de código. Use o registro de publicação do provedor para comprovar a revisão instalada. Confirme no destino as permissões/RPC da fila e os controles de taxa já existentes. Este pacote não executa SQL nem inclui operações de migração.

Para os clientes autenticados, use o mecanismo seguro de credenciais do provedor no terminal do operador. Para as funções Netlify, confira no escopo de runtime do destino `COMMERCIAL_ALLOWED_ORIGIN`, `COMMERCIAL_EDGE_ENDPOINT`, `COMMERCIAL_EDGE_ENVIRONMENT` e o vínculo protegido `COMMERCIAL_EDGE_ANON_KEY`. A função Supabase correspondente depende da identidade do projeto e da chave de serviço fornecida pelo próprio ambiente. Considere a precedência das rotas, o post-processing do site, as notificações de formulários e as diferenças entre configuração de build e de runtime.

## Homologação no projeto reservado

Na pasta que contém `SHA256SUMS`, com Node 24, Python 3.12, Supabase CLI 3.5.0 e Netlify CLI 27.22.0, confira os hashes e extraia somente o projeto de homologação para um diretório novo. O diretório corrente precisa conter exatamente um conjunto de artefatos da revisão escolhida.

```sh
sha256sum -c SHA256SUMS
hml_dir=$(mktemp -d)
unzip -q staging-project-*.zip -d "$hml_dir"
cd "$hml_dir"
```

O destino reservado é `lander-rio-commercial-hml-20261122.netlify.app`, com `COMMERCIAL_EDGE_ENVIRONMENT=isolated-staging`, origem `https://lander-rio-commercial-hml-20261122.netlify.app` e endpoint `https://riplqdzgwlggvhbznovm.supabase.co/functions/v1/commercial-capture-hml`. O ambiente rejeita as três configurações de fallback `COMMERCIAL_SUPABASE_URL`, `COMMERCIAL_SUPABASE_SERVICE_ROLE_KEY` e `COMMERCIAL_DIRECT_FIXTURE` da Netlify. O domínio fixo da homologação é o URL principal do projeto reservado. O parâmetro `--prod` abaixo atualiza esse domínio no site identificado expressamente.

```sh
supabase functions deploy commercial-capture-hml --remote=riplqdzgwlggvhbznovm --use-api
netlify deploy --site 3075d60e-df1e-4664-b5c5-9fbd3a189dc3 --dir ./site --functions ./netlify/functions --prod
```

Após confirmar o deploy ativo, os quatro handlers da Netlify e a versão da Edge no painel correto, confira o SHA em `/qa-build.json` e no cabeçalho `X-Lander-QA-Source` do health, `X-Robots-Tag`, destino da fila, bloqueio das rotas externas e ausência de saída de mensagens. No checkout da revisão, preencha uma cópia privada de `commercial-capture/hosted-target.example.json` com a identidade comprovada e rode `commercial-capture/hosted-browser-qa.cjs` com dados fictícios conforme o README comercial. Os testes isolados de pacote já concluídos constam em `staging-proof.json`.

## Produção após os critérios de promoção

Somente após aprovação vigente da promoção, homologação bem-sucedida e preservação do inventário efetivo de produção, volte à pasta dos artefatos e extraia a outra árvore:

```sh
sha256sum -c SHA256SUMS
prod_dir=$(mktemp -d)
unzip -q candidate-project-*.zip -d "$prod_dir"
cd "$prod_dir"
```

O site `lander-rio-oficial` usa modo `production`, origem oficial `https://landerrio.com.br` e endpoint `https://artcokrtuqppgtawuczq.supabase.co/functions/v1/commercial-capture-entry`. Os três proxies históricos de ferramentas e Instagram constam em `site/_redirects`. Confirme que o método de ingestão de formulários, as duas rotas de captação e o snippet externo correspondem ao inventário ativo do projeto. Trate separadamente qualquer função hospedada adicional identificada antes da substituição do deploy.

```sh
supabase functions deploy commercial-capture-entry --remote=artcokrtuqppgtawuczq --use-api
netlify deploy --site 1632727b-a57d-4edb-85f7-9fc99bc98842 --dir ./site --functions ./netlify/functions --prod
```

Registre IDs efetivamente devolvidos, hashes e resultado das verificações públicas de leitura. A restauração depende do deploy Netlify e da versão da função Edge preservados antes de cada alteração. Restaure cada componente alterado para a respectiva versão e confira saúde e conteúdo, preservando a fila comercial.
