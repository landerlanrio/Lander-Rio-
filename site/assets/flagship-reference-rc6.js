/* Native enhancement of the user-selected MagicPath design. No framework, external requests or stored input. */
(()=>{'use strict';
 const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const terms=value=>normalize(value).split(/[^a-z0-9]+/).filter(Boolean);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const lowPower=navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<4);
 if(lowPower)document.documentElement.classList.add('low-motion');
 const menu=$('#site-menu'),summary=menu?.querySelector('summary');
 const dialog=$('#search-dialog'),open=$('.search-toggle'),query=$('#site-query');
 let scope='todos';
 const results=dialog?.querySelector('.search-links');
 const filters=dialog?.querySelector('.lr-filtros');
 const aliases=new Map([
  ['/perguntas-frequentes/','faq duvidas perguntas frequentes'],
  ['/conteudos/','conteudos acervo artigos leitura'],
  ['/meu-treino/#history','historico treinos diario anteriores'],
  ["/enciclopedia/guias/recuperacao/","sono e recuperação muscular"],
  ["/conteudos/planejar-compras-refeicoes-semana/","lista de compras saudável pdf"],
  ["/ferramentas/ficha-de-treino-pdf/","diário de treino musculação pdf grátis"],
  ['/marcas/indufar/','indufar cisa paraguai laboratório contato lote T.G. TG 15 mg 15mg tirzepatida nova embalagem caixa lote 70862 verificação conferir código QR Data Matrix frasco ScanVoyage Next Fingerprint AuthNow validade série'],
  ['/marcas/cooper-pharma/','cooperpharma india marrocos'],
  ['/marcas/oxygen-kw-pharma/','oxygen kw pharma é de onde origem documentos'],
  ['/marcas/landerlan/','landerpharma lander pharma paraguai'],
  ['/marcas/landerlan-gold/','lander gold lote qr code'],
  ['/conteudos/rir-o-que-significa/','rir na musculação academia'],
  ['/conteudos/como-organizar-semana-treino/','divisão de treino 3 vezes na semana 3x por semana'],
  ['/enciclopedia/cadernos/alavancas-no-agachamento/','biomecânica do agachamento'],
  ['/meu-treino/#movimentos','biblioteca de exercícios de musculação'],
  ['/treino/','academia musculacao ficha exercicios planejar serie treinos'],
  ['/meu-treino/','diario progresso series acompanhar pesos carga metas'],
  ['/dieta/','alimentacao comida cardapio refeicoes montar dieta'],
  ['/entregas/','frete correio entrega recebimento envio prazo'],
  ['/autenticidade/','procedencia original lote falsificacao verificar canais oficiais'],
  ['/contato/','ajuda atendimento suporte telefone zap whats whatsapp equipe'],
  ['/ferramentas/custo-da-proteina/','prumo custo proteina precos comparar compras']
 ]);
 // A single section name should lead to its hub before related readings.
 const shortcuts=new Map([['treino','/treino/'],['dieta','/dieta/'],['marcas','/marcas/'],
  ['atacado','/atacado/'],['varejo','/varejo/'],['ferramentas','/ferramentas/'],
  ['enciclopedia','/enciclopedia/'],['contato','/contato/'],
  ['conteudos','/conteudos/'],['artigos','/conteudos/'],['cadernos','/enciclopedia/cadernos/'],
  ['guias','/enciclopedia/guias/'],['historico','/meu-treino/#history'],['faq','/perguntas-frequentes/']]);
 const group=url=>/^\/(meu-treino|ferramentas|treino|dieta)\//.test(url)?'ferramentas':
    /^\/(enciclopedia|conteudos|radar-performance)\//.test(url)?'leituras':url.startsWith('/marcas/')?'marcas':'ajuda';
 // O acervo e a busca da home compartilham os destinos de tests/busca-80.json.
 // Mantemos as consultas no navegador e os atalhos originais ao limpar a caixa.
 const topics = new Map(Object.entries({
  "como montar treino de musculação": "/treino/#como-montar",
  "montar treino academia gratis": "/treino/#planner-body",
  "treino com halteres em casa": "/treino/#conteudo",
  "treino em casa sem equipamentos": "/treino/#conteudo",
  "calculadora de macronutrientes": "/dieta/#calcular-macros",
  "montar dieta": "/dieta/#conteudo",
  "montar dieta online grátis": "/dieta/#calcular-macros",
  "calcular macros": "/dieta/#calcular-macros",
  "tempo de descanso entre series": "/conteudos/descanso-entre-series-hipertrofia/#o-numero-isolado-conta-pouco",
  "tempo de descanso entre as séries para hipertrofia": "/conteudos/descanso-entre-series-hipertrofia/#o-que-a-revisao-encontrou",
  "modelo de planilha de treino": "/conteudos/diario-de-treino-como-registrar/#diario-modelo",
  "planilha de treino excel": "/conteudos/diario-de-treino-como-registrar/#planilha",
  "o que é rir academia": "/conteudos/rir-o-que-significa/#parte-1",
  "plano de treino semanal": "/conteudos/como-organizar-semana-treino/#parte-2",
  "teste de 1rm": "/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/#principal",
  "músculos da coxa quadríceps": "/enciclopedia/cadernos/hipertrofia-regional/#estudo",
  "ficha de treino para imprimir": "/ferramentas/ficha-de-treino-pdf/#conteudo",
  "modelo de ficha de treino": "/ferramentas/ficha-de-treino-pdf/#exemplo",
  "ficha de treino academia pdf": "/ferramentas/ficha-de-treino-pdf/#conteudo",
  "ficha de treino pdf": "/ferramentas/ficha-de-treino-pdf/#salvar-pdf",
  "como saber se estou ganhando massa muscular": "/conteudos/acompanhar-progresso-treino/#parte-5",
  "como saber se o músculo está crescendo": "/conteudos/acompanhar-progresso-treino/#parte-5",
  "tabela de treino 3 vezes por semana": "/conteudos/como-organizar-semana-treino/#tabela-semanal",
  "faltar 1 dia na academia faz mal": "/conteudos/como-organizar-semana-treino/#parte-4",
  "o que treinar em cada dia da semana": "/conteudos/como-organizar-semana-treino/#parte-3",
  "academia lotada": "/conteudos/academia-lotada-organizar-treino/#parte-1",
  "revezar aparelho na academia": "/conteudos/academia-lotada-organizar-treino/#revezar-aparelho",
  "revezar na academia": "/conteudos/academia-lotada-organizar-treino/#revezar-aparelho",
  "como pesar alimentos para dieta": "/conteudos/alimento-cru-cozido-registro/#balanca",
  "pesar arroz cru ou cozido": "/conteudos/alimento-cru-cozido-registro/#parte-1",
  "como usar balança de cozinha": "/conteudos/alimento-cru-cozido-registro/#balanca",
  "carboidrato antes do treino": "/enciclopedia/cadernos/carboidrato-e-sessao-de-forca/#estudo",
  "comer carboidrato antes do treino": "/enciclopedia/cadernos/carboidrato-e-sessao-de-forca/#principal",
  "lista de compras semanal": "/conteudos/planejar-compras-refeicoes-semana/#conteudo",
  "lista de compras pdf": "/conteudos/planejar-compras-refeicoes-semana/#compras-modelo",
  "lista de compras para imprimir": "/conteudos/planejar-compras-refeicoes-semana/#compras-modelo",
  "braço de momento": "/enciclopedia/cadernos/alavancas-no-agachamento/#braco-de-momento",
  "agachamento músculos trabalhados": "/enciclopedia/cadernos/alavancas-no-agachamento/#musculos",
  "1rm musculação": "/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/#principal",
  "repetição máxima": "/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/#principal",
  "whey custo benefício": "/ferramentas/custo-da-proteina/#whey",
  "para que serve o imc": "/enciclopedia/cadernos/imc-e-composicao-corporal/#principal",
  "bioimpedância para que serve": "/enciclopedia/cadernos/imc-e-composicao-corporal/#medidas",
  "unidades motoras": "/enciclopedia/cadernos/unidades-motoras/#principal",
  "recrutamento de unidades motoras": "/enciclopedia/cadernos/unidades-motoras/#estudo",
  "series na academia": "/conteudos/como-ler-ficha-treino/#parte-1",
  "repetição academia": "/conteudos/como-ler-ficha-treino/#parte-2",
  "progredir carga": "/radar-performance/#progressao-de-carga",
  "o que é falha muscular": "/radar-performance/#falha-muscular",
  "treinar até a falha ou não": "/radar-performance/#treinar-ate-a-falha",
  "planilha de treino": "/conteudos/diario-de-treino-como-registrar/#opcoes-diario",
  "planilha de musculação": "/conteudos/diario-de-treino-como-registrar/#opcoes-diario",
  "treino de musculação para iniciantes": "/treino/#como-montar",
  "treino em casa para iniciantes": "/treino/#como-montar",
  "ficha de treino online": "/treino/#planner-body",
  "calculadora de dieta": "/dieta/#calcular-macros",
  "como calcular macros": "/dieta/#calcular-macros",
  "calistenia rio de janeiro": "/conteudos/calistenia-rio-de-janeiro/#iniciante",
  "calistenia rj": "/conteudos/calistenia-rio-de-janeiro/#iniciante",
  "calistenia barra da tijuca": "/conteudos/calistenia-rio-de-janeiro/#barra",
  "treino ao ar livre": "/conteudos/calistenia-rio-de-janeiro/#tempo",
  "treino na praia": "/conteudos/calistenia-rio-de-janeiro/#barra",
  "exercícios na praia": "/conteudos/calistenia-rio-de-janeiro/#barra",
  "treino com peso corporal": "/conteudos/calistenia-rio-de-janeiro/#iniciante",
  "exercícios com peso corporal": "/conteudos/calistenia-rio-de-janeiro/#registro",
  "academia 24 horas rio de janeiro": "/conteudos/como-organizar-semana-treino/#trajeto-rio",
  "academia 24 horas barra da tijuca": "/conteudos/como-organizar-semana-treino/#trajeto-rio",
  "academia jacarepaguá": "/conteudos/como-organizar-semana-treino/#trajeto-rio",
  "academias em jacarepagua": "/conteudos/como-organizar-semana-treino/#trajeto-rio",
  "academia recreio dos bandeirantes": "/conteudos/como-organizar-semana-treino/#trajeto-rio",
  "academia recreio rj": "/conteudos/como-organizar-semana-treino/#trajeto-rio",
  "academia barra da tijuca": "/conteudos/academia-lotada-organizar-treino/#rotina-barra",
  "treino funcional barra da tijuca": "/conteudos/academia-lotada-organizar-treino/#rotina-barra",
  "calculadora 1rm": "/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/#calculadora-1rm",
  "calculadora rm": "/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/#calculadora-1rm",
  "calculadora de proteínas por peso": "/dieta/#proteina-por-peso",
  "treino de calistenia em casa": "/conteudos/calistenia-rio-de-janeiro/#casa",
  "treino calistenia iniciante": "/conteudos/calistenia-rio-de-janeiro/#iniciante",
  "divisão de treino abc": "/conteudos/como-organizar-semana-treino/#tabela-semanal",
  "treino full body masculino 3 vezes por semana": "/conteudos/como-organizar-semana-treino/#tabela-semanal"
}).map(([q,path])=>[terms(q).join(' '),path]));
 const originalHref = new WeakMap();
 const typos={terino:'treino',trieno:'treino',atacdo:'atacado',dietaa:'dieta',wpp:'whatsapp',whatsap:'whatsapp',prummo:'prumo'};
 function filterSearch(){
  const words=terms(query.value).map(w=>Object.hasOwn(typos,w)?typos[w]:w);
  const topic=topics.get(words.join(' '));
  const destination=topic?.split('#')[0] || (words.length===1 ? shortcuts.get(words[0]) : null);
  const matches=[];
  for(const link of results.querySelectorAll('a')){
   if(!originalHref.has(link))originalHref.set(link,link.getAttribute('href'));
   const href=originalHref.get(link),title=normalize(link.textContent);
   const exact=Boolean(topic && href===destination);
   const target=exact ? topic : href;
   if(link.getAttribute('href')!==target)link.setAttribute('href',target);
   const keys=normalize((aliases.get(href)||'')+' '+(link.dataset.search||''));
   const show=scope==='todos'?(words.length||!link.hasAttribute('data-deep')):group(href)===scope;
   link.hidden=!show||(!exact && !words.every(w=>title.includes(w)||keys.includes(w)));
   if(!link.hidden)matches.push({link,rank:(exact ? 1000 : href===destination ? 10 : 0)+words.reduce((n,w)=>n+(title.startsWith(w)?8:title.includes(w)?4:0),link.hasAttribute('data-deep')?0:1)});
  }
  matches.sort((a,b)=>b.rank-a.rank||Number(a.link.dataset.lrOrder)-Number(b.link.dataset.lrOrder));
  for(const item of matches)results.append(item.link);
  results.scrollTop=0;
  const n=matches.length;
  $('.search-status').textContent=!n?(scope==='todos'?'Nenhum resultado. Tente outra palavra.':'Nenhum resultado aqui. Selecione Tudo ou tente outra palavra.'):(!words.length&&scope==='todos'?'Acessos rápidos':n===1?'1 resultado':n+' resultados');
 }
 filters?.addEventListener('click',e=>{
  const selected=e.target.closest('[data-scope]');
  if(!selected)return;
  scope=selected.dataset.scope;
  for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===selected));
  filterSearch();
 });
 function keyboard(e){
  if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||!['ArrowDown','ArrowUp'].includes(e.key))return;
  const links=Array.from(results.querySelectorAll('a:not([hidden])'));
  if(!links.length)return;
  const index=links.indexOf(e.target);
  if(index<0&&e.target!==query)return;
  e.preventDefault();
  const next=index<0?(e.key==='ArrowDown'?0:links.length-1):index+(e.key==='ArrowDown'?1:-1);
  (links[next]||query).focus();
 }
 dialog?.addEventListener('keydown',keyboard);
 dialog?.addEventListener('close',()=>{
  query.value='';scope='todos';
  for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.scope==='todos'));
 });
 if(open&&menu&&summary&&query&&typeof dialog?.showModal==='function')open.hidden=false;
 open?.addEventListener('click',()=>{
  menu.open=false;
  dialog.showModal();
  query.focus();
  filterSearch();
 });
 $('[data-search-close]')?.addEventListener('click',()=>dialog.close());
 dialog?.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
   event.preventDefault();
   dialog.close();
  }
 });
 dialog?.addEventListener('close',()=>open?.focus({preventScroll:true}));
 query?.addEventListener('input',filterSearch);
 dialog?.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});

 // A lista completa também funciona sem JavaScript.
 const toggle=$('#marcas-buscar'), panel=$('#marcas-pesquisa'), field=$('#brand-query');
 if(toggle && panel && field) {
  const cards=$$('#brand-track a[data-brand]'), track=$('#brand-track');
  const render=()=>{
   const words=terms(field.value);
   let n=0;
   for(const card of cards) {
    const match=normalize(card.dataset.search);
    card.hidden=!words.every(word=>match.includes(word));
    if(!card.hidden)n++;
   }
   track.classList.toggle('filtrado',n!==cards.length);
   track.setAttribute('aria-label',n===1?'1 marca':n+' marcas');
   $('#brand-results').textContent=n===0?'Nenhuma marca encontrada. Tente outro nome.':n===1?'1 marca encontrada.':n+' marcas encontradas.';
  };
  function reset(){field.value='';render()}
  function closeFilter(){
   reset();
   panel.hidden=true;
   toggle.setAttribute('aria-expanded','false');
   toggle.setAttribute('aria-label','Buscar marca');
   toggle.focus({preventScroll:true});
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{
    if(!panel.hidden){closeFilter();return}
    panel.hidden=false;
    toggle.setAttribute('aria-expanded','true');
    toggle.setAttribute('aria-label','Fechar busca de marcas');
    render();field.focus({preventScroll:true});
  });
  field.addEventListener('input',render);
  $('#marcas-limpar').addEventListener('click',()=>{reset();field.focus()});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeFilter()}});
 }
 const panels=[
  {eyebrow:'CIÊNCIA / MOVIMENTO',heading:'Como dividir o treino?',copy:'Informe os dias que você tem livres e os equipamentos disponíveis. Veja como distribuir os exercícios.',image:'training',href:'/treino/',cta:'EXPLORAR TREINO'},
  {eyebrow:'HÁBITOS / NUTRIÇÃO',heading:'O que levar ao mercado?',copy:'Defina as refeições da semana e use a lista de compras para conferir o que falta em casa.',image:'nutrition',href:'/dieta/',cta:'EXPLORAR ALIMENTAÇÃO'},
  {eyebrow:'PESSOAS / CULTURA',heading:'Como saber se avancei?',copy:'Aprenda a comparar sessões de treino, anotar o esforço e interpretar variações no seu desempenho.',image:'culture',href:'/conteudos/',cta:'EXPLORAR O EDITORIAL'}
 ];
 function selectTab(index,focus=false){const data=panels[index];if(!data)return;$$('[data-tab]').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;b.classList.toggle('active',i===index);b.lastElementChild.textContent=i===index?'●':'↗';if(i===index&&focus)b.focus();});$('#universe-panel').setAttribute('aria-labelledby','universe-tab-'+index);$('.lfx-universe-content>small').textContent=data.eyebrow;$('.lfx-universe-content>h3').textContent=data.heading;$('.lfx-universe-content>p').textContent=data.copy;$('.lfx-universe-photo').className='lfx-universe-photo lfx-panel-'+data.image;$('#universe-link').href=data.href;$('#universe-link').firstChild.textContent=data.cta+' ';}
 $$('[data-tab]').forEach((b,index)=>{b.addEventListener('click',()=>selectTab(index));b.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(index+1)%3;if(e.key==='ArrowLeft')next=(index+2)%3;if(e.key==='Home')next=0;if(e.key==='End')next=2;if(next!==undefined){e.preventDefault();selectTab(next,true);}});});
 $$('[data-rox-open]').forEach(b=>b.addEventListener('click',()=>{const launcher=$('[data-rox-launcher]');if(launcher&&launcher.getAttribute('aria-expanded')!=='true')launcher.click();}));
 document.addEventListener('click', event => {
  const brand = event.target.closest('[data-brand]');
  if (brand) window.LanderMeasurement?.push('brand_interaction', {placement: brand.closest('#inicio') ? 'hero' : 'brand-directory'});

  const link = event.target.closest('.lfx-hero-actions a[data-profile]:not([data-wa])');
  if (!link) return;
  const profile = link.dataset.profile;
  if (profile === 'atacado' || profile === 'varejo') {
   const name = profile === 'atacado' ? 'wholesale_selected' : 'retail_selected';
   window.LanderMeasurement?.push(name, {profile, placement: 'hero'});
  }
 });
 let heroSeen=false,heroVisible=false;const measureHero=()=>{if(!heroSeen&&heroVisible&&window.LanderMeasurement?.push('hero_view',{placement:'hero'}))heroSeen=true;};
 if('IntersectionObserver' in window){new IntersectionObserver(([entry])=>{heroVisible=entry.isIntersecting;measureHero();},{threshold:.2}).observe($('#inicio'));window.addEventListener('lander:consent',measureHero);
  const animationObserver=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('lfx-in-view',e.isIntersecting)),{rootMargin:'100px'});$$('.lfx-marquee,.lfx-rox').forEach(e=>animationObserver.observe(e));}
 const tools = $('#ferramentas');
 if (tools) {
  let frame = 0;
  function scheduleGuideUpdate() {
   if (frame) return;
   frame = requestAnimationFrame(() => {
    frame = 0;
    document.body.classList.toggle('rox-ready', tools.getBoundingClientRect().top < innerHeight - 80);
   });
  }
  if (scrollY || location.hash) scheduleGuideUpdate();
  window.addEventListener('scroll', scheduleGuideUpdate, {passive:true});
  window.addEventListener('resize', scheduleGuideUpdate, {passive:true});
 }
})();
/* Busca local complementar */
(()=>{
 const extra=[["/autenticidade/","Canais e verificação","autenticidade"],["/business-desk/","Atendimento para negócios","business desk"],["/conteudos/academia-lotada-organizar-treino/","Academia lotada: plano B para o treino","conteudos academia lotada organizar treino"],["/conteudos/acompanhar-progresso-treino/","Como acompanhar seu progresso no treino","conteudos acompanhar progresso treino"],["/conteudos/alimento-cru-cozido-registro/","Alimento cru ou cozido: como registrar","conteudos alimento cru cozido registro"],["/conteudos/atacado-rio-como-avaliar-fornecedor/","Como avaliar informações de fornecedor","conteudos atacado rio como avaliar fornecedor"],["/conteudos/como-consultar-disponibilidade-marcas/","Como preparar uma consulta de atendimento","conteudos como consultar disponibilidade marcas"],["/conteudos/como-ler-ficha-treino/","Como ler uma ficha de treino de musculação","conteudos como ler ficha treino"],["/conteudos/como-organizar-semana-treino/","Como organizar sua semana de treino","conteudos como organizar semana treino"],["/conteudos/como-verificar-procedencia-canais-oficiais/","Como conferir procedência e canais","conteudos como verificar procedencia canais oficiais"],["/conteudos/descanso-entre-series-hipertrofia/","Descanso entre séries e hipertrofia","conteudos descanso entre series hipertrofia"],["/conteudos/diario-de-treino-como-registrar/","Diário de treino: modelo e planilha grátis","conteudos diario de treino como registrar"],["/conteudos/peptideos-o-que-sao/","Peptídeos: o que são e como ler estudos","conteudos peptideos o que sao"],["/conteudos/planejar-compras-refeicoes-semana/","Lista de compras semanal: modelo grátis","conteudos planejar compras refeicoes semana"],["/conteudos/rir-o-que-significa/","RIR: repetições em reserva no treino","conteudos rir o que significa"],["/enciclopedia/cadernos/alavancas-no-agachamento/","Biomecânica do agachamento e alavancas","enciclopedia cadernos alavancas no agachamento"],["/enciclopedia/cadernos/carboidrato-e-sessao-de-forca/","Carboidrato e desempenho na musculação","enciclopedia cadernos carboidrato e sessao de forca"],["/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/","Quanto pode variar um teste de força?","enciclopedia cadernos confiabilidade do teste de forca"],["/enciclopedia/cadernos/forca-e-longevidade/","Treino de força e longevidade: evidências","enciclopedia cadernos forca e longevidade"],["/enciclopedia/cadernos/hipertrofia-regional/","O quadríceps cresce por igual?","enciclopedia cadernos hipertrofia regional"],["/enciclopedia/cadernos/imc-e-composicao-corporal/","IMC e composição corporal além do peso","enciclopedia cadernos imc e composicao corporal"],["/enciclopedia/cadernos/","Cadernos de performance","enciclopedia cadernos"],["/enciclopedia/cadernos/pausas-no-tempo-sentado/","Pausas no tempo sentado: o que muda?","enciclopedia cadernos pausas no tempo sentado"],["/enciclopedia/cadernos/percepcao-de-recuperacao/","Como interpretar a fadiga no treino?","enciclopedia cadernos percepcao de recuperacao"],["/enciclopedia/cadernos/relogio-e-calorias/","Relógios e calorias: qual a precisão?","enciclopedia cadernos relogio e calorias"],["/enciclopedia/cadernos/retorno-ao-esporte/","Voltar a treinar ou competir?","enciclopedia cadernos retorno ao esporte"],["/enciclopedia/cadernos/sono-em-viagem/","Toda viagem cansativa provoca jet lag?","enciclopedia cadernos sono em viagem"],["/enciclopedia/cadernos/unidades-motoras/","Sistema nervoso e ganho de força","enciclopedia cadernos unidades motoras"],["/enciclopedia/guias/endocrino/","Hormônios e evidência","enciclopedia guias endocrino"],["/enciclopedia/guias/","Índices do acervo","enciclopedia guias"],["/enciclopedia/guias/nutricao/","Nutrição e composição corporal","enciclopedia guias nutricao"],["/enciclopedia/guias/recuperacao/","Recuperação e medidas","enciclopedia guias recuperacao"],["/enciclopedia/guias/treino/","Treino e hipertrofia","enciclopedia guias treino"],["/enciclopedia/metodologia/","Como avaliamos as evidências","enciclopedia metodologia"],["/enciclopedia/substancias/anastrozol/","Ficha informativa · Anastrozol","enciclopedia substancias anastrozol"],["/enciclopedia/substancias/boldenona/","Ficha informativa · Boldenona","enciclopedia substancias boldenona"],["/enciclopedia/substancias/clenbuterol/","Ficha informativa · Clenbuterol","enciclopedia substancias clenbuterol"],["/enciclopedia/substancias/clomifeno/","Ficha informativa · Clomifeno","enciclopedia substancias clomifeno"],["/enciclopedia/substancias/drostanolona/","Ficha informativa · Drostanolona","enciclopedia substancias drostanolona"],["/enciclopedia/substancias/estanozolol-injetavel/","Ficha informativa · Estanozolol — injetável","enciclopedia substancias estanozolol injetavel"],["/enciclopedia/substancias/estanozolol-oral/","Ficha informativa · Estanozolol — oral","enciclopedia substancias estanozolol oral"],["/enciclopedia/substancias/fluoximesterona/","Ficha informativa · Fluoximesterona","enciclopedia substancias fluoximesterona"],["/enciclopedia/substancias/ghrp-6/","Ficha informativa · GHRP-6","enciclopedia substancias ghrp 6"],["/enciclopedia/substancias/hcg/","Ficha informativa · hCG","enciclopedia substancias hcg"],["/enciclopedia/substancias/igf-1/","Ficha informativa · IGF-1 (mecasermina)","enciclopedia substancias igf 1"],["/enciclopedia/substancias/insulina/","Ficha informativa · Insulina","enciclopedia substancias insulina"],["/enciclopedia/substancias/ipamorelina/","Ficha informativa · Ipamorelina","enciclopedia substancias ipamorelina"],["/enciclopedia/substancias/letrozol/","Ficha informativa · Letrozol","enciclopedia substancias letrozol"],["/enciclopedia/substancias/levotiroxina-t4/","Ficha informativa · Levotiroxina (T4)","enciclopedia substancias levotiroxina t4"],["/enciclopedia/substancias/liotironina-t3/","Ficha informativa · Liotironina (T3)","enciclopedia substancias liotironina t3"],["/enciclopedia/substancias/mesterolona/","Ficha informativa · Mesterolona","enciclopedia substancias mesterolona"],["/enciclopedia/substancias/metandienona/","Ficha informativa · Metandienona","enciclopedia substancias metandienona"],["/enciclopedia/substancias/metenolona-injetavel/","Ficha informativa · Metenolona — injetável","enciclopedia substancias metenolona injetavel"],["/enciclopedia/substancias/nandrolona/","Ficha informativa · Nandrolona","enciclopedia substancias nandrolona"],["/enciclopedia/substancias/oxandrolona/","Ficha informativa · Oxandrolona","enciclopedia substancias oxandrolona"],["/enciclopedia/substancias/oximetolona/","Ficha informativa · Oximetolona","enciclopedia substancias oximetolona"],["/enciclopedia/substancias/retatrutida/","Ficha informativa · Retatrutida","enciclopedia substancias retatrutida"],["/enciclopedia/substancias/somatropina-gh/","Ficha informativa · Hormônio do crescimento (somatropina)","enciclopedia substancias somatropina gh"],["/enciclopedia/substancias/tamoxifeno/","Ficha informativa · Tamoxifeno","enciclopedia substancias tamoxifeno"],["/enciclopedia/substancias/testosterona-cipionato/","Ficha informativa · Testosterona — cipionato","enciclopedia substancias testosterona cipionato"],["/enciclopedia/substancias/testosterona-enantato/","Ficha informativa · Testosterona — enantato","enciclopedia substancias testosterona enantato"],["/enciclopedia/substancias/testosterona-mistura-esteres/","Ficha informativa · Testosterona — mistura de ésteres","enciclopedia substancias testosterona mistura esteres"],["/enciclopedia/substancias/testosterona-propionato/","Ficha informativa · Testosterona — propionato","enciclopedia substancias testosterona propionato"],["/enciclopedia/substancias/testosterona-suspensao/","Ficha informativa · Testosterona — suspensão","enciclopedia substancias testosterona suspensao"],["/enciclopedia/substancias/testosterona-undecanoato-oral/","Ficha informativa · Testosterona — undecanoato oral","enciclopedia substancias testosterona undecanoato oral"],["/enciclopedia/substancias/tirzepatida/","Ficha informativa · Tirzepatida","enciclopedia substancias tirzepatida"],["/enciclopedia/substancias/trembolona-acetato/","Ficha informativa · Trembolona — acetato","enciclopedia substancias trembolona acetato"],["/enciclopedia/substancias/trembolona-enantato/","Ficha informativa · Trembolona — enantato","enciclopedia substancias trembolona enantato"],["/enciclopedia/substancias/turinabol/","Ficha informativa · Turinabol","enciclopedia substancias turinabol"],["/entregas/","Entregas e relatos de recebimento","entregas"],["/equipe/","Equipe e responsabilidade","equipe"],["/ferramentas/custo-da-proteina/","Calculadora de custo da proteína","ferramentas custo da proteina"],["/ferramentas/","Todas as ferramentas","ferramentas"],["/marcas/alpha-x-prime/","Perfil de marca · Alpha X Prime","marcas alpha x prime"],["/marcas/cooper-pharma/","Perfil de marca · Cooper Pharma","marcas cooper pharma"],["/marcas/eminence-labs/","Perfil de marca · Eminence Labs","marcas eminence labs"],["/marcas/eticos/","Perfil de marca · Éticos","marcas eticos"],["/marcas/geniqs-pharma/","Perfil de marca · Geniqs Pharma","marcas geniqs pharma"],["/marcas/indufar/","Indufar · T.G. 15 mg e conferência de lote","marcas indufar"],["/marcas/landerlan/","Perfil de marca · Landerlan","marcas landerlan"],["/marcas/landerlan-gold/","Perfil de marca · Landerlan Gold","marcas landerlan gold"],["/marcas/life-peptideos/","Perfil de marca · Life Peptídeos","marcas life peptideos"],["/marcas/muscle-labs-india/","Perfil de marca · Muscle Pharma","marcas muscle pharma musclepharma labs india"],["/marcas/oxygen-kw-pharma/","Perfil de marca · Oxygen KW Pharma","marcas oxygen kw pharma"],["/marcas/quimfa/","Perfil de marca · Quimfa","marcas quimfa"],["/marcas/synedica/","Perfil de marca · Synedica","marcas synedica"],["/marcas/topharma/","Perfil de marca · Topharma","marcas topharma"],["/marcas/zphc/","Perfil de marca · ZPHC","marcas zphc"],["/perguntas-frequentes/","Dúvidas sobre atendimento","perguntas frequentes"],["/politica-editorial/","Política editorial e correções","politica editorial"],["/radar-performance/","Radar Performance e ciência do treino","radar performance"],["/sobre/","Sobre a LANDERLAN RIO","sobre"],["/termos","Termos de uso","termos"],["/meu-treino/#movimentos/1","Supino reto com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/2","Supino inclinado com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/3","Crucifixo na máquina · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/4","Supino em máquina · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/5","Crossover na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/6","Flexão de braços · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/7","Puxada frontal na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/8","Remada articulada · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/9","Remada baixa na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/10","Remada unilateral com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/11","Pulldown com braços estendidos · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/12","Desenvolvimento com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/13","Elevação lateral com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/14","Crucifixo inverso na máquina · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/15","Elevação lateral na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/16","Desenvolvimento em máquina · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/17","Agachamento livre (ou máquina guiada) · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/18","Leg press · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/19","Cadeira extensora · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/20","Afundo reverso com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/21","Agachamento goblet · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/22","Mesa flexora · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/23","Levantamento romeno com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/24","Cadeira flexora · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/25","Stiff com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/26","Elevação pélvica · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/27","Abdução de quadril na máquina · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/28","Coice na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/29","Rosca direta na barra W · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/30","Rosca alternada com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/31","Rosca martelo com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/32","Rosca na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/33","Tríceps na corda · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/34","Tríceps acima da cabeça na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/35","Tríceps na barra V · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/36","Extensão de tríceps com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/37","Panturrilha em pé na máquina · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/38","Panturrilha sentada · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/39","Panturrilha unilateral em pé · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/40","Prancha frontal · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/41","Crunch no solo · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/42","Abdominal na polia · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/43","Dead bug · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/44","Supino com halteres no chão · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/45","Supino neutro com halteres no chão · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/46","Crucifixo parcial no chão (amplitude confortável) · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/47","Remada curvada com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/48","Remada apoiada no joelho com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/49","Pullover com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/50","Crucifixo inverso com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/51","Elevação lateral unilateral · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/52","Afundo com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/53","Agachamento com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/54","Agachamento búlgaro adaptado · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/55","Stiff unilateral com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/56","Ponte de glúteos com calcanhares afastados · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/57","Elevação pélvica com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/58","Ponte de glúteos com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/59","Rosca concentrada com halter · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/60","Tríceps testa com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/61","Tríceps acima da cabeça unilateral · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/62","Elevação de panturrilhas com halteres · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/63","Abdominal reverso · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/64","Flexão de braços (adapte a inclinação) · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/65","Flexão de braços com mãos afastadas · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/66","Flexão com pés elevados (se confortável) · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/67","Flexão com pausa na descida · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/68","Puxada isométrica com toalha (oposição das mãos) · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/69","Extensão de tronco no solo · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/70","Remada isométrica contra ponto fixo seguro · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/71","Flexão pike adaptada · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/72","Elevação em Y deitado de bruços · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/73","Elevação em T deitado de bruços · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/74","Agachamento livre · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/75","Afundo reverso sem carga · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/76","Agachamento com pausa · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/77","Agachamento búlgaro apoiado · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/78","Ponte de glúteos com pés afastados · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/79","Flexão de joelhos deslizante (piso seguro) · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/80","Ponte unilateral com apoio · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/81","Ponte de glúteos · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/82","Elevação pélvica unilateral · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/83","Isometria de flexão de cotovelo com oposição manual · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/84","Flexão de cotovelo autorresistida (mão oposta) · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/85","Flexão fechada com joelhos apoiados · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/86","Extensão de cotovelo com oposição manual · 3D","exercício movimento demonstração técnica série"],["/meu-treino/#movimentos/87","Panturrilha bilateral com pausa · 3D","exercício movimento demonstração técnica série"]];
 const panel=document.querySelector('#search-dialog .search-links'),trigger=document.querySelector('.search-toggle');
 if(!trigger||!panel)return;
 trigger.addEventListener('click',()=>{
  const f=document.createDocumentFragment();
  extra.push(
   ['/conteudos/calistenia-rio-de-janeiro/','Calistenia no Rio de Janeiro | Na praia ou em casa','calistenia RJ treino ao ar livre praia peso corporal Barra da Tijuca Recreio Jacarepaguá iniciante'],
   ['/marcas/king-pharma/','Perfil de marca · King Pharma','marcas king pharma kingpharma'],
   ['/marcas/alpha-pharma/','Perfil de marca · Alpha Pharma Healthcare','marcas alpha pharma healthcare alphapharma'],
   ['/meu-treino/#history','Histórico de treinos','Minha Performance']
  );
  for(const [href,title,search] of extra){
   const a=document.createElement('a');a.href=href;a.textContent=title;a.dataset.search=search;a.dataset.deep='';a.hidden=true;f.append(a);
  }
  panel.append(f);
  if(!panel.querySelector('a[href="/ferramentas/custo-da-proteina/"]')){
   const a=document.createElement('a');a.href='/ferramentas/custo-da-proteina/';a.textContent='PRUMO · Custo da proteína';a.dataset.deep='';panel.append(a);
  }
  panel.querySelectorAll('a').forEach((a,i)=>{a.dataset.lrOrder=String(i)});
 },{once:true,capture:true});
 const input=document.querySelector('#site-query');
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&input.value.trim()){
   const matches=panel.querySelectorAll('a:not([hidden])');
   if(matches.length===1){e.preventDefault();matches[0].click()}
  }
 });
})();
