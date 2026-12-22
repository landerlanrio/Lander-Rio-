/* LANDER RIO — Planejador de treino v21: contato com opt-in separado; treino calculado localmente. */
(function(){'use strict';
const E=window.LanderTrainingEngine;if(!E)return;
const $=s=>document.querySelector(s);const $$=s=>Array.from(document.querySelectorAll(s));
const form=$('#training-form'),steps=$$('.tb-step'),result=$('#result'),next=$('#next-btn'),back=$('#back-btn'),submit=$('#submit-btn'),feedback=$('#form-feedback');
let current=0,lastPlan=null,selectedDay=0;
const gate=$('#lead-gate'),leadForm=$('#training-lead-form'),gateMsg=$('#lead-feedback'),UNLOCK='lander-training-access-v19';
const hasAccess=()=>{try{const v=JSON.parse(localStorage.getItem(UNLOCK)||'null');return v?.v===19&&Number.isFinite(v?.since)&&v.since<=Date.now()&&v.since>0&&Date.now()-v.since<31536000000;}catch{return false}};
const STORAGE='lander-training-blueprint-v18';
const LEGACY='lander-training-blueprint-v17';
const clean=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const progress=$('.tb-progress'),tabSteps=$$('.tb-steps button'),keep=$('#keep-draft'),DRAFT='lr.training.temporary.v1';
const announce=(message,isError=false)=>{feedback.textContent=message;if(isError)feedback.setAttribute('tabindex','-1')};
const qty=(n,singular,plural)=>n+' '+(n===1?singular:plural);
const title=t=>t.replace(/^Push /,'Empurrar ').replace(/^Pull /,'Puxar ').replace(/^Legs /,'Pernas ');
const splitTitle=r=>r.profile.dias<=2?'Corpo inteiro':r.profile.divisao==='automatico'?({3:'Corpo inteiro',4:'Superiores e inferiores',5:'Superiores, inferiores e divisão por movimentos',6:'Empurrar, puxar e pernas'})[r.profile.dias]:r.profile.divisao==='ppl'?'Empurrar, puxar e pernas':r.splitName;
function focusRegion(el,anchor=el) {
  el.tabIndex=-1;
  el.focus({preventScroll:true});
  anchor.scrollIntoView({block:'start',behavior:'instant'});
}
function mode(show){
  form.hidden=show!==form; result.hidden=show!==result; gate.hidden=show!==gate;
  progress.hidden=form.hidden;
  $('#saved-resume').hidden=form.hidden||!savedAvailable;
}
function go(n,focus=true) {
  current=Math.min(steps.length-1,Math.max(0,n));
  mode(form);
  steps.forEach((step,i)=>{
    step.hidden=i!==current;
    const item=tabSteps[i].parentElement;
    item.classList.toggle('active',i===current);
    item.classList.toggle('complete',i<current);
    if(i===current)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
    tabSteps[i].disabled=i>=current;
  });
  const bar=$('.tb-progress__bar');
  bar.setAttribute('aria-valuenow',current+1);
  bar.setAttribute('aria-valuetext','Etapa '+(current+1)+' de '+steps.length);
  $('#progress-fill').style.width=((current+1)*100/steps.length)+'%';
  back.hidden=current===0;
  next.hidden=current===steps.length-1;
  submit.hidden=!next.hidden;
  submit.textContent=hasAccess()?'Ver ficha completa →':'Ver primeiro treino →';
  announce('');
  updateDivision();
  updateDetails();
  writeDraft();
  if(focus)focusRegion(steps[current].querySelector('h3'),progress);
}
tabSteps.forEach((button,i)=>button.addEventListener('click',()=>{if(i<current)go(i)}));
const profileMessages={idade:'Informe sua idade em anos completos, de 18 a 100.',peso:'Informe o peso de 35 a 300 kg, com até uma casa decimal.',altura:'Informe a altura em centímetros, de 130 a 230. Para 1,75 m, digite 175.'};
function checkStep(n){
  if(n===0){
    for(const el of steps[0].querySelectorAll('[required]')){
      if(!el.checkValidity()){
        $('#profile-error').textContent=profileMessages[el.name];
        el.setAttribute('aria-invalid','true');
        el.focus();return false;
      }
    }
  }
  if(n===1&&form.elements.divisao.value==='abcde'&&Number(form.elements.dias.value)<5){
    announce('A divisão ABCDE exige 5 ou 6 dias. Escolha “Sugerir divisão” para usar os dias que você tem.',true);
    feedback.focus();return false;
  }
  if(n===2&&$$('input[name="enfase"]:checked').length>2){
    announce('Escolha até dois grupos musculares.',true);return false;
  }
  return true;
}
form.addEventListener('input',e=>{
  if(e.target.matches('[aria-invalid]')){
    e.target.removeAttribute('aria-invalid');$('#profile-error').textContent='';
  }
  announce('');
});

function data(){const inputs=new FormData(form);return {idade:inputs.get('idade'),peso:inputs.get('peso'),altura:inputs.get('altura'),objetivo:inputs.get('objetivo'),nivel:inputs.get('nivel'),dias:inputs.get('dias'),equipamentos:inputs.get('equipamentos'),divisao:inputs.get('divisao'),cardio:inputs.get('cardio'),enfase:inputs.getAll('enfase'),limitacao:!!inputs.get('limitacao')};}
form.addEventListener('change',()=>window.dispatchEvent(new Event('lander:utility-started')),{once:true});
next.addEventListener('click',()=>{if(checkStep(current)){window.dispatchEvent(new Event('lander:utility-started'));go(current+1)}});back.addEventListener('click',()=>go(current-1));
function reveal(){
  if(!lastPlan)return;
  mode(result);render(lastPlan);window.dispatchEvent(new Event('lander:utility-result'));
  focusRegion(result.querySelector('h3'),result);
}
function renderPreview(){
  const session=lastPlan.sessions[0];
  $('#training-preview-name').textContent=title(session.name);
  const list=$('#training-preview-exercises'); list.replaceChildren();
  session.exercises.forEach(exercise=>{
    const item=document.createElement('li'),name=document.createElement('strong');
    name.textContent=exercise.name;
    item.append(name,exercise.sets+' séries de '+exercise.reps+(exercise.type==='tempo'?'':' repetições')+' · descanso de '+exercise.rest);
    list.appendChild(item);
  });
}
function askContact(){if(!lastPlan)return;renderPreview();mode(gate);$('#gate-plan-summary').textContent=splitTitle(lastPlan);$('#gate-plan-days').textContent=qty(lastPlan.profile.dias,'dia','dias');gateMsg.hidden=true;gateMsg.textContent='';for(const key of ['utm_source','utm_medium','utm_campaign','utm_content']){const el=$('#gate-'+key.replace('_','-'));if(el)el.value=(window.LanderAccess?.getAttribution()?.[key]||'')}$('#gate-landing').value=location.pathname;focusRegion($('#lead-title'),gate);}
function advance(){hasAccess()?reveal():askContact()}
form.addEventListener('submit',e=>{e.preventDefault();if(!checkStep(current))return;if(current<steps.length-1){go(current+1);return;}for(let i=0;i<steps.length;i++){if(!checkStep(i)){go(i);checkStep(i);return;}}if(data().limitacao){announce('Você relatou dor, lesão ou restrição. Antes de montar uma ficha, procure orientação individual de um profissional de educação física ou de saúde.',true);feedback.tabIndex=-1;feedback.focus();return;}try{lastPlan=E.plan(data());selectedDay=0;advance();}catch(err){announce(err.message||'Não foi possível preparar sua ficha.',true)}});
const gateBack=$('#gate-back');
gateBack.addEventListener('click',()=>{gate.hidden=true;form.hidden=false;go(steps.length-1)});
const normalizePhone=value=>{let digits=String(value).replace(/\D/g,'');if((digits.length===12||digits.length===13)&&digits.startsWith('55'))digits=digits.slice(2);return /^(?:[1-9][0-9])(?:[2-9][0-9]{7}|9[0-9]{8})$/.test(digits)?'55'+digits:null;};
function gateError(message,field){gateMsg.textContent=message;gateMsg.hidden=false;if(!field){gateMsg.tabIndex=-1;}if(field){field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','lead-feedback');field.focus();}}
let processing=false;
leadForm.addEventListener('submit',async(e)=>{e.preventDefault();if(processing)return;leadForm.querySelectorAll('[aria-invalid]').forEach(el=>{
  el.removeAttribute('aria-invalid');
  el.removeAttribute('aria-describedby');
 });const name=$('#training-lead-name'),phone=$('#training-lead-whatsapp'),email=$('#training-lead-email');name.value=name.value.trim().replace(/\s+/g,' ');email.value=email.value.trim().toLowerCase();
 if(name.value.length<2||name.value.length>100){gateError('Digite seu nome com pelo menos duas letras.',name);return;}
 const normalized=normalizePhone(phone.value);if(!normalized){gateError('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).',phone);return;}
 const hasEmailDomain=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value);
 if(!email.checkValidity()||!hasEmailDomain||email.value.length>160){gateError('Confira o endereço de e-mail. Exemplo: nome@exemplo.com.',email);return;}
 if(!leadForm.elements.consent_access.checked){gateError('Leia e aceite a Política de Privacidade para liberar a ficha.',leadForm.elements.consent_access);return;}
 if(leadForm.elements.company.value.trim()){gateError('Não foi possível validar os dados de contato.');return;}
 const payload={name:name.value,email:email.value,whatsapp:normalized,consent_access:true,consent_marketing:leadForm.elements.consent_marketing.checked,source_page:location.pathname,...(window.LanderAccess?.getAttribution()||{})};const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);processing=true;const button=$('#gate-unlock');
 const restoreSubmitFocus=document.activeElement===button;
 leadForm.setAttribute('aria-busy','true');
 const contactInputs = Array.from(leadForm.querySelectorAll('input:not([type=hidden]):enabled'));
 contactInputs.forEach(input => { input.disabled = true; });
 button.disabled=gateBack.disabled=true;button.textContent='Confirmando cadastro…';
 try{
  const response=await fetch('/api/workout/lead',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'same-origin',signal:controller.signal});
  if(response.status===400){
   gateError('Não conseguimos confirmar seu cadastro. Seus dados continuam preenchidos. Revise o e-mail e o WhatsApp antes de tentar novamente.');
   return;
  }
  if(!response.ok)throw new Error('Não confirmado');
  const receipt=await response.json();if(receipt.ok!==true||typeof receipt.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(receipt.id))throw new Error('Cadastro sem confirmação válida');try{localStorage.setItem(UNLOCK,JSON.stringify({v:19,since:Date.now()}));}catch{}
  // A confirmed registration remains valid if optional measurement fails.
  if(receipt.duplicate!==true){
   try { window.LanderAccess?.confirmed('training', true); } catch {}
  }
  reveal();
 }catch(err){gateError('Não conseguimos confirmar seu cadastro agora. Seus dados continuam preenchidos. Verifique a conexão e toque novamente em “Liberar minha ficha”.');}
 finally{clearTimeout(timer);processing=false;
  contactInputs.forEach(input => { input.disabled = false; });
  leadForm.removeAttribute('aria-busy');
  button.disabled=gateBack.disabled=false;
  button.textContent='Liberar minha ficha';
  if(!gate.hidden&&!gateMsg.hidden)gateMsg.focus();else if(restoreSubmitFocus&&!gate.hidden&&document.activeElement===document.body)button.focus({preventScroll:true});}
});
$('#edit-btn').addEventListener('click',()=>{result.hidden=true;gate.hidden=true;form.hidden=false;go(0)});
function updateDivision(){
  const days=Number(form.elements.dias.value),split=form.elements.divisao.value;
  const invalid=split==='abcde'&&days<5;
  const hint=$('#division-hint'),detail=$('#split-detail'),list=$('#split-days');
  detail.hidden=invalid;
  if(invalid){
    hint.textContent='A divisão ABCDE exige 5 ou 6 dias. Selecione “Sugerir divisão” ou outra opção compatível.';
    return;
  }
  const daysList=E.selectPattern(days,split).map(key=>title(E.TEMPLATES[key].name));
  list.replaceChildren();
  daysList.forEach(day=>{const li=document.createElement('li');li.textContent=day;list.append(li)});
  hint.textContent=days<3?'Com um ou dois dias, a ficha sempre usa treinos de corpo inteiro.':'Primeiro dia · '+daysList[0]+'.';
}
function updateDetails(){
  const checked=$$('input[name="enfase"]:checked');
  const summary=checked.length?checked.map(x=>x.nextElementSibling.textContent).join(' e '):'Distribuição equilibrada';
  $('#focus-hint').textContent=checked.length?'Prioridade para '+summary+'.':'Sem prioridade específica.';
  const summaries=$$('.tb-optional summary > span');
  summaries[0].textContent=summary;
  const profile=data();
  const choice=$('input[name="cardio"]:checked');
  summaries[1].textContent=choice.nextElementSibling.firstChild.textContent.trim();
  const plan=$('#plan-summary');plan.textContent='';
  if(current!==steps.length-1)return;if(profile.limitacao){plan.textContent='Antes de montar uma ficha, procure uma avaliação individual.';return;}
  try{
    const preview=E.plan(profile);
    summaries[1].textContent=preview.cardio.target?preview.cardio.target+' min por semana'+(profile.cardio==='objetivo'?' · sugestão':''):'Sem cardio';
    plan.textContent=[$('input[name="objetivo"]:checked').nextElementSibling.querySelector('strong').textContent,qty(preview.profile.dias,'dia','dias')+' por semana',$('input[name="equipamentos"]:checked').nextElementSibling.querySelector('strong').textContent,splitTitle(preview)].join(' · ');
  }catch{} // The full validation runs before the preview.
}
form.addEventListener('change',e=>{
  if(e.target.name==='divisao'||e.target.name==='dias')updateDivision();
  const overflow=e.target.name==='enfase'&&$$('input[name="enfase"]:checked').length>2;
  if(overflow)e.target.checked=false;
  updateDetails();
  if(overflow)$('#focus-hint').textContent='Já há dois grupos marcados. Desmarque um antes de escolher outro.';
  writeDraft();
});
function writeDraft(){
  try{
    if(!keep.checked){sessionStorage.removeItem(DRAFT);$('#draft-note').textContent='';return;}
    sessionStorage.setItem(DRAFT,JSON.stringify({step:current,profile:data()}));
    $('#draft-note').textContent='Rascunho nesta aba. Desmarque para apagar. Os dados de contato não entram no rascunho.';
  }catch{
    if(keep.checked)$('#draft-note').textContent='O navegador bloqueou o rascunho. Continue sem recarregar a página.';
    keep.checked=false;
  }
}
form.addEventListener('input',e=>{if(e.target.type==='number'&&keep.checked)writeDraft()});

function render(r){const summary=$('#result-stats');summary.replaceChildren();[[r.profile.dias,'Dias'],[r.sessions.reduce((n,s)=>n+s.exercises.length,0),'Exercícios'],[r.cardio.target+' min','Cardio']].forEach(([value,label])=>{const d=document.createElement('div');d.className='tb-stat';const strong=document.createElement('strong');strong.textContent=value;const small=document.createElement('span');small.textContent=label;d.append(strong,small);summary.append(d)});
 $('#result-description').textContent=`${splitTitle(r)} · ${qty(r.profile.dias,'dia','dias')} por semana. Selecione o dia para ver os exercícios.`;
 const tabs=$('#day-tabs');tabs.replaceChildren();r.sessions.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.className='tb-day-tab';b.textContent=`DIA ${s.day}`;b.setAttribute('aria-pressed',String(i===selectedDay));b.setAttribute('aria-controls','day-card');b.addEventListener('click',()=>{selectedDay=i;renderDay(r);tabs.querySelectorAll('button').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))});tabs.append(b)});
 renderDay(r);const volume=$('#volume-summary');if(volume){volume.replaceChildren();Object.entries(r.weeklySets).filter(([g,n])=>n>0).forEach(([g,n])=>{const item=document.createElement('span');item.className='tb-volume-item';item.textContent=`${E.LABEL[g]} · ${n} séries`;volume.append(item)});}$('#cardio-summary').textContent=r.cardio.target?`${r.cardio.target} minutos por semana`:'Cardio não incluído por sua preferência';$('#cardio-explain').textContent=r.cardio.target?`${r.cardio.perDay} min após cada treino de musculação${r.cardio.remaining?' e mais '+r.cardio.remaining+' min em outros horários':''}. Opções: ${r.cardio.activity}. Aumente aos poucos, sem reduzir a musculação para encaixar o cardio.`:'A recomendação geral da OMS para adultos é de pelo menos 150 minutos de atividade aeróbica moderada por semana, somados a fortalecimento muscular em dois ou mais dias.';
 const tips=$('#training-tips');tips.replaceChildren();r.tips.forEach(x=>{const li=document.createElement('li');li.textContent=x;tips.append(li)});$('#result-feedback').textContent='';}
