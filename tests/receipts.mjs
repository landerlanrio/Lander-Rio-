// Node 24. Só há chamadas em memória. A página de entrada pode ser diferente do perfil final.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const root=new URL('../',import.meta.url);
const {createCaptureHandler, isCaptureReceipt}=await import(new URL('commercial-capture/core.mjs',root));
const {SQLiteStore}=await import(new URL('commercial-capture/sqlite-store.mjs',root));
const local='https://isolated.example.test';
const handler=store=>createCaptureHandler({store,allowedOrigins:[local]});
const request=data=>new Request(local+'/api/commercial/lead',{
  method:'POST',headers:{origin:local,'content-type':'application/json'},body:JSON.stringify(data)
});
const fixture=(start,profile,intent)=>({
  request_id:randomUUID(),profile,intent,email:'qa@example.test',privacy_ack:true,
  origin:{entry_path:'/',page_path:'/'+start+'/'}
});
for(const [start,profile] of [['varejo','atacado'],['atacado','varejo']]){
  test(start+' → '+profile+': quatro assuntos, um único protocolo por solicitação',async t=>{
    const store=new SQLiteStore(':memory:');
    t.after(()=>store.close());
    const run=handler(store);
    for(const intent of ['consulta','orcamento','envio','suporte']){
      const data=fixture(start,profile,intent);
      const simultaneous=await Promise.all([run(request(data)),run(request(data))]);
      assert.deepEqual(simultaneous.map(r=>r.status).sort(),[200,201]);
      const first=await simultaneous.find(r=>r.status===201).json();
      const retry=await simultaneous.find(r=>r.status===200).json();
      assert.ok(isCaptureReceipt(first.receipt));
      assert.deepEqual(first,{ok:true,saved:true,receipt:first.receipt,duplicate:false,crm_status:'pending'});
      assert.deepEqual(retry,{...first,duplicate:true});
      const conflict=await run(request({...data,profile:start}));
      assert.equal(conflict.status,409);
      assert.deepEqual(await conflict.json(),{ok:false,error:'idempotency_conflict'});
      const rows=store.list().filter(row=>row.request_id===data.request_id);
      assert.equal(rows.length,1);
      assert.equal(rows[0].profile,profile);
      assert.equal(rows[0].intent,intent);
      assert.deepEqual(rows[0].origin,data.origin);
    }
    assert.equal(new Set(store.list().map(row=>row.receipt)).size,4);
  });
}
test('Resposta perdida após gravação recupera o mesmo protocolo sem gravar novamente',async t=>{
  const store=new SQLiteStore(':memory:');
  t.after(()=>store.close());
  const data=fixture('varejo','atacado','envio');
  const drop=handler({async save(row){await store.save(row);throw Error('falha simulada após commit')}});
  const failure=await drop(request(data));
  assert.equal(failure.status,503);
  assert.deepEqual(await failure.json(),{ok:false,error:'temporarily_unavailable'});
  const recovered=await handler(store)(request(data));
  assert.equal(recovered.status,200);
  const body=await recovered.json();
  assert.equal(body.duplicate,true);
  assert.equal(body.receipt,store.list()[0].receipt);
  assert.equal(store.list().length,1);
});
