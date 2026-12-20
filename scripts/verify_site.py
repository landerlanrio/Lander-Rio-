#!/usr/bin/env python3
"""Verify LANDER RIO static-site integrity and local references (stdlib only)."""
from __future__ import annotations
import hashlib, json, re, sys
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit, unquote
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
ISSUES = []
WARNINGS = []


def fail(code, msg):
    ISSUES.append((code, msg))


def verify_manifest():
    # Historic manifest stays immutable; every approved redesign byte is tracked
    # in an additive overlay rather than weakening the original integrity check.
    manifest = json.loads((SITE/'manifest-v23-10.json').read_text(encoding='utf-8'))
    records = dict(manifest.get('files', {}))
    manifest_files = {'manifest-v23-10.json'}
    for overlay_name in ('manifest-flagship-v25.json', 'manifest-openseo-20261112.json', 'manifest-titan-v1.json', 'manifest-digital-flagship-2026.json', 'manifest-digital-flagship-2026-rc2.json', 'manifest-digital-flagship-2026-rc3.json', 'manifest-digital-flagship-2026-rc4.json', 'manifest-digital-flagship-2026-rc5.json','manifest-digital-flagship-2026-rc6.json','manifest-digital-flagship-2026-rc6.1.json','manifest-digital-flagship-2026-rc6.2.json','manifest-digital-flagship-2026-rc6.3.json','manifest-digital-flagship-2026-rc8.json','manifest-digital-flagship-2026-rc9.json','manifest-digital-flagship-2026-rc10.json','manifest-digital-flagship-2026-rc11.json','manifest-digital-flagship-2026-rc12.json','manifest-digital-flagship-2026-rc13.json','manifest-digital-flagship-2026-rc14.json','manifest-digital-flagship-2026-rc14.1.json','manifest-digital-flagship-2026-rc14.3.json','manifest-commercial-capture-20261122.json', 'manifest-website-audit-20261203.json', 'manifest-website-release-20261203.json', 'manifest-editorial-instagram-20261204.json', 'manifest-whatsapp-cta-20261205.json',
                         'manifest-email-20261205.json', 'manifest-redirects-20261204.json', 'manifest-landerlan-cro-20261205.json', 'manifest-indexacao-reconciliacao-20261206.json', 'manifest-home-resize-local-20261206.json', 'manifest-landerlan-tools-20261206.json', 'manifest-cadernos-brand-20261207.json', 'manifest-prumo-reconcile-20261207.json', 'manifest-wordmark-accessible-20261207.json', 'manifest-conteudos-font-preload-20261207.json', 'manifest-reconciliacao-deploy-20261207.json', 'manifest-home-mobile-spacing-20261207.json', 'manifest-organic-authority-pilot-20261208.json', 'manifest-imc-editorial-20261208.json', 'manifest-marcas-criterios-editoriais-20261208.json', 'manifest-contato-editorial-20261208.json', 'manifest-indexacao-20261208.json', 'manifest-guardas-editoriais-20261208.json', 'manifest-home-nome-acessivel-20261208.json', 'manifest-navigation-recovery-20261208.json', 'manifest-website-remediacao-20261209.json', 'manifest-website-identidade-20261210.json'):
        overlay_path = SITE/overlay_name
        if not overlay_path.is_file():
            continue
        overlay = json.loads(overlay_path.read_text(encoding='utf-8'))
        if overlay.get('base_manifest') != 'manifest-v23-10.json':
            fail('bad-overlay-base', overlay_name)
        records.update(overlay.get('files', {}))
        manifest_files.add(overlay_name)
    local = SITE/'manifest-local.json'
    if local.exists():
        snapshot = json.loads(local.read_text())
        if snapshot['version'] != 'lander-rio-20261220-canais-medicao-v1':
            fail('bad-local-version', local.name)
        records = snapshot['files']
        manifest_files = {local.name}
    actual = {p.relative_to(SITE).as_posix() for p in SITE.rglob('*') if p.is_file()}
    expected = set(records) | manifest_files
    for extra in sorted(actual - expected): fail('untracked', extra)
    for missing in sorted(expected - actual): fail('missing', missing)
    for rel, recorded in records.items():
        file = SITE / rel
        if not file.is_file(): continue
        observed = hashlib.sha256(file.read_bytes()).hexdigest()
        if observed.lower() != recorded.lower(): fail('hash-mismatch', rel)
    return len(records)


