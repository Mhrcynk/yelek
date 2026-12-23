// Otomatik paylaşım işi (GitHub Actions, .github/workflows/paylasim.yml). Planı uygulamanın kendisinden alır, saati yaklaşan paylaşımı önceden çizer, saatinde yayınlatır.
// ISLEM: calis (zamanlı) · kontrol (hesap bağlı mı) · prova (çizer, Instagram'da taslak açar, YAYINLAMAZ) · deneme (yalnız sunucuda izin verilen tek paylaşım)
// Günlük herkese açık: ad, skor ve kişi bilgisi yazılmaz, yalnız şablon anahtarı yazılır.
const fs=require("fs"),os=require("os"),path=require("path");const uyg=require("./uygulama.js"),{video}=require("./ciz.js");
const F=process.env.FONKSIYON,ISLEM=process.env.ISLEM||"calis",SURE=(+process.env.DAKIKA||40)*6e4,ONCE=12*6e4,ARA=6e4;const bekle=ms=>new Promise(r=>setTimeout(r,ms));const log=(...a)=>console.log(new Date().toTimeString().slice(0,8),...a);
const AD={tablo:"Puan Durumu",kyol:"Kupa Ağacı",kadro:"Kadrolar",kafa:"Kafa Kafaya",afis:"MATCH DAY",skor:"Maç Sonucu",motm:"Maçın Adamı",fiy:"Fiyasko",totw:"Haftanın Takımı"};
let K={t:"",s:0};async function kimlik(){if(Date.now()-K.s<4*6e4)return K.t;const r=await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL+"&audience=yelek-paylas",{headers:{Authorization:"Bearer "+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});if(!r.ok)throw new Error("kimlik "+r.status);K={t:(await r.json()).value,s:Date.now()};return K.t}
async function gerS(b,n){for(let i=0;;i++){try{const r=await fetch(F,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await kimlik()},body:JSON.stringify(b),signal:AbortSignal.timeout(140000)});if(r.status===403||r.status===400)throw Object.assign(new Error(b.e+" "+r.status),{son:1});if(!r.ok)throw new Error(b.e+" "+r.status);return await r.json()}catch(e){if(e.son||i>=(n||0))throw e;await bekle(5000*(i+1))}}}
let T=null;const O=()=>T||(T={ger:gerS,video,uyg,bekle,simdi:()=>Date.now(),yukle:async(adres,d)=>{const r=await fetch(adres,{method:"PUT",headers:{"Content-Type":"video/mp4"},body:fs.readFileSync(d)});if(!r.ok)throw new Error("yükleme "+r.status)}});
// maç öncesi paylaşımlar saatinden en çok 2 saat sonra çıkar (sunucuda da aynı kural): MATCH DAY maç oynanırken çıkmasın
const ONCEKI=["tablo","kyol","kadro","kafa","afis"],GEC=2*36e5,vakti=(x,now)=>gun(x.ts)===gun(now)&&!(ONCEKI.includes(x.k)&&now-x.ts>GEC);
const gun=t=>new Date(t).toLocaleDateString("sv",{timeZone:"Europe/Istanbul"});

// çıkması gerekenler: hazır, elle paylaşılmamış, günü geçmemiş, önceden çıkmamış (yalnız "hata" 3'e kadar yeniden)
function sirada(P,V,now){return P.filter(x=>V.turler.includes(x.k)&&x.hazir&&!x.ok&&!x.gec&&vakti(x,now)&&x.ts-now<=ONCE&&!V.okl.includes(x.a)&&(!V.oto[x.a]||(V.oto[x.a].d==="hata"&&V.oto[x.a].n<3))).sort((a,b)=>a.ts-b.ts)}
// çizer, yükler, Instagram'da taslağı açar ve hazır olmasını bekler
async function hazirla(o,vf,x){const d=path.join(os.tmpdir(),"p-"+x.k+".mp4");const t0=o.simdi();await o.video(vf,x.k,x.f,d);const y=await o.ger({e:"yukle"},2);if(!y.ok)throw new Error(y.error);await o.yukle(y.adres,d);fs.rmSync(d,{force:true});
  try{const k=await o.ger({e:"kap",dosya:y.dosya});if(!k.ok)throw new Error(k.error);for(let i=0;i<40;i++){await o.bekle(6000);const s=await o.ger({e:"kapdurum",kap:k.kap},2);if(s.ok&&s.d==="FINISHED"){log(x.k,"taslak hazır",Math.round((o.simdi()-t0)/1000)+" sn");return{kap:k.kap,dosya:y.dosya}}if(s.ok&&(s.d==="ERROR"||s.d==="EXPIRED"))throw new Error("taslak "+s.d)}throw new Error("taslak süresi doldu")}
  catch(e){await o.ger({e:"sil",dosya:y.dosya}).catch(()=>{});throw e}}
const dosyala=V=>{const vf=path.join(os.tmpdir(),"veri.json");fs.writeFileSync(vf,JSON.stringify({s:V.s,p:V.p,m:V.m,f:V.f,ok:V.okl,ben:V.ben}));return vf};
async function planla(o,V){const x=await o.uyg({s:V.s,p:V.p,m:V.m,f:V.f,ok:V.okl,ben:V.ben});try{return x.plan()}finally{x.kapat()}}

