import { validCheckin, screenSafety } from './safety.js';
import { CONFIG } from './config.js';
import { calculateTargets, adaptCalories } from './nutritionengine.js';
import { generatePlan, planTotals } from './mealgenerator.js';
import { FOOD_MAP, nutrients, excludedFoodIds, CATALOG_INFO, sourceLabel, validateFoodCatalog } from './foods.js';
import { getSwapCandidates, swapFood } from './substitutionengine.js';
import { track, getUtm } from './analytics-v20.js';
import { save, load, clearAll } from './storage.js';

const profileFields=['goal','age','sex','height','weight','bodyFat','restrictions','steps','trainingsPerWeek','modality','trainingDuration','intensity','job','mealsPerDay','trainingTime','dietType','budget','cookTime','hunger','pregnant','renal','hepatic','diabetes','eatingDisorder','therapeuticDiet','severeAllergy'];
const rawProfile=load('profile',{}),safeProfile={};
if(rawProfile&&typeof rawProfile==='object'&&!Array.isArray(rawProfile))for(const key of profileFields){if(['string','number','boolean'].includes(typeof rawProfile[key]))safeProfile[key]=rawProfile[key];}
safeProfile.dislikes=Array.isArray(rawProfile?.dislikes)?rawProfile.dislikes.filter(id=>Object.hasOwn(FOOD_MAP,id)):[];
const rawCheckins=load('checkins',[]);
const state={step:0,profile:safeProfile,targets:null,plan:null,lead:load('lead'),checkins:Array.isArray(rawCheckins)?rawCheckins.filter(validCheckin).map(normalizeCheckin).slice(-104):[]};
const accessValid=lead=>lead?.access===true&&Number.isFinite(Date.parse(lead.created_at))&&Date.now()-Date.parse(lead.created_at)>=0&&Date.now()-Date.parse(lead.created_at)<31536000000;
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function normalizeCheckin(c){return Object.fromEntries(['date','weight','adherence','hunger','performance','steps','trainings'].map(k=>[k,k==='date'?new Date(c.date).toISOString():+c[k]]))}
function profileSignature(p){return JSON.stringify(profileFields.map(k=>[k,p[k]??null]).concat([['dislikes',[...(p.dislikes||[])].sort()]]))}
function restorePlan(){
  if(!accessValid(state.lead))return false;
  const target=calculateTargets(state.profile);if(target.errors?.length||target.blocked)return false;
  const excluded = excludedFoodIds(state.profile);
  const p=load('plan');
  if(!p||p.profileSignature!==profileSignature(state.profile)||!Array.isArray(p.meals)||p.meals.length!==+state.profile.mealsPerDay||p.meals.some(m=>!m||typeof m.id!=='string'||!/^[a-z0-9_-]{1,40}$/i.test(m.id)||!['breakfast','snack','pre','post','lunch','dinner','ceia'].includes(m.slot)||typeof m.title!=='string'||typeof m.template!=='string'||!Array.isArray(m.items)||!m.items.length||m.items.some(i=>!i||!Object.hasOwn(FOOD_MAP,i.id)||excluded.has(i.id)||typeof i.grams!=='number'||!Number.isFinite(i.grams)||i.grams<=0||i.grams>2000)))return false;
  state.plan={...p,meals:p.meals.map(m=>({...m,totals:m.items.reduce((a,i)=>{const n=nutrients(i.id,i.grams);for(const key of Object.keys(a))a[key]+=n[key];return a},{kcal:0,p:0,c:0,f:0,fiber:0})}))};
  state.plan.totals=planTotals(state.plan.meals);state.targets=target;return true;
}

