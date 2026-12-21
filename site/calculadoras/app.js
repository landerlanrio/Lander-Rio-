'use strict';
(() => {
const $ = (q,root=document)=>root.querySelector(q);
const $$ = (q,root=document)=>Array.from(root.querySelectorAll(q));
const iconPaths={
  lab:'<path d="M9.5 3h11M12 3v8.5L5 18.4a2.3 2.3 0 0 0 3.3 3.2L18 12V3M11.4 12h6.5M15 6h3M15 9h3"/><circle cx="10" cy="16" r=".55"/>',
  blood:'<path d="M12 2C9 7 4.8 10.8 4.8 14.4a7.2 7.2 0 1 0 14.4 0C19.2 10.8 15 7 12 2Z"/><path d="M8.3 14.3a4 4 0 0 0 3.6 4"/>',
  convert:'<path d="M3 7h17m-4.5-4.5L20 7l-4.5 4.5M21 17H4m4.5 4.5L4 17l4.5-4.5"/>',
  fire:'<path d="M12 2c2.3 4.5-1 5.6 2 8.4 1.4-.7 2.2-1.8 2.6-3.1 2.6 2.7 3.4 5 3.4 7.3a8 8 0 1 1-16 0C4 10 8.5 6.1 12 2Z"/><path d="M9.3 21.4c-2.4-3.7 1-6 2.4-8.2.6 3 5.6 4.2 3 8.2"/>',
  curve:'<path d="M2 13h4l3.1-9 5.4 16 3.3-10 1.5 3H22"/>',
  pep:'<circle cx="5" cy="8" r="3"/><circle cx="17" cy="5" r="2.6"/><circle cx="18" cy="18" r="3"/><circle cx="7" cy="19.5" r="1.9"/><path d="m8 7 6.4-1.5m-7 4.3 8.1 6.4M6 11l.8 6.5M17 8l.7 7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
  refresh:'<path d="M3 4v6h6M3.5 10a8.5 8.5 0 1 1 .8 6"/>',
  calculator:'<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 6h8M8 10.4h.2m3.8 0h.2m3.8 0h.2M8 14.2h.2m3.8 0h.2m3.8 0h.2M8 18h.2m3.8 0h.2m3.8 0h.2"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',x:'<path d="M5 5l14 14M19 5 5 19"/>',
  flask:'<path d="M8 3h8m-6 0v6L4 19a1.5 1.5 0 0 0 1 2h14a1.5 1.5 0 0 0 1-2L14 9V3M8 14h8"/>'
};
const icon=(name,size=18,cl='icon')=>`<svg class="${cl}" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">${iconPaths[name]}</svg>`;
const safe=s=>String(s).replace(/[&<>"']/g,ch=>'&#'+ch.charCodeAt(0)+';');
const fmt=(v,n=2,min=0)=>{
  if(v&&Math.abs(v)<1e-7)return v.toExponential(3).replace('.',',');
  if(v&&Math.abs(v)<10**(2-n))return v.toLocaleString('pt-BR',{maximumSignificantDigits:3});
  return v.toLocaleString('pt-BR',{maximumFractionDigits:n,minimumFractionDigits:min});
};
const field=(id,label,unit='',placeholder='',type='decimal')=>`<div class="field">
 <label class="label-line" for="${id}">${label}</label><div class="control">
 <input id="${id}" autocomplete="off" spellcheck="false" maxlength="${type==='text'?38:48}" inputmode="${type}" placeholder="${placeholder}" ${type==='text'?'':'required'} ${unit&&!Array.isArray(unit)?'aria-describedby="'+id+'unit"':''}>
 ${unit?(Array.isArray(unit)?'<div class="unit">'+select(id+'U','Unidade de '+label,unit)+'</div>':'<span class="unit" id="'+id+'unit">'+unit+'</span>'):''}</div></div>`;
function select(id,label,list,def=''){
 return `<select id="${id}" aria-label="${label}">${list.map(it=>{
 const [v,title]=Array.isArray(it)?it:[it,it];return `<option value="${v}" ${v===def?'selected':''}>${title}</option>`}).join('')}</select>`;
}
const optionField=(id,label,list,def='')=>`<div class="field"><label class="label-line" for="${id}">${label}</label><div class="control">${select(id,label,list,def)}</div></div>`;
const presets=(id,label,unit,values)=>field(id,label,unit).replace(/<\/div>$/, '')+`<div class="chips">${values.map(v=>`<button type="button" data-for="${id}" data-value="${fmt(v)}" aria-pressed="false">${fmt(v)} ${unit}</button>`).join('')}</div></div>`;
const notice=text=>`<p class="note">${icon('info',17)}<span>${text}</span></p>`;
const source=(url,text)=>`<a href="${url}" rel="noreferrer" target="_blank">${text}</a>`;
const units=['ng/dL','nmol/L','ng/mL','pg/mL','pmol/L'];
const tools=[
 {key:'testosterona',name:'Testosterona livre',sub:'Livre e biodisponível',short:'Exames',icon:'blood',kicker:'Exames laboratoriais',
 title:'Testosterona livre e biodisponível',intro:'Use os valores do seu exame para calcular as duas frações pelo método de Vermeulen.',
 fields:`<div class="fields first">${field('total','Testosterona total',['ng/dL','nmol/L'])}${field('shbg','SHBG','nmol/L')}${field('albumin','Albumina',['g/dL','g/L'])}</div>`,
 example:{total:'600',shbg:'35',albumin:'4,5'},btn:'Calcular',
 method:'O que significa cada fração?',
 detail:`<p>A testosterona livre circula sem ligação com proteínas. A biodisponível inclui a livre e a ligada à albumina. O restante está ligado à SHBG, proteína que transporta hormônios sexuais.</p><p>O modelo de Vermeulen estima as frações por equilíbrio de ligação. A estimativa pode perder precisão na gestação ou quando outros esteroides competem pela SHBG. Para interpretar seu exame, procure um profissional de saúde.</p><p>${source('https://issam.ch/freetesuit.html','Ver a fórmula e o exemplo da ISSAM')}</p>`},
 {key:'conversao',name:'Conversão hormonal',sub:'Unidades de testosterona',short:'Unidades',icon:'convert',kicker:'Unidades laboratoriais',
 title:'Conversor de testosterona',intro:'Confira o mesmo valor de testosterona em outra unidade de medida.',
 fields:`<div class="fields converter">${field('raw','Valor')}${optionField('from','De',units)}<button class="small-button swap" type="button" aria-label="Inverter unidades" title="Inverter unidades">${icon('convert',21)}</button>${optionField('to','Para',units,'nmol/L')}</div>`,
 example:{raw:'600'},btn:'Converter',method:'Como as unidades são convertidas?',
 detail:`<p>A equivalência usada é 1 nmol/L de testosterona para 28,84 ng/dL. Os fatores entre massa e quantidade de matéria mudam para outros hormônios. A ferramenta é exclusiva para testosterona.</p><p>${source('https://issam.ch/freetesuit.html','Consultar a equivalência da ISSAM')}</p>`},
 {key:'deficit',name:'Déficit calórico',sub:'Composição corporal',short:'Déficit',icon:'fire',kicker:'Composição corporal',
 title:'Estimativa de déficit calórico',intro:'Compare o percentual de gordura atual com o desejado, considerando seu gasto diário e o prazo.',
 fields:`<div class="fields">${field('weight','Peso atual','kg')}${field('tdee','Gasto diário (TDEE)','kcal')}${field('weeks','Prazo','semanas','','numeric')}${field('current','Gordura atual','%')}${field('target','Gordura desejada','%')}</div>`,
 example:{weight:'80',tdee:'2400',weeks:'12',current:'25',target:'21'},btn:'Calcular estimativa',method:'Quais são os limites da estimativa?',
 detail:`<p>A projeção mantém a massa magra constante. O peso estimado é a massa magra dividida pela fração de massa magra desejada. A diferença de peso é multiplicada por 7.700 kcal/kg e dividida pelo prazo em dias.</p><p>O gasto diário e a composição corporal mudam ao longo do tempo. A projeção é simplificada e não define uma dieta. Converse com um nutricionista para avaliar a meta.</p><p>${source('https://www.sciencedirect.com/science/article/pii/S0026049511003945','Entender as limitações do modelo estático')}</p>`},
 {key:'ciclo',name:'Calculadora de ciclo',sub:'Curvas de meia-vida',short:'Ciclo',icon:'curve',kicker:'Meia-vida',
 title:'Simulador hormonal',intro:'Compare a quantidade teórica restante ao longo dos dias. Informe a meia-vida de cada substância. O gráfico começa no dia zero.',
 fields:`<div id="series"></div><div class="addon"><button class="small-button more" type="button">${icon('plus')}Adicionar substância</button>${field('duration','Período do gráfico','dias','1 a 365','numeric')}</div>${notice('Modelo matemático de decaimento. A curva não mede níveis no sangue nem indica como usar substâncias.')}`,
 btn:'Calcular curva',method:'Como a curva é calculada?',
 detail:`<p>A cada meia-vida, resta metade da quantidade anterior. Somamos a contribuição de cada registro a partir do dia indicado. O dia 0 é o início da simulação. Cada ponto mostra o total teórico ao final do registro daquele dia.</p><p>O modelo simplificado pressupõe entrada instantânea e eliminação de primeira ordem. Absorção, interações e diferenças individuais ficam fora do cálculo. A categoria, o nome e o éster servem apenas para identificar a curva.</p><p>${source('https://www.sciencedirect.com/topics/medicine-and-dentistry/drug-half-life','Consultar o conceito de meia-vida')}</p>`},
 {key:'peptideos',name:'Peptídeos',sub:'Concentração e volume',short:'Peptídeos',icon:'pep',kicker:'Reconstituição',
 title:'Calculadora de peptídeos',intro:'Confira o volume correspondente a uma quantidade já prescrita. Verifique as unidades no rótulo e na prescrição.',
 fields:`<div class="fields double">${presets('mass','Conteúdo total do frasco','mg',[5,10,15,20,30,60])}${presets('volume','Volume final da solução','mL',[0.5,1,1.5,2,2.5,3])}${field('amount','Quantidade já prescrita','mcg')}${optionField('capacity','Capacidade da seringa U-100',[['','Selecione'],['0.3','0,3 mL (30)'],['0.5','0,5 mL (50)'],['1','1 mL (100)']])}</div>${notice('Use o volume final confirmado pelo profissional, que pode diferir do volume de diluente. A calculadora não determina dose nem orienta aplicação.')}`,
 btn:'Conferir volume',method:'Como conferir as unidades?',
 detail:`<p>Um miligrama (mg) equivale a 1.000 microgramas (mcg). A concentração é o conteúdo em mg dividido pelo volume final em mL. O volume calculado é a quantidade prescrita, convertida para mg, dividida pela concentração.</p><p>Na escala U-100, 100 corresponde a 1 mL. As divisões físicas variam entre modelos. A posição numérica na escala não expressa a potência do peptídeo. Não faça arredondamentos para encaixar o valor em uma divisão. Confirme a leitura e a compatibilidade com um farmacêutico.</p>`},
];
const fontProbe=document.createElement('span');
fontProbe.className='font-probe';
fontProbe.setAttribute('aria-hidden','true');
document.body.appendChild(fontProbe);
const adapt=()=>{
 document.documentElement.classList.toggle('large-text',parseFloat(getComputedStyle(document.documentElement).fontSize)>20);
};
adapt();
if('ResizeObserver' in window)new ResizeObserver(adapt).observe(fontProbe);
window.addEventListener('resize',adapt);
const menu=$('#site-menu');
document.addEventListener('click',e=>{if(!menu.contains(e.target)||e.target.closest('a'))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;$('summary',menu).focus()}});
document.addEventListener('focusin',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
const chartObservers=new WeakMap();
function detachChart(box){
 chartObservers.get(box)?.disconnect();
 chartObservers.delete(box);
}
const nav=$('#choices');
const panels=$('#tools');
let seriesId=0;
function addSeries(f){
 const list=$('#series',f);
 const n=++seriesId;
 const entry=document.createElement('fieldset');
 entry.setAttribute('aria-label','Substância '+n);
 entry.innerHTML=`<div class="addon"><strong>Substância ${n}</strong><button type="button" class="small-button remove" aria-label="Remover substância ${n}">${icon('x',16)} Remover</button></div>
 <div class="fields">
 ${optionField('cat'+n,'Categoria',['Geral','Hormônios e esteroides','Peptídeos','Fármacos e compostos','SARMs'])}
 ${field('name'+n,'Substância','','Nome opcional','text')}
 ${field('ester'+n,'Éster','','Se aplicável','text')}
 ${field('half'+n,'Meia-vida','dias')}
 ${field('qty'+n,'Quantidade',['mg','mcg'])}
 ${field('initial'+n,'Primeiro registro','dia','','numeric')}
 ${field('interval'+n,'Intervalo','dias','Se repetir','numeric')}
 ${field('count'+n,'Nº de registros','','','numeric')}</div>`;
 entry.dataset.series=n;
 list.append(entry);
 $('#interval'+n,entry).required=false;
 syncSeries(f);
 return entry;
}
function syncSeries(f){
 const count=$$('fieldset',f).length;
 $$('.remove',f).forEach(x=>x.hidden=count===1);
 $('.more',f).hidden=count>=5;
}
function sample(f,t){
 f.reset();
 hideResult(f);
 for(const id of Object.keys(t.example))$('#'+id,f).dataset.demo='true';
 for(const [k,v] of Object.entries(t.example))$('#'+k,f).value=v;
 f.dataset.sample='1';
 $('.input-info',f).textContent=t.key==='conversao'?'Valor de exemplo.':'Ao editar um campo, os outros valores de exemplo serão apagados.';
 calculate(f,t,false);
}
function clearError(f){
 const error=$('.error',f);
 error.hidden=true;
 error.textContent='';
 $$('[aria-invalid]',f).forEach(el=>{
   el.removeAttribute('aria-invalid');
   const refs=(el.getAttribute('aria-describedby')||'').split(' ').filter(id=>id&&id!==error.id);
   if(refs.length)el.setAttribute('aria-describedby',refs.join(' '));
   else el.removeAttribute('aria-describedby');
 });
}
function invalidField(f,el,message,bring){
 const err=$('.error',f), field=el?.closest('.field');
 if(field){
   field.appendChild(err);
   el.setAttribute('aria-invalid','true');
   const refs=[el.getAttribute('aria-describedby'),err.id].filter(Boolean);
   el.setAttribute('aria-describedby',refs.join(' '));
 }else $('.actions',f).before(err);
 err.hidden=false;
 err.textContent=message;
 if(bring){
   if(el)el.focus({preventScroll:true});
   (field||err).scrollIntoView({block:'nearest'});
 }
}
function hideResult(f){
 const box=$('.results',f.parentNode);
 detachChart(box);
 box.replaceChildren();
 clearError(f);
 $('.actions',f).before($('.error',f));
 $('.input-info',f).textContent='';
 $$('[data-demo]',f).forEach(x=>delete x.dataset.demo);
 f.dataset.sample='0';
 $$('.chips button',f).forEach(x=>x.setAttribute('aria-pressed',String($('#'+x.dataset.for,f).value.replace('.',',')===x.dataset.value)));
}
function choose(i){
 $$('.tab',nav).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 $$('.sheet',panels).forEach((el,j)=>el.hidden=i!==j);
}

function metric(key,num,unit,foot=''){
 return `<div class="metric"><div class="keyrow">${key}</div><div class="num">${num} <small>${unit}</small></div>${foot?'<div class="fine">'+foot+'</div>':''}</div>`;
}
function compare(a,b,other=''){return `<div class="compare"><div class="metrics">${a}${b}</div>${other}</div>`;}
function ring(pct,caption){
 const ticks=Array.from({length:60},(_,i)=>`<path transform="rotate(${6*i} 70 70)" d="M70 1v${i%5?3:5}" stroke="${i%5?'#5e594d':'#a29983'}"/>`).join('');
 return `<div class="ring" aria-hidden="true"><svg viewBox="0 0 140 140" fill="none">${ticks}<g stroke-width="9" transform="rotate(-90 70 70)"><circle cx="70" cy="70" r="55" stroke="#35332d"/><circle cx="70" cy="70" r="55" stroke="#e7c47f" pathLength="100" stroke-dasharray="${pct} 100"/></g></svg><span><strong>${caption==='do gasto'&&pct>=99.995?'&lt; 100':fmt(pct,2,2)}%</strong>${caption}</span></div>`;
}
const insight=txt=>`<p class="insight">${txt}</p>`;
const colors=['#f1cc82','#aac9ff','#7bd5ba','#e8aebf','#c4a6f9'];
function plot(series,days,width){
 const max=Math.max(...series.map(s=>Math.max(...s.values)));
 const pattern=['none','12 5','3 5','13 4 3 4','9 5 3 5 3 5'];
 const W=Math.max(216,Math.round(width-(width<520?34:56)));
 const H=W<430?195:225;
 const left=76, span=W-left-21, baseline=H-32;
 const x=d=>left+d/days*span, y=q=>baseline-q/max*(baseline-14);
 const axis=v=>{
   if(!v)return '0';
   const text=v.toLocaleString('pt-BR',{maximumSignificantDigits:3,useGrouping:false});
   return text.length<=7?text:v.toExponential(1).replace('.',',');
 };
 let chart='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Quantidade teórica restante em miligramas ao longo dos dias. Consulte os valores por dia abaixo.">';
 for(let j=0;j<=4;j++){
   const v=max*j/4;
   chart+='<path d="M'+left+' '+y(v)+'H'+x(days)+'" stroke="#44423a" stroke-dasharray="4 5"/><text x="'+(left-9)+'" y="'+(y(v)+4)+'" text-anchor="end">'+axis(v)+'</text>';
 }
 const nTicks=Math.max(2,Math.min(6,Math.floor(span/43)));
 const steps=Array.from({length:nTicks-1},(_,i)=>nTicks-i).find(n=>days%n===0)||Math.min(nTicks,days);
 for(let j=0;j<=steps;j++){
   const d=Math.round(j*days/steps);
   chart+='<text x="'+x(d)+'" y="'+(H-8)+'" text-anchor="middle">'+d+'</text>';
 }
 series.forEach(({values,half,first,interval,count},i)=>{
   let path='M'+x(0)+' '+y(values[0]);
   const samples=Math.max(1,Math.ceil(span/days/4));
   for(let d=1;d<=days;d++){
     const atEntry=d>=first&&d<=first+(count-1)*interval&&(d-first)%interval===0;
     for(let k=1;k<=samples;k++){
       const part=k/samples;
       const level=k===samples&&!atEntry?values[d]:values[d-1]*(2**(-part/half));
       path+=' L'+x(d-1+part).toFixed(3)+' '+y(level).toFixed(3);
     }
     if(atEntry)path+=' L'+x(d)+' '+y(values[d]);
   }
   chart+='<path d="'+path+'" fill="none" stroke="'+colors[i]+'" stroke-width="2.5" stroke-dasharray="'+pattern[i]+'" stroke-linejoin="round"/>';
 });
 chart+='<path class="cursor" data-start="'+left+'" data-span="'+span+'" d="M0 12V'+baseline+'" transform="translate('+x(days)+')" stroke="#eeece4" stroke-dasharray="4 4"/></svg>';
 return chart+'<label class="readout" for="day">Dia <strong>'+days+'</strong> de '+days+'</label><input type="range" id="day" class="timeline" min="0" max="'+days+'" step="1" value="'+days+'">'+
 series.map((s,i)=>'<div class="graphKey"><svg aria-hidden="true" width="34" height="12"><path d="M0 6H34" stroke-width="3" stroke="'+colors[i]+'" stroke-dasharray="'+pattern[i]+'"/></svg><span>'+safe(s.label)+'</span><b>'+fmt(s.values[days],5)+' mg</b></div>').join('')+
 insight('Eixo vertical em mg e horizontal em dias. Mova o controle para conferir o valor de cada curva.');
}

function calculate(f,t,bring){
 const box=$('.results',f.parentNode);
 const val=id=>$('#'+id,f).value.trim();
 const invalid=(id,message)=>{throw Object.assign(new RangeError(message),{field:id})};
 const num=(id,zero=false)=>{
   const label=$('label[for="'+id+'"]',f).textContent;
   if(!val(id))invalid(id,'Preencha o campo “'+label+'”.');
   if(/^[1-9]\d{0,2}\.\d{3}$/.test(val(id)))invalid(id,'Confirme o campo “'+label+'”. Escreva mil como 1000 e use vírgula para decimais.');
   const raw=val(id).replace(',','.');
   if(!/^(?:\d+|\d*\.\d+)$/.test(raw)||raw.length>14||!Number.isFinite(Number(raw)))invalid(id,'Confira o campo “'+label+'”. Use apenas números, sem separar os milhares.');
   const n=Number(raw);
   if(n===0&&!zero)invalid(id,'O campo “'+label+'” precisa ser maior que zero.');
   if($('#'+id,f).inputMode==='numeric'&&!Number.isInteger(n))invalid(id,'Informe um número inteiro para “'+label+'”.');
   return n;
 };
 let content='',title='Resultado',series;
 clearError(f);
 detachChart(box);
 box.replaceChildren();
 try{
   if(t.key==='testosterona'){
     const unit=val('totalU');
     const total=Lab.convert(num('total'),unit,'ng/dL');
     const shbg=num('shbg');
     const albumin=num('albumin')/(val('albuminU')==='g/L'?10:1);
     const r=Lab.testosterone(total,shbg,albumin);
     const output=v=>fmt(Lab.convert(v,'ng/dL',unit),unit==='ng/dL'?2:3,2);
     content=compare(metric('Testosterona livre',output(r.free),unit,fmt(r.freePct,2,2)+'% do total'),metric('Biodisponível',output(r.bio),unit,fmt(r.bioPct,2,2)+'% do total'),ring(r.bioPct,'Biodisponível'))+
     insight('A fração <b>biodisponível</b> inclui a testosterona livre e a ligada à albumina.');
   }else if(t.key==='conversao'){
     const from=val('from'),to=val('to'),input=num('raw',true);
     if(from===to)invalid('to','Escolha duas unidades diferentes para fazer a conversão.');
     content=compare(metric('Valor convertido',fmt(Lab.convert(input,from,to),6),to),metric('Valor original',fmt(input,8),from))+
     insight('Para testosterona, <b>1 '+from+'</b> equivale a <b>'+fmt(Lab.convert(1,from,to),8)+' '+to+'</b>.');
   }else if(t.key==='deficit'){
     const weight=num('weight'), tdee=num('tdee'), weeks=num('weeks');
     const r=Lab.deficit(weight,tdee,num('current'),num('target'),weeks);
     title='Estimativa teórica';
     content=compare(metric('Déficit médio',fmt(r.daily,2),'kcal/dia',(r.share>=99.995?'&lt; 100':fmt(r.share,2,2))+'% do gasto diário'),metric('Peso projetado',fmt(r.target,2),'kg','Diferença de '+fmt(r.loss,2)+' kg'),ring(r.share,'do gasto'))+
     insight('A estimativa mantém <b>'+fmt(r.lean,2)+' kg</b> de massa magra. '+(r.share>=25?'O cenário implica uma redução expressiva. ':'')+'O resultado não é uma meta de ingestão. Avalie o prazo com um nutricionista.');
   }else if(t.key==='ciclo'){
     const days=num('duration');
     if(days>365)invalid('duration','Escolha um período entre 1 e 365 dias.');
     series=$$('fieldset',f).map(fs=>{
       const n=fs.dataset.series,half=num('half'+n),first=num('initial'+n,true),count=num('count'+n);
       const interval=count===1&&!val('interval'+n)?1:num('interval'+n);
       const mg=num('qty'+n)/(val('qty'+n+'U')==='mcg'?1000:1);
       const label=[val('name'+n)||'Substância '+n,val('ester'+n),val('cat'+n)==='Geral'?'':val('cat'+n)].filter(Boolean).join(' · ');
       try{return {label,half,first,interval,count,values:Lab.curve(half,mg,first,interval,count,days)}}
       catch(err){if(err.field&&err.field!=='duration')err.field+=n;throw err}
     });
     title='Quantidade teórica restante';
     content=plot(series,days,box.clientWidth);
   }else{
     const mass=num('mass'),volume=num('volume'),amount=num('amount');
     if(!val('capacity'))invalid('capacity','Selecione a capacidade da seringa U-100.');
     const r=Lab.volume(mass,volume,amount,Number(val('capacity')));
     title='Conferência matemática';
     const exact=Math.abs(r.scale-Math.round(r.scale))<=Number.EPSILON*4*r.scale&&r.scale>=0.9999999999;
     content=compare(metric('Concentração',fmt(r.concentration,6),'mg/mL'),metric('Volume calculado',fmt(r.volume,8),'mL'))+
       insight((exact?'Equivalência numérica na escala U-100 <b>'+fmt(r.scale,6)+'</b>. A graduação física varia entre modelos.':'O valor não é inteiro na escala U-100. <b>Não arredonde.</b>')+' A escala não equivale a unidades de potência do peptídeo. Confirme o cálculo com um farmacêutico.');
   }
   box.innerHTML=`<div class="result-body"><div class="result-head"><h3>${title}</h3>${f.dataset.sample==='1'?'<span class="badge">Dados de exemplo</span>':''}</div>${content}</div>`;
   if(series){
     const slider=$('.timeline',box);
     if('ResizeObserver' in window){
       let lastWidth=box.clientWidth;
       const watch=new ResizeObserver(()=>{
         const width=box.clientWidth;
         if(!width||width===lastWidth||!box.contains(slider))return;
         lastWidth=width;
         const tmp=document.createElement('template');
         tmp.innerHTML=plot(series,Number(slider.max),width);
         const next=tmp.content.querySelector('.chart');
         const marker=next.querySelector('.cursor');
         marker.setAttribute('transform','translate('+(Number(marker.dataset.start)+Number(marker.dataset.span)*Number(slider.value)/Number(slider.max))+')');
         $('.chart',box).replaceWith(next);
       });
       watch.observe(box);
       chartObservers.set(box,watch);
     }
     slider.addEventListener('input',()=>{
       const d=Number(slider.value);
       $('.readout strong',box).textContent=d;
       const cursor=$('.cursor',box);
       cursor.setAttribute('transform','translate('+(Number(cursor.dataset.start)+Number(cursor.dataset.span)*d/Number(slider.max))+')');
       $$('.graphKey b',box).forEach((b,i)=>b.textContent=fmt(series[i].values[d],5)+' mg');
     });
   }
   if(bring){
     box.focus({preventScroll:true});
     const bounds=box.getBoundingClientRect();
     if(bounds.bottom>innerHeight-10||bounds.top<0)box.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   }
 }catch(err){
   if(!(err instanceof RangeError))throw err;
   invalidField(f,err.field?$('#'+err.field,f):null,err.message,bring);
 }
}
tools.forEach((t,i)=>{
 const button=document.createElement('button');
 button.type='button';
 button.className='tab';
 button.setAttribute('aria-controls',t.key);
 button.setAttribute('aria-label',t.name===t.short?t.name:t.name+' · '+t.short);
 button.innerHTML=icon(t.icon,24)+`<span class="long"><b>${t.name}</b><small>${t.sub}</small></span><b class="short">${t.short}</b>`+icon('next',16,'caret');
 nav.append(button);
 const panel=document.createElement('section');
 panel.className='sheet';
 panel.id=t.key;
 panel.setAttribute('aria-labelledby','title-'+t.key);
 panel.innerHTML=`<div class="kicker">${t.kicker}</div><h2 id="title-${t.key}">${t.title}</h2><p class="intro">${t.intro}</p>
 <form autocomplete="off" novalidate>${t.fields}
 <div class="input-info" role="status"></div>
 <div id="error-${t.key}" role="alert" class="error" hidden></div>
 <div class="actions"><button type="submit" class="btn primary">${icon(i===1?'convert':i===3?'curve':'calculator',19)}${t.btn}</button>
 <button type="button" class="small-button clear">${icon('refresh',17)}Limpar</button>
 ${t.example?'<button type="button" class="small-button example">'+icon('flask',17)+'Usar exemplo</button>':''}</div></form>
 <div class="results" role="region" aria-label="Resultado" aria-live="polite" tabindex="-1"></div>
 <details class="method"><summary>${icon('info')}${t.method}${icon('down')}</summary>${t.detail}</details>`;
 panels.append(panel);
 const f=$('form',panel);
 button.addEventListener('click',()=>choose(i));
 f.addEventListener('submit',e=>{e.preventDefault();calculate(f,t,true)});
 function changed(el){
   let message='';
   if(f.dataset.sample==='1'){
     const others=$$('[data-demo]',f).filter(x=>x!==el);
     others.forEach(x=>x.value='');
     if(others.length)message='Exemplo removido. Preencha os campos com seus próprios dados.';
   }
   if(el.matches('.unit select')){
     const attached=el.closest('.control').querySelector('input');
     if(attached.value){
       attached.value='';
       message='Unidade alterada. Informe o valor em '+el.value+'.';
     }
   }
   hideResult(f);
   if(message)$('.input-info',f).textContent=message;
   $('#erased').textContent='';
 }
 f.addEventListener('focusin',e=>{
   if(e.target.matches('input[data-demo]'))e.target.select();
 });
 f.addEventListener('input',e=>{if(e.target.matches('input'))changed(e.target)});
 f.addEventListener('change',e=>{if(e.target.matches('select'))changed(e.target)});
 f.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b||b.type==='submit')return;
   if(b.classList.contains('example')){sample(f,t);$('#erased').textContent='';return}
   if(b.classList.contains('remove')||b.classList.contains('clear'))hideResult(f);
   if(b.classList.contains('clear')){
     f.reset();
     if(i===3){seriesId=0;$('#series').replaceChildren();addSeries(f)}
     $('input',f).focus();
   }
   if(b.classList.contains('swap')){
     if(f.dataset.sample==='1')$('#raw').value='';
     const a=$('#from'),z=$('#to');
     [a.value,z.value]=[z.value,a.value];
   }
   if(b.classList.contains('more')){$('select',addSeries(f)).focus()}
   if(b.classList.contains('remove')){b.closest('fieldset').remove();syncSeries(f);$('.more',f).focus()}
   if(b.dataset.for)$('#'+b.dataset.for,f).value=b.dataset.value;
   $('#erased').textContent='';
   hideResult(f);
 });
 if(i===3)addSeries(f);
 if(i===0)sample(f,t);
});
function erase(){
 $$('.sheet form').forEach(f=>{hideResult(f);f.reset()});
 seriesId=0;
 $('#series').replaceChildren();
 addSeries($('#ciclo form'));
 $$('.method').forEach(el=>el.open=false);
}
const dialog=$('#ask-clear');
$('#clear-all').addEventListener('click',()=>dialog.showModal());
$('#cancel-clear').addEventListener('click',()=>dialog.close());
$('#confirm-clear').addEventListener('click',()=>{
 erase();dialog.close();
 $('#erased').textContent='Todos os campos foram limpos.';
});
window.addEventListener('pagehide',erase);
choose(0);
})();
