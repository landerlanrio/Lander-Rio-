/* Minha Performance • sessões e refeições só no navegador. Sem telemetria. */
(function(){
'use strict';
const LR=window.LR=window.LR||{};
const $=s=>document.querySelector(s), view=$('#view'), modal=$('#modal');
const storage='lr.performance.v1', workout='lr.import.workout.v1', food='lr.import.food.v1';
const paths={
 'orbit':'M6 7.5C3.5 8.5 2 10 2 12c0 3 4.5 5 10 5s10-2 10-5-4.5-5-10-5H9m3-3L9 7l3 3M12 14v6',
 'alert':'M12 7v6m0 3v.4M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20',
 'search':'M10 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14m5 12 6 6','down':'M5 9l7 7 7-7',
 'check':'M5 12l4 4L19 6','chevron-left':'M15 6l-6 6 6 6','chevron-right':'M9 6l6 6-6 6',
 'pause':'M8 5v14m8-14v14','play':'M6 4l13 8-13 8Z','timer':'M10 2h4M12 8v5l3 1m2-8 2-2M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 'list':'M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2','arrow-right':'M4 12h16m-6-6 6 6-6 6','x':'M6 6l12 12M6 18 18 6',
 'calendar':'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-9 7h1m3 0h1m3 0h1m-9 3h1m3 0h1',
 'trophy':'M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5M12 14v6m-5 1h10',
 'share-2':'M9 10l7-4M9 14l7 4M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 'download':'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 'history':'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
 'stats':'M4 20V12m5 8V5m6 15v-9m5 9V3',
 'home':'M3 10l9-7 9 7v10H15v-6H9v6H3Z',
 'food':'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 3c-4 1-5 7-4 11h4m0-11v18',
 'settings':'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 'dumbbell':'M6.5 6.5 17.5 17.5M2 8l6-6m-4 9 7-7m2 16 7-7m-4 9 6-6',
 'swap':'M3 8h17l-4-4m5 12H4l4 4','plus':'M4 12h16M12 4v16','edit':'M3 21l1-5L17 3l4 4L8 20ZM14 6l4 4',
 'book':'M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1v14',
 'lock':'M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3M12 14v3'
};
const icon=LR.icon=(name,size=20)=>`<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||paths.check}"/></svg>`;
const esc=LR.esc=str=>String(str??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(d,options)=>new Date(d).toLocaleDateString('pt-BR',options);
function dayKey(d=new Date()){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
let toastTimeout,screen='home',selectedId='',deferredInstall,storageError=false;
const toast=LR.toast=text=>{const el=$('.notice');el.textContent=text;el.hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.hidden=true,3600)};
function unavailable(){
 storageError=true;$('#unsaved').textContent=damaged!==null?'Diário incompatível. A gravação foi bloqueada para proteger seus dados. Exporte a cópia em Ajustes antes de restaurar ou apagar.':'Armazenamento indisponível. Alterações recentes podem se perder ao fechar esta página.';$('#unsaved').hidden=false;
}
function initial(){return {v:1,goal:3,sessions:[],selected:0,active:null,history:[],meals:[],checked:[],foodDay:dayKey()}}
const clean=(s,len=120)=>typeof s==='string'?s.trim().slice(0,len):'';
function sanitizePlan(sessions){
 if(!Array.isArray(sessions)||!sessions.length||sessions.length>7)throw Error('ficha');
 return sessions.map((s,i)=>{
   if(!clean(s.name)||!Array.isArray(s.exercises)||!s.exercises.length||s.exercises.length>40)throw Error('dia');
   return {day:i+1,name:clean(s.name),exercises:s.exercises.map(e=>{
    if(!clean(e.name)||!Number.isInteger(e.sets)||e.sets<1||e.sets>50)throw Error('séries');
    return {name:clean(e.name),sets:e.sets,label:clean(e.label),reps:clean(e.reps,24),rest:clean(e.rest,24),rir:clean(e.rir,20)};
   })};
 });
}
function sanitizeMeals(meals){
 if(!Array.isArray(meals)||meals.length>30)throw Error('refeições');
 return meals.map(m=>{
  if(!clean(m.name)||!Array.isArray(m.items))throw Error('itens');
  return {name:clean(m.name),items:m.items.map(i=>clean(i,400)).filter(Boolean).slice(0,60)};
 });
}
// Read only this version's fields. A damaged record is never silently overwritten.
let damaged=null;
function reconstruct(s){
 const fail=()=>{throw Error('Formato de diário incompatível')};
 if(!s||s.v!==1||!Array.isArray(s.sessions)||!Array.isArray(s.history)||!Array.isArray(s.checked)||
    !Number.isInteger(s.goal)||s.goal<1||s.goal>7)fail();
 const sessions=s.sessions.length?sanitizePlan(s.sessions):[];
 const meals=sanitizeMeals(s.meals);
 const time=t=>Number.isFinite(t)&&t>0&&!isNaN(new Date(t));
 const ids=new Set();
 function record(a,completed){
  if(!a||typeof a.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(a.id)||ids.has(a.id)||
     !time(a.started)||!Number.isInteger(a.day)||a.day<1||a.day>7)fail();
  ids.add(a.id);
  const r=sanitizePlan([a])[0];
  Object.assign(r,{id:a.id,day:a.day,started:a.started});
  r.exercises.forEach((ex,i)=>{
   const rows=a.exercises[i].logs;
   if(!Array.isArray(rows)||rows.length!==ex.sets)fail();
   ex.logs=rows.map(l=>{
    if(!l||typeof l.done!=='boolean'||typeof l.kg!=='string'||typeof l.reps!=='string'||l.kg.length>9||l.reps.length>5)fail();
    if(l.done&&((l.kg!==''&&!/^\d{1,4}(\.\d{1,3})?$/.test(l.kg))||!/^[1-9]\d{0,4}$/.test(l.reps)))fail();
    return {kg:l.kg,reps:l.reps,done:l.done};
   });
  });
  if(completed){
   if(!time(a.ended)||!r.exercises.some(ex=>ex.logs.some(l=>l.done)))fail();
   r.ended=a.ended;
  }else{
   r.focus=Number.isInteger(a.focus)&&r.exercises[a.focus]?a.focus:0;
   if(Array.isArray(a.restSecs))r.restSecs=a.restSecs.slice(0,r.exercises.length).map(n=>Number.isInteger(n)&&n>=15&&n<=600?n:null);
   const t=a.timer;
   if(t&&time(t.deadline)&&Number.isFinite(t.base)&&t.base>=1000&&t.base<=600000&&(!t.paused||Number.isFinite(t.remainingMs))){
    r.timer={deadline:t.deadline,base:t.base,paused:!!t.paused,remainingMs:t.paused?t.remainingMs:undefined,exercise:Number.isInteger(t.exercise)?t.exercise:null,series:Number.isInteger(t.series)?t.series:null};
   }
  }
  return r;
 }
 const selected=Number.isInteger(s.selected)&&s.selected>=0&&s.selected<(sessions.length||4)?s.selected:0;
 return {v:1,goal:s.goal,history:s.history.map(h=>record(h,true)).sort((a,b)=>b.ended-a.ended),
   active:s.active===null?null:record(s.active,false),sessions,selected,meals,
   checked:[...new Set(s.checked.filter(i=>Number.isInteger(i)&&i>=0&&i<meals.length))],foodDay:clean(s.foodDay,20)};
}
function read(){
 let raw;
 try{raw=localStorage.getItem(storage)}catch{unavailable();return initial()}
 damaged=null;
 if(raw===null)return initial();
 try{return reconstruct(JSON.parse(raw))}
 catch{damaged=raw;unavailable();return initial()}
}
async function restoreData(file){
 if(!file)return;
 let restored;
 try{
  if(file.size>6*1024*1024)throw Error('Arquivo grande');
  restored=reconstruct(JSON.parse(await file.text()));
 }catch{return toast('Arquivo incompatível. Seu diário permanece como estava.')}
 ask('Restaurar diário?', 'A cópia tem '+restored.history.length+' treino(s) e '+restored.meals.length+' refeição(ões). Ela substituirá todos os registros e sessões atuais deste diário.', 'Restaurar cópia',()=>{
  try{localStorage.setItem(storage,JSON.stringify(restored))}
  catch{return toast('Não foi possível restaurar neste aparelho. Nenhum registro foi substituído.')}
  damaged=null;storageError=false;$('#unsaved').hidden=true;
  Object.assign(state,restored);go('home');toast('Cópia restaurada neste navegador.');
 });
}

const state=LR.state=read();
const save=LR.save=()=>{
 if(damaged!==null){unavailable();return false}
 try{localStorage.setItem(storage,JSON.stringify(state));storageError=false;$('#unsaved').hidden=true;return true}
 catch{unavailable();return false}
};
const sample=sanitizePlan(window.LanderTrainingEngine.plan({idade:30,altura:180,peso:80,dias:4,nivel:'iniciante',equipamentos:'academia',objetivo:'hipertrofia'}).sessions);
const plan=()=>state.sessions.length?state.sessions:sample;
function start(){
 if(!state.active){
 const s=plan()[state.selected]||plan()[0];
 state.active={id:globalThis.crypto?.randomUUID?.()||String(Date.now()),name:s.name,day:s.day,started:Date.now(),focus:0,
    exercises:s.exercises.map(e=>({...e,logs:Array.from({length:e.sets},()=>({kg:'',reps:'',done:false}))}))};
 save();
 }
 go('session');
}
LR.finish=()=>{
 if(!state.active||!state.active.exercises.some(e=>e.logs.some(l=>l.done)))return;
 const a=state.active;
 const completed={id:a.id,day:a.day,started:a.started,ended:Date.now(),name:a.name,exercises:a.exercises.map(e=>({...e,logs:e.logs.map(l=>l.done?l:{kg:'',reps:'',done:false})}))};
 state.history.unshift(completed);
 state.active=null;state.selected=a.day%plan().length;
 if(!save()){
  state.history.shift();state.active=a;state.selected=a.day-1;
  toast('Não foi possível salvar. A sessão ficou aberta. Exporte uma cópia em Ajustes antes de fechar.');return;
 }
 LR.summary(completed.id);
};
LR.summary=id=>{selectedId=id;go('summary')};
function week(){
 const today=new Date();const monday=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(today.getDay()+6)%7);
 const days=Array.from({length:7},(_,i)=>new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+i));
 const done=new Set(state.history.map(s=>dayKey(new Date(s.ended))));
 const n=days.filter(d=>done.has(dayKey(d))).length;
 return `<section class="week panel"><div class="flex"><h2>Meta da semana</h2><button class="text-btn" data-page="stats">${n} de ${state.goal} dias ${icon('edit',15)}</button></div>
 <div class="days">${days.map((d,i)=>`<div class="${dayKey(d)===dayKey(today)?'today':''} ${done.has(dayKey(d))?'trained':''}" aria-label="${fmt(d,{dateStyle:'full'})}${done.has(dayKey(d))?', treino registrado':''}"><span>${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]}</span><strong>${done.has(dayKey(d))?icon('check',17):d.getDate()}</strong></div>`).join('')}</div></section>`;
}
function home(){
 const a=state.active,s=a||plan()[state.selected]||plan()[0];
 const [title,detail]=s.name.split(' · '),n=s.exercises.reduce((n,e)=>n+e.sets,0);
 const done=a?a.exercises.reduce((t,e)=>t+e.logs.filter(l=>l.done).length,0):0;
 const next=state.history.length===0?'diario-de-treino-como-registrar':state.history.length<3?'descanso-entre-series-hipertrofia':'acompanhar-progresso-treino';
 return `<section class="welcome"><p class="eyebrow">${fmt(Date.now(),{weekday:'long',day:'numeric',month:'long'})}</p><h1>Minha performance</h1></section>
 <div class="dashboard"><section class="hero" aria-label="Treino selecionado">
 <div class="hero-top"><div class="chip">${icon('dumbbell',16)} ${a?'Em andamento':state.sessions.length?'Minha ficha':'Ficha de exemplo'}</div>
 ${!a?`<button id="switch" class="swap" aria-label="Trocar dia de treino">${icon('swap',18)} Trocar</button>`:''}</div>
 <div class="hero-copy"><div class="hero-day">Dia ${String(s.day).padStart(2,'0')}${detail?' &nbsp;·&nbsp; '+esc(detail):''}</div>
 <h2>${esc(title)}</h2><p>${a?`${done} de ${n} séries concluídas`:`${s.exercises.length} exercícios &nbsp;·&nbsp; ${n} séries`}</p></div>
 ${a?`<progress max="${n}" value="${done}" aria-label="Progresso do treino"></progress>`:''}
 <button class="btn primary" id="start">${icon('play',19)} ${a?'Continuar treino':'Iniciar meu treino'}</button>
 </section>${week()}
 <section class="panel shortcuts">
 <button class="action-row" id="plan"><span class="badge">${icon('list',22)}</span><span><strong>${a?'Treino em andamento':'Minha ficha'}</strong><small>${a?'Ver exercícios e séries':state.sessions.length?plan().length+' dias · Ver exercícios':'Ver exemplo ou montar minha ficha'}</small></span>${icon('chevron-right',17)}</button>
 <button class="action-row" data-page="movimentos"><span class="badge">${icon('orbit',23)}</span><span><strong>Guia de movimentos</strong><small>87 exercícios com demonstração em 3D</small></span>${icon('chevron-right',17)}</button>
 <button class="action-row" data-page="food"><span class="badge">${icon('food',21)}</span><span><strong>Plano alimentar</strong><small>${state.meals.length?state.meals.length+' refeições no plano':'Organizar minhas refeições'}</small></span>${icon('chevron-right',17)}</button>
 </section></div>
 <section class="read-more"><h2>Leitura para hoje</h2><a class="action-row" href="/conteudos/${next}/"><span class="badge">${icon('book')}</span><span><strong>${state.history.length===0?'Como registrar o treino':state.history.length<3?'Descanso entre séries':'Como medir seu progresso'}</strong><small>Performance Culture</small></span>${icon('chevron-right',17)}</a></section>
 <p class="device-note">${icon('lock',15)} ${storageError?'Sessão temporária, sem gravação.':'Registros salvos neste navegador.'}</p>`;
}


