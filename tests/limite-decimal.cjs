'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const file=require('node:path').resolve(process.argv[2]||'dist/math.js');
const Lab=require(file);
const report={sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),node:process.version,groups:{},total:0,passed:0,failed:0};
function test(input,expectSuccess,group){
  const g=report.groups[group]||={tested:0,passed:0,failed:0};
  report.total++;g.tested++;
  let value=null, reject=false;
  try{value=Lab.deficit(...input)}
  catch(e){if(!(e instanceof RangeError && e.field==='weeks'))throw e;reject=true}
  if(reject===!expectSuccess){g.passed++;report.passed++}else{g.failed++;report.failed++;g.firstFailure??={input,value}}
}
for(let w=50;w<=120;w++)for(let s=100;s<=600;s++)for(let dec=1;dec<Math.min(s-50,60);dec++){
  const num=1100*w*dec,den=1000-s+dec;
  if(num%den!==0)continue;
  const e=num/den;
  if(e<1500||e>3500)continue;
  test([w,e,s/10,(s-dec)/10,1],false,'igualdadeExata');
  test([w,e-0.01,s/10,(s-dec)/10,1],false,'excessoDeUmCentesimo');
  test([w,e+0.01,s/10,(s-dec)/10,1],true,'abaixoPorUmCentesimo');
}
console.log(JSON.stringify(report,null,2));process.exitCode=report.failed?1:0;
