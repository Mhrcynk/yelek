// Motor 20 · Saha kalibrasyonu ve "her kart, her karar etkili" testleri.
// Binlerce maç, tam sayı, aynı tohum aynı sonuç. Çekirdek sayısı kadar iş parçacığında koşar.
// Çalıştır: node tests/motor20.js
const fs=require("fs"),path=require("path"),os=require("os");
const {Worker,isMainThread,parentPort,workerData}=require("worker_threads");
const MOT=path.join(__dirname,"..","motor20.js");
const R2=["KL","DF","DF","OS","OS","FV","FV"];
function T2(o){o=o||{};const oy=[];for(let i=0;i<7;i++)oy.push({pid:"p"+i,r:(o.r&&o.r[i])||74,rol:R2[i],rl:[R2[i]],y:(o.y&&o.y[i])||"",k:1});return {str:(o.str||74)*10,tac:o.tac||"dengeli",pen:0,form:"2-2-2",oy,yd:o.yd||[],pl:o.pl,ht:o.ht,uy:o.uy}}
if(!isMainThread){
  const M=require(MOT),p=workerData,r={n:0,gd:0,w:0,d:0,l:0,gol:0,sut:0,isb:0,faul:0,sari:0,kir:0,kor:0,pen:0,pas:0,po:0,xg:0,fin:0,by:{},dk:{}};
  for(let i=p.s;i<p.e;i++){const m=M.createMatch({a:p.A,b:p.B,seed:p.seed+i,lite:1,inputs:p.inp||[]}).play(),I=m.istat;
    r.n++;r.gd+=I.ga-I.gb;r.gol+=I.gol;r.sut+=I.sut;r.isb+=I.isb;r.faul+=I.faul;r.sari+=I.sari;r.kir+=I.kirmizi;r.kor+=I.kor;r.pen+=I.pen;r.pas+=I.pas;r.po+=I.pasOk;r.xg+=I.xg;
    if(I.ga>I.gb)r.w++;else if(I.ga===I.gb)r.d++;else r.l++;
    for(const q in I.dk)r.dk[q]=(r.dk[q]||0)+I.dk[q];
    let last=null,nr=0;for(const e of m.ev){if(e.fx||!e.path)continue;const id=(e.us?"a":"b")+e.path[e.path.length-1];if(id===last){nr++;if(nr>=3)r.fin++}else{last=id;nr=1}
      if(e.goal&&e.us){const k=R2[e.path[e.path.length-1]];r.by[k]=(r.by[k]||0)+1}}}
  parentPort.postMessage(r);return}
const M=require(MOT);
const src=fs.readFileSync(MOT,"utf8");
for(const bad of ["Math.pow","Math.sin","Math.cos","Math.exp","Math.random","Math.hypot","Math.log"])if(src.includes(bad)){console.log("HATA kayan nokta:",bad);process.exit(1)}
function kos(isler){const N=os.cpus().length,parts=[];for(const j of isler){const k=Math.max(1,Math.min(N*2,Math.ceil(j.n/60)));for(let i=0;i<k;i++)parts.push({id:j.id,A:j.A,B:j.B,inp:j.inp,seed:j.seed||j.id,s:Math.floor(j.n*i/k),e:Math.floor(j.n*(i+1)/k)})}
  return new Promise(res=>{const out={};let q=0,bit=0;const top=(a,b)=>{for(const k in b){if(typeof b[k]==="number")a[k]=(a[k]||0)+b[k];else{a[k]=a[k]||{};for(const x in b[k])a[k][x]=(a[k][x]||0)+b[k][x]}}};
    const run=()=>{if(q>=parts.length)return;const p=parts[q++];const w=new Worker(__filename,{workerData:p});w.on("message",m=>{out[p.id]=out[p.id]||{};top(out[p.id],m)});w.on("error",e=>{console.log("HATA",e);process.exit(1)});w.on("exit",()=>{bit++;if(bit===parts.length)res(out);else run()})};for(let i=0;i<N;i++)run()})}