def path_exists(raw, page):
    parsed = urlsplit(raw)
    if not raw or raw.startswith(('#', '//', 'data:', 'mailto:', 'tel:', 'javascript:', 'sms:', 'wa.me:')) or parsed.scheme or parsed.netloc:
        return True
    path = unquote(parsed.path)
    if not path: return True
    p = (PurePosixPath(path.lstrip('/')) if path.startswith('/')
         else PurePosixPath(page).parent / path)
    stack = []
    for part in p.parts:
        if part == '..':
            if stack: stack.pop()
            else: return False
        elif part not in ('.', '', '/'): stack.append(part)
    norm = '/'.join(stack)
    if not norm: norm='index.html'
    possible=(norm, norm.rstrip('/')+'/index.html', norm+'.html')
    if any((SITE / candidate).is_file() for candidate in possible): return True
    # Netlify redirect and page prettification rules for URL aliases.
    aliases={
        'privacidade':'privacidade.html', 'termos':'termos.html',
        'performance-lab':'treino/index.html','performance-club':'treino/index.html',
        'nutrition':'dieta/index.html', 'nutrition-blueprint':'dieta/index.html',
        'faq':'perguntas-frequentes/index.html','procedencia':'autenticidade/index.html',
        'comece':'contato/index.html', 'comecar':'contato/index.html'
    }
    return (norm.rstrip('/') in aliases and (SITE/aliases[norm.rstrip('/')]).is_file())


def srcset_urls(value):
    """Parse srcset URLs without splitting the comma *inside* a data: URL.

    Follows the URL/descriptor boundary rules used for ordinary 1x/2x srcset
    candidates. The returned values are then checked by path_exists().
    """
    whitespace = chr(32) + chr(9) + chr(10) + chr(13) + chr(12)
    index, size = 0, len(value)
    while index < size:
        while index < size and value[index] in whitespace + ',':
            index += 1
        if index == size:
            break
        start = index
        while index < size and value[index] not in whitespace:
            index += 1
        url = value[start:index]
        if url.endswith(','):
            url = url.rstrip(',')
        else:
            # Skip optional width/density descriptors up to the next delimiter.
            while index < size and value[index] != ',':
                index += 1
            if index < size:
                index += 1
        if url:
            yield url


class LocalRefs(HTMLParser):
    def __init__(self,page):
        super().__init__(convert_charrefs=True); self.page=page; self.count=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        for key in ('href','src','poster'):
            raw=a.get(key)
            if raw is None: continue
            self.count+=1
            if not path_exists(raw,self.page):
                fail('missing-reference', f'{self.page}: {key}={raw[:160]}')
        for key in ('srcset',):
            if a.get(key):
                for url in srcset_urls(a[key]):
                    if not path_exists(url, self.page):
                        fail('missing-srcset', f'{self.page}: {url[:160]}')


def verify_html():
    pages = list(SITE.rglob('*.html'))
    refs=0
    for page in pages:
        rel=page.relative_to(SITE).as_posix()
        parser=LocalRefs(rel)
        try: parser.feed(page.read_text(encoding='utf-8'))
        except Exception as exc: fail('bad-html-parse', f'{rel}: {exc}')
        refs+=parser.count
    return len(pages),refs


