// Motor 20 kalibrasyonu. Binlerce maç, tam sayı, aynı tohum aynı sonuç.
// Çalıştır: node tests/motor20.js
const fs=require("fs"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"..","motor20.js"),"utf8");
for(const bad of ["Math.pow","Math.sin","Math.cos","Math.exp","Math.random","Math.hypot"])if(src.includes(bad)){console.log("HATA kayan nokta:",bad);process.exit(1)}
const M=require(path.join(__dirname,"..","motor20.js"));
function team(str,tac){const R=["KL","DF","DF","OS","OS","FV","FV"],oy=[];for(let i=0;i<7;i++)oy.push({pid:"p"+i,r:72,rol:R[i],y:i===5?"bitirici":""});return {str:str*10,chem:30,tac:tac||"dengeli",pen:0,form:"2-2-2",oy,yd:[]}}
function batch(n,sa,sb){const A={gol:0,sut:0,isb:0,faul:0,sari:0,kir:0,kor:0,pen:0,pas:0,po:0,xg:0,w:0,d:0,l:0,fin:0,tac:0},dk={};
  for(let i=0;i<n;i++){const m=M.createMatch({a:team(sa),b:team(sb),seed:"k"+sa+"-"+sb+"-"+i,lite:1}).play();const I=m.istat;
    A.gol+=I.gol;A.sut+=I.sut;A.isb+=I.isb;A.faul+=I.faul;A.sari+=I.sari;A.kir+=I.kirmizi;A.kor+=I.kor;A.pen+=I.pen;A.pas+=I.pas;A.po+=I.pasOk;A.xg+=I.xg;A.tac+=I.tac;
    if(I.ga>I.gb)A.w++;else if(I.ga===I.gb)A.d++;else A.l++;
    for(const q in I.dk)dk[q]=(dk[q]||0)+I.dk[q];
    let last=null,nr=0;for(const e of m.ev){if(e.kind==="ofsayt"||e.fx==="ofsayt")A.off=1;if(e.fx||!e.path)continue;const id=(e.us?"a":"b")+e.path[e.path.length-1];if(id===last){nr++;if(nr>=3)A.fin++}else{last=id;nr=1}}}
  const ks=Object.keys(dk);let mx=0,sm=0;ks.forEach(q=>{mx=Math.max(mx,dk[q]);sm+=dk[q]});
  return {gol:A.gol/n,sut:A.sut/n,sot:100*A.isb/A.sut,xg:A.xg/A.sut/1000,faul:A.faul/n,sari:A.sari/n,kir:A.kir/n,kor:A.kor/n,pen:A.pen/n,pas:100*A.po/A.pas,tac:A.tac/n,W:100*A.w/n,D:100*A.d/n,L:100*A.l/n,fin:A.fin,off:A.off||0,yig:mx/(sm/ks.length),n}}
const ar=(ad,v,a,b)=>v<a||v>b?ad+" "+v.toFixed(2)+" ("+a+"–"+b+")":"";
const esit=batch(6000,76,76),fark=batch(4000,80,76);
const hata=[
  ar("gol",esit.gol,5,7),ar("şut",esit.sut,24,34),ar("isabet",esit.sot,40,50),ar("xg",esit.xg,.18,.24),
  ar("faul",esit.faul,6,12),ar("sarı",esit.sari,.8,1.5),ar("kırmızı",esit.kir,.03,.08),ar("korner",esit.kor,3,6),
  ar("penaltı",esit.pen,.2,.45),ar("pas",esit.pas,72,82),ar("beraberlik",esit.D,15,22),ar("yığılma",esit.yig,1,1.4),
  esit.fin?"üst üste 3 bitirici "+esit.fin:"",esit.off?"ofsayt var":"",
  ar("+4 kayıp",fark.L,9,17)
].filter(Boolean);
const a=M.createMatch({a:team(76),b:team(76),seed:"ayna",lite:1}).play();
const b=M.createMatch({a:team(76),b:team(76),seed:"ayna",lite:1}).play();
if(a.hash!==b.hash||JSON.stringify(a.ev)!==JSON.stringify(b.ev))hata.push("aynı tohum farklı sonuç");
if(M.isqrt(10)!==3)hata.push("karekök");
// her kart ve her karar etkili (gol farkı, 2.000 maç)
function T2(o){o=o||{};const R2=["KL","DF","DF","OS","OS","FV","FV"],oy=[];for(let i=0;i<7;i++)oy.push({pid:"p"+i,r:(o.r&&o.r[i])||74,rol:R2[i],rl:[R2[i]],y:(o.y&&o.y[i])||"",k:1});return {str:740,tac:o.tac||"dengeli",pen:0,oy,yd:o.yd||[],pl:o.pl,ht:o.ht,uy:o.uy}}
function gfark(fa,fb,n,inp){let g=0;for(let i=0;i<(n||2000);i++){const I=M.createMatch({a:fa(),b:fb(),seed:"e"+i,lite:1,inputs:inp?inp(i):[]}).play().istat;g+=I.ga-I.gb}return g/(n||2000)}
const E0=()=>T2(),etki=[
  ["kaleci +12",gfark(()=>T2({r:[86]}),E0),.3,2],
  ["defans +12",gfark(()=>T2({r:[74,86,86]}),E0),.2,2],
  ["forvet +8",gfark(()=>T2({r:[74,74,74,74,74,82,82]}),E0),.25,2],
  ["yedek 82, 21. dk",gfark(()=>T2({yd:[{pid:"y",r:82,rol:"FV",rl:["FV"]}]}),E0,2000,()=>[{tip:"deg",side:"a",dk:21,j:5,yd:0}]),.08,1],
  ["taze yedek 74, 21. dk",gfark(()=>T2({yd:[{pid:"y",r:74,rol:"FV",rl:["FV"]}]}),E0,2000,()=>[{tip:"deg",side:"a",dk:21,j:5,yd:0}]),.03,1],
  ["planlı yedek",gfark(()=>T2({yd:[{pid:"y",r:78,rol:"OS",rl:["OS"]},{pid:"z",r:78,rol:"FV",rl:["FV"]}]}),E0),.06,1],
  ["devre arası Kontra (rakip Hücum)",gfark(()=>T2(),()=>T2({tac:"hucum"}),2000,()=>[{tip:"tak",side:"a",dk:21,t:"kontra"}])-gfark(()=>T2(),()=>T2({tac:"hucum"})),.25,2],
  ["plan: devre arası Kontra",gfark(()=>T2({ht:"kontra"}),()=>T2({tac:"hucum"}))-gfark(()=>T2(),()=>T2({tac:"hucum"})),.25,2],
  ["uyum +1",gfark(()=>T2({tac:"hucum",uy:{hucum:1}}),()=>T2({tac:"hucum"})),.1,1],
  ...["bitirici","duvar","kaptan","penalti"].map(y=>["yetenek "+y,gfark(()=>T2({y:y==="duvar"?["","duvar"]:["","","","",y==="penalti"?"penalti":"",y==="bitirici"?"bitirici":y==="kaptan"?"kaptan":""]}),E0),.06,1]),
  ["yetenek kontracı (Kontra'da)",gfark(()=>T2({tac:"kontra",y:["","","","","","kontraci"]}),()=>T2({tac:"kontra"})),.06,1]];
