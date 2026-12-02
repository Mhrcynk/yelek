// İki oturumlu senkron canlı maç (Motor 20): iki ayrı tarayıcı oturumu (iki oyuncu) aynı maçı ortak bir sunucu saatinde oynar.
// Ortak sunucu bu dosyada (Node) çalışır; iki sayfanın senkron maç çağrıları (ult_cm_durum, ult_cm_girdi, ult_cm_gol, ult_event) buraya gelir.
// Kural, gerçek sunucudaki gibi: hamle dakikayı sunucu koyar (ileri), hak ≤3; bir taraf AI_MS boyunca ses vermezse günlüğe "ai" girdisi eklenir
// (gerçek sunucuda 60 sn; test kısaltır). Skor, Edge Function'ın kullandığı Motor20.skorHesap ile hesaplanır.
// Senaryo 1: ikisi de sonuna kadar kalır, iki kez aynı anda taktik + oyuncu değişikliği yapar.
// Senaryo 2: ikisi aynı anda hamle yapar, B maçtan çıkar, AI_MS sonra yapay zekâ devralır, A kesintisiz sürer; B geri döner ve sonuna kadar izler.
// Kabul: iki oturumun olay listesi özeti (A yönünde) eşit, ekrandaki skor eşit, sunucu skoru (skorHesap) ve kayda giden skor eşit.
// Çalıştırma: node tools/deneme.js /tmp/d && TF=tests/canli/sahte-sunucu.js node tests/canli/iki-oturum.js /tmp/d
const http=require("http"),fs=require("fs"),path=require("path");const {chromium}=require("playwright");
const R=process.argv[2],TF=process.env.TF||path.join(__dirname,"sahte-sunucu.js"),M=require(path.join(__dirname,"../../motor20.js"));
const T={".js":"text/javascript",".woff2":"font/woff2",".svg":"image/svg+xml",".png":"image/png"};
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split("?")[0]);if(f==="/"){r.writeHead(200,{"Content-Type":"text/html"});return r.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+fs.readFileSync(R+"/index.html","utf8")+"</body></html>")}
  const p=path.join(R,f);if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{"Content-Type":T[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(r)});
// gerçek uygulamadaki saat (ULT20) aynen kullanılır: maç 2 dakika; yapay zekâ devri gerçek sunucudaki gibi 60 sn
let ZAMAN=null;const AI_MS=+(process.env.AI_MS||60000);let fails=0;const say=(ok,m)=>{console.log((ok?"tamam  ":"HATA   ")+m);if(!ok)fails++};
const iso=t=>new Date(t).toISOString();
// ---- ortak sunucu ----
let BAS=null,ROW=null,KAYIT=[];const PREF={};
const bas=m=>BAS[m],ileri=(r,n)=>{const e=n-r.t0;for(let m=1;m<=40;m++)if(bas(m)>=e+ZAMAN.ileri)return m;return null};
function coz(r){const n=Date.now();if(n<r.t0)return;
  if(!r.r1&&n>=r.t0+bas(21)-ZAMAN.ht)r.r1=n;if(r.r1&&!r.r2&&n>=r.t0+bas(41))r.r2=n;if(r.r2)return;
  for(const s of["a","b"]){if(r.son[s]&&n-r.son[s]>AI_MS&&!r.aiVar[s]){const dk=ileri(r,n);if(dk){r.gi.push({tip:"ai",s,dk});r.aiVar[s]=1;r.aiLog.push({s,dk})}}}}
const view=(r,tam)=>({ok:true,now:iso(Date.now()),kind:r.kind,k:r.k,a:r.a,b:r.b,mv:M.MV,t0:iso(r.t0),ja:true,jb:true,pa:true,pb:true,k1:{a:false,b:false},k2:{a:false,b:false},
  r1:r.r1?iso(r.r1):null,r2:r.r2?iso(r.r2):null,c1:{},c2:{},...(tam?{ka:r.ka,kb:r.kb}:{sa:true,sb:true}),gi:r.gi,...(Date.now()>=r.t0?{tuz:r.tuz}:{})});
