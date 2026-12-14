#!/usr/bin/env python3
"""Local HTML, link and intent inventory. Requires beautifulsoup4.

python scripts/audit_organic.py --out /tmp/report [--port 3000]
Optional --gsc expects a page-level CSV (page, imp_YYYYMMDD_YYYYMMDD,
cliques, CTR_percent, posicao). The first impressions column is the period.
Only use the local QA server for HTTP. No remote links or customer data are read.
"""
import argparse
import csv
import hashlib
import json
import re
from collections import Counter, defaultdict, deque
from http.client import HTTPConnection
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from urllib.robotparser import RobotFileParser

from bs4 import BeautifulSoup
from audit_indexability import header_directives, netlify_headers, sitemap_urls

SITE = Path(__file__).resolve().parents[1] / "site"
ORIGIN = "https://landerrio.com.br"
ND = "ND"

# Editorial hypotheses, independent of GSC metrics. Each row is a distinct intent.
# Key | Primary | Secondary | Variant | Related concepts | Example question
BRIEFS = """
/|Landerlan Rio|atacado e varejo no Rio de Janeiro|landerrio|revenda, canais oficiais|Como escolher entre atacado e varejo?
atacado|atacado Landerlan Rio|atendimento para revendedores|revenda no Rio de Janeiro|condições, prazo, envio|Como consultar as condições de revenda?
varejo|varejo Landerlan Rio|atendimento individual|compra individual|prazo, disponibilidade|Como consultar disponibilidade e prazo?
autenticidade|Landerlan Rio canais oficiais|verificar contato|conferir WhatsApp|domínio, procedência|Como saber se o canal é oficial?
business-desk|parcerias Landerlan Rio|atendimento para empresas|contato empresarial|propostas, canais|Onde encaminhar uma proposta?
contato|WhatsApp Landerlan Rio|contato oficial|telefone Landerlan Rio|mensagem, e-mail|Como falar com a equipe?
entregas|entrega Landerlan Rio|prazos de envio|frete Landerlan Rio|destino, confirmação|Como consultar o prazo de entrega?
equipe|equipe Landerlan Rio|autoria dos conteúdos|quem escreve|responsabilidade editorial|Quem assina as páginas?
perguntas-frequentes|atendimento Landerlan Rio|dúvidas sobre cadastro|perguntas sobre envio|privacidade, contato|É necessário cadastro para falar com a equipe?
politica-editorial|política editorial Landerlan Rio|correção de conteúdos|critérios editoriais|fontes, atualização|Como informar um erro em um artigo?
privacidade|privacidade Landerlan Rio|proteção de dados|dados pessoais|consentimento, armazenamento|Quais dados ficam no navegador?
sobre|sobre a Landerlan Rio|musculação no Rio de Janeiro|quem é a Landerlan Rio|origem, canais|Qual é o papel da Landerlan Rio?
termos|termos de uso Landerlan Rio|limites das ferramentas|condições de uso|finalidade, responsabilidade|Quais são os limites dos recursos educativos?
marcas|marcas Landerlan Rio|diretório de marcas|linhas e marcas|catálogo, fontes|Como localizar um perfil pela linha?
marcas/landerlan-gold|landerlan gold|lander gold|landerlangold|lote, QR Code, Diamond|Como consultar o lote da linha Gold?
marcas/landerlan|landerlan|landerpharma|lander pharma|linhas, catálogo paraguaio|Qual a relação entre Landerlan e Landerpharma?
marcas/indufar|indufar|indufar paraguai|indufar cisa|laboratório, contato, lote|Como consultar um lote da Indufar?
marcas/oxygen-kw-pharma|oxygen kw pharma|oxygen kw|oxygenkw|origem, fabricação, documentos|Oxygen KW Pharma é de onde?
marcas/cooper-pharma|cooper pharma|cooper pharma site oficial|cooperpharma|Índia, Marrocos, domínios|Como distinguir as empresas de mesmo nome?
marcas/geniqs-pharma|geniqs pharma|catálogo Geniqs|domínio Geniqs|fontes, nomes|Como encontrar o catálogo de referência?
marcas/life-peptideos|life peptídeos|catálogo Life|life peptideos|nomenclatura, apresentação|O que significam os nomes no catálogo?
marcas/quimfa|quimfa|catálogo Quimfa|vade-mécum Quimfa|especialidade, índice|Como localizar uma especialidade no índice?
marcas/eminence-labs|eminence labs|catálogo Eminence|apresentações Eminence|nomes, fonte|Como o catálogo diferencia as apresentações?
marcas/eticos|éticos|bioeticos|eticos paraguai|catálogo, linhas|Como diferenciar Éticos e Bioeticos?
marcas/muscle-labs-india|muscle labs india|marca Muscle Labs|Muscle Labs Índia|nomes semelhantes, fontes|Como conferir a identidade da marca?
marcas/topharma|topharma|top gold series|topharma silver|portfólio, linhas|Como distinguir Silver de Top Gold Series?
treino|ficha de treino musculação|montar ficha de treino|ficha de treino academia|dias, exercícios|Como montar uma ficha para a academia?
dieta|planejador alimentar|planejar refeições|montar cardápio semanal|porções, lista de compras|Como transformar refeições em lista de compras?
ferramentas|ferramentas de musculação|calculadoras fitness|planilhas de treino|biblioteca de exercícios, diário|Qual recurso permite acompanhar treinos?
ferramentas/custo-da-proteina|calculadora custo da proteína|custo por 25 g de proteína|preço por grama de proteína|porção, rótulo|Como comparar embalagens de tamanhos diferentes?
ferramentas/ficha-de-treino-pdf|ficha de treino musculação PDF grátis|ficha de treino em branco|ficha de academia para imprimir|séries, cargas, repetições|Como imprimir uma ficha para preencher à mão?
radar-performance|comparar séries de musculação|carga e repetições|mesmo peso mais repetições|esforço, técnica|O que muda entre duas séries com a mesma carga?
conteudos|guias de musculação|artigos de alimentação|dicas de treino|ficha, nutrição|Por qual guia de treino começar?
conteudos/academia-lotada-organizar-treino|academia lotada|organização do treino|aparelho ocupado|alternativas, equipamento|Como planejar um treino em horário de pico?
conteudos/acompanhar-progresso-treino|como acompanhar progresso no treino|frequência de treino|ver evolução na academia|histórico, regularidade|Que registro ajuda a observar tendências?
conteudos/alimento-cru-cozido-registro|pesar alimento cru ou cozido|peso da porção|pesar comida antes ou depois|tabela, preparo|Qual peso registrar na tabela?
conteudos/atacado-rio-como-avaliar-fornecedor|como avaliar fornecedor para revenda|cotação no atacado|conferir fornecedor RJ|documentação, proposta|O que verificar antes de pedir uma cotação?
conteudos/como-consultar-disponibilidade-marcas|como consultar disponibilidade|preparar consulta|perguntar sobre envio|perfil, prazo|Que informações incluir na mensagem?
conteudos/como-ler-ficha-treino|como ler ficha de treino|séries e repetições|entender ficha de academia|pausas, registro|Como interpretar uma linha da ficha?
conteudos/como-organizar-semana-treino|como organizar a semana de treino|divisão de treino|dias de academia|rotina, horários|Como conciliar horários e dias disponíveis?
conteudos/como-verificar-procedencia-canais-oficiais|como verificar procedência|checar fontes|verificar origem|embalagem, canal oficial|Qual a diferença entre origem da informação e procedência?
conteudos/descanso-entre-series-hipertrofia|descanso entre séries para hipertrofia|tempo de descanso|intervalo entre séries|fadiga, repetições|O que observar ao comparar intervalos?
conteudos/diario-de-treino-como-registrar|diário de treino Excel|planilha de cargas|registro de treino CSV|repetições, histórico|Como preencher uma planilha de treino?
conteudos/peptideos-o-que-sao|o que são peptídeos|peptídeos definição|significado de peptídeo|estudo, evidência|Como identificar o que o estudo realmente mediu?
conteudos/planejar-compras-refeicoes-semana|lista de compras semanal|planejar refeições da semana|modelo de lista de mercado|estoque, porções|Como descontar os alimentos que já tenho?
conteudos/rir-o-que-significa|o que é RIR na musculação|repetições em reserva|RIR no treino|esforço, ficha|O que significa RIR 2?
enciclopedia|enciclopédia da musculação|enciclopédia do bodybuilding|ciência do treino|força, nutrição|Onde encontrar referências sobre musculação?
enciclopedia/metodologia|como avaliar evidências científicas|metodologia da enciclopédia|interpretar estudos|referências, limitações|Como a equipe classifica as fontes?
enciclopedia/cadernos|cadernos de performance|estudos sobre musculação|pesquisas sobre treino|análise, artigos|Como interpretar resultados da pesquisa esportiva?
enciclopedia/cadernos/alavancas-no-agachamento|biomecânica do agachamento|alavancas no agachamento|posição da barra|distância, torque|Por que a posição da barra muda a exigência?
enciclopedia/cadernos/carboidrato-e-sessao-de-forca|carboidrato antes da musculação|desempenho na musculação|carboidrato pré treino|treino de força, comparação|O carboidrato muda o desempenho de uma sessão?
enciclopedia/cadernos/confiabilidade-do-teste-de-forca|teste de força|variação da carga|teste de carga máxima|repetibilidade, erro|Como distinguir ganho de força de uma variação?
enciclopedia/cadernos/forca-e-longevidade|treino de força e longevidade|musculação e mortalidade|força e tempo de vida|risco relativo, associação|É possível concluir quantos anos são ganhos?
enciclopedia/cadernos/hipertrofia-regional|hipertrofia regional|crescimento do quadríceps|ganho de massa na coxa|medição, região|O quadríceps cresce por igual?
enciclopedia/cadernos/imc-e-composicao-corporal|IMC e composição corporal|IMC e massa muscular|índice de massa corporal|peso, estatura, gordura|Por que o IMC pode divergir da composição corporal?
enciclopedia/cadernos/pausas-no-tempo-sentado|pausas no tempo sentado|tempo em sedentarismo|levantar da cadeira|atividade física, evidência|O que muda quando interrompemos o tempo sentado?
enciclopedia/cadernos/percepcao-de-recuperacao|fadiga no treino|recuperação muscular|cansaço na academia|esforço percebido, relato|Como interpretar uma semana de maior fadiga?
enciclopedia/cadernos/relogio-e-calorias|precisão das calorias do relógio|gasto calórico|smartwatch conta calorias|passos, estimativa|A precisão nos passos vale também para calorias?
enciclopedia/cadernos/retorno-ao-esporte|retorno ao esporte|volta aos treinos|voltar a competir|etapas, avaliação|Treinar e competir representam a mesma etapa?
enciclopedia/cadernos/sono-em-viagem|jet lag e cansaço|sono em viagem|mudança de fuso horário|recuperação, ritmo circadiano|Toda viagem cansativa causa jet lag?
enciclopedia/cadernos/unidades-motoras|unidades motoras|sistema nervoso e força|ganho de força|adaptação, movimento|Como o sistema nervoso participa do ganho de força?
"""
TOPICS = {key: fields for key, *fields in (line.split("|") for line in BRIEFS.strip().splitlines())}
DIRECT = {"/", "atacado", "varejo", "contato", "business-desk", "entregas", "perguntas-frequentes"}
TOOLS = {"treino", "dieta", "ferramentas", "ferramentas/ficha-de-treino-pdf", "ferramentas/custo-da-proteina"}
RECOMMEND = {
    "marcas/landerlan-gold": "Manter título e #verificar-lote durante a medição. Separar consulta de lote e comprovação de origem.",
    "marcas/indufar": "Explicitar Indufar CISA e Paraguai antes de orientar a consulta de lote.",
    "marcas/oxygen-kw-pharma": "Responder à pergunta sobre origem com os limites dos documentos disponíveis.",
    "marcas/cooper-pharma": "Distinguir as empresas por país e domínio antes do catálogo.",
    "marcas/landerlan": "Explicar a relação com Landerpharma e encaminhar a consulta específica de lote para Gold.",
    "marcas": "Facilitar a busca por nome ou linha, distinguindo diretório de perfil individual.",
    "/": "Manter atalhos de atacado e varejo em destaque e facilitar o acesso ao diretório.",
    "treino": "Diferenciar o gerador da ficha em branco, com atalho para impressão.",
    "dieta": "Explicar como importar o cardápio e gerar a lista sem prometer resultados pessoais.",
    "ferramentas/ficha-de-treino-pdf": "Oferecer modelo em branco e impressão. Medir o acesso ao recurso.",
    "conteudos/rir-o-que-significa": "Responder à pergunta logo no início e dar um exemplo numérico.",
    "conteudos/descanso-entre-series-hipertrofia": "Explicar por que o contexto muda a resposta e vincular à leitura da ficha.",
    "conteudos/planejar-compras-refeicoes-semana": "Diferenciar o modelo manual do planejador interativo.",
    "conteudos/diario-de-treino-como-registrar": "Distinguir planilha de evolução, ficha em branco e diário local.",
}


