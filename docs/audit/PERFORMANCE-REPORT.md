# Performance móvel

A medição cobre a home, o varejo e o índice da enciclopédia. O comparativo usa três navegações frias por página e versão, 18 no total. Cada célula apresenta a mediana antes → depois. A amostra permite avaliar a candidata local. Dados reais de INP, LCP e CLS no percentil 75 permanecem sem verificação.

| Página | Performance /100 | FCP (s) | LCP (s) | CLS | TBT (ms) | TTFB simulado (ms) | Transferência (KiB) |
|---|---:|---:|---:|---:|---:|---:|---:|
| home | 75 → 77 | 3.47 → 3.16 | 4.74 → 4.66 | 0.000 → 0.006 | 15 → 35 | 455 → 452 | 861.2 → 797.9 |
| varejo | 95 → 95 | 2.11 → 2.11 | 2.59 → 2.57 | 0.001 → 0.001 | 63 → 0 | 453 → 452 | 301.4 → 258.1 |
| enciclopedia | 92 → 92 | 2.25 → 2.26 | 3.01 → 3.06 | 0.017 → 0.023 | 0 → 26 | 453 → 453 | 413.3 → 370.2 |

## Intervenções e verificação visual

A home solicitava uma folha de 21.414 bytes para os arquivos de marcas. Somente as regras de apresentação dos logotipos e das legendas editoriais se aplicavam à página. Elas agora acompanham o CSS específico da home. A requisição bloqueante saiu do caminho de renderização e a folha específica cresceu 827 bytes. O navegador também descobre a fonte Barlow Condensed do título principal diretamente no HTML.

O favicon, requisitado nas três páginas, passou de 56.707 para 12.071 bytes. A versão de 192 × 192 px deriva do PNG original. Na simulação da aba a 32 × 32 px, o erro quadrático médio normalizado em raiz foi 0,00272. O ícone de toque possui arquivo próprio. Os estilos calculados do título, das legendas e dos logotipos coincidiram no Chromium a 390 e 1440 px. As capturas da home com a imagem principal decodificada coincidiram pixel a pixel nessas duas larguras.

Uma primeira candidata apresentou CLS de 0,121 na home móvel. A entrada do painel de consentimento alterava o preenchimento vertical do hero depois da primeira pintura. Em telas de até 600 px, as mesmas medidas agora se aplicam desde o primeiro layout. Nos três retestes, o CLS da home ficou abaixo de 0,01. As preferências de privacidade continuam acessíveis. [Execuções intermediárias](evidence/performance/home-intermediaria.json)

## Leitura dos resultados

A mediana do Lighthouse foi 100 em acessibilidade, boas práticas e SEO nas três páginas e nas duas versões. Na candidata, somente o varejo atingiu 95 em performance. As três rotas atenderam ao limite de CLS e ficaram acima de 2,5 s de LCP. A redução dos bytes transferidos se repetiu nas três rotas. A duração do processamento varia com a carga da máquina compartilhada. As medianas de três amostras descrevem esta execução e permitem ver onde a meta local ficou pendente. O LCP da home é o título `#hero-title`. Na segunda navegação final, o Lighthouse atribuiu o atraso principalmente à renderização do texto e estimou economia potencial de 1,73 s nas seis folhas CSS bloqueantes. `flagship-2026.css` e `flagship-reference-rc6.css` responderam por cerca de 75 KiB transferidos, somados, e 49 KiB de CSS classificados como ociosos naquela navegação. Esses arquivos também estilizam menus, diálogos e outros estados e larguras. A cobertura de uma navegação inicial não permite remover todas as regras classificadas como ociosas. O CLS da amostra deve ser interpretado junto com o estado inicial e a duração limitada de uma navegação Lighthouse.

## Controle de compressão da home

Um segundo servidor local negociou gzip para HTML, CSS, JS, JSON e SVG e manteve os formatos binários originais. Repetimos o perfil móvel a frio três vezes por configuração. A terceira configuração juntou duas folhas de estilo em uma cópia temporária.

| Versão com gzip | Performance /100 | LCP (s) | FCP (s) | CLS | KiB transferidos |
|---|---:|---:|---:|---:|---:|
| Baseline | 84 | 3.76 | 2.56 | 0.007 | 697.5 |
| Candidata | 85 | 3.84 | 2.41 | 0.007 | 649.2 |
| Experimento de unificação | 86 | 3.76 | 2.41 | 0.007 | 648.8 |

A compressão reduziu o peso e o LCP observados nos dois estados em relação ao servidor sem compressão. Entre as versões com gzip, o LCP mediano da candidata aumentou cerca de 80 ms, apesar da transferência menor. A cópia com CSS unificado eliminou mais uma requisição e economizou cerca de 70 ms frente à candidata, efeito pequeno diante da variação entre cenários na máquina compartilhada. Conservamos a organização das folhas já validadas. A política de cache real, HTTP/2 ou HTTP/3, a taxa de acerto na CDN e a latência geográfica precisam de observação hospedada para estimar o impacto em visitantes. [Resultados individuais com gzip](evidence/performance/gzip-home.json)

## Reprodução e evidências

