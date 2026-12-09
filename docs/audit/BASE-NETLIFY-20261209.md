# Base pública da candidata de 9 de dezembro de 2026

O projeto lander-rio-oficial publicou o deploy manual `6b198e16b6200aae890ec80d` em 09/12/2026 às 17h21m38s UTC. O campo de commit está vazio. A revisão Git `0d1b7f0087db5bfc562b92f6ae0fd3c0c0bd13df` reproduz a árvore pública observada. O comparativo usou o permalink do deploy, todas as 107 páginas e os ativos conhecidos. [Deploy no provedor](https://app.netlify.com/projects/lander-rio-oficial/deploys/6b198e16b6200aae890ec80d)

| Comparação dos 378 caminhos públicos conhecidos | Arquivos |
| --- | ---: |
| Bytes idênticos | 271 |
| HTML com a injeção literal de Snake Rush | 106 |
| HTML do Radar com a mesma injeção e com dois atributos de Netlify Forms consumidos | 1 |

A injeção ocorre no provedor. A candidata conserva o formulário de origem e usa o snippet existente. O download autenticado do ZIP e da listagem privada retornou HTTP 401. O levantamento comprova equivalência dos caminhos observados. A configuração privada e o inventário completo do drop continuam dependentes do acesso ao artefato administrativo.

## Funções e recuperação

| Função Node 24 | SHA-256 do binário ativo | SHA-256 no pacote da PR #48 antes da remediação |
| --- | --- | --- |
| commercial-health | `9e600123d5c862bcbc0e3ec2ab427562f22aa16858927d204f394f327b1261f3` | `54ef393db044a36d3595a7db2e02091faddd5a6a8c5edfc2bd974f033b3feaef` |
| commercial-lead | `25c8f6533fbb7d03785a86626987948722779856f783bbac99fcb0160ea83cc2` | `edfbf96c54cc2a6696c38055eda1462e0d72f58c3a532fdbb25dfaf50d389f38` |

O artefato da PR #48 reproduz as funções de um deploy anterior. A diferença de bytes no atual deixa em aberto a proveniência e o comportamento das funções hospedadas. O build local comprova o funcionamento das funções da candidata em ambiente isolado. A promoção requer a reconciliação e a homologação do conjunto exato. [Procedimento de promoção](PUBLICACAO.md)

Antes de qualquer publicação, reconfirmar o deploy vigente e preservar as referências do snippet, das funções Edge e do banco que forem alterados. Para recuperar o estado observado, selecionar o deploy `6b198e16b6200aae890ec80d` em **Deploys**, usar **Publish deploy** e confirmar que esse ID voltou a ser o publicado. Verificar home, Radar, comparador de proteína, dieta, treino, sitemap e GET do health. Conferir os digests das duas funções, resposta de prontidão do armazenamento e estado do snippet. Restaurar separadamente a versão Edge anterior se ela tiver sido alterada. O rollback de arquivos na Netlify preserva os dados do banco e não desfaz alterações de configuração ou migrações.