def clean(node):
    return " ".join(node.get_text(" ", strip=True).split()) if node else ""


def parse(path):
    return BeautifulSoup(path.read_text(encoding="utf-8"), "html.parser")


def route(file, root):
    path = "/" + file.relative_to(root).as_posix()
    return path.removesuffix("index.html").removesuffix(".html")


def compare(before, file, doc):
    if not before:
        return ND
    source = before / file
    if not source.is_file():
        return "Nova página"
    if source.read_bytes() == (doc["site"] / file).read_bytes():
        return "HTML preservado"
    old = parse(source)
    soup = doc["soup"]
    selectors = ("title", "meta[name=description]", "h1", "h2", "h3", "a[href]", "script[type='application/ld+json']")
    changes = []
    for selector, label in zip(selectors, ("Título", "Descrição", "H1", "H2", "H3", "Links", "JSON-LD")):
        if old.select(selector) != soup.select(selector):
            changes.append(label)
    if clean(old.body) != clean(soup.body):
        changes.append("Texto")
    return ", ".join(changes) or "Ajuste de marcação ou dependências"


def read_gsc(file):
    if not file:
        return {}, ND
    with file.open(encoding="utf-8-sig", newline="") as source:
        rows = csv.DictReader(source)
        cols = rows.fieldnames or []
        imp = next((c for c in cols if re.fullmatch(r"imp_\d{8}_\d{8}", c)), None)
        if not imp or not {"page", "cliques", "CTR_percent", "posicao"}.issubset(cols):
            raise ValueError("Verifique as colunas da exportação de páginas.")
        values = {}
        for row in rows:
            if row["page"] in values:
                raise ValueError("A exportação precisa conter uma única linha por URL.")
            values[row["page"]] = {name: row[key] or ND for name, key in zip(
                ("impressões", "cliques", "CTR_%", "posição_média_URL"), (imp, "cliques", "CTR_percent", "posicao"))}
    return values, imp[4:].replace("_", " a ")


