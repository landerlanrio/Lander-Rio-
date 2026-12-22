# LANDERLAN RIO • Candidata de 22/12/2026

A candidata lander-news-foco-20261222-01 preserva as capas e mantém o foco de Tab e Shift+Tab nos controles da matéria. A revisão `lander-news-capas-20261221-01` usa as imagens dos veículos e troca os destaques a cada oito segundos, com pausa e respeito à preferência por movimento reduzido. A versão base `lander-rio-20261221-supremacy-v1` reúne a base manual de 20/12, o LANDER NEWS, as cinco calculadoras e as correções de compatibilidade. O repositório é fonte de código. A publicação na Netlify é manual e independente. O estado publicado é determinado pelo recibo da plataforma.

## Conferência sem publicação

Usar Python 3.10 ou superior e Node 24. A raiz inclui o manifesto, a configuração e as dependências das quatro funções. Executar na raiz do projeto.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
python3 -B scripts/verify_site.py
python3 -B scripts/smoke_http.py
python3 -B scripts/publicar.py --local
python3 -B scripts/test_publicar.py
```

Os testes do publicador simulam a CLI e o serviço HTTP. Seus identificadores não representam uma publicação. O pacote produzido por scripts/package_organic.py pode ser conferido em um diretório vazio. Para recriar o pacote a partir do repositório, use `python3 -B scripts/package_organic.py --help` para consultar as opções.

## Operação

Confirmar a aprovação da versão, saldo da equipe e versão atual no projeto lander-rio-oficial. Usar a CLI da Netlify autenticada. A base permitida é o upload de 21/12 às 20h53, ID 6b29bbe75c206ffe76b0c777. Mudança de base requer conciliação antes de prosseguir.

A publicação explícita usa `python3 -B scripts/publicar.py --publicar`. O padrão é somente conferência local. A pasta estática sozinha omite as quatro funções. Não enviar o ZIP de código ao módulo de hospedagem de sites estáticos. Não colocar chaves ou dados de clientes no projeto.

Após publicar, conferir o recibo de produção, os quatro módulos, o armazenamento comercial, a leitura pública do News em português e sua renovação no minuto 17. Conferir a versão dos eventos reais com consentimento. Manter exclusões de medição e noindex das calculadoras. Não criar contatos fictícios. Não repetir um envio se a tentativa anterior tiver resultado incerto.

Se o serviço regredir, conferir o ID ativo antes de restaurar a publicação anterior no projeto correto. Manter os registros recebidos depois do envio. A restauração do site não substitui a do banco ou dos objetos. Validar as rotas principais e registrar a recuperação.

## Leitura do recibo local

Uma tentativa abre um registro em `.lr-operacao/` fora do site. O campo `base` aponta para a versão anterior. Após a resposta da CLI, `received` registra o novo ID antes da conferência no domínio. Um registro sem `verified: true` exige conferência no painel, mesmo que a conexão caia antes de devolver o ID. Não repetir a publicação. A rotina confere o horário de renovação no recibo e compara os arquivos de navegação, dieta e diário. Uma edição parcial ou antiga gera alerta no terminal e no registro. A aprovação das rotas não confirma a próxima renovação automática.
