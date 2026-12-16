# LANDERLAN RIO • Atendimento e continuidade

Esta candidata parte do manifesto público de produção de 15/12/2026, versão lander-rio-20261215-marcas, com os 607 arquivos estáticos reconciliados antes das mudanças. A base Git do projeto era cdce9681ad1f941c540f1049840321911836359a. A versão candidata preserva 16 marcas e as duas páginas sob revisão editorial. A captação continua independente do CRM e o contato pelo WhatsApp depende de iniciativa do visitante.

## Conferência

1. Rode a partir da raiz do projeto, com Python 3.12 e Node 24. Execute `python3 scripts/publicar.py --local`, `python3 scripts/verify_site.py`, `python3 scripts/audit_indexability.py`, `python3 scripts/smoke_http.py` e `python3 scripts/test_publicar.py`. O último comando simula a Netlify sem enviar arquivos. A execução de `publicar.py` sem argumentos agora valida localmente.
2. Confira a versão em https://landerrio.com.br/release.json e o [deploy de referência](https://app.netlify.com/projects/lander-rio-oficial/deploys/6b20b03ecb8c0cb3a2f2f510). Se a candidata já estiver publicada, encerre. Se a base mudar, reconcilie as diferenças antes de prosseguir.
3. O projeto usa o netlify.toml da raiz, site/ como pasta pública, netlify/functions/ para commercial-health e commercial-lead e os módulos de commercial-capture/ importados pelas funções. O diretório público isolado não inclui as funções. O gerador histórico build_universe.py não é uma etapa da publicação. Mantenha a configuração de ambiente existente fora do pacote e preserve a separação entre prévia e produção.

## Promoção manual

Com Netlify CLI autenticada no projeto lander-rio-oficial e crédito disponível, `python3 scripts/publicar.py --publicar` realiza as verificações de origem, cria uma prévia, compara os arquivos e as funções e promove uma vez. Para conferir exclusivamente uma prévia remota, use `--previa`. Evite repetições. A pasta .lr-operacao guarda o recibo local e deve permanecer privada. O processo não muda chaves, cadastros, banco, DNS ou integrações.

Confira os três endereços antigos, o menu de celular, os dois perfis de atendimento e as três consultas de saúde. Confira a política de privacidade e os eventos por versão, sem enviar dados de teste para produção. A API antiga de Instagram deve continuar em 404.

Se houver falha, confira o ID ativo. Para corrigir uma publicação defeituosa, prepare uma nova versão corrigida sobre o estado em produção, repita as validações e preserve o histórico. Não restaure dados do banco nem limpe o armazenamento dos visitantes.
