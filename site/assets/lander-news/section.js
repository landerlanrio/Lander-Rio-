(()=>{
'use strict'
const host=document.getElementById('lander-news'),root=host.attachShadow({mode:'open'})
root.append(document.getElementById('ln').content.cloneNode(true))
const $=id=>root.getElementById(id),grid=$('grid'), key='lander-news-salvas-pt-v2'
const seed={"version":2,"language":"pt-BR","checkedAt":1797895029535,"attemptedAt":1797895029535,"items":[{"link":"https://fitnessvolt.com/nick-walker-heavy-chest-day-for-2027-arnold-classic/","title":"Nick Walker compartilha seu treino \"pesado\" de peito a 10 semanas do Arnold Classic de 2027","description":"Walker está trabalhando no desenvolvimento do peitoral para mostrar ganhos inegáveis no Arnold Classic de 2027.","source":"volt","published":1797870538000,"author":"Doug Murray","category":"Força","art":8,"tags":["Mundo","Treino"],"publisher":"Fitness Volt","translated":true,"cover":"https://fitnessvolt.com/wp-content/uploads/2026/12/Nick-Walker-2-1.jpg"},{"link":"https://www.esportelandia.com.br/fisiculturismo/marcello-horse-historia/","title":"Marcelo Horse: idade, história e títulos do fisiculturista","description":"Marcello Horse tem 32 anos, nasceu em São Paulo e venceu o Portugal Pro 2025 na Classic Physique.","source":"bb","published":1797850841000,"author":"Eric Filardi","category":"Força","art":8,"tags":["Brasil"],"publisher":"Esportelândia","translated":false,"cover":"https://www.esportelandia.com.br/thumbor/OC8d4CljRVrMxLxtuf3ah2278Ow=/1200x675/smart/filters:format(webp)/https%3A%2F%2Fmedia.esportelandia.com.br%2Fmain%2F2026%2F12%2Ffisiculturista-ilustracao.jpg"},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/desidratacao-pode-interferir-no-aproveitamento-do-whey-protein/","title":"Desidratação pode interferir no aproveitamento do whey protein?","description":"Pesquisa identificou alterações nos níveis de aminoácidos no sangue e reforça a importância de repor líquidos após a atividade física.","source":"fit","published":1797847200000,"author":"Edinei Knop","category":"Treino","art":8,"tags":["Brasil","Treino"],"publisher":"Fitness Brasil","translated":false,"cover":"https://www.fitnessbrasil.com.br/wp-content/uploads/2026/12/Desidratacao-Whey-Protein.jpeg"},{"link":"https://correrporprazer.com/2026/12/dinis-andrade-triatlo-ironman-frankfurt/","title":"Dinis Andrade: 13 anos de triatlo, um sonho interrompido e o desafio de chegar ao Ironman","description":"No terceiro episódio do podcast Correr por Prazer, Dinis Andrade conversa com Francisco Dias sobre o percurso no triatlo, os sacrifícios do alto rendimento e o regresso à modalidade.","source":"cpp","published":1797845106000,"author":"Vitor Dias","category":"Corrida","art":0,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/dinis-andrade-triatlo-ironman-frankfurt.jpg.jpg"},{"link":"https://www.olimpiadatododia.com.br/atletismo/784807-davi-gabriel-5-km-dublin/","title":"Aos 18 anos, Davi Gabriel vence os 5 km em Dublin com ampla vantagem","description":"Capixaba completa a prova de marcha atlética em 21min47s e termina quase dois minutos à frente do segundo colocado.","source":"otd","published":1797793758000,"author":"Guilherme Silva","category":"Atletismo","art":4,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false,"cover":"https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/Design-sem-nome-67.png"},{"link":"https://correrporprazer.com/2026/12/treino-para-10-km-dicas/","title":"Treino para 10 km: oito dicas para quem já corre 5 km","description":"Treino para 10 km: oito conselhos e um plano de oito semanas para quem já corre 5 km e quer duplicar a distância sem lesões nem pressas.","source":"cpp","published":1797791520000,"author":"Correr Por Prazer","category":"Corrida","art":0,"tags":["Mundo","Treino"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/treino-para-10-km-dicas.jpg"},{"link":"https://fitnessvolt.com/devon-larratt-sweeps-kamil-jablonski-left-handed-east-vs-west-28-rematch/","title":"Devon Larratt vence Kamil Jablonski por 4 x 0 na revanche com o braço esquerdo no East vs West 28","description":"Devon Larratt fez questão de não dar a Kamil Jablonski nenhuma chance de vencer uma rodada.","source":"volt","published":1797777878000,"author":"Vedad Tabakovic","category":"Força","art":2,"tags":["Mundo"],"publisher":"Fitness Volt","translated":true,"cover":"https://fitnessvolt.com/wp-content/uploads/2026/12/Devon-Larratt-Beats-Kamil-Jablonski-at-Eats-vs-West-28.jpg"},{"link":"https://www.olimpiadatododia.com.br/atletismo/784555-caio-bonfim-bronze-maratona-dublin/","title":"Caio Bonfim conquista bronze em estreia na maratona do circuito mundial","description":"Campeão mundial dos 20 km da marcha atlética, brasileiro termina em terceiro lugar na prova disputada em Dublin, na Irlanda.","source":"otd","published":1797775995000,"author":"Guilherme Silva","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false,"cover":"https://www.olimpiadatododia.com.br/wp-content/uploads/2026/09/Caio-Bonfim-Santa-Fe-2026.jpg"},{"link":"https://correrporprazer.com/2026/12/recuperacao-na-corrida-erros-comuns/","title":"Recuperação na corrida: os três erros mais comuns","description":"Recuperação na corrida: especialistas explicam os três erros mais comuns dos amadores, se deves confiar no relógio e como usar dez minutos livres.","source":"cpp","published":1797684300000,"author":"Correr Por Prazer","category":"Corrida","art":7,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/recuperacao-na-corrida-erros-comuns.jpg"},{"link":"https://www.esportelandia.com.br/fisiculturismo/medida-antebraco-do-ramon-dino/","title":"Antebraço do Ramon Dino: quantos centímetros tem e por que é tão grande","description":"A medida do antebraço do Ramon Dino, campeão do Mr. Olympia 2025 na categoria Classic Physique e terceiro colocado em 2026, foi recentemente revelada de forma completamente oficial.","source":"bb","published":1797683674000,"author":"Gustavo Gama","category":"Força","art":8,"tags":["Brasil"],"publisher":"Esportelândia","translated":false,"cover":"https://www.esportelandia.com.br/thumbor/hppmJNDroSuryxYyQjmEGIT-nig=/1200x675/smart/filters:format(webp)/https%3A%2F%2Fmedia.esportelandia.com.br%2Fmain%2F2026%2F12%2Falongamento-antebraco-academia.jpg"},{"link":"https://fitnessvolt.com/jay-cutler-reveals-inner-thigh-sweep-workout/","title":"Jay Cutler revela seu treino para a parte interna da coxa e compartilha dicas de posicionamento dos pés no agachamento","description":"Cutler explicou como a flexão de pernas e os agachamentos podem ajudar a maximizar os ganhos na parte inferior do corpo.","source":"volt","published":1797624324000,"author":"Doug Murray","category":"Força","art":8,"tags":["Mundo","Treino"],"publisher":"Fitness Volt","translated":true,"cover":"https://fitnessvolt.com/wp-content/uploads/2026/12/Jay-Cutler-1.jpg"},{"link":"https://fitnessvolt.com/hany-rambod-top-exercises-for-3d-shoulders/","title":"O treinador Hany Rambod revela seus 3 principais exercícios para ombros 3D","description":"Rambod explicou como a amplitude de movimento, a escolha inteligente de exercícios e o isolamento podem desenvolver ombros volumosos.","source":"volt","published":1797611221000,"author":"Doug Murray","category":"Força","art":8,"tags":["Mundo","Treino"],"publisher":"Fitness Volt","translated":true,"cover":"https://fitnessvolt.com/wp-content/uploads/2026/12/Hany-Rambod-2.jpg"},{"link":"https://correrporprazer.com/2026/12/voltar-a-correr-depois-pausa/","title":"Voltar a correr após uma pausa: oito conselhos para recomeçar","description":"Quer voltar a correr depois de uma paragem?","source":"cpp","published":1797583980000,"author":"Correr Por Prazer","category":"Corrida","art":0,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/voltar-a-correr-depois-pausa.jpg"},{"link":"https://fitnessvolt.com/ifbb-pro-league-2027-schedule/","title":"A IFBB Pro League divulga o calendário oficial para 2027","description":"Os competidores de fisiculturismo têm até 12 de setembro de 2027 para garantir suas vagas no prestigiado concurso Mr. Olympia.","source":"volt","published":1797547913000,"author":"Doug Murray","category":"Força","art":8,"tags":["Mundo"],"publisher":"Fitness Volt","translated":true,"cover":"https://fitnessvolt.com/wp-content/uploads/2026/12/IFBB-Pro-League.jpg"},{"link":"https://fitnessvolt.com/2027-arnold-classic-uk-bodybuilding-lineups/","title":"O Arnold Classic UK 2027 anuncia as formações oficiais de fisiculturismo","description":"Sete divisões disputarão a supremacia sob as luzes do palco em Birmingham, Reino Unido.","source":"volt","published":1797531214000,"author":"Doug Murray","category":"Força","art":8,"tags":["Mundo"],"publisher":"Fitness Volt","translated":true,"cover":"https://fitnessvolt.com/wp-content/uploads/2026/12/2027-Arnold-Classic-UK.jpg"},{"link":"https://correrporprazer.com/2026/12/subidas-na-passadeira-treino/","title":"Subidas na passadeira: o treino para passar o topo a ritmo de prova","description":"Subidas na passadeira: o treino da treinadora Holly Benner para ganhar força e aprender a passar o topo das subidas a ritmo de prova.","source":"cpp","published":1797510180000,"author":"Correr Por Prazer","category":"Força","art":8,"tags":["Mundo","Treino"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/subidas-na-passadeira-treino.jpg"},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/como-se-preparar-hoje-para-envelhecer-com-autonomia-e-saude/","title":"Como se preparar hoje para envelhecer com autonomia e saúde","description":"A reserva funcional construída hoje, com movimento, sono, nutrição e vínculos sociais, ajuda a envelhecer com autonomia, explica o professor Mauro Guiselini.","source":"fit","published":1797508039000,"author":"Edinei Knop","category":"Recuperação","art":5,"tags":["Brasil"],"publisher":"Fitness Brasil","translated":false,"cover":"https://www.fitnessbrasil.com.br/wp-content/uploads/2026/12/Envelhecer-com-autonomia1.png"},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/maior-volume-de-exercicios-amplia-beneficios-cardiovasculares-diz-estudo/","title":"Maior volume de exercícios amplia benefícios cardiovasculares, diz estudo","description":"Cumprir a recomendação mínima da OMS, de 150 minutos por semana, já reduz o risco cardiovascular — mas fazer mais pode ser ainda melhor.","source":"fit","published":1797415200000,"author":"Edinei Knop","category":"Treino","art":8,"tags":["Brasil","Treino"],"publisher":"Fitness Brasil","translated":false,"cover":"https://www.fitnessbrasil.com.br/wp-content/uploads/2026/12/Beneficios-Cardiovasculares.jpeg"},{"link":"https://correrporprazer.com/2026/12/exercicios-com-halteres-corredores/","title":"Exercícios com halteres: 5 propostas para correr mais forte","description":"Exercícios com halteres para corredores: cinco movimentos simples para ganhar força, estabilidade e melhor postura.","source":"cpp","published":1797409800000,"author":"Correr Por Prazer","category":"Corrida","art":0,"tags":["Mundo","Treino"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/exercicios-com-halteres-corredores.jpg"},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/wellhub-continua-a-fortalecer-sua-rede-em-minas-gerais-com-parceria-exclusiva-com-a-contorno-do-corpo/","title":"Wellhub continua a fortalecer sua rede em Minas Gerais com parceria exclusiva com a Contorno do Corpo","description":"Acordo amplia a diferenciação da plataforma na região, com acesso exclusivo a uma rede de academias que combina musculação, aulas coletivas e equipamentos modernos.","source":"fit","published":1797353044000,"author":"Edinei Knop","category":"Mercado","art":8,"tags":["Brasil","Treino"],"publisher":"Fitness Brasil","translated":false,"cover":"https://www.fitnessbrasil.com.br/wp-content/uploads/2026/12/Wellhub-Contorno-do-Corpo.jpeg"},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/conheca-os-primeiros-palestrantes-da-fitness-brasil-expo-2027/","title":"Conheça os primeiros palestrantes da Fitness Brasil Expo 2027","description":"Entre os primeiros palestrantes da Fitness Brasil Expo 2027, há nomes da gestão de academias, da pesquisa científica e da prática técnica, além do keynote Hélio Tatsuo.","source":"fit","published":1797265986000,"author":"Edinei Knop","category":"Mercado","art":8,"tags":["Brasil"],"publisher":"Fitness Brasil","translated":false,"cover":"https://www.fitnessbrasil.com.br/wp-content/uploads/2026/12/Palestrantes-Fitness-Brasil-Expo-2027.jpeg"},{"link":"https://correrporprazer.com/2026/12/geis-na-maratona-hidratos-estudo/","title":"Géis na maratona: corredores ingerem menos hidratos do que pensam","description":"Géis na maratona: um estudo mostra que os corredores ingerem menos 16% de hidratos do que planeiam.","source":"cpp","published":1797237000000,"author":"Vitor Dias","category":"Corrida","art":7,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/geis-na-maratona-hidratos-estudo.jpg"},{"link":"https://www.olimpiadatododia.com.br/atletismo/780304-brasil-campeao-sul-americano-sub-18-atletismo/","title":"Brasil conquista título geral do Sul-Americano Sub-18 de Atletismo","description":"Delegação de 68 atletas vence as disputas feminina, masculina e geral no Equador, com 44 medalhas, sendo 12 de ouro, 22 de prata e dez de bronze.","source":"otd","published":1797198514000,"author":"Guilherme Silva","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false,"cover":"https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/Hugo-Calderano-WTT-Finals-2-1.png"},{"link":"https://correrporprazer.com/2026/12/ester-alves-200-quilometros-na-antartida-e-uma-vida-a-procura-de-novos-desafios/","title":"Ester Alves: 200 quilómetros na Antártida e uma vida à procura de novos desafios","description":"Da natação ao remo, do ciclismo ao trail running.","source":"cpp","published":1797186911000,"author":"Vitor Dias","category":"Ciclismo","art":9,"tags":["Mundo"],"publisher":"Correr por Prazer","translated":false,"cover":"https://correrporprazer.com/wp-content/uploads/2026/12/poscast_ep2_ester_alves.jpg"},{"link":"https://www.olimpiadatododia.com.br/atletismo/779777-brasil-13-medalhas-sul-americano-sub-18-atletismo/","title":"Brasil conquista 13 medalhas em segundo dia do Sul-Americano Sub-18","description":"Seleção brasileira subiu ao pódio seis vezes no lugar mais alto, com destaque para dobradinhas nos 100 m com barreiras e no decatlo; competição termina neste domingo (13).","source":"otd","published":1797109333000,"author":"Guilherme Silva","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false,"cover":"https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/Design-sem-nome-53.png"},{"link":"https://www.olimpiadatododia.com.br/atletismo/779510-brasil-quatro-ouros-sul-americano-sub-18-atletismo/","title":"Brasil abre Sul-Americano Sub-18 com quatro ouros, 12 medalhas e recorde","description":"Lucas Martins Silva estabelece recorde do campeonato no salto em altura, enquanto Maria Ruth, Kauã Narciso e Camila dos Santos também conquistam títulos no Equador.","source":"otd","published":1797023613000,"author":"Mateus Nagime","category":"Atletismo","art":1,"tags":["Brasil","Mundo"],"publisher":"Olimpíada Todo Dia","translated":false,"cover":"https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/atletismo-kaua-sub-18-brasil.jpg"},{"link":"https://www.fitnessbrasil.com.br/newsfitbr/adaptabilidade-se-treina-e-o-lider-e-o-treinador/","title":"Adaptabilidade se treina — e o líder é o treinador","description":"Mindset de crescimento, segurança psicológica e capacidades dinâmicas ajudam gestores de academias a desenvolver a adaptabilidade na liderança e preparar equipes para a mudança.","source":"fit","published":1796991320000,"author":"Edinei Knop","category":"Mercado","art":8,"tags":["Brasil","Treino"],"publisher":"Fitness Brasil","translated":false,"cover":"https://www.fitnessbrasil.com.br/wp-content/uploads/2026/12/Adaptabilidade-Se-Treina-Li%CC%81der.jpeg"}],"feeds":["otd","cpp","volt","bb","fit"],"partial":true,"stale":false}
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
// Cada foto vem do próprio artigo. A versão antiga da API só tem a categoria.
const fallbackCovers=new Map(seed.items.map(a=>[a.link,a.cover]))
function coverOf(a){
 try{
  const u=new URL(a.cover||fallbackCovers.get(a.link))
  if(u.protocol!=='https:'||u.host!==names[a.source][0]||u.username||u.password||u.search||u.hash)return ''
  if(!/\.(?:jpe?g|webp|avif|png)$/i.test(u.pathname))return ''
  if(a.source==='bb'){
   if(!/^\/thumbor\/[^/]+\/\d+x\d+\/smart\/filters:format\(webp\)\/https%3A%2F%2Fmedia\.esportelandia\.com\.br%2Fmain%2F/i.test(u.pathname))return ''
  }else if(!/^\/wp-content\/uploads\/\d{4}\/\d{2}\//.test(u.pathname))return ''
  return u.href
 }catch{return ''}
}
function photoUrl(a,w){
 const src=coverOf(a)
 if(!src)return ''
 return '/.netlify/images?url='+encodeURIComponent(src)+'&w='+w+'&q=83'
}
function pic(a,large=false){
 const src=photoUrl(a,large?1080:384)
 if(!src)return ''
 return '<span aria-hidden="true" class="photo"><img alt="" decoding="async" loading="'+(large?'eager':'lazy')+'" referrerpolicy="no-referrer" src="'+esc(src)+'"></span>'
}
root.addEventListener('error',e=>{
 if(!e.target.matches?.('.photo img'))return
 const frame=e.target.parentElement
 // Se a otimização falhar, a única alternativa é a própria capa, sem referenciador.
 const src=e.target.getAttribute('src')
 if(src?.startsWith('/.netlify/images?')){
  const original=new URL(src,location.href).searchParams.get('url')
  const article=all.find(a=>coverOf(a)===original)
  if(article&&original){e.target.src=original;return}
 }
 if(frame.id==='cover'){e.target.remove();return}
 if(frame.nextElementSibling?.classList.contains('caption'))frame.nextElementSibling.remove()
 frame.remove()
},true)
const rotation=$('rotation'),hero=$('hero'),motion=matchMedia('(prefers-reduced-motion: reduce)')
const delay=8000
let playing=!motion.matches,hovered=false,inView=false,held=false,timer,preload
function drawPhoto(a){
 const frame=$('cover'),src=photoUrl(a,1080)
 if(src&&[src,coverOf(a)].includes(frame.firstChild?.getAttribute('src')))return
 // Retira a foto anterior junto com a manchete, mesmo se a nova falhar.
 frame.replaceChildren();frame.dataset.source=a.publisher
 if(!src)return
 const img=new Image()
 img.alt='';img.decoding='async';img.loading=inView?'eager':'lazy';img.referrerPolicy='no-referrer'
 img.onload=()=>{if(img.parentElement===frame)img.classList.add('ready')}
 frame.append(img);img.src=src
}
function auto(){
 clearTimeout(timer)
 const running=playing&&inView&&!document.hidden&&!hero.hidden&&!$('modal').open&&!hovered&&!held&&features.length>1
 rotation.setAttribute('aria-label',playing?'Pausar rotação dos destaques':'Reproduzir destaques automaticamente')
 rotation.title=rotation.getAttribute('aria-label')
 rotation.dataset.playing=String(playing)
 $('openHero').setAttribute('aria-live',running?'off':'polite')
 if(!running)return
 timer=setTimeout(()=>slide(current+1),delay)
 const next=photoUrl(byId(features[(current+1)%features.length]),1080)
 if(next&&preload?.getAttribute('src')!==next&&!navigator.connection?.saveData){
  preload=new Image();preload.referrerPolicy='no-referrer';preload.fetchPriority='low';preload.src=next
 }
}
rotation.onclick=()=>{playing=!playing;hovered=false;auto()}
motion.addEventListener?.('change',()=>{playing=!motion.matches;auto()})
hero.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;auto()}})
hero.addEventListener('pointerleave',()=>{hovered=false;auto()})
hero.addEventListener('pointerdown',()=>{held=true;auto()})
for(const evt of ['pointerup','pointercancel'])window.addEventListener(evt,()=>{if(held){held=false;auto()}},{passive:true})
hero.addEventListener('focusin',e=>{
 if(!held&&e.target!==rotation&&e.target.matches(':focus-visible')){playing=false;auto()}
})
hero.addEventListener('keydown',e=>{
 if(e.target!==rotation){playing=false;auto()}
})
document.addEventListener('visibilitychange',()=>{held=false;auto()})
window.addEventListener('pageshow',auto)
window.addEventListener('pagehide',()=>clearTimeout(timer))
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting&&entry.intersectionRatio>=.35
  auto()
 },{threshold:[0,.35]}).observe(hero)
}else inView=true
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
 drawPhoto(a)
 ;[...$('openHero').children].forEach((el,j)=>el.setAttribute('aria-hidden',j!==current))
 $('openHero').setAttribute('aria-description','Destaque '+(current+1)+' de '+features.length+'.')
 $('bookHero').dataset.save=a.id;$('position').textContent=(current+1)+' / '+features.length
 ;[...$('dots').children].forEach((b,n)=>b.setAttribute('aria-current',current===n));updateBooks();auto()
}
function render(){
 const q=norm($('term').value)
 $('hero').hidden=onlySaved||!$('find').hidden;auto()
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
 $('note').textContent=label+' em '+day(checked)+' de '+new Date(checked-10800000).getUTCFullYear()+' às '+clock.format(checked)+' · Horário de Brasília'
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
 const lead=active.find(a=>coverOf(a)&&a.title.length<=110)||active[0]
 const picks=[lead]
 for(const a of active)if(picks.length<5&&a.title.length<=110&&coverOf(a)&&!picks.some(b=>coverOf(b)===coverOf(a)))picks.push(a)
 if(picks.length<2)for(const a of active)if(picks.length<5&&!picks.includes(a))picks.push(a)
 features=picks.map(a=>a.id)
 order=active.filter(a=>a!==lead).map(a=>a.id);order.splice(4,0,lead.id)
 const available=cats.filter(c=>c==='Todas'||all.some(a=>a.category===c||a.tags.includes(c)))
 if(!available.includes(category))category='Todas'
 const filters=available.map(c=>'<button aria-controls="grid" data-filter="'+c+'">'+c+'</button>').join('')
 if($('filters').innerHTML!==filters)$('filters').innerHTML=filters
 if($('dots').children.length!==features.length)$('dots').innerHTML=features.map((_,i)=>'<button aria-label="Ver destaque '+(i+1)+'" data-go="'+i+'"></button>').join('')
 for(const id of ['prev','next','position','dots','rotation'])$(id).hidden=features.length<2
 $('openHero').innerHTML=picks.map(a=>'<span class="headline" aria-hidden="true"><span class="tag">'+esc(a.category)+(illustrated(a)?' <small>· Capa ilustrativa da fonte</small>':'')+'</span><span class="heroTitle'+(a.title.length>76?' longTitle':'')+'">'+esc(a.title)+'</span>'+meta(a)+'</span>').join('')
 slide(current>0?Math.max(0,picks.findIndex(a=>a.link===previous)):0);render();status(p,initial&&!host.hasAttribute('data-preview'));return true
}
const photoCredits={"https://fitnessvolt.com/wp-content/uploads/2026/12/Nick-Walker-2-1.jpg":"YouTube Nick Walker / Instagram @nick_walker39","https://www.esportelandia.com.br/thumbor/OC8d4CljRVrMxLxtuf3ah2278Ow=/1200x675/smart/filters:format(webp)/https%3A%2F%2Fmedia.esportelandia.com.br%2Fmain%2F2026%2F12%2Ffisiculturista-ilustracao.jpg":"IMAGO / Pond5 Images","https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/Design-sem-nome-67.png":"Rede social","https://correrporprazer.com/wp-content/uploads/2026/12/treino-para-10-km-dicas.jpg":"IntelligentVisualDesing / Pixabay","https://fitnessvolt.com/wp-content/uploads/2026/12/Devon-Larratt-Beats-Kamil-Jablonski-at-Eats-vs-West-28.jpg":"Instagram @east_vs_west_armwrestling_","https://www.olimpiadatododia.com.br/wp-content/uploads/2026/09/Caio-Bonfim-Santa-Fe-2026.jpg":"Alexandre Loureiro / COB","https://correrporprazer.com/wp-content/uploads/2026/12/recuperacao-na-corrida-erros-comuns.jpg":"Surprising_Media / Pixabay","https://www.esportelandia.com.br/thumbor/hppmJNDroSuryxYyQjmEGIT-nig=/1200x675/smart/filters:format(webp)/https%3A%2F%2Fmedia.esportelandia.com.br%2Fmain%2F2026%2F12%2Falongamento-antebraco-academia.jpg":"IMAGO / kaninwx","https://fitnessvolt.com/wp-content/uploads/2026/12/Jay-Cutler-1.jpg":"Instagram @jaycutler / YouTube JayCutlerTV","https://fitnessvolt.com/wp-content/uploads/2026/12/Hany-Rambod-2.jpg":"YouTube Hany Rambod","https://correrporprazer.com/wp-content/uploads/2026/12/voltar-a-correr-depois-pausa.jpg":"lograstudio / Pixabay","https://fitnessvolt.com/wp-content/uploads/2026/12/IFBB-Pro-League.jpg":"@mrolympiallc","https://fitnessvolt.com/wp-content/uploads/2026/12/2027-Arnold-Classic-UK.jpg":"Instagram @arnoldsports","https://correrporprazer.com/wp-content/uploads/2026/12/subidas-na-passadeira-treino.jpg":"Rattakarn_ / Pixabay","https://correrporprazer.com/wp-content/uploads/2026/12/exercicios-com-halteres-corredores.jpg":"stevepb / Pixabay","https://correrporprazer.com/wp-content/uploads/2026/12/geis-na-maratona-hidratos-estudo.jpg":"wal_172619_II / Pixabay","https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/Hugo-Calderano-WTT-Finals-2-1.png":"Reprodução / CBAt","https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/Design-sem-nome-53.png":"Sebastian Lasquera / Sul-Americana","https://www.olimpiadatododia.com.br/wp-content/uploads/2026/12/atletismo-kaua-sub-18-brasil.jpg":"Sebastian Lasquera / Sul-Americana"}
function illustrated(a){
 return a.source==='bb'&&/(?:\/|%2F)(?:fisiculturista-ilustracao|alongamento-antebraco-academia)\.jpg$/i.test(coverOf(a))
}
function read(id){
 const a=byId(id);opener=root.activeElement
 const photoCredit=photoCredits[coverOf(a)]
 const credit=[a.author&&a.author!==a.publisher?esc(a.author):'',a.translated?'Tradução automática do inglês':''].filter(Boolean).join(' · ')
 $('inside').innerHTML='<article class="detail">'+(coverOf(a)?pic(a,true)+'<span class="caption">Capa '+(illustrated(a)?'ilustrativa ':'')+'da fonte · '+esc(a.publisher)+(photoCredit?' · '+esc(photoCredit):'')+'</span>':'')+'<div class="inner">'+badge(a)+'<h2 id="heading">'+esc(a.title)+'</h2>'+meta(a)+'<p>'+esc(a.description)+'</p>'+(credit?'<div class="credit">'+credit+'</div>':'')+'<div class="actions flex"><a rel="noopener noreferrer" target="_blank" class="pill" href="'+esc(a.link)+'">Ler na fonte'+(a.translated?' em inglês':'')+'</a>'+book(a)+'</div><small class="hint" hidden>Salva apenas nesta sessão.</small></div></article>'
 updateBooks();document.documentElement.classList.add('newsLocked');$('modal').showModal();$('modal').scrollTop=0;auto()
}
function released(){
 if($('modal').open||!opener&&!document.documentElement.classList.contains('newsLocked'))return
 document.documentElement.classList.remove('newsLocked')
 const dest=opener?.isConnected?opener:grid.querySelector('button')||$('all');opener=null;dest.focus({preventScroll:true});auto()
}
function closeArticle(){$('modal').close();released()}
// Mantém a navegação por teclado nos controles da matéria. Esc devolve o foco ao acionador.
$('modal').addEventListener('keydown',e=>{
 if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
 const nodes=Array.from(e.currentTarget.querySelectorAll('button:enabled,a[href]')).filter(n=>n.getClientRects().length)
 if(!nodes.length)return
 const first=nodes[0],last=nodes[nodes.length-1]
 if(e.shiftKey?root.activeElement===first:root.activeElement===last){
  e.preventDefault()
  ;(e.shiftKey?last:first).focus()
 }
})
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
