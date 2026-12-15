(function(){
'use strict';
const data=window.LANDER_ENCICLOPEDIA;if(!data)return;
const items=data.items;
const grid=document.getElementById('catalog-grid');if(!grid)return;
const search=document.getElementById('search');const select=document.getElementById('selector');const filters=document.querySelectorAll('.filter');
const count=document.getElementById('result-count'),empty=document.getElementById('empty');const dock=document.getElementById('compare-dock');const selectedIds=new Set();
const comparePanel=document.getElementById('compare-view');const compareItems=document.getElementById('compare-items');
const originSelect=document.getElementById('lr-origin-filter');const clearSearch=document.getElementById('lr-clear-search');const compareText=document.getElementById('compare-text');const compareBtn=document.getElementById('show-compare');const clearBtn=document.getElementById('clear-compare');
count.setAttribute('aria-live','polite');let category='Todos';
function esc(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function plain(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function tag(item){return item.category==='Testosteronas'?'TESTOSTERONA':item.category==='Esteroides anabolizantes'?'ESTEROIDE ANABOLIZANTE':item.category.toUpperCase();}
function card(it){const sel=selectedIds.has(it.slug);return `<article class="card"><div class="tag">${esc(tag(it))}</div><span class="lr-evidence-tag" data-origin="${esc(it.evidenceGroup)}">${esc(it.evidenceOriginLabel)}</span><h3>${esc(it.name)}</h3><div class="subtitle">${esc(it.aliases.slice(0,3).join(' · '))}</div><div class="card-actions"><a href="./substancias/${encodeURIComponent(it.slug)}/" aria-label="Ver ficha completa de ${esc(it.name)}">Ver ficha completa ↗</a><button class="comparebutton" aria-label="${sel?'Remover da comparação':'Comparar'} ${esc(it.name)}" data-compare="${esc(it.slug)}" aria-pressed="${sel?'true':'false'}" type="button">${sel?'✓ Selecionado':'+ Comparar'}</button></div></article>`;}
function updateGrid(){let q=plain(search.value).trim().split(/\s+/).filter(Boolean);let subset=items.filter(it=> (category==='Todos'||it.category===category) && (!originSelect||originSelect.value==='todos'||it.evidenceGroup===originSelect.value) && q.every(word=>plain(it.name+' '+it.aliases.join(' ')+' '+it.category+' '+it.summary).includes(word)));subset.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));grid.innerHTML=subset.map(card).join('');count.textContent=String(subset.length);if(clearSearch)clearSearch.hidden=!search.value;empty.style.display=subset.length?'none':'block';}
function syncDock(){dock.dataset.selected=[...selectedIds].join(',');dock.classList.toggle('show',selectedIds.size>0);compareText.textContent=`${selectedIds.size}/2 substâncias selecionadas`;compareBtn.disabled=selectedIds.size!==2;}
function renderCompare(moveFocus=false){if(selectedIds.size!==2)return;let pair=[...selectedIds].map(id=>items.find(i=>i.slug===id));compareItems.innerHTML=pair.map(it=>`<article><span class="tag">${esc(it.category)}</span><h3>${esc(it.name)}</h3><dl><dt>Origem da informação</dt><dd>${esc(it.evidenceOriginLabel)}</dd><dt>Mecanismo</dt><dd>${esc(it.mechanism)}</dd><dt>Efeitos no esporte</dt><dd>${esc(it.effects)}</dd><dt>Principais riscos</dt><dd>${esc(it.risks)}</dd><dt>Evidência</dt><dd>${esc(it.level)}</dd></dl><a class="line-link" href="./substancias/${encodeURIComponent(it.slug)}/">Ver fontes e detalhes ↗</a></article>`).join('');comparePanel.classList.add('show');
 if(moveFocus){
  const title=comparePanel.querySelector('h2');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
 }
 comparePanel.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});}
// Só remova os parâmetros de uma busca importada. A digitação continua local.
function discardPreset(...keys){
 const url=new URL(location.href);
 if(!keys.some(key=>url.searchParams.has(key)))return;
 keys.forEach(key=>url.searchParams.delete(key));
 try{history.replaceState(history.state,'',url.href);}catch{/* Prévias locais podem bloquear a atualização da URL. */}
}
function setCategory(value){
 category=value;
 select.value=category;
 filters.forEach(button=>{
  const active=button.dataset.category===category;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active));
 });
}
function changeCategory(value){
 setCategory(value);
 discardPreset('categoria');
 updateGrid();
}
filters.forEach(button=>button.addEventListener('click',()=>changeCategory(button.dataset.category)));
select.addEventListener('change',()=>changeCategory(select.value));
search.addEventListener('input',()=>{discardPreset('q');updateGrid();});
originSelect?.addEventListener('change',()=>{discardPreset('origem');updateGrid();});
clearSearch?.addEventListener('click',()=>{
 search.value='';
 discardPreset('q');
 updateGrid();
 search.focus();
});
document.getElementById('lr-reset-filters')?.addEventListener('click',()=>{
 search.value='';
 setCategory('Todos');
 if(originSelect)originSelect.value='todos';
 discardPreset('q','categoria','origem');
 updateGrid();
 search.focus();
});
function cardButton(id){
 return Array.from(grid.querySelectorAll('[data-compare]')).find(button=>button.dataset.compare===id);
}
grid.addEventListener('click',event=>{
 const btn=event.target.closest('[data-compare]');
 if(!btn)return;
 const id=btn.dataset.compare;
 if(selectedIds.has(id))selectedIds.delete(id);
 else{
  if(selectedIds.size>=2)selectedIds.delete([...selectedIds][0]);
  selectedIds.add(id);
 }
 discardPreset('compare');
 comparePanel.classList.remove('show');
 updateGrid();
 syncDock();
 cardButton(id)?.focus({preventScroll:true});
});
compareBtn.addEventListener('click',()=>renderCompare(true));
clearBtn.addEventListener('click',()=>{
 const previous=[...selectedIds].at(-1);
 selectedIds.clear();
 discardPreset('compare');
 comparePanel.classList.remove('show');
 updateGrid();
 syncDock();
 const target=cardButton(previous)||search;
 target.focus({preventScroll:true});
 target.scrollIntoView({block:'center'});
});
const qs=new URLSearchParams(location.search);const preset=qs.get('q');if(preset){search.value=preset;}
const fromCategory=qs.get('categoria');
if(fromCategory&&[...select.options].some(option=>option.value===fromCategory))setCategory(fromCategory);
const fromOrigin=qs.get('origem');
if(fromOrigin&&originSelect&&[...originSelect.options].some(option=>option.value===fromOrigin))originSelect.value=fromOrigin;
const cp=qs.get('compare');
if(cp){
 cp.split(',').slice(0,2).forEach(id=>{if(items.some(it=>it.slug===id))selectedIds.add(id)});
 syncDock();
}
updateGrid();
if(selectedIds.size===2)renderCompare();
})();
