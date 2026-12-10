# Minha Performance · homologação de 10/12/2026

O diário fica em `/meu-treino/`. O acesso por `/treino/` usa a ficha já liberada. A opção em `/dieta/` copia os nomes dos alimentos, preparo e porções. A central `/ferramentas/` dá acesso direto a uma ficha de exemplo. O exemplo usa o gerador de treino existente com parâmetros fixos, sem preencher o cadastro e sem representar uma prescrição individual. Os planejadores mantêm as condições originais de acesso.

## Guia de movimentos em 3D

O botão **Ver execução** fica ao lado dos dados de cada exercício da sessão e na lista de Minha ficha. Na tela inicial, o Guia de movimentos permite buscar os 87 exercícios existentes pelo nome ou pelo grupo muscular, mesmo sem iniciar uma sessão. Os endereços internos `/meu-treino/#movimentos/1` e `/meu-treino/#movimentos/74` abrem o supino e o agachamento livre. Um nome desconhecido não recebe uma demonstração por aproximação.

O modelo articulado e os equipamentos são ilustrações originais. O código desenha os movimentos localmente, sem câmera, serviços de vídeo ou captura de dados. Deslize sobre o modelo para girar, use Ângulo para alternar entre cinco vistas e ajuste o ritmo em 0,5×, 0,75× ou 1×. A barra de reprodução pausa a animação para examinar qualquer posição. A preferência por movimento reduzido inicia o guia em pausa. Quando há descanso ativo, o tempo permanece visível e a contagem continua.

Os exercícios isométricos mostram a sustentação da posição. Os equipamentos e as proporções são esquemáticos. As instruções educativas e os modelos ainda não foram avaliados individualmente por um profissional de educação física. Consulte as [referências por família de movimento](GUIA_MOVIMENTOS.md).

## Privacidade e limites

A chave local `lr.performance.v1` contém a sessão ativa, os registros, a meta e as refeições. O diário consome e remove as chaves temporárias `lr.import.workout.v1` e `lr.import.food.v1` após a transferência. O conteúdo fica acessível a quem usa o perfil do navegador e aos scripts da mesma origem. Não há sincronização, envio para analytics nem novo backend. A página pessoal contém diretiva noindex e não entra no sitemap. Os treinos por tempo não se somam a repetições ou volume de carga.

Ajustes permite exportar o JSON privado, restaurar uma cópia validada com confirmação ou excluir o diário. A remoção mantém os dados independentes dos planejadores. A limpeza do navegador e a troca de origem, perfil ou aparelho podem interromper o acesso à cópia local. A publicação na origem oficial não migra a cópia de homologação. O cartão é composto no aparelho e só abre a folha de compartilhamento após toque. Há download em PNG.

## Instalação e cache

A PWA declara nome, cor de abertura e ícones derivados do símbolo dourado da marca. O sistema do aparelho controla a apresentação de abertura e o modo de tela. O service worker é restrito ao diretório do diário. A primeira abertura é online. Após ativação, 20 arquivos locais permitem abrir e concluir sessões offline. O cache não inclui APIs, origens de terceiros, requisições com consulta, cadastros nem respostas privadas de formulário. Alterações dos arquivos do shell exigem nova versão do cache e atualização do manifesto de integridade. A ativação espera fechar a versão anterior, sem interromper uma sessão. Em iPhone e Android físicos ainda é preciso verificar instalação, persistência de dados entre navegador e ícone, retorno após suspensão e compartilhamento nativo.

## Evidências locais

| Verificação | Resultado |
| --- | --- |
| Guia de movimentos | 87 fichas abertas em Chromium. Conferência de identificação, três instruções e mudança de ângulo. |
| Reprodução integrada e reabertura offline | 9 de 9 combinações em Chromium, Firefox e WebKit com 360, 390 e 430 px. Inclui rascunho da série, cronômetro ativo, busca, ângulo, velocidade, pausa e retorno. |
| Chromium 158, Firefox 153 e WebKit 26.5 em 360, 390 e 430 px | 9 de 9 ciclos com duas sessões, recarga, edição do descanso, comparação e exclusão |
| Reabertura offline nos três motores e larguras | 9 de 9. Rede desligada por emulação em Chromium e Firefox. Servidor desligado em WebKit. Duas séries de 30 kg, 10 e 9 repetições, total de 570 kg. |
| Importação por treino e dieta, inclusive em 1280 px | 12 configurações e 24 fluxos. Respostas de cadastro simuladas em loopback. |
| Backup, corrupção, cota de armazenamento e marcação de refeições | WebKit e Firefox aprovados |
| Auditoria automatizada de acessibilidade com axe no Chromium, 390 px | 7 telas sem violações identificadas pelo conjunto testado. Itens manuais permanecem fora da conclusão. |
| Integridade do site | 107 páginas, 5.072 referências locais, 59 URLs em sitemap, 112 rotas HTTP locais aprovadas |
| Testes Node da bateria ampla do repositório | 247 aprovados, 7 ignorados, 0 falhas |

### Reprodução

Em uma instalação com Python 3.12, Playwright com os navegadores e Node 24, a partir da raiz do repositório, defina CHROMIUM com o caminho do executável disponível.

```sh
python3 scripts/verify_site.py
python3 scripts/audit_indexability.py
python3 scripts/smoke_http.py
node --test scripts/performance-pwa.test.cjs
node scripts/test_workout_registration_retry.mjs
python3 scripts/performance_motion.py --chromium "$CHROMIUM" --all-engines
python3 scripts/live_session.py --chromium "$CHROMIUM"
python3 scripts/live_offline.py --chromium "$CHROMIUM" --all-engines
CHROMIUM="$CHROMIUM" ENGINES="webkit firefox chromium" WIDTHS="360 390 430 1280" python3 scripts/performance_planners.py
python3 scripts/performance_data.py
python3 scripts/performance_accessibility.py --chromium "$CHROMIUM"
```

## Indicadores de uso

Na aba Evolução, os dias distintos de treino nos últimos 7 e 30 dias são individuais. A meta semanal considera segunda a domingo, no fuso local. Para retenção agregada futura, usar como coorte os participantes que concluíram o primeiro treino no dia zero e que já completaram a janela observada. D7 e D30 correspondem, separadamente, à fração dessa coorte com pelo menos um treino concluído no respectivo dia. Separar cada dia de retorno de uma janela móvel de atividade. Não existem resultados de retenção agregada nesta entrega. Não foram adicionados rastreadores, identificadores ou eventos de saúde.

## Reversão

A base desta alteração é `9aeb53cb361a41ad7161e2c36a4ebd68a78a639a`. A candidata não muda a publicação oficial. Antes de qualquer promoção, revisar o diff com relação ao deploy em produção naquele momento e registrar sua referência para restauração. Se o app já tiver sido instalado, ao retirá-lo manter temporariamente uma versão de desativação em `/meu-treino/sw.js` que remova exclusivamente caches de prefixo `lr-meutreino-static-` e desregistre só esse escopo. Preservar o acesso à exportação local antes de remover a rota. Não limpar todos os dados da origem.
