(()=>{
'use strict'
const host=document.getElementById('lander-news'),root=host.attachShadow({mode:'open'})
root.append(document.getElementById('ln').content.cloneNode(true))
const $=id=>root.getElementById(id),grid=$('grid'), key='lander-news-salvas-pt-v2'
const seed={"version":2,"language":"pt-BR","checkedAt":1797798777819,"attemptedAt":1797798777819,"items":[{"link":"https://www.olimpiadatododia.com.br/atletismo/784807-davi-gabriel-5-km-dublin/","title":"Aos 18 anos, Davi Gabriel vence os 5 km em Dublin com ampla vantagem","description":"Capixaba completa a prova de marcha atlética em 21min47s e termina quase dois minutos à frente do segundo colocado.","source":"otd","published":1797793758000,"author":"Fernando Gavini","category":"Atletismo","art":4,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false},{"link":"https://correrporprazer.com/2026/12/treino-para-10-km-dicas/","title":"Treino para 10 km: oito dicas para quem já corre 5 km","description":"Treino para 10 km: oito conselhos e um plano de oito semanas para quem já corre 5 km e quer duplicar a distância sem lesões nem pressas.","source":"cpp","published":1797791520000,"author":"Correr Por Prazer","category":"Corrida","art":0,"tags":["Mundo","Treino"],"publisher":"Correr por Prazer","translated":false},{"link":"https://fitnessvolt.com/devon-larratt-sweeps-kamil-jablonski-left-handed-east-vs-west-28-rematch/","title":"Devon Larratt vence Kamil Jablonski por 4 x 0 na revanche com o braço esquerdo no East vs West 28","description":"Devon Larratt fez questão de não dar a Kamil Jablonski nenhuma chance de vencer uma rodada.","source":"volt","published":1797777878000,"author":"Vedad Tabakovic","category":"Força","art":2,"tags":["Mundo"],"publisher":"Fitness Volt","translated":true},{"link":"https://www.olimpiadatododia.com.br/atletismo/784555-caio-bonfim-bronze-maratona-dublin/","title":"Caio Bonfim conquista bronze em estreia na maratona do circuito mundial","description":"Campeão mundial dos 20 km da marcha atlética, brasileiro termina em terceiro lugar na prova disputada em Dublin, na Irlanda.","source":"otd","published":1797775995000,"author":"Guilherme Silva","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false},{"link":"https://correrporprazer.com/2026/12/recuperacao-na-corrida-erros-comuns/","title":"Recuperação na corrida: os três erros mais comuns","description":"Recuperação na corrida: especialistas explicam os três erros mais comuns dos amadores, se deves confiar no relógio e como usar dez minutos livres.","source":"cpp","published":1797684300000,"author":"Correr Por Prazer","category":"Corrida","art":7,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false},{"link":"https://www.esportelandia.com.br/fisiculturismo/medida-antebraco-do-ramon-dino/","title":"Antebraço do Ramon Dino: quantos centímetros tem e por que é tão grande","description":"A medida do antebraço do Ramon Dino, campeão do Mr. Olympia 2025 na categoria Classic Physique e terceiro colocado em 2026, foi recentemente revelada de forma completamente oficial.","source":"bb","published":1797683674000,"author":"Gustavo Gama","category":"Força","art":8,"tags":["Brasil"],"publisher":"Esportelândia","translated":false},{"link":"https://fitnessvolt.com/jay-cutler-reveals-inner-thigh-sweep-workout/","title":"Jay Cutler revela seu treino para a parte interna da coxa e compartilha dicas de posicionamento dos pés para agachamento","description":"Cutler explicou como a flexão de pernas e os agachamentos podem ajudar a maximizar os ganhos na parte inferior do corpo.","source":"volt","published":1797624324000,"author":"Doug Murray","category":"Força","art":8,"tags":["Mundo","Treino"],"publisher":"Fitness Volt","translated":true},{"link":"https://webrun.com.br/puma-patrocina-meia-maratona-internacional-de-sao-paulo-2027/","title":"Puma é a nova Marca Esportiva Oficial da 20ª Meia Maratona Internacional de São Paulo 2027","description":"A Puma e a Yescom anunciam oficialmente o patrocínio para a edição de 2027 da Meia Maratona Internacional de São Paulo.","source":"web","published":1797602671000,"author":"Redação Webrun","category":"Corrida","art":7,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://webrun.com.br/confira-dez-frutas-que-mais-saciam-a-fome-2/","title":"Confira dez frutas que mais saciam a fome","description":"Quem se preocupa em ter uma alimentação saudável e gosta de fugir dos industrializados, deve se programar com antecedência para não atacar um pacote de bolachas quando bate aquela fome entre as refeições.","source":"web","published":1797598800000,"author":"Redação Webrun","category":"Nutrição","art":3,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://webrun.com.br/torci-o-pe-e-agora-2/","title":"Torci o pé e agora? Veja os primeiros cuidados a se tomar","description":"Nem é preciso ser corredor para estar sujeito à torção de tornozelo.","source":"web","published":1797596700000,"author":"Carolina Abrantes","category":"Corrida","art":0,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://webrun.com.br/daniel-krutman-ceo-da-ticket-sports-lanca-estudo-com-12-tendencias-que-devem-movimentar-o-mercado-esportivo-em-2027/","title":"Daniel Krutman, CEO da Ticket Sports, lança estudo com 12 tendências que devem movimentar o mercado esportivo em 2027","description":"O mercado esportivo está passando por transformações que vão muito além das modalidades e dos eventos.","source":"web","published":1797595620000,"author":"Redação Webrun","category":"Mercado","art":8,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://correrporprazer.com/2026/12/voltar-a-correr-depois-pausa/","title":"Voltar a correr após uma pausa: oito conselhos para recomeçar","description":"Quer voltar a correr depois de uma paragem?","source":"cpp","published":1797583980000,"author":"Correr Por Prazer","category":"Corrida","art":0,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false},{"link":"https://webrun.com.br/brooks-running-inaugura-sua-primeira-pop-up-store-em-sao-paulo/","title":"Brooks Running inaugura sua primeira pop-up store em São Paulo","description":"A Brooks Running, marca americana especializada em corrida, inaugura nesta quinta-feira (17) sua primeira pop-up store do Brasil na Vila Mariana, em São Paulo.","source":"web","published":1797550440000,"author":"Redação Webrun","category":"Corrida","art":7,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://webrun.com.br/fotop-projeta-55-milhoes-de-fotos-na-sao-silvestre/","title":"Fotop projeta 5,5 milhões de fotos na São Silvestre, com time de 210 fotógrafos","description":"Em 2026, a Corrida Internacional de São Silvestre chega à sua 101ª edição, marcando o início de um novo século de história de uma das provas mais tradicionais do Brasil.","source":"web","published":1797549360000,"author":"Redação Webrun","category":"Corrida","art":7,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://webrun.com.br/subida-da-brigadeiro-como-enfrentar-o-trecho-mais-temido-da-sao-silvestre/","title":"Subida da Brigadeiro: como enfrentar o trecho mais temido da São Silvestre","description":"Quem já correu a São Silvestre sabe que o maior desafio ainda está por vir.","source":"web","published":1797512049000,"author":"Redação Webrun","category":"Corrida","art":0,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://webrun.com.br/treinos-que-mais-queimam-calorias/","title":"Os treinos que mais queimam calorias para quem quer emagrecer","description":"Queimar calorias são fundamentais para as pessoas que querem emagrecer e perder os quilinhos que estão sobrando.","source":"web","published":1797510300000,"author":"Redação Webrun","category":"Corrida","art":0,"tags":["Brasil","Treino"],"publisher":"Webrun","translated":false},{"link":"https://correrporprazer.com/2026/12/subidas-na-passadeira-treino/","title":"Subidas na passadeira: o treino para passar o topo a ritmo de prova","description":"Subidas na passadeira: o treino da treinadora Holly Benner para ganhar força e aprender a passar o topo das subidas a ritmo de prova.","source":"cpp","published":1797510180000,"author":"Correr Por Prazer","category":"Força","art":8,"tags":["Mundo","Treino"],"publisher":"Correr por Prazer","translated":false},{"link":"https://webrun.com.br/cansaco-de-fim-de-ano-ou-falta-de-vitaminas/","title":"Cansaço de fim de ano ou falta de vitaminas? Entenda como diferenciar os sintomas","description":"Com a chegada do fim do ano, o cansaço excessivo, a dificuldade de concentração e até alterações no humor tornam-se queixas frequentes.","source":"web","published":1797508440000,"author":"Redação Webrun","category":"Corrida","art":0,"tags":["Brasil"],"publisher":"Webrun","translated":false},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/como-se-preparar-hoje-para-envelhecer-com-autonomia-e-saude/","title":"Como se preparar hoje para envelhecer com autonomia e saúde","description":"A reserva funcional construída hoje, com movimento, sono, nutrição e vínculos sociais, ajuda a envelhecer com autonomia, explica o professor Mauro Guiselini.","source":"fit","published":1797508039000,"author":"Edinei Knop","category":"Recuperação","art":5,"tags":["Brasil"],"publisher":"Fitness Brasil","translated":false},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/maior-volume-de-exercicios-amplia-beneficios-cardiovasculares-diz-estudo/","title":"Maior volume de exercícios amplia benefícios cardiovasculares, diz estudo","description":"Cumprir a recomendação mínima da OMS, de 150 minutos por semana, já reduz o risco cardiovascular — mas fazer mais pode ser ainda melhor.","source":"fit","published":1797415200000,"author":"Edinei Knop","category":"Treino","art":8,"tags":["Brasil","Treino"],"publisher":"Fitness Brasil","translated":false},{"link":"https://correrporprazer.com/2026/12/exercicios-com-halteres-corredores/","title":"Exercícios com halteres: 5 propostas para correr mais forte","description":"Exercícios com halteres para corredores: cinco movimentos simples para ganhar força, estabilidade e melhor postura.","source":"cpp","published":1797409800000,"author":"Correr Por Prazer","category":"Corrida","art":0,"tags":["Mundo","Treino"],"publisher":"Correr por Prazer","translated":false},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/wellhub-continua-a-fortalecer-sua-rede-em-minas-gerais-com-parceria-exclusiva-com-a-contorno-do-corpo/","title":"Wellhub continua a fortalecer sua rede em Minas Gerais com parceria exclusiva com a Contorno do Corpo","description":"Acordo amplia a diferenciação da plataforma na região, com acesso exclusivo a uma rede de academias que combina musculação, aulas coletivas e equipamentos modernos.","source":"fit","published":1797353044000,"author":"Edinei Knop","category":"Mercado","art":8,"tags":["Brasil","Treino"],"publisher":"Fitness Brasil","translated":false},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/conheca-os-primeiros-palestrantes-da-fitness-brasil-expo-2027/","title":"Conheça os primeiros palestrantes da Fitness Brasil Expo 2027","description":"Entre os primeiros palestrantes da Fitness Brasil Expo 2027, há nomes da gestão de academias, da pesquisa científica e da prática técnica, além do keynote Hélio Tatsuo.","source":"fit","published":1797265986000,"author":"Edinei Knop","category":"Mercado","art":8,"tags":["Brasil"],"publisher":"Fitness Brasil","translated":false},{"link":"https://correrporprazer.com/2026/12/geis-na-maratona-hidratos-estudo/","title":"Géis na maratona: corredores ingerem menos hidratos do que pensam","description":"Géis na maratona: um estudo mostra que os corredores ingerem menos 16% de hidratos do que planeiam.","source":"cpp","published":1797237000000,"author":"Vitor Dias","category":"Corrida","art":7,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false},{"link":"https://www.olimpiadatododia.com.br/atletismo/780304-brasil-campeao-sul-americano-sub-18-atletismo/","title":"Brasil conquista título geral do Sul-Americano Sub-18 de Atletismo","description":"Delegação de 68 atletas vence as disputas feminina, masculina e geral no Equador, com 44 medalhas, sendo 12 de ouro, 22 de prata e dez de bronze.","source":"otd","published":1797198514000,"author":"Guilherme Silva","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false},{"link":"https://correrporprazer.com/2026/12/ester-alves-200-quilometros-na-antartida-e-uma-vida-a-procura-de-novos-desafios/","title":"Ester Alves: 200 quilómetros na Antártida e uma vida à procura de novos desafios","description":"Da natação ao remo, do ciclismo ao trail running.","source":"cpp","published":1797186911000,"author":"Vitor Dias","category":"Ciclismo","art":9,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false},{"link":"https://www.olimpiadatododia.com.br/atletismo/779777-brasil-13-medalhas-sul-americano-sub-18-atletismo/","title":"Brasil conquista 13 medalhas em segundo dia do Sul-Americano Sub-18","description":"Seleção brasileira subiu ao pódio seis vezes no lugar mais alto, com destaque para dobradinhas nos 100 m com barreiras e no decatlo; competição termina neste domingo (13).","source":"otd","published":1797109333000,"author":"Guilherme Silva","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false},{"link":"https://correrporprazer.com/2026/12/meia-maratona-de-sevilha-2026/","title":"Meia-Maratona de Sevilha 2026 bate recorde com 22 mil inscritos","description":"A meia-maratona de Sevilha 2026 corre-se domingo, 13 de dezembro, com 22 mil inscritos, nova partida e duelo pelo recorde feminino.","source":"cpp","published":1797031912000,"author":"Vitor Dias","category":"Corrida","art":7,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false},{"link":"https://www.olimpiadatododia.com.br/atletismo/779510-brasil-quatro-ouros-sul-americano-sub-18-atletismo/","title":"Brasil abre Sul-Americano Sub-18 com quatro ouros, 12 medalhas e recorde","description":"Lucas Martins Silva estabelece recorde do campeonato no salto em altura, enquanto Maria Ruth, Kauã Narciso e Camila dos Santos também conquistam títulos no Equador.","source":"otd","published":1797023613000,"author":"Mateus Nagime","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/adaptabilidade-se-treina-e-o-lider-e-o-treinador/","title":"Adaptabilidade se treina — e o líder é o treinador","description":"Mindset de crescimento, segurança psicológica e capacidades dinâmicas ajudam gestores de academias a desenvolver a adaptabilidade na liderança e preparar equipes para a mudança.","source":"fit","published":1796991320000,"author":"Edinei Knop","category":"Mercado","art":8,"tags":["Brasil","Treino"],"publisher":"Fitness Brasil","translated":false}],"feeds":["otd","cpp","volt","bb","web","fit"],"partial":false,"stale":false}
const names={"otd":["www.olimpiadatododia.com.br","Olimpíada Todo Dia"],"cpp":["correrporprazer.com","Correr por Prazer"],"volt":["fitnessvolt.com","Fitness Volt"],"bb":["www.esportelandia.com.br","Esportelândia"],"web":["webrun.com.br","Webrun"],"fit":["www.fitnessbrasil.com.br","Fitness Brasil"]}
const cats=['Todas','Brasil','Mundo','Treino','Força','Corrida','Atletismo','Nutrição','Mercado','Recuperação','Ciclismo']
const fmt=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'short'})
const clock=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const day=d=>fmt.format(d).replace(' de ',' ').replace('.','')
function valid(a){
 try{
 const u=new URL(a.link),src=names[a.source]
 return !!src&&u.host===src[0]&&a.publisher===src[1]&&u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.length>=5&&u.href===a.link&&
 Number.isSafeInteger(a.published)&&a.published>0&&Number.isInteger(a.art)&&a.art>=0&&a.art<=9&&cats.includes(a.category)&&Array.isArray(a.tags)&&a.tags.every(t=>cats.includes(t))&&
 typeof a.translated==='boolean'&&a.translated===(a.source==='volt')&&[a.title,a.description,a.author].every(t=>typeof t==='string'&&t.length<370&&!/[<>\u0000-\u001f]/.test(t))&&a.title.length>=14&&a.description.length>12&&
 !/\b(the|and|they|was|with|workouts?|exercises?|lifted|sweeps|their|reveals|his|from|your|translatedtext|mymemory|hyrox)\b/i.test(a.title+' '+a.description)
 }catch{return false}
}
// Normaliza a leitura da edição antiga e dos favoritos sem apagar o armazenamento.
function fixStored(a){
 if(a.source!=='volt'||a.link!=='https://fitnessvolt.com/nick-walker-slow-leg-workout-for-2027-arnold-classic/')return a
 return {...a,description:a.description.replace(/para o (?:Mr|Sr)\.? Columbus(?=[.!]?$)/i,'para a competição em Columbus')}
}
let all=[],active=[],features=[],order=[],current=0,kept=new Map(),volatile=false,category='Todas',onlySaved=false,expanded=false,touch=null,opener,deferred,edition=0,lastText='',interaction=0
try{
 const saved=JSON.parse(localStorage.getItem(key)||'[]')
 if(Array.isArray(saved))for(const a of saved.filter(valid).slice(-100))kept.set(a.link,fixStored(a))
}catch{volatile=true}
const byId=id=>all[+id]
const book=a=>'<button class="book icon" data-save="'+a.id+'"><svg class="mark"><use href="#bookmark"/></svg></button>'
const pic=a=>'<span aria-hidden="true" class="photo p'+a.art+'"></span>'
const badge=a=>'<span class="tag">'+esc(a.category)+'</span>'
const meta=a=>'<span class="meta">'+esc(a.publisher)+'<i></i>'+day(a.published)+'<i></i>'+clock.format(a.published)+'</span>'
function updateBooks(){
 root.querySelectorAll('[data-save]').forEach(b=>{
  const a=byId(b.dataset.save)
  if(!a)return
  const on=kept.has(a.link)
  b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',(on?'Remover das salvas — ':'Salvar — ')+a.title)
 })
 $('saved').setAttribute('aria-pressed',onlySaved);$('saved').setAttribute('aria-label',onlySaved?'Salvas'+(kept.size?' ('+kept.size+')':'')+' — voltar às notícias':'Ver notícias salvas ('+kept.size+')')
 $('saved').querySelector('span').textContent='Salvas'+(kept.size?' ('+kept.size+')':'')
 $('volatile').hidden=!volatile||(!onlySaved&&!kept.size)
}
function slide(i){
 current=(i+features.length)%features.length
 const a=byId(features[current])
 $('cover').className='photo p'+a.art
 ;[...$('openHero').children].forEach((el,j)=>el.setAttribute('aria-hidden',j!==current))
 $('openHero').setAttribute('aria-description','Destaque '+(current+1)+' de '+features.length+'.')
 $('bookHero').dataset.save=a.id;$('position').textContent=(current+1)+' / '+features.length
 ;[...$('dots').children].forEach((b,n)=>b.setAttribute('aria-current',current===n));updateBooks()
}
function render(){
 const q=norm($('term').value)
 $('hero').hidden=onlySaved||!$('find').hidden
 $('title').textContent=onlySaved?'Salvas':q?'Resultados':'Últimas notícias'
 ;[...$('filters').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===category))
 const group=onlySaved?all.filter(a=>kept.has(a.link)):order.map(byId)
 const visible=group.filter(a=>(category==='Todas'||a.category===category||a.tags.includes(category))&&norm([a.category,a.title,a.description,a.publisher,a.author,...a.tags].join(' ')).includes(q))
 const limit=onlySaved||!$('find').hidden||category!=='Todas'?Infinity:4
 $('more').hidden=visible.length<=limit;$('more').setAttribute('aria-expanded',expanded&&visible.length>limit)
 $('more').textContent=expanded?'Mostrar menos':'Ver todas as notícias ('+visible.length+')'
 const list=visible.slice(0,expanded?Infinity:limit)
 grid.innerHTML=list.map(a=>'<article class="item"><button class="read" data-open="'+a.id+'">'+pic(a)+'<span class="copy">'+badge(a)+'<span class="name">'+esc(a.title)+'</span>'+meta(a)+'</span></button>'+book(a)+'</article>').join('')
 $('announcer').textContent=list.length+' de '+visible.length+' notícias em '+category
 $('empty').hidden=visible.length>0;$('empty').querySelector('p').textContent=onlySaved&&!kept.size?'Toque no marcador de uma notícia para guardá-la aqui.':'Nenhuma notícia com esse filtro. Tente outro assunto.'
 updateBooks()
}
function status(payload,failure=false){
 const checked=payload.checkedAt
 const date=root.querySelector('.edition time')
 const label=host.hasAttribute('data-preview')?'Prévia':failure||payload.stale?'Última edição disponível':payload.partial?'Atualização parcial':'Atualizado'
 date.textContent=label+' · '+day(checked)+' · '+clock.format(checked)
 date.dateTime=new Date(checked).toISOString()
 $('note').textContent=label+' em '+day(checked)+' de '+new Date(checked-10800000).getUTCFullYear()+' às '+clock.format(checked)+' · Horário de Brasília · Imagens ilustrativas'
}
function apply(p,initial=false){
 if(!initial&&p?.checkedAt>Date.now()+60000)return false
 if(p?.language!=='pt-BR'||p.version!==2||!Number.isSafeInteger(p.checkedAt)||p.checkedAt<edition||!Array.isArray(p.items))return false
 const rows=Array.from(new Map(p.items.filter(valid).map(a=>[a.link,fixStored(a)])).values()).slice(0,30)
 if(!rows.length)return false
 const fingerprint=JSON.stringify(rows)
 if(fingerprint===lastText){edition=p.checkedAt;if(deferred?.checkedAt<=edition)deferred=null;status(p);return true}
 if(!initial&&($('modal').open||root.activeElement&&grid.contains(root.activeElement)||Date.now()-interaction<4000)){
  deferred=p;return true
 }
 const previous=all[features[current]]?.link
 lastText=fingerprint;edition=p.checkedAt;deferred=null
 const links=new Set(rows.map(a=>a.link))
 all=[...rows,...[...kept.values()].filter(a=>!links.has(a.link))].map((a,id)=>({...a,id}))
 active=all.slice(0,rows.length)
 const lead=active.find(a=>a.art===0&&active[0].published-a.published<3600000&&a.title.length<=77)||active[0]
 const picks=[lead]
 for(const a of active)if(picks.length<5&&a.title.length<=108&&!picks.some(b=>b.art===a.art))picks.push(a)
 for(const a of active)if(picks.length<5&&!picks.includes(a))picks.push(a)
 features=picks.map(a=>a.id)
 order=active.filter(a=>a!==lead).map(a=>a.id);order.splice(4,0,lead.id)
 const available=cats.filter(c=>c==='Todas'||all.some(a=>a.category===c||a.tags.includes(c)))
 if(!available.includes(category))category='Todas'
 const filters=available.map(c=>'<button aria-controls="grid" data-filter="'+c+'">'+c+'</button>').join('')
 if($('filters').innerHTML!==filters)$('filters').innerHTML=filters
 if($('dots').children.length!==features.length)$('dots').innerHTML=features.map((_,i)=>'<button aria-label="Ver destaque '+(i+1)+'" data-go="'+i+'"></button>').join('')
 for(const id of ['prev','next','position','dots'])$(id).hidden=features.length<2
 $('openHero').innerHTML=picks.map(a=>'<span class="headline" aria-hidden="true"><span class="tag">'+esc(a.category)+' <small>· Imagem ilustrativa</small></span><span class="heroTitle'+(a.title.length>76?' longTitle':'')+'">'+esc(a.title)+'</span>'+meta(a)+'</span>').join('')
 slide(current>0?Math.max(0,picks.findIndex(a=>a.link===previous)):0);render();status(p,initial&&!host.hasAttribute('data-preview'));return true
}
function read(id){
 const a=byId(id);opener=root.activeElement
 const credit=[a.author&&a.author!==a.publisher?esc(a.author):'',a.translated?'Tradução automática do inglês':''].filter(Boolean).join(' · ')
 $('inside').innerHTML='<article class="detail">'+pic(a)+'<span class="caption">Imagem ilustrativa'+(a.art===8?'':' gerada por IA')+'</span><div class="inner">'+badge(a)+'<h2 id="heading">'+esc(a.title)+'</h2>'+meta(a)+'<p>'+esc(a.description)+'</p>'+(credit?'<div class="credit">'+credit+'</div>':'')+'<div class="actions flex"><a rel="noopener noreferrer" target="_blank" class="pill" href="'+esc(a.link)+'">Ler na fonte'+(a.translated?' em inglês':'')+'</a>'+book(a)+'</div><small class="hint" hidden>Salva apenas nesta sessão.</small></div></article>'
 updateBooks();document.documentElement.classList.add('newsLocked');$('modal').showModal();$('modal').scrollTop=0
}
function released(){
 if($('modal').open||!opener&&!document.documentElement.classList.contains('newsLocked'))return
 document.documentElement.classList.remove('newsLocked')
 const dest=opener?.isConnected?opener:grid.querySelector('button')||$('all');opener=null;dest.focus({preventScroll:true})
}
function closeArticle(){$('modal').close();released()}
$('modal').onclose=released
$('modal').oncancel=e=>{e.preventDefault();closeArticle()}
$('openHero').onclick=$('readHero').onclick=()=>read(features[current])
$('modal').querySelector('.close').onclick=closeArticle
$('modal').onclick=e=>{if(e.target===$('modal'))closeArticle()}
$('next').onclick=()=>slide(current+1);$('prev').onclick=()=>slide(current-1)
$('hero').onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();slide(current+(e.key==='ArrowRight'?1:-1));if(e.target.hasAttribute('data-go'))$('dots').children[current].focus({preventScroll:true})}}
$('hero').addEventListener('touchstart',e=>touch=e.touches.length===1?e.touches[0]:null,{passive:true})
$('hero').addEventListener('touchcancel',()=>touch=null,{passive:true})
$('hero').addEventListener('touchend',e=>{if(!touch)return;const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;touch=null;if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.35){if(e.cancelable)e.preventDefault();slide(current+(dx<0?1:-1))}},{passive:false})
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset
 if(d.open!==undefined)read(d.open)
 if(d.go!==undefined)slide(+d.go)
 if(d.filter){category=d.filter;expanded=false;render();b.scrollIntoView({block:'nearest',inline:'nearest'})}
 if(d.save!==undefined){
  const a=byId(d.save),n=[...grid.querySelectorAll('.book')].indexOf(b)
  if(kept.has(a.link))kept.delete(a.link)
  else if(kept.size<100)kept.set(a.link,a)
  else{$('volatile').hidden=false;$('volatile').textContent='Limite de 100 notícias salvas. Remova uma para salvar outra.';return}
  try{localStorage.setItem(key,JSON.stringify([...kept.values()]));volatile=false}catch{volatile=true}
  if(onlySaved){render();const buttons=grid.querySelectorAll('.book');if(n>=0)(buttons[Math.min(n,buttons.length-1)]||$('all')).focus({preventScroll:true})}else updateBooks()
  $('announcer').textContent=kept.has(a.link)?'Notícia salva'+(volatile?' apenas nesta sessão.':'.'):'Notícia removida.'
  if($('modal').open)root.querySelector('.hint').hidden=!volatile||!kept.has(a.link)
 }
})
function search(on){$('find').hidden=!on;$('search').setAttribute('aria-expanded',on);$('term').value='';category='Todas';expanded=false;$('filters').scrollLeft=0;render();if(on)$('term').focus()}
$('saved').onclick=()=>{onlySaved=!onlySaved;search(false)}
$('search').onclick=()=>search($('find').hidden)
$('clear').onclick=()=>{search(false);$('search').focus({preventScroll:true})}
$('term').oninput=render;$('term').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();$('clear').click()}}
$('all').onclick=()=>{onlySaved=false;search(false);$('filters').firstElementChild.focus()}
$('more').onclick=()=>{expanded=!expanded;render();const dest=expanded?grid.querySelectorAll('.read')[4]:$('filters').firstElementChild;dest.focus({preventScroll:true});dest.scrollIntoView({block:expanded?'center':'start',inline:'nearest'})}
let near=false,last=0,busy=false
function flush(){if(deferred&&!document.hidden)apply(deferred)}
for(const evt of ['pointerdown','keydown','focusout','close'])root.addEventListener(evt,()=>{interaction=Date.now();if(deferred)setTimeout(flush,4100)},true)
async function refresh(){
 if(!near||document.hidden||busy||Date.now()-last<895000)return
 busy=true;last=Date.now()
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000)
 try{
  const r=await fetch('/api/lander-news',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
  if(!r.ok||!apply(await r.json()))throw Error('unavailable')
  if(deferred)setTimeout(flush,4100)
 }catch{status({checkedAt:edition},true)}
 finally{clearTimeout(timer);busy=false}
}
apply(seed,true)
if(!host.hasAttribute('data-preview')&&location.protocol.startsWith('http')){
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{near=entries[0].isIntersecting;if(near)refresh()},{rootMargin:'650px'}).observe(host)
 else{near=true;refresh()}
 document.addEventListener('visibilitychange',()=>{flush();refresh()});setInterval(refresh,900000)
}
})()
