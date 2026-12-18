"""Aceitação local das entradas de busca, perfis e conta da lista de compras."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
import sys, os, json, mimetypes
root = Path(__file__).resolve().parents[1]
site = root/'site'
base = 'https://landerrio.com.br'
targets = ('contato', 'perguntas-frequentes', 'equipe', 'politica-editorial', 'sobre',
           'ferramentas', 'dieta', 'conteudos/planejar-compras-refeicoes-semana')
out = Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
rows=[]
def run(browser,w,h,js):
    ctx=browser.new_context(viewport={'width':w,'height':h},java_script_enabled=js,
       locale='pt-BR',is_mobile=w<500,has_touch=w<500,timezone_id='America/Sao_Paulo',
       service_workers='block',reduced_motion='reduce')
    errors=[]
    def local(route):
        req=route.request
        u=urlsplit(req.url)
        if u.netloc!='landerrio.com.br' or req.method!='GET':
            errors.append('requisição não local bloqueada')
            return route.abort()
        item=(site/unquote(u.path).lstrip('/')).resolve()
        if item.is_dir():item=item/'index.html'
        if item.is_file() and site in item.parents:
            return route.fulfill(path=item,content_type=mimetypes.guess_type(str(item))[0] or 'application/octet-stream')
        errors.append(u.path)
        return route.abort()
    ctx.route('**/*',local)
    page=ctx.new_page()
    page.set_default_timeout(4700)
    page.on('pageerror',lambda e:errors.append(str(e)))
    for n in targets:
        url=base+'/'+n+'/'
        assert page.goto(url).ok
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(n,w)
        assert page.locator('h1').count()==1
        assert page.locator('link[rel=canonical]').get_attribute('href')==url
        meta=page.locator('meta[name=description]').get_attribute('content')
        assert meta==page.locator('meta[property="og:description"]').get_attribute('content')
        assert page.title()==page.locator('meta[name="twitter:title"]').get_attribute('content')
        assert len(meta)<=160 and len(page.title())<=60
        if n=='contato':
            if js:
                tag=page.locator('.lr-perfis')
                tag.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
                page.screenshot(path=out/f'contato-{w}.png')
            for choice in ('varejo','atacado'):
                a=page.locator(f'.lr-perfis a[href="/{choice}/"]')
                assert a.is_visible() and a.bounding_box()['height']>=44
                a.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
                a.click()
                page.wait_for_url(base+'/'+choice+'/')
                assert page.locator('main [data-wa]').first.is_visible()
                page.goto(url)
        if n=='dieta':
            assert page.locator('.lr-breadcrumbs a[href="/ferramentas/"]').count()==1
            if js:
                page.screenshot(path=out/f'dieta-{w}.png')
                top=page.locator('#lr-privacy').bounding_box()['y']
                button=page.locator('#startBtn').bounding_box()
                assert top>=button['y']+button['height'],(w,top,button)
                page.locator('#demoBtn').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
                page.locator('#demoBtn').click()
                page.wait_for_function("document.querySelector('[data-view=landing]').hidden || !document.querySelector('[data-view=landing]').getClientRects().length || !!document.querySelector('dialog[open]')")
        if n==targets[-1]:
            assert page.locator('main a[download]').count()>=2
            assert page.locator('main a[rel=author]').count()==1
            assert page.locator('main a[href="/politica-editorial/#contato-editorial"]').count()==1
            area=page.locator('[data-lista-calculo]')
            if not js:
                assert not area.is_visible() and page.locator('#titulo-conta').is_visible()
                assert '600 g' in page.locator('#calculo-compras').inner_text()
            else:
                assert area.is_visible() and area.locator('output').inner_text()=='Comprar 600 g'
                assert '2 pacotes de 500 g. Sobram 400 g.' in area.inner_text()
                plan,stock,size=[area.locator('#lc-'+x) for x in ['plano','estoque','tamanho']]
                pack=area.locator('[data-explicacao]')
                result=area.locator('output')
                area.locator('select').select_option('un')
                plan.fill('15');stock.fill('3');size.fill('5')
                assert result.inner_text()=='Comprar 12 unidades'
                assert pack.inner_text()=='3 pacotes de 5 unidades. Sobram 3 unidades.'
                result.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
                page.screenshot(path=out/f'compras-{w}.png')
                size.fill('');assert result.inner_text()=='Comprar 12 unidades'
                stock.fill('15');assert 'suficiente' in result.inner_text()
                stock.fill('16');assert 'sobra 1 unidade' in pack.inner_text()
                stock.fill('14');size.fill('1');assert '1 pacote de 1 unidade. Sem sobra.'==pack.inner_text()
                for field,value in [(stock,'-1'),(plan,'1.2'),(size,'0'),(plan,'1000000'),(stock,''),(plan,'abc')]:
                    saved=field.input_value()
                    field.fill(value)
                    assert 'Confira' in result.inner_text() and field.get_attribute('aria-invalid')=='true'
                    field.fill(saved)
                    assert field.get_attribute('aria-invalid')=='false'
                area.locator('select').select_option('ml')
                assert result.inner_text()=='Comprar 1 ml'
                area.locator('button').focus()
                page.keyboard.press('Enter')
                assert result.inner_text()=='Comprar 600 g' and plan.evaluate('e=>document.activeElement===e')
                assert page.url==url
        assert not errors,(w,n,errors)
        rows.append({'width':w,'height':h,'path':'/'+n+'/','javascript':js,'status':'pass'})
    ctx.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    for w,h in ((320,568),(390,844),(1440,900)):
        for js in [True,False]:
            run(b,w,h,js)
            print('PASS',w,h,'JS',js,len(targets),flush=True)
    b.close()
(out/'entradas.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