def query_pages(file):
    """Only group sanitized GSC query and page rows, never infer a query-to-page match."""
    by_url, overlap = defaultdict(list), defaultdict(set)
    if file:
        with file.open(encoding="utf-8-sig", newline="") as source:
            for record in csv.DictReader(source):
                by_url[record["page"]].append(record)
                overlap[record["query"]].add(record["page"])
    return by_url, {q: urls for q, urls in overlap.items() if len(urls) > 1}


def brief(row, gsc, period, pairs):
    url = row["URL"]
    key = urlsplit(url).path.strip("/") or "/"
    eligible = row["elegível"]
    metrics = gsc.get(url, dict.fromkeys(("impressões", "cliques", "CTR_%", "posição_média_URL"), ND))
    reach = int(metrics["impressões"]) if metrics["impressões"] != ND else 0
    low_ctr = metrics["CTR_%"] != ND and float(metrics["CTR_%"]) < 2
    topic = TOPICS.get(key, [ND] * 5) if eligible else ["Sem alvo orgânico"] + ["—"] * 4
    observed = sorted(pairs.get(url, []), key=lambda r: -int(r["impressions"]))
    primary = next((r for r in observed if r["query"].casefold() == topic[0].casefold()), {})
    brand = key.startswith("marcas/")
    priority = "P3"
    opportunity = "Demanda a validar"
    if key in DIRECT:
        intent, recommendation = "Contato e navegação", "Verificar o caminho até a equipe e o retorno em caso de falha."
    elif brand or key == "marcas":
        intent, recommendation = "Pesquisa de marca", "Revisar fontes e diferenças de nomes antes de atualizar o perfil."
    elif key in TOOLS:
        intent, recommendation = "Uso de ferramenta", "Evidenciar a tarefa e acompanhar início e resultado separadamente."
    elif key.startswith(("conteudos", "enciclopedia", "radar-performance")):
        intent, recommendation = "Pesquisa educativa", "Responder à dúvida com um exemplo e indicar uma leitura complementar."
    else:
        intent, recommendation = "Confiança institucional", "Manter informação, responsabilidade e canais verificáveis."
    relevance = "Direta" if key in DIRECT else "Indireta"
    recommendation = RECOMMEND.get(key, recommendation)
    if reach >= 100 and low_ctr:
        opportunity = "Investigar CTR por consulta, posição e dispositivo"
    elif reach:
        opportunity = "Acompanhar visibilidade e intenção"
    if key in DIRECT or reach >= 100:
        priority = "P1"
    elif reach or key in TOOLS:
        priority = "P2"
    if not eligible:
        intent = "Suporte ou conteúdo restrito à navegação"
        relevance, priority, opportunity = "Fora da aquisição", "Proteção", "Fora da aquisição"
        recommendation = "Preservar restrição e manter fora do sitemap."
    if row["erros"]:
        priority, recommendation = "P0", "Revisar falha técnica indicada no inventário."
    return {
        "URL": url, "prioridade": priority, "intenção": intent, "palavra_principal": topic[0],
        "secundária": topic[1], "variação": topic[2], "relacionadas": topic[3], "pergunta_editorial": topic[4],
        "período_GSC": period, **metrics,
        "GSC_principais_consultas_URL": " | ".join(r["query"] for r in observed[:5]) or ND,
        "GSC_principal_exata_impressões": primary.get("impressions", ND),
        "GSC_principal_exata_cliques": primary.get("clicks", ND),
        "GSC_principal_exata_posição": primary.get("position", ND),
        "volume_mensal": ND, "concorrência": ND,
        "oportunidade": opportunity, "relevância_comercial": relevance,
        "ação_recomendada": recommendation, "mudança_vs_base": row["mudança_vs_base"],
        "título": row["título"], "descrição": row["descrição"],
    }


