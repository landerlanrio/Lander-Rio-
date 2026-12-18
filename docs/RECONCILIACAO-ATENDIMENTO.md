# Conferência semanal do atendimento

Esta conferência compara contagens diárias do site em dois períodos consecutivos de sete dias completos, no horário do Rio. Funciona localmente com Python 3.10 ou posterior e a base de fusos do sistema. Não consulta contas, não envia eventos e não modifica o site.

## Como executar

Na raiz do pacote, em uma pasta de trabalho privada, use um nome novo para cada saída. Guarde os arquivos de dados fora do site e do repositório. Exemplo para 03–09 e 10–16/12/2026, com os arquivos em uma pasta privada já existente.

```sh
python3 scripts/reconciliar_atendimento.py --modelo --fim 2026-12-16 > ../privado/totais-2026-12-16.csv
```

Preencha o CSV. Depois execute a conferência com o mesmo dia final.

```sh
python3 scripts/reconciliar_atendimento.py ../privado/totais-2026-12-16.csv --fim 2026-12-16 > ../privado/conferencia-2026-12-16.json
python3 scripts/test_reconciliar_atendimento.py
```

Sem `--fim`, o último dia é ontem no Rio. O script recusa hoje ou uma data futura. Cada dia vai de meia-noite até a meia-noite seguinte, exclusiva. Converta os horários na origem antes de agrupar. Um total diário em UTC sozinho não permite reconstruir o dia local.

## Escopo e contagem

Use o domínio exato `landerrio.com.br`, a propriedade GA4 548953010 e o projeto PostHog 549264. Exclua prévias, homologação, testes e suporte das ferramentas. Mantenha o mesmo intervalo e os mesmos critérios nas duas plataformas. O programa valida o formato e o período declarados. A seleção da propriedade e a deduplicação na origem precisam ser conferidas na extração.

| Fonte | Métrica de entrada | Unidade |
|---|---|---|
| ga4 e posthog | whatsapp_open_click | Cliques comerciais. Não incluir cta_interaction, click automático ou visualizações |
| ga4 e posthog | commercial_request_saved | Confirmações analíticas de gravação com consentimento. Não equivalem ao total do banco |
| ga4 e posthog | utility_started e utility_result_displayed | Eventos de início e de resultado em linhas separadas |
| ga4 | generate_lead | Apenas cadastro de ferramenta, filtro lead_type = utility_registration |
| posthog | utility_registration_confirmed | Cadastro confirmado de ferramenta. É a mesma etapa do generate_lead filtrado |
| banco | protocolos_unicos | Um por solicitação do site efetivamente gravada, na data da primeira gravação. Excluir reenvios do mesmo protocolo |
| whatsapp | conversas_recebidas | Uma por conversa atribuída ao site, na data da primeira mensagem recebida. Excluir respostas, mensagens enviadas e repetições |

Na origem operacional autorizada, conte os protocolos e as conversas distintas antes de agrupar por dia. Não transporte protocolos, textos, telefones, e-mails, IDs, chaves ou credenciais. Se faltar atribuição verificável ao site, marque conversas como indisponíveis. A ferramenta não cruza pessoas e não deduz recebimento a partir de um clique.

Para cliques e confirmações analíticas, informe o total diário por fonte e, separadamente, três subconjuntos exclusivos do campo `contact_path`.

- `direct` identifica o contato sem interação anterior observada no planejador de treino ou dieta na mesma sessão consentida. Independe do canal de aquisição.
- `after_utility` indica uso anterior de uma dessas ferramentas nessa sessão. Só abrir uma página, ler um guia ou acessar a ficha em PDF não indica uso de treino ou dieta.
- `unknown` cobre eventos sem percurso verificável, inclusive versões anteriores sem o campo. Se a dimensão não estiver disponível na consulta, deixe o detalhamento indisponível e preserve o total.

No GA4, use a dimensão de evento `contact_path` se estiver disponível no relatório ou nos dados exportados. No PostHog, use a propriedade homônima. O script não configura dimensões externas nem reclassifica visitas históricas. As demais métricas usam somente `total`. A comparação usa eventos aditivos. Usuários únicos e sessões diárias não entram nessa soma.

## Exemplo sintético

CSV em UTF-8, separado por vírgulas. Uma linha por dia, fonte, métrica e percurso. Os números abaixo são fictícios.

```csv
data,dominio,fuso,fonte,metrica,contact_path,cobertura,quantidade
2026-12-10,landerrio.com.br,America/Sao_Paulo,ga4,whatsapp_open_click,total,completa,3
2026-12-10,landerrio.com.br,America/Sao_Paulo,ga4,whatsapp_open_click,direct,completa,2
2026-12-10,landerrio.com.br,America/Sao_Paulo,ga4,whatsapp_open_click,after_utility,completa,1
2026-12-10,landerrio.com.br,America/Sao_Paulo,ga4,whatsapp_open_click,unknown,completa,0
2026-12-10,landerrio.com.br,America/Sao_Paulo,posthog,whatsapp_open_click,total,completa,2
2026-12-10,landerrio.com.br,America/Sao_Paulo,banco,protocolos_unicos,total,parcial,1
2026-12-10,landerrio.com.br,America/Sao_Paulo,whatsapp,conversas_recebidas,total,indisponivel,
```

- `completa` exige um inteiro, inclusive 0 se a fonte confirmar zero naquela consulta já processada. A cobertura se refere à fonte e ao recorte, sem pressupor rastreamento universal.
- `parcial` exige a quantidade observada e impede a comparação entre semanas. Use quando o recorte estiver incompleto.
- `indisponivel` exige o campo de quantidade vazio. Uma linha ausente tem o mesmo efeito. Uma consulta vazia por atraso ou falta de acesso não confirma zero.

## Como interpretar o resultado

O JSON mostra observações por fonte e cobertura por período. `observado` inclui dados parciais. `total` exige sete dias completos. `variacao_absoluta` só aparece com valor numérico se as duas semanas forem completas. O cadastro do GA4 aparece sob o nome comum `utility_registration_confirmed`.

O exemplo sinaliza três cliques no GA4 e dois no PostHog em 10/12, com semanas incompletas e conversas desconhecidas. Investigue primeiro a cobertura, depois consentimento, horário, dimensão, filtros, entrega e reenvios. O script recusa linhas duplicadas e percursos completos incompatíveis com o total. Diferenças entre confirmações analíticas e protocolos podem refletir consentimento ou atraso. Os alertas não comprovam perda de atendimento. Não some fontes nem calcule conversão entre cliques e conversas sem vinculação autorizada e sequência verificável.
