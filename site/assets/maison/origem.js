/* Galeria manual. Nenhuma dependência ou coleta de dados. */
(()=>{
 'use strict';
 const root=document.getElementById('inicio'),scene=root.querySelector('.origem-cenas'),ticker=root.querySelector('.origem-indice'),step=ticker.firstElementChild,bar=root.querySelector('.origem-rodape');
 let current=0,firstTouch=null;
 function change(dir){
  if(!scene.querySelectorAll('.cena')[1])scene.append(root.querySelector('#mais-cenas').content.cloneNode(true));
  const views=[...scene.querySelectorAll('.cena')];
  current=(current+dir+views.length)%views.length;
  views.forEach((n,i)=>{n.classList.toggle('ativa',i===current);n.setAttribute('aria-hidden',i!==current)});
  step.textContent=String(current+1).padStart(2,'0');
  ticker.style.setProperty('--pos',current);
  scene.dataset.view=current;
 }
 root.querySelectorAll('[data-foto]').forEach(btn=>btn.addEventListener('click',()=>change(+btn.dataset.foto)));
 root.addEventListener('touchstart',e=>{firstTouch=(e.touches.length===1&&!e.target.closest('a,button,summary,nav,details,header'))?e.touches[0]:null},{passive:true});
 root.addEventListener('touchend',e=>{if(!firstTouch||e.touches.length)return;const dx=e.changedTouches[0].clientX-firstTouch.clientX,dy=e.changedTouches[0].clientY-firstTouch.clientY;firstTouch=null;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))change(dx<0?1:-1)},{passive:true});
 root.addEventListener('touchcancel',()=>{firstTouch=null},{passive:true});
 bar.hidden=false;
 const search=document.querySelector('#search-dialog');
 search?.addEventListener('close',()=>root.querySelector('.search-toggle')?.focus({preventScroll:true}));
})();