def http(port, path):
    if not port:
        return ND
    conn = HTTPConnection("127.0.0.1", port, timeout=8)
    try:
        conn.request("GET", path)
        response = conn.getresponse()
        response.read()
        return response.status
    finally:
        conn.close()


def schema_types(soup, errors):
    result = set()
    for node in soup.select('script[type="application/ld+json"]'):
        try:
            data = json.loads(node.string or "")
            entries = data if isinstance(data, list) else data.get("@graph", [data])
            for obj in entries:
                types = obj.get("@type")
                if not types:
                    raise ValueError
                result.update(types if isinstance(types, list) else [types])
        except (TypeError, ValueError, AttributeError):
            errors.append("JSON-LD sem tipo ou inválido")
    return ", ".join(sorted(result))


def aliases(site):
    redirects = {}
    for line in (site / "_redirects").read_text().splitlines():
        parts = line.split("#")[0].split()
        if len(parts) == 3 and parts[2].startswith("3"):
            redirects[parts[0]] = (parts[1], parts[2].rstrip("!"))
    return redirects


def resolve(path, redirects):
    seen = []
    while path in redirects:
        if path in seen:
            return "", seen + [path]
        seen.append(path)
        path = redirects[path][0]
    return path, seen


def inspect_links(doc, docs, redirects, js_routes, errors):
    path, soup, site = doc["path"], doc["soup"], doc["site"]
    links, external, anchors, aliases_used = set(), set(), set(), set()
    ignored, js = 0, 0
    for a in soup.select("a[href]"):
        href = urlsplit(urljoin(ORIGIN + path, a["href"]))
        if href.scheme not in {"https", "http"}:
            continue
        if href.netloc != urlsplit(ORIGIN).netloc:
            # Omit queries, fragments, handles and contact identifiers.
            external.add(href.hostname)
            continue
        target, chain = resolve(unquote(href.path), redirects)
        if chain:
            aliases_used.add(href.path)
        if target not in docs:
            if not (site / target.lstrip("/")).is_file():
                errors.append("Link interno " + href.path)
            continue
        if "nofollow" in a.get("rel", []):
            ignored += 1
        elif target != path:
            links.add(target)
        fragment = unquote(href.fragment)
        if fragment and fragment not in docs[target]["ids"]:
            if target == "/meu-treino/" and fragment in js_routes:
                js += 1
            else:
                anchors.add(target + "#" + fragment)
    errors.extend("Âncora " + a for a in sorted(anchors))
    for element in soup.select("img[src], script[src], link[rel=stylesheet][href], link[rel=preload][href]"):
        ref = urlsplit(urljoin(ORIGIN + path, element.get("src", element.get("href"))))
        if ref.netloc == urlsplit(ORIGIN).netloc and not (site / unquote(ref.path).lstrip("/")).is_file():
            errors.append("Recurso " + ref.path)
    return links, external, aliases_used, ignored, js