const steps=['Seu perfil','Segurança','Sua rotina','Alimentação','Revisão'];
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const wizard=$('[data-view="wizard"]'), stages=$$('[data-step]');
const draftKey=CONFIG.LOCAL_STORAGE_PREFIX+'editing_v1';
const controls=[...wizard.querySelectorAll('input,select,textarea')];
const fields=key=>controls.filter(el=>el.name===key);
const choice=key=>fields(key).find(el=>el.checked)?.nextElementSibling?.textContent||'';
const option=key=>fields(key)[0]?.selectedOptions[0]?.textContent||'';
let sample=false, revising=false;
function storageWarning(){
  const warning=$('#dietStorage');
  warning.textContent='Este navegador não conseguiu salvar todas as mudanças. Mantenha a aba aberta e imprima o plano antes de sair.';
  warning.hidden=false;
}
function remember(key,value){if(!save(key,value))storageWarning()}
function navigateTo(el){
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'start',behavior:'instant'});
}
function setView(id,focus=true){
  $$('[data-view]').forEach(v=>v.hidden=v.dataset.view!==id);
  const view=$('[data-view="'+id+'"]');
  if(focus){
    const heading=view.querySelector('h1,h2,h3');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    view.scrollIntoView({block:'start',behavior:'instant'});
  }
}
function saveDraft(){
  if(sample)return;
  try{
    const values=controls.map(el=>['checkbox','radio'].includes(el.type)?el.checked:el.value);
    sessionStorage.setItem(draftKey,JSON.stringify({step:state.step,values}));
  }catch{storageWarning()}
}
function forgetDraft(){try{sessionStorage.removeItem(draftKey)}catch{}}
function resume(){
  try{
    const draft=JSON.parse(sessionStorage.getItem(draftKey));
    if(!draft||!Number.isInteger(draft.step)||!stages[draft.step]||!Array.isArray(draft.values)||draft.values.length!==controls.length)return false;
    controls.forEach((el,i)=>{
      const v=draft.values[i];
      if(['checkbox','radio'].includes(el.type))el.checked=v===true;
      else if(typeof v==='string'&&(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===v)))el.value=v.slice(0,500);
    });
    state.step=draft.step;
    syncProfile();
    setView('wizard',false);
    renderStep();
    return true;
  }catch{return false}
}
function updateTraining(){
  const inactive=$('#field-trainingsPerWeek').value==='0';
  $('#trainingFields').hidden=inactive;
  $('#field-trainingDuration').disabled=inactive;
  $('#field-trainingDuration').min=inactive?'0':'1';
}
function validateStep(index){
  const step=stages[index];
  for(const el of step.querySelectorAll('input,select,textarea')){
    if(el.checkValidity())continue;
    const field=el.labels?.[0]?.textContent||'valor';
    const msg=el.type==='radio'?'Escolha o seu objetivo.':el.tagName==='SELECT'?'Escolha o sexo usado na equação.':
      field+' · Informe um número de '+el.min+' a '+el.max+(el.step==='0.1'?' com até uma casa decimal.':' sem casas decimais.');
    if(el.closest('details'))el.closest('details').open=true;
    el.setAttribute('aria-invalid','true');
    el.setAttribute('aria-describedby','formError');
    (el.closest('.option-grid')||el.closest('.field')).after($('#formError'));
    showError(msg);
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'center',behavior:'instant'});
    return false;
  }
  return true;
}
function review(){
  const p=state.profile;
  const unfiltered=p.restrictions.split(/[,;\n]/).map(x=>x.trim()).filter(x=>x&&!excludedFoodIds({restrictions:x}).size);
  const ignored=$('#field-dislikes').value.split(',').map(x=>x.trim()).filter(x=>x&&!nameToFoodId(x));
  const restrictions=[...excludedFoodIds(p)].map(id=>FOOD_MAP[id]?.name.split(',')[0]).filter(Boolean);
  const groups=[
    ['Perfil',[choice('goal'),p.age+' anos',option('sex'),p.height+' cm',p.weight+' kg',p.bodyFat?p.bodyFat+'% de gordura':''].filter(Boolean)],
    ['Segurança',['Nenhuma condição marcada']],
    ['Rotina',[p.trainingsPerWeek+' treinos por semana',p.mealsPerDay+' refeições por dia',option('steps')+' passos por dia',...(Number(p.trainingsPerWeek)?[p.trainingDuration+' min',option('modality'),option('trainingTime')]:[])]],
    ['Alimentação',[choice('dietType'),'Orçamento '+option('budget').toLowerCase(),...(restrictions.length?['Exclusões identificadas — '+restrictions.join(', ')]:[])]]
  ];
  $('#reviewSummary').innerHTML=groups.map(([k,v],i)=>`<div><dt><button type="button" data-edit="${i}" aria-label="Editar ${k}"><span>${k}</span>Editar</button></dt><dd>${escapeHTML(v.join(' · '))}</dd></div>`).join('');
  $$('[data-edit]').forEach(btn=>btn.onclick=()=>{clearError();state.step=+btn.dataset.edit; revising=true;renderStep()});
  const attention=unfiltered.concat(ignored);
  $('#dietReviewNote').className=attention.length?'diet-notice':'field-help';
  $('#dietReviewNote').textContent=attention.length?'O filtro não reconheceu '+attention.join(', ')+'. Revise a alimentação. Se a restrição for necessária para sua saúde, não utilize o plano automático.':sample?'Este exemplo mostra apenas a prévia. Seus dados pessoais não serão substituídos.':'Confira as exclusões. Se faltar algum item importante para sua saúde, procure orientação profissional antes de usar o plano.';
}

