# LANDERLAN RIO | Candidata de mensuração de 22/12/2026

**Somente para revisão e publicação manual autorizada.** O pacote não autoriza um deploy. A versão proposta é `lander-rio-20261222-mensuracao-v1` com eventos `web-20261222-v4`.

O projeto é `lander-rio-oficial`, domínio `https://landerrio.com.br`. A base da revisão é `release/netlify-manual` em `c498a31706eb0e0915afbf02031b010b76a3c4c1`. O deploy por upload de 22/12/2026 às 11h33 de Brasília, `6b2a8a3a0d812a444e91a939`, está documentado nessa linha. A correspondência do manifesto foi verificada. A Netlify não atribuiu commit ao upload. A edição `capas-foco-20261222-01` do LANDER NEWS permanece incluída. Uma cópia da main de 22/12 não é substituta da base.

## Verificação antes do envio

1. Confira no conector da Netlify o projeto `1632727b-a57d-4edb-85f7-9fc99bc98842`, o ID ativo, o domínio, o estado pronto e o histórico. Compare o SHA-256 de `/manifest-local.json` no domínio com o da candidata. Se forem iguais, encerre. Se o deploy ou o manifesto de origem mudar, interrompa e reconcilie novamente, inclusive as funções.
2. Valide o SHA-256 do ZIP em relação ao recibo fornecido separadamente. Extraia em uma pasta nova e use a raiz do projeto. Rode os comandos abaixo com Node 24 e Python 3.10 ou superior.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
python3 -B scripts/verify_site.py
python3 -B scripts/smoke_http.py
python3 -B scripts/publicar.py --local
python3 -B scripts/test_publicar.py
python3 -B scripts/monitor_mensuracao.py
```

O simulador de publicação usa respostas locais. Os números que ele imprime não comprovam envio. Para reproduzir os testes adicionais, veja [o monitor](docs/MONITOR-MENSURACAO.md). Use as ferramentas instaladas em uma pasta separada.

3. Só com o ID e o hash recém-conferidos, prepare uma pasta limpa, fora do repositório. O exemplo mostra os valores da base desta entrega. O preparador verifica os argumentos localmente e não consulta a produção.

```sh
python3 -B scripts/preparar_conector.py --ativo 6b2a8a3a0d812a444e91a939 --manifesto-ativo b1b588bae8f4c044a774f1db87c0be13c89a4dbc9ddfbe39a40ef1924f03ba3b ../envio-limpo
```

4. Exija autorização específica para a versão e confirme disponibilidade dentro da franquia, sem custo adicional. Confira novamente a origem e a ausência de outro deploy em curso. Para a publicação autorizada, use o conector da Netlify sobre o projeto existente e o cliente oficial indicado pelo conector na pasta limpa. A raiz deve conter netlify.toml, site, netlify/functions, news, commercial-capture e dependências declaradas. O envio isolado de site omite funções. Preserve a configuração de ambiente. Não registre endereços temporários, credenciais ou o comando de autenticação. Registre o ID do novo deploy fora de site. Se houver demora, consulte o estado antes de qualquer nova tentativa.

## Pós-publicação

- Compare o ID publicado, `release.json`, o manifesto e os scripts com a candidata. Execute `python3 -B scripts/monitor_mensuracao.py --producao`. O procedimento é de leitura. Confira 301 do www e de /contato, 302 de /90, CSP, política, sitemap, robots e noindex das calculadoras.
- Confira na Netlify as quatro funções commercial-health, commercial-lead, lander-news e lander-news-refresh, renovação no minuto 17 de cada hora, saúde do armazenamento e leitura das notícias com capas. Não envie formulários nem mensagens de teste.
- Observe tráfego real consentido no GA4 e no PostHog. Confira fuso, host e versão, depois contagens agregadas estabilizadas por sete dias. Visualização, clique, cadastro e conversa são etapas diferentes. Bloqueadores e fechamento antes da carga podem produzir divergência. Um evento na fila, sozinho, não confirma recebimento. O monitor distingue falta de dados de zero.
- Em aparelhos reais, teste Safari no iPhone e Chrome no Android em ambiente isolado com coletores interceptados. Em produção, use somente leitura e eventos naturais. Verifique abertura, recusa, revogação, retorno, formulário sem envio e links, sem simular conversões.

## Reversão

Se houver medição indevida, quebra de contato, falha de funções ou regressão confirmada, interrompa a liberação e conserve o recibo. Com autorização específica, confira que o deploy problemático ainda é o ativo e que a base `6b2a8a3a0d812a444e91a939` continua disponível no projeto correto. Restaure a publicação anterior pelo painel, sem republicar uma árvore antiga. Confira o ID, o manifesto da base, os quatro serviços, as rotas críticas e o consentimento. A reversão recupera também as limitações de mensuração anteriores. Preserve o banco, cadastros e configurações. Não reenvie eventos históricos.
