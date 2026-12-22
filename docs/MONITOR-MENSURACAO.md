# Monitor de mensuração

Use o código da versão aprovada na raiz do repositório. Python 3.10+ com base de fusos basta para conferir a integridade, as páginas públicas e os totais agregados. Para os testes de navegador, disponibilize o Playwright para Node e os três motores da suíte. O monitor não cria agenda, altera produção nem envia notificações. Ele gera JSON para as rotinas existentes.

## Quando executar

| Momento | Rotina a aproveitar | Verificação |
| --- | --- | --- |
| Antes de publicar | Validação local do pacote | Conferir arquivos, links internos, erros de JavaScript e eventos em navegadores isolados |
| Após uma publicação autorizada ou na conferência de versões | Controle de Versões | Comparar a versão aprovada com conteúdo e cabeçalhos públicos |
| Diariamente, com os resultados já consultados | Acompanhamento diário e Growth | Conferir o último período com cobertura adequada em ambas as ferramentas |
| Revisão semanal | Funil Semanal | Revisar a discrepância e os eventos comerciais junto da [conferência de atendimento](RECONCILIACAO-ATENDIMENTO.md) |

Não foi alterada nenhuma rotina remota. A execução programada depende da integração destes comandos ao processo existente. Não há coleta de novas credenciais, instalação de agentes, infraestrutura paga ou envio de eventos para testar a produção.

## Verificação técnica

```sh
python3 -B -m unittest scripts.test_monitor_mensuracao scripts.test_reconciliar_atendimento
python3 -B scripts/monitor_mensuracao.py --navegadores
python3 -B scripts/monitor_mensuracao.py --producao
```

- Sem opções, usa as quatro verificações de `scripts/release_gate.py` para manifesto SHA-256, referências HTML e CSS, sitemap e metadados. Um link interno inválido ou a alteração de um arquivo sem revisar o manifesto interrompe a aprovação. Destinos externos ficam fora do escopo.
- `--navegadores` chama `node --test tests/measurement.test.cjs` com tráfego interceptado. Testa erros de JavaScript, duplicações, falhas e consentimento. Para avaliar também o transporte do GA4, a suíte aceita a variável `LR_QA_GTAG_FILE` com um arquivo local revisado. Sem essa cópia, a fila da tag prova a emissão do comando. O recebimento exige conferir os relatórios de uso real autorizado.
- `--producao` faz somente GET de recursos estáticos no domínio exato `landerrio.com.br`, sem seguir redirecionamentos ou executar código publicado. Compara as versões de scripts referenciadas na home e as rotas críticas de `publicar.pages` com o pacote local. Confere também a política CSP das páginas e os tipos MIME dos scripts. Para na primeira divergência. Antes de publicar, diferenças com o candidato são esperadas. Para investigar uma versão ativa, compare com o pacote desse deploy.
- As opções podem ser combinadas. Para analisar uma falha local em detalhe, execute a suíte diretamente ou `python3 scripts/release_gate.py html` com a categoria indicada em `local`.

## Importar somente totais

Use arquivos privados fora da pasta do site e do repositório. No exemplo, `../privado` já existe e os arquivos de saída são novos.

```sh
python3 -B scripts/monitor_mensuracao.py --modelo --fim 2026-12-21 > ../privado/modelo.csv
python3 -B scripts/monitor_mensuracao.py --dados ../privado/preenchido.csv --fim 2026-12-21
```

Use o mesmo dia final nas duas chamadas. Por padrão a semana termina três dias antes de hoje, permitindo pelo menos 48 horas para processamento. Uma semana mais recente pode mudar. O programa recusa hoje, datas futuras, séries inesperadas, duplicações e domínios ou fusos diferentes dos esperados.

1. Use o host exato `landerrio.com.br` e sete dias consecutivos encerrados em `America/Rio_Branco`, fuso da propriedade GA4 548953010. No PostHog 549264, agrupe por `toDate(timestamp, 'America/Rio_Branco')` com o filtro `properties.$host = 'landerrio.com.br'`. Use o intervalo da meia-noite inicial até a meia-noite imediatamente após o último dia, exclusiva. Totais prontos em UTC ou no fuso de São Paulo não bastam para reagrupar os dias.
2. Filtre tráfego de teste e prévias na origem. Use contagem de eventos por dia. As três séries obrigatórias são GA4 `page_view`, PostHog `$pageview` e PostHog `site_visit`. As duas séries do PostHog representam a mesma etapa. Compare sem somá-las.
3. Para analisar apenas visitas, remova todas as linhas dos demais eventos. Para cada evento adicional informado, use sete dias e as duas fontes. Para cadastro, compare `generate_lead` com `lead_type=utility_registration` no GA4 a `utility_registration_confirmed` no PostHog. Use contagem de eventos, pois a configuração de evento-chave pode contar uma vez por sessão. Mantenha `contact_path=total`. Os percursos ficam na rotina de reconciliação, que usa o fuso de São Paulo e outro intervalo.
4. Em `cobertura`, use `completa` com quantidade inteira para um relatório de dia inteiro, `parcial` com a quantidade observada ou `indisponivel` com quantidade vazia. Só use zero se a consulta válida cobriu o período e não encontrou eventos. Guarde o horário da extração e revise números sujeitos a atraso. Não inclua identificadores de visitantes, mensagens, dados de formulários ou calculadoras.