Lighthouse 13.0.3 e Chromium 156 em Linux. Em cada versão, sirva a pasta `site` com `python3 -m http.server --bind 127.0.0.1`. Foi usada a revisão `9da1c86` para o baseline. O servidor Python envia arquivos sem compressão HTTP e não reproduz os cabeçalhos, a CDN ou a injeção de HTML do Netlify. O laboratório bloqueou HTTPS externo. O perfil móvel padrão simula 412 × 823 px, DPR 1,75, RTT 150 ms, 1.638,4 Kbit/s e CPU 4×. Repita cada rota três vezes em processos novos, com cache frio.

```sh
CHROME_PATH=/usr/bin/chromium lighthouse "$ROTA_LOCAL" \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output-path="$SAIDA_JSON" --quiet \
  --chrome-flags='--headless --disable-gpu --no-sandbox --disable-dev-shm-usage' \
  --blocked-url-patterns='https://*'
```

Os 18 JSON completos preservam configuração, auditorias, carregamento da página e resultados individuais. O arquivo compacto de métricas facilita recalcular as medianas. [Relatórios originais](evidence/performance/lighthouse-json.tar.xz) · [Métricas por execução](evidence/performance/runs.json)

## Candidata de liberação de 3 de dezembro

A home passou a carregar uma folha de estilo composta na ordem original da cascata. Os scripts de consentimento, métricas e funções da página continuam identificáveis individualmente. O navegador pode adiar o layout das seções que ainda estão fora da tela. A fonte variável do mesmo desenho de DM Sans atende aos pesos usados em português. O título usa um subconjunto de Barlow Condensed com os caracteres da própria chamada. A foto móvel e a assinatura têm variantes menores para as densidades em que há ganho.

| Servidor local, cache frio | Performance antes → depois | LCP antes → depois | FCP antes → depois | Transferência antes → depois |
|---|---:|---:|---:|---:|
| Texto com gzip | 79 → 97 | 3.849 → 2.500 s | 2.424 → 1.526 s | 649.2 → 359.8 KiB |
| Python sem compressão | 66 → 85 | 4.671 → 4.059 s | 3.310 → 2.109 s | 797.9 → 512.2 KiB |

As medianas incluem todas as três execuções de cada grupo. Na candidata com gzip, o LCP mediano mediu **2.499,94 ms**. Duas execuções atingiram 95 pontos e 2.500 ms. Uma registrou 44 pontos, LCP de 5.471 ms e 5.101 ms de bloqueio da thread principal no executor compartilhado. A margem da mediana foi inferior a 1 ms. O controle sem compressão continuou acima do limite de LCP. Acessibilidade, boas práticas e SEO tiveram mediana de 100 nos quatro grupos. Os limites de desempenho de campo e o INP p75 ainda dependem de dados de visitantes. [Resultados e hashes](evidence/release-performance-home.json) · [12 relatórios Lighthouse](evidence/release-home/lighthouse-json.tar.xz)

A posição e as dimensões do título, da legenda e dos dois CTAs coincidiram nas capturas a 390 e 1440 px. A diferença quadrática média normalizada em RGB foi 1,88% no celular e 0,77% no desktop. O teste acionou a galeria, navegou até as ferramentas e voltou à abertura. A navegação direta ao rodapé também atualizou o botão do guia. Com JavaScript desativado, os dois links comerciais permaneceram visíveis nas duas larguras. As imagens colocam a referência à esquerda e a candidata à direita. [390 px](evidence/release-home/comparacao-390.webp) · [1440 px](evidence/release-home/comparacao-1440.webp)

### Manutenção dos ativos da home

Edite as folhas listadas em `scripts/build_home_css.py` ou os ajustes em `content/home-performance.css`. Execute `python3 scripts/build_home_css.py` e depois `node --test scripts/home-css.test.cjs`. O teste compara o CSS servido com as fontes atuais.

A fonte DM Sans corresponde ao arquivo `files/dm-sans-latin-wght-normal.woff2` do pacote npm `@fontsource-variable/dm-sans@5.3.0`. O licenciamento OFL acompanha as fontes em `site/assets/home/OFL.txt`. O HTML usa as fontes históricas como fallback para caracteres adicionais. Para reproduzir as três derivações locais, execute da raiz do checkout com FFmpeg 7.1.5, FontTools 4.57.0 com Brotli e Pillow 13.0.0. O diretório temporário permite comparar os resultados antes de integrar uma atualização.

```sh
qa_media_dir=$(mktemp -d)
ffmpeg -hide_banner -loglevel error -i site/assets/flagship-hero-mobile-rc2.jpg \
  -vf scale=756:1344:flags=lanczos -c:v libaom-av1 -threads 2 -still-picture 1 \
  -crf 42 -cpu-used 4 -pix_fmt yuv420p "$qa_media_dir/home-hero-mobile-rc2-756.avif"
python3 -m fontTools.subset site/assets/fonts-rc6/0ec6b3cca2df54f1.woff2 \
  '--text=O LIMITEÉ SÓ OINÍCIO.' --flavor=woff2 \
  --output-file="$qa_media_dir/home-heading.woff2"
python3 - "$qa_media_dir/home-lockup-250.webp" <<'PY'
from PIL import Image
import sys
image = Image.open('site/assets/lander-rio-lockup-v25.webp')
image.resize((250, 52), Image.Resampling.LANCZOS).save(sys.argv[1], quality=93, method=6)
PY
```
