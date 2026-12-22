# LANDERLAN RIO • Publicação manual pela conexão da Netlify

O site é landerrio.com.br. O projeto é lander-rio-oficial. A publicação usa a conexão Netlify do operador no Work. A entrada pelo GitHub no painel é independente. O GitHub guarda o código. Um push nesta linha de versões não publica o site.

Em 22/12/2026 às 11h33 do Rio, o conector publicou a revisão do LANDER NEWS com foco de teclado. O recibo 6b2a8a3a0d812a444e91a939 confirma as quatro funções e a agenda. O manifesto publicado tem SHA-256 b1b588bae8f4c044a774f1db87c0be13c89a4dbc9ddfbe39a40ef1924f03ba3b. A referência de retorno anterior é 6b29bbe75c206ffe76b0c777. Esta versão já foi entregue. Não repita o envio.

## Procedimento

1. Consulte o projeto e os últimos deploys pelo conector. Exija o domínio e o ID de projeto de scripts/publicar.py, estado pronto e nenhuma publicação concorrente. Se o manifesto coincidir com a candidata, encerre sem publicar. Confirme o saldo aplicável e a autorização antes de consumir créditos.
2. Para uma nova versão, concilie o manifesto do domínio e o ID ativo. Atualize as referências da base, revisão e integridade nos scripts e em site/release.json e gere o manifesto. Não use uma versão antiga do repositório diretamente.
3. Execute os testes com Node 24 e Python 3.10 ou superior na raiz da versão.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
python3 -B scripts/verify_site.py
python3 -B scripts/smoke_http.py
python3 -B scripts/publicar.py --local
python3 -B scripts/test_publicar.py
```

4. Rode `python3 -B scripts/preparar_conector.py --ativo ID_ATIVO --manifesto-ativo SHA256_ATIVO ../envio-limpo` com os valores confirmados na Netlify e no domínio. O comando prepara uma pasta limpa e recusa uma repetição da mesma versão. Não use o repositório completo ou apenas a pasta site no upload.
5. Confira outra vez o ID ativo e o histórico. Para a entrega autorizada, solicite ao conector Netlify a operação de publicação no projeto existente. Execute o cliente oficial @netlify/mcp com o destino temporário fornecido, somente na pasta limpa. Não registre o comando gerado, o endereço de autorização ou credenciais. Não é preciso executar netlify login nesse fluxo. Quando a conexão expirar, use a renovação oficial.
6. Registre o ID retornado fora da pasta pública. Em caso de timeout, consulte primeiro o estado remoto. Nunca repita o envio sem comprovar que a tentativa anterior não entrou. Não faça um segundo deploy pela CLI.
7. Valide domínio, manifesto, integridade dos recursos, funções commercial-health, commercial-lead, lander-news e lander-news-refresh, agenda de minuto 17 e saúde do armazenamento. Confira a atualização das notícias separadamente. Preserve o noindex das calculadoras, as exclusões de medição e o consentimento. Não gere cadastros ou conversões de teste em produção.
8. Se houver regressão, confirme se a revisão afetada permanece ativa e restaure pela Netlify o deploy anterior já validado. Preserve dados e cadastros. Verifique novamente os endpoints públicos. Essa restauração não reverte o banco.