function syncProfile(){
  const p=state.profile;
  const scalar=['age','sex','height','weight','bodyFat','restrictions','steps','trainingsPerWeek','modality','trainingDuration','intensity','job','mealsPerDay','trainingTime','dietType','budget','cookTime','hunger','goal'];
  scalar.forEach(n=>{const el=$(`[name="${n}"]`); if(el){ if(el.type==='radio'){const x=$(`[name="${n}"]:checked`); if(x)p[n]=x.value}else p[n]=el.value; }});
  ['pregnant','renal','hepatic','diabetes','eatingDisorder','therapeuticDiet','severeAllergy'].forEach(n=>{const el=$(`[name="${n}"]`); if(el)p[n]=el.checked});
  p.dislikes=($('[name="dislikes"]')?.value||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean).map(nameToFoodId).filter(Boolean);
  if(p.trainingsPerWeek==="0")p.trainingDuration="0";
}
function nameToFoodId(text) {
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const key = normalize(text);
  return Object.values(FOOD_MAP).find(f => f.id === key || normalize(f.name).includes(key))?.id;
}


function renderStep(){
  $('#sampleNote').hidden=!sample;
  const title=(state.step+1)+' de '+steps.length+' · '+steps[state.step];
  $('#stepLabel').textContent=title;
  $('#progressFill').style.width=((state.step+1)/steps.length)*100+'%';
  stages.forEach((el,i)=>el.hidden=i!==state.step);
  $('.progress').setAttribute('aria-valuenow',String(state.step+1));
  $('.progress').setAttribute('aria-valuetext',title);
  updateTraining();
  if($('#field-bodyFat').value)$('#bodyData').open=true;
  if(state.step===steps.length-1){revising=false;review()}
  $('#prevBtn').hidden=state.step===0;
  $('#nextBtn').textContent=state.step===steps.length-1?(sample?'Ver exemplo':'Calcular meu plano'):
    revising?'Voltar à revisão':state.step===1&&!stages[1].querySelector(':checked')?'Nenhum caso se aplica':'Continuar';
  const heading=stages[state.step].querySelector('h2');
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
  wizard.scrollIntoView({block:'start',behavior:'instant'});
  saveDraft();
}

function hydrate(){
  const p=state.profile;
  Object.entries(p).filter(([k])=>profileFields.includes(k)).forEach(([k,v])=>{
    if(Array.isArray(v))return;
    const radios=$$(`[name="${k}"]`); if(radios.some(e=>e.type==='radio')) radios.forEach(e=>e.checked=e.value===String(v));
    else {const el=$(`[data-view="wizard"] [name="${k}"]`); if(el){ if(el.type==='checkbox')el.checked=v===true; else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===String(v)))el.value=v??''; }}
  });
  $('[name="dislikes"]').value=(p.dislikes||[]).map(id=>FOOD_MAP[id]?.name.split(',')[0]).filter(Boolean).join(', ');
}

function demo(){
  state.profile={goal:'gain',age:'34',sex:'male',height:'186',weight:'85',bodyFat:'',steps:'7-10k',trainingsPerWeek:'5',modality:'weights',trainingDuration:'60',intensity:'moderate',job:'seated',mealsPerDay:'5',trainingTime:'morning',dietType:'omnivore',budget:'normal',cookTime:'medium',hunger:'medium',dislikes:[],restrictions:'',pregnant:false,renal:false,hepatic:false,diabetes:false,eatingDisorder:false,therapeuticDiet:false,severeAllergy:false};
  hydrate(); state.step=0; renderStep();
}

