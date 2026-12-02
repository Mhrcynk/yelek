// Motor 23: maç içi sakatlık seyrek (maç başına ~0,25; motor 22'de ~1,26). Eski kayıtlar (20–22) aynen oynar.
const M=require("../motor20.js");let hata=0,n=0;const ok=(v,m)=>{n++;console.log((v?"tamam  ":"HATA   ")+m);if(!v)hata++};
const R=["KL","DF","DF","OS","OS","FV","FV"],TAC=["dengeli","hucum","savunma","kontra","pres"];
const T=(s,tac)=>({str:700+s*7%60,tac,form:"2-2-2",oy:R.map((r,i)=>({pid:"p"+i,r:68+(s+i*3)%14,rol:r,rl:[r],k:1})),yd:[{pid:"y1",r:72,rol:"OS",rl:["OS"],a:[70,70,70,70,70,70]}]});
const T74=t=>({str:740,tac:t||"dengeli",form:"2-2-2",oy:R.map((r,i)=>({pid:"p"+i,r:74,rol:r,rl:[r],k:1})),yd:[]});
// motor 22 kayıtları değişmez (sabit özetler motor 22 dosyasından alındı)
const S22=[768372584,2096933725,634916146,2528504334,4284890552,4052343384,3896635271,525803016,1522951463,3589290382,1590561871,465516368];
let f=0;for(let s=0;s<12;s++){const m=M.createMatch({a:T(s,TAC[s%5]),b:T(s+5,TAC[(s+2)%5]),seed:"sabit"+s,lite:1,v:22}).play();if(m.hash!==S22[s])f++}
ok(f===0,`motor 22 kayıtları aynı özetle oynar (farklı ${f}/12)`);
ok(M.MV===23,"motor sürümü 23");
{const D={kind:"lig",k:"x",a:"a",b:"b",ka:{c:R.map((r,i)=>({pid:"p"+i,r:70}))},kb:{c:R.map((r,i)=>({pid:"q"+i,r:72}))},gi:[]};let v=0;
  for(let i=0;i<10;i++){const d={...D,k:"x"+i};if(M.skorHesap({...d,mv:22},1).v===22&&M.skorHesap({...d,mv:23},1).v===23)v++}
  ok(v===10,`sunucu skor hesabı kaydın sürümüyle oynar (${v}/10)`)}
// sakatlık sıklığı ve kalibrasyon (sabit kararlar: gol 5–7, penaltı 0,15–0,40)
const N=400;let s23=0,s22=0,g=0,pen=0,ben=0;
for(let s=0;s<N;s++){const a=()=>T74(TAC[s%5]),b=()=>T74(TAC[(s+2)%5]);
  const m=M.createMatch({a:a(),b:b(),seed:"s"+s,lite:1}).play(),m22=M.createMatch({a:a(),b:b(),seed:"s"+s,lite:1,v:22}).play();let bu=0;
  for(const e of m.ev){if(e.fx==="yor"&&e.sak){s23++;if(e.us)bu=1}if(!e.fx&&e.goal)g++;if(!e.fx&&e.kind==="pen"&&e.path&&!e.lost)pen++}ben+=bu;
  for(const e of m22.ev)if(e.fx==="yor"&&e.sak)s22++}
ok(s23/N>=.15&&s23/N<=.35,`maç başı sakatlık 0,15–0,35 (${(s23/N).toFixed(2)}; motor 22: ${(s22/N).toFixed(2)})`);
ok(ben/N<=.2,`kendi takımında sakatlık olan maç en çok %20 (%${(100*ben/N).toFixed(1)})`);
ok(g/N>=5&&g/N<=7,`maç başı gol 5–7 (${(g/N).toFixed(2)})`);
ok(pen/N>=.15&&pen/N<=.4,`maç başı penaltı 0,15–0,40 (${(pen/N).toFixed(2)})`);
// +4 güç farkı: zayıf %9–14 kazanır
{let w=0;const K=500;for(let s=0;s<K;s++){const A=T74(TAC[s%5]),B={...T74(TAC[(s+1)%5]),str:780,oy:R.map((r,i)=>({pid:"q"+i,r:78,rol:r,rl:[r],k:1}))};const m=M.createMatch({a:A,b:B,seed:"g"+s,lite:1}).play();let x=0,y=0;for(const e of m.ev)if(!e.fx&&e.goal){if(e.us)x++;else y++}if(x>y)w++}
  ok(w/K>=.09&&w/K<=.14,`+4 güç farkında zayıf takım %9–14 kazanır (%${(100*w/K).toFixed(1)})`)}
// aynı girdi aynı maç
{const o=()=>({a:T74("pres"),b:T74("kontra"),seed:"ayni",lite:1});ok(M.createMatch(o()).play().hash===M.createMatch(o()).play().hash,"aynı tohum ve girdi aynı maçı verir")}
console.log(hata?`Hata: motor 23 kuralları (${hata}/${n})`:`Tamam: motor 23 kuralları (${n} kontrol).`);process.exit(hata?1:0);
