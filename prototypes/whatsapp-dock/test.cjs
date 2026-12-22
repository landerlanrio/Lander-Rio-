'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {test}=require('node:test'), assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2] || path.join(__dirname,'equipe.js'),'utf8');
function fixture(w,h) {
 const first={top:-80,bottom:-25}, next={top:h+1,bottom:h+52}, control={top:h+1,bottom:h+51};
 const dock={hidden:true,querySelector(){return {addEventListener(){}}},contains(){return false},style:{setProperty(k,v){this[k]=v}}};
 const link={closest(){return dock},dataset:{}};
 const notices=[],observers=[],events={};
 function makeBanner(height){return {height,getBoundingClientRect(){return {top:h-this.height}}}}
 let banner=makeBanner(130);
 const on=(name,f)=>{events[name]=f};
 const document={querySelector(sel){if(sel==='a.lr-equipe')return link;if(sel.includes('hero'))return first;return null},
  querySelectorAll(sel){return sel.includes('footer')?[next]:sel.includes('main button')?[control]:[]},
  getElementById(){return banner},addEventListener:on};
 class Motion{
   constructor(cb,opts={}){this.cb=cb;this.targets=[];this.inset=(opts.rootMargin||'0 0 0 0').split(' ').map(parseFloat);observers.push(this)}
   observe(node){this.targets.push(node)}
   disconnect(){this.stopped=true}
   emit(){const [top,_,bottom]=this.inset;
    this.cb(this.targets.map(target=>({target,boundingClientRect:target,isIntersecting:target.bottom>=-top && target.top<=h+bottom})),this)}
 }
 class Resize{constructor(cb){this.cb=cb;notices.push(this)}observe(el){this.target=el}disconnect(){this.target=null}}
 const win={IntersectionObserver:Motion,ResizeObserver:Resize,addEventListener:on};
 const ctx={window:win,document,innerWidth:w,innerHeight:h,matchMedia(){return {matches:w<=760,addEventListener:on}},requestAnimationFrame:fn=>fn(),...win};
 function flush(){observers.filter(o=>!o.stopped).forEach(o=>o.emit())}
 vm.runInNewContext(source,ctx);
 flush();
 return {next,first,control,dock,document,observers,events,link,flush,get banner(){return banner},
 close(){banner=null;events['lander:consent']();flush()},
 open(size){banner=makeBanner(size);events.click({target:{closest:()=>true}});flush()},
 grow(size){banner.height=size;notices.forEach(ro=>{if(ro.target===banner)ro.cb()});flush()}};
}
for(const [w,h] of [[320,568],[390,844]]) {
 test(w+' – link sob o aviso, parcialmente visível e visível',()=>{
   const f=fixture(w,h);
   assert.equal(f.dock.hidden,false);
   Object.assign(f.next,{top:h-101,bottom:h-55});f.flush();
   assert.equal(f.dock.hidden,false,'Um link coberto pelo aviso não deve suprimir o acesso');
   assert.equal(f.dock.style['--equipe-offset'],'130px');
   f.next.top=h-140; f.flush();assert.equal(f.dock.hidden,true);
   f.next.top=h-225;f.next.bottom=h-180;f.flush();assert.equal(f.dock.hidden,true);
 });
 test(w+' – reabertura, altura do aviso e callbacks antigos',()=>{
   const f=fixture(w,h);
   Object.assign(f.next,{top:h-101,bottom:h-55});f.flush();
   f.close();assert.equal(f.dock.hidden,true);assert.equal(f.dock.style['--equipe-offset'],'0px');
   const stale=f.observers.slice();
   f.open(125);assert.equal(f.dock.hidden,false);assert.equal(f.dock.style['--equipe-offset'],'125px');
   stale.forEach(o=>o.emit());assert.equal(f.dock.hidden,false);
   f.grow(80);assert.equal(f.dock.hidden,true);
   f.grow(150.4);assert.equal(f.dock.hidden,false);assert.equal(f.dock.style['--equipe-offset'],'151px');
   f.grow(h-374);assert.equal(f.dock.hidden,true);
   f.grow(130);assert.equal(f.dock.hidden,false);
   f.close();assert.equal(f.dock.hidden,true);
 });
 test(w+' – protege outro botão, foco e retorno ao topo',()=>{
   const f=fixture(w,h);assert.equal(f.dock.hidden,false);
   Object.assign(f.control,{top:h-205,bottom:h-155});f.flush();assert.equal(f.dock.hidden,true);
   Object.assign(f.control,{top:h-330,bottom:h-280});f.flush();assert.equal(f.dock.hidden,false);
   f.document.activeElement={matches:()=>true};f.events.focusin();assert.equal(f.dock.hidden,true);
   f.document.activeElement=null;f.events.focusout();assert.equal(f.dock.hidden,false);
   Object.assign(f.first,{top:45,bottom:95});f.flush();assert.equal(f.dock.hidden,true);
   Object.assign(f.first,{top:h+4,bottom:h+54});f.flush();assert.equal(f.dock.hidden,true);
   assert.equal(f.link.dataset.placement,'mobile-sticky');
 });
}
test('Desktop mantém a largura disponível e a classificação floating',()=>{
 const f=fixture(1280,900);assert.equal(f.link.dataset.placement,'floating');
 Object.assign(f.next,{top:799,bottom:845});f.flush();assert.equal(f.dock.hidden,true);
});
