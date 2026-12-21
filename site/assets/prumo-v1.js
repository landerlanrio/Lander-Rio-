(function(){
"use strict";
const KEY="landerlan.prumo.v1";
const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2});
const money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const pct=new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1});
const bases={label:"Produto conforme vendido",raw:"Alimento cru",ready:"Alimento pronto",drained:"Alimento drenado"};
const examples=[{name:"Opção A",price:"120,00",net:"900",serving:"30",protein:"24",basis:"label"},{name:"Opção B",price:"140,00",net:"1000",serving:"30",protein:"20",basis:"label"}];
const fields=["name","price","net","serving","protein","basis"];
let current=null, origin="example";
function parseNumber(value){
 const s=String(value).trim();
 // Espaços de milhar só são válidos em grupos completos, como em 1 250,50.
 if(/^\d{1,3}(?:[ \u00A0\u202F]\d{3})+(?:[,.]\d+)?$/.test(s)){
  return Number(s.replace(/[ \u00A0\u202F]/g,"").replace(",","."));
 }
 if(/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(s))return Number(s.replace(/\./g,"").replace(",","."));
 if(/^\d+(?:[,.]\d+)?$/.test(s))return Number(s.replace(",","."));
 return NaN;
}
function clearErrors(){document.querySelectorAll(".field-error").forEach(el=>el.textContent="");document.querySelectorAll("[aria-invalid]").forEach(el=>el.removeAttribute("aria-invalid"));$("form-status").classList.remove("error");}
function fieldError(id,text){$(id).setAttribute("aria-invalid","true");$(id+"-error").textContent=text;}
function readInputs(focusError){
 clearErrors();let invalid=false;
 const rows=["a","b"].map(prefix=>{
  const raw={};fields.forEach(k=>raw[k]=$(prefix+"-"+k).value);
  const name=raw.name.trim()||(prefix==="a"?"Opção A":"Opção B");
  if(name.length>32||/[\u0000-\u001f\u007f]/.test(name)){fieldError(prefix+"-name","Use até 32 caracteres ou deixe em branco.");invalid=true;}
  const row={name,basis:raw.basis,raw};
  ["price","net","serving","protein"].forEach(k=>{
   row[k]=parseNumber(raw[k]);
   if(!Number.isFinite(row[k])||row[k]<=0){fieldError(prefix+"-"+k,"Use um número positivo, como 12 ou 12,50.");invalid=true;}
   else if(row[k]>100000){fieldError(prefix+"-"+k,"Use um valor de até 100.000.");invalid=true;}
   else if(row[k]<0.01){fieldError(prefix+"-"+k,"Use um valor de pelo menos 0,01.");invalid=true;}
  });
  if(Number.isFinite(row.protein)&&Number.isFinite(row.serving)&&row.protein>row.serving){fieldError(prefix+"-protein","A proteína não pode superar o peso da porção.");invalid=true;}
  if(Number.isFinite(row.net)&&Number.isFinite(row.serving)&&row.serving>row.net){fieldError(prefix+"-serving","A porção não pode superar o peso líquido informado.");invalid=true;}
  if(!Object.hasOwn(bases,row.basis)){row.basis="label";raw.basis="label";}
  return row;
 });
 if(invalid){current=null;$("results").hidden=true;$("form-status").textContent="Revise os campos indicados para comparar.";$("form-status").classList.add("error");if(focusError)document.querySelector("[aria-invalid=true]")?.focus();return null;}
 return rows;
}
function makeEl(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function calculate(rows){return rows.map(row=>({...row,totalProtein:row.net/row.serving*row.protein,cost25:row.price*25/(row.net/row.serving*row.protein),food25:25*row.serving/row.protein}));}
// Compare package prices against the full-precision cost, before formatting BRL.
function breakEven(){
 const [a,b]=current;
 const first=a.cost25>b.cost25;
 const [target,reference]=first?[a,b]:[b,a];
 const price=reference.price*target.totalProtein/reference.totalProtein;
 const amount=price<0.01?"menos de R$ 0,01":"cerca de "+money.format(price);
 const other=first?"segunda":"primeira";
 return "Para igualar o custo por 25 g da "+other+" opção, a "+(first?"primeira":"segunda")+" embalagem teria de custar "+amount+".";
}
function summary(){
 if(!current)return"";
 const head=origin==="example"?"EXEMPLO FICTÍCIO — calculadora educativa":"DADOS INFORMADOS — calculadora educativa";
 return["LANDERLAN PRUMO · Proteína na vida real",head,"",...current.map(r=>r.name+": "+money.format(r.cost25)+" por 25 g de proteína declarada; "+fmt.format(r.food25)+" g do produto/alimento. Base: "+bases[r.basis]+"."),"","Preço de empate. "+breakEven(),"","25 g é unidade de comparação, não recomendação por refeição.","Método: preço × 25 ÷ [(peso líquido ÷ porção) × proteína da porção].","Compara custo informado. Não mede qualidade nutricional, segurança ou absorção. Frete e preparo não incluídos.","Ferramenta: https://landerrio.com.br/ferramentas/custo-da-proteina/"].join("\n");
}
function render(rows){
 current=calculate(rows);
 const min=Math.min(...current.map(r=>r.cost25)),max=Math.max(...current.map(r=>r.cost25));
 const close=money.format(min)===money.format(max);
 const grid=$("results-grid");grid.replaceChildren();
 current.forEach((r,index)=>{
  const low=!close&&r.cost25===min;
  const card=makeEl("article","result-card"+(low?" is-lower":""));card.id="result-"+index;card.dataset.cost25=String(r.cost25);
  const top=makeEl("div","result-top");top.append(makeEl("h3","result-name",r.name));if(low)top.append(makeEl("span","result-badge","Menor custo informado"));card.append(top,makeEl("p","result-basis",bases[r.basis]),makeEl("p","result-price",money.format(r.cost25)),makeEl("p","result-unit","por 25 g de proteína declarada"));
  const dl=makeEl("dl","result-detail");
  [["Quantidade do produto",fmt.format(r.food25)+" g"],["Proteína na embalagem",fmt.format(r.totalProtein)+" g"]].forEach(([title,val])=>{const d=makeEl("div");d.append(makeEl("dt",null,title),makeEl("dd",null,val));dl.append(d);});
  card.append(dl);grid.append(card);
 });
 const low=current.find(r=>r.cost25===min),high=current.find(r=>r.cost25===max);
 $("insight").textContent=close?"Os custos são equivalentes na precisão de centavos exibida.":low.name+" custa "+(max-min<0.005?"menos de R$ 0,01":money.format(max-min))+" a menos por 25 g de proteína: "+pct.format((max-min)/max*100)+"% menos que "+high.name+", pelos dados informados.";
 $("break-even").textContent=breakEven();
 $("result-origin").textContent=origin==="example"?"Resultado de exemplo fictício":"Resultado dos valores informados";
 $("summary-preview").value=summary();$("results").hidden=false;$("action-status").textContent="";
}
function compare(focusError=true){const rows=readInputs(focusError);if(rows){render(rows);$("form-status").textContent="Comparação atualizada. Resultados disponíveis abaixo.";return true;}return false;}
function fill(rows){["a","b"].forEach((prefix,i)=>fields.forEach(k=>$(prefix+"-"+k).value=String(rows[i][k]??"")));}
// Price history is independent of the optional, restorable label snapshot.
// Each entry holds the local calendar day and four monetary values in cents.
const HISTORY="landerlan.prumo.prices.v1",LIMIT=12;
function cents(n){return Number(money.format(n).replace(/[^0-9]/g,""));}
function snapshot(){
 if(!current||origin!=="entered")return null;
 const d=new Date(),day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
 return {day,prices:current.map(x=>cents(x.price)),costs:current.map(x=>cents(x.cost25))};
}
function readHistory(){
 const value=localStorage.getItem(HISTORY);
 if(value===null)return [];
 const rows=JSON.parse(value);
 const pair=(v,max,min=0)=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isSafeInteger(n)&&n>=min&&n<=max);
 if(!Array.isArray(rows)||rows.length>LIMIT||!rows.every(r=>r&&Object.keys(r).length===3&&
    typeof r.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&new Date(r.day).toISOString().startsWith(r.day)&&
    pair(r.prices,10000000,1)&&pair(r.costs,25000000000)))throw Error("invalid");
 return rows;
}
function showHistory(message="",selection=0){
 const area=$("history-view"),select=$("history-select"),grid=$("history-grid"),status=$("history-status");
 const now=snapshot();
 $("history-add").disabled=!now;
 area.hidden=true;grid.replaceChildren();select.replaceChildren();
 let list;
 try{list=readHistory();}
 catch(e){
  $("history-clear").hidden=false;
  status.textContent=message||"Não foi possível ler o histórico. Você ainda pode comparar preços e copiar o resumo.";
  return;
 }
 $("history-clear").hidden=!list.length;
 const latest=now||list[0],options=now?list:list.slice(1);
 status.textContent=message||(!now?"Preencha seus valores e compare para adicionar preços.":"Escolha Adicionar para guardar os preços desta comparação.");
 if(!list.length)return;
 // When the active result was just saved, avoid comparing the same pair to itself.
 const same=now&&JSON.stringify(now)===JSON.stringify(list[0]);
 const choices=same&&list.length>1?list.slice(1):options;
 const formatDay=entry=>entry.day.split("-").reverse().join("/");
 const selected=choices[selection]||choices[0];
 area.hidden=false;
 select.parentElement.hidden=!choices.length||!!same&&list.length===1;
 choices.forEach((item,i)=>{
  const option=makeEl("option",null,formatDay(item)+" · "+(list.length-list.indexOf(item))+" de "+list.length);
  option.value=String(i);select.append(option);
 });
 if(choices.length)select.value=String(Math.max(0,choices.indexOf(selected)));
 const brl=value=>money.format(value/100);
 const change=(a,b)=>a===b?"sem alteração":brl(Math.abs(a-b))+(a>b?" a mais":" a menos");
 for(const i of [0,1]){
  const card=makeEl("article","result-card");
  const heading=(i?"B":"A")+" · "+(now&&!same?"Atual":formatDay(latest));
  card.append(makeEl("h3","result-name",heading),makeEl("p","result-price",brl(latest.costs[i])),makeEl("p","result-unit","por 25 g de proteína"));
  const details=makeEl("dl","result-detail");
  for(const [label,key] of [["Embalagem","prices"],["Por 25 g","costs"]]){
   const cell=makeEl("div");
   cell.append(makeEl("dt",null,label),makeEl("dd",null,brl(latest[key][i])));
   if(selected&&selected!==latest&&!(same&&list.length===1)){
    cell.append(makeEl("dt",null,"Antes "+brl(selected[key][i])),makeEl("dd",null,change(latest[key][i],selected[key][i])));
   }
   details.append(cell);
  }
  card.append(details);grid.append(card);
 }
}
function removeHistory(){
 try{localStorage.removeItem(HISTORY);return localStorage.getItem(HISTORY)===null;}
 catch(e){return false;}
}
$("history-add").addEventListener("click",()=>{
 const item=snapshot();if(!item)return;
 try{
  const rows=readHistory();
  if(JSON.stringify(rows[0])===JSON.stringify(item)){showHistory("Estes preços já são o registro mais recente de hoje.");return;}
  const data=JSON.stringify([item,...rows].slice(0,LIMIT));
  localStorage.setItem(HISTORY,data);
  if(localStorage.getItem(HISTORY)!==data)throw Error("storage");
  showHistory("Preços guardados neste navegador. "+Math.min(rows.length+1,LIMIT)+" de "+LIMIT+" registros.");
 }catch(e){showHistory("Não foi possível salvar. Confira o espaço e as permissões do navegador. O cálculo continua disponível.");}
});
$("history-clear").addEventListener("click",()=>{
 const removed=removeHistory();
 showHistory(removed?"Histórico de preços apagado.":"Não foi possível confirmar a exclusão do histórico neste navegador.");
 if(removed)$("history-title").focus();
});
$("history-select").addEventListener("change",()=>showHistory("",Number($("history-select").value)));
function refreshSaved(){try{$("saved-banner").hidden=!localStorage.getItem(KEY);}catch(e){$("saved-banner").hidden=true;}}
function validStored(data){return data&&data.version===1&&Array.isArray(data.rows)&&data.rows.length===2&&data.rows.every(r=>r&&fields.every(k=>typeof r[k]==="string")&&r.name.length<=32&&Object.hasOwn(bases,r.basis))&&(data.origin==="example"||data.origin==="entered");}
$("compare-form").addEventListener("submit",e=>{e.preventDefault();if(compare())$("results-title").focus();});
$("compare-form").addEventListener("input",()=>{origin="entered";current=null;$("results").hidden=true;$("form-status").textContent="Valores alterados. Compare novamente para atualizar os resultados.";$("form-status").classList.remove("error");$("erase-status").textContent="";});
$("compare-form").addEventListener("change",()=>{
 // Enter can submit before a focused input emits its final change on blur.
 if(current&&current.every((r,i)=>fields.every(k=>r.raw[k]===$((i?"b":"a")+"-"+k).value)))return;
 origin="entered";current=null;$("results").hidden=true;$("form-status").textContent="Valores alterados. Compare novamente para atualizar os resultados.";$("erase-status").textContent="";});
