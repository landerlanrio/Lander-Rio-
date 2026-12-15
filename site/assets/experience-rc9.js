/* Small progressive navigation; no telemetry, storage or external requests. */
(()=>{'use strict';
 const menu=document.querySelector('#site-menu');
 if(menu){
  const sheet=menu.querySelector('.lr-menu-sheet');
  const header=menu.closest('.lr-header');
  let frame=0, banner=null;
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(scheduleFit):null;
  function fit(){
   frame=0;
   if(!menu.open||!sheet)return;
   const nextBanner=document.getElementById('lr-privacy');
   if(nextBanner!==banner){
    if(banner)observer?.unobserve(banner);
    if(nextBanner)observer?.observe(nextBanner);
    banner=nextBanner;
   }
   const viewport=window.visualViewport;
   const bottom=(viewport?.offsetTop||0)+(viewport?.height||window.innerHeight);
   const panel=sheet.getBoundingClientRect(), notice=banner?.getBoundingClientRect();
   const limit=notice&&notice.height>0&&notice.right>panel.left&&notice.left<panel.right&&notice.bottom>panel.top
    ?Math.min(bottom,notice.top):bottom;
   sheet.style.setProperty('--lr-menu-available-height',Math.max(0,Math.floor(limit-panel.top-8))+'px');
  }
  function scheduleFit(){if(menu.open&&!frame)frame=requestAnimationFrame(fit);}
  if(header)observer?.observe(header);
  menu.addEventListener('toggle',()=>{
   if(menu.open)fit();
   else if(banner){observer?.unobserve(banner);banner=null;}
  });
  window.addEventListener('resize',scheduleFit,{passive:true});
  window.addEventListener('scroll',scheduleFit,{passive:true});
  window.visualViewport?.addEventListener('resize',scheduleFit,{passive:true});
  window.visualViewport?.addEventListener('scroll',scheduleFit,{passive:true});
  window.addEventListener('lander:consent',scheduleFit);
  document.addEventListener('focusin', event => {
   if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  const summary=menu.querySelector('summary');
  summary?.addEventListener('keydown',event=>{
   if(event.key!=='Tab'||event.shiftKey||event.altKey||event.ctrlKey||event.metaKey||!menu.open)return;
   const first=sheet?.querySelector('a[href],button:not([disabled]):not([hidden])');
   if(first){event.preventDefault();first.focus();}
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.open&&!document.querySelector('dialog[open]')){menu.open=false;summary?.focus();}});
  document.addEventListener('click',event=>{if(menu.open&&(!menu.contains(event.target)||event.target.closest('a')))menu.open=false;});
 }
 const path=location.pathname.replace(/\/$/,'')||'/';
 document.querySelectorAll('.lr-header nav a').forEach(a=>{if((new URL(a.href).pathname.replace(/\/$/,'')||'/')===path)a.setAttribute('aria-current','page');});
})();
