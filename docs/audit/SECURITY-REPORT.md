# Segurança da captação e da cadeia de build

Em 03/12/2026, a revisão cobriu o código da interface Netlify → Supabase, o SQL proposto, os cabeçalhos versionados, o empacotador de CI e a captação local com dados fictícios. A versão-base foi `9da1c86582fc3ccab1e2e28704483dba8e071783`. A matriz abaixo distingue controle revisado, teste executado e configuração que depende do ambiente hospedado.

| Prioridade | Achado | Intervenção e verificação |
|---|---|---|
| P1 | O registro npm sinalizou três pacotes transitivos da homologação. A classificação crítica de `cross-spawn` dizia respeito ao Windows. O runner do CI usa Linux. `tar` tinha classificação alta e `glob`, moderada. | Atualizados `cross-spawn` de 7.0.6 para 7.1.2, `glob` de 14.0.2 para 14.0.7 e `tar` de 7.5.23 para 8.1.0 no ramo de `@mapbox/node-pre-gyp`. Instalação limpa com lockfile e nova consulta ao npm resultaram em zero alertas. CI passa a executar `npm audit --audit-level=high` antes do empacotamento. |
| P2 | O limite declarado de 8 KiB era verificado sobre a string já carregada e contava unidades de texto quando o tamanho não era informado. | Uma leitura incremental compartilhada conta bytes UTF-8, interrompe a leitura acima de 8192 bytes e aceita `application/json` com parâmetros de mídia. O teste cobre o limite exato, o primeiro byte excedente e outro tipo de mídia. |
| P2 | Clientes com destino fixo usavam a política padrão de redirecionamentos HTTP nas chamadas autenticadas. | A ponte, os adaptadores de homologação e produção, o armazenamento RPC e a reconciliação recusam redirecionamentos antes de encaminhar a solicitação. Os testes verificam a opção da ponte comercial e do health check, além do fluxo normal. |

As contagens do registro npm e os identificadores dos avisos estão na [evidência das dependências](evidence/dependencies.json). O resultado se aplica às versões fixadas, ao registro e à data da consulta.

## Controles observados

- **Contatos e idempotência.** O handler restringe origem e método, valida perfil, intenção, consentimento e email, mantém atribuição em campos conhecidos, e entrega protocolo após confirmação de persistência. As respostas de erro à interface usam códigos delimitados. O teste PostgreSQL verificou repetição concorrente, conflito, expiração de reserva e privilégios.
- **Privilégios.** O SQL habilita RLS na fila e retira permissões de tabela e de RPC de `anon` e `authenticated`. O papel de serviço recebe somente leitura, inserção e atualização na fila. A expiração nos contadores de taxa usa permissões próprias. O ensaio aplicou o SQL exclusivamente em PostgreSQL descartável e verificou a correção sobre concessões preexistentes.
- **Chaves e encaminhamento.** As funções leem chaves do ambiente do servidor. A ponte escolhe projetos e origens cadastrados e constrói seus próprios cabeçalhos. A validação de saúde verifica projeto, versão, armazenamento e sinalizadores operacionais. O scanner de arquivos rastreados passou na base com 850 caminhos. A inspeção estática de segredos tem cobertura limitada a seus padrões.
- **Injeção e exposição.** Os adaptadores enviam JSON ao PostgREST, com nomes de RPC fixos. As consultas do esquema usam campos e parâmetros definidos. O harness da equipe fica em loopback e as respostas de captação usam `no-store`. A revisão do código e os testes de contrato cobrem essas fronteiras.
- **Navegador e cadeia de entrega.** `site/_headers` declara CSP com scripts limitados à própria origem e Google Tag Manager, `nosniff`, HSTS, política de referência e restrições de recursos. As workflows têm escopo de leitura e ações fixadas por commit. O checkout de desenvolvimento usa serviços locais. O teste de navegador aborta destinos externos.

## Ensaio com o pacote da função

A base passou em 55 testes de backend e 19 jornadas Chromium. A candidata passou em 56 testes de backend e 20 jornadas, com o PostgreSQL 17, PostgREST 13.0.4 e a função Netlify empacotada. As contagens incluem os testes de privilégios e concorrência normalmente opcionais. Resultados por etapa e cenário estão na [evidência PostgreSQL](evidence/postgres.json).

## Critérios que dependem de hospedagem

A aplicação efetiva dos cabeçalhos pelo CDN, as concessões atuais no Supabase hospedado, o escopo e a rotação dos segredos, a condição de backups, o limite de borda da Netlify e as permissões dos operadores exigem evidência obtida no ambiente correspondente. A decisão de produção continua condicionada à homologação autorizada. O runner descartável exercita o PostgreSQL, o PostgREST e o pacote real da função.

## Reprodução

Na raiz do repositório, execute `python3 scripts/audit_public_repository.py`. Em um diretório temporário, copie os dois arquivos de `scripts/commercial-homologation-tools/` e execute `npm ci --no-audit --no-fund`, seguido de `npm audit --audit-level=high`. Para o ensaio de banco e navegador, siga `docs/commercial-capture/REMOTE_CI.md` com Docker, Node 24, PostgreSQL/PostgREST descartáveis e Chromium. Encerre a fixture com `remote-fixture.mjs stop`.