def inspect(doc, docs, settings):
    site, path, soup = doc["site"], doc["path"], doc["soup"]
    url = ORIGIN + path
    errors = []
    heads = soup.select("h1,h2,h3,h4,h5,h6")
    levels = [int(t.name[1:]) for t in heads]
    jumps = sum(y > x + 1 for x, y in zip(levels, levels[1:]))
    metadata = {m.get("property", m.get("name", "")).lower(): m["content"] for m in soup.select("meta[content]")}
    robots = " ".join(t["content"] for t in soup.select("meta[name=robots],meta[name=googlebot]") if t.has_attr("content"))
    xrobots = netlify_headers(settings["headers"], path)
    directives = set(re.split(r"[,\s]+", robots.lower()) + header_directives(xrobots))
    allowed = settings["robots"].can_fetch("Googlebot", url)
    noindex = bool({"noindex", "none"} & directives)
    follow = not {"nofollow", "none"} & directives
    eligible = allowed and not noindex
    listed = url in settings["sitemap"]
    canonical = [t.get("href") for t in soup.select("link[rel=canonical]")]
    file = doc["file"]
    # Local QA maps /privacidade and /termos but serves 404 via its physical path.
    local = "/404.html" if path == "/404" else path
    status = http(settings["port"], local)
    if status not in (200, ND):
        errors.append(f"HTTP local {status}")
    if canonical != [url]:
        errors.append("Canonical")
    if eligible != listed or (not noindex and not allowed):
        errors.append("Sitemap ou bloqueio")
    links, external, redirected, ignored, js = inspect_links(doc, docs, settings["redirects"], settings["js"], errors)
    doc["links"] = links if allowed and follow else set()
    types = schema_types(soup, errors)
    social = ("og:type", "og:title", "og:description", "og:url", "og:image",
              "twitter:card", "twitter:title", "twitter:description", "twitter:image")
    absent = [tag for tag in social if not metadata.get(tag)]
    title = clean(soup.title)
    description = metadata.get("description", "")
    if eligible:
        for valid, name in ((title, "Título"), (description, "Descrição"), (levels.count(1) == 1, "H1"),
                            (metadata.get("og:url") == url, "og:url"), (not jumps, "Hierarquia"),
                            (not soup.select("img:not([alt])"), "alt"), (soup.main, "main"),
                            (metadata.get("viewport"), "viewport"), (len(doc["ids"]) == len(soup.select("[id]")), "IDs")):
            if not valid:
                errors.append(name)
    text = clean(soup.main or soup.body)
    words = len(re.findall(r"\w+", text))
    return {
        "URL": url, "arquivo": file.as_posix(), "GET_local": local, "HTTP_local": status, "elegível": eligible,
        "sitemap": listed, "Googlebot_permitido": allowed, "meta_robots": robots, "X-Robots-Tag": " | ".join(xrobots),
        "noindex": noindex, "follow": follow, "canonical": canonical[0] if canonical else "",
        "título": title, "caracteres_título": len(title), "descrição": description,
        "caracteres_descrição": len(description), "H1": clean(soup.h1),
        **{f"n_H{i}": levels.count(i) for i in range(1, 4)},
        **{f"H{i}": " | ".join(clean(t) for t in soup.select(f"h{i}")) for i in (2, 3)},
        "saltos_hierarquia": jumps, "palavras_main": words, "HTML_bytes": (site / file).stat().st_size,
        "SHA256_texto": hashlib.sha256(text.encode()).hexdigest(), "JSON_LD": types,
        "og_image": metadata.get("og:image"), "social_ausente": ", ".join(absent),
        "idioma": soup.html.get("lang"), "imagens": len(soup.select("img")), "sem_alt": len(soup.select("img:not([alt])")),
        "alt_vazio": len(soup.select("img[alt='']")), "sem_dimensões": len(soup.select("img:not([width]), img:not([height])")),
        "scripts": len(soup.select("script[src]")), "destinos_internos": len(links),
        "destinos": " | ".join(sorted(links)), "domínios_externos": " | ".join(sorted(external)),
        "links_internos_nofollow": ignored, "aliases_usados": " | ".join(sorted(redirected)), "rotas_JS": js,
        "mudança_vs_base": compare(settings["base"], file, doc), "erros": errors,
    }