const skor=r=>M.skorHesap({kind:r.kind,k:r.k,a:r.a,b:r.b,ka:r.ka,kb:r.kb,gi:r.gi,tuz:r.tuz,mv:M.MV,ja:true,jb:true},1);
function ortak(pid,fn,a){if(fn==="push_prefs_set"){PREF[pid]=Array.isArray(a.p_off)?a.p_off.slice():[];return{ok:true,off:PREF[pid]}}const r=ROW,n=Date.now();if(!r||a.p_k!==r.k)return{ok:false,error:"yok"};const s=pid===r.a?"a":pid===r.b?"b":null;
  if(s){r.son[s]=n;if(r.aiVar[s]&&fn==="ult_cm_girdi")r.aiVar[s]=0}coz(r);
  if(fn==="ult_cm_durum")return view(r,a.p_tam);
  if(fn==="ult_cm_girdi"){if(!s||n<r.t0)return{ok:false,error:"yok"};const dk=ileri(r,n);if(!dk)return{ok:false,error:"bitti"};
    const h=new Set(r.gi.filter(x=>x.s===s&&x.tip!=="ai").map(x=>x.h)).size+1;if(h>3)return{ok:false,error:"hak"};for(const x of a.p_in)r.gi.push({...x,s,dk,h});r.girdi.push({s,dk,n:a.p_in.length});return{...view(r,false),dk}}
  // gol bildirimi: gerçek sunucudaki kural (ult_cm_gol): bildirim rakip tarafa gider; o taraf 12 sn'dir ses vermiyorsa ve push_prefs.off içinde "ultgol" varsa gönderilir
  if(fn==="ult_cm_gol"){const o=s==="a"?"b":"a",kime=r[o],yok=!r.son[o]||n-r.son[o]>12000,acik=(PREF[kime]||[]).includes("ultgol");r.gol.push({s,ga:a.p_ga,gb:a.p_gb,kime:o,gonder:yok&&acik,yok,acik});return{ok:true}}
  if(fn==="ult_event"){if(!r.r2)return{ok:false,error:"erken"};const S1=skor(r);KAYIT.push({s,gelen:{ga:a.p_payload.ga,gb:a.p_payload.gb},ga:S1.ga,gb:S1.gb});return{ok:true,id:1}}
  if(fn==="skor")return r.r2?skor(r):null;return{ok:false}}
// ---- oturumlar ----
async function oturum(b,ad,pid){const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.route(/supabase\.co/,r=>{console.log("GERÇEK İSTEK!",r.request().url());fails++;r.abort()});
  const pg=await ctx.newPage();await pg.addInitScript(()=>{const m={};const st={getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]},clear:()=>{for(const k in m)delete m[k]},key:i=>Object.keys(m)[i]??null,get length(){return Object.keys(m).length}};Object.defineProperty(window,"localStorage",{value:new Proxy(st,{ownKeys:()=>Object.keys(m),getOwnPropertyDescriptor:(t,k)=>k in m?{enumerable:true,configurable:true,value:m[k]}:undefined}),configurable:true})});
  pg.on("pageerror",e=>{console.log("ERR",ad,e.message);fails++});
  let benPid=pid;await pg.exposeFunction("__ortak",(fn,a)=>ortak(benPid,fn,a));
  await pg.goto("http://localhost:"+srv.address().port+"/");await pg.waitForTimeout(1800);
  const E=c=>pg.evaluate(c=>window.__YD(c),c);
  await E("S.session={access_token:'x',user:{id:'d8bac3ce-40c8-4ef7-babe-0732872cd273'}};ULT_SRV.ok=true;ULT_SRV.at=Date.now();S.tab='oyun';S.pg={type:'ult',mid:fin()[0].id};1");
  if(pid)await E(`S.mem={...(S.mem||{}),status:'onayli',player_id:${JSON.stringify(pid)}};1`);
  await E(fs.readFileSync(TF,"utf8"));benPid=await E("myPid()");
  await E(`const _rpc=rpc,ORT=new Set(["ult_cm_durum","ult_cm_girdi","ult_cm_gol","ult_event","push_prefs_set"]);rpc=async(fn,a)=>ORT.has(fn)?await window.__ortak(fn,a):_rpc(fn,a);
    ultSkorSunucu=async D=>await window.__ortak("skor",{p_k:D.k});1`);
  return{ctx,pg,E,ad,get pid(){return benPid}}}
const bekle=async(o,c,ms)=>{const t=Date.now();while(Date.now()-t<(ms||60000)){if(await o.E(c))return true;await o.pg.waitForTimeout(150)}console.log("ZAMAN AŞIMI:",o.ad,c);fails++;return false};
// ekrandaki maç: olay listesi A yönünde çevrilip özetlenir (FNV)
const OZET=`(()=>{const r=ULT.run;if(!r||!r.cm)return null;const P=r.cm.flip?ultFlip(r.P0):r.P0;const H=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h};
  // motorun ürettiği alanlar (ekranın eklediği/çevirdiği görüntü alanları ayrıca anahtar anahtar özetlenir)
  const MOT=["us","dk","kind","path","kp","goal","miss","lost","q","fx","j","t","yd","h","sd"],ana=P.ev.map(e=>MOT.map(k=>e[k]===undefined?null:e[k])),alan={};for(const e of P.ev)for(const k in e)if(e[k]!==undefined)alan[k]=(alan[k]||"")+JSON.stringify(e[k]);for(const k in alan)alan[k]=H(alan[k]);
  return JSON.stringify({gor:P.ev.map(e=>JSON.stringify([e.from,e.ps])),ozet:H(JSON.stringify(ana)),alan,n:P.ev.length,motor:P.hash,ga:P.ev.filter(e=>!e.fx&&e.goal&&e.us).length,gb:P.ev.filter(e=>!e.fx&&e.goal&&!e.us).length,done:!!r.done,dk:r.dk|0})})()`;