const gd=x=>x.gd/x.n;
(async()=>{
  const hata=[],ar=(ad,v,a,b)=>{if(v<a||v>b)hata.push(ad+" "+v.toFixed(2)+" ("+a+"–"+b+")")};
  const E0=()=>T2(),YD=[{pid:"y",r:82,rol:"FV",rl:["FV"]}],YD74=[{pid:"y",r:74,rol:"FV",rl:["FV"]}];
  const TK=["dengeli","hucum","savunma","kontra","pres"],YEN={kontra:"hucum",hucum:"savunma",savunma:"pres",pres:"kontra"};
  const N=500,isler=[
    {id:"esit",A:E0(),B:E0(),n:1200,seed:"es"},{id:"g4",A:T2({str:78,r:[78,78,78,78,78,78,78]}),B:E0(),n:800,seed:"g4"},{id:"g1",A:T2({str:75,r:[75,75,75,75,75,75,75]}),B:E0(),n:800,seed:"g1"},
    {id:"taban",A:E0(),B:E0(),n:N,seed:"et"},{id:"tabanH",A:E0(),B:T2({tac:"hucum"}),n:N,seed:"et"},
    {id:"kl",A:T2({r:[86]}),B:E0(),n:N,seed:"et"},{id:"df",A:T2({r:[74,86,86]}),B:E0(),n:N,seed:"et"},{id:"fv",A:T2({r:[74,74,74,74,74,82,82]}),B:E0(),n:N,seed:"et"},
    {id:"yd82",A:T2({yd:YD}),B:E0(),n:N,seed:"et",inp:[{tip:"deg",side:"a",dk:21,j:5,yd:0}]},
    {id:"yd74",A:T2({yd:YD74}),B:E0(),n:N,seed:"et",inp:[{tip:"deg",side:"a",dk:21,j:5,yd:0}]},
    {id:"plYd",A:T2({yd:[{pid:"y",r:78,rol:"OS",rl:["OS"]},{pid:"z",r:78,rol:"FV",rl:["FV"]}]}),B:E0(),n:N,seed:"et"},
    {id:"htK",A:E0(),B:T2({tac:"hucum"}),n:N,seed:"et",inp:[{tip:"tak",side:"a",dk:21,t:"kontra"}]},
    {id:"plHt",A:T2({ht:"kontra"}),B:T2({tac:"hucum"}),n:N,seed:"et"},
    {id:"uy",A:T2({tac:"hucum",uy:{hucum:1}}),B:T2({tac:"hucum"}),n:N,seed:"et"},{id:"tabanHH",A:T2({tac:"hucum"}),B:T2({tac:"hucum"}),n:N,seed:"et"},
    ...["bitirici","duvar","kaptan","penalti"].map(y=>({id:"y-"+y,A:T2({y:y==="duvar"?["","duvar"]:["","","","",y==="penalti"?"penalti":"",y==="bitirici"?"bitirici":y==="kaptan"?"kaptan":""]}),B:E0(),n:N,seed:"et"})),
    {id:"y-kontraci",A:T2({tac:"kontra",y:["","","","","","kontraci"]}),B:T2({tac:"kontra"}),n:N,seed:"et"},{id:"tabanKK",A:T2({tac:"kontra"}),B:T2({tac:"kontra"}),n:N,seed:"et"}];
  for(const a of TK)for(const b of TK)if(a<b)isler.push({id:"t:"+a+">"+b,A:T2({tac:a}),B:T2({tac:b}),n:400,seed:"tk"+a+b});
  const t0=Date.now(),o=await kos(isler);
  const es=o.esit,f=k=>es[k]/es.n;
  ar("gol",f("gol"),5,7);ar("şut",f("sut"),24,34);ar("isabet %",100*es.isb/es.sut,40,50);ar("şut başı xG",es.xg/es.sut/1000,.18,.24);
  ar("faul",f("faul"),6,12);ar("sarı",f("sari"),.8,1.6);ar("kırmızı",f("kir"),.02,.12);ar("korner",f("kor"),3,6.5);ar("penaltı",f("pen"),.15,.40);ar("pas isabeti %",100*es.po/es.pas,72,82);
  ar("beraberlik %",100*es.d/es.n,15,22);ar("+4 güçte kayıp %",100*o.g4.l/o.g4.n,9,14);ar("+1 güçte kazanma %",100*o.g1.w/o.g1.n,40,55);
  if(es.fin||o.g4.fin)hata.push("üst üste 3. bitirici: "+(es.fin+o.g4.fin));
  {const v=Object.values(es.dk),ort=v.reduce((a,b)=>a+b,0)/40,mx=Math.max(...v);ar("dakika yığılması",mx/ort,1,1.7)}
  ar("taraf avantajı (gol farkı)",gd(es),-.15,.15);
  {const by=es.by,t=Object.values(by).reduce((a,b)=>a+b,0);if(by.KL)hata.push("kaleci gol attı");ar("defans gol payı",(by.DF||0)/t,.05,.3);ar("orta saha gol payı",(by.OS||0)/t,.15,.5);ar("forvet gol payı",(by.FV||0)/t,.3,.72)}  // motor 22: kırmızı kartta eksik takım hücumda zayıflar; pay 0,69→0,70 (sınır 0,70→0,72)
  const tb=gd(o.taban),etki=[["kaleci +12",gd(o.kl)-tb,.25,2.5],["defans +12",gd(o.df)-tb,.15,2],["forvet +8",gd(o.fv)-tb,.15,2],["82'lik yedek 21. dk",gd(o.yd82)-tb,.05,1.2],["taze yedek 21. dk",gd(o.yd74)-tb,-.05,1],
    ["planlı yedek",gd(o.plYd)-tb,.02,1],["devre arası Kontra (rakip Hücum)",gd(o.htK)-gd(o.tabanH),.2,2],["plan: devre arası Kontra",gd(o.plHt)-gd(o.tabanH),.2,2],["kadro-taktik uyumu",gd(o.uy)-gd(o.tabanHH),.05,1.2],
    ...["bitirici","duvar","kaptan","penalti"].map(y=>["yetenek "+y,gd(o["y-"+y])-tb,.02,1]),["yetenek kontracı",gd(o["y-kontraci"])-gd(o.tabanKK),.02,1]];
  for(const[ad,v,a,b]of etki)ar(ad,v,a,b);
  const ort={};for(const a of TK)for(const b of TK){if(a>=b)continue;const v=gd(o["t:"+a+">"+b]);ort[a]=(ort[a]||0)+v/4;ort[b]=(ort[b]||0)-v/4;
    const u=YEN[a]===b?1:YEN[b]===a?-1:0;if(u)ar(a+" – "+b+" (taş-kâğıt-makas)",v*u,.3,1.3);else ar(a+" – "+b,v,-.4,.4)}
  for(const t of TK)ar(t+" ortalaması",ort[t],-.3,.3);
  // aynı tohum aynı maç; maç içi hamle öncesini değiştirmez
  {const a=M.createMatch({a:E0(),b:E0(),seed:"ayna",lite:1}).play(),b=M.createMatch({a:E0(),b:E0(),seed:"ayna",lite:1}).play();if(a.hash!==b.hash||JSON.stringify(a.ev)!==JSON.stringify(b.ev))hata.push("aynı tohum farklı sonuç")}
  {let bozuk=0,aiF=0;for(let i=0;i<60;i++){const yd=[{pid:"y1",r:70+i%15,rol:"OS",rl:["OS"]},{pid:"y2",r:72+i%9,rol:"FV",rl:["FV"]}],A=()=>T2({tac:TK[i%5],yd,pl:{g:"hucum",o:"savunma",b:TK[(i+1)%5]},ht:TK[(i+2)%5]}),d=2+(i*7)%38;
    const inp=i%2?[{tip:"tak",side:"a",dk:d,t:TK[(i+3)%5]}]:[{tip:"deg",side:"a",dk:d,j:1+i%6,yd:i%2}];
    const P1=M.createMatch({a:A(),b:T2({tac:TK[(i+4)%5]}),seed:"h"+i,lite:1}).play(),P2=M.createMatch({a:A(),b:T2({tac:TK[(i+4)%5]}),seed:"h"+i,lite:1,inputs:inp}).play();
    const ff=P=>JSON.stringify(P.ev.filter(e=>e.dk<d));if(ff(P1)!==ff(P2))bozuk++;
    // maçtan ayrılan taraf: "ai" girdisi kendi dakikasından öncesini değiştirmez, sonrasında Maç Planı yeniden işler
    if(d<20){const P3=M.createMatch({a:A(),b:T2({tac:TK[(i+4)%5]}),seed:"h"+i,lite:1,inputs:inp.concat([{tip:"ai",side:"a",dk:d+1}])}).play(),f2=P=>JSON.stringify(P.ev.filter(e=>e.dk<=d));
      if(f2(P2)!==f2(P3))bozuk++;if(JSON.stringify(P3.ev)!==JSON.stringify(P2.ev))aiF++}}
  if(bozuk)hata.push("hamle öncesi olaylar değişti: "+bozuk);if(aiF<5)hata.push("ai girdisi Maç Planını açmıyor: "+aiF)}
  if(M.isqrt(10)!==3||M.isqrt(1e10)!==100000)hata.push("karekök");
  const yaz=v=>+v.toFixed(2);
  console.log("eşit",JSON.stringify({gol:yaz(f("gol")),sut:yaz(f("sut")),isabet:yaz(100*es.isb/es.sut),xg:yaz(es.xg/es.sut/1000),faul:yaz(f("faul")),sari:yaz(f("sari")),kir:yaz(f("kir")),kor:yaz(f("kor")),pen:yaz(f("pen")),pas:yaz(100*es.po/es.pas),D:yaz(100*es.d/es.n)}),"+4 kayıp",yaz(100*o.g4.l/o.g4.n));
  console.log("etki",etki.map(([a,v])=>a+" "+v.toFixed(2)).join(" · "));
  console.log("taktik ort",JSON.stringify(Object.fromEntries(TK.map(t=>[t,yaz(ort[t])]))),"süre",Math.round((Date.now()-t0)/1000)+" sn");
  if(hata.length){console.log("HATA\n- "+hata.join("\n- "));process.exit(1)}
  console.log("Tamam: Motor 20 · Saha kalibrasyonu ve etki testleri geçti.");
})();
