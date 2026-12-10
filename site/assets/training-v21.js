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
const announce=(message,isError=false)=>{feedback.textContent=message;feedback.style.color=isError?'#ffd0a0':'#c5f17c'};
function go(n){current=Math.min(3,Math.max(0,n));steps.forEach((x,i)=>x.hidden=i!==current);$('[data-step-indicator="0"]').parentNode.querySelectorAll('li').forEach((x,i)=>{x.classList.toggle('active',i===current);x.classList.toggle('complete',i<current)});$('.tb-progress__bar').setAttribute('aria-valuenow',current+1);$('#progress-fill').style.width=((current+1)*25)+'%';back.hidden=current===0;next.hidden=current===3;submit.hidden=current!==3;announce('');
 // keep everything within one application view; focus heading after navigation
 if(window.scrollY>document.getElementById('planner-body').offsetTop+230)document.getElementById('planner-body').scrollIntoView({behavior:'smooth',block:'start'});
 const heading=steps[current].querySelector('h3');heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
function checkStep(n){if(n===0){for(const el of steps[0].querySelectorAll('[required]')){if(!el.checkValidity()){el.reportValidity();el.focus();announce('Revise os dados: idade, peso e altura dentro dos intervalos indicados.',true);return false;}}}if(n===2&&$('input[name="divisao"][value="abcde"]').checked&&Number($('input[name="dias"]:checked').value)<5){announce('ABCDE exige 5 ou 6 dias. Escolha outra divisão.',true);return false;}if(n===3&&$$('input[name="enfase"]:checked').length>2){announce('Selecione no máximo dois grupos musculares.',true);return false;}return true;}
function data(){const inputs=new FormData(form);return {idade:inputs.get('idade'),peso:inputs.get('peso'),altura:inputs.get('altura'),objetivo:inputs.get('objetivo'),nivel:inputs.get('nivel'),dias:inputs.get('dias'),equipamentos:inputs.get('equipamentos'),divisao:inputs.get('divisao'),cardio:inputs.get('cardio'),enfase:inputs.getAll('enfase'),limitacao:!!inputs.get('limitacao')};}
form.addEventListener('change',()=>window.dispatchEvent(new Event('lander:utility-started')),{once:true});
next.addEventListener('click',()=>{if(checkStep(current)){window.dispatchEvent(new Event('lander:utility-started'));go(current+1)}});back.addEventListener('click',()=>go(current-1));
function reveal(){if(!lastPlan)return;window.dispatchEvent(new Event('lander:utility-result'));gate.hidden=true;form.hidden=true;result.hidden=false;render(lastPlan);result.scrollIntoView({behavior:'smooth',block:'start'});result.querySelector('h3').setAttribute('tabindex','-1');result.querySelector('h3').focus({preventScroll:true});}
function renderPreview(){const session=lastPlan.sessions[0];$('#training-preview-name').textContent=session.name;const list=$('#training-preview-exercises');list.replaceChildren();session.exercises.slice(0,3).forEach(exercise=>{const item=document.createElement('li');item.textContent=`${exercise.name} · ${exercise.sets} séries · ${exercise.reps} repetições`;list.appendChild(item)})}
function askContact(){if(!lastPlan)return;renderPreview();form.hidden=true;result.hidden=true;gate.hidden=false;$('#gate-plan-summary').textContent=lastPlan.splitName;$('#gate-plan-days').textContent=`${lastPlan.profile.dias} dias / semana`;gateMsg.hidden=true;gateMsg.textContent='';for(const key of ['utm_source','utm_medium','utm_campaign','utm_content']){const el=$('#gate-'+key.replace('_','-'));if(el)el.value=(window.LanderAccess?.getAttribution()?.[key]||'')}$('#gate-landing').value=location.pathname;gate.scrollIntoView({behavior:'smooth',block:'start'});$('#lead-title').setAttribute('tabindex','-1');$('#lead-title').focus({preventScroll:true});}
function advance(){hasAccess()?reveal():askContact()}
form.addEventListener('submit',e=>{e.preventDefault();if(!checkStep(current))return;if(current<3){go(current+1);return;}for(let i=0;i<4;i++){if(!checkStep(i)){go(i);checkStep(i);return;}}if(data().limitacao){announce('Você relatou dor, lesão ou restrição. Antes de montar uma ficha, procure orientação individual de um profissional de educação física ou de saúde.',true);feedback.tabIndex=-1;feedback.focus();return;}try{lastPlan=E.plan(data());selectedDay=0;advance();}catch(err){announce(err.message||'Não foi possível preparar sua ficha.',true)}});
const gateBack=$('#gate-back');
gateBack.addEventListener('click',()=>{gate.hidden=true;form.hidden=false;go(3)});
const normalizePhone=value=>{let digits=String(value).replace(/\D/g,'');if((digits.length===12||digits.length===13)&&digits.startsWith('55'))digits=digits.slice(2);return /^(?:[1-9][0-9])(?:[2-9][0-9]{7}|9[0-9]{8})$/.test(digits)?'55'+digits:null;};
function gateError(message,field){gateMsg.textContent=message;gateMsg.hidden=false;if(field){field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','lead-feedback');field.focus();}}
let processing=false;
leadForm.addEventListener('submit',async(e)=>{e.preventDefault();if(processing)return;leadForm.querySelectorAll('[aria-invalid]').forEach(el=>{
  el.removeAttribute('aria-invalid');
  el.removeAttribute('aria-describedby');
 });const name=$('#training-lead-name'),phone=$('#training-lead-whatsapp'),email=$('#training-lead-email');name.value=name.value.trim().replace(/\s+/g,' ');email.value=email.value.trim().toLowerCase();
 if(name.value.length<2||name.value.length>100){gateError('Informe seu nome para continuar.',name);return;}
 const normalized=normalizePhone(phone.value);if(!normalized){gateError('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).',phone);return;}
 const hasEmailDomain=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value);
 if(!email.checkValidity()||!hasEmailDomain||email.value.length>160){gateError('Informe um e-mail válido.',email);return;}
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
  try { window.LanderAccess?.confirmed('training', true); } catch {}
  reveal();
 }catch(err){gateError('Não conseguimos confirmar seu cadastro agora. Seus dados continuam preenchidos. Verifique a conexão e toque novamente em “Liberar minha ficha”.');}
 finally{clearTimeout(timer);processing=false;
  contactInputs.forEach(input => { input.disabled = false; });
  leadForm.removeAttribute('aria-busy');
  button.disabled=gateBack.disabled=false;
  button.textContent='Liberar minha ficha';
  if(restoreSubmitFocus&&!gate.hidden&&document.activeElement===document.body)button.focus({preventScroll:true});}
});
$('#edit-btn').addEventListener('click',()=>{result.hidden=true;gate.hidden=true;form.hidden=false;go(0)});
function updateDivision(){const days=Number($('input[name="dias"]:checked').value),split=$('input[name="divisao"]:checked').value;const hints={automatico:'O sistema propõe uma divisão compatível com o número de dias disponíveis.',fullbody:'Treinos de corpo inteiro distribuem os grupos ao longo das sessões.',upperlower:'Alternância entre superiores e inferiores ao longo da semana.',ppl:'Empurrar, puxar e pernas. Se houver poucos dias, o sistema pode adaptar a divisão.',abcde:'ABCDE: sessões com foco muscular para 5–6 dias; o motor mantém vários exercícios para o músculo principal.'};$('#division-hint').textContent=split==='abcde'&&days<5?'ABCDE exige 5 ou 6 dias. Escolha outra divisão ou aumente a frequência.':days<3&&split!=='fullbody'?'Com 1–2 dias, corpo inteiro costuma ser mais eficiente para estimular os principais grupos. A ficha será adaptada.':hints[split];}
$$('input[name="dias"], input[name="divisao"]').forEach(el=>el.addEventListener('change',updateDivision));
$$('input[name="enfase"]').forEach(el=>el.addEventListener('change',function(){const checked=$$('input[name="enfase"]:checked');if(checked.length>2){this.checked=false;$('#focus-hint').textContent='Máximo de dois grupos musculares.';return;}$('#focus-hint').textContent=checked.length?`Prioridade selecionada: ${checked.map(x=>x.parentElement.textContent.trim()).join(' + ')}.`:'Nenhum grupo selecionado: distribuição equilibrada.';}));
function render(r){const summary=$('#result-stats');summary.replaceChildren();[[r.profile.dias,'DIAS / SEMANA'],[r.sessions.reduce((n,s)=>n+s.exercises.length,0),'EXERCÍCIOS / SEMANA'],[r.cardio.target+'m','CARDIO / SEMANA']].forEach(([value,label])=>{const d=document.createElement('div');d.className='tb-stat';const strong=document.createElement('strong');strong.textContent=value;const small=document.createElement('span');small.textContent=label;d.append(strong,small);summary.append(d)});
 $('#result-description').textContent=`Plano ${r.splitName.toLowerCase()} para ${r.profile.dias} dia(s) por semana. Escolha o dia abaixo e confira a sua ficha.`;
 const tabs=$('#day-tabs');tabs.replaceChildren();r.sessions.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.className='tb-day-tab';b.textContent=`DIA ${s.day}`;b.setAttribute('aria-pressed',String(i===selectedDay));b.setAttribute('aria-controls','day-card');b.addEventListener('click',()=>{selectedDay=i;renderDay(r);tabs.querySelectorAll('button').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))});tabs.append(b)});
 renderDay(r);const volume=$('#volume-summary');if(volume){volume.replaceChildren();Object.entries(r.weeklySets).filter(([g,n])=>n>0).forEach(([g,n])=>{const item=document.createElement('span');item.className='tb-volume-item';item.textContent=`${E.LABEL[g]} · ${n} séries`;volume.append(item)});}$('#cardio-summary').textContent=r.cardio.target?`${r.cardio.target} minutos por semana`:'Cardio não incluído por sua preferência';$('#cardio-explain').textContent=r.cardio.target?`${r.cardio.perDay} min sugeridos após cada treino de musculação; ${r.cardio.remaining} min complementares em outros horários. Atividade sugerida: ${r.cardio.activity}. Este cardio é adicional: não retire exercícios da ficha para encaixá-lo. Aumente gradualmente conforme seu condicionamento.`:'A recomendação geral da OMS para adultos é de pelo menos 150 minutos de atividade aeróbica moderada por semana, somados a fortalecimento muscular em dois ou mais dias.';
 const tips=$('#training-tips');tips.replaceChildren();r.tips.forEach(x=>{const li=document.createElement('li');li.textContent=x;tips.append(li)});$('#result-feedback').textContent='Ficha completa gerada. A duração é estimada depois de definir todos os exercícios e descansos. Nenhuma sessão foi encurtada para caber em um tempo predefinido.';}