async function finishQuiz(){
  for(let i=0;i<steps.length;i++){
    if([...stages[i].querySelectorAll('input,select,textarea')].some(el=>!el.checkValidity())){
      state.step=i;renderStep();validateStep(i);return;
    }
  }
  syncProfile();
  const r=calculateTargets(state.profile);
  if(r.errors?.length){showError(r.errors.join(' ')); return;}
  if(r.blocked){renderReferral(r.safety); return;}
  state.targets=r;
  try {
    // Keep user swaps when reviewing the same answers.
    if(sample||state.plan?.profileSignature!==profileSignature(state.profile))state.plan=generatePlan(state.profile,r);
  }
  catch { showError('Não encontramos uma combinação dentro dos limites do planejador. Revise a quantidade de refeições e o orçamento. Mantenha todas as restrições necessárias.'); return; }
  state.plan.profileSignature=profileSignature(state.profile);
  if(!sample){
    remember('profile',state.profile);remember('targets',r);remember('plan',state.plan);
    if(accessValid(state.lead))forgetDraft();
  }
  $('#gateLabel').textContent=sample?'Exemplo fictício · prévia':'Prévia do plano';
  $('#dietAccess').hidden=sample;
  $('#sampleExit').hidden=!sample;
  track('diet_generated',{objective:state.profile.goal,meals_per_day:state.profile.mealsPerDay,diet_type:state.profile.dietType,budget_tier:state.profile.budget,...getUtm()});
  $('#previewCalories').textContent=`≈ ${Math.round(r.calories/100)*100} kcal/dia`;
  $('#previewMacros').textContent=`Estimativa diária: proteína ${Math.round(r.protein)} g · carboidratos ${Math.round(r.carbs)} g · gorduras ${Math.round(r.fat)} g`;
  const firstMeal=state.plan.meals[0];$('#nutrition-preview-name').textContent=`${firstMeal.title} · ${state.plan.meals.length} refeições no plano`;
  const previewList=$('#nutrition-preview-foods');previewList.replaceChildren();
  firstMeal.items.forEach(item=>{const li=document.createElement('li');const food=FOOD_MAP[item.id];li.textContent=`${food.name} · ${food.state} · ${Math.round(item.grams)} g${food.requiresLabelConfirmation?' · confirme o rótulo':''}`;previewList.appendChild(li)});
  if(!sample&&accessValid(state.lead))renderResults();else setView('gate');
}

function showError(msg){$('#formError').textContent=msg; $('#formError').hidden=false;}
function clearError(){
  $('#formError').hidden=true;
  wizard.querySelector('.panel').append($('#formError'));
  wizard.querySelectorAll('[aria-invalid]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')});
}
function renderReferral(s){
  forgetDraft();
  $('#referralReasons').innerHTML=(s.reasons||[]).map(x=>`<li>${escapeHTML(x.replace('do MVP','da ferramenta'))}</li>`).join(''); setView('referral');
}