def export(path, rows):
    with path.open("w", encoding="utf-8-sig", newline="") as target:
        writer = csv.DictWriter(target, fieldnames=list(rows[0]))
        writer.writeheader()
        for row in rows:
            # Do not turn untrusted headings into spreadsheet formulas.
            writer.writerow({k: "'" + v if isinstance(v, str) and v.startswith(("=", "+", "-", "@")) else v
                             for k, v in row.items()})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=SITE)
    parser.add_argument("--base", type=Path, help="Diretório site/ da versão anterior")
    parser.add_argument("--port", type=int, help="Porta do servidor QA local, sem redirecionamentos")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--gsc", type=Path)
    parser.add_argument("--pares", type=Path, help="CSV de consultas sanitizadas por URL no mesmo período do GSC")
    args = parser.parse_args()
    site, out = args.site, args.out
    out.mkdir(parents=True, exist_ok=True)
    gsc, period = read_gsc(args.gsc)
    pairs, overlap = query_pages(args.pares)
    robots = RobotFileParser()
    robots.parse((site / "robots.txt").read_text().splitlines())
    sitemap = sitemap_urls((site / "sitemap.xml").read_text())
    routes = re.search(r"const\s+pages\s*=\s*\[([^]]+)\]", (site / "meu-treino/app.js").read_text())
    redirects = aliases(site)
    settings = {"sitemap": set(sitemap), "robots": robots, "headers": (site / "_headers").read_text(),
                "port": args.port, "base": args.base, "redirects": redirects,
                "js": set(re.findall(r"'(\w+)'", routes[1])) if routes else set()}
    docs = {}
    for file in sorted(site.rglob("*.html")):
        soup = parse(file)
        path = route(file, site)
        docs[path] = {"file": file.relative_to(site), "site": site, "soup": soup, "path": path,
                      "ids": {n["id"] for n in soup.select("[id]")} | {n["name"] for n in soup.select("a[name]")}}
    rows = {p: inspect(doc, docs, settings) for p, doc in docs.items()}
    incoming = Counter(t for doc in docs.values() for t in doc["links"])
    queue, depths = deque(["/"]), {"/": 0}
    while queue:
        p = queue.popleft()
        for t in docs[p]["links"]:
            if t not in depths:
                depths[t] = depths[p] + 1
                queue.append(t)
    eligible = [r for r in rows.values() if r["elegível"]]
    for key in ("título", "descrição", "SHA256_texto"):
        counts = Counter(r[key] for r in eligible)
        for row in eligible:
            if counts[row[key]] > 1:
                row["erros"].append("Duplicado " + key)
    for p, row in rows.items():
        row["profundidade"] = depths.get(p, ND)
        row["origens_internas"] = incoming[p]
        if row["elegível"] and p not in depths:
            row["erros"].append("Inacessível pela home")
        row["erros"] = " | ".join(sorted(set(row["erros"])))
    ordered = [rows[p] for p in sorted(rows)]
    matrix = [brief(r, gsc, period, pairs) for r in ordered]
    export(out / "inventario.csv", ordered)
    export(out / "palavras-chave.csv", sorted(matrix, key=lambda r: (r["prioridade"], r["URL"])))
    rules = []
    for src, (_, code) in redirects.items():
        dest, chain = resolve(src, redirects)
        rules.append({"origem": src, "status_regra": code, "destino_final": dest, "saltos": len(chain),
                      "válido": bool(dest) and (dest in docs or (site / dest.lstrip("/")).is_file())})
    if rules:
        export(out / "redirects.csv", rules)
    summary = {
        "HTML": len(rows), "elegíveis": len(eligible), "sitemap": len(sitemap),
        "sitemap_duplicadas": len(sitemap) - len(set(sitemap)),
        "sitemap_sem_HTML": sorted(set(sitemap) - {r["URL"] for r in ordered}),
        "noindex": sum(r["noindex"] for r in ordered),
        "HTTP_local": dict(Counter(r["HTTP_local"] for r in ordered)),
        "elegíveis_por_profundidade": dict(Counter(r["profundidade"] for r in eligible)),
        "elegíveis_sem_JSON_LD": [r["URL"] for r in eligible if not r["JSON_LD"]],
        "elegíveis_com_social_incompleto": [r["URL"] for r in eligible if r["social_ausente"]],
        "elegíveis_sem_brief": [r["URL"] for r in matrix if r["palavra_principal"] == ND],
        "redirecionamentos": len(rules), "cadeias_ou_erros": [r for r in rules if r["saltos"] > 1 or not r["válido"]],
        "GSC_período": period, "GSC_URLs": sum(r["URL"] in gsc for r in ordered),
        "consultas_com_múltiplas_URLs": {query: sorted(urls) for query, urls in overlap.items()},
        "achados": {p: row["erros"] for p, row in rows.items() if row["erros"]},
        "método": [
            "Inventário estático. GET opcional em 127.0.0.1. As regras de HTTP, cache, status de erro e robots dependem do host.",
            "Profundidade mínima por âncora HTML seguida a partir da home. Fragmentos conhecidos do diário dependem de JS.",
            "Somente destinos internos, arquivos referenciados e regras 3xx explícitas conferidos localmente. Externos apenas por domínio.",
            "JSON-LD verificado quanto à sintaxe e presença de tipo. Nenhuma garantia de resultado enriquecido ou indexação.",
            "Texto repetido compara igualdade exata de main normalizado. Contagem inclui controles e texto oculto, sem juízo de qualidade.",
            "GSC por URL exata. Pares de consulta e URL somente em exportação própria. ND indica dado indisponível.",
            "A presença de várias páginas na mesma consulta também pode indicar links complementares. Não comprova perda de cliques.",
            "Termos e perguntas são propostas editoriais. Oportunidade de CTR é triagem com pelo menos 100 impressões e CTR abaixo de 2%.",
            "P0 indica revisão de erro. P1 cobre contato direto ou 100+ impressões, P2 demais com impressões ou ferramentas e P3 outras elegíveis.",
            "As recomendações podem já estar contempladas na página. Mudanças são diferenças no HTML, sem inferência de efeito causal.",
        ],
    }
    result = json.dumps(summary, ensure_ascii=False, indent=2)
    (out / "auditoria.json").write_text(result + "\n", encoding="utf-8")
    print(result)


if __name__ == "__main__":
    main()