function dayHTML(s){return `<article class="tb-day-card"><div class="tb-day-card__head"><div><span>SESSÃO ${String(s.day).padStart(2,'0')}</span><h4>${clean(title(s.name))}</h4></div><span>${s.exercises.length} EXERCÍCIOS</span></div><div class="tb-table-scroll"><table class="tb-table"><thead><tr><th>#</th><th>Exercício</th><th>Séries</th><th>Reps. ou tempo</th><th>Descanso</th></tr></thead><tbody>${s.exercises.map((e,i)=>`<tr><td class="tb-table__n">${String(i+1).padStart(2,'0')}</td><td>${clean(e.name)}<small>${clean(e.label)} · RIR ${clean(e.rir)}</small></td><td data-label="Séries">${e.sets}×</td><td data-label="${e.type==='tempo'?'Tempo':'Reps.'}">${clean(e.reps)}</td><td data-label="Descanso">${clean(e.rest)}</td></tr>`).join('')}</tbody></table></div><div class="tb-session-foot"><span>Aquecimento: ${s.warmup} min + séries leves</span><span>Cardio: ${s.cardioMinutes} min</span><span>Musculação estimada: ${s.durationEstimate} min</span></div></article>`}
function renderDay(r){$('#day-card').innerHTML=dayHTML(r.sessions[selectedDay]);$$('.tb-print-days').forEach(x=>x.remove());const all=document.createElement('div');all.className='tb-print-days';all.hidden=true;all.innerHTML=r.sessions.map(dayHTML).join('');$('#day-card').after(all)}
function exportText(){if(!lastPlan)return;const text=E.toText(lastPlan).replace('TRAINING BLUEPRINT V18','FICHA DE TREINO');const blob=new Blob([text],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='LANDER_RIO_Meu_Treino.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);$('#result-feedback').textContent='Ficha preparada para baixar.';}
$('#download-btn').addEventListener('click',exportText);
// Only the displayed exercise prescription is copied, never the profile or lead.
$('#performance-workout')?.addEventListener('click',()=>{
  if(!lastPlan||result.hidden||!gate.hidden)return;
  const feedback=$('#performance-workout-status');
  try{
    if(!hasAccess())throw new Error('access');
    const sessions=lastPlan.sessions.map(({day,name,exercises})=>({
      day,name,exercises:exercises.map(({name,label,sets,reps,rest,rir})=>({name,label,sets,reps,rest,rir}))
    }));
    localStorage.setItem('lr.import.workout.v1',JSON.stringify({sessions,selectedDay}));
  }catch{
    feedback.textContent='Não foi possível abrir a sessão. Verifique o acesso à ficha e o armazenamento do navegador. Você ainda pode baixar ou imprimir.';
    return;
  }
  feedback.textContent='';
  location.assign('/meu-treino/#importar');
});
$('#print-btn').addEventListener('click',()=>{if(lastPlan)window.print()});
$('#save-btn').addEventListener('click',()=>{if(!lastPlan)return;try{localStorage.setItem(STORAGE,JSON.stringify({profile:lastPlan.profile,planVersion:'19.0',savedAt:new Date().toISOString()}));showSavedBanner();$('#result-feedback').textContent='Ficha salva neste dispositivo. Ela não é sincronizada com outros aparelhos.';}catch(e){$('#result-feedback').textContent='O navegador não permitiu salvar dados. Use a opção de baixar ou imprimir.'}});
$('#clear-saved').addEventListener('click',()=>{if(!window.confirm('Apagar a ficha do planejador e o rascunho desta aba? O diário não será apagado.'))return;try{localStorage.removeItem(STORAGE);localStorage.removeItem(LEGACY);localStorage.removeItem('lr.import.workout.v1');savedAvailable=false;$('#saved-resume').hidden=true;$('#clear-saved').hidden=true;keep.checked=false;writeDraft();$('#result-feedback').scrollIntoView({block:'center'});$('#result-feedback').textContent='Ficha removida do planejador. Para apagar a cópia do diário, acesse Minha Performance.';}catch(e){$('#result-feedback').textContent='Não foi possível remover os dados locais.'}});
let savedAvailable=false;
function showSavedBanner(){
   savedAvailable=true;$('#saved-resume').hidden=form.hidden;$('#clear-saved').hidden=false;
}
function populate(p){
  for(const el of form.elements){
    if(!el.name||!Object.hasOwn(p,el.name))continue;
    const value=p[el.name];
    if(el.type==='radio')el.checked=el.value===String(value);
    else if(el.name==='enfase')el.checked=Array.isArray(value)&&value.includes(el.value);
    else if(el.name==='limitacao')el.checked=!!value;
    else if(el.type==='number')el.value=value;
  }
}
function restore(){
  $('#clear-saved').hidden=true;
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE)||localStorage.getItem(LEGACY)||'null');
    if(saved?.profile){const profile=E.validated(saved.profile);populate(profile);showSavedBanner();}
  }catch{}
  try{
    const draft=JSON.parse(sessionStorage.getItem(DRAFT)||'null');
    if(draft?.profile&&Number.isInteger(draft.step)){
      const p=draft.profile;
      // Only restore recognized form values. An unfinished numeric field is allowed on step one.
      const valid=E.validated({...p,idade:30,peso:75,altura:175,divisao:p.divisao==='abcde'?'automatico':p.divisao});
      if(p.divisao==='abcde')valid.divisao=p.divisao;
      populate({...valid,idade:p.idade,peso:p.peso,altura:p.altura});
      keep.checked=true;
      if(steps[0].querySelector(':invalid')===null)current=draft.step;
    }
  }catch{}
  go(current,false);
}

$('#resume-btn').addEventListener('click',()=>{try{const v=JSON.parse(localStorage.getItem(STORAGE)||localStorage.getItem(LEGACY)||'null');if(!v||!v.profile)throw Error('Ficha não encontrada.');if(v.profile.limitacao){go(steps.length-1);announce('Você informou uma restrição. Revise seu treino com um profissional antes de continuar.',true);return;}const profile=E.validated(v.profile);lastPlan=E.plan(profile);populate(profile);writeDraft();selectedDay=0;advance();if(!result.hidden)$('#result-feedback').textContent='Ficha anterior recuperada neste aparelho e atualizada com as regras atuais. Confira antes de treinar.';}catch(e){announce('Não foi possível recuperar a ficha. Gere uma nova.',true)}});
restore();
$('#planner-unavailable').hidden = true;
})();