function fmt(n){return Math.round(n)}
function renderResults(enter=true){
  if(!state.plan||!state.targets)return;
  const catalogAudit=validateFoodCatalog();
  const catalogEl=$('#catalogStatus');
  if(catalogEl) catalogEl.textContent=`Catálogo ${CATALOG_INFO.version} · ${CATALOG_INFO.foods} alimentos · ${CATALOG_INFO.directVerified} validados diretamente na TBCA · ${catalogAudit.ok?'integridade OK':'revisão necessária'}`;
  $('#calorieValue').textContent=state.targets.calories;
  $('#tdeeValue').textContent=state.targets.tdee;
  $('#methodValue').textContent=state.targets.method;
  $('#bmiValue').textContent=state.targets.bmi;
  $('#macroGrid').innerHTML=[['Proteína',state.targets.protein,'g'],['Carboidrato',state.targets.carbs,'g'],['Gordura',state.targets.fat,'g'],['Fibra',state.targets.fiber,'g']].map(([l,v,u])=>`<div class="metric"><span>${l}</span><strong>${v}${u}</strong></div>`).join('');
  $('#actualTotals').textContent=`Soma das refeições · ${fmt(state.plan.totals.kcal)} kcal · ${fmt(state.plan.totals.p)} g de proteínas · ${fmt(state.plan.totals.c)} g de carboidratos · ${fmt(state.plan.totals.f)} g de gorduras`;
  $('#mealList').innerHTML=state.plan.meals.map(m=>`<article class="meal-card"><div class="meal-head"><div><span class="eyebrow">Refeição ${state.plan.meals.indexOf(m)+1}</span><h3>${escapeHTML(m.title)}</h3></div><div class="meal-kcal">${fmt(m.totals.kcal)} kcal</div></div>${m.items.map((it,idx)=>{const f=FOOD_MAP[it.id];return `<div class="food-row"><div><strong>${f.name}</strong><small><b>${fmt(it.grams)} g</b> · ${f.state} · ${sourceLabel(f)}${f.requiresLabelConfirmation?' · confirmar rótulo':''}</small></div><div class="food-macros">Proteínas ${fmt(f.p*it.grams/100)} g<br>Carboidratos ${fmt(f.c*it.grams/100)} g<br>Gorduras ${fmt(f.f*it.grams/100)} g</div><button class="swap-btn" data-meal="${m.id}" data-index="${idx}" aria-label="Trocar ${escapeHTML(f.name)}">Trocar</button></div>`}).join('')}</article>`).join('');
  $$('.swap-btn').forEach(b=>b.onclick=()=>openSwap(b.dataset.meal,+b.dataset.index));
  renderShopping(); renderCheckins();
  if(enter){setView('results');window.dispatchEvent(new Event('lander:utility-result'))}
}
function openSwap(mealId,index){
  const meal=state.plan.meals.find(m=>m.id===mealId), item=meal?.items[index];if(!item)return;
  const cands=getSwapCandidates(item,meal,state.profile).filter(c=>{
    try{swapFood(state.plan,mealId,index,c.food.id,state.profile);return true}catch{return false}
  });
  $('#swapTitle').textContent=`Trocar ${FOOD_MAP[item.id].name}`;
  $('#swapOptions').innerHTML=cands.length?cands.map(c=>`<button class="swap-option" data-id="${c.food.id}"><span><strong>${c.food.name}</strong><small>${c.grams} g · ${c.food.state}</small></span><span>Selecionar</span></button>`).join(''):'<p>Não há outra opção compatível com esta refeição, suas preferências e seu orçamento.</p>';
  $('#swapDialog').showModal();$('#closeSwap').focus();
  $$('#swapOptions .swap-option').forEach(b=>b.onclick=()=>{try{state.plan=swapFood(state.plan,mealId,index,b.dataset.id,state.profile);remember('plan',state.plan);$('#swapDialog').close();renderResults(false);const button=$(`.swap-btn[data-meal="${mealId}"][data-index="${index}"]`);button?.focus();button?.scrollIntoView({block:'center'});}catch{let error=$('#swapError');if(!error){error=document.createElement('p');error.id='swapError';error.className='error';error.setAttribute('role','alert');$('#swapOptions').append(error)}error.textContent='Esta troca não é compatível. Escolha outro alimento.'}});
}

