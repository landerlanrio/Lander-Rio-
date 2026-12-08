# Datas editoriais — 07/12/2026

Base candidata: `e7e93cba75997792d8bd24cd9f2cebde32eb0a11` (PR #42).

- Diário de treino e planejamento de compras: a atualização editorial 14/11/2026 já constava no texto visível e em Article.dateModified. A correção só acrescenta a semântica HTML time/datetime à data existente, preservando texto e JSON-LD. Novo teste e manifesto aditivo de integridade.
- Não atribuir datePublished com base em dateModified, data de commit, importação ou consulta bibliográfica. No diário, o histórico contém importação de 11/11 e revisão posterior; no caderno hipertrofia regional, o commit inicial de 18/11 foi para revisão com [skip netlify]. Essas evidências não demonstram a data pública original.
- O caderno de hipertrofia regional não tem datePublished/dateModified no Article da candidata. Pendente evidência editorial verificável, sem datas inventadas.
- Alerta Ahrefs de 15 artigos exige confirmação da lista completa; não se declara resolvido por esta correção parcial. Não utilizar chamadas tarifadas sem autorização.
- Não altera rotas, consentimento, integrações, dados, conteúdo comercial ou publicação. Promoção depende de CI, homologação hospedada e procedimento PUBLICACAO.md.