// beklemeye değer bir şey var mı: önümüzdeki SURE içinde saati gelen ya da saati geçip skor, oylama bekleyen
function yakin(P,V,now,sure){return P.some(x=>V.turler.includes(x.k)&&!x.ok&&!x.gec&&vakti(x,now)&&x.ts-now<=sure&&!V.okl.includes(x.a)&&(!V.oto[x.a]||(V.oto[x.a].d==="hata"&&V.oto[x.a].n<3)))}
async function calis(o,sure){const bas=o.simdi(),HZ=new Map(),KOTU=new Map();let foto=null,D=null,son="",P=[],pt=0;const sil=h=>o.ger({e:"sil",dosya:h.dosya}).catch(()=>{});
  while(o.simdi()-bas<sure){let V;try{V=await o.ger({e:"veri",iz:D&&D.iz},1)}catch(e){log("veri alınamadı",e.message);await o.bekle(ARA);continue}
    if(!V.ok||!V.acik){log("otomatik kapalı");break}
    if(V.s)D={iz:V.iz,s:V.s,p:V.p,m:V.m};else Object.assign(V,D);const now=o.simdi();
    const anahtar=V.iz+JSON.stringify([V.okl,V.oto]);if(anahtar!==son||now-pt>10*6e4){P=await planla(o,V);son=anahtar;pt=now}
    if(!HZ.size&&!yakin(P,V,now,sure)){log("yakında paylaşım yok");break}
    const L=sirada(P,V,now);let is=false;
    for(const x of L){const kk=x.a+V.iz,kt=KOTU.get(kk)||0;if(kt>=3)continue;const ust={a:x.a,k:x.k,ts:new Date(x.ts).toISOString(),ad:AD[x.k]};
      try{let h=HZ.get(x.a);if(h&&h.iz!==V.iz){await sil(h);HZ.delete(x.a);h=null}
        if(!h){if(!foto)foto=(await o.ger({e:"veri",foto:true,iz:V.iz},1)).f||{};V.f=foto;h={...await hazirla(o,dosyala(V),x),iz:V.iz};HZ.set(x.a,h);is=true;break}// çizerken veri değişmiş olabilir: önce yeniden bak
        if(x.ts>o.simdi())continue;
        const r=await o.ger({e:"yayin",kap:h.kap,mid:x.f&&x.f.mid,iz:h.iz,...ust});log(x.k,r.ok?"ÇIKTI":"çıkmadı: "+r.error);await sil(h);HZ.delete(x.a);is=true;break}
      catch(e){log(x.k,"olmadı",String(e.message).slice(0,160));KOTU.set(kk,kt+1);const h=HZ.get(x.a);if(h){await sil(h);HZ.delete(x.a)}// cevabı kaybolan yayın: sunucudaki kayıt aynı paylaşımı ikinci kez almaz
        if(kt+1>=3)await o.ger({e:"sorun",h:String(e.message),...ust}).catch(()=>{})}}
    const yk=L.filter(x=>HZ.has(x.a)).map(x=>x.ts-o.simdi());await o.bekle(is?2000:Math.max(2000,Math.min(ARA,...yk)))}
  for(const h of HZ.values())await sil(h)}
async function tek(o,yayinla){const V=await o.ger({e:"veri",foto:true},1);if(!V.ok)throw new Error(V.error||"veri");const P=await planla(o,V),k=process.env.SABLON||"";const x=yayinla?P.find(p=>p.a===V.deneme):P.find(p=>p.k===k)||(k&&V.turler.includes(k)?{k,f:{},a:k}:null);if(!x||(yayinla&&!x.hazir))throw new Error("paylaşım bulunamadı ya da hazır değil");
  const h=await hazirla(o,dosyala(V),x);try{if(!yayinla){log(x.k,"prova tamam, yayınlanmadı");return}const r=await o.ger({e:"yayin",kap:h.kap,a:x.a,k:x.k,mid:x.f&&x.f.mid,ts:new Date(x.ts).toISOString(),iz:V.iz,ad:AD[x.k]});if(!r.ok)throw new Error(r.error+" "+(r.ileti||""));log(x.k,"ÇIKTI")}finally{await o.ger({e:"sil",dosya:h.dosya}).catch(()=>{})}}
module.exports={calis,sirada,yakin,tek};
if(require.main===module)(async()=>{const o=O();if(ISLEM==="kontrol"){const r=await o.ger({e:"kontrol"});log("kontrol",JSON.stringify(r));if(!r.ok&&!(process.env.ZAMANLI==="true"&&r.error==="anahtar yok"))process.exit(1)}else if(ISLEM==="prova")await tek(o,false);else if(ISLEM==="deneme")await tek(o,true);else await calis(o,SURE);process.exit(0)})().catch(e=>{log("HATA",String(e&&e.message||e).slice(0,300));process.exit(1)});