const hamle=(t,o,y)=>`(()=>{const r=ULT.run;if(!r||!r.cm)return "yok";const cur=ult20Cur(r);r.pz={t:${JSON.stringify(t)}===cur?"dengeli":${JSON.stringify(t)},o:${o==null?"null":o},y:${y==null?-1:y}};const d=JSON.stringify({...ult20Say(r),cur,dk:r.dk|0,g:r.cm.gond20|0,yd:((ult20Ben(r)||{}).yd||[]).length});ult20CmUygula(r);return d})()`;
async function mac(A,B,k,senaryo2){
  // kadro + 3 yedek (oyuncu değişikliği için)
  const kur=pid=>`(()=>{const L=ultAuto(${JSON.stringify(pid)}),ids=new Set(Array.from(L)),pids=new Set(Array.from(L).map(id=>(ultCard(id)||{}).pid));L.yd=ultBuild().C.filter(c=>c.type==="temel"&&!ids.has(c.id)&&!pids.has(c.pid)).slice(0,3).map(c=>c.id);return JSON.stringify(ultSnap(L))})()`;
  const ka=JSON.parse(await A.E(kur(A.pid))),kb=JSON.parse(await A.E(kur(B.pid)));say((ka.yd||[]).length===3&&(kb.yd||[]).length===3,`${k}: iki kadroda 3'er yedek (${(ka.yd||[]).length}/${(kb.yd||[]).length})`);
  ROW={kind:"ch",k,a:A.pid,b:B.pid,t0:Date.now()+5000,gi:[],tuz:"tz"+k.length+Date.now()%997,ka,kb,son:{a:Date.now(),b:Date.now()},aiVar:{},aiLog:[],gol:[],girdi:[]};KAYIT=[];
  const basla=`(async()=>{ULT.run=null;S.sheet=null;const D=await rpc("ult_cm_durum",{p_kind:"ch",p_k:${JSON.stringify(k)},p_tam:true});ultCmBasla(D);return 1})()`;
  await Promise.all([A.E(basla),B.E(basla)]);
  // ekranın sunucu saatinin ne kadar gerisinde kaldığı (sn): uygulamanın kendi ölçüsü ultCmGec (gösterilen olayın olması gereken andan gecikmesi; ULT20.gec payı hariç).
  // Önemli an modunda (Motor 20) ölçü, önemli anın başladığı andaki gecikmedir: aradaki önemsiz olaylar zaman harcamaz, uzun bir an sürerken akan saat gecikme sayılmaz.
  const gec={A:0,B:0},yet={};let olc=true;const olcer=async(o,ad)=>{while(olc){try{if(o.olcSonra&&Date.now()<o.olcSonra)throw 0;const q=JSON.parse(await o.E("JSON.stringify(ULT.run&&ULT.run.cm&&!ULT.run.done&&ULT.run.i>0?{g:ultCmGec(ULT.run,ULT.run.i)/1000,an:ult20AnMi(ULT.run),A:(ULT.run.anGec||[]).map(x=>x/1000)}:null)"));
    // önemli an modunda: yetişme anı olayın kendi gecikmesiyle bulunur; sonrası önemli an başlarındaki gecikmeyle ölçülür (o.anN: yetişmeden önceki an sayısı)
    let g=null;if(q){if(!q.an)g=q.g;else if(o.yetis&&!yet[ad]){g=q.g;o.anN=q.A.length}else{const yeni=q.A.slice(o.anN||0);g=yeni.length?Math.max(...yeni):0}}
    if(g!=null){if(process.env.IZ&&ad==='A')(o.iz=o.iz||[]).push(Math.round((Date.now()-ROW.t0)/1000)+':'+g.toFixed(1)+'@'+JSON.parse(await o.E('ULT.run.dk|0'))+'h'+JSON.parse(await o.E('(ULT.run.hiz||0).toFixed(1)')));if(o.yetis&&!yet[ad]){if(g<=3){yet[ad]=((Date.now()-o.yetis)/1000).toFixed(0);o.yetis=0}}else if(g>gec[ad])gec[ad]=g}}catch(_){}await new Promise(z=>setTimeout(z,500))}};olcer(A,"A");olcer(B,"B");
  await Promise.all([bekle(A,"!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=5)"),bekle(B,"!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=5)")]);
  const h1=await Promise.all([A.E(hamle("pres",3,0)),B.E(hamle("savunma",4,0))]);await A.pg.waitForTimeout(1500);
  say(ROW.girdi.length===2&&ROW.gi.filter(x=>x.tip==="deg").length===2,`${k}: aynı anda iki hamle sunucuya ulaştı (${ROW.girdi.map(x=>x.s+"@"+x.dk).join(", ")}; ${h1.join(" / ")})`);
  if(senaryo2){
    await A.pg.waitForTimeout(1500);B.olcSonra=Infinity;await B.pg.close();const tCik=Date.now();console.log(`       ${k}: B maçtan çıktı (dk ${ileri(ROW,Date.now())})`);
    // B yokken A kesintisiz sürmeli: ekran dakikası ilerlemeye devam etmeli
    const dk0=JSON.parse(await A.E(OZET)).dk;
    const t0=Date.now();while(!ROW.aiVar.b&&Date.now()-t0<AI_MS+15000){await A.pg.waitForTimeout(300)}
    say(!!ROW.aiVar.b,`${k}: B ${((Date.now()-tCik)/1000).toFixed(1)} sn sessiz kaldı, yapay zekâ devraldı (gi: ai@${(ROW.aiLog[0]||{}).dk})`);
    await bekle(A,`!!(ULT.run&&ULT.run.cm&&ULT.run.cm.giN===${ROW.gi.length})`,8000);
    const dk1=JSON.parse(await A.E(OZET)).dk;say(dk1>dk0,`${k}: A'nın maçı kesintisiz sürdü (dk ${dk0} → ${dk1})`);
    // B geri döner (yeni sayfa) ve maça katılır
    const B2=await oturum(B.b,"B2",B.pid);B2.b=B.b;Object.assign(B,{pg:B2.pg,E:B2.E,ctx2:B2.ctx});await B.E(basla);B.olcSonra=0;B.yetis=Date.now();
    await bekle(B,"!!(ULT.run&&ULT.run.cm&&ULT.run.P0)");
  }
  await Promise.all([bekle(A,"!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=24)",90000),bekle(B,"!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=24)",90000)]);
  if(!senaryo2){const h2=await Promise.all([A.E(hamle("hucum",5,1)),B.E(hamle("kontra",2,1))]);await A.pg.waitForTimeout(1500);say(ROW.girdi.length===4&&ROW.gi.filter(x=>x.tip==="deg").length===4,`${k}: ikinci kez aynı anda hamle (${ROW.girdi.slice(2).map(x=>x.s+"@"+x.dk).join(", ")}; ${h2.join(" / ")})`)}
  await Promise.all([bekle(A,"!!(ULT.run&&ULT.run.done)",120000),bekle(B,"!!(ULT.run&&ULT.run.done)",120000)]);
  olc=false;await A.pg.waitForTimeout(2500);if(process.env.IZ){console.log('       iz A:',(A.iz||[]).filter((_,i)=>i%4===0).join(' '));A.iz=[]}
  say(gec.A<=4&&gec.B<=4,`${k}: ekran, gösterdiği olayın sunucudaki anından en çok A ${gec.A.toFixed(1)} sn · B ${gec.B.toFixed(1)} sn geride (ULT20.gec ${ZAMAN.gec/1000} sn payı hariç; sınır 4 sn)`);
  if(senaryo2)say(!!yet.B,`${k}: geri dönen B hızlı izleyerek ${yet.B||"?"} sn'de canlıya yetişti`);
  const oa=JSON.parse(await A.E(OZET)),ob=JSON.parse(await B.E(OZET)),sv=skor(ROW);
  say(oa.ozet===ob.ozet&&oa.n===ob.n,`${k}: iki oturumun olay listesi aynı (özet A ${oa.ozet} · B ${ob.ozet}, ${oa.n} olay)`);
  const fark=Object.keys({...oa.alan,...ob.alan}).filter(x=>oa.alan[x]!==ob.alan[x]);console.log(`       ${k}: farklı alan: ${fark.join(", ")||"yok"}`);if(fark.length){const i=oa.gor.findIndex((x,q)=>x!==ob.gor[q]);console.log("       ilk fark olay",i,"A",oa.gor[i],"B",ob.gor[i])}
  say(oa.motor===ob.motor&&oa.motor===sv.hash,`${k}: motor özeti A = B = sunucu (${oa.motor} · ${ob.motor} · ${sv.hash})`);
  say(oa.ga===ob.ga&&oa.gb===ob.gb&&oa.ga===sv.ga&&oa.gb===sv.gb,`${k}: skor A ${oa.ga}-${oa.gb} · B ${ob.ga}-${ob.gb} · sunucu (skorHesap) ${sv.ga}-${sv.gb}`);
  const gA=ROW.gol.filter(x=>x.kime==="a"),gB=ROW.gol.filter(x=>x.kime==="b");
  say(!gA.some(x=>x.gonder),`${k}: A'nın gol bildirimi kapalı · A'ya gönderilen ${gA.filter(x=>x.gonder).length}/${gA.length}`);
  say(senaryo2?gB.some(x=>x.gonder)||!gB.some(x=>x.yok):!gB.some(x=>x.gonder),`${k}: B açık; B maçtayken gönderilmez, yokken gönderilir · B'ye gönderilen ${gB.filter(x=>x.gonder).length}/${gB.length} (yokken ${gB.filter(x=>x.yok).length})`);
  say(KAYIT.length>0&&KAYIT.every(x=>x.ga===sv.ga&&x.gb===sv.gb&&x.gelen.ga===sv.ga&&x.gelen.gb===sv.gb),`${k}: kayda giden skor sunucuyla aynı (${KAYIT.map(x=>(x.s||"?")+" "+x.gelen.ga+"-"+x.gelen.gb).join(", ")||"kayıt yok"})`);
  return{oa,ob,sv}}
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch();
  const A=await oturum(b,"A",null);const opp=await A.E("__OPP");const B=await oturum(b,"B",opp);B.b=b;
  BAS=JSON.parse(await A.E(`JSON.stringify(Array.from({length:42},(_,m)=>m?ult20Bas(m):0))`));ZAMAN=JSON.parse(await A.E("JSON.stringify(ULT20)"));console.log("       saat:",JSON.stringify(ZAMAN),"· maç",((BAS[41])/1000).toFixed(0),"sn · yapay zekâ devri",AI_MS/1000,"sn");
  say(A.pid&&B.pid&&A.pid!==B.pid,`iki ayrı oyuncu: A ${A.pid} · B ${B.pid}`);
  // gol bildirimi ayarı: varsayılan kapalı; B ayardan açar (Bildirim türleri › Ultimate · gol)
  const g0=await Promise.all([A.E("ultGolBildirim()"),B.E("ultGolBildirim()")]);say(g0[0]===false&&g0[1]===false,"gol bildirimi varsayılan kapalı (A, B)");
  await B.E(`PUSH.st="acik";PUSH.off=PUSH.off||[];document.body.insertAdjacentHTML("beforeend",'<div id="__pr">'+pushRow()+'</div>');1`);await B.pg.waitForTimeout(300);
  const tik=await B.E(`(()=>{const b=document.querySelector('#__pr [data-act=pushCat][data-k=ultgol]');if(!b)return "düğme yok";const ilk=b.getAttribute("aria-checked");b.click();return "düğme "+ilk+"→tıklandı"})()`);await B.pg.waitForTimeout(800);await B.E('document.getElementById("__pr")?.remove();1');
  const g1=await B.E("JSON.stringify({ac:ultGolBildirim(),off:PUSH.off})");say(JSON.parse(g1).ac===true&&(PREF[B.pid]||[]).includes("ultgol"),`B gol bildirimini açtı (${tik}; ${g1}; sunucuya yazıldı: ${JSON.stringify(PREF[B.pid])})`);

  console.log("— Senaryo 1: ikisi de sonuna kadar, iki kez aynı anda hamle");await mac(A,B,"iki|1",false);
  if(process.env.TEK){await b.close();srv.close();return}console.log("— Senaryo 2: aynı anda hamle, B çıkar, yapay zekâ devralır, B döner");await mac(A,B,"iki|2",true);
  for(const o of[A,B]){const w=JSON.parse(await o.E("JSON.stringify({isci:!!ULT_W.w,yok:!!ULT_W.yok,ana:ULT_W.ana|0,n:ULT_W.n})"));say(w.isci&&!w.yok&&w.ana===0&&w.n>0,`${o.ad}: Motor 20 hesabı yalnız işçide (${w.n} hesap işçide, ana iş parçacığında ${w.ana})`)}
  await b.close();srv.close();if(fails){console.log("Hata: iki oturumlu senkron maç ("+fails+")");process.exitCode=1}else console.log("Tamam: iki oturumlu senkron maç");})();
