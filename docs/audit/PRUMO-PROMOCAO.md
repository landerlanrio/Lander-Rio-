# PRUMO — portões de promoção e experimento de crescimento

Estado: candidato; não é autorização de publicação. Procedimento de promoção: [PUBLICACAO.md](PUBLICACAO.md). Não alterar tokens, segredos, formulário, Supabase, snippets ou domínio para contornar um bloqueio de acesso.

## Provas e liberação

- CI estrutural e testes de navegador em loopback devem passar para a revisão exata.
- O workflow PRUMO - verified promotion packages gera quatro ZIPs, inventários e SHA256SUMS pelo empacotador existente; não publica.
- Registrar imediatamente antes da promoção: site ID e deploy ativo de homologação e produção, identidade do projeto Supabase correspondente, inventário de funções/rotas, formulários e snippets. Conferir somente configurações necessárias, sem exportar valores de segredos. Se o deploy vigente mudou desde uma auditoria anterior, reconciliar com a baseline antes de substituir.
- Em homologação hospedada, confirmar marker /qa-build.json e health com X-Lander-QA-Source correspondente ao commit, X-Robots-Tag noindex, fila isolada, CRM/outbound desativados e proxies não comerciais bloqueados.
- Testar PRUMO no navegador real: 900 g / R$120 / porção 30 g / proteína 24 g versus 1000 g / R$140 / porção 30 g / proteína 20 g; resultados R$4,17 e R$5,25. Testar preço inválido, porção maior que peso líquido, mudança que invalida resultado, salvamento e exclusão, download PNG 1080x1350, teclado, 320–1280 px, bloqueio de tráfego externo e dados serializáveis. Repetir em Safari no iPhone físico. Não submeter dados pessoais nem criar registros reais.
- Verificar prévias de dieta/treino com perfis fictícios, preservação dos respectivos gates, links, recursos estáticos, canonical e resposta HTTP. Testes comerciais hospedados devem seguir estritamente a fixture de homologação. Não fazer testes de submissão em produção.
- Promover somente após revisão específica, aceite dos portões e autorização de produção. Confirmar a origem e o inventário real dos componentes; não redeployar funções sem alteração ou necessidade comprovada. Seguir rollback de PUBLICACAO.md. Depois, GETs de leitura: home, ferramentas, rota nova, dieta, treino, sitemap e health; não enviar leads. Não confundir resposta 200 com indexação.

## Pesquisa com oito participantes voluntários

Roteiro para moderador, sem coleta de nome, telefone, informações corporais ou diagnóstico. Consentimento verbal para o teste; registro anônimo por código P01–P08, sem gravação por padrão.

Tarefa A: mostrar os dois rótulos fictícios citados acima, pedir para descobrir qual tem menor custo por 25 g. Não orientar cliques.
Tarefa B: alterar somente o preço B para R$100 e explicar o novo resultado.
Tarefa C: salvar localmente, atualizar a página, recuperar e apagar a comparação.
Perguntas: “O que 25 g significa nesta tela?”; “O menor preço prova qualidade ou indica quanto você precisa consumir?”; “Em que situação usaria de novo?”.
Registre sucesso sem ajuda, tempo, erros, confusão, motivo de retorno. Não tratar intenção declarada como retenção observada. Meta inicial: pelo menos 6/8 completam A sem ajuda e explicam a unidade; nenhuma confusão grave de prescrição ou qualidade. Se houver falha, corrigir e repetir com novos participantes. A amostra serve para detectar problemas, não estimar a população.

## Revisão editorial

Revisor qualificado verifica fórmula, coerência de unidades, exemplos, limite de rótulo versus análise laboratorial, alimento cru/cozido/drenado, rendimento e custo proporcional. Registrar nome profissional, data, versão, comentários e aceite real; não criar credenciais fictícias. Proibir prescrição, promessas e inferências de qualidade do alimento a partir do custo.

## Distribuição proposta (não publicar automaticamente)

Gancho: “O pote mais barato custa menos por proteína?”
Carrossel de oito telas: 1 pergunta; 2 preço A e B fictícios; 3 porção; 4 concentração; 5 fórmula; 6 conta A; 7 conta B; 8 comparação, limites e convite à calculadora gratuita. Identidade Cartaz de Rua vigente. Link somente após teste da URL em produção. Sem publicidade de medicamentos ou produtos sujeitos a restrição.
Legenda proposta: “Compare o preço da embalagem e a proteína declarada na mesma base. Neste exemplo fictício, A custa R$4,17 e B R$5,25 por 25 g de proteína. Isso é uma unidade de comparação, não recomendação por refeição. Menor custo não comprova qualidade. Faça sua própria conta na ferramenta gratuita da Landerlan Rio.”
Não publicar a pauta antes de aprovação e disponibilidade da URL.

## Medição de 30/60/90 dias

- Base: consulta GSC por página e consulta (exportar parâmetros, data e métricas); separar marca de consultas não associadas à marca. Inspecionar /dieta/, /treino/, /ferramentas/ e nova rota só depois de servir a revisão. Páginas em noindex por revisão não devem ser alteradas.
- Dias 1–30: teste qualitativo, revisão editorial, indexação da rota, links internos, dados de consultas, erros técnicos. Dias 31–60: testar demonstrações editoriais e observar consultas e visitas. Dias 61–90: decidir expansão, ajuste ou retirada de prioridade pela evidência.
- PRUMO permanece sem analytics no MVP: não alegar número de conclusões, retorno ou conversões reais que não foram medidos. Uma eventual coleta futura deve ser específica, consentida, sem valores de entrada/resultado, replay ou dados de saúde. Click, visita, conversa e venda são medidas distintas.
- Demanda e dificuldade de busca brasileiras das finalistas seguem não verificadas por limites de acesso. Volumes de temas amplos não podem ser atribuídos a calculadoras. Não gastar créditos, contratar plano, publicar ou alterar configuração para preencher lacunas.