function dayHTML(s){return `<article class="tb-day-card"><div class="tb-day-card__head"><div><span>SESSÃO ${String(s.day).padStart(2,'0')}</span><h4>${clean(s.name)}</h4></div><span>${s.exercises.length} EXERCÍCIOS</span></div><div class="tb-table-scroll"><table class="tb-table"><thead><tr><th>#</th><th>Exercício</th><th>Séries</th><th>Repetições</th><th>Descanso</th></tr></thead><tbody>${s.exercises.map((e,i)=>`<tr><td class="tb-table__n">${String(i+1).padStart(2,'0')}</td><td>${clean(e.name)}<small>${clean(e.label)} · RIR ${clean(e.rir)}</small></td><td data-label="Séries">${e.sets}×</td><td data-label="Repetições">${clean(e.reps)}</td><td data-label="Descanso">${clean(e.rest)}</td></tr>`).join('')}</tbody></table></div><div class="tb-session-foot"><span>Aquecimento: ${s.warmup} min + séries leves</span><span>Cardio: ${s.cardioMinutes} min</span><span>Musculação estimada: ${s.durationEstimate} min</span></div></article>`}
function renderDay(r){$('#day-card').innerHTML=dayHTML(r.sessions[selectedDay]);$$('.tb-print-days').forEach(x=>x.remove());const all=document.createElement('div');all.className='tb-print-days';all.hidden=true;all.innerHTML=r.sessions.map(dayHTML).join('');$('#day-card').after(all)}
function exportText(){if(!lastPlan)return;const text=E.toText(lastPlan);const blob=new Blob([text],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='LANDER_RIO_Meu_Treino.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);$('#result-feedback').textContent='Ficha preparada para baixar.';}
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
$('#clear-saved').addEventListener('click',()=>{try{localStorage.removeItem(STORAGE);localStorage.removeItem(LEGACY);localStorage.removeItem('lr.import.workout.v1');const saved=$('#saved-resume');if(saved)saved.hidden=true;$('#result-feedback').textContent='Ficha removida do planejador. Para apagar a cópia do diário, acesse Minha Performance.';}catch(e){$('#result-feedback').textContent='Não foi possível remover os dados locais.'}});
function showSavedBanner(){const banner=$('#saved-resume');if(banner)banner.hidden=false;}
function restore(){try{const v=JSON.parse(localStorage.getItem(STORAGE)||localStorage.getItem(LEGACY)||'null');if(!v||!v.profile)return;const p=E.validated(v.profile);showSavedBanner();Object.entries(p).forEach(([key,val])=>{if(key==='enfase'||key==='limitacao')return;const els=$$(`[name="${key}"]`);els.forEach(el=>{if(el.type==='radio')el.checked=String(el.value)===String(val);else el.value=val})});$$('input[name="enfase"]').forEach(el=>el.checked=p.enfase.includes(el.value));$('#limited').checked=p.limitacao;updateDivision();$('#focus-hint').textContent='Preferências anteriores recuperadas deste dispositivo.';if(!steps[0].querySelector('.tb-legacy-notice')){const banner=document.createElement('p');banner.className='tb-help tb-legacy-notice';banner.textContent='Preferências recuperadas neste aparelho. A nova ficha usa critérios de volume muscular, não limite de tempo.';steps[0].append(banner);}}catch(e){/* ignore malformed/local storage unavailable */}}
$('#resume-btn').addEventListener('click',()=>{try{const v=JSON.parse(localStorage.getItem(STORAGE)||localStorage.getItem(LEGACY)||'null');if(!v||!v.profile)throw Error('Ficha não encontrada.');if(v.profile.limitacao){go(3);announce('Você informou uma restrição. Revise seu treino com um profissional antes de continuar.',true);return;}lastPlan=E.plan(v.profile);selectedDay=0;advance();if(!result.hidden)$('#result-feedback').textContent='Ficha anterior recuperada neste aparelho e atualizada com as regras atuais. Confira antes de treinar.';}catch(e){announce('Não foi possível recuperar a ficha. Gere uma nova.',true)}});
restore();
form.hidden = false;
$('#planner-unavailable').hidden = true;
})();
