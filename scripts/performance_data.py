"""Backup and recovery tests. No external traffic, fake data only."""
import json
from playwright.sync_api import sync_playwright,expect
from live_session import loopback, SITE, KEY

def exercise(browser,origin):
    ctx=browser.new_context(viewport={"width":390,"height":844},accept_downloads=True)
    ctx.set_default_timeout(5500)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+'/') and r.request.method=='GET' else r.abort())
    page.goto(origin+'/meu-treino/')
    get=page.locator
    def data():
        return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)
    def navigate(page):
        get('#nav [data-page='+page+']').click()
    get('#start').click()
    get('[data-field=reps]').first.fill('12')
    get('[data-log="0"]').click()
    get('[data-ts=home]').click()
    navigate('food')
    get('#new-meal').click()
    get('#meal-form input').fill('Lanche')
    get('textarea').fill('Aveia\n<img src=x onerror=alert(1)>')
    get('#meal-form button[type=submit]').click()
    get('[data-meal="0"]').click()
    assert len(data()['meals'])==1 and data()['checked']==[0] and get('.meal img').count()==0
    navigate('stats')
    get('#rp-goal').select_option('5')
    get('.settings').click()
    with page.expect_download() as download:
        get('#export').click()
    backup=download.value.path().read_bytes()
    before=data()
    assert before['goal']==5 and json.loads(backup)==before
    get('#clear').click()
    get('#cancel').click()
    assert data()==before
    get('#clear').click()
    get('#confirm').click()
    assert data() is None
    get('.settings').click()
    def upload(blob):
        get('#backup').set_input_files(dict(name='teste.json',mimeType='application/json',buffer=blob))
    bad=json.loads(backup)
    bad['active']['day']='<img src=x onerror=alert(1)>'
    upload(json.dumps(bad).encode())
    expect(get('.notice')).to_contain_text('incompatível')
    assert not data()
    upload(backup)
    get('#confirm').click()
    assert data()==before
    get('#start').click()
    page.evaluate("()=>{Storage.prototype.setItem=()=>{throw new Error('quota')}}")
    get('[data-ts=end]').click()
    get('[data-ts=confirm]').click()
    expect(get('#ts-session')).to_be_visible()
    expect(get('#unsaved')).to_be_visible()
    assert len(data()['history'])==0 and data()['active']
    page.reload()
    get('[data-ts=end]').click()
    get('[data-ts=confirm]').click()
    assert len(data()['history'])==1
    corrupted=data()
    corrupted['meals']=None
    page.evaluate("([k,v])=>localStorage.setItem(k,JSON.stringify(v))",[KEY,corrupted])
    page.goto(origin+'/meu-treino/#home')
    page.reload()
    expect(get('#unsaved')).to_contain_text('incompatível')
    get('#start').click()
    assert data()==corrupted
    assert not errors,errors
    print('PASS',browser.browser_type.name,'meal, persistent goal, XSS, export, cancel, erase, invalid & valid restore, quota, damaged state',flush=True)
    ctx.close()

if __name__=='__main__':
    with loopback(SITE) as origin,sync_playwright() as pw:
        for engine in [pw.webkit,pw.firefox]:
            browser=engine.launch()
            try:exercise(browser,origin)
            finally:browser.close()
