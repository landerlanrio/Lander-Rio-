"""Atualiza os dois perfis em revisão sem recriar o restante do diretório."""
from html import escape as esc
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
SLUGS = ('king-pharma', 'alpha-pharma')


def section(page, start, end, replacement):
    left = page.index(start)
    right = page.index(end, left)
    return page[:left] + replacement + '\n' + page[right:]


def catalog(brand):
    domain = urlsplit(brand['sources'][0]['url']).hostname.removeprefix('www.')
    items = []
    groups = []
    for position, group in enumerate(brand['lines'], 1):
        anchor = 'linha-' + unicodedata.normalize('NFKD', group).encode('ascii', 'ignore').decode().lower().replace(' ', '-')
        products = [p for p in brand['products'] if p['group'] == group]
        items.append(f'<a href="#{anchor}"><span class="lr-line-index">{position:02}</span>'
                     f'<strong>{esc(group)}</strong><span>{len(products)} fichas</span>'
                     '<span class="lr-line-arrow" aria-hidden="true">↘</span></a>')
        cards = []
        for product in products:
            n = product['source']
            label = esc(brand['sources'][n-1]['label'])
            cards.append(f'<li class="ba-product"><div><strong>{esc(product["name"])}</strong>'
                         f'<p>{esc(product["detail"])}</p></div>'
                         f'<a class="ba-source-ref" href="#fonte-{n}" aria-label="[{n:02}] Fonte de {label}">[{n:02}]</a></li>')
        groups.append(f'<div class="ba-product-group" id="{anchor}"><h3>{esc(group)}</h3>'
                      f'<ul class="ba-products lr-product-grid">{"".join(cards)}</ul></div>')
    return '\n'.join([
        '<section class="ba-catalog" id="produtos" aria-labelledby="products-title"><div class="ba-section-head">'
        '<div><p class="ba-eyebrow">02 / PORTFÓLIO</p><h2 id="products-title">Linhas e produtos</h2></div>'
        f'<p>Seleção de fichas de {esc(domain)}.<br>Toque no número para consultar a fonte.</p></div>',
        f'<nav class="lr-line-map" aria-label="Explore as linhas documentadas">{"".join(items)}</nav>',
        *groups,
        f'<div class="ba-pending"><h3>Catálogo em verificação</h3><p>{esc(brand["pending"])}</p></div>',
        '<p class="ba-editorial-note">Este perfil é informativo. A inclusão da marca não indica parceria oficial, disponibilidade ou recomendação de uso. As fontes não autenticam lotes.</p></section>'
    ])


def render(page, b, version):
    title = re.search(r'<title>(.*?)</title>', page)[1]
    description = re.search(r'<meta name="description" content="([^"]+)">', page)[1]
    page = page.replace(title, esc(b['seo']['title'])).replace(description, esc(b['seo']['description']))
    page = re.sub(r'(<meta name="lander-release" content=")[^"]+', lambda m: m[1]+version, page)
    date = b['verified_on']
    page = re.sub(r'"dateModified":"[^"]+"', f'"dateModified":"{date}"', page)
    y, m, d = date.split('-')
    month = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split()[int(m)-1]
    page = re.sub(r'<time datetime="[^"]+">Atualizado em [^<]+</time>',
                  f'<time datetime="{date}">Atualizado em {int(d)} {month[:3]} {y}</time>', page)
    intro = (f'<p class="ba-lede">{esc(b["summary"])}</p><p class="ba-focus">{esc(b["focus"])}</p>\n'
             '<a class="ba-action" href="#produtos">Ver linhas e produtos <span aria-hidden="true">↓</span></a></div>')
    page = section(page, '<p class="ba-lede">', '<figure class="ba-showcase"', intro)
    tags = ''.join(f'<li>{esc(line)}</li>' for line in b['lines'])
    about = ('<section class="ba-about" aria-labelledby="about-title"><div><p class="ba-eyebrow">01 / IDENTIDADE</p>'
             f'<h2 id="about-title">Sobre a marca.</h2></div><div><p>{esc(b["about"])}</p>'
             f'<ul class="ba-tags" aria-label="Linhas selecionadas">{tags}</ul></div></section>')
    facts = ''.join(f'<article><h3>{esc(k["title"])}</h3><p>{esc(k["text"])}</p></article>' for k in b['knowledge'])
    context = ('<section id="conhecimento" class="ba-knowledge"><p class="ba-eyebrow">03 / CONTEXTO</p>'
               f'<h2>Como interpretar o perfil</h2>{facts}</section>')
    faqs = ''.join(f'<details><summary>{esc(q["question"])}</summary><p>{esc(q["answer"])}</p></details>' for q in b['faqs'])
    faq = ('<section id="perguntas" class="ba-faq"><p class="ba-eyebrow">04 / PERGUNTAS FREQUENTES</p>'
           f'<h2>Dúvidas sobre {esc(b["name"])}.</h2>{faqs}</section>')
    page = section(page, '<section class="ba-about"', '<section class="ba-related"', '\n'.join([about, catalog(b), context, faq]))
    arrow = re.search(r'<svg class="ba-arrow".*?</svg>', page)[0]
    links = []
    for n, src in enumerate(b['sources'], 1):
        if urlsplit(src['url']).scheme != 'https':
            raise ValueError(src['label'])
        links.append(f'<li id="fonte-{n}"><a href="{esc(src["url"])}" target="_blank" rel="noopener noreferrer">'
                     f'{esc(src["label"])} <span class="ba-sr">(abre em nova aba)</span><span aria-hidden="true">{arrow}</span></a></li>')
    sources = ('<section class="ba-sources" aria-labelledby="sources-title"><h2 id="sources-title">Fontes e data de consulta</h2>\n'
               f'<p>{esc(b["source_note"])} Logotipo fornecido pela LANDERLAN RIO. '
               f'Revisão em <time datetime="{date}">{int(d)} de {month} de {y}</time>.</p><ol>\n'
               + '\n'.join(links) + '\n</ol></section>')
    return section(page, '<section class="ba-sources"', '<nav class="ba-next"', sources)


def main():
    brands = {b['slug']: b for b in json.loads((ROOT / 'content/brands.json').read_text())['brands']}
    version = json.loads((SITE / 'release.json').read_text())['version']
    for slug in SLUGS:
        page = SITE / 'marcas' / slug / 'index.html'
        page.write_text(render(page.read_text(), brands[slug], version))


if __name__ == '__main__':
    main()