function overlay(title,body){
 modal.innerHTML=`<div class="flex"><h2 id="modal-title">${esc(title)}</h2><button id="close" aria-label="Fechar">${icon('x')}</button></div>${body}`;
 $('#close').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
}
function ask(title,text,yes,fn){
 overlay(title,`<p class="muted">${esc(text)}</p><button class="btn primary" id="confirm">${esc(yes)}</button><button class="btn ghost" id="cancel">Cancelar</button>`);
 $('#confirm').onclick=()=>{modal.close();fn()};$('#cancel').onclick=()=>modal.close();
}
function choose(){
 overlay('Escolher treino',plan().map((s,i)=>`<button class="action-row pick" data-day="${i}" aria-pressed="${i===state.selected}"><span class="badge">${i+1}</span><span><strong>${esc(s.name)}</strong><small>${s.exercises.length} exercícios</small></span>${i===state.selected?icon('check'):''}</button>`).join(''));
 modal.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{state.selected=+b.dataset.day;save();modal.close();render()});
}
function details(){
 const s=state.active||plan()[state.selected]||plan()[0];
 overlay(s.name,`<ol class="exercises">${s.exercises.map(e=>`<li>${esc(e.name)}<small>${e.sets} × ${esc(e.reps)} · Descanso de ${esc(e.rest)}</small>${LR.motionLink?.(e.name)||''}</li>`).join('')}</ol>
 ${state.active?'':`<a href="/treino/" class="btn primary">${state.sessions.length?'Gerar nova ficha':'Montar minha ficha'}</a><p class="muted">${state.sessions.length?'Você está usando uma cópia local da sua ficha.':'A ficha de exemplo mostra como usar o diário. Avalie o treino com seu treinador antes de praticá-lo.'}</p>`}
 ${state.active?'<button class="btn ghost" id="discard">Descartar treino em andamento</button>':''}`);
 if($('#discard'))$('#discard').onclick=()=>ask('Descartar este treino?','Você perderá apenas os registros da sessão em andamento.','Descartar sessão',()=>{state.active=null;save();go('home')});
}
function syncDay(){
 if(state.foodDay!==dayKey()){state.checked=[];state.foodDay=dayKey();save()}
}
function foodView(){
 syncDay();
 return `<div class="food-banner"><p class="eyebrow">Refeições de hoje</p><h1>Plano alimentar</h1><p>${state.meals.length?`${state.checked.length} de ${state.meals.length} concluídas`:'Seu plano e suas anotações em um só lugar.'}</p></div>
 <div class="meals">${state.meals.map((m,i)=>`<article class="panel meal"><div class="flex"><button class="meal-check" data-meal="${i}" aria-pressed="${state.checked.includes(i)}"><span>${icon('check',17)}</span>${esc(m.name)}</button><button class="meal-edit" data-edit="${i}" aria-label="Editar ${esc(m.name)}">${icon('edit',19)}</button></div><ul>${m.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></article>`).join('')}</div>
 <div class="food-actions"><button class="btn ${state.meals.length?'ghost':'primary'}" id="new-meal">${icon('plus')} Adicionar refeição</button>
 <a class="btn ghost" href="/dieta/">Abrir planejador alimentar</a></div>
 <p class="muted">As marcações recomeçam a cada dia. Para trazer uma dieta, abra o planejador e envie o resultado para Minha Performance.</p>`;
}
function editMeal(i){
 const m=state.meals[i];if(!m&&state.meals.length>=30)return toast('Limite de 30 refeições por plano.');
 overlay(m?'Editar refeição':'Nova refeição',`<form id="meal-form"><label>Nome<input required maxlength="120" placeholder="Ex. Café da manhã" value="${esc(m?.name)}"></label><label>Itens, um por linha<textarea required rows="5" maxlength="4000" placeholder="Alimentos e quantidades">${esc(m?.items.join('\n'))}</textarea></label><button type="submit" class="btn primary">Salvar refeição</button>
 ${m?'<button type="button" class="btn ghost" id="remove">Excluir refeição</button>':''}</form>`);
 $('#meal-form').onsubmit=e=>{
  e.preventDefault();const [name,items]=e.currentTarget.elements;
  const next={name:clean(name.value),items:items.value.split('\n').map(t=>t.trim()).filter(Boolean)};
  if(!next.name||!next.items.length||next.items.length>60||next.items.some(t=>t.length>400)){
   items.setCustomValidity('Preencha o nome e 1 a 60 linhas de até 400 caracteres.');items.reportValidity();items.setCustomValidity('');return;
  }
  state.meals[i]=next;save();modal.close();render();
 };
 if(m)$('#remove').onclick=()=>ask('Excluir refeição?',m.name,'Excluir',()=>{
  state.meals.splice(i,1);state.checked=state.checked.filter(j=>j!==i).map(j=>j>i?j-1:j);save();render()
 });
}
function settings(){
 const installed=window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches||navigator.standalone;
 return `<h1>Ajustes</h1><div class="settings-panels">
 <section class="panel"><h2>${installed?'Aplicativo instalado':'Instalar no celular'}</h2>
 ${installed?'':`<p><strong>iPhone</strong> · No Safari, abra Compartilhar e escolha Adicionar à Tela de Início.</p><p><strong>Android</strong> · No menu do Chrome, escolha Instalar aplicativo ou Adicionar à tela inicial.</p><button id="install" class="btn primary" ${deferredInstall?'':'hidden'}>Instalar aplicativo</button>`}
 <p id="offline-ready" class="muted">${navigator.serviceWorker?.controller?'Diário disponível offline.':'O modo offline precisa de uma primeira abertura com internet e de um navegador compatível.'} Para gerar planos e ler artigos, conecte-se à internet.</p></section>
 <section class="panel"><h2>Meus dados</h2>
 <p>Os registros ficam só neste navegador. Quem usa o mesmo perfil do aparelho pode vê-los. Ao limpar os dados do site, trocar de navegador ou usar uma janela privada, você pode perder o histórico.</p>
 <button class="btn ghost" id="export">${icon('download')} Exportar meus dados</button>
 <button class="btn ghost" id="restore">Restaurar cópia</button><input type="file" id="backup" accept=".json,application/json" hidden>
 <button class="btn ghost" id="clear">Apagar dados do diário</button>
 <p class="muted">O arquivo exportado contém dados pessoais. Guarde-o em local privado. A exclusão inclui o histórico de treino, a sessão aberta, a meta, a ficha e as refeições do diário. Não afeta o cadastro nem os dados salvos nos planejadores originais.</p></section>
 <a href="/ferramentas/" class="btn ghost">Todas as ferramentas</a></div>`;
}
function reset(){
 ask('Apagar dados do diário?','Esta ação é permanente. Exporte seus dados antes se quiser guardar uma cópia.','Apagar permanentemente',()=>{
  try{[storage,workout,food].forEach(k=>localStorage.removeItem(k))}catch{return toast('Não foi possível apagar os dados neste navegador.')}
  damaged=null;storageError=false;$('#unsaved').hidden=true;Object.assign(state,initial());go('home');toast('Dados do diário apagados neste navegador.');
 });
}
function exportData(){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([damaged??JSON.stringify(state)],{type:'application/json'}));
 a.download='Minha-Performance-'+dayKey()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const pages=['home','movimentos','session','stats','history','food','settings','summary'];
const go=LR.go=function(next,replace=false){
 LR.closeMotion?.();
 if(modal.open)modal.close();
 if(next==='main'){ $('#main').focus();return }
 if(!pages.includes(next)||(next==='session'&&!state.active))next='home';
 if(next==='summary'&&!state.history.some(h=>h.id===selectedId))next='history';
 screen=next;
 const hash='#'+screen+(screen==='summary'?'/'+encodeURIComponent(selectedId):'');
 if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',hash);
 render();window.scrollTo(0,0);$('#main').focus({preventScroll:true});
};
const render=LR.render=function(){
 document.body.dataset.screen=screen;
 const nav=$('#nav');
 nav.hidden=screen==='session';
 nav.innerHTML=[['home','Hoje'],['history','Histórico'],['stats','Evolução'],['food','Refeições']].map(([key,label])=>
  `<button data-page="${key}" ${(screen==='summary'?'history':screen)===key?'aria-current="page"':''}>${icon(key,22)}${label}</button>`).join('');
 if(screen==='home'){
  view.innerHTML=home();$('#start').onclick=start;$('#plan').onclick=details;
  if($('#switch'))$('#switch').onclick=choose;
 }else if(screen==='summary'){
  const s=state.history.find(h=>h.id===selectedId);if(!s)return go('history',true);
  view.innerHTML=LR.summaryView(s);LR.summaryBind(s);
 }else if(screen==='food'){
  view.innerHTML=foodView();
  $('#new-meal').onclick=()=>editMeal(state.meals.length);
  view.querySelectorAll('[data-meal]').forEach(b=>b.onclick=()=>{
   syncDay();const i=+b.dataset.meal;state.checked=state.checked.includes(i)?state.checked.filter(n=>n!==i):[...state.checked,i];
   save();render();view.querySelector('[data-meal="'+i+'"]').focus({preventScroll:true});
  });
  view.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editMeal(+b.dataset.edit));
 }else if(screen==='settings'){
  view.innerHTML=settings();$('#clear').onclick=reset;$('#export').onclick=exportData;
  $('#restore').onclick=()=>$('#backup').click();
  $('#backup').onchange=e=>{const file=e.target.files[0];e.target.value='';restoreData(file)};
  if($('#install'))$('#install').onclick=async()=>{if(!deferredInstall)return;const event=deferredInstall;deferredInstall=null;$('#install').hidden=true;await event.prompt()};
 }else{
  view.innerHTML=LR[screen+'View']();LR[screen+'Bind']();
 }
};
function loadPage(){
 const [key,id]=location.hash.slice(1).split('/');
 if(key==='movimentos'&&id){go('movimentos',true);LR.openMotion?.(Number(id));return}
 if(key==='summary')selectedId=id;
 if(key==='importar'||key==='alimentacao'){
  const isPlan=key==='importar',k=isPlan?workout:food;
  try{
   const data=JSON.parse(localStorage.getItem(k));if(!data)throw Error('ausente');
   const incoming=isPlan?sanitizePlan(data.sessions):sanitizeMeals(data.meals);
   if(!incoming.length)throw Error('vazio');
   const apply=()=>{
    const previous={...state};
    if(isPlan){state.sessions=incoming;state.selected=Number.isInteger(data.selectedDay)&&incoming[data.selectedDay]?data.selectedDay:0;state.active=null}
    else{state.meals=incoming;state.checked=[];state.foodDay=dayKey()}
    if(!save()){Object.assign(state,previous);toast('Espaço insuficiente. O plano anterior foi preservado.');return}localStorage.removeItem(k);
    if(isPlan)start();else go('food',true);
   };
   go(isPlan?'home':'food',true);
   if(isPlan?state.active:state.meals.length){
     ask(isPlan?'Trocar o treino em andamento?':'Substituir as refeições?',isPlan?'A sessão atual ainda não foi concluída. Substituir descarta as séries em andamento e abre a nova ficha.':'O novo plano vai substituir as refeições e as marcações de hoje.','Substituir',apply);
     modal.addEventListener('close',()=>{if(!storageError)try{localStorage.removeItem(k)}catch{}},{once:true});
   }else apply();
   return;
  }catch{toast('Não foi possível carregar o plano. Abra o planejador e tente novamente.')}
 }
 go(key|| (state.active?'session':'home'),true);
}
$('.settings').innerHTML=icon('settings',22);
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-page]');
 if(el)go(el.dataset.page);
 const link=ev.target.closest('a[href^="/"]');
 if(link&&!navigator.onLine){ev.preventDefault();toast('Este conteúdo precisa de internet. O diário continua disponível.')}
});
window.addEventListener('popstate',loadPage);
window.addEventListener('pageshow',event=>{
 if(event.persisted&&!storageError){Object.assign(state,read());loadPage()}
});
window.addEventListener('storage',ev=>{
 if(ev.key===storage||ev.key===null){Object.assign(state,read());go(screen,true)}
});
window.addEventListener('beforeinstallprompt',ev=>{
 ev.preventDefault();deferredInstall=ev;if($('#install'))$('#install').hidden=false;
});
const net=()=>$('#net').hidden=navigator.onLine;
window.addEventListener('online',net);window.addEventListener('offline',net);net();
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
  if(reg.waiting)toast('Atualização disponível. Feche as abas do diário para aplicá-la.');
  reg.addEventListener('updatefound',()=>{const sw=reg.installing;if(sw)sw.onstatechange=()=>{if(sw.state==='installed'&&navigator.serviceWorker.controller)toast('Nova versão pronta. Feche as abas do diário para atualizar.')}});
 }).catch(()=>toast('Este navegador não ativou o modo offline.'));
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(screen==='settings')render()});
}
loadPage();
setInterval(()=>{if(screen==='session'&&state.active)LR.sessionTick();if(screen==='food'&&state.foodDay!==dayKey()&&!modal.open)render()},500);
})();
