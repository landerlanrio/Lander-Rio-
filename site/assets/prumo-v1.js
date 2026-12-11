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
 const s=String(value).trim().replace(/\s/g,"");
 if(!s)return NaN;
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
  const name=raw.name.trim();
  if(!name||name.length>32||/[\u0000-\u001f\u007f]/.test(name)){fieldError(prefix+"-name","Use um nome de 1 a 32 caracteres.");invalid=true;}
  const row={name,basis:raw.basis,raw};
  ["price","net","serving","protein"].forEach(k=>{
   row[k]=parseNumber(raw[k]);
   if(!Number.isFinite(row[k])||row[k]<=0){fieldError(prefix+"-"+k,"Informe um número maior que zero.");invalid=true;}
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
function summary(){
 if(!current)return"";
 const head=origin==="example"?"EXEMPLO FICTÍCIO — calculadora educativa":"DADOS INFORMADOS — calculadora educativa";
 return["LANDERLAN PRUMO · Proteína na vida real",head,"",...current.map(r=>r.name+": "+money.format(r.cost25)+" por 25 g de proteína declarada; "+fmt.format(r.food25)+" g do produto/alimento. Base: "+bases[r.basis]+"."),"","25 g é unidade de comparação, não recomendação por refeição.","Método: preço × 25 ÷ [(peso líquido ÷ porção) × proteína da porção].","Compara custo informado. Não mede qualidade nutricional, segurança ou absorção. Frete e preparo não incluídos.","Ferramenta: https://landerrio.com.br/ferramentas/custo-da-proteina/"].join("\n");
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
 $("result-origin").textContent=origin==="example"?"Resultado de exemplo fictício":"Resultado dos valores informados";
 $("summary-preview").value=summary();$("results").hidden=false;$("action-status").textContent="";
}
function compare(focusError=true){const rows=readInputs(focusError);if(rows){render(rows);$("form-status").textContent="Comparação atualizada. Resultados disponíveis abaixo.";return true;}return false;}
function fill(rows){["a","b"].forEach((prefix,i)=>fields.forEach(k=>$(prefix+"-"+k).value=String(rows[i][k]??"")));}
function refreshSaved(){try{$("saved-banner").hidden=!localStorage.getItem(KEY);}catch(e){$("saved-banner").hidden=true;}}
function validStored(data){return data&&data.version===1&&Array.isArray(data.rows)&&data.rows.length===2&&data.rows.every(r=>r&&fields.every(k=>typeof r[k]==="string")&&r.name.length<=32&&Object.hasOwn(bases,r.basis))&&(data.origin==="example"||data.origin==="entered");}
$("compare-form").addEventListener("submit",e=>{e.preventDefault();if(compare())$("results-title").focus();});
$("compare-form").addEventListener("input",()=>{origin="entered";current=null;$("results").hidden=true;$("form-status").textContent="Valores alterados. Compare novamente para atualizar os resultados.";$("form-status").classList.remove("error");$("erase-status").textContent="";});
$("compare-form").addEventListener("change",()=>{origin="entered";current=null;$("results").hidden=true;$("form-status").textContent="Valores alterados. Compare novamente para atualizar os resultados.";$("erase-status").textContent="";});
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
 origin="entered";current=null;clearErrors();$("results").hidden=true;$("summary-preview").value="";$("results-grid").replaceChildren();$("form-status").textContent="";$("action-status").textContent="";$("saved-banner").hidden=true;
 $("erase-status").textContent=removed?"Campos e comparação salva apagados deste navegador.":"Campos limpos. O navegador bloqueou o acesso ao armazenamento; não foi possível confirmar a exclusão. Apague os dados do site nas configurações do navegador.";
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
refreshSaved();
compare(false);
})();