$("examples").addEventListener("click",()=>{origin="example";fill(examples);clearErrors();compare(false);$("erase-status").textContent="";});
$("save").addEventListener("click",()=>{
 if(!current)return;
 const data={version:1,origin,savedAt:new Date().toISOString(),rows:current.map(r=>({...r.raw}))};
 try{localStorage.setItem(KEY,JSON.stringify(data));if(localStorage.getItem(KEY)!==JSON.stringify(data))throw Error("storage");$("action-status").textContent="Comparação salva apenas neste navegador. Você pode voltar e carregar os valores.";refreshSaved();}
 catch(e){$("action-status").textContent="O navegador bloqueou o armazenamento. Você ainda pode copiar o resumo ou baixar o cartão.";}
});
$("restore").addEventListener("click",()=>{
 try{const data=JSON.parse(localStorage.getItem(KEY));if(!validStored(data))throw Error("invalid");fill(data.rows);origin=data.origin;if(compare()){$("form-status").textContent="Comparação salva carregada neste aparelho. Atualize os preços quando precisar.";$("erase-status").textContent="";}}
 catch(e){$("form-status").textContent="Não foi possível carregar a comparação salva. Você pode apagar os dados e usar o exemplo.";$("form-status").classList.add("error");}
});
$("erase").addEventListener("click",()=>{
 let removed=true;try{localStorage.removeItem(KEY);removed=!localStorage.getItem(KEY);}catch(e){removed=false;}
 ["a","b"].forEach(prefix=>fields.forEach(k=>$(prefix+"-"+k).value=k==="basis"?"label":""));
 removed=removeHistory()&&removed;origin="entered";current=null;clearErrors();$("results").hidden=true;$("summary-preview").value="";$("results-grid").replaceChildren();$("form-status").textContent="";$("action-status").textContent="";$("saved-banner").hidden=true;
 $("insight").textContent="";$("break-even").textContent="";
 $("erase-status").textContent=removed?"Campos, comparação e histórico apagados deste navegador.":"Campos limpos. O navegador bloqueou o acesso ao armazenamento; não foi possível confirmar a exclusão. Apague os dados do site nas configurações do navegador.";
});
$("copy-link").addEventListener("click",async()=>{
 const link=document.querySelector('link[rel="canonical"]').href;
 const status=$("action-status");
 try{
  await navigator.clipboard.writeText(link);
  status.textContent="Link da calculadora copiado, sem os seus dados.";
 }catch(e){
  const input=makeEl("input");
  input.type="text";input.readOnly=true;input.value=link;
  input.setAttribute("aria-label","Link da calculadora sem os seus dados");
  status.replaceChildren("Copie o link selecionado abaixo.",input);
  input.focus();input.select();
 }
});
$("copy").addEventListener("click",async()=>{
 if(!current)return;const text=summary();$("summary-preview").value=text;
 try{if(!navigator.clipboard||!window.isSecureContext)throw Error("clipboard");await navigator.clipboard.writeText(text);$("action-status").textContent="Resumo copiado. Você escolhe onde compartilhar.";}
 catch(e){const preview=$("summary-preview");preview.closest("details").open=true;preview.focus();preview.select();let success=false;try{success=document.execCommand("copy");}catch(err){}$("action-status").textContent=success?"Resumo copiado. Você escolhe onde compartilhar.":"Selecione e copie o texto na prévia abaixo. O navegador bloqueou a cópia automática.";}
});
function escapeXML(text){return String(text).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[ch]));}
function svgCard(){
 const e=escapeXML;
 const rows=current.map((r,i)=>{
  const y=400+i*310;
  const price=money.format(r.cost25);
  const fontSize=price.length>14?52:74;
  return '<rect x="72" y="'+y+'" width="936" height="280" fill="#101011"/><rect x="72" y="'+y+'" width="7" height="280" fill="#D6A84A"/><text x="110" y="'+(y+48)+'" font-size="26" font-weight="700" textLength="'+(r.name.length>25?830:Math.max(100,r.name.length*15))+'" lengthAdjust="spacingAndGlyphs" fill="#F5F1E8">'+e(r.name)+'</text><text x="110" y="'+(y+143)+'" font-size="'+fontSize+'" font-weight="800" fill="#F5F1E8">'+e(price)+'</text><text x="110" y="'+(y+184)+'" font-size="25" fill="#F5F1E8">por 25 g de proteína declarada</text><text x="110" y="'+(y+236)+'" font-size="22" fill="#C6C1B7">'+e(fmt.format(r.food25))+' g do produto · '+e(bases[r.basis])+'</text>';
 }).join("");
 const type=origin==="example"?"EXEMPLOS E PREÇOS FICTÍCIOS":"DADOS INFORMADOS";
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><title>Landerlan PRUMO — comparação de custo por 25 gramas de proteína</title><desc>'+e(summary())+'</desc><rect width="1080" height="1350" fill="#F5F1E8"/><g font-family="Arial, sans-serif"><text x="72" y="72" font-size="25" font-weight="800" fill="#101011">LANDERLAN RIO</text><text x="1008" y="72" text-anchor="end" font-size="25" font-weight="800" fill="#101011">PRUMO</text><line x1="72" y1="99" x2="1008" y2="99" stroke="#101011" stroke-width="3"/><text x="72" y="169" font-size="18" letter-spacing="2" fill="#514B40">PROTEÍNA NA VIDA REAL</text><text x="68" y="255" font-size="76" font-weight="900" letter-spacing="-3" fill="#101011">25 G DE PROTEÍNA.</text><text x="68" y="332" font-size="76" font-weight="900" letter-spacing="-3" fill="#101011">QUANTO CUSTAM?</text><rect x="72" y="356" width="936" height="29" fill="#D6A84A"/><text x="86" y="377" font-size="17" font-weight="700" fill="#101011">CALCULADORA EDUCATIVA · '+type+'</text>'+rows+'<text x="72" y="1051" font-size="21" font-weight="700" fill="#101011">25 g é uma unidade de comparação.</text><text x="72" y="1082" font-size="21" fill="#101011">Não é recomendação por refeição.</text><text x="72" y="1132" font-size="19" fill="#514B40">Método: preço × 25 ÷ [(peso ÷ porção) × proteína da porção].</text><text x="72" y="1165" font-size="19" fill="#514B40">Use peso, preço e composição na mesma base de preparo.</text><text x="72" y="1198" font-size="19" fill="#514B40">Frete e preparo não incluídos. Sem conversão de cru para cozido.</text><line x1="72" y1="1231" x2="1008" y2="1231" stroke="#A6A39B"/><text x="72" y="1268" font-size="18" fill="#514B40">Custo informado não mede qualidade nutricional, segurança</text><text x="72" y="1295" font-size="18" fill="#514B40">ou absorção. A escolha é sua.</text><text x="72" y="1322" font-size="17" fill="#514B40">landerrio.com.br/ferramentas/custo-da-proteina/</text></g></svg>';
}
$("download").addEventListener("click",()=>{
 if(!current)return;
 try{const blob=new Blob([svgCard()],{type:"image/svg+xml;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="landerlan-prumo-comparacao.svg";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$("action-status").textContent="Cartão SVG preparado para download, com identificação da calculadora e método.";}
 catch(e){$("action-status").textContent="Não foi possível gerar o cartão neste navegador. Você pode copiar o resumo.";}
});
$("download-png").addEventListener("click",async()=>{
 if(!current)return;
 const button=$("download-png");button.disabled=true;
 try{
  const img=new Image();img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svgCard());
  await img.decode();
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("canvas");
  ctx.drawImage(img,0,0,1080,1350);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  if(!blob)throw Error("png");
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="landerlan-prumo-comparacao.png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  $("action-status").textContent="Cartão PNG preparado para download. Você escolhe onde compartilhar.";
 }catch(e){$("action-status").textContent="Não foi possível gerar o PNG neste navegador. Baixe o SVG ou copie o resumo.";}
 finally{button.disabled=false;}
});
$("compare-fields").disabled=false;
const fresh=$("start-empty"), resultLink=$("to-result");
fresh.hidden=false;
fresh.onclick=()=>{
 clearErrors();
 fill([{basis:"label"},{basis:"label"}]);
 $("a-price").dispatchEvent(new Event("input",{bubbles:true}));
 $("form-status").textContent="Preencha os dois rótulos. O exemplo pode ser restaurado abaixo.";
 $("a-price").focus();
};
$("price-history").hidden=false;
$("history-title").setAttribute("tabindex","-1");
window.addEventListener("storage",event=>{if(event.key===HISTORY||event.key===null)showHistory();});
function progress(){
 showHistory();
 const ready=!$("results").hidden;
 resultLink.toggleAttribute("hidden",!ready);
 const active=ready&&origin!=="example"?resultLink:$("pr-steps").firstElementChild;
 for(const link of $("pr-steps").children)if(link===active)link.setAttribute("aria-current","step");else link.removeAttribute("aria-current");
}
new MutationObserver(progress).observe($("results"),{attributes:true,attributeFilter:["hidden"]});
progress();
refreshSaved();
compare(false);
})();
