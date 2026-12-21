#!/usr/bin/env node
'use strict';
/*
 * Auditoria determinística das calculadoras. Node.js sem dependências.
 * Execução: node calculos-independentes.cjs ./dist/math.js
 * As contagens são casos completos; os pontos de curva são contados à parte.
 * Avalia fidelidade matemática aos modelos declarados, não adequação clínica.
 */
const { resolve } = require('node:path');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const filename = resolve(process.argv[2] || './dist/math.js');
const Lab = require(filename);
const report = {
  node: process.version, sha256: createHash('sha256').update(readFileSync(filename)).digest('hex'),
  toleranciaAbsoluta: 1e-12, toleranciaRelativa: 1e-10, grupos: {}, avaliados: 0, aprovados: 0,
  falhas: 0, pontosDeCurvasVerificados: 0
};
function verify(group, args, fn) {
  const g = report.grupos[group] ||= {avaliados:0,aprovados:0,falhas:0};
  g.avaliados++; report.avaliados++;
  try {
    fn(...args);
    g.aprovados++; report.aprovados++;
  } catch(e) {
    g.falhas++; report.falhas++;
    if (!g.exemploDeFalha) g.exemploDeFalha = {entradas:args, detalhe:e.message};
  }
}
function expect(cond, message) { if(!cond) throw new Error(message); }
function same(actual, expected, label) {
  expect(Number.isFinite(actual) && Number.isFinite(expected) &&
    Math.abs(actual - expected) <= report.toleranciaAbsoluta + report.toleranciaRelativa * Math.abs(expected),
    label + ': recebido ' + actual + ', esperado ' + expected);
}
function rejects(fn) {
  return (...args) => {
    let got;
    try { got = fn(...args); } catch(e) {
      if (e instanceof RangeError && e.message) return;
      throw e;
    }
    throw new Error('Entrada deveria ser recusada. Recebido: ' + JSON.stringify(got).slice(0,160));
  };
}

// A fração livre é localizada por bisseção no balanço de massa, sem usar
// a expressão quadrática do produto. Constantes da convenção da ISSAM.
for (const total of [0.01,0.5,2,10,15,50,85.3,100,288.4,450.1,600,800,1300,2000,4000])
for (const shbg of [0.1,1,5,10,15.2,35,40,80,100,250,500])
for (const albumin of [0.5,2.2,3.0,3.9,4.3,4.5,5,6.1]) {
  verify('testosteronaBissecao', [total,shbg,albumin], (t,s,a)=>{
    const r = Lab.testosterone(t,s,a);
    const target = t * (25/721);
    const bound = (360 * a) / 69;
    let lo = 0, hi = target;
    for(let j=0;j<90;j++) {
      const mid = (lo+hi)/2;
      const accounted = mid + mid*bound + s/(1+1/mid);
      if(accounted < target) lo=mid; else hi=mid;
    }
    const free = (lo+hi)*0.5 * 721/25;
    const available = free + free*bound;
    same(r.free,free,'livre'); same(r.bio,available,'biodisponível');
    same(r.freePct,100*free/t,'livre %'); same(r.bioPct,100*available/t,'biodisponível %');
    expect(r.free>0 && r.free<=r.bio && r.bio<=t,'frações fora de ordem');
  });
}

// Todas as unidades têm fator inteiro na base de 0,00001 ng/dL.
const factors = {'ng/dL':100000,'ng/mL':10000000,'nmol/L':2884000,'pg/mL':10000,'pmol/L':2884};
for(const from of Object.keys(factors)) for(const to of Object.keys(factors))
for(const value of [0,0.0001,0.12,1,9.99,28.84,288.4,600,1300,25000]) {
  verify('unidades25Pares', [value,from,to], (v,src,dst)=>{
    const result=Lab.convert(v,src,dst);
    same(result,(v*factors[src])/factors[dst],'conversão');
    same(Lab.convert(result,dst,src),v,'reversão');
  });
}

