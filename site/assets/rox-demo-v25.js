/* LANDERLAN RIO — ROX offline FAQ demonstrator. No API, storage, persistence or auto messages.
   Not the ROX 2.0 backend. Only links to an explicit WhatsApp chat after visitor consent. */
(()=>{'use strict';
const root=document.querySelector('[data-rox-root]');if(!root)return;
const launcher=root.querySelector('[data-rox-launcher]'),panel=root.querySelector('[data-rox-dialog]'),closer=root.querySelector('[data-rox-close]'),log=root.querySelector('[data-rox-log]'),form=root.querySelector('[data-rox-form]'),input=root.querySelector('[data-rox-input]'),quick=root.querySelector('[data-rox-quick]'),handoff=root.querySelector('[data-rox-handoff]');
const openers=[launcher,...document.querySelectorAll('[data-rox-open]')];
const WA='5521920043538',MAX=24;let turns=0,returnTo=launcher,history=[],context=null;
const agent=window.LanderRoxAgentV3&&typeof window.LanderRoxAgentV3.agentTurnV3==='function'?window.LanderRoxAgentV3.agentTurnV3:null;
const clean=x=>String(x||'').normalize('NFKD').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function classify(value){const x=clean(value);
if(/\b(ozempic|mounjaro|wegovy|semaglutid[ae]|tirzena|tirzec|lipoless|retagen|hcg|ghk.?cu|nandrolona|oxandrolona|peptideos?)\b/.test(x))return 'medical';
if(/(\b\d+\s*(mg|ml|ui)\b|dose|dosagem|posologia|anabol|esteroid|hormon|insulin|tirzepat|retatrut|testosterona|medicamento)/.test(x))return 'medical';
if(/(atendente|humano|equipe|whatsapp|suporte|contato|falar com)/.test(x))return 'human';
if(/(revend|atacado|distribui|lojista|volume de compra)/.test(x))return 'wholesale';
if(/(varejo|pessoa fisica|para mim|cliente final)|^(?:(?:quero )?comprar? )?(?:(?:para|pra) uso(?: proprio| pessoal)?|uso (?:proprio|pessoal)|compra individual)[.!? ]*$/.test(x))return 'retail';
if(/(parcer|influenc|colaborac|divulg)/.test(x))return 'partners';
if(/(preco|valor|estoque|orcamento|disponibil|pedido|frete|envio|pagamento|entrega)/.test(x))return 'commerce';
if(/(ficha|treino|exercicio|musculac|academia|hipertrofia|forca)/.test(x))return 'training';
if(/(dieta|comer|aliment|nutri|proteina|caloria|macro)/.test(x))return 'diet';
if(/(sono|dormir|descanso|recuperacao)/.test(x))return 'recovery';
if(/(ciencia|conteudo|enciclopedia|pesquisa|estudo|fisiologia)/.test(x))return 'science';
if(/(privacidade|lgpd|meus dados|consentimento)/.test(x))return 'privacy';
if(/(quem e voce|o que e rox|sua ia|robo|assistente|rox)/.test(x))return 'aboutrox';
if(/(lander rio|quem somos|sobre a marca|a empresa)/.test(x))return 'brand';
if(/^(oi|ola|opa|bom dia|boa tarde|boa noite|e ai|hey)[!?. ]*$/.test(x))return 'hello';
if(/(obrigad|valeu|perfeito|show)/.test(x))return 'thanks';
return 'unknown';}
const answers={
medical:'Temos conteúdos educativos sobre ciência e saúde, mas não indicamos doses, uso, aquisição ou tratamento de medicamentos. Para questões clínicas, procure um profissional habilitado.',
human:'Posso abrir o WhatsApp oficial. A equipe precisa confirmar informações comerciais; nenhuma mensagem é enviada automaticamente por mim.',
wholesale:'No Atacado, a equipe confirma a quantidade mínima, a disponibilidade e as condições de atendimento. Consulte /atacado/.',
retail:'Para atendimento no Varejo, consulte /varejo/. A equipe confirma quais solicitações pode atender e as condições aplicáveis.',
partners:'Para propor uma parceria, apresente sua atuação e proposta pelo canal de contato da LANDERLAN RIO. Não posso prometer aprovação ou condições.',
commerce:'Preço, estoque, condições, pagamento, prazo e envio exigem confirmação humana. Posso preparar um encaminhamento para o WhatsApp oficial, sem enviar por você.',
training:'Você pode começar pela ferramenta gratuita de treino em /treino/. Ela organiza uma ficha educativa conforme dados informados, sem substituir orientação profissional.',
diet:'A ferramenta de dieta está em /dieta/: estimativas de energia, refeições e organização alimentar. É educativa e não constitui prescrição individual.',
recovery:'Explore nossos guias sobre treino, descanso e organização da rotina. São conteúdos educativos; dificuldades persistentes para dormir precisam de avaliação profissional.',
science:'Consulte os guias para tirar dúvidas sobre a rotina de treino. Na Enciclopédia, veja referências e limites das pesquisas. A leitura não substitui avaliação profissional.',
privacy:'Este ROX de demonstração não transmite nem armazena o texto digitado. Confira os termos em /privacidade para conhecer as práticas gerais do site.',
aboutrox:'Sou o ROX, guia da LANDERLAN RIO. Nesta versão, respondo com textos predefinidos e indico páginas do site.',
brand:'LANDERLAN RIO — PERFORMANCE CULTURE reúne conteúdo sobre musculação e ciência da performance, ferramentas gratuitas e atendimento por caminhos separados.',
hello:'Olá! Sou o ROX. Quer saber sobre treino, dieta, ciência, Atacado, Varejo ou atendimento?',
thanks:'À disposição. Quer explorar alguma ferramenta ou falar com nossa equipe?',
unknown:'Posso indicar uma ferramenta, uma leitura ou o contato da equipe. Qual você prefere?'};
function append(text,who){const el=document.createElement('div');el.className='v25-rox-msg';el.dataset.who=who;el.textContent=text;log.appendChild(el);log.scrollTop=log.scrollHeight;return el;}
// Trusted internal destinations only; user input is always rendered as plain text.
function appendActions(message,kind,mode,destination){
 if(mode==='clinical'||kind==='medical')return;
 const routes={training:[['Abrir ferramenta de treino','/treino/']],diet:[['Abrir ferramenta de dieta','/dieta/']],science:[['Abrir a Enciclopédia','/enciclopedia/'],['Ler os guias','/conteudos/']],recovery:[['Explorar conteúdos de treino e recuperação','/conteudos/']],privacy:[['Ver política de privacidade','/privacidade']],brand:[['Conhecer a LANDERLAN RIO','/sobre/']]};
 const allowed=new Map([
  ['/meu-treino/#movimentos','Ver exercícios em 3D'],['/meu-treino/','Abrir Minha Performance'],
  ['/ferramentas/custo-da-proteina/','Comparar o custo da proteína'],['/ferramentas/','Ver ferramentas'],
  ['/treino/','Montar minha ficha'],['/dieta/','Planejar refeições'],
  ['/conteudos/planejar-compras-refeicoes-semana/','Organizar compras'],
  ['/conteudos/','Ler guias'],['/autenticidade/','Conferir procedência'],['/privacidade','Ler a política de privacidade']
 ]);
 const links=mode==='privacy'?routes.privacy:mode==='offline'&&allowed.has(destination)?[[allowed.get(destination),destination]]:routes[kind];
 if(!links)return;
 const nav=document.createElement('nav');nav.className='lr-rox-actions';nav.setAttribute('aria-label','Caminhos sugeridos');
 links.forEach(([label,href])=>{const link=document.createElement('a');link.textContent=label;link.href=href;nav.appendChild(link)});message.appendChild(nav);log.scrollTop=log.scrollHeight;
}
function setHandoff(kind){const category={human:'atendimento humano',wholesale:'Atacado',retail:'Varejo',partners:'parcerias',commerce:'informações comerciais'}[kind];if(!category)return;handoff.hidden=false;handoff.href='https://wa.me/'+WA+'?text='+encodeURIComponent('Olá! Vim pelo ROX no site da LANDERLAN RIO e gostaria de orientação sobre '+category+'.');handoff.dataset.profile=kind==='wholesale'?'atacado':kind==='retail'?'varejo':'geral';}
function ask(raw){
 if(turns>=MAX)return;
 const value=String(raw||'').trim().slice(0,240);
 if(!value){input.setCustomValidity('Escreva sua pergunta ou escolha um assunto.');input.reportValidity();return}
 const kind=classify(value);
 let decision=null;
 if(agent){try{decision=agent({message:value,history:history.slice(-4),context});}catch(_err){decision=null;}}
 // Even if the engine failed to load, never put private values in a draft or the log.
 if(!decision&&/(?:\d[.\s()+-]*){10,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:cpf|cnpj|pix|senha|cvv)\b.{0,18}\d/i.test(clean(value))){
   decision={mode:'privacy',reply:'Para sua segurança, não envie CPF, telefone, e-mail ou outros dados pessoais.'};
 }
 if(kind==='medical'&&decision?.mode!=='privacy')decision={mode:'clinical'};
 const sensitive=decision?.mode==='clinical'||decision?.mode==='privacy';
 append(sensitive?'[Pergunta protegida]':value,'user');
 context=decision?.mode==='offline'?(decision.intentId||null):null;
 const reply=decision?.mode==='clinical'?answers.medical:
   (decision?.mode==='unknown' && ['hello','thanks','science','recovery','privacy'].includes(kind))?answers[kind]:
   (typeof decision?.reply==='string'&&decision.reply?decision.reply:answers[kind]);
 const message=append(reply,'rox');appendActions(message,kind,decision?.mode,decision?.link);
 handoff.hidden=true;handoff.href='';handoff.dataset.profile='geral';
 if(kind!=='medical'&&decision?.mode==='handoff'){
   const wa=decision.integrations?.whatsapp;
   if(wa?.method==='manual_draft'&&wa.sent===false&&wa.conversation_confirmed===false&&typeof wa.message==='string'&&wa.message.length<400){
     handoff.href='https://wa.me/'+WA+'?text='+encodeURIComponent(wa.message);
     handoff.hidden=false;
     handoff.dataset.profile=decision.qualification?.segment==='atacado'?'atacado':decision.qualification?.segment==='varejo'?'varejo':'geral';
   }
 }else if(!decision && kind!=='medical'&&kind!=='privacy')setHandoff(kind);
 else if(decision?.mode==='unknown'&&kind==='human')setHandoff('human');
 // Only allowlisted segment intent is kept in ephemeral memory, never raw transcript.
 if(kind!=='medical'&&decision?.mode==='handoff'){
   const q=decision.qualification;
   const topic=['pedido','parceria','catalogo','condicoes','estoque','humano'].includes(q?.topic_id)?q.topic_id:'';
   const segment=['atacado','varejo'].includes(q?.segment)?q.segment:'';
   const amount=Number.isInteger(q?.quantity)&&q.quantity>0&&q.quantity<=999?q.quantity+' unidades':'';
   history=[{role:'user',content:[segment,topic,amount].filter(Boolean).join(' ')}];
 }else if(sensitive||context)history=[];
 // The handoff changes the available log height after the reply is added.
 log.scrollTop=log.scrollHeight;
 window.LanderMeasurement?.push('rox_response',{placement:'rox',mode:decision?.mode||'offline'});
 turns++;
 if(turns>=MAX){
   input.disabled=true;form.querySelector('button[type="submit"]').disabled=true;
   quick.querySelectorAll('button').forEach(b=>{b.disabled=true});
   append('Você chegou ao limite desta conversa. Use a opção Limpar para recomeçar.','rox');
 }
}
// Keep the reset available even when the 24-turn cap disables quick replies.
const heading=panel.querySelector('.v25-rox-head');
if(heading){
 const initial=Array.from(log.children);
 const reset=document.createElement('button');
 reset.type='button';reset.textContent='Limpar';reset.dataset.roxClear='';
 reset.setAttribute('aria-label','Limpar conversa do ROX');
 const actions=document.createElement('div');actions.className='v25-rox-quick';
 actions.appendChild(reset);heading.insertBefore(actions,closer);
 const team=quick.querySelector('button[data-question*="humano"]');
 if(team)team.textContent='Falar com a equipe';
 const note=panel.querySelector('.v25-rox-note');
 if(note&&agent)note.textContent='Respostas locais. Não insira dados pessoais ou de saúde. Só você envia a mensagem no WhatsApp.';
 reset.addEventListener('click',()=>{
   turns=0;history=[];context=null;
   input.value='';input.setCustomValidity('');input.disabled=false;
   form.querySelector('button[type="submit"]').disabled=false;
   quick.querySelectorAll('button').forEach(b=>{b.disabled=false});
   handoff.hidden=true;handoff.removeAttribute('href');handoff.dataset.profile='geral';
   log.replaceChildren(...initial);log.scrollTop=0;
   input.focus({preventScroll:true});
 });
}
// Measure only during an open conversation. The banner may wrap at high
// zoom or on rotation, so a fixed bottom offset would hide the chat controls.
let noticeObserver;
function fitNotice(){
 const notice=document.querySelector('#lr-privacy');
 if(!notice||panel.hidden){
  noticeObserver?.disconnect();
  window.removeEventListener?.('resize',fitNotice);
  root.style?.removeProperty('--rox-notice-space');
  return;
 }
 const space=Math.ceil(window.innerHeight-notice.getBoundingClientRect().top);
 root.style.setProperty('--rox-notice-space',space+'px');
}
function setOpen(open){
 if(open)returnTo=document.activeElement||launcher;
 panel.hidden=!open;
 for(const opener of openers)opener.setAttribute('aria-expanded',String(open));
 root.dataset.open=String(open);
 if(open){
  const notice=document.querySelector('#lr-privacy');
  if(notice){
   fitNotice();
   if('ResizeObserver' in window){
    noticeObserver??=new ResizeObserver(fitNotice);
    noticeObserver.observe(notice);
   }
   window.addEventListener('resize',fitNotice);
  }
  input.focus({preventScroll:true});
  window.LanderMeasurement?.push('rox_opened',{placement:'rox'});
 }else{
  fitNotice();
  returnTo?.focus?.({preventScroll:true});
 }
}
window.addEventListener?.('lander:consent',fitNotice);
launcher.addEventListener('click',()=>setOpen(panel.hidden));closer.addEventListener('click',()=>setOpen(false));root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();setOpen(false)}});
input.addEventListener('input',()=>input.setCustomValidity(''));form.addEventListener('submit',e=>{e.preventDefault();ask(input.value);input.value='';if(!input.disabled)input.focus()});quick.addEventListener('click',e=>{const b=e.target.closest('button[data-question]');if(!b||b.disabled)return;ask(b.dataset.question)});
const hero=document.querySelector('.v26-hero')||document.querySelector('.v25-hero');if(hero&&'IntersectionObserver'in window){new IntersectionObserver(([e])=>{root.dataset.pastHero=String(!e.isIntersecting&&e.boundingClientRect.bottom<0)}, {threshold:0}).observe(hero);}else root.dataset.pastHero='true';
window.LanderRoxDemo={isDemo:true,classify,agentConnected:Boolean(agent)};
})();