function countShopping(){
  const boxes=$$('#shopping input');
  const done=boxes.filter(el=>el.checked);
  $('#dietDone').textContent=done.length+' de '+boxes.length+' itens marcados';
  $('#dietClear').disabled=!done.length;
  return done.map(el=>el.value);
}
function storeShopping(){remember('shopping-v1',{days:$('#dietDays').value,done:countShopping()})}
function renderShopping(){
  const saved=load('shopping-v1',{}),checked=Array.isArray(saved?.done)?saved.done:[];
  const days=Number($('#dietDays').value);
  const categories={Proteínas:[],Carboidratos:[],Frutas:[],Vegetais:[],Laticínios:[],Outros:[]};
  const sums={};
  state.plan.meals.forEach(m=>m.items.forEach(it=>sums[it.id]=(sums[it.id]||0)+it.grams*days));
  Object.entries(sums).forEach(([id,g])=>{
    const f=FOOD_MAP[id];
    const cat=({protein:'Proteínas',legume:'Proteínas',carb:'Carboidratos',fruit:'Frutas',veg:'Vegetais',dairy:'Laticínios'})[f.role]||'Outros';
    const key=id+'-'+days+'-'+g;
    categories[cat].push(`<label><input type="checkbox" value="${key}" ${checked.includes(key)?'checked':''}><span>${escapeHTML(f.name)} <small>· ${escapeHTML(f.state)}</small></span><b>${roundShopping(g)}</b></label>`);
  });
  $('#shopping').innerHTML=Object.entries(categories).filter(([,v])=>v.length).map(([k,v])=>`<div class="shop-group"><h3>${k}</h3>${v.join('')}</div>`).join('');
  countShopping();
}

function roundShopping(g){
  const grams=Math.ceil(g/50)*50;
  if(grams<1000)return `${grams} g`;
  return `${(grams/1000).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2})} kg`;
}
function renderCheckins(){
  const ordered=[...state.checkins].filter(c=>Number.isFinite(+c.weight)).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const last=ordered.slice(-4).reverse();
  $('#checkinHistory').innerHTML=last.length?last.map(c=>`<div class="history-row"><span>${new Date(c.date).toLocaleDateString('pt-BR')}</span><strong>${c.weight} kg</strong><span>${c.adherence}% aderência</span></div>`).join(''):'<p class="muted">Nenhum registro ainda.</p>';
  $('#checkinStat').textContent=ordered.length?`${ordered.length} registro${ordered.length>1?'s':''}`:'Comece seu histórico semanal';
  if(ordered.length<2){ $('#trendChart').innerHTML='<p class="muted">O gráfico aparece após o segundo registro.</p>'; return; }
  const pts=ordered.slice(-8), weights=pts.map(x=>+x.weight), min=Math.min(...weights), max=Math.max(...weights), span=Math.max(1,max-min);
  const coords=pts.map((x,i)=>`${10+i*(300/Math.max(1,pts.length-1))},${85-((+x.weight-min)/span)*65}`).join(' ');
  $('#trendChart').innerHTML=`<svg viewBox="0 0 320 100" role="img" aria-label="Tendência de peso"><line x1="10" y1="85" x2="310" y2="85" class="chart-axis"/><polyline points="${coords}" class="chart-line"/>${coords.split(' ').map(pt=>{const [x,y]=pt.split(',');return `<circle cx="${x}" cy="${y}" r="3.5" class="chart-dot"/>`}).join('')}</svg><div class="chart-labels"><span>${min.toFixed(1).replace('.',',')} kg</span><span>${max.toFixed(1).replace('.',',')} kg</span></div>`;
}

