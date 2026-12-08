/* Native enhancement of the user-selected MagicPath design. No framework, external requests or stored input. */
(()=>{'use strict';
 const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const lowPower=navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<4);
 if(lowPower)document.documentElement.classList.add('low-motion');
 const menu=$('#site-menu'),summary=menu?.querySelector('summary');
 const dialog=$('#search-dialog'),open=$('.search-toggle'),query=$('#site-query');
 function filterSearch(){
  const words=normalize(query.value).split(/\s+/).filter(Boolean);
  let count=0;
  for(const link of $$('.search-links a')){
   const keywords=normalize(link.textContent+' '+(link.dataset.search||''));
   link.hidden=!words.every(word=>keywords.includes(word));
   if(!link.hidden)count++;
  }
  $('.search-status').textContent=count?`${count} caminho${count===1?'':'s'} encontrado${count===1?'':'s'}.`:'Nenhum resultado. Tente outra palavra.';
 }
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
 dialog?.addEventListener('close',()=>summary.focus());
 query?.addEventListener('input',filterSearch);
 dialog?.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});

 const track=$('#brand-track'),progress=$('.lfx-brands-progress-track'),label=$('.lfx-brands-navigation>span');
 function updateGallery(){
  if(!track)return;const max=Math.max(0,track.scrollWidth-track.clientWidth),ratio=max?Math.min(1,Math.max(0,track.scrollLeft/max)):0;
  const visible=$$('.lfx-brand-tile').filter(e=>!e.hidden),columns=Math.ceil(visible.length/2);
  const navigation=$('.lfx-brands-navigation');
  if(navigation)navigation.hidden=columns===0;
  const percent=max?Math.round(ratio*100):(columns?100:0);
  progress?.setAttribute('aria-valuenow',String(percent));
  if(progress?.firstElementChild)progress.firstElementChild.style.width=(max?Math.max(12,percent):percent)+'%';
  if(label)label.textContent=`${String(Math.min(columns,1+Math.round(ratio*(columns-1)))).padStart(2,'0')} / ${String(columns).padStart(2,'0')}`;
  const prev=$('[data-brand-step="-1"]'),next=$('[data-brand-step="1"]');if(prev)prev.disabled=track.scrollLeft<=1;if(next)next.disabled=max-track.scrollLeft<=1;
 }
 function moveGallery(direction){if(!track)return;const tile=track.querySelector('.lfx-brand-tile:not([hidden])');const step=(tile?.getBoundingClientRect().width||220)+parseFloat(getComputedStyle(track).columnGap||'13');track.scrollBy({left:direction*step,behavior:reduced.matches||lowPower?'auto':'smooth'});}
 $$('[data-brand-step]').forEach(b=>b.addEventListener('click',()=>moveGallery(Number(b.dataset.brandStep))));
 track?.addEventListener('scroll',updateGallery,{passive:true});window.addEventListener('resize',updateGallery,{passive:true});
 track?.addEventListener('keydown',e=>{if(e.target!==track)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();moveGallery(e.key==='ArrowRight'?1:-1);}if(e.key==='Home'||e.key==='End'){e.preventDefault();track.scrollTo({left:e.key==='Home'?0:track.scrollWidth,behavior:'auto'});}});
 $('#brand-query')?.addEventListener('input',e=>{const q=normalize(e.target.value);let count=0;$$('.lfx-brand-tile').forEach(a=>{a.hidden=!normalize(a.dataset.search||a.dataset.brandName).includes(q);if(!a.hidden)count++;});$('#brand-results').textContent=count?`${count} marca${count===1?'':'s'} encontrada${count===1?'':'s'}.`:'Nenhuma marca encontrada.';track.scrollLeft=0;updateGallery();});
 if (track && 'IntersectionObserver' in window) {
  const firstView = new IntersectionObserver(entries => {
   if (entries.some(entry => entry.isIntersecting)) {
    updateGallery();
    firstView.disconnect();
   }
  });
  firstView.observe(track);
 } else updateGallery();


 const panels=[
  {eyebrow:'CIÊNCIA / MOVIMENTO',heading:'FORÇA NÃO É ACASO.',copy:'Mais que séries e repetições: técnica, progressão e consistência para evoluir com inteligência.',image:'training',href:'/treino/',cta:'EXPLORAR TREINO'},
  {eyebrow:'HÁBITOS / NUTRIÇÃO',heading:'RESULTADO É MÉTODO.',copy:'Organize refeições, substituições e compras. Recursos educativos para apoiar uma rotina mais consistente.',image:'nutrition',href:'/dieta/',cta:'EXPLORAR ALIMENTAÇÃO'},
  {eyebrow:'PESSOAS / CULTURA',heading:'VIVER É EVOLUIR.',copy:'Performance é uma cultura que vai além dos aparelhos, da academia e dos números.',image:'culture',href:'/conteudos/',cta:'EXPLORAR O EDITORIAL'}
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