def verify_css():
    count=0
    for stylesheet in SITE.rglob('*.css'):
        rel=stylesheet.relative_to(SITE).as_posix()
        content=stylesheet.read_text(encoding='utf-8', errors='replace')
        for match in re.finditer(r"url\(\s*['\"]?([^)'\"]+)", content, re.I):
            raw=match.group(1).strip()
            if not raw or raw.startswith('data:'): continue
            count+=1
            if not path_exists(raw, rel):
                fail('missing-css-asset', f'{rel}: {raw[:160]}')
    return count


def verify_sitemap():
    sitemap=SITE/'sitemap.xml'
    if not sitemap.is_file(): fail('no-sitemap','missing sitemap.xml');return 0
    try:
        root=ElementTree.parse(sitemap).getroot()
    except ElementTree.ParseError as exc:
        fail('sitemap-not-xml',str(exc));return 0
    urls=[]
    for n in root.iter():
        if n.tag.split('}')[-1]=='loc' and n.text:
            url=n.text.strip(); urls.append(url)
            if urlsplit(url).hostname=='landerrio.com.br' and not path_exists(urlsplit(url).path,'index.html'):
                fail('sitemap-404', url)
    return len(urls)


def verify_json():
    n=0
    for f in SITE.rglob('*.json'):
        try:json.loads(f.read_text(encoding='utf-8'))
        except (ValueError,UnicodeError) as exc:fail('invalid-json',f'{f.relative_to(SITE)}: {exc}')
        n+=1
    return n


def verify_credentials():
    # Public analytics ingestion keys and Supabase anon keys are client-visible; this checks for secret formats.
    rules={
        'private_key':re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
        'github_pat':re.compile(r'(?:ghp_|gho_|ghu_|ghs_|ghr_|github_pat_)[A-Za-z0-9_]{20,}'),
        'aws_access_id':re.compile(r'AKIA[0-9A-Z]{16}'),
        'openai_secret':re.compile(r'\bsk-(?:proj-)?[A-Za-z0-9_-]{35,}\b'),
    }
    for file in SITE.rglob('*'):
        if not file.is_file() or file.suffix.lower() not in ('.html','.css','.js','.json','.toml','.txt','.md','.xml'):continue
        try: text=file.read_text(encoding='utf-8')
        except UnicodeError: continue
        for name,regex in rules.items():
            if regex.search(text):fail('potential-secret',f'{name}: {file.relative_to(SITE)}')