## Interpretação e resposta

As regras iniciais de triagem consideram o volume baixo. Uma fonte zerada e outra com pelo menos três eventos no último dia gera alerta. O mesmo ocorre se a primeira ficar zerada por dois dias e a segunda tiver atividade em ambos. Se ambas ficarem sem visualizações por dois dias após pelo menos cinco visualizações GA4 nos cinco anteriores, ou por toda a semana, o monitor sinaliza ausência de tráfego observado. Diferença semanal de pelo menos cinco eventos e 30% do maior total gera alerta. Falta de cobertura bloqueia o respectivo total semanal. Os números sozinhos não identificam duplicatas, causa técnica ou perda de clientes.

A saída `0` indica aprovação nas verificações selecionadas, `1` indica alerta ou falha e `2` indica entrada inválida. Campos `null` indicam etapas não executadas ou valores indisponíveis. Se houver alerta, confira o intervalo, os filtros, o processamento e o deploy ativo, depois execute a suíte local. Se uma publicação introduziu regressão confirmada, encaminhe a evidência ao responsável pela reversão. Não gere conversões artificiais nem republique automaticamente.

## Ambiente de teste

Use o Playwright já instalado ou prepare em uma pasta temporária separada as versões fixadas pelo projeto. O comando de instalação dos motores requer as bibliotecas do sistema indicadas pela ferramenta.

```sh
tools_dir=$(mktemp -d)
cp scripts/commercial-homologation-tools/package*.json "$tools_dir/"
npm ci --prefix "$tools_dir" --no-audit --no-fund
export NODE_PATH="$tools_dir/node_modules"
node "$NODE_PATH/playwright/cli.js" install chromium firefox webkit
node --test tests/measurement.test.cjs
for engine in chromium firefox webkit
do
  LR_PH_BROWSER_QA=1 LR_CONSENT_ENGINE="$engine" node --test scripts/consent-flow.test.cjs || exit 1
done
```

O caminho opcional LR_QA_GTAG_FILE deve apontar para uma cópia local revisada da biblioteca do fluxo. Nenhum teste necessita de cookies reais. O roteador Playwright intercepta as chamadas, e o teste da tag usa um proxy local fechado. No repositório completo, tests/validar.sh inclui o conjunto Chromium. O trabalho isolated-commercial-review já carrega scripts/posthog-browser.test.cjs e passa a rodar a matriz de mensuração nas execuções elegíveis. Os gatilhos e as agendas remotas permanecem inalterados. O ZIP de publicação contém os testes de mensuração, não o histórico Git nem o fluxo de integração inteiro.

## Contrato dos eventos

| Ação autorizada | PostHog | GA4 |
| --- | --- | --- |
| Abertura elegível | site_visit e $pageview, uma ocorrência de cada | page_view manual, uma ocorrência |
| Primeiro uso de treino ou dieta | utility_started | utility_started |
| Resultado exibido | utility_result_displayed | utility_result_displayed |
| Confirmação com recibo válido e sem indicação de duplicata | utility_registration_confirmed | generate_lead com lead_type utility_registration |
| Ação de interface | cta_interaction | cta_interaction |
| Abertura comercial do WhatsApp | whatsapp_open_click além do CTA | whatsapp_open_click além do CTA |

Visita e etapas da ferramenta são únicas por documento. Um novo clique legítimo conta novamente. contact_path se aplica à abertura comercial e à solicitação salva. Pode ser direct, after_utility ou unknown se a sessão não for confiável. O suporte das ferramentas educacionais fica fora da medição comercial. O caminho é revisado por lista de permissão. UTM válida é filtrada na entrada, o GA4 usa origem e meio aprovados como par e mantém sua própria atribuição de sessão. O PostHog usa os campos sanitizados nos eventos personalizados. $pageview não carrega a campanha ou a referência comercial. Os campos de formulários e as entradas das calculadoras ficam fora da mensuração.

O estado local LanderGA4.getStatus().loader informa idle, conflict, offline, loading, failed ou loaded. O último significa que o recurso carregou. Confira o recebimento separadamente. A recuperação de configuração atrasada usa o histórico em memória do consentimento atual, limitado a 100 entradas. Quando o navegador indica falta de rede, o PostHog guarda até 50 tentativas não iniciadas neste documento por menos de 30 minutos e a tag aguarda a reconexão. Revogar descarta pendências. Não há reenvio de POSTs com resultado incerto nem contorno de bloqueadores. Fechar o documento pode perder eventos ainda não enviados.
