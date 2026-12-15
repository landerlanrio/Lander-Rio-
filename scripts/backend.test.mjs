/* Node 24. Rode na raiz descompactada com node --test scripts/backend.test.mjs .
 * Sem tráfego real. Os dois handlers e o código Edge do pacote são executados.
 * Netlify.env, Deno.serve e fetch são substituídos. SQLite em memória simula as RPC. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const load = path => import(pathToFileURL(resolve(path)).href);
const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE ledger (id TEXT PRIMARY KEY, fingerprint TEXT, receipt TEXT NOT NULL, record TEXT)');
const url='https://artcokrtuqppgtawuczq.supabase.co';
const endpoint=url+'/functions/v1/commercial-capture-entry';
const origin='https://landerrio.com.br';
const fakeKey=randomUUID(), fakeServiceKey=randomUUID();
const settings={COMMERCIAL_EDGE_ENDPOINT:endpoint, COMMERCIAL_ALLOWED_ORIGIN:origin, COMMERCIAL_EDGE_ENVIRONMENT:'production', COMMERCIAL_EDGE_ANON_KEY:fakeKey};
const env={SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:fakeServiceKey};
let edge, mode='regular', edgeCalls=0, rpcCalls=0, unexpected=0;
const faults=[];
globalThis.Netlify={env:{get:key=>settings[key]}};
globalThis.Deno={env:{get:key=>env[key]},serve:fn=>{edge=fn;}};
globalThis.fetch=async (target, opts)=>{
  try{
    assert.equal(opts.redirect,'error');assert.ok(opts.signal instanceof AbortSignal);
    if(target===endpoint||target===endpoint+'/health'){
      assert.equal(opts.headers.apikey,fakeKey);
      assert.equal(opts.headers.Authorization,'Bearer '+fakeKey);
      if(opts.method==='POST'){
        const outbound=JSON.parse(opts.body);
        assert.deepEqual(Object.keys(outbound).sort(),['email','intent','name','origin','privacy_ack','profile','request_id']);
        assert.equal(outbound.origin.extra,undefined);
        assert.equal(outbound.email,'ficticio@example.test');
      }
      edgeCalls++;
      if(mode==='gateway-error')return Response.json({error:fakeKey},{status:500});
      if(mode==='gateway-malformed')return new Response('not-json',{status:200});
      if(mode==='gateway-timeout')throw new DOMException('Simulado','TimeoutError');
      return edge(new Request(target,opts));
    }
    rpcCalls++;
    assert.equal(opts.headers.apikey,fakeServiceKey);
    assert.equal(opts.headers.Authorization,'Bearer '+fakeServiceKey);
    if(target===url+'/rest/v1/commercial_requests?select=request_id&limit=0'){
      return Response.json([],{status:mode==='unhealthy'?403:200});
    }
    const payload=JSON.parse(opts.body);
    if(target===url+'/rest/v1/rpc/allow_commercial_capture_request'){
      assert.match(payload.p_key,/^[a-f0-9]{64}$/);
      assert.deepEqual(Object.keys(payload),['p_key']);
      if(mode==='rate')return Response.json({allowed:false,retry_after:400});
      return Response.json({allowed:true});
    }
    if(target===url+'/rest/v1/rpc/capture_commercial_request'){
      if(mode==='bad-receipt')return Response.json({saved:true,receipt:['LR-'+'A'.repeat(32)]});
      if(mode==='db-error')return Response.json({message:fakeServiceKey},{status:500});
      const record=payload.p_record;
      assert.equal(record.privacy_ack,true);
      assert.match(record.fingerprint,/^[a-f0-9]{64}$/);
      const prior=db.prepare('SELECT * FROM ledger WHERE id=?').get(record.request_id);
      if(prior&&prior.fingerprint!==record.fingerprint)return Response.json({message:'idempotency_conflict'},{status:400});
      const receipt='LR-'+record.request_id.replaceAll('-','').toUpperCase();
      if(!prior)db.prepare('INSERT INTO ledger VALUES (?,?,?,?)').run(record.request_id,record.fingerprint,receipt,JSON.stringify(record));
      return Response.json({saved:true,receipt,duplicate:!!prior,crm_status:'pending'});
    }
    unexpected++; throw Error('Destino inesperado na simulação');
  }catch(err){if(err.name!=='TimeoutError')faults.push(err.message);throw err;}
};
const {default:lead,config:lc}=await load('netlify/functions/commercial-lead.mjs');
const {default:health,config:hc}=await load('netlify/functions/commercial-health.mjs');
await load('supabase/functions/commercial-capture-entry/index.ts');
const request=(data,src=origin,headers={})=>new Request(origin+lc.path,{method:'POST',headers:{origin:src,'content-type':'application/json;charset=utf-8',...headers},body:typeof data==='string'? data:JSON.stringify(data)});
const probe=()=>health(new Request(origin+hc.path));
const fixture=(extra={})=>({request_id:randomUUID(),profile:'varejo',intent:'consulta',email:'  FICTICIO@example.test  ',name:' QA ',privacy_ack:true,origin:{entry_path:'/contato/',page_path:'/varejo/',utm_source:'Google',utm_medium:'organic',utm_campaign:'lr-123456',extra:'redacted@example.test'},...extra});
const count=()=>Number(db.prepare('SELECT COUNT(*) AS n FROM ledger').get().n);
async function verify(result,code,error){
  assert.equal(result.status,code);assert.equal(result.headers.get('cache-control'),'no-store');
  const body=await result.json(), raw=JSON.stringify(body);
  for(const item of [fakeKey,fakeServiceKey,'example.test','@','fingerprint'])assert.equal(raw.includes(item),false);
  if(error)assert.deepEqual(body,{ok:false,error}); return body;
}
test('Rotas, métodos, limite da Netlify e JWT do Supabase',()=>{
  assert.equal(typeof edge,'function');assert.equal(lc.path,'/api/commercial/lead');assert.deepEqual(lc.method,['POST']);assert.equal(hc.path,'/api/commercial/health');assert.deepEqual(hc.method,['GET']);
  assert.deepEqual(lc.rateLimit,{action:'rate_limit',aggregateBy:['domain','ip'],windowSize:60,windowLimit:10});
  assert.match(readFileSync('supabase/config.toml','utf8'),/\[functions\.commercial-capture-entry\]\s+verify_jwt\s*=\s*true/);
  for(const f of ['core.mjs','production-edge.mjs','supabase-store.mjs'])assert.deepEqual(readFileSync('commercial-capture/'+f),readFileSync('supabase/functions/commercial-capture-entry/'+f));
});
test('Health normal e falha de acesso à fila',async()=>{
  const result=await verify(await probe(),200);
  assert.equal(result.environment,'production');assert.equal(result.storage_ready,true);assert.equal(result.crm_sync_enabled,false);assert.equal(result.outbound_enabled,false);assert.equal(result.capture_path,lc.path);
  mode='unhealthy';await verify(await probe(),503,'temporarily_unavailable');mode='regular';
});
test('Métodos indevidos e origens de terceiros são bloqueados antes da Edge',async()=>{
  const before=edgeCalls;
  await verify(await lead(new Request(origin+lc.path)),405,'method_not_allowed');
  await verify(await health(request(fixture())),405,'method_not_allowed');
  for(const src of ['','https://landerrio.com.br.example.test','http://landerrio.com.br'])await verify(await lead(request(fixture(),src)),403,'origin_not_allowed');
  assert.equal(edgeCalls,before);
});
test('Integração dos dois perfis e origens, cadastro, normalização, duplicata e conflito',async()=>{
  for(const [src,profile] of [[origin,'varejo'],['https://www.landerrio.com.br','atacado']]){
    const input=fixture({profile}),before=count();
    const body=await verify(await lead(request(input,src)),201);
    assert.match(body.receipt,/^LR-[A-F0-9]{32}$/);assert.equal(body.saved,true);assert.equal(body.duplicate,false);assert.equal(body.crm_status,'pending');
    const saved=JSON.parse(db.prepare('SELECT record FROM ledger WHERE id=?').get(input.request_id).record);
    assert.equal(saved.email,'ficticio@example.test'); assert.equal(saved.name,'QA');
    assert.deepEqual(saved.origin,{entry_path:'/contato/',page_path:'/varejo/',utm_source:'google',utm_medium:'organic',utm_campaign:'lr-123456'});
    const retry=await verify(await lead(request(input,src)),200);
    assert.equal(retry.receipt,body.receipt);assert.equal(retry.duplicate,true);
    await verify(await lead(request({...input,intent:'suporte'},src)),409,'idempotency_conflict');
    assert.equal(count(),before+1);
  }
});
test('Privacidade, campo extra, identidade, honeypot e dados malformados',async()=>{
  const before=rpcCalls;
  for(const [change,reason] of [[{privacy_ack:false},'privacy_required'],[{privacy_ack:'true'},'privacy_required'],[{website:'spam'},'invalid_request'],[{request_id:'x'},'invalid_request_id'],[{name:'<tag>'},'invalid_name'],[{extra:1},'unexpected_field'],[{email:'bad'},'invalid_email'],[{profile:'admin'},'invalid_intent']])await verify(await lead(request(fixture(change))),400,reason);
  await verify(await lead(request('{')),400,'invalid_json');assert.equal(before,rpcCalls);
});
test('Campos de tipo incorreto são recusados ainda na função da Netlify',async()=>{
  const before=edgeCalls;
  for(const [change,reason] of [[{request_id:[randomUUID()]},'invalid_request_id'],[{email:['ficticio@example.test']},'invalid_email'],[{name:['QA']},'invalid_name'],[{origin:[]},'invalid_request'],[{origin:'/'},'invalid_request']]){
    await verify(await lead(request(fixture(change))),400,reason);
  }
  assert.equal(edgeCalls,before);
});
test('Tamanho em bytes UTF-8 e tipo de conteúdo antes da ponte',async()=>{
  const before=edgeCalls;
  await verify(await lead(request('é'.repeat(4097))),413,'payload_too_large');
  await verify(await lead(request(fixture(),origin,{'content-length':'9000'})),413,'payload_too_large');
  await verify(await lead(request(fixture(),origin,{'content-type':'text/plain'})),415,'invalid_content_type');
  assert.equal(before,edgeCalls);
});
test('Limite de requisições, recibo inválido, timeout, banco e gateway indisponíveis',async()=>{
  const before=count();mode='rate';const limited=await lead(request(fixture()));
  await verify(limited,429,'rate_limited');assert.equal(limited.headers.get('retry-after'),'60');
  for(const fault of ['bad-receipt','db-error','gateway-timeout','gateway-error','gateway-malformed']){
    mode=fault;await verify(await lead(request(fixture())),503,'temporarily_unavailable');
  }
  mode='regular';assert.equal(before,count());
});
test('Configurações de ambiente divergentes nunca enviam a terceiros',async()=>{
  const before=edgeCalls;
  for(const [k,v] of [['COMMERCIAL_EDGE_ANON_KEY',''],['COMMERCIAL_EDGE_ENDPOINT',endpoint+'?q=1'],['COMMERCIAL_ALLOWED_ORIGIN','https://example.test'],['COMMERCIAL_EDGE_ENVIRONMENT','isolated-staging'],['COMMERCIAL_SUPABASE_SERVICE_ROLE_KEY','x'],['COMMERCIAL_SUPABASE_URL',url]]){
    const old=settings[k]; settings[k]=v;
    await verify(await lead(request(fixture())),503,'temporarily_unavailable');await verify(await probe(),503,'temporarily_unavailable');settings[k]=old;
  }
  assert.equal(before,edgeCalls);
});
test('Somente duas linhas locais, nenhuma chamada inesperada, nenhum erro oculto',()=>{
  assert.equal(count(),2);assert.equal(unexpected,0);assert.deepEqual(faults,[]);db.close();
});