for(const[ad,v,lo,hi]of etki)if(v<lo||v>hi)hata.push(ad+" "+v.toFixed(2)+" ("+lo+"–"+hi+")");
// taktik: Dengeli ödülsüz, her taktik birini yener birine yenilir
const TK=["dengeli","hucum","savunma","kontra","pres"],YEN={kontra:"hucum",hucum:"savunma",savunma:"pres",pres:"kontra"};
for(const a of TK){let ort=0;for(const b of TK){if(a===b)continue;const v=gfark(()=>T2({tac:a}),()=>T2({tac:b}),1500);ort+=v/4;
  if(YEN[a]===b&&(v<.4||v>1.1))hata.push(a+" > "+b+" "+v.toFixed(2)+" (0,4–1,1)");if(YEN[a]!==b&&YEN[b]!==a&&Math.abs(v)>.25)hata.push(a+" – "+b+" "+v.toFixed(2)+" (±0,25)")}
  if(Math.abs(ort)>.15)hata.push(a+" ortalama "+ort.toFixed(2))}
// taraf avantajı yok
{let w=0,l=0;for(let i=0;i<20000;i++){const I=M.createMatch({a:T2(),b:T2(),seed:"t"+i,lite:1}).play().istat;if(I.ga>I.gb)w++;else if(I.ga<I.gb)l++}if(Math.abs(w-l)/200>1.5)hata.push("taraf avantajı "+((w-l)/200).toFixed(1)+" puan")}
// kaleci gol atmaz; golleri herkes atabilir
{const by={};for(let i=0;i<2000;i++)for(const e of M.createMatch({a:T2(),b:T2(),seed:"g"+i,lite:1}).play().ev)if(e.goal&&e.us){const r=["KL","DF","DF","OS","OS","FV","FV"][e.path[e.path.length-1]];by[r]=(by[r]||0)+1}
  const t=Object.values(by).reduce((x,y)=>x+y,0);if(by.KL)hata.push("kaleci gol attı");if((by.DF||0)/t<.06||(by.OS||0)/t<.2||(by.FV||0)/t>.65)hata.push("golcü dağılımı "+JSON.stringify(by))}
// maç içi hamle: o dakikadan önceki olaylar değişmez (ekranda görülen geçmiş yerinde kalır); plan ve yedekli rastgele 300 maç
{let bozuk=0;const TKs=["dengeli","hucum","savunma","kontra","pres"];for(let i=0;i<300;i++){const yd=[{pid:"y1",r:70+i%15,rol:"OS",rl:["OS"]},{pid:"y2",r:72+i%9,rol:"FV",rl:["FV"]}];
  const A=()=>Object.assign(T2({tac:TKs[i%5],yd,pl:{g:"hucum",o:"savunma",b:TKs[(i+1)%5]},ht:TKs[(i+2)%5]}));const d=2+(i*7)%38;
  const inp=i%2?[{tip:"tak",side:"a",dk:d,t:TKs[(i+3)%5]}]:[{tip:"deg",side:"a",dk:d,j:1+i%6,yd:i%2}];
  const P1=M.createMatch({a:A(),b:T2({tac:TKs[(i+4)%5]}),seed:"h"+i,lite:1}).play(),P2=M.createMatch({a:A(),b:T2({tac:TKs[(i+4)%5]}),seed:"h"+i,lite:1,inputs:inp}).play();
  const f=P=>JSON.stringify(P.ev.filter(e=>e.dk<d));if(f(P1)!==f(P2))bozuk++}
  if(bozuk)hata.push("hamle öncesi olaylar değişti: "+bozuk+"/300")}
const yaz=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==="number"?+v.toFixed(2):v]));
console.log("eşit",JSON.stringify(yaz(esit)));
console.log("+4",JSON.stringify(yaz(fark)));
if(hata.length){console.log("HATA\n- "+hata.join("\n- "));process.exit(1)}
console.log("Tamam: Motor 20 kalibrasyonu geçti ("+esit.n+" + "+fark.n+" maç).");
