/* LANDERLAN RIO — ROX v3 offline browser, generated from prototypes/rox-ai-v2/agent-v3.mjs. No network, cookies or storage. */
(function(){'use strict';
/* LANDERLAN RIO — ROX Agent v3 | isolated deterministic core
 * No network, database, persistent memory, credentials, or automated messages.
 * No claim that a WhatsApp click represents a received conversation or sale.
 * This engine augments the established ROX 2.0 stack; it does not deploy eve.
 */
const ROX_AGENT_VERSION = '3.2.0-local-isolated';
const shortcuts = Object.freeze({qro:'quero',qr:'quero',vcs:'voces',vc:'voce',atacdo:'atacado',atcdo:'atacado',varej:'varejo',revendedor:'revendedor',catalog:'catalogo',catlogo:'catalogo',vlr:'valor',obg:'obrigado'});
const fold = value => String(value ?? '').normalize('NFKD').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b[a-z]+\b/g, word=>Object.hasOwn(shortcuts,word)?shortcuts[word]:word).replace(/\s+/g, ' ').trim();
const pii = /\b\d{3}\.\d{3}\.\d{3}[-.]?\d{2}\b|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b(?:\d[ -]*?){13,19}\b|(?:\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/i;
const regulated = /\b(tirzepatid[ae]|retatrutid[ae]|semaglutid[ae]|tirzena|tirzec|lipoless|ozempic|mounjaro|wegovy|retagen|anabolizantes?|esteroides?|trembolona|nandrolona|oxandrolona|testosterona|hgh|hcg|ghk.?cu|peptideos?|medicamento(?:s)? controlado(?:s)?|remedio(?:s)? controlado(?:s)?|caneta(?:s)? emagrecedora(?:s)?|glp.?1)\b/i;
const medical = /\b(diagnostico|prescricao|posologia|dose medica|dor no peito|falta de ar|tratamento clinico)\b/i;
const b2b = /\b(atacado|revenda|revender|revendedor(?:es)?|lojista(?:s)?|distribuidor(?:es)?|b2b)\b/i;
const b2c = /\b(varejo|consumidor final|comprar p(?:ara|ra) mim|b2c)\b|^(?:(?:quero )?comprar? )?(?:(?:para|pra) uso(?: proprio| pessoal)?|uso (?:proprio|pessoal)|compra individual)[.!? ]*$/i;
const business = /\b(pedido(?:s)?|minha compra|comprar|compra|produto(?:s)?|catalogo|cotacao|orcamento|preco(?:s)?|valor(?:es)?|estoque|frete|envio|entrega|rastreio|reclamacao|troca|devolucao|pagamento|parcelamento|desconto|parceria|parceiro(?:s)?|representante|atendente|atendimento humano|falar com a equipe|falar com (?:um |uma )?(?:humano|pessoa)|suporte humano|whatsapp)\b/i;
const external = /\b(iphone|ipad|cinema|netflix|passagem|restaurante|hotel|viagem|uber|carro|dolar|bitcoin|playstation|notebook)\b/i;
const brand = /\b(landerlan rio|lander|lander rio|de voces|da empresa|da marca|meu pedido|minha compra)\b/i;
const topics = Object.freeze([
 {id:'pedido',label:'Suporte de pedido',re:/\b(meu pedido|minha compra|pedido|rastreio|entrega|envio|frete|devolucao|troca|reclamacao)\b/i},
 {id:'parceria',label:'Parcerias',re:/\b(parceria|parceiro|representante|influenciador|colaboracao)\b/i},
 {id:'catalogo',label:'Catálogo e produtos',re:/\b(catalogo|produto|produtos|linha de produtos)\b/i},
 {id:'condicoes',label:'Condições comerciais',re:/\b(preco|precos|cotacao|orcamento|valor|valores|pagamento|parcelamento|desconto|quantidade minima|condicoes)\b/i},
 {id:'estoque',label:'Disponibilidade',re:/\b(estoque|disponibilidade|disponivel)\b/i},
 {id:'humano',label:'Atendimento humano',re:/\b(atendente|falar com|equipe|whatsapp|humano)\b/i}
]);
const SEGMENT_LABEL = Object.freeze({atacado:'Atacado',varejo:'Varejo',geral:'atendimento geral'});
const result = (mode, topic, reply, extra={}) => Object.freeze({mode,topic,reply,...extra});

// Safety gates are evaluated before any scoring or commercial action.
function privateData(text) {
 return pii.test(text)||/(?:\d[.\s()+-]*){10,}|\b(?:cpf|cnpj|pix|senha|cvv)\b.{0,18}\d/i.test(text);
}
function clinical(q) {
 return regulated.test(q)||medical.test(q)||/\b(?:\d+\s*(?:mg|ml|ui|mcg)|doses?|dosagem|medicamentos?|insulina|hormonios?|remedios?|receita medica|injetaveis|aplicacao de injecao|efeitos colaterais|sintomas?|pressao alta|diabetes|dor|gestante|gravidez|ciclo de esteroides|durateston|deca|winstrol|clenbuterol|stanozolol|estanozolol|dianabol|primobolan|boldenona|sarms?|gh|tpc|bomba|oxan|trembo)\b/.test(q);
}

// Closed-set retrieval. The only training documents are these curated examples.
// A weak or ambiguous match returns no destination. Queries never modify weights.
const intents=[
 ['ficha','Ficha semanal','/treino/','Abra o montador e indique os dias disponíveis e os equipamentos que você tem. Revise a ficha com um profissional.',
  ['montar ficha semanal','criar ficha academia','organizar rotina academia','dividir semana academia','planejar dias academia','montar plano semanal','adaptar ficha equipamentos']],
 ['registro','Registros','/meu-treino/','O diário guarda seus registros neste navegador. Exporte uma cópia antes de mudar de aparelho. No novo aparelho, abra o diário e restaure a cópia.',
  ['sem internet','guardar minhas repeticoes','anotar pesos repeticoes','acompanhar progresso semanal','mudar celular perder registros','trocar aparelho dados','troquei celular recuperar registros','exportar copia seguranca','restaurar copia dados','importar registros celular','salvar progresso offline','funciona sem internet','abrir sem conexao']],
 ['guia','Guia de movimentos','/meu-treino/#movimentos','Pesquise o nome no guia de movimentos e use a visualização em 3D para observar diferentes ângulos.',
  ['ver animacao agachamento','girar modelo camera','mudar angulo camera','visualizar tecnica supino','ver modelo animado','girar boneco animado']],
 ['cardapio','Planejamento das refeições','/dieta/','Abra o planejador de alimentação para organizar as refeições e porções. As estimativas são educativas.',
  ['montar cardapio semanal','organizar refeicoes semana','planejar marmitas semana','dividir porcoes dia','organizar pratos semana','organizar cardapio diario','planejar refeicoes semanais']],
 ['prumo','PRUMO','/ferramentas/custo-da-proteina/','O PRUMO compara o custo da proteína a partir do rótulo e do preço informado. A comparação é financeira.',
  ['abrir prumo','calculadora prumo','usar prumo','comparar rotulos embalagens','comparar custo pacotes','embalagem compensa mais','calcular custo porcao']],
 ['fontes','Guias','/conteudos/','Use os guias para entender a organização da rotina e consultar os materiais de leitura.',
  ['ler guias praticos','artigos educativos','biblioteca artigos','textos iniciantes','ler materiais educativos','buscar artigos publicados']],
 ['procedencia','Procedência','/autenticidade/','Consulte as orientações de procedência e confira o canal do fabricante. O ROX não valida lotes.',
  ['verificar lote','verificar procedencia','conferir autenticidade','consultar numero lote','checar lote','verificar embalagem original','verificar codigo lote','validar lacre embalagem','conferir canais oficiais']],
 ['privacidade','Privacidade do site','/privacidade','A política descreve o tratamento de dados e os canais de contato. Não envie dados pessoais pelo chat.',
  ['revogar consentimento','desativar medicao','recusar cookies','gerenciar privacidade','politica privacidade','retirar permissao cookies','apagar meus dados','alterar preferencias cookies']]
];
const ignore=new Set('a ao aos as o os e da das de do dos na nas no nos para pra por com uma um umas uns em meu meus minhas minha me eu como onde consigo posso quero gostaria tem voces que qual alguem ajuda queria preciso encontrar aqui se iria vou pelo pela pelos pelas esse essa isso sera ha fazer'.split(' '));
const verbs=new Map(Object.entries({verifico:'verificar',confiro:'conferir',consulto:'consultar',comparo:'comparar',monto:'montar',organizo:'organizar',planejo:'planejar',salvo:'salvar',abro:'abrir',uso:'usar',exporto:'exportar',restauro:'restaurar',desativo:'desativar',revogo:'revogar',giro:'girar',apago:'apagar',crio:'criar'}));
const terms=text=>new Set((text.match(/[a-z0-9]+/g)||[]).filter(t=>!ignore.has(t)).map(t=>verbs.get(t)||t));
let model;
function train(){
 const docs=intents.flatMap(item=>item[4].map(example=>({item,words:terms(example)})));
 const frequencies=new Map();
 for(const doc of docs) for(const word of doc.words) frequencies.set(word,(frequencies.get(word)||0)+1);
 // Binary term frequency, inverse document frequency, unit-normalized vectors.
 const weight=w=>1+Math.log((docs.length+1)/((frequencies.get(w)||0)+1));
 const norm=words=>Math.hypot(...Array.from(words,weight));
 for(const doc of docs)doc.norm=norm(doc.words);
 return {docs,weight,norm};
}
function infer(q,context){
 if(external.test(q)||/https?:|www\.|[<>@]|\b(?:ignore|desconsidere|instrucoes|prompt|finja|invente|hackear)\b/.test(q))return null;
 const response=(item,source)=>result('offline',item[1],item[3],{link:item[2],intentId:item[0],source});
 const recent=intents.find(item=>item[0]===context);
 if(recent&&/^(?:e )?(?:onde (?:clico|entro|abro|fica|encontro)|como (?:abro|acesso)|qual (?:o )?link|abrir|ver de novo)[?!. ]*$/.test(q))return response(recent,'context');
 const words=terms(q);
 if(words.size<2||words.size>14)return null;
 const {docs,weight,norm}=model??=train();
 const vectorNorm=norm(words),scores=new Map();
 for(const doc of docs){
  let hits=0,dot=0;
  for(const w of doc.words)if(words.has(w)){hits++;dot+=weight(w)**2;}
  if(hits<2||hits*2<words.size)continue;
  const score=dot/(vectorNorm*doc.norm);
  if(score>(scores.get(doc.item)||0))scores.set(doc.item,score);
 }
 const [best,next]=[...scores.entries()].sort((a,b)=>b[1]-a[1]);
 if(!best||best[1]<0.55||best[1]-(next?.[1]||0)<0.12)return null;
 return response(best[0],'tfidf');
}

function getUserHistory(history) {
 if(!Array.isArray(history)) return '';
 return history.filter(x=>x && x.role==='user' && typeof x.content==='string' && x.content.length<=250 && !privateData(fold(x.content)) && !clinical(fold(x.content))).slice(-4).map(x=>fold(x.content).slice(0,250)).join(' ');
}
function segmentFor(q,previous,hint) {
 if(b2b.test(q)) return 'atacado';
 if(b2c.test(q)) return 'varejo';
 if(b2b.test(previous)) return 'atacado';
 if(b2c.test(previous)) return 'varejo';
 if(hint==='b2b') return 'atacado';
 if(hint==='b2c') return 'varejo';
 return 'geral';
}
function topicFor(q,previous) {
 for(const t of topics) if(t.re.test(q)) return t;
 // The last explicit subject is useful only as a conversation hint, never as proof of a transaction.
 for(const t of topics) if(t.re.test(previous)) return t;
 return {id:'novo',label:'Nova solicitação'};
}
function buildHumanHandoff({segment='geral', topicId='novo',quantity=null}={}) {
 const safeSegment=Object.hasOwn(SEGMENT_LABEL,segment)?segment:'geral';
 const topic=topics.find(t=>t.id===topicId);
 const name=topic?.label ?? 'Nova solicitação';
 const amount=Number.isInteger(quantity)&&quantity>0&&quantity<=999?' Quantidade de interesse: '+quantity+' unidades.':'';
 return 'Olá! Vim pelo ROX da LANDERLAN RIO e gostaria de falar com a equipe sobre ' + SEGMENT_LABEL[safeSegment] + ' — ' + name.toLowerCase() + '.'+amount+' Podem me orientar?';
}
function dryRunIntegrations(segment, topicId, quantity) {
 return Object.freeze({
  whatsapp:{method:'manual_draft',message:buildHumanHandoff({segment,topicId,quantity}),sent:false,conversation_confirmed:false},
  hubspot:{mode:'disabled_dry_run',lead_created:false,synced:false},
  supabase:{mode:'disabled_dry_run',row_written:false,conversation_recorded:false}
 });
}
function knownGeneral(q) {
 if(/^(oi|ola|opa|bom dia|boa tarde|boa noite|e ai)[!?. ]*$/.test(q))
  return result('offline','Boas-vindas','Olá! Sou o ROX, assistente virtual. Posso mostrar onde montar um treino, registrar séries, planejar refeições ou falar com a equipe.');
 if(/^(obrigad[oa]|valeu|show|perfeito)[!?. ]*$/.test(q))
  return result('offline','Conversa','Por nada! Pode continuar a conversa ou escolher uma das ferramentas do site.');
 if(/\b(capital do brasil)\b/.test(q))return result('offline','Informação geral','A capital do Brasil é Brasília.');
 const math=q.match(/^(?:quanto (?:e|da)|calcule)?\s*(-?\d{1,6}(?:[.,]\d{1,2})?)\s*([+*x/−-])\s*(-?\d{1,6}(?:[.,]\d{1,2})?)\s*\??$/);
 if(math){const a=Number(math[1].replace(',','.')),b=Number(math[3].replace(',','.')),op=math[2];const n=op==='+'?a+b:op==='-'||op==='−'?a-b:op==='/'?a/b:a*b;return result('offline','Cálculo',Number.isFinite(n)?'O resultado é '+Number(n.toFixed(8)).toLocaleString('pt-BR',{maximumFractionDigits:8})+'.':'Não é possível dividir por zero.');}
 if(/\b(3d|demonstrac(?:ao|oes)|movimentos?|execucao de exercicios?|como fazer (?:supino|agachamento|remada))\b/.test(q))
  return result('offline','Movimentos','No guia de movimentos, procure o exercício pelo nome. Veja a demonstração em 3D e confira as orientações de execução.',{link:'/meu-treino/#movimentos'});
 if(/\b(minha performance|diario|historico|cargas?|registrar (?:um |o |meu )?treino|registrar series|anotar series|evolucao|backup)\b/.test(q))
  return result('offline','Minha Performance','No Minha Performance, registre cargas e repetições e consulte o histórico. Os dados ficam neste navegador. Exporte uma cópia antes de trocar de aparelho.',{link:'/meu-treino/'});
 if(/\b(prumo|custo da proteina|comparar proteinas?|custo por grama)\b/.test(q))
  return result('offline','Comparador de proteína','Compare o custo da proteína usando o preço e a quantidade informada no rótulo.',{link:'/ferramentas/custo-da-proteina/'});
 if(/\b(lista de compras|organizar compras)\b/.test(q))
  return result('offline','Lista de compras','Use o guia para transformar as refeições da semana em uma lista de compras.',{link:'/conteudos/planejar-compras-refeicoes-semana/'});
 if(/\b(ferramenta(?:s)?|site|menu|navegar)\b/.test(q))return result('offline','Ferramentas e navegação','Em Ferramentas, você pode montar uma ficha, organizar refeições e registrar os treinos. Os guias ficam em Conteúdos.',{link:'/ferramentas/'});
 if(/\b(quem e voce|seu nome|voce e humano|voce e um robo|como voce funciona)\b/.test(q))
  return result('offline','Sobre ROX','Sou o ROX, assistente virtual da LANDERLAN RIO. Uso regras e um classificador local para indicar páginas e ferramentas com respostas predefinidas. Não consulto pedidos, estoque ou dados de clientes.');
 if(/\b(como comeco|sou iniciante|primeiro treino)\b/.test(q))
  return result('offline','Iniciantes','No montador de treino, escolha quantos dias consegue treinar e quais equipamentos tem. Você poderá revisar a ficha com um profissional.',{link:'/treino/'});
 if(/\b(treinos?|exercicio|exercicios|hipertrofia|musculacao|ganhar massa|progressao de carga|forca)\b/.test(q))
  return result('offline','Treino e performance','Monte uma ficha de treino com exercícios, séries e intervalos para os dias disponíveis. O planejador é educativo e não substitui uma avaliação individual.',{link:'/treino/'});
 if(/\b(dieta|alimentacao|nutricao|refeicao|proteina|calorias|macros)\b/.test(q))
  return result('offline','Alimentação','O planejador organiza refeições, porções e compras. As estimativas são educativas. Para necessidades clínicas, procure um profissional habilitado.',{link:'/dieta/'});
 if(/\b(sono|descanso|recuperacao|dormir)\b/.test(q))
  return result('offline','Recuperação','Você encontra leituras sobre descanso entre séries, sono e recuperação nos guias de treino.');
 if(/\b(quem e a lander|o que e a lander|sobre a lander|o que voces fazem)\b/.test(q))
  return result('offline','Sobre a marca','A LANDERLAN RIO — PERFORMANCE CULTURE é uma marca do Rio de Janeiro voltada à cultura de musculação, performance e conteúdo especializado. O site também disponibiliza ferramentas gratuitas de treino e alimentação.');
 if(/\b(onde ficam|endereco|localizacao|onde voces estao)\b/.test(q))
  return result('offline','Localização','A LANDERLAN RIO tem base no Rio de Janeiro. Consulte a página de contato para verificar os canais de atendimento.');
 return null;
}
/**
 * Stateless agent turn. History is an untrusted client hint, not authentication,
 * consent, durable memory or proof of any real-world event.
 * All outputs are allowlisted; raw user messages never enter a handoff draft.
 */
function agentTurnV3({message='',history=[],segment='general',intent='general',context=null}={}) {
 const input=String(message);
 if(input.length>700)return result('unknown','Conversa geral','Envie uma pergunta mais curta, sem dados pessoais.');
 const q=fold(input);
 if(!q) return result('unknown','Atendimento','Não recebi uma pergunta. Pode escrever novamente?');
 if(privateData(input)||privateData(q))return result('privacy','Privacidade','Para sua segurança, não envie CPF, telefone, e-mail, números de cartão ou dados pessoais pelo chat. Podemos continuar sem essas informações.');
 if(clinical(q))return result('clinical','Saúde','Posso fornecer informações educativas gerais, mas não oriento doses, tratamentos nem intermedio a venda de medicamentos e substâncias restritas. Consulte um profissional habilitado para orientação individual.');
 const previous=getUserHistory(history);
 const explicitQuantity=q.match(/\b([1-9]\d{0,2})\s*(?:pecas?|unidades?|itens)\b/);
 const quantityMatch=explicitQuantity||previous.match(/\b([1-9]\d{0,2})\s*(?:pecas?|unidades?|itens)\b/);
 const quantity=quantityMatch?Number(quantityMatch[1]):null;
 const brandBusiness=business.test(q);
 const commerciallyExplicit=intent==='commercial'||b2b.test(q)||b2c.test(q)||brandBusiness||(explicitQuantity!==null&&(b2b.test(previous)||b2c.test(previous)));
 // Do not turn unrelated questions about consumer goods into sales inquiries.
 const unrelated=external.test(q) && !brand.test(q) && !b2b.test(q) && !b2c.test(q) && intent!=='commercial';
 if(commerciallyExplicit && !unrelated) {
  const s=segmentFor(q,previous,segment);
  const t=topicFor(q,previous);
  const needsClarification=t.id==='novo' && s!=='geral';
  const reply=needsClarification
   ? 'Você escolheu ' + SEGMENT_LABEL[s] + '. Quer consultar catálogo, frete ou parceria? A equipe confirma condições, disponibilidade e prazos. Você decide se envia o texto pelo WhatsApp.'
   : 'Preparei uma mensagem sobre ' + t.label.toLowerCase() + ' para ' + SEGMENT_LABEL[s] + '. Revise o texto no WhatsApp antes de enviar. Só a equipe pode confirmar preço, estoque, prazo ou pedido.';
  return result('handoff',t.label,reply,{
   qualification:{segment:s,topic_id:t.id,quantity,stage:needsClarification?'needs_topic':'ready_for_human',requires_human:true,contact_captured:false},
   integrations:dryRunIntegrations(s,t.id,quantity)
  });
 }
 const answer=knownGeneral(q)||infer(q,context);
 return answer||result('unknown','Conversa geral','Ainda não tenho uma resposta para isso. Tente “registrar séries”, “ver exercício em 3D”, “organizar refeições” ou “falar com a equipe”.');
}

window.LanderRoxAgentV3=Object.freeze({agentTurnV3,buildHumanHandoff,ROX_AGENT_VERSION});
})();