// Projeção via subtração da massa de gordura, independente da expressão
// usada pelo produto para a diferença de peso.
for(const w of [46,60,70.25,75,80,85,92.5,105,127])
for(const e of [1700,2100,2400,2900,3500])
for(const current of [17,20,24.5,28,32,40])
for(const decrease of [0.25,1,2.5,4])
for(const weeks of [8,12,16,26,52]) {
  verify('deficitProjecoes',[w,e,current,current-decrease,weeks], (weight,tdee,start,end,weeks)=>{
    const r=Lab.deficit(weight,tdee,start,end,weeks);
    const fat = weight*start/100, lean=weight-fat;
    const endFat = lean*end/(100-end);
    const loss = fat-endFat, daily=loss*1100/weeks;
    same(r.lean,lean,'massa magra'); same(r.target,lean+endFat,'peso');
    same(r.loss,loss,'diferença'); same(r.daily,daily,'déficit');
    same(r.share,daily*100/tdee,'percentual do gasto');
  });
}

// O oráculo identifica por aritmética inteira cada caso de igualdade exata.
// Abaixo e acima do limite em 1 kcal/dia, a resposta deve mudar de lado.
for(let w=60;w<=100;w++) for(let s=10;s<=40;s++) for(let e=8;e<s;e++)
for(let weeks=1;weeks<=20;weeks++) {
  const num=1100*w*(s-e), den=(100-e)*weeks;
  if(num%den) continue;
  const tdee=num/den;
  if(tdee<1500 || tdee>3500) continue;
  verify('deficitIgualAoGasto',[w,tdee,s,e,weeks],rejects(Lab.deficit));
  verify('deficitAcimaDoGasto',[w,tdee-1,s,e,weeks],rejects(Lab.deficit));
  verify('deficitAbaixoDoGasto',[w,tdee+1,s,e,weeks],(...args)=>{
    same(Lab.deficit(...args).daily,tdee,'déficit inferior ao gasto');
  });
}

// Limites de volume verificados como razões inteiras em microlitros.
for(const m of [1,2,5,8,10,15,20,30,60])
for(const ml1000 of [250,300,500,1000,1500,2000,2500,3000])
for(const capacity1000 of [300,500,1000])
for(const fraction of [1,20,100,125,250,300,333,500,900,1000,1001]) {
  const args=[m,ml1000/1000,m*fraction,capacity1000/1000];
  if(fraction>1000 || ml1000*fraction>1000*capacity1000) {
    verify('volumeLimitesExcedidos',args,rejects(Lab.volume));
  } else {
    verify('volumeConversoes',args,(...values)=>{
      const r=Lab.volume(...values);
      same(r.volume,ml1000*fraction/1e6,'volume');
      same(r.scale,ml1000*fraction/1e4,'posição');
      same(r.concentration,1000*m/ml1000,'concentração');
    });
  }
}

// Soma direta de exponenciais com datas discretas. Evita a recorrência
// do produto, verificando cada amostra e o instante de cada novo registro.
for(const half of [0.5,1,1.25,2.55,5,12,28,100])
for(const amount of [0.02,1,13.5])
for(const first of [0,1,4])
for(const period of [1,7,13,30])
for(const days of [7,30,90,365]) {
  const count=Math.floor((days-first)/period)+1;
  verify('curvasPorSomaDireta',[half,amount,first,period,count,days],(...args)=>{
    const a=Lab.curve(...args);
    expect(a.length===days+1,'tamanho do vetor');
    for(let d=0;d<=days;d++) {
      let direct=0;
      for(let j=0;j<count && first+j*period<=d;j++) {
        direct+=amount*Math.exp(Math.LN2*((first+j*period)-d)/half);
      }
      same(a[d],direct,'dia '+d); report.pontosDeCurvasVerificados++;
    }
  });
}

for(const [fn,valid,zeroAllowed] of [
  ['testosterone',[600,35,4.5],[]],['convert',[10,'ng/dL','nmol/L'],[0]],
  ['deficit',[80,2400,25,21,12],[]],['volume',[5,1,50,0.3],[]],
  ['curve',[2,1,2,4,2,10],[2]]
]) for(let i=0;i<valid.length;i++) for(const bad of [NaN,Infinity,-Infinity,undefined,null,-1,0,'0',false,{},[]]) {
  if(bad===0&&zeroAllowed.includes(i))continue;
  const args=valid.slice();args[i]=bad;
  verify('entradasInvalidas',args,rejects(Lab[fn]));
}
console.log(JSON.stringify(report,null,2));
process.exitCode=report.falhas ? 1 : 0;
