/* LANDERLAN RIO. Fixed-step gravity and damped contacts. No persistent animation loop. */
(()=>{
'use strict';
const hero=document.querySelector('#inicio'),head=hero?.querySelector('.lr-header'),title=hero?.querySelector('h1');
if(!head||!title||!window.PointerEvent||!window.ResizeObserver)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const slow=navigator.connection?.saveData||['2g','slow-2g'].includes(navigator.connection?.effectiveType)||navigator.hardwareConcurrency<=2;
const layer=document.createElement('div');
layer.className='lr-gravity';
hero.append(layer);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pieces=[];
const photos=['00','06','27','18','01','17','07','28','19','02','08','30','29','09','20','03','11','31','32','10','22','04','12','33','34','13','23','05','14','35','36','15','24','37','16','25','38','21','39','40','41','42','43'];
const menu=hero.querySelector('#site-menu');
const pause=document.createElement('button');
pause.type='button';pause.className='lr-fall-toggle';
layer.append(pause);
let paused=!!navigator.connection?.saveData,timer=0,offset=0,parked=false;
function active(){return enabled&&visible&&!document.hidden&&!menu?.open&&!parked}
function cancelSwap(){clearTimeout(timer);timer=0}
function showControl(){
 pause.setAttribute('aria-label',paused?'Retomar queda das embalagens':'Pausar queda das embalagens');
 pause.toggleAttribute('data-paused',paused);layer.toggleAttribute('data-quiet',paused);
}
showControl();
function schedule(){
 cancelSwap();
 if(slow||paused||!active()||pieces.some(c=>c.pointer!=null||!c.sleep))return;
 timer=setTimeout(()=>{
  timer=0;
  if(paused||!active()||pieces.some(c=>c.pointer!=null||!c.sleep))return;
  offset=(offset+pieces.length)%photos.length;
  pieces.forEach((c,i)=>arrange(c,i,true));
  wake();
 },3200);
}
function arrange(c,i,fall){
 c.metal.dataset.photo=photos[(offset+i)%photos.length];
 const dir=i===1?-1:1;
 Object.assign(c,{x:c.anchor,y:fall?top-c.hit*.61:c.floor,vy:0,vx:fall?dir*45:0,turn:fall?dir*58:0,speed:0,delay:i*.165,sleep:!fall});
 paint(c);
}
function sync(){
 if(!active()){stop();return}
 if(pieces.some(c=>!c.sleep))wake();else schedule();
}
pause.addEventListener('click',()=>{
 paused=!paused;showControl();stop();
 if(slow&&!paused)offset=(offset+pieces.length)%photos.length;
 pieces.forEach((c,i)=>{c.pointer=null;arrange(c,i,!paused)});
 if(!paused)wake();
});
menu?.addEventListener('toggle',sync);
let frame=0,prev=0,carry=0,visible=false,enabled=false,w=0,h=0,top=0,left=0,right=0,gravity=0;
const poses=[[.41,.97,1,9,-4],[.83,.51,.88,-13,5],[.31,.14,.70,12,3]];
function paint(c){
 c.el.style.transform='translate3d('+(c.x-c.hit/2).toFixed(2)+'px,'+(c.y-c.hit/2).toFixed(2)+'px,0)';
 c.metal.style.transform='rotateZ('+(c.tilt+c.turn*.7).toFixed(2)+'deg) rotateX('+(2+Math.sin(c.turn*.01745)*17).toFixed(2)+'deg) rotateY('+(c.yaw+clamp(c.turn*.68,-52,52)).toFixed(2)+'deg)';
}
function simulate(c,dt){
 if(c.pointer!=null||c.sleep)return;
 if(c.delay>0){c.delay-=dt;return}
 c.vy+=gravity*dt;
 c.vx+=((c.anchor-c.x)*30-7*c.vx)*dt;
 c.x+=c.vx*dt;c.y+=c.vy*dt;
 const x=clamp(c.x,left+c.hit/2,right-c.hit/2);
 if(x!==c.x){c.x=x;c.vx*=-.45}
 if(c.y>=c.floor){
   c.y=c.floor;
   c.vy=c.vy>48?-.43*c.vy:0;
 }
 c.speed+=(-41*c.turn-10*c.speed)*dt;c.turn+=c.speed*dt;
 if(c.y===c.floor&&!c.vy&&Math.abs(c.vx)<.65&&Math.abs(c.x-c.anchor)<.25&&Math.abs(c.turn)<.25&&Math.abs(c.speed)<.9){
  c.sleep=true;c.x=c.anchor;c.turn=0;
 }
}
function stop(){
 cancelSwap();if(frame)cancelAnimationFrame(frame);frame=prev=carry=0;layer.classList.remove('is-playing');
}
function tick(now){
 frame=0;
 if(!active())return stop();
 carry+=prev?clamp((now-prev)/1000,0,.05):1/60;prev=now;
 while(carry>=1/120){for(const c of pieces)simulate(c,1/120);carry-=1/120}
 for(const c of pieces)if(c.pointer==null)paint(c);
 if(pieces.some(c=>!c.sleep&&c.pointer==null))frame=requestAnimationFrame(tick);
 else{stop();schedule()}
}
function wake(){
 cancelSwap();if(!frame&&active()){
  layer.classList.add('is-playing');frame=requestAnimationFrame(tick);
 }
}
function toss(c,dx=0,dy=0){
 c.delay=0;c.sleep=false;
 c.vy=-Math.sqrt(2*gravity*Math.max(12,(c.y-top-c.hit/2)*clamp(.69-dy/1500,.35,.94)));
 c.vx=clamp(dx,-350,350)||((c.anchor-left)/(right-left)>.5 ? -1 : 1)*Math.min(260,(right-left)*1.25);
 c.speed=c.vx>0?770:-770;wake();
}
function create(i){
 const el=document.createElement('button'),metal=document.createElement('span');
 const c={el,metal,pointer:null};
 el.type='button';el.className='lr-token';el.setAttribute('aria-label','Lançar embalagem '+(i+1));
 metal.className='lr-metal';metal.setAttribute('aria-hidden','true');
 el.append(metal);layer.append(el);
 // Keep the drag on the package in WebKit. Leave scrolling elsewhere and multi-touch native.
 el.addEventListener('touchstart',e=>{if(e.touches.length===1&&e.cancelable)e.preventDefault()},{passive:false});
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0||c.pointer!=null||!enabled)return;
  cancelSwap();c.pointer=e.pointerId;c.px=e.clientX;c.py=e.clientY;c.ox=c.x;c.oy=c.y;c.start=e.timeStamp;
  el.setPointerCapture(e.pointerId);
 });
 el.addEventListener('pointermove',e=>{
  if(c.pointer!==e.pointerId)return;
  const x=e.clientX-c.px,y=e.clientY-c.py;
  c.x=clamp(c.ox+x,left+c.hit/2,right-c.hit/2);c.y=clamp(c.oy+y,top+c.hit/2,c.floor);
  c.turn=clamp(x*.8,-37,37);paint(c);
 });
 const release=e=>{
  if(c.pointer!==e.pointerId)return;
  c.pointer=null;
  const f=1000/Math.max(70,e.timeStamp-c.start);
  toss(c,(e.clientX-c.px)*f,(e.clientY-c.py)*f);
 };
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
 el.addEventListener('click',e=>{if(e.detail===0&&c.pointer==null)toss(c)});
 return c;
}
function layout(){
 const r=hero.getBoundingClientRect(),a=head.getBoundingClientRect(),b=title.getBoundingClientRect();
 const mobile=r.width<620;
 const newTop=a.bottom-r.top+5,newH=b.bottom-r.top-newTop;
 if(reduce.matches||r.width<295||newH<90){
  enabled=false;layer.hidden=true;stop();return;
 }
 if(enabled&&w===r.width&&top===newTop&&Math.abs(h-newH)<.5)return;
 const initial=!pieces.length;
 enabled=true;layer.hidden=false;w=r.width;h=newH;top=newTop;
 const range=document.createRange();range.selectNodeContents(title);
 const over=hero.querySelector('.rio-over');
 const titleRight=Math.max(...Array.from(range.getClientRects(),t=>t.right-r.left),over?over.getBoundingClientRect().right-r.left:0);
 left=Math.max(titleRight+12,w*(mobile ? .735 : .505));right=w*(mobile?.965:.652);
 if(right-left<47){left=titleRight+3;right=w-8}
 if(right-left<45){enabled=false;layer.hidden=true;stop();return}
 const eyebrow=hero.querySelector('.rio-over');
 const gap=(eyebrow||title).getBoundingClientRect().top-r.top-top;
 pause.style.left=(gap>=49?Math.max(11,b.left-r.left-6):(b.left-r.left>=54?b.left-r.left-53:right-44))+'px';
 pause.style.top=(top+1)+'px';
 layer.style.clipPath='inset('+top+'px 0 0 0)';
 const count=slow||h<158?1:(h<264||w<360?2:3);
 gravity=Math.max(770,h*4.7);
 const size=Math.min(right-left-5,Math.max(44,Math.min(mobile?72:114,w*(mobile ? .168:.085),h*(count===3 ? .298 : .365))));
 while(pieces.length>count)pieces.pop().el.remove();
 for(let i=0;i<count;i++){
  const [fx,fy,scale,tilt,yaw]=poses[i];
  const c=pieces[i]||(pieces[i]=create(i));
  const d=Math.round(size*scale),hit=Math.max(d,45);
  const anchor=clamp(left+(right-left)*fx,left+hit/2,right-hit/2);
  const floor=top+hit/2+(h-hit)*(i===1&&count===2 ? .34 : i===2&&gap<49&&b.left-r.left<54 ? .193 : fy);
  c.el.style.width=c.el.style.height=hit+'px';
  Object.assign(c,{hit,anchor,floor,tilt,yaw,pointer:null});
  arrange(c,i,initial&&!paused);
 }
 sync();
}
const observer=new ResizeObserver(layout);
if(window.IntersectionObserver)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(hero);
else visible=true;
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',()=>{parked=true;stop()});window.addEventListener('pageshow',()=>{parked=false;sync()});
if(reduce.addEventListener)reduce.addEventListener('change',layout);else reduce.addListener(layout);
const begin=()=>document.fonts.ready.then(()=>{layout();observer.observe(title);observer.observe(head);observer.observe(hero)});
if(document.readyState==='complete')begin();else window.addEventListener('load',begin,{once:true});
})();
