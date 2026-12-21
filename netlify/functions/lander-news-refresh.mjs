import {runJob} from '../../news/edition.mjs'
export default async function refresh(){
 const state=await runJob()
 console.log(JSON.stringify({coleta:state.checkedAt,diagnosticos:state.diagnostics}))
 if(!state.items?.length)throw Error('Nenhuma notícia elegível. A edição de reserva continua disponível.')
 console.log(JSON.stringify({fontes:state.feeds,parcial:state.partial,total:state.items.length}))
}
export const config={schedule:'17 * * * *'}