async function postPrimaryLead(payload){
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),12000);
  try{
    const res=await fetch(CONFIG.LEAD_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:ctrl.signal,keepalive:true});
    if(res.status===400) return false;
    if(!res.ok) throw new Error(`lead endpoint ${res.status}`);
    const result=await res.json();
    if(result.ok!==true || typeof result.id!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(result.id)) throw new Error('lead not confirmed');
    return {duplicate:result.duplicate===true};
  }finally{ clearTimeout(timer); }
}
async function submitLead(e){
  e.preventDefault();
  const form=e.currentTarget, fd=new FormData(form);
  const name=String(fd.get('name')||'').trim();
  const whatsapp=String(fd.get('whatsapp')||'').trim();
  const email=String(fd.get('email')||'').trim().toLowerCase();
  const consentAccess=fd.has('consent_access');
  const consentMarketing=fd.has('consent_marketing');
  const company=String(fd.get('company')||'').trim();
  const error=$('#gateError'), submit=form.querySelector('button[type="submit"]');
  if(submit.disabled)return;
  error.hidden=true;
  submit.before(error);
  error.textContent='';
  form.querySelectorAll('[aria-invalid]').forEach(el=>{
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
  const gateError=(message,fieldName)=>{
    const el=form.elements[fieldName];
    if(el)(el.closest('.field')||el.closest('.checkbox')).after(error);
    else submit.before(error);
    error.textContent=message;error.hidden=false;
    if(el){el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby','gateError');el.focus()}
  };
  if(name.length<2||name.length>100){gateError('Informe seu nome (2 a 100 caracteres).','name');return;}
  if(!/^(?:55)?[1-9][0-9](?:[2-9][0-9]{7}|9[0-9]{8})$/.test(whatsapp.replace(/\D/g,''))){gateError('Digite o DDD e o número do WhatsApp. Exemplo (21) 99999-9999.','whatsapp');return;}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>160){gateError('Confira se o e-mail inclui @ e domínio, como voce@exemplo.com.','email');return;}
  if(!consentAccess){gateError('Confirme a Política de Privacidade para liberar seu plano.','consent_access');return;}
  // Honeypot: bots não recebem fluxo de lead; o usuário real segue normalmente.
  if(company){error.textContent='Não foi possível validar o formulário.';error.hidden=false;return;}

  const utm=getUtm();
  const payload={
    name,whatsapp,email,
    consent_access:consentAccess,
    consent_marketing:consentMarketing,
    source_page:location.pathname,
    created_at:new Date().toISOString(),
    ...utm
  };

  const back = $('#gateBackBtn');
  const contactInputs = Array.from(form.querySelectorAll('input:not([type=hidden]):enabled'));
  contactInputs.forEach(input => { input.disabled = true; });
  form.setAttribute('aria-busy','true');
  back.disabled = submit.disabled = true;
  submit.textContent='Confirmando cadastro…';
  try {
    const confirmed = await postPrimaryLead(payload);
    if (!confirmed) {
      gateError('Revise os dados de contato antes de tentar novamente. Seus dados continuam preenchidos.');
      return;
    }
    state.lead={access:true,contact_consent:consentMarketing,created_at:payload.created_at};
    remember('lead',state.lead);forgetDraft();
    // A confirmed registration remains valid if optional measurement fails.
    if(!confirmed.duplicate){
      try { window.LanderAccess?.confirmed('nutrition', true); } catch {}
    }
    renderResults();
  } catch {
    error.textContent='Não foi possível confirmar o cadastro. Seus dados continuam preenchidos. Verifique a conexão e tente novamente.';
    error.hidden=false;
  } finally {
    contactInputs.forEach(input => { input.disabled = false; });
    form.removeAttribute('aria-busy');
    back.disabled = submit.disabled = false;
    submit.textContent='Liberar meu plano';
  }
}

function submitCheckin(e){
  e.preventDefault(); const fd=new FormData(e.currentTarget); const c=Object.fromEntries(fd.entries()); c.date=new Date().toISOString();
  if(!e.currentTarget.reportValidity()||!validCheckin(c)){$('#checkinError').textContent='Confira as faixas indicadas em cada campo antes de salvar.';$('#checkinError').hidden=false;return;}$('#checkinError').hidden=true;state.checkins.push(normalizeCheckin(c));state.checkins=state.checkins.slice(-104); remember('checkins',state.checkins);
  const adj=adaptCalories({currentCalories:state.targets.calories,bmr:state.targets.bmr,goal:state.profile.goal,checkins:state.checkins});
  $('#adjustment').innerHTML=`<strong>${adj.change===0?'Sem mudança':`${adj.change>0?'+':''}${adj.change} kcal`}</strong><p>${adj.reason}</p>`;
  track('diet_checkin_submitted',{objective:state.profile.goal}); renderCheckins(); e.currentTarget.reset();
}
function setup(){
  $('#performance-food')?.addEventListener('click',()=>{
    if(!state.plan||$('[data-view="results"]').hidden)return;
    const message=$('#performance-food-status');
    if(!accessValid(state.lead)){message.textContent='Atualize a página e confirme seu acesso ao plano.';return;}
    try{
      // Include preparation state and the edited portions, without health or contact data.
      const meals=state.plan.meals.map(m=>({
        name:m.title,
        items:m.items.map(item=>{
          const food=FOOD_MAP[item.id];
          return `${food.name} · ${food.state} · ${fmt(item.grams)} g${food.requiresLabelConfirmation?' · confirmar rótulo':''}`;
        })
      }));
      localStorage.setItem('lr.import.food.v1',JSON.stringify({meals}));
    }catch{
      message.textContent='O navegador não conseguiu salvar as refeições. Confira o armazenamento ou use a opção de imprimir.';
      return;
    }
    message.textContent='';
    location.assign('/meu-treino/#alimentacao');
  });

  function start(profileIsSample){
    window.dispatchEvent(new Event('lander:utility-started'));
    clearError();sample=profileIsSample;revising=false;
    setView('wizard',false);
    if(sample){demo();return}
    track('diet_started',{...getUtm()});
    state.step=0;renderStep();
  }
  $('#startBtn').onclick=()=>start(false);
  $('#demoBtn').onclick=()=>start(true);
  $('#exitDiet').onclick=()=>{forgetDraft();location.reload()};
  $('#sampleExit').onclick=()=>{
    controls.forEach(el=>{
      if(['radio','checkbox'].includes(el.type))el.checked=el.defaultChecked;
      else if(el.tagName==='SELECT')el.selectedIndex=Math.max(0,[...el.options].findIndex(o=>o.defaultSelected));
      else el.value=el.defaultValue;
    });
    state.profile=safeProfile;state.plan=null;state.targets=null;
    hydrate();start(false);
  };
  wizard.addEventListener('input',e=>{
    clearError();
    if(e.target.name==='trainingsPerWeek')updateTraining();
    if(state.step===1&&!revising)$('#nextBtn').textContent=stages[1].querySelector(':checked')?'Continuar':'Nenhum caso se aplica';
    saveDraft();
  });
  $('#prevBtn').onclick=()=>{clearError();syncProfile();revising=false;state.step=Math.max(0,state.step-1);renderStep()};
  $('#nextBtn').onclick=()=>{
    clearError();
    if(!validateStep(state.step))return;
    syncProfile();
    if(state.step===1||revising){
      const safety=screenSafety(state.profile);
      if(safety.blocked){renderReferral(safety);return}
    }
    track('diet_step_completed',{step:state.step+1,objective:state.profile.goal||''});
    if(state.step===steps.length-1)finishQuiz();
    else{state.step=revising?steps.length-1:state.step+1;renderStep()}
  };
  $('#gateBackBtn').onclick=()=>{state.step=steps.length-1;setView('wizard',false);renderStep()};
  $('#editProfileBtn').onclick=()=>{sample=false;state.step=steps.length-1;setView('wizard',false);renderStep()};
  const currentDays=load('shopping-v1')?.days;
  if(typeof currentDays==='string'&&/^[1-7]$/.test(currentDays))$('#dietDays').value=currentDays;
  $('#dietDays').onchange=()=>{renderShopping();storeShopping()};
  $('#shopping').onchange=storeShopping;
  $('#dietClear').onclick=()=>{$$('#shopping input').forEach(el=>el.checked=false);storeShopping()};
  $('#goMeals').onclick=()=>navigateTo($('#dietMeals'));
  $('#goTrend').onclick=()=>navigateTo($('#dietTrend'));
  $('#dietReturn').onclick=()=>navigateTo($('.result-heading h2'));

  $('#leadForm').onsubmit=submitLead; $('#checkinForm').onsubmit=submitCheckin;
  $('#shoppingBtn').onclick=()=>{track('diet_shopping_list_viewed',{objective:state.profile.goal});navigateTo($('#shoppingPanel'))};
  $('#downloadBtn').onclick=()=>{track('diet_downloaded',{objective:state.profile.goal});window.print()};
  $('#eraseBtn').onclick=()=>{if(confirm('Apagar os dados deste planejador? A cópia enviada para Minha Performance deve ser apagada lá.')){forgetDraft();clearAll();try{localStorage.removeItem('lr.import.food.v1')}catch{}location.href='/dieta/'}};
  $('#closeSwap').onclick=()=>$('#swapDialog').close();
  $('#backHome').onclick=()=>setView('landing');
  $('#referralHome').onclick=()=>{if(sample)location.reload();else setView('landing')};
  hydrate();
  try{if(resume())return;if(restorePlan()){renderResults();}else setView('landing',false)}catch{state.plan=null;state.targets=null;setView('landing',false)}
}
setup();
