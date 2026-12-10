"""WCAG checks for the isolated journal, using the repository's own axe bundle."""
import argparse,json
from pathlib import Path
from playwright.sync_api import sync_playwright
from live_session import loopback,SITE

def audit(browser,origin):
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='pt-BR',reduced_motion='reduce')
    p=ctx.new_page()
    p.set_default_timeout(5000)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    p.goto(origin+'/meu-treino/')
    p.add_script_tag(path=str(Path(__file__).parent/'browser-qa/axe.min.js'))
    failures=[]
    for key in ['home','session','summary','stats','history','food','settings']:
        if key=='session':
            p.locator('#start').click()
            p.locator('[data-field=reps]').first.fill('10')
            p.locator('[data-log="0"]').click()
        elif key=='summary':
            p.locator('[data-ts=end]').click()
            p.locator('[data-ts=confirm]').click()
        elif key!='home':
            p.locator('button[data-page="'+key+'"]').last.click()
        result=p.evaluate("""async () => {
          await document.fonts.ready;
          const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
          return {tested:r.passes.length,manual:r.incomplete.length,violations:r.violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])])}
        }""")
        print(key,json.dumps(result,ensure_ascii=False),flush=True)
        failures+=result['violations']
    ctx.close()
    assert not failures,'Accessibility violations'

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--chromium')
    args=parser.parse_args()
    with loopback(SITE) as origin,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium)
        try:audit(browser,origin)
        finally:browser.close()
