# LANDERLAN RIO | Entrega de 20 de dezembro de 2026

Versão candidata preparada sobre os arquivos originais da publicação 6b24e8077421c411f83a0156. O GitHub ab39522 é o ancestral. A pasta pública é site/. O pacote inclui as duas funções, os módulos de atendimento e netlify.toml. Não publicar apenas os arquivos estáticos.

Execute na raiz do pacote em ambiente local com Python 3.12 e Node 24

    python3 -B scripts/publicar.py --local
    python3 -B scripts/verify_site.py
    python3 -B scripts/smoke_http.py
    python3 -B scripts/test_publicar.py

As mensagens de prévia e publicação do último teste são simulações. O script de publicação confere a base ativa antes de operar. Se ela mudar, interrompa e refaça a comparação. Validar a prévia no projeto correto e rever a disponibilidade de créditos antes de autorizar a promoção. Não reutilizar a autorização de outra publicação.

Depois da promoção, conferir o manifesto, os canais, o resumo do treino, a medição do guia, os formulários e as duas funções. Se houver regressão, a referência para reversão é a versão de 18 de dezembro às 05h do Rio. Preservar o banco e os dados locais. O ajuste do IndexNow pertence ao repositório e não é executado por este pacote.

## Critérios para avançar

- Use o projeto lander-rio-oficial. A implantação precisa empacotar as duas funções da Netlify. O envio avulso da pasta site não preserva o atendimento.
- Confirme a versão vigente pelo painel. Antes de alterar a produção, a prévia deve mostrar os canais corretos na página inicial, em Contato, em Autenticidade e no resumo de treino.
- Recuse os cookies opcionais e inspecione a rede no guia de calistenia. Não deve haver evento de medição. Em teste isolado com consentimento deve ocorrer uma única visualização por destino.
- O serviço de saúde precisa confirmar armazenamento disponível. Nunca use dados de clientes no teste. Teste o recebimento com dados fictícios apenas no ambiente isolado.
- Se a prévia divergir do pacote, não promova. O comando de prévia consome recursos da plataforma e exige autorização. A verificação local não cria prévia.

## Registro das mudanças

A base é o pacote original da produção de 18/12, às 05h do Rio. A comparação com a versão da main, às 02h10, revelou 66 arquivos alterados e cinco novos no manifesto. Os recursos de busca, os fluxos de atendimento e os dados estruturados foram preservados, exceto a referência ao Instagram indisponível. A nova versão não altera o banco, os domínios ou a política de consentimento.
