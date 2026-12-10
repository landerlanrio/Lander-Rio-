# Correção de importação da dieta — 07/12/2026

Base: 60358fcd1814b8d99bf006e8fb516932945b7eee, PR #42. ZIPs da publicação 6b161c1eb685b5a7e2ac1da1, origem e7e93cb, CRC aprovado. O ZIP publicado não conserva três caminhos camelCase apesar de conservar as variantes minúsculas com bytes iguais. Não é prova de HTTP 404 em produção.

- Normalizar os imports relativos para nomes minúsculos, incluindo dependência transitiva da substituição. Preservar os aliases históricos com bytes iguais para compatibilidade e integridade. Atualizar a versão de cache do app HTML. Não alterar cálculos, consentimento, envio, endpoints, catálogo ou funções.
- Teste de regressão ESM Node em diretório temporário com nomes minúsculos: base falha (ENOENT nutritionEngine.js), correção aprovada (1/1), engines importados separadamente. Manifesto aditivo com hashes antes/depois. Executar CI da revisão resultante e homologação hospedada antes da promoção.
- Licenças: as duas variantes de web-vitals têm conteúdo idêntico e a exportação preservou a licença OFL em minúsculas. Não excluir arquivos legais nem reescrever manifestos históricos por mera variação de caixa.
- Sem deploy, sem alteração de dados, sem mudança de credenciais. Não confundir prova local com teste hospedado.