def main():
    required=['index.html','_headers','_redirects','netlify.toml','release.json','manifest-v23-10.json','robots.txt','sitemap.xml']
    for f in required:
        if not (SITE/f).is_file():fail('missing-core',f)
    manifest_count=verify_manifest()
    html_count, references=verify_html()
    sitemap_count=verify_sitemap()
    css_count=verify_css()
    json_count=verify_json()
    verify_credentials()
    release=json.loads((SITE/'release.json').read_text())
    expected_version = ('digital-flagship-2026-rc14' if (SITE/'manifest-digital-flagship-2026-rc14.json').is_file() else 'digital-flagship-2026-rc13' if (SITE/'manifest-digital-flagship-2026-rc13.json').is_file() else 'digital-flagship-2026-rc12' if (SITE/'manifest-digital-flagship-2026-rc12.json').is_file() else 'digital-flagship-2026-rc11' if (SITE/'manifest-digital-flagship-2026-rc11.json').is_file() else 'digital-flagship-2026-rc10' if (SITE/'manifest-digital-flagship-2026-rc10.json').is_file() else 'digital-flagship-2026-rc9' if (SITE/'manifest-digital-flagship-2026-rc9.json').is_file() else 'digital-flagship-2026-rc8' if (SITE/'manifest-digital-flagship-2026-rc8.json').is_file() else 'digital-flagship-2026-rc6.3' if (SITE/'manifest-digital-flagship-2026-rc6.3.json').is_file() else 'digital-flagship-2026-rc6.2' if (SITE/'manifest-digital-flagship-2026-rc6.2.json').is_file() else 'digital-flagship-2026-rc6.1' if (SITE/'manifest-digital-flagship-2026-rc6.1.json').is_file() else 'digital-flagship-2026-rc6' if (SITE/'manifest-digital-flagship-2026-rc6.json').is_file() else 'digital-flagship-2026-rc5' if (SITE/'manifest-digital-flagship-2026-rc5.json').is_file() else 'digital-flagship-2026-rc4' if (SITE/'manifest-digital-flagship-2026-rc4.json').is_file() else 'digital-flagship-2026-rc3' if (SITE/'manifest-digital-flagship-2026-rc3.json').is_file() else 'digital-flagship-2026-rc2' if (SITE/'manifest-digital-flagship-2026-rc2.json').is_file() else 'digital-flagship-2026-rc1' if (SITE/'manifest-digital-flagship-2026.json').is_file() else 'titan-1.0.0-rc2' if (SITE/'manifest-titan-v1.json').is_file() else '23.10')
    if (SITE/'manifest-digital-flagship-2026-rc14.1.json').is_file():
        expected_version = 'digital-flagship-2026-rc14.1'
    if (SITE/'manifest-commercial-capture-20261122.json').is_file():
        expected_version = 'commercial-capture-20261122'
    if (SITE/'manifest-website-audit-20261203.json').is_file():
        expected_version = 'website-audit-20261203'
    if (SITE/'manifest-website-release-20261203.json').is_file():
        expected_version = 'website-release-20261203'
    if (SITE/'manifest-website-remediacao-20261209.json').is_file():
        expected_version = 'website-remediacao-20261209'
    if (SITE/'manifest-website-identidade-20261210.json').is_file():
        expected_version = 'website-identidade-20261210'
    if (SITE/'manifest-local.json').exists():
        expected_version = 'lander-rio-20261220-canais-medicao-v1'
        if release.get('manifest') != 'manifest-local.json':
            fail('manifest-reference', 'release.json')
    if release.get('version') != expected_version:fail('unexpected-version',str(release.get('version')))
    performance_manifest = SITE/'manifest-performance-app-20261210.json'
    if performance_manifest.is_file():
        overlay = json.loads(performance_manifest.read_text())
        meta = release.get('performance_app', {})
        if (meta.get('manifest') != performance_manifest.name
                or meta.get('version') != 'performance-app-20261210'
                or overlay.get('version') != meta.get('version')
                or overlay.get('source_base_commit') != meta.get('source_base_commit')
                or 'meu-treino/index.html' not in overlay.get('files', {})):
            fail('unexpected-performance-app', performance_manifest.name)
    elif 'performance_app' in release:
        fail('missing-performance-manifest', performance_manifest.name)
    if html_count != (112 if (SITE/'manifest-local.json').exists() else 111 if performance_manifest.is_file() and (SITE/'manifest-prumo-reconcile-20261207.json').exists() else 107 if performance_manifest.is_file() else 106 if (SITE/'manifest-digital-flagship-2026-rc14.3.json').is_file() else 88 if expected_version in ('digital-flagship-2026-rc10','digital-flagship-2026-rc11','digital-flagship-2026-rc12','digital-flagship-2026-rc13','digital-flagship-2026-rc14','digital-flagship-2026-rc14.1') else 87 if expected_version == 'digital-flagship-2026-rc9' else 85 if expected_version == 'digital-flagship-2026-rc8' else 84 if expected_version == 'digital-flagship-2026-rc6.3' else 81):fail('unexpected-pages',str(html_count))
    print(json.dumps({'status':'PASS' if not ISSUES else 'FAIL',
         'version':release.get('version'),'manifest_verified_sha256':manifest_count,
         'html_pages':html_count,'html_local_references_checked':references,
         'json_files_checked':json_count,'sitemap_urls':sitemap_count,
         'css_asset_references_checked':css_count,
         'issues':ISSUES,'warnings':WARNINGS},indent=2,ensure_ascii=False))
    return 0 if not ISSUES else 1

if __name__=='__main__':sys.exit(main())
