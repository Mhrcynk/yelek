(function(){
"use strict";
try{sessionStorage.removeItem("y_rt")}catch(_){}
/* ================= Bağlantı ================= */
const SB_URL="https://tnjpxwxfqbhfxsphbqhq.supabase.co";
const SB_KEY="sb_publishable_ATJ8lPaPBzZEj-4k7Z5Ztw_YGevQCS3";
/* aktif takım: ?t=slug linkiyle gelinir, telefonda hatırlanır; 1 = Abiler Kardeşler */
let TID=(()=>{try{const s=localStorage.getItem("y_team");if(s!==null&&s!=="")return Math.max(0,+s||0);return localStorage.getItem("y_auth")?1:0}catch(_){return 0}})();
const teamHdr=()=>TID!==1?{"x-team":String(TID)}:{};
async function sbGet(path){const r=await fetch(SB_URL+"/rest/v1/"+path,{headers:{apikey:SB_KEY,Accept:"application/json",...teamHdr(),...authHdr()}});if(!r.ok)throw new Error("HTTP "+r.status);return r.json()}
// süresi dolmuş oturum: tek bir yenileme isteği paylaşılır, istek bir kez tekrar denenir
let _refP=null;function refreshOnce(){if(!_refP)_refP=(async()=>{try{if(typeof AUTH!=="undefined"&&AUTH.sb){const{data}=await AUTH.sb.auth.refreshSession();if(data&&data.session){S.session=data.session;return true}}}catch(_){}return false})().finally(()=>setTimeout(()=>{_refP=null},3000));return _refP}
async function rpc(fn,args,_re){return rpc0(fn,args,_re)}
async function rpc0(fn,args,_re){
  const r=await fetch(SB_URL+"/rest/v1/rpc/"+fn,{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json",Accept:"application/json",...teamHdr(),...authHdr()},body:JSON.stringify(args||{})});
  if(r.status===401&&!_re&&S.session&&await refreshOnce())return rpc0(fn,args,true);
  let body=null;try{body=await r.json()}catch(_){}
  if(!r.ok)throw new Error((body&&body.message)||("HTTP "+r.status));
  return body;
}

/* ikonlar: uygulamada çift ton (çizgi + yumuşak dolgu), paylaşım görsellerinde çıkartma (beyaz kenarlı, hafif eğik).
   Her ikon [gövde yolu, ayrıntı yolu]; ikisi de 24×24 kutuda SVG yol verisi (tuvalde Path2D ile de çizilir). */
const DI={
  begen:["M7.5 10.5l3.7-6.3c.4-.7 1.3-1 2-.6 1.1.5 1.5 1.8 1.2 2.9L13.7 9.5h4.6a2 2 0 0 1 2 2.3l-1.2 6.9a2 2 0 0 1-2 1.7H7.5z","M3.5 10.5h4v9.8h-4z"],
  begenme:["M7.5 13.5l3.7 6.3c.4.7 1.3 1 2 .6 1.1-.5 1.5-1.8 1.2-2.9L13.7 14.5h4.6a2 2 0 0 0 2-2.3l-1.2-6.9a2 2 0 0 0-2-1.7H7.5z","M3.5 13.5h4V3.7h-4z"],
  yorum:["M5 4.5h14A2.5 2.5 0 0 1 21.5 7v8.5A2.5 2.5 0 0 1 19 18H10l-4.5 3.5V18H5a2.5 2.5 0 0 1-2.5-2.5V7A2.5 2.5 0 0 1 5 4.5z","M8 10h.01M12 10h.01M16 10h.01"],
  bilet:["M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5V9a3 3 0 0 0 0 6v1.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5V15a3 3 0 0 0 0-6z","M12 9l.95 1.9 2.1.3-1.5 1.5.35 2.1L12 13.8l-1.9 1 .35-2.1-1.5-1.5 2.1-.3z"],
  kombine:["M6 9.5A2 2 0 0 1 8 7.5h10a2 2 0 0 1 2 2v1a2.3 2.3 0 0 0 0 4.5v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-1a2.3 2.3 0 0 0 0-4.5z","M4 14.5V6.5a2 2 0 0 1 2-2h10M14 10v1.2M14 13.5v1.2"],
  skor12:["M5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9A2.5 2.5 0 0 1 5.5 5z","M12 5v14M7 10l1.5-1v6M15 9.5h2.5v2.5H15v3h2.5"],
  forma:["M8.5 3.5c0 1.9 1.6 3 3.5 3s3.5-1.1 3.5-3l4 2-1.5 4-2-.8V20.5h-8V8.7l-2 .8-1.5-4z","M10.3 12h3.4l-2.2 5"],
  tuttu:["M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5V9a3 3 0 0 0 0 6v1.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5V15a3 3 0 0 0 0-6z","M9 12.2l2.1 2.1L15.3 10"],
  yatti:["M4 7.5A2.5 2.5 0 0 1 6.5 5H11l1 2-1.5 2 1.5 2-1.5 2 1.5 2-1 2H6.5A2.5 2.5 0 0 1 4 16.5V15a3 3 0 0 0 0-6z","M14 5h3.5A2.5 2.5 0 0 1 20 7.5V9a3 3 0 0 0 0 6v1.5a2.5 2.5 0 0 1-2.5 2.5H14l1-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2z"],
  zil:["M12 3.5a6 6 0 0 1 6 6v4l1.8 2.5H4.2L6 13.5v-4a6 6 0 0 1 6-6z","M10 19.5a2.2 2.2 0 0 0 4 0"],
  podyum:["M9 9h6v11H9zM3 13h6v7H3zM15 15h6v5h-6z","M12 3.5l.7 1.4 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2z"],
  ampul:["M12 3a6 6 0 0 1 3.5 10.9V16h-7v-2.1A6 6 0 0 1 12 3z","M9.5 19h5M10.5 21.5h3M12 7v3.5"],
  top:["M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z","M12 8.2l3.4 2.4-1.3 3.9H9.9l-1.3-3.9zM12 3v5.2M15.4 10.6l4.8-1.6M14.1 14.5l2.9 4M9.9 14.5l-2.9 4M8.6 10.6L3.8 9"],
  kupa:["M7 4h10v5a5 5 0 0 1-10 0zM9 18h6v2.5H9z","M12 14v4M7 6H4.5a2.6 2.6 0 0 0 2.6 3M17 6h2.5a2.6 2.6 0 0 1-2.6 3"],
  kart:["M9 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z","M9.5 7.5h2M9.5 17h5M12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4z"],
  takvim:["M7.5 5h9A3.5 3.5 0 0 1 20 8.5v8a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5v-8A3.5 3.5 0 0 1 7.5 5z","M4 10h16M8 3v4M16 3v4"],
  yildiz:["M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z",""],
  yelek:["M8.5 3c0 2.2 1.5 4 3.5 4s3.5-1.8 3.5-4L18 4c0 2 .6 3.4 2 4.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5C5.4 7.4 6 6 6 4z","M9.5 13.5h5M9.5 16.5h3"],
  simsek:["M13.5 2.5L5.5 13.5h5l-1 8 8-11h-5z",""],
  kisi:["M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM4.5 20.5c.6-4 3.6-6 7.500-6s6.9 2 7.5 6z",""],
  kalkan:["M12 3l7 2.5v5.500c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V5.5z","M9 12l2.2 2.2L15.2 10"],
  hedef:["M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z","M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10zM12 10.8a1.2 1.2 0 1 0 0 2.4a1.2 1.2 0 0 0 0-2.4z"],
  kale:["M4 7h16v12H4z","M9.3 7v12M14.7 7v12M4 13h16"],
  krampon:["M3 6.5h4.5c.4 2.5 2.1 4 4.5 4.6l6.5 1.6c1.8.5 3 1.9 3 3.7V17H3z","M3 17h18.5M6 17v2M10.5 17v2M15 17v2M19.5 17v2M9.7 8.4l1.6-1.3M12.2 9.7l1.6-1.3"],
  para:["M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z","M12 7v10M14.6 9.6c-.5-1-1.500-1.600-2.600-1.600c-1.500 0-2.700.8-2.700 2c0 3 5.400 1.200 5.400 4.200c0 1.200-1.200 2-2.700 2c-1.200 0-2.200-.6-2.700-1.600"],
  grafik:["M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z",""],
  kalp:["M12 20.5C6 16.5 3.5 13.500 3.500 9.800A4.300 4.300 0 0 1 12 8a4.300 4.300 0 0 1 8.5 1.800c0 3.700-2.500 6.700-8.500 10.700z",""],
  degis:["","M5 9h13l-3-3M19 15H6l3 3"],
  kitap:["M5 4h9a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3z","M9 9h5M9 13h5"],
  duduk:["M3 11.5a4.5 4.5 0 0 0 8.6 1.9L20 12V8.5h-9.3A4.5 4.5 0 0 0 3 11.5z","M7.5 10a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3zM20 8.5V6.5"],
  eldiven:["M7 21v-6.5L4.5 11c-.8-1.1.6-2.4 1.6-1.6L7.5 11V5.5a1.5 1.5 0 0 1 3 0V10V4a1.5 1.5 0 0 1 3 0v6V5a1.5 1.5 0 0 1 3 0v6V7.5a1.5 1.5 0 0 1 3 0v7c0 3.5-2 6.5-5.5 6.5z","M7 18h9.5"],
  ates:["M12 21c-4 0-7-2.7-7-6.5 0-3.5 2.6-5.6 3.7-8.6.5 2 1.6 3 2.6 3.3C11.5 6.5 13 4 15.5 2.5c-.4 3 1 5 2.3 7 1 1.5 1.2 3 1.2 4.5 0 4-3 7-7 7z","M12 21c-1.8 0-3-1.3-3-3 0-2 1.5-2.8 2.2-4.5.8 1.2 1.4 1.2 1.8 1.4C14 16 15 17 15 18c0 1.7-1.3 3-3 3z"]};
const DC={red:"#FF6B8B",pink:"#FF8A5C",cyan:"#6FB8F0",gold:"#FFD400",green:"#0F7A45",lila:"#A9B8AD",orange:"#FF8A3D",white:"#FFFFFF"};
// boş ekran ikonu: yumuşak halka içinde çift ton ikon
const empIc=(k,c)=>`<span class="emp-i" style="--c:${DC[c]||c}" aria-hidden="true">${dIcon(k,c,40)}</span>`;
function dIcon(k,c,sz){const d=DI[k];if(!d)return"";c=DC[c]||c||DC.lila;sz=sz||24;
  return `<svg class="di" width="${sz}" height="${sz}" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d[0]?`<path d="${d[0]}" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="1.9"/>`:""}${d[1]?`<path d="${d[1]}" fill="none" stroke="${c}" stroke-width="1.9"/>`:""}</svg>`}
/* kullanım sayımı: kişi bilgisi olmadan hangi sekme/pencere/düğmenin kaç kez kullanıldığı (yönetici Ben > Kullanım'da görür) */
const USE={q:{},t:0,n:0};
function useHit(k){try{if(!TID||!/^[a-z]{2,8}:[a-zA-Z0-9_]{1,24}$/.test(k))return;USE.q[k]=(USE.q[k]||0)+1;USE.n++;clearTimeout(USE.t);USE.t=setTimeout(useFlush,USE.n>30?1000:20000)}catch(_){}}
function useFlush(){const q=USE.q;if(!Object.keys(q).length)return;USE.q={};USE.n=0;
  try{fetch(SB_URL+"/rest/v1/rpc/usage_hit",{method:"POST",keepalive:true,headers:{apikey:SB_KEY,"Content-Type":"application/json",...teamHdr(),...authHdr()},body:JSON.stringify({p_hits:q})}).catch(()=>{})}catch(_){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")useFlush()});
/* hata kaydı: beklenmeyen hatalar platform sahibine görünür (oturum başına en çok 5, aynısı bir kez) */
const ERRS=new Set();
function logErr(msg,src,stack){try{msg=String(msg||"").slice(0,300);if(!msg||ERRS.size>=5||ERRS.has(msg))return;
  if(/Script error|ResizeObserver|Load failed|Failed to fetch|NetworkError|AbortError|HTTP 5\d\d|HTTP 401/i.test(msg))return;ERRS.add(msg);
  let tab="";try{tab=S.tab+(S.sheet?"/"+S.sheet.type:"")+(S.f&&S.f.setp?"/"+S.f.setp:"")}catch(_){}
  rpc("log_error",{p_msg:msg,p_src:String(src||"").slice(0,200),p_stack:String(stack||"").slice(0,1500),p_ver:String(typeof APP_V==="string"?APP_V:""),p_tab:tab}).catch(()=>{})}catch(_){}}
window.addEventListener("error",e=>logErr(e.message,String(e.filename||"").split("/").pop()+":"+e.lineno+":"+e.colno,e.error&&e.error.stack));
window.addEventListener("unhandledrejection",e=>{const r=e.reason;logErr((r&&r.message)||String(r),"promise",r&&r.stack)});

/* görünüm: mor tasarım tek tema, her zaman koyu */

/* ================= Sabitler ================= */
const STATUS={hazir:{label:"Hazır",cls:"ok"},sakat:{label:"Sakat",cls:"bad",flag:"SAKAT"},hasta:{label:"Hasta",cls:"bad",flag:"HASTA"},
  izinli:{label:"İzinde / şehir dışı",cls:"info",flag:"İZİNDE"},yogun:{label:"İş Yoğun",cls:"warn",flag:"YOĞUN"},belirsiz:{label:"Belirsiz",cls:"muted",flag:"?"}};
const UNAVAIL=["sakat","hasta","izinli","yogun"];
const POS={"Kaleci":"KL","Defans":"DF","Orta saha":"OS","Forvet":"FV"};
const EPOS={KL:["KL","Kaleci"],STP:["DF","Stoper"],"SĞB":["DF","Sağ Bek"],SLB:["DF","Sol Bek"],DOS:["OS","Defansif Orta Saha"],MO:["OS","Merkez Orta Saha"],MOO:["OS","Ofansif Orta Saha"],"SĞO":["OS","Sağ Orta Saha"],SLO:["OS","Sol Orta Saha"],"SĞK":["FV","Sağ Kanat"],SLK:["FV","Sol Kanat"],SNT:["FV","Santrafor"]};
const EPOS_KEYS=Object.keys(EPOS);
const POS_ORDER={KL:0,STP:1,"SĞB":2,SLB:3,DOS:4,MO:5,"SĞO":6,SLO:7,MOO:8,"SĞK":9,SLK:10,SNT:11};
const byPos=(a,b)=>{const pa=P(a),pb=P(b);return (POS_ORDER[eposOf(pa)]??99)-(POS_ORDER[eposOf(pb)]??99)||genOf(b)-genOf(a)};
const GROUP_POS={KL:"Kaleci",DF:"Defans",OS:"Orta saha",FV:"Forvet"};
/* Kartta mevki (15 Aralık): kart mevkisinin grubu (Kaleci · Savunmacı · Oyun kurucu · Hücumcu); yönetici kart mevkisini değiştirerek belirler. Reyting rateEp ile, değişmez. */
const CG_K={KL:"KL",DF:"DF",OS:"OS",FV:"FV"},CG_AD={KL:"Kaleci",DF:"Defans",OS:"Orta Saha",FV:"Forvet"};
function cardGrp(p){if(!p)return"OS";return YP_GRP[eposOf(p)]||posOf(p)}
const DEF_EPOS={"Kaleci":"KL","Defans":"STP","Orta saha":"MO","Forvet":"SNT"};
const ROLE_NAME={KL:"Kaleci",DF:"Defans",OS:"Orta saha",FV:"Forvet"};

const ATTR_OUT=[["hiz","HIZ","Hız",[["acc","Hızlanma"],["spr","Sprint Hızı"]]],["sut","ŞUT","Şut",[["bit","Bitiricilik"],["guc","Şut Gücü"],["poz","Pozisyon Alma"]]],
  ["pas","PAS","Pas",[["kis","Kısa Pas"],["uzn","Uzun Pas"],["viz","Vizyon"]]],["dri","DRI","Top Sürme",[["kon","Top Kontrolü"],["sur","Top Sürme"],["cev","Çeviklik"]]],
  ["def","DEF","Savunma",[["kes","Top Kesme"],["bil","Savunma Bilinci"],["mud","Ayakta Müdahale"]]],["fiz","FİZ","Fizik",[["day","Dayanıklılık"],["guc","Güç"],["agr","Agresiflik"]]]];
const ATTR_GK=[["dal","PLO","Plonjon",[["uza","Uzanma"],["kos","Köşe Kurtarışı"]]],["ref","REF","Refleks",[["ref","Refleks"],["yak","Yakın Mesafe Kurtarışı"]]],
  ["ell","ELL","Elle Oyun",[["tut","Top Tutma"],["bas","Elle Oyun Başlatma"]]],["ayk","AYK","Ayakla Oyun",[["pas","Ayakla Pas"],["deg","Uzun Degaj"]]],
  ["poz","POZ","Pozisyon Alma",[["yer","Yer Tutma"],["bir","Bire Birde Çıkış"]]],["hiz","HIZ","Hız",[["acc","Hızlanma"],["cab","Çabukluk"]]]];
const attrSet=pos=>pos==="Kaleci"?ATTR_GK:ATTR_OUT;
const subVal=(a,k,sk)=>clamp(Math.round(+a[k+"_"+sk]||+a[k]||65),30,99);
// yuvarlama yok: küsürat atılır (74,99 → 74); hesaplar her zaman küsüratlı değerle yapılır
// listelerde reyting ve ana özellik aşağı yuvarlanmış tam sayıdır; küsuratlı hâli oyuncu kartının içinde görünür (f1)
const flo=v=>Math.floor(v+1e-9);const f1=v=>(Math.floor(v*10+1e-6)/10).toFixed(1).replace(".",",");
const mainX=(a,k,pos)=>{const d=attrSet(pos).find(x=>x[0]===k);if(!d)return +a[k]||65;return d[3].reduce((s,[sk])=>s+subVal(a,k,sk),0)/d[3].length};
const mainVal=(a,k,pos)=>flo(mainX(a,k,pos));
const W={KL:{ref:.25,dal:.22,poz:.22,ell:.15,ayk:.08,hiz:.08},
  SNT:{hiz:.2,sut:.35,pas:.1,dri:.2,def:0,fiz:.15},"SĞK":{hiz:.3,sut:.2,pas:.15,dri:.3,def:0,fiz:.05},
  MOO:{hiz:.1,sut:.2,pas:.3,dri:.3,def:.02,fiz:.08},MO:{hiz:.08,sut:.1,pas:.32,dri:.25,def:.1,fiz:.15},DOS:{hiz:.05,sut:.03,pas:.25,dri:.12,def:.35,fiz:.2},
  "SĞO":{hiz:.25,sut:.1,pas:.25,dri:.25,def:.05,fiz:.1},STP:{hiz:.1,sut:0,pas:.1,dri:.05,def:.5,fiz:.25},"SĞB":{hiz:.25,sut:0,pas:.15,dri:.1,def:.35,fiz:.15}};
W.SLK=W["SĞK"];W.SLO=W["SĞO"];W.SLB=W["SĞB"];
const TEAM={A:"Yelekliler",B:"Yeleksizler"};
const nmOf=(m,k)=>cleanName((m&&m["name_"+k.toLowerCase()])||"")||TEAM[k];
function inM(m,f){const a=TEAM.A,b=TEAM.B;TEAM.A=nmOf(m,"A");TEAM.B=nmOf(m,"B");try{return f()}finally{TEAM.A=a;TEAM.B=b}}
const cleanName=v=>String(v||"").replace(/'/g,"’").replace(/[<>&"`]/g,"").trim().slice(0,20);// kesme işareti korunur: Emin’in Takımı (16 Aralık)
const TEAM_SIZE=7,CAP=14;
const FORMS={
  // 7'li futbol, bölgeli saha (y: kendi kalesi 0 → rakip kale 100; kullanıcı kararı, 15 Aralık). Her yer bir bölgenin ortası; bir bölgede bir oyuncu
  "2-3-1":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[10,54,"OS"],[50,54,"OS"],[90,54,"OS"],[50,85,"FV"]],d:"İki stoper, ortada üçlü, tek santrfor; en dengeli düzen"},
  "3-2-1":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[10,54,"OS"],[90,54,"OS"],[50,85,"FV"]],d:"Bek-stoper-bek, sol ve sağ orta saha, tek santrfor"},
  "2-1-2-1":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[10,54,"OS"],[90,54,"OS"],[50,85,"FV"]],d:"Stoperlerin önünde ön libero, sol ve sağ orta saha, tek santrfor"},
  "2-1-1-2":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[50,69,"OS"],[10,85,"FV"],[90,85,"FV"]],d:"Ön libero ve on numara, önde sol ve sağ kanat"},
  "3-1-1-1":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[50,38,"OS"],[50,69,"OS"],[50,85,"FV"]],d:"Üçlü savunma, ön libero, on numara, santrfor"},
  "2-2-2":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[10,54,"OS"],[90,54,"OS"],[10,85,"FV"],[90,85,"FV"]],d:"İki stoper, sol ve sağ orta saha, önde sol ve sağ kanat"},
  "3-1-2":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[50,54,"OS"],[10,85,"FV"],[90,85,"FV"]],d:"Üçlü savunma, tek merkez orta saha, önde sol ve sağ kanat"},
  "2-1-3":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,54,"OS"],[10,85,"FV"],[50,85,"FV"],[90,85,"FV"]],d:"Merkezde tek orta saha, önde sol kanat, santrfor, sağ kanat"},
  "2-4":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[10,54,"OS"],[50,54,"OS"],[90,54,"OS"],[50,69,"OS"]],d:"Forvetsiz: ortada üçlü, önde on numara (sahte 9)",nf:1},
  "3-3":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[10,54,"OS"],[90,54,"OS"],[50,69,"OS"]],d:"Forvetsiz: bek-stoper-bek, sol ve sağ orta saha, önde on numara",nf:1},
  "2-1-2-1 S9":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[10,54,"OS"],[90,54,"OS"],[50,69,"OS"]],d:"Forvetsiz: ön libero, sol ve sağ orta saha, önde on numara",nf:1}
};
/* Saha bölgeleri (kullanıcı kararı, 15 Aralık): eşit kutular, 5 sütun × 6 sıra, saha çizgilerinin içinde; her kutuda bir oyuncu. Sol/sağ kanat on numara sırasında durur ama Hücum sayılır. [mevki, sütun, sıra (0 = en ön), kayıtta x, y] */
const ZBOX=[["SNT",2,0,50,85],["SLK",0,1,10,85],["MOO",2,1,50,69],["SĞK",4,1,90,85],["SLO",0,2,10,54],["MO",2,2,50,54],["SĞO",4,2,90,54],["DOS",2,3,50,38],
  ["SLB",0,4,10,24],["STP",1,4,30,24],["STP",2,4,50,24],["STP",3,4,70,24],["SĞB",4,4,90,24],["KL",2,5,50,7]];
const ZROLE={SLB:"DF",STP:"DF","SĞB":"DF",DOS:"OS",SLO:"OS",MO:"OS","SĞO":"OS",MOO:"OS",SLK:"FV",SNT:"FV","SĞK":"FV",KL:"KL"};
const zbRect=b=>({l:6.5+b[1]*17.4,w:16.2,t:3.5+b[2]*15.5,h:14.8});
const ZAD={SLB:"Sol Bek",STP:"Stoper","SĞB":"Sağ Bek",DOS:"Ön Libero",SLO:"Sol Orta Saha",MO:"Merkez","SĞO":"Sağ Orta Saha",MOO:"On Numara",SLK:"Sol Kanat",SNT:"Santrfor","SĞK":"Sağ Kanat",KL:"Kaleci"};

const NOTE={base:6,esik:6.5,esikAdim:.12,kat:.25,katMax:.6,min:1,max:10,motm:.6,fiy:-.6,kk:-1,
  // oylamadan gelen maç değerlendirmesi (oyuncular birbirini oylar; kalecide daha ağır) ve özel olaylar (forvetin o maçtaki gol değerine göre)
  penGol:.5,penKurtar:1,penKL:.5,perf:[null,[1.5,"Çok İyi"],[.6,"İyi"],[0,"Orta"],[-.8,"Kötü"]],perfKL:[null,2,.8,0,-1],
  // 2. Sezondan oyuncu oylamasının payı küçüldü (kullanıcı kararı, 15 Aralık): sahadaki olaylar da ağırlık taşısın
  perf2:[null,1.1,.45,0,-.65],perfKL2:[null,1.3,.5,0,-.75],perfQ:[3,4,4,3],cizgi:1,penalti:-.5,
  // skor farkına göre sonuç ve gol/asist değeri: [en fazla fark, kazanan, kaybeden, gol çarpanı (kazanan), gol çarpanı (kaybeden), ad]
  fark:[[0,0,0,1,1,"Beraberlik"],[2,.3,-.3,1,1,"Çekişmeli Maç"],[5,.45,-.45,1,1,"Net Maç"],[999,.6,-.6,1,1,"Farklı Maç"]],fiyKotu:.5,tavan:8.5,tavanK:.5,bantK:.25,
  gol:{KL:2,DF:1,DOS:1,OS:.8,FV:.6},asist:{KL:1.2,DF:.7,DOS:.6,OS:.5,FV:.4},tamGol:3,
  // yenilen gol, grubun maç başı ortalamasına göre: [ortalamadan en fazla şu kadar fazla, puanlar]
  savunma:[[-3,{KL:1.6,DF:1.3,DOS:.8}],[-1,{KL:1,DF:.8,DOS:.5}],[1,{KL:.3,DF:.2,DOS:.1}],[3,{KL:-.3,DF:-.3,DOS:-.1}],[999,{KL:-.8,DF:-.7,DOS:-.4}]],gyOrt:7,gyOnc:4,bos:{OS:-.3,FV:-.7},
  // kart seviyesi: iyi oyuncu iyi oynamış sayılır (başlangıç notu), zayıf oyuncunun artıları çarpanla daha çok sayılır
  // azalan getiri: 1-3. gol tam, 4-5. ×0,6, 6+ ×0,3 · alternatif forvet ×0,7
  golAz:[3,2,.6,.3],altFV:.7,golRef:12,golF:{min:.7,max:1.15},orta:7,bant:[[5.6,7.6],[7.4,10],[6.6,8.8],[5.6,7.6],[4.8,6.4]],ref:74,seviye:{adim:.15,min:5,max:7.5,esikKay:.75},carpan:{alt:.04,ust:.03,min:.7,max:1.4}};
const EXK=["pen","cl","pm","ps"];const EXL={pen:"Penaltı yaptıran",cl:"Çizgiden çıkaran",pm:"Penaltı kaçıran",ps:"Penaltı kurtaran"};
const exFrom=st=>{const o={perf:{}};EXK.forEach(k=>o[k]={});for(const[id,x]of Object.entries(st||{})){if(+x?.k)o.perf[id]=+x.k;EXK.forEach(k=>{if(+x?.[k])o[k][id]=+x[k]})}return o};
const perfQuota=n=>{const b=NOTE.perfQ,t=b.reduce((a,x)=>a+x,0);const q=b.map(x=>Math.floor(x*n/t));let r=n-q.reduce((a,x)=>a+x,0);for(const i of[1,2,0,3]){if(r<=0)break;q[i]++;r--}return q};
// kartın yükselmesi için gereken not: başlangıç notuyla birlikte kayar (iyi oyuncu sessiz maçta şişmez, zayıf oyuncu çok düşmez)
const lvEsik=lv=>Math.round((NOTE.esik+(lv-NOTE.ref)*NOTE.esikAdim)*1000)/1000;
const lvMul=lv=>1;const fN=x=>x==null?"–":(Math.round(x*10)/10).toFixed(1).replace(".",",");
const AYLAR=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const GUNLER=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
const GUNK=["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"];// kısa gün adı: ilk 3 harf Pazartesi ile Pazar, Cumartesi ile Cuma karışıyor (18 Aralık kararı)
const DEF_SET={group_name:"Takım",field_name:"",day:2,time:"21:00"};
const TABS=[["gecmis","Fikstür","gecmis"],["lig","Lig","lig"],["mac","Ana","ev"],["kartlar","Oyuncular","kart"],["iddia","Tahmin","iddia"],["oyna","Oyna","oyna"],["bildirim","Bildirimler","zil"],["bdurum","Bu Hafta Durumum","tik"],["kurallar","Kurallar","kural"],["takimlar","Takımlarım","takim"]];
// Alt bar: haftanın akışına göre dört sekme. Fikstür ve istatistik Lig'in, tahmin Bu hafta'nın içinde.
// 3B (17 Aralık): Ana · Lig · Kartlar · Oyna; yöneticide Yönet en sonda. Ben alt menüde yok (sağ üstte avatar). Takipçi ve kartsız üyede Oyna yok.
const NAV3=[["mac","Ana","ev"],["lig","Lig","lig"],["kartlar","Oyuncular","kart"]],NAV0=[...NAV3,["oyna","Oyna","oyna"]],NAVY=[...NAV0,["yonet","Yönet","yonet"]];
// takipçi alt menüsü: Fikstür · Lig, kupa verisi varsa Kupa (salt okunur ağaç)
const folNav=()=>NAV3;
const navL=()=>S.fol?NAV3:S.admin?NAVY:myPid()?NAV0:NAV3;// Ö4: "Yönet" yalnız yöneticide
const navOf=t=>t==="iddia"||t==="oyun"?"oyna":(t==="gecmis"||t==="sezon"||t==="saha"||t==="kupa")?"lig":["kurallar","ayarlar","ben","bdurum","bildirim","takimlar"].includes(t)?"":t;
/* ===================== 3B "Saha" · ortak bileşenler (17 Aralık) =====================
   2. aşama sohbetleri bunları kullanır; yeniden yazmaz. Sınıflar app.css sonundaki "3B" bölümünde.
   zHap · zKart · zBlok · zHero · zDug · zSatir · zEtiket · zIlerleme · zAlt · zAv · fcKart · fcKartP · zBos */
const ZOK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const ZIC={
  ev:'<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
  lig:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M9 4v16"/>',
  kart:'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 15h6M10 8h4"/>',
  oyna:'<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3M15 12h.01M17.5 13.5h.01"/>',
  yonet:'<path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/>',
  takim:'<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3.3 2.7-5 6-5s6 1.7 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 1.7 5.5 4.8"/>',
  takvim:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  hedef:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  sohbet:'<path d="M4 5h16v11H9l-5 4z"/>',
  zil:'<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  ayar:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  yildiz:'<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>',
  kupa:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4"/>',
  kilic:'<path d="M14.5 4.5L20 4l-.5 5.5L9 20l-5-5z"/><path d="M7 13l4 4"/>',
  tik:'<path d="M5 12l5 5L20 7"/>',
  carpi:'<path d="M6 6l12 12M18 6L6 18"/>',
  kural:'<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>',
  pay:'<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  yukari:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',ara:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'};
const zIc=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||22}" height="${s||22}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ZIC[k]||""}</svg>`;
// Hap sekme satırı: seçili siyah; yatayda taşarsa kaydırılır. items [[değer, ad, sayı?]]
function zHap(items,cur,act,extra){return `<div class="zhap" role="tablist">${items.map(([v,l,n])=>`<button role="tab" aria-selected="${v===cur}" class="${v===cur?"on":""}" data-act="${act}" data-v="${esc(v)}"${extra||""}>${l}${n?` <em class="num">${n}</em>`:""}</button>`).join("")}</div>`}
const zKart=(ic,cls,at)=>`<section class="zk${cls?" "+cls:""}"${at||""}>${ic}</section>`;
// renkli blok: yesil · sari · mavi · turuncu · acik · gri
const zBlok=(renk,ic,cls,at)=>`<section class="zb zb-${renk}${cls?" "+cls:""}"${at||""}>${ic}</section>`;
const zHero=(ic,cls,at)=>`<section class="zh${cls?" "+cls:""}"${at||""}>${ic}</section>`;
// tam yuvarlak düğme: ana · sari · koyu · acik · beyaz · saydam
const zDug=(l,act,at,tur)=>`<button class="zd zd-${tur||"ana"}"${act?` data-act="${act}"`:""}${at||""}>${l}</button>`;
// liste satırı: o={ic, t, alt, sag, act, at, cls}
function zSatir(o){const tag=o.act?"button":"div";return `<${tag} class="zs${o.cls?" "+o.cls:""}"${o.act?` data-act="${o.act}"`:""}${o.at||""}>${o.ic?`<span class="zs-i">${o.ic}</span>`:""}<span class="zs-t"><b>${o.t}</b>${o.alt?`<small>${o.alt}</small>`:""}</span>${o.sag!=null?`<span class="zs-s">${o.sag}</span>`:""}${o.act?`<i class="zs-o">${ZOK}</i>`:""}</${tag}>`}
// durum etiketi: yesil · sari · mavi · turuncu · gri · kirmizi
const zEtiket=(t,renk)=>`<span class="ze ze-${renk||"gri"}">${t}</span>`;
const zIlerleme=(v,max,cls)=>{const p=max?Math.max(0,Math.min(100,Math.round(v/max*100))):0;return `<span class="zp${cls?" "+cls:""}" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${v}"><i style="width:${p}%"></i></span>`};
// sabit alt düğme şeridi (alt menünün üstünde)
const zAlt=ic=>`<div class="za">${ic}</div>`;
const zBos=(ic,t,dug)=>`<section class="zbos">${ic?`<span class="zbos-i">${ic}</span>`:""}<b>${t}</b>${dug||""}</section>`;
// eğik hap avatar: fotoğraf varsa hap içinde kırpılır; yoksa baş harfler
// 3B (17 Aralık, Mihraç): oyuncu arka planı her yerde kart rengine göre (takımın kendi sıralamasındaki dört dilim)
const ZAV_SEV={ikon:["#0B3D2A","#9CF5C9"],alt:["#0E1A12","#D9FF4A"],yes:["#0F7A45","#FFFFFF"],gum:["#CDEBD6","#0B5C33"],bro:["#E3EEE2","#33433A"]};
function zAvRenk(p,renk){if(p&&p.id&&!p.guest&&S.players&&S.players.some(x=>x.id===p.id)){try{return ZAV_SEV[fcSev(ovrOf(p.id))]}catch(_){}}return ZAV_SEV.bro}
function zAv(id,boy,renk){const p=typeof id==="object"?id:P(id);const s=boy||44;const nm=p?p.name:"?";const ph=p&&p.id?photoOf(p.id):"";
  const [bg,fg]=zAvRenk(p,renk);
  return `<span class="zav" style="width:${s}px;height:${s}px;--zb:${bg};--zf:${fg};font-size:${Math.max(11,Math.round(s*.32))}px"><span class="zav-p">${ph?`<img src="${esc(ph)}" alt="">`:String(YN_SIL)}</span></span>`}
// FC tarzı oyuncu kartı (kalkan). o={r, ond, mev, tk, ad, ini, foto, ozl:[[ad,değer],...] (6), boy:"k"|"o"|"b"}
const fcSev=r=>{r=Math.floor(+r||0);const c=tierCuts();return r>=80?"ikon":r>=c[0]?"alt":r>=c[1]?"yes":r>=c[2]?"gum":"bro"};// takımın kendi dağılımına göre dört dilim (eski sistem gibi)
// 3B · koleksiyon kartı (17 Aralık, Mihraç onayı): metal çerçeve, folyo zemin, desen ve parıltı; dört dilim dört malzeme
const FX_AD={ikon:"İKON",alt:"SİYAH FOLYO",yes:"ZÜMRÜT",gum:"İNCİ",bro:"TAŞ"};
const FX_M={ikon:["#E8FFF4","#3FBF8A","#C9FBE3","#0E9F6E","#0B7A55","#064A34"],alt:["#F6FFD0","#8FAE1C","#E9FF8A","#2E3B22","#1B2418","#0A0F09"],yes:["#FFFFFF","#7FD3A2","#E6FFF0","#16A05C","#0F7A45","#0A5A33"],gum:["#E9F7EE","#9CC9AE","#FFFFFF","#FFFFFF","#EAF6EE","#B9DCC6"],bro:["#E6ECE7","#A9B5AC","#FFFFFF","#F8FAF8","#EEF3EE","#C9D3CB"]};
function fxDefs(){if(document.getElementById("fxDefs"))return;const g=Object.entries(FX_M).map(([k,c])=>`<linearGradient id="fxR-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".35" stop-color="${c[1]}"/><stop offset=".5" stop-color="${c[2]}"/><stop offset=".7" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></linearGradient><linearGradient id="fxF-${k}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${c[3]}"/><stop offset=".45" stop-color="${c[4]}"/><stop offset="1" stop-color="${c[5]}"/></linearGradient>`).join("");
  document.body.insertAdjacentHTML("beforeend",`<svg id="fxDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${g}<clipPath id="fxClip" clipPathUnits="objectBoundingBox"><path d="M.5 .01 C.636 .036 .793 .031 .936 .005 L.986 .046 L.986 .796 C.986 .878 .764 .949 .5 .995 C.236 .949 .014 .878 .014 .796 L.014 .046 L.064 .005 C.207 .031 .364 .036 .5 .01Z"/></clipPath></defs></svg>`)}
function fcKart(o){const b=o.boy||"o";const sev=fcSev(o.r);const rv=o.ond?fN(o.r):String(Math.floor(+o.r||0));try{fxDefs()}catch(_){}
  const oz=b==="b"&&o.ozl&&o.ozl.length?`<span class="fx-oz"><span>${o.ozl.slice(0,3).map(([k,v])=>`<i><b class="num">${esc(String(v))}</b>${esc(k)}</i>`).join("")}</span><em></em><span>${o.ozl.slice(3,6).map(([k,v])=>`<i><b class="num">${esc(String(v))}</b>${esc(k)}</i>`).join("")}</span></span><span class="fx-rr">${FX_AD[sev]}</span>`:"";
  return `<span class="fc fx fc-${b} fc-${sev}" role="img" aria-label="${esc(o.ad||"")} · ${rv} · ${esc(o.mev||"")}"><svg class="fx-fr" viewBox="0 0 280 392" preserveAspectRatio="none" aria-hidden="true"><path d="M140 4 C178 14 222 12 262 2 L276 18 L276 312 C276 344 214 372 140 390 C66 372 4 344 4 312 L4 18 L18 2 C58 12 102 14 140 4Z" fill="url(#fxR-${sev})"/><path d="M140 13 C174 21 214 19 252 11 L261 22 L261 309 C261 336 206 360 140 378 C74 360 19 336 19 309 L19 22 L28 11 C66 19 106 21 140 13Z" fill="url(#fxF-${sev})"/><path d="M140 20 C172 27 210 25 246 18 L254 25 L254 306 C254 331 202 353 140 370 C78 353 26 331 26 306 L26 25 L34 18 C70 25 108 27 140 20Z" fill="none" stroke="url(#fxR-${sev})" stroke-width="1.6"/></svg>
    <span class="fx-in" aria-hidden="true"><span class="fx-pt"></span><span class="fx-f">${o.foto?`<img src="${esc(o.foto)}" alt="">`:`<i>${esc(o.ini||"")}</i>`}</span><span class="fx-sh"></span></span>
    <span class="fx-l"><b class="num">${rv}</b><small>${esc(o.mev||"")}</small></span>
    <span class="fx-n">${esc(String(o.ad||"").toLocaleUpperCase("tr-TR"))}</span>${b==="b"?'<span class="fx-ln"></span>':""}${oz}</span>`}
// oyuncudan kart: reyting ve kart mevkisi uygulamadan; özellik listesini çağıran verir (motor eşleşmesi Kart Motoru sohbetinde)
function fcKartP(pid,boy,ozl,ond){const p=P(pid);if(!p)return"";if(boy==="b"&&ozl===undefined)ozl=fcOzl(pid);const tn=(S.settings&&S.settings.group_name)||"";
  return fcKart({r:ovrOf(pid),ond,mev:eposOf(p),tk:initials(tn),ad:firstName(p.name),ini:initials(p.name),foto:photoOf(pid),ozl,boy})}
/* ===================== 3B · Oylama ve Kart (PRT 3, 17 Aralık) =====================
   Yalnız görünüm. Oy kuralları (vote_submit), not ve kart hesabı değişmez.
   fcOzl(pid): büyük FC kartının 6 özelliği. Motorun ana grupları, alt özelliklerin ortalaması aşağı yuvarlanmış (s.attrs).
   Saha: HIZ ŞUT PAS | DEF FİZ TOP · Kaleci: REF PLO ELL | AYK POZ HIZ (Mihraç kararı, 17 Aralık) */
const FC_SIRA={o:["hiz","sut","pas","def","fiz","dri"],k:["ref","dal","ell","ayk","poz","hiz"]};
function fcOzl(pid){const p=P(pid);if(!p)return[];const s=S.stats[p.id]||{};const AS=attrSet(p.pos);
  return (p.pos==="Kaleci"?FC_SIRA.k:FC_SIRA.o).map(k=>AS.find(x=>x[0]===k)).filter(Boolean).map(([k,l])=>[l,s.attrs&&s.attrs[k]!=null?s.attrs[k]:mainVal(p.attrs||{},k,p.pos)])}
// tam ekran sayfa penceresi: 1 = alt menüsüz (oylama), 2 = alt menülü (kart, rozetler)
const ZSF={vote:1,oysonuc:1,player:2,rozet:2,pedit:2};

/* ---- Oylama: her seferinde tek oyuncu, 4 düğme tek parça; sonda Maçın adamı, Fiyasko ve Haftanın golü (gol yoksa iki adım) ---- */
const vGolcu=(m,me)=>plAll(m).filter(id=>id!==me&&(+((m.stats||{})[id]||{}).g||0)>0);




/* ---- sayfa başlığı: üst satır + büyük başlık; alt sayfalarda geri düğmesi. Sağda Paylaş (yalnız izinli sayfalarda) ve Ben ---- */
// geri düğmeli sayfalar
function zGeriHedef(){const t=S.tab;if(t==="yonet"&&(S.teams||S.f.ysub||S.f.ymid))return"yGeri";if(t==="gecmis"&&S.view)return"mGeri";if(t==="ben"&&S.f.setp)return"setBack";if(t==="takimlar")return S.fol||!isMember()?"mac":"ben";if(["ayarlar","kurallar","bdurum","bildirim"].includes(t))return"ben";if(t==="iddia"||t==="oyun")return "hersey";if(t==="ben")return S._zDon||"mac";return null}
function zAnaHal(){if(!S.loaded)return"yuk";if(S.fol)return"takip";if(isMember()&&!P(S.me)&&!S.admin)return"kartsiz";const om=openMatch();
  if(om){if(om.state==="kayit")return"kadro";if(vOpen(om))return"oylama";if(om.state==="bitti")return"bekle";if(macGunu(om))return"gun";return"once"}
  const lm=lastFinM();if(lm&&!lm.archived&&vOpen(lm))return"oylama";if(lm&&!lm.archived&&S.mInfo[lm.id]&&matchTs(lm)>Date.now()-5*864e5)return"sonra";return"macsiz"}
// oylaması süren maç: açık maç ya da son biten maç
const zOyM=()=>{const om=openMatch();if(om&&vOpen(om))return om;const lm=lastFinM();return lm&&!lm.archived&&vOpen(lm)?lm:om};
function zBaslik(){const t=S.tab,tn=(S.settings&&S.settings.group_name)||"Yelek";const me=P(S.me);const sel=me?firstName(me.name):"";
  if(t==="mac"){const h=zAnaHal();const om=openMatch(),lm=lastFinM();const cx=om&&cupOfM(om);
    if(h==="takip")return{ust:"Takip Ediyorsun",t:tn};
    if(h==="gun")return{ust:[cx?"Kupa "+CUP_RN[cx.n.r]:"",S.settings.field_name||""].filter(Boolean).join(" · ")||tn,t:"Bugün maç var"};
    if(h==="oylama"||h==="bekle"){const m=zOyM();return{ust:[cx?"Kupa "+CUP_RN[cx.n.r]:finalMi(m)?"Final":"",fmtShort(m.date),(+m.score_a||0)+"–"+(+m.score_b||0)].filter(Boolean).join(" · "),t:h==="oylama"?"Oylama Sürüyor":"Notlar Bekleniyor"}}
    if(h==="sonra"){const d=parseYmd(lm.date);return{ust:GUNLER[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()]+(+lm.season?" · "+lm.season+". Sezon":""),t:"Maç bitti"}}
    return{ust:tn,t:sel?"Selam "+sel:"Selam"}}
  if(t==="gecmis"&&S.view){const b=mdBaslik();if(b)return b}
  if(t==="lig"||t==="gecmis"||t==="sezon"||t==="saha"||t==="kupa")return S.loaded?{ustH:zLigUst(),t:"Lig"}:{ust:tn,t:"Lig"};
  if(t==="kartlar")return S.loaded?{ust:S.players.filter(p=>!p.guest&&!p.archived).length+" oyuncu"+(curYr()>1?" · "+curYr()+". Sezon":""),t:"Oyuncular"}:{ust:tn,t:"Oyuncular"};
  if(t==="yonet")return yBaslik();
  if(t==="oyna"){const om=openMatch();return{ust:om&&!isExt(om)?esc(nmOf(om,"A"))+" – "+esc(nmOf(om,"B"))+" · "+fmtShort(om.date)+(om.time?" "+String(om.time).slice(0,5):""):tn,t:"Oyna"}}
  if(t==="iddia")return bjUst();
  if(t==="oyun"){const sh=S.pg;const m=sh&&S.matches.find(x=>x.id===sh.mid);const yeni=sh&&sh.nw&&m&&duOpen(m);return{t:yeni?"Meydan Oku":sh&&sh.rtab==="red"?"Reddedilenler":"Düello",alt:typeof duBaslikAlt==="function"?duBaslikAlt():"",geri:1}}
  if(t==="ben"&&S.f.setp)return{t:SUBT[S.f.setp]||"Ben",geri:1};
  if(t==="ben")return{t:"Ben",geri:1};
  if(t==="bdurum"){const om=openMatch();return{t:"Bu Hafta Durumum",alt:om?[cupOfM(om)?"Kupa "+CUP_RN[cupOfM(om).n.r]:"",hkWhen(om)].filter(Boolean).join(" · "):"",geri:1}}
  if(t==="bildirim")return{t:"Bildirimler",geri:1};
  if(t==="takimlar")return{t:"Takımlarım",geri:1};
  if(t==="kurallar")return{t:"Kurallar ve Puanlama",geri:1};
  if(t==="ayarlar")return{t:"Ayarlar",geri:1};
  return{ust:tn,t:tn}}
function zUstRender(){const top=document.querySelector(".top");if(!top)return;const b=zBaslik();const gen=!S.session&&!S.viaLink;
  const bt=$("#brT"),bs=$("#brS");const ti=gen?"Yelek":b.t;if(bt&&bt.textContent!==ti)bt.textContent=ti;
  let ust=b.geri?(b.alt||""):(b.ust||"");let ofl="";if(S.offline&&S.loaded&&!b.geri){const dk=Math.max(1,Math.round((Date.now()-S.offline)/6e4));ofl=(dk<60?dk+" dk önce":new Date(S.offline).toDateString()===new Date().toDateString()?hhmm(S.offline):fmtShort(new Date(S.offline).toISOString().slice(0,10)))+" güncellendi";ust=(ust?ust+" · ":"")+ofl}
  // 3B · Lig: üst satırda sezon seçici (HTML); diğer sayfalarda düz yazı
  if(bs){if(b.ustH&&!b.geri){const hh=b.ustH+(ofl?" · "+esc(ofl):"");if(bs.dataset.h!==hh){bs.innerHTML=hh;bs.dataset.h=hh}}else{if(bs.dataset.h){bs.dataset.h="";bs.textContent=""}if(bs.textContent!==ust)bs.textContent=ust}}
  document.body.classList.toggle("zgeri",!!b.geri);document.body.classList.toggle("zalts",!!(b.geri&&b.alt));document.body.classList.toggle("zpay",S.tab==="gecmis"&&!!S.view);
  const pb=$("#pmBtn");if(pb)pb.hidden=!(typeof canPM==="function"&&canPM());
  const zs=$("#zSag");if(zs){const h=b.sag||"";if(zs._h!==h){zs._h=h;zs.innerHTML=h}zs.hidden=!h}
  const mb=$("#meBtn");if(mb){mb.classList.toggle("zdot",!S.fol&&zYeniBildirim()>0)}}
// Ben avatarındaki yeşil nokta: okunmamış bilgi (düello ve tahmin bildirimleri)
function zYeniBildirim(){try{const me=myPid();if(!me)return 0;const sn=+LS.get("y_bno_"+TID)||0;return (DU.rows||[]).filter(d=>d.s==="bekliyor"&&d.b===me&&+d.id>sn).length+betUnread()+zBnYeni()}catch(_){return 0}}

/* ---- Sıra sende: yalnız senden iş bekleniyorsa, tek kart (en acili); fazlası +n ---- */
// bekleyen teklif yalnız maç başlamadan ve kadro açıkken cevaplanabilir
const duAcik=d=>{const m=S.matches.find(x=>x.id===d.m);return !!m&&duOpen(m)};
function zSiraIsler(){const O=[];const me=myPid();if(!me||S.fol)return O;
  const om=zOyM();if(om&&vOpen(om)&&plAll(om).includes(me)){const vs=S.vst[om.id];vsLoad(om.id);if(vs&&!vs.mine)O.push({k:"oy",t:"Oyunu ver",alt:plAll(om).length-1+" oyuncu",act:"voteOpen",at:` data-id="${esc(om.id)}" data-v="${esc(me)}"`,renk:"sari"})}
  (DU.rows||[]).filter(d=>d.s==="bekliyor"&&d.b===me&&duAcik(d)).forEach(d=>O.push({k:"du",t:esc(iyelik(shortName(nameOf(d.a))))+" düellosunu cevapla",alt:esc(DU_T[d.k]||"Düello"),act:"zDuello",at:` data-mid="${esc(d.m)}"`,renk:"turuncu",p:d.a,m:d.m}));
  if(S.admin){const y=yStep();if(y)O.push({k:"yo",t:y,alt:"Yönet",act:"tab",at:' data-tab="yonet"',renk:"yesil"})}
  // yeni rozet (20 Aralık): yalnız kazanana, Başarılar açılınca kalkar; yalnız yeni arayüzde
  {try{const N=rzYeni();if(N.length){const d=N[0];O.unshift({k:"rz",t:esc(d.ad),alt:N.length>1?"+"+(N.length-1)+" rozet daha":esc(rzKos(d,yrOf(lastFinM()))),act:"rzGor",at:` data-v="${d.k}"`,renk:"rz",d})}}catch(_){}}
  return O}
function zSiraSende(){const O=zSiraIsler();if(!O.length)return"";const x=O[0];
  return `<section class="zsira zsira-${x.renk}"><button class="zsira-b" data-act="${x.act}"${x.at}><span class="zsira-n" aria-hidden="true"></span><span class="zsira-t"><b>Sıra sende:</b> ${x.t}</span>${ZOK}</button>${O.length>1?`<button class="zsira-p num" data-act="zSiraListe" aria-label="${O.length-1} iş daha">+${O.length-1}</button>`:""}</section>`}
// 3B pencere başlığı (zPencere): büyük başlık + Kapat; 2. aşama sohbetleri pencerelerde bunu kullanır
const zPenBas=(t,kapat,act)=>`<div class="ch zpb"><h2>${t}</h2><button class="zd zd-acik zpb-k" data-act="${act||"close"}">${kapat||"Kapat"}</button></div>`;
function sheetZSira(){const O=zSiraIsler();return `${zPenBas("Sıra Sende")}<div class="zliste">${O.map(x=>zSatir({ic:`<span class="zsira-n zsira-${x.renk}"></span>`,t:x.t,alt:x.alt,act:x.act,at:x.at})).join("")}</div>`}

/* ---- Ana ekranı (eski "Bu hafta"): alt sekme yok ---- */
const ZSIRA=["KL","SLB","STP","SĞB","DOS","SLO","MO","SĞO","MOO","SLK","SĞK","SNT"];
function zKadroSirali(m,k){const cap=k==="A"?m.cap_a:m.cap_b;return plOf(m,k).map(id=>({id,e:epIn(m,id)||eposOf(P(id)),k:id===cap})).sort((a,b)=>ZSIRA.indexOf(a.e)-ZSIRA.indexOf(b.e))}
function zPuanSatir(){const F=fin().filter(m=>+m.season===sonYr()||(!m.season&&sonYr()===1));if(!F.length)return"";const L=ligTable(F,false);const me=myPid();const i=me?L.findIndex(r=>r.id===me):-1;
  if(i<0){const top=L.slice(0,1)[0];if(!top)return"";return zSatir({ic:`<span class="zno zno-tur num">1.</span>`,t:"Puan durumu",alt:esc(shortName(nameOf(top.id)))+" · "+top.p+" puan",act:"tab",at:' data-tab="lig"',cls:"zs-k"})}
  const r=L[i],up=i>0?L[i-1]:null;return zSatir({ic:`<span class="zno zno-tur num">${i+1}.</span>`,t:"Puan Durumu",alt:r.p+" puan"+(up?" · "+(up.p<=r.p?i+". ile eşit":i+".’ye "+(up.p-r.p)+" puan"):" · lider"),act:"tab",at:' data-tab="lig"',cls:"zs-k"})}
function zOdaSatir(m){const me=myPid();if(!me||S.fol)return"";const mm=m||openMatch()||lastFinM();
  const d=mm&&ODA.d[mm.id];if(mm)odaLoad(mm.id);let son=null,un=0,ok=false;
  if(d&&(d.open||d.after)){ok=true;un=odaUnread(mm.id);const W=(d.after?((d.H||{}).msgs||[]):d.msgs||[]).filter(x=>x.k!=="sys"&&x.p&&!isBlk(x.p));son=W[W.length-1]}
  const ic=son?zAv(son.p,36):`<span class="zs-ic">${zIc("sohbet",20)}</span>`;
  return zSatir({ic,t:`Soyunma odası${un?` <em class="zrozet num">${un>9?"9+":un}</em>`:""}`,alt:son?esc(firstName(nameOf(son.p)))+": "+esc(temiz(son.b)):ok?"Henüz mesaj yok":"Kadro Açıklanınca Açılır",act:ok?"odaOpen":"",at:ok?` data-id="${esc(mm.id)}"`:"",cls:"zs-k"+(ok?"":" zs-pasif")})}
function zKalan(ts){const ms=ts-Date.now();if(ms<=0)return["","başladı"];const g=Math.floor(ms/864e5);if(g>30)return["",""];if(g>=1)return[g+"g","kaldı"];const s=Math.floor(ms/36e5);if(s>=1)return[s+"s","kaldı"];return[Math.max(1,Math.floor(ms/6e4))+"dk","kaldı"]}
function zMacHero(om,dug){const cx=cupOfM(om);const d=parseYmd(om.date);const ust=[cx?"Kupa "+CUP_RN[cx.n.r]:"",GUNK[d.getDay()]+" "+String(om.time||"21:00").slice(0,5)].filter(Boolean).join(" · ");const [kv,kl]=zKalan(matchTs(om));
  return zHero(`${kv?`<span class="zh-blob"><span><b>${kv}</b><small>${kl}</small></span></span>`:""}<small class="zh-ust">${esc(ust)}</small><h2 class="zh-vs">${esc(nmOf(om,"A"))}<span>VS</span>${esc(nmOf(om,"B"))}</h2>${dug?`<div class="zh-d">${dug}</div>`:""}`)}
function zBenimYer(om){const me=myPid();if(!me)return"";const sd=sideOf(om,me);if(!sd)return"";const e=epIn(om,me)||eposOf(P(me));return (EPOS[e]?EPOS[e][1]:e)+" · sen"}
function zAna(){const h=zAnaHal();let o=zSiraSende();
  if(h==="takip")return zAnaTakip();if(h==="kartsiz")return zAnaKartsiz();
  const om=openMatch(),lm=lastFinM();
  if(h==="kadro"){const cx=cupOfM(om);const d=parseYmd(om.date);
    o+=zKart(`<div class="zkk"><span class="zkk-i">${zIc("takim",26)}</span><span><b>Kadro Kuruluyor</b><small>${esc(GUNLER[d.getDay()]+" "+String(om.time||"21:00").slice(0,5)+(cx?" · Kupa "+CUP_RN[cx.n.r]:""))}</small></span></div>`,"zk-kadro");
    o+=zKurKart()+zPuanSatir()+zOdaSatir(om);return o}
  if(h==="once"){const yer=zBenimYer(om);o+=zMacHero(om,zDug("Kadroları Gör","viewm",` data-id="${esc(om.id)}"`,"sari")+(yer?`<span class="zd zd-saydam zd-yok">${esc(yer)}</span>`:""));o+=zPuanSatir()+zOdaSatir(om);return o}
  if(h==="gun"){const ts=matchTs(om);o+=zHero(`<div class="mcd zgs"><small>Başlamasına</small><b class="num" data-mcd="${ts}">${mcdT(ts)}</b><small>${esc(String(om.time||"21:00").slice(0,5)+(S.settings.field_name?" · "+S.settings.field_name:""))}</small></div>`,"zh-gun");
    const me=myPid();const kol=k=>`<div class="zkol zkol-${k}"><b>${esc(nmOf(om,k))}</b>${zKadroSirali(om,k).map(x=>`<span class="${x.id===me?"ben":""}"><i>${esc(shortName(nameOf(x.id)))}${x.k?" (K)":""}</i><em>${esc(x.e)}</em></span>`).join("")}</div>`;
    o+=`<section class="zkols">${kol("A")}${kol("B")}</section>`;o+=zSatir({t:"Tam kadro ve diziliş",sag:"Aç",act:"viewm",at:` data-id="${esc(om.id)}"`,cls:"zs-k"});o+=zOdaSatir(om);return o}
  if(h==="oylama"||h==="bekle"){const om=zOyM();const vs=S.vst[om.id];vsLoad(om.id);const pl=plAll(om).filter(id=>P(id)&&!P(id).guest);const n=vs&&vs.n||0;const me=myPid();const can=me&&plAll(om).includes(me);const mine=!!(vs&&vs.mine);
    if(h==="oylama"){if(can&&!mine)o+=zBlok("sari",`<div class="zoy"><span><b>Oylama Açık</b><small class="num">${n} / ${pl.length}</small></span>${zDug("Oy Ver","voteOpen",` data-id="${esc(om.id)}" data-v="${esc(me)}"`,"koyu")}</div>`);
      else o+=zKart(`<div class="zoy"><span class="zoy-i">${zIc("tik",24)}</span><span><b>${can?"Oyunu Verdin":"Oylama Sürüyor"}</b></span></div><div class="zoy-p">${zIlerleme(n,pl.length)}<b class="num">${n} / ${pl.length}</b></div>`)}
    else o+=zKart(`<div class="zoy"><span class="zoy-i">${zIc("yildiz",24)}</span><span><b>Notlar Bekleniyor</b></span></div>`);
    o+=zSatir({t:"Kadrolar ve Goller",sag:"Maça Git",act:"viewm",at:` data-id="${esc(om.id)}"`,cls:"zs-k"})+zOdaSatir(om);return o}
  if(h==="sonra"){o+=inM(lm,()=>zSkorHero(lm)+zNotlar(lm));o+=zOdaSatir(lm);return o}
  // maçsız hafta
  o+=zBos(zIc("takvim",28),"Sıradaki Maç Bekleniyor");
  if(lm&&!lm.archived){const me=myPid();const sd=me&&playSide(lm,me);const sa=+lm.score_a||0,sb=+lm.score_b||0;const r=me&&S.mInfo[lm.id]&&S.mInfo[lm.id].pts[me];
    const sn=sd?(sa===sb?"berabere":(sd==="A"?sa>sb:sb>sa)?"kazandın":"kaybettin"):"";o+=zSatir({t:"Geçen maç",alt:`${sa}–${sb}${sn?" "+sn:""}${r&&isFinite(r.pts)?" · notun "+fN(r.pts):""}`,act:"viewm",at:` data-id="${esc(lm.id)}"`,cls:"zs-k"})}
  o+=zPuanSatir()+zOdaSatir(lm);return o}
function zSkorHero(m){const inf=S.mInfo[m.id]||{};const sa=+m.score_a||0,sb=+m.score_b||0;const mo=inf.motm&&P(inf.motm)?inf.motm:null;const ks=cupSonuc(m);
  const alt=[ks&&ks.t?"Kupa "+ks.rn+" · "+ks.t:"",mo?"Maçın adamı "+shortName(nameOf(mo)):""].filter(Boolean).join(" · ");
  return zHero(`<div class="zsk"><b>${esc(nmOf(m,"A"))}</b><span class="num">${sa}–${sb}</span><b>${esc(nmOf(m,"B"))}</b></div>${alt?`<small class="zsk-a">${esc(alt)}</small>`:""}`,"zh-skor",` data-act="viewm" data-id="${esc(m.id)}" role="button" tabindex="0"`)}
function zNotlar(m){const inf=S.mInfo[m.id]||{pts:{}};const me=myPid();const L=Object.entries(inf.pts||{}).filter(([id,r])=>r&&realP(id)&&isFinite(r.pts)).sort((a,b)=>b[1].pts-a[1].pts);if(!L.length)return"";
  const top=L.slice(0,4);if(me&&inf.pts[me]&&!top.some(x=>x[0]===me))top.push([me,inf.pts[me]]);
  return zKart(`<div class="zkh"><b>Maç notları${oyYok(m)?zEtiket("Oylama Yapılmadı","gri"):""}</b><button class="zlnk" data-act="${m.vsum?"oySonuc":"msGo"}" data-id="${esc(m.id)}" data-v="notlar">Hepsi ›</button></div>${top.map(([id,r])=>`<div class="znot"><span>${esc(shortName(nameOf(id)))}${id===inf.motm?zEtiket("Maçın adamı","sari"):""}${id===me?zEtiket("sen","yesil"):""}</span><b class="num">${fN(r.pts)}</b></div>`).join("")}`,"zk-not")}
function zAnaTakip(){const om=openMatch();let o=zBlok("sari",`<div class="zoy"><span><b>Bu Takımda Oynuyor musun?</b></span>${zDug("Takıma Katıl","folKatil","","ana")}</div>`);
  if(om)o+=zMacHero(om,"");const F=fin().filter(m=>+m.season===sonYr()||(!m.season&&sonYr()===1));const L=F.length?ligTable(F,false).slice(0,3):[];
  if(L.length)o+=zKart(`<div class="zkh"><b>Puan Durumu</b><button class="zlnk" data-act="tab" data-tab="lig">Hepsi ›</button></div>${L.map((r,i)=>`<div class="znot"><span>${i+1} · ${esc(shortName(nameOf(r.id)))}</span><b class="num">${r.p}</b></div>`).join("")}`,"zk-not");
  return o+pushAsk()}
function zAnaKartsiz(){const L=S.players.filter(p=>!p.guest&&!p.archived&&!p.yedek).slice().sort((a,b)=>a.name.localeCompare(b.name,"tr")).slice(0,8);const om=openMatch();
  let o=zKart(`<h3 class="zk-b">Kim Olduğunu Seç</h3><div class="zcip">${L.map(p=>`<button class="zcp" data-act="pickMe" data-id="${esc(p.id)}">${zAv(p,28)}<span>${esc(shortName(p.name))}</span></button>`).join("")}</div>${zDug("Listede yokum · kart iste","meSheet",' data-zben="1"',"ana")}`,"zk-kim");
  if(om)o+=zHero(`<small class="zh-ust">${esc([cupOfM(om)?"Kupa "+CUP_RN[cupOfM(om).n.r]:"",hkWhen(om)].filter(Boolean).join(" · "))}</small><h2 class="zh-vs zh-tek">${esc(nmOf(om,"A"))} – ${esc(nmOf(om,"B"))}</h2>`,"zh-kucuk");
  const lm=lastFinM();if(lm&&!lm.archived)o+=zSatir({t:"Maç Notları",sag:"Aç",act:"viewm",at:` data-id="${esc(lm.id)}"`,cls:"zs-k"});return o}
// "Uygulama gibi kullan": pencere yerine Ana'da tek kart (haftada en çok bir, toplam üç kez; görünen gün boyunca kalır)
function zKurKart(){if(!(S.f.kurZorla||(!isStandalone()&&kurMobil())))return"";const a=(LS.get("y_kur")||"0|0").split("|");let n=+a[0]||0,ts=+a[1]||0;
  if(!S.f.kurZorla){if(Date.now()-ts>=7*864e5){if(n>=3)return"";n++;ts=Date.now();LS.set("y_kur",n+"|"+ts)}else if(Date.now()-ts>864e5)return""}
  return zBlok("acik",`<div class="zoy"><span><b>Uygulama Gibi Kullan</b><small>Ana ekrana ekle, tek dokunuşla aç</small></span>${zDug("Ekle","kurOpen","","koyu")}</div>`,"zk-kur")}


function zBenListe(p){const R=[];const ic=(k,c)=>`<span class="zs-ic zs-ic-${c}">${zIc(k,20)}</span>`;
  if(p&&S.session&&isMember()){const sl=(STATUS[stOf(p)]||{}).label||"Hazır";R.push(zSatir({ic:ic("tik","yesil"),t:"Bu Hafta Durumum",alt:esc(sl),act:"tab",at:' data-tab="bdurum"'}))
    const om=openMatch()||lastFinM();if(om&&ODA.d[om.id]&&(ODA.d[om.id].open||ODA.d[om.id].after))R.push(zSatir({ic:ic("sohbet","mavi"),t:"Soyunma Odası",act:"odaOpen",at:` data-id="${esc(om.id)}"`}));
    const yn=zYeniBildirim();R.push(zSatir({ic:ic("zil","turuncu"),t:"Bildirimler",sag:yn?`<em class="zrozet num">${yn}</em>`:null,act:"tab",at:' data-tab="bildirim"'}))}
  if(S.admin){const pend=(S.memList||[]).filter(m=>m.status==="bekliyor").length;if(!S.memList&&S.mem?.role==="yonetici")memLoad();R.push(zSatir({ic:ic("takim","sari"),t:"Takım",alt:pend?pend+" katılma isteği":"",act:"setp",at:' data-v="takimy"'}))}
  R.push(zSatir({ic:ic("kural","gri"),t:"Kurallar",act:"tab",at:' data-tab="kurallar"'}));
  R.push(zSatir({ic:ic("ayar","gri"),t:"Ayarlar",act:"setp",at:' data-v="ayar"'}));
  if(!isMember()||S.admin)R.push(zSatir({ic:ic("takim","gri"),t:"Oyuncuyu Değiştir",act:"meSheet",at:' data-zben="1"'}));
  return `<section class="zliste">${R.join("")}</section>`+(S.session?"":memCard())+verTxt()}
/* ---- Bildirimler (3B · İletişim): düello ve tahmin bildirimlerine ek olarak uygulamadaki verilerden türeyen satırlar:
   kadrolar açıklandı, notun ve kart değişimi, kupa kurası, soyunma odasında yeni mesaj. Okunmamışta turuncu nokta. ---- */
// satırın zamanı: sunucu zaman vermediği için bu cihazda ilk görüldüğü an saklanır (kadro hep "bugün" görünmesin)
function zBnIlk(k){try{const o=JSON.parse(LS.get("y_bnt_"+TID)||"{}");if(!o[k]){o[k]=Date.now();const K=Object.keys(o);if(K.length>30)delete o[K[0]];LS.set("y_bnt_"+TID,JSON.stringify(o))}return o[k]}catch(_){return Date.now()}}
const zBnSeen=()=>{try{return JSON.parse(LS.get("y_bnk_"+TID)||"[]")}catch(_){return[]}};
function zBnVeri(){const me=myPid();const O=[];if(!me||S.fol)return O;const sn=zBnSeen();const ic=(k,c)=>`<span class="zs-ic zs-ic-${c}">${zIc(k,20)}</span>`;
  const om=openMatch();
  if(om&&om.state==="takim"){const sd=sideOf(om,me);O.push({key:"k:"+om.id,tur:"kadro",ts:zBnIlk("k:"+om.id),ic:ic("takim","mavi"),t:"Kadrolar Açıklandı",alt:sd?"Takımın "+esc(nmOf(om,sd))+" · "+esc(hkWhen(om)):"Bu hafta kadroda değilsin · "+esc(hkWhen(om)),act:"viewm",at:` data-id="${esc(om.id)}"`})}
  const lm=lastFinM();if(lm&&!lm.archived&&mDone(lm)&&matchTs(lm)>Date.now()-7*864e5){const r=(S.mInfo[lm.id]||{pts:{}}).pts[me];if(r&&isFinite(r.pts)){const st=S.stats[me]||{};const ds=st.lastD;
    O.push({key:"n:"+lm.id,tur:"not",ts:matchTs(lm),ic:ic("yildiz","acik"),t:"Notun "+fN(r.pts)+" · kartın "+fN(ovrOf(me))+(ds?" ("+(ds>0?"▲":"▼")+fA(ds)+")":""),alt:esc(fmtShort(lm.date))+" · "+esc(nmOf(lm,"A"))+" "+(+lm.score_a||0)+"–"+(+lm.score_b||0)+" "+esc(nmOf(lm,"B")),act:"open",at:` data-id="${esc(me)}"`})}}
  const c=CUP();if(c&&c.at){const n=(c.nodes||[]).find(x=>+x.r===1&&((x.a&&x.a.p===me)||(x.b&&x.b.p===me)));const rk=n&&(n.a.p===me?n.b&&n.b.p:n.a&&n.a.p);
    O.push({key:"c:"+c.at,tur:"kura",ts:Date.parse(c.at)||0,ic:ic("kupa","sari"),t:rk?"Kura çekildi: "+esc(cupTakim(rk))+" ile eşleştin":"Yelek Kupası kurası çekildi",alt:esc(fmtShort(String(c.at).slice(0,10))),act:"tab",at:' data-tab="kupa"'})}
  const mm=om||lm;const d=mm&&ODA.d[mm.id];if(mm&&d&&(d.open||d.after)){const un=odaUnread(mm.id);if(un){const sm=odaHMsgs(d).filter(x=>x.p!==me&&x.k!=="sys").map(x=>Date.parse(x.t)||0);O.push({key:"",tur:"oda",ts:Math.max(0,...sm)||Date.now(),nw:true,ic:ic("sohbet","gri"),t:"Soyunma odasında "+un+" yeni mesaj",alt:esc(nmOf(mm,sideOf(mm,me)||"A")),act:"odaOpen",at:` data-id="${esc(mm.id)}"`})}}
  O.forEach(x=>{if(x.key)x.nw=!sn.includes(x.key)});return O}
function zBnYeni(){try{return zBnVeri().filter(x=>x.nw&&x.key).length}catch(_){return 0}}


const sv=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON={
  mac:sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/>'),
  gecmis:sv('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M8 14h3M8 17h6"/>'),
  yonet:sv('<path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/>'),
  kupa:sv('<path d="M8 3l2.5 6M16 3l-2.5 6"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.6v4.8M9.6 15h4.8"/>'),
  kart:sv('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 16h6"/><path d="m12 6.5 1.1 2.2 2.4.3-1.7 1.7.4 2.4-2.2-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.3z"/>'),
  sezon:sv('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>'),
  kural:sv('<path d="M6 4h10a3 3 0 0 1 3 3v13H9a3 3 0 0 1-3-3z"/><path d="M10 9h5M10 13h5"/>'),
  iddia:sv('<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5V9a3 3 0 0 0 0 6v1.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5V15a3 3 0 0 0 0-6z"/><path d="M12 9l.95 1.9 2.1.3-1.5 1.5.35 2.1L12 13.8l-1.9 1 .35-2.1-1.5-1.5 2.1-.3z"/>'),
  ben:sv('<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/>'),
  ayar:sv('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  check:sv('<path d="m5 12.5 4.5 4.5L19 7"/>'),
  undo:sv('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  clock:sv('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/>'),
  x:sv('<path d="M7 7l10 10M17 7 7 17"/>'),
  plus:sv('<path d="M12 5v14M5 12h14"/>'),
  copy:sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  scale:sv('<path d="M12 4v16M6 20h12M5 8h14"/><path d="M5 8l-2.5 6a2.5 2.5 0 0 0 5 0zM19 8l-2.5 6a2.5 2.5 0 0 0 5 0z"/>'),
  flip:sv('<circle cx="12" cy="12" r="8"/><path d="M12 4v16M8.5 9h7M8.5 15h7"/>'),
  hand:sv('<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6 6 6 0 0 1-5-2.7L3.6 13.6a1.5 1.5 0 0 1 2.5-1.7L8 14"/>'),
  back:sv('<path d="M15 6l-6 6 6 6"/>'),
  pin:sv('<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'),
  share:sv('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>'),
  wa:sv('<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z"/>')
};

/* ================= Durum ================= */
const LS={get(k){try{return localStorage.getItem(k)||""}catch(_){return""}},set(k,v){try{localStorage.setItem(k,v)}catch(_){}},del(k){try{localStorage.removeItem(k)}catch(_){}}};
function sesGet(){try{const x=JSON.parse(sessionStorage.getItem("y_ses")||"null");return x&&Date.now()-x.t<12*3600e3?x:null}catch(_){return null}}
function sesSave(){try{if(typeof S==="undefined")return;sessionStorage.setItem("y_ses",JSON.stringify({tab:S.tab,bht:S.f&&S.f.bht,pg:S.pg||null,y:Math.round(window.scrollY||0),t:Date.now()}))}catch(_){}}
const S={all:[],players:[],matches:[],settings:{...DEF_SET},me:LS.get("y_me"),pin:LS.get("y_pin"),admin:false,
  tab:"mac",sheet:null,guests:[],photos:{},pv:"",teams:null,draft:null,stats:{},mInfo:{},view:null,f:{},loaded:false,err:null,pending:false,filter:"all"};
S.admin=false;S.pin="";LS.del("y_pin");
// geri yığını (yeni arayüz): nereden gelindiyse oraya dönülür; bd: bildirimden açılan sayfada geri Ana
const NAV={st:[],last:null,back:false,bd:false};
// açılış: uygulama arka plandan dönerse (ya da güncelleme için yenilenirse) kaldığı yerden; kapatılıp açılırsa "Bu hafta" ekranından başlar.
// "oturum" bilgisi sessionStorage'da: telefon uygulamayı kapatınca kendiliğinden silinir.
{const old={hafta:"mac",oyuncular:"kartlar",kurallar:"ayarlar"};const ses=sesGet();S._ses=ses;
 if(ses){const t=old[ses.tab]||ses.tab;if(t==="oyun")S.tab="mac";else if(TABS.some(x=>x[0]===t)||t==="ben")S.tab=t;if(ses.bht)S.f.bht=ses.bht}else{S.tab="mac";S.f.bht="mac";LS.del("y_pg")}
 S._route=location.hash.slice(1);let bd=false;try{const u=new URL(location.href);bd=u.searchParams.get("bd")==="1";if(bd){u.searchParams.delete("bd");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}}catch(_){}
 if(!bd&&!S._route.includes("/"))S._route="";// bildirimden ya da derin bağlantıdan gelmediyse adresteki eski sekme dikkate alınmaz// soğuk açılışta yalnızca derin bağlantı (bildirim vb.) yönlendirir
 S._r0=S._route;S._r0t=Date.now();routeTab(S._route,old);if(!ses&&!S._route){try{history.replaceState(history.state,"","#mac")}catch(_){}}try{if(!history.state)history.replaceState({yb:1},"")}catch(_){}sesSave()}

/* ================= Yardımcılar ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const up=s=>String(s||"").toLocaleUpperCase("tr-TR");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parseYmd=s=>{const[y,m,d]=String(s).split("-").map(Number);return new Date(y,(m||1)-1,d||1)};
/* sezonlar: her N bitmiş iç maç bir sezon; sezon numarası maç bitince veritabanında yazılır */
const sLen=()=>Math.max(2,+S.settings.season_len||8);
// sezon uzunluğu seçenekleri: 4–16 ve şu anki değer her zaman listede (13 maçlık sezon görünmüyordu)
const sezonSec=L=>[...new Set([4,5,6,7,8,9,10,11,12,13,14,15,16,+L||8])].sort((a,b)=>a-b);
const seasonsAll=()=>{const st=new Set(fin().map(m=>+m.season||0).filter(Boolean));return[...st].sort((a,b)=>a-b)};
const sonYr=()=>{const L=seasonsAll();return L.length?L[L.length-1]:1};
// yeni sezon: son sezon bittiyse ve sıradaki iç maç açıldıysa sezon o an döner (numara veritabanına maç bitince yazılır)
const yeniSez=()=>{const L=seasonsAll();if(!L.length)return 0;const n=L[L.length-1];if(SZ_ON===2)return n+1;return seasonDoneR(n)&&(S.matches||[]).some(m=>!mDone(m)&&!m.archived&&m.kind!=="dis")?n+1:0};// notları bekleyen maç da yeni sezonda sayılır (yoksa skor girilince ekran 1. Sezona döner)
const curYr=()=>yeniSez()||sonYr();
const seasonCount=n=>fin().filter(m=>+m.season===n).length;
// bitmiş (kapatılmış) sezon kendi maç sayısıyla, süren sezon ayardaki uzunlukla (1. Sezon 8, 2. Sezondan 12 · 16 Aralık)
const sLenOf=n=>n&&n!=="all"&&+n<=(+S.settings.season_closed||0)?Math.max(2,seasonCount(+n)):sLen();
const seasonDoneR=n=>seasonCount(n)>=sLen()||n<=(+S.settings.season_closed||0);
// önizleme: yönetici kendi ekranında sezonu bitmiş gibi görür; hiçbir şey kaydedilmez, sayfa yenilenince kapanır
let SZ_ON=0;const seasonDone=n=>seasonDoneR(n)||(SZ_ON&&n===sonYr());
const seasonStart=n=>{const F=fin().filter(m=>+m.season===n);return F.length?matchTs(F[0]):Infinity};
const yrOf=m=>{if(+m.season)return +m.season;if(m.state!=="bitti"&&m.kind!=="dis"&&yeniSez())return yeniSez();const t=matchTs(m);const L=seasonsAll();let r=L[0]||1;for(const n of L)if(seasonStart(n)<=t)r=n;return r};
const selYr=()=>S.yr??curYr();
const yrList=()=>[...new Set([...seasonsAll(),curYr()])].reverse();
const inYr=m=>{const y=selYr();return y==="all"||yrOf(m)===y};
const reigningChamp=()=>{const L=seasonsAll().filter(seasonDone);if(!L.length)return null;const n=L[L.length-1];const T=ligTable(fin().filter(m=>+m.season===n));return T[0]?.id||null};
const GKISA=["PAZ","PZT","SAL","ÇAR","PER","CUM","CMT"];
// fotoğrafı olmayan oyuncu için sade silüet
const SILH='<svg class="sil" viewBox="0 0 64 80" aria-hidden="true"><circle cx="32" cy="27" r="14" fill="currentColor"/><path d="M6 80c1-16 12-26 26-26s25 10 26 26z" fill="currentColor"/></svg>';
const fmtDate=s=>{const d=parseYmd(s);return d.getDate()+" "+AYLAR[d.getMonth()]+" "+GUNLER[d.getDay()]};
const fmtShort=s=>{const d=parseYmd(s);return d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)};
const matchTs=m=>{const d=parseYmd(m.date);const[h,mi]=String(m.time||"21:00").split(":").map(Number);d.setHours(h||0,mi||0,0,0);return d.getTime()};
const nextDay=dow=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+((dow-d.getDay()+7)%7));return ymd(d)};
const P=id=>S.all.find(p=>p.id===id);
const nameOf=id=>P(id)?.name||"Eski Oyuncu";
const eposOf=p=>EPOS[p?.epos]?p.epos:(DEF_EPOS[p?.pos]||"MO");
// reyting mevkisi (15 Aralık): reyting bu mevkinin ağırlıklarıyla hesaplanır; kart mevkisi (epos) değişse de reyting değişmez
const rateEp=p=>{const r=EPOS[p?.rate_epos]?p.rate_epos:eposOf(p);return (r==="KL")!==(p?.pos==="Kaleci")?(DEF_EPOS[p?.pos]||"MO"):r};
const altOf=p=>EPOS[p?.alt_pos]&&p.alt_pos!==eposOf(p)?p.alt_pos:"";
/* A5: ekranda mevki dört grupla yazılır (KL · DF · OS · FV); ikinci mevki ancak başka gruptaysa */
const posOf=p=>p&&EPOS[p.epos]?EPOS[p.epos][0]:(POS[p?.pos]||"OS");
const stOf=p=>(p&&p.status&&STATUS[p.status.type])?p.status.type:"hazir";
const initials=n=>String(n||"?").trim().split(/\s+/).map(x=>x[0]||"").join("").slice(0,2).toLocaleUpperCase("tr-TR");
const shortName=n=>{const a=String(n||"").trim().split(/\s+/);return a.length>1?a[0]+" "+a[a.length-1][0]+".":a[0]};
const firstName=n=>String(n||"").trim().split(/\s+/)[0];
// maç oynarken sonucu ele veren bildirimler (görev, ödül) maç bitene kadar bekler
// 19 Aralık · B1 üst kapsül: tür mesajdan anlaşılır (hata kırmızı, uyarı sarı, tamam yeşil)
const TOAST_HATA=/[ae]m[ae]d[ıi]|amıyor|emiyor|ılamad|ilemed|olmad[ıi]|bulunamad|geçersiz|bağlantı yok|desteklemiyor|doldu|değiştirilemez|açık değil|izni kapalı|engellendi|reddedildi|aksilik|hata/i;
const TOAST_UYARI=/^önce |yaz$|seç$|tekrar dokun|emin misin|kontrol et|olmalı|en az |en fazla|zaten|giremez|geçemez|konamaz|veremezsin|bekleniyor|henüz|yok$|sabit|gelir$|amaz|emez|gir$|yerleştir$|ver$|memiş|mamış|malısın|melisin|girmez|[ae]bilirsin/i;
function toast(msg,ms,tur){const t=$("#toast");msg=String(msg==null?"":msg);
  {tur=tur||(TOAST_HATA.test(msg)?"hata":TOAST_UYARI.test(msg)?"uyari":"ok");const ic={ok:"check",hata:"x",uyari:"info"}[tur];
    t.className="toast yn-toast yn-toast-"+tur;t.innerHTML=`<span class="yn-toast-i" aria-hidden="true">${ynI(ic,14)}</span><b>${esc(msg)}</b>`;t.setAttribute("role",tur==="hata"?"alert":"status");
    t.hidden=false;t.classList.remove("cik");void t.offsetWidth;t.classList.add("gir");clearTimeout(toast.h);clearTimeout(toast.h2);
    toast.h=setTimeout(()=>{t.classList.add("cik");toast.h2=setTimeout(()=>{t.hidden=true;t.classList.remove("gir","cik")},220)},ms||(tur==="hata"?3600:2600));return}
  t.textContent=msg;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,ms||2800)}
const isExt=m=>m.kind==="dis";
// oyuncu oylaması: yönetici skoru girince oylama açılır; herkes oy verince sunucu kapatır (eşitlikte yönetici kapatır), notlar kesinleşir
const vOn=m=>!!m&&!!m.vote_on&&!isExt(m);
const vPend=m=>vOn(m)&&!m.vote_closed_at;
const mEnded=m=>!!m&&m.state!=="kayit"&&Date.now()>=matchTs(m)+36e5;
const mDone=m=>m.state==="bitti"&&!vPend(m)&&!trkWait(m);
// oylama, yönetici skoru girip maçı bitirince açılır (maç saatine göre değil)
const vOpen=m=>!!m&&vPend(m)&&m.state==="bitti"&&m.score_a!=null&&m.score_b!=null;
// oylama 6 kişiden az oyla kapandıysa oylama sayılmaz (Maçın Adamı, Fiyasko ve değerlendirme oylamadan çıkmaz)
const oyYok=m=>!!m&&vOn(m)&&!!m.vote_closed_at&&!!m.vsum&&(+m.vsum._n||0)<6;
const VL=["Çok İyi","İyi","Orta","Kötü"];
const fin=()=>S.matches.filter(m=>mDone(m)&&!isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b));
const extFin=()=>S.matches.filter(m=>isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b));
const sideOf=(m,pid)=>(m.team_a||[]).includes(pid)?"A":(m.team_b||[]).includes(pid)?"B":null;
/* sahaya çıkan taraf: yedekte kalan oynamamış sayılır */
const playSide=(m,pid)=>plOf(m,"A").includes(pid)?"A":plOf(m,"B").includes(pid)?"B":null;
const lineupOf=(m,k)=>(k==="A"?m.lineup_a:m.lineup_b)||[];
// maçta sahaya çıkanlar: son dizilişteki oyuncular (kadroda olup dizilişte olmayan yedek kulübesi sayılır)
const plOf=(m,k)=>{const T=(k==="A"?m.team_a:m.team_b)||[];if(isExt(m))return T;const L=lineupOf(m,k).filter(id=>id&&T.includes(id));return L.length?L:T};
const plAll=m=>[...plOf(m,"A"),...plOf(m,"B")];
const formOf=(m,k)=>FORMS[k==="A"?m.form_a:m.form_b]?(k==="A"?m.form_a:m.form_b):"2-3-1";
function roleIn(m,pid,side){
  const L=lineupOf(m,side);const i=L.indexOf(pid);if(i===0)return"KL";
  const PS=side==="A"?m.pos_a:m.pos_b;if(i>0&&PS&&PS.length===TEAM_SIZE&&PS[i])return PS[i][2];
  const F=FORMS[side==="A"?m.form_a:m.form_b];if(i>0&&F&&F.slots[i])return F.slots[i][2];
  const p=posOf(P(pid));return p==="KL"?"DF":p;
}
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
function cdText(ts){const ms=ts-Date.now();if(ms<=-2*36e5)return null;if(ms<=0)return{live:1,t:"Maç Oynanıyor"};if(ms>864e5){const a=new Date(ts);a.setHours(0,0,0,0);const n=new Date();n.setHours(0,0,0,0);return{day:1,t:Math.max(1,Math.round((a-n)/864e5))+" gün"}}
  const sec=Math.floor(ms/1e3);return{t:pad(Math.floor(sec/3600))+":"+pad(Math.floor(sec%3600/60))+":"+pad(sec%60)}}
function tickCd(){const el=document.getElementById("cdClk");if(!el)return;const i=cdText(+el.dataset.ts);el.hidden=!i;if(!i)return;
  const b=el.querySelector("b");if(b.textContent!==i.t)b.textContent=i.t;el.classList.toggle("live",!!i.live);b.classList.toggle("day",!!i.day);el.querySelector(".eyebrow").textContent=i.live?"Canlı":"Maça Kalan Süre"}
function tickCd2(){document.querySelectorAll("[data-cd]").forEach(el=>{const ts=+el.dataset.cd,ms=ts-Date.now();
  if(ms<=0){if(ms>-2*36e5){if(el.textContent!=="CANLI"){el.textContent="CANLI";el.classList.add("live");el.classList.remove("num")}}else el.textContent="";return}
  const t=cdText(ts);if(t&&!t.day&&el.textContent!==t.t)el.textContent=t.t})}
setInterval(()=>{tickCd();tickCd2()},1000);

/* ================= Puanlama ================= */
function topVote(m,key){const t={};for(const v of Object.values(m.votes||{})){const id=v&&v[key];if(id)t[id]=(t[id]||0)+1}
  const e=Object.entries(t).sort((a,b)=>b[1]-a[1]);if(!e.length)return null;if(e[1]&&e[1][1]===e[0][1])return null;return e[0][0]}
// 2. Sezondan gol ve asistin artısı ve eksisi ×0,9 (15 Aralık ×0,75; 16 Aralık not dengesiyle ×0,88); 1. Sezon donmuş kalır
// 16 Aralık: not dengesi için %25 yerine %12 azaltma (gol-asist payı %30)
let GA_K=.88;const gaK=m=>s2On(m)?GA_K:1;
// 2. Sezondan gol ve asist Yelek puanına ayrıca eklenmez; yalnız maç notu üzerinden sayılır (kullanıcı kararı, 15 Aralık)
const ypGA=m=>+(m&&m.season)>=2?0:1;
// maçtaki grup: 2. Sezondan Kaleci · Savunma · Oyun kurucu · Hücum (o maç sahada durulan yer), 1. Sezonda eski mevki
const rGrp=r=>r&&(r.grp||r.role);const GRP_MAC={KL:"Kaleci",DF:"Defans",OS:"Orta Saha",FV:"Forvet"};
const roleAd=r=>r?(r.grp?GRP_MAC[r.grp]:ROLE_NAME[r.role])||"":"";
const golEff=x=>{const[a,b,c,d]=NOTE.golAz;return Math.min(x,a)+c*Math.min(Math.max(x-a,0),b)+d*Math.max(x-a-b,0)};
function matchPoints(m,pid,motmId,golId,fiyId,lvIn){
  const side=sideOf(m,pid);if(!side)return null;const pp=P(pid);
  // 2. Sezondan (kullanıcı kararı, 16 Aralık): maç notu nerede oynarsa oynasın kart mevkisinin kriterleriyle (kart grubu; kartı ön libero olan ön libero ağırlıklarıyla)
  // istisna: kaleci ile saha arasında yer değişirse o maç oynadığı yerin kriterleri (kaleci sahada, saha oyuncusu kalede)
  const role0=roleIn(m,pid,side);const cardS2=s2On(m)&&!!pp&&(cardGrp(pp)==="KL")===(role0==="KL");const role=cardS2?cardGrp(pp):role0;const st=(m.stats||{})[pid]||{};
  const my=side==="A"?+m.score_a||0:+m.score_b||0,op=side==="A"?+m.score_b||0:+m.score_a||0;
  const altFV=pp&&posOf(pp)!=="FV"&&altOf(pp)&&EPOS[altOf(pp)][0]==="FV";
  // DOS kuralı yalnızca savunma karakterli DOS için; alternatifi forvet olan DOS orta saha sayılır
  // 2. Sezondan: dizilişte ön libero yerinde oynayan ön libero ağırlıklarıyla (az gol yeme artısı dahil) puanlanır (kullanıcı kararı, 15 Aralık)
  // 2. Sezondan (kullanıcı kararı, 15 Aralık): ön libero → ön libero ağırlıkları; sol/sağ kanat (SLK, SĞK) → forvet ağırlıkları; sol/sağ orta saha (SLO, SĞO) → orta saha ağırlıkları
  const nr=cardS2?(eposOf(pp)==="DOS"?"DOS":role):+m.season>=2?(e=>e==="DOS"&&role==="OS"?"DOS":(e==="SLK"||e==="SĞK")?"FV":(e==="SLO"||e==="SĞO")?"OS":role)(role==="KL"||role==="DF"?null:epIn(m,pid)):role==="OS"&&pp&&eposOf(pp)==="DOS"&&!altFV?"DOS":role;
  // bol gollü maçta orta saha ve forvetin gol/asist değeri düşer: 10 gollü maç = ×1; 15 gol ×0,67; 5 gol ×1,2
  const gAll=Math.round(clamp(NOTE.golRef/Math.max(my+op,1),NOTE.golF.min,NOTE.golF.max)*100)/100;const gf=nr==="OS"||nr==="FV"?gAll:1;
  // alternatif pozisyonu forvet olan (kartı forvet değil) oyuncuda gol/asist etkisi yarı
  const gaF=1;
  const lv=lvIn!=null?lvIn:pp&&S.stats?.[pid]?genOf(pid):pp?baseOf(pp):NOTE.ref;const mul=lvMul(lv);
  const parts=[];let sum=0;const add=(l,v,x)=>{if(x&&v>0)v*=mul;v=Math.round(v*100)/100;if(v){parts.push([l,v]);sum+=v}};
  const g=+st.g||0,a=+st.a||0,og=+st.og||0;
  const df=Math.abs(my-op),fk=NOTE.fark.find(x=>df<=x[0]),won=my>op;const tf=won||!df?fk[3]:fk[4];
  add(!df?"Beraberlik":(won?"Galibiyet":"Yenilgi")+` (${df} fark)`,(!df?0:won?fk[1]:fk[2])*(s2On(m)?S2P.res:1));
  const pg=Math.min(+st.pg||0,g),gE=g-pg*(1-NOTE.penGol);const gk=gaK(m);add(g+" gol"+(pg?` (${pg} penaltı)`:""),golEff(gE)*NOTE.gol[nr]*gaF*gf*tf*gk,1);add(a+" asist",a*NOTE.asist[nr]*gaF*gf*tf*gk,1);
  if(!g&&!a)add("Gol/asist yok",(NOTE.bos[nr]||0)*gk);
  const fvG=NOTE.gol.FV*gAll,cl=+st.cl||0,pen=+st.pen||0,pk=+st.k||0;
  if(cl)add(cl>1?cl+" kez çizgiden çıkardı":"Çizgiden Çıkardı",cl*fvG*NOTE.cizgi,1);
  const pm=+st.pm||0,ps=+st.ps||0;
  if(pm)add(pm>1?pm+" penaltı kaçırdı":"Penaltı Kaçırdı",-pm*NOTE.gol[nr]*NOTE.penGol*gaF*gf*tf*gk);
  if(ps)add(ps>1?ps+" penaltı kurtardı":"Penaltı Kurtardı",ps*fvG*NOTE.penKurtar,1);
  if(pen)add(pen>1?pen+" penaltı yaptırdı":"Penaltı Yaptırdı",pen*fvG*NOTE.penalti);
  if(NOTE.perf[pk]){const s2=s2On(m);add(NOTE.perf[pk][1]+" oynadı",nr==="KL"?(s2?NOTE.perfKL2:NOTE.perfKL)[pk]:s2?NOTE.perf2[pk]:NOTE.perf[pk][0])}
  // kalecide rakibin penaltı golleri yarım gol sayılır
  const opPen=nr==="KL"?plOf(m,side==="A"?"B":"A").reduce((q,id)=>{const o=(m.stats||{})[id]||{};return q+Math.min(+o.pg||0,+o.g||0)},0):0;const opE=op-opPen*(1-NOTE.penKL);
  const gyO=gyOrt(),opR=opE-gyO;if(NOTE.savunma[0][1][nr]!=null)for(const[lim,v]of NOTE.savunma){if(opR<=lim){add((op===0?"Gol Yemedi":op+" gol yediler"+(opPen?` (${opPen} penaltı)`:""))+` · ort. ${fN(gyO)}`,v[nr],1);break}}
  add("Kendi Kalesine",og*NOTE.kk);add("Maçın Adamı",motmId===pid?NOTE.motm:0,1);add("Fiyasko",fiyId&&fiyId===pid?NOTE.fiy*(pk===4?NOTE.fiyKotu:1):0);
  const raw=NOTE.base+sum;const pts=clamp(Math.round((raw>NOTE.tavan?NOTE.tavan+(raw-NOTE.tavan)*NOTE.tavanK:raw)*10)/10,NOTE.min,NOTE.max);
  return{pts,raw,parts,lv,mul,gf:Math.round(gf*tf*100)/100,mt:fk[5],pk,role,nr,g,a,res:my>op?"G":my<op?"M":"B",side,op,grp:+m.season>=2?(grpIn(m,pid)||role):undefined};
}
// maçın gol ortalaması (takım başına): tüm bitmiş maçlardan, az maçta 7'ye yaslanır
function gyOrt(){const F=S.matches.filter(m=>mDone(m)&&!isExt(m));let t=0;for(const m of F)t+=(+m.score_a||0)+(+m.score_b||0);
  return Math.round((t+NOTE.gyOrt*NOTE.gyOnc)/(F.length*2+NOTE.gyOnc)*10)/10}
// maç içi denge: maçın not ortalaması 7'ye oturur, değerlendirme notun aralığını belirler, eşik maçın ortalama kart seviyesine göre
/* ===== Akıllı Saha verileri (isteğe bağlı, yönetici girer) =====
   Değerlendirme aynı maçta verisi girilen oyuncuların birbirine göre durumudur; en az 4 oyuncu gerekir. */
const TRK=[["rt","Reyting","",1],["km","Koşu Mesafesi","km",1],["pas","Toplam Pas","",0],["hiz","Maks Hız","km/s",1],["spr","Sprint","",0],["isa","Pas İsabeti","%",0],["tk","Top Kapma","",0],["pa","Pas Arası","",0],["dri","Dripling","",0],["pp","Progresif Pas","",0],["pt","Progresif Taşıma","",0]];
const TRK_W={FV:{pt:.3,dri:.3,spr:.2,hiz:.2},OS:{pas:.2,isa:.2,pp:.25,km:.2,pa:.15},DF:{tk:.35,pa:.3,isa:.2,hiz:.15},KL:{isa:1}};
const TRK_MIN=4,TRK_CAP=1,TRK_K=.6;
/* 2. Sezon not dengesi (kullanıcı kararı, 16 Aralık): not farkında hedef pay ≈ oylama %30, gol-asist %30, sonuç %20, Akıllı Saha %15 (kaleci hariç), kalanı yenilen gol ve olaylar.
   Akıllı Saha oyuncuyu maçtaki kendi grubuyla kıyaslar (grupta en az 3 veri varsa); kalecide yalnız Pas Puanı, küçük etki (22 Aralık: payı değişmesin diye çarpanlar yeni ölçüye göre ayarlandı). Oylama aralığının dışına taşanın yarısı sayılır. */
let S2P={res:1.5,trkK:.98,trkCap:1.45,klK:.3,bantK:.5};// 1. Sezon verisiyle ölçüldü (sahacılar): gol-asist %30, oylama %29, sonuç %19, Akıllı Saha %15, yenilen gol %10, olaylar %8
const s2On=m=>!!m&&(m.season==null||+m.season>=2);
/* 22 Aralık (Mihraç: "Hepsini hazırla"): yüzde tek başına değil Pas Puanı; progresif taşıma nottan çıktı (çoğu maçta 0, şansa kalıyor), progresif pasın payı azaldı; hızda sprint sayısı tek anlık en yüksek hızdan ağır */
const TRK_W2={FV:{dri:.3,ps:.3,spr:.3,hiz:.1},OS:{ps:.45,pp:.1,km:.25,pa:.2},DF:{tk:.35,pa:.3,ps:.2,spr:.1,hiz:.05},KL:{ps:1}};
/* Pas Puanı = isabetli pas − kaçan pasın yarısı (100 pasta %75 → 62,5; 20 pasta %85 → 15,5). Akıllı Saha'nın "toplam pas"ı denemedir. ac: isabetli pas sayısı. Sunucuda private.duel_trk aynı kuralı kullanır. */
const psAc=t=>t&&t.pas!=null&&t.isa!=null&&isFinite(t.pas*t.isa)?Math.round(t.pas*t.isa/100):null;
const psOf=t=>{const a=psAc(t);return a==null?null:a-(t.pas-a)/2};
const trkV=(t,k)=>k==="ps"?psOf(t):k==="ac"?psAc(t):t&&t[k]!=null&&isFinite(+t[k])?+t[k]:null;
/* veride kalede duran: kadroda kaleci başkası yazılmışsa (16 Kasım gibi) takımda kaleci kartı olan ve daha az koşan sayılır */
const trkKale=(m,id)=>{const k=grpIn(m,id)==="KL",c=!!P(id)&&cardGrp(P(id))==="KL";if(k===c)return k;const L=plOf(m,sideOf(m,id)).filter(x=>x!==id&&P(x)&&(k?cardGrp(P(x))==="KL":grpIn(m,x)==="KL"));
  const a=trkV(trkOf(m,id),"km"),b=L.length?trkV(trkOf(m,L[0]),"km"):null;if(a==null||b==null)return k;return a<b};
const trkOf=(m,id)=>{const t=m&&m.track&&m.track[id];return t&&typeof t==="object"&&Object.keys(t).length?t:null};
const trkHas=m=>!!(m&&m.track&&Object.keys(m.track).some(k=>k!=="_yok"));
const trkYok=m=>!!(m&&m.track&&m.track._yok);
const TRK_YOK_RPC=true;// sunucu: admin_track_skip
/* 2. Sezondan notlar ve kartlar Akıllı Saha verisi girilince açıklanır (kullanıcı kararı, 16 Aralık): veri girilmeden açıklanıp sonra değişmesin.
   Yönetici "bu maç veri yok" derse bekleme kalkar. 1. Sezon ve hesabı dondurulmuş maçlar etkilenmez. */
const trkWait=m=>!!m&&m.state==="bitti"&&!isExt(m)&&(m.season==null||+m.season>=2)&&!m.calc&&!trkHas(m)&&!trkYok(m);
const trkKeys=s2=>s2?[...TRK.map(x=>x[0]),"ps"]:TRK.map(x=>x[0]);
const trkSay=(m,k)=>id=>{const t=trkOf(m,id);return trkV(t,k)!=null&&(k!=="isa"||(t.pas??10)>=5)};
const trkOrt=v=>{const mean=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length);return{mean,sd:Math.max(sd,mean*.08,.5)}};
/* aynı mevkinin bu maça kadarki (bu maç dahil) son 16 maçlık verisi: maçta kıyaslanacak en az 3 mevkidaşı olmayan forvet ve kaleci bununla kıyaslanır. Sonraki maçlar eski notu değiştirmez. */
function trkHavuz(m,r){const t0=matchTs(m);const F=fin().filter(q=>q.id!==m.id&&matchTs(q)<t0&&trkHas(q)&&!isExt(q)).slice(-15);const o=[];
  for(const q of[...F,m])for(const id of plAll(q))if(P(id)&&trkOf(q,id)&&grpIn(q,id)===r&&trkKale(q,id)===(r==="KL"))o.push([q,id]);return o}
function trkCtx(m,roleOf){if(!trkHas(m))return null;const pl=plAll(m).filter(id=>trkOf(m,id));if(pl.length<TRK_MIN)return null;const st={},s2=!!roleOf&&s2On(m),K=trkKeys(s2);
  const say=s2?pl.filter(id=>!trkKale(m,id)):pl;// 2. Sezon: genel ortalamaya kaleciler girmez
  for(const k of K){const v=say.filter(trkSay(m,k)).map(id=>trkV(trkOf(m,id),k));if(v.length<TRK_MIN)continue;st[k]=trkOrt(v)}
  // 2. Sezon: grup içi kıyas (o maç aynı yerdeki oyuncularla), grupta en az 3 veri yoksa mevkinin havuzuyla
  const sr={};if(s2){const by={};for(const id of pl){const r=roleOf(id);if(r)(by[r]=by[r]||[]).push(id)}
    for(const[r,L]of Object.entries(by)){sr[r]={};let H=null;for(const k of K){let v=L.filter(trkSay(m,k)).map(id=>trkV(trkOf(m,id),k));
      if(v.length<3||r==="KL"){H=H||trkHavuz(m,r);const h=H.filter(([q,id])=>trkSay(q,k)(id)).map(([q,id])=>trkV(trkOf(q,id),k));if(h.length>=6)v=h}
      if(v.length<(r==="KL"?2:3))continue;sr[r][k]=trkOrt(v)}}}// kaleci yalnız kalecilerle kıyaslanır
  return{ids:pl,st,sr,s2}}
// maç ortalamasına göre sapma (−2…+2)
function trkDev(m,id,ctx,role){const t=trkOf(m,id);if(!t||!ctx)return null;const d={};for(const k of trkKeys(ctx.s2)){const s=(role&&ctx.sr&&ctx.sr[role]&&ctx.sr[role][k])||(role==="KL"&&ctx.sr?null:ctx.st[k]);const v=trkV(t,k);if(!s||v==null)continue;if(k==="isa"&&(t.pas??10)<5)continue;d[k]=clamp((v-s.mean)/s.sd,-2,2)}return Object.keys(d).length?d:null}
function trkBonus(role,dev,s2){const w=(s2?TRK_W2:TRK_W)[role]||TRK_W.OS;let s=0,tw=0;for(const[k,x]of Object.entries(w))if(dev[k]!=null){s+=x*dev[k];tw+=x}if(!tw)return 0;const K=s2?S2P.trkK*(role==="KL"?S2P.klK:1):TRK_K,C=s2?S2P.trkCap*(role==="KL"?S2P.klK:1):TRK_CAP;return Math.round(clamp(s/tw*K,-C,C)*100)/100}
function matchNotes(m,motm,gol,fiy,lvF){const pl=plAll(m);const R={};for(const id of pl){const r=matchPoints(m,id,motm,gol,fiy,lvF?lvF(id):undefined);if(r)R[id]=r}
  const ids=Object.keys(R);if(!ids.length)return R;
  {const s2=s2On(m);const tc=trkCtx(m,s2?(id=>R[id]&&R[id].role):null);if(tc)for(const id of ids){const dv=trkDev(m,id,tc,s2?R[id].role:null);if(!dv)continue;R[id].trk=dv;const b=trkBonus(R[id].role,dv,s2);if(b){R[id].raw+=b;R[id].tb=b;R[id].parts.push(["Saha Performansı",b])}}}
  const tf=(x,id)=>{let v=x>NOTE.tavan?NOTE.tavan+(x-NOTE.tavan)*NOTE.tavanK:x;const[lo,hi]=NOTE.bant[R[id].pk]||NOTE.bant[0];{const bk=s2On(m)?S2P.bantK:NOTE.bantK;v=v>hi?hi+(v-hi)*bk:v<lo?lo-(lo-v)*bk:v}return clamp(v,NOTE.min,NOTE.max)};
  // ortadaki oyuncu 7 alır (birkaç golcünün çok yüksek notu herkesi aşağı çekmesin)
  const med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2};
  let sh=0;for(let i=0;i<6;i++){const md=med(ids.map(id=>tf(R[id].raw+sh,id)));sh+=NOTE.orta-md;if(Math.abs(NOTE.orta-md)<.005)break}
  // reyting: maçın not ortalamasına ve ortalama kart seviyesine göre; maçtaki toplam değişim sıfıra yakın
  const lvA=ids.reduce((q,id)=>q+R[id].lv,0)/ids.length;const fin1=id=>Math.round(tf(R[id].raw+sh,id)*10)/10;const mA=ids.reduce((q,id)=>q+fin1(id),0)/ids.length;
  for(const id of ids){const r=R[id];r.pts=fin1(id);r.sh=Math.round(sh*100)/100;r.esik=Math.round((mA+(r.lv-lvA)*NOTE.esikAdim)*1000)/1000;
    const b=clamp(r.raw+sh>NOTE.tavan?NOTE.tavan+(r.raw+sh-NOTE.tavan)*NOTE.tavanK:r.raw+sh,NOTE.min,NOTE.max);if(Math.abs(b-r.pts)>.05)r.parts.push([(r.pts<b?"Tavan":"Taban")+": "+(NOTE.perf[r.pk]?NOTE.perf[r.pk][1]:"Orta"),Math.round((r.pts-b)*100)/100]);
    if(Math.abs(r.sh)>=.05)r.parts.push(["Maç Dengesi",r.sh])}
  // yöneticinin elle verdiği not hesaplananın yerine geçer
  {const EL=m.notes||{};for(const id of ids){const e=EL[id]&&EL[id].el;if(e==null||e===""||!isFinite(+e))continue;const r=R[id];const v=Math.round(clamp(+e,NOTE.min,NOTE.max)*10)/10;
    r.auto=r.pts;r.el=v;if(Math.abs(v-r.pts)>=.05)r.parts.push(["Yönetici Notu",Math.round((v-r.pts)*100)/100]);r.pts=v}}
  return R}
const fA=d=>(Math.round(Math.abs(d)*10)/10).toFixed(1).replace(".",",");// değişim her zaman ondalıklı (▲1,0), tam sayı görünmesin
function baseOf(p){const set=attrSet(p.pos);const a=p.attrs||{};let ep=rateEp(p);const w=W[ep];
  let s=0,t=0;for(const[k]of set){const x=w[k]??0;s+=x*mainX(a,k,p.pos);t+=x}return flo(t?s/t:set.reduce((q,[k])=>q+mainX(a,k,p.pos),0)/set.length)}

/* ===== Özellik motoru: maçta yapılan iş alt özellikleri değiştirir, GEN özelliklerden hesaplanır ===== */
const ENG={step:2,cap:8,decay:.05,maxGen:.3,motmGen:.5,ev:.35,evShare:.5,roleW:.5,maxStep:2,evMin:.1};
const subKeys=pos=>attrSet(pos).flatMap(([k,,,subs])=>subs.map(([sk])=>k+"_"+sk));
const MENTAL={FV:"sut_poz",OS:"pas_viz",DF:"def_bil",KL:"poz_yer"};
// kaleci ve defans için halı saha baremleri (takımın yediği gol)
const concBand=op=>{const d=op-gyOrt();return d<=-3?"iyi+":d<=-1?"iyi":d<=1?"orta":d<=3?"kötü":"kötü+"};
function genF(p,cur){const set=attrSet(p.pos);let ep=rateEp(p);const w=W[ep];
  const mv=k=>{const d=set.find(x=>x[0]===k);return d[3].reduce((q,[sk])=>q+cur[k+"_"+sk],0)/d[3].length};
  let s2=0,t=0;for(const[k]of set){const x=w[k]??0;s2+=x*mv(k);t+=x}return t?s2/t:set.reduce((q,[k])=>q+mv(k),0)/set.length}
function matchChanges(p,r,m,st,ctx){const ch=[];const add=(k,v,why)=>{if(v)ch.push([k,v,why])};const g=r.g,a=r.a,og=+st.og||0,role=r.role,op=r.op;
  // alternatif pozisyonu forvet olan (kartı forvet değil) oyuncuda gol/asist etkisi yarıya iner
  const gaF=posOf(p)!=="FV"&&altOf(p)&&EPOS[altOf(p)][0]==="FV"?NOTE.altFV:1;const ga=(k,v,why)=>add(k,v*gaF,why);
  if(g){ga("sut_bit",ENG.step*Math.min(g,3),g+" gol");ga("sut_poz",ENG.step*Math.min(g,2)/2,"gol attı");if(g>=3)ga("sut_guc",ENG.step,"hat-trick")}
  else if(role==="FV"){add("sut_bit",-ENG.step,"gol yok");if(ctx.fvDry>=3)add("sut_poz",-ENG.step,ctx.fvDry+" maçtır gol yok")}
  if(a){ga("pas_kis",ENG.step*Math.min(a,3)*.6,a+" asist");ga("pas_viz",ENG.step*Math.min(a,3)*.4,a+" asist");if(a>=2)ga("pas_uzn",ENG.step/2,"2+ asist");if(role==="KL")ga("ayk_pas",ENG.step,"asist")}
  if(g&&a)ga("dri_kon",ENG.step,"gol + asist");
  if(+st.cl)add(role==="KL"?"ref_yak":"def_bil",ENG.step*(+st.cl),"çizgiden çıkardı");
  if(+st.pen)add(role==="KL"?"poz_bir":"def_mud",-ENG.step*(+st.pen),"penaltı yaptırdı");
  if(+st.pm)add(role==="KL"?"ayk_pas":"sut_bit",-ENG.step*(+st.pm),"penaltı kaçırdı");
  if(+st.ps)add(role==="KL"?"dal_kos":"def_bil",ENG.step*(+st.ps),"penaltı kurtardı");
  // defans kartında şut/pas ağırlığı düşük: gol katkısı savunmacının ana özelliklerine yazılır
  const gk=g+a;if((posOf(p)==="DF"||eposOf(p)==="DOS")&&gk){const w=gk+" gol katkısı";ga("pas_viz",ENG.step,w);if(g)ga("sut_guc",ENG.step,w);ga(/^S[ĞL]B$/.test(eposOf(p))?"hiz_spr":"fiz_agr",ENG.step*Math.min(gk,2),w)}
  if(role==="OS"&&!g&&!a&&ctx.osDry>=2)add("pas_viz",-ENG.step,ctx.osDry+" maçtır katkı yok");
  const b=concBand(op);
  if(role==="DF"){const dv=b==="iyi+"?1:b==="iyi"?.5:b==="kötü"?-.5:b==="kötü+"?-1:0;if(dv)for(const k of["def_bil","def_kes","def_mud"])add(k,ENG.step*dv*.7,op+" gol yedi")}
  if(role==="KL"){if(b==="iyi+"){add("ref_ref",ENG.step,op+" gol yedi");add("poz_yer",ENG.step,op+" gol yedi")}else if(b==="iyi")add("ref_ref",ENG.step,op+" gol yedi");
    else if(b==="kötü")add("poz_yer",-ENG.step,op+" gol yedi");else if(b==="kötü+"){add("ref_ref",-ENG.step,op+" gol yedi");add("dal_uza",-ENG.step,op+" gol yedi")}}
  if(og)add(role==="KL"?"poz_yer":"def_bil",-ENG.step*og,"kendi kalesine");
  const my=r.side==="A"?+m.score_a||0:+m.score_b||0;
  {const mk=role==="DF"?["def_bil","def_kes","def_mud"]:[MENTAL[role]],mv=ENG.step/2/mk.length;
    if(r.res==="G")for(const k of mk)add(k,mv,"galibiyet");else if(r.res==="M"&&op-my>=5)for(const k of mk)add(k,-mv,(op-my)+" farklı yenilgi")}
  // Maçın Adamı: pozisyondan bağımsız GEN'e sabit +motmGen, kartın en ağırlıklı ana özelliğine yazılır
  if(ctx.motm){const set=attrSet(p.pos);let ep=rateEp(p);const w=W[ep];
    const top=set.reduce((b,x)=>(w[x[0]]??0)>(w[b[0]]??0)?x:b,set[0]);const t=set.reduce((q,[k])=>q+(w[k]??0),0)||1;
    for(const[sk]of top[3])add(top[0]+"_"+sk,ENG.motmGen*t/(w[top[0]]||1),"Maçın Adamı")}
  if(ctx.att>0&&ctx.att%4===0)add(p.pos==="Kaleci"?"hiz_cab":"fiz_day",ENG.step,ctx.att+" maç üst üste geldi");
  // saha verileri: maç ortalamasının belirgin üstü +1, altı −1 (gol +2)
  // 2. Sezon: kaleci sahada ya da saha oyuncusu kalede oynadıysa saha verisi yalnız nota girer, kart özelliklerine yazılmaz (kullanıcı kararı, 16 Aralık)
  const xov=s2On(m)&&(cardGrp(p)==="KL")!==(role==="KL");
  if(r.trk&&!xov){const d=r.trk,h=ENG.step/2;const W2=s2On(m)?TRK_W2[role]||{}:null;const T=(x,k,why,mk)=>{if(x==null)return;if(x>=.8)add(k,h,why);else if(x<=-.8&&(!W2||(mk||[]).some(q=>q in W2)))add(k,-h,why)};// 2. Sezon: düşüş yalnız mevkinin önemli ölçülerinde
    if(role==="KL")T(W2?d.ps:d.isa,"ayk_pas",W2?"pas":"pas isabeti",["isa","ps"]);
    else{T(d.km,"fiz_day","koşu mesafesi",["km"]);T(d.hiz,"hiz_spr","maks hız",["hiz"]);T(d.spr,"hiz_acc","sprint",["spr"]);
      const pk=W2?d.ps:d.pas!=null&&d.isa!=null?(d.pas+d.isa)/2:(d.pas??d.isa);T(pk,"pas_kis","pas",["pas","isa","ps"]);
      T(d.pp,"pas_viz","progresif pas",["pp"]);if(!W2)T(d.pt,"dri_sur","progresif taşıma",["pt"]);T(d.dri,"dri_cev","dripling",["dri"]);T(d.tk,"def_mud","top kapma",["tk"]);T(d.pa,"def_kes","pas arası",["pa"])}}
  return ch}
// maç notunu karta çevir: GEN değişimi = (not − 6,5) × 0,4; değişim maçta yapılan işin özelliklerine dağıtılır
// maç notu karta çevrilir: GEN değişimi = (not − eşik) × kat. Önce maçta yapılan iş (gol → şut, asist → pas, yenen gol → savunma)
// kendi alt özelliğine doğrudan yazılır; GEN değişiminin kalanı oynadığı mevkinin ve kartının ağırlıklarına göre bütün alt özelliklere yayılır.
const ROLE_EP={KL:"KL",DF:"STP",OS:"MO",FV:"SNT"};
function noteSpread(p,cur,ch,D,role){
  // Maçta yapılan iş kendi özelliğine kendi yönünde yazılır: gol atan düşük notta da bitiriciliğini korur, çok koşanın dayanıklılığı artar.
  // GEN değişiminin toplamı yine nota bağlıdır; iş payından kalan bütün özelliklere yayılır. Tek maçta bir alt özellik en çok ±maxStep oynar.
  const imp=M=>{const c={...cur};for(const k in M)c[k]+=M[k];return genF(p,c)-genF(p,cur)};
  const Ep={},En={},why={};for(const[k,v,w]of ch){if(!(k in cur)||!v)continue;const T=v>0?Ep:En;T[k]=(T[k]||0)+Math.abs(v);why[k]=why[k]||w}
  const hp=Object.keys(Ep).length>0,hn=Object.keys(En).length>0;if(Math.abs(D)<.005&&!hp&&!hn)return [];const sg=Math.sign(D);
  const set=attrSet(p.pos);let ep=rateEp(p);const wc=W[ep]||{};const wr=p.pos==="Kaleci"?wc:(W[ROLE_EP[role]]||wc);
  const U={};for(const[k,,,subs]of set){const w=(1-ENG.roleW)*(wc[k]??0)+ENG.roleW*(wr[k]??0);if(w<=0)continue;for(const[sk]of subs)if((k+"_"+sk) in cur)U[k+"_"+sk]=w/subs.length}
  const out={},tag={};const put=(M,share,w,cap=ENG.maxStep)=>{const iu=imp(M);if(Math.abs(iu)<1e-6)return 0;let f=share/iu;let mx=0;for(const k in M)mx=Math.max(mx,Math.abs(M[k]*f));if(mx>cap)f*=cap/mx;
    for(const k in M){out[k]=(out[k]||0)+M[k]*f;tag[k]=tag[k]||(typeof w==="string"?w:w[k])}return iu*f};
  const big=Math.max(Math.abs(D)*ENG.evShare,ENG.evMin);let used=0;
  // notun tersine yönde iş (kötü maçta gol, iyi maçta düşük ölçü) bir maçta en çok ±1 yazılır (16 Aralık): az ağırlıklı özellik ±2 oynamasın
  if(hp)used+=put(Ep,sg>0?big:ENG.evMin,why,sg>0?ENG.maxStep:ENG.maxStep/2);if(hn)used+=put(En,-(sg<0?big:ENG.evMin),why,sg<0?ENG.maxStep:ENG.maxStep/2);
  if(Math.abs(D-used)>1e-4)put(U,D-used,"maç notu");
  return Object.keys(out).map(k=>[k,clamp(out[k],-ENG.maxStep,ENG.maxStep),tag[k]]).filter(x=>Math.abs(x[1])>1e-6)}
// Maç sonu puanları dondurulur: yönetici cihazı bitmiş maçların sonucunu sırayla maç kaydına yazar.
// Sonraki hesaplar donmuş maçı yeniden hesaplamaz; kurallar değişse de geçmiş aynı kalır. Maç düzeltilirse sunucu o maçı ve sonrakileri çözer.
const ENG_V="2026-12-08";
const dlPack=DL=>{const o={};for(const k in DL){const v=Math.round(DL[k]*1000)/1000;if(v)o[k]=v}return o};
function calcOf(m,id,KS){const e=m.calc&&m.calc.p&&m.calc.p[id];if(!e||!e.dl||typeof e.dl!=="object")return null;
  for(const k in e.dl)if(!KS.includes(k))return null;return e}// mevki kaleciyle saha oyuncusu arasında değiştiyse yeniden hesapla
async function calcSync(){if(!S.admin||S._cs||S.fol)return;S._cs=true;let n=0;
  try{const F=fin();let i=0;while(i<F.length&&F[i].calc)i++;
    for(;i<F.length&&n<30;i++){const m=F[i];const inf=S.mInfo&&S.mInfo[m.id];if(!inf||!inf.pts)break;const p={};
      for(const[id,r]of Object.entries(inf.pts)){const st=S.stats[id];const h=st&&st.hist.find(x=>x.m.id===m.id&&x.kind==="oynadi");
        p[id]={pts:Math.round(r.pts*100)/100,esik:Math.round((r.esik??0)*1000)/1000,dl:h&&h.dl?h.dl:{},ch:h?h.ch:[]}}
      const calc={v:ENG_V,at:new Date().toISOString(),p};let ok=false;
      try{const r=await rpc("admin_set_calc",{p_pin:S.pin||"",p_id:m.id,p_calc:calc});ok=!!(r&&r.ok)}catch(_){}
      if(!ok)break;m.calc=calc;n++}}
  finally{S._cs=false}return n}
// Haftanın Takımı: en yüksek notlu kaleci + en yüksek notlu 6 oyuncu (misafirler hariç), nota göre sıralı
function totwOf(pl,pts){const ok=pl.filter(id=>pts[id]&&P(id)&&!P(id).guest).sort((a,b)=>pts[b].pts-pts[a].pts);
  // mevkiye göre 7: 1 kaleci + 2-2-2 / 2-3-1 / 3-2-1 dizilişlerinden not toplamı en yüksek olanı; bir mevkide oyuncu yetmezse boşluğu en iyi kalan oyuncu doldurur
  const gk=ok.find(id=>rGrp(pts[id])==="KL");const rest=ok.filter(id=>id!==gk);let best=null;
  for(const [k,n] of [["2-3-1",[2,3,1]],["3-2-1",[3,2,1]],["2-2-2",[2,2,2]]]){const used=new Set(),slot={};let sum=0,fill=0;
    ["DF","OS","FV"].forEach((r,i)=>{rest.filter(id=>rGrp(pts[id])===r).slice(0,n[i]).forEach(id=>{used.add(id);slot[id]=r;sum+=pts[id].pts})});
    ["DF","OS","FV"].forEach((r,i)=>{let c=Object.values(slot).filter(x=>x===r).length;while(c<n[i]){const id=rest.find(x=>!used.has(x));if(!id)break;used.add(id);slot[id]=r;sum+=pts[id].pts;fill++;c++}});
    if(!best||sum>best.sum+1e-9||(Math.abs(sum-best.sum)<1e-9&&fill<best.fill))best={k,slot,sum,fill}}
  const slot=best?best.slot:{};let kp=gk;if(!kp)kp=rest.find(id=>!(id in slot));
  const O={DF:1,OS:2,FV:3};const T=(kp?[kp]:[]).concat(Object.keys(slot).sort((a,b)=>O[slot[a]]-O[slot[b]]||pts[b].pts-pts[a].pts));
  if(kp)slot[kp]="KL";T.form=best?best.k:"2-3-1";T.slot=slot;return T}
// 22 Aralık: puan ve reyting hesabı ekran her çizildiğinde baştan yapılıyordu; oyuncu, maç, ayar ya da gün değişmediyse son hesap geçerli
let _hsz={k:"",s:null,n:0};// n: aynı veriyle yapılan hesap sayısı (hesap bir önceki reytingleri okuduğu için ilk iki çizimde yine çalışır)
const hesapIz=()=>{try{return JSON.stringify([S.all,S.matches,S.settings,S2P,GA_K,SZ_ON,new Date().toDateString()])}catch(_){return""}};
function computeGerek(){const k0=hesapIz(),ayni=!!k0&&_hsz.k===k0&&_hsz.s===S.stats;if(ayni&&_hsz.n>1)return;compute();_hsz={k:hesapIz(),s:S.stats,n:ayni?_hsz.n+1:1}}
function compute(){computeCore(null);const lv={};
  for(const[pid,st]of Object.entries(S.stats)){let prev=st.baseX??st.base;for(const h of st.hist){(lv[h.m.id]??={})[pid]=prev;prev=h.gx??h.ovr}}
  computeCore(lv)}
function computeCore(LV){
  const F=fin();const lastF=F.length?F[F.length-1]:null;const mInfo={};const out={};const lvOf=(mid,id)=>LV?.[mid]?.[id]??(P(id)?baseOf(P(id)):NOTE.ref);
  for(const m of F){const motm=m.motm||null,fiy=m.fiy_id||topVote(m,"fiyasko"),gol=m.gol_id||topVote(m,"gol");
    const pl=plAll(m);const pts=matchNotes(m,motm,gol,fiy,id=>lvOf(m.id,id));
    if(m.calc&&m.calc.p)for(const id in pts){const e=m.calc.p[id];if(e&&isFinite(e.pts)){if(pts[id].el==null)pts[id].pts=e.pts;if(isFinite(e.esik))pts[id].esik=e.esik;pts[id].fz=true}}
    const totw=totwOf(pl,pts);const avS=sd=>{const L=plOf(m,sd);return L.length?L.reduce((q,id)=>q+lvOf(m.id,id),0)/L.length:0};
    let hz=0;if(m.track&&typeof m.track==="object")for(const id in m.track){const t=m.track[id];if(t&&typeof t==="object")hz=Math.max(hz,+t.hiz||0)}
    mInfo[m.id]={motm,fiy,gol,pts,totw,str:{A:avS("A"),B:avS("B")},hz}}
  for(const p of S.all){
    const base=baseOf(p);const joined=p.created_at?new Date(new Date(p.created_at).toDateString()).getTime():0;
    const KS=subKeys(p.pos);const pa=p.attrs||{};const B0={},DL={};for(const k of KS){const[mk,sk]=k.split("_");B0[k]=subVal(pa,mk,sk);DL[k]=0}
    const curOf=()=>{const c={};for(const k of KS)c[k]=clamp(B0[k]+DL[k],30,99);return c};let gen=genF(p,curOf());let ovr=flo(gen);
    let att=0,fvDry=0,osDry=0;
    const hist=[],series=[base];let games=0,goals=0,ast=0,W=0,D=0,L=0,motm=0,fiy=0,golu=0,totw=0,hat=0,hat5=0,kb=0,gk=0,tmz=0,bg=0,os3=0,met=0,fvR=0,fvM=0,fir=0,ct=0,gR=0,gM=0,kap=0,dev=0,hz1=0,ogn=0,mk=0,mt=0,mh=0,elig=0,streak=0,best=0,late=0,cs=0,ptsSum=0,bestM=null;
    function rzB(){const rzt=[];const RZ=(on,i,e,t,d,off,shame)=>{if(shame&&!on)return;rzt.push(Object.assign({i,e,t,d:on?d:off,on:!!on},shame?{shame:true}:{}))};
    RZ(hat,"3","🎩","Hat-trick",hat+" kez tek maçta 3+ gol","Tek maçta 3 gol at");
    RZ(hat5,"5","🌟","Süper Hat-trick",hat5+" kez tek maçta 5+ gol","Tek maçta 5 gol at");
    RZ(motm,"★","⭐","Maçın Adamı",motm+" kez seçildi","Maçın adamı seçil");
    RZ(totw,"XI","🏅","Haftanın Takımı",totw+" kez seçildi","Haftanın takımına gir");
    RZ(goals>=10,"10","⚽","Golcü",goals+" gol attı",goals+" / 10 gol");
    RZ(ast>=10,"A","👟","Pasör",ast+" asist yaptı",ast+" / 10 asist");
    RZ(cs>=3,"0","🧱","Duvar",cs+" maçta en fazla 5 gol yedi",cs+" / 3 maçta en çok 5 gol ye");
    {RZ(mk>=5,"KM","🏃","Maratoncu","Bir maçta "+fN1(mk)+" km koştu","Bir maçta 5 km koş");RZ(mh>=28,"HZ","🚀","Roket","Maks hız "+fN1(mh)+" km/s","28 km/s hıza çık");RZ(mt>=10,"TK","🧲","Mıknatıs","Bir maçta "+mt+" top kapma","Bir maçta 10 top kap")}
    RZ(golu,"G","🥅","Haftanın Golü",golu+" kez","Haftanın golünü at");
    // mevkiye özel
    RZ(kb,"KB","🧤","Kale Bekçisi",kb+" maçta kaleyi 3 golle kapattı","Kaleci oynadığın maçta en fazla 3 gol ye");
    RZ(gk,"GK","🦸","Gol Atan Kaleci",gk+" kez kaleden gol ya da asist","Kaleci oynarken gol ya da asist yap");
    RZ(tmz,"TM","🧹","Temizlikçi",tmz+" maçta 15+ pas arası","Savunmada oynarken bir maçta 15 pas arası yap");
    RZ(bg,"BG","🎯","Bek Golü",bg+" kez savunmadan gol","Savunmada oynarken gol at");
    RZ(os3,"OŞ","🎼","Orkestra Şefi",os3+" kez oyun kurucu oynarken 3+ asist","Oyun kurucu oynarken bir maçta 3 asist yap");
    RZ(met,"MT","⏱️","Metronom",met+" maçta 20+ pas, %90+ isabet","Bir maçta 20 pas at, %90 isabet tut");
    RZ(fvM>=3,"BT","🏹","Bitirici",fvM+" hücum maçı üst üste gol",Math.min(fvM,3)+" / 3 hücum maçında üst üste gol at");
    RZ(fir,"FR","🦊","Fırsatçı",fir+" kez takımın gollerinin yarısından fazlası","Hücumda oynarken takımının gollerinin yarısından fazlasını at");
    // genel
    RZ(ct,"ÇT","🔫","Çift Tabanca",ct+" kez aynı maçta 2+ gol, 2+ asist","Aynı maçta 2 gol, 2 asist yap");
    RZ(gM>=3,"SG","📈","Seri Golcü",gM+" maç üst üste gol",Math.min(gM,3)+" / 3 maç üst üste gol at");
    RZ(kap,"C","🎖️","Kaptan",kap+" kez kaptanken kazandı","Kaptan olduğun maçı kazan");
    RZ(dev,"DA","🪨","Dev Avcısı",dev+" kez zayıf görünen takımla kazandı","Kâğıt üstünde zayıf takımla kazan");
    {let up=0;const by={};for(const h of hist){const y=yrOf(h.m);(by[y]=by[y]||[]).push(h)}for(const y in by){const L=by[y];up=Math.max(up,L[L.length-1].gx-(L[0].gx-L[0].d))}
      RZ(up>=3,"YK","🌱","Yükselen","Bir sezonda reyting +"+fN1(up),"Bir sezonda reytingini 3 artır")}
    RZ(hz1,"EH","⚡","Maçın En Hızlısı",hz1+" maçta en yüksek hız","Bir maçta takımın en hızlısı ol");
    RZ(ogn,"TK2","🙃","Ters Köşe",ogn+" kez kendi kalesine","",true);
    RZ(fiy>=2,"?!","🙈","Fiyasko Ustası",fiy+" kez seçildi","",true);
    return rzt}
    let rzPre=null;
    for(const m of F){
      if(matchTs(m)<joined)continue;const inf=mInfo[m.id];const r=inf.pts[p.id];if(!r&&(p.yedek||sideOf(m,p.id)))continue;if(m===lastF&&r)rzPre=rzB().filter(b=>b.on&&!b.shame).map(b=>b.t);elig++;let ch,line;
      if(r){games++;streak++;best=Math.max(best,streak);goals+=r.g;ast+=r.a;if(r.g>=3)hat++;if(r.g>=5)hat5++;
        if(r.res==="G")W++;else if(r.res==="B")D++;else L++;
        if(inf.motm===p.id)motm++;if(inf.fiy===p.id)fiy++;if(inf.gol===p.id)golu++;if(inf.totw.includes(p.id))totw++;
        if(r.op<=5&&(rGrp(r)==="KL"||rGrp(r)==="DF"))cs++;
        {const t=trkOf(m,p.id)||{},my=r.side==="A"?+m.score_a:+m.score_b,sd=r.side,os=sd==="A"?"B":"A";mk=Math.max(mk,+t.km||0);mt=Math.max(mt,+t.tk||0);mh=Math.max(mh,+t.hiz||0);
          if(rGrp(r)==="KL"){if(r.op<=3)kb++;if(r.g+r.a>0)gk++}
          if(rGrp(r)==="DF"){if((+t.pa||0)>=15)tmz++;if(r.g>0)bg++}
          if(rGrp(r)==="OS"&&r.a>=3)os3++;
          if((+t.pas||0)>=20&&(+t.isa||0)>=90)met++;
          if(rGrp(r)==="FV"){if(r.g>0){fvR++;fvM=Math.max(fvM,fvR)}else fvR=0;if(r.g>0&&r.g*2>my)fir++}
          if(r.g>=2&&r.a>=2)ct++;
          if(r.g>0){gR++;gM=Math.max(gM,gR)}else gR=0;
          if(r.res==="G"&&(m["cap_"+sd.toLowerCase()]===p.id))kap++;
          if(r.res==="G"&&inf.str&&inf.str[sd]&&inf.str[os]&&inf.str[os]-inf.str[sd]>=1)dev++;
          if(inf.hz>0&&(+t.hiz||0)>=inf.hz)hz1++;
          if(((m.stats||{})[p.id]||{}).og>0)ogn++}ptsSum+=r.pts;if(!bestM||r.pts>bestM.pts)bestM={pts:r.pts,date:m.date};
        att++;fvDry=r.role==="FV"&&!r.g?fvDry+1:0;osDry=!r.g&&!r.a?osDry+1:0;
        ch=matchChanges(p,r,m,(m.stats||{})[p.id]||{},{fvDry,osDry,att,motm:inf.motm===p.id});line={kind:"oynadi",r};
      }else{streak=0;att=0;ch=[];line={kind:"gelmedi"}} // maça gelmeyenin kartı değişmez
      if(r)for(const k of KS)DL[k]*=(1-ENG.decay);
      const fz=r&&calcOf(m,p.id,KS);
      if(fz){const before=gen;for(const k of KS)DL[k]=fz.dl[k]||0;gen=clamp(genF(p,curOf()),40,99);ovr=flo(gen);
        hist.push({m,d:Math.round((gen-before)*10)/10,od:ovr-flo(before),ovr,gx:gen,ch:fz.ch||[],dl:fz.dl,fz:true,...line});series.push(ovr);continue}
      ch=ch.filter(x=>x[0] in DL);const before=gen;const g0=genF(p,curOf());const nD=r?clamp((r.pts-(r.esik??lvEsik(r.lv??NOTE.ref)))*NOTE.kat,-NOTE.katMax,NOTE.katMax):0;if(r)ch=noteSpread(p,curOf(),ch,nD,r.role);const DL0={...DL};
      const req={};for(const[k,v]of ch){req[k]=(req[k]||0)+v;DL[k]=clamp(DL[k]+v,-ENG.cap,ENG.cap)}
      let ng=genF(p,curOf());
      if(r){const rest=before+clamp(g0-before+nD,-NOTE.katMax,NOTE.katMax)-ng;// maç başı toplam değişim (eski maç etkisinin azalması dahil) en çok ±katMax
        if(Math.abs(rest)>.01){for(const k of KS)DL[k]=clamp(DL[k]+rest,-ENG.cap,ENG.cap);ng=genF(p,curOf())}}
      else{const lim=ENG.maxGen;if(Math.abs(ng-before)>lim){const f=lim/Math.abs(ng-before);for(const k of KS)DL[k]=DL0[k]+(DL[k]-DL0[k])*f;ng=genF(p,curOf())}}
      ch=Object.keys(req).map(k=>{const v=Math.round((DL[k]-DL0[k])*10)/10;return v?[k,v]:Math.abs(req[k])>=.05?[k,0,req[k]>0?"tavan":"taban"]:null}).filter(Boolean);
      gen=clamp(ng,40,99);ovr=flo(gen);
      hist.push({m,d:Math.round((gen-before)*10)/10,od:ovr-flo(before),ovr,gx:gen,ch,dl:r?dlPack(DL):null,...line});series.push(ovr);
    }
    const last=hist[hist.length-1];const cur=curOf();const attrs={},attrD={};
    for(const[k,,,subs]of attrSet(p.pos)){const v=subs.reduce((q,[sk])=>q+cur[k+"_"+sk],0)/subs.length,b=subs.reduce((q,[sk])=>q+B0[k+"_"+sk],0)/subs.length;attrs[k]=flo(v);attrD[k]=flo(v)-flo(b)}
    const rzt=rzB();const rztNew=rzPre?rzt.filter(b=>b.on&&!b.shame&&!rzPre.includes(b.t)).map(b=>({e:b.e,t:b.t,d:b.d})):[];
    const badges=rzt.filter(b=>b.on).map(b=>Object.assign({i:b.i,t:b.t,d:b.d},b.shame?{shame:true}:{}));
    const hp=hist.filter(h=>h.r);const run=f=>{let n=0;for(let i=hp.length-1;i>=0&&f(hp[i].r);i--)n++;return n};
    const sW=run(r=>r.res==="G"),sU=run(r=>r.res!=="M"),sL=run(r=>r.res==="M"),sNW=run(r=>r.res!=="G"),sG=run(r=>r.g>0),sNG=run(r=>r.g===0);const grp=cardGrp(p);
    const stkO=sW>=3?{hot:1,t:sW+" maçtır kazanıyor"}:sU>=4?{hot:1,t:sU+" maçtır yenilmiyor"}:sG>=2&&grp!=="KL"?{hot:1,t:sG+" maçtır gol atıyor"}
      :sL>=3?{t:sL+" maçtır kaybediyor"}:sNG>=3&&grp==="FV"?{t:sNG+" maçtır gol atamıyor"}:sNW>=5?{t:sNW+" maçtır kazanamıyor"}:null;
    const f3=hp.slice(-3);const form=f3.length?f3.reduce((q,h)=>q+h.r.pts,0)/f3.length:null;
    out[p.id]={streak:stkO,form,base,ovr,genX:gen,baseX:genF(p,B0),hist,series,games,goals,ast,W,D,L,motm,fiy,golu,totw,elig,best,late,ptsSum,bestM,avgPts:games?ptsSum/games:null,att:elig?games/elig:null,lastO:last?last.od:0,lastD:last?last.d:0,attrs,attrD,cur,B0,badges,rzt,rztNew};
  }
  S.stats=out;S.mInfo=mInfo;
  const tog={},vs={};const key=(a,b)=>a<b?a+"|"+b:b+"|"+a;const real=id=>{const q=P(id);return q&&!q.guest};
  for(const m of F){const sa=+m.score_a||0,sb=+m.score_b||0;const st=m.stats||{};const ca=id=>((+st[id]?.g||0)+(+st[id]?.a||0))>0;
    for(const[k,T]of[["A",plOf(m,"A")],["B",plOf(m,"B")]]){const res=k==="A"?(sa>sb?"W":sa<sb?"L":"D"):(sb>sa?"W":sb<sa?"L":"D");const ids=T.filter(real);
      for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const o=tog[key(ids[i],ids[j])]||(tog[key(ids[i],ids[j])]={n:0,W:0,D:0,L:0,ga:0});o.n++;o[res]++;if(ca(ids[i])&&ca(ids[j]))o.ga++}}
    const A=plOf(m,"A").filter(real),B=plOf(m,"B").filter(real);
    for(const a of A)for(const b of B){const k2=key(a,b);const o=vs[k2]||(vs[k2]={n:0,d:0,w:{}});o.n++;if(sa===sb)o.d++;else{const w=sa>sb?a:b;o.w[w]=(o.w[w]||0)+1}}}
  const duo={};for(const m of F)for(const x of(m.links||[]))if(x&&x.a&&x.g&&real(x.a)&&real(x.g)){const k3=x.a+">"+x.g;duo[k3]=(duo[k3]||0)+1}
  S.tog=tog;S.vs=vs;S.duo=duo;
}
const ovrOf=id=>S.stats[id]?.ovr??(P(id)?baseOf(P(id)):60);
const pairKey=(a,b)=>a<b?a+"|"+b:b+"|"+a;
const togOf=(a,b)=>(S.tog||{})[pairKey(a,b)]||{n:0,W:0,D:0,L:0,ga:0};
// kart rengi takım içi sıraya göre: en iyi %25 altın (t1), sonraki %25 turuncu (t5), sonraki %25 pembe (t2), son %25 mor (t3) (reytingler birbirine yakın); ekranda görünen tam sayıya bakılır, eşit görünen kartlar aynı renkte olur
let TQ=null;function tierCuts(){if(TQ&&TQ.s===S.stats&&TQ.n===S.players.length)return TQ.c;const v=S.players.filter(p=>!p.guest&&!p.archived).map(p=>Math.floor(+ovrOf(p.id)||0)).sort((a,b)=>b-a);const n=v.length;
  const c=n<4?[80,75,70]:[v[Math.ceil(n/4)-1],v[Math.ceil(n/2)-1],v[Math.ceil(3*n/4)-1]];TQ={s:S.stats,n:S.players.length,c};return c}
// 3B (17 Aralık): seviye sınıfları FC kartı seviyeleriyle aynı eşikte (fcSev): t1 altın 80+, t5 yeşil 75–79, t2 gümüş 70–74, t3 bronz
const tierOf=o=>({ikon:"t1",alt:"t1",yes:"t5",gum:"t2",bro:"t3"})[fcSev(o)];

/* ================= Veri ================= */
async function load(force){
  if(TID===0){applyData([],[],[],[]);S.offline=0;setBrand();render();return}
  if(S.fol){try{const d=await rpc("follow_data",{p_team:TID});if(d&&d.ok){applyData([d.settings],d.players||[],d.matches||[],[]);S.photos={};S.offline=0}else{S.fol=false;applyData([],[],[],[])}}catch(e){if(!S.loaded)S.err="Verilere ulaşılamadı. İnternet bağlantını kontrol edip sayfayı yenile."}setBrand();render();return}
  try{
    const[st,pl,ms,sv2,ag]=await Promise.all([sbGet("settings?id=eq."+TID+"&select=*"),sbGet("players?select=id,name,pos,no,attrs,status,status_log,created_at,archived,photo_v,guest,epos,alt_pos,yedek,rate_epos&order=created_at.asc"),
      sbGet("matches?select=*&archived=eq.false&order=date.desc&limit=400"),Promise.resolve([]),rpc("player_ages",{}).catch(()=>[]),rpc("team_rev",{}).then(r=>{if(r)S.rev=r}).catch(()=>{})]);
    if(Array.isArray(st)&&!st.length){// takım silinmiş ya da yok: hatırlanan takımı unut, tanıtım/takımlar ekranına dön
      cacheClear();TID=0;LS.set("y_team","0");LS.del("y_me");S.me="";S.mem=null;S.admin=false;S.tcard=undefined;applyData([],[],[],[]);S.offline=0;setBrand();if(S.session)afterAuth().then(()=>render(true));render(true);return}
    if(!pl.length&&st[0]&&st[0].gate&&LS.get("y_auth")&&!S.session&&S.loaded&&S.players.length){S.offline=0;return}// giriş tamamlanınca yeniden yüklenecek
    {const am={};(Array.isArray(ag)?ag:[]).forEach(r=>am[r.id]=r.age);pl.forEach(p=>{if(am[p.id]!=null)p.age=am[p.id]})}
    const sig=JSON.stringify([st,pl,ms,sv2]);const same=S.loaded&&!S.err&&!S.offline&&sig===S.sig;S.sig=sig;
    applyData(st,pl,ms,sv2);S.offline=0;setBrand();
    logoSync();iptalLoad();
    await photosSync(pl);
    cacheSave(st,pl,ms,sv2);
    // arka plan yenilemesinde veri değişmediyse ekranı yeniden çizme (açık bölümler kapanmasın)
    if(same&&!force){kdPlanla();return}
  }catch(e){console.error(e);if(S.loaded){if(!S.offline&&S.cacheAt)S.offline=S.cacheAt;if(!force){render(true);return}}else S.err="Verilere ulaşılamadı. İnternet bağlantını kontrol edip sayfayı yenile."}
  render();setTimeout(notesSync,800);kdPlanla();
}
// iptal edilen maçlar yalnız fikstürde görünür; sunucuda sütun yoksa sessizce boş kalır
function iptalLoad(){if(!TID)return;sbGet("matches?select=id,date,time,name_a,name_b,kind,season,cancelled_at&archived=eq.true&cancelled_at=not.is.null&order=date.desc&limit=60")
  .then(r=>{const L=Array.isArray(r)?r:[];if(JSON.stringify(L)!==JSON.stringify(S.iptal||[])){S.iptal=L;if(S.tab==="gecmis")render(true)}}).catch(()=>{S.iptal=S.iptal||[]})}
/* son veriyi telefonda sakla: zayıf internette uygulama yine açılsın */
// 21 Ara: yeni veri gelince (kadro değişti vb.) paylaşım önbelleği ve kaydı yenilensin. compute her çizimde çalıştığı için sayaç burada (orada video kaydı sürekli baştan başlıyordu)
function applyData(st,pl,ms,sv2){window.__pvdv=(window.__pvdv||0)+1;S.settings={...DEF_SET,...(st[0]||{})};S.gate=!!S.settings.gate;TEAM.A=cleanName(S.settings.team_a_name)||"Yelekliler";TEAM.B=cleanName(S.settings.team_b_name)||"Yeleksizler";S.all=pl;S.players=pl.filter(p=>!p.archived&&!p.guest);S.guests=pl.filter(p=>p.guest&&!p.archived);S.matches=ms;S.loaded=true;if(S._ses&&S._ses.y>0&&!sesGet.sc){sesGet.sc=1;const yy=S._ses.y;setTimeout(()=>{try{window.scrollTo(0,yy)}catch(_){}},60)}S.err=null;
  {const om=openMatch();if(om){if(cleanName(om.name_a||""))TEAM.A=cleanName(om.name_a);if(cleanName(om.name_b||""))TEAM.B=cleanName(om.name_b)}}}
function cacheSave(st,pl,ms,sv2){if(S.fol)return;
  if(!pl.length){LS.del("y_cache");LS.del("y_cph");return}// kilitli ve üye değil: hiçbir şey saklama
  const at=Date.now();S.cacheAt=at;
  try{localStorage.setItem("y_cache",JSON.stringify({v:1,at,st,pl,ms,sv2,mem:S.mem||null}))}catch(_){LS.del("y_cache")}
}
function cacheLoad(){try{const c=JSON.parse(localStorage.getItem("y_cache")||"null");if(!c||c.v!==1||!c.pl||!c.pl.length)return false;
  applyData(c.st,c.pl,c.ms,c.sv2);S.cacheAt=c.at;S.sig=JSON.stringify([c.st,c.pl,c.ms,c.sv2]);
  if(c.mem&&!S.mem)S.mem=c.mem;if(S.mem&&S.mem.role==="yonetici"&&S.mem.status==="onayli")S.admin=true;
  return true}catch(_){return false}}
function cacheClear(){LS.del("y_cache");LS.del("y_cph");LS.del("y_cpv");S.cacheAt=0;S.photos={};S.phv={};S.rev=null;idbSet("ph","")}
/* fotoğraflar: telefonda IndexedDB'de (localStorage'ın 5 MB sınırına takılmaz), sadece sürümü değişenler indirilir */
const IDB={db:null};
function idbOpen(){if(IDB.db)return Promise.resolve(IDB.db);return new Promise(res=>{try{const r=indexedDB.open("yelek",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>res(IDB.db=r.result);r.onerror=()=>res(null)}catch(_){res(null)}})}
async function idbGet(k){const db=await idbOpen();if(!db)return null;return new Promise(res=>{try{const q=db.transaction("kv").objectStore("kv").get(k+"_"+TID);q.onsuccess=()=>res(q.result??null);q.onerror=()=>res(null)}catch(_){res(null)}})}
async function idbSet(k,v){const db=await idbOpen();if(!db)return;try{db.transaction("kv","readwrite").objectStore("kv").put(v,k+"_"+TID)}catch(_){}}
async function photosLoadCache(){try{let c=await idbGet("ph");
    if(!c){const old=JSON.parse(localStorage.getItem("y_cph")||"null");if(old){c={ph:old,v:{}};LS.del("y_cph");LS.del("y_cpv")}}
    if(c&&c.ph&&!Object.keys(S.photos||{}).length){S.photos=c.ph;S.phv=c.v||{};render(true)}}catch(_){}setTimeout(photoNormAll,50)}
/* takım logosu: sürümü değişince bir kez iner, telefonda saklanır */
async function logoSync(){if(S.logoT!==TID){S.logo="";S.logoV=0;S.logoT=TID}const v=+(S.settings&&S.settings.logo_v)||0;
  if(!v){if(S.logo){S.logo="";S.logoV=0;idbSet("lg","");phdRender()}return}
  if(S.logoV===v&&S.logo)return;
  if(!S.logo){const c=await idbGet("lg");if(c&&c.v===v&&c.d){S.logo=c.d;S.logoV=v;phdRender();return}}
  try{const r=await sbGet("team_logos?select=data&team_id=eq."+TID);S.logo=(r&&r[0]&&r[0].data)||"";S.logoV=v;idbSet("lg",{v,d:S.logo});phdRender();if(S.tab==="ben")render(true)}catch(_){}}
async function uploadLogo(file){if(!/^image\//.test(file.type||"image/")){toast("Lütfen bir görsel seç");return}
  S.f.lgBusy=true;render(true);const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("img"));i.src=url});
    const mk=N=>{const c=document.createElement("canvas");c.width=c.height=N;const g=c.getContext("2d");g.imageSmoothingQuality="high";const k=Math.min(N/img.naturalWidth,N/img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;g.drawImage(img,(N-w)/2,(N-h)/2,w,h);let d=c.toDataURL("image/webp",.9);if(!/^data:image\/webp/.test(d))d=c.toDataURL("image/png");return d};
    let d=mk(192);if(d.length>=110000)d=mk(128);if(d.length>=110000)d=mk(96);
    const r=await A("admin_set_logo",{p_data:d},"Logo yüklendi");if(r){S.logo=d;S.logoT=TID;S.logoV=S.settings.logo_v=(+S.settings.logo_v||0)+1;idbSet("lg",{v:S.logoV,d});phdRender()}}
  catch(_){toast("Görsel okunamadı, başka bir görsel dene")}finally{URL.revokeObjectURL(url)}
  S.f.lgBusy=false;render(true)}
async function photosSync(pl){S.phv=S.phv||{};const want={};pl.forEach(p=>{if(p.photo_v)want[p.id]=p.photo_v});
  let ch=false;for(const id of Object.keys(S.photos||{}))if(!want[id]){delete S.photos[id];delete S.phv[id];ch=true}
  const need=Object.keys(want).filter(id=>S.phv[id]!==want[id]);
  for(let i=0;i<need.length;i+=8){const part=need.slice(i,i+8);
    try{const rows=await sbGet("player_photos?select=player_id,data&player_id=in.("+part.join(",")+")");rows.forEach(r=>{S.photos[r.player_id]=r.data;S.phv[r.player_id]=want[r.player_id]});part.forEach(id=>{if(!rows.some(r=>r.player_id===id)){delete S.photos[id];S.phv[id]=want[id]}});ch=true}catch(_){break}}
  if(ch&&!S.fol)idbSet("ph",{ph:S.photos,v:S.phv});setTimeout(photoNormAll,50)}
const hhmm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
/* tek seferlik: fotoğrafları hizala (sunucuda hazırlanan dönüşüm, yönetici telefonunda uygulanır) */
async function photoFixRun(){if(!S.admin||S._pf)return;S._pf=true;
  try{const r=await rpc("admin_photo_fixes",{p_pin:S.pin||""});const L=(r&&r.rows)||[];let n=0;
    for(const x of L){const src=S.photos[x.id];if(!src)continue;
      const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
      const c=document.createElement("canvas");c.width=256;c.height=320;const g=c.getContext("2d");const m=x.m;
      g.imageSmoothingQuality="high";g.setTransform(m[0],m[3],m[1],m[4],m[2],m[5]);g.drawImage(img,0,0,img.naturalWidth,img.naturalHeight);g.setTransform(1,0,0,1,0,0);
      const gr=g.createLinearGradient(0,218,0,288);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(1,"rgba(0,0,0,0)");
      g.globalCompositeOperation="destination-in";g.fillStyle=gr;g.fillRect(0,0,256,320);g.globalCompositeOperation="source-over";
      let d=c.toDataURL("image/webp",.9);if(!/^data:image\/webp/.test(d))d=c.toDataURL("image/png");if(d.length>=250000)continue;
      const w=await rpc("admin_set_photo",{p_pin:S.pin||"",p_id:x.id,p_data:d});if(w&&w.ok){S.photos[x.id]=d;await rpc("admin_photo_fix_done",{p_pin:S.pin||"",p_id:x.id});n++}}
    if(n){toast(n+" fotoğraf hizalandı");render(true)}}catch(e){console.warn(e)}finally{S._pf=false}}
async function notesSync(force){setTimeout(photoFixRun,2500);setTimeout(calcSync,1500);setTimeout(betRateSync,2500);setTimeout(()=>pvOkYukle().then(()=>pvPlanYaz()),3500);setTimeout(betPrefetch,600);if(!S.admin||S._ns)return;S._ns=true;
  // not yazılır: maçta not yoksa, zorla istenirse ya da maç yeniden hesaplanıyorsa (saha verisi, değerlendirme, skor düzeltmesi, elle not, kural değişikliği) ve not değiştiyse
  try{for(const m of S.matches){if(!mDone(m)||(m.notes&&m.id!==force&&m.calc)||isExt(m))continue;const inf=S.mInfo[m.id];if(!inf||!inf.pts)continue;
    const n={};for(const[id,r]of Object.entries(inf.pts)){if(r&&isFinite(r.pts)){n[id]={n:Math.round(r.pts*10)/10};if(r.el!=null)n[id].el=r.el}}
    if(!Object.keys(n).length)continue;if(m.notes&&m.id!==force&&JSON.stringify(Object.entries(n).sort())===JSON.stringify(Object.entries(m.notes).map(([k,v])=>[k,v&&v.el!=null?{n:v.n,el:v.el}:{n:v&&v.n}]).sort()))continue;try{const r=await rpc("admin_set_notes",{p_pin:S.pin||"",p_id:m.id,p_notes:n});if(r&&r.ok)m.notes=n}catch(_){}}}
  finally{S._ns=false}}
/* Dokunuşa cevap (22 Aralık): Kaydet, sunucu "tamam" deyince kısa bir an yeşil tike döner; eksik alan titrer. Hareketi azalt açıkken ikisi de oynamaz. */
let KAY=null;const KAY_RE=/(^|\s)Kaydet(\s|,|$)/;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button");if(b)KAY=KAY_RE.test(b.textContent.trim())?{b,z:Date.now(),a:b.dataset.act||"",i:b.dataset.id||""}:null},true);
function kayTik(){const k=KAY;KAY=null;try{if(!k||RM||Date.now()-k.z>12000)return Promise.resolve();
  // beklerken ekran yeniden çizildiyse aynı düğmenin yenisini bul
  const b=k.b.isConnected?k.b:k.a?[...document.querySelectorAll("button[data-act]")].find(x=>x.dataset.act===k.a&&(x.dataset.id||"")===k.i):null;if(!b||!b.offsetWidth)return Promise.resolve();
  b.style.width=b.offsetWidth+"px";b.style.height=b.offsetHeight+"px";b.classList.add("kay-ok");b.innerHTML=ynI("check",22);b.setAttribute("aria-label","Kaydedildi");return new Promise(r=>setTimeout(r,450))}catch(_){return Promise.resolve()}}
function eksik(msg,...q){toast(msg);try{for(const s of q)if(s)document.querySelectorAll(s).forEach(e=>{const k=e.matches("input,textarea,select")?e.closest(".yw-pf,.yn-da-al")||e:e;
  k.classList.remove("eksik");void k.offsetWidth;k.classList.add("eksik");clearTimeout(k._ek);k._ek=setTimeout(()=>k.classList.remove("eksik"),1800);
  if(!RM&&k.animate)k.animate([0,-6,6,-4,4,0].map(x=>({translate:x+"px 0"})),{duration:HZ.uzun,easing:"ease-out"})})}catch(_){}}
document.addEventListener("input",e=>{const k=e.target.closest&&e.target.closest(".eksik");if(k)k.classList.remove("eksik")},true);
async function act(fn,args,okMsg){
  try{const r=await rpc(fn,args);
    if(r&&r.ok===false){KAY=null;
      if(r.error==="pin"||r.error==="locked"){toast("Bu işlem için yönetici hesabıyla giriş yapmalısın");if(0)toast(r.error==="locked"?"":"Yönetici şifresi geçersiz, tekrar giriş yap.")}
      else toast({voted:"Oy verildi, değiştirilemez.",closed:"Bu işlem için süre doldu ya da maç kapandı.",not_played:"Bu maçta oynamadığın için oy veremezsin.",self:"Kendine oy veremezsin.",incomplete:"Herkesi değerlendirmelisin.",quota:"En fazla 3 çok iyi ve 3 kötü verebilirsin.",motm:"Maçın adamını \"çok iyi\" dediklerin arasından seçmelisin.",fiy:"Fiyaskoyu \"kötü\" dediklerin arasından seçmelisin.",short:"Yeni şifre en az 6 karakter olmalı."}[r.error]||"İşlem yapılamadı.");
      await load(true);return null}
    await kayTik();if(okMsg)toast(okMsg);await load(true);return r||{ok:true};
  }catch(e){KAY=null;console.error(e);const net=e&&(e.name==="TypeError"||!navigator.onLine);if(!net)logErr("act "+fn+": "+(e&&e.message),"act",e&&e.stack);toast(net?"Kaydedilemedi. Bağlantını kontrol et.":"Kaydedilemedi. Bir aksilik oldu, biraz sonra tekrar dene.");return null}
}
const A=(fn,args,ok)=>act(fn,{p_pin:S.pin,...args},ok);

/* ================= Çizim ================= */
function isEditing(){const a=document.activeElement;if(!a||a===document.body)return false;if(!(a.closest("#view")||a.closest("#modal")))return false;
  return a.tagName==="TEXTAREA"||(a.tagName==="INPUT"&&!["button","checkbox","radio","range"].includes(a.type))}
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
// alt bardaki seçili sekme göstergesi: yeni sekmeye kayarak geçer
// D1 (Kupa, 16 Aralık): dar ekranda (360 px altı, 6 sekme) ya da büyük yazıda ad taşarsa yalnız seçili sekmenin adı yazar
function navFit(){const ni=$("#navIn");if(!ni)return;const B=[...ni.querySelectorAll("button[data-tab]")];if(!B.length){ni.classList.remove("nvs");return}ni.classList.remove("nvs");
  const dar=B.length>=4&&innerWidth<360;const tas=B.some(b=>{const t=b.querySelector(".tl");return t&&t.offsetWidth&&t.scrollWidth>b.clientWidth-4});ni.classList.toggle("nvs",dar||tas)}
function navInd(){navFit();const ind=$("#nind"),nav=ind&&ind.parentElement;if(!ind)return;const b=nav.querySelector('button[aria-current="page"]');
  if(!b){ind.style.opacity=0;return}const nr=nav.getBoundingClientRect(),br=b.getBoundingClientRect();
  if(!br.width){requestAnimationFrame(navInd);return}
  const first=!ind.dataset.on;if(first)ind.style.transition="none";
  ind.style.width=br.width+"px";ind.style.transform=`translateX(${br.left-nr.left}px)`;ind.style.opacity=1;
  if(first){ind.dataset.on=1;void ind.offsetWidth;ind.style.transition=""}}
addEventListener("resize",()=>navInd());
/* sayfa değişimi: eski sayfa kayarak çekilirken yenisi aynı anda süzülür (View Transitions); boş kare yok */
function goTab(t,fromNav){if(t===S.tab)return;if(t==="ben"&&!["ben","ayarlar","kurallar","bdurum","bildirim","takimlar"].includes(S.tab))S._zDon=S.tab;const idx=x=>navL().findIndex(y=>y[0]===navOf(x));
  const LGO=S.fol?["lig","sezon","saha"]:["lig","gecmis","sezon","saha"];const LG=x=>LGO.includes(x);const dir=LG(S.tab)&&LG(t)?(LGO.indexOf(t)>=LGO.indexOf(S.tab)?"r":"l"):(idx(t)<0||idx(S.tab)<0)?"r":idx(t)===idx(S.tab)?(t==="iddia"?"r":"l"):(idx(t)>=idx(S.tab)?"r":"l");
  const run=()=>{window.scrollTo(0,0);if(t!=="oyun"&&S.tab==="oyun"){S.pg=null;try{LS.set("y_pg","")}catch(_){}}S.tab=t;S.view=null;if(fromNav){LS.set("y_tab",S.tab);history.replaceState(history.state,"","#"+S.tab)}render(true);sesSave()};
  if(RM||!document.startViewTransition||Date.now()-(S._popT||0)<400){run();return}
  document.documentElement.dataset.pdir=dir;try{S._vt&&S._vt.skipTransition&&S._vt.skipTransition()}catch(_){}
  vtSabit(true);S._vt=document.startViewTransition(run);S._vt.finished.finally(()=>{S._vt=null;vtSabit(false)})}
// filtre/sekme değişiminde üst kısım (başlık, sekmeler, filtre düğmeleri) yerinde kalır; yalnız alttaki içerik geçiş yapar
function vtSabit(on){const h=document.documentElement;if(on)h.dataset.vtsabit="1";else delete h.dataset.vtsabit}
function vtFiltre(run){if(RM||altBul()||!document.startViewTransition){run();return}try{S._vt&&S._vt.skipTransition&&S._vt.skipTransition()}catch(_){}
  vtSabit(true);document.documentElement.dataset.pdir="r";S._vt=document.startViewTransition(run);S._vt.finished.finally(()=>{S._vt=null;vtSabit(false)})}
/* Hareket dili (22 Aralık): süreler ve yumuşaklık yeni.css başındaki --hz ve --yum ile aynı.
   Alttan açılan her pencere aynı yerden, aynı hızda gelir ve aynı yere iner; pencereler her çizimde yeniden yazıldığı için açılış ve kapanış burada yakalanır. */
const HZ={orta:200,uzun:300,gir:"cubic-bezier(.2,.8,.2,1)",cik:"cubic-bezier(.4,0,1,1)"};
const altGir=(p,d)=>{if(RM||!p||!p.animate)return;p.animate([{translate:"0 100%"},{translate:"0 0"}],{duration:HZ.uzun,easing:HZ.gir});if(d)d.animate([{opacity:0},{opacity:1}],{duration:HZ.orta})};
const altCik=(p,d,bit)=>{if(RM||!p||!p.animate){bit();return}p.animate([{translate:"0 0"},{translate:"0 100%"}],{duration:HZ.orta,easing:HZ.cik,fill:"forwards"});if(d)d.animate([{opacity:1},{opacity:0}],{duration:HZ.orta,fill:"forwards"});setTimeout(bit,HZ.orta)};
function altBul(){const p=[...document.querySelectorAll(".yn-panel,.yw-dlg,.yn-da")].filter(e=>!e.closest(".csel-w,.alt-iz")).pop();if(!p)return null;const a=p.parentElement,o=p.previousElementSibling;
  return{p,d:o&&o.matches(".yn-perde,.yw-perde,.yn-da-ort")?o:null,k:p.className+"|"+(p.getAttribute("aria-label")||""),y:p.scrollTop,kok:a.closest("#ftMenuH")?"#ftMenuH":a.closest("#modal")?"#sheetBody":"#view",yn:!a.id&&a.classList.contains("yn")}}
function altHar(e){try{const y=altBul();if(y){if(!e||e.k!==y.k)altGir(y.p,y.d);return}if(!e||RM||!e.p.animate)return;
  // kapanan pencere aşağı inerken içeriğin yenisi arkada durur; dokunuşlar ondan geçer
  let a=document.querySelector(e.kok);if(a&&e.yn)a=a.querySelector(".yn");if(!a)return;const z=document.createElement("div");z.className="alt-iz";z.setAttribute("aria-hidden","true");z.inert=true;if(e.d)z.append(e.d);z.append(e.p);a.append(z);e.p.scrollTop=e.y;altCik(e.p,e.d,()=>z.remove())}catch(x){}}
// seçili sekmenin beyaz hapı eski yerinden yenisine kayar (hap yeni.css'te düğmenin ::before'u)
const sekBul=()=>{const M=new Map();document.querySelectorAll(".yn-sek,.yn-seg").forEach(n=>{const b=[...n.children].filter(x=>x.tagName==="BUTTON"),o=b.find(x=>x.classList.contains("on"));if(!o)return;const k=(n.getAttribute("aria-label")||"")+"|"+b.length+"|"+(b[0].textContent.replace(/\d+/g,"").trim());if(!M.has(k))M.set(k,{o,i:b.indexOf(o),x:o.offsetLeft,w:o.offsetWidth})});return M};
function sekKay(e){try{if(RM||!e.size)return;for(const[k,y]of sekBul()){const z=e.get(k);if(!z||z.i===y.i||!z.w||!y.w||!y.o.animate)continue;y.o.animate([{transform:`translateX(${z.x-y.x}px) scaleX(${(z.w/y.w).toFixed(3)})`},{transform:"none"}],{duration:HZ.uzun,easing:HZ.gir,pseudoElement:"::before"})}}catch(_){}}
/* sayfa açılışı: başlık, kartlar ve satırlar sırayla süzülür, çubuklar dolar, sayılar akar */
const RV_SEL=":scope>*, .lgr, .board li, .tsb li, .lrow, .grow, .kdr, .nrow, .fmc, .bh-st>div, .psh>div, .pt, .slide, .kdf .av, .cr, .gl, .evc4 .pfc";
function reveal(root){const els=[...root.querySelectorAll(RV_SEL)];const vh=innerHeight;let i=0;
  for(const el of els){const r=el.getBoundingClientRect();if(r.top>vh+40||r.bottom<-40)continue;
    const top=el.parentElement===root;el.classList.remove("rv","rvc");void 0;el.style.animationDelay=Math.min(60+i*38,900)+"ms";el.classList.add(top?"rvc":"rv");i++}
  root.querySelectorAll(".kdb i,.sbbar i,.pwb i,.lfs .lf").forEach((el,k)=>{el.classList.add("rvb");el.style.animationDelay=(260+k*22)+"ms"});
  root.querySelectorAll(".lp,.kdn,.board .bv>b,.tsv,.fmc .nt").forEach(el=>countUp(el));
  clearTimeout(S._rvT);S._rvT=setTimeout(()=>root.querySelectorAll(".rv,.rvc,.rvb").forEach(el=>{el.classList.remove("rv","rvc","rvb");el.style.animationDelay=""}),2000)}
function countUp(el){const n=el.firstChild;if(!n||n.nodeType!==3)return;const t=n.textContent.trim();const m=t.match(/^([+%]?)(\d+)(?:,(\d))?$/);if(!m)return;
  const pre=m[1],dec=m[3]!=null,end=+(m[2]+(dec?"."+m[3]:""));if(!end)return;const t0=performance.now()+200,dur=800;
  const raw=n.textContent;const put=x=>{n.textContent=raw.replace(t,x)};
  const step=now=>{const k=Math.min(1,Math.max(0,(now-t0)/dur));const e=1-Math.pow(1-k,3);const v=end*e;put(pre+(dec?v.toFixed(1).replace(".",","):Math.round(v)));if(k<1)requestAnimationFrame(step)};
  put(pre+(dec?"0,0":"0"));requestAnimationFrame(step)}
const CHVD='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function yrSel(){const y=selYr();const L=yrList();
  return `<label class="yrsel"><span>${y==="all"?"Tüm Zamanlar":y+". Sezon"}</span><i>${CHVD}</i><select data-act-change="yr" aria-label="Sezon seç">${L.map(x=>`<option value="${x}"${x===y?" selected":""}>${x}. Sezon</option>`).join("")}<option value="all"${y==="all"?" selected":""}>Tüm Zamanlar</option></select></label>`}
function seasonProg(){const y=selYr();if(y==="all")return"";const n=seasonCount(y),L=sLenOf(y),done=seasonDone(y);const fin2=!done&&n>=L-2;
  return `<div class="sprog"><div class="sprt"><b>${done?"Sezon Tamamlandı":`Hafta ${n}/${L}`}</b>${fin2?'<span class="sfin">Final Haftaları</span>':""}</div><span class="sbar"><i style="width:${Math.min(100,Math.round((done?L:n)/L*100))}%"></i></span></div>`}
const PHD={gecmis:["Lig",0],lig:["Lig",0],kupa:["Lig",0],sezon:["Lig",0],saha:["Lig",0]};// 3B: sezon seçici başlığın üst satırında (zLigUst)
/* 3B · Lig: başlık üst satırı "2. Sezon ▾ · Hafta 3/12"; Kupa'da kupanın sıradaki turu, İstatistik alt sayfasında yol */
function zLigUst(){const y=selYr(),L=yrList();
  const sel=`<label class="zyr"><span>${y==="all"?"Tüm Zamanlar":y+". Sezon"} ▾</span><select data-act-change="yr" aria-label="Sezon seç">${L.map(x=>`<option value="${x}"${x===y?" selected":""}>${x}. Sezon</option>`).join("")}<option value="all"${y==="all"?" selected":""}>Tüm Zamanlar</option></select></label>`;
  let r="";const t=S.tab;
  if(t==="kupa"){const c=CUP();if(c){const f=cupWin(c,"f");if(f)r="Kupa şampiyonu "+esc(shortName(nameOf(f)));else{const ft=cupWkTarih(c,"f");if(ft){const d=parseYmd(ft);r="Kupa finali "+d.getDate()+" "+AYLAR[d.getMonth()]}}}}
  else if(t==="sezon"&&S.f.sezV){r="İstatistik › "+({yelek:"Sezonun oyuncusu",kral:"Rekorlar",mevki:"Mevki yarışı",saha:"Saha Verileri"}[S.f.sezV]||"")}
  else if(y!=="all")r=seasonDone(y)?"Tamamlandı":`Hafta ${seasonCount(y)}/${sLenOf(y)}`;
  return sel+(r?` · ${r}`:"")}// 3B: başlık üstte (zUstRender); burada yalnız Lig'in sezon seçici satırı
function phdRender(){const el=$("#phd");if(!el)return;zUstRender();document.body.classList.toggle("genb",!S.session&&!S.viaLink);const t=S.tab;let c=PHD[t];
  if(t==="gecmis"&&S.view)c=null;if(typeof gated==="function"&&gated())c=null;if(typeof gated==="function"&&gated())c=null;
  // alt barda adı yazan ana sekmelerde büyük başlık yok (sade); alt sayfalar ve Puanlama başlığını korur
  const navT=["gecmis","lig","kartlar","sezon","saha","ben"].includes(t)&&!(t==="ben"&&S.f.setp);
  if(!S.loaded||!c||!c[1]){el.hidden=true;el.innerHTML="";document.body.classList.remove("hasphd","phout","phnt");$("#tt").textContent="";return}
  el.hidden=false;document.body.classList.add("hasphd");document.body.classList.toggle("phnt",true);$("#tt").textContent="";
  el.innerHTML=`<div class="wrap"><h1 class="vh"><span>${c[0]}</span></h1>${c[1]?`<div class="phsr">${yrSel()}${seasonProg()}</div>`:""}</div>`;
  if(!S._phIO&&"IntersectionObserver"in window){S._phIO=new IntersectionObserver(es=>{for(const e of es)document.body.classList.toggle("phout",!e.target.hidden&&!e.isIntersecting)},{rootMargin:"-60px 0px 0px 0px"});S._phIO.observe(el)}}
/* yedekler sıralamaya ve sezon ödüllerine girmez (8 Aralık kararı): tabloda ve listelerde silik, sıra numarasız görünür */
const odulOk=id=>{const p=P(id);return!!p&&!p.guest&&!p.yedek};
// krallıkta eşitlik (Mihraç, 22 Aralık): çok maç oynayan önde
function yrAgg(F){const g={},a={},mo={},nm={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;
    for(const[id,r]of Object.entries(inf.pts||{})){if(!r)continue;nm[id]=(nm[id]||0)+1;g[id]=(g[id]||0)+r.g;a[id]=(a[id]||0)+r.a}if(inf.motm)mo[inf.motm]=(mo[inf.motm]||0)+1}
  const top=o=>{const e=Object.entries(o).filter(([id,v])=>v>0&&odulOk(id)).sort((x,y)=>y[1]-x[1]||(nm[y[0]]||0)-(nm[x[0]]||0)||nameOf(x[0]).localeCompare(nameOf(y[0]),"tr"));return e.length?{id:e[0][0],v:e[0][1]}:null};
  return{g:top(g),a:top(a),mo:top(mo)}}
/* sezon ödülleri ve mevki yarışları */
const POS_AW=[["KL","Panter","🧤","Kaleci"],["DF","Duvar","🛡️","Defans"],["OS","Maestro","🎯","Orta saha"],["FV","Golcü","⚡","Forvet"]];
/* Yelek puanı: maçın mevkideki en iyi 3 notu 3-2-1 (6 altı puan almaz) + mevkiye göre gol/asist + az gol yeme.
   Oyuncunun sezon puanının hepsi o sezon en çok oynadığı mevkinin yarışında sayılır (eşitlikte asıl mevkisi). */
// mevki yarışı: sıralama ödülü mevkideki oyuncu sayısının yarısı kadar kişiye (en az 1, en fazla 3); az gol yeme ×2; çizgiden çıkarma; defansta top kapma + pas arası (saha verisi)
const YP={g:{FV:1,OS:1.25,DF:1.5,KL:1.5},a:{FV:.5,OS:.75,DF:1,KL:1},sav:2,cl:{KL:1,DF:1,OS:.75,FV:.5},trk:.1,trkMax:2};
// kaleci ve defansın gol yeme puanı: maç notundaki aralığın aynısı (sezon ortalamasına göre), eksiler sayılmaz
const ypSav=(role,op,avg)=>{if(role!=="KL"&&role!=="DF"||op==null)return 0;const d=op-avg;for(const[lim,v]of NOTE.savunma)if(d<=lim)return Math.max(0,v[role]||0);return 0};
const fP=v=>(+v).toFixed(1).replace(".",",");
function yelekRace(F){if(ypC(F))return yelekRaceC(F);const pl={};
  const gA=gyOrt();F.forEach((m,mi)=>{const inf=S.mInfo[m.id];if(!inf)return;const by={};
    for(const[id,r]of Object.entries(inf.pts||{})){if(!r||!P(id)||P(id).guest)continue;(by[r.role]=by[r.role]||[]).push([id,r])}
    for(const[role,L]of Object.entries(by)){L.sort((a,b)=>b[1].pts-a[1].pts);const bon={};let i=0;const nAw=Math.min(3,Math.max(1,Math.round(L.length/2)));const stt=m.stats||{};
      while(i<L.length&&i<nAw){let j=i;while(j+1<L.length&&L[j+1][1].pts===L[i][1].pts)j++;for(let k=i;k<=j;k++)if(L[k][1].pts>=6)bon[L[k][0]]=[3,2,1][i];i=j+1}
      for(const[id,r]of L){const o=pl[id]=pl[id]||{id,tot:0,n:0,m:{},rc:{}};
        const t=role==="DF"?trkOf(m,id):null;
        const p=(bon[id]||0)+((r.g||0)*(YP.g[role]||0)+(r.a||0)*(YP.a[role]||0))*ypGA(m)+YP.sav*ypSav(role,r.op,gA)+(+stt[id]?.cl||0)*(YP.cl[role]||0)+(t?Math.min(YP.trkMax,((+t.tk||0)+(+t.pa||0))*YP.trk):0);
        o.m[mi]={p:Math.round(p*100)/100,role};o.tot+=p;o.n++;o.rc[role]=(o.rc[role]||0)+1}}});
  const R={KL:[],DF:[],OS:[],FV:[]};const nm=(a,b)=>nameOf(a.id).localeCompare(nameOf(b.id),"tr");
  for(const o of Object.values(pl))o.tot=Math.round(o.tot*100)/100;
  // "Sezonun oyuncusu" her iki kuralda da bütün maçların toplamı; mevki ayrımı yok
  R.all=Object.values(pl).sort((a,b)=>b.tot-a.tot||a.n-b.n||nm(a,b));
  if(ypC(F)){// K1 · C (2. Sezondan): her maçın puanı o maçtaki diziliş yerinin yarışına; sıralama maç başı ortalama, girmek için o yerde en az YP_MIN maç
    R.c=true;
    for(const o of Object.values(pl))for(const k of Object.keys(o.rc)){if(!R[k])continue;const m={};let t=0,n=0;
      for(const[mi,x]of Object.entries(o.m))if(x.role===k){m[mi]=x;t+=x.p;n++}
      const oth={};for(const[mi,x]of Object.entries(o.m))if(x.role!==k)oth[mi]=x.role;
      R[k].push({id:o.id,race:k,tot:Math.round(t*100)/100,n,avg:n?Math.round(t/n*100)/100:0,ok:n>=YP_MIN,m,oth,nAll:o.n})}
    for(const k of ["KL","DF","OS","FV"])R[k].sort((a,b)=>(b.ok-a.ok)||(a.ok?b.avg-a.avg||b.n-a.n:b.n-a.n||b.avg-a.avg)||nm(a,b));
    return R}
  for(const o of Object.values(pl)){const mx=Math.max(...Object.values(o.rc));const c=Object.keys(o.rc).filter(k=>o.rc[k]===mx);const own=posOf(P(o.id));o.race=c.includes(own)?own:c[0];o.ok=true;o.avg=o.n?Math.round(o.tot/o.n*100)/100:0;R[o.race]?.push(o)}
  for(const k of ["KL","DF","OS","FV"])R[k].sort((a,b)=>b.tot-a.tot||a.n-b.n||nm(a,b));
  return R}
const YP_GRP={KL:"KL",SLB:"DF",STP:"DF","SĞB":"DF",DOS:"DF",MO:"OS",MOO:"OS",SLO:"OS","SĞO":"OS",SLK:"FV",SNT:"FV","SĞK":"FV"};// sol/sağ orta saha (SLO, SĞO) oyun kurucu, sol/sağ kanat (SLK, SĞK) hücum (kullanıcı kararı, 15 Aralık)
// oyuncunun o maçtaki ayrıntılı mevkisi (dizilişteki yerinden); yer yoksa null
function epIn(m,pid){const side=sideOf(m,pid);if(!side)return null;const L=lineupOf(m,side);const i=L.indexOf(pid);if(i===0)return"KL";if(i<0)return null;
  const PS=side==="A"?m.pos_a:m.pos_b;let sl=PS&&PS.length===TEAM_SIZE&&PS[i]?PS[i]:null;if(!sl){const Fm=FORMS[side==="A"?m.form_a:m.form_b];sl=Fm&&Fm.slots[i]}
  return sl?slotPos(sl[0],sl[1],sl[2]):null}
function grpIn(m,pid){const e=epIn(m,pid);if(e)return YP_GRP[e]||null;const side=sideOf(m,pid);return side?roleIn(m,pid,side):null}
function yelekRaceC(F){const pl={},gs={};
  F.forEach((m,mi)=>{const inf=S.mInfo[m.id];if(!inf)return;
    for(const[id,r]of Object.entries(inf.pts||{})){if(!r||!isFinite(r.pts)||!P(id)||P(id).guest)continue;const g=cardGrp(P(id));// 2. Sezondan yarış kart mevkisinin grubunda (16 Aralık); her oyuncu tek yarışta
      const o=pl[id]=pl[id]||{id,tot:0,n:0,m:{},rc:{},c:true};o.m[mi]={p:r.pts,role:g};o.n++;o.rc[g]=(o.rc[g]||0)+1;(gs[g]=gs[g]||{t:0,n:0});gs[g].t+=r.pts;gs[g].n++}});
  const R={KL:[],DF:[],OS:[],FV:[],c:true};const nm=(a,b)=>nameOf(a.id).localeCompare(nameOf(b.id),"tr");const ga=g=>gs[g]&&gs[g].n?gs[g].t/gs[g].n:0;
  for(const o of Object.values(pl)){let d=0;for(const x of Object.values(o.m))d+=x.p-ga(x.role);o.tot=Math.round((d/o.n+YP_GEL*o.n)*100)/100;o.ok=regOk(F,o.n);
    for(const k of Object.keys(o.rc)){if(!R[k])continue;const m={};let t=0,n=0;const oth={};
      for(const[mi,x]of Object.entries(o.m))if(x.role===k){m[mi]=x;t+=x.p;n++}else oth[mi]=x.role;
      R[k].push({id:o.id,race:k,tot:Math.round(t*100)/100,n,avg:n?Math.round((t/n+YP_GEL*o.n)*100)/100:0,ok:regOk(F,n),m,oth,nAll:o.n})}}
  for(const k of ["KL","DF","OS","FV"])R[k].sort((a,b)=>(b.ok-a.ok)||(a.ok?b.avg-a.avg||b.n-a.n:b.n-a.n||b.avg-a.avg)||nm(a,b));
  // bir oyuncu tek mevki ödülü alır (kullanıcı kararı, 15 Aralık): birden çok yarışta birinciyse en çok maç oynadığı yarışı kazanır
  // (eşitse rakibini daha çok geçtiği yarış); öteki yarışlarda ödüle aday sayılmaz, sıradaki oyuncu kazanır
  for(let it=0;it<8;it++){const ld={};const can=o=>o.ok&&o.avg>0&&odulOk(o.id)&&!o.ust;
    for(const k of ["KL","DF","OS","FV"]){const L=R[k].filter(can);if(L[0])(ld[L[0].id]=ld[L[0].id]||[]).push([k,L[0],L[0].avg-(L[1]?L[1].avg:0)])}
    let ch=false;for(const L of Object.values(ld)){if(L.length<2)continue;L.sort((a,b)=>b[1].n-a[1].n||b[2]-a[2]);for(const[,o]of L.slice(1))o.ust=L[0][0];ch=true}
    if(!ch)break}
  R.all=Object.values(pl).sort((a,b)=>(b.ok-a.ok)||b.tot-a.tot||b.n-a.n||nm(a,b));
  return R}
// Sezonun oyuncusu: ödüle aday mı, değer ve birim (2. Sezonda "grubuna göre fark")
const ypMv=o=>o.tot>0&&o.ok!==false&&odulOk(o.id);
const ypAV=o=>(o.c&&o.tot>0?"+":"")+fP(o.tot);
/* K1 (15 Aralık): 2. Sezondan itibaren mevki yarışı C kuralıyla. 1. Sezon (ve 1. Sezonu içeren "Tüm zamanlar") eski kuralla kalır (K5). */
const YP_C_SEZON=2,YP_MIN=3;
/* 12 maçlık sezon (kullanıcı kararı, 16 Aralık): 2. Sezondan lig sıralaması, Sezonun oyuncusu, mevki yarışı (o grupta) ve
   En çok gelişen için en az REG_MIN maç. Sezon içinde: kalan maçlarla REG_MIN'e yetişemeyen sıralama dışı; ortalamalı yarışlarda
   ayrıca o ana kadar oynanan maçların "+REG_MIN+"/"+sLen()+"'"+(sLen()===13?"ü":"si")+" kadar maç gerekir (erken haftada 1 maçlık oyuncu lider olmasın). */
const REG_MIN=7;
const regInfo=F=>{const sz=fSz(F),L=sLenOf(sz),done=seasonDoneR(sz),n=F.length;return{need:done?REG_MIN:Math.min(REG_MIN,Math.ceil(n*REG_MIN/L)),kalan:done?0:Math.max(0,L-n)}};
const regOk=(F,n)=>{const r=regInfo(F);return n>=r.need&&n+r.kalan>=REG_MIN};
// sıralama dışındaki oyuncuya kısa açıklama: "2 maç daha" ya da "7 maça yetişemez" (Lig ve Sezon, 16 Aralık)
const regMsg=(F,n)=>{const r=regInfo(F);return n+r.kalan<REG_MIN?`${REG_MIN} maça yetişemez`:n<r.need?`sıralama için ${r.need-n} maç daha`:`sıralama için en az ${REG_MIN} maç`};
// maça gelen ödüllendirilir (kullanıcı kararı, 15 Aralık): 2. Sezon yarışlarında sezonda oynanan her maç (hangi mevkide olursa olsun) ortalamaya +0,03 ekler
let YP_GEL=.03;
const ypC=F=>!!F.length&&F.every(m=>+m.season>=YP_C_SEZON);
// mevki yarışının ödül sırasındaki değeri: C kuralında maç başı ortalama, eski kuralda toplam
const ypVal=(R,o)=>R.c?o.avg:o.tot;
const ypAday=(R,o)=>o.ok&&ypVal(R,o)>0&&odulOk(o.id)&&!(R.c&&o.ust);
function seasonAwards(n){const F=fin().filter(m=>+m.season===n);if(!F.length)return null;const L=ligTable(F);const ag=yrAgg(F);
  const av={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;for(const[id,r]of Object.entries(inf.pts||{})){if(!r||!P(id)||P(id).guest)continue;(av[id]=av[id]||{n:0,p:0});av[id].n++;av[id].p+=r.pts}}
  const mvp=yelekAll(F).filter(o=>ypMv(o))[0]||null;
  const pos={};const YR=yelekRace(F);for(const[k]of POS_AW){const r=(YR[k]||[]).find(o=>ypAday(YR,o));if(r)pos[k]=r}
  return{n,F,L,champ:L[0]||null,g:ag.g,a:ag.a,mo:ag.mo,mvp,pos,cup:cupSz(n)}}
/* Piyasa değeri (€): reyting tabanı × mevki × yaş × form × devamlılık × kupa. FC 27 değerlerinden ayarlandı. */
const MV={tab:[[65,5],[70,9],[75,16],[80,30],[81,33.5],[82,36.9],[83,40.3],[84,43.7],[85,47],[86,50.2],[87,53.4],[88,56.5],[89,59.6],[90,62.6],[91,65.6],[92,68.5],[93,71.4],[94,74.2],[95,77],[96,79.7],[97,82.3],[98,84.9],[99,87.5],[100,90]],kl:1,floor:1,age:[[15,1.2],[22,1.1],[27,1],[31,.93],[35,.85]],formK:.1,formMax:.15,attK:.4,attMax:.1,attMin:5,cup:.05,cupOld:.02};
const ageOf=p=>p&&p.age!=null?p.age:null;
const ageMul=a=>{if(a==null)return 1;const A=MV.age;if(a<=A[0][0])return A[0][1];if(a>=A[A.length-1][0])return A[A.length-1][1];for(let i=1;i<A.length;i++)if(a<=A[i][0]){const[x0,y0]=A[i-1],[x1,y1]=A[i];return y0+(y1-y0)*(a-x0)/(x1-x0)}return 1};
// reyting tablosu: 65 → 5 M €, 80 → 30 M €, 100 → 90 M €; 80 altı her puan ~%12 artar, 80 üstü her puan +3,5 M'den +2,5 M'ye azalarak ekler
const mvBase=r=>{const T=MV.tab;r=clamp(r,T[0][0],T[T.length-1][0]);for(let i=1;i<T.length;i++)if(r<=T[i][0]){const[a,x]=T[i-1],[b,y]=T[i];return x*Math.pow(y/x,(r-a)/(b-a))}return T[T.length-1][1]};
function mvParts(p,ovr,H,cups){const pr=[];let v=mvBase(ovr);pr.push(["Reyting "+Math.round(ovr),v]);
  if(posOf(p)==="KL"&&MV.kl!==1){v*=MV.kl;pr.push(["Kaleci",MV.kl])}
  const am=ageMul(ageOf(p));if(am!==1){v*=am;pr.push([ageOf(p)+" yaş",am])}
  const pl=H.filter(h=>h.kind==="oynadi"&&h.r).slice(-5);if(pl.length>=3){const av=pl.reduce((a,h)=>a+h.r.pts,0)/pl.length;const f=1+clamp((av-NOTE.orta)*MV.formK,-MV.formMax,MV.formMax);v*=f;pr.push(["Form (son "+pl.length+" maç ort. "+fN(av)+")",f])}
  const L8=H.slice(-8);if(L8.length>=MV.attMin&&!p.yedek){const r=L8.filter(h=>h.kind==="oynadi").length/L8.length;const f=1+clamp((r-.75)*MV.attK,-MV.attMax,MV.attMax);v*=f;pr.push(["Devamlılık (son "+L8.length+" maçta "+Math.round(r*L8.length)+" maç)",f])}
  if(cups){const f=1+cups;v*=f;pr.push(["Kupalar",f])}
  return{v:Math.max(MV.floor,Math.round(v*10)/10),parts:pr}}
const _mvC=new Map();
// piyasa değeri küsuratlı reytingten: her maçın etkisi reytingle orantılı
const mvGx=id=>{const s=S.stats[id]||{};const H=s.hist||[];const L=H[H.length-1];return L&&L.gx!=null?L.gx:(s.genX??ovrOf(id))};
function mvInfo(id){const p=P(id);if(!p)return null;const s=S.stats[id]||{};const gx=mvGx(id);const key=id+"|"+(s.hist||[]).length+"|"+gx+"|"+(p.age??"")+"|"+!!p.yedek;const c=_mvC.get(id);if(c&&c.key===key)return c.val;
  const H=s.hist||[];let cups=0;try{const T=trophiesOf(id);const last=Math.max(0,...T.map(t=>t[2]));T.filter(t=>t[1]!==CUP_MAD).forEach(t=>cups+=t[2]===last?MV.cup:MV.cupOld)}catch(_){}
  const now=mvParts(p,gx,H,cups);const ser=H.map((h,i)=>mvParts(p,h.gx??h.ovr,H.slice(0,i+1),0).v);const prev=ser.length>1?ser[ser.length-2]:null;
  const val={...now,ser,prev,age:ageOf(p)};_mvC.set(id,{key,val});return val}
const mvOf=id=>mvInfo(id)?.v||0;
// yalnız son maçın değere etkisi (kupa primi ve birikmiş fark katılmaz)
const mvSon=id=>{const p=P(id),m=mvInfo(id);const H=(S.stats[id]||{}).hist||[];if(!p||!m||H.length<2)return 0;
  // gösterilen değerle aynı hesap (yaş, kupa dahil); fark yalnız son maçtan: o maçtan önceki reyting ve geçmiş
  let cups=0;try{const T=trophiesOf(id);const last=Math.max(0,...T.map(t=>t[2]));T.filter(t=>t[1]!==CUP_MAD).forEach(t=>cups+=t[2]===last?MV.cup:MV.cupOld)}catch(_){}
  const hb=H[H.length-2];const once=mvParts(p,hb.gx??hb.ovr,H.slice(0,-1),cups).v;return Math.round((m.v-once)*10)/10};
const fN1=v=>(Math.round(v*10)/10).toFixed(1).replace(".",",").replace(",0","");
function trophiesOf(id){const T=[];for(const n of seasonsAll()){if(!seasonDone(n))continue;const w=seasonAwards(n);if(!w)continue;
    if(w.champ?.id===id)T.push(["🏆","Şampiyon",n]);if(w.g?.id===id)T.push(["👟","Gol kralı",n]);if(w.a?.id===id)T.push(["🤝","Asist kralı",n]);
    if(w.mvp?.id===id)T.push(["⭐","Sezonun oyuncusu",n]);for(const[k,t,ic]of POS_AW)if(w.pos[k]?.id===id)T.push([ic,t,n])}
  // Yelek Kupası (16 Aralık, kullanıcı kararı): kupayı kazanan kaptan şampiyon; finali kazanan takımdakiler madalya alır
  for(const g of cupGecmisL()){if(g.w===id)T.push(["🏅",CUP_SAMP,+g.season]);else if((g.kadro||[]).includes(id))T.push(["🎖️",CUP_MAD,+g.season])}
  return T}
function yelekAll(F){return yelekRace(F).all}
function stSeason(n){const w=seasonAwards(n);if(!w||!w.champ){toast("Bu sezonda maç yok");return}
  // 3B · Sezon töreni: sayfa başına bir ödül, renk bloğu, büyük FC kartı, 2. ve 3. altta; son sayfa puan durumu. İçerik ve sıra değişmedi
  const c=w.champ;const P2=[];const OL=odulList(w);const F=w.F;
  const oz=id=>{let g=0,a=0,mo=0,np=0,nn=0,mc=0;for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;const r=inf.pts&&inf.pts[id];if(r){mc++;g+=r.g||0;a+=r.a||0;if(r.pts!=null){np+=r.pts;nn++}}if(inf.motm===id)mo++}return{g,a,mo,mc,not:nn?fN(np/nn):"–"}};
  const alt=L=>L.length?`<p class="zst-alt">${L.map((r,j)=>`${j+2}. ${esc(shortName(nameOf(r.id)))}${r.v!=null&&r.v!==""?` (${esc(String(r.v))})`:""}`).join(" · ")}</p>`:"";
  const pg=(renk,ust,id,ozl,L)=>({k:"zst zst-"+renk,h:`<span class="zst-u">${ust}</span><h2 class="zst-ad">${esc(shortName(nameOf(id)))}</h2><div class="zst-fc">${fcKartP(id,"b",ozl,1)}</div>${alt(L||[])}`});
  const KF0=cupFinal(cupOf(n));const kfAyri=KF0&&!OL.some(x=>/kupa/i.test(x[1]));
  P2.push({k:"zst zst-gri",ns:1,h:`<span class="zst-u">${n}. Sezon · ${F.length} maç</span><h2 class="zst-ad">Ödül Töreni</h2><span class="zst-n">${OL.length+1+(kfAyri?1:0)} ödül sahibini buluyor</span><div class="zst-ch"><span>Şampiyon</span>${kfAyri?"<span>Kupa Şampiyonu</span>":""}${OL.map(x=>`<span>${x[1]}</span>`).join("")}</div>`});
  {const o=oz(c.id);const L2=w.L.slice(1,3).map(r=>({id:r.id,v:r.p}));P2.push(pg("sari","Şampiyon",c.id,[["PUAN",c.p],["MAÇ",c.n],["GOL",o.g],["MA",o.mo],["AST",o.a],["NOT",o.not]],L2))}
  if(kfAyri){const o=oz(KF0.w);P2.push(pg("yesil","Yelek Kupası",KF0.w,[["FİNAL",KF0.fs],["KUPA",KF0.n],["GOL",o.g],["MA",o.mo],["AST",o.a],["NOT",o.not]],KF0.o?[{id:KF0.o,v:"finalist"}]:[]))}
  const RNK={"Yelek Kupası":"yesil","Sezonun oyuncusu":"sari","Gol kralı":"mavi","Asist kralı":"turuncu","En çok gelişen":"gri"};
  OL.forEach(([hl,t,L,u])=>{const x=L[0];const o=oz(x.id);P2.push(pg(RNK[t]||"acik",esc(t),x.id,[[String(u).toLocaleUpperCase("tr"),x.v],["MAÇ",o.mc],["GOL",o.g],["AST",o.a],["MA",o.mo],["NOT",o.not]],L.slice(1)))});
  P2.push({k:"zst zst-zemin",h:`<span class="zst-u">Son Söz</span><h2 class="zst-ad">Puan Durumu</h2><ol class="zst-pd">${w.L.slice(0,10).map((o,i)=>`<li><span class="num">${i+1}</span><b>${esc(shortName(nameOf(o.id)))}</b><em class="num">${o.p}</em></li>`).join("")}</ol>`});
  S._stChain=false;S.story={mid:String(n),i:0,P:P2,season:n};document.body.classList.add("lock");stDraw();confetti(160)}
const ICON_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const CHV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ST_MS=6000;
function stPages(m){return inM(m,()=>{const inf=S.mInfo[m.id]||{};const sa=+m.score_a||0,sb=+m.score_b||0;const st=m.stats||{};const d=parseYmd(m.date);const P2=[];
  const scor=k=>(k==="A"?m.team_a:m.team_b||[]).filter(id=>+st[id]?.g).map(id=>`<li><span>${esc(shortName(nameOf(id)))}</span><b class="num">${+st[id].g>1?"×"+st[id].g:""}</b></li>`).join("");
  const ph=id=>{const x=photoOf(id);return x?`<img src="${esc(x)}" alt="">`:`<span class="stini">${esc(initials(nameOf(id)))}</span>`};
  P2.push({k:"res",sh:"storyRes",h:`<span class="stey">${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]}${S.settings.field_name?" · "+esc(S.settings.field_name):""}</span><span class="stey2">Maç Sonucu</span>
    <div class="stsc"><div>${crest(TEAM.A,"A",64)}<b>${esc(TEAM.A)}</b></div><strong class="num">${sa}<i>–</i>${sb}</strong><div>${crest(TEAM.B,"B",64)}<b>${esc(TEAM.B)}</b></div></div>
    <p class="stres">${sa===sb?"Berabere":esc(sa>sb?TEAM.A:TEAM.B)+" kazandı"}</p><div class="stgl"><ul>${scor("A")}</ul><ul>${scor("B")}</ul></div>`});
  const mo=inf.motm,r=mo&&inf.pts?.[mo];
  if(mo)P2.push({k:"motm",sh:"storyMotm",h:`<span class="stey2">Maçın Adamı</span><div class="stph">${ph(mo)}</div><h2>${esc(nameOf(mo))}</h2>
    <div class="stkv">${r?`<div><b class="num">${fN(r.pts)}</b><small>Not</small></div>`:""}<div><b class="num">${+st[mo]?.g||0}</b><small>Gol</small></div><div><b class="num">${+st[mo]?.a||0}</b><small>Asist</small></div></div>`});
  if(inf.totw&&inf.totw.length)P2.push({k:"totw",sh:"storyTotw",h:`<span class="stey2">Haftanın Takımı</span><ol class="sttw">${inf.totw.map(id=>{const q=inf.pts[id];return `<li><span class="sttp">${ph(id)}</span><span><b>${esc(nameOf(id))}</b><small>${q?roleAd(q):""}</small></span><b class="num">${q?fN(q.pts):""}</b></li>`}).join("")}</ol>`});
  if(inf.gol||inf.fiy)P2.push({k:"aw",h:`<span class="stey2">Gecenin Öteki Yüzü</span><div class="staw">${inf.gol?`<div><span class="stph sm">${ph(inf.gol)}</span><small>Haftanın Golü</small><b>${esc(nameOf(inf.gol))}</b></div>`:""}${inf.fiy?`<div class="fy"><span class="stph sm">${ph(inf.fiy)}</span><small>Fiyasko</small><b>${esc(nameOf(inf.fiy))}</b></div>`:""}</div>`});
  P2.push({k:"spk",h:`<div class="stspk">${spiker(m,inf)}</div><button class="stgo" data-act="stDetail" data-id="${esc(m.id)}">Maç detayına git ${CHV}</button>`});
  return P2})}
function stOpen(mid,i){const m=S.matches.find(x=>x.id===mid);if(!m)return;S.story={mid,i:i||0,P:stPages(m)};document.body.classList.add("lock");stDraw()}
async function stShot(){const st=S.story;if(!st)return;const pg=st.P[st.i];clearTimeout(S._stT);toast("Görsel hazırlanıyor…");await ypFonts();let h;try{h=await h2c()}catch(_){toast("Görsel aracı yüklenemedi, bağlantını kontrol et");return}
  const box=document.createElement("div");box.className="igrender";box.innerHTML=`<div class="stv st-${pg.k} stshot"><div class="sttop"><span class="stbrand">YELEK</span><span class="stbrand">${esc(S.settings.group_name||"")}</span></div><div class="stpg">${pg.h}</div><div class="stft">#halısaha</div></div>`;document.body.appendChild(box);
  try{const el=box.firstElementChild;el.querySelectorAll(".stph img,.sttp img").forEach(im=>{const q=im.parentNode;q.style.background=`url("${im.src}") 50% 12%/cover no-repeat`;im.remove()});trUp(el);
    const c=await h(el,{scale:1080/el.offsetWidth,backgroundColor:"#37003C",useCORS:true,logging:false});shareCanvas(c,"yelek-sezon-"+st.season+"-"+(st.i+1)+".png",st.season+". Sezon")}catch(e){toast("Görsel oluşturulamadı")}finally{box.remove()}}
function stClose(){clearTimeout(S._stT);S.story=null;$("#story").innerHTML="";if(!S.sheet)document.body.classList.remove("lock")}
function stGo(d){const st=S.story;if(!st)return;const n=st.i+d;if(n<0){st.i=0;stDraw();return}
  if(n>=st.P.length){const R=fin().filter(inYr);const j=R.findIndex(x=>x.id===st.mid);const nx=R[j-1];if(d>0&&nx&&S._stChain){stOpen(nx.id,0);return}stClose();return}st.i=n;stDraw()}
function stDraw(){const st=S.story,host=$("#story");if(!st)return;const pg=st.P[st.i];
  host.innerHTML=`<div class="stv st-${pg.k}" role="dialog" aria-modal="true" aria-label="Maç hikâyesi"><div class="stbars">${st.P.map((_,k)=>`<i class="${k<st.i?"done":k===st.i?"run":""}"><b></b></i>`).join("")}</div>
    <div class="sttop"><span class="stbrand">${st.season?st.season+". SEZON · ÖDÜL TÖRENİ":"YELEK"}</span><button class="stx" data-act="stX" aria-label="Kapat">✕</button></div>
    <div class="stpg">${pg.h}</div>
    ${st.season?`<div class="zst-d">${pg.ns?"":`<button class="zd zd-koyu" data-act="stShare">Paylaş</button>`}<button class="zd zd-beyaz" data-act="stNext">${st.i===st.P.length-1?"Bitir":"Sonraki ›"}</button></div>`:""}
    <button class="stnav l" aria-label="Önceki" data-st="-1"></button><button class="stnav r" aria-label="Sonraki" data-st="1"></button></div>`;
  const run=host.querySelector(".stbars .run b");if(run&&!RM){run.style.animationDuration=ST_MS+"ms"}
  clearTimeout(S._stT);S._stT0=Date.now();S._stLeft=ST_MS;S._stT=setTimeout(()=>stGo(1),ST_MS)}
function stPause(on){const st=S.story;if(!st)return;const b=$("#story .stbars .run b");
  if(on){clearTimeout(S._stT);S._stLeft=Math.max(300,S._stLeft-(Date.now()-S._stT0));if(b)b.style.animationPlayState="paused"}
  else{S._stT0=Date.now();clearTimeout(S._stT);S._stT=setTimeout(()=>stGo(1),S._stLeft);if(b)b.style.animationPlayState="running"}}
(()=>{let t0=0,y0=0,x0=0,held=false;const host=()=>$("#story");
  document.addEventListener("pointerdown",e=>{if(!S.story||!e.target.closest(".stv"))return;t0=Date.now();y0=e.clientY;x0=e.clientX;held=false;S._stHold=setTimeout(()=>{held=true;stPause(true)},220)});
  document.addEventListener("pointerup",e=>{if(!S.story||!t0)return;clearTimeout(S._stHold);const dy=e.clientY-y0;t0=0;
    if(held){stPause(false);held=false;return}
    if(dy>90){stClose();return}
    const nb=e.target.closest(".stnav");if(nb&&!e.target.closest("button:not(.stnav)"))stGo(+nb.dataset.st)});
  document.addEventListener("keydown",e=>{if(!S.story)return;if(e.key==="Escape")stClose();if(e.key==="ArrowRight")stGo(1);if(e.key==="ArrowLeft")stGo(-1)});})();
function qkRender(){const old=$("#qk");if(old)old.innerHTML="";const el=$("#view .qkslot");if(!el||!S.loaded)return;
  const om=openMatch();const lf=fin().slice(-1)[0];const me=S.me&&P(S.me);const it=[];
  const b=(act,ic,t,sub,extra)=>`<button class="qki" data-act="${act}" ${extra||""}><i>${ic}</i><span><b>${t}</b>${sub?`<small>${sub}</small>`:""}</span></button>`;
  if(om&&S.tab!=="mac"){const d=parseYmd(om.date);it.push(b("tab",ICON.mac,"Sıradaki Maç",`${d.getDate()} ${AYLAR[d.getMonth()].slice(0,3)} · ${esc(om.time||"")}`,'data-tab="mac"'))}
  if(lf)it.push(b("story",ICON_PLAY,"Son Maç",`${+lf.score_a||0}-${+lf.score_b||0} · hikâye`,`data-id="${esc(lf.id)}"`));
  if(me&&S.tab!=="ben")it.push(b("tab",ICON.ben,"Formum",esc(firstName(me.name)),'data-tab="ben"'));
  if(S.tab!=="lig")it.push(b("tab",LIG_SVG,"Puan Durumu","",'data-tab="lig"'));
  el.innerHTML=it.length?`<div class="qkin">${it.join("")}</div>`:""}
(()=>{let last=0;addEventListener("scroll",()=>{const y=scrollY;document.body.classList.toggle("scd",y>30);last=y},{passive:true})})();
/* aşağı çekip yenile: üst bant esner, ortada kalkan çizilir */
(()=>{let y0=null,d=0,busy=false;const ptr=()=>$("#ptr");const B=document.body;const MAX=90;
  const set=v=>{d=v;B.style.setProperty("--pd",v+"px");const el=ptr();if(el){el.style.setProperty("--p",Math.min(1,v/MAX).toFixed(3));el.style.top=($(".top")?.getBoundingClientRect().bottom||60)+"px"}};
  const back=(ms)=>{B.classList.add("ptrb");set(0);setTimeout(()=>{B.classList.remove("ptrb","pulling");const el=ptr();if(el)el.classList.remove("loading","done")},ms||380)};
  addEventListener("touchstart",e=>{if(busy||scrollY>2||S.sheet||S.story||document.body.classList.contains("lock")||e.touches.length>1){y0=null;return}y0=e.touches[0].clientY;d=0},{passive:true});
  addEventListener("touchmove",e=>{if(y0==null)return;const dy=e.touches[0].clientY-y0;if(dy<=0||scrollY>2){if(d)set(0);if(dy<0)y0=null;return}
    B.classList.add("pulling");B.classList.remove("ptrb");set(Math.min(130,dy*.5))},{passive:true});
  addEventListener("touchend",async()=>{if(y0==null)return;y0=null;const el=ptr();
    if(d>=MAX&&el){busy=true;B.classList.add("ptrb");set(MAX);el.classList.add("loading");const t0=Date.now();
      try{await load(true)}catch(_){}
      if(await newVer())return;
      await new Promise(r=>setTimeout(r,Math.max(0,900-(Date.now()-t0))));
      el.classList.remove("loading");el.classList.add("done");toast("Güncellendi",1800,"ok");await new Promise(r=>setTimeout(r,350));back(420);busy=false}
    else if(d)back(300)})})();
// yatay kayan listeler yeniden çizilince yerinde kalsın
// filtreler: sayfadan çıkınca bugüne döner (yalnız bırakılan sayfanın seçimleri; yeni sayfaya gelen derin bağlantı korunur)
const FGRUP=t=>["lig","gecmis","sezon"].includes(t)?"sezon":t;
function filtreSifirla(g){S.f.ynAc="";
  if(g==="sezon"){S.yr=null;S.f.prOpen="";S.f.ynSz=""}
  else if(g==="kupa"){S.f.kupaTur="";S.f.kupaSek=""}
  else if(g==="kartlar"){S.filter=null;S.f.sort="";S.f.sq="";S.f.ynKf=""}
  else if(g==="iddia"){S.f.brs="";S.f.bsz="";S.f.bg="";S.f.tbAc=false;S.f.bt=""}
  else if(g==="oyun"){S.f.dsr="";S.yr=null}
  else if(g==="yonet"){S.f.kdF=""}}
function ynDockTasi(){try{const host=document.getElementById("ynDockH")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"ynDockH",className:"yn"}));const d=document.querySelector("#view .yn-dock");
  if(d){const eski=host.firstElementChild;if(eski&&eski.outerHTML===d.outerHTML){d.remove()}else{host.replaceChildren(d)}}else if((!["mac","hersey"].includes(S.tab))||S.view||S.pg)host.replaceChildren()}catch(_){}}
// kart destesi: kaydırma yeri korunur, altında nokta göstergesi
function ynDesteNokta(d){const n=d.nextElementSibling;if(!n||!n.classList.contains("yn-dots"))return;const c=d.firstElementChild;if(!c)return;const w=c.getBoundingClientRect().width+12;const i=Math.round(d.scrollLeft/w);[...n.children].forEach((x,j)=>x.classList.toggle("on",j===i))}
// deste değişince (Maç ⇄ Oyuncular, Rakipler ⇄ Takımın) ilk karttan başlar; aynı deste yeniden çizilince yeri korunur
function ynDesteYerles(){try{const K=S._dstK||(S._dstK={});document.querySelectorAll(".yn-deste").forEach(d=>{const k=d.dataset.k||"";const g=k.split("-")[0];if(K[g]!==k){K[g]=k;if(S._dst)delete S._dst[k];d.scrollLeft=0}else{const v=S._dst&&S._dst[k];d.scrollLeft=v||0}ynDesteNokta(d)})}catch(_){}}
document.addEventListener("scroll",e=>{const t=e.target;if(t&&t.classList&&t.classList.contains("yn-deste")){(S._dst||(S._dst={}))[t.dataset.k]=t.scrollLeft;ynDesteNokta(t)}},true);
// geri yığını (yeni arayüz): nereden gelindiyse oraya dönülür
function navSnap(){const pg=S.pg?{...S.pg}:null;return{tab:S.tab,view:S.view||null,htw:S.f.htw||0,mt:S.f.ynMt||"",pg,setp:S.f.setp||"",ysub:S.f.ysub||"",ymid:S.f.ymid||""}}
// Lig grubunun sekmeleri (Puan durumu, Fikstür, İstatistik, Saha; Kupa 20 Aralık'tan beri ayrı ekran) tek ekran sayılır: sekme ve filtre değişimi geri yığınına girmez
const NAV_GRP=t=>["lig","gecmis","sezon","saha"].includes(t)?"lig":t;
function navKey(x){return [NAV_GRP(x.tab),x.view||"",x.htw||0,x.mt,x.pg?x.pg.type+":"+(x.pg.mid||""):"",x.setp,x.ysub,x.ymid].join("|")}
function navIz(){{}try{const s=navSnap();const k=navKey(s);
  if(s.tab==="mac"&&!s.view&&!S.sheet){NAV.st=[];NAV.bd=false;NAV.back=false;NAV.last={k,s};return}
  if(NAV.bd){NAV.bd=false;NAV.st=[{tab:"mac",view:null,htw:0,mt:"",pg:null,setp:"",ysub:"",ymid:""}];NAV.back=false;NAV.last={k,s};return}
  // ekran değiştiyse: geri gidilmiyorsa önceki ekran yığına girer. Geri bayrağı yalnız ekran gerçekten değişince sıfırlanır
  // (geçiş animasyonu sürerken araya giren bir yenileme bayrağı silip geri dönülen ekranı yığına geri itmesin)
  // Ekranın kendi geri düğmesi (Kadrolar ve diziliş, Haftanın takımı, maç ayrıntısı...) yığını kullanmadan bir önceki ekrana döner;
  // varılan ekran yığının tepesindeyse bu bir geri dönüştür: tepeden düşülür, terk edilen ekran yığına itilmez (yoksa geri döngüye girer)
  if(NAV.last&&NAV.last.k!==k){const t=NAV.st[NAV.st.length-1];if(t&&navKey(t)===k)NAV.st.pop();else if(!NAV.back){NAV.st.push(NAV.last.s);if(NAV.st.length>30)NAV.st.shift()}NAV.back=false}
  NAV.last={k,s}}catch(_){}}
function navGeri(){if((!NAV.st.length))return false;const x=NAV.st.pop();NAV.back=true;
  const run=()=>{window.scrollTo(0,0);if(x.tab!=="oyun"&&S.tab==="oyun"){try{LS.set("y_pg","")}catch(_){}}S.tab=x.tab;S.view=x.view;S.f.htw=x.htw;S.f.ynMt=x.mt;S.pg=x.pg;S.f.setp=x.setp;S.f.ysub=x.ysub;S.f.ymid=x.ymid;S.teams=null;render(true);sesSave()};
  if(RM||!document.startViewTransition||Date.now()-(S._popT||0)<400){run();return true}// parmakla geri kaydırmada telefon kendi kaydırma animasyonunu oynatır: ikinci kez kaydırma, hemen çiz
  document.documentElement.dataset.pdir="l";try{S._vt&&S._vt.skipTransition&&S._vt.skipTransition()}catch(_){}vtSabit(true);S._vt=document.startViewTransition(run);S._vt.finished.finally(()=>{S._vt=null;vtSabit(false)});return true}
const BH_KUC=new Set(["ve","ile","veya","ya","da","de","ki","mi","mı","mu","mü"]),BH_BIR=new Set(["dk","sn","km","m"]),BH_SORU=/^m[ıiuü](y?[ıiuü]m|s[ıiuü]n|y[ıiuü]z|s[ıiuü]n[ıiuü]z|d[ıiuü]r)?$/;
const bhCase=t=>{let on="";return t.split(/(\s+)/).map((w,i)=>{if(!w.trim()||/@|[\w-]\.[a-z]{2,}(?=\/|\.|$)/i.test(w))return w;const o=on;on=w;const ws=w.replace(/[?!.,()]+/g,"");if((i>0&&(BH_KUC.has(ws)||BH_SORU.test(ws)))||BH_BIR.has(ws))return w;const m=w.match(/^([^\p{L}\p{N}]*)(\p{Ll})/u);return(m?m[1]+m[2].toLocaleUpperCase("tr")+w.slice(m[0].length):w).replace(/–(\p{Ll})/gu,(x,c)=>"–"+c.toLocaleUpperCase("tr"))}).join("")};
const BH_SEL="h1,h2,h3,h4,.yn-sek>button,.yn-et,.yn-kt>small,.yk-lab>span,.yn-alan>span,.yw-pf>small,.yn-kr>span,.yw-trk-a>label>span,.yk-acc>span,.yk-nacc>span";
const BH_YOK="input,textarea,select,[contenteditable],.num,svg,.oda-mw,.oda-m,.note,.znot,.yt-drt>b,.yt-soz,.yn-dbt,.yk-adm,[data-bh=\"0\"]";
const bhDT=el=>{let t="";for(const n of el.childNodes)if(n.nodeType===3)t+=n.nodeValue;return t};
function bhYap(el,hepsi){const it=hepsi?(()=>{const A=[];const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=tw.nextNode()))A.push(n);return A})():[...el.childNodes].filter(n=>n.nodeType===3);
  let bas=true;for(const n of it){if(n.parentElement&&n.parentElement.closest(".num,svg"))continue;const v=n.nodeValue;let r;if(!bas&&/^\S/.test(v)){const k=v.match(/^\S*/)[0];r=k+bhCase(v.slice(k.length))}else r=bhCase(v);if(r!==v)n.nodeValue=r;if(v.trim())bas=/\s$/.test(v)}}
function bhUygun(el){const ps=el.previousSibling;if(ps&&ps.nodeType===3&&/\p{L}$/u.test(ps.nodeValue))return false;const dt=bhDT(el);if(!/(^|[\s·(\/–-])\p{Ll}/u.test(dt))return false;const tc=(el.textContent||"").trim();
  if(!tc||tc.length>44||tc.split(/\s+/).filter(w=>/\p{L}/u.test(w)&&!BH_KUC.has(w)).length>4||/[.!…]$/.test(tc)||/^[“"«]/.test(tc))return false;if(el.closest(BH_YOK))return false;
  const cs=getComputedStyle(el);const fw=cs.fontWeight;return(/^bold/.test(fw)?700:parseInt(fw,10)||400)>=600&&cs.textTransform!=="uppercase"&&cs.display!=="none"}
function bhAgac(k){if(!k||k.nodeType!==1)return;try{if(k.matches(BH_SEL)&&!k.closest(BH_YOK))bhYap(k,true);k.querySelectorAll(BH_SEL).forEach(e=>{if(!e.closest(BH_YOK))bhYap(e,true)});
  const A=[k,...k.querySelectorAll("*")];for(const e of A)if(e.childNodes.length&&bhUygun(e))bhYap(e,false)}catch(x){}}
if(typeof MutationObserver!=="undefined"&&typeof document!=="undefined"){let bhK=new Set(),bhZ=0;
  const bhO=new MutationObserver(M=>{for(const m of M){if(m.type==="childList"){m.addedNodes.forEach(n=>bhK.add(n.nodeType===1?n:n.parentElement));if(m.addedNodes.length&&m.target.nodeType===1)bhK.add(m.target)}}
    if(bhZ)return;bhZ=1;(window.requestAnimationFrame||setTimeout)(()=>{bhZ=0;const K=[...bhK];bhK=new Set();bhO.disconnect();for(const k of K)if(k&&k.isConnected&&!K.some(o=>o!==k&&o&&o.contains&&o.contains(k)))bhAgac(k);bhO.observe(document.body,{childList:true,subtree:true})})});
  const bhB=()=>{bhAgac(document.body);bhO.observe(document.body,{childList:true,subtree:true})};document.body?bhB():document.addEventListener("DOMContentLoaded",bhB)}
/* Puan Durumu: yeni sonuçtan sonra ilk açılışta oyuncular son maçtan önceki yerlerinden yeni sıralarına kayar. Cihazda maç başına bir kez, yalnız süren sezonda ve son 7 günün maçında. */
const SIRA={bek:450,sure:700};
function siraKay(){try{if(RM||document.hidden||S.tab!=="lig"||S.sheet||S.view||selYr()!==curYr())return;const R=[...document.querySelectorAll("#view .yn-tablo>.yn-tr[data-id]")];if(R.length<2||!R[0].animate)return;
  let a=S._sira;const simdi=Date.now();
  if(!a||simdi>a.t+SIRA.bek+SIRA.sure){const F=fin().filter(inYr);if(bosSez(F))return;const son=F[F.length-1];if(!son||simdi-matchTs(son)>7*864e5)return;
    const an="y_sira_"+TID;if(LS.get(an)===son.id)return;LS.set(an,son.id);
    const once=F.slice(0,-1),L=bosSez(once)?asList():ligTable(once,false,false).filter(o=>!o.yd&&!o.dis);
    const Y=R.map(r=>r.dataset.id),V=new Set(Y),es=L.map(o=>o.id).filter(i=>V.has(i));Y.forEach(i=>{if(!es.includes(i))es.push(i)});a=S._sira={t:simdi,es}}
  if(R[0]._sira===a.t)return;R[0]._sira=a.t;const T=R.map(r=>r.offsetTop),o={duration:SIRA.sure,delay:SIRA.bek-(simdi-a.t),easing:HZ.gir,fill:"backwards"};
  // sıra numarası, satırın ışığı ve çizgisi yerinde kalır; yalnız oyuncunun bilgileri kayar
  R.forEach((r,i)=>{const e=a.es.indexOf(r.dataset.id);if(e<0||e===i||e>=T.length)return;const k=[{transform:`translateY(${T[e]-T[i]}px)`},{transform:"none"}];[...r.children].slice(1).forEach(c=>c.animate(k,o))})}catch(_){}}
function render(force){if(S.loaded&&window.acilisBitir)setTimeout(window.acilisBitir,0);const o=S._ftab;if(o!==undefined&&FGRUP(o)!==FGRUP(S.tab))filtreSifirla(FGRUP(o));S._ftab=S.tab;const alt=altBul(),sek=sekBul();render0(force);sekKay(sek);siraKay();ynHerTasi();ynDockTasi();ftMenuTasi();altHar(alt);buTasi();navIz();ynDesteYerles()}
// 3B: yatay kaydırılan her satır (hap sekmeler, rakip listesi, oyuncu hapları) yeniden çizimde yerinde kalır
const hsKey=(e,i)=>(e.closest("#modal")?"m":"v")+"|"+(S.tab||"")+"|"+(S.sheet&&S.sheet.type||"")+"|"+e.className+"|"+i;
function hsTop(){const o={};const n={};document.querySelectorAll("#view *,#modal *").forEach(e=>{if(e.dataset.ks||e.scrollWidth<=e.clientWidth+1)return;const c=e.className;const i=n[c]=(n[c]??-1)+1;if(e.scrollLeft>0)o[hsKey(e,i)]=e.scrollLeft});return o}
function hsGeri(o){if(!Object.keys(o).length)return;const n={};document.querySelectorAll("#view *,#modal *").forEach(e=>{if(e.scrollWidth<=e.clientWidth+1||e.dataset.ks)return;const c=e.className;const k=hsKey(e,n[c]=(n[c]??-1)+1);if(o[k]!=null)e.scrollLeft=o[k]})}
// 3B · büyük kart parmağa göre hafifçe döner, parıltı kayar
document.addEventListener("pointermove",e=>{const c=e.target.closest&&e.target.closest(".fx.fc-b");if(!c)return;const r=c.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.setProperty("--rx",(-y*10).toFixed(2)+"deg");c.style.setProperty("--ry",(x*12).toFixed(2)+"deg");c.style.setProperty("--sx",(x*60).toFixed(1)+"%")},{passive:true});
document.addEventListener("pointerout",e=>{const c=e.target.closest&&e.target.closest(".fx.fc-b");if(c&&!c.contains(e.relatedTarget)){c.style.removeProperty("--rx");c.style.removeProperty("--ry");c.style.removeProperty("--sx")}},{passive:true});
function render0(force){const _ks={};document.querySelectorAll("[data-ks]").forEach(e=>_ks[e.dataset.ks]=e.scrollLeft);const _hs=hsTop();_render(force);shHist();try{odaMenuDraw()}catch(_){}
  document.querySelectorAll("[data-ks]").forEach(e=>{if(_ks[e.dataset.ks]!=null)e.scrollLeft=_ks[e.dataset.ks]});try{hsGeri(_hs)}catch(_){}try{phZemin()}catch(_){}}

// ---- bildirim linkleri: #sekme, #sekme/öğe, #m/<maç>, #iddia/<alt>/<tahmin>, #iddia/yorum/<tahmin>
function routeTab(r,old){r=decodeURIComponent(r||"");const p=r.split("/");const t=(old&&old[p[0]])||p[0];NAV.bd=!!(r&&r!=="mac");// bildirimden ya da bağlantıdan açılan sayfada geri Ana'ya döner
  if(t==="m"&&p[1]){S.tab="gecmis";S.view=p[1];S.f=S.f||{};S.f.ynMt=p[2]==="notlar"?"notlar":"";return}
  if(TABS.some(x=>x[0]===t)){S.tab=t;S.view=null;if(t==="iddia"&&p[1]){S.f=S.f||{};if(["oyna","kupon","herkes","sira"].includes(p[1]))S.f.bt=p[1];else if(p[1]==="kral")S.f.bt="sira";else if(p[1]==="skral"){S.f.bt="sira";S.f.brs="sezon"}else if(p[1]==="yorum")S.f.bt=S.f.bt||"kupon"}}
  else if(t==="kupa"){S.tab="kupa";S.view=null}// kupa bildirimleri (#kupa)
  else if(t==="paylas"){S.tab="mac";S.view=null}// paylaşım bildirimi (#paylas): Paylaş planı routeAfter'da açılır
  else if(t==="ben"){S.tab="ben";S.view=null;S.f=S.f||{};S.f.setp=""}
  else if(t==="uyeler"||t==="platform"){S.tab="ben";S.f=S.f||{};S.f.setp=t}
  else if(t==="ayarlar"){S.tab="ben";S.f=S.f||{};S.f.setp="ayar"}// 3B: Ayarlar, Ben'in alt sayfası
  else if(t==="duello"){S.tab="mac";S.view=null}// düello bildirimi: Düello sayfası routeAfter'da açılır
  else if(t==="oyun"){S.tab="oyna"}}
function routeAfter(){const r=S._route;if(!r||!S.loaded)return;const p=decodeURIComponent(r).split("/");
  if((p[0]==="iddia"||p[1]==="oda")&&p.length>1&&!myPid()&&S.session&&(S._rt=(S._rt||0)+1)<30){setTimeout(routeAfter,300);return}S._rt=0;S._route=null;
  try{history.replaceState(history.state,"",location.pathname+location.search+"#"+(p[0]==="m"?"gecmis":p[0]))}catch(_){}
  // Haftanın bülteni kaldırıldı (Ö10): eski bildirim bağlantısı (#m/<id>/bulten) maç sayfasında açılır
  if(p[0]==="paylas"){S.f.pv={k:"",mid:"",pid:"",sek:"plan"};S.f.pm=S.f.pm||{tab:"mac",fmt:"post"};S.sheet={type:"pm"};pvOkYukle(true);render(true);return}
  if(p[0]==="iddia"&&tahminYok()){render(true);window.scrollTo(0,0);return}
  if(p[0]==="iddia"&&p[1]==="kral"){render(true);kralLoad();return}
  if(p[0]==="iddia"&&p[1]==="skral"){render(true);betLoad("kings",null,true).then(()=>render(true));return}
  if(p[0]==="iddia"&&p[1]==="yorum"&&p[2]){const id=p[2];S.sheet={type:"betCom",id};BET.com=null;render(true);rpc("bet_comments_read",{p_coupon:id}).then(x=>{if(x&&x.ok){betComPut(id,x);if(S.sheet&&S.sheet.type==="betCom")render(true)}}).catch(()=>{});return}
  // Ultimate ve Fantezi kaldırıldı (K2): eski bildirim bağlantıları Maç ekranında açılır
  // yeni arayüz: kadro bildirimi kadroları, oylama bildirimi oy ekranını açar
  if((p[0]==="mac")&&p[1]==="kadrolar"){const om=openMatch();if(om&&om.state==="takim"){S.tab="gecmis";S.view=om.id;S.f.ynMt=""}render(true);window.scrollTo(0,0);return}
  if((p[0]==="mac")&&p[1]==="oylama"){render(true);window.scrollTo(0,0);try{const x=zSiraIsler().find(i=>i.k==="oy");if(x){const d=document.createElement("div");d.hidden=true;d.innerHTML=`<button data-act="${x.act}"${x.at}></button>`;document.getElementById("view").appendChild(d);d.firstChild.click();d.remove()}}catch(_){}return}
  if(p[0]==="duello"){const me=myPid();const d=(DU.rows||[]).find(x=>x.s==="bekliyor"&&x.b===me);const m=(p[1]&&S.matches.find(x=>x.id===p[1]))||(d&&S.matches.find(x=>x.id===d.m))||openMatch()||lastFinM();if(m&&me&&!S.fol&&!duKadroDisi()){pgOpen({type:"duello",mid:m.id,rtab:""});NAV.bd=true}render(true);window.scrollTo(0,0);return}
  if(p[0]==="mac"&&(p[1]==="ultimate"||p[1]==="fantezi")){S.f.bht="mac";render(true);window.scrollTo(0,0);return}
  if(p[0]==="mac"&&p[1]==="oda"){const me=myPid();const m=S.matches.filter(x=>!x.archived&&!isExt(x)&&x.state==="takim"&&sideOf(x,me)).sort((a,b)=>matchTs(a)-matchTs(b))[0];if(m){S.sheet={type:"oda",mid:m.id,tab:["gorev","rakip"].includes(p[2])?p[2]:"sohbet",from:+LS.get("y_oda_"+m.id)||0,nwP:true};odaSeen(m.id);render(true);odaYerles();odaLoad(m.id,true)}return}
  const el=p[0]==="iddia"&&p[2]?"bk-"+p[2]:(p[0]!=="m"&&p[1]?p[1]:null);if(!el){window.scrollTo(0,0);return}
  if(p[0]==="mac"){const t=/^(tahmin|duel|duello)/.test(p[1])?"oyun":"mac";if(S.f.bht!==t){S.f.bht=t;render(true)}}// bağlantıdaki bölüm hangi sekmedeyse o açılsın
  let n=0;const go=()=>{const e=document.getElementById(el);if(e){if(e.tagName==="DETAILS")e.open=true;e.scrollIntoView({behavior:"smooth",block:"center"});e.classList.add("flash");setTimeout(()=>e.classList.remove("flash"),1800)}else if(n++<20)setTimeout(go,300)};setTimeout(go,150)}
function routeGo(r){S._route=r;S._r0=r;S._r0t=Date.now();S.sheet=null;routeTab(r);render(true);routeAfter()}
addEventListener("hashchange",()=>{if(typeof shHist==="function"&&Date.now()-(shHist.t||0)<700)return; // pencere kapanırken yapılan geri adımı sayfa değişimi sayma
  // parmakla geri/ileri kaydırma geçmişte gezinir: adres eski kayıttaki sekmeye döner ama sayfayı popstate zaten yönetti.
  // Bunu yeni bir bağlantı sanıp o sekmeye atlamak geri yığınını siliyordu (20 Aralık); yalnız adresi bulunulan sekmeye düzelt
  {const hs=history.state;if(Date.now()-(S._popT||0)<1500||(hs&&(hs.sh||hs.yb))){try{const w="#"+S.tab;if(location.hash!==w&&TABS.some(x=>x[0]===S.tab))history.replaceState(history.state,"",location.pathname+location.search+w)}catch(_){}return}}
  const r=location.hash.slice(1);if(r&&r.includes("/")||r==="m")routeGo(r);else if(r&&(TABS.some(x=>x[0]===r)||r==="kupa")&&S.tab!==r)routeGo(r)});
navigator.serviceWorker&&navigator.serviceWorker.addEventListener("message",e=>{const d=e.data||{};if(d.t==="nav"&&d.url){try{const u=new URL(d.url);if(u.hash)routeGo(u.hash.slice(1))}catch(_){}}});
// oyuna girince alt bar o oyunun bölümlerine dönüşür; ilk düğme "Çık" uygulamaya geri götürür
const GI=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GNI={x:GI('<path d="M15 6l-6 6 6 6"/>'),trf:GI('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),ev:GI('<path d="M4 11l8-6 8 6v9H4z"/><path d="M10 20v-5h4v5"/>'),kart:GI('<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 8h6M9 16h6"/>'),forma:GI('<path d="M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z"/>'),top:GI('<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>'),sira:GI('<path d="M8 21V11M12 21V5M16 21v-7"/>'),kupa:GI('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8"/>'),kilic:GI('<path d="M5 19L19 5M15 5h4v4M9 19H5v-4"/>'),ret:GI('<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>'),ev2:GI('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 2 6 5.5"/>')};
GNI.pazar=GI('<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>');GNI.menu=GI('<path d="M4 7h16M4 12h16M4 17h16"/>');GNI.kulup=GI('<path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z"/>');GNI.uBug=GI('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');GNI.uTak=GI('<path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a3 3 0 0 1-8 0z"/>');GNI.uMac=GI('<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10z"/><path d="M12 7V3M16 10l4-1.5M14.5 14.5l2.5 4M9.5 14.5 7 18.5M8 10 4 8.5"/>');GNI.uKul=GI('<path d="M12 3 4 6v6c0 5 3.6 8 8 9 4.4-1 8-4 8-9V6z"/><path d="m12 8 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z"/>');
// oyunlarda bekleyen iş: başlığın altında tek şerit (sekme sayıları alt bara taşınamadığı için)
function gameNav(){return null}
// 21 Aralık: yeni arayüzde yükleme iskeleti koyu (eski açık iskelet beyaz kart olarak tüm ekranı kaplıyordu)
function ynIskelet(){return `<div class="yn yn-isk" aria-hidden="true"><i class="yn-isk-u"></i><i class="yn-isk-k"></i><i class="yn-isk-s"></i><i class="yn-isk-s"></i><i class="yn-isk-s yn-isk-kisa"></i></div>`}
function _render(force){if(S._route&&S.loaded)setTimeout(routeAfter,0);setTimeout(()=>{const nb=document.querySelector('#navIn button[data-tab="oyna"]');if(nb)nb.classList.toggle("bdot",!["oyna","iddia","oyun"].includes(S.tab)&&zSiraIsler().some(x=>x.k==="du"));{const yb=document.querySelector('#navIn button[data-tab="yonet"]');if(yb)yb.classList.toggle("bdot",S.tab!=="yonet"&&!!yStep())}odaFab();if(S.sheet&&(S.sheet.type==="oda"||S.sheet.type==="betCom")&&scrollY>1&&!document.body.classList.contains("kb"))window.scrollTo(0,0)},0);document.body.dataset.fs=S.f.fs||"";document.body.classList.toggle("gp",false);{const tc=document.querySelector('meta[name="theme-color"]');const rk="#0F1220";if(tc&&tc.content!==rk)tc.content=rk}
  if(S.tab==="ayarlar")S.tab="ben";if(S.tab==="saha"){S.tab="sezon";S.f.sezV="saha"}
  if(!force&&isEditing()){S.pending=true;return}
  S.pending=false;computeGerek();
  const s=S.settings;
  
  $("#admPill").hidden=true;{const gb=$("#gearBtn");if(gb){gb.classList.toggle("adm",!!S.admin);gb.hidden=!S.admin}}
  {const gb=$("#gearBtn");if(gb){const k="ayar";if(gb.dataset.k!==k){gb.innerHTML=ICON.ayar;gb.dataset.k=k;gb.setAttribute("aria-label","Ayarlar");gb.title="Ayarlar"}gb.classList.toggle("on",S.tab==="ayarlar")}}
  const me=P(S.me);const mb=$("#meBtn");mb.hidden=false;
  if(S.fol){mb.className="meBtn";mb.innerHTML=zIc("takim",22);mb.setAttribute("aria-label","Takımlarım")}
  else{const k=me?me.id+"|"+photoOf(me.id).length:"-";if(mb.dataset.k!==k){mb.dataset.k=k;mb.innerHTML=me?zAv(me,44,0):zIc("takim",22)}mb.className="meBtn me1"+(S.tab==="ben"?" on":"");mb.setAttribute("aria-label",me?"Ben: "+me.name:"Ben")}
  if(S.fol&&!FTABS.includes(S.tab))S.tab="lig";document.body.classList.toggle("fol",!!S.fol);
  {const ni=$("#navIn");const gn=gameNav();document.body.classList.toggle("gnav",!!gn);const nk=gn?"g"+gn.k:(S.fol?"f":"n")+(myPid()?"m":"")+(S.admin?"y":"");if(!ni.firstChild||ni.dataset.k!==nk){ni.dataset.k=nk;{const nd=$("#nind");if(nd)delete nd.dataset.on}ni.innerHTML=gn?gn.L.map(([a,v,l,ic,xa],i)=>`<button data-act="${a}" data-v="${v}" data-g="${i?(v||"duel"):"x"}"${i?"":' class="gx"'}${xa||""}><span class="ic">${ic}</span><span class="tl">${l}</span></button>`).join(""):(S.fol?folNav():navL()).map(([k,l,ic])=>`<button data-tab="${k}"><span class="ic">${zIc(ic,22)}</span><span class="tl">${l}</span></button>`).join("")}
    if(gn)ni.querySelectorAll("button").forEach(b=>{if(b.dataset.g===gn.on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
    else{const cur=navOf(S.tab);ni.querySelectorAll("button").forEach(b=>{if(b.dataset.tab===cur)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}navInd()}
  document.body.classList.toggle("gated",gated());document.body.classList.toggle("zgiris",gated()&&!!S.loaded);document.body.classList.toggle("fol",!!S.fol);document.body.classList.toggle("uye",isMember()&&!S.fol);
  let h="";if(S.err&&true&&!S.loaded){document.body.classList.add("ynv");h+=`<div class="yn yn-hata"><b>Bağlantı Kurulamadı</b><span>İnternet bağlantını kontrol edip tekrar dene.</span><button data-act="retry">Tekrar Dene</button></div>`;if(window.acilisBitir)setTimeout(window.acilisBitir,0)}else if(S.err)h+=`<div class="note warn">${esc(S.err)}</div>`;
  if(S.offline&&S.loaded)h+=`<button class="offl" data-act="retry">${SI.bulut}<span><b>Bağlantı Yok</b> · son görülen veriler</span><i>Yenile</i></button>`;
  if(!S.loaded&&!S.err)h+=ynIskelet();
  else if(S.loaded&&gated()&&!AUTH.ready&&LS.get("y_auth"))h+=ynIskelet();
  else if(S.loaded&&gated())h+=(document.body.classList.add("ynv"),ygVitrin());
  else if(S.loaded)h+=(ynPick()||(()=>""))();
  const v=$("#view");const tabI=t=>navL().findIndex(x=>x[0]===navOf(t));const chg=S._tab!==undefined&&S._tab!==S.tab;if(S._tab!==S.tab)useHit("tab:"+S.tab);{const sk=S.sheet&&S.sheet.type;if(sk&&sk!==S._shk)useHit("sheet:"+sk);S._shk=sk||null}const dir=tabI(S.tab)>=tabI(S._tab)?"r":"l";S._tab=S.tab;
  {const vk=S.tab+"|"+(S.view||"");const same=v.dataset.vk===vk;const need=same?Math.round(innerHeight-v.getBoundingClientRect().top):0;v.dataset.vk=vk;v.style.paddingBottom="";v.style.minHeight="";odakKoru(v,h,()=>keepX(v,()=>keepOpen(v,()=>{v.innerHTML=h})));if(same&&need>0){const hh=v.offsetHeight;if(need>hh){const pb=parseFloat(getComputedStyle(v).paddingBottom)||0;v.dataset.pb0=pb;v.style.paddingBottom=Math.round(pb+need-hh)+"px"}}}v.removeAttribute("aria-busy");phdRender();qkRender();onbBind();ldBind();
  if(chg&&!RM&&!document.documentElement.dataset.vtsabit)reveal(v);

  renderSheet();wakeSync();{const b=document.querySelector(".cup-br");if(b&&!b.dataset.sc){b.dataset.sc=1;const c=b.children[+b.dataset.cur||0];if(c&&+b.dataset.cur>0)b.scrollLeft=Math.max(0,c.offsetLeft-b.children[0].offsetLeft)}}
}
// yeniden çizimde açık <details> bölümlerini koru
function keepOpen(root,fn){if(!root)return fn();const open=new Set([...root.querySelectorAll("details[open]>summary")].map(x=>x.textContent.trim()));fn();
  if(open.size)root.querySelectorAll("details>summary").forEach(x=>{if(open.has(x.textContent.trim()))x.parentElement.open=true})}
// maç girişi, kadro kurma ve değerlendirme sırasında telefon ekranı kapanmasın
async function wakeSync(){const need=!!(S.admin&&(S.teams||(S.sheet&&["stats","eval"].includes(S.sheet.type))));
  try{if(need&&!S.wake&&navigator.wakeLock&&document.visibilityState==="visible"){S.wake=await navigator.wakeLock.request("screen");S.wake.addEventListener("release",()=>{S.wake=null})}
    else if(!need&&S.wake){const w=S.wake;S.wake=null;await w.release()}}catch(_){}}
const XS=".zhap,.pr-s,.ldx,.mtabs,.chips,.mzch,.oyt2,.scroll-x,.mzseg,.kchips,.vsel,.pmi,.pmt,.form-pick,.pv-tabs,.at-g";
// iOS: yazılan alan yeniden çizimde silinirse klavye kapanır ama üstündeki gri çubuk (oklar, onay) ekranda kalabiliyor.
// Sohbet alanları (data-kp) aynı kimlikle yeniden çiziliyorsa odak yenisine taşınır; öteki alanlar silinmeden önce düzgünce bırakılır.
function odakYazi(a){return !!a&&(a.tagName==="TEXTAREA"||(a.tagName==="INPUT"&&!["button","checkbox","radio","range","submit","reset","file","color","hidden"].includes((a.type||"").toLowerCase())))}
function odakKoru(kok,yeni,fn){const a=document.activeElement;if(!kok||!a||!kok.contains(a)||!odakYazi(a))return fn();const id=a.id;
  if(!(id&&a.dataset&&a.dataset.kp!=null&&typeof yeni==="string"&&yeni.indexOf('id="'+id+'"')>=0)){try{a.blur();getSelection().removeAllRanges()}catch(_){}return fn()}
  let s0=null,s1=null;try{s0=a.selectionStart;s1=a.selectionEnd}catch(_){}fn();const n=document.getElementById(id);
  if(n&&n!==a&&odakYazi(n)&&!n.disabled){try{n.focus({preventScroll:true})}catch(_){}try{if(s0!=null&&s1!=null&&n.value.length>=s1)n.setSelectionRange(s0,s1)}catch(_){}}}
function keepX(v,fn){const sx=[...v.querySelectorAll(XS)].map(e=>e.scrollLeft);fn();[...v.querySelectorAll(XS)].forEach((e,i)=>{if(sx[i])e.scrollLeft=sx[i]})}
function renderSheet(){
  const host=$("#modal");const html=S.sheet?(ynSheet()||(S.sheet?ynEskiSheet(sheetHtml()):"")):"";// yeni arayüzde kapatılan pencere ynSheet içinde silinir; silinen pencereyi okumaya çalışma
  if(!html){S.sheet=null;document.body.classList.remove("zsfn");{const a=document.activeElement;if(a&&host.contains(a)&&odakYazi(a))try{a.blur();getSelection().removeAllRanges()}catch(_){}}const bg=host.firstChild;if(bg&&!bg.classList.contains("out")){if(RM){host.innerHTML="";document.body.classList.remove("lock");return}bg.classList.add("out");document.body.classList.remove("lock");setTimeout(()=>{if(!S.sheet&&host.firstChild===bg)host.innerHTML=""},230)}return}
  if(host.firstChild&&host.firstChild.classList.contains("out")){host.innerHTML=""}
  let body=$("#sheetBody");
  if(!body){host.innerHTML=`<div class="sheet-bg" data-act="closeBg"><div class="sheet" role="dialog" aria-modal="true"><button class="grab" data-act="close" aria-label="Kapat"></button><div id="sheetBody"></div></div></div>`;body=$("#sheetBody");document.body.classList.add("lock")}
  const sk=S.sheet.type,pk=body.dataset.t;const sh=body.parentNode;
  if(pk&&pk!==sk&&!RM){body.classList.remove("shsw","shswb");void body.offsetWidth;body.classList.add(sk==="player"&&pk==="pedit"?"shswb":"shsw");sh.scrollTop=0}
  const same=pk===sk;const h0=same?sh.offsetHeight:0;if(!same)sh.style.minHeight="";body.dataset.t=sk;sh.classList.toggle("full",["player","pedit","cmp"].includes(sk));{const zf=ZSF[sk];sh.parentNode.classList.toggle("zsf",!!zf);document.body.classList.toggle("zsfn",zf===2);const gb=sh.querySelector(".grab");if(gb){if(zf)gb.removeAttribute("data-act");else gb.dataset.act="close"}}const st=sh.scrollTop;odakKoru(body,html,()=>keepX(body,()=>keepOpen(body,()=>{body.innerHTML=html})));if(same&&sh.offsetHeight<h0)sh.style.minHeight=h0+"px";if(sh.scrollTop!==st)sh.scrollTop=st;
  if(S.sheet&&S.sheet.type==="pm")ypZoom();
}
/* ================= Paylaşım merkezi ================= */
let IGH="Yelek";
const setBrand=()=>{IGH=S.settings.ig?"@"+S.settings.ig:(S.settings.group_name||"Yelek")};
const canPM=()=>true;
const IGLOGO=`<svg viewBox="0 0 512 512"><path d="M256 70l150 48v122c0 100-66 166-150 206C172 406 106 340 106 240V118z" fill="#37003C" stroke="#fff" stroke-width="18"/><path d="M186 176l70 92 70-92M256 268v96" fill="none" stroke="#fff" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/><circle cx="256" cy="128" r="16" fill="#0F7A45"/></svg>`;
const igDate=d=>{const x=new Date(d+"T12:00:00");return x.getDate()+" "+["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"][x.getMonth()]};
/* ===== Paylaşım paketi: 540×675 gönderi (hikâyede 540×960 çerçeve), 2 kat büyütülüp 1080 px kaydedilir =====
   Kural: içerik blokları (data-b) asla üst üste binmez; metinler kutusuna sığacak puntoya küçülür.
   Görsel kaydedilirken SVG'ler resim olarak çizildiği için SVG içinde CSS değişkeni ya da sınıf rengi kullanılmaz. */
// yeni sezon açılmış ama ilk maçı bitmemişse paylaşım görselleri biten sezonu gösterir
const hkSeason=()=>{const yr=yeniSez()?sonYr():curYr();return{yr,F:fin().filter(m=>+m.season===+yr).sort((a,b)=>matchTs(a)-matchTs(b))}};
const hkNext=()=>S.matches.filter(m=>m.state!=="bitti"&&!isExt(m)&&(m.team_a||[]).length&&(m.team_b||[]).length).sort((a,b)=>matchTs(a)-matchTs(b))[0];
const hkNextAny=()=>S.matches.filter(m=>m.state!=="bitti"&&!isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b))[0];
const hkWhen=m=>igDate(m.date)+(m.time?" · "+String(m.time).slice(0,5):"");

// çerçeve: üst bilgi, içerik alanı (hero), alt panel (pn), alt satır
// paylaşım görselinin konusuna göre çıkartma ikon: [anahtar kelimeler, ikon, renk]
const YP_IC=[[/asist/,"krampon","cyan"],[/değer|piyasa/,"para","gold"],[/maçın adamı|oyuncusu|zirve|yıldız/,"yildiz","gold"],[/seri|istikrar|kaçırmadı|form|üst üste/,"ates","orange"],[/kaleci|eldiven/,"eldiven","green"],[/veri|kondisyon/,"simsek","green"],[/kadro|haftanın takımı|en iyi yedi|transfer|katıldı|yelek/,"yelek","pink"],[/puan durumu|şampiyon|karne|sıralama/,"kupa","gold"],[/mevki|eşleşme|kafa kafaya|ikili|defans/,"kalkan","cyan"],[/kart|rozet/,"kart","pink"],[/gol|maç sonucu|kazandı|berabere|fark attı|maç günü/,"top","pink"]];


/* ================= maç önü ================= */
// ===== tahmin: sosyal ve yardımcılar =====
const betFollows=()=>(BET.feed&&BET.feed.f)||[];
// günün tahmini: makul oranlı 3 seçim
function betDailyLegs(bd){const me=myPid();const legs=[];const so=bd.markets.find(x=>x.k==="sonuc");
  if(so){const f=so.o.filter(o=>o.s!=="X").sort((a,b)=>a.odd-b.odd)[0];if(f)legs.push({k:"sonuc",s:f.s,l:"Maç sonucu · "+f.l,odd:f.odd})}
  const tl=["t125","t95","t155"].map(k=>bd.markets.find(x=>x.k===k)).filter(Boolean).flatMap(x=>x.o.map(o=>({k:x.k,s:o.s,l:x.t+" · "+o.l,odd:o.odd}))).filter(o=>o.odd>=1.5&&o.odd<=2.4).sort((a,b)=>a.odd-b.odd)[0];if(tl)legs.push(tl);
  let pb=null;for(const p of bd.players||[]){if(p.x||p.p===me)continue;for(const o of p.o)if(o.k.startsWith("g2:")&&o.odd>=1.35&&o.odd<=2.6&&(!pb||o.odd<pb.odd))pb={k:o.k,s:"e",l:nameOf(p.p)+" · "+o.l,odd:o.odd}}if(pb)legs.push(pb);
  return legs}
const betCopyOk=b=>{const m=betNext();return m&&b.m===m.id&&BET.board[m.id]&&BET.board[m.id].open};
const betDefAmt=()=>{try{return localStorage.getItem("y_bet_amt")||""}catch(_){return""}};
// ===== tahmin paylaşımları =====
const TAHMIN_PM=["tduel","kupon","oran","kimne","tuttu","tkup","tkral","ttab"];
const betCTitle=c=>(c.legs||[]).length>1?`Kombine · ${c.legs.length} seçim`:((c.legs||[])[0]?.l||"Tahmin");
function betMine(mid,z){const me=myPid();if(!me)return[];const L=BET.lists[me];if(!L){betLoad("list",me);return[]}return L.rows.filter(c=>c.m===mid&&(!z||c.z===z))}

/* ================= maç ================= */

/* ================= oyuncu ================= */
// kupa finali: şampiyon, finaldeki rakip, final skoru (şampiyonun gözünden), kupada oynadığı tur sayısı
function cupFinal(c){const w=c&&cupWin(c,"f");if(!w)return null;const n=cupN(c,"f");const k=cupSide(c,n,"a")===w?"a":"b";const o=cupSide(c,n,k==="a"?"b":"a");
  const fm=cupMatch(c,"f"),r=c.res.f||{};const sa=r.sa||"A",my=k==="a"?sa:(sa==="A"?"B":"A");
  const fs=r.hk?"Hükmen":fm&&fm.score_a!=null?(my==="A"?+fm.score_a+"–"+(+fm.score_b):+fm.score_b+"–"+(+fm.score_a))+(+fm.score_a===+fm.score_b?" pen.":""):"–";
  return{w,o,fs,n:c.nodes.filter(x=>cupSide(c,x,"a")===w||cupSide(c,x,"b")===w).length}}

/* ================= sezon ================= */
const fSz=F=>{const m=(F||[]).find(x=>x&&x.season!=null);return m?+m.season:curYr()};

const PM_ITEMS={
  once:[["kadro","Kadrolar Açıklandı"],["out","Kadro Dışı"]],
  mac:[["skor","Maç Sonucu"],["motm","Maçın Adamı"],["totw","Haftanın Takımı"],["fiy","Fiyasko"],["veri","Maçın Verileri"]],
  not:[["kadro","Not Karnesi"]],
  oyuncu:[["kart","Kartını Tanı"],["deger","Piyasa Değeri"],["seri","Seri"],["rozet","Rozetler"],["yeni","Aramıza Katıldı"],["dogum","Doğum Günü"]],
  sezon:[["tablo","Puan Durumu"],["mvp","Zirve Yarışı"],["golk","Gol Krallığı"],["asistk","Asist Krallığı"],["piyasa","Değeri Artanlar"],["yildiz","Yükselen Yıldız"],["yFV","Sezonun Golcüsü"],["yOS","Sezonun Maestrosu"],["yDF","Sezonun Duvarı"],["yKL","Sezonun Panteri"],["final","Sezon Finali"]],
  kupa:[["kura","Eşleşmeler"],["kmac","Bu Haftanın Kupa Maçı"],["kfinal","Kupa Finali"],["ksamp","Kupa Şampiyonu"]]};
function pmPlayers(){return S.players.filter(p=>!p.guest&&!p.archived).sort((a,b)=>a.name.localeCompare(b.name,"tr"))}
const pmNewest=()=>S.players.filter(p=>!p.guest&&!p.archived).sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")))[0];
// önizleme ekrana sığsın
function ypZoom(){const b=$("#pmPrev");if(!b)return;const el=b.firstElementChild;if(!el)return;const w=b.clientWidth-16;const z=Math.min(1,w/540);// hikâye önizlemesi gönderiyle aynı yükseklikte: biçim değişince düğmeler yerinde kalır
  el.style.zoom=(el.classList.contains("yp-story")?z*675/960:z).toFixed(3)}
function pmStep(d){const f=S.f.pm;if(!f||!S.sheet||S.sheet.type!=="pm")return;const L=(PM_ITEMS[f.tab]||[]).filter(x=>isMember()||!TAHMIN_PM.includes(x[0]));if(L.length<2)return;const i=Math.max(0,L.findIndex(x=>x[0]===f.item));f.item=L[(i+d+L.length)%L.length][0];render(true)}
// paylaşım: görseli sağa sola kaydırınca bir sonraki / önceki görsel gelir
{let x0=0,y0=0,on=0;document.addEventListener("touchstart",e=>{const p=e.target.closest&&e.target.closest("#modal .pmprev");on=p&&e.touches.length===1?1:0;if(on){x0=e.touches[0].clientX;y0=e.touches[0].clientY}},{passive:true});
 document.addEventListener("touchend",e=>{if(!on)return;on=0;const t=e.changedTouches[0];const dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)pmStep(dx<0?1:-1)},{passive:true})}
let _h2c=null;const h2c=()=>_h2c||(_h2c=new Promise((ok,no)=>{if(window.html2canvas)return ok(window.html2canvas);const s=document.createElement("script");s.src="vendor/html2canvas-1.4.1.min.js";s.onload=()=>ok(window.html2canvas);s.onerror=()=>{_h2c=null;no(new Error("yüklenemedi"))};document.head.appendChild(s)}));
function trUp(root){const L=[...root.querySelectorAll("*")].filter(e=>getComputedStyle(e).textTransform==="uppercase");L.forEach(e=>{for(const n of e.childNodes)if(n.nodeType===3)n.nodeValue=n.nodeValue.toLocaleUpperCase("tr")});L.forEach(e=>e.style.textTransform="none")}
const ypFonts=()=>Promise.race([Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'),document.fonts.load('700 12px Inter'),document.fonts.load('600 11px Inter')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});

/* ================= Paylaşım (yeni): 10 saniyelik hareketli video =================
   Tasarımlar canvas'a çizilir (1080×1920, Instagram hikâyesi). İçerik güvenli alanda: üst %14, alt %18 boş.
   Video: canvas.captureStream + MediaRecorder (mp4 destekliyse mp4, değilse webm). Fotoğraf sürümü yok. */
const PVR={al:"#FFC75C",r:"#FF6B6B",z:"#0F1220",k:"#171B2E",k2:"#1C2036",c:"#232841",c2:"#2A2F4A",y:"#F3F4FA",s:"#A9AEC6",a:"#8F8BFF",t:"#FF8A5C",n:"#7BE0B0",g:"#FFE3A8",gr:"#6E7391",ak:"#C5C9DE",m2:"#C9CCFF"};
const PV_T=10,PV_W=360,PV_H=640,PV_Y0=90,PV_Y1=521,PV_X=24;
const pvRgb=h=>{h=String(h).replace("#","");return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).join(",")};
const pvUp=t=>String(t==null?"":t).toLocaleUpperCase("tr");
const pvE=x=>{x=Math.min(1,Math.max(0,x));return 1-Math.pow(1-x,3)};
const pvF=(w,px)=>`${w} ${px}px Sora, system-ui, sans-serif`;
const pvN1=v=>fN1(v);
// metin: harf aralığı (ls, em cinsinden) elle; sığmazsa küçülür. y = taban çizgisi
function pvYaz(c,t,x,y,o){o=o||{};t=String(t==null?"":t);const w=o.w||700,ls=o.ls||0;let px=o.px||14;
  const olc=s=>{c.font=pvF(w,s);return c.measureText(t).width+ls*s*Math.max(0,[...t].length-1)};
  if(o.maxW)while(px>6&&olc(px)>o.maxW)px-=.5;const W=olc(px);c.font=pvF(w,px);c.fillStyle=o.renk||PVR.y;c.textBaseline="alphabetic";c.textAlign="left";
  let sx=o.hiza==="center"?x-W/2:o.hiza==="right"?x-W:x;
  if(!ls)c.fillText(t,sx,y);else for(const ch of t){c.fillText(ch,sx,y);sx+=c.measureText(ch).width+ls*px}
  return{w:W,px}}
function pvKutu(c,x,y,w,h,r,renk){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}c.fillStyle=renk;c.fill()}
// yumuşak ışık (20 Ara): uygulamadaki ortak kalıbın eğrisi, kenarda sert çizgi yok
const PV_YK=[[0,1],[.25,.78],[.45,.5],[.62,.27],[.78,.1],[.9,.03],[1,0]];
function pvIsikCiz(c,x,y,r,rgb,al){const g=c.createRadialGradient(x,y,0,x,y,r);PV_YK.forEach(([t,k])=>g.addColorStop(t*.75,`rgba(${rgb},${Math.round(al*k*1000)/1000})`));g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
// fotoğraf: daire içinde, kutuyu dolduracak biçimde, yüz üstte kalsın (uygulamadaki gibi %20)
const PV_IMG=new Map();
function pvFotoYukle(id){const u=id&&photoOf(id);if(!u)return Promise.resolve(null);if(PV_IMG.has(u))return PV_IMG.get(u);
  const p=new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=u});PV_IMG.set(u,p);return p}
function pvAv(c,im,cx,cy,r,o){o=o||{};c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.closePath();c.fillStyle=o.zemin||PVR.c2;c.fill();c.clip();
  if(im&&im.naturalWidth){const ar=im.naturalWidth/im.naturalHeight;let w=2*r,h=2*r;if(ar>1)w=h*ar;else h=w/ar;
    if(o.soluk)c.globalAlpha*=.8;c.drawImage(im,cx-w/2,cy-r,w,h)}
  else{c.fillStyle=PVR.gr;c.beginPath();c.arc(cx,cy-r*.16,r*.36,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(cx,cy+r*.8,r*.72,r*.56,0,0,Math.PI*2);c.fill()}
  c.restore();if(o.halka){c.beginPath();c.arc(cx,cy,r+(o.hk||3)/2,0,Math.PI*2);c.strokeStyle=o.halka;c.lineWidth=o.hk||3;c.stroke()}}
// sayarak gelen sayı
const pvSay=(v,tl,ond,gec)=>{const e=pvE((tl-(gec==null?.2:gec))/1.1);const x=v*e;return ond?pvN1(Math.round(x*10)/10):String(Math.round(x))};

/* ---- çizim: üst etiket, ışıklar, ortalanmış bloklar, alt imza ---- */
// d = {ey, eyR, br, isik:[{x,y,r,rgb,al}], sus(c,t), bloklar:[{h|dol, mt, ciz(c,x,y,w,tl)}]}
// o.fmt="gonderi": 4:5 gönderi (360×450); etiket ve imza kenarlara yaklaşır, bloklar sığacak kadar küçülür
// 21 Ara ortak dil imzası: MATCH DAY afişindeki çapraz ışık çizgisi, arka planda yumuşak; renkleri temadan mora
function pvImza(c,t,H0,renk){const e=pvE((t-.2)/.9);if(e<=0)return;const p1=[-10,H0*.86],p2=[PV_W+10,H0*.18];const q=[p1[0]+(p2[0]-p1[0])*e,p1[1]+(p2[1]-p1[1])*e];
  const lg=c.createLinearGradient(...p1,...p2);lg.addColorStop(0,"rgba(0,0,0,0)");lg.addColorStop(.25,renk);lg.addColorStop(.75,PVR.a);lg.addColorStop(1,"rgba(0,0,0,0)");
  c.save();c.globalAlpha=.38;c.strokeStyle=lg;c.lineWidth=2;c.shadowColor=renk;c.shadowBlur=16;c.beginPath();c.moveTo(...p1);c.lineTo(...q);c.stroke();c.restore()}
function pvCiz(c,d,t,o){o=o||{};PVS._o=o;const S3=o.olcek||3;const G4=o.fmt==="gonderi",H0=G4?450:PV_H,Y0=G4?36:PV_Y0,Y1=G4?426:(d.y1||PV_Y1),yk=H0/PV_H;c.setTransform(S3,0,0,S3,0,0);c.globalAlpha=1;c.fillStyle=PVR.z;c.fillRect(0,0,PV_W,H0);
  // arka plan: süzülen iki yumuşak ışık (10 sn boyunca hiç durmaz; metin okunur kalsın diye düşük parlaklık)
  {const vr=(d.isik&&d.isik[0]&&d.isik[0].rgb)||"255,138,92";const r2=vr==="143,139,255"?"123,224,176":vr;const u=t/PV_T*Math.PI*2,g=pvE(t/1.2);
   c.save();c.globalAlpha=g;pvIsikCiz(c,180+95*Math.cos(u),(210+120*Math.sin(u))*yk,250,"143,139,255",.34);pvIsikCiz(c,180-95*Math.cos(u*.8+1),(450-110*Math.sin(u*.8+1))*yk,240,r2,.3);c.restore()}
  for(const L of d.isik||[]){const e=pvE(t/1.4);const p=t>1.4?1+.06*Math.sin((t-1.4)/4*Math.PI*2):1;c.save();c.globalAlpha=e;pvIsikCiz(c,L.x,L.y*yk,L.r*(.7+.3*e)*p,L.rgb,L.al);c.restore()}
  if(d.sus&&d.ozel){c.save();d.sus(c,t);c.restore()}
  if(d.ozel){d.ciz(c,t,o);return}
  const a0=pvE(t/.7);c.globalAlpha=a0;
  // üst etiket: renkli kısa çizgi + yazı; alt imza: solda lig adı, sağda bağlam (hafta, sezon). "YELEK · YELEK HALI SAHA LİGİ" tekrarı yok
  pvKutu(c,PV_X,Y0+3.5,14,3,1.5,d.eyR||PVR.t);pvYaz(c,pvUp(d.ey),PV_X+22,Y0+8,{px:11,w:700,renk:d.eyR||PVR.t,ls:.18,maxW:PV_W-2*PV_X-22});
  pvYaz(c,pvUp((S.settings&&S.settings.group_name)||"Yelek"),PV_X,Y1,{px:10,w:700,renk:PVR.gr,ls:.2,maxW:200});
  if(d.br)pvYaz(c,pvUp(d.br),PV_W-PV_X,Y1,{px:10,w:700,renk:PVR.gr,ls:.2,hiza:"right",maxW:100});
  c.globalAlpha=1;
  const top=Y0+26,alt=Y1-26,H=alt-top,B=d.bloklar||[];
  const gap=B.reduce((s,b,i)=>s+(i?(b.mt==null?12:b.mt):0),0);const sabit=B.reduce((s,b)=>s+(b.dol?0:b.h),0);const dol=B.filter(b=>b.dol);
  const kalan=H-gap-sabit;dol.forEach(b=>b.hh=Math.max(b.dol,kalan/dol.length));B.forEach(b=>{if(!b.dol)b.hh=b.h});
  const tot=gap+B.reduce((s,b)=>s+b.hh,0);const k=Math.min(1,H/tot);
  // 21 Ara ortak dil: başlık her paylaşımda aynı yerde ve aynı boyda (üstte, sola yaslı); içerik kalan alanın ortasında, sığmazsa yalnız içerik küçülür
  const bs=B[0]&&B[0].bas&&B.length>1?1:0;
  const ciz1=(b,i,y)=>{const gec=.3+.28*i;const e=pvE((t-gec)/.8);if(e>0){c.save();c.globalAlpha=e;c.translate(0,(1-e)*16);b.ciz(c,PV_X,y,PV_W-2*PV_X,t-gec,b.hh);c.restore()}};
  // imza çizgisi yalnız boş yerlerden geçer: başlık, üst etiket, içerik ve alt imzanın altında kalır, hiçbir verinin üstüne gelmez
  const imza=R=>{c.save();c.beginPath();c.rect(0,0,PV_W,H0);R.forEach(([x,y,w,h])=>{c.rect(x+w,y,-w,h)});c.clip();if(!d.cizgisiz)pvImza(c,t,H0,d.eyR||PVR.t);if(d.sus){c.save();d.sus(c,t);c.restore()}c.restore()};
  const kenar=[[0,Y0-8,PV_W,22],[0,Y1-16,PV_W,22]];
  if(bs){const tH=B[0].hh,iM=B[1].mt==null?12:B[1].mt;const top2=top+tH+iM,H2=alt-top2,tot2=tot-tH-iM,k2=Math.min(1,H2/tot2);const cy0=top2+(H2-tot2*k2)/2;
    imza([...kenar,[0,top-6,PV_W,tH+12],[PV_X-10,cy0-10,PV_W-2*PV_X+20,tot2*k2+20]]);ciz1(B[0],0,top);
    c.save();c.translate(PV_W/2,cy0);c.scale(k2,k2);c.translate(-PV_W/2,0);let y=0;B.forEach((b,i)=>{if(!i)return;if(i>1)y+=(b.mt==null?12:b.mt);ciz1(b,i,y);y+=b.hh});c.restore()}
  else{imza([...kenar,[PV_X-10,top+(H-tot*k)/2-10,PV_W-2*PV_X+20,tot*k+20]]);c.save();c.translate(PV_W/2,top+(H-tot*k)/2);c.scale(k,k);c.translate(-PV_W/2,0);
    let y=0;B.forEach((b,i)=>{if(i)y+=(b.mt==null?12:b.mt);ciz1(b,i,y);y+=b.hh});c.restore()}
  if(!o.kayit&&t>9.3){c.globalAlpha=Math.min(1,(t-9.3)/.7);c.fillStyle=PVR.z;c.fillRect(0,0,PV_W,H0);c.globalAlpha=1}}

/* ---- yardımcı bloklar ---- */
const pvB={
  baslik:(t,o)=>{o=o||{};const L=String(t).split("\n");const px=o.px||48;const st=px*(L.length>1?1.12:.95);// iki satırda Türkçe büyük harf noktaları (İ, Ü) üst satıra değmesin
    const sol=o.hiza!=="center";// 21 Ara ortak dil: başlık sola yaslı, ikinci satır temanın renginde (MATCH DAY gibi)
    return{bas:1,h:(L.length-1)*st+px*.95+4,mt:o.mt,ciz:(c,x,y,w)=>{L.forEach((s,i)=>{const r=o.renk2&&i===L.length-1?o.renk2:(o.renk||PVR.y);pvYaz(c,pvUp(s),sol?x:x+w/2,y+px*.82+i*st,{px,w:800,renk:r,hiza:sol?"left":"center",maxW:w})})}}},
  yazi:(t,o)=>{o=o||{};const px=o.px||13;return{h:px*1.35,mt:o.mt,ciz:(c,x,y,w)=>pvYaz(c,t,o.hiza==="left"?x:x+w/2,y+px*1.02,{px,w:o.w||500,renk:o.renk||PVR.s,hiza:o.hiza==="left"?"left":"center",maxW:w,ls:o.ls||0})}},
  foto:(id,r,o)=>{o=o||{};return{h:2*r+8,mt:o.mt,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.15)/.8);const s=.6+.4*e;c.save();c.globalAlpha*=e;c.translate(x+w/2,y+r+4);c.scale(s,s);pvAv(c,PVS.im(id),0,0,r,o);c.restore()}}},
};

/* ---- veri: her paylaşımın tasarımı ---- */
// 20 Aralık: yeni tasarım dili. Her paylaşımda büyük başlık, seviye renkli halka fotoğraf, koyu kart + turuncu vurgu, tam tarih
const pvHafta=m=>{if(!m)return 0;const L=fin().filter(x=>yrOf(x)===yrOf(m)&&!isExt(x));const i=L.findIndex(x=>x.id===m.id);return i>=0?i+1:L.length+1};
const pvGA=(m,id)=>{const s=(m.stats||{})[id]||{};return{g:+s.g||0,a:+s.a||0}};
function pvSezonOy(id,F){let n=0,g=0,a=0,top=0,nn=0;F.forEach(m=>{const r=S.mInfo[m.id]?.pts?.[id];if(r){n++;g+=r.g||0;a+=r.a||0;if(r.pts!=null){top+=r.pts;nn++}}});return{n,g,a,ort:nn?top/nn:0}}
const pvKap=(m,k)=>{const c=k==="A"?m.cap_a:m.cap_b;return c&&P(c)?c:plOf(m,k)[0]};
// 21 Ara (Mihraç: kadroda güç 74-73, paylaşımda farklıydı): takım gücü uygulamadaki kadro ekranıyla aynı hesap (sumAvg: genel reyting ortalaması, aşağı yuvarlanmış)
function pvTakimGuc(m,k){const L=plOf(m,k);return L.length?sumAvg(L):0}
// seviye halkası: uygulamadaki renkler (Efsane turuncu ve parlar, Yıldız mor, Parlayan açık mor, Yükselen gri)
const PV_SEV={ikon:"#16C784",alt:"#FF8A5C",yes:"#8F8BFF",gum:"#C9CCFF",bro:"#5D6283"};
const pvSv=id=>{try{return fcSev(ovrOf(id))}catch(_){return"bro"}};
// tam tarih: "Pazartesi, 21 Aralık · 22:00" (kısaltma yok)
const pvTarih=m=>{if(!m||!m.date)return"";const d=parseYmd(m.date);return GUNLER[d.getDay()]+", "+d.getDate()+" "+AYLAR[d.getMonth()]+(m.time?" · "+String(m.time).slice(0,5):"")};
const pvSezon=()=>{try{return curYr()+". Sezon"}catch(_){return""}};
// halka fotoğraf: renk verilmezse seviye rengi; parla = arkasında ışık
function pvHalka(c,id,cx,cy,r,o){o=o||{};const sv=pvSv(id);const renk=o.renk||PV_SEV[sv];const parla=o.parla!=null?o.parla:(sv==="alt"||sv==="ikon");
  if(parla){const rgb=o.rgb||PV_RGB[sv]||"255,138,92";pvIsikCiz(c,cx,cy,r*2.3,rgb,.55)}
  pvAv(c,PVS.im(id),cx,cy,r,{zemin:o.zemin,soluk:o.soluk});const hr=r+(o.hk||Math.max(2.5,r*.07))/2+1.5;c.beginPath();c.arc(cx,cy,hr,0,Math.PI*2);c.strokeStyle=pvHalkaBoya(c,cx,cy,hr,renk,o.renk?null:PV_GEC[sv]);c.lineWidth=o.hk||Math.max(2.5,r*.07);c.stroke()}
// 21 Ara: seviye halkası iki tonlu geçiş (kartla aynı)
const PV_RGB={ikon:"22,199,132",alt:"255,138,92",yes:"143,139,255",gum:"201,204,255",bro:"110,115,145"};
const PV_GEC={ikon:["#0E9F6E","#9CF5C9"],alt:["#FF6A3D","#FFC29E"],yes:["#6F63FF","#C9C2FF"],gum:["#A9B0F5","#F2F3FF"],bro:["#474C6B","#A3A8C4"]};
function pvHalkaBoya(c,cx,cy,r,renk,g){if(!g)return renk;try{let k;if(c.createConicGradient){k=c.createConicGradient(Math.PI*200/180-Math.PI/2,cx,cy);[0,.25,.5,.75,1].forEach((t,i)=>k.addColorStop(t,g[i%2]))}else{k=c.createLinearGradient(cx-r,cy-r,cx+r,cy+r);k.addColorStop(0,g[0]);k.addColorStop(.5,g[1]);k.addColorStop(1,g[0])}return k}catch(_){return renk}}
// küçük hap: yazı + koyu zemin
function pvHap(c,t,x,y,o){o=o||{};const px=o.px||12;c.font=pvF(o.w||700,px);const w=c.measureText(t).width+px*1.8,h=px*2.1;const sx=o.hiza==="center"?x-w/2:o.hiza==="right"?x-w:x;
  pvKutu(c,sx,y,w,h,h/2,o.zemin||PVR.c);pvYaz(c,t,sx+px*.9,y+h*.68,{px,w:o.w||700,renk:o.renk||PVR.y});return w}
// sahada oyuncu: halka fotoğraf, altında ad; not varsa renkli hap; kaptan rozeti
function pvTok2(c,tk,x,y,w,h,tl,i,o){const e=pvE((tl-.3-i*.08)/.6);if(e<=0)return;const cx=x+tk.fx*w,cy=y+tk.fy*h;const r=o.r||19;
  c.save();c.globalAlpha*=e;c.translate(cx,cy);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,tk.id,0,-8,r,{renk:tk.halka,parla:!!tk.parla,rgb:tk.rgb,hk:2.5});
  if(tk.k){c.beginPath();c.arc(r*.72,-8-r*.72,7,0,Math.PI*2);c.fillStyle=PVR.g;c.fill();pvYaz(c,"K",r*.72,-8-r*.72+3.6,{px:9,w:800,renk:PVR.z,hiza:"center"})}
  pvYaz(c,firstName(nameOf(tk.id)),0,r+(o.px&&o.px<11?4.5:6),{px:o.px||11,w:700,hiza:"center",maxW:o.maxW||70});
  // maç notu: fotoğrafın sağ altında rozet (alt satırdaki oyuncuya değmez)
  if(tk.not!=null&&tk.not!==""){c.font=pvF(800,10);const nw=c.measureText(tk.not).width+10,bx=r*.55,by=-8+r*.5;pvKutu(c,bx-1.5,by-1.5,nw+3,18,9,PVR.z);pvKutu(c,bx,by,nw,15,7.5,tk.halka||PVR.c2);pvYaz(c,tk.not,bx+nw/2,by+11,{px:10,w:800,renk:tk.halka?PVR.z:PVR.y,hiza:"center"})}c.restore()}
// koyu saha: çim şeritleri, orta çizgi, ceza sahaları
function pvSaha2(c,x,y,w,h){c.save();c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,20);else c.rect(x,y,w,h);c.clip();c.fillStyle="#141831";c.fillRect(x,y,w,h);
  const n=8;for(let i=0;i<n;i+=2){c.fillStyle="#171C38";c.fillRect(x,y+h*i/n,w,h/n)}c.restore();
  c.strokeStyle="#2E3455";c.lineWidth=1.5;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,20);else c.rect(x,y,w,h);c.stroke();
  c.beginPath();c.moveTo(x,y+h/2);c.lineTo(x+w,y+h/2);c.stroke();c.beginPath();c.arc(x+w/2,y+h/2,Math.min(34,w*.1),0,Math.PI*2);c.stroke();
  const bw=w*.44,bh=h*.09;c.strokeRect(x+(w-bw)/2,y,bw,bh);c.strokeRect(x+(w-bw)/2,y+h-bh,bw,bh)}
const pvAyrac=(c,x,y,w)=>{c.fillStyle=PVR.c2;c.fillRect(x,y,w,1)};

const PV_EXK=[["ps","PK+"],["cl","ÇİZ"],["pm","PK-"],["pen","PK!"]];
let _pvOlc=null;const pvOlc=()=>_pvOlc||(_pvOlc=document.createElement("canvas").getContext("2d"));
// bir takımın olay satırları: yalnız katkı yapanlar; rakibin kendi kalesine attığı gol bu takımın sütununda
function pvOlaylar(m,k){const ok=k==="A"?"B":"A";const st=m.stats||{};const sat=[];
  plOf(m,k).forEach(id=>{const s=st[id]||{};const g=+s.g||0,pg=Math.min(+s.pg||0,g),a=+s.a||0;const L=[];if(g-pg)L.push(["G",g-pg]);if(pg)L.push(["P",pg]);if(a)L.push(["A",a]);PV_EXK.forEach(([x,k])=>{if(+s[x])L.push([k,+s[x]])});if(L.length)sat.push({id,L,s:(g*10+a+(+s.ps||0)+(+s.cl||0))})});
  plOf(m,ok).forEach(id=>{const og=+(st[id]||{}).og||0;if(og)sat.push({id,L:[["KK",og]],s:og*10-1,kk:1})});
  return sat.sort((x,y)=>y.s-x.s).slice(0,6)}
// maç sonucu: büyük başlık kazananı söyler; skor kartı; iki sütun olay satırları; maçın adamı ve maçın fiyaskosu
// 21 Ara (Mihraç, A seçildi): Maç sonucu yeni tasarım. Kutusuz: iki kaptan fotoğrafı arasında büyük skor, tarih, golcüler; Maçın adamı ve fiyasko yok (ayrı paylaşılıyor)
function pvSkorOrt(m){const sa=+m.score_a||0,sb=+m.score_b||0;const W=sa>sb?"A":sb>sa?"B":"";const rk=k=>k==="A"?PVR.t:PVR.a;const rgb=k=>k==="A"?"255,138,92":"143,139,255";
  return{sa,sb,W,rk,rgb,OA:pvOlaylar(m,"A"),OB:pvOlaylar(m,"B")}}
function pvSkor(m){const{sa,sb,W,rk,OA,OB}=pvSkorOrt(m);
  const gl=k=>{const ok=k==="A"?"B":"A",st=m.stats||{},G=[],As=[];plOf(m,k).forEach(id=>{const q=st[id]||{};const g=+q.g||0,a=+q.a||0;if(g)G.push({id,n:g,p:Math.min(+q.pg||0,g)});if(a)As.push({id,n:a})});
    plOf(m,ok).forEach(id=>{const og=+(st[id]||{}).og||0;if(og)G.push({id,n:og,kk:1})});G.sort((x,y)=>y.n-x.n||(x.kk?1:0)-(y.kk?1:0));As.sort((x,y)=>y.n-x.n);return{G,As}};
  const T={A:gl("A"),B:gl("B")},gr=Math.max(T.A.G.length,T.B.G.length),var_=T.A.As.length+T.B.As.length;
  // kalabalık maçta (5+ golcü) başlık ve skor biraz küçülür ki golcüler rahat sığsın; görsel bütün olarak küçülmez
  const z=gr<=4?1:.8;
  const bas=W?pvB.baslik(nmOf(m,W)+"\nkazandı",{px:Math.round(38*z),renk2:rk(W)}):pvB.baslik("Berabere",{px:Math.round(48*z),renk:PVR.g});
  const B=[bas,{h:112*z,mt:18*z,ciz:(c,x,y,w,tl)=>{[["A",x+w*.13],["B",x+w*.87]].forEach(([k,cx])=>{pvHalka(c,pvKap(m,k),cx,y+44*z,28*z,{renk:rk(k),parla:k===W,rgb:k==="A"?"255,138,92":"143,139,255",hk:3*z});
      pvYaz(c,pvUp(nmOf(m,k)),cx,y+96*z,{px:11,w:800,hiza:"center",maxW:90,renk:!W||k===W?PVR.y:PVR.s})});
    pvYaz(c,pvSay(sa,tl),x+w/2-16*z,y+66*z,{px:64*z,w:800,hiza:"right",renk:W==="B"?PVR.s:rk("A")});pvYaz(c,"–",x+w/2,y+58*z,{px:30*z,w:800,hiza:"center",renk:PVR.gr});
    pvYaz(c,pvSay(sb,tl),x+w/2+16*z,y+66*z,{px:64*z,w:800,renk:W==="A"?PVR.s:rk("B")});
    }}];
  // golcüler (Mihraç: "kalabalık maç kötü oldu, her senaryoya uygun format"): her takımın altında kendi sütunu, sol takım sola, sağ takım sağa yaslı.
  // Bir golcü bir satır (takım renginde nokta + ad + "×2", penaltı "P", kendi kalesine "KK" soluk); asistler sütunun altında tek, küçük, kayan satır.
  // Yazı boyu ve aralık satır sayısına göre kendiliğinden küçülür; 0-0'da bölüm hiç yok
  if(gr||var_){const px=gr<=3?14:gr<=5?13:12,lh=Math.round(px*1.8),cw=(312-24)/2;const cv=pvOlc();
    const asSat=L=>{if(!L.length)return[];const P=L.map(o=>firstName(nameOf(o.id))+(o.n>1?" "+o.n:""));cv.font=pvF(600,11);const out=[];let cur="Asist · ";P.forEach((t,i)=>{const nx=cur+(cur.endsWith("· ")?"":", ")+t;if(cv.measureText(nx).width>cw&&!cur.endsWith("· ")){out.push(cur);cur=t}else cur=nx});out.push(cur);return out.slice(0,2)};
    const AS={A:asSat(T.A.As),B:asSat(T.B.As)},ar=Math.max(AS.A.length,AS.B.length);
    B.push({h:gr*lh+(ar?(gr?8:0)+ar*16:0),mt:gr>5?10:16,ciz:(c,x,y,w,tl)=>{[["A",x,"left"],["B",x+w,"right"]].forEach(([k,ax,hz],j)=>{const sag=hz==="right";
      T[k].G.forEach((o,i)=>{const e=pvE((tl-.5-i*.08-j*.05)/.5);if(e<=0)return;const yy=y+i*lh+lh/2;c.save();c.globalAlpha*=e;
        const ek=(o.n>1?"×"+o.n:"")+(o.p?(o.n>1?" ":"")+"P":"")+(o.kk?"KK":"");c.font=pvF(800,px-1);const ew=ek?c.measureText(ek).width+6:0;
        c.font=pvF(700,px);let ad=shortName(nameOf(o.id));if(c.measureText(ad).width>cw-14-ew)ad=firstName(nameOf(o.id));const aw=Math.min(cw-14-ew,c.measureText(ad).width);
        const dx=sag?ax-4:ax+4;c.beginPath();c.arc(dx,yy-px*.32,3.5,0,Math.PI*2);c.fillStyle=o.kk?PVR.r:rk(k);c.fill();
        const nx=sag?ax-14-ew-aw:ax+14;pvYaz(c,ad,nx,yy,{px,w:700,renk:o.kk?PVR.s:PVR.y,maxW:cw-14-ew});
        if(ek)pvYaz(c,ek,nx+aw+6,yy,{px:px-1,w:800,renk:o.kk?PVR.r:o.p&&o.n===1?PVR.g:rk(k)});c.restore()});
      const ya=y+gr*lh+(gr?8:0);AS[k].forEach((t,i)=>{const e=pvE((tl-.9-i*.08)/.5);if(e<=0)return;c.save();c.globalAlpha*=e;pvYaz(c,t,ax,ya+i*16+11,{px:11,w:600,renk:PVR.s,hiza:hz,maxW:cw});c.restore()})})}})}
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),isik:[{x:70,y:330,r:220,rgb:"255,138,92",al:W==="B"?.18:.4},{x:290,y:330,r:220,rgb:"143,139,255",al:W==="A"?.18:.4}],ids:[pvKap(m,"A"),pvKap(m,"B"),...OA.map(o=>o.id),...OB.map(o=>o.id)],bloklar:B}}
function pvMotm(m){const inf=S.mInfo[m.id]||{pts:{}};const id=inf.motm;if(!id||!P(id))return null;const r=inf.pts[id];const{g,a}=pvGA(m,id);const v=m.vsum||{};
  const hap=[g?g+" gol":"",a?a+" asist":"",v._motm===id&&v._motmN&&v._n?v._motmN+"/"+v._n+" oy":""].filter(Boolean);
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:300,r:290,rgb:"123,224,176",al:.6}],ids:[id],bloklar:[
    pvB.baslik("Maçın\nadamı",{px:46,renk2:PVR.n}),
    {h:156,mt:18,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.15)/.8);c.save();c.globalAlpha*=e;c.translate(x+w/2,y+78);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,id,0,0,70,{renk:PVR.n,parla:true,rgb:"123,224,176",hk:4});c.restore()}},
    {h:38,mt:12,ciz:(c,x,y,w)=>pvYaz(c,pvUp(shortName(nameOf(id))),x+w/2,y+30,{px:30,w:800,hiza:"center",maxW:w})},
    {h:64,mt:2,ciz:(c,x,y,w,tl)=>{const n=r?pvSay(r.pts,tl,1):"–";c.font=pvF(800,56);const nw=c.measureText(n).width;c.font=pvF(700,12);const lw=c.measureText("MAÇ NOTU").width;const sx=x+w/2-(nw+10+lw)/2;
      pvYaz(c,n,sx,y+54,{px:56,w:800,renk:PVR.n});pvYaz(c,"MAÇ NOTU",sx+nw+10,y+52,{px:12,w:700,renk:PVR.s,ls:.1})}},
    ...(hap.length?[{h:28,mt:8,ciz:(c,x,y,w)=>{c.font=pvF(700,12);const ws=hap.map(t=>c.measureText(t).width+22);let sx=x+w/2-(ws.reduce((s,v)=>s+v,0)+8*(hap.length-1))/2;hap.forEach((t,i)=>{pvHap(c,t,sx,y,{px:12});sx+=ws[i]+8})}}]:[])]}}
function pvDizilis(ids,rol,y0,y1,ters){const R={KL:[],DF:[],OS:[],FV:[]};ids.forEach(id=>(R[rol(id)]||R.OS).push(id));
  const sira=ters?["KL","DF","OS","FV"]:["FV","OS","DF","KL"];const satir=[];
  sira.forEach(k=>{const L=R[k];if(!L.length)return;const n=Math.ceil(L.length/3),taban=Math.floor(L.length/n),fazla=L.length%n;let i=0;for(let r=0;r<n;r++){const b=taban+(r<fazla?1:0);satir.push(L.slice(i,i+b));i+=b}});
  const out=[];satir.forEach((L,ri)=>{const yy=satir.length>1?y0+(y1-y0)*ri/(satir.length-1):(y0+y1)/2;L.forEach((id,i)=>out.push({id,fx:(i+1)/(L.length+1),fy:yy,n:L.length}))});return out}
function pvTotw(m){const inf=S.mInfo[m.id]||{pts:{}};const T=(inf.totw||[]).filter(id=>P(id));if(!T.length)return null;const sl=inf.totw.slot||{};
  const toks=pvDizilis(T,id=>sl[id]||inf.pts[id]?.role||"OS",.11,.84);toks.forEach(t=>{const v=inf.pts[t.id]?.pts;t.not=v!=null?fN(v):"";t.halka=inf.motm===t.id?PVR.g:PV_SEV[pvSv(t.id)];t.parla=inf.motm===t.id;if(t.parla)t.rgb="255,228,168"});
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),ids:T,bloklar:[pvB.baslik("Haftanın\ntakımı",{px:40,renk2:PVR.a}),
    {dol:300,mt:14,ciz:(c,x,y,w,tl,h)=>{pvSaha2(c,x,y,w,h);toks.forEach((tk,i)=>pvTok2(c,tk,x,y,w,h,tl,i,{r:21,px:12,maxW:w/(tk.n+1)+18}))}}]}}
function pvFiy(m){const inf=S.mInfo[m.id]||{pts:{}};const id=inf.fiy;if(!id||!P(id))return null;const r=inf.pts[id];
  return{ey:pvHafta(m)+". hafta",eyR:PVR.r,br:pvSezon(),isik:[{x:330,y:560,r:260,rgb:"255,107,107",al:.35}],ids:[id],bloklar:[pvB.baslik("Haftanın\nfiyaskosu",{px:44,renk2:PVR.r}),
    {h:140,mt:24,ciz:(c,x,y,w)=>pvHalka(c,id,x+w/2,y+70,64,{renk:PVR.gr,parla:false,soluk:1,hk:3})},
    {h:34,mt:10,ciz:(c,x,y,w)=>pvYaz(c,pvUp(shortName(nameOf(id))),x+w/2,y+27,{px:28,w:800,hiza:"center",maxW:w})},
    {h:28,mt:6,ciz:(c,x,y,w)=>{if(r)pvHap(c,"maç notu "+fN(r.pts),x+w/2,y,{px:12,hiza:"center",renk:PVR.r})}},
    pvB.yazi("Haftaya rövanş var.",{px:13,renk:PVR.s,mt:12})]}}
// kadrolar: oyuncular maçın dizilişine (taktik) ve kayıtlı yerlerine göre; uygulamadaki saha görünümüyle aynı yerleşim (kale 0, savunma 1, ön libero 1,5, orta saha 2, on numara 2,5, forvet 3)
function pvKadroYer(m,k){const PS=posArr(m,k);const L=lineupOf(m,k).filter(Boolean);const ids=L.length?L:plOf(m,k);
  const H=ynHatlar(ids.map((_,i)=>PS[i]?PS[i][1]:54));
  return ids.map((id,i)=>{const sl=PS[i];const x=sl?8+sl[0]*.84:50;return{id,fx:x/100,r:H[i],t:k}})}
// iki takım yan yana, her biri kendi dikey sahasında: kale altta, forvet üstte; yerler uygulamadaki saha görünümüyle birebir (yana kaydırma yok)
// iki takım yan yana, her biri kendi dikey sahasında: kale altta, forvet üstte; yerler uygulamadaki saha görünümüyle birebir (yana kaydırma yok)
function pvKadro(m){if(!m||!(m.team_a||[]).length||!(m.team_b||[]).length)return null;const ga=pvTakimGuc(m,"A"),gb=pvTakimGuc(m,"B");
  const T={A:pvKadroYer(m,"A"),B:pvKadroYer(m,"B")},kap={A:m.cap_a,B:m.cap_b},renk={A:PVR.t,B:PVR.a},guc={A:ga,B:gb};
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),ids:[...T.A.map(t=>t.id),...T.B.map(t=>t.id)],bloklar:[
    pvB.baslik("Kadrolar\naçıklandı",{px:36,renk2:PVR.t}),
    // tarih küçük hap (kupa maçı gibi), büyük yazı değil
    {h:34,mt:10,ciz:(c,x,y,w)=>{const sw=(w-12)/2;["A","B"].forEach((k,j)=>{const sx=x+j*(sw+12);c.beginPath();c.arc(sx+5,y+9,4,0,Math.PI*2);c.fillStyle=renk[k];c.fill();
      pvYaz(c,pvUp(nmOf(m,k)),sx+14,y+13,{px:11,w:800,maxW:sw-16});pvYaz(c,formOf(m,k)+" · güç "+fN1(guc[k]),sx+14,y+29,{px:10,w:700,renk:renk[k],maxW:sw-16})})}},
    {dol:280,mt:8,ciz:(c,x,y,w,tl,h)=>{const sw=(w-12)/2;["A","B"].forEach((k,j)=>{const sx=x+j*(sw+12);pvSaha1(c,sx,y,sw,h);
      const alt=h-20,ust=24,ad=(alt-ust)/3;const L=T[k].map(t=>({...t,cy:alt-t.r*3*ad}));
      L.forEach((tk,i)=>{// aynı sıradaki en yakın komşuya göre ad genişliği
        const yak=L.filter(o=>o!==tk&&Math.abs(o.cy-tk.cy)<36&&o.r===tk.r).reduce((mn,o)=>Math.min(mn,Math.abs(o.fx-tk.fx)*sw),99);
        pvTok2(c,{...tk,halka:renk[k],k:tk.id===kap[k],fy:tk.cy/h},sx,y,sw,h,tl,i+j*.5,{r:12,px:9.5,maxW:Math.min(58,yak-4)})})})}}]}}
// tek takımlık dikey saha: kale altta
function pvSaha1(c,x,y,w,h){c.save();c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,16);else c.rect(x,y,w,h);c.clip();c.fillStyle="#141831";c.fillRect(x,y,w,h);
  for(let i=0;i<8;i+=2){c.fillStyle="#171C38";c.fillRect(x,y+h*i/8,w,h/8)}c.restore();c.strokeStyle="#2E3455";c.lineWidth=1.5;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,16);else c.rect(x,y,w,h);c.stroke();
  const bw=w*.5,bh=h*.08;c.strokeRect(x+(w-bw)/2,y+h-bh,bw,bh);c.beginPath();c.arc(x+w/2,y,w*.16,0,Math.PI);c.stroke()}
function pvTablo(){const{yr,F}=hkSeason();if(!F.length)return null;const L=ligTable(F).slice(0,10);if(!L.length)return null;const rh=27;const lid=L[0].id;
  return{ey:F.length+". hafta",eyR:PVR.a,br:pvSezon(),isik:[{x:180,y:150,r:260,rgb:"143,139,255",al:.4}],ids:L.map(o=>o.id),bloklar:[pvB.baslik("Puan\ndurumu",{px:42,renk2:PVR.a}),
    {h:16+L.length*rh,mt:16,ciz:(c,x,y,w,tl)=>{const cO=x+w-74,cA=x+w-42;pvYaz(c,"O",cO,y+10,{px:9,w:700,renk:PVR.gr,hiza:"center"});pvYaz(c,"AV",cA,y+10,{px:9,w:700,renk:PVR.gr,hiza:"center"});pvYaz(c,"P",x+w-8,y+10,{px:9,w:700,renk:PVR.gr,hiza:"right"});
      L.forEach((o,i)=>{const e=pvE((tl-.2-i*.1)/.6);if(e<=0)return;c.save();c.globalAlpha*=e;const yy=y+16+i*rh+(1-e)*10;
        if(i===0)pvKutu(c,x-8,yy,w+16,rh,12,"rgba(143,139,255,.2)");
        pvYaz(c,String(i+1),x+10,yy+18,{px:13,w:800,renk:i===0?PVR.a:PVR.s,hiza:"center"});pvHalka(c,o.id,x+38,yy+13.5,10,{parla:false,hk:2});
        pvYaz(c,shortName(nameOf(o.id)),x+58,yy+18,{px:13,w:i===0?800:600,maxW:cO-x-76});
        pvYaz(c,o.n!=null?String(o.n):"",cO,yy+18,{px:12,w:600,renk:PVR.s,hiza:"center"});pvYaz(c,o.av!=null?(o.av>0?"+":"")+o.av:"",cA,yy+18,{px:12,w:600,renk:PVR.s,hiza:"center"});
        pvYaz(c,pvSay(o.p,tl,0,.4+i*.1),x+w-8,yy+19,{px:15,w:800,renk:i===0?PVR.a:PVR.y,hiza:"right"});
        if(i&&i<L.length-1){c.fillStyle=PVR.c;c.fillRect(x,yy+rh-.5,w,1)}c.restore()})}}]}}
function pvKt(lab,id,deger,birim,renk,ond){return{h:74,mt:10,ciz:(c,x,y,w,tl)=>{pvKutu(c,x,y,w,74,18,PVR.k);c.save();pvKutu(c,x,y,w,74,18,"rgba(0,0,0,0)");c.clip();pvIsikCiz(c,x+w-34,y+44,120,pvRgb(renk),.42);c.restore();pvHalka(c,id,x+44,y+37,25,{parla:false,hk:2.5});
  pvYaz(c,pvUp(lab),x+82,y+31,{px:10,w:700,renk:renk,ls:.12,maxW:w-180});pvYaz(c,shortName(nameOf(id)),x+82,y+52,{px:16,w:700,maxW:w-180});
  const v=typeof deger==="number"?pvSay(deger,tl,ond):deger;pvYaz(c,v,x+w-16,y+44,{px:ond?28:36,w:800,renk,hiza:"right"});pvYaz(c,birim,x+w-16,y+60,{px:10,w:700,renk:PVR.s,hiza:"right"})}}}
function pvKrallar(){const{F}=hkSeason();if(!F.length)return null;const ag=yrAgg(F);const M=yelekAll(F).filter(o=>ypMv(o))[0];const B=[];
  if(ag.g)B.push(pvKt("Gol kralı",ag.g.id,ag.g.v,"gol",PVR.t));if(ag.a)B.push(pvKt("Asist kralı",ag.a.id,ag.a.v,"asist",PVR.a));if(M)B.push(pvKt("Sezonun oyuncusu",M.id,Math.round(M.tot*10)/10,"puan",PVR.al,1));
  if(!B.length)return null;B[0].mt=20;return{ey:pvSezon()+" · "+F.length+". hafta sonu",eyR:PVR.a,br:pvSezon(),isik:[{x:180,y:150,r:260,rgb:"143,139,255",al:.4}],ids:[ag.g&&ag.g.id,ag.a&&ag.a.id,M&&M.id],bloklar:[pvB.baslik("Sezonun\nkralları",{px:42,renk2:PVR.a}),...B]}}
// 21 Ara (Mihraç): mevki ödülleri akıllı paylaşım. Sezon sürerken "Yarış Sürüyor" (ilk üç, fark ve duruma göre slogan), sezon bitince "Belli Oldu".
// Adlar Mihraç'ın: Sezonun Kalecisi · Defansı · Orta Sahası · Forveti. Renkler mevki düzeninde: KL altın, DF yeşil, OS mor, FV turuncu
const PV_MK={KL:["Kalecisi",PVR.al,"255,199,92"],DF:["Defansı",PVR.n,"123,224,176"],OS:["Orta Sahası",PVR.a,"143,139,255"],FV:["Forveti",PVR.t,"255,138,92"]};
function pvMvDurum(k,F){F=F||hkSeason().F;if(!F.length)return null;const{yr}=hkSeason();const YR=yelekRace(F);const L=(YR[k]||[]).filter(x=>ypAday(YR,x));if(!L.length)return null;
  const bitti=F.length>=sLen()||(seasonDone(+yr)&&F.length>=hkSeason().F.length);const v=o=>ypVal(YR,o);const fark=L[1]?v(L[0])-v(L[1]):null;const kal=Math.max(0,sLen()-F.length);
  return{L,YR,v,fark,kal,bitti,n:F.length,bir:YR.c?"ort.":"puan"}}
function pvMvSlogan(D){const ad=firstName(nameOf(D.L[0].id)),f=D.fark;
  if(D.bitti)return f!=null&&f<.15?"Kıl Payı Kazandı":f!=null&&f>=1?"Tartışmasız Zirvede":"Sezonu Zirvede Bitirdi";
  if(f!=null&&f<.15)return"Nefes Nefese";if(D.kal<=2)return"Son Düzlüğe Girildi";if(f!=null&&f>=.6)return ad+" Kaçıyor";return"Yarış Kızışıyor"}
function pvMevki(k,F){const D=pvMvDurum(k,F);if(!D)return null;const[kel,renk,rgb]=PV_MK[k];const o=D.L[0];const fN=x=>(Math.round(x*10)/10).toFixed(1).replace(".",",");
  const ust=pvB.baslik("Sezonun\n"+kel,{px:kel.length>8?36:40,renk2:renk});
  // durum (Yarış Sürüyor / Belli Oldu) renkli hap, yanında akıllı slogan; tek satır
  const slog=t1=>({h:30,mt:12,ciz:(c,x,y,w)=>{c.font=pvF(700,13);const hw=c.measureText(pvUp(t1)).width+13*1.8;c.font=pvF(700,16);const sw2=c.measureText(pvMvSlogan(D)).width;const sx=x+w/2-(hw+10+sw2)/2;
    pvHap(c,pvUp(t1),sx,y+1,{px:13,renk,zemin:"rgba("+rgb+",.18)"});pvYaz(c,pvMvSlogan(D),sx+hw+10,y+20,{px:16,w:700,maxW:w-hw-10})}});
  if(D.bitti){const so=pvSezonOy(o.id,F||hkSeason().F);const ark=D.L.slice(1,3).map((x,i)=>(i+2)+". "+firstName(nameOf(x.id))).join("   ");
    return{ey:pvSezon()+" · Mevki ödülü",eyR:renk,br:pvSezon(),isik:[{x:180,y:330,r:300,rgb,al:.6}],ids:[o.id],bloklar:[ust,slog("Belli Oldu"),
      {h:132,mt:16,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.15)/.8);c.save();c.globalAlpha*=e;c.translate(x+w/2,y+66);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,o.id,0,0,60,{renk,parla:true,rgb,hk:4});c.restore()}},
      {h:32,mt:12,ciz:(c,x,y,w)=>pvYaz(c,pvUp(shortName(nameOf(o.id))),x+w/2,y+26,{px:28,w:800,hiza:"center",maxW:w})},
      {h:30,mt:6,ciz:(c,x,y,w,tl)=>{const P2=[[pvSay(D.v(o),tl,1)," "+D.bir],[pvSay(o.n,tl,0)," maç"]];let W=0;const ol=P2.map(([a,b])=>{c.font=pvF(800,26);const w1=c.measureText(a).width;c.font=pvF(500,14);const w2=c.measureText(b).width;W+=w1+w2;return[w1,w2]});W+=22;let sx=x+w/2-W/2;
        P2.forEach(([a,b],i)=>{pvYaz(c,a,sx,y+24,{px:26,w:800,renk});pvYaz(c,b,sx+ol[i][0],y+24,{px:14,w:500,renk:PVR.m2});sx+=ol[i][0]+ol[i][1]+22})}},
      ...(ark?[pvB.yazi(ark,{px:12,mt:16,renk:PVR.gr,w:700})]:[])]}}
  // yarış sürüyor: lider büyük, iki takipçi fark ile
  const T=D.L.slice(1,3);
  const lider={h:124,mt:14,ciz:(c,x,y,w,tl)=>{pvKutu(c,x,y,w,124,22,PVR.k);c.save();pvKutu(c,x,y,w,124,22,"rgba(0,0,0,0)");c.clip();pvIsikCiz(c,x+64,y+62,160,rgb,.5);c.restore();
    const e=pvE((tl-.2)/.7);c.save();c.globalAlpha*=e;pvHalka(c,o.id,x+64,y+62,44,{renk,parla:true,rgb,hk:3.5});c.restore();
    pvYaz(c,"LİDER",x+126,y+42,{px:11,w:700,renk,ls:.18});pvYaz(c,pvUp(shortName(nameOf(o.id))),x+126,y+68,{px:20,w:800,maxW:w-136});
    pvYaz(c,pvSay(D.v(o),tl,1),x+126,y+102,{px:28,w:800,renk});c.font=pvF(800,28);const vw=c.measureText(fN(D.v(o))).width;pvYaz(c," "+D.bir+" · "+o.n+" maç",x+126+vw,y+102,{px:13,w:600,renk:PVR.s})}};
  const sat=(p,i)=>({h:54,mt:8,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.5-i*.15)/.6);if(e<=0)return;c.save();c.globalAlpha*=e;pvKutu(c,x,y,w,54,18,PVR.k);
    pvYaz(c,String(i+2),x+20,y+33,{px:16,w:800,renk:PVR.gr,hiza:"center"});pvHalka(c,p.id,x+56,y+27,18,{parla:false,hk:2});
    pvYaz(c,shortName(nameOf(p.id)),x+84,y+33,{px:16,w:700,maxW:w-190});pvYaz(c,fN(D.v(p)),x+w-64,y+33,{px:18,w:800,hiza:"right"});
    pvYaz(c,"−"+fN(D.v(o)-D.v(p)),x+w-14,y+33,{px:13,w:700,renk:PVR.gr,hiza:"right"});c.restore()}});
  return{ey:D.n+". hafta · "+(D.kal?D.kal+" hafta kaldı":"Son hafta"),eyR:renk,br:pvSezon(),isik:[{x:180,y:300,r:300,rgb,al:.5}],ids:[o.id,...T.map(p=>p.id)],bloklar:[ust,slog("Yarış Sürüyor"),lider,...T.map(sat)]}}
function pvFinal(){const n=[...seasonsAll()].reverse().find(x=>seasonDone(x));if(n==null)return null;const w=seasonAwards(n);if(!w||!w.champ)return null;const F=fin().filter(m=>+m.season===n);const ag=yrAgg(F);
  const gol=F.reduce((s,m)=>s+(+m.score_a||0)+(+m.score_b||0),0);const so=pvSezonOy(w.champ.id,F);
  const kare=[["Maç",F.length,"",PVR.y],["Gol",gol,"",PVR.t],...(ag.g?[["Gol kralı",ag.g.v,shortName(nameOf(ag.g.id)),PVR.t]]:[]),...(ag.a?[["Asist kralı",ag.a.v,shortName(nameOf(ag.a.id)),PVR.a]]:[])];
  return{ey:n+". Sezon bitti",eyR:PVR.g,br:n+". Sezon",isik:[{x:180,y:250,r:300,rgb:"255,228,168",al:.45}],ids:[w.champ.id],bloklar:[pvB.baslik("Sezonun\nşampiyonu",{px:44,renk2:PVR.g}),
    {h:124,mt:16,ciz:(c,x,y,w2,tl)=>{const e=pvE((tl-.1)/.8);c.save();c.globalAlpha*=e;c.translate(x+w2/2,y+62);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,w.champ.id,0,0,56,{renk:PVR.g,parla:true,rgb:"255,228,168",hk:4});c.restore()}},
    {h:34,mt:12,ciz:(c,x,y,w2)=>pvYaz(c,pvUp(shortName(nameOf(w.champ.id))),x+w2/2,y+28,{px:30,w:800,hiza:"center",maxW:w2})},
    pvB.yazi(w.champ.p+" puan · "+so.n+" maç",{px:13,mt:4}),
    {h:74,mt:18,ciz:(c,x,y,w2,tl)=>{const g=8,cw=(w2-g*(kare.length-1))/kare.length;kare.forEach(([l,v,alt,renk],i)=>{const cx=x+i*(cw+g);pvKutu(c,cx,y,cw,74,16,PVR.k);
      pvYaz(c,pvUp(l),cx+cw/2,y+18,{px:9,w:700,renk:PVR.s,ls:.08,hiza:"center",maxW:cw-8});pvYaz(c,pvSay(v,tl,0,.3+i*.15),cx+cw/2,y+46,{px:24,w:800,renk,hiza:"center"});if(alt)pvYaz(c,alt,cx+cw/2,y+63,{px:9,w:600,renk:PVR.s,hiza:"center",maxW:cw-8})})}}]}}
const PV_SEVAD={ikon:"İKON",alt:"EFSANE",yes:"YILDIZ",gum:"PARLAYAN",bro:"YÜKSELEN"};
const pvMevkiAd=p=>{const e=eposOf(p);return(typeof EPOS!=="undefined"&&EPOS[e])?EPOS[e][1]:({KL:"Kaleci",DF:"Defans",OS:"Orta saha",FV:"Forvet"})[e]||e||""};
function pvKart(p){const o=ovrOf(p.id);const A=fcOzl(p.id).slice(0,6);const sv=pvSv(p.id),renk=PV_SEV[sv];const rgb=PV_RGB[sv]||"143,139,255";
  return{ey:"Kartını Tanı",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:300,r:300,rgb,al:.45}],ids:[p.id],bloklar:[{h:372,ciz:(c,x,y,w,tl)=>{pvKutu(c,x,y,w,372,26,PVR.k);c.save();c.beginPath();if(c.roundRect)c.roundRect(x,y,w,372,26);else c.rect(x,y,w,372);c.clip();pvIsikCiz(c,x+w/2,y+150,220,rgb,.55);c.restore();
    c.strokeStyle=renk;c.lineWidth=2.5;c.beginPath();if(c.roundRect)c.roundRect(x+1,y+1,w-2,370,25);else c.rect(x,y,w,372);c.stroke();
    pvYaz(c,pvSay(o,tl),x+22,y+70,{px:64,w:800,renk});pvYaz(c,eposOf(p),x+24,y+90,{px:13,w:800,ls:.14});
    pvHap(c,PV_SEVAD[sv],x+w-18,y+22,{px:11,hiza:"right",zemin:renk,renk:PVR.z});pvHap(c,fN1(mvOf(p.id))+" M€",x+w-18,y+54,{px:11,hiza:"right"});
    const e=pvE((tl-.4)/.8);c.save();c.globalAlpha*=e;c.translate(x+w/2,y+168);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,p.id,0,0,62,{parla:sv==="alt"||sv==="ikon",hk:3.5});c.restore();
    pvYaz(c,pvUp(shortName(p.name)),x+w/2,y+264,{px:26,w:800,hiza:"center",maxW:w-30});pvAyrac(c,x+24,y+280,w-48);
    const cw=(w-40)/3;A.forEach(([l,v],i)=>{const cx=x+20+(i%3)*cw+cw/2,cy=y+310+Math.floor(i/3)*40;pvYaz(c,pvSay(+v||0,tl,0,.6+i*.08),cx,cy,{px:20,w:800,hiza:"center"});pvYaz(c,l,cx,cy+14,{px:10,w:700,renk:PVR.s,hiza:"center",ls:.08})})}}]}}
function pvYeni(p){return{ey:"Yeni Oyuncu",eyR:PVR.n,br:pvSezon(),isik:[{x:180,y:300,r:280,rgb:"123,224,176",al:.45}],ids:[p.id],bloklar:[pvB.baslik("Aramıza\nhoş geldin",{px:44,renk2:PVR.n}),
  {h:160,mt:22,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.15)/.8);c.save();c.globalAlpha*=e;c.translate(x+w/2,y+80);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,p.id,0,0,72,{hk:4});c.restore()}},
  {h:32,mt:12,ciz:(c,x,y,w)=>pvYaz(c,pvUp(shortName(p.name)),x+w/2,y+26,{px:28,w:800,hiza:"center",maxW:w})},
  {h:28,mt:10,ciz:(c,x,y,w)=>{const L=[pvMevkiAd(p),ovrOf(p.id)+" reyting",fN1(mvOf(p.id))+" M€"].filter(Boolean);c.font=pvF(700,12);const ws=L.map(t=>c.measureText(t).width+22);let sx=x+w/2-(ws.reduce((s,v)=>s+v,0)+8*(L.length-1))/2;L.forEach((t,i)=>{pvHap(c,t,sx,y,{px:12});sx+=ws[i]+8})}}]}}
function pvDogum(p){const age=ageOf(p);const K=[[8,12,'#8F8BFF',20],[82,8,'#FF8A5C',-30],[70,22,'#7BE0B0',45],[15,34,'#FFE3A8',-15],[88,40,'#8F8BFF',60],[6,58,'#FF8A5C',10],[90,70,'#FFE3A8',-40],[40,6,'#7BE0B0',30],[58,16,'#FFE3A8',70],[28,74,'#8F8BFF',-60]];
  return{ey:"Doğum Günü",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:300,r:280,rgb:"255,138,92",al:.45}],ids:[p.id],sus:(c,t)=>{K.forEach(([x,y,renk,r],i)=>{const yy=(y/100*PV_H+t*14*(1+i%3))%PV_H;c.save();c.translate(x/100*PV_W,yy);c.rotate((r+t*40*(i%2?1:-1))*Math.PI/180);c.fillStyle=renk;c.fillRect(-3,-6,6,12);c.restore()})},
    bloklar:[pvB.baslik("İyi ki\ndoğdun",{px:48,renk2:PVR.t}),
    {h:156,mt:22,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.15)/.8);c.save();c.globalAlpha*=e;c.translate(x+w/2,y+78);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,p.id,0,0,70,{renk:PVR.t,parla:true,hk:4});c.restore()}},
    {h:32,mt:12,ciz:(c,x,y,w)=>pvYaz(c,pvUp(shortName(p.name)),x+w/2,y+26,{px:28,w:800,hiza:"center",maxW:w})},
    ...(age!=null?[{h:56,mt:4,ciz:(c,x,y,w,tl)=>{const n=pvSay(age,tl);c.font=pvF(800,52);const nw=c.measureText(n).width;c.font=pvF(700,14);const lw=c.measureText("YAŞINDA").width;const sx=x+w/2-(nw+10+lw)/2;pvYaz(c,n,sx,y+50,{px:52,w:800,renk:PVR.g});pvYaz(c,"YAŞINDA",sx+nw+10,y+48,{px:14,w:700,renk:PVR.s,ls:.1})}}]:[])]}}
// kupa: takım adı iki parça ("MİHRAÇ’IN" büyük, "TAKIMI" küçük); fotoğraf ve yazı asla üst üste gelmez
const pvKupaAd=id=>{const t=cupTakim(id);const m=t.match(/^(.*?)\s+(Takımı)$/);return m?[m[1],m[2]]:[t,""]};
function pvKupa(){const c=CUP();if(!c)return null;const om=openMatch();let n=(om&&cupOfMid(c,om.id))||cupNext(c);
  if(!n){const F=cupFinal(c);if(!F)return null;const w=F.w;const[a1,a2]=pvKupaAd(w);return{ey:"Yelek Kupası · Final",eyR:PVR.g,br:pvSezon(),isik:[{x:180,y:300,r:300,rgb:"255,228,168",al:.5}],ids:[w],bloklar:[pvB.baslik("Kupa\nşampiyonu",{px:46,renk2:PVR.g}),
    {h:176,mt:22,ciz:(c2,x,y,w2,tl)=>{const e=pvE((tl-.15)/.8);c2.save();c2.globalAlpha*=e;c2.translate(x+w2/2,y+88);c2.scale(.6+.4*e,.6+.4*e);pvHalka(c2,w,0,0,80,{renk:PVR.g,parla:true,rgb:"255,228,168",hk:4});c2.restore()}},
    {h:34,mt:12,ciz:(c2,x,y,w2)=>pvYaz(c2,pvUp(a1)+(a2?" "+pvUp(a2):""),x+w2/2,y+26,{px:24,w:800,hiza:"center",maxW:w2})},pvHap0("Final · "+F.fs)]}}
  const a=cupSide(c,n,"a"),b=cupSide(c,n,"b");if(!a||!b)return null;const m=cupMatch(c,n.id);const RN=(typeof CUP_RN!=="undefined"&&CUP_RN[n.r])||"Kupa";
  return{ey:"Yelek Kupası",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:300,r:300,rgb:"255,138,92",al:.45}],ids:[a,b],bloklar:[pvB.baslik(RN+"\nkupa maçı",{px:42,renk2:PVR.t}),
    {h:172,mt:22,ciz:(c2,x,y,w,tl)=>{const cw=w/2;[[a,x+cw/2,0],[b,x+cw+cw/2,1]].forEach(([id,cx,i])=>{const e=pvE((tl-.2-i*.2)/.7);if(e<=0)return;const[a1,a2]=pvKupaAd(id);c2.save();c2.globalAlpha*=e;c2.translate((1-e)*(i?18:-18),0);
        pvHalka(c2,id,cx,y+52,46,{renk:i?PVR.a:PVR.t,parla:true,rgb:i?"143,139,255":"255,138,92",hk:3.5});pvYaz(c2,pvUp(a1),cx,y+136,{px:18,w:800,hiza:"center",maxW:cw-12});pvYaz(c2,pvUp(a2),cx,y+156,{px:11,w:700,renk:PVR.s,hiza:"center",ls:.16});c2.restore()});
      const e=pvE((tl-.6)/.5);c2.save();c2.globalAlpha*=e;c2.beginPath();c2.arc(x+w/2,y+52,20,0,Math.PI*2);c2.fillStyle=PVR.z;c2.fill();c2.strokeStyle=PVR.t;c2.lineWidth=2;c2.stroke();pvYaz(c2,"VS",x+w/2,y+57.5,{px:15,w:800,renk:PVR.t,hiza:"center"});c2.restore()}},
    ...(m?[{h:58,mt:18,ciz:(c2,x,y,w)=>{pvKutu(c2,x+20,y,w-40,58,18,PVR.k);const tar=pvTarih(m).split(" · ");pvYaz(c2,tar[0],x+w/2,y+24,{px:15,w:800,hiza:"center",maxW:w-60});pvYaz(c2,tar[1]?"Saat "+tar[1]:"",x+w/2,y+44,{px:12,w:600,renk:PVR.t,hiza:"center"})}}]:[])]}}
const pvHap0=t=>({h:30,mt:8,ciz:(c,x,y,w)=>pvHap(c,t,x+w/2,y,{px:12,hiza:"center"})});
function pvKura(){const c=CUP();if(!c)return null;const nx=cupNext(c);const om=openMatch();const cur=om&&cupOfMid(c,om.id);const r0=(cur||nx||{r:1}).r;
  const L=c.order.map(id=>cupN(c,id)).filter(n=>n&&n.r===r0);if(!L.length)return null;const RN=(typeof CUP_RN!=="undefined"&&CUP_RN[r0])||"";const ids=[];
  const ad=(n,k)=>{const p=cupSide(c,n,k);if(p){ids.push(p);return pvKupaAd(p)}if(k==="b"&&!n.b)return["Bay","tur atladı"];return[String(cupAd(c,n,k)).replace(/&[^;]+;/g,"'"),""]};
  const S2=L.map(n=>({a:cupSide(c,n,"a"),b:cupSide(c,n,"b"),A:ad(n,"a"),B:ad(n,"b")}));const rh=S2.length>5?46:56;
  return{ey:"Yelek Kupası"+(RN?" · "+RN:""),eyR:PVR.t,br:pvSezon(),isik:[{x:300,y:110,r:280,rgb:"255,138,92",al:.4}],ids,bloklar:[pvB.baslik("Kura\nçekildi",{px:46,renk2:PVR.t}),
    pvB.yazi(RN?RN+" eşleşmeleri":"Eşleşmeler",{px:13,mt:6}),
    {h:S2.length*(rh+8)-8,mt:18,ciz:(c2,x,y,w,tl)=>S2.forEach((s,i)=>{const e=pvE((tl-.2-i*.15)/.6);if(e<=0)return;c2.save();c2.globalAlpha*=e;const yy=y+i*(rh+8)+(1-e)*10;pvKutu(c2,x,yy,w,rh,18,PVR.k);
      const r=rh*.3,orta=x+w/2,cy=yy+rh/2,yaz=w/2-22-(2*r+20);// yazı alanı: fotoğraf ile VS arasında, ikisine de değmez
      const yan=(id,[t1,t2],sag)=>{const fx=sag?x+w-12-r:x+12+r;if(id)pvHalka(c2,id,fx,cy,r,{parla:false,hk:2});const tx=id?(sag?fx-r-10:fx+r+10):(sag?x+w-16:x+16);const hz=sag?"right":"left";
        pvYaz(c2,t1,tx,cy+(t2?-1:5),{px:14,w:800,renk:id?PVR.y:PVR.gr,hiza:hz,maxW:id?yaz:yaz+2*r+10});if(t2)pvYaz(c2,pvUp(t2),tx,cy+13,{px:9,w:700,renk:id?PVR.s:PVR.gr,hiza:hz,ls:.14})};
      yan(s.a,s.A,0);yan(s.b,s.B,1);c2.beginPath();c2.arc(orta,cy,13,0,Math.PI*2);c2.fillStyle=PVR.z;c2.fill();c2.strokeStyle="rgba(255,138,92,.6)";c2.lineWidth=1.5;c2.stroke();pvYaz(c2,"VS",orta,cy+3.5,{px:9,w:800,renk:PVR.t,hiza:"center"});c2.restore()})}]}}

// ---- yeni paylaşımlar (20 Aralık): kupa maçı sonucu, kupa ağacı, haftanın golü, maçın verileri, gol ve asist yarışı ----
// kupa maçında taraf: a/b oyuncusu ve o tarafın skoru
const pvKupaSk=(c,id,k)=>{const m=cupMatch(c,id),r=(c.res||{})[id]||{};if(!m||m.score_a==null)return null;const sa=r.sa||"A";const my=k==="a"?sa:(sa==="A"?"B":"A");return my==="A"?+m.score_a||0:+m.score_b||0};
// en son biten kupa maçı
function pvKupaSonuc(){const c=CUP();if(!c)return null;let n=null,ts=-1;c.order.forEach(id=>{if(!cupWinK(c,id))return;const m=cupMatch(c,id);const t=m?matchTs(m):0;if(t>=ts){ts=t;n=cupN(c,id)}});if(!n)return null;
  const r=c.res[n.id]||{},wk=cupWinK(c,n.id),w=cupSide(c,n,wk),l=cupSide(c,n,wk==="a"?"b":"a");if(!w||!l)return null;const RN=(typeof CUP_RN!=="undefined"&&CUP_RN[n.r])||"";
  const sw=pvKupaSk(c,n.id,wk),sl=pvKupaSk(c,n.id,wk==="a"?"b":"a");const pen=!r.hk&&sw!=null&&sw===sl;const nasil=r.hk?"Hükmen":pen?"Penaltılarla":"";
  const w1=firstName(nameOf(w));const son=n.r===4;const KR=son?PVR.g:PVR.t,KRG=son?"255,228,168":"255,138,92";
  // sıradaki tur ve rakip
  const nn=c.nodes.find(x=>(x.a&&x.a.w===n.id)||(x.b&&x.b.w===n.id));let sira="";if(nn){const ok=nn.a&&nn.a.w===n.id?"b":"a";const o=cupSide(c,nn,ok);const RN2=(typeof CUP_RN!=="undefined"&&CUP_RN[nn.r])||"";sira=RN2+(o?" · rakip "+cupTakim(o):"")}
  const bas=son?pvB.baslik("Kupa\nşampiyonu",{px:44,renk2:PVR.g}):pvB.baslik(w1+"\n"+(n.r===3?"finalde":"tur atladı"),{px:40,renk2:KR});
  return{ey:"Yelek Kupası · "+RN,eyR:KR,br:pvSezon(),isik:[{x:180,y:300,r:300,rgb:KRG,al:.45}],ids:[w,l],bloklar:[bas,
    {h:196,mt:22,ciz:(c2,x,y,w2,tl)=>{pvKutu(c2,x,y,w2,196,22,PVR.k);const cw=w2/2;
      [[w,x+cw/2,KR,true,sw],[l,x+cw+cw/2,PVR.gr,false,sl]].forEach(([id,cx,renk,kaz,sk])=>{const[a1,a2]=pvKupaAd(id);
        pvHalka(c2,id,cx,y+58,40,{renk,parla:kaz,rgb:KRG,soluk:!kaz,hk:3.5});pvYaz(c2,pvUp(a1),cx,y+122,{px:15,w:800,hiza:"center",maxW:cw-16,renk:kaz?PVR.y:PVR.s});pvYaz(c2,pvUp(a2),cx,y+138,{px:9,w:700,renk:kaz?PVR.s:PVR.gr,hiza:"center",ls:.16});
        pvYaz(c2,sk==null?"–":pvSay(sk,tl),cx,y+180,{px:34,w:800,hiza:"center",renk:kaz?PVR.y:PVR.s})});
      pvYaz(c2,"–",x+cw,y+174,{px:22,w:800,hiza:"center",renk:PVR.gr})}},
    ...(nasil?[pvHap0(nasil)]:[]),
    ...(sira&&!son?[{h:30,mt:12,ciz:(c2,x,y,w2)=>pvHap(c2,"Sıradaki: "+sira,x+w2/2,y,{px:12,hiza:"center",renk:PVR.t})}]:[])]}}
// kupa ağacı (23 Ara, Mihraç): kupadan haftalık tek paylaşım; "daha anlaşılır olmalı" dedi → uygulamadaki Kupa > Ağaç düzeni (ykAgac) tek karede.
// Soldan sağa 1. Tur, 2. Tur, Yarı Final, Final; her maç bir kutu, iki satır ad ve skor, eşleşme sırası ve bağlantılar kupa kaydından. Bu haftanın maçı turuncu (final altın),
// kazanan parlak, elenen soluk, altında "Penaltılarla" ya da "Hükmen"; 2. turu atlayanın yolunda "Bay". Videoda son kazananın çizgisi canlı uzar, adı sonraki kutuya yazılır
function pvAgacVeri(c){const F=cupN(c,"f");if(!F)return null;const kid=(n,k)=>{const q=n&&n[k];return q&&q.w?cupN(c,q.w):null},Y={},N=[];let i=0;
  // satır sırası uygulamadaki gibi finalden geriye; her kutu geldiği maçların ortasında
  const gez=n=>{const L=["a","b"].map(k=>kid(n,k)).filter(Boolean).map(gez);Y[n.id]=L.length?L.reduce((x,z)=>x+z,0)/L.length:i++;N.push(n);return Y[n.id]};gez(F);
  const biten=c.order.filter(id=>cupWinK(c,id)),son=biten[biten.length-1]||null;
  // bu hafta: açık maçın eşleşmesi, sonucu belliyse sıradaki; penaltısı girilmemiş eşleşme varsa o bekler
  const om=openMatch();let cur=om&&cupOfMid(c,om.id);if(!cur||cupWinK(c,cur.id))cur=cupNext(c)||c.order.map(id=>cupN(c,id)).find(n=>n&&!cupWinK(c,n.id)&&cupSide(c,n,"a")&&cupSide(c,n,"b"))||null;
  const el={};biten.forEach(id=>{const n=cupN(c,id),l=cupSide(c,n,cupWinK(c,id)==="a"?"b":"a");if(l)el[l]=id});
  const B=N.map(n=>{const wk=cupWinK(c,n.id),r=(c.res||{})[n.id]||{},yan=k=>{const p=cupSide(c,n,k),q=kid(n,k);return{p,sk:wk&&!r.hk?pvKupaSk(c,n.id,k):null,kimden:q?q.id:null,aday:!p&&q?[cupSide(c,q,"a"),cupSide(c,q,"b")].filter(Boolean):[]}};
    const a=yan("a"),b=yan("b");return{id:n.id,r:n.r,s:Y[n.id],wk,a,b,not:!wk?"":r.hk?"Hükmen":a.sk!=null&&a.sk===b.sk?"Penaltılarla":""}});
  return{B,n:i,son,cur,el,w:cupWin(c,"f")}}
function pvKupaAgac(){const c=CUP();if(!c)return null;const D=pvAgacVeri(c);if(!D)return null;const{B,n,son,cur,el,w}=D;
  const altin=!!w||!!(cur&&cur.r===4),TR=altin?PVR.al:PVR.t,TRG=altin?"255,199,92":"255,138,92",TRZ=altin?"#322B1E":"#36251F",KZ=PVR.n;
  const ids=[...new Set(B.flatMap(o=>[o.a.p,o.b.p]).filter(Boolean))],ad0=sahaAd(ids);
  const RN=w?"Şampiyon "+ad0(w):cur?CUP_RN[cur.r]||"":"";const kisa=t=>{const a=t.split(/\s+/);return a.length>1?a[0]+" "+a[a.length-1][0]+".":t};
  const BW=76,GX=12,GW=4*BW+3*GX,T0=1.6,T1=2.5;// T0–T1: son kazananın çizgisi uzar
  const ciz=(g,x0,y0,w0,tl,H)=>{const ox=x0+(w0-GW)/2,bs=20,p=(H-bs)/n,dar=p<38,sh=Math.min(17,(p-(dar?10.5:16))/2),BH=2*sh,X=r=>ox+(r-1)*(BW+GX),Yc=o=>y0+bs+p*(o.s+.5)-4,px=Math.min(11.5,sh-(dar?2.4:3.2));// kutular arası boşluk altındaki notu alır, not sonraki kutuya değmez
    const by=id=>B.find(o=>o.id===id),ea=pvE((tl-T0)/(T1-T0)),eb=pvE((tl-T1+.1)/.4),e0=pvE(tl/.6),curE=pvE((tl-(son?T1:.6))/.5),nab=.5+.5*Math.sin(tl*2.6);
    // tur başlıkları: bu haftanın turu renkli
    [1,2,3,4].forEach(r=>{g.save();g.globalAlpha*=e0;pvYaz(g,pvUp(CUP_RN[r]),X(r)+BW/2,y0+9,{px:9.5,w:800,hiza:"center",ls:.06,maxW:BW,renk:cur&&cur.r===r?TR:w&&r===4?PVR.al:PVR.s});g.restore()});
    // bağlantılar: her maçtan kazananın gideceği kutuya. Kazanan belli olunca yeşil, sonra elendiyse soluk
    const yol=(P,e,renk,kal,isik)=>{if(e<=0)return;const u=P.reduce((q,b,i)=>q+(i?Math.abs(b[0]-P[i-1][0])+Math.abs(b[1]-P[i-1][1]):0),0);g.save();g.strokeStyle=renk;g.lineWidth=kal;g.lineJoin="round";if(isik){g.shadowColor=renk;g.shadowBlur=isik}if(e<1)g.setLineDash([u*e,u+4]);
      g.beginPath();g.moveTo(...P[0]);for(let i=1;i<P.length;i++)g.lineTo(...P[i]);g.stroke();g.restore()};
    const bag=[];B.forEach(o=>["a","b"].forEach(k=>{const q=by(o[k].kimden);if(!q)return;const x1=X(q.r)+BW,x2=X(o.r),xm=x2-GX/2;bag.push({q,o,k,P:Yc(q)===Yc(o)?[[x1,Yc(q)],[x2,Yc(o)]]:[[x1,Yc(q)],[xm,Yc(q)],[xm,Yc(o)],[x2,Yc(o)]]})}));
    bag.forEach(s=>yol(s.P,e0,"#3A4168",1.5));
    bag.filter(s=>s.q.wk).forEach(s=>{const kp=s.o[s.k].p,sn=s.q.id===son;g.save();if(el[kp])g.globalAlpha*=el[kp]===son?1-.6*ea:.4;yol(s.P,sn?ea:pvE((tl-.4)/.5),w&&kp===w?PVR.al:KZ,2,sn?8:0);g.restore()});
    // 2. turu oynamadan geçen eşleşmenin yolu
    bag.filter(s=>s.o.r-s.q.r>1).forEach(s=>{const bx=X(s.q.r+1)+BW/2,yb=Yc(s.q);g.save();g.globalAlpha*=e0;pvKutu(g,bx-17,yb-8.5,34,17,8.5,"#2A3050");pvYaz(g,"Bay",bx,yb+3.8,{px:10.5,w:700,hiza:"center",renk:PVR.ak});g.restore()});
    // maç kutuları
    B.forEach((o,i)=>{const e=pvE((tl-.1-(o.r-1)*.15)/.5);if(e<=0)return;const bx=X(o.r),yc=Yc(o),yt=yc-BH/2,on=cur&&cur.id===o.id&&!w,fn=w&&o.r===4;g.save();g.globalAlpha*=e;
      g.save();if(on){g.shadowColor=TR;g.shadowBlur=(8+8*nab)*curE}else if(fn){g.shadowColor=PVR.al;g.shadowBlur=12}pvKutu(g,bx,yt,BW,BH,9,on?TRZ:fn?"#322B1E":PVR.k);g.restore();
      g.lineWidth=on||fn?1.8:1;g.strokeStyle=on?TR:fn?PVR.al:"#2F3658";g.beginPath();if(g.roundRect)g.roundRect(bx,yt,BW,BH,9);else g.rect(bx,yt,BW,BH);g.stroke();
      g.fillStyle=on?"rgba(255,255,255,.14)":"#262C49";g.fillRect(bx+7,yc-.5,BW-14,1);
      ["a","b"].forEach((k,j)=>{const q=o[k],yy=yt+sh*(j+.5)+px*.36,sn=o.id===son,gel=q.kimden===son&&!!son;const W=o.wk===k,L=o.wk&&!W;
        // sonuç yeni açılıyorsa: çizgi uzarken skor görünür, kaybeden solar; kazananın adı sonraki kutuya sonra yazılır
        if(q.p&&(!gel||eb>0)){g.save();if(gel)g.globalAlpha*=eb;if(L)g.globalAlpha*=sn?1-.58*ea:.42;const s2=q.sk!=null?String(q.sk):"";const mw=BW-14-(s2?s2.length*8+3:0);let t=ad0(q.p);g.font=pvF(W?800:700,px-1);if(g.measureText(t).width>mw)t=kisa(t);
          pvYaz(g,t,bx+7,yy,{px,w:W?800:700,maxW:mw,renk:on?TR:fn&&W?PVR.al:PVR.y});if(s2){g.save();if(sn)g.globalAlpha*=ea;pvYaz(g,s2,bx+BW-7,yy,{px:px+.5,w:800,hiza:"right",renk:fn&&W?PVR.al:W?KZ:PVR.y});g.restore()}g.restore()}
        if(!q.p||gel&&eb<1){// belli değil: 1. turdan gelecekse iki aday, daha uzaksa hangi turun galibi
          g.save();if(q.p)g.globalAlpha*=1-eb;const A=q.aday.length===2?q.aday:gel&&by(son)?[by(son).a.p,by(son).b.p]:null,q2=by(q.kimden);
          g.font=pvF(600,7.2);let at=A?A.map(z=>kisa(ad0(z))).join(" / "):"";if(g.measureText(at).width>BW-13)at=A.map(z=>firstName(nameOf(z))).join(" / ");if(A&&q2&&q2.r===1)pvYaz(g,at,bx+7,yy-.6,{px:8.5,w:600,maxW:BW-13,renk:PVR.s});
          else pvYaz(g,q2?(q2.r===3?"Yarı final":q2.r+". tur")+" galibi":"",bx+7,yy-.4,{px:8.5,w:600,maxW:BW-13,renk:PVR.gr});g.restore()}});
      if(o.not){g.save();if(o.id===son)g.globalAlpha*=ea;pvYaz(g,o.not,bx+7,yt+BH+(dar?5.7:7.3),{px:dar?6.4:7.6,w:700,renk:PVR.ak,maxW:BW-10});g.restore()}g.restore()});
    // sağ altta boş kalan yerde: bu haftanın iki kaptanı ya da şampiyon
    const alt=Math.max(...B.filter(o=>o.r>=3).map(o=>Yc(o)))+BH/2+13,kx=X(3),kw=2*BW+GX,kh=y0+H-2-alt;
    if(kh>40&&(cur||w)){const e=w?pvE((tl-(son==="f"?T1:.8))/.6):curE;if(e>0){g.save();g.globalAlpha*=e;pvKutu(g,kx,alt,kw,kh,14,TRZ);g.save();pvKutu(g,kx,alt,kw,kh,14,"rgba(0,0,0,0)");g.clip();pvIsikCiz(g,kx+kw/2,alt+kh,kw*.7,TRG,.4);g.restore();const cy=alt+kh/2,mx=kx+kw/2;
        if(w){const R=Math.min(24,kh/2-6);pvHalka(g,w,kx+14+R,cy,R,{renk:PVR.al,parla:true,rgb:"255,199,92",hk:2.5});const tx=kx+26+2*R,tw=kx+kw-10-tx;pvYaz(g,"ŞAMPİYON",tx,cy-5,{px:9,w:800,renk:PVR.al,ls:.12,maxW:tw});pvYaz(g,ad0(w),tx,cy+14,{px:18,w:800,maxW:tw})}
        else{const R=Math.min(18,(kh-20)/2),ph=cy-6.5;[["a",kx+31],["b",kx+kw-31]].forEach(([k,fx])=>{const id=cupSide(c,cur,k);if(!id)return;pvHalka(g,id,fx,ph,R,{renk:TR,parla:false,hk:2});pvYaz(g,ad0(id),fx,ph+R+13,{px:10.5,w:800,hiza:"center",maxW:56})});
          pvYaz(g,cur.r===4?"FİNAL":"BU HAFTA",mx,ph-5,{px:8.5,w:800,hiza:"center",renk:TR,maxW:46});pvYaz(g,"VS",mx,ph+13,{px:15,w:800,hiza:"center"})}g.restore()}}};
  return{ey:"Yelek Kupası",eyR:TR,br:pvSezon(),y1:548,cizgisiz:true,agac:D,isik:[{x:180,y:330,r:260,rgb:TRG,al:altin?.34:.22}],ids,bloklar:[pvB.baslik("Kupa ağacı\n"+RN,{px:32,renk2:TR}),{dol:236,mt:10,ciz}]}}
// haftanın golü: oylamayla seçilen gol; oy sayısı ve maçtaki golleri
function pvHgol(m){const inf=S.mInfo[m.id]||{};const id=inf.gol;if(!id||!P(id))return null;const{g}=pvGA(m,id);const v=m.vsum||{};
  const hap=[g?"bu maçta "+g+" gol":"",v._gol===id&&v._golN&&v._n?v._golN+"/"+v._n+" oy":""].filter(Boolean);
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:300,r:290,rgb:"255,138,92",al:.6}],ids:[id],bloklar:[pvB.baslik("Haftanın\ngolü",{px:46,renk2:PVR.t}),
    {h:156,mt:22,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.15)/.8);c.save();c.globalAlpha*=e;c.translate(x+w/2,y+78);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,id,0,0,70,{renk:PVR.t,parla:true,rgb:"255,138,92",hk:4});c.restore()}},
    {h:38,mt:12,ciz:(c,x,y,w)=>pvYaz(c,pvUp(shortName(nameOf(id))),x+w/2,y+30,{px:30,w:800,hiza:"center",maxW:w})},
    ...(hap.length?[{h:28,mt:8,ciz:(c,x,y,w)=>{c.font=pvF(700,12);const ws=hap.map(t=>c.measureText(t).width+22);let sx=x+w/2-(ws.reduce((s,v)=>s+v,0)+8*(hap.length-1))/2;hap.forEach((t,i)=>{pvHap(c,t,sx,y,{px:12});sx+=ws[i]+8})}}]:[])]}}
// maçın verileri (Akıllı Saha): her ölçüde maçın en iyisi
const PV_VERI=[["km","En Çok Koşan","km"],["ps","En İyi Pasör","isabetli pas"],["tk","En Çok Top Kapma","top kapma"],["pa","En Çok Pas Arası","pas arası"]];
function pvVeriM(m){const L=plAll(m).filter(id=>trkOf(m,id));if(!L.length)return null;const K=[];
  PV_VERI.forEach(([k,lab,bir])=>{const o=trkEn(m,k);if(o)K.push({k,lab,bir,id:o.id,v:o.v,ad:trkEnAd(o,i=>shortName(nameOf(i)))})});if(!K.length)return null;const Q=K.slice(0,4);
  const top=k=>plOf(m,k).reduce((s,id)=>{const t=trkOf(m,id);return s+(t&&+t.km||0)},0);const ka=top("A"),kb=top("B");
  return{ey:pvHafta(m)+". hafta · Akıllı Saha",eyR:PVR.n,br:pvSezon(),isik:[{x:180,y:300,r:290,rgb:"123,224,176",al:.45}],ids:Q.map(x=>x.id),bloklar:[pvB.baslik("Maçın\nverileri",{px:44,renk2:PVR.n}),
    {h:Math.ceil(Q.length/2)*136-10,mt:20,ciz:(c,x,y,w,tl)=>{const cw0=(w-10)/2;Q.forEach((q,i)=>{const e=pvE((tl-.3-i*.15)/.6);if(e<=0)return;c.save();c.globalAlpha*=e;const tek=Q.length%2&&i===Q.length-1,cw=tek?w:cw0,cx=x+(i%2)*(cw0+10),cy=y+Math.floor(i/2)*136;
      pvKutu(c,cx,cy,cw,126,18,PVR.k);pvHalka(c,q.id,cx+30,cy+32,18,{parla:false,hk:2.2});pvYaz(c,q.ad,cx+56,cy+37,{px:12,w:700,maxW:cw-62});
      pvYaz(c,pvUp(q.lab),cx+14,cy+72,{px:9,w:800,renk:PVR.n,ls:.1,maxW:cw-20});const pz=Math.min(1,pvE((tl-.4-i*.15)/1)),tq=q.k==="ps"&&trkOf(m,q.id);const t=tq?Math.round(psAc(tq)*pz)+"/"+tq.pas:fTrk(q.k,q.v*pz);pvYaz(c,t,cx+14,cy+106,{px:28,w:800,maxW:cw-60});
      c.font=pvF(800,28);const tw=Math.min(c.measureText(t).width,cw-60);pvYaz(c,q.bir,cx+18+tw,cy+104,{px:10,w:700,renk:PVR.s});c.restore()})}},
    ...(ka&&kb?[{h:30,mt:14,ciz:(c,x,y,w)=>pvHap(c,"Takım koşusu: "+nmOf(m,"A")+" "+fN1(ka)+" km · "+nmOf(m,"B")+" "+fN1(kb)+" km",x+w/2,y,{px:11,hiza:"center",renk:PVR.ak})}]:[])]}}
// gol ve asist krallığı yarışı: sezonun ilk 5'i, çubuklarla
function pvYaris(t){const{F}=hkSeason();if(!F.length)return null;const top={},mac={};F.forEach(m=>plAll(m).forEach(id=>{if(!P(id)||P(id).guest)return;mac[id]=(mac[id]||0)+1;const s=(m.stats||{})[id]||{};top[id]=(top[id]||0)+(+(t==="g"?s.g:s.a)||0)}));
  const L=Object.keys(top).filter(id=>top[id]>0).sort((a,b)=>top[b]-top[a]||mac[b]-mac[a]).slice(0,5);if(!L.length)return null;const mx=top[L[0]];const renk=t==="g"?PVR.t:PVR.a;
  return{ey:F.length+". hafta",eyR:renk,br:pvSezon(),isik:[{x:180,y:160,r:280,rgb:t==="g"?"255,138,92":"143,139,255",al:.45}],ids:L,bloklar:[pvB.baslik((t==="g"?"Gol":"Asist")+" krallığı\nyarışı",{px:40,renk2:renk}),
    {h:L.length*48-8,mt:20,ciz:(c,x,y,w,tl)=>L.forEach((id,i)=>{const e=pvE((tl-.3-i*.12)/.6);if(e<=0)return;c.save();c.globalAlpha*=e;const yy=y+i*48;
      pvKutu(c,x,yy,w,40,14,i===0?"rgba("+(t==="g"?"255,138,92":"143,139,255")+",.16)":PVR.k);pvYaz(c,String(i+1),x+16,yy+25,{px:13,w:800,renk:i===0?renk:PVR.s,hiza:"center"});
      pvHalka(c,id,x+46,yy+20,13,{parla:false,hk:2});pvYaz(c,shortName(nameOf(id)),x+68,yy+25,{px:13,w:700,maxW:110});
      const bx=x+186,bw=w-186-44,f=top[id]/mx*pvE((tl-.5-i*.1)/1);pvKutu(c,bx,yy+16,bw,8,4,PVR.c);if(f>0)pvKutu(c,bx,yy+16,Math.max(8,bw*f),8,4,renk);
      pvYaz(c,pvSay(top[id],tl,0,.5+i*.1),x+w-14,yy+26,{px:16,w:800,renk:i===0?renk:PVR.y,hiza:"right"});c.restore()})},
    pvB.yazi(t==="g"?"Sezon Boyunca Atılan Goller":"Sezon Boyunca Yapılan Asistler",{px:11,renk:PVR.gr,mt:12})]}}

/* ---- liste ve durum ---- */
// ---- maç önü (20 Aralık · paylaşım planı): Maç günü afişi, Gözler onda, Kafa kafaya ----
// gün sözü: "Bu akşam", "Bugün", "Yarın" ya da gün adı
function pvGunSoz(m){const d=parseYmd(m.date),b=new Date();b.setHours(0,0,0,0);d.setHours(0,0,0,0);const n=Math.round((d-b)/864e5);const sa=+String(m.time||"21:00").split(":")[0];
  return n===0?(sa>=17?"Bu Akşam":"Bugün"):n===1?"Yarın":GUNLER[d.getDay()]}
const pvTam=m=>m&&(m.team_a||[]).length&&(m.team_b||[]).length;
// MATCH DAY afişi (Mihraç): çapraz çizgi ekranı ikiye böler, turuncu takım soldan, mor takım sağdan gelir, eşit yerde durur; MATCH DAY sol üstte.
// Yalnız saat ve saha yazar (simge yok), tarih ve gün yazmaz. Diğer oyuncular en altta soluk tek satır, takım gücü yanında.
function pvAfisSaha(){const f=String((S.settings&&S.settings.field_name)||"").trim();if(!f)return"";return /saha/i.test(f)?f:f+" Halı Saha"}
function pvAfisAlt(c,m,X,y,w,tl,ar){ar=ar||34;[["A",PVR.t],["B",PVR.a]].forEach(([k,r],i)=>{const e=pvE((tl-1.2-i*.15)/.6);if(e<=0)return;const yy=y+i*ar;c.save();c.globalAlpha*=e;
  c.beginPath();c.arc(X+4,yy-4,3.5,0,Math.PI*2);c.fillStyle=r;c.fill();
  pvYaz(c,pvUp(nmOf(m,k)),X+14,yy,{px:10,w:800,maxW:w*.6});pvYaz(c,"Takım gücü "+fN1(pvTakimGuc(m,k)),X+w,yy,{px:10,w:700,renk:r,hiza:"right"});
  const dig=plOf(m,k).filter(id=>id&&P(id)&&id!==pvKap(m,k)).map(id=>firstName(nameOf(id))).join(" · ");
  pvYaz(c,dig,X+14,yy+(ar<34?13:15),{px:ar<34?9:9.5,w:600,renk:PVR.gr,maxW:w-14});c.restore()})}
function pvAfis(m){if(!pvTam(m))return null;return{ozel:true,ids:[...plOf(m,"A"),...plOf(m,"B")],ciz:(c,t,o)=>{const G=o&&o.fmt==="gonderi",H=G?450:PV_H,W=PV_W,kA=pvKap(m,"A"),kB=pvKap(m,"B");
  // ayna düzeni: turuncu kaptan sol yarıda soldan, mor kaptan sağ yarıda sağdan gelir; ikisi aynı boyda, aynı yükseklikte, ortaya eşit uzaklıkta.
  // çapraz çizgi tam ortadan, iki fotoğrafın arasından geçer; ekranı sol (turuncu) ve sağ (mor) diye böler. Hikâye ve gönderi (4:5) ayrı ölçülü.
  const L=G?{yu:28,bp:38,bs:38,cy:232,R:54,d:80,l0:138,l1:312,ty:340,al:H*.84,ar:28,br:H-12}:{yu:PV_Y0+3,bp:46,bs:46,cy:330,R:62,d:90,l0:192,l1:438,ty:478,al:H*.845,ar:34,br:H-28};
  const cx=W/2,cy=L.cy,eg=-.36,xA=y=>cx+eg*(y-cy);// çizginin y'deki x'i
  const g=pvE(t/.8);
  const yari=k=>{c.beginPath();if(k==="A"){c.moveTo(0,0);c.lineTo(xA(0),0);c.lineTo(xA(H),H);c.lineTo(0,H)}else{c.moveTo(xA(0),0);c.lineTo(W,0);c.lineTo(W,H);c.lineTo(xA(H),H)}c.closePath()};
  c.save();yari("A");c.clip();c.fillStyle="rgba(255,138,92,"+(.06*g)+")";c.fillRect(0,0,W,H);pvIsikCiz(c,cx-L.d,cy,280,"255,138,92",.5*g);c.restore();
  c.save();yari("B");c.clip();c.fillStyle="rgba(143,139,255,"+(.06*g)+")";c.fillRect(0,0,W,H);pvIsikCiz(c,cx+L.d,cy,280,"143,139,255",.5*g);c.restore();
  const q1=[xA(L.l1),L.l1],q0=[xA(L.l0),L.l0],e0=pvE((t-.2)/.7);
  const lg=c.createLinearGradient(...q1,...q0);lg.addColorStop(0,"rgba(255,138,92,0)");lg.addColorStop(.12,"rgba(255,138,92,1)");lg.addColorStop(.5,"rgba(255,232,180,1)");lg.addColorStop(.88,"rgba(143,139,255,1)");lg.addColorStop(1,"rgba(143,139,255,0)");
  c.save();c.shadowColor="rgba(255,199,92,.7)";c.shadowBlur=14;c.strokeStyle=lg;c.lineWidth=3;c.beginPath();c.moveTo(...q1);c.lineTo(q1[0]+(q0[0]-q1[0])*e0,q1[1]+(q0[1]-q1[1])*e0);c.stroke();c.restore();
  // sol üst: hafta ve MATCH DAY (Mihraç: eski yerinde)
  const Yu=L.yu;pvKutu(c,PV_X,Yu+.5,14,3,1.5,PVR.t);pvYaz(c,pvUp(pvHafta(m)+". hafta"),PV_X+22,Yu+5,{px:11,w:700,renk:PVR.t,ls:.18});
  const eT=pvE((t-.1)/.6);c.save();c.globalAlpha=eT;pvYaz(c,"MATCH",PV_X,Yu+L.bp+6,{px:L.bs,w:800});pvYaz(c,"DAY",PV_X,Yu+2*L.bp+6,{px:L.bs,w:800,renk:PVR.t});c.restore();
  const eA=pvE((t-.4)/.8),eB=pvE((t-.4)/.8),R=L.R;
  c.save();c.globalAlpha=eA;pvHalka(c,kA,cx-L.d-(1-eA)*170,cy,R,{renk:PVR.t,parla:true,rgb:"255,138,92",hk:3.5});c.restore();
  c.save();c.globalAlpha=eB;pvHalka(c,kB,cx+L.d+(1-eB)*170,cy,R,{renk:PVR.a,parla:true,rgb:"143,139,255",hk:3.5});c.restore();
  const eV=pvE((t-1)/.5),vr=G?19:21;c.save();c.globalAlpha=eV;c.beginPath();c.arc(cx,cy,vr,0,Math.PI*2);c.fillStyle=PVR.z;c.fill();c.lineWidth=2;c.strokeStyle=PVR.g;c.stroke();pvYaz(c,"VS",cx,cy+5,{px:G?14:15,w:800,hiza:"center",renk:PVR.g});c.restore();
  const sh=pvAfisSaha();c.save();c.globalAlpha=eV;pvYaz(c,String(m.time||"21:00").slice(0,5),cx,L.ty,{px:G?30:38,w:800,renk:PVR.g,hiza:"center"});
  if(sh)pvYaz(c,pvUp(sh),cx,L.ty+(G?18:22),{px:10,w:700,renk:PVR.ak,ls:.12,hiza:"center",maxW:W-2*PV_X});c.restore();
  pvAfisAlt(c,m,PV_X,L.al,W-2*PV_X,t,L.ar);
  pvYaz(c,pvUp((S.settings&&S.settings.group_name)||"Yelek"),PV_X,L.br,{px:10,w:700,renk:PVR.gr,ls:.2,maxW:200});pvYaz(c,pvUp(pvSezon()),W-PV_X,L.br,{px:10,w:700,renk:PVR.gr,ls:.2,hiza:"right",maxW:100})}}}
// gözler onda: maç kadrosunda son 3 maçı en iyi giden oyuncu (gol, asist, not). Uygun kimse yoksa paylaşım çıkmaz
function pvGozFor(id){const L=fin().filter(x=>S.mInfo[x.id]&&S.mInfo[x.id].pts&&S.mInfo[x.id].pts[id]).slice(-3);let g=0,a=0,t=0,nn=0;
  L.forEach(x=>{const r=S.mInfo[x.id].pts[id];g+=r.g||0;a+=r.a||0;if(r.pts!=null){t+=r.pts;nn++}});return{n:L.length,g,a,ort:nn?t/nn:0}}
function pvGozSec(m){let en=null;["A","B"].forEach(k=>plOf(m,k).forEach(id=>{if(!P(id)||P(id).guest)return;const s=pvGozFor(id);if(s.n<2||(s.g+s.a<2&&s.ort<7.5))return;
  const pu=s.g*2+s.a+s.ort/5;if(!en||pu>en.pu)en={id,k,pu,...s}}));return en}
function pvGozler(m){if(!pvTam(m))return null;const o=pvGozSec(m);if(!o)return null;const renk=o.k==="A"?PVR.t:PVR.a,rgb=o.k==="A"?"255,138,92":"143,139,255";
  const K=[[o.g,"gol",0],[o.a,"asist",0],[o.ort,"ort. not",1]];
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:230,r:280,rgb,al:.42}],ids:[o.id],bloklar:[
    pvB.baslik("Gözler\nonda",{px:46,renk2:PVR.t}),
    {h:156,mt:14,ciz:(c,x,y,w,tl)=>{const e=pvE((tl-.1)/.8);c.save();c.globalAlpha*=e;c.translate(x+w/2,y+78);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,o.id,0,0,70,{renk,parla:true,rgb,hk:4});c.restore()}},
    {h:40,mt:12,ciz:(c,x,y,w)=>pvYaz(c,pvUp(shortName(nameOf(o.id))),x+w/2,y+32,{px:34,w:800,hiza:"center",maxW:w})},
    pvB.yazi("Son "+o.n+" maçında",{px:12,mt:2}),
    {h:84,mt:12,ciz:(c,x,y,w,tl)=>{const cw=(w-20)/3;K.forEach(([v,l,ond],i)=>{const cx=x+i*(cw+10);pvKutu(c,cx,y,cw,84,16,"rgba(23,27,46,.9)");
      pvYaz(c,pvSay(v,tl,ond,.3+i*.15),cx+cw/2,y+46,{px:28,w:800,renk:v?[PVR.t,PVR.a,PVR.y][i]:PVR.y,hiza:"center"});pvYaz(c,l,cx+cw/2,y+68,{px:10,w:600,renk:PVR.s,hiza:"center"})})}},
    {h:24,mt:14,ciz:(c,x,y,w)=>pvHap(c,pvGunSoz(m)+" · "+nmOf(m,o.k),x+w/2,y,{px:11,hiza:"center",renk:PVR.ak})}]}}
// form durumu (21 Ara, Mihraç): oyuncuların son 3 maçının not ortalaması (S.stats form, Oyuncular > Sırala > Form ile aynı), takımda formu olanların ortalaması
function pvTakimForm(m,k){const V=plOf(m,k).filter(id=>P(id)&&!P(id).guest).map(id=>S.stats[id]&&S.stats[id].form).filter(v=>v!=null&&isFinite(v));return V.length?V.reduce((s,v)=>s+v,0)/V.length:null}
// son 5 maç (21 Ara, Mihraç: önce 3, sonra 5; "sadece Emin'le Yunus'u baz al, diğerlerini katmadan"): yalnız takım kaptanının kendi son 5 maçının sonucu (G/B/M)
function pvTakimGBM(m,k){const o={G:0,B:0,M:0,n:0};[pvKap(m,k)].filter(id=>id&&P(id)).forEach(id=>{const H=((S.stats[id]||{}).hist||[]).filter(h=>h.r&&h.r.res).slice(-5);H.forEach(h=>{if(o[h.r.res]!=null){o[h.r.res]++;o.n++}})});return o.n?o:null}
// 21 Ara 14:19 (Mihraç): Maçın adamı yerine Yunus ve Emin'in son 5 maçının reyting notu ortalaması (yalnız kaptan)
function pvKapNot(m,k){const id=pvKap(m,k);if(!id||!P(id))return null;const H=((S.stats[id]||{}).hist||[]).filter(h=>h.r&&h.r.pts!=null&&isFinite(h.r.pts)).slice(-5);return H.length?H.reduce((q,h)=>q+h.r.pts,0)/H.length:null}
// haftanın maçı (21 Ara, Mihraç): cumartesi kadrolardan hemen önce. İki kaptan, VS, takım adları; altında gün, saat, saha; kupa haftasıysa tur. Kadro yok
function pvVsBlok(m,r,o){o=o||{};const renk={A:PVR.t,B:PVR.a};return{h:2*r+58,mt:o.mt==null?18:o.mt,ciz:(c,x,y,w,tl)=>{[["A",x+w*.2],["B",x+w*.8]].forEach(([k,cx],i)=>{const id=pvKap(m,k);const e=pvE((tl-.1-i*.15)/.7);c.save();c.globalAlpha*=e;if(id)pvHalka(c,id,cx,y+r+4,r,{renk:renk[k],parla:false,hk:3});
    pvYaz(c,pvUp(nmOf(m,k)),cx,y+2*r+34,{px:12,w:800,hiza:"center",maxW:w*.44});c.restore()});pvYaz(c,"VS",x+w/2,y+r+12,{px:20,w:800,renk:PVR.gr,hiza:"center"})}}}
function pvHmac(m){if(!pvTam(m))return null;const c0=typeof CUP==="function"&&CUP();const cn=c0&&cupOfMid(c0,m.id);const saha=S.settings&&S.settings.field_name;
  const hap=[String(m.time||"21:00").slice(0,5),pvAfisSaha(),cn?"Kupa · "+(CUP_RN[cn.r]||""):""].filter(Boolean);
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:200,r:260,rgb:"255,138,92",al:.35}],ids:[pvKap(m,"A"),pvKap(m,"B")].filter(Boolean),bloklar:[pvB.baslik("Haftanın\nmaçı",{px:46,renk2:PVR.t}),pvVsBlok(m,44,{mt:24}),
    {h:hap.length*34-6,mt:16,ciz:(c,x,y,w)=>hap.forEach((t,i)=>pvHap(c,t,x+w/2,y+i*34,{px:12,hiza:"center",renk:i===2?PVR.t:PVR.ak}))}]}}
// kim kazanır? (21 Ara, Mihraç): maç günü 15:00 anketi. İki takım; aradaki boşluk Instagram anket çıkartmasının yeri (çizgi yalnız önizlemede). Yalnız hikâye
function pvKimKaz(m){if(!pvTam(m))return null;
  // 21 Ara 15:01 (Mihraç): sahaya diziliş ve reytingleri olsun, ona göre oy verilsin
  // 21 Ara 15:05 (Mihraç): yamukluk, sahadan taşma, üst üste gelme olmasın; dizilişe uygun → uygulamanın saha sıraları (ynSira3), kenarlarda pay,
  // her oyuncu takım renginde reyting dairesi (sayı içinde) + altında ad; fotoğraf yok (sığmıyor, üst üste biniyordu)
  const renk={A:PVR.t,B:PVR.a},kap={A:pvKap(m,"A"),B:pvKap(m,"B")};
  const yer=k=>{const PS=posArr(m,k);const L=lineupOf(m,k).filter(Boolean);const ids=(L.length?L:plOf(m,k)).filter(id=>P(id));const H=ynHatlar(ids.map((_,i)=>PS[i]?PS[i][1]:54));return ids.map((id,i)=>({id,x:PS[i]?PS[i][0]/100:.5,r:H[i]}))};
  const T={A:yer("A"),B:yer("B")};
  return{y1:552,ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),isik:[{x:180,y:200,r:260,rgb:"255,199,92",al:.3}],ids:[...T.A.map(t=>t.id),...T.B.map(t=>t.id)],bloklar:[pvB.baslik("Kim kazanır?",{px:34,renk:PVR.al}),
    {h:30,mt:6,ciz:(c,x,y,w)=>{const sw=(w-12)/2;["A","B"].forEach((k,j)=>{const sx=x+j*(sw+12);c.beginPath();c.arc(sx+5,y+8,4,0,Math.PI*2);c.fillStyle=renk[k];c.fill();
      pvYaz(c,pvUp(nmOf(m,k)),sx+14,y+12,{px:10.5,w:800,maxW:sw-16});pvYaz(c,"Takım gücü "+fN1(pvTakimGuc(m,k)),sx+14,y+27,{px:9.5,w:700,renk:renk[k],maxW:sw-16})})}},
    {dol:216,mt:6,ciz:(c,x,y,w,tl,h)=>{const sw=(w-12)/2,R=9,pad=18,ust=y+R+9,alt=y+h-R-14;["A","B"].forEach((k,j)=>{const sx=x+j*(sw+12);pvSaha1(c,sx,y,sw,h);
      // saha yüksekliği, yarım sıra aralığı bir oyuncunun (daire + ad) boyundan az olmayacak şekilde ayrıldı: alt alta binme olmaz
      const L=T[k].map(t=>({...t,cx:sx+pad+t.x*(sw-2*pad),cy:alt-t.r*(alt-ust)}));
      L.forEach((t,i)=>{const e=pvE((tl-.3-i*.07-j*.05)/.6);if(e<=0)return;
        const yak=L.filter(o=>o!==t&&Math.abs(o.cy-t.cy)<R*2+12&&o.r===t.r).reduce((mn,o)=>Math.min(mn,Math.abs(o.cx-t.cx)),99);
        const ad=firstName(nameOf(t.id));c.font=pvF(700,7.5);const nw=Math.min(60,yak-3,c.measureText(ad+" 00").width+4);const ax=Math.max(sx+3+nw/2,Math.min(sx+sw-3-nw/2,t.cx));
        // 21 Ara 15:09 (Mihraç): oyuncu fotoğrafı olacak → daire fotoğraflı (takım renginde halka), reyting adın yanında aynı satırda; boy değişmediği için binme yok
        c.save();c.globalAlpha*=e;c.save();c.translate(t.cx,t.cy);c.scale(.7+.3*e,.7+.3*e);pvHalka(c,t.id,0,0,R,{renk:renk[k],parla:false,hk:1.6});
        if(t.id===kap[k]){c.beginPath();c.arc(R*.9,-R*.9,4.6,0,Math.PI*2);c.fillStyle=PVR.g;c.fill();pvYaz(c,"K",R*.9,-R*.9+2.6,{px:6.5,w:800,renk:PVR.z,hiza:"center"})}c.restore();
        const rt=String(Math.floor(ovrOf(t.id)));c.font=pvF(700,7.5);const w1=c.measureText(ad).width;c.font=pvF(800,7.5);const w2=c.measureText(rt).width;const fs=7.5*Math.min(1,nw/(w1+w2+3)),k2=fs/7.5,bas=ax-(w1+w2+3)*k2/2;
        pvYaz(c,ad,bas,t.cy+R+9.5,{px:fs,w:700});pvYaz(c,rt,bas+(w1+3)*k2,t.cy+R+9.5,{px:fs,w:800,renk:renk[k]});c.restore()})})}},
    // 21 Ara 15:17 (Mihraç): Instagram anketi çerçeveye oturmadı → yer, çıkartmanın gerçek boyuna göre (başlık + iki seçenek, ~%35 genişlik); kesik çizgi yalnız önizlemede
    {h:116,mt:10,ciz:(c,x,y,w)=>{if((PVS._o||{}).kayit)return;c.save();c.strokeStyle="#2E3455";c.lineWidth=1.5;c.setLineDash&&c.setLineDash([6,5]);c.beginPath();if(c.roundRect)c.roundRect(x+w/2-80,y,160,116,18);else c.rect(x+w/2-80,y,160,116);c.stroke();c.restore();
      pvYaz(c,"Anket Çıkartmasının",x+w/2,y+55,{px:11,w:600,renk:PVR.gr,hiza:"center"});pvYaz(c,"Yeri",x+w/2,y+70,{px:11,w:600,renk:PVR.gr,hiza:"center"})}},
]}}
// kafa kafaya: iki takımın kâğıt üstündeki değerleri (güç, bu sezonki not ortalaması, gol, maçın adamı) ve kaptanlar
// G yeşil, B gri, M kırmızı (uygulamadaki sonuç renkleri)
function pvGBMYaz(c,o,x,y,hiza){const P3=[[o.G+"G",PVR.n],[o.B+"B",PVR.s],[o.M+"M",PVR.r]];c.font=pvF(800,14);const ws=P3.map(([t])=>c.measureText(t).width),gap=6;const tw=ws.reduce((s,v)=>s+v,0)+gap*2;let sx=hiza==="right"?x-tw:x;
  P3.forEach(([t,r],i)=>{pvYaz(c,t,sx,y,{px:14,w:800,renk:r});sx+=ws[i]+gap})}
function pvKafa(m){if(!pvTam(m))return null;const{F}=hkSeason();const renk={A:PVR.t,B:PVR.a};
  const tk=k=>{const L=plOf(m,k).filter(id=>P(id)&&!P(id).guest);let mo=0;L.forEach(id=>{mo+=F.filter(x=>S.mInfo[x.id]&&S.mInfo[x.id].motm===id).length});
    return{guc:pvTakimGuc(m,k),form:pvTakimForm(m,k),gbm:pvTakimGBM(m,k),not:pvKapNot(m,k),mo,kap:pvKap(m,k)}};
  // 21 Ara (Mihraç): "Ortalama not" ve "Sezon golleri" yerine ortalama Yelek reytingi ve altında ortalama saha reytingi; gerisi aynı
  // 21 Ara 13:55 (Mihraç): Ortalama Yelek reytingi yerine son üç maçın form durumu; satırda yalnız "Form durumu" yazar
  const A=tk("A"),B=tk("B");const R=[["Takım gücü",A.guc,B.guc,1]];if(A.form!=null&&B.form!=null)R.push(["Form durumu",A.form,B.form,1]);// 21 Ara 13:58 (Mihraç): Ortalama saha reytingi yerine oyuncuların son 5 maçındaki galibiyet, beraberlik, mağlubiyet sayısı
  // 21 Ara 14:16 (Mihraç): takım ve oyuncu verileri ayrı anlaşılsın → satırlar "Takım" ve "Kaptanlar" başlıkları altında
  // 21 Ara 14:19 (Mihraç): Maçın adamı satırı yok, yerine kaptanların son 5 maç reyting notu; kaptanlar bölümü altın
  const RK=[];if(A.gbm&&B.gbm)RK.push(["Son 5 maç",A.gbm,B.gbm,2]);if(A.not!=null&&B.not!=null)RK.push(["Reyting notu",A.not,B.not,1]);
  const GR=[["Takım",R,0],["Kaptanlar",RK,1]].filter(g=>g[1].length);const n=R.length+RK.length,BH=26;
  return{ey:pvHafta(m)+". hafta",eyR:PVR.t,br:pvSezon(),ids:[A.kap,B.kap].filter(Boolean),bloklar:[pvB.baslik("Kâğıt üstünde\nkim önde?",{px:34,renk2:PVR.t}),
    {h:108,mt:16,ciz:(c,x,y,w,tl)=>{[["A",x+w*.2,A],["B",x+w*.8,B]].forEach(([k,cx,o],i)=>{const e=pvE((tl-.1-i*.15)/.7);c.save();c.globalAlpha*=e;if(o.kap)pvHalka(c,o.kap,cx,y+38,32,{renk:renk[k],parla:false,hk:3});
      pvYaz(c,pvUp(nmOf(m,k)),cx,y+100,{px:11,w:800,hiza:"center",maxW:w*.42});c.restore()});pvYaz(c,"VS",x+w/2,y+46,{px:18,w:800,renk:PVR.gr,hiza:"center"})}},
    {h:n*52-6+GR.length*BH,mt:8,ciz:(c,x,y,w,tl)=>{let yy0=y,i=0;
      GR.forEach(([gb,L,al])=>{const eb=pvE((tl-.25-i*.1)/.6);if(eb>0){c.save();c.globalAlpha*=eb;pvYaz(c,pvUp(gb),x+w/2,yy0+16,{px:10,w:700,renk:al?PVR.al:PVR.gr,ls:.18,hiza:"center",maxW:w*.6});c.restore()}yy0+=BH;
        L.map(([l,a,b,o])=>o===2?[l,a,b]:[l,o?fN1(a):String(a),o?fN1(b):String(b),a>b?(al?PVR.al:renk.A):PVR.y,b>a?(al?PVR.al:renk.B):PVR.y]).forEach(([l,a,b,ra,rb])=>{const e=pvE((tl-.3-i*.1)/.6);i++;const yb=yy0;yy0+=52;if(e<=0)return;const yy=yb+(1-e)*8;c.save();c.globalAlpha*=e;pvKutu(c,x,yy,w,46,14,al?"rgba(42,36,30,.9)":"rgba(23,27,46,.9)");
        // 21 Ara 14:22 (Mihraç): Takım da geçişli ışıklı çerçeveli → Takım turuncu↔mor (iki takımın rengi), Kaptanlar altın geçişli
        {const gd=c.createLinearGradient(x,0,x+w,0);if(al){gd.addColorStop(0,"rgba(255,199,92,.9)");gd.addColorStop(.5,"rgba(255,227,168,.55)");gd.addColorStop(1,"rgba(255,199,92,.9)")}else{gd.addColorStop(0,"rgba(255,138,92,.85)");gd.addColorStop(.5,"rgba(201,204,255,.3)");gd.addColorStop(1,"rgba(143,139,255,.85)")}
          c.save();c.strokeStyle=gd;c.lineWidth=1.3;c.shadowColor=al?"rgba(255,199,92,.45)":"rgba(170,140,255,.35)";c.shadowBlur=10;c.beginPath();if(c.roundRect)c.roundRect(x+.6,yy+.6,w-1.2,44.8,13.4);else c.rect(x+.6,yy+.6,w-1.2,44.8);c.stroke();c.restore()}
        if(typeof a==="object"){pvGBMYaz(c,a,x+16,yy+29,"left");pvGBMYaz(c,b,x+w-16,yy+29,"right")}else{pvYaz(c,a,x+16,yy+29,{px:15,w:800,renk:ra,maxW:w*.3});pvYaz(c,b,x+w-16,yy+29,{px:15,w:800,renk:rb,hiza:"right",maxW:w*.3})}pvYaz(c,l,x+w/2,yy+28,{px:10.5,w:600,renk:PVR.s,hiza:"center",maxW:w*.36});c.restore()})})}}]}}
// ---- anket (20 Aralık): "Hangi gol daha güzel?", "Hangi kurtarış daha güzel?". Yalnız hikâye.
// 22 Ara (Mihraç: "3: Tek video"): videolar sırayla ve büyük oynar (her biri en çok 15 sn), altında Instagram anket çıkartmasının yeri ----
const PV_AN={golanket:{b:"Hangi gol\ndaha güzel?",s:"golü"},kurtanket:{b:"Hangi kurtarış\ndaha güzel?",s:"kurtarışı"}};
function pvAnSlot(k){PVS.an=PVS.an||{};return PVS.an[k]||(PVS.an[k]={A:null,B:null})}
const pvAnHazir=k=>{const s=pvAnSlot(k);return!!(s.A&&s.A.el&&s.B&&s.B.el)};
const pvAnKal=x=>x&&x.el?Math.max(0,Math.min(15,(x.sure||0)-(x.bas||0))):0;
function pvAnBol(k){const s=pvAnSlot(k);let t=0;const B=["A","B"].map(h=>{const x=s[h],d=x&&x.el?Math.max(1.5,pvAnKal(x)):PV_T/2,b={h,x,t0:t,t1:t+d};t+=d;return b});return{B,T:t}}
function pvAnket(k){return{ozel:true,T:pvAnBol(k).T,ids:[],anket:k,ciz:(c,t,o)=>pvAnketCiz(c,t,o,k)}}
function pvAnKutu(c,x,X,Y,w,h,harf,renk,o){c.save();c.beginPath();if(c.roundRect)c.roundRect(X,Y,w,h,16);else c.rect(X,Y,w,h);c.fillStyle="#141831";c.fill();c.clip();
  const v=x&&x.el,vw=v&&(v.videoWidth||v.width),vh=v&&(v.videoHeight||v.height);
  if(v&&vw&&vh&&(v.readyState==null||v.readyState>=2)){const s=Math.max(w/vw,h/vh),sw=w/s,sh=h/s;try{c.drawImage(v,(vw-sw)*(x.yon==null?.5:x.yon),(vh-sh)/2,sw,sh,X,Y,w,h)}catch(_){}}
  else if(!v){c.strokeStyle="#2E3455";c.lineWidth=1.5;c.setLineDash&&c.setLineDash([6,5]);c.beginPath();if(c.roundRect)c.roundRect(X+1,Y+1,w-2,h-2,15);else c.rect(X+1,Y+1,w-2,h-2);c.stroke();c.setLineDash&&c.setLineDash([]);
    pvYaz(c,x&&x.ad?"Video":harf+" videosu",X+w/2,Y+h/2+2,{px:15,w:700,renk:PVR.s,hiza:"center"});if(!o.kayit)pvYaz(c,"Aşağıdan Yükle",X+w/2,Y+h/2+22,{px:10,w:600,renk:PVR.gr,hiza:"center"})}
  c.restore();
  // 21 Ara (Mihraç): A ve B yerine oyuncu adı yazılsın → ad girildiyse sol üstte, A/B rengindeki hapta ad; girilmediyse harf
  if(x&&x.ad){c.font=pvF(800,12);const tw=Math.min(w-24,c.measureText(x.ad).width+22);pvKutu(c,X+8,Y+8,tw,26,13,renk);pvYaz(c,x.ad,X+19,Y+25.5,{px:12,w:800,renk:PVR.z,maxW:tw-22})}
  else{c.beginPath();c.arc(X+20,Y+20,13,0,Math.PI*2);c.fillStyle=renk;c.fill();pvYaz(c,harf,X+20,Y+25,{px:13,w:800,renk:PVR.z,hiza:"center"})}}
function pvAnketCiz(c,t,o,k){const s=pvAnSlot(k),son=pvSon();const a0=pvE(t/.7);c.globalAlpha=a0;
  const{B}=pvAnBol(k),sg=B.find(b=>t<b.t1)||B[1],dur=o.kayit&&!o.anim;
  // oynatma: sırası gelen klip oynar, öteki kendi başlangıcında bekler. Durağan çizim (küçük resim, fotoğraf) ve kayıt sürerken önizleme klipleri yönetmez
  if(!dur&&!(PVS.kayit&&!o.anim)&&PVS.anAkt!==k+sg.h){PVS.anAkt=k+sg.h;B.forEach(b=>{const v=b.x&&b.x.el;if(!v||!v.play)return;const bas=b.x.bas||0;try{if(b!==sg)v.pause();if(Math.abs((v.currentTime||0)-bas)>.08)v.currentTime=bas;if(b===sg)v.play().catch(()=>{})}catch(_){}})}
  const anR=k==="golanket"?PVR.t:PVR.al;pvKutu(c,PV_X,PV_Y0+3.5,14,3,1.5,anR);pvYaz(c,pvUp((son?pvHafta(son):"")+". hafta"),PV_X+22,PV_Y0+8,{px:11,w:700,renk:anR,ls:.18,maxW:200});
  PV_AN[k].b.split("\n").forEach((l,i)=>pvYaz(c,pvUp(l),PV_X,141+i*33,{px:30,w:800,renk:i?anR:PVR.y,maxW:PV_W-2*PV_X}));
  const X0=8,Y0=190,bw=PV_W-2*X0,bh=276,yb=Y0+bh+7,ya=yb+10,ah=100;const RK={A:PVR.t,B:PVR.a};
  if(dur){const h2=(bh-8)/2,w2=h2*16/9;B.forEach((b,i)=>pvAnKutu(c,b.x,(PV_W-w2)/2,Y0+i*(h2+8),w2,h2,b.h,RK[b.h],o))}// fotoğraf: iki gol alt alta
  else{const e=pvE((t-.3)/.8);c.save();c.globalAlpha=a0*e;c.translate(0,(1-e)*14);pvAnKutu(c,sg.x,X0,Y0,bw,bh,sg.h,RK[sg.h],o);c.restore();
    B.forEach((b,i)=>{const w=(bw-6)/2,x=X0+i*(w+6),d=Math.min(1,Math.max(0,(t-b.t0)/(b.t1-b.t0)));pvKutu(c,x,yb,w,3,1.5,"rgba(243,244,250,.18)");if(d>0)pvKutu(c,x,yb,Math.max(3,w*d),3,1.5,RK[b.h])})}
  if(!o.kayit){const w=150,x=(PV_W-w)/2;c.save();c.strokeStyle="rgba(243,244,250,.45)";c.lineWidth=1.5;c.setLineDash&&c.setLineDash([5,4]);c.beginPath();if(c.roundRect)c.roundRect(x,ya,w,ah,16);else c.rect(x,ya,w,ah);c.stroke();c.restore();
    pvYaz(c,"Instagram Anketi",PV_W/2,ya+ah/2-2,{px:10.5,w:700,renk:"rgba(243,244,250,.7)",hiza:"center"});pvYaz(c,"Buraya",PV_W/2,ya+ah/2+13,{px:10.5,w:700,renk:"rgba(243,244,250,.7)",hiza:"center"})}
  pvYaz(c,pvUp((S.settings&&S.settings.group_name)||"Yelek"),PV_X,616,{px:10,w:700,renk:PVR.gr,ls:.2,maxW:200});pvYaz(c,pvUp(pvSezon()),PV_W-PV_X,616,{px:10,w:700,renk:PVR.gr,ls:.2,hiza:"right",maxW:100});
  c.globalAlpha=1}
// kayıttan önce iki klip başlangıcına alınır; oynatmayı pvAnketCiz sırayla yapar
async function pvAnBasla(k){const s=pvAnSlot(k);const L=["A","B"].map(h=>s[h]).filter(x=>x&&x.el);
  await Promise.all(L.map(x=>new Promise(ok=>{const v=x.el;try{v.pause()}catch(_){}const t=setTimeout(ok,1500);v.addEventListener("seeked",()=>{clearTimeout(t);ok()},{once:true});try{v.currentTime=x.bas||0}catch(_){clearTimeout(t);ok()}})));PVS.anAkt=null}
function pvAnYukle(k,h,file){const s=pvAnSlot(k);const eski=s[h];if(eski&&eski.el){try{eski.el.pause();eski.el.remove();URL.revokeObjectURL(eski.url)}catch(_){}}
  const url=URL.createObjectURL(file);const v=document.createElement("video");v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute("playsinline","");v.setAttribute("muted","");v.preload="auto";
  v.style.cssText="position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1";v.src=url;document.body.appendChild(v);
  const x={url,el:v,ad:eski?eski.ad||"":"",bas:0,sure:0};s[h]=x;PVS.vid=null;
  v.addEventListener("loadedmetadata",()=>{x.sure=isFinite(v.duration)?v.duration:15;PVS.anV=(PVS.anV||0)+1;PVS.vid=null;v.play().catch(()=>{});render(true)},{once:true});
  v.addEventListener("error",()=>{toast("Bu video açılamadı");s[h]=eski&&eski.ad?{ad:eski.ad}:null;render(true)},{once:true})}
// ---- fotoğraf ve video şablonları (20 Aralık): Maçın kareleri, Takım fotoğrafı, Maçın adamı fotoğraflı, Haftanın golü videolu, Maç özeti (Reels) ----
// tur: foto/video; n: en çok yuva; min: gereken; fmt: "g" gönderi önde, "h" yalnız hikâye, "" ikisi; ad: yuvaya yazı alanı
const PV_MD={kareler:{tur:"foto",n:3,min:1,fmt:"g",et:"FOTOĞRAFLAR",bos:"Fotoğraf ekle"},takim:{tur:"foto",n:1,min:1,fmt:"g",et:"FOTOĞRAF",bos:"Fotoğraf ekle"},
  motmfoto:{tur:"foto",n:1,min:1,fmt:"",et:"FOTOĞRAF",bos:"Fotoğraf ekle"},hgolvid:{tur:"video",n:1,min:1,fmt:"h",et:"VİDEO",bos:"Video ekle",ad:1},ozet:{tur:"video",n:5,min:1,fmt:"h",et:"KLİPLER",bos:"Video ekle",ad:1}};
function pvMdSlot(k){PVS.md=PVS.md||{};return PVS.md[k]||(PVS.md[k]=[])}
const pvMdDolu=k=>pvMdSlot(k).filter(x=>x&&x.el);
const pvMdHazir=k=>!!PV_MD[k]&&pvMdDolu(k).length>=PV_MD[k].min;
const pvTekFmt=k=>!!(k==="kimkaz"||PV_AN[k]||(PV_MD[k]&&PV_MD[k].fmt==="h"));
// fotoğrafı ya da videoyu kutuyu dolduracak biçimde çiz (insanlar için odak biraz yukarıda)
function pvMdCiz(c,el,X,Y,w,h,r,yo){c.save();c.beginPath();if(r&&c.roundRect)c.roundRect(X,Y,w,h,r);else c.rect(X,Y,w,h);c.fillStyle="#141831";c.fill();c.clip();
  const vw=el&&(el.videoWidth||el.naturalWidth||el.width),vh=el&&(el.videoHeight||el.naturalHeight||el.height);
  if(el&&vw&&vh&&(el.readyState==null||el.readyState>=2)){const s=Math.max(w/vw,h/vh),sw=w/s,sh=h/s;try{c.drawImage(el,(vw-sw)/2,(vh-sh)*(yo==null?.5:yo),sw,sh,X,Y,w,h)}catch(_){}}c.restore();return!!(el&&vw)}
function pvMdBos(c,X,Y,w,h,r,yazi,o){c.save();c.strokeStyle="#2E3455";c.lineWidth=1.5;c.setLineDash&&c.setLineDash([6,5]);c.beginPath();if(c.roundRect)c.roundRect(X+1,Y+1,w-2,h-2,r);else c.rect(X+1,Y+1,w-2,h-2);c.stroke();c.restore();
  if(!o.kayit)pvYaz(c,yazi,X+w/2,Y+h/2+4,{px:11,w:700,renk:PVR.s,hiza:"center",maxW:w-16})}
function pvKarart(c,y0,y1,W,H){const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,"rgba(14,17,32,0)");g.addColorStop(1,"rgba(14,17,32,.92)");c.fillStyle=g;c.fillRect(0,y0,W,y1-y0);c.fillStyle="rgba(14,17,32,.92)";c.fillRect(0,y1,W,H-y1)}
const pvMdH=o=>o.fmt==="gonderi"?450:PV_H;
function pvSkorSerit(c,m,x,y,w,h){pvKutu(c,x,y,w,h,14,"rgba(23,27,46,.92)");pvYaz(c,nmOf(m,"A"),x+16,y+h/2+5,{px:13,w:800,renk:PVR.t,maxW:w*.36});pvYaz(c,(m.score_a??"")+" – "+(m.score_b??""),x+w/2,y+h/2+7,{px:20,w:800,hiza:"center"});
  pvYaz(c,nmOf(m,"B"),x+w-16,y+h/2+5,{px:13,w:800,renk:PVR.a,hiza:"right",maxW:w*.36})}
function pvKareler(m){if(!m)return null;return{ozel:true,foto:true,ids:[],ciz:(c,t,o)=>{const H=pvMdH(o),st=o.fmt!=="gonderi";const L=pvMdDolu("kareler");const n=Math.max(1,Math.min(3,L.length||3));
  const x=16,w=PV_W-32,top=st?PV_Y0-6:16,bh=52,alt=H-(st?96:16)-bh,yb=alt+8;const ah=alt-top;
  const kut=n===1?[[x,top,w,ah]]:n===2?[[x,top,w,ah*.6-4],[x,top+ah*.6+4,w,ah*.4-4]]:[[x,top,w,ah*.64-4],[x,top+ah*.64+4,w/2-4,ah*.36-4],[x+w/2+4,top+ah*.64+4,w/2-4,ah*.36-4]];
  kut.forEach((b,i)=>{const s=L[i];if(!(s&&pvMdCiz(c,s.el,b[0],b[1],b[2],b[3],14,.4)))pvMdBos(c,b[0],b[1],b[2],b[3],14,"Fotoğraf "+(i+1),o)});
  pvHap(c,pvHafta(m)+". HAFTA",x+12,top+12,{px:9,zemin:"rgba(14,17,32,.82)",renk:PVR.t});pvSkorSerit(c,m,x,yb,w,bh)}}}
function pvTakimFoto(m){if(!m)return null;return{ozel:true,foto:true,ids:[],ciz:(c,t,o)=>{const H=pvMdH(o),st=o.fmt!=="gonderi";const s=pvMdDolu("takim")[0];
  if(!(s&&pvMdCiz(c,s.el,0,0,PV_W,H,0,.4)))pvMdBos(c,16,16,PV_W-32,H*.55,16,"Takım Fotoğrafı",o);
  pvKarart(c,H*.5,H*.82,PV_W,H);const y0=H-(st?150:104);pvHap(c,pvHafta(m)+". HAFTA",20,st?PV_Y0:20,{px:9,zemin:"rgba(14,17,32,.82)",renk:PVR.t});
  pvYaz(c,nmOf(m,"A"),PV_W/2,y0,{px:13,w:800,renk:PVR.t,hiza:"center",maxW:PV_W-48});pvYaz(c,(m.score_a??"")+" – "+(m.score_b??""),PV_W/2,y0+38,{px:32,w:800,hiza:"center"});pvYaz(c,nmOf(m,"B"),PV_W/2,y0+64,{px:13,w:800,renk:PVR.a,hiza:"center",maxW:PV_W-48})}}}
function pvMotmFoto(m){const inf=S.mInfo[m&&m.id]||{};const id=inf.motm&&P(inf.motm)?inf.motm:null;if(!id)return null;const r=inf.pts&&inf.pts[id];const{g,a}=pvGA(m,id);const k=plOf(m,"A").includes(id)?"A":"B";
  return{ozel:true,foto:true,ids:[],ciz:(c,t,o)=>{const H=pvMdH(o),st=o.fmt!=="gonderi";const s=pvMdDolu("motmfoto")[0];
  if(!(s&&pvMdCiz(c,s.el,0,0,PV_W,H,0,.3)))pvMdBos(c,16,st?100:16,PV_W-32,H*.45,16,"Oyuncunun Fotoğrafı",o);
  pvKarart(c,H*.42,H*.72,PV_W,H);if(st){pvKutu(c,PV_X,PV_Y0+3.5,14,3,1.5,PVR.t);pvYaz(c,pvUp(pvHafta(m)+". hafta"),PV_X+22,PV_Y0+8,{px:11,w:700,renk:PVR.t,ls:.18})}
  const yb=H-(st?225:120);pvHap(c,"MAÇIN ADAMI",PV_X,yb,{px:9,zemin:PVR.n,renk:PVR.z,w:800});pvYaz(c,pvUp(nameOf(id)),PV_X,yb+50,{px:32,w:800,maxW:PV_W-2*PV_X});
  let x=PV_X;if(r&&r.pts!=null){pvYaz(c,"Maç Notu",x,yb+76,{px:11,w:600,renk:PVR.s});pvYaz(c,fN(r.pts),x+58,yb+77,{px:15,w:800,renk:PVR.n})}
  [g?g+" gol":"",a?a+" asist":"",nmOf(m,k)].filter(Boolean).forEach(tx=>{x+=pvHap(c,tx,x,yb+90,{px:9.5,zemin:"rgba(35,40,65,.9)"})+6});
  if(st){pvYaz(c,pvUp((S.settings&&S.settings.group_name)||"Yelek"),PV_X,PV_H-36,{px:10,w:700,renk:PVR.gr,ls:.2,maxW:200})}}}}
// 23 Ara (Mihraç): salı akşamı Reels, öğlenki Gol Anketi'ni kazanan golün videosu. Golü atan Hazırla ekranında seçilir; seçilmezse uygulamadaki oylamanın kazananı, o da yoksa en çok gol atan
const pvGolcu=m=>plAll(m).filter(id=>P(id)&&pvGA(m,id).g>0).sort((a,b)=>pvGA(m,b).g-pvGA(m,a).g);
function pvGolAtan(m,pid){const L=m?pvGolcu(m):[];if(pid&&L.includes(pid))return pid;const g=(S.mInfo[m&&m.id]||{}).gol;return g&&P(g)?g:L[0]||null}
function pvHgolVid(m,pid){const id=pvGolAtan(m,pid);if(!id)return null;const v=m.vsum||{};const oy=v._gol===id&&v._golN?v._golN:0,tp=v._n||0;
  const s0=pvMdSlot("hgolvid");const kal=x=>x&&x.el?Math.max(0,Math.min(15,(x.sure||0)-(x.bas||0))):0;const T=s0[0]&&s0[0].el?Math.max(3,kal(s0[0])):PV_T;
  return{ozel:true,T,ids:[id],md:"hgolvid",ciz:(c,t,o)=>{const s=pvMdSlot("hgolvid")[0];const a0=pvE(t/.7);c.globalAlpha=a0;
    if(s&&s.el&&s.el.play&&!(PVS.kayit&&!o.kayit)){const v=s.el,son=Math.min(v.duration||0,(s.bas||0)+15)-.05;if(v.ended||(son>0&&v.currentTime>=son)){try{v.currentTime=s.bas||0;v.play().catch(()=>{})}catch(_){}}}
    pvKutu(c,PV_X,PV_Y0+3.5,14,3,1.5,PVR.t);pvYaz(c,pvUp(pvHafta(m)+". hafta"),PV_X+22,PV_Y0+8,{px:11,w:700,renk:PVR.t,ls:.18});
    ["Haftanın","golü"].forEach((l,i)=>pvYaz(c,pvUp(l),PV_X,146+i*40,{px:38,w:800,renk:i?PVR.t:PVR.y}));
    const bw=PV_W-2*PV_X,bh=bw*9/16,y=206;const e=pvE((t-.3)/.8);c.save();c.globalAlpha=a0*e;
    if(!(s&&pvMdCiz(c,s.el,PV_X,y,bw,bh,16)))pvMdBos(c,PV_X,y,bw,bh,16,"Golün Videosu",o);
    const lab=s&&s.ad||"";if(lab){c.font=pvF(700,11);const tw=Math.min(bw-24,c.measureText(lab).width+18);pvKutu(c,PV_X+8,y+bh-30,tw,22,11,"rgba(14,17,32,.85)");pvYaz(c,lab,PV_X+17,y+bh-15,{px:11,w:700,maxW:tw-18})}c.restore();
    const y2=y+bh+28,e2=pvE((t-.6)/.8);c.save();c.globalAlpha=a0*e2;pvHalka(c,id,PV_X+28,y2+28,26,{parla:false});pvYaz(c,pvUp(nameOf(id)),PV_X+68,y2+24,{px:17,w:800,maxW:bw-70});
    pvYaz(c,oy&&tp?oy+" oy aldı · "+tp+" kişi oyladı":"Oylarınızla Seçildi",PV_X+68,y2+44,{px:11.5,w:600,renk:PVR.s,maxW:bw-70});
    const y3=y2+76;pvKutu(c,PV_X,y3,bw,46,14,"rgba(23,27,46,.9)");pvYaz(c,nmOf(m,"A"),PV_X+14,y3+28,{px:11.5,w:800,renk:PVR.t,maxW:bw*.36});pvYaz(c,m.score_a+" – "+m.score_b,PV_W/2,y3+29,{px:15,w:800,hiza:"center"});pvYaz(c,nmOf(m,"B"),PV_W-PV_X-14,y3+28,{px:11.5,w:800,renk:PVR.a,hiza:"right",maxW:bw*.36});c.restore();
    pvYaz(c,pvUp((S.settings&&S.settings.group_name)||"Yelek"),PV_X,PV_Y1+40,{px:10,w:700,renk:PVR.gr,ls:.2,maxW:200});pvYaz(c,pvUp(pvSezon()),PV_W-PV_X,PV_Y1+40,{px:10,w:700,renk:PVR.gr,ls:.2,hiza:"right",maxW:100});c.globalAlpha=1}}}
// maç özeti: skor kartı (3 sn) → klipler (her biri en çok 8 sn) → maçın adamı (3,5 sn)
function pvOzetBol(){const L=pvMdDolu("ozet");const B=[{tur:"giris",t0:0,t1:3}];let t=3;L.forEach((x,i)=>{const d=Math.max(1.5,Math.min(8,(x.sure||0)-(x.bas||0)));B.push({tur:"klip",i,x,t0:t,t1:t+d});t+=d});B.push({tur:"son",t0:t,t1:t+3.5});return{B,T:Math.min(60,t+3.5)}}
function pvOzet(m){if(!m)return null;const inf=S.mInfo[m.id]||{};const mo=inf.motm&&P(inf.motm)?inf.motm:null;const r=mo&&inf.pts&&inf.pts[mo];const{T}=pvOzetBol();
  return{ozel:true,T:pvMdDolu("ozet").length?T:PV_T,ids:mo?[mo]:[],md:"ozet",ciz:(c,t,o)=>{const{B}=pvOzetBol();const sg=B.find(b=>t>=b.t0&&t<b.t1)||B[B.length-1];const lt=t-sg.t0;
    // oynatma: kayıt sürerken önizleme klipleri yönetmez
    if(!(PVS.kayit&&!o.kayit)){const akt=sg.tur==="klip"?sg.i:-1;if(PVS.ozAkt!==akt){PVS.ozAkt=akt;pvMdDolu("ozet").forEach((x,i)=>{try{if(i===akt){x.el.currentTime=x.bas||0;x.el.play().catch(()=>{})}else x.el.pause()}catch(_){}})}}
    const a=pvE(lt/.5);c.globalAlpha=a;
    if(sg.tur==="giris"){pvKutu(c,PV_X,90,14,3,1.5,PVR.t);pvYaz(c,pvUp(pvHafta(m)+". hafta"),PV_X+22,94.5,{px:11,w:700,renk:PVR.t,ls:.18});pvYaz(c,"MAÇ",PV_X,150,{px:40,w:800});pvYaz(c,"ÖZETİ",PV_X,194,{px:40,w:800,renk:PVR.t});
      pvYaz(c,pvUp(nmOf(m,"A")),PV_W/2,250,{px:14,w:800,renk:PVR.t,hiza:"center",maxW:PV_W-48});pvYaz(c,pvSay(+m.score_a||0,lt,0,.2)+" – "+pvSay(+m.score_b||0,lt,0,.2),PV_W/2,318,{px:56,w:800,hiza:"center"});pvYaz(c,pvUp(nmOf(m,"B")),PV_W/2,360,{px:14,w:800,renk:PVR.a,hiza:"center",maxW:PV_W-48})}
    else if(sg.tur==="klip"){const bh=PV_W*9/16,y=(PV_H-bh)/2-30;pvMdCiz(c,sg.x.el,0,y,PV_W,bh,0);const lab=sg.x.ad||"";if(lab)pvYaz(c,lab,PV_W/2,y+bh+40,{px:20,w:800,hiza:"center",maxW:PV_W-40});
      const n=B.filter(b=>b.tur==="klip").length;for(let i=0;i<n;i++){c.beginPath();c.arc(PV_W/2+(i-(n-1)/2)*14,y+bh+64,3.5,0,Math.PI*2);c.fillStyle=i===sg.i?PVR.t:PVR.c2;c.fill()}
      pvYaz(c,pvUp(nmOf(m,"A"))+"  "+m.score_a+" – "+m.score_b+"  "+pvUp(nmOf(m,"B")),PV_W/2,y-22,{px:10,w:700,renk:PVR.s,hiza:"center",maxW:PV_W-40,ls:.08})}
    else if(mo){pvYaz(c,"MAÇIN ADAMI",PV_W/2,170,{px:12,w:800,renk:PVR.n,hiza:"center",ls:.14});const e=pvE(lt/.8);c.save();c.globalAlpha*=e;c.translate(PV_W/2,262);c.scale(.6+.4*e,.6+.4*e);pvHalka(c,mo,0,0,62,{renk:PVR.n,parla:true,rgb:"123,224,176",hk:3.5});c.restore();
      pvYaz(c,pvUp(nameOf(mo)),PV_W/2,366,{px:26,w:800,hiza:"center",maxW:PV_W-40});const{g,a:as}=pvGA(m,mo);pvYaz(c,[r&&r.pts!=null?"Not "+fN(r.pts):"",g?g+" gol":"",as?as+" asist":""].filter(Boolean).join(" · "),PV_W/2,394,{px:12,w:600,renk:PVR.s,hiza:"center"})}
    else{pvYaz(c,pvUp(nmOf(m,"A")),PV_W/2,250,{px:14,w:800,renk:PVR.t,hiza:"center"});pvYaz(c,m.score_a+" – "+m.score_b,PV_W/2,318,{px:56,w:800,hiza:"center"});pvYaz(c,pvUp(nmOf(m,"B")),PV_W/2,360,{px:14,w:800,renk:PVR.a,hiza:"center"})}
    if(sg.tur!=="klip"){pvYaz(c,pvUp((S.settings&&S.settings.group_name)||"Yelek"),PV_X,PV_Y1,{px:10,w:700,renk:PVR.gr,ls:.2,maxW:200});pvYaz(c,pvUp(pvSezon()),PV_W-PV_X,PV_Y1,{px:10,w:700,renk:PVR.gr,ls:.2,hiza:"right",maxW:100})}c.globalAlpha=1}}}
// yuvaya fotoğraf ya da video yükle
function pvMdYukle(k,i,file){const L=pvMdSlot(k);const eski=L[i];if(eski&&eski.el){try{eski.el.pause&&eski.el.pause();eski.el.remove&&eski.el.remove();URL.revokeObjectURL(eski.url)}catch(_){}}
  const url=URL.createObjectURL(file);const vid=/^video\//.test(file.type)||(PV_MD[k].tur==="video"&&!/^image\//.test(file.type));const x={url,el:null,ad:eski?eski.ad||"":"",bas:0,sure:0};
  const bitti=()=>{L[i]=x;PVS.anV=(PVS.anV||0)+1;PVS.vid=null;render(true)};
  if(vid){const v=document.createElement("video");v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute("playsinline","");v.setAttribute("muted","");v.preload="auto";
    v.style.cssText="position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1";v.src=url;document.body.appendChild(v);x.el=v;
    v.addEventListener("loadedmetadata",()=>{x.sure=isFinite(v.duration)?v.duration:15;v.play().catch(()=>{});bitti()},{once:true});v.addEventListener("error",()=>{toast("Bu video açılamadı");v.remove()},{once:true})}
  else{const im=new Image();im.onload=()=>{x.el=im;bitti()};im.onerror=()=>toast("Bu fotoğraf açılamadı");im.src=url}}
async function pvMdBasla(k){const L=pvMdDolu(k).filter(x=>x.el.play);PVS.ozAkt=null;await Promise.all(L.map(x=>new Promise(ok=>{const v=x.el;try{v.pause()}catch(_){}const t=setTimeout(ok,1500);v.addEventListener("seeked",()=>{clearTimeout(t);ok()},{once:true});try{v.currentTime=x.bas||0}catch(_){clearTimeout(t);ok()}})));
  if(k==="hgolvid")await Promise.all(L.map(x=>x.el.play().catch(()=>{})))}
// 21 Ara (Mihraç: "İnstagram özelliklerinden faydalan"): her paylaşım için çıkartma önerisi; Hazırla ekranında metnin altında görünür
const PV_IG={afis:"Geri sayım çıkartması ekle ve maç saatine kur; takipçiler maç başlarken hatırlatma alır.",kimkaz:"Anket çıkartmasını sahaların altındaki boşluğa koy, seçeneklere iki takımın adını yaz.",
  golanket:"Anket çıkartmasını videonun altındaki boşluğa koy, seçeneklere iki oyuncunun adını yaz.",kurtanket:"Anket çıkartmasını videonun altındaki boşluğa koy, seçeneklere iki oyuncunun adını yaz.",
  hmac:"Bahsetme çıkartmasıyla iki kaptanı etiketle.",kadro:"Bahsetme çıkartmasıyla iki kaptanı etiketle.",kafa:"Test çıkartması ekle: Kâğıt üstünde kim önde?",
  gozler:"Soru çıkartması ekle: Bu akşam kaç gol atar?",skor:"Bahsetme çıkartmasıyla gol atanları etiketle.",motm:"Emoji kaydırıcı ekle: Bu performansa kaç puan?",
  fiy:"Emoji kaydırıcı ekle: Haftaya rövanş alır mı?",totw:"Bahsetme çıkartmasıyla takımdakileri etiketle.",tablo:"Test çıkartması ekle: Sezonu zirvede kim bitirir?",
  FV:"Anket çıkartması ekle: Lider mi kazanır, takipçisi mi?",OS:"Anket çıkartması ekle: Lider mi kazanır, takipçisi mi?",DF:"Anket çıkartması ekle: Lider mi kazanır, takipçisi mi?",KL:"Anket çıkartması ekle: Lider mi kazanır, takipçisi mi?",
  final:"Bahsetme çıkartmasıyla şampiyonu etiketle, hikâyeyi Öne Çıkanlar'a ekle.",ksonuc:"Bahsetme çıkartmasıyla kazananı etiketle.",kyol:"Anket çıkartması ekle: Bu hafta turu kim geçer?",hgolvid:"Reels olarak paylaş, golü atanı etiketle ve hikâyene de ekle.",dogum:"Bahsetme çıkartmasıyla doğum günü sahibini etiketle.",yeni:"Bahsetme çıkartmasıyla yeni oyuncuyu etiketle."};
const PV_L=[["skor","Maç Sonucu","m"],["motm","Maçın Adamı","m"],["totw","Haftanın Takımı","m"],["fiy","Fiyasko","m"],["kadro","Kadrolar Açıklandı",""],["tablo","Puan Durumu",""],["krallar","Sezonun Kralları",""],
  ["FV","Sezonun Forveti",""],["OS","Sezonun Orta Sahası",""],["DF","Sezonun Defansı",""],["KL","Sezonun Kalecisi",""],["final","Sezon Finali",""],["kart","Kartını Tanı","p"],["yeni","Aramıza Katıldı","p"],["dogum","Doğum Günü","p"],["kupa","Kupa Maçı",""],["kura","Kupa Kurası",""],
  ["hgol","Haftanın Golü · Videosuz","m"],["veri","Maçın Verileri","m"],["golk","Gol Krallığı Yarışı",""],["asistk","Asist Krallığı Yarışı",""],["ksonuc","Kupa Maçı Sonucu",""],["kyol","Kupa Ağacı",""],["afis","Maç Günü Afişi",""],["gozler","Gözler Onda",""],["kafa","Kafa Kafaya",""],["golanket","Hangi Gol Daha Güzel?",""],["kurtanket","Hangi Kurtarış Daha Güzel?",""],["kareler","Maçın Kareleri","m"],["takim","Takım Fotoğrafı","m"],["motmfoto","Maçın Adamı · Fotoğraflı","m"],["hgolvid","Haftanın Golü","m"],["ozet","Maç Özeti","m"],["hmac","Haftanın Maçı",""],["kimkaz","Kim Kazanır?",""]];
function pvVeri(k,f){try{const ms=fin().filter(x=>!isExt(x)).sort((a,b)=>matchTs(b)-matchTs(a));const m=S.matches.find(x=>x.id===f.mid&&x.state==="bitti")||ms[0];const p=P(f.pid)||P(k==="yeni"?pmNewest()?.id:S.me)||pmPlayers()[0];
  switch(k){case"skor":return m&&pvSkor(m);case"motm":return m&&pvMotm(m);case"totw":return m&&pvTotw(m);case"fiy":return m&&pvFiy(m);case"kadro":return pvKadro(hkNext());case"tablo":return pvTablo();case"krallar":return pvKrallar();
    case"FV":case"OS":case"DF":case"KL":return pvMevki(k);case"final":return pvFinal();case"kart":return p&&pvKart(p);case"yeni":return p&&pvYeni(p);case"dogum":return p&&pvDogum(p);case"kupa":return pvKupa();case"kura":return pvKura();
    case"hgol":return m&&pvHgol(m);case"veri":return m&&pvVeriM(m);case"golk":return pvYaris("g");case"asistk":return pvYaris("a");case"ksonuc":return pvKupaSonuc();case"kyol":return pvKupaAgac();case"afis":return pvAfis(hkNext());case"gozler":return pvGozler(hkNext());case"kafa":return pvKafa(hkNext());case"hmac":return pvHmac(hkNext());case"kimkaz":return pvKimKaz(hkNext());case"golanket":case"kurtanket":return pvAnket(k);case"kareler":return m&&pvKareler(m);case"takim":return m&&pvTakimFoto(m);case"motmfoto":return m&&pvMotmFoto(m);case"hgolvid":return m&&pvHgolVid(m,f.pid);case"ozet":return m&&pvOzet(m)}}catch(e){console.warn("paylaşım",k,e)}return null}
const PVS={key:"",d:null,img:{},raf:0,vid:null,vkey:"",kayit:false,yuzde:0,im(id){return this.img[id]||null}};
const pvAnah=f=>[window.__pvdv||0,f.k,f.mid||"",f.pid||"",f.fmt==="gonderi"&&!pvTekFmt(f.k)?"g":"h",PV_AN[f.k]||PV_MD[f.k]?PVS.anV||0:""].join("|");
// yazı tipleri ve fotoğraflar yüklensin (önizleme, küçük resim ve kayıt bunu bekler)
function pvYukle(d){const ids=[...new Set((d.ids||[]).filter(Boolean))];return Promise.all([document.fonts?Promise.all([document.fonts.load('800 40px Sora'),document.fonts.load('700 12px Sora'),document.fonts.load('500 12px Sora'),document.fonts.load('600 12px Sora')]).catch(()=>{}):0,...ids.map(id=>pvFotoYukle(id).then(im=>{PVS.img[id]=im}))])}
function pvHazirla(f){const key=pvAnah(f);if(PVS.key===key&&PVS.d)return Promise.resolve(PVS.d);PVS.key=key;const d=pvVeri(f.k,f);PVS.d=d;if(!d)return Promise.resolve(null);
  return pvYukle(d).then(()=>d)}
// önizleme: pencere açıkken döngü halinde oynar
function pvOnizle(){const cv=document.getElementById("pvCan");if(!cv)return;const f=S.f.pv;if(!f)return;
  pvHazirla(f).then(d=>{if(!d||!cv.isConnected)return;cancelAnimationFrame(PVS.raf);if(d.anket&&!PVS.kayit)PVS.anAkt=null;const c=cv.getContext("2d");const t0=performance.now();const sc=cv.width/PV_W;
    const TT=d.T||PV_T;const tik=now=>{if(!cv.isConnected)return;const t=((now-t0)/1000)%(TT+.6);pvCiz(c,d,Math.min(t,TT),{olcek:sc,fmt:pvTekFmt(f.k)?"":f.fmt});PVS.raf=requestAnimationFrame(tik)};PVS.raf=requestAnimationFrame(tik)})}
function pvTur(){if(typeof MediaRecorder==="undefined")return null;const L=["video/mp4;codecs=avc1.42E01E","video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"];return L.find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch(_){return false}})||null}
async function pvKaydet(){const f=S.f.pv;const d=await pvHazirla(f);if(!d||PVS.kayit)return;const tur=pvTur();const G4=f.fmt==="gonderi"&&!pvTekFmt(f.k);const cv0=document.createElement("canvas");cv0.width=1080;cv0.height=G4?1350:1920;
  if(!tur||!cv0.captureStream){toast("Bu cihaz video kaydetmeyi desteklemiyor");return}const key=pvAnah(f);
  PVS.kayit=true;PVS.yuzde=0;PVS.vid=null;pvDurum();
  try{const o={kayit:1,anim:1,fmt:f.fmt};const TT=d.T||PV_T;if(d.anket)await pvAnBasla(d.anket);if(d.md)await pvMdBasla(d.md);const c=cv0.getContext("2d");pvCiz(c,d,0,o);
  const st=cv0.captureStream(30);let rec;try{rec=new MediaRecorder(st,{mimeType:tur,videoBitsPerSecond:8e6})}catch(_){rec=new MediaRecorder(st)}
  const parca=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)parca.push(e.data)};
  const bitti=new Promise(ok=>rec.onstop=ok);rec.start(250);const t0=performance.now();
  await new Promise(ok=>{const tik=now=>{const t=(now-t0)/1000;pvCiz(c,d,Math.min(t,TT),o);PVS.yuzde=Math.min(99,Math.round(t/TT*100));pvDurum();if(t<TT+.15)requestAnimationFrame(tik);else ok()};requestAnimationFrame(tik)});
  rec.stop();await bitti;st.getTracks().forEach(x=>x.stop());
  const mp4=/mp4/.test(rec.mimeType||tur);const blob=new Blob(parca,{type:mp4?"video/mp4":"video/webm"});if(!blob.size)throw new Error("boş video");
  const ad=(String(S.settings.ig||S.settings.group_name||"yelek").toLocaleLowerCase("tr").replace(/[^a-z0-9çğıöşü]+/g,"")||"yelek")+"-"+f.k+(G4?"-gonderi":"")+(mp4?".mp4":".webm");
  PVS.vid=new File([blob],ad,{type:blob.type});PVS.vkey=key;PVS.yuzde=100}
  catch(e){console.warn("video",e);PVS.hata=key;PVS.vid=null}finally{PVS.kayit=false}render(true)}
function pvDurum(){const b=document.getElementById("pvDur");if(b)b.textContent=PVS.kayit?"Video hazırlanıyor · %"+PVS.yuzde:""}
async function pvPaylas(){let F=S.f.pv&&S.f.pv.tip!=="foto"&&PVS.vid&&PVS.vkey===pvAnah(S.f.pv)?PVS.vid:null;// 21 Ara (Mihraç): her paylaşım fotoğraf olarak da paylaşılabilir (Fotoğraf seçiliyse PNG)
  if(!F)F=await pvGorsel();if(!F)return;try{if(navigator.canShare&&navigator.canShare({files:[F]})){await navigator.share({files:[F],title:S.settings.group_name||"Yelek"});return}}catch(e){if(e&&e.name==="AbortError")return}
  const u=URL.createObjectURL(F);const a=document.createElement("a");a.href=u;a.download=F.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),8000);toast(F.type.startsWith("image")?"Görsel kaydedildi":"Video kaydedildi")}
// video kaydedilemeyen cihazlarda: videonun 6. saniyesi PNG olarak
async function pvGorsel(){const f=S.f.pv;const d=await pvHazirla(f);if(!d)return null;const G4=f.fmt==="gonderi"&&!pvTekFmt(f.k);const cv=document.createElement("canvas");cv.width=1080;cv.height=G4?1350:1920;
  pvCiz(cv.getContext("2d"),d,6,{kayit:1,fmt:f.fmt});const b=await new Promise(ok=>cv.toBlob(ok,"image/png"));if(!b){toast("Görsel oluşturulamadı");return null}
  return new File([b],"yelek-"+f.k+(G4?"-gonderi":"")+".png",{type:"image/png"})}

/* ---- pencere ---- */
// ---- Paylaşım planı (B · 20 Aralık): sıradaki paylaşım büyük kartta, altında saatli plan, Paylaşıldı işaretleri. Tahmin ve düello yok (Mihraç) ----
// 23 Ara (Mihraç): haftalık plandakiler kendi gruplarında, planda olmayanlar silinmeden en altta "Diğer"de. Kupa maçı sonucu yalnız şampiyon belli olunca Kupa grubundadır
const PV_G=[["ANKET",["kimkaz","golanket"]],["FOTOĞRAF VE VİDEO",["kareler","hgolvid"]],["MAÇ ÖNCESİ",["kadro","kafa","afis"]],["MAÇ SONRASI",["skor","motm","fiy","totw"]],["LİG",["tablo","FV","OS","DF","KL","final"]],["KUPA",["kyol","ksonuc"]],
  ["DİĞER",["hmac","gozler","kurtanket","takim","motmfoto","ozet","hgol","veri","krallar","golk","asistk","kupa","ksonuc","kura","kart","yeni","dogum"]]];
const PV_MV=["FV","OS","DF","KL"];
const PV_ONCE=["kadro","afis","kafa","gozler","kupa","hmac","kimkaz"];
const pvSampVar=()=>{const c=typeof CUP==="function"&&CUP();return!!c&&cupDone(c)};
const pvAd=k=>k==="ksonuc"&&pvSampVar()?"Kupa Şampiyonu":(PV_L.find(x=>x[0]===k)||[k,k])[1];
const pvSon=()=>{const L=fin();return L[L.length-1]||null};
const pvKim=(k,f)=>f.pid||(k==="yeni"?(pmNewest()||{}).id:S.me)||(pmPlayers()[0]||{}).id||"";
// paylaşımın bağlı olduğu maç ya da oyuncu: Paylaşıldı işareti buna göre tutulur
function pvBag(k,f){const it=PV_L.find(x=>x[0]===k);if(!it)return"";if(it[2]==="p")return pvKim(k,f);if(PV_ONCE.includes(k))return(hkNext()||{}).id||f.mid||"";
  const mm=f.mid&&S.matches.find(x=>x.id===f.mid);return mm?mm.id:((pvSon()||{}).id||"")}
// 22 Ara: maçın tarihi de anahtarda. Maç ertelenince (21 → 28 Aralık) eski haftanın işareti yeni haftayı "Paylaşıldı" göstermesin
const pvPAnah=(k,f)=>{const b=pvBag(k,f),m=b&&S.matches.find(x=>x.id===b);return k+"|"+b+(m?"|"+m.date:"")};
// Paylaşıldı işaretleri bu cihazda tutulur (30 gün)
const PV_OK="yelek_pv_ok";
const pvOkYerel=()=>{try{return JSON.parse(localStorage.getItem(PV_OK)||"{}")||{}}catch(_){return{}}};
// 21 Ara: Paylaşıldı işareti ortak (sunucu, pv_ok_*). Sunucudan gelen liste esas; cevap gelene kadar cihazdaki işaret de sayılır
const PVOK={L:null,t:0,ekip:null};
const pvOkL=()=>PVOK.L?{...PVOK.L}:pvOkYerel();
async function pvOkYukle(zorla){if(!S.loaded||S.fol||!myPid())return;if(!zorla&&PVOK.L&&Date.now()-PVOK.t<6e4)return;try{const r=await rpc("pv_ok_list",{});if(r&&r.ok){const o={};Object.entries(r.rows||{}).forEach(([a,v])=>{o[a]=Date.parse(v.at)||Date.now()});PVOK.L=o;PVOK.t=Date.now();PVOK.ekip=Array.isArray(r.ekip)?r.ekip:[];if(S.sheet&&S.sheet.type==="pm")render(true)}}catch(_){}}
function pvOkYaz(a,v){const o=pvOkYerel();if(v)o[a]=Date.now();else delete o[a];const s=Date.now()-30*864e5;Object.keys(o).forEach(k=>{if(o[k]<s)delete o[k]});try{localStorage.setItem(PV_OK,JSON.stringify(o))}catch(_){}
  if(PVOK.L){if(v)PVOK.L[a]=Date.now();else delete PVOK.L[a]}rpc("pv_ok_set",{p_anah:a,p_on:!!v}).then(()=>pvPlanYaz(true)).catch(()=>{})}
// plan (23 Ara, Mihraç): dört gün, 13 paylaşım. Maçtan 2 gün önce (Cmt) puan durumu, kupa ağacı, kadrolar; 1 gün önce (Paz) kafa kafaya;
// maç günü afiş + kim kazanır, maç gecesi sonuç, maçın adamı, fiyasko, haftanın takımı; ertesi gün (Sal) gol anketi, kareler, anketi kazanan gol (Reels). Kupadan yalnız ağaç, final sonrası şampiyon. Saatler sunucuya da yazılır (pvPlanYaz), bildirim oradan gider
function pvPlan(){const now=Date.now(),G=[],ok=pvOkL();
  const at=(m,gun,saat)=>{const d=parseYmd(m.date);d.setDate(d.getDate()+gun);const[h,mi]=saat.split(":").map(Number);d.setHours(h,mi||0,0,0);return d.getTime()};
  const ekle=(k,f,ts,o)=>{o=o||{};let d=null,an=false;if(!o.bek){const v=pvVeri(k,f);if(PV_AN[k]){an=true;d=pvAnHazir(k)?v:null}else if(PV_MD[k]){if(v){an=true;d=pvMdHazir(k)?v:null}}else d=v}if(!d&&!an&&o.atla)return;const a=pvPAnah(k,f);if(G.some(x=>x.a===a))return;
    // 21 Ara (Mihraç): haftalık akışın bütün günleri görünür; gün geçince paylaşılmayan "Paylaşılmadı" olur, öne çıkmaz, bildirim ve şeritte yer almaz
    const okx=!!ok[a],gec=!okx&&pvGunNo(ts)<0;
    G.push({k,f,ts,a,ok:okx,gec,hazir:!!d&&!gec,an:an&&!gec,neden:gec?"Paylaşılmadı":d?"":(o.bek||(an&&PV_MD[k]?PV_MD[k].bos:o.neden)||"Hazır değil"),kos:o.kos||"",gun:o.gun})};
  const cup=typeof CUP==="function"&&CUP();const KB="Kadrolar Kurulunca",SK="Skor Girilince",OY="Oylama Bitince";
  // maç gecesi ve ertesi gün: maçın saatine göre (21:00 maçta 22:30 · 23:30 · 23:35 · 23:40)
  // oylamalı üçü (maçın adamı, haftanın takımı, fiyasko) maçın sonuçları açılınca hazır: oylama kapanmış ve saha verisi girilmiş (mDone)
  const sonra=(m,f,bitti,gn)=>{const mt=matchTs(m);const acik=bitti&&mDone(m);const o=x=>acik?{neden:x,kos:"sonuc"}:{bek:x,kos:"sonuc"};
    // 21 Ara (Mihraç, "maç gecesi"): 21:00 maçta 22:30 Maç sonucu · 23:30 Maçın adamı · 23:35 Fiyasko · 23:40 Haftanın takımı
    ekle("skor",f,mt+90*6e4,bitti?{gun:gn}:{bek:SK,kos:"skor",gun:gn});ekle("motm",f,mt+150*6e4,{...o(OY),gun:gn});ekle("fiy",f,mt+155*6e4,{...o(OY),gun:gn,atla:acik});ekle("totw",f,mt+160*6e4,{...o(OY),gun:gn});
    // sezonun son maçından sonraki gün: 12:00 Sezonun şampiyonu, 14:00–17:00 dört mevki "Belli Oldu"; kupa finalinden sonraki gün 12:30 Kupa şampiyonu
    if(bitti&&+m.season===+hkSeason().yr&&hkSeason().F.length>=sLen()){ekle("final",f,at(m,1,"12:00"),{atla:1});[["KL","14:00"],["DF","15:00"],["OS","16:00"],["FV","17:00"]].forEach(([k,sa])=>ekle(k,f,at(m,1,sa),{atla:1}))}
    if(bitti&&cup&&(cupMatch(cup,"f")||{}).id===m.id&&cupFinal(cup))ekle("ksonuc",f,at(m,1,"12:30"),{atla:1});
    // 23 Ara (Mihraç): önce anket, akşam anketi kazanan golün Reels'i
    ekle("golanket",f,at(m,1,"12:00"),bitti?{neden:"Video Yükle"}:{bek:SK,kos:"skor"});ekle("kareler",f,at(m,1,"16:00"),bitti?{}:{bek:SK,kos:"skor"});ekle("hgolvid",f,at(m,1,"20:00"),bitti?{atla:1}:{bek:SK,kos:"skor"})};
  // maç öncesi günler (Cmt · Paz · Pzt); es: geçmiş haftanın satırları (veri aranmaz, yalnız paylaşıldı/paylaşılmadı görünür)
  const once=(m,f,bk,kb,gn,es)=>{const mt=matchTs(m),b=x=>es?{...x,bek:es,kos:"",atla:0}:x;
    ekle("tablo",f,at(m,-2,"13:00"),b({atla:1}));if(cup&&(cupOfMid(cup,m.id)||!cupDone(cup)))ekle("kyol",f,at(m,-2,"16:00"),b({atla:1}));ekle("kadro",f,at(m,-2,"20:05"),b({bek:bk,kos:kb}));
    ekle("kafa",f,at(m,-1,"13:00"),b({bek:bk,kos:kb}));
    ekle("afis",f,Math.min(at(m,0,"12:00"),mt-2*36e5),b({bek:bk,kos:kb,gun:gn}));ekle("kimkaz",f,Math.min(at(m,0,"15:00"),mt-36e5),b({bek:bk,kos:kb,gun:gn}));
    // 21 Ara (Mihraç: "3 haftada bir"): sezon sürerken her 3 haftada bir dört mevki yarışı maç öncesi hafta sonuna yayılır
    {const nF=hkSeason().F.length;if(!es&&nF>0&&nF%3===0&&nF<sLen()){ekle("KL",f,at(m,-2,"16:30"),{atla:1});ekle("DF",f,at(m,-2,"18:00"),{atla:1});ekle("OS",f,at(m,-1,"16:00"),{atla:1});ekle("FV",f,at(m,-1,"18:00"),{atla:1})}}};
  const m0=hkNextAny();
  if(m0&&matchTs(m0)>now-6*36e5&&matchTs(m0)<now+8*864e5){const mt=matchTs(m0),tam=pvTam(m0),bk=tam?"":KB,kb=tam?"":"kadro",f={mid:m0.id},gn=parseYmd(m0.date).toDateString();
    once(m0,f,bk,kb,gn,null);if(m0.state!=="bitti")sonra(m0,f,false,gn)}
  // son biten maç: skor girildiyse (oylama ya da saha verisi beklense de) maç sonrası satırları ondan
  const s=S.matches.filter(x=>x.state==="bitti"&&!isExt(x)&&!x.archived).sort((a,b)=>matchTs(b)-matchTs(a))[0];if(s&&now-matchTs(s)<3*864e5){const gn=parseYmd(s.date).toDateString();if(!m0||m0.id!==s.id)once(s,{mid:s.id},"","",gn,"Geçti");sonra(s,{mid:s.id},true,gn)}
  return G.sort((a,b)=>a.ts-b.ts)}
// plan sunucuya: saati gelince paylaşım ekibine bildirim gider (private.pv_bildir). Hazır olmayan satır koşuluyla yazılır (kadro, skor, oylama); bir kez yazılınca 10 dk içinde tekrar yazılmaz
const pvEkip=()=>(PVOK.ekip||[]).map(String);// ekip sunucuda (private.pv_ekip), pv_ok_list ile gelir
function pvBilMetin(x){if(PV_AN[x.k])return"İki videoyu seç, şablon hazırlansın";if(x.k==="hgolvid")return"Anketi kazanan golün videosunu seç";if(PV_MD[x.k])return"Fotoğrafları seç, şablon hazırlansın";if(x.k==="kimkaz")return"Anketi hikâyeye koy";return"Paylaşım hazır, Paylaş'ı aç"}
async function pvPlanYaz(zorla){if(!S.loaded||S.fol||!myPid()||!pvEkip().includes(String(myPid()))||S._pvy)return;
  let L;try{L=pvPlan()}catch(_){return}const now=Date.now();
  const R=L.filter(x=>!x.ok&&!x.gec&&x.ts>now-20*36e5&&(x.hazir||x.an||x.kos)).map(x=>({a:x.a,k:x.k,ad:pvAd(x.k),mid:x.f.mid||null,ts:new Date(x.ts).toISOString(),kos:x.hazir||x.an?"":x.kos,metin:pvBilMetin(x)}));
  const imza=JSON.stringify(R);if(!zorla&&S._pvyI===imza&&now-(S._pvyT||0)<10*6e4)return;S._pvy=1;
  try{const r=await rpc("pv_plan_yaz",{p_rows:R});if(r&&r.ok){S._pvyI=imza;S._pvyT=now}}catch(_){}S._pvy=0}
const pvSaat=ts=>{const d=new Date(ts);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
function pvGunY(ts){const d=new Date(ts),b=new Date();d.setHours(0,0,0,0);b.setHours(0,0,0,0);const n=Math.round((d-b)/864e5);return n===0?"Bugün":n===1?"Yarın":n===-1?"Dün":GUNLER[d.getDay()]}
const pvFmtAd=k=>PV_AN[k]||k==="kimkaz"?"Hikâye · Anket":PV_MD[k]?(PV_MD[k].fmt==="g"?"Gönderi · Hikâye":PV_MD[k].fmt==="h"?(k==="ozet"||k==="hgolvid"?"Reels":"Hikâye · Video"):"Hikâye · Gönderi"):["afis","skor","tablo","kadro","kyol"].includes(k)?"Hikâye · Gönderi":"Hikâye";
// önizlemeler: videonun 6. saniyesi, tek kare
async function pvMenuCiz(L){const ciz=(o,d)=>{const cv=document.getElementById(o.cid);if(!cv)return false;try{pvCiz(cv.getContext("2d"),d,6,{olcek:cv.width/PV_W,kayit:1})}catch(e){console.warn("önizleme",o.k,e)}return true};
  const D=L.map(o=>{let d=null;try{d=pvVeri(o.k,o.f)}catch(_){}return d});L.forEach((o,i)=>{if(D[i])ciz(o,D[i])});
  for(let i=0;i<L.length;i++){if(!D[i])continue;try{await Promise.race([pvYukle(D[i]),new Promise(r=>setTimeout(r,4000))])}catch(_){}ciz(L[i],D[i])}}
const pvAcAt=(k,f)=>`data-act="pvAc" data-k="${k}" data-mid="${esc(f.mid||"")}" data-pid="${esc(f.pid||"")}"`;
// 21 Ara (Mihraç): sıralama takvime göre. Önce bugün ve sonraki günler (saat sırasıyla), geçmiş günlerde kalanlar en altta; Şimdi sırada da bugünden seçilir
const pvGunNo=ts=>{const d=new Date(ts),b=new Date();d.setHours(0,0,0,0);b.setHours(0,0,0,0);return Math.round((d-b)/864e5)};
function pvPlanHtml(L,th){const now=Date.now();
  // 21 Ara (Mihraç): "Sırada ne varsa en üstte olsun". Sıra: ŞİMDİ SIRADA (paylaşılmamış, günü geçmemiş en yakın paylaşım),
  // ardından sonrakiler saat sırasıyla gün başlıklarıyla; paylaşılanlar ve günü geçip paylaşılmayanlar en altta "Geçmiş" altında, yeniden eskiye.
  const gel=L.filter(x=>!x.ok&&!x.gec).sort((a,b)=>a.ts-b.ts),gec=L.filter(x=>x.ok||x.gec).sort((a,b)=>b.ts-a.ts);
  const ilk=gel[0];
  const gunAd=ts=>{const d=new Date(ts);return GUNLER[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)};
  const sat=(x,i,gunlu)=>{const cid="pvTh_"+i;if(x.hazir||x.ok)th.push({cid,k:x.k,f:x.f});const acik=x.hazir||x.an||x.ok;
    const chip=x.ok?`<span class="yn-pp-c ok">${ynI("check",14)} Paylaşıldı</span>`:x.gec?`<span class="yn-pp-c gc">Paylaşılmadı</span>`:x.hazir?`<span class="yn-pp-c hz">Hazır</span>`:`<span class="yn-pp-c${x.an?" yk":""}">${esc(x.neden)}</span>`;
    return `<button class="yn-pp-r${x.ok?" ok":""}${x.gec?" gc":""}${acik?"":" bek"}" ${acik?pvAcAt(x.k,x.f):`data-act="pvBek" data-v="${esc(x.neden)}"`}>${x.hazir||x.ok?`<canvas id="${cid}" width="90" height="160" aria-hidden="true"></canvas>`:`<span class="yn-pp-bos" aria-hidden="true"></span>`}<span class="yn-pp-rt"><b>${esc(pvAd(x.k))}</b><small>${(gunlu?(d=>d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)+" ")(new Date(x.ts)):"")+pvSaat(x.ts)+" · "+pvFmtAd(x.k)}</small></span>${chip}</button>`};
  let h="";
  if(ilk){h+=`<h3 class="yn-et yn-pvs-h">ŞİMDİ SIRADA</h3>`;
    if(ilk.hazir){th.push({cid:"pvTh_ilk",k:ilk.k,f:ilk.f});const gelmis=ilk.ts<=now;
      h+=`<div class="yn-pp-s"><canvas id="pvTh_ilk" width="270" height="480" aria-hidden="true"></canvas><div class="yn-pp-sb"><b>${esc(pvAd(ilk.k))}</b><span class="yn-pp-f">${pvFmtAd(ilk.k)}</span>
      <small>Önerilen Saat</small><strong>${gelmis?"Şimdi":pvGunY(ilk.ts)+" "+pvSaat(ilk.ts)}</strong><small>Metin</small><strong>Hazır, Kopyala Yapıştır</strong><button class="yn-pp-git" ${pvAcAt(ilk.k,ilk.f)}>Hazırla</button></div></div>`}
    else h+=`<div class="yn-pp-l">${sat(ilk,"s0",pvGunNo(ilk.ts)!==0)}</div>`}
  const kal=gel.slice(1);
  if(kal.length){let gun="";kal.forEach((x,i)=>{const d=new Date(x.ts),gn=pvGunNo(x.ts);
    const ek=(x.gun&&d.toDateString()===x.gun?" · MAÇ GÜNÜ":"")+(gn===0?" · BUGÜN":gn===1?" · YARIN":"");const lab=pvUp(gunAd(x.ts))+ek;
    if(lab!==gun){if(gun)h+=`</div>`;gun=lab;h+=`<h3 class="yn-et">${esc(lab)}</h3><div class="yn-pp-l">`}h+=sat(x,"g"+i)});h+=`</div>`}
  if(gec.length)h+=`<h3 class="yn-et yn-pp-gh">GEÇMİŞ</h3><div class="yn-pp-l">${gec.map((x,i)=>sat(x,"p"+i,true)).join("")}</div>`;
  if(!L.length)h+=`<div class="yn-bos">Planlı Paylaşım Yok</div>`;
  return h}
// şablonlar sekmesi: gruplu, önizlemeli ızgara
function pvTum(th){const ok=new Set(PV_L.map(x=>x[0]).filter(k=>pvVeri(k,{})));if(!ok.size)return `<div class="yn-bos">Paylaşılacak Bir Şey Yok</div>`;
  const grup=([g,L])=>{let mv=false;const B=L.filter(k=>{if(!ok.has(k)||k==="ksonuc"&&pvSampVar()!==(g==="KUPA"))return false;if(PV_MV.includes(k)){if(mv)return false;mv=true}return true});if(!B.length)return"";
    return `<h3 class="yn-et">${g}</h3><div class="yn-pp-g">${B.map(k=>{const cid="pvTg_"+k;th.push({cid,k,f:{}});return `<button class="yn-pp-gi" ${pvAcAt(k,{})}><canvas id="${cid}" width="180" height="320" aria-hidden="true"></canvas><b>${esc(PV_MV.includes(k)?"Mevki ödülleri":pvAd(k))}</b></button>`}).join("")}</div>`};
  return PV_G.map(grup).join("")}
// paylaş ana ekranı: Plan · Anket · Şablonlar sekmeleri (B · 20 Aralık)
// 21 Ara (Mihraç): "Anket sekmesini iptal et". Sekmeler yalnız Plan · Şablonlar; anketler Plan satırından ve Şablonlar'dan açılır
function pvAna(f){const sek=f.sek==="tum"?"tum":"plan";const L=pvPlan(),th=[];
  const body=sek==="tum"?pvTum(th):pvPlanHtml(L,th);setTimeout(()=>pvMenuCiz(th),0);
  return `<div class="yn yn-pen yn-pp">${ynUstBar("","Paylaş","",'data-act="close"')}${ynBolme([["plan","Plan"],["tum","Şablonlar"]],sek,"pv_sek","Paylaşım Bölümleri","yn-pp-sek")}${body}</div>`}
// paylaşım metni: kısa açıklama + etiketler (kopyala yapıştır)
function pvMetin(k,f){try{const ms=fin().filter(x=>!isExt(x)).sort((a,b)=>matchTs(b)-matchTs(a));const m=S.matches.find(x=>x.id===f.mid&&x.state==="bitti")||ms[0];const nx=hkNext();const ad=id=>shortName(nameOf(id));
  const lig=String((S.settings&&S.settings.group_name)||"Yelek").split(/\s+/).filter(Boolean).map(w=>w[0].toLocaleUpperCase("tr")+w.slice(1)).join("");const tg="\n\n#"+lig+" #halısaha";const inf=m&&S.mInfo[m.id]||{};
  const ana=(()=>{switch(k){
    case"kadro":return nx&&pvHafta(nx)+". haftanın kadroları belli oldu: "+nmOf(nx,"A")+" – "+nmOf(nx,"B")+". Maç "+pvGunSoz(nx).toLocaleLowerCase("tr")+(nx.time?", saat "+String(nx.time).slice(0,5):"")+".";
    case"afis":return nx&&"Match day! "+pvGunSoz(nx)+" sahadayız. "+nmOf(nx,"A")+" – "+nmOf(nx,"B")+(nx.time?", saat "+String(nx.time).slice(0,5):"")+".";
    case"gozler":{const o=nx&&pvGozSec(nx);return o&&"Gözler "+ad(o.id)+" üzerinde: son "+o.n+" maçında "+o.g+" gol, "+o.a+" asist."}
    case"hmac":return nx&&pvHafta(nx)+". haftanın maçı: "+nmOf(nx,"A")+" – "+nmOf(nx,"B")+". "+pvGunSoz(nx)+(nx.time?", saat "+String(nx.time).slice(0,5):"")+((S.settings&&S.settings.field_name)?", "+S.settings.field_name:"")+".";
    case"kimkaz":return nx&&"Kim kazanır? "+nmOf(nx,"A")+" ya da "+nmOf(nx,"B")+". Oyunu ver.";
    case"kafa":return nx&&"Kâğıt üstünde kim önde? "+nmOf(nx,"A")+" güç "+fN1(pvTakimGuc(nx,"A"))+", "+nmOf(nx,"B")+" güç "+fN1(pvTakimGuc(nx,"B"))+".";
    case"skor":return m&&pvHafta(m)+". hafta: "+nmOf(m,"A")+" "+m.score_a+" – "+m.score_b+" "+nmOf(m,"B")+".";
    case"motm":return inf.motm&&P(inf.motm)&&pvHafta(m)+". haftanın maçın adamı: "+ad(inf.motm)+".";
    case"fiy":return inf.fiy&&P(inf.fiy)&&pvHafta(m)+". haftanın fiyaskosu: "+ad(inf.fiy)+".";
    case"totw":return m&&pvHafta(m)+". haftanın takımı belli oldu.";
    case"kyol":{const c=CUP(),D=c&&pvAgacVeri(c);if(!D)return"";const kt=(id,o)=>{const n=cupN(c,id);return n&&ad(cupSide(c,n,o||cupWinK(c,id)))};if(D.w)return"Kupa ağacı tamamlandı. Şampiyon "+ad(D.w)+".";
      const n=D.cur;return(D.son?kt(D.son)+(cupN(c,D.son).r===3?" finalde. ":" tur atladı. "):"")+(n?(n.r===4?"Kupada büyük final: ":"Kupada sıradaki "+(n.r===3?"yarı final":n.r+". tur")+" maçı: ")+kt(n.id,"a")+" – "+kt(n.id,"b")+".":"")}
    case"ksonuc":{const c=CUP();if(c&&cupDone(c))return"Yelek Kupası'nın şampiyonu "+ad(cupWin(c,"f"))+"!";break}
    case"hgol":return inf.gol&&P(inf.gol)&&pvHafta(m)+". haftanın golü: "+ad(inf.gol)+".";
    case"veri":return m&&pvHafta(m)+". haftanın saha verileri.";
    case"tablo":{const{F}=hkSeason();const L=F.length?ligTable(F):[];return L.length&&F.length+". haftadan sonra zirvede "+ad(L[0].id)+" var."}
    case"golk":return"Gol krallığı yarışında son durum.";case"asistk":return"Asist krallığı yarışında son durum.";
    case"yeni":{const p=P(pvKim(k,f));return p&&"Aramıza hoş geldin "+shortName(p.name)+"!"}
    case"dogum":{const p=P(pvKim(k,f));return p&&"İyi ki doğdun "+shortName(p.name)+"!"}
    case"kart":{const p=P(pvKim(k,f));return p&&shortName(p.name)+" kartını tanıyın."}
    case"kareler":return m&&pvHafta(m)+". haftadan kareler. "+nmOf(m,"A")+" "+m.score_a+" – "+m.score_b+" "+nmOf(m,"B")+".";
    case"takim":return m&&pvHafta(m)+". hafta: "+nmOf(m,"A")+" "+m.score_a+" – "+m.score_b+" "+nmOf(m,"B")+".";
    case"motmfoto":return inf.motm&&P(inf.motm)&&pvHafta(m)+". haftanın maçın adamı: "+ad(inf.motm)+".";
    case"hgolvid":{const g=pvGolAtan(m,f.pid);return g&&"Ankette siz seçtiniz: "+pvHafta(m)+". haftanın golü "+ad(g)+"."}
    case"ozet":return m&&pvHafta(m)+". haftanın özeti: "+nmOf(m,"A")+" "+m.score_a+" – "+m.score_b+" "+nmOf(m,"B")+"."+(inf.motm&&P(inf.motm)?" Maçın adamı "+ad(inf.motm)+".":"");
    case"golanket":case"kurtanket":{const s=pvSon(),A=pvAnSlot(k);const n=x=>x&&x.ad?x.ad:"";return(s?pvHafta(s)+". haftanın":"Haftanın")+" en güzel "+PV_AN[k].s+" hangisi?"+(n(A.A)||n(A.B)?"\nA: "+(n(A.A)||"…")+" · B: "+(n(A.B)||"…"):"")+"\nHikâyedeki ankete oy ver."}}})();
  return String(ana||pvAd(k)+".").replace(/\.\.+$/,".").replace(/\.\. /g,". ")+tg}catch(e){return pvAd(k)+"."}}
const pvFmt=f=>f.fmt==="gonderi"?"gonderi":"hikaye";
function ynPaylas(){const f=S.f.pv||(S.f.pv={k:"",mid:"",pid:""});if(!f.k)return pvAna(f);const varL=PV_L.filter(([k])=>pvVeri(k,f));
  if(!varL.some(x=>x[0]===f.k)){f.k="";return pvAna(f)}const it=PV_L.find(x=>x[0]===f.k);const geri='data-act="ynSec" data-k="pv_k" data-v=""';
  const ms=fin().filter(x=>!isExt(x)).sort((a,b)=>matchTs(b)-matchTs(a));const mid=f.mid&&ms.some(x=>x.id===f.mid)?f.mid:(ms[0]&&ms[0].id);const pid=pvKim(f.k,f);
  let sec="",pan="";
  if(it[2]==="m"&&ms.length){const mm=ms.find(x=>x.id===mid)||ms[0];sec+=ynSecBtn("pvm",pvHafta(mm)+". hafta");pan+=ynSecim("pvm","Maç",ms.slice(0,20).map(x=>[x.id,pvHafta(x)+". hafta",(yrOf(x)!==curYr()?yrOf(x)+". Sezon · ":"")+GUNLER[parseYmd(x.date).getDay()]+" "+fmtShort(x.date),{sag:`<b class="yn-secsk num">${x.score_a} – ${x.score_b}</b>`}]),mid,"pv_mid")}
  if(it[2]==="p"){const pp=P(pid);sec+=ynSecBtn("pvp",pp?shortName(pp.name):"Oyuncu");pan+=ynSecim("pvp","Oyuncu",pmPlayers().map(p=>[p.id,esc(p.name),"",{ic:ynFoto(p.id,"yn-seclf")}]),pid,"pv_pid")}
  if(f.k==="hgolvid"){const mm=ms.find(x=>x.id===mid),G=mm?pvGolcu(mm):[],g=pvGolAtan(mm,f.pid);if(G.length>1){sec+=ynSecBtn("pvg",g?shortName(nameOf(g)):"Golü Atan");pan+=ynSecim("pvg","Golü Atan",G.map(p=>[p,esc(nameOf(p)),"",{ic:ynFoto(p,"yn-seclf")}]),g,"pv_pid")}}
  const AN=!!PV_AN[f.k],ank=AN&&pvAnHazir(f.k),MD=!!PV_MD[f.k],FOTO=MD&&PV_MD[f.k].tur==="foto",mdh=MD&&pvMdHazir(f.k);const tip=FOTO?"foto":f.tip==="foto"?"foto":"video";const fm=pvTekFmt(f.k)?"hikaye":pvFmt(f),key=pvAnah(f),hazir=PVS.vid&&PVS.vkey===key,kayitVar=!!pvTur(),pa=pvPAnah(f.k,f),pok=!!pvOkL()[pa];
  if(AN){const s=pvAnSlot(f.k);const sn=v=>{v=Math.max(0,v||0);return Math.floor(v/60)+":"+String(Math.floor(v%60)).padStart(2,"0")};
    sec="";pan=`<h3 class="yn-et">VİDEOLAR</h3><div class="yn-pp-v">${["A","B"].map(h=>{const x=s[h],v=x&&x.el;return `<div class="yn-pp-vs"><span class="yn-pp-vh ${h==="A"?"a":"b"}">${h}</span><div class="yn-pp-vi">
      <input type="text" maxlength="24" data-pv-ad="${h}" data-pv-k="${f.k}" value="${esc(x&&x.ad||"")}" placeholder="${h==="A"?"Ör. Rıfat · 2-1":"Ör. Mert · 3-3"}" aria-label="${h} videosunun adı">
      ${v?`<input type="range" min="0" max="${Math.max(0,(x.sure||0)-1).toFixed(1)}" step="0.1" value="${(x.bas||0).toFixed(1)}" data-pv-bas="${h}" data-pv-k="${f.k}" aria-label="${h} videosunun başlangıcı"><small id="pvBas_${h}">Başlangıç ${sn(x.bas)} · ${sn(pvAnKal(x))} oynar</small>${(v.videoWidth||16)/(v.videoHeight||9)>344/276+.02?`<div class="yn-seg yn-pp-yon" role="group" aria-label="${h} videosunun kadrajı">${[[0,"Sol"],[.5,"Orta"],[1,"Sağ"]].map(([y,l])=>{const on=(x.yon==null?.5:x.yon)===y;return `<button class="${on?"on":""}" data-act="pvYon" data-h="${h}" data-v="${y}" aria-pressed="${on}">${l}</button>`}).join("")}</div>`:""}`:`<small>16:9 yatay video, en çok 15 saniyesi kullanılır</small>`}</div>
      <label class="yn-pp-vy">${v?"Değiştir":"Video Seç"}<input type="file" accept="video/*" data-pv-vid="${h}" data-pv-k="${f.k}" class="yn-pp-fi"></label></div>`}).join("")}</div>`+pan}
  if(MD){const L=pvMdSlot(f.k),cf=PV_MD[f.k];const dl=L.filter(x=>x&&x.el).length;const gs=Math.min(cf.n,Math.max(cf.min,dl+1));const sn=v=>{v=Math.max(0,v||0);return Math.floor(v/60)+":"+String(Math.floor(v%60)).padStart(2,"0")};const mx=f.k==="ozet"?8:15;
    pan=`<h3 class="yn-et">${cf.et}</h3><div class="yn-pp-v">${[...Array(gs)].map((_,i)=>{const x=L[i],v=x&&x.el,vid=v&&v.play;const kal=vid?Math.max(0,Math.min(mx,(x.sure||0)-(x.bas||0))):0;
      return `<div class="yn-pp-vs"><span class="yn-pp-vh a">${i+1}</span><div class="yn-pp-vi">${cf.ad?`<input type="text" maxlength="24" data-pv-ad="${i}" data-pv-k="${f.k}" value="${esc(x&&x.ad||"")}" placeholder="${f.k==="ozet"?"Ör. 1-0 · Rıfat":"Ör. Rıfat · 2-1"}" aria-label="${i+1}. yuvanın yazısı">`:""}
      ${vid?`<input type="range" min="0" max="${Math.max(0,(x.sure||0)-1).toFixed(1)}" step="0.1" value="${(x.bas||0).toFixed(1)}" data-pv-bas="${i}" data-pv-k="${f.k}" aria-label="${i+1}. videonun başlangıcı"><small id="pvBas_${i}">Başlangıç ${sn(x.bas)} · ${sn(kal)} oynar</small>`:`<small>${v?"Fotoğraf eklendi":cf.tur==="video"?"16:9 yatay video, en çok "+mx+" saniyesi":"Telefonundan fotoğraf seç"}</small>`}</div>
      <label class="yn-pp-vy">${v?"Değiştir":cf.bos}<input type="file" accept="${cf.tur==="video"?"video/*":"image/*"}" data-pv-vid="${i}" data-pv-k="${f.k}" class="yn-pp-fi"></label></div>`}).join("")}</div>`+pan}
  const ana=AN&&!ank?`<button class="yn-pp-bir" disabled>İki videoyu da ekle</button>`:MD&&!mdh?`<button class="yn-pp-bir" disabled>${PV_MD[f.k].bos}</button>`:FOTO||tip==="foto"?`<button class="yn-pp-bir" data-act="pvPaylas">Paylaş</button>`:PVS.kayit?`<button class="yn-pp-bir" disabled id="pvDur">Hazırlanıyor · %${PVS.yuzde}</button>`:hazir?`<button class="yn-pp-bir" data-act="pvPaylas">Paylaş</button>`:kayitVar&&PVS.hata!==key?`<button class="yn-pp-bir" disabled id="pvDur">Hazırlanıyor</button>`:`<button class="yn-pp-bir" data-act="pvPaylas">Görseli paylaş</button>`;
  setTimeout(()=>{pvOnizle();const g=S.f.pv;if(g&&g.k===f.k&&tip!=="foto"&&!PVS.kayit&&!hazir&&kayitVar&&PVS.hata!==key&&(!AN||ank)&&(!MD||(mdh&&!FOTO)))pvKaydet()},0);
  return `<div class="yn yn-pen yn-pp yn-pph">${ynUstBar("",esc(pvAd(f.k)),"",geri)}${pvTekFmt(f.k)?"":ynBolme([["hikaye","Hikâye 9:16"],["gonderi","Gönderi 4:5"]],fm,"pv_fmt","Format")}${FOTO?"":ynBolme([["video","Video"],["foto","Fotoğraf"]],tip,"pv_tip","Paylaşım Biçimi")}${sec?`<div class="yn-secs">${sec}</div>`:""}
    <div class="yn-pp-k${fm==="gonderi"?" g":""}"><canvas id="pvCan" width="540" height="${fm==="gonderi"?675:960}" aria-label="${esc(pvAd(f.k))} önizlemesi"></canvas></div>
    ${AN||MD?pan:""}<h3 class="yn-et">PAYLAŞIM METNİ</h3><div class="yn-pp-m"><p id="pvMetinP">${esc(pvMetin(f.k,f))}</p><button class="yn-pp-kop" data-act="pvKopya">Kopyala</button></div>${PV_IG[f.k]?`<h3 class="yn-et">INSTAGRAM İPUCU</h3><div class="yn-pp-m"><p>${esc(PV_IG[f.k])}</p></div>`:""}
    <div class="yn-pp-b">${ana}<button class="yn-pp-iki${pok?" on":""}" data-act="pvOk" aria-pressed="${pok}">${pok?ynI("check",18)+" Paylaşıldı":"Paylaşıldı"}</button></div>${AN||MD?"":pan}</div>`}
// anket: video seç, ad yaz, başlangıcı kaydır
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.pvK)return;const k=t.dataset.pvK;
  if(t.dataset.pvVid){const fl=t.files&&t.files[0];t.value="";if(fl){if(PV_MD[k])pvMdYukle(k,+t.dataset.pvVid,fl);else pvAnYukle(k,t.dataset.pvVid,fl)}return}
  if(t.dataset.pvAd||t.dataset.pvBas){PVS.anV=(PVS.anV||0)+1;PVS.vid=null;render(true)}});
document.addEventListener("input",e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.pvK)return;const k=t.dataset.pvK,s=PV_MD[k]?pvMdSlot(k):pvAnSlot(k);
  if(t.dataset.pvAd){const h=PV_MD[k]?+t.dataset.pvAd:t.dataset.pvAd;if(!s[h])s[h]={ad:""};s[h].ad=t.value.slice(0,24);const p=document.getElementById("pvMetinP");if(p)p.textContent=pvMetin(k,S.f.pv||{});return}
  if(t.dataset.pvBas){const x=s[PV_MD[k]?+t.dataset.pvBas:t.dataset.pvBas];if(!x||!x.el)return;x.bas=+t.value||0;try{x.el.currentTime=x.bas}catch(_){}const l=document.getElementById("pvBas_"+t.dataset.pvBas);if(l){const sn=v=>Math.floor(v/60)+":"+String(Math.floor(v%60)).padStart(2,"0");const mx=k==="ozet"?8:15;l.textContent="Başlangıç "+sn(x.bas)+" · "+sn(Math.max(0,Math.min(mx,(x.sure||0)-x.bas)))+" oynar"}}});

function sheetHtml(){const em=S.sheet&&S.sheet.type==="eval"&&S.matches.find(x=>x.id===S.sheet.mid);return em?inM(em,_sheetHtml):_sheetHtml()}
function _sheetHtml(){const t=S.sheet.type;if(t==="gmInfo")return sheetGmInfo();if(t==="gmNotes")return sheetGmNotes();if(t==="oda")return sheetOda();if(t==="betNotes")return sheetBetNotes();if(t==="betCom")return sheetBetCom();if(t==="duello")return sheetDuello();
  
  
  
  
  return t==="hos"?sheetHos():t==="zSira"?sheetZSira():"";}

/* ================= Parçalar ================= */
const SIL=`<svg viewBox="0 0 100 104" aria-hidden="true"><circle cx="50" cy="33" r="21" fill="currentColor"/><path d="M8 104c2-27 19-42 42-42s40 15 42 42z" fill="currentColor"/></svg>`;
const BALL=`<svg class="ball" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z" fill="currentColor"/></svg>`;
function timeSel(id,bind,val){val=String(val||"21:00").slice(0,5);const o=[];for(let h=0;h<24;h++)for(const mm of["00","15","30","45"]){const t=String(h).padStart(2,"0")+":"+mm;o.push(t)}if(!o.includes(val))o.push(val);
  return `<select id="${id}" data-bind="${bind}" class="tsel">${o.map(t=>`<option${t===val?" selected":""}>${t}</option>`).join("")}</select>`}
const _fnv=t=>{let h=2166136261;for(const c of String(t||"")){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};
// takım maskotları: isimden kurt, boğa, kartal ya da tilki
const MASK=[
 c=>`<path d="M14 10l12 12h12l12-12 2 24-20 22-20-22z" fill="#fff"/><path d="M22 34l6 3M42 34l-6 3" style="stroke:${c}" stroke-width="3" stroke-linecap="round"/><path d="M28 46h8l-4 5z" style="fill:${c}"/>`,
 c=>`<path d="M8 14c2 8 7 12 14 12M56 14c-2 8-7 12-14 12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M20 22h24l4 14-6 16H22l-6-16z" fill="#fff"/><circle cx="26" cy="34" r="2.6" style="fill:${c}"/><circle cx="38" cy="34" r="2.6" style="fill:${c}"/><rect x="25" y="44" width="14" height="6" rx="3" style="fill:${c}"/>`,
 c=>`<path d="M12 54C12 40 15 28 24 20C30 15 38 12 46 13C52 14 56 17 58 21C62 25 63 31 61 38C59 34 55 32 51 33L46 35C42 36 37 37 33 38C31 43 31 48 33 54z" fill="#fff"/><path d="M12 54L6 46L13 44L7 36L15 35L11 27L19 28" fill="#fff"/><path d="M36 22C40 19 46 19 50 22" fill="none" style="stroke:${c}" stroke-width="2.6" stroke-linecap="round"/><circle cx="44" cy="25" r="2.6" style="fill:${c}"/>`,
 c=>`<path d="M10 8l14 14h16L54 8l-2 22-20 26-20-26z" fill="#fff"/><path d="M12 30l20 26 20-26-12 4-8 6-8-6z" style="fill:${c}" fill-opacity=".18"/><circle cx="25" cy="31" r="2.4" style="fill:${c}"/><circle cx="39" cy="31" r="2.4" style="fill:${c}"/><circle cx="32" cy="50" r="2.6" style="fill:${c}"/>`];
const maskOf=(n,o,k)=>{let i=(_fnv(n)>>>7)%MASK.length;if(o&&k==="B"&&o!==n&&((_fnv(o)>>>7)%MASK.length)===i)i=(i+1)%MASK.length;return i};
function crest(name,k,sz,other){sz=sz||32;if(other===undefined&&typeof TEAM!=="undefined")other=name===TEAM.A?TEAM.B:name===TEAM.B?TEAM.A:"";const col=`var(--t${k==="A"?"A":"B"})`;
  return `<svg class="crest" viewBox="0 0 64 64" width="${sz}" height="${sz}" aria-hidden="true"><circle cx="32" cy="32" r="30" style="fill:${col}"/><circle cx="32" cy="32" r="26.5" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/><g transform="translate(9.6 9.6) scale(.7)">${MASK[maskOf(name,other,k)](col)}</g></svg>`}
/* ortak hizalama: herkesin başı aynı büyüklükte ve aynı yükseklikte durur (256x320 birimiyle); yükleme ve gösterim aynı kuralı kullanır */
const PHL={top:24,cen:205,gen:131,fa:236,fb:300},PH_MAX=690000;
function phOlc(img){const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw||!ih)return null;const A=256,H=Math.max(1,Math.round(A*ih/iw)),k=iw/A;
  const c=document.createElement("canvas");c.width=A;c.height=H;const g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(img,0,0,A,H);const d=g.getImageData(0,0,A,H).data;
  const n=new Float32Array(H),L=new Int16Array(H).fill(-1),R=new Int16Array(H).fill(-1);
  for(let y=0;y<H;y++){let m=0;for(let x=0;x<A;x++)if(d[(y*A+x)*4+3]>127){m++;if(L[y]<0)L[y]=x;R[y]=x}n[y]=m}
  let y0=-1,y1=-1;for(let y=0;y<H;y++)if(n[y]>=6){if(y0<0)y0=y;y1=y}if(y0<0||y1-y0<20)return null;
  const w=y=>(n[Math.max(0,y-1)]+n[y]+n[Math.min(H-1,y+1)])/3;
  let peak=0,past=false,val=1e9,vy=-1,sh=-1;
  for(let y=y0;y<=y1;y++){const v=w(y);if(!past){if(v>=peak){peak=v;continue}if(v<peak*.93)past=true;else continue}
    if(v<val){val=v;vy=y}if(v>val*1.3){sh=y;break}}
  if(peak<20||peak>A*.95||(y0<=1&&w(y0)>A*.8))return null;// zemini silinmemiş (dolu) fotoğraf ölçülemez
  const cen=y=>(L[y]+R[y])/2,med=a=>{const s=a.slice().sort((x,y)=>x-y);return s[s.length>>1]};
  let cx;if(vy>0){const a=[];for(let y=Math.max(y0,vy-10);y<=vy;y++)if(n[y]>=6)a.push(cen(y));cx=a.length?med(a):A/2}else cx=A/2;
  // omuz bulunamazsa ya da oran tuhafsa baş genişliğinden tahmin et
  const r=sh>0?(sh-y0)/peak:0;if(!(r>=1.15&&r<=1.95))sh=y0+peak*1.5;
  // çene: boyun dış çizgide görünmez; yüz ortasında koyudan açığa geçilen satır (sakal ya da çene gölgesi), omuza ve yanağın bitişine göre beklenen yerin yakınında aranır
  const bu=(sh-y0)/188;let hw=0,yp=y0;for(let y=y0;y<Math.min(H,y0+146*bu);y++){const v=w(y);if(v>=hw){hw=v;yp=y}}
  let vl=1e9;for(let y=yp;y<Math.min(H,y0+201*bu);y++)vl=Math.min(vl,w(y));let yq=yp;while(yq<y1&&w(yq)>vl+(hw-vl)*.2)yq++;
  const hx=[];for(let y=Math.round(y0+45*bu);y<Math.min(H,y0+130*bu);y++)if(n[y]>=6)hx.push(cen(y));const hc=hx.length?med(hx):cx;
  const pr=y0+(yq-y0)*1.08+28*bu,e=Math.round(14*bu),q=[];
  for(let y=0;y<H;y++){let t=0,m=0;for(let x=Math.max(0,Math.round(hc)-e);x<=Math.min(A-1,Math.round(hc)+e);x++){const i=(y*A+x)*4;if(d[i+3]>200){t+=d[i]*.299+d[i+1]*.587+d[i+2]*.114;m++}}q[y]=m>e?t/m:-1}
  const gz=Math.max(3,Math.round(9*bu)),ort=(a,b)=>{let t=0;for(let y=a;y<b;y++){if(!(q[y]>=0))return-1;t+=q[y]}return t/(b-a)};
  let ce=pr,en=4;const ca=Math.max(y0+146*bu,y0+hw*1.12),cb=Math.min(H-gz-2,sh+28*bu,y0+hw*1.75);if(ce>cb)ce=cb;if(ce<ca)ce=ca;const G=y=>{const a1=ort(y+1,y+1+gz),a0=ort(y-gz,y);return a1<0||a0<0?-1e3:a1-a0};
  // yalnız gerçek tepe: aralığın ucuna doğru sürekli artan açıklık (yaka, silinen kenar) çene sayılmaz
  for(let y=Math.round(ca);y<=cb;y++){const g0=G(y);if(g0<G(y-2)||g0<G(y+2))continue;const v=g0*Math.exp(-(((y-pr)/(20*bu))**2)/2);if(v>en){en=v;ce=y}}
  return{y0:y0*k,sh:sh*k,cx:hc*k,hw:hw*k,ce:ce*k}}
// ölçek: başın boyu ve eni birlikte (saç kabarıklığı ya da uzun boyun yüzü küçültmesin); başın ortası herkeste aynı yükseklikte
const PHB={h:.6,o:.5};function phOlcek(m,u){const h=m.ce-m.y0,s=u*Math.pow((PHL.cen-PHL.top)/h,PHB.h)*Math.pow(PHL.gen/m.hw,1-PHB.h),f=(PHL.cen-PHL.top)*u-h*s;return{s,ty:u*PHL.top+f*PHB.o-m.y0*s}}
// yüklenen fotoğraf gerçekten ortak ölçüye oturdu mu: baş üstü, çene ve genişlik beklenen yerde mi
function phUygun(c){const m=phOlc(c);if(!m)return false;const k=256/c.width;return Math.abs(m.y0*k-PHL.top)<16&&Math.abs(m.ce*k-PHL.cen)<18&&m.hw*k>95&&m.hw*k<168}
function phYerles(img,m,OW){OW=Math.round(OW/4)*4;const OH=OW*1.25,u=OW/256,{s,ty}=phOlcek(m,u),tx=OW/2-m.cx*s;
  const ih=img.naturalHeight||img.height,c=document.createElement("canvas");c.width=OW;c.height=OH;const g=c.getContext("2d");g.imageSmoothingQuality="high";
  g.setTransform(s,0,0,s,tx,ty);g.drawImage(img,0,0);g.setTransform(1,0,0,1,0,0);
  // alt kenar yumuşak silinir; foto kısa kalırsa silinme fotoğrafın bittiği yerde biter
  const fb=Math.min(u*PHL.fb,ty+ih*s-u*2),fa=Math.min(u*PHL.fa,fb-u*40);
  const gr=g.createLinearGradient(0,fa,0,fb);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(1,"rgba(0,0,0,0)");g.globalCompositeOperation="destination-in";g.fillStyle=gr;g.fillRect(0,0,OW,OH);// omuzların yanı da herkeste aynı yerde biter (dar kadrajlı fotoğrafta dik kesik görünmesin)
  const gy=g.createLinearGradient(0,0,OW,0);[[0,0],[.055,0],[.17,1],[.83,1],[.945,0],[1,0]].forEach(([p,v])=>gy.addColorStop(p,`rgba(0,0,0,${v})`));g.fillStyle=gy;g.fillRect(0,0,OW,OH);
  g.globalCompositeOperation="source-over";return{c,s,tx,ty}}
/* kayıtlı kesik fotoğrafta kalan zemin artığını temizler (zemin rengi artık bilinmez; açık renkli ve renksiz pikseller zemin sayılır) */
function phArtik(img){const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(img,0,0);
  const O=g.getImageData(0,0,W,H),D=O.data,N=W*H,R=Math.max(4,Math.round(W*.04));
  const L=i=>(D[i*4]*.299+D[i*4+1]*.587+D[i*4+2]*.114),sat=i=>Math.max(D[i*4],D[i*4+1],D[i*4+2])-Math.min(D[i*4],D[i*4+1],D[i*4+2]);
  const zem=i=>L(i)>=168&&sat(i)<=34;
  // saydam bölgeye uzaklık (R'ye kadar), iki geçişli yaklaşık uzaklık
  const dist=new Uint16Array(N).fill(65535);for(let i=0;i<N;i++)if(D[i*4+3]<40)dist[i]=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let d=dist[i];if(x)d=Math.min(d,dist[i-1]+1);if(y)d=Math.min(d,dist[i-W]+1);dist[i]=d}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;let d=dist[i];if(x<W-1)d=Math.min(d,dist[i+1]+1);if(y<H-1)d=Math.min(d,dist[i+W]+1);dist[i]=d}
  // saydam bölgeye bağlı zemin renkli pikselleri sil (saç arası, kenar halesi)
  const Q=[],sil=new Uint8Array(N);let n=0,br=0,bg=0,bb=0;
  for(let i=0;i<N;i++)if(dist[i]===1&&zem(i)){sil[i]=1;Q.push(i)}
  while(Q.length){const i=Q.pop();n++;br+=D[i*4];bg+=D[i*4+1];bb+=D[i*4+2];const x=i%W,y=(i/W)|0;
    for(const j of [x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(j>=0&&!sil[j]&&D[j*4+3]>=40&&dist[j]<=R&&zem(j)){sil[j]=1;Q.push(j)}}
  // saçın içinde kapalı kalmış açık beyaz parçalar (kenara yakın, çok açık)
  for(let i=0;i<N;i++)if(!sil[i]&&D[i*4+3]>=40&&dist[i]<=R&&L(i)>=205&&sat(i)<=24){sil[i]=1;n++;br+=D[i*4];bg+=D[i*4+1];bb+=D[i*4+2]}
  const Z=n?[br/n,bg/n,bb/n]:[238,238,236];
  for(let i=0;i<N;i++)if(sil[i])D[i*4+3]=0;
  // kenardaki yarı saydam ve açık piksellerden zemin rengini ayıkla, en dış açık halkayı soy
  for(let k=0;k<2;k++){const A=new Uint8Array(N);for(let i=0;i<N;i++)A[i]=D[i*4+3];
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(A[i]<40)continue;
      if(A[i-1]<40||A[i+1]<40||A[i-W]<40||A[i+W]<40){if(L(i)>=150&&sat(i)<=40)D[i*4+3]=0;else if(A[i]<250&&k===0){const f=A[i]/255;for(let c=0;c<3;c++)D[i*4+c]=Math.max(0,Math.min(255,Math.round((D[i*4+c]-(1-f)*Z[c])/f)))}}}}
  g.putImageData(O,0,0);return{c,n}}
// görseli sınıra sığacak kalitede kodla; sığmazsa küçült
function phKodla(c,mime){const tip=mime||"image/webp";for(const q of [.9,.84,.78,.7]){let d=c.toDataURL(tip,q);if(tip==="image/webp"&&!/^data:image\/webp/.test(d))d=c.toDataURL("image/png");if(d.length<PH_MAX)return d}
  if(c.width<=256)return "";const c2=document.createElement("canvas");c2.width=Math.round(c.width*2/3/4)*4;c2.height=Math.round(c2.width*c.height/c.width);const g=c2.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(c,0,0,c2.width,c2.height);return phKodla(c2,mime)}
/* düz renkli zeminle yüklenmiş eski fotoğraflar: kenardaki tek renkli zemin şeffaf yapılır (kart üstünde dikdörtgen görünmesin) */
function photoZemin(img){try{const W=Math.min(512,img.naturalWidth||img.width),H=Math.round(W*(img.naturalHeight||img.height)/(img.naturalWidth||img.width));if(!W||!H)return null;
  const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(img,0,0,W,H);const D=g.getImageData(0,0,W,H);const d=D.data;
  const B=[];for(let x=0;x<W;x+=2){B.push(x,0,x,H-1)}for(let y=0;y<H;y+=2){B.push(0,y,W-1,y)}
  let r=0,gg=0,b=0,n=0,op=0;for(let i=0;i<B.length;i+=2){if(B[i+1]>H*.75)continue;const k=(B[i+1]*W+B[i])*4;if(d[k+3]>245)op++;r+=d[k];gg+=d[k+1];b+=d[k+2];n++}
  if(!n||op<n*.9)return null;r/=n;gg/=n;b/=n;let v=0;for(let i=0;i<B.length;i+=2){if(B[i+1]>H*.75)continue;const k=(B[i+1]*W+B[i])*4;v+=Math.abs(d[k]-r)+Math.abs(d[k+1]-gg)+Math.abs(d[k+2]-b)}if(v/n>36)return null;
  const T=52,dist=k=>Math.sqrt((d[k]-r)**2+(d[k+1]-gg)**2+(d[k+2]-b)**2);const seen=new Uint8Array(W*H);const Q=[];
  const push=(x,y)=>{const i=y*W+x;if(seen[i])return;seen[i]=1;if(dist(i*4)<T)Q.push(i)};
  for(let x=0;x<W;x++){push(x,0)}for(let y=0;y<H*.75;y++){push(0,y);push(W-1,y)}
  let removed=0;while(Q.length){const i=Q.pop();d[i*4+3]=0;removed++;const x=i%W,y=(i/W)|0;if(x>0)push(x-1,y);if(x<W-1)push(x+1,y);if(y>0)push(x,y-1);if(y<H-1)push(x,y+1)}
  if(removed<W*H*.08)return null;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(d[i*4+3]===0)continue;if(d[(i-1)*4+3]===0||d[(i+1)*4+3]===0||d[(i-W)*4+3]===0||d[(i+W)*4+3]===0){const e=dist(i*4);if(e<T*1.8)d[i*4+3]=Math.round(255*Math.min(1,(e-T)/(T*.8)+.25))}}
  g.putImageData(D,0,0);return c}catch(_){return null}}
function photoNorm(src){return new Promise(ok=>{const img0=new Image();img0.onload=()=>{try{const zc=photoZemin(img0);const img=zc||img0;const m=phOlc(img);if(!m){if(zc)return ok({u:phKodla(zc),m:null,s:1});return ok(null)}
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,OW=Math.max(256,Math.min(768,iw)),r=phYerles(img,m,OW);
  // zaten hizalı yüklenmiş fotoğraf ikinci kez sıkıştırılmaz
  if(!zc&&iw===r.c.width&&ih===r.c.height&&Math.abs(r.s-1)<.02&&Math.abs(r.tx)<OW/128&&Math.abs(r.ty)<OW/128)return ok({u:src,m,s:1});
  ok({u:phKodla(r.c),m,s:r.s})}catch(e){ok(null)}};img0.onerror=()=>ok(null);img0.src=src})}
const PHN={};const phKey=d=>d?d.length+":"+d.slice(-32):"";
// bütün fotoğrafları aynı ölçeğe getir; sonuç telefonda saklanır, foto değişince yeniden yapılır
async function photoNormAll(){if(photoNormAll.b)return;photoNormAll.b=1;const swap=()=>{const sw=new Map();for(const[id,d]of Object.entries(S.photos||{})){const n=PHN[id];if(n&&n.u&&n.k===phKey(d)&&BU.has(d))sw.set(BU.get(d),blobU(n.u))}if(sw.size)document.querySelectorAll("img").forEach(im=>{const q=(im.getAttribute("src")||"").split("#"),u=sw.get(q[0]);if(u)im.setAttribute("src",u+(q[1]?"#"+q[1]:""))})};
  try{if(!photoNormAll.c){photoNormAll.c=1;const c=await idbGet("phn");if(c&&c.v===3&&c.m)Object.assign(PHN,c.m);swap()}
  // eksik olanları açılışı yormadan, birer birer ve arada nefes alarak hazırla
  let ch=0,nc=0;for(const[id,d]of Object.entries(S.photos||{})){if(!/^data:image\//.test(d||""))continue;const k=phKey(d);if(PHN[id]&&PHN[id].k===k)continue;
    await new Promise(r=>setTimeout(r,ch||nc?120:1500));if((S.photos||{})[id]!==d)continue;const r=await photoNorm(d);PHN[id]={k,u:r?r.u:""};if(r)ch++;else nc=1}
  for(const id of Object.keys(PHN))if(!(S.photos||{})[id])delete PHN[id];
  if(ch||nc)idbSet("phn",{v:3,m:PHN});if(ch)swap()}catch(_){}finally{photoNormAll.b=0}}
// fotoğraflar sayfaya kısa blob adresiyle girer: her çizimde megabaytlarca base64 metin işlenmez, çözülmüş görsel tekrar kullanılır
const BU=new Map();function blobU(d){if(!d)return"";let u=BU.get(d);if(u)return u;try{const i=d.indexOf(","),m=d.slice(5,d.indexOf(";")),b=atob(d.slice(i+1)),a=new Uint8Array(b.length);for(let k=0;k<b.length;k++)a[k]=b.charCodeAt(k);u=URL.createObjectURL(new Blob([a],{type:m}))}catch(_){u=d}BU.set(d,u);return u}
const PHID={};
const photoOf=id=>{const d=S.photos[id];if(!d||!/^data:image\//.test(d))return"";const n=PHN[id];let u;if(n&&n.k===phKey(d))u=blobU(n.u||d);else{if(!photoNormAll.q){photoNormAll.q=1;setTimeout(()=>{photoNormAll.q=0;photoNormAll()},300)}u=blobU(d)}u+="#p"+id;PHID[u]=id;return u};
// 3B: fotoğrafın arkası her yerde kartın rengi (FC kartının içi hariç; o zaten kart renginde)
try{document.documentElement.classList.add("ynon")}catch(_){}
function phZemin(root){return;// yeni arayüz: fotoğraf arkası boyanmaz (şeffaf)
  (root||document).querySelectorAll("img").forEach(im=>{const id=PHID[im.getAttribute("src")];if(!id)return;const k=im.parentElement;if(!k||k.closest(".fc,.yp-kc,.zkh,.yp")||k.dataset.zbg===id)return;const c=zAvRenk(P(id)||{id});k.style.setProperty("background",c[0],"important");k.style.setProperty("color",c[1],"important");k.dataset.zbg=id})}
function avatar(p,size){const ph=photoOf(p.id);const [bg,fg]=zAvRenk(p);return `<span class="av zav2${size?" "+size:""}${ph?" hasph":""}${(!ph)?" ynsil":""}" style="--zb:${bg};--zf:${fg}"><span class="zav-p">${ph?`<img src="${esc(ph)}" alt="">`:String(YN_SIL)}</span></span>`}
const ANIM=new Set();const anim=k=>ANIM.has(k)?"":(ANIM.add(k)," anim");
const lastFinM=()=>S.matches.filter(x=>mDone(x)&&!isExt(x)).sort((a,b)=>matchTs(b)-matchTs(a))[0];
const lastTotw=()=>{const m=lastFinM();return m&&S.mInfo[m.id]?S.mInfo[m.id].totw||[]:[]};
function card(p,big){
  const s=S.stats[p.id]||{ovr:baseOf(p),attrs:p.attrs||{},lastD:0};const st=stOf(p);const o=s.ovr;
  const tr=s.lastD>0?`<span class="trend up">▲${fA(s.lastD)}</span>`:s.lastD<0?`<span class="trend down">▼${fA(s.lastD)}</span>`:`<span class="trend">&nbsp;</span>`;
  const at=attrSet(p.pos).map(([k,l])=>{const dd=s.attrD?.[k]||0;const av=+(s.attrs?.[k])||0;return `<span style="--v:${Math.max(0,Math.min(100,av))}"><b>${s.attrs?.[k]??"–"}</b>${l}${dd?`<i class="ad ${dd>0?"up":"dn"}">${dd>0?"▲":"▼"}</i>`:""}</span>`}).join("");const ph=photoOf(p.id);
  const x=STATUS[st];const flag=st!=="hazir"?`<span class="flag ${x.cls==="bad"?"":x.cls}">${x.cls==="bad"?"✚ ":""}${x.flag}</span>`:"";
  const tw=lastTotw().includes(p.id);const chp=reigningChamp()===p.id;const cls=(s.lastD>0?" rise":s.lastD<0?" fall":"")+(tw?" totw":"")+(chp?" champ":"")+(!big&&S.me===p.id?" me":"")+(big?anim("fb_"+p.id)+(s.lastD>0&&!ANIM.has("pop_"+p.id)?(ANIM.add("pop_"+p.id)," pop"):""):"");
  return `<button class="fut ${tierOf(o)}${UNAVAIL.includes(st)?" out":""}${big?" big":""}${cls}" ${big?'tabindex="-1"':`data-act="open" data-id="${esc(p.id)}"`} aria-label="${esc(p.name)} kartı, reyting ${o}">
    <span class="face"><span class="tl"><span class="ovr num">${o}</span><span class="ps">${CG_K[cardGrp(p)]}</span>${tr}${p.guest?"":p.yedek?'<span class="sq">YEDEK</span>':'<span class="sq as">AS</span>'}</span>
    ${chp?'<span class="chb" title="Son şampiyon">🏆</span>':""}<span class="stripe"></span>${tw?'<span class="xi">XI</span>':""}<span class="pic">${ph?`<img src="${esc(ph)}" alt="">`:SIL}</span><span class="nm">${esc(up(shortName(p.name)))}</span>${kondBar(p.id,"fk")}<span class="at">${at}</span>${BALL}</span>${flag}</button>`;
}
/* Kondisyon (sadece bilgi; reytinge ve takım dengesine etkisi yok) üç parçadan oluşur:
   1) Maç temposu: son 8 haftadaki en çok 6 maça (iç + dış) çıkma oranı; yakın maç daha ağır. Sakatlık/hastalık dönüşü ve uzun ara düşürür.
   2) Yaş: tavanı düşürmez (her yaşta %100 olunabilir); 30'dan sonra maçta daha çok yorulur ve daha geç toparlanır.
   3) Maç yorgunluğu: oynadığı maçtan sonra düşer, yavaş yavaş düzelir (30 yaş altı 3 gün, yaşla 5 güne kadar uzar). */
const KW=[1,.85,.7,.55,.4,.3],KREC=72;
function kondOf(id){return null;/* kondisyon uygulamadan kaldırıldı */
const hb=Math.floor(Date.now()/9e5);S._kc=S._kc||{};if(S._kc.v!==S.matches||S._kc.h!==hb)S._kc={v:S.matches,h:hb};if(id in S._kc)return S._kc[id];
  const p=P(id);let r=null;
  if(p&&!p.guest){const now=Date.now(),D=864e5,H=36e5,cr=p.created_at?Date.parse(p.created_at)-D:0;
    const M=S.matches.filter(m=>mDone(m)&&matchTs(m)<=now&&now-matchTs(m)<=56*D&&matchTs(m)>=cr).sort((a,b)=>matchTs(b)-matchTs(a)).slice(0,6);
    if(M.length){const inM=m=>(m.team_a||[]).includes(id)||(!isExt(m)&&(m.team_b||[]).includes(id));let sw=0,pw=0,n=0;
      M.forEach((m,i)=>{sw+=KW[i];if(inM(m)){pw+=KW[i];n++}});
      const parts=[];let tempo=40+60*pw/sw;
      const gap=(now-matchTs(M[0]))/D;if(gap>21){const g=Math.min(20,(gap-21)*.7);tempo-=g;parts.push(["Uzun Ara","takım "+Math.round(gap/7)+" haftadır maç yapmadı",-g])}
      const lg=p.status_log||[];let back=null;for(let x=lg.length-1;x>=0;x--){if(lg[x].type==="sakat"||lg[x].type==="hasta"){const h=lg.slice(x+1).find(e=>e.type==="hazir");if(h)back={at:Date.parse(h.at),t:lg[x].type};break}}
      if(back&&stOf(p)==="hazir"&&now-back.at<=42*D){const after=M.filter(m=>matchTs(m)>=back.at&&inM(m)).length;const pen=after>=2?0:after===1?8:15;if(pen){tempo-=pen;parts.push([back.t==="sakat"?"Sakatlık Dönüşü":"Hastalık Dönüşü",after?"dönüşten sonra 1 maç oynadı":"dönüşten sonra henüz oynamadı",-pen])}}
      tempo=Math.max(30,Math.min(100,tempo));
      const age=ageOf(p);const old=age!=null&&age>30?age-30:0;
      const rec=KREC+Math.min(48,old*8);// toparlanma süresi (saat)
      let k=60+.4*tempo;
      // maç yorgunluğu
      const last=M.find(inM);let fat=0,ready=null;
      if(last){const t=(now-matchTs(last))/H-1;if(t<rec){
        let d=22+Math.min(14,old*1.2)+(tempo<70?6:0);const tr=trkOf(last,id);
        if(tr&&tr.km!=null){const x=clamp((+tr.km-5)*4+((+tr.spr||20)-20)*.15,-8,10);d+=x;parts.push(["Gerçek Koşu",fN1(+tr.km)+" km"+(tr.spr!=null?" · "+tr.spr+" sprint":"")+" (Akıllı Saha)",0])}
        const prev=M.filter(inM)[1];if(prev&&(matchTs(last)-matchTs(prev))/D<4)d+=6;
        fat=d*Math.pow(Math.max(0,1-Math.max(0,t)/rec),1.2);ready=matchTs(last)+(rec+1)*H;
        if(fat>=.5)parts.push(["Maç Yorgunluğu",(old?age+" yaş, toparlanma "+(Math.round(rec/24*2)/2).toString().replace(".",",")+" gün · ":"")+fmtRec(ready),-fat])}}
      k-=fat;
      const st=stOf(p);if(st==="sakat"||st==="hasta"){k=Math.min(k,40);parts.push([STATUS[st].label,"şu an oynayamıyor",0])}
      k=Math.round(Math.max(20,Math.min(100,k)));
      r={k,n,of:M.length,tempo:Math.round(tempo),parts,ready,lv:k>=80?"hi":k>=60?"md":"lo",l:k>=80?"Zinde":k>=60?"Orta":"Düşük"}}}
  return S._kc[id]=r}
function fmtRec(ts){const d=new Date(ts),n=new Date();const dd=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);
  const hh=String(d.getHours()).padStart(2,"0")+":00";return "tamamen düzelir: "+(dd<=0?"bugün "+hh:dd===1?"yarın "+hh:GUNLER[d.getDay()]+" "+hh)}
const kondBar=(id,cls)=>{const c=kondOf(id);return c?`<span class="kbar k${c.lv}${cls?" "+cls:""}" title="Kondisyon %${c.k}" aria-label="Kondisyon yüzde ${c.k}, ${c.l}"><i style="width:${c.k}%"></i></span>`:""};
const ICON_BOLT='<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M13.2 2 4.5 13.4h6.1L9.8 22l8.7-11.4h-6.1z"/></svg>';

/* ================= Maç sekmesi ================= */
const openMatch=()=>S.matches.filter(m=>!mDone(m)&&!isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b))[0];
/* Bu hafta sekmeleri: Maç / Oyunlar / Haberler */
let BH=null;const bh=(k,x)=>{if(BH&&x){BH[k].push(x);return""}return x||""};
function bhWrap(top,mac){const B=BH;BH=null;const T=[["mac","Maç",mac+B.mac.join("")],["oyun","Oyunlar",B.oyun.join("")]].filter(t=>t[2].trim());
  if(T.length<2)return top+(T[0]?T[0][2]:"");let k=S.f.bht;if(!T.some(t=>t[0]===k))k=T[0][0];
  return top+`<div class="bht" role="tablist">${T.map(([id,l])=>`<button class="${id===k?"on":""}" role="tab" aria-selected="${id===k}" data-act="bhTab" data-v="${id}">${l}</button>`).join("")}</div><div class="bhp">${T.find(t=>t[0]===k)[2]}</div>`}
function viewMac(){if(S.tab==="mac"&&pgRestore())return viewOyun();if(S.fol||S.players.length)return zAna();
  if(!S.players.length)return `<section class="card"><div class="empty emp2">${empIc("kisi","pink")}<h3>Önce Kadroyu Kur</h3><p>${S.admin?"Oyuncular sekmesinden oyuncu ekle.":"Yönetici oyuncuları ekleyince maçlar burada görünür."}</p>${S.admin?'<button class="btn primary" data-act="tab" data-tab="kartlar">Oyuncu Ekle</button>':""}</div></section>`;
  const om=openMatch();if(om){
    BH={mac:[],oyun:[]};const body=matchBody(om);return bhWrap(hero(om)+odSerit()+yHint()+(BH.top||""),body)}
  const lm=lastFinM();if(lm&&!lm.archived&&S.mInfo[lm.id])return macSonra(lm);
  return noMatchHero()+odSerit()+yHint()// maçsız hafta: boş Düello kartı yok
}
/* maç bitti, sıradaki maç henüz girilmedi: maç önü ekranıyla aynı kalıpta sonuç ekranı */
function macSonra(m){return inM(m,()=>_macSonra(m))}
/* Düello: kadrolar açıklanınca iki oyuncu birbirine meydan okur; sonuç maç istatistiğinden çıkar */
const DU={rows:null,at:0,kings:[]};
// iddia cümleleri meydan okuyanın ağzındandır
const DU_K={gol:"Senden çok gol atarım",asist:"Senden çok asist yaparım",ga:"Senden çok skora katkı yaparım",km:"Senden çok koşarım",pa:"Senden çok pas arası yaparım",tk:"Senden çok top kaparım",pas:"Senden çok pas yaparım",isa:"Pas puanım seninkini geçer",tm:"Bu maçı biz alırız",kl2:"Sana en az 2 gol atarım",kl0:"Bana gol atamazsın",kl1:"Sana gol atarım",kk:"Senden az gol yerim",df0:"Sana gol attırmam"};
const DU_T={gol:"Gol Düellosu",asist:"Asist Düellosu",ga:"Skor Katkısı Düellosu",km:"Koşu Düellosu",pa:"Pas Arası Düellosu",tk:"Top Kapma Düellosu",pas:"Pas Düellosu",isa:"Pas Puanı Düellosu",tm:"Takım Düellosu",kl2:"Kaleci Düellosu",kl0:"Kaleci Düellosu",kl1:"Kaleci Düellosu",kk:"Kaleci Düellosu",df0:"Savunma Düellosu"};
const DU_TR={km:1,pa:1,tk:1,pas:1,isa:1};const duK=k=>DU_K[k]||"Notum Seninkinden Yüksek Olur";const duT=k=>DU_T[k]||"Düello";
const DU_ERR={kuruluyor:"Kadro yeniden kuruluyor, teklif bekliyor",closed:"Maç başladı, düello kapandı",dolu:"3 Teklif Hakkın Doldu",rdolu:"Rakibin 3 düello kabul etmiş, yeri yok",mevki:"Bu düello mevkilere uymuyor",kdolu:"3 Kabul Hakkın Doldu",var:"Bu rakiple bu konuda zaten düellon var",uye:"Bu oyuncunun hesabı yok",kadro:"İkiniz de bu maçın kadrosunda olmalısınız",takim:"Bu düello için karşı takımlarda olmalısınız",kaleci:"Bu düello kaleciyle yapılır",yok:"Düello Bulunamadı",auth:"Önce giriş yapmalısın",value:"Rakip ve iddia seç"};
const DU_IC='<svg viewBox="0 0 24 24" fill="none" stroke="#06222A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l6 8-6 8M18 4l-6 8 6 8"/></svg>';
function duLoad(force){if(!isMember()||S.fol||!myPid())return;if(DU.at===-1||(!force&&Date.now()-DU.at<60000))return;DU.at=-1;
  rpc("duel_list",{}).then(r=>{DU.at=Date.now();if(r&&r.ok){const o=JSON.stringify([DU.rows,DU.kings]);DU.rows=r.rows||[];DU.kings=r.kings||[];if(o!==JSON.stringify([DU.rows,DU.kings])&&S.tab==="mac"&&!S.sheet&&!S.view)render(true)}setTimeout(sonucPop,600)}).catch(()=>{DU.at=Date.now()-50000;setTimeout(sonucPop,600)})}
function duVal(m,d,id){const k=d.k;if(k==="not"){const r=mDone(m)&&S.mInfo[m.id]&&S.mInfo[m.id].pts[id];return r&&isFinite(r.pts)?Math.round(r.pts*10)/10:null}if(m.state!=="bitti"||m.score_a==null)return null;
  if(DU_TR[k]){const t=trkOf(m,id);return k==="isa"&&s2On(m)?psOf(t):trkV(t,k)}const o=(m.stats||{})[id]||{};const g=+o.g||0,a=+o.a||0;
  if(k==="tm"){const sd=sideOf(m,id);return sd==="A"?+m.score_a||0:sd==="B"?+m.score_b||0:null}return k==="gol"?g:k==="asist"?a:k==="ga"?g+a:null}
function duRes(m,d,me){const ot=d.a===me?d.b:d.a;
  // sunucudaki duel_win ile aynı kural (kl2, kl1, kl0, df0: atan/atamayan; kk: az gol yiyen)
  if(["kl2","kl1","kl0","df0"].includes(d.k)){if(m.state!=="bitti"||m.score_a==null||m.score_b==null)return null;const sh=d.k==="kl2"||d.k==="kl1"?d.a:d.b;const g=+((m.stats||{})[sh]||{}).g||0;const shWin=d.k==="kl2"?g>=2:g>=1;const iSh=me===sh;return{x:iSh?g:null,y:iSh?null:g,r:(iSh?shWin:!shWin)?"G":"M"}}
  if(d.k==="kk"){if(m.state!=="bitti"||m.score_a==null||m.score_b==null)return null;const sa=sideOf(m,me),sb=sideOf(m,ot);if(!sa||!sb)return null;
    const yed=sd=>sd==="A"?+m.score_b||0:+m.score_a||0;const x=yed(sa),y=yed(sb);return{x,y,r:x<y?"G":x>y?"M":"B"}}
  const x=duVal(m,d,me),y=duVal(m,d,ot);if(x==null||y==null)return null;return{x,y,r:x>y?"G":x<y?"M":"B"}}
// bu iki oyuncu arasında açılabilecek iddialar: takım ve kaleci düelloları yalnızca karşı takımlarda
// düello konuları mevkiye göre: kaleciye gol düellosu yok; kaleciye "gol atarım", defanstan forvete "gol attırmam", iki kaleci "az gol yerim"
const duGrp=(m,id,sd)=>{const r=sd?roleIn(m,id,sd):null;if(r==="KL")return"KL";if(["DF","OS","FV"].includes(r))return r;return YP_GRP[r]||YP_GRP[eposOf(P(id))]||"OS"};
function duKinds(m,me,ot){const sa=sideOf(m,me),sb=sideOf(m,ot);const gA=duGrp(m,me,sa),gB=duGrp(m,ot,sb);const kl=gA==="KL"||gB==="KL";
  // kaleci işin içindeyse yalnız kaleciye uygun iddialar; kaleci pas düellosu yapmaz, kendi takımıyla düellosu yok (Mihraç, 22 Aralık). Sunucuda private.duel_kinds ile aynı
  if(kl){if(sa&&sb&&sa!==sb){if(gA==="KL"&&gB==="KL")return["kk"];if(gB==="KL")return["kl1","kl2","tm"];return["kl0","tm"]}return[]}
  const K=(kl?["asist"]:["gol","asist","ga"]).concat(["km","pa","tk","pas","isa"]);
  if(sa&&sb&&sa!==sb){K.unshift("tm");if(gB==="KL"&&gA!=="KL")K.unshift("kl1","kl2");if(gA==="KL"&&gB!=="KL")K.unshift("kl0");if(gA==="KL"&&gB==="KL")K.unshift("kk");if(gA==="DF"&&gB==="FV")K.unshift("df0")}return K}
function duRec(me){let w=0,l=0;(DU.rows||[]).forEach(d=>{if(d.s!=="kabul"||(d.a!==me&&d.b!==me))return;const m=S.matches.find(x=>x.id===d.m);const r=m&&!duBz(m,d)&&duRes(m,d,me);if(r){if(r.r==="G")w++;else if(r.r==="M")l++}});return{w,l}}
const duNum=(d,v)=>v==null?"":d.k==="not"||d.k==="km"?fN(v):d.k==="isa"?(s2On(S.matches.find(x=>x.id===d.m))?fN1(v):"%"+v):v;// 2. Sezondan isabet düellosu Pas Puanı'yla (sunucuda private.duel_trk)
const duOpen=m=>m.state==="takim"&&Date.now()<matchTs(m);
const DU_MAX=3;
function duMine(m,me){const pl=plAll(m);return (DU.rows||[]).filter(x=>x.m===m.id&&(x.a===me||x.b===me)&&(x.s==="gecersiz"||pl.includes(x.a)&&pl.includes(x.b)))}
// geçersiz düellonun nedeni: kadrodan çıkan oyuncu ya da eksik saha verisi
// kadro değişince takım ve kaleci düellosunun koşulu bozulur (sunucuda private.duel_kadro_bozuk ile aynı)
// sunucudaki duel_kadro_bozuk ile aynı: takım ve kaleci koşulu kadro değişince bozulursa düello sayılmaz
const duBz=(m,d)=>{if(!["tm","kl2","kl0","kl1","kk","df0"].includes(d.k))return"";const sa=sideOf(m,d.a),sb=sideOf(m,d.b);if(!sa||!sb)return"";if(sa===sb)return"takim";
  if(["kl2","kl1","kk"].includes(d.k)&&lineupOf(m,sb)[0]!==d.b)return"kaleci";if(["kl0","kk"].includes(d.k)&&lineupOf(m,sa)[0]!==d.a)return"kaleci";if(d.k==="df0"&&(duGrp(m,d.a,sa)!=="DF"||duGrp(m,d.b,sb)!=="FV"))return"mevki";return""};
/* kadro açıklanmadan önce: düello görünür ama kapalıdır */
function duelWait(){const me=myPid();if(!isMember()||S.fol||!me)return"";duLoad();const rc=DU.rows?duRec(me):{w:"–",l:"–"};
  return th2Kart("thC duw",DU_IC,"Düello","Kadro Bekleniyor",[["Galibiyet",rc.w],["Yenilgi",rc.l]],`<span class="duw-n">Kadrolar Açıklanınca Açılır</span>`)}
function duelCard(m){const me=myPid();if(!isMember()||S.fol||!me||isExt(m)||m.state==="kayit")return"";duLoad();if(!DU.rows)return"";if(!plAll(m).includes(me))return"";
  const M=esc(m.id);const open=duOpen(m);const D=duMine(m,me).filter(d=>d.s!=="red"&&d.s!=="iptal");
  const B=(act,t)=>`<button class="thk-c" data-act="${act}" data-id="${M}">${t}</button>`;
  if(open){const inc=D.filter(d=>d.s==="bekliyor"&&d.b===me).length,pen=D.filter(d=>d.s==="bekliyor").length;const out=D.filter(d=>d.a===me).length,acc=D.filter(d=>d.b===me&&d.s==="kabul").length;
    if(!D.length){const rc=duRec(me);return th2Kart("thC",DU_IC,"Düello",DU_MAX+" teklif hakkın var",[["Galibiyet",rc.w],["Yenilgi",rc.l]],B("duNew","Meydan Oku"))}
    return th2Kart("thC",DU_IC,"Düello",inc?inc+" meydan okuma":pen?"Yanıt Bekleniyor":"Maçta Belli Olur",[["Teklifin",out+"/"+DU_MAX],["Kabul ettiğin",acc+"/"+DU_MAX]],B("duList",inc?"Yanıtla":"Düellolar"))}
  const A=D.filter(d=>d.s==="kabul");const nv=D.filter(d=>d.s==="gecersiz").length;if(!A.length&&!nv)return"";
  if(!A.length)return th2Kart("thC",DU_IC,"Düello","Sayılmadı",[["Düello",nv],["Sayılmayan",nv]],B("duList","Düellolar"));
  const R=A.map(d=>duRes(m,d,me));const dn=R.filter(Boolean);
  if(!dn.length)return th2Kart("thC",DU_IC,"Düello",m.state==="bitti"?"Sonuç Bekleniyor":"Maçta Belli Olur",[["Düello",A.length],["Sonuçlanan",0]],B("duList","Düellolar"));
  const w=dn.filter(r=>r.r==="G").length,l=dn.filter(r=>r.r==="M").length;
  return th2Kart("thC",DU_IC,"Düello",dn.length<A.length?`${dn.length}/${A.length} sonuçlandı`:w>l?"Önde Bitirdin":w<l?"Geride Kaldın":"Berabere",[["Kazandın",w],["Kaybettin",l]],B("duList","Sonuçlar"))}

/* Haftanın düello kralı: sunucu belirler (lider kesinleşince; zirvede eşitlikte ortak krallar). Ödül: sonraki hafta +500 sikke + taç. */
const duKingRec=mid=>(DU.kings||[]).find(k=>k.m===mid)||null;
// kralın(ların) oyuncu kimlikleri: ps (ortak krallar) yoksa tek kral p
const duKs=k=>!k?[]:(Array.isArray(k.ps)&&k.ps.length?k.ps:k.p?[k.p]:[]).filter(id=>P(id));
const duKAd=(k,f)=>{const L=duKs(k).map(id=>(f||nameOf)(id));return L.length>1?L.slice(0,-1).join(", ")+" ve "+L[L.length-1]:L[0]||""};
function duPrevM(m){const t=matchTs(m);return S.matches.filter(x=>x.id!==m.id&&x.state==="bitti"&&!isExt(x)&&!x.archived&&matchTs(x)<t).sort((a,b)=>matchTs(b)-matchTs(a))[0]||null}
// sıralama: çok kazanan, az kaybeden, çok düello yapan
function duTally(L){const T={};const add=(id,w,l,o)=>{const x=T[id]||(T[id]={p:id,w:0,l:0,n:0,o:0});if(o){x.o++;return}x.n++;x.w+=w;x.l+=l};
  L.forEach(([m,d])=>{const r=duRes(m,d,d.a);if(!r){add(d.a,0,0,1);add(d.b,0,0,1);return}add(d.a,r.r==="G"?1:0,r.r==="M"?1:0);add(d.b,r.r==="M"?1:0,r.r==="G"?1:0)});
  return Object.values(T).filter(x=>P(x.p)).sort((a,b)=>b.w-a.w||a.l-b.l||b.n-a.n||nameOf(a.p).localeCompare(nameOf(b.p),"tr"))}
const duOf=m=>{const pl=plAll(m);return (DU.rows||[]).filter(d=>d.m===m.id&&d.s==="kabul"&&pl.includes(d.a)&&pl.includes(d.b)&&!duBz(m,d)).map(d=>[m,d])};
function pgOpen(o){const nw=S.tab!=="oyun";S.pg=o;S.sheet=null;S.view=null;S.tab="oyun";try{LS.set("y_pg",JSON.stringify({o,t:Date.now()}))}catch(_){}if(nw)window.scrollTo(0,0);sesSave()}
function pgBack(){S.pg=null;try{LS.set("y_pg","")}catch(_){}S.tab="oyna";try{history.replaceState(history.state,"","#oyna")}catch(_){}render(true);window.scrollTo(0,0);sesSave()}
function pgRestore(){if(pgRestore.d)return false;pgRestore.d=1;try{const x=S._ses&&S._ses.pg?{o:S._ses.pg}:null;if(x&&x.o&&x.o.type==="duello"&&S.matches.some(m=>m.id===x.o.mid)){S.pg=x.o;S.tab="oyun";setTimeout(()=>render(true),0);return true}}catch(_){}return false}
function gmNotes(g){const me=myPid();const O=[];if(!me)return O;
  const R=(DU.rows||[]).filter(d=>d.a===me||d.b===me).slice().sort((a,b)=>b.id-a.id).slice(0,12);
  const zm=id=>{const m=S.matches.find(x=>x.id===id);return m?matchTs(m):0};
  R.forEach(d=>{const ot=d.a===me?d.b:d.a;const n=esc(shortName(nameOf(ot)));const k=esc(DU_T[d.k]||"Düello");const o0=O.length;
    if(d.s==="bekliyor")O.push({nw:d.b===me&&+d.id>(+LS.get("y_bno_"+TID)||0)&&duAcik(d),p:ot,t:d.b===me?`<b>${n}</b> sana meydan okudu: ${k}.`:`<b>${n}</b> teklifine henüz yanıt vermedi: ${k}.`});
    else if(d.s==="kabul")O.push({p:ot,t:d.a===me?`<b>${n}</b> teklifini kabul etti: ${k}.`:`<b>${n}</b> ile ${k.toLocaleLowerCase("tr")} başladı.`});
    else if(d.s==="gecersiz")O.push({p:ot,t:`<b>${n}</b> ile ${k.toLocaleLowerCase("tr")} sayılmadı: kadro ya da saha verisi değişti.`});
    else if(d.s==="red")O.push({p:ot,t:d.a===me?`<b>${n}</b> teklifini reddetti. Hakkın geri geldi.`:`<b>${n}</b> teklifini reddettin.`});
    else if(d.s==="iptal"&&d.a===me)O.push({p:ot,t:`<b>${n}</b> 1 saat içinde cevap vermedi: ${k}. Hakkın geri geldi.`});
    if(O.length>o0){O[O.length-1].ts=Date.parse(d.created_at||d.at||"")||zm(d.m);O[O.length-1].m=d.m}});
  (DU.kings||[]).slice(0,3).forEach(k=>{const ks=duKs(k);if(!ks.length)return;const o=ks.length>1;O.push({ic:"kupa",m:k.m,ts:zm(k.m),t:ks.includes(me)?(o?`Haftanın ortak düello kralısın! +500 sikke`:`Haftanın düello kralı sensin! +500 sikke`):(n=>`Haftanın düello ${o?"kralları":"kralı"} <b>${esc(n)}</b>${n.endsWith(".")?"":"."}`)(duKAd(k,x=>shortName(nameOf(x))))})});return O}
function sheetGmNotes(){const g="du";const N=gmNotes(g);const ck="duello";const on=!(PUSH.off||[]).includes(ck);
  const ic=n=>n.p?avatar(P(n.p)||{id:n.p,name:"?"},"sm"):`<span class="bn-ic">${n.ic==="kupa"?dIcon("kupa","gold",22):dIcon("kilic","cyan",22)}</span>`;
  return `<div class="ch"><div><div class="eyebrow">Düello</div><h2>Bildirimler</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
  ${N.length?`<ul class="bn">${N.map(n=>`<li><button class="${n.nw?"new":""}" data-act="close">${ic(n)}<span class="bn-t">${n.t}</span></button></li>`).join("")}</ul>`:`<div class="bcm-e">${dIcon("zil","gold",30)}<b>Henüz Bildirim Yok</b><span>Meydan okumalar ve yanıtlar burada görünür.</span></div>`}
  ${PUSH.st==="acik"?`<div class="setr nolink" style="margin-top:14px"><span class="setx"><b>Telefon Bildirimi</b><small>Meydan okuma, cevap, sonuç ve düello kralı</small></span><button class="sw ${on?"on":""}" data-act="pushCat" data-k="${ck}" role="switch" aria-checked="${on}" aria-label="Telefon bildirimi"><i></i></button></div>`:""}`}
function sheetGmInfo(){
  const li=L=>`<ol class="gmi">${L.map((t,i)=>`<li><i>${i+1}</i><span>${t}</span></li>`).join("")}</ol>`;
  return `<div class="ch"><div><div class="eyebrow">Düello</div><h2>Nasıl Oynanır?</h2></div><button class="btn sm" data-act="close">Kapat</button></div>`+li([
    "Kadrolar açıklanınca düellolar açılır, maç başlayınca kapanır.",
    "Maçtaki bir oyuncuya meydan oku: gol, asist, koşu, pas, top kapma gibi bir konu seç. Rakip takımdaysa “bu maçı biz alırız” da diyebilirsin. Kaleci yalnız rakip takımla düello yapar; pas düellosu yoktur.",
    `En çok <b>${DU_MAX} teklif</b> gönderebilir, en çok <b>${DU_MAX} teklif</b> kabul edebilirsin. Reddedilen teklifin hakkı geri gelir; 1 saat cevapsız kalan teklif iptal olur.`,
    "Kazanan maç kaydı ve saha verileriyle belli olur. Saha verisi girilmeyen ya da kadrodan çıkan oyuncunun düellosu sayılmaz; kadro değişip ikiniz aynı takıma düşerseniz ya da kaleci değişirse takım ve kaleci düellosu da sayılmaz. Takım düellosunda berabere maç berabere biter, kupa penaltıları sayılmaz.",
    "Haftanın en çok düello kazananı <b>düello kralı</b> olur. Eşitlikte az kaybeden, sonra çok düello yapan öne geçer; yine eşitse en çok 3 kişi ortak kral olur, 4 ve daha çok eşitlikte o hafta kral çıkmaz.","Düello kralı sonraki hafta Tahmin'de <b>+500 sikke</b> kazanır (aynı hafta iki maçta kral olsa da en çok +500; prim sınırına girmez) ve sıradaki maç bitene kadar adının yanında taç görünür."]);}
function viewOyun(){const t=S.pg&&S.pg.type;const h=t==="duello"?sheetDuello():"";if(!h){S.pg=null;S.tab="mac";return viewMac()}return h}
// Rozet simgeleri: Phosphor Icons (fill), MIT lisansı © Phosphor Icons — https://phosphoricons.com
const RZ_I={kupa2:'<path d="M232,64H208V48a8,8,0,0,0-8-8H56a8,8,0,0,0-8,8V64H24A16,16,0,0,0,8,80V96a40,40,0,0,0,40,40h3.65A80.13,80.13,0,0,0,120,191.61V216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16H136V191.58c31.94-3.23,58.44-25.64,68.08-55.58H208a40,40,0,0,0,40-40V80A16,16,0,0,0,232,64ZM48,120A24,24,0,0,1,24,96V80H48v32q0,4,.39,8ZM232,96a24,24,0,0,1-24,24h-.5a81.81,81.81,0,0,0,.5-8.9V80h24Z"/>',madalya:'<path d="M216,96A88,88,0,1,0,72,163.83V240a8,8,0,0,0,11.58,7.16L128,225l44.43,22.21A8.07,8.07,0,0,0,176,248a8,8,0,0,0,8-8V163.83A87.85,87.85,0,0,0,216,96ZM56,96a72,72,0,1,1,72,72A72.08,72.08,0,0,1,56,96Zm16,0a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z"/>',bayrak:'<path d="M227.32,48.75A8,8,0,0,0,218.76,50c-28,24.22-51.72,12.48-79.21-1.13C111.07,34.76,78.78,18.79,42.76,50h0A8,8,0,0,0,40,56V224a8,8,0,0,0,16,0V179.77c26.79-21.16,49.87-9.75,76.45,3.41,16.4,8.11,34.06,16.85,53,16.85,13.93,0,28.54-4.75,43.82-18a8,8,0,0,0,2.76-6V56A8,8,0,0,0,227.32,48.75ZM56,160.44V109.88c16.85-11.28,32.64-11.59,48-7.34v51.74C88.87,150.47,72.87,150.71,56,160.44ZM104,50.87c9.25,2.83,18.61,7.45,28.45,12.32,11.26,5.57,23.11,11.43,35.55,14.56v51.74c15.35,4.25,31.14,3.94,48-7.35v50.11c-16.87,13.32-32.27,13.72-48,8.91V129.49c-21.62-6-42.38-21-64-26.95Z"/>',canta:'<path d="M152,112a8,8,0,0,1-8,8H112a8,8,0,0,1,0-16h32A8,8,0,0,1,152,112Zm80-40V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V72A16,16,0,0,1,40,56H80V48a24,24,0,0,1,24-24h48a24,24,0,0,1,24,24v8h40A16,16,0,0,1,232,72ZM96,56h64V48a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8Zm120,57.61V72H40v41.61A184,184,0,0,0,128,136,184,184,0,0,0,216,113.61Z"/>',podyum:'<path d="M240,200h-8V144a16,16,0,0,0-16-16H176V56a16,16,0,0,0-16-16H96A16,16,0,0,0,80,56V88H40a16,16,0,0,0-16,16v96H16a8,8,0,0,0,0,16H240a8,8,0,0,0,0-16ZM80,200H40V104H80Zm60-64a8,8,0,0,1-16,0V107.1l-1.47.49a8,8,0,0,1-5.06-15.18l12-4A8,8,0,0,1,140,96Zm76,64H176V144h40Z"/>',takvim:'<path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM169.66,133.66l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35a8,8,0,0,1,11.32,11.32ZM48,80V48H72v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80Z"/>',muhur:'<path d="M225.86,102.82c-3.77-3.94-7.67-8-9.14-11.57-1.36-3.27-1.44-8.69-1.52-13.94-.15-9.76-.31-20.82-8-28.51s-18.75-7.85-28.51-8c-5.25-.08-10.67-.16-13.94-1.52-3.56-1.47-7.63-5.37-11.57-9.14C146.28,23.51,138.44,16,128,16s-18.27,7.51-25.18,14.14c-3.94,3.77-8,7.67-11.57,9.14C88,40.64,82.56,40.72,77.31,40.8c-9.76.15-20.82.31-28.51,8S41,67.55,40.8,77.31c-.08,5.25-.16,10.67-1.52,13.94-1.47,3.56-5.37,7.63-9.14,11.57C23.51,109.72,16,117.56,16,128s7.51,18.27,14.14,25.18c3.77,3.94,7.67,8,9.14,11.57,1.36,3.27,1.44,8.69,1.52,13.94.15,9.76.31,20.82,8,28.51s18.75,7.85,28.51,8c5.25.08,10.67.16,13.94,1.52,3.56,1.47,7.63,5.37,11.57,9.14C109.72,232.49,117.56,240,128,240s18.27-7.51,25.18-14.14c3.94-3.77,8-7.67,11.57-9.14,3.27-1.36,8.69-1.44,13.94-1.52,9.76-.15,20.82-.31,28.51-8s7.85-18.75,8-28.51c.08-5.25.16-10.67,1.52-13.94,1.47-3.56,5.37-7.63,9.14-11.57C232.49,146.28,240,138.44,240,128S232.49,109.73,225.86,102.82Zm-52.2,6.84-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z"/>',elmas:'<path d="M240,128a15.85,15.85,0,0,1-4.67,11.28l-96.05,96.06a16,16,0,0,1-22.56,0h0l-96-96.06a16,16,0,0,1,0-22.56l96.05-96.06a16,16,0,0,1,22.56,0l96.05,96.06A15.85,15.85,0,0,1,240,128Z"/>',simsek:'<path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z"/>',hat:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-4,164a35.71,35.71,0,0,1-25.71-10.81A8,8,0,1,1,109.71,166,20,20,0,1,0,124,132a8,8,0,0,1-6.55-12.59L136.63,92H104a8,8,0,0,1,0-16h48a8,8,0,0,1,6.55,12.59l-21,30A36,36,0,0,1,124,188Z"/>',
  hat5:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-4,88a36,36,0,0,1,0,72,35.54,35.54,0,0,1-25.71-10.4,8,8,0,1,1,11.42-11.2A19.73,19.73,0,0,0,124,168a20,20,0,0,0,0-40,19.73,19.73,0,0,0-14.29,5.6,8,8,0,0,1-13.6-6.92l8-48A8,8,0,0,1,112,72h40a8,8,0,0,1,0,16H118.78l-4.19,25.14A38.8,38.8,0,0,1,124,112Z"/>',
  gol:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm8,39.38,24.79-17.05a88.41,88.41,0,0,1,36.18,27l-8,26.94c-.2,0-.41.1-.61.17l-22.82,7.41a7.59,7.59,0,0,0-1,.4L136,88.62c0-.2,0-.41,0-.62V64C136,63.79,136,63.58,136,63.38ZM95.24,46.33,120,63.38c0,.2,0,.41,0,.62V88c0,.21,0,.42,0,.62L91.44,108.29a7.59,7.59,0,0,0-1-.4l-22.82-7.41c-.2-.07-.41-.12-.61-.17l-8-26.94A88.41,88.41,0,0,1,95.24,46.33Zm-13,129.09H53.9a87.4,87.4,0,0,1-13.79-43.07l22-16.88a5.77,5.77,0,0,0,.58.22l22.83,7.42a7.83,7.83,0,0,0,.93.22l10.79,31.42c-.15.18-.3.36-.44.55L82.7,174.71A7.8,7.8,0,0,0,82.24,175.42ZM150.69,213a88.16,88.16,0,0,1-45.38,0L95.25,184.6c.13-.16.27-.31.39-.48l14.11-19.42a7.66,7.66,0,0,0,.46-.7h35.58a7.66,7.66,0,0,0,.46.7l14.11,19.42c.12.17.26.32.39.48Zm23.07-37.61a7.8,7.8,0,0,0-.46-.71L159.19,155.3c-.14-.19-.29-.37-.44-.55l10.79-31.42a7.83,7.83,0,0,0,.93-.22l22.83-7.42a5.77,5.77,0,0,0,.58-.22l22,16.88a87.4,87.4,0,0,1-13.79,43.07Z"/>',
  file:'<path d="M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z"/>',
  ok:'<path d="M232,120h-8.34A96.14,96.14,0,0,0,136,32.34V24a8,8,0,0,0-16,0v8.34A96.14,96.14,0,0,0,32.34,120H24a8,8,0,0,0,0,16h8.34A96.14,96.14,0,0,0,120,223.66V232a8,8,0,0,0,16,0v-8.34A96.14,96.14,0,0,0,223.66,136H232a8,8,0,0,0,0-16Zm-32,16h7.6A80.15,80.15,0,0,1,136,207.6V200a8,8,0,0,0-16,0v7.6A80.15,80.15,0,0,1,48.4,136H56a8,8,0,0,0,0-16H48.4A80.15,80.15,0,0,1,120,48.4V56a8,8,0,0,0,16,0V48.4A80.15,80.15,0,0,1,207.6,120H200a8,8,0,0,0,0,16Zm-32-8a40,40,0,1,1-40-40A40,40,0,0,1,168,128Z"/>',
  goz:'<path d="M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z"/>',
  cift:'<path d="M96.55,36.14a16,16,0,0,1,11-19.52c8.61-2.46,17.65,3,20,11.65l16,59.78a4,4,0,0,1-3.18,5A31.79,31.79,0,0,0,128,98c-.56.37-1.1.76-1.64,1.17-.33-.58-.67-1.16-1-1.72a31.74,31.74,0,0,0-14-11.72,3.94,3.94,0,0,1-2.25-2.62ZM80.4,176.65a16.17,16.17,0,0,0,3.23.33A16,16,0,0,0,86.8,145.3l-19.59-4a16,16,0,0,0-6.41,31.35Zm-19.6-53,34.64,7.07a16,16,0,1,0,6.4-31.35L67.21,92.33A16,16,0,0,0,48.33,104.8,16,16,0,0,0,60.8,123.68Zm102-28.16,23.55,4.81A4,4,0,0,0,191,97.44l16.42-61.3a16,16,0,0,0-30.91-8.28l-16.8,62.7A4,4,0,0,0,162.81,95.52Zm37.34,31.74a23.89,23.89,0,0,0-15.67-11L148.87,109a16,16,0,0,0-15.12,5,14,14,0,0,0-2.43,3.57,16,16,0,0,0,1.72,17,16.5,16.5,0,0,0,9.8,5.93l15.24,3.11a8.06,8.06,0,0,1,6.32,9.36,28,28,0,0,0,2.77,19,8.19,8.19,0,0,1-1.93,10.41,8,8,0,0,1-11.94-2.43,44,44,0,0,1-5.48-22.09L139.27,156A31.78,31.78,0,0,1,119,142.32c-.38-.57-.73-1.15-1.06-1.74a32.12,32.12,0,0,1-6.87,4A32,32,0,0,1,83.63,193a32.32,32.32,0,0,1-6.43-.65l-19.59-4h-.06a2.61,2.61,0,0,0-3,3.57A80.19,80.19,0,0,0,128,240h.61c43.77-.33,79.39-36.62,79.39-80.9v-3.34A55.72,55.72,0,0,0,200.15,127.26Z"/>',
  alev:'<path d="M143.38,17.85a8,8,0,0,0-12.63,3.41l-22,60.41L84.59,58.26a8,8,0,0,0-11.93.89C51,87.53,40,116.08,40,144a88,88,0,0,0,176,0C216,84.55,165.21,36,143.38,17.85Zm40.51,135.49a57.6,57.6,0,0,1-46.56,46.55A7.65,7.65,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z"/>',
  pas:'<path d="M70.8,184H32a8,8,0,0,1,0-16H70.8a8,8,0,1,1,0,16Zm32,16H48a8,8,0,0,0,0,16h54.8a8,8,0,1,0,0-16Zm128.36-33.37-28.63-14.31A47.74,47.74,0,0,1,176,109.39V80a8,8,0,0,0-7.93-8A48.05,48.05,0,0,1,120,24.07a8,8,0,0,0-12.83-6.44L45.11,64.68a4,4,0,0,0-.41,6l51.44,51.44a8.19,8.19,0,0,1,.6,11.09,8,8,0,0,1-11.71.43l-53-53a4,4,0,0,0-6.44,1.09,16,16,0,0,0,3.12,18.22L142.4,213.66a8,8,0,0,0,5.66,2.34H224a16,16,0,0,0,16-16V180.94A15.92,15.92,0,0,0,231.16,166.63Z"/>',
  nota:'<path d="M212.92,17.71a7.89,7.89,0,0,0-6.86-1.46l-128,32A8,8,0,0,0,72,56V166.1A36,36,0,1,0,88,196V102.25l112-28V134.1A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.71Z"/>',
  saat:'<path d="M187.14,114.84l26.78-29.46a8,8,0,0,0-11.84-10.76l-20.55,22.6-17.2-54.07A15.94,15.94,0,0,0,149.08,32H106.91A15.94,15.94,0,0,0,91.66,43.15l-50.91,160A16,16,0,0,0,56,224H200a16,16,0,0,0,15.25-20.85ZM71.27,160,106.91,48h42.17l20,62.9L124.46,160Zm74.81,0,28.62-31.48,10,31.48Z"/>',
  duvar:'<path d="M232,56V88a4,4,0,0,1-4,4H136V52a4,4,0,0,1,4-4h84A8,8,0,0,1,232,56Zm-4,52H184v44h44a4,4,0,0,0,4-4V112A4,4,0,0,0,228,108ZM88,152h80V108H88Zm-60,0H72V108H28a4,4,0,0,0-4,4v36A4,4,0,0,0,28,152Zm200,16H136v36a4,4,0,0,0,4,4h84a8,8,0,0,0,8-8V172A4,4,0,0,0,228,168ZM28,92h92V52a4,4,0,0,0-4-4H32a8,8,0,0,0-8,8V88A4,4,0,0,0,28,92Zm-4,80v28a8,8,0,0,0,8,8h84a4,4,0,0,0,4-4V168H28A4,4,0,0,0,24,172Z"/>',
  supurge:'<path d="M235.29,216.7C212.86,205.69,200,182.12,200,152V134.69a15.94,15.94,0,0,0-10.09-14.87l-28.65-11.46A8,8,0,0,1,156.79,98l22.32-56.67C184,28.79,178,14.21,165.34,9.51a24,24,0,0,0-30.7,13.71L112.25,80.08a8,8,0,0,1-10.41,4.5L73.11,73.08a15.91,15.91,0,0,0-17.38,3.66C34.68,98.4,24,123.71,24,152a111.53,111.53,0,0,0,31.15,77.53A8.06,8.06,0,0,0,61,232H232a8,8,0,0,0,8-7.51A8.21,8.21,0,0,0,235.29,216.7ZM115.11,216a87.52,87.52,0,0,1-24.26-41.71,8.21,8.21,0,0,0-9.25-6.18A8,8,0,0,0,75.28,178a105.33,105.33,0,0,0,18.36,38H64.44A95.62,95.62,0,0,1,40,152a85.92,85.92,0,0,1,7.73-36.3l137.8,55.13c3,18.06,10.55,33.5,21.89,45.19Z"/>',
  bek:'<path d="M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.27,47,25.53a8,8,0,0,0,4.2,0c1-.26,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-37,87.43-30.31,12.12L158.4,163.2a8,8,0,1,1-12.8,9.6L128,149.33,110.4,172.8a8,8,0,1,1-12.8-9.6l17.74-23.65L85,127.43A8,8,0,1,1,91,112.57l29,11.61V96a8,8,0,0,1,16,0v28.18l29-11.61A8,8,0,1,1,171,127.43Z"/>',
  miknatis:'<path d="M207,50.25A87.46,87.46,0,0,0,144.6,24h-.33A87.48,87.48,0,0,0,82,49.81L20.61,112a16,16,0,0,0,.06,22.56l28.66,28.66a15.92,15.92,0,0,0,11.32,4.69h.09a16,16,0,0,0,11.36-4.82L133,100.69a16.08,16.08,0,0,1,22.41-.21,15.6,15.6,0,0,1,4.73,11.19,16.89,16.89,0,0,1-4.85,12L93,183.88a16,16,0,0,0-.17,22.79l28.66,28.66a16.06,16.06,0,0,0,22.52.12L205.81,175C240.26,140.5,240.79,84.56,207,50.25ZM60.65,151.89,32,123.24,61.42,93.43,89.9,121.91ZM132.79,224l-28.68-28.65,30.13-29.13,28.49,28.48Z"/>',
  eldiven:'<path d="M216,104v48a88,88,0,0,1-176,0V64a16,16,0,0,1,32,0v56a8,8,0,0,0,16,0V32a16,16,0,0,1,32,0v80a8,8,0,0,0,16,0V48a16,16,0,0,1,32,0v80.67A48.08,48.08,0,0,0,128,176a8,8,0,0,0,16,0,32,32,0,0,1,32-32,8,8,0,0,0,8-8V104a16,16,0,0,1,32,0Z"/>',
  eltop:'<path d="M96,56a32,32,0,1,1,32,32A32,32,0,0,1,96,56ZM221,99.36c-1.5-1.2-37.22-29-89.51,6.57C86,136.84,59.57,126.23,59.32,126.12a8,8,0,1,0-6.63,14.56c.61.28,7.49,3.27,19.67,3.27,14.21,0,35.64-4.11,62.77-21.29-2.28,29.41-12.73,83.47-73.43,101.68a8,8,0,1,0,4.6,15.32c34.83-10.45,59.45-32.34,73.2-65.08a141.86,141.86,0,0,0,5.1-14.33l22.08,18.4-14.27,42.82a8,8,0,0,0,15.18,5.06l16-48a8,8,0,0,0-2.47-8.68l-32.42-27a215.91,215.91,0,0,0,3-30.34c36.18-18.57,59-.85,59.28-.65a8,8,0,1,0,10-12.48ZM64,112A16,16,0,1,0,48,96,16,16,0,0,0,64,112Z"/>',
  kosu:'<path d="M216.06,192v12A36,36,0,0,1,144,204V192a8,8,0,0,1,8-8h56A8,8,0,0,1,216.06,192ZM104,160h-56a8,8,0,0,0-8,8v12A36,36,0,0,0,112,180V168A8,8,0,0,0,104,160ZM76,16C64.36,16,53.07,26.31,44.2,45c-13.93,29.38-18.56,73,.29,96a8,8,0,0,0,6.2,2.93h50.55a8,8,0,0,0,6.2-2.93c18.85-23,14.22-66.65.29-96C98.85,26.31,87.57,16,76,16Zm78.8,152h50.55a8,8,0,0,0,6.2-2.93c18.85-23,14.22-66.65.29-96C202.93,50.31,191.64,40,180,40s-22.89,10.31-31.77,29c-13.93,29.38-18.56,73,.29,96A8,8,0,0,0,154.76,168Z"/>',
  roket:'<path d="M101.85,191.14C97.34,201,82.29,224,40,224a8,8,0,0,1-8-8c0-42.29,23-57.34,32.86-61.85a8,8,0,0,1,6.64,14.56c-6.43,2.93-20.62,12.36-23.12,38.91,26.55-2.5,36-16.69,38.91-23.12a8,8,0,1,1,14.56,6.64Zm122-144a16,16,0,0,0-15-15c-12.58-.75-44.73.4-71.4,27.07h0L88,108.7A8,8,0,0,1,76.67,97.39l26.56-26.57A4,4,0,0,0,100.41,64H74.35A15.9,15.9,0,0,0,63,68.68L28.7,103a16,16,0,0,0,9.07,27.16l38.47,5.37,44.21,44.21,5.37,38.49a15.94,15.94,0,0,0,10.78,12.92,16.11,16.11,0,0,0,5.1.83A15.91,15.91,0,0,0,153,227.3L187.32,193A16,16,0,0,0,192,181.65V155.59a4,4,0,0,0-6.83-2.82l-26.57,26.56a8,8,0,0,1-11.71-.42,8.2,8.2,0,0,1,.6-11.1l49.27-49.27h0C223.45,91.86,224.6,59.71,223.85,47.12Z"/>',
  hiz:'<path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z"/>',
  yildiz:'<path d="M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z"/>',
  forma:'<path d="M247.59,61.22,195.83,33A8,8,0,0,0,192,32H160a8,8,0,0,0-8,8,24,24,0,0,1-48,0,8,8,0,0,0-8-8H64a8,8,0,0,0-3.84,1L8.41,61.22A15.76,15.76,0,0,0,1.82,82.48l19.27,36.81A16.37,16.37,0,0,0,35.67,128H56v80a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V128h20.34a16.37,16.37,0,0,0,14.58-8.71l19.27-36.81A15.76,15.76,0,0,0,247.59,61.22ZM35.67,112a.62.62,0,0,1-.41-.13L16.09,75.26,56,53.48V112Zm185.07-.14a.55.55,0,0,1-.41.14H200V53.48l39.92,21.78Z"/>',
  kaptan:'<path d="M128,56a72,72,0,1,0,72,72A72.08,72.08,0,0,0,128,56Zm0,104a31.8,31.8,0,0,0,25.61-12.8,8,8,0,1,1,12.79,9.61,48,48,0,1,1,0-57.63,8,8,0,1,1-12.79,9.61A32,32,0,1,0,128,160Zm0-136A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Z"/>',
  dev:'<path d="M232,120v8A104,104,0,0,1,127.63,232c-54-.19-98-42.06-103.12-94.78a4,4,0,0,1,5.56-4A35.94,35.94,0,0,0,72,122.59a35.92,35.92,0,0,0,53.94,2.33,40.36,40.36,0,0,0,12.87,13A47.94,47.94,0,0,0,120,176a8,8,0,0,0,8.67,8,8.21,8.21,0,0,0,7.33-8.26A32,32,0,0,1,168,144a8,8,0,0,0,8-8.53,8.18,8.18,0,0,0-8.25-7.47H160a24,24,0,0,1-24-24V88h64A32,32,0,0,1,232,120ZM44.73,120C55.57,119.6,64,110.37,64,99.52v-23C64,65.63,55.57,56.4,44.73,56A20,20,0,0,0,24,76v24A20,20,0,0,0,44.73,120Zm56,0c10.84-.39,19.27-9.62,19.27-20.47v-47c0-10.85-8.43-20.08-19.27-20.47A20,20,0,0,0,80,52v48A20,20,0,0,0,100.73,120ZM176,52a20,20,0,0,0-20.73-20C144.43,32.4,136,41.63,136,52.48V72h36a4,4,0,0,0,4-4Z"/>',
  yukselis:'<path d="M240,56v64a8,8,0,0,1-13.66,5.66L200,99.31l-58.34,58.35a8,8,0,0,1-11.32,0L96,123.31,29.66,189.66a8,8,0,0,1-11.32-11.32l72-72a8,8,0,0,1,11.32,0L136,140.69,188.69,88,162.34,61.66A8,8,0,0,1,168,48h64A8,8,0,0,1,240,56Z"/>',
  kilic:'<path d="M216,32H152a8,8,0,0,0-6.34,3.12l-64,83.21L72,108.69a16,16,0,0,0-22.64,0l-8.69,8.7a16,16,0,0,0,0,22.63l22,22-32,32a16,16,0,0,0,0,22.63l8.69,8.68a16,16,0,0,0,22.62,0l32-32,22,22a16,16,0,0,0,22.64,0l8.69-8.7a16,16,0,0,0,0-22.63l-9.64-9.64,83.21-64A8,8,0,0,0,224,104V40A8,8,0,0,0,216,32Zm-8,68.06-81.74,62.88L115.32,152l50.34-50.34a8,8,0,0,0-11.32-11.31L104,140.68,93.07,129.74,155.94,48H208Z"/>',
  tac:'<path d="M248,80a28,28,0,1,0-51.12,15.77l-26.79,33L146,73.4a28,28,0,1,0-36.06,0L85.91,128.74l-26.79-33a28,28,0,1,0-26.6,12L47,194.63A16,16,0,0,0,62.78,208H193.22A16,16,0,0,0,209,194.63l14.47-86.85A28,28,0,0,0,248,80ZM128,40a12,12,0,1,1-12,12A12,12,0,0,1,128,40ZM24,80A12,12,0,1,1,36,92,12,12,0,0,1,24,80ZM220,92a12,12,0,1,1,12-12A12,12,0,0,1,220,92Z"/>',
  hedef:'<path d="M221.87,83.16A104.1,104.1,0,1,1,195.67,49l22.67-22.68a8,8,0,0,1,11.32,11.32L167.6,99.71h0l-37.71,37.71-23.95,23.95a40,40,0,0,0,62-35.67,8,8,0,1,1,16-.9,56,56,0,0,1-95.5,42.79h0a56,56,0,0,1,73.13-84.43L184.3,60.39a87.88,87.88,0,1,0,23.13,29.67,8,8,0,0,1,14.44-6.9Z"/>',
  seri:'<path d="M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48ZM72,168a8,8,0,0,1-5.66-2.34l-24-24a8,8,0,0,1,11.32-11.32L72,148.69l58.34-58.35a8,8,0,0,1,11.32,11.32l-64,64A8,8,0,0,1,72,168Zm141.66-66.34-64,64a8,8,0,0,1-11.32,0l-16-16a8,8,0,0,1,11.32-11.32L144,148.69l58.34-58.35a8,8,0,0,1,11.32,11.32Z"/>',
  yapboz:'<path d="M165.78,224H208a16,16,0,0,0,16-16V170.35A8,8,0,0,0,212.94,163a23.37,23.37,0,0,1-8.94,1.77c-13.23,0-24-11.1-24-24.73s10.77-24.73,24-24.73a23.37,23.37,0,0,1,8.94,1.77A8,8,0,0,0,224,109.65V72a16,16,0,0,0-16-16H171.78a35.36,35.36,0,0,0,.22-4,36,36,0,0,0-72,0,35.36,35.36,0,0,0,.22,4H64A16,16,0,0,0,48,72v32.22a35.36,35.36,0,0,0-4-.22,36,36,0,0,0,0,72,35.36,35.36,0,0,0,4-.22V208a16,16,0,0,0,16,16h42.22"/>',
  ters:'<path d="M224,128a96,96,0,0,1-94.71,96H128A95.38,95.38,0,0,1,62.1,197.8a8,8,0,0,1,11-11.63A80,80,0,1,0,71.43,71.39a3.07,3.07,0,0,1-.26.25L60.63,81.29l17,17A8,8,0,0,1,72,112H24a8,8,0,0,1-8-8V56A8,8,0,0,1,29.66,50.3L49.31,70,60.25,60A96,96,0,0,1,224,128Z"/>',
  sasir:'<path d="M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm-18.34,98.34a8,8,0,0,1-11.32,11.32L88,123.31,77.66,133.66a8,8,0,0,1-11.32-11.32L76.69,112,66.34,101.66A8,8,0,0,1,77.66,90.34L88,100.69,98.34,90.34a8,8,0,0,1,11.32,11.32L99.31,112ZM128,192a12,12,0,1,1,12-12A12,12,0,0,1,128,192Zm61.66-69.66a8,8,0,0,1-11.32,11.32L168,123.31l-10.34,10.35a8,8,0,0,1-11.32-11.32L156.69,112l-10.35-10.34a8,8,0,0,1,11.32-11.32L168,100.69l10.34-10.35a8,8,0,0,1,11.32,11.32L179.31,112Z"/>'};
/* Ö6 (8 Aralık): sezon bittiyse ödül töreni diğer pencerelerden (düello, tahmin kralı, oylama) önce açılır; her üyeye bir kez */
/* Ö5 (8 Aralık): sezon bitince yöneticinin uygulaması şampiyonluk bildirimini bir kez ister; sunucu tekrarı engeller (migrations/20261208_sezon_sampiyon_bildirimi.sql) */
function champPush(){try{if(SZ_ON||!S.admin)return;const n=sonYr();if(!seasonDone(n)||LS.get("y_scp_"+TID)===String(n)||champPush.busy)return;
  const lf=fin().filter(m=>+m.season===n).pop();if(!lf||matchTs(lf)<Date.now()-7*864e5)return;const w=seasonAwards(n);if(!w||!w.champ)return;
  champPush.busy=1;rpc("season_champ_push",{p_pin:S.pin,p_season:n,p_champ:w.champ.id}).then(r=>{if(r&&r.ok)LS.set("y_scp_"+TID,String(n))}).catch(()=>{}).finally(()=>{champPush.busy=0})}catch(_){}}
// sezon sonu töreni yeni arayüzde kendiliğinden açılmaz (18 Aralık kararı; yeni tasarımı sonra). Lig'deki şeritten açılır.
function torenAc(){champPush();return false;if(SZ_ON||S.sheet||S._route||S.story||S.view||!S.session||!isMember()||S.fol)return false;const n=sonYr();if(!seasonDone(n)||LS.get("y_trn_"+TID)===String(n)||cupPenBekle(n))return false;
  const w=seasonAwards(n);if(!w||!w.champ)return false;LS.set("y_trn_"+TID,String(n));stSeason(n);return true}
// oyun sayfasındayken başka bölümün penceresi kendiliğinden açılmaz (A4, F3 b6); sayfadan çıkınca bir sonraki yoklamada açılır
function sonucPop(){if(S.sheet||S._route||S.story||S.view||!S.session||!isMember()||S.fol)return;const me=myPid();if(!me)return;const yeni=m=>matchTs(m)>Date.now()-7*864e5&&!isExt(m)&&!m.archived;
  if(torenAc())return;
  {}// yeni rozet (yeni arayüzde rozet yok) bir kez alttan açılır (PRT 3, 17 Aralık)
  // 3B (17 Aralık): düello afişi, düello kralı, oylama afişi ve "Uygulama gibi kullan" kendiliğinden açılmaz; bilgiler Bildirimler'de, iş varsa Ana'da "Sıra sende"
}
/* ---- 3B · Düello (PRT 8): Düellolar · Sıralama, Meydan oku. Yalnız görünüm; kurallar ve sunucu değişmez ---- */
// konu hapı için kısa ad (konular uygulamadaki gerçek liste: duKinds)
const DU_KISA={gol:"Gol",asist:"Asist",ga:"Skor Katkısı",km:"Koşu",pa:"Pas Arası",tk:"Top Kapma",pas:"Pas",isa:"Pas Puanı",tm:"Maç Sonucu",kl2:"2 gol",kl0:"Gol Yemem",kl1:"Gol Atarım",kk:"Az Gol",df0:"Gol Yok"};
const duKisa=k=>DU_KISA[k]||duT(k);
// başlığın üst satırı: teklif hakkı
function duBaslikAlt(){const sh=S.pg;const m=sh&&S.matches.find(x=>x.id===sh.mid);const me=myPid();if(!m||!me)return"";
  if(!duOpen(m))return m.state==="bitti"?"Maç Bitti":"Düellolar Kapandı";
  const left=DU_MAX-duMine(m,me).filter(d=>d.a===me&&(d.s==="bekliyor"||d.s==="kabul")).length;return left>0?left+" teklif hakkın var":"Teklif Hakkın Kalmadı"}
// sonuç etiketi (benim gözümden)
function duDurum(m,d,me){if(d.s==="gecersiz")return zEtiket("Sayılmadı","gri");if(d.s==="kabul"&&duBz(m,d))return zEtiket(m.state==="bitti"?"Sayılmadı":"Sayılmayacak","gri");
  const r=d.s==="kabul"?duRes(m,d,me):null;if(!r)return zEtiket(m.state==="bitti"?(DU_TR[d.k]?"Saha Verisi Bekleniyor":"Skor Bekleniyor"):"Sürüyor","turuncu");
  return r.r==="G"?zEtiket("Kazandın","yesil"):r.r==="M"?zEtiket("Kaybettin","kirmizi"):zEtiket("Berabere","gri")}
const duAdK=id=>esc(firstName(nameOf(id)));
// gelen teklif kartı: Varım / Yokum
function duGelenKart(m,d,me,open,dolu){const ot=d.a;const kal=d.e?Math.ceil((d.e-Date.now())/6e4):0;
  return zKart(`<div class="dz3-ust">${zAv(ot,48)}<span><b>${duAdK(ot)} meydan okudu</b><small>“${esc(duK(d.k))}”${kal>0?` · ${kal} dk`:""}</small></span></div>
    <div class="dz3-vs"><b>Sen</b><span class="dz3-k">${esc(duKisa(d.k))}</span><b>${duAdK(ot)}</b></div>
    ${open?`<div class="dz3-b">${zDug("Yokum","duNo",` data-v="${d.id}"`,"acik")}${zDug(dolu?"3 Kabul Hakkın Doldu":"Varım","duYes",` data-v="${d.id}"${dolu?" disabled":""}`,"koyu")}</div>`:""}`,"dz3-gel")}
// Düellolar sekmesi
function duListeHtml(m,me){const open=duOpen(m);const D0=duMine(m,me);const RD=D0.filter(d=>d.s==="red"||d.s==="iptal");
  const acc=D0.filter(d=>d.b===me&&d.s==="kabul").length;const gel=D0.filter(d=>d.s==="bekliyor"&&d.b===me);const ben=D0.filter(d=>d.s==="bekliyor"&&d.a===me);
  const akt=D0.filter(d=>d.s==="kabul"||d.s==="gecersiz");let h="";
  h+=gel.map(d=>duGelenKart(m,d,me,open,acc>=DU_MAX)).join("");
  if(ben.length)h+=zKart(`<b class="zk-b dz3-h">Senin Teklifin</b>${ben.map(d=>`<div class="dz3-sr">${zAv(d.b,40)}<span><b>${duAdK(d.b)}</b> cevap bekliyor · ${esc(duKisa(d.k).toLocaleLowerCase("tr"))}</span>${open?zDug("Geri çek","duCancel",` data-v="${d.id}"`,"acik"):""}</div>`).join("")}`,"dz3-ben");
  if(akt.length)h+=zKart(`<b class="zk-b dz3-h">${m.state==="bitti"?"Sonuçlar":"Bu Hafta"}</b><div class="dz3-l">${akt.map(d=>{const ot=d.a===me?d.b:d.a;const r=d.s==="kabul"&&!duBz(m,d)?duRes(m,d,me):null;
      return zSatir({ic:zAv(ot,36),t:`Sen – ${duAdK(ot)}`,alt:esc(duKisa(d.k))+(r?` · ${duNum(d,r.x)} – ${duNum(d,r.y)}`:""),sag:duDurum(m,d,me),act:""})}).join("")}</div>`,"dz3-akt");
  const pm=m.state!=="bitti"?duPrevM(m):null;const ge=pm?duMine(pm,me).filter(d=>d.s==="kabul"&&!duBz(pm,d)).map(d=>[d,duRes(pm,d,me)]).filter(x=>x[1]):[];
  if(ge.length)h+=zKart(`<b class="zk-b dz3-h">Geçen Hafta</b><div class="dz3-l">${ge.map(([d,r])=>zSatir({t:`Sen – ${duAdK(d.a===me?d.b:d.a)}`,alt:esc(duKisa(d.k)),sag:r.r==="G"?zEtiket("Kazandın","yesil"):r.r==="M"?zEtiket("Kaybettin","kirmizi"):zEtiket("Berabere","gri")})).join("")}</div>`,"dz3-gec");
  if(!gel.length&&!ben.length&&!akt.length)h+=zBos(zIc("kilic",28),m.state==="bitti"?"Bu Maçta Düello Yok":"Bu Hafta Düello Yok");
  if(RD.length)h+=`<button class="zlnk dz3-red" data-act="duTab" data-v="red">Reddedilenler (${RD.length}) ›</button>`;
  
  const left=DU_MAX-D0.filter(d=>d.a===me&&(d.s==="bekliyor"||d.s==="kabul")).length;
  if(open&&left>0)DZ_ALT=zAlt(zDug("Meydan Oku","duNew",` data-id="${esc(m.id)}"`,"turuncu"));
  return h}
// Reddedilenler (Düellolar sekmesinin altındaki bağlantıdan)
function duRedHtml(m,me){const RD=duMine(m,me).filter(d=>d.s==="red"||d.s==="iptal");
  return RD.length?zKart(`<b class="zk-b dz3-h">Reddedilenler</b><div class="dz3-l">${RD.map(d=>{const ot=d.a===me?d.b:d.a;return zSatir({ic:zAv(ot,36),t:duAdK(ot),alt:"“"+esc(duK(d.k))+"”",sag:zEtiket(d.s==="iptal"?"Cevapsız Kaldı":d.a===me?"Yokum Dedi":"Yokum Dedin","gri")})}).join("")}</div>`):zBos(zIc("kilic",28),"Reddedilen teklif yok")}
// Sıralama: düello kralı kartı + galibiyet–yenilgi listesi
function duSiraHtml(m,me){const md=S.f.dsr==="sezon"?"sezon":"hafta";const R=md==="hafta"?duTally(duOf(m)):duTally(fin().filter(x=>inYr(x)&&!isExt(x)).concat(m.state==="bitti"?[]:[m]).filter((x,i,A)=>A.indexOf(x)===i).flatMap(duOf));
  const kr=m.state==="bitti"?(duKs(duKingRec(m.id)).length?{k:duKingRec(m.id),pm:m,t:"Düello Kralı"}:null):(()=>{const pm=duPrevM(m);const k=pm&&duKingRec(pm.id);return duKs(k).length?{k,pm,t:"Geçen Haftanın Düello Kralı"}:null})();
  const kw=kr&&(kr.k.top||[]).find(r=>r.p===duKs(kr.k)[0]);const ko=kr&&duKs(kr.k).length>1;if(ko)kr.t=kr.t.replace("kralı","kralları");
  let h=`<div class="dz3-dsr">${zHap([["hafta","Bu Hafta"],["sezon","Sezon"]],md,"tog1",' data-k="dsr"')}</div>`;
  if(md==="hafta"&&kr)h+=`<div class="zb zb-turuncu dz3-kral">${zAv(duKs(kr.k)[0],64)}<span><small>${kr.t}</small><b>${esc(duKAd(kr.k,x=>shortName(nameOf(x))))}</b>${kw?`<small>${kw.w} galibiyet · ${kw.l} yenilgi</small>`:""}</span></div>`;
  h+=R.length?`<ol class="zliste dz3-sira">${R.map((r,i)=>{const p=P(r.p);return `<li class="${r.p===me?"me":""}"><button class="zs" data-act="open" data-id="${esc(r.p)}"><i class="num dz3-no">${i+1}</i><span class="zs-t"><b>${r.p===me?"Sen":esc(shortName(p.name))}</b>${r.o?`<small>${r.o} sürüyor</small>`:""}</span><span class="zs-s num">${r.w} – ${r.l}</span></button></li>`}).join("")}</ol>`
    :zBos(zIc("kilic",28),md==="hafta"?"Bu Hafta Sonuç Yok":"Bu Sezon Düello Yok");
  return h}
// Oyna sayfasındaki Düello sıralama satırı: sezon sırası ve galibiyet
// Meydan oku: rakip, konu, iddia, Teklifi gönder
function duYeniHtml(m,me,sh){const D0=duMine(m,me);const cnt=id=>(DU.rows||[]).filter(x=>x.m===m.id&&x.b===id&&x.s==="kabul").length;
  const L=plAll(m).filter(id=>id!==me&&realP(id)&&duKinds(m,me,id).length);const rv=sh.rival&&L.includes(sh.rival)&&cnt(sh.rival)<DU_MAX?sh.rival:null;
  const K=rv?duKinds(m,me,rv):[];const has=k=>D0.some(d=>d.k===k&&(d.a===rv||d.b===rv));const kind=rv&&K.includes(sh.kind)&&!has(sh.kind)?sh.kind:null;
  return zKart(`<b class="zk-b dz3-h">Rakibin</b><div class="dz3-rk" role="group" aria-label="Rakibin">${L.map(id=>{const full=cnt(id)>=DU_MAX;return `<button class="dz3-ri${rv===id?" on":""}" data-act="duPick" data-p="${esc(id)}" aria-pressed="${rv===id}"${full?" disabled":""}>${zAv(id,52)}<b>${duAdK(id)}</b>${full?`<small>Yeri Doldu</small>`:""}</button>`}).join("")}</div>`,"dz3-rak")
    +zKart(`<b class="zk-b dz3-h">Konu</b>${rv?`<div class="dz3-kn" role="group" aria-label="Konu">${K.map(k=>`<button class="${kind===k?"on":""}" data-act="duKind" data-v="${k}" aria-pressed="${kind===k}"${has(k)?" disabled":""}>${esc(duKisa(k))}${has(k)?" · var":""}</button>`).join("")}</div>`:`<p class="dz3-yok">Önce Rakibini Seç</p>`}`,"dz3-kon")
    +(kind?zKart(`<b class="zk-b dz3-h">İddian</b><p class="dz3-id">“${esc(duK(kind))}”</p>`,"dz3-idk"):"")
    +((DZ_ALT=zAlt(zDug("Teklifi Gönder","duSend",kind?"":" disabled","turuncu"))),"")}
let DZ_ALT="";// sabit alt düğme kapsayıcının dışında kalsın (açılış kaymasında yerinden oynamasın)
function sheetDuello(){DZ_ALT="";const sh=S.pg,m=S.matches.find(x=>x.id===sh.mid);const me=myPid();if(!m||!me)return"";return inM(m,()=>{const open=duOpen(m);
  const left=DU_MAX-duMine(m,me).filter(d=>d.a===me&&(d.s==="bekliyor"||d.s==="kabul")).length;
  if(sh.nw&&open&&left>0){const h=duYeniHtml(m,me,sh);return `<div class="dz3">${h}</div>`+DZ_ALT}if(sh.nw)sh.nw=false;
  const t=sh.rtab==="sira"?"sira":"";
  return `<div class="dz3">${zHap([["","Düellolar"],["sira","Sıralama"]],t,"duTab")}${t==="sira"?duSiraHtml(m,me):sh.rtab==="red"?duRedHtml(m,me):duListeHtml(m,me)}</div>`+DZ_ALT})}
async function duDo(fn,args,okMsg){try{const r=await rpc(fn,args);if(r&&r.ok){DU.rows=r.rows||[];DU.kings=r.kings||DU.kings||[];DU.at=Date.now();if(okMsg)toast(okMsg);return true}toast(DU_ERR[r&&r.error]||"Düello gönderilemedi, tekrar dene")}catch(e){const ag=!navigator.onLine||/fetch|network|load failed/i.test(String(e&&e.message));toast(ag?"Bağlantı yok, tekrar dene":"Düello kaydedilemedi, tekrar dene")}duLoad(true);return false}
function th2Kart(cls,ic,t,pill,B,btn){return `<div class="thk th2 ${cls}"><div class="thk-b"><span class="thk-i">${ic}</span><span class="thk-x"><b>${t}</b></span><span class="th2-p">${pill}</span></div><div class="th2-r"><div class="th2-g">${B.map(([l,v])=>`<div><small>${l}</small><b class="num">${v}</b></div>`).join("")}</div>${btn}</div></div>`}
function _macSonra(m){const M=esc(m.id);const inf=S.mInfo[m.id]||{pts:{}};const me=myPid();
  const STAR='<svg viewBox="0 0 24 24" fill="none" stroke="#2A1F00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8L12 3z"/></svg>';
  const PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  BH={mac:[],oyun:[]};const top=hero(m)+odSerit()+yHint();let h=odaCard(m);
  {const L=Object.entries(inf.pts||{}).filter(([id,r])=>r&&realP(id)&&isFinite(r.pts)).sort((a,b)=>b[1].pts-a[1].pts);
    if(L.length){const mo=inf.motm&&P(inf.motm)?inf.motm:null;const mine=me&&inf.pts[me]&&isFinite(inf.pts[me].pts)?inf.pts[me]:null;
      h+=th2Kart("thG",STAR,vOn(m)&&!oyYok(m)?"Oylama":"Maç Notları",oyYok(m)?"Oylama Yapılmadı":"Sonuçlandı",[mo?["Maçın Adamı",esc(shortName(nameOf(mo)))]:["En İyi",esc(shortName(nameOf(L[0][0])))],mine?["Senin Notun",fN(mine.pts)]:["En Yüksek Not",fN(L[0][1].pts)]],`<button class="thk-c" data-act="${m.vsum?"oySonuc":"msGo"}" data-id="${M}" data-v="notlar">Sıralama</button>`)}}
  if(isMember()&&!S.fol&&me&&!tahminYok()){const W=BET.week[m.id];betLoad("week",m.id);const Ls=BET.lists[me];if(!Ls)betLoad("list",me);
    const mine=Ls?Ls.rows.filter(c=>c.m===m.id):[];const dn=mine.filter(c=>c.z==="kazandi"||c.z==="kaybetti");const net=dn.reduce((a,c)=>a+((c.py||0)-c.st),0);const won=mine.filter(c=>c.z==="kazandi").length;
    if(mine.length||(W&&W.n))h+=bh("oyun",th2Kart("",dIcon("bilet","green",24),"Tahmin",mine.some(c=>c.z==="acik")?"Sonuç Bekleniyor":"Sonuçlandı",mine.length?[["Kazanılan Sikke",(net>0?"+":net<0?"−":"")+fJ(Math.abs(net))],["Tutan tahmin",won+"/"+mine.length]]:[["Yapılan tahmin",W.n||0],["Tutan tahmin",W.won||0]],`<button class="thk-c" data-act="thkGo" data-v="kupon">Sonuçlar</button>`))}
  h+=bh("oyun",duelCard(m)||duelWait());
  return bhWrap(top,h)}
/* ===== Rekorlar · Haftalık bülten · Ödül töreni ===== */
const realP=id=>{const p=P(id);return !!p&&!p.guest};
const pFace=(id,cls)=>{const x=photoOf(id);return `<span class="${cls||"rkf"}">${x?`<img src="${esc(x)}" alt="">`:String(YN_SIL)}</span>`};
function odulGelL(F){const ids=new Set(F.map(m=>m.id));const L=[];
  for(const p of S.players){if(p.guest)continue;const H=((S.stats[p.id]||{}).hist||[]).filter(x=>x.kind==="oynadi"&&ids.has(x.m.id));if(F.length&&F.every(s2On)?!regOk(F,H.length):H.length<Math.min(3,F.length))continue;
    const a=H[0].ovr-(H[0].od||0),b=H[H.length-1].ovr;if(b-a>0)L.push({id:p.id,a,b,d:b-a,v:b-a})}return L.sort((x,y)=>y.d-x.d)}
function odulSay(F,f){const t={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;for(const[id,v]of f(m,inf)){if(!v||!odulOk(id))continue;t[id]=(t[id]||0)+v}}return Object.entries(t).sort((a,b)=>b[1]-a[1]||nameOf(a[0]).localeCompare(nameOf(b[0]),"tr")).map(e=>({id:e[0],v:e[1]}))}
// tören sırası: şampiyondan sonra gelen ödüller; her birinin ilk üçü. [reklam başlığı, düz ad, liste, birim]
function odulList(w){const F=w.F;const ilk=(o,L)=>o?[o,...L.filter(x=>x.id!==o.id)].slice(0,3):[];const pts=(m,inf)=>Object.entries(inf.pts||{}).filter(e=>e[1]);const YR=yelekRace(F);
  const HL=YR.c?{KL:["GEÇİT YOK","Sezonun Kalecisi"],DF:["AŞILMAZ DUVAR","Sezonun Defansı"],OS:["OYUNUN BEYNİ","Sezonun Orta Sahası"],FV:["CEZA SAHASININ PATRONU","Sezonun Forveti"]}:{KL:["GEÇİT YOK","Sezonun Kalecisi"],DF:["AŞILMAZ DUVAR","Sezonun Defansı"],OS:["OYUNUN BEYNİ","Sezonun Orta Sahası"],FV:["CEZA SAHASININ PATRONU","Sezonun Forveti"]};
  const A=[...(w.cup&&P(w.cup.w)?[["KUPANIN SAHİBİ","Yelek Kupası",[{id:w.cup.w,v:cupSkor(w.cup)},...(P(w.cup.l)?[{id:w.cup.l,v:"Finalist"}]:[])],w.cup.pen?"Final · pen.":w.cup.hk?"Hükmen":"Final"]]:[]),
    ["SAHANIN YILDIZI","Sezonun oyuncusu",yelekAll(F).filter(o=>ypMv(o)).slice(0,3).map(o=>({id:o.id,v:ypAV(o)})),YR.c?"Fark":"Puan"],
    ["AĞLARIN EFENDİSİ","Gol kralı",ilk(w.g,odulSay(F,(m,inf)=>pts(m,inf).map(([id,r])=>[id,r.g]))),"Gol"],
    ["GOLÜN MİMARI","Asist kralı",ilk(w.a,odulSay(F,(m,inf)=>pts(m,inf).map(([id,r])=>[id,r.a]))),"Asist"],
    ...POS_AW.filter(([k])=>w.pos[k]).map(([k])=>[HL[k][0],HL[k][1],(YR[k]||[]).filter(o=>ypAday(YR,o)).slice(0,3).map(o=>({id:o.id,v:fP(ypVal(YR,o))})),"Puan"]),
    ["YÜKSELEN YILDIZ","En çok gelişen",odulGelL(F).filter(o=>odulOk(o.id)).slice(0,3).map(o=>({id:o.id,v:"+"+o.d})),"Reyting"]];
  return A.filter(x=>x[2].length)}
/* Bu hafta: biten sezonun ödül töreni şeridi (yeni sezonun ilk maçı bitene kadar durur) */
function odSerit(){if(S.fol)return"";const n=sonYr();if(!seasonDone(n))return"";const w=seasonAwards(n);if(!w||!w.champ)return"";const ys=yeniSez();
  return (SZ_ON?`<button class="ymf ymf-on" data-act="szOnTog"><span><b>Önizleme Açık</b><small>${SZ_ON===2?"Yeni Sezon Başlamış":"Sezon Bitmiş"} gibi görünüyor. Yalnızca sende, kayıt yok.</small></span><i>Kapat</i></button>`:"")+(ys?`<div class="ymf ymf-ys"><em aria-hidden="true">🏁</em><span><b>${ys}. SEZON BAŞLIYOR</b><small>Tablo sıfırlandı, herkes eşit. İlk düdük bu maçta.</small></span></div>`:"")+(cupPenBekle(n)?`<div class="ymf ymf-od"><em aria-hidden="true">🏆</em><span><b>${n}. Sezon ödül töreni</b><small>Şampiyon ${esc(nameOf(w.champ.id))} · tören kupa finalinin penaltı sonucu girilince açılır</small></span></div>`:`<button class="ymf ymf-od" data-act="odulOpen" data-id="${n}"><em aria-hidden="true">🏆</em><span><b>${n}. Sezon ödül töreni</b><small>Şampiyon ${esc(nameOf(w.champ.id))}${w.cup&&P(w.cup.w)?` · Kupa ${esc(nameOf(w.cup.w))}`:""} · ödüller sahiplerini buldu</small></span><i aria-hidden="true">›</i></button>`)}// sezon tahmin kralı Bu hafta'da gösterilmez (kullanıcı isteği)
// maç günü: maç bugün ve henüz bitmedi (başlık sayacı ve Kadrolar en üstte)
const macGunu=m=>!!m&&m.state!=="kayit"&&m.state!=="bitti"&&!mEnded(m)&&dayWord(m.date)==="Bugün";
function dayWord(date){const d=parseYmd(date),t=new Date();t.setHours(0,0,0,0);const df=Math.round((d-t)/864e5);return df===0?"Bugün":df===1?"Yarın":""}
function mafEmpty(date,time,nA,nB,label,sub){const d=parseYmd(date);const fld=S.settings.field_name;const t0=new Date();t0.setHours(0,0,0,0);const dd=Math.round((d-t0)/864e5);
  const left=dd<0?"":dd===0?"BUGÜN":dd===1?"YARIN":dd+" GÜN SONRA";const side=(n,k)=>`<div class="maft"><span class="mafcap crw">${crest(n,k,64,k==="A"?nB:nA)}</span><b style="font-size:${mafFs(n)}">${esc(n)}</b></div>`;
  return `<section class="maf"><div class="mafh"><span>${GKISA[d.getDay()]} ${d.getDate()} ${AYLAR[d.getMonth()].toLocaleUpperCase("tr")}${fld?" · "+esc(fld).toLocaleUpperCase("tr"):""}</span><span>${label}</span></div>
    <div class="mafm">${side(nA,"A")}<div class="mafc">${left?`<span>${left}</span>`:""}<b class="num">${esc(String(time||"").slice(0,5))}</b></div>${side(nB,"B")}</div>
    <div class="mafb"><div class="mafme"><span>${sub}</span><em>${label==="YENİ MAÇ"?"Taslak":"Bekleniyor"}</em></div></div></section>`}
function noMatchHero(){const d=nextDay(+S.settings.day);return mafEmpty(d,S.settings.time,TEAM.A,TEAM.B,"SIRADAKİ MAÇ","Yönetici maçı açınca kadrolar burada görünür")}
const NAMEP=[["Kırmızılar","Maviler"],["Beyazlar","Siyahlar"],["Kartallar","Aslanlar"],["Şimşekler","Yıldızlar"],["Kuzey","Güney"],["Turuncular","Yeşiller"],["Fırtına","Yıldırım"],["Atmacalar","Şahinler"],["Doğu","Batı"],["Gece","Gündüz"]];
const sugg=()=>{{const c=CUP(),n=cupNext(c);if(n&&!openMatch())return[cupTakim(cupSide(c,n,"a")),cupTakim(cupSide(c,n,"b"))]}if(!S.f.sugg)S.f.sugg=NAMEP[Math.floor(Math.random()*NAMEP.length)];return S.f.sugg};
/* yeni takım rehberi: maç oynanana kadar Maç sekmesinde, adım adım */
const mafFs=t=>{const n=String(t||"").length;return n<=8?"clamp(1rem,5.6vw,1.35rem)":n<=12?"clamp(.88rem,4.5vw,1.15rem)":"clamp(.8rem,3.9vw,1rem)"};
/* Ben başlığı: avatar ve "Kartım" yanında dar alan; "Ad S." uzunluğuna göre küçülür */
const mzFs=n=>Math.max(24,Math.min(42,46-Math.max(0,String(n||"").length-8)*1.9))+"px";
/* Sezon finali (8 Aralık, Ö4): sezonun son maçı etiketlenir, altında şampiyonluk yarışı tek satır */
const finalMi=om=>!!om&&!isExt(om)&&!SZ_ON&&!yeniSez()&&!seasonDoneR(sonYr())&&seasonCount(sonYr())===sLen()-1;
// T2 (Tahmin): sezonun tahmin kralı satırı buraya gelir; yer: "final" (son maç öncesi) | "sampiyon" (sezon bitince). Boşsa hiçbir şey çizilmez.
function tkSezon(yer,n){if(!isMember()||S.fol||tahminYok()||typeof BET==="undefined")return"";
  if(yer==="sampiyon"){const k=betSezonKrali(n);if(!k||!P(k.p))return"";
    return `<div class="ymf">${KRL_TAC}<span><b>${+n}. Sezonun ${k.co&&k.co.length?"ortak tahmin kralları":"tahmin kralı"}</b><small>${esc([k.p,...(k.co||[])].map(id=>nameOf(id)).join(" ve "))} · +${fJ(k.net)} sikke · unvan</small></span></div>`}
  if(yer==="final"){const T=BET.tbl;if(!T||+T.season!==+n){betLoad("tbl");return""}const L=betRank(T);const r=L[0];if(!r||!P(r.p)||!(r.net>0))return"";
    return `<button class="mzfin" data-act="tkYaris"><em aria-hidden="true">👑</em><span><b>Tahmin Kralı Yarışı</b>${esc(shortName(nameOf(r.p)))} önde · +${fJ(r.net)} sikke${L[1]&&P(L[1].p)?` · 2. ${esc(shortName(nameOf(L[1].p)))}`:""}</span><i aria-hidden="true">›</i></button>`}
  return""}
function finalSatir(om){const n=sonYr(),F=fin().filter(m=>+m.season===n);
  // kupa finali de bu maçtaysa "Çifte final" (Lig ve Sezon, 16 Aralık)
  const kc=cupOf(n),kf=kc&&(cupOfMid(kc,om.id)||{}).id==="f";const bas=kf?"Çifte final":"Sezon Finali";
  if(om.state==="bitti"){const R=ligTable([...F,om]);const c=R[0];if(!c||!P(c.id))return"";const kw=kf&&cupWin(kc,"f");
    const ks=kf?(kw?` · Kupa ${esc(shortName(nameOf(kw)))}`:cupBerabere(kc,"f")?" · kupa penaltı sonucu bekleniyor":""):"";
    return `<button class="mzfin" data-act="tab" data-tab="lig"><em aria-hidden="true">🏆</em><span><b>${bas}</b>Şampiyon ${esc(shortName(nameOf(c.id)))}${ks} · tören ${kf&&!kw?"sonuç girilince":"oylama kapanınca"}</span><i aria-hidden="true">›</i></button>`}
  const R=ligTable(F);const ld=R[0];if(!ld||!P(ld.id))return"";const pl=new Set(plAll(om));
  const n2=R.filter(o=>o.p+(pl.has(o.id)?3:0)>=ld.p).length;
  const t=(n2>1?`${n2} oyuncu şampiyonluk için oynuyor · lider ${esc(shortName(nameOf(ld.id)))} ${ld.p} puan`:`Şampiyon belli: ${esc(shortName(nameOf(ld.id)))} · ${ld.p} puan`)+(kf?" · Kupa finali de bu maçta":"");
  return `<button class="mzfin" data-act="tab" data-tab="lig"><em aria-hidden="true">🏆</em><span><b>${bas}</b>${t}</span><i aria-hidden="true">›</i></button>`}
function hero(om){
  const A=om.team_a||[],B=om.team_b||[];const d=parseYmd(om.date);
  const me=S.me&&(A.includes(S.me)?"A":B.includes(S.me)?"B":"");
  const t0=new Date();t0.setHours(0,0,0,0);const dd=Math.round((d-t0)/864e5);const ended=mEnded(om)||om.state==="bitti",scored=ended&&om.state==="bitti";const left=ended?"MAÇ BİTTİ":dd<0?"":dd===0?"BUGÜN":dd===1?"YARIN":dd+" GÜN KALDI";
  const wk=Math.min(seasonCount(curYr())+1,sLen());
  const fld=(S.settings&&S.settings.field_name)||"";const gun=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"][d.getDay()];
  const ms=matchTs(om)-Date.now();const kal=ended?"Maç Bitti":ms<=0?"Başladı":ms<864e5?`${Math.floor(ms/36e5)} sa ${Math.floor(ms%36e5/6e4)} dk`:ms<3*864e5?`${Math.floor(ms/864e5)} gün ${Math.floor(ms%864e5/36e5)} sa`:`${Math.floor(ms/864e5)} gün`;
  const capF=k=>{const id=k==="A"?om.cap_a:om.cap_b;const x=id&&P(id)&&photoOf(id);return id&&P(id)?`<span class="mzh-cp t${k}">${x?`<img src="${esc(x)}" alt="">`:esc(initials(nameOf(id)))}</span>`:`<i class="mzd"></i>`};
  const row=k=>`<span class="mzh-t t${k}${me&&me!==k?" o":""}">${capF(k)}<b style="font-size:${mzFs(TEAM[k])}">${esc(TEAM[k])}</b>${scored?`<em class="num">${k==="A"?+om.score_a||0:+om.score_b||0}</em>`:""}</span>`;const ts=matchTs(om);
  const wx=ended?null:wxBox(om);
  const fnl=finalMi(om);
  return `<section class="mzh${fnl?" fnl":""}"><div class="mzg">${ended?`<span class="e">Maç Bitti</span>`:""}${cupEt(om)}${ended?"":`<span>${MZI.cal}${wx?GUNK[d.getDay()]:gun}</span><span>${MZI.clk}${esc(String(om.time||"").slice(0,5))}</span>${fld?`<span class="f">${MZI.pin}<i>${esc(fld)}</i></span>`:""}`}${wx?wx.box:""}</div>
    <div class="mzh-vs">${row("A")}${row("B")}</div>${macGunu(om)?`<div class="mcd mzgun"><div class="mcd-r"><small>Bugün Maç Var</small><b class="num" data-mcd="${ts}">${mcdT(ts)}</b></div></div>`:""}${cupSonucSatir(om)}${fnl?finalSatir(om)+tkSezon("final",sonYr()):""}${mDone(om)?"":haftaAkis(om)}
    </section>`;
}
function rsvpLists(m){
  const rs=m.rsvp||{},at=m.rsvp_at||{};const ps=S.players;const ok=p=>!UNAVAIL.includes(stOf(p));
  const gel=ps.filter(p=>rs[p.id]==="g"&&ok(p)).sort((a,b)=>(at[a.id]||0)-(at[b.id]||0));
  return{kadro:gel,sira:[],yedek:ps.filter(p=>rs[p.id]==="y"&&ok(p)),yok:ps.filter(p=>rs[p.id]==="n"||!ok(p)),bos:ps.filter(p=>!rs[p.id]&&ok(p))};
}
S.vst={};
async function vsLoad(id,force){const c=S.vst[id];if(!force&&c&&Date.now()-c.t<60000)return;S.vst[id]={...(c||{}),t:Date.now()};
  try{const r=await rpc("vote_status",{p_match:id});if(r&&r.ok){S.vst[id]={...r,t:Date.now()};render(true)}}catch(_){}}
const myPid=()=>S.mem&&S.mem.status==="onayli"?S.mem.player_id:null;
function voteCard(m){if(!vOpen(m))return"";const M=esc(m.id);const vs=S.vst[m.id];vsLoad(m.id);
  const pl=plAll(m).filter(id=>P(id)&&!P(id).guest);const n=vs&&vs.n||0;const me=myPid();const can=me&&plAll(m).includes(me);
  const mineV=!!(vs&&vs.mine);const vt0=vs&&Array.isArray(vs.voters)?new Set(vs.voters):null;const wait=vt0?pl.filter(id=>!vt0.has(id)).sort((a,b)=>(b===me)-(a===me)):null;
  const STAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.100-6.100L3.200 9.400l6.100-.8L12 3z"/></svg>';
  const wb=wait?(wait.length?`<span class="od2-av">${wait.slice(0,wait.length>3?2:3).map(id=>pFace(id)).join("")}${wait.length>3?`<span class="rkf more">+${wait.length-2}</span>`:""}</span><span class="vh2-x"><b>${wait.length} kişi bekleniyor</b><small>${can&&!mineV?"Sen de onlardansın":"Herkes Verince Notlar Açıklanır"}</small></span>`:`<span class="vh2-x"><b>Herkes Oyunu Verdi</b><small>Eşitlik var, yönetici kapatınca notlar açıklanır</small></span>`):`<span class="vh2-x"><b><span class="num">${n}/${pl.length}</span> kişi oy verdi</b><small>${can&&!mineV?`${Math.max(0,plAll(m).length-1)} oyuncuyu değerlendir, 2 dakika sürer`:"Herkes Verince Notlar Açıklanır"}</small></span>`;
  let h=`<section class="vhero vh2${can&&!mineV?"":" ok"}" id="oylama"><div class="vh2-h"><span class="vh2-i">${STAR}</span><b>${!can?"Oylama sürüyor":mineV?"Oyunu verdin":"Sıra Sende: Oyunu Ver"}</b>${can&&!mineV?`${tahminYok()?"":`<span class="vh2-p">+200 sikke</span>`}`:""}</div><div class="vh2-r"><div class="vh2-w">${wb}</div>${can&&!mineV?`<button class="btn vbtn" data-act="voteOpen" data-id="${M}" data-v="${esc(me)}">Oy Ver</button>`:""}</div></section>`;
  return h}
// Yönet sekmesi: oylamanın yönetici kartı; "Oylamayı kapat" yalnız burada
// Oylama: oyuncular tek tek gelir; sonda maçın adamı ("çok iyi" dediklerinden) ve fiyasko ("kötü" dediklerinden, isteğe bağlı) seçilir.
function voteList(m,me){const oth=k=>plOf(m,k).filter(id=>id!==me);return[...oth("A"),...oth("B")]}
async function voteClose(m){const r=await A("admin_votes",{p_match:m.id});if(!r)return;const rows=r.rows||[];const pl=plAll(m);const C={};pl.forEach(id=>C[id]=[0,0,0,0]);
  rows.forEach(x=>{if(C[x.t]&&x.v>=1&&x.v<=4)C[x.t][x.v-1]++});const voters=new Set(rows.map(x=>x.f)).size;
  const sc=id=>{const c=C[id],t=c[0]+c[1]+c[2]+c[3];return t?(3*c[0]+2*c[1]+c[2])/t:null};const nt=id=>S.mInfo?.[m.id]?.pts?.[id]?.pts||0;
  const L=pl.filter(id=>sc(id)!=null).sort((a,b)=>sc(b)-sc(a)||C[b][0]-C[a][0]||C[a][3]-C[b][3]||nt(b)-nt(a));
  const q=perfQuota(L.length);const perf={};let g=0,used=0;
  L.forEach((id,i)=>{const pv=L[i-1];const tie=pv&&sc(pv)===sc(id)&&C[pv][0]===C[id][0]&&C[pv][3]===C[id][3]&&nt(pv)===nt(id);
    if(!tie)while(g<3&&used>=q[g]){g++;used=0}perf[id]=g+1;used++});
  // Maçın Adamı / Fiyasko eşitliğinde sunucu bu notlara bakar: yeni değerlendirmeyle, ödülsüz maç notu
  const note={};{const st2={};for(const id of pl){const s={...((m.stats||{})[id]||{})};delete s.k;if(voters>=6&&perf[id])s.k=perf[id];st2[id]=s}
    try{const NT=matchNotes({...m,stats:st2},null,m.gol_id||null,null);for(const id in NT)if(isFinite(NT[id].pts))note[id]=NT[id].pts}catch(_){}}
  const ok=await A("admin_vote_close",{p_match:m.id,p_perf:voters>=6?perf:{},p_sum:C,p_note:note},trkWait(m)?"Oylama kapandı · notlar saha verisi girilince açıklanır":"Oylama kapandı, notlar kesinleşti");
  if(ok){S.f.vClose=null;delete S.vst[m.id];compute();if(m.state==="bitti")await notesSync(m.id);render(true)}}
// Bu hafta: haftanın dört adımı ve tahmin kartı
/* Hava durumu: maç saatine göre, Open-Meteo (anahtarsız, ücretsiz). Saatte bir yenilenir, telefonda saklanır. */
const WX_LL=[41.0082,28.9784];const WX={d:null,at:0,b:0};
function wxLoad(){if(WX.b||Date.now()-WX.at<36e5&&WX.d||Date.now()<(WX.r||0))return;if(!WX.d)try{const c=JSON.parse(LS.get("y_wx")||"null");if(c&&c.d){WX.d=c.d;WX.at=c.at;if(Date.now()-c.at<36e5)return}}catch(_){}
  WX.b=1;fetch(`https://api.open-meteo.com/v1/forecast?latitude=${WX_LL[0]}&longitude=${WX_LL[1]}&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m&timezone=Europe%2FIstanbul&forecast_days=16`).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.hourly){WX.d=j.hourly;WX.at=Date.now();try{LS.set("y_wx",JSON.stringify({d:WX.d,at:WX.at}))}catch(_){}if(S.tab==="mac")render(true)}}).catch(()=>{}).finally(()=>{WX.b=0;if(!WX.d||Date.now()-WX.at>=36e5)WX.r=Date.now()+6e5})}
function wxAt(ts){const H=WX.d;if(!H||!H.time)return null;const d=new Date(ts);const k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")+"T"+String(d.getHours()).padStart(2,"0")+":00";const i=H.time.indexOf(k);if(i<0)return null;
  const g=j=>j>=0&&j<H.time.length?{h:+H.time[j].slice(11,13),t:Math.round(H.temperature_2m[j]),f:Math.round(H.apparent_temperature[j]),p:H.precipitation_probability[j]??0,c:H.weather_code[j],w:Math.round(H.wind_speed_10m[j])}:null;return{m:g(i),L:[g(i-1),g(i),g(i+1)].filter(Boolean)}}
function wxIc(c,h,sz){const n=h>=19||h<6;const cl='<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 11 3.5 3.5 0 0 0 7 18z" fill="#C9D3FF"/>';
  const b=c===0||c===1?(n?'<path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z" fill="#FFD400"/>':'<circle cx="12" cy="12" r="4.6" fill="#FFD400"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" stroke="#FFD400" stroke-width="1.8" stroke-linecap="round"/>'):
    c<=3?(n?'<path d="M17 9.5A5 5 0 1 1 10.5 3a4 4 0 0 0 6.5 6.5z" fill="#FFD400"/>':'<circle cx="15.5" cy="8" r="3.6" fill="#FFD400"/>')+cl:
    c<=48?cl+'<path d="M5 21h14M7 23h10" stroke="#C9D3FF" stroke-width="1.6" stroke-linecap="round"/>':
    c<=67||(c>=80&&c<=82)?cl+'<path d="M9 20l-1 2.5M13 20l-1 2.5M17 20l-1 2.5" stroke="#6FB8F0" stroke-width="1.8" stroke-linecap="round"/>':
    c<=77||c===85||c===86?cl+'<path d="M9 21h.01M13 22h.01M17 21h.01" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>':
    cl+'<path d="M12.5 17l-2 3.5h3l-2 3.5" stroke="#FFD400" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  return `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true">${b}</svg>`}
const WX_AD=c=>c===0?"Açık":c<=3?"Parçalı Bulutlu":c<=48?"Sisli":c<=57?"Çiseleme":c<=67?"Yağmurlu":c<=77?"Karlı":c<=82?"Sağanak":c<=86?"Kar Sağanağı":"Gök Gürültülü";
function wxOneri(x){if(!x)return"";if(x.c>=95)return"⛈️ Fırtına bekleniyor: maç saatinde gökyüzünü kontrol et";if((x.c>=71&&x.c<=77)||x.c===85||x.c===86)return"❄️ Kar bekleniyor: kalın giyin, zemin kaygan olabilir";
  if(x.p>=60)return"☔ Yağmur bekleniyor: yedek çorap al";if(x.w>=30)return"💨 Rüzgârlı: uzun toplar sapabilir";if(x.f<=3)return"🥶 Soğuk: ısınmaya erken başla, eldivenini al";if(x.p>=30)return"🌦️ Yağmur ihtimali var: yedek tişört iyi olur";if(x.t>=30)return"🥵 Sıcak: bol su getir";return""}
function wxBox(om){return null;// hava durumu kaldırıldı (kullanıcı isteği, 16 Aralık)
  const ts=matchTs(om);if(!ts||ts<Date.now()-2*36e5||ts>Date.now()+15*864e5)return null;wxLoad();const W=wxAt(ts);if(!W||!W.m)return null;const m=W.m;
  const box=`<span class="mzw" title="Maç saatinde: ${WX_AD(m.c)} · hissedilen ${m.f}° · rüzgâr ${m.w} km/s · yağış %${m.p} · Open-Meteo" aria-label="Maç saatinde hava: ${WX_AD(m.c)}, ${m.t} derece">${wxIc(m.c,m.h,18)}${m.t}°</span>`;
  const o=wxOneri(m);return{box,o:o?`<p class="mzw-o">${o}</p>`:""}}
function haftaAkis(m){const kadro=m.state!=="kayit";const ended=kadro&&mEnded(m);const acik=kadro&&!ended&&Date.now()<matchTs(m);const cur=!kadro?0:vOpen(m)?3:acik?1:2;
  return `<ol class="hak" aria-label="Haftanın akışı">${["Kadro","Tahmin","Maç","Oylama"].map((l,i)=>`<li class="${i<cur?"ok":i===cur?"on":""}"${i===cur?' aria-current="step"':""}><i></i>${l}</li>`).join("")}</ol>`}
const MZI={cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',clk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>'};
function mcdT(ts){const ms=ts-Date.now();if(ms<=0)return"Maç Oynanıyor";const x=Math.floor(ms/1e3);if(ms>864e5)return Math.floor(x/86400)+" gün "+Math.floor(x%86400/3600)+" sa";return pad(Math.floor(x/3600))+":"+pad(Math.floor(x%3600/60))+":"+pad(x%60)}
function mcdP(ts){const ms=ts-Date.now();return Math.max(3,Math.min(100,Math.round((1-ms/(7*864e5))*1000)/10))}
function tickMcd(){document.querySelectorAll("[data-mcd]").forEach(el=>{const ts=+el.dataset.mcd,t=mcdT(ts);if(el.textContent!==t)el.textContent=t;const i=el.closest(".mcd").querySelector(".mcd-b i");if(i)i.style.width=mcdP(ts)+"%"})}
setInterval(tickMcd,1000);
function thkCd(ts){const ms=ts-Date.now();if(ms<=0)return"Kapandı";const x=Math.floor(ms/1e3);if(ms>864e5)return Math.floor(x/86400)+" gün "+Math.floor(x%86400/3600)+" sa";return pad(Math.floor(x/3600))+":"+pad(Math.floor(x%3600/60))+":"+pad(x%60)}
function tickThk(){document.querySelectorAll("[data-thk]").forEach(el=>{const t=thkCd(+el.dataset.thk);if(el.textContent!==t)el.textContent=t;if(t==="Kapandı"&&!tickThk.d){tickThk.d=1;setTimeout(()=>{tickThk.d=0;render(true)},1200)}})}
setInterval(tickThk,1000);
function tahminKart(m){if(!isMember()||S.fol||!myPid()||tahminYok())return"";const me=myPid();const bd=BET.board[m.id];betLoad("board",m.id);const L=BET.lists[me];if(!L)betLoad("list",me);
  const mine=L?L.rows.filter(c=>c.m===m.id):[];const ac=mine.filter(c=>c.z==="acik");const sum=bd&&bd.sum;const un=betUnread();const cts=bd&&bd.closes?Date.parse(bd.closes):0;const open=!!(bd&&bd.open&&cts>Date.now());
  const CLK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  let pill,B,cta,go;const bal=sum?fJ(sum.bal):"–";
  if(open){pill=`${CLK}Kapanışa <i class="num" data-thk="${cts}" role="timer" aria-label="Tahminlerin kapanmasına kalan süre">${thkCd(cts)}</i>`;B=[["Kalan Sikke",bal],["Yapılan Tahmin",L?mine.length:"–"]];cta="Tahmin yap";go="oyna"}
  else if(mine.length){const dn=mine.filter(c=>c.z==="kazandi"||c.z==="kaybetti");const net=dn.reduce((a,c)=>a+((c.py||0)-c.st),0);
    if(ac.length){pill="Tahminler Kapandı";B=[["Açıktaki Tahmin",ac.length],["Yatırılan Sikke",fJ(ac.reduce((a,c)=>a+c.st,0))]]}
    else{pill="Sonuçlandı";B=[["Bu Maçtan",(net>0?"+":net<0?"−":"")+fJ(Math.abs(net))],["Tutan tahmin",mine.filter(c=>c.z==="kazandi").length+"/"+mine.length]]}
    cta="Tahminlerim";go="kupon"}
  else{pill=bd?"Tahminler Kapandı":"Yükleniyor…";B=[["Kalan Sikke",bal],["Yapılan Tahmin",bd?0:"–"]];cta="Sıralama";go="sira"}
  return `<div class="thk th2" id="thk"><div class="thk-b"><span class="thk-i">${dIcon("bilet","green",24)}</span><span class="thk-x"><b>Tahmin${un?`<em class="num" aria-label="${un} yeni bildirim">${un>9?"9+":un}</em>`:""}</b></span><span class="th2-p">${pill}</span></div><div class="th2-r"><div class="th2-g">${B.map(([l,v])=>`<div><small>${l}</small><b class="num">${v}</b></div>`).join("")}</div><button class="thk-c" data-act="thkGo" data-v="${go}">${cta}</button></div></div>`}
// yönetici işleri ayrı sayfada: Bu hafta ekranı üyeyle aynı kısalıkta kalır
// içerik yukarıda kısalınca basılan öğe yerinde kalsın: en yakın kaydırılan kap kadar düzelt
function kayDuz(n,dy){if(Math.abs(dy)<=1)return;let e=n.parentElement;while(e&&e!==document.body){const o=getComputedStyle(e).overflowY;if((o==="auto"||o==="scroll")&&e.scrollHeight>e.clientHeight+1){const t=e.scrollTop;e.scrollTop=t+dy;if(Math.abs(e.scrollTop-t)>.5)return}e=e.parentElement}
  // sayfa kısalıp kaydırma payı kalmadıysa geçici boşluk bırak (sayfa başına dönünce kalkar)
  const need=Math.max(0,scrollY+dy)+innerHeight;if(document.documentElement.scrollHeight<need)document.body.style.minHeight=need+"px";window.scrollBy(0,dy)}
addEventListener("scroll",()=>{if(scrollY<2&&document.body.style.minHeight)document.body.style.minHeight=""},{passive:true});
// sayfadan çıkınca açık listeler kapanır
function listKapat(){Object.keys(S.f).forEach(x=>{if(/^(kg_|pr_|bxs_|bx_)/.test(x))S.f[x]=false})}
function matchBody(m){
  let h="";
  if(m.state==="kayit"){
    {const lf=lastFinM();if(lf)h+=inM(lf,()=>odaCard(lf))}// kadro açıklanana kadar geçen maçın sohbeti açık kalır
    h+=bh("oyun",duelWait());h+=kadroCard(m);
  }else{
    const ended=mEnded(m);const mg=macGunu(m);// maç günü: kadro en üstte
    const av=k=>{const L=plOf(m,k);return L.slice(0,3).map(id=>pFace(id)).join("")+(L.length>3?`<em>+${L.length-3}</em>`:"")};
    let kadroH=`<details class="card kdd kq" id="kadrolar"><summary><span class="kq-h"><span class="kq-i">${dIcon("yelek","pink",22)}</span><span class="kq-t"><i>Kadrolar</i><small>${plOf(m,"A").length} · ${plOf(m,"B").length} oyuncu</small></span><span class="kq-p"><span class="c">Dizilişi Gör</span><span class="o">Kapat</span>${CHVD}</span></span><span class="kq-2">${["A","B"].map(k=>`<span class="kq-tm">${crest(nmOf(m,k),k,22)}<span class="kq-av">${av(k)}</span></span>`).join("")}</span></summary>${teamsView(m,true)}${ended?"":`<div class="kq-pv">${preview(m)}</div>`}</details>`;
    {const mp=myPid();if(mp&&!S.fol&&!ended&&P(mp)&&!plAll(m).includes(mp))kadroH+=`<p class="mzhint kdyok">Bu hafta kadroda değilsin · maçı buradan izleyebilirsin</p>`}
    if(mg)h+=kadroH;
    h+=odaCard(m);if(vOpen(m)){const v=voteCard(m);if(BH)BH.top=(BH.top||"")+v;else h+=v}else if(ended&&vPend(m)&&!S.admin)h+=`<section class="nxs"><span class="nxs-x"><small>Oylama</small><b>Skor Bekleniyor</b><span>Yönetici maç skorunu girince oylama açılır</span></span></section>`;else if(!vPend(m)&&trkWait(m)&&!S.admin)h+=`<section class="nxs"><span class="nxs-x"><small>Maç Notları</small><b>Saha Verisi Bekleniyor</b><span>Akıllı Saha verileri girilince notlar ve kartlar açıklanır</span></span></section>`;
    h+=bh("oyun",tahminKart(m));h+=bh("oyun",duelCard(m));
    if(!mg)h+=kadroH;
  }
  return h;
}
/* Kadro: yönetici işaretler, oyuncular sadece görür */
function kadroCard(m,full){const rs=m.rsvp||{};const ps=S.players.filter(p=>!p.guest);const ok=p=>!UNAVAIL.includes(stOf(p));
  const gel=ps.filter(p=>rs[p.id]==="g"&&ok(p));const n=gel.length;const pct=Math.min(100,Math.round(n/CAP*100));const need=CAP-n;
  const head=`<div class="kdh"><b class="kdn num">${n}</b><div class="kdi"><span class="muted small">${need>0?`${CAP} kişilik maç için ${need} kişi daha`:need<0?`${Math.ceil(n/2)}'e ${Math.floor(n/2)} · herkes oynar`:"Kadro Tamam"}</span><span class="kdb"><i style="width:${pct}%"></i></span></div></div>`;
  if(!S.admin||!full){const me=S.me&&rs[S.me]==="g";
    return `<section class="card kad" id="kadrolar"><div class="ch"><h2>Kadro Kuruluyor</h2></div>${head}
      ${n?`<div class="kdf">${gel.slice(0,12).map(p=>avatar(p)).join("")}${n>12?`<span class="av more">+${n-12}</span>`:""}</div>`:""}
      ${S.me?`<div class="kdme${me?" on":""}">${me?"✓ Kadrodasın":"Henüz Kadroda Değilsin"}</div>`:""}</section>`}
  const order=[...ps].sort((a,b)=>(ok(b)-ok(a))||((rs[b.id]==="g")-(rs[a.id]==="g"))||a.name.localeCompare(b.name,"tr"));
  const M=esc(m.id);const prev=lastFinM();
  const quick=`<div class="kdq">${prev?`<button class="btn sm" data-act="rosterSet" data-id="${M}" data-v="prev">Geçen Maçtakiler</button>`:""}<button class="btn sm" data-act="rosterSet" data-id="${M}" data-v="ready">Hazır Olanlar</button>${n?`<button class="btn sm ghost" data-act="rosterSet" data-id="${M}" data-v="none">Temizle</button>`:""}<button class="btn sm ghost" data-act="copyTxt" data-id="${M}" data-v="rsvp">${n?"Listeyi kopyala":"Kopyala"}</button></div>`;
  return `<section class="card kad" id="kadrolar"><div class="ch"><div><div class="eyebrow">Yönetici</div><h2>Kadro</h2></div></div>${head}${quick}
    <div class="kdl">${order.map(p=>{const on=rs[p.id]==="g";const av=ok(p);const st=STATUS[stOf(p)];
      return `<button class="kdr${on?" on":""}${av?"":" out"}" data-act="kTog" data-m="${esc(m.id)}" data-p="${esc(p.id)}" aria-pressed="${on}" ${av?"":"disabled"}>${avatar(p)}<span class="kdnm"><b>${esc(p.name)}</b><small>${esc(posOf(p))} · ${ovrOf(p.id)}${p.yedek?" · yedek kadro":""}</small></span>${av?"<span></span>":`<span class="chip bad">${esc(st?st.label:"")}</span>`}<i class="kdc">${on?"✓":""}</i></button>`}).join("")}</div></section>`}
// Kopyalanabilir kadro metni
function teamsText(m){const s=S.settings;const L=k=>(k==="A"?m.team_a:m.team_b)||[];
  return `⚽ ${s.group_name} · ${fmtDate(m.date)} ${String(m.time||"").slice(0,5)}${s.field_name?"\n📍 "+s.field_name:""}\n\n`+["A","B"].map(k=>`${nmOf(m,k)}${(k==="A"?m.form_a:m.form_b)?" ("+(k==="A"?m.form_a:m.form_b)+")":""}\n${L(k).map((id,i)=>`${i+1}. ${nameOf(id)}${(k==="A"?m.cap_a:m.cap_b)===id?" (K)":""}`).join("\n")}`).join("\n\n")+`\n\nOyuncular ve kadro: ${location.origin+location.pathname}`}
function waText(m,L){
  const s=S.settings;let t=`⚽ ${s.group_name} · ${fmtDate(m.date)} ${m.time||""}${s.field_name?"\n📍 "+s.field_name:""}\nKadro (${L.kadro.length}):\n`;
  t+=L.kadro.map((p,i)=>`${i+1}. ${p.name}`).join("\n")||"-";
  const out=L.yok.map(p=>{const st=stOf(p);return p.name+(st!=="hazir"?" ("+STATUS[st].label.toLocaleLowerCase("tr-TR")+")":"")});
  if(out.length)t+=`\nGelemeyen: ${out.join(", ")}`;
  if(L.kadro.length<CAP)t+=`\n${CAP-L.kadro.length} kişi eksik!`;
  t+=`\n\nKadroyu ve kartları buradan takip et: ${location.origin+location.pathname}`;return t;
}

/* ================= Takım kurma ================= */
function gkCounts(){const c={};for(const m of S.matches){const a=(m.lineup_a||[])[0],b=(m.lineup_b||[])[0];if(a)c[a]=(c[a]||0)+1;if(b)c[b]=(c[b]||0)+1}return c}
function pickGk(ids){const kl=ids.filter(id=>posOf(P(id))==="KL");if(kl.length)return kl.sort((a,b)=>genOf(b)-genOf(a))[0];const c=gkCounts();
  return [...ids].sort((a,b)=>(c[a]||0)-(c[b]||0)||ovrOf(a)-ovrOf(b))[0]||null}
/* ---- dengeli kadro (22 Aralık, Mihraç: eşleşme mevkiyle, "reyting + maç performansı") ----
   Kesin: kaptanlar ayrı · kaleciler ayrı · sayılar eşit (tekse fark 1). Her takım kendi oyuncularına en uygun dizilişle oynar; iki takımın dizilişi farklı olabilir.
   Oyuncunun gücü = kart reytingi + performans: maç notları (son maçlar ağır), mevkisine göre gol + asist katkısı, saha verisi (koşu, hız, pas, top kazanma) ve öğrenilen pay.
   Bu dört saha ölçüsü ayrıca iki takıma eşit dağıtılır.
   Öğrenme: her biten maçta güçlerin beklettiği fark gerçek farkla karşılaştırılır, sapma oyuncuların payına yazılır (sunucuya kayıt yok, maçlardan hesaplanır). */
const DNG_ON={KL:[.1,.1],DF:[.4,.6],OS:[.8,.8],FV:[1.8,1.2]};// maçı az olanın beklenen gol, asist sayısı
/* saha verisi (Mihraç, 22 Aralık: "kimin çok koştuğunu kimin hızlı olduğu kimin isabetli pas attığını"): [ad, karnedeki birim, oyuncu etiketi, iyi fark, uzak fark]; mevkiye göre ağırlık */
const DNG_SV={km:["Koşu"," · km","Çok Koşan",.2,.4],hiz:["Sprint","","Hızlı",1,2],ps:["Pas Puanı","","İyi Pasör",2,4],top:["Top Kazanma","","Top Kapan",2,4]};
const DNG_SW={DF:{km:.15,hiz:.2,ps:.25,top:.4},OS:{km:.3,hiz:.15,ps:.35,top:.2},FV:{km:.2,hiz:.35,ps:.2,top:.25}};
const DNG={not:2.2,katki:.6,saha:.6,esS:5,ogren:.15,ogrenMax:2,max:6};
/* Oyuncunun saha verisi: her maçta o maçın saha oyuncularıyla kıyaslanır, son maçlar ağır basar, verisi az olan ortaya yakın kalır; kalede oynanan maç sayılmaz.
   sz: kıyas (0 = ortalama), sv: gerçek ortalama, sp: mevkidaşlarına göre güç payı, se: öne çıktığı yön */
function dengeSaha(F,V,hep){const K=Object.keys(DNG_SV);const T={};
  F.forEach((m,i)=>{if(!trkHas(m))return;const w=.9**(F.length-1-i);const L=plAll(m).filter(id=>V[id]&&!trkKale(m,id)).map(id=>[id,trkOf(m,id)]).filter(x=>x[1]);if(L.length<TRK_MIN)return;
    const sy=(t,k)=>t[k]==null||!isFinite(+t[k])?null:+t[k];const D={km:t=>sy(t,"km"),hiz:t=>sy(t,"hiz"),spr:t=>sy(t,"spr"),ps:psOf,top:t=>sy(t,"tk")==null&&sy(t,"pa")==null?null:(+t.tk||0)+(+t.pa||0)};
    const Z={};for(const k in D){const v=L.map(x=>D[k](x[1])),d=v.filter(x=>x!=null);if(d.length<TRK_MIN){Z[k]=v.map(()=>null);continue}const o=d.reduce((a,b)=>a+b,0)/d.length,s=Math.max(Math.sqrt(d.reduce((a,b)=>a+(b-o)**2,0)/d.length),o*.03,.01);Z[k]=v.map(x=>x==null?null:clamp((x-o)/s,-2,2))}
    const kar=(a,b,p)=>a==null?b:b==null?a:p*a+(1-p)*b;
    L.forEach(([id,t],j)=>{const o=T[id]=T[id]||{};const z={km:Z.km[j],hiz:kar(Z.hiz[j],Z.spr[j],.4),ps:Z.ps[j],top:Z.top[j]};
      for(const k of K){const g=D[k==="hiz"?"spr":k](t);if(z[k]==null)continue;const q=o[k]=o[k]||{w:0,z:0,gw:0,g:0};q.w+=w;q.z+=w*z[k];if(g!=null){q.gw+=w;q.g+=w*g}}})});
  for(const id of hep){const v=V[id];v.sz=null;v.sv=null;v.sp=0;v.se="";if(v.g==="KL"||!T[id])continue;v.sz={};v.sv={};for(const k of K){const q=T[id][k];if(!q)continue;v.sz[k]=q.z/(q.w+1);if(q.gw)v.sv[k]=q.g/q.gw}
    const mx=Math.max(...K.map(k=>v.sz[k]??-9));if(mx>=.3)v.se=K.find(k=>v.sz[k]>=mx-.15)||""}
  for(const g of["DF","OS","FV"]){const L=hep.filter(id=>V[id].g===g&&V[id].sz);if(L.length<2)continue;for(const k of K){const X=L.filter(id=>V[id].sz[k]!=null);const o=X.reduce((s,id)=>s+V[id].sz[k],0)/(X.length||1);for(const id of X)V[id].sp+=DNG_SW[g][k]*(V[id].sz[k]-o)}}}
/* takımın saha ortalaması (verisi olan saha oyuncuları); f: "sz" kıyas, "sv" gerçek değer */
const dengeSahaT=(T,V,k,f)=>{const L=T.filter(p=>V[p]&&V[p][f]&&V[p][f][k]!=null);return L.length?L.reduce((s,p)=>s+V[p][f][k],0)/L.length:null};
function dengeVeri(ids,mid){const F=fin().filter(m=>m.id!==mid).slice(-16);const V={},tog={},cum={},gm={};
  const hep=[...new Set([...ids,...F.flatMap(plAll)])].filter(P);let nT=0,nN=0;
  for(const id of hep){const g=cardGrp(P(id)),o=DNG_ON[g]||DNG_ON.OS;V[id]={g,o,kart:genOf(id),n:0,gol:0,as:0,nn:0,nt:0,og:0}}
  dengeSaha(F,V,hep);
  F.forEach((m,i)=>{const T={A:plOf(m,"A"),B:plOf(m,"B")},yk=.75**(F.length-1-i),yn=.9**(F.length-1-i);// ikililerde ve notta son haftalar ağır basar
    for(const k of["A","B"]){const my=T[k].filter(x=>V[x]);
      for(const p of my){const v=V[p],s=(m.stats||{})[p]||{},n=((m.notes||{})[p]||{}).n;v.n++;v.gol+=+s.g||0;v.as+=+s.a||0;if(n!=null){v.nn+=yn;v.nt+=yn*n;nT+=yn*n;nN+=yn}
        for(const q of my)if(p<q)tog[p+"|"+q]=(tog[p+"|"+q]||0)+yk}}});
  const no=nN?nT/nN:7;
  for(const id of hep){const v=V[id],z=v.n+2,bk=v.o[0]+.7*v.o[1];v.gol=(v.gol+2*v.o[0])/z;v.kat=v.gol+.7*(v.as+2*v.o[1])/z;
    v.pf=DNG.not*((v.nt+2*no)/(v.nn+2)-no)+DNG.katki*(v.kat-bk)+DNG.saha*v.sp}
  const av=(L,f)=>L.length?L.reduce((s,x)=>s+f(x),0)/L.length:0;
  for(const m of F){const a=plOf(m,"A").filter(x=>V[x]),b=plOf(m,"B").filter(x=>V[x]);if(!a.length||!b.length||m.score_a==null)continue;
    const gu=x=>V[x].kart+V[x].pf+V[x].og,s=clamp((m.score_a-m.score_b)-(av(a,gu)-av(b,gu)),-4,4)*DNG.ogren;
    for(const x of a)V[x].og=clamp(V[x].og+s,-DNG.ogrenMax,DNG.ogrenMax);for(const x of b)V[x].og=clamp(V[x].og-s,-DNG.ogrenMax,DNG.ogrenMax)}
  for(const id of hep){const v=V[id];v.pf=clamp(v.pf+v.og,-DNG.max,DNG.max);v.guc=v.kart+v.pf}
  for(const m of F){if(+m.season!==curYr())continue;const a=plOf(m,"A"),b=plOf(m,"B"),d=av(a,genOf)-av(b,genOf);for(const p of a){cum[p]=(cum[p]||0)+d;gm[p]=(gm[p]||0)+1}for(const p of b){cum[p]=(cum[p]||0)-d;gm[p]=(gm[p]||0)+1}}
  return{V,tog,cum,gm,yer:new Map(),fm:new Map(),s6:{},yk:{}}}
/* Herkes takımının dizilişinde yerine en az mevki kaybıyla oturtulur (kaleci hariç 6 yer) */
const DNG_ROW={SLK:0,SNT:0,"SĞK":0,MOO:1,SLO:2,MO:2,"SĞO":2,DOS:3,SLB:4,STP:4,"SĞB":4};
const DNG_YAN=k=>/^(SL|SĞ)/.test(k)?k.slice(0,2):"",DNG_DER=k=>({K:0,O:1,B:2})[k[2]];
/* yer kaybı: kendi yeri 0; aynı kanatta bir hat ileri geri az, forvetin savunmaya inmesi çok; yedek mevki yarım puan geriden gelir */
function dengeYer(id,c){const p=P(id);const f=x=>x===c?0:DNG_YAN(x)&&DNG_YAN(x)===DNG_YAN(c)?.3+.5*Math.abs(DNG_DER(x)-DNG_DER(c)):(YP_GRP[x]===YP_GRP[c]?.4:.8)+.7*Math.abs((DNG_ROW[x]??2)-(DNG_ROW[c]??2));
  const a=altOf(p);return Math.min(f(eposOf(p)),a?.5+f(a):9)+(YP_GRP[eposOf(p)]==="FV"&&YP_GRP[c]==="DF"?1.5:0)}
function dengeOturt(T,fk,D){const key=fk+T.slice().sort().join();const h=D.yer.get(key);if(h)return h;const V=D.V;
  const S6=FORMS[fk].slots.slice(1).map(s=>slotPos(s[0],s[1],s[2])),Z=S6.length;
  const kl=pickGk(T),L=T.filter(x=>x!==kl),n=L.length;
  // golcü kaleden uzaklaşırsa kayıp daha büyük; yer yetmezse güçlü olan sahada
  const Y=L.map(id=>S6.map(c=>dengeYer(id,c)*(1+V[id].gol/2))),art=L.map(id=>n>Z?.3*(V[id].guc-60):0);
  let dp=new Map([[0,[0,null]]]);
  for(let i=0;i<Z;i++){const y=new Map();for(const[mask,st]of dp){const koy=(k,c,j)=>{const o=y.get(k);if(!o||c<o[0])y.set(k,[c,{j,p:st}])};
      if(n<Z)koy(mask,st[0]+50,-1);for(let j=0;j<n;j++)if(!(mask>>j&1))koy(mask|1<<j,st[0]+Y[j][i]-art[j],j)}dp=y}
  let st=null;for(const v of dp.values())if(!st||v[0]<st[0])st=v;
  const dz=Array(Z).fill(null),hat={DF:[],OS:[],FV:[]};if(kl)hat.KL=[V[kl].guc];let kayip=0;for(let i=Z-1;i>=0;i--){const{j,p}=st[1];if(j>=0){dz[i]=L[j];kayip+=Y[j][i];hat[YP_GRP[S6[i]]].push(V[L[j]].guc-Y[j][i])}st=p}
  const o={hat,kayip,L:[kl,...dz]};D.yer.set(key,o);return o}
/* Takımın dizilişi (22 Aralık, Mihraç: "İki takım elindeki oyunculara uygun dizilişle oynamalı"): oyuncuların kendi mevkisinden en az uzaklaştığı diziliş.
   Birbirine yakınsa bilinen iki düzen (2-3-1, 3-2-1) öne geçer; forvetsiz diziliş ancak gerçekten uyuyorsa seçilir. */
const DNG_FP=fk=>FORMS[fk].nf?.6:fk==="2-3-1"||fk==="3-2-1"?0:.25;
const DNG_YER=Object.fromEntries(Object.keys(FORMS).map(fk=>[fk,FORMS[fk].slots.slice(1).map(s=>[s[0],s[1],s[2]])]));
function dengeForm(T,D){const key=T.slice().sort().join();let en=D.fm.get(key);if(en)return en;const kl=pickGk(T),L=T.filter(x=>x!==kl);let ec=Infinity;
  for(const fk in FORMS){const S6=D.s6[fk]||(D.s6[fk]=DNG_YER[fk].map(s=>slotPos(s[0],s[1],s[2])));let c;
    if(L.length!==6)c=dengeOturt(T,fk,D).kayip;
    else{const Y=L.map(id=>{const y=D.yk[id]||(D.yk[id]={});return S6.map(k=>y[k]??(y[k]=dengeYer(id,k)*(1+D.V[id].gol/2)))});const dp=new Array(64).fill(Infinity);dp[0]=0;
      for(let m=0;m<63;m++){const o=dp[m];if(o===Infinity)continue;let i=0;for(let b=m;b;b&=b-1)i++;for(let k=0;k<6;k++)if(!(m>>k&1)){const y=o+Y[k][i];if(y<dp[m|1<<k])dp[m|1<<k]=y}}c=dp[63]}
    c+=DNG_FP(fk);if(c<ec-1e-9){ec=c;en=fk}}
  D.fm.set(key,en);return en}
/* Birebir eşitleme, mevki mevki: kaleci kaleciyle, savunmacı savunmacıyla, orta saha orta sahayla, forvet forvetle;
   aynı hatta en iyi en iyinin, en zayıf en zayıfın karşısında. Dizilişler farklıysa hattında karşılığı kalmayanlar kendi aralarında eşlenir. Sonra hat ortalaması, toplam güç, gol ve katkı. */
function dengeCeza(A,B,D,fa,fb){const{V}=D,h=(A.length+B.length)/2;const ort=(T,k)=>T.reduce((s,p)=>s+V[p][k],0)/T.length;const fark=k=>(ort(A,k)-ort(B,k))*h;let c=0;
  const x=dengeOturt(A,fa,D),y=dengeOturt(B,fb,D),es=(p,r)=>{const f=Math.abs(p-r);c+=.4*f+.1*f*f},ax=[],ay=[];c+=1.1*(x.kayip+y.kayip)+.5*Math.abs(x.kayip-y.kayip);
  for(const g of["KL","DF","OS","FV"]){const p=(x.hat[g]||[]).slice().sort((q,w)=>w-q),r=(y.hat[g]||[]).slice().sort((q,w)=>w-q),k=Math.min(p.length,r.length);ax.push(...p.slice(k));ay.push(...r.slice(k));if(!k)continue;
    for(let i=0;i<k;i++)es(p[i],r[i]);const o=L=>L.reduce((s,z)=>s+z,0)/L.length;c+=.8*Math.abs(o(p)-o(r))}
  ax.sort((q,w)=>w-q);ay.sort((q,w)=>w-q);for(let i=0;i<Math.min(ax.length,ay.length);i++)es(ax[i],ay[i]);
  const say=(T,g)=>T.reduce((s,p)=>s+(V[p].g===g?1:0),0);for(const g of["DF","OS","FV"]){const f=Math.abs(say(A,g)-say(B,g));c+=f>1?4*(f-1):0}
  if(D.alt.length>1&&(D.alt.every(p=>A.includes(p))||D.alt.every(p=>B.includes(p))))c+=8;// en düşük reytingli iki oyuncu ayrı
  c+=.2*fark("guc")**2+.08*fark("kart")**2+.3*fark("kat")**2+.3*fark("gol")**2;
  for(const k in DNG_SV){const p=dengeSahaT(A,V,k,"sz"),r=dengeSahaT(B,V,k,"sz");if(p!=null&&r!=null){const f=Math.abs(p-r);c+=DNG.esS*(f+1.6*f*f)}}// koşu, hız, pas ve top kazanma iki takıma eşit dağılsın
  for(const T of[A,B])for(const p of T)for(const q of T)if(p<q){const t=D.tog[p+"|"+q];if(t)c+=.02*t*t}
  const d=ort(A,"kart")-ort(B,"kart");for(const[T,yn]of[[A,1],[B,-1]])for(const p of T)if(D.gm[p])c+=.1*((D.cum[p]+yn*d)/(D.gm[p]+1))**2;
  return c}
function dengeKur(ids,ca,cb,mid){ids=[...new Set(ids)];const n=ids.length;if(n<2)return[];const D=dengeVeri(ids,mid);const kl=ids.filter(x=>D.V[x].g==="KL");
  D.alt=ids.filter(x=>D.V[x].g!=="KL").sort((x,y)=>D.V[x].kart-D.V[y].kart).slice(0,2);
  const fa=ca?[ca]:[ids[0]],fb=cb?[cb]:[],free=ids.filter(x=>!fa.includes(x)&&!fb.includes(x)),res=[];let say=0;
  for(const na of n%2?[(n+1)/2,(n-1)/2]:[n/2]){const need=na-fa.length;if(need<0||need>free.length)continue;const pick=[];
    const go=st=>{if(say>7000)return;if(pick.length===need){const A=[...fa,...pick],B=ids.filter(x=>!A.includes(x));if(!B.length)return;
        if(kl.length>1&&(kl.every(k=>A.includes(k))||kl.every(k=>B.includes(k))))return;say++;const da=dengeForm(A,D),db=dengeForm(B,D);res.push({c:dengeCeza(A,B,D,da,db),A,B,fa:da,fb:db});return}
      for(let i=st;i<=free.length-(need-pick.length);i++){pick.push(free[i]);go(i+1);pick.pop()}};go(0)}
  return res.sort((x,y)=>x.c-y.c)}
/* üç öneri: en dengeli bölünme ve ondan en az iki oyuncu farklı, dengesi yakın iki bölünme. Dengele'ye her basışta sıradaki gelir */
function dengeOneri(ids,ca,cb,mid){const R=dengeKur(ids,ca,cb,mid),O=[];const ay=(p,q)=>{const n=p.A.filter(x=>q.A.includes(x)).length;return Math.max(n,ca?0:p.A.length-n)};
  for(const r of R){if(r.c>R[0].c+4||O.length===3)break;if(O.every(o=>ay(r,o)<=r.A.length-2))O.push(r)}return O}
const dengeSira=(O,t)=>{if(!t||!t.A)return 0;const i=O.findIndex(o=>[t.A,t.B].some(T=>T.length===o.A.length&&T.every(x=>o.A.includes(x))));return i<0?0:(i+1)%O.length};
/* takımları kurar; t verilirse (Dengele) sahadakinden sonraki öneriye geçer */
function dengeYaz(mid,ids,t){const ck=cupKap(mid),O=dengeOneri(ids,ck&&ck.A,ck&&ck.B,mid);if(!O.length){toast("Kadro kurulamadı");return}
  const i=dengeSira(O,t),r=O[i];startEditor(mid,r.A,r.B,r.fa,r.fb);if(ck){S.teams.ca=ck.A;S.teams.cb=ck.B}render(true);toast(O.length>1?`Dengeli kadro · öneri ${i+1} / ${O.length}`:"Dengeli kadro hazır")}
function autoLineup(ids,fk){return ids.length?dengeOturt(ids,fk,dengeVeri(ids)).L:new Array(TEAM_SIZE).fill(null)}
const genOf=id=>S.stats[id]?.genX??ovrOf(id);const sumAvg=ids=>ids.length?Math.floor(ids.reduce((s,x)=>s+genOf(x),0)/ids.length*10+1e-6)/10:0;// takım gücü tek ondalıkla: 73,9 ile 74,1 arası 73 – 74 gibi görünmesin (22 Aralık)

const slotsOf=fk=>FORMS[fk].slots.map(s=>[...s]);
/* Dizilişe hizala: kaleci yerinde kalır, diğerleri en yakın ve aynı mevkideki yere oturur */
function alignTo(L,PS,fk){const T=slotsOf(fk);const ez=i=>slotPos(T[i][0],T[i][1],T[i][2]);const old=i=>PS[i]?slotPos(PS[i][0],PS[i][1],PS[i][2]):null;
  const ROW={SLK:0,SNT:0,"SĞK":0,MOO:1,SLO:2,MO:2,"SĞO":2,DOS:3,SLB:4,STP:4,"SĞB":4};const G=YP_GRP;
  // önce kart mevkisi, sonra yedek mevkisi, sonra en yakın grup (kullanıcı kararı, 15 Aralık); eşitlikte eski yerinde kalan
  const cost=(id,j,prev)=>{if(!id)return 0;const p=P(id);if(!p)return 0;const e=eposOf(p),a=altOf(p),c=ez(j),d=Math.abs((ROW[e]??2)-(ROW[c]??2));
    const k=e===c?0:G[e]===G[c]?1+.1*d:a===c?2:(a&&G[a]===G[c])?3:5+d;return k+(prev===c?0:.01)};
  let best=[1,2,3,4,5,6],bc=Infinity;const a=[1,2,3,4,5,6];
  const go=k=>{if(k===6){let c=0;for(let j=0;j<6;j++)c+=cost(L[a[j]],j+1,old(a[j]));if(c<bc){bc=c;best=a.slice()}return}
    for(let i=k;i<6;i++){[a[k],a[i]]=[a[i],a[k]];go(k+1);[a[k],a[i]]=[a[i],a[k]]}};
  go(0);return{L:[L[0],...best.map(i=>L[i]??null)],P:T}}
const roleFromY=(i,y)=>i===0?"KL":y<36?"DF":y<66?"OS":"FV";
const samePos=(p,fk)=>JSON.stringify(p)===JSON.stringify(FORMS[fk].slots);
function startEditor(mid,A,B,fa,fb,la,lb,pa,pb){fa=FORMS[fa]?fa:"2-3-1";fb=FORMS[fb]?fb:"2-3-1";
  S.teams={mid,A:[...A],B:[...B],fa,fb,la:la&&la.length?pad7(la,A):autoLineup(A,fa),lb:lb&&lb.length?pad7(lb,B):autoLineup(B,fb),
    pa:canonPS(pa&&pa.length===TEAM_SIZE?pa.map(s=>[...s]):slotsOf(fa)),pb:canonPS(pb&&pb.length===TEAM_SIZE?pb.map(s=>[...s]):slotsOf(fb)),sel:null};
  const mm=S.matches.find(x=>x.id===mid);S.teams.ca=mm&&A.includes(mm.cap_a)?mm.cap_a:null;S.teams.cb=mm&&B.includes(mm.cap_b)?mm.cap_b:null;
  const ck=cupKap(mid);if(ck){S.teams.ca=A.includes(ck.A)?ck.A:null;S.teams.cb=B.includes(ck.B)?ck.B:null}}
const cupKilit=(t,pid)=>{const k=t&&cupKap(t.mid);return !!(k&&pid&&(pid===k.A||pid===k.B))};
const capsOf=t=>({A:t.A.includes(t.ca)?t.ca:null,B:t.B.includes(t.cb)?t.cb:null});
function pad7(l,ids){const o=l.slice(0,TEAM_SIZE).map(x=>ids.includes(x)?x:null);while(o.length<TEAM_SIZE)o.push(null);return o}
function fieldSvg(){return `<svg class="lines" viewBox="0 0 68 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".5">
  <rect x="3" y="3" width="62" height="94"/><line x1="3" y1="50" x2="65" y2="50"/><circle cx="34" cy="50" r="7"/><circle cx="34" cy="50" r=".7" fill="rgba(255,255,255,.6)"/>
  <rect x="17" y="3" width="34" height="13"/><rect x="26" y="3" width="16" height="5"/><rect x="17" y="84" width="34" height="13"/><rect x="26" y="92" width="16" height="5"/>
  <rect x="29" y="1" width="10" height="2"/><rect x="29" y="97" width="10" height="2"/></g></svg>`}
function unpos2(k,l,t){return k==="A"?{x:l,y:(96-t)/.44}:{x:100-l,y:(t-4)/.44}}
// görünümde yanlar ortaya biraz toplanır: kenardaki oyuncu saha çizgisinin içinde kalır
const xIn=x=>50+(x-50)*.74;
/* düz hatlar: her oyuncu mevkisinin hattına (kaleci, savunma, ön libero, orta saha, on numara/kanat, santrfor) ve sütununa oturur;
   aynı hatta sıkışanlar ortaya göre simetrik açılır. Dönen: [{rank (0 = kaleci), n (hat sayısı), x (0–100)}] */
const LROW={KL:0,SLB:1,STP:1,"SĞB":1,DOS:2,SLO:3,MO:3,"SĞO":3,SLK:4,MOO:4,"SĞK":4,SNT:5};
const LCOL={SLB:10,"SĞB":90,SLO:10,MO:50,"SĞO":90,SLK:10,MOO:50,"SĞK":90,SNT:50,DOS:50,KL:50};
function lineUp(PS){const it=PS.map((p,i)=>{const e=i?slotPos(p[0],p[1],p[2]):"KL";return{i,row:LROW[e]??3,x:e==="STP"?(p[0]<40?30:p[0]>60?70:50):LCOL[e]??50,x0:p[0]}});
  const by={};it.forEach(o=>(by[o.row]=by[o.row]||[]).push(o));const rows=Object.keys(by).map(Number).sort((a,b)=>a-b);
  for(const r of rows){const L=by[r].sort((a,b)=>a.x-b.x||a.x0-b.x0);let tight=false;for(let j=1;j<L.length;j++)if(L[j].x-L[j-1].x<20)tight=true;
    if(tight){const n=L.length,w=Math.min(80,(n-1)*26);L.forEach((o,j)=>o.x=n===1?50:50-w/2+w*j/(n-1))}}
  return it.map(o=>({rank:rows.indexOf(o.row),n:rows.length,x:xIn(o.x)}))}
function layout(mode,pa,pb,la,lb,cards){
  const toks=[];
  // kart görünümünde hatlar mevkinin derinliğine göre: kaleci · savunma · ön libero · orta saha · on numara · forvet; dizilişte olan hatlar sahaya eşit dağılır
  const HAT={KL:0,SLB:1,STP:1,"SĞB":1,DOS:2,MO:3,SLO:3,"SĞO":3,MOO:4,SLK:5,SNT:5,"SĞK":5};
  const rowOf=PS=>{const H=PS.map(([x,y,r],i)=>i===0?0:HAT[slotPos(x,y,r)]??3);const U=[...new Set(H.map(h=>Math.round(h)))].sort((a,b)=>a-b);
    const T=h=>{const n=U.length-1;const r=Math.round(h);const k=U.indexOf(r);const base=n?87-k*(70.5/n):87;return base-(h-r)*(n?70.5/n:0)};return H.map(T)};
  const add=(k,PS,L)=>{const LU=lineUp(PS);PS.forEach(([x0,y,r],i)=>{const u=LU[i],f=u.n>1?u.rank/(u.n-1):0;let l,t;if(mode==="both"){l=k==="A"?u.x:100-u.x;t=k==="A"?93-f*36:7+f*36}else{l=u.x;t=cards?87-f*74:90-f*80}toks.push({k,i,id:L[i],r:i===0?"KL":r,ep:i===0?"KL":slotPos(x0,y,r),l,t})})};
  if(mode!=="B")add("A",pa,la);if(mode!=="A")add("B",pb,lb);
  const wx=cards?(mode==="both"?22.5:25):mode==="both"?22:25,wy=cards?(mode==="both"?12.4:20):mode==="both"?11.5:14;
  const lim=cards?T=>{T.l=clamp(T.l,11,89);if(mode==="both")T.t=T.k==="A"?clamp(T.t,54,93.5):clamp(T.t,6.5,46);else T.t=clamp(T.t,11,89)}:T=>{T.l=clamp(T.l,10,90);if(mode==="both")T.t=T.k==="A"?clamp(T.t,56,92):clamp(T.t,7,44);else T.t=clamp(T.t,7,92)};
  toks.forEach(lim);
  for(let it=0;it<200;it++){let moved=false;
    for(let a=0;a<toks.length;a++)for(let b=a+1;b<toks.length;b++){const A=toks[a],B=toks[b];
      const ox=wx-Math.abs(A.l-B.l),oy=wy-Math.abs(A.t-B.t);if(ox<=0||oy<=0||Math.abs(A.t-B.t)>1)continue;moved=true;
      {const d=(A.l>B.l||(A.l===B.l&&a%2)?1:-1)*(ox/2+.15);A.l+=d;B.l-=d}}// yalnız yana: hatlar düz kalır
    toks.forEach(lim);if(!moved)break}
  return toks;
}
// bölgeli saha: yerin mevkisi yalnız koordinattan (kaleci yeri hariç)
function slotPos(x,y,r){if(r==="KL")return"KL";
  if(y<32)return x<26?"SLB":x>74?"SĞB":"STP";
  if(y<45)return"DOS";
  if(y<64)return x<33?"SLO":x>67?"SĞO":"MO";
  if(y<74)return"MOO";
  return x<33?"SLK":x>67?"SĞK":"SNT"}
/* dizilişteki her yeri bir kutuya oturt; aynı kutuya düşen olursa aynı sıradaki, yoksa en yakın boş kutuya geçer */
function boxesOf(PS){const used=new Set([13]);const out=[13];
  for(let i=1;i<PS.length;i++){const p=PS[i];const e=slotPos(p[0],p[1],p[2]);let c=ZBOX.map((b,k)=>[b,k]).filter(([b,k])=>b[0]===e&&!used.has(k)).sort((a,b)=>Math.abs(a[0][3]-p[0])-Math.abs(b[0][3]-p[0]));
    let k=c.length?c[0][1]:-1;if(k<0){const b0=ZBOX.find(b=>b[0]===e)||ZBOX[5];k=ZBOX.map((b,k)=>[b,k]).filter(([b,k])=>!used.has(k)).sort((a,b)=>(Math.abs(a[0][2]-b0[2])*3+Math.abs(a[0][1]-b0[1]))-(Math.abs(b[0][2]-b0[2])*3+Math.abs(b[0][1]-b0[1])))[0][1]}
    used.add(k);out.push(k)}return out}
const boxPS=K=>K.map((k,i)=>i===0?[50,7,"KL"]:[ZBOX[k][3],ZBOX[k][4],ZROLE[ZBOX[k][0]]]);
const canonPS=PS=>boxPS(boxesOf(PS));
function tokHtml(T,editable,sel,caps,notes){
  const id=T.id,kc=T.k.toLowerCase(),s=sel&&sel.kind==="slot"&&sel.team===T.k&&sel.idx===T.i;
  const attrs=editable?`data-act="slot" data-k="${T.k}" data-i="${T.i}"`:(id?`data-act="open" data-id="${esc(id)}"`:`tabindex="-1"`);
  const st=`left:${T.l.toFixed(1)}%;top:${T.t.toFixed(1)}%`;
  if(!id)return `<button class="tok empty ${kc}${s?" sel":""}" style="${st}" ${attrs} aria-label="Boş ${EPOS[T.ep][1]} yeri"><span class="shirt${T.ep.length>2?" p3":""}">${T.ep}</span><span class="tn">Boş</span></button>`;
  return `<button class="tok ${kc}${T.i===0?" gk":""}${s?" sel":""}" style="${st}" ${attrs} aria-label="${esc(nameOf(id))}, ${EPOS[T.ep][1]}, reyting ${ovrOf(id)}"><span class="shirt ${photoOf(id)?"hasph":"ini"}">${photoOf(id)?`<img src="${esc(photoOf(id))}" alt="">`:esc(initials(nameOf(id)))}<i class="ps">${T.ep}</i><i class="ov">${P(id)?.guest?"MİS":ovrOf(id)}</i>${caps&&caps[T.k]===id?'<i class="cap" aria-label="Kaptan">C</i>':""}${notes&&notes.pts[id]?`<i class="nt ${noteCls(notes.pts[id].pts)}${notes.motm===id?" motm":""}" aria-label="Maç notu ${fN(notes.pts[id].pts)}">${notes.motm===id?"★":""}${fN(notes.pts[id].pts)}</i>`:""}</span><span class="tn">${esc(shortName(nameOf(id)))}${T.z?`<b class="tnr">${P(id)?.guest?"MİS":ovrOf(id)}</b>`:""}</span></button>`;
}
const noteCls=v=>v>=8?"n8":v>=7?"n7":v>=6.5?"n65":v>=6?"n6":"n5";
// saha üstünde kart: iki takımda kompakt kart, tek takımda büyük FUT kartı
function cardTok(T,mode,caps,notes,editable,sel){const id=T.id,kc=T.k.toLowerCase();const st=`left:${T.l.toFixed(1)}%;top:${T.t.toFixed(1)}%`;
  const isSel=editable&&sel&&sel.kind==="slot"&&sel.team===T.k&&sel.idx===T.i;const act=editable?`data-act="slot" data-k="${T.k}" data-i="${T.i}"`:`data-act="open" data-id="${esc(id)}"`;const xc=isSel?" sel":"";
  const cls=mode==="both"?"tcard sm":"tcard";
  if(!id)return `<button class="tcard ptk ${mode==="both"?"sm":"lg"} ${kc} empty${xc}" style="${st}" ${act} aria-label="Boş ${EPOS[T.ep][1]} yeri"><span class="ptk-c"><span class="ptk-p">+</span></span><span class="ptk-n">Boş</span><span class="ptk-m"><i>${T.ep}</i></span></button>`;
  const p=P(id),o=ovrOf(id),ph=photoOf(id);
  const r=notes&&notes.pts[id];const nt=r?`<i class="nt ${noteCls(r.pts)}${notes.motm===id?" motm":""}" aria-label="Maç notu ${fN(r.pts)}">${notes.motm===id?"★":""}${fN(r.pts)}</i>`:"";
  const cap=caps&&caps[T.k]===id?'<i class="cap" aria-label="Kaptan">C</i>':"";const ov=p?.guest?"MİS":o;
  const img=`<span class="pi">${ph?`<img src="${esc(ph)}" alt="">`:SILH}</span>`;
  const lab=`aria-label="${esc(nameOf(id))}, ${EPOS[T.ep][1]}, reyting ${ov}${r?", not "+fN(r.pts):""}${p&&!p.guest&&kondOf(id)?", kondisyon yüzde "+kondOf(id).k:""}"`;
  const badge=`<b class="tov num">${ov}</b>`+nt;
  const kc2=p&&!p.guest?kondOf(id):null;const kd=kc2?`<i class="tk" aria-hidden="true">${ICON_BOLT}<b>${kc2.k}</b></i>`:"";
  const kd2=kc2?`<i class="ptk-k k${kc2.lv}" aria-hidden="true">${ICON_BOLT}${kc2.k}</i>`:"";
  return `<button class="tcard ptk ${mode==="both"?"sm":"lg"} ${kc}${xc}" style="${st}" ${act} ${lab}><span class="ptk-c"><span class="ptk-p" style="${ph?"background:transparent!important":"background:"+zAvRenk(p)[0]+"!important;color:"+zAvRenk(p)[1]+"!important"}">${ph?`<img src="${esc(ph)}" alt="">`:SILH}</span>${cap?'<i class="ptk-cap" aria-label="Kaptan">C</i>':""}<b class="ptk-o num">${ov}</b>${nt}</span><span class="ptk-n">${esc(shortName(nameOf(id)))}</span><span class="ptk-m"><i>${T.ep}</i>${kd2}</span></button>`}
// düzenlemede (tek takım) eşit kutulu bölgeli saha: zeminde mevki adları, her kutuda bir oyuncu; renk mevki yarışındaki grubu gösterir
function zoneFieldHtml(k,PS,L,sel,caps){const GC={KL:"kl",DF:"df",OS:"os",FV:"fv"};const K=boxesOf(PS);
  const zs=ZBOX.map(b=>{const r=zbRect(b);return `<div class="zn ${GC[YP_GRP[b[0]]]}" style="left:${r.l}%;width:${r.w}%;top:${r.t.toFixed(1)}%;height:${r.h}%"><b>${b[0]}</b><span>${ZAD[b[0]]}</span></div>`}).join("");
  const toks=L.map((id,i)=>{const b=ZBOX[K[i]],r=zbRect(b);return tokHtml({k,i,id,ep:b[0],l:r.l+r.w/2,t:r.t+r.h-.8,z:1},true,sel,caps)}).join("");
  return `<div class="field single zed edit" data-mode="${k}">${fieldSvg()}<div class="zones" aria-hidden="true">${zs}</div>${toks}</div>`}
function fieldHtml(mode,pa,pb,la,lb,editable,sel,caps,notes){
  if(editable&&mode!=="both")return zoneFieldHtml(mode,mode==="A"?pa:pb,mode==="A"?la:lb,sel,caps);
  return `<div class="field ${mode==="both"?"both":"single"} cards${editable?" edit":""}${S.f.fs?" fs"+S.f.fs:""}" data-mode="${mode}">${fieldSvg()}${layout(mode,pa,pb,la,lb,true).map(T=>T.id||editable?cardTok(T,mode,caps,notes,editable,sel):"").join("")}</div>`;
}
const posArr=(m,k)=>{const p=k==="A"?m.pos_a:m.pos_b;return p&&p.length===TEAM_SIZE?p:FORMS[formOf(m,k)].slots};
const dot=k=>k==="A"?'<span class="bibdot"></span>':'<span class="nobib"></span>';
function viewSeg(mode,act,both){
  const opts=both?[["both","İkisi"],["A",TEAM.A],["B",TEAM.B]]:[["A",TEAM.A],["B",TEAM.B]];
  return `<div class="seg3${both?"":" two"}" role="tablist" aria-label="Görünüm">${opts.map(([v,l])=>`<button data-act="${act}" data-v="${v}" class="${mode===v?"on":""} t${v.toLowerCase()}" role="tab" aria-selected="${mode===v}">${v==="both"?"":dot(v)}${esc(l)}</button>`).join("")}</div>`;
}
function roleGroups(L,PS){const g={ATT:[],MID:[],DEF:[]};L.forEach((id,i)=>{if(!id)return;const r=i===0?"KL":(PS[i]?.[2]||"OS");(r==="KL"||r==="DF"?g.DEF:r==="OS"?g.MID:g.ATT).push(id)});return g}
function strengthHtml(A,B,la,pa,lb,pb){
  const a=roleGroups(la,pa),b=roleGroups(lb,pb);
  const row=(l,x,y)=>{const w=v=>v?Math.max(6,(v-40)/59*100):0;return `<div class="sr"><b class="num${x>y?" hi":""}">${x?fN(x):"–"}</b><span class="bar l"><i style="width:${w(x)}%"></i></span><span class="lbl">${l}</span><span class="bar r"><i style="width:${w(y)}%"></i></span><b class="num${y>x?" hi":""}">${y?fN(y):"–"}</b></div>`};
  return `<div class="str"><div class="eyebrow">Güç Karşılaştırması</div>${row("Genel",sumAvg(A),sumAvg(B))}${row("Hücum",sumAvg(a.ATT),sumAvg(b.ATT))}${row("Oyun Kurucu",sumAvg(a.MID),sumAvg(b.MID))}${row("Savunma",sumAvg(a.DEF),sumAvg(b.DEF))}</div>`;
}
function teamsView(m,noShare){
  const fa=formOf(m,"A"),fb=formOf(m,"B");const A=m.team_a||[],B=m.team_b||[];const pa=posArr(m,"A"),pb=posArr(m,"B");
  const la=pad7(lineupOf(m,"A"),A),lb=pad7(lineupOf(m,"B"),B);const mode=S.fv||"both";const NI=mDone(m)&&!isExt(m)?S.mInfo?.[m.id]:null;
  return `${viewSeg(mode,"fv",true)}${fieldHtml(mode,pa,pb,la,lb,false,null,{A:m.cap_a,B:m.cap_b},NI)}
    `;
}
/* ================= Maç sonu girişi ================= */
function eventsFrom(m){const st=m.stats||{};const ev=[];const gU={},aU={};
  for(const x of(m.links||[])){if(!x||!x.g)continue;ev.push({t:"g",g:x.g,a:x.pk?null:(x.a||null),pk:!!x.pk});gU[x.g]=(gU[x.g]||0)+1;if(x.a)aU[x.a]=(aU[x.a]||0)+1}
  for(const[id,o]of Object.entries(st)){for(let i=gU[id]||0;i<(+o.g||0);i++)ev.push({t:"g",g:id,a:null});for(let i=0;i<(+o.og||0);i++)ev.push({t:"og",p:id})}
  for(const[id,o]of Object.entries(st)){for(let i=aU[id]||0;i<(+o.a||0);i++){const f=ev.find(e=>e.t==="g"&&!e.a&&e.g!==id&&sideOf(m,e.g)===sideOf(m,id));if(f)f.a=id;else ev.push({t:"a",p:id})}}
  return ev}
function statsOf(sd){const o={};const add=(id,k)=>{if(id){const x=o[id]||(o[id]={g:0,a:0,og:0});x[k]=(x[k]||0)+1}};
  for(const e of sd.events){if(e.t==="g"){add(e.g,"g");if(e.pk)add(e.g,"pg");else add(e.a,"a")}else if(e.t==="og")add(e.p,"og");else if(e.t==="a")add(e.p,"a")}
  const ens=id=>o[id]||(o[id]={g:0,a:0,og:0});for(const[id,v]of Object.entries(sd.perf||{}))if(v)ens(id).k=v;
  for(const k of EXK)for(const[id,v]of Object.entries(sd[k]||{}))if(v)ens(id)[k]=v;return o}
function goalSums(m,sd){let a=0,b=0;for(const e of sd.events){if(e.t==="g")sideOf(m,e.g)==="A"?a++:b++;else if(e.t==="og")sideOf(m,e.p)==="A"?b++:a++}return[a,b]}
function sdOf(m){const k="sd_"+m.id;if(S.f[k])return S.f[k];let sv=null;try{sv=JSON.parse(LS.get("y_sd_"+m.id)||"null")}catch(_){}
  const vsm=(m.vsum&&m.vsum._motm)||"",vsf=(m.vsum&&m.vsum._fiy)||"";
  if(sv&&Array.isArray(sv.events))return S.f[k]={...exFrom({}),...sv,motm:sv.motm||vsm,fiy:sv.fiy||vsf,undo:sv.undo||[],step:null};
  const sd={a:+m.score_a||0,b:+m.score_b||0,touched:m.score_a!=null,manual:false,motm:m.motm||vsm,gol:m.gol_id||"",fiy:m.fiy_id||vsf,events:eventsFrom(m),...exFrom(m.stats),undo:[],step:null};
  const[ga,gb]=goalSums(m,sd);if(m.score_a!=null&&(ga!==sd.a||gb!==sd.b))sd.manual=true;return S.f[k]=sd}
function sdSave(m,sd){try{LS.set("y_sd_"+m.id,JSON.stringify({a:sd.a,b:sd.b,touched:sd.touched,manual:sd.manual,motm:sd.motm,gol:sd.gol||"",fiy:sd.fiy||"",events:sd.events,perf:sd.perf||{},pen:sd.pen||{},kp:sd.kp||null,cl:sd.cl||{},pm:sd.pm||{},ps:sd.ps||{},undo:sd.undo.slice(-25)}))}catch(_){}}
function syncScore(m,sd){if(sd.manual)return;const[a,b]=goalSums(m,sd);sd.a=a;sd.b=b;if(a||b)sd.touched=true}
function snap(sd,label){sd.undo.push(JSON.stringify({l:label,events:sd.events,a:sd.a,b:sd.b,manual:sd.manual,touched:sd.touched,motm:sd.motm,gol:sd.gol||"",fiy:sd.fiy||""}));if(sd.undo.length>40)sd.undo.shift()}
const hasDraft=m=>{const sd=S.f["sd_"+m.id];if(sd)return sd.touched||sd.events.length||sd.motm;return !!LS.get("y_sd_"+m.id)};
const evLabel=e=>e.t==="g"?shortName(nameOf(e.g))+" golü":e.t==="og"?shortName(nameOf(e.p))+" kendi kalesine":shortName(nameOf(e.p))+" asisti";
// yöneticinin o anki tek işi maç başlığının hemen altında: kaydırmadan başlar
// Ö4 (15 Aralık): yöneticinin işleri tek sekmede. Bu hafta'da yöneticiye ek kart yok, en çok tek satır uyarı.
function yStep(){if(!S.admin||S.fol)return"";const om=openMatch();
  // berabere biten kupa maçında penaltı girilmeden tur ilerlemez: ilk iş bu (20 Aralık)
  {const c=CUP();if(c&&c.nodes.some(n=>c.res&&c.res[n.id]&&cupBerabere(c,n.id)))return"Kupa Penaltısını Gir"}
  if(om){if(om.state==="kayit"){const rs=om.rsvp||{};const n=S.players.filter(p=>!p.guest&&rs[p.id]==="g"&&!UNAVAIL.includes(stOf(p))).length;if(kdAcik(om))return n!==CAP||cupEksik(om).length||kdFark(om)?"Oynayacakları Seç":"";return n<4||kdFark(om)?"Oynayacakları Seç":"Kadroyu Kur"}
    if(vOpen(om))return"Oylamayı kapat";if(!vPend(om)&&trkWait(om))return"Saha verisini gir";if(om.state!=="bitti"&&mEnded(om))return"Skoru gir";return""}
  return"Sıradaki Maçı Aç"}// saha verisi beklenen maç açık maç sayılır (trkWait), yukarıda; biten maç için istenmez (1. Sezon dondurulmuş, "veri yok" denmiş olabilir)
function yHint(){const t=yStep();return t?`<button class="ymf yhint" data-act="tab" data-tab="yonet"><span><small>Yönetici · Sıradaki İş</small><b>${t}</b></span><i>Yönet ›</i></button>`:""}
/* ===================== 3B · Maç haftası ve Yönet (PRT 2) =====================
   Yönet kökü: haftanın işi sıralı adım listesi + Oyuncular, Kupa, Sezon. Alt ekranlar S.f.ysub ile (başlıkta geri düğmesi).
   Yalnız görünüm ve gezinme: bütün işlemler eski eylemleri (data-act) kullanır. */
const YSUB_T={ac:"Maçı aç",kadro:"Kim oynuyor?",mng:"Maçı Yönet",duz:"Son Maçı Düzelt",oy:"Oylama",oyuncu:"Oyuncular ve durumları",kura:"Kupa Kurası",takim:"Takım"};
const yKupaAd=m=>{const c=m&&cupOfM(m);return c?"Kupa "+CUP_RN[c.n.r]:finalMi&&m&&finalMi(m)?"Final":""};
const yGunAd=m=>{const d=parseYmd(m.date);return GUNK[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()]};
const yIsaretli=m=>{const rs=m.rsvp||{};return S.players.filter(p=>!p.guest&&rs[p.id]==="g"&&!UNAVAIL.includes(stOf(p))).length};
const yRehberAcik=()=>S.admin&&!fin().length&&!extFin().length&&!LS.get("y_gd_"+TID);
function yBaslik(){if(S.tab!=="yonet")return null;const tn=(S.settings&&S.settings.group_name)||"Yelek";
  if(S.teams){const m=S.matches.find(x=>x.id===S.teams.mid);return{t:"Kadroyu kur",alt:["Yönetici",m?yKupaAd(m):""].filter(Boolean).join(" · "),geri:1}}
  const sub=S.f.ysub||"";
  if(!sub){if(yRehberAcik())return{ust:tn+" · kurulum",t:"Hoş Geldin"};const om=openMatch();return{ust:om?[yGunAd(om),yKupaAd(om)].filter(Boolean).join(" · "):tn,t:"Yönet"}}
  if(sub.startsWith("set:"))return{t:SUBT[sub.slice(4)]||"Takım",geri:1};
  const om=openMatch();let alt="";
  if(sub==="ac")alt="Sıradaki maç";
  else if(sub==="kadro"&&om)alt=[yKupaAd(om),yIsaretli(om)+" / "+CAP+" seçildi"].filter(Boolean).join(" · ");
  else if(sub==="mng"&&om)alt=[yKupaAd(om),yGunAd(om)].filter(Boolean).join(" · ");
  else if(sub==="duz"){const m=yDuzM();if(m)alt=[yKupaAd(m),fmtShort(m.date),(+m.score_a||0)+"–"+(+m.score_b||0)].filter(Boolean).join(" · ");if(m&&!m.calc&&!mDone(m))return{t:"Maçı düzelt",alt,geri:1}}
  else if(sub==="oy"){const m=zOyM();if(m)alt=[yKupaAd(m),fmtShort(m.date)].filter(Boolean).join(" · ")}
  else if(sub==="oyuncu"){const L=S.players.filter(p=>!p.guest&&!p.archived);const k=L.filter(p=>UNAVAIL.includes(stOf(p))).length;alt=L.length+" oyuncu"+(k?" · "+k+" oynayamaz":"")}
  else if(sub==="kura")alt=curYr()+". Sezon · "+asList().length+" oyuncu";
  else if(sub==="takim")alt=tn+" · yönetici";
  return{t:YSUB_T[sub]||"Yönet",alt,geri:1}}
/* ---- 3B · Maç ayrıntısı: başlık, Kadrolar sekmesi, Haftanın takımı ---- */
function mdBaslik(){const m=S.matches.find(x=>x.id===S.view);if(!m)return null;const d=parseYmd(m.date);const kup=yKupaAd(m);
  if(S.f.htw===m.id)return{t:"Haftanın Takımı",alt:[kup,d.getDate()+" "+AYLAR[d.getMonth()]].filter(Boolean).join(" · "),geri:1};
  const t=[kup,d.getDate()+" "+AYLAR[d.getMonth()]].filter(Boolean).join(" · ");
  if(isExt(m))return{t,alt:esc(S.settings.group_name||"")+" "+(+m.score_a||0)+"–"+(+m.score_b||0)+" "+(m.opp||m.name_b||""),geri:1};
  const bit=m.state==="bitti"&&m.score_a!=null;
  return{t,alt:bit?nmOf(m,"A")+" "+(+m.score_a||0)+"–"+(+m.score_b||0)+" "+nmOf(m,"B"):[GUNK[d.getDay()]+" "+String(m.time||"").slice(0,5),S.settings.field_name||""].filter(Boolean).join(" · "),geri:1}}
function mGeri(){if(S.f.htw)S.f.htw=0;else S.view=null}
function yGeri(){if(S.teams)S.teams=null;else if((S.f.ysub||"").startsWith("set:"))S.f.ysub="takim";else{S.f.ysub="";S.f.ymid=""}}
const yDuzM=()=>{const id=S.f.ymid;const m=id&&S.matches.find(x=>x.id===id&&!x.archived);if(m)return m;const om=openMatch();if(om&&om.state==="bitti")return om;const lm=lastFinM();return lm&&!lm.archived?lm:null};
// adım satırı: dur ok (tikli) · sira (sarı, Yap) · acik (beyaz, dokunulur) · bek (soluk)
function yAdim(i,a){const at=a.act?` data-act="${a.act}"${a.at||""}`:"";const tag=a.act?"button":"div";
  const ic=a.dur==="ok"?`<span class="yad-n yad-ok">${zIc("tik",20)}</span>`:`<span class="yad-n num">${i+1}</span>`;
  return `<${tag} class="yad yad-${a.dur}"${at}>${ic}<span class="yad-t"><b>${a.t}</b>${a.alt?`<small>${a.alt}</small>`:""}</span>${a.dur==="sira"?`<span class="yad-y">Yap</span>`:a.act&&a.dur!=="bek"?`<i class="zs-o">${ZOK}</i>`:""}</${tag}>`}
function yAdimlar(){const om=openMatch();const cur=yStep();const L=[];const M=om?` data-id="${esc(om.id)}"`:"";const saat=String((om&&om.time)||S.settings.time||"21:00").slice(0,5);const saha=S.settings.field_name||"";
  // 1 · maçı aç
  if(!om)L.push({t:"Maçı aç",alt:[GUNLER[+S.settings.day]||"",saat].filter(Boolean).join(" · "),dur:"sira",act:"ySub",at:' data-v="ac"'});// 20 Aralık: saha adı yazmaz (Mihraç)
  else L.push({t:"Maçı aç",alt:saat,dur:"ok",act:om.state!=="bitti"?"ySub":"",at:' data-v="mng"'});
  // 2 · kadro
  if(!om)L.push({t:"Kadroyu kur",dur:"bek"});
  else if(om.state==="kayit")L.push({t:"Kadroyu kur",ad:kdAcik(om)?(cur?"Oynayacakları Seç":"Kadroyu Sistem Belirleyecek"):"",alt:kdFark(om)?"Seçimin kaydedilmedi":kdAcik(om)?(cur?yIsaretli(om)+" / "+CAP+" oyuncu seçili":Date.now()<kdTs(om)?kdNe(om)+" açıklanacak":"Birazdan açıklanacak"):yIsaretli(om)+" oyuncu seçili",dur:cur?"sira":"bek",act:"ySub",at:' data-v="kadro"'});
  else L.push({t:"Kadroyu kur",alt:plOf(om,"A").length+" – "+plOf(om,"B").length,dur:"ok",act:om.state==="takim"?"editTeams":"",at:M});
  // 3 · skor
  if(!om||om.state==="kayit")L.push({t:"Skoru gir",dur:"bek"});
  else if(om.state==="bitti")L.push({t:"Skoru gir",alt:(+om.score_a||0)+" – "+(+om.score_b||0),dur:"ok",act:"mngOpen",at:M});
  else{const dr=hasDraft(om)&&sdOf(om);L.push({t:"Skoru gir",alt:dr?"Taslak "+dr.a+" – "+dr.b:mEnded(om)?"":hkWhen(om),dur:cur==="Skoru gir"?"sira":mEnded(om)?"acik":"bek",act:mEnded(om)||dr?"statSheet":"",at:M})}
  // 4 · oylama: skor girilince açılır (yStep önce bunu ister)
  if(!om||om.state!=="bitti"||!vOn(om))L.push({t:"Oylamayı kapat",alt:om&&!vOn(om)&&om.state==="bitti"?"Oylama yok":"",dur:om&&om.state==="bitti"?"ok":"bek"});
  else if(vOpen(om)){const vs=S.vst[om.id];vsLoad(om.id);const n=vs&&vs.n||0;const pl=plAll(om).filter(id=>P(id)&&!P(id).guest).length;L.push({t:"Oylamayı kapat",alt:n+" / "+pl+" oy",dur:cur==="Oylamayı kapat"?"sira":"acik",act:"ySub",at:' data-v="oy"'})}
  else L.push({t:"Oylamayı kapat",alt:"Kapandı",dur:"ok"});
  // 5 · saha verisi: en son, oylama kapandıktan sonra (19 Aralık: sıra gerçek akışa göre)
  // Akıllı Saha tablosu ve "Bu maç saha verisi yok" Maçı yönet'te (18 Aralık gece kararı)
  if(!om||om.state!=="bitti")L.push({t:"Saha verisini gir",dur:"bek"});
  else{const has=trkHas(om),yok=trkYok(om);L.push({t:"Saha verisini gir",alt:has?"Girildi":yok?"Veri yok":"",dur:has||yok||!trkWait(om)?"ok":cur==="Saha verisini gir"?"sira":"acik",act:"trkOpen",at:M})}
  return L}
function yRehber(){const np=S.players.filter(p=>!p.guest).length,sh=!!LS.get("y_shr_"+TID);
  const L=[{t:"Yeni Takım Kuruldu",alt:"Tamam",dur:"ok"},
    {t:"Oyuncuları Davet Et",alt:"Davet bağlantısını paylaş",dur:sh?"ok":"sira",act:"gdLink",at:' data-v="davet"'},
    {t:"Oyuncuları Oluştur",alt:np+" oyuncu"+(np<8?" · en az 8":""),dur:np>=8?"ok":sh?"sira":"acik",act:"tab",at:' data-tab="kartlar"'},
    {t:"İlk Maçı Aç",alt:"",dur:sh&&np>=8?"sira":"acik",act:"ySub",at:' data-v="ac"'}];
  return `<section class="yadl gd">${L.map((a,i)=>yAdim(i,a)).join("")}</section><p class="ynot">18 yaşından küçük oyuncu eklersen kart, fotoğraf ve yaş için velisinin onayını al.</p><button class="zlnk" data-act="gdHide">Rehberi Gizle</button>`}
function ptile(id,act,M,on,extra,cls){const p=P(id);return `<button class="pt${on?" on":""}${cls?" "+cls:""}" data-act="${act}" data-m="${M}" data-p="${esc(id)}"${extra||""} aria-pressed="${!!on}">${p?avatar(p,"xs"):`<span class="av xs">?</span>`}<b>${esc(shortName(nameOf(id)))}</b></button>`}
function statEntry(m){
  const sd=sdOf(m);const st=statsOf(sd);const M=esc(m.id);const tab=S.f.stTab||"gol";
  const[gA,gB]=goalSums(m,sd);const mism=sd.touched&&sd.manual&&(gA!==sd.a||gB!==sd.b);const conf=S.f.confirmFinish===m.id;
  const team=k=>plOf(m,k);const pl=plAll(m);const step=sd.step;
  const nPerf=pl.filter(id=>(sd.perf||{})[id]).length;const nAw=[sd.motm,sd.gol,sd.fiy].filter(Boolean).length;
  const tabs=[["gol","Goller",sd.events.filter(e=>e.t!=="a").length||""],["odul","Ödüller",nAw?nAw+"/3":""],["deg","Değerlendirme",nPerf?nPerf+"/"+pl.length:""]].filter(t=>!(vOn(m)&&t[0]==="deg"));
  const top=`<div class="stTop"><div class="stHd"><span class="eyebrow">Maç kaydı · ${fmtShort(m.date)}</span><button class="btn sm" data-act="close">Kapat</button></div><div class="stSc"><span class="n a">${dot("A")}${esc(TEAM.A)}</span><b class="num">${sd.a}</b><i>–</i><b class="num">${sd.b}</b><span class="n b">${esc(TEAM.B)}${dot("B")}</span></div>
    <div class="stTabs" role="tablist">${tabs.map(([k,l,c])=>`<button role="tab" aria-selected="${tab===k}" class="${tab===k?"on":""}" data-act="stTab" data-v="${k}">${l}${c!==""?`<small>${c}</small>`:""}</button>`).join("")}</div></div>`;
  let body="";
  if(tab==="gol"){
    if(step&&step.ph==="scorer"){const o=step.side==="A"?"B":"A";const ow=S.f.stOwn;
      body=`<div class="gstep"><div class="gsh"><b>${dot(step.side)}${esc(TEAM[step.side])} golü · kim attı?</b><button class="btn sm ghost" data-act="gCancel" data-m="${M}">Vazgeç</button></div>
        <div class="ptiles">${team(step.side).map(id=>ptile(id,"gScorer",M)).join("")}</div>
        <button class="lnk" data-act="tog" data-k="stOwn">${ow?"▴":"▾"} Rakip oyuncu kendi kalesine attı</button>
        ${ow?`<div class="ptiles own">${team(o).map(id=>ptile(id,"gOwn",M)).join("")}</div>`:""}</div>`}
    else if(step&&step.ph==="assist"){const e=sd.events[step.i];const mates=team(sideOf(m,e.g)).filter(id=>id!==e.g);
      body=`<div class="gstep"><div class="gsh"><b>⚽ ${esc(shortName(nameOf(e.g)))} · asist kimden?</b><button class="btn sm ghost" data-act="gBack" data-m="${M}">${step.fresh?"Golü İptal Et":"Vazgeç"}</button></div>
        <div class="ptiles">${mates.map(id=>ptile(id,"gAssist",M,!e.pk&&e.a===id)).join("")}</div>
        <div class="grid2"><button class="btn${!e.a&&!e.pk&&!step.fresh?" on":""}" data-act="gAssist" data-m="${M}" data-p="">Asist Yok</button><button class="btn pkb${e.pk?" on":""}" data-act="gAssist" data-m="${M}" data-p="" data-pk="1">Penaltı Golü</button></div></div>`}
    else{
      let ra=0,rb=0;
      const rows=sd.events.map((e,i)=>{if(e.t==="a")return `<div class="gl"><span class="gsc muted">–</span><span class="gi"><b>${esc(shortName(nameOf(e.p)))}</b><small>asist (gol belli değil)</small></span><span></span><button class="xb" data-act="evDel" data-m="${M}" data-i="${i}" aria-label="Sil">${ICON.x}</button></div>`;
        const k=e.t==="g"?sideOf(m,e.g):(sideOf(m,e.p)==="A"?"B":"A");k==="A"?ra++:rb++;
        const who=e.t==="g"?e.g:e.p;
        const sub=e.t==="og"?"kendi kalesine":e.pk?"penaltı":e.a?"asist: "+esc(shortName(nameOf(e.a))):"asist yok";
        return `<div class="gl ${k}"><span class="gsc num">${ra}–${rb}</span>${e.t==="g"?`<button class="gi" data-act="gEdit" data-m="${M}" data-i="${i}"><b>${esc(shortName(nameOf(who)))}</b><small>${sub} <u>değiştir</u></small></button>`:`<span class="gi"><b>${esc(shortName(nameOf(who)))}</b><small>${sub}</small></span>`}
          ${e.t==="g"?`<button class="pkt${e.pk?" on":""}" data-act="evPk" data-m="${M}" data-i="${i}" aria-pressed="${!!e.pk}" aria-label="Penaltı golü">P</button>`:"<span></span>"}<button class="xb" data-act="evDel" data-m="${M}" data-i="${i}" aria-label="Bu golü sil">${ICON.x}</button></div>`}).join("");
      const scm=S.f["scm_"+m.id]||mism;
      body=`<div class="gadd"><button class="btn gbtn a" data-act="gStart" data-m="${M}" data-side="A">${ICON.plus}<span>Gol</span><b>${esc(TEAM.A)}</b></button><button class="btn gbtn b" data-act="gStart" data-m="${M}" data-side="B">${ICON.plus}<span>Gol</span><b>${esc(TEAM.B)}</b></button></div>
        ${rows?`<div class="glist2">${rows}</div>`:""}
        ${sd.touched||sd.events.length?"":`<button class="btn block" data-act="zeroScore" data-id="${M}">Maç 0–0 Bitti</button>`}
        ${mism?`<div class="note warn">Girilen goller (${gA}–${gB}) skorla tutmuyor. <button class="btn sm" data-act="fillScore" data-id="${M}" style="margin-left:6px">Skoru Gollerden Al</button></div>`:""}
        <button class="lnk" data-act="tog" data-k="scm_${M}">${scm?"▴":"▾"} Skoru elle düzelt</button>
        ${scm?`<div class="scoreEdit">${scoreSide(m,"a",TEAM.A,sd.a,true)}<span class="dash">–</span>${scoreSide(m,"b",TEAM.B,sd.b,false)}</div>`:""}
        ${hasDraft(m)?`<button class="lnk danger" data-act="draftDel" data-id="${M}">${S.f.delDraft===m.id?"Emin misin? Tekrar bas":"Taslağı Sil, Baştan Başla"}</button>`:""}`}
  }else if(tab==="odul"){
    const scorers=[...new Set(sd.events.filter(e=>e.t==="g").map(e=>e.g))];
    const grp=(k,ids)=>ids.map(id=>ptile(id,"awPick",M,sd[k]===id,` data-k="${k}"`)).join("");
    const byT=k=>[["A",team("A")],["B",team("B")]].map(([t,T])=>`<div class="grp">${dot(t)} ${esc(TEAM[t])}</div><div class="ptiles c4">${grp(k,T)}</div>`).join("");
    const oyAcik=vOn(m)&&!m.vote_closed_at;const oyNot=t=>`<div class="aws"><div class="awh"><b>${t}</b></div></div>`;
    body=(oyAcik?oyNot("★ Maçın Adamı"):`<div class="aws"><div class="awh"><b>★ Maçın Adamı</b><span class="muted small">+${fN(NOTE.motm)} not${sd.motm?" · "+esc(shortName(nameOf(sd.motm))):""}</span></div>${byT("motm")}</div>`)+`
      <div class="aws"><div class="awh"><b>⚽ Haftanın Golü</b><span class="muted small">${sd.gol?esc(shortName(nameOf(sd.gol))):"gol atanlardan seç"}</span></div>${scorers.length?`<div class="ptiles c4">${grp("gol",scorers)}</div>`:`<p class="muted small" style="margin:0">Önce golleri gir.</p>`}</div>
      `+(oyAcik?oyNot("🙈 Haftanın Fiyaskosu"):`<div class="aws"><div class="awh"><b>🙈 Haftanın Fiyaskosu</b><span class="muted small">${sd.fiy?esc(shortName(nameOf(sd.fiy))):"isteğe bağlı"}</span></div>${byT("fiy")}</div>`)}
  else body=perfBlock(m,sd);
  const last=sd.undo.length?JSON.parse(sd.undo[sd.undo.length-1]).l:"";
  const ck=cupOfMid(CUP(),m.id);if(ck&&sd.kp===undefined)sd.kp=CUP().res[ck.id].pen||null;const ckp=ck&&sd.touched&&sd.a===sd.b&&!CUP().res[ck.id].hk;const kpY=ckp&&!sd.kp;
  const cd=cupDuz(m,sd);
  const bot=`<div class="stBot">${ckp?`<div class="stPen"><span>${dIcon("kupa","gold",14)}Kupa · berabere · penaltıları kim kazandı?</span><div class="grid2">${["A","B"].map(k=>`<button class="btn sm${sd.kp===k?" on":""}" data-act="stKp" data-m="${M}" data-v="${k}" aria-pressed="${sd.kp===k}">${esc(TEAM[k])}</button>`).join("")}</div></div>`:""}${cd?`<div class="note${cd.blok?" warn":""}">${cd.blok?`Kupa: bu düzeltme tur atlayanı değiştirir ama sonraki tur maçı (${fmtShort(cd.dm.date)}) oynandı. Kaydedilemez.`:`Kupa: tur atlayan ${esc(shortName(nameOf(cd.yeni)))} olur · ${fmtShort(cd.dm.date)} maçının adı ve kaptanı güncellenir${cd.dm.state==="takim"?", kadro yeniden kurulur":""}.`}</div>`:""}${conf?`<div class="stSum">${esc(TEAM.A)} <b>${sd.a} – ${sd.b}</b> ${esc(TEAM.B)} · ${gA+gB} gol${sd.motm?" · ★ "+esc(shortName(nameOf(sd.motm))):" · Maçın Adamı yok"} · ${nPerf} değerlendirme</div>`:""}
    <div class="stBtns"><button class="btn" data-act="undo" data-m="${M}" ${sd.undo.length?"":"disabled"} title="${esc(last)}" aria-label="Geri al${last?": "+esc(last):""}">${ICON.undo} Geri al</button>
    <button class="btn ${conf?"primary":"turf"} block" data-act="finish" data-id="${M}" ${sd.touched&&!kpY&&!(cd&&cd.blok)?"":"disabled"}>${ICON.check} ${kpY?"Önce Penaltıyı Seç":m.state==="bitti"?(conf?"Onayla ve Kaydet":"Değişiklikleri Kaydet"):conf?"Onayla ve Bitir":sd.touched?"Maçı Bitir":"Önce Golleri Gir"}</button></div></div>`;
  return `${top}${body}${bot}`;
}
function perfBlock(m,...r){return inM(m,()=>_perfBlock(m,...r))}
function _perfBlock(m,sd,skey){skey=skey||"sd_"+m.id;const SK=esc(skey);const M=esc(m.id);const pl=plAll(m);const pf=sd.perf||{};const c=[0,0,0,0];for(const id of pl)if(pf[id])c[pf[id]-1]++;
  const live=!!sd.events;let stx;
  if(live)stx=statsOf(sd);else{stx={};for(const id of pl){const s={...((m.stats||{})[id]||{})};delete s.k;EXK.forEach(k=>delete s[k]);if(pf[id])s.k=pf[id];EXK.forEach(k=>{if((sd[k]||{})[id])s[k]=sd[k][id]});stx[id]=s}}
  const showN=!live||sd.touched;const tmp={...m,stats:stx,score_a:live?sd.a:m.score_a,score_b:live?sd.b:m.score_b};
  const NT=showN?matchNotes(tmp,live?sd.motm||null:m.motm,live?sd.gol||null:m.gol_id,live?sd.fiy||null:m.fiy_id):{};const nt=id=>{const r=NT[id];if(!r)return"";return `<span class="pnt num${r.pts>=7.5?" hi":r.pts<6?" lo":""}">${fN(r.pts)}</span>`};
  const facts=id=>{const s=stx[id]||{};const b=[];if(id===(live?sd.motm:m.motm))b.push("★");if(+s.g)b.push("⚽"+(+s.g>1?s.g:""));if(+s.a)b.push((+s.a>1?s.a:"")+" ast");if(+s.og)b.push("k.k.");
    EXK.forEach(k=>{if(+(sd[k]||{})[id])b.push({pen:"P Yaptırdı",cl:"çizgi",pm:"P Kaçırdı",ps:"P Kurtardı"}[k])});return b.join(" · ")};
  const row=id=>`<div class="pfr"><div class="pfh"><span class="pfn">${esc(shortName(nameOf(id)))}${P(id)&&!P(id).guest?`<small>${CG_K[cardGrp(P(id))]}</small>`:""}</span><span class="muted small pff">${facts(id)}</span>${nt(id)}</div>
    <span class="pfs">${[1,2,3,4].map(v=>`<button class="p${v}${pf[id]===v?" on":""}" data-act="perf" data-s="${SK}" data-m="${M}" data-p="${esc(id)}" data-v="${v}" aria-pressed="${pf[id]===v}">${NOTE.perf[v][1]}</button>`).join("")}</span></div>`;
  const exT=k=>`<div class="exg"><span class="eyebrow">${EXL[k]}</span><div class="chipsP">${pl.map(id=>{const v=(sd[k]||{})[id]||0;
    return `<span class="exc${v?" on":""}"><button class="pk${v?" on":""}" data-act="exTap" data-s="${SK}" data-m="${M}" data-k="${k}" data-p="${esc(id)}" data-d="${v?-1:1}"><span>${esc(shortName(nameOf(id)))}${v>1?" ×"+v:""}</span></button>${v?`<button class="exp" data-act="exTap" data-s="${SK}" data-m="${M}" data-k="${k}" data-p="${esc(id)}" data-d="1" aria-label="Bir daha ekle">+1</button>`:""}</span>`}).join("")}</div></div>`;
  const exOpen=S.f["exo_"+skey]||EXK.some(k=>Object.values(sd[k]||{}).some(Boolean));
  const qd=perfQuota(pl.length),sc4=[c[0],c[1],pl.length-c[0]-c[1]-c[3],c[3]];
  return `<div class="tblock">    <p class="muted small pfq" style="margin:0">Önerilen: ${qd.map((x,i)=>`<b class="num">${x}</b> ${NOTE.perf[i+1][1].toLocaleLowerCase("tr")}`).join(" · ")}<br>Seçtiğin: ${sc4.map((x,i)=>`<b class="num">${x}</b> ${NOTE.perf[i+1][1].toLocaleLowerCase("tr")}`).join(" · ")}</p>
    ${[["A",plOf(m,"A")],["B",plOf(m,"B")]].map(([k,T])=>`<div class="grp">${dot(k)} ${esc(TEAM[k])}</div>${T.map(row).join("")}`).join("")}
    <button class="lnk" data-act="tog" data-k="exo_${SK}">${exOpen?"▴":"▾"} Penaltı ve çizgiden çıkarma${EXK.some(k=>Object.values(sd[k]||{}).some(Boolean))?" ✓":""}</button>
    ${exOpen?`<div style="display:grid;gap:12px">${EXK.map(exT).join("")}</div>`:""}</div>`}
function scoreSide(m,side,name,val,bib){return `<div class="se"><span class="tn">${bib?'<span class="bibdot"></span>':'<span class="nobib"></span>'}${name}</span><span class="big num">${val}</span><span class="pm"><button class="rnd" data-act="sc" data-m="${esc(m.id)}" data-side="${side}" data-d="-1" aria-label="${name} skorunu azalt">−</button><button class="rnd" data-act="sc" data-m="${esc(m.id)}" data-side="${side}" data-d="1" aria-label="${name} skorunu artır">+</button></span></div>`}

/* ================= Sonuç ================= */
/* ===== Saha verileri: ekranlar ===== */
const fTrk=(k,v)=>k==="ps"?(v==null||!isFinite(v)?"–":fN1(v)):k==="ac"?(v==null?"–":String(Math.round(v))):v==null||!isFinite(v)?"–":k==="isa"?"%"+Math.round(v):TRK.find(x=>x[0]===k)[3]?fN1(v):String(Math.round(v*10)/10).replace(".",",");
const trkSum=(m,k,f)=>{const L=plOf(m,k).map(id=>trkOf(m,id)).filter(Boolean);if(!L.length)return null;const v=L.map(t=>f==="ac"?psAc(t):t[f]).filter(x=>x!=null);if(!v.length)return null;
  if(f==="isa"){let s=0,w=0;L.forEach(t=>{if(t.isa!=null){const q=t.pas||1;s+=t.isa*q;w+=q}});return w?s/w:null}
  if(f==="hiz")return Math.max(...v);if(f==="rt")return v.reduce((a,b)=>a+b,0)/v.length;return v.reduce((a,b)=>a+b,0)};
// maçın en'leri
/* 20 Ara (Mihraç): görünen Akıllı Saha verileri yalnız bunlar; diğerleri arka planda nota etki eder. En iyi pasörde (Pas Puanı) kaleci sayılmaz. Eşitlikte ids hepsini verir. */
const trkIsaOk=(m,id,t)=>(t.pas??10)>=5&&!trkKale(m,id);
function trkEn(m,k){let o=null;for(const id of plAll(m)){if(!P(id))continue;const t=trkOf(m,id);const v=trkV(t,k);if(v==null||v<=0||((k==="isa"||k==="ps")&&!trkIsaOk(m,id,t)))continue;if(!o||v>o.v)o={id,v,ids:[id]};else if(v===o.v)o.ids.push(id)}return o}
const trkEnV=(m,k,o)=>{if(k!=="ps")return fTrk(k,o.v);const t=trkOf(m,o.id);return psAc(t)+" / "+t.pas};// en iyi pasör: isabetli / toplam pas
const trkEnAd=(o,f)=>o.ids.length>1?o.ids.map(i=>firstName(nameOf(i))).join(", "):f(o.id);
function spiker(m,inf){const up=x=>"\u0001"+String(x||"")+"\u0002";const sc=t=>{let o=String(t).split(/(\u0001[^\u0002]*\u0002)/).map(q=>q.startsWith("\u0001")?q.slice(1,-1):q.toLocaleLowerCase("tr-TR")).join("");o=o.replace(/trıck/g,"trick");return o.charAt(0).toLocaleUpperCase("tr-TR")+o.slice(1)};const clr=t=>String(t).replace(/[\u0001\u0002]/g,"");
  // her cümle kendi tohumuyla seçilir: aynı maçta hep aynı metin, haftadan haftaya farklı kalıp
  const pk=(arr,k)=>arr[hash(m.id+"|"+k)%arr.length];const sa=+m.score_a||0,sb=+m.score_b||0;const stt=m.stats||{};
  const W=sa>sb?"A":sb>sa?"B":null;const Lz=W==="A"?"B":"A";const diff=Math.abs(sa-sb);const hi=Math.max(sa,sb),lo=Math.min(sa,sb);
  const pl=plAll(m);const N=id=>nameOf(id);
  const top=pl.filter(id=>+stt[id]?.g).sort((a,b)=>(+stt[b].g)-(+stt[a].g))[0];const tg=top?+stt[top].g:0;
  const ast=pl.filter(id=>+stt[id]?.a&&id!==top).sort((a,b)=>(+stt[b].a)-(+stt[a].a))[0]||pl.filter(id=>+stt[id]?.a).sort((a,b)=>(+stt[b].a)-(+stt[a].a))[0];const ta=ast?+stt[ast].a:0;
  // sezon bağlamı: bu maça kadar oynananlar
  const y=yrOf(m),ts=matchTs(m),Fy=fin().filter(x=>yrOf(x)===y&&matchTs(x)<=ts),Fb=Fy.filter(x=>x.id!==m.id);
  const sn=+m.season,son=!!(sn&&Fy.length>=sLenOf(sn)&&seasonDone(sn)&&Fy[Fy.length-1]&&Fy[Fy.length-1].id===m.id);
  const LA=Fy.length>=2?ligTable(Fy)[0]:null,LB=Fb.length?ligTable(Fb)[0]:null;
  // kaleci eşiği: takımın bu maça kadarki maç başı yediği gol ortalamasına göre
  const Fk=fin().filter(x=>matchTs(x)<ts).slice(-10);const ort=Fk.length>=3?Fk.reduce((q,x)=>q+(+x.score_a||0)+(+x.score_b||0),0)/(2*Fk.length):null;
  const kotu=c=>ort!=null?c>=Math.max(ort+3,ort*1.5):c>=8,iyi=c=>ort!=null&&ort>=4&&c>0&&c<=ort/2;
  let head;
  if(son&&LA&&P(LA.id))head=pk([`ŞAMPİYON ${up(N(LA.id))}`,`${sn}. SEZONUN ŞAMPİYONU ${up(N(LA.id))}`,`PERDE KAPANDI, ZİRVEDE ${up(N(LA.id))}`,`SEZON BİTTİ: ZİRVEDE ${up(N(LA.id))}`],"h");
  else if(tg>=3)head=pk([`${up(N(top))} GECEYE DAMGA VURDU`,`${up(N(top))} DURDURULAMADI: ${tg} GOL`,`HAT-TRICK ALARMI: ${up(N(top))}`,`${tg} GOL, TEK İMZA: ${up(N(top))}`,`GECENİN ADI: ${up(N(top))}`],"h");
  else if(!W)head=pk([`DOSTLAR ALIŞVERİŞTE GÖRSÜN: ${sa}-${sb}`,`KAZANAN YOK, KONUŞAN ÇOK`,`NEFES KESEN BERABERLİK`,`PUANLAR PAYLAŞILDI: ${sa}-${sb}`,`DENGE BOZULMADI`],"h");
  else if(diff>=5)head=pk([`${up(TEAM[W])} SAHAYI DÜMDÜZ ETTİ`,`${up(TEAM[Lz])} İÇİN KARA GECE`,`FARK ${diff}: ${up(TEAM[W])} ACIMADI`,`${up(TEAM[W])} GOL YAĞDIRDI: ${hi}-${lo}`,`TEK TARAFLI GECE: ${hi}-${lo}`],"h");
  else if(diff===1)head=pk([`TEK FARK, BÜYÜK SEVİNÇ`,`${up(TEAM[W])} SON SÖZÜ SÖYLEDİ`,`NEFESLER TUTULDU, ${up(TEAM[W])} GÜLDÜ`,`KIL PAYI: ${hi}-${lo}`,`${up(TEAM[W])} KILDAN İNCE BİR FARKLA`],"h");
  else head=pk([`${up(TEAM[W])} GÜLEN TARAF OLDU`,`${up(TEAM[W])} İŞİNİ BİLDİ`,`ZAFER: ${up(TEAM[W])}`,`${up(TEAM[W])} ${hi}-${lo} KAZANDI`,`GECENİN GALİBİ ${up(TEAM[W])}`],"h");
  const fn=String(S.settings.field_name||"").trim();const fld=fn?(/saha$/i.test(fn)?fn+"’da":fn+" sahasında"):"sahada";
  const sa0=+String(m.time||"21").split(":")[0];const zaman=sa0>=17?"akşamı":sa0<12?"sabahı":"öğleden sonrası";const gun=fmtDate(m.date)+" "+zaman;
  const sk=W?`${TEAM[W]} ${hi}-${lo}`:`${sa}-${sb}`;
  const B=[];
  B.push(W?pk([`${gun} ${fld} oynanan karşılaşma ${TEAM[W]} takımının ${hi}-${lo} galibiyetiyle sona erdi.`,`${fld.charAt(0).toLocaleUpperCase("tr-TR")+fld.slice(1)} ${gun} kazanan ${TEAM[W]} oldu: ${hi}-${lo}.`,`Skor tabelası son düdükte ${sk} gösteriyordu.`,`${TEAM[Lz]} direndi ama gecenin sonunda ${TEAM[W]} ${hi}-${lo} kazandı.`,`${gun} ${TEAM[W]} sahadan ${hi}-${lo} galip ayrıldı.`],"a")
    :pk([`${gun} ${fld} oynanan karşılaşmada kazanan çıkmadı: ${sa}-${sb}.`,`İki takım da sahadan ${sa}-${sb} eşitlikle ayrıldı.`,`Son düdükte skor ${sa}-${sb}; ikisi de bir puanla yetindi.`,`${TEAM.A} ile ${TEAM.B} birbirine üstünlük kuramadı: ${sa}-${sb}.`],"a"));
  if(son)B.push(pk([`Bu maç sezonun son maçıydı.`,`Sezonun perdesi bu maçla kapandı.`,`Sezonun son düdüğü bu maçta çaldı.`,`${sn}. Sezon bu maçla tamamlandı.`],"s"));
  if(top)B.push(tg>=3?pk([`Gecenin yıldızı ${tg} golle ${N(top)} oldu; rakip savunma bu ismi uzun süre unutmayacak.`,`${N(top)} ${tg} kez fileleri havalandırdı.`,`${tg} gollük performansıyla ${N(top)} maçın önüne geçti.`,`Rakip savunma ${N(top)} karşısında çaresiz kaldı: ${tg} gol.`,`${N(top)} gol defterine ${tg} imza attı.`],"g")
    :pk([`Gol yollarında en etkili isim ${tg} golle ${N(top)} oldu.`,`${N(top)} ${tg} golle skora en çok katkıyı yapan isimdi.`,`Golcülerin başında ${tg} golle ${N(top)} vardı.`,`${N(top)} ${tg} kez ağları buldu.`,`${tg} gol: ${N(top)} işini yaptı.`],"g"));
  if(ast)B.push(pk([`${N(ast)} ${ta} asistle oyunun beyni görevini üstlendi.`,`Pasların adresi ${N(ast)}: ${ta} asist.`,`${N(ast)} arkadaşlarına ${ta} gol hazırladı.`,`${ta} asistle ${N(ast)} oyunu kurdu.`,`Gollerin arkasında ${N(ast)} vardı: ${ta} asist.`],"as"));
  for(const k of["A","B"]){const gk=lineupOf(m,k)[0];const c=k==="A"?sb:sa;if(!gk)continue;
    if(c===0)B.push(pk([`${N(gk)} kalesini gole kapattı.`,`${N(gk)} kalesinde gol görmedi.`,`${N(gk)} kapıyı kilitledi: gol yok.`,`Kalede ${N(gk)} vardı, gol yoktu.`],"k"+k));
    else if(kotu(c))B.push(pk([`${N(gk)} için zor bir geceydi: kalesinde ${c} gol gördü.`,`${N(gk)} ${c} kez topu filelerden çıkardı.`,`Bu gece ${N(gk)} kalesinde ${c} gol gördü.`,`${c} gol yiyen ${N(gk)} için unutulacak bir maç.`],"k"+k));
    else if(iyi(c))B.push(pk([`${N(gk)} kalesinde yalnız ${c} gol gördü; takımın ortalamasının çok altında.`,`${N(gk)} ${c} golle geceyi kapattı, alışılmışın çok altında.`,`${c} gol yiyen ${N(gk)} bu ligde iyi bir iş çıkardı.`],"k"+k))}
  {const c=CUP(),cn=cupOfMid(c,m.id);if(cn){const wk=cupWinK(c,cn.id),r={...(c.res[cn.id]||{})};if(W)delete r.pen;const w=wk&&cupSide(c,cn,wk);const tr=CUP_RN[cn.r];
    if(w&&cn.r===4)B.push(pk([`Bu maç aynı zamanda Yelek Kupası finaliydi; kupayı ${N(w)} kaldırdı${r.pen?" (penaltılarla)":""}.`,`Kupa finalini ${cupTakim(w)} kazandı${r.pen?", penaltılarla":""}; Yelek Kupası'nın sahibi ${N(w)}.`,`Yelek Kupası ${cupTakim(w)} ile tamamlandı${r.pen?"; karar penaltılarda verildi":""}.`],"kp"));
    else if(w)B.push(pk([`Maç aynı zamanda Kupa ${tr} karşılaşmasıydı: ${cupTakim(w)} ${r.pen?"penaltılarla ":r.hk?"hükmen ":""}tur atladı.`,`Kupada ${tr}: tur atlayan ${cupTakim(w)}${r.pen?", penaltılarla":r.hk?", hükmen":""}.`,`Kupa tarafında gülen ${cupTakim(w)} oldu${r.pen?"; karar penaltılarda verildi":""}.`],"kp"));
    else if(!W)B.push(pk([`Kupa ${tr} karşılaşması berabere bitti; tur atlayan penaltılarla belli olacak.`,`Kupada ${tr} eşleşmesi penaltılara kaldı.`],"kp"))}}
  if(inf.motm)B.push(pk([`Maçın Adamı ödülünü ${N(inf.motm)} aldı.`,`Oylar ${N(inf.motm)} dedi: Maçın Adamı.`,`Takım arkadaşları Maçın Adamı olarak ${N(inf.motm)} ismini seçti.`,`Gecenin ödülü: Maçın Adamı ${N(inf.motm)}.`],"mo"));
  if(LA&&P(LA.id)&&!son){if(LB&&LB.id!==LA.id)B.push(pk([`Bu sonuçla zirvede yeni bir isim var: ${N(LA.id)}.`,`Liderlik koltuğu el değiştirdi; yeni lider ${N(LA.id)}.`,`Tablonun tepesine ${N(LA.id)} yerleşti.`,`Puan durumunda zirve artık ${N(LA.id)} adına yazılı.`],"l"));
    else if(Fy.length===sLenOf(sn||y)-1)B.push(pk([`Son maça ${N(LA.id)} lider giriyor.`,`Final haftası öncesi zirvede ${N(LA.id)} var.`,`Şampiyonluk son maçta belli olacak; lider ${N(LA.id)}.`],"l"))}
  if(son&&LA&&P(LA.id))B.push(pk([`Sezonun şampiyonu ${LA.p} puanla ${N(LA.id)} oldu.`,`Taç sahibini buldu: ${N(LA.id)} · ${LA.p} puan.`,`${N(LA.id)} ${LA.p} puanla sezonu zirvede bitirdi.`],"c"));
  if(inf.fiy)B.push(pk([`Haftanın Fiyaskosu ise ${N(inf.fiy)}; soyunma odasında bu konu daha çok konuşulur.`,`Fiyasko oyları ${N(inf.fiy)} için birleşti.`,`Haftanın Fiyaskosu: ${N(inf.fiy)}. Gelecek hafta rövanş var.`,`${N(inf.fiy)} bu hafta Fiyasko unvanını taşıyacak.`],"f"));
  return `<span class="eyebrow">Spiker</span><strong>${esc(sc(head))}</strong>${esc(clr(B.join(" ")).trim())}`;
}

/* ================= Kimya, karşılaştırma ================= */

/* ================= Tahmin ve maç önü ================= */
function formOf2(id){const f=S.stats[id]?.form;return f==null?null:f}
function preview(m){const A=(m.team_a||[]),B=(m.team_b||[]);if(!A.length||!B.length)return"";
  const avA=sumAvg(A),avB=sumAvg(B);const pA=Math.round(100/(1+Math.pow(10,-(avA-avB)/15)));
  const real=T=>T.filter(id=>P(id)&&!P(id).guest);
  const chem=T=>{const ids=real(T);let W=0,n=0;for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const o=togOf(ids[i],ids[j]);W+=o.W;n+=o.n}return n?{p:Math.round(W/n*100),n}:null};
  const recent=T=>{const o={G:0,B:0,M:0,n:0};for(const id of real(T))for(const h of(S.stats[id]?.hist||[]).filter(x=>x.r).slice(-5)){o[h.r.res]++;o.n++}return o.n?o:null};
  const inForm=T=>real(T).filter(id=>formOf2(id)!=null).sort((a,b)=>formOf2(b)-formOf2(a)).slice(0,2);
  const key=T=>real(T).sort((a,b)=>(ovrOf(b)+(formOf2(b)||6.5)*.6)-(ovrOf(a)+(formOf2(a)||6.5)*.6))[0];
  const streaks=[...real(A),...real(B)].filter(id=>S.stats[id]?.streak);
  const cap=k=>k==="A"?m.cap_a:m.cap_b;
  const col=(k,T)=>{const kp=key(T);return `<div class="pv"><div class="pvh">${k==="A"?'<span class="bibdot"></span>':'<span class="nobib"></span>'}<b>${esc(TEAM[k])}</b><span class="num">${k==="A"?avA:avB}</span></div>
    ${recent(T)?(()=>{const r=recent(T);return `<div><span class="eyebrow">Oyuncuların Son Maçları</span><div class="rec"><span class="g">${r.G}G</span><span class="b">${r.B}B</span><span class="m">${r.M}M</span></div><span class="muted pvs">%${Math.round(r.G/r.n*100)} galibiyet</span></div>`})():"<div></div>"}
    ${chem(T)?`<div><span class="eyebrow">Takım Kimyası</span><b class="num pvn">%${chem(T).p}</b></div>`:"<div></div>"}
    ${kp?`<div class="pvk"><span class="eyebrow">Kilit Oyuncu</span><button data-act="open" data-id="${esc(kp)}"><span class="pvkn">${esc(shortName(nameOf(kp)))}</span><span class="pchip">${eposOf(P(kp))}</span></button></div>`:"<div></div>"}
    ${inForm(T).length?`<div><span class="eyebrow">Formda</span>${inForm(T).map(id=>`<div class="small fm"><span>${esc(shortName(nameOf(id)))}</span><b class="num">${fN(formOf2(id))}</b></div>`).join("")}</div>`:"<div></div>"}
    ${cap(k)&&T.includes(cap(k))?`<div class="small"><span class="capi">C</span>${esc(nameOf(cap(k)))}</div>`:"<div></div>"}</div>`};
  const pk="pv_"+m.id,open=S.f[pk];const fav=pA===50?"Denk Maç":`Favori ${esc(TEAM[pA>50?"A":"B"])} · %${Math.max(pA,100-pA)}`;
  if(!open)return `<button class="card pvc" data-act="tog" data-k="${pk}"><span><span class="eyebrow">Maç Önü Raporu</span><b>${fav}</b></span><span class="pvx">Aç ▾</span></button>`;
  return `<section class="card"><button class="pvc in" data-act="tog" data-k="${pk}"><span><span class="eyebrow">Maç Önü Raporu</span><b>${fav}</b></span><span class="pvx">Kapat ▴</span></button>
    ${strengthHtml(A,B,pad7(lineupOf(m,"A"),A),posArr(m,"A"),pad7(lineupOf(m,"B"),B),posArr(m,"B"))}
    <div class="pvbar"><span class="num">%${pA}</span><span class="bar2"><i style="width:${pA}%"></i></span><span class="num">%${100-pA}</span></div>
    <p class="muted small" style="margin-top:-6px;text-align:center">Kağıt üstünde ${pA===50?"iki takım denk":"favori "+esc(TEAM[pA>50?"A":"B"])} · reyting ortalamasına göre</p>
    <div class="pvg">${col("A",A)}${col("B",B)}</div>
    ${streaks.length?`<div class="small"><span class="eyebrow">Seriler</span>${streaks.map(id=>`<div>${S.stats[id].streak.hot?"🔥":"❄️"} ${esc(shortName(nameOf(id)))} · ${esc(S.stats[id].streak.t)}</div>`).join("")}</div>`:""}
    </section>`}

/* ================= Kartlar ================= */
/* 3B · Kartlar: arama, sıralama (Reyting · Son maç ▲▼ · Ad), grup süzgeci, 3 sütun FC kart ızgarası */
function kartListe(){let sort=S.f.sort||"ovr";if((!["ovr","form","mv"].includes(sort)))sort="ovr";const flt=S.filter;const sq=S.f.sqMode?"all":(S.f.sq==="yedek"?"yedek":"as");const q=(S.f.kq||"").trim().toLocaleLowerCase("tr");
  let ps=S.players.filter(p=>(sq==="all"||(sq==="yedek"?!!p.yedek:!p.yedek))&&(flt==="all"||flt==="as"||flt==="yedek"||!flt||GROUP_POS[cardGrp(p)]===flt)&&(!q||p.name.toLocaleLowerCase("tr").includes(q)));
  const ld=p=>S.stats[p.id]?.lastD||0;
  return [...ps].sort((a,b)=>sort==="mv"?mvOf(b.id)-mvOf(a.id)||genOf(b.id)-genOf(a.id):sort==="isim"?a.name.localeCompare(b.name,"tr"):sort==="son"?ld(b)-ld(a)||genOf(b.id)-genOf(a.id):sort==="sona"?ld(a)-ld(b)||genOf(b.id)-genOf(a.id):sort==="form"?(S.stats[b.id]?.form??-1)-(S.stats[a.id]?.form??-1)||genOf(b.id)-genOf(a.id):genOf(b.id)-genOf(a.id))}
function kartGrid(){const ps=kartListe();if(!ps.length)return zBos(zIc("kart",28),S.players.length?(S.f.kq?"Oyuncu Bulunamadı":"Bu Grupta Oyuncu Yok"):"Kadro Boş",S.admin&&!S.players.length?zDug("Oyuncu Ekle","addSheet"):"");
  // 3B (17 Aralık, Mihraç): Kartlar liste olarak
  return `<section class="zkl">${ps.map((p,i)=>{const st=stOf(p);const sx=S.stats[p.id]||{};const r=Math.floor(+ovrOf(p.id)||0);const e=eposOf(p);const ds=sx.games?sx.lastD:null;const mv=typeof mvOf==="function"?mvOf(p.id):null;
    const alt=[EPOS[e]?EPOS[e][1]:e,p.yedek?"Yedek":"",st!=="hazir"&&STATUS[st]?STATUS[st].label:""].filter(Boolean).join(" · ");
    return `<button class="zkl-r${S.me===p.id?" me":""}${UNAVAIL.includes(st)?" out":""}" data-act="open" data-id="${esc(p.id)}" aria-label="${esc(p.name)}, reyting ${r}"><span class="zkl-n num">${i+1}</span>${zAv(p,44)}<span class="zkl-t"><b>${esc(p.name)}</b><small>${esc(alt)}</small></span>${ds!=null&&ds!==0?`<span class="zkl-d num ${ds>0?"up":"dn"}">${ds>0?"▲":"▼"}${fA(ds)}</span>`:""}<span class="zkl-o num fc-${fcSev(r)}">${r}</span></button>`}).join("")}</section>`}

const LIG_SVG=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 3M17 6h3a3 3 0 0 1-3 3M12 13v4M8 20h8M9.5 17h5"/></svg>`;
const isOwner=()=>!!(S.session&&S.session.user&&S.session.user.id==="d8bac3ce-40c8-4ef7-babe-0732872cd273");
// geri tuşu / geri kaydırma: açık pencereyi ya da alt ekranı kapatır
// yeni arayüzde kök Ana'dır: başka her sayfada telefonun geri tuşu için geçmişte bir kayıt tutulur, geri tuşu uygulamanın Geri düğmesi gibi çalışır (18 Aralık kararı)
const ynKokte=()=>S.tab==="mac"&&!S.view&&!S.sheet&&!S.pg&&!S.f.herAc&&!BUD.ac;
function shHist(){try{const on=!!S.sheet||!!S.view||S.tab==="oyun"||(S.loaded&&!!S.session&&!ynKokte());const st=!!(history.state&&history.state.sh);if(shHist.b)return;
  if(on&&!st)history.pushState({sh:1},"");else if(!on&&st){shHist.b=1;shHist.t=Date.now();history.back();setTimeout(()=>{shHist.b=0},500)}}catch(_){}}
// içerik kısalınca kaydırma yeri korunsun diye eklenen boşluk, kullanıcı yukarı kaydırdıkça kırpılır: sayfa son içerikte biter
addEventListener("scroll",()=>{const v=document.getElementById("view");if(!v||!v.style.paddingBottom)return;const ex=document.documentElement.scrollHeight-(scrollY+innerHeight);if(ex<=0)return;
  const pb=parseFloat(v.style.paddingBottom)||0,b0=+v.dataset.pb0||0;const nw=pb-ex;if(nw<=b0)v.style.paddingBottom="";else v.style.paddingBottom=Math.round(nw)+"px"},{passive:true});
// iPhone'da parmakla geri kaydırınca Safari bırakılan anda eski kaydın ekran görüntüsünü (çoğu zaman Ana) üstte tutar; sayfa yeniden boyanana kadar
// görünen bu resimdir ama dokunuşlar alttaki gerçek ekrana gider (21 Aralık: Ana görünürken menü düğmesine basınca alttaki Oyuncular listesinden bir oyuncu açılıyordu).
// Geri adımından sonra birkaç kez görünmez küçük bir değişiklik yapılır: sayfa yeniden boyanır, eski görüntü kalkar, ekranda gerçek sayfa görünür
function popBoya(){try{let el=document.getElementById("popBoya");
  if(!el){el=document.createElement("div");el.id="popBoya";el.setAttribute("aria-hidden","true");el.style.cssText="position:fixed;left:0;bottom:0;width:1px;height:1px;pointer-events:none;z-index:2147483647;background:rgba(0,0,0,.02);contain:strict";document.body.appendChild(el)}
  clearTimeout(popBoya.t);let i=0;const A=[40,120,250,450,700,1000,1400,1900];const adim=()=>{el.style.width=(i%2?1:2)+"px";el.style.transform="translateZ(0) translateX("+(i%2)+"px)";if(++i<A.length)popBoya.t=setTimeout(adim,A[i]-A[i-1])};popBoya.t=setTimeout(adim,A[0])}catch(_){}}
addEventListener("popstate",()=>{S._popT=Date.now();if(shHist.b){shHist.b=0;try{const w="#"+S.tab;if(location.hash!==w&&TABS.some(x=>x[0]===S.tab))history.replaceState(history.state,"",location.pathname+location.search+w)}catch(_){}return}
  if(BUD.ac)buKapat();
  else if(S.sheet){const c=document.querySelector('#modal [data-act="close"]');if(c)c.click();else shHist()}
  else if(S.tab==="oyun"){const c=document.querySelector('.gpg [data-act="duBack"]');if(c)c.click();else pgBack()}
  else if(S.f.herAc){S.f.herAc=0;render(true)}
  else if(S.view&&document.querySelector('#view [data-act="zGeri"],#view [data-act="vBack"]')){document.querySelector('#view [data-act="zGeri"],#view [data-act="vBack"]').click()}
  else if(S.view){const c=document.querySelector('[data-act="back"]');if(c)c.click();else{S.view=null;render(true)}}
  else if((!ynKokte())){const c=document.querySelector('#view [data-act="zGeri"]');if(c)c.click();else if(!navGeri())goTab("mac")}
  popBoya();
  // adres çubuğu bulunulan sekmeyi göstersin (kaydırma eski kaydın adresine dönmüş olabilir)
  setTimeout(()=>{try{const w="#"+S.tab;if(location.hash!==w&&TABS.some(x=>x[0]===S.tab))history.replaceState(history.state,"",location.pathname+location.search+w)}catch(_){}},0)});

function verTxt(){const v=APP_V;if(!/^\d{12}$/.test(v))return"";const d=new Date(Date.UTC(2000+ +v.slice(0,2),+v.slice(2,4)-1,+v.slice(4,6),+v.slice(6,8),+v.slice(8,10)));const p=n=>String(n).padStart(2,"0");return `<p class="vtx">Sürüm ${p(d.getDate())}.${p(d.getMonth()+1)} ${p(d.getHours())}:${p(d.getMinutes())}</p>`}
const trq=t=>String(t||"").toLocaleLowerCase("tr").replace(/[çğıöşü]/g,c=>({ç:"c",ğ:"g",ı:"i",ö:"o",ş:"s",ü:"u"})[c]);
function meFilter(q){q=trq((q||"").trim());const L=$("#meL");if(!L)return;{const sh=document.querySelector("#modal .sheet");if(sh&&!sh.style.minHeight)sh.style.minHeight=sh.offsetHeight+"px"}let any=0;const pg=S.f.mePos||"";
  L.querySelectorAll(".mes").forEach(sc=>{let n=0;sc.querySelectorAll(".mer").forEach(b=>{const ok=(!q||b.dataset.q.includes(q)||b.dataset.q.split(" ").some(w=>w.startsWith(q)))&&(!pg||b.dataset.g===pg);b.hidden=!ok;if(ok)n++});sc.hidden=!n;any+=n});
  const e=L.querySelector(".mee");if(e)e.hidden=!!any}


/* ================= Sezon ================= */
/* Lig: galibiyet 3, beraberlik 1 puan; sadece maç sonu kadrosu sayılır */
const LIG_MIN_MAC=3,LIG_MIN_SONRA=6;
function ligTable(F,avg,yd){F=F||fin();const t={};const s2L=!!F.length&&F.every(s2On);
  for(const m of F){const a=+m.score_a||0,b=+m.score_b||0;
    for(const[side,ids]of[["A",plOf(m,"A")],["B",plOf(m,"B")]]){const my=side==="A"?a:b,op=side==="A"?b:a;const r=my>op?"G":my<op?"M":"B";
      for(const id of ids){const p=P(id);if(!p||p.guest||p.archived||(p.yedek&&!yd))continue;const o=t[id]||(t[id]={id,G:0,B:0,M:0,ag:0,yg:0,f:[],yd:!!p.yedek});o[r]++;o.ag+=my;o.yg+=op;o.f.push(r)}}}
  // yedekler sıralamaya girmez (yd verilirse tabloda silik ve sırasız gösterilmek üzere puanına göre araya eklenir); sezonun 6. maçından sonra 3 maçtan az oynayan yer almaz
  // sıra: puan, ikili averaj, genel averaj, genel reyting
  const ana=(x,y)=>(avg?((y.n>=2)-(x.n>=2))||y.ppm-x.ppm:0)||y.p-x.p;
  const L0=Object.values(t).map(o=>{const n=o.G+o.B+o.M,p=o.G*3+o.B;return{...o,n,p,av:o.ag-o.yg,ppm:n?p/n:0}}).filter(o=>F.length<LIG_MIN_SONRA||o.n>=LIG_MIN_MAC||s2L);
  // 2. Sezondan: kalan maçlarla REG_MIN'e yetişemeyen sıralamaya girmez (yd verilirse tablonun altında "Sıralama dışı")
  if(s2L){const r=regInfo(F);for(const o of L0)if(!o.yd&&o.n+r.kalan<REG_MIN)o.dis=1}
  if(s2L&&!yd)for(let i=L0.length-1;i>=0;i--)if(L0[i].dis)L0.splice(i,1);
  const L=L0.filter(o=>!o.yd&&!o.dis).sort(ana),Y=L0.filter(o=>o.yd||o.dis).sort((x,y)=>ana(x,y)||y.av-x.av||genOf(y.id)-genOf(x.id));
  // ikili averaj: puanı eşit oyuncular birbirine rakip olduğu maçlarda kazandığı eksi kaybettiği en yüksek olan öne geçer (aynı takımdaki maçlar sayılmaz)
  const out=[];for(let i=0;i<L.length;){let j=i+1;while(j<L.length&&!ana(L[i],L[j]))j++;const g=L.slice(i,j);
    if(g.length>1){const S=new Set(g.map(o=>o.id)),h={};for(const o of g)h[o.id]=0;
      for(const m of F){const a=+m.score_a||0,b=+m.score_b||0;const A=plOf(m,"A").filter(id=>S.has(id)),B=plOf(m,"B").filter(id=>S.has(id));
        for(const x of A)for(const y of B){if(a>b){h[x]++;h[y]--}else if(b>a){h[y]++;h[x]--}}}
      for(const o of g)o.ik=h[o.id];g.sort((x,y)=>y.ik-x.ik||y.av-x.av||genOf(y.id)-genOf(x.id))}
    out.push(...g);i=j}
  if(Y.length)for(const y of Y){let k=out.length;while(k>0&&ana(out[k-1],y)>0)k--;out.splice(k,0,y)}
  return out}
/* ================= Yelek Kupası (16 Aralık): 14 as oyuncu, tek eleme, her hafta tek maç hem lig hem kupa =================
   Veri: settings.cup = {v,season,at,nodes:[{id,r,a:{p}|{w},b:{p}|{w}}],order:[node id],res:{id:{mid,sa,pen,hk}}}
   sa: node.a'nın maçtaki tarafı ("A"); pen: berabere maçta penaltıyı kazanan maç tarafı ("A"/"B"); hk: hükmen tur atlayan node tarafı ("a"/"b"). */
const CUP_RN={1:"1. tur",2:"2. tur",3:"Yarı Final",4:"Final"};
const cupOf=sz=>{const c=S.settings&&S.settings.cup;return c&&c.nodes&&(sz==null||+c.season===+sz)?c:null};
const CUP=()=>cupOf(curYr());
const cupN=(c,id)=>c&&c.nodes.find(n=>n.id===id)||null;
const cupMatch=(c,id)=>{const r=c&&c.res&&c.res[id];if(!r||!r.mid)return null;return S.matches.find(x=>x.id===r.mid&&!x.archived)||null};
function cupSide(c,n,k){const s=n&&n[k];if(!s)return null;if(s.p)return s.p;if(s.w)return cupWin(c,s.w);return null}
// eşleşmenin galibi (oyuncu id) ya da null
function cupWinK(c,id){const n=cupN(c,id),r=c&&c.res&&c.res[id];if(!n||!r)return null;if(r.hk)return r.hk;
  const m=cupMatch(c,id);if(!m||m.state!=="bitti"||m.score_a==null)return null;const a=+m.score_a||0,b=+m.score_b||0;
  const ws=a>b?"A":b>a?"B":(r.pen||null);if(!ws)return null;return ws===(r.sa||"A")?"a":"b"}
function cupWin(c,id){const k=cupWinK(c,id);return k?cupSide(c,cupN(c,id),k):null}
const cupBerabere=(c,id)=>{const m=cupMatch(c,id),r=c.res[id];return !!(m&&m.state==="bitti"&&m.score_a!=null&&+m.score_a===+m.score_b&&!r.pen&&!r.hk)};
// sıradaki oynanacak eşleşme: sırada ilk, maçı bağlanmamış, iki tarafı da belli
function cupNext(c){if(!c)return null;for(const id of c.order){const r=c.res[id];if(r&&(r.mid&&cupMatch(c,id)||r.hk))continue;const n=cupN(c,id);if(cupSide(c,n,"a")&&cupSide(c,n,"b"))return n}return null}
const cupOfMid=(c,mid)=>{if(!c||!mid)return null;for(const id of Object.keys(c.res||{}))if(c.res[id].mid===mid)return cupN(c,id);return null};
const cupDone=c=>!!c&&!!cupWin(c,"f");
/* Kupa sonucu ve geçmişi (Lig ve Sezon, 16 Aralık): settings.cup yalnız o sezonun kupasını tutar; yeni kura çekilince biten kupanın
   sonucu yeni kaydın "gecmis" listesine taşınır (sunucu değişmeden). Şampiyon kupayı kazanan kaptan; finali kazanan takımdakiler madalya alır. */
const CUP_SAMP="Yelek Kupası Şampiyonu",CUP_MAD="Kupa Finali Madalyası";
// eşleşmeyi kazanan takımın maçtaki tarafı ("A"/"B") ya da null (hükmen ya da sonuç yok)
function cupWinSide(c,id){const k=cupWinK(c,id),r=c&&c.res&&c.res[id];if(!k||!r||r.hk)return null;const sa=r.sa||"A";return k==="a"?sa:(sa==="A"?"B":"A")}
// kupa maçlarını kazanan takımdaki oyuncular: kaz {id:sayı}, pen [penaltıyla kazanılan maçlardaki oyuncular]
function cupKazananlar(c){const kaz={},pen={};if(!c)return{kaz,pen};
  for(const n of c.nodes){const ws=cupWinSide(c,n.id);const m=ws&&cupMatch(c,n.id);if(!m)continue;const r=c.res[n.id];const pn=+m.score_a===+m.score_b&&!!r.pen;
    for(const id of plOf(m,ws)){if(!P(id)||P(id).guest)continue;kaz[id]=(kaz[id]||0)+1;if(pn)pen[id]=(pen[id]||0)+1}}return{kaz,pen}}
function cupSezonSonuc(c){if(!cupDone(c))return null;const w=cupWin(c,"f"),k=cupWinK(c,"f"),n=cupN(c,"f"),r=c.res.f||{};const l=cupSide(c,n,k==="a"?"b":"a");
  const m=cupMatch(c,"f"),ws=cupWinSide(c,"f");const a=m?+m.score_a||0:0,b=m?+m.score_b||0:0;const K=cupKazananlar(c);
  return{season:+c.season,w,l,mid:m?m.id:null,sk:m?(ws==="B"?[b,a]:[a,b]):null,pen:!!(m&&a===b&&r.pen),hk:!!r.hk,
    kadro:m&&ws?plOf(m,ws).filter(id=>P(id)&&!P(id).guest&&id!==w):[],kaz:K.kaz,penk:K.pen}}
// bütün sezonların kupa sonuçları: kayıtlı geçmiş + bu sezonun biten kupası
function cupGecmisL(){const c=S.settings&&S.settings.cup;if(!c)return[];const L=(c.gecmis||[]).filter(g=>g&&g.w);const cur=cupSezonSonuc(c);
  if(cur&&!L.some(g=>+g.season===cur.season))L.push(cur);return L.sort((x,y)=>x.season-y.season)}
const cupSz=n=>cupGecmisL().find(g=>+g.season===+n)||null;
const cupSkor=g=>g.hk?"Hükmen":g.sk?g.sk[0]+"–"+g.sk[1]:"";
// sezonun kupa finali berabere bitmiş ve penaltı henüz girilmemişse tören bekler (kullanıcı kararı, 16 Aralık)
const cupPenBekle=n=>{const c=cupOf(n);return !!(c&&!cupDone(c)&&c.res.f&&cupBerabere(c,"f"))};
// Türkçe iyelik: Emin'in, Mihraç'ın, Mete'nin, Yunus'un, Gürkan'ın
// kısaltılmış soyadı harfin okunuşuyla çekimlenir: "Yunus D." → "Yunus D.’nin" (de-nin)
const HARF_OKU={b:"be",c:"ce",ç:"çe",d:"de",f:"fe",g:"ge",ğ:"ge",h:"he",j:"je",k:"ka",l:"le",m:"me",n:"ne",p:"pe",r:"re",s:"se",ş:"şe",t:"te",v:"ve",y:"ye",z:"ze",a:"a",e:"e",ı:"ı",i:"i",o:"o",ö:"ö",u:"u",ü:"ü"};
const ekKok=w=>{const k=String(w||"").match(/(?:^|\s)([A-Za-zÇĞİIÖŞÜçğıiöşü])\.$/);return k?(HARF_OKU[k[1].toLocaleLowerCase("tr")]||k[1]):String(w||"")};
// yönelme eki: "Kırmızı’ya", "Yunus’un Takımı’na" (iyelikli ad n kaynaştırmasıyla)
const listeVe=L=>L.length<2?(L[0]||""):L.slice(0,-1).join(", ")+" ve "+L[L.length-1];
function iyelik(w){w=String(w||"");const lw=ekKok(w).toLocaleLowerCase("tr");const V="aeıioöuü";let v="e";for(let i=lw.length-1;i>=0;i--)if(V.includes(lw[i])){v=lw[i];break}
  const e={a:"ın",ı:"ın",e:"in",i:"in",o:"un",u:"un",ö:"ün",ü:"ün"}[v];return w+"’"+(V.includes(lw[lw.length-1])?"n":"")+e}
// "Yunus’ta", "Emin’de"
function bulunma(w){const k=ekKok(w).toLocaleLowerCase("tr");const v=[...k].reverse().find(c=>"aeıioöuü".includes(c))||"e";return w+"’"+(/[fstkçşhp]$/.test(k)?"t":"d")+("aıou".includes(v)?"a":"e")}
const cupTakim=id=>iyelik(firstName(nameOf(id)))+" Takımı";
const rnd=n=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(_){return Math.floor(Math.random()*n)}};
const karistir=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=rnd(i+1);[L[i],L[j]]=[L[j],L[i]]}return L};
// kura: 14 as oyuncu; açık maçın iki kaptanı varsa ilk eşleşme onlar (kullanıcı kararı: 21 Aralık Yunus – Emin)
function cupKura(){const A=asList().map(p=>p.id);if(A.length!==14)return{err:"Kupa için tam 14 as oyuncu gerekir (şu an "+A.length+")"};
  const om=openMatch();let fix=null;if(om&&om.state!=="bitti"&&om.cap_a&&om.cap_b&&A.includes(om.cap_a)&&A.includes(om.cap_b))fix=[om.cap_a,om.cap_b];
  const rest=karistir(A.filter(x=>!fix||!fix.includes(x)));const pairs=[];if(fix)pairs.push(fix);for(let i=0;i<rest.length;i+=2)pairs.push([rest[i],rest[i+1]]);
  const nodes=pairs.map((p,i)=>({id:"r1-"+(i+1),r:1,a:{p:p[0]},b:{p:p[1]}}));const r1=karistir(nodes.map(n=>n.id));const bye=r1[0];
  for(let i=0;i<3;i++)nodes.push({id:"r2-"+(i+1),r:2,a:{w:r1[1+2*i]},b:{w:r1[2+2*i]}});const r2=karistir(["r2-1","r2-2","r2-3"]);
  nodes.push({id:"sf-1",r:3,a:{w:bye},b:{w:r2[0]}},{id:"sf-2",r:3,a:{w:r2[1]},b:{w:r2[2]}},{id:"f",r:4,a:{w:"sf-1"},b:{w:"sf-2"}});
  const order=[...nodes.filter(n=>n.r===1).map(n=>n.id),"r2-1","r2-2","r2-3","sf-1","sf-2","f"];
  const res={};if(fix)res["r1-1"]={mid:om.id,sa:"A"};
  const gecmis=cupGecmisL().filter(g=>+g.season!==curYr());
  return{cup:{v:1,season:curYr(),at:new Date().toISOString(),nodes,order,res,bye,...(gecmis.length?{gecmis}:{})},om:fix?om:null}}
async function cupSave(c,msg){const r=await A("admin_cup_save",{p_cup:c},msg);if(r)S.settings.cup=c;return r}
// A4 Kupa: maç bitince Bu hafta başlığında kupa sonucu (Haberler kalktığı için; kullanıcı kararı 16 Aralık)
function cupSonucSatir(m){const c=CUP();const n=cupOfMid(c,m&&m.id);if(!n||!m||m.state!=="bitti"||m.score_a==null)return"";const r=c.res[n.id]||{};
  const wk=cupWinK(c,n.id);let t;
  if(!wk)t=`Berabere · penaltı sonucu bekleniyor`;
  else{const w=cupSide(c,n,wk);const ek=r.hk?" · hükmen":r.pen&&+m.score_a===+m.score_b?" · penaltılarla":"";t=n.r===4?`Yelek Kupası şampiyonu: ${esc(shortName(nameOf(w)))}${ek}`:`${esc(cupTakim(w))} tur atladı${ek}`}
  return `<button class="mzfin" data-act="tab" data-tab="kupa"><em aria-hidden="true">🏆</em><span><b>Kupa · ${CUP_RN[n.r]}</b>${t}</span><i aria-hidden="true">›</i></button>`}
// maç kartı etiketi
function cupEt(m){const x=cupOfM(m);const n=x&&x.n;return n?`<span class="cupet">${dIcon("kupa","gold",14)}Kupa · ${CUP_RN[n.r]}</span>`:""}
// maçın kupa eşleşmesi, maçın kendi sezonunun kupasından (sonraki sezonda da bulunur)
const cupOfM=m=>{if(!m||!m.id)return null;const c=cupOf(yrOf(m));const n=cupOfMid(c,m.id);return n?{c,n,r:c.res[n.id]||{}}:null};
// kupa sonucu: kim tur atladı, penaltı ya da hükmen
function cupSonuc(m){const x=cupOfM(m);if(!x)return null;const{c,n,r}=x;const rn=CUP_RN[n.r];
  const wk=cupWinK(c,n.id);if(!wk){const bb=m.state==="bitti"&&m.score_a!=null&&+m.score_a===+m.score_b;return{rn,n,t:bb?"penaltı sonucu bekleniyor":"",k:null}}
  const sa=r.sa||"A",ws=wk==="a"?sa:(sa==="A"?"B":"A");const how=r.hk?"hükmen":(m.score_a!=null&&+m.score_a===+m.score_b?"pen.":"");
  return{rn,n,k:ws,w:cupSide(c,n,wk),how,nm:nmOf(m,ws),t:nmOf(m,ws)+" tur atladı"+(how?" · "+how:"")}}
// eşleşme tarafının adı: oyuncu ya da "Mihraç ya da Yasin"
function cupAd(c,n,k){const p=cupSide(c,n,k);if(p)return esc(shortName(nameOf(p)));const s=n[k];return s&&s.w?cupGalibi(c,s.w):"?"}
// belli olmayan taraf: "Mihraç ya da Yasin"; iki taraf da belli değilse "9. hafta galibi"
function cupGalibi(c,id){const n=cupN(c,id);if(!n)return"?";const a=cupSide(c,n,"a"),b=cupSide(c,n,"b");
  return a&&b?esc(firstName(nameOf(a)))+" ya da "+esc(firstName(nameOf(b))):(c.order.indexOf(id)+1)+". hafta galibi"}
// kupa haftasının tarihi: bağlı maçın tarihi, yoksa ilk kupa maçından haftalık sayılır
function cupWkTarih(c,id){const m=cupMatch(c,id);if(m)return m.date;const f0=cupMatch(c,c.order[0]);if(!f0)return null;const d=parseYmd(f0.date);d.setDate(d.getDate()+7*c.order.indexOf(id));
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
// kaydedilmiş kupa penaltısını düzeltme (22 Aralık): sonraki tur maçı oynanmadıysa kazanan değiştirilebilir; yeni kazanan iki dokunuşla kaydolur
function cupPenDuzL(c){if(!S.admin||!c)return[];return c.order.filter(id=>{const m=cupMatch(c,id),r=c.res[id];if(!(m&&m.state==="bitti"&&+m.score_a===+m.score_b&&r.pen&&!r.hk))return false;const d=cupDuz(m,{a:+m.score_a,b:+m.score_b,kp:r.pen==="B"?"A":"B"});return !(d&&d.blok)})}
function cupPenDuzKart(c){const id=S.f.cupPenAc;if(!id||!cupPenDuzL(c).includes(id))return"";const n=cupN(c,id),m=cupMatch(c,id),r=c.res[id];
  const d=cupDuz(m,{a:+m.score_a,b:+m.score_b,kp:r.pen==="B"?"A":"B"});
  return `<section class="yn-pen">${ynEtiket("KUPA · "+CUP_RN[n.r].toLocaleUpperCase("tr")+" · BERABERE "+(+m.score_a)+"–"+(+m.score_b))}<h2>Penaltıları Kim Kazandı?</h2>${d?`<p>Kazanan değişirse ${esc(fmtShort(d.dm.date))} maçının adı ve kaptanı da güncellenir${d.dm.state==="takim"?", kadrosu yeniden kurulur":""}.</p>`:""}<div class="yn-dg">${["A","B"].map(k=>r.pen===k?`<button class="yn-d yn-d-sec" disabled aria-pressed="true">${esc(nmOf(m,k))}</button>`:`<button class="yn-d ${S.f.cupPenOk===id+k?"yn-d-ana":"yn-d-gri"}" data-act="cupPen" data-id="${esc(id)}" data-v="${k}">${S.f.cupPenOk===id+k?"Emin misin?":esc(nmOf(m,k))}</button>`).join("")}</div><button class="yn-pen-v" data-act="cupPenAc" data-id="">Vazgeç</button></section>`}
function cupPenKart(c){if(!S.admin||!c)return"";const L=c.order.filter(id=>cupBerabere(c,id));if(!L.length)return"";
  return L.map(id=>{const n=cupN(c,id),m=cupMatch(c,id);return `<section class="yn-pen">${ynEtiket("KUPA · "+CUP_RN[n.r].toLocaleUpperCase("tr")+" · BERABERE "+(+m.score_a)+"–"+(+m.score_b))}<h2>Penaltıları Kim Kazandı?</h2><div class="yn-dg">${["A","B"].map(k=>`<button class="yn-d ${S.f.cupPenOk===id+k?"yn-d-ana":"yn-d-gri"}" data-act="cupPen" data-id="${esc(id)}" data-v="${k}">${S.f.cupPenOk===id+k?"Emin misin?":esc(nmOf(m,k))}</button>`).join("")}</div></section>`}).join("");// yeni dilde penaltı kartı
  return L.map(id=>{const n=cupN(c,id),m=cupMatch(c,id);return `<section class="card cupk"><div class="eyebrow">Kupa · ${CUP_RN[n.r]} · berabere ${+m.score_a}–${+m.score_b}</div><h3 style="margin:4px 0 10px">Penaltıları Kim Kazandı?</h3><div class="grid2">${["A","B"].map(k=>`<button class="btn" data-act="cupPen" data-id="${esc(id)}" data-v="${k}">${esc(nmOf(m,k))}</button>`).join("")}</div></section>`}).join("")}
// kupa maçının kaptanları (maç tarafına göre) · kupa maçı değilse null
function cupKap(mid){const c=CUP(),n=cupOfMid(c,mid);if(!n)return null;const sa=(c.res[n.id].sa||"A")==="A";return{A:cupSide(c,n,sa?"a":"b"),B:cupSide(c,n,sa?"b":"a"),n}}
// ertelemede yer değiştirilecek eşleşme: aynı turda, maçı bağlanmamış, iki tarafı belli
function cupErtY(c,id){const n0=cupN(c,id);const i0=c.order.indexOf(id);return c.order.slice(i0+1).find(x=>{const n=cupN(c,x);return n.r===n0.r&&!c.res[x]&&cupSide(c,n,"a")&&cupSide(c,n,"b")})||null}
// kaptan gelemiyor: turda eşleşme varsa ertele, yoksa hükmen (gelen kaptan tur atlar; ikisi de yoksa ikisi de seçilebilir)
function cupErtBtn(c,id,yok,kisa){const M=esc(id);if(cupErtY(c,id))return `<button class="${("yw-ert"+(yok?" on":""))}" data-act="cupErt" data-id="${M}">${S.f.cupErt===id?(cupMatch(c,id)?.state==="takim"?"Ertele · Tahminler İade":"Emin misin? Ertele"):kisa?"Ertele":"Kaptan Gelemiyor · Ertele"}</button>`;
  const n=cupN(c,id);let ks=["a","b"].filter(k=>!(yok||[]).includes(cupSide(c,n,k)));if(!ks.length)ks=["a","b"];
  return ks.map(k=>{const on=S.f.cupHk===id+":"+k;return `<button class="btn sm${on?" danger":" ghost"}" data-act="cupHk" data-id="${M}" data-v="${k}">${on?"Emin misin? ":""}Hükmen: ${esc(shortName(nameOf(cupSide(c,n,k))))} tur atlar</button>`}).join("")}
// kadro aşamasında kaptan işaretli değil ya da oynayamaz
function cupEksik(m){const k=m&&m.state==="kayit"&&cupKap(m.id);if(!k)return[];const rs=m.rsvp||{};return[k.A,k.B].filter(x=>x&&(rs[x]!=="g"||UNAVAIL.includes(stOf(P(x)))))}
function cupKadroUyari(m){const L=cupEksik(m);if(!L.length||!S.admin)return"";const c=CUP(),n=cupOfMid(c,m.id);
  const ne=x=>{const st=stOf(P(x));return esc(shortName(nameOf(x)))+(UNAVAIL.includes(st)?" oynayamaz ("+STATUS[st].label+")":" seçili değil")};
  const y=cupErtY(c,n.id);
  return `<section class="yn-pen">${ynEtiket("KUPA · "+CUP_RN[n.r].toLocaleUpperCase("tr"))}<h2>${L.map(ne).join(" · ")}</h2><p>${y?"Kaptan gelemezse eşleşme sonraki haftaya kalır, bu hafta turdaki sıradaki eşleşme oynanır.":"Turda başka eşleşme kalmadı. Kaptan gelemezse rakibi hükmen tur atlar; bu haftanın maçı kupasız lig maçı olur."}</p>${cupErtBtn(c,n.id,L)}</section>`;
  return `<section class="card cupk"><div class="eyebrow">Kupa · ${CUP_RN[n.r]}</div><h3 style="margin:4px 0 6px">${L.map(ne).join(" · ")}</h3><p class="muted small" style="margin:0 0 10px">${y?"Kaptan gelemezse eşleşme sonraki haftaya kalır, bu hafta turdaki sıradaki eşleşme oynanır.":"Turda başka eşleşme kalmadı. Kaptan gelemezse rakibi hükmen tur atlar; bu haftanın maçı kupasız lig maçı olur."}</p><div class="row">${cupErtBtn(c,n.id,L)}</div></section>`}
// skor düzeltmesi tur atlayanı değiştiriyor mu? {blok} sonraki tur maçı oynandı · {dep,dm,k,yeni} açılmış maç güncellenecek
function cupDuz(m,sd){const c=CUP(),n=cupOfMid(c,m&&m.id);if(!n||m.state!=="bitti")return null;const r=c.res[n.id];if(r.hk)return null;
  const ws=sd.a>sd.b?"A":sd.b>sd.a?"B":(sd.kp||null);const nk=ws?(ws===(r.sa||"A")?"a":"b"):null;const ok=cupWinK(c,n.id);if(!nk||nk===ok)return null;
  const dep=c.nodes.find(x=>(x.a&&x.a.w===n.id)||(x.b&&x.b.w===n.id));const dm=dep&&cupMatch(c,dep.id);if(!dm)return null;
  return dm.state==="bitti"?{blok:true,dm}:{dep,dm,k:dep.a.w===n.id?"a":"b",yeni:cupSide(c,n,nk)}}
// maç kaydedildikten sonra kupa: penaltı ve (gerekirse) açılmış sonraki tur maçı
async function cupFin(mid,sd,cd){const c=CUP(),n=cupOfMid(c,mid);if(!n)return;const r=c.res[n.id];const pen=sd.a===sd.b?(sd.kp||null):null;
  if((r.pen||null)!==pen){const c2=JSON.parse(JSON.stringify(c));if(pen)c2.res[n.id].pen=pen;else delete c2.res[n.id].pen;await cupSave(c2)}
  if(cd&&cd.dm&&!cd.blok){const c3=CUP();const sa=(c3.res[cd.dep.id].sa||"A")==="A";const sp=k=>k===cd.k?cd.yeni:cupSide(c3,cd.dep,k);const pa=sp(sa?"a":"b"),pb=sp(sa?"b":"a");
    await A("admin_set_names",{p_id:cd.dm.id,p_a:cupTakim(pa),p_b:cupTakim(pb)});await A("admin_set_captains",{p_id:cd.dm.id,p_cap_a:pa,p_cap_b:pb});
    if(cd.dm.state==="takim")await A("admin_set_state",{p_id:cd.dm.id,p_state:"kayit"});
    toast("Kupa: "+shortName(nameOf(cd.yeni))+" tur atladı · "+fmtShort(cd.dm.date)+" maçı güncellendi"+(cd.dm.state==="takim"?", kadroyu yeniden kur":""))}}
// yeni sezon, henüz maç yok: listeler boş görünmesin, as oyuncular alfabetik ve verisiz (kullanıcı isteği, 16 Aralık)
const asList=()=>S.players.filter(p=>!p.guest&&!p.archived&&!p.yedek).sort((a,b)=>a.name.localeCompare(b.name,"tr"));
const bosSez=F=>!F.length&&selYr()!=="all"&&+selYr()>1;

/* ================= Puanlama ================= */
function viewKurallar(){// 22 Aralık (Mihraç): beş kısa başlık; hesap değişirse buradaki cümle de güncellenir
  const n=NOTE;const row=(a,b)=>`<p class="yk-kr${/^[+−]/.test(b)?" n":""}"><b>${a}</b><span>${/^[+−]/.test(b)?b:b.charAt(0).toLocaleUpperCase("tr")+b.slice(1)+"."}</span></p>`;const f=x=>x>0?"+"+fN(x):x<0?"−"+fN(-x):"0";
  const D=(t,L)=>`<details class="card rdet"><summary><h2>${t}</h2></summary><div>${L.map(x=>row(x[0],x[1])).join("")}</div></details>`;
  return D("Maç Notu",[
    ["Neye Göre?","oylama, gol ve asist, sonuç, saha verisi, yenilen gol"],
    ["Gol ve Asist","forvet için beklenen iş, defans ve kaleci için daha değerli"],
    ["Yenilen Gol","yalnız kaleci, defans ve ön liberoyu etkiler"],
    ["Saha Verisi","herkes kendi mevkisindekilerle kıyaslanır"],
    ["Maçın Adamı",f(n.motm)],["Fiyasko",f(n.fiy)],["Kendi Kalesine Gol",f(n.kk)],
    ["Orta Not","maçın ortasındaki oyuncu "+fN(n.orta)+" alır"]])
  +D("Oylama",[
    ["Ne Zaman?","skor girilince açılır, herkes oy verince kapanır"],
    ["Nasıl?","kendin hariç herkese Çok İyi, İyi, Orta ya da Kötü; en çok 3 Çok İyi, 3 Kötü"],
    ["Az Oy","6 kişiden az oy verirse oylama sayılmaz"],
    ["Gizlilik","kimin ne verdiğini yalnız yönetici görür"]])
  +D("Reyting",[
    ["Yükselir","notun maçın ortalamasını geçerse"],
    ["Düşer","notun maçın ortalamasının altında kalırsa"],
    ["Sınır","bir maçta en fazla ±"+fN(n.katMax)],
    ["Beklenti","reytingi yüksek olandan daha yüksek not beklenir"],
    ["Oynamayan","reytingi değişmez"]])
  +D("Kadro ve Kupa",[
    ["Kadroyu Kim Kurar?","sistem; yönetici oynayacak "+CAP+" kişiyi seçer"],
    ["Ne Zaman?","yöneticinin seçtiği gün ve saatte, seçmezse çarşamba "+KD_SAAT],
    ["Denge","reyting, maç notları ve saha verisi; oyuncular mevki mevki eşlenir"],
    ["Kupa","14 as oyuncu, tek eleme; her hafta iki kaptan karşılaşır"],
    ["Kupada Beraberlik","penaltıları kazanan tur atlar"],
    ["Kaptan Gelemezse","eşleşme sonraki haftaya kayar"]])
  +D("Sezon ve Ödüller",[
    ["Sezon",sLen()+" maç; galibiyet 3, beraberlik 1 puan"],
    ["Puan Eşitliği","ikili averaj, averaj, reyting"],
    ["Sıralamaya Girmek","en az "+REG_MIN+" maç"],
    ["Şampiyon","puan durumunun birincisi"],
    ["Gol ve Asist Kralı","eşitlikte çok maç oynayan önde"],
    ["Sezonun Oyuncusu","maç notu kendi mevkisinin ortalamasını en çok geçen"],
    ["Mevki Ödülleri","mevkisinde maç notu ortalaması en yüksek olan"],
    ["Yedekler","ödüllere ve sıralamaya girmez"]])}

/* ================= Ayarlar ================= */
/* ===== Giriş, takım üyeliği ve vitrin ===== */
const AUTH={sb:null,ready:false,lib:null};
/* açılışta kayıtlı oturumu kütüphaneyi beklemeden kullan; ayrıca son iyi oturumun yedeğini tut */
function storedSession(){try{const raw=localStorage.getItem("y_auth");if(!raw)return null;const j=JSON.parse(raw);const ses=j&&(j.currentSession||j);return ses&&ses.access_token?ses:null}catch(_){return null}}
function sessionBackup(ses){try{if(ses&&ses.refresh_token)localStorage.setItem("y_auth_bk",JSON.stringify({access_token:ses.access_token,refresh_token:ses.refresh_token,user:ses.user,at:Date.now()}))}catch(_){}}
{const ss=storedSession();if(ss&&ss.expires_at&&ss.expires_at*1000>Date.now()+60e3)S.session=ss;else if(ss)S.sessionStale=ss}
const authHdr=()=>S.session?.access_token?{Authorization:"Bearer "+S.session.access_token}:{};
const SBJS="vendor/supabase-2.117.3.js";
const authLib=()=>AUTH.lib||(AUTH.lib=new Promise((ok,no)=>{if(window.supabase)return ok(window.supabase);const s=document.createElement("script");s.src=SBJS;s.onload=()=>ok(window.supabase);s.onerror=()=>{AUTH.lib=null;no(new Error("lib"))};document.head.appendChild(s)}));
// hesap oturumu yoksa (saklı oturum da yoksa) önbellekteki üyelik geçmez: çıkış yapmış biri uygulamayı görmesin
/* topluluk: engelleme, şikâyet, uygunsuz kelime süzgeci */
const isBlk=p=>!!(p&&S.mem&&(S.mem.blocks||[]).includes(p));
const KFR=/(^|[^\p{L}])((?:amına|amina|amcık|amcik|siktir|sikeyim|sikerim|sikik|sikim|sikiş|orospu|oruspu|yarrak|yarak|pezevenk|kahpe|ibne|gavat|puşt|şerefsiz)[\p{L}]{0,6}|amk|aq|piç|piçler|piçlik|göt|götü|götün|götveren|götlek)(?![\p{L}])/giu;
const kfrOn=()=>LS.get("y_kfr")!=="0";
const temiz=t=>{t=String(t??"");return kfrOn()?t.replace(KFR,(m,a,w)=>a+w[0]+"*".repeat(Math.max(2,w.length-1))):t};
const REPW=["Hakaret ya da Küfür","Taciz ya da Zorbalık","Uygunsuz Fotoğraf ya da İçerik","Diğer"];
const repBtns=(k,ref,pid,snap)=>`<span class="rpq">Neden Şikâyet Ediyorsun?</span>${REPW.map(w=>`<button class="kbkeep" data-act="repSend" data-k="${k}" data-ref="${esc(ref)}" data-id="${esc(pid)}" data-s="${esc(String(snap||"").slice(0,200))}" data-v="${esc(w)}">${w}</button>`).join("")}<button class="kbkeep" data-act="repAsk" data-v="">Vazgeç</button>`;
function modPatch(){const t=S.sheet&&S.sheet.type;if(t==="oda")odaPatch();else if(t==="betCom")betComPatch();else render(true)}
const isMember=()=>!!(S.mem&&S.mem.status==="onayli"&&(S.session||S.sessionStale));
const gated=()=>TID===0||(!!S.gate&&!isMember()&&!S.fol);
async function authInit(){
  LS.del("y_davet");const need=LS.get("y_auth")||/[?&]code=/.test(location.search)||S.gate;
  if(!need){AUTH.ready=true;return}
  await authStart()}
async function authStart(){
  if(AUTH.sb)return AUTH.sb;
  let lib;try{lib=await authLib()}catch(_){AUTH.fail=(AUTH.fail||0)+1;if(AUTH.fail===1)toast("Giriş servisi yüklenemedi, bağlantını kontrol et");if(AUTH.fail<4)setTimeout(()=>authStart().then(()=>render(true)),3000*AUTH.fail);return null}
  AUTH.sb=lib.createClient(SB_URL,SB_KEY,{auth:{flowType:"pkce",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true,storageKey:"y_auth"}});
  try{const{data}=await AUTH.sb.auth.getSession();S.session=data.session||null}catch(_){S.session=S.session||null}
  if(!S.session)await sessionRestore();
  if(S.session)sessionBackup(S.session);
  AUTH.sb.auth.onAuthStateChange(async(ev,ses)=>{
    if(ses)sessionBackup(ses);
    if(ev==="SIGNED_OUT"&&!AUTH.byUser&&await sessionRestore())return;// kullanıcı çıkmadıysa sessizce geri dön
    const was=S.session?.user?.id;S.session=ses||null;if((ses?.user?.id||null)!==(was||null))afterAuth()});
  if(/[?&]code=/.test(location.search))history.replaceState(history.state,"",location.pathname+location.hash);
  await afterAuth();AUTH.ready=true;return AUTH.sb}
async function sessionRestore(){if(AUTH.restoring)return false;let bk=null;try{bk=JSON.parse(localStorage.getItem("y_auth_bk")||"null")}catch(_){}
  if(!bk||!bk.refresh_token||!AUTH.sb)return false;AUTH.restoring=true;
  try{for(let i=0;i<3;i++){if(navigator.onLine===false)await new Promise(r=>{const f=()=>{removeEventListener("online",f);r()};addEventListener("online",f);setTimeout(f,15e3)});
      const{data,error}=await AUTH.sb.auth.setSession({access_token:bk.access_token,refresh_token:bk.refresh_token});
      if(data&&data.session){S.session=data.session;sessionBackup(data.session);return true}
      if(error&&/invalid|revoked|not found|already used/i.test(error.message||"")){LS.del("y_auth_bk");return false}
      await new Promise(r=>setTimeout(r,1500*(i+1)))}}catch(_){}finally{AUTH.restoring=false}return false}
async function afterAuth(){
  const prevMem=S.mem;S.mem=null;if(!S.session)S.sessionStale=null;
  if(S.session){
    try{S.mem=await rpc("my_membership",{});try{const c=JSON.parse(localStorage.getItem("y_cache")||"null");if(c){c.mem=S.mem;localStorage.setItem("y_cache",JSON.stringify(c))}}catch(_){}}catch(_){S.mem=prevMem}
    if(isMember()){if(S.mem.player_id){S.me=S.mem.player_id;LS.set("y_me",S.me)}setTimeout(betPrefetch,400);rpc("push_prefs_get",{}).then(r=>{if(r&&r.ok){PUSH.off=r.off||[];PUSH.quiet=!!r.quiet;if(S.tab==="ben")render(true)}PUSH.cihaz=r&&r.cihaz!=null?+r.cihaz:-1;buTasi()}).catch(()=>{PUSH.cihaz=-1;buTasi()});
      if(S.mem.role==="yonetici"){S.admin=true;S.pin=S.pin||"";setTimeout(notesSync,1500)}
      }// 3B: karşılama penceresi kendiliğinden açılmaz
    if(S.sheet&&S.sheet.type==="login")S.sheet=null;
    S.fol=false;if(TID>0&&!isMember()){try{if(LS.get("y_folnext")===String(TID)){LS.del("y_folnext");await rpc("follow_set",{p_team:TID,p_on:true})}S.follows=await rpc("my_follows",{});S.fol=(S.follows||[]).some(t=>t.id===TID)&&LS.get("y_kat")!==String(TID)}catch(_){}}
    if(!isMember()&&!S.fol&&(TID===0||!LS.get("y_team"))&&!(S.mem&&S.mem.status==="bekliyor")){try{S.myTeams=await rpc("my_teams",{})}catch(_){S.myTeams=null}
      const ok=(S.myTeams||[]).find(t=>t.status==="onayli")||(S.myTeams||[])[0];
      if(ok&&ok.id!==TID){teamGo(ok.id,ok.slug);return}
      if(!ok&&TID!==0&&!LS.get("y_team")){TID=0;LS.set("y_team","0");S.mem=null}}
    if(TID>0)LS.set("y_team",String(TID));
    if(S.vit&&S.vit.anon)S.vit=null;if(TID>0&&S.gate&&!isMember()&&!S.fol&&!S.vit)vitrinLoad()}
  else S.admin=false;
  await load(true);render(true)}
/* Instagram, Facebook, TikTok gibi uygulamaların içindeki tarayıcıda Google girişi engelleniyor: önce gerçek tarayıcıya gönder */
const inApp=()=>/Instagram|FBAN|FBAV|FB_IAB|FBIOS|musical_ly|BytedanceWebview|TikTok|Snapchat|LinkedInApp|Twitter|Line\/|; wv\)/i.test(navigator.userAgent||"");
const curLink=()=>TID>0&&S.settings.slug?teamLink(LS.get("y_int")==="katil"):APPL;
const extLink=u=>{const x=u.replace(/^https?:\/\//,"");return isIOS()?"x-safari-https://"+x:"intent://"+x+"#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url="+encodeURIComponent(u)+";end"};
const inAppName=()=>{const u=navigator.userAgent||"";return /Instagram/i.test(u)?"Instagram":/FBAN|FBAV|FB_IAB|FBIOS/i.test(u)?"Facebook":/musical_ly|Bytedance|TikTok/i.test(u)?"TikTok":/Snapchat/i.test(u)?"Snapchat":/Twitter/i.test(u)?"X":/LinkedIn/i.test(u)?"LinkedIn":"Bu uygulama"};
const brName=()=>isIOS()?"Safari":"Chrome";
async function signIn(provider){if(inApp()){S.sheet={type:"inapp"};render(true);return}
  const sb=await authStart();if(!sb)return;
  const{error}=await sb.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+location.pathname}});
  if(error)toast(provider==="apple"?"Apple ile giriş şu an açık değil":"Google ile giriş şu an açık değil")}
async function signOut(){AUTH.byUser=true;LS.del("y_auth_bk");if(AUTH.sb){try{await AUTH.sb.auth.signOut()}catch(_){}}S.session=null;S.mem=null;S.admin=false;S.fol=false;S.sheet=null;S.view=null;S.f.setp="";S.f.leave=0;S.tab="mac";cacheClear();LS.del("y_me");S.me="";render(true);window.scrollTo(0,0);load(true)}
const G_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2-1.9 3.2-4.7 3.2-8.3z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.7 14c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2a11 11 0 0 0 0 9.9z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7l3.7 2.9C6.6 7.3 9.1 5.4 12 5.4z"/></svg>';
// e-posta koduyla giriş: Supabase e-posta (SMTP) ayarı yapılınca true yapılır
const OTP_ON=true;
const SVG_WAIT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10M7 21h10M8 3c0 4 8 5 8 9s-8 5-8 9M16 3c0 4-8 5-8 9s8 5 8 9"/></svg>';
// başka hesaba bağlı kartlar listede görünmez (yönetici onaylayamıyordu)
const kartBagli=id=>{if(!S.session)return false;if(!S.vit){vitrinLoad();return false}return (S.vit.bagli||[]).includes(id)};
function claimList(){const g=S.gate&&!isMember();if(g){if(!S.vit){vitrinLoad();return[]}return(S.vit.players||[]).filter(p=>!kartBagli(p.id)).map(p=>({id:p.id,n:p.n}))}return S.players.filter(p=>!kartBagli(p.id)).map(p=>({id:p.id,n:p.name}))}
function tnCard(name,ep,alt,age){const pos=GROUP_POS[EPOS[ep]?.[0]]||"Orta saha";const a={};for(const[k,,,subs]of attrSet(pos))for(const[sk]of subs)a[k+"_"+sk]=65;
  return{name,epos:ep,alt:alt&&alt!==ep?alt:"",age,attrs:cleanAttrs(pos,a)}}
function newCardForm(){const c=S.f.nc||(S.f.nc={name:"",epos:"MO",alt:"",age:""});
  return `<div class="ncf hzf"><label class="f" for="ncName">Ad Soyad<input id="ncName" type="text" maxlength="40" autocomplete="name" data-bind="nc.name" value="${esc(c.name)}" placeholder="Adın ve soyadın"></label>
    <div class="grid2"><label class="f" for="ncPos">Mevki${ykPos("nc.epos",c.epos)}</label><label class="f" for="ncAlt">Alternatif mevki${ykPos("nc.alt",c.alt,true,c.epos)}</label></div>
    <label class="f" for="ncAge">Yaş<input id="ncAge" type="number" inputmode="numeric" min="13" max="80" data-bind="nc.age" value="${esc(c.age)}" placeholder="Yaşın"></label>
    <div class="hz-dug">${zDug("Kart İsteği Gönder","ncReq","","ana")}</div></div>`}
function pickRows(){const L=claimList().slice().sort((a,b)=>a.n.localeCompare(b.n,"tr"));const q=trq(S.f.clq||"");const v=S.f.claim||"";
  if(!L.length)return `<p class="fpe">Oyuncular yükleniyor…</p>`;const R=q?L.filter(p=>trq(p.n).includes(q)):L;
  if(!R.length)return `<p class="fpe">Bu adla kart yok.</p>`;
  return `<div class="zcip hz-cip">${R.map(p=>`<button type="button" class="zcp${p.id===v?" on":""}" data-act="pick" data-id="${esc(p.id)}" aria-pressed="${p.id===v}">${zAv({id:p.id,name:p.n},28)}<span>${esc(p.n)}</span></button>`).join("")}</div>`}
function pickBox(btn){const n=claimList().length;
  return `${n>8?`<input type="text" id="clQ" class="hz-ara" enterkeyhint="search" value="${esc(S.f.clq||"")}" placeholder="Adını ara" autocomplete="off" aria-label="Kart ara">`:""}<div id="clR">${pickRows()}</div><div class="hz-dug">${zDug(btn,"joinReq",S.f.claim?"":" disabled","ana")}</div>`}
const flFoot=(del)=>S.session?`<div class="hz-ayak"><span>${esc(S.session.user?.email||"")}</span><button class="zlnk" data-act="signOut">Çıkış Yap</button>${del?'<button class="zlnk hz-red" data-act="delAcc">Hesabı Sil</button>':""}</div>`:"";
/* 3B · Hesap: giriş, karşılama, katılma, Takımlarım, Hesap */
function hzBekle(){const cl=S.mem.claim,nc=S.mem.new_card;const nm=cl?(claimList().find(p=>p.id===cl)||{}).n:nc?nc.name:"";
  return zBlok("acik",`<div class="hz-bek"><span class="hz-bi">${SVG_WAIT}</span><b>İsteğin Yöneticide</b>${nm?`<small>${esc(nm)} · ${cl?"seçtiğin kart":"yeni kart"}</small>`:""}</div>${waitPush()}`)
    +(S.f.chg?zKart(`<b class="zk-b">Hangisi Sensin?</b>${pickBox("Seçimi Güncelle")}`)+`<button class="zlnk hz-lnk" data-act="tog" data-k="chg">Vazgeç</button>`:`<button class="zlnk hz-lnk" data-act="tog" data-k="chg">Yanlış Kart mı? Değiştir</button>`)}
/* takımlar */
async function teamsLoad(){if(!S.session)return;try{S.myTeams=await rpc("my_teams",{})}catch(_){S.myTeams=[]}render(true)}
function teamGo(id,slug){cacheClear();LS.set("y_team",String(id));LS.del("y_me");location.href=location.pathname}
function myTeamsList(){if(!S.session)return"";if(!S.myTeams){teamsLoad();return""}const L=S.myTeams.filter(t=>t.id!==TID);if(!L.length)return"";
  return `<section class="zliste hz-mtl">${L.map(t=>{const w=t.status==="takim_onay";return zSatir({ic:zAv({id:"t"+t.id,name:t.name},40,4),t:esc(t.name),alt:w?"Takım onayı bekliyor · genelde 1 gün":t.status==="bekliyor"?"Onay Bekliyor":t.role==="yonetici"?"Oyuncu · Yönetici":"Oyuncu",act:w?"":"teamGo",at:w?"":` data-id="${t.id}" data-v="${esc(t.slug||"")}"`})}).join("")}</section>`}
const FTABS=["mac","gecmis","lig","kupa","kartlar","takimlar"],FBLOCK=["open","viewm","seasonStory","story","stDetail","cmpOpen","pmOpen","tab"];
async function hubLoad(){let r=null;try{r=await rpc("teams_hub",{})}catch(_){}S.hub={mine:(r&&r.mine)||[],all:(r&&r.all)||[]};render(true)}
const HTAG={yonetici:"Yönetici",uye:"Üye",bekliyor:"Onay Bekliyor",takim_onay:"Takım Onayı Bekliyor",takip:"Takip"};
function hubResults(){const H=S.hub||{all:[]};const mine=new Map((H.mine||[]).map(t=>[t.id,t]));const q=trq(S.f.hq||"");
  const L=q?H.all.filter(t=>trq(t.name).includes(q)):H.all.filter(t=>!mine.has(t.id)).slice(0,8);
  if(!L.length)return `<p class="muted small hube">${q?"Bu adla takım yok.":"Şimdilik başka takım yok."}</p>`;
  return L.map(t=>{const m=mine.get(t.id);const btn=m&&m.tag!=="takip"?`<span class="htag">${HTAG[m.tag]||""}</span>`:`<span class="hbt"><button class="btn sm primary" data-act="hubJoin" data-id="${t.id}" data-v="${esc(t.slug||"")}">Katıl</button>${t.followable&&!m?`<button class="btn sm" data-act="folSet" data-id="${t.id}" data-v="1">Sadece Takip</button>`:""}</span>`;
    return `<div class="hrow"><span class="seti">${SI.grup}</span><span class="setx"><b>${esc(t.name)}</b><small>${t.field?esc(t.field)+" · ":""}${t.players} oyuncu</small></span>${btn}</div>`}).join("")}
function memCard(){if(!S.session)return zBlok("sari",`<div class="zoy"><span><b>Hesabınla Giriş Yap</b></span>${zDug("Giriş Yap","loginSheet","","koyu")}</div>`,"hz-mc");
  const st=S.mem?.status||"yok";
  if(st==="bekliyor")return hzBekle()+flFoot();
  if(st==="reddedildi")return zBlok("gri",`<div class="hz-bek"><span class="hz-bi">${ICON.x}</span><b>İsteğin Onaylanmadı</b></div>`)+flFoot();
  if(st==="yok")return zKart(S.f.ncOpen?`<b class="zk-b">Yeni Kart İste</b>${newCardForm()}`:`<b class="zk-b">${esc(S.settings.group_name||"Takım")} takımına katıl</b>${pickBox("Katılma İsteği Gönder")}`,"hz-mc")
    +`<button class="zlnk hz-lnk" data-act="tog" data-k="ncOpen">${S.f.ncOpen?"Listeden Kartımı Seçeyim":"Kartım Listede Yok"}</button><div class="hz-dug">${zDug("Kendi Takımını Kur","teamNew","","koyu")}</div>${myTeamsList()}${flFoot()}`;
  return ""}

/* yönetici: üyeler */
async function memLoad(){const a=await A("admin_members",{});S.memList=a?.rows||[];render(true)}

/* vitrin: giriş yapmamış ziyaretçiye görünen sayfa */
async function vitrinLoad(){if(vitrinLoad.b)return;vitrinLoad.b=1;try{S.vit=await rpc("vitrin",{})}catch(_){S.vit=null;setTimeout(()=>{vitrinLoad.b=0},30000);render(true);return}vitrinLoad.b=0;render(true)}
async function tcardLoad(){try{S.tcard=await rpc("team_card",{})}catch(_){S.tcard=null}render(true)}
function ldBind(){const sc=document.getElementById("ldx");if(!sc||sc._b)return;sc._b=1;const ds=sc.nextElementSibling;if(!ds||!ds.classList.contains("ldd"))return;
  sc.addEventListener("scroll",()=>{const w=sc.firstElementChild?sc.firstElementChild.offsetWidth+12:1;const i=Math.round(sc.scrollLeft/w);[...ds.children].forEach((d,j)=>d.classList.toggle("on",j===i))},{passive:true})}
function onbBind(){const sc=document.getElementById("onbSc");if(!sc||sc._b)return;sc._b=1;
  sc.addEventListener("scroll",()=>{const i=Math.round(sc.scrollLeft/sc.clientWidth);document.querySelectorAll("#onbD button").forEach((b,j)=>b.classList.toggle("on",j===i))},{passive:true})}

/* bildirimler (web push) */
const PUSH={st:"?"};
const pushOk=()=>"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window;
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
/* kurulum: Android'de tek dokunuşla ekleme */
let BIP=null;const kurAcik=()=>!!S.sheet&&(S.sheet.type==="kur"||S.sheet.type==="hos");
addEventListener("beforeinstallprompt",e=>{e.preventDefault();BIP=e;if(kurAcik()||S.f.setp==="tel")render(true)});
addEventListener("appinstalled",()=>{BIP=null;if(S.sheet&&S.sheet.type==="kur")S.sheet=null;render(true)});
const kurBtn=()=>BIP?`<button class="btn sm primary" data-act="kurEkle">Ana Ekrana Ekle</button>`:"";
const kurMobil=()=>isIOS()||/Android/i.test(navigator.userAgent);
async function pushInit(){if(!("serviceWorker"in navigator)){PUSH.st="yok";return}
  try{PUSH.reg=await navigator.serviceWorker.register("sw.js")}catch(_){PUSH.st="yok";return}
  await pushCheck()}
async function pushCheck(){if(!pushOk()){PUSH.st=isIOS()&&!isStandalone()?"ios":"yok";return}
  if(Notification.permission==="denied"){PUSH.st="red";return}
  try{const r=PUSH.reg||await navigator.serviceWorker.ready;const sub=await r.pushManager.getSubscription();PUSH.st=sub?"acik":"kapali"}catch(_){PUSH.st="kapali"}}
const b64u=s=>{s=s.replace(/-/g,"+").replace(/_/g,"/");const r=atob(s+"===".slice((s.length+3)%4));return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function pushOn(){if(PUSH.st==="ios"){S.f.setp="tel";S.tab="ben";render(true);toast("Önce uygulamayı ana ekrana ekle");return}
  if(!pushOk())return toast("Bu tarayıcı bildirim desteklemiyor");
  PUSH.busy=true;render(true);
  try{const perm=await Notification.requestPermission();if(perm!=="granted"){PUSH.st=perm==="denied"?"red":"kapali";if(!(BUD.ac&&perm==="denied"))toast(perm==="denied"?"Bildirim izni kapalı, telefon ayarlarından aç":"İzin verilmedi");return}
    const reg=PUSH.reg||await navigator.serviceWorker.ready;const key=await rpc("push_public",{});
    const sub=(await reg.pushManager.getSubscription())||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)});
    const j=sub.toJSON();const r=await rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_on:true});
    if(!(r&&r.error))LS.del("y_pushkapat");if(r&&r.error){toast("Bildirim açılamadı");return}PUSH.st="acik";LS.set("y_pushask","1");pushEpYaz(j.endpoint);toast("Bildirimler açık")}
  catch(e){console.warn(e);toast("Bildirim açılamadı")}finally{PUSH.busy=false;render(true)}}
async function pushOff(){PUSH.busy=true;render(true);
  try{const reg=PUSH.reg||await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();
    if(sub){const j=sub.toJSON();try{await rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_on:false})}catch(_){}await sub.unsubscribe()}
    PUSH.st="kapali";LS.set("y_pushkapat","1");buYaz("y_bu",null);LS.del("y_pushep");toast("Bildirimler kapandı")}catch(_){toast("Kapatılamadı")}finally{PUSH.busy=false;render(true)}}
/* 19 Aralık: bildirimler kendiliğinden kapanmasın. iPhone aboneliği uygulamanın haberi olmadan düşürebiliyor (sunucuda Mihraç'ın 3 ayrı aboneliği vardı,
   hiçbiri "kapat" ile silinmemişti). Her açılışta: izin duruyorsa ve abonelik yoksa sessizce yeniden abone olunur; abonelik sunucuya günde bir tazelenir;
   uç nokta değiştiyse eskisi sunucudan silinir. Ben'den kapatan kapalı kalır (y_pushkapat, 22 Aralık). İzin yoksa girişte uyarı gelir (aşağıda, buTasi). */
function pushEpYaz(ep){const eski=LS.get("y_pushep");if(eski&&eski!==ep)rpc("push_subscribe",{p_endpoint:eski,p_p256dh:"",p_auth:"",p_on:false}).catch(()=>{});LS.set("y_pushep",ep);LS.set("y_pushgun",new Date().toISOString().slice(0,10))}
async function pushKeep(){try{if(LS.get("y_pushkapat")||!S.session||!isMember()||!pushOk()||Notification.permission!=="granted")return;
  const reg=PUSH.reg||await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
  if(!sub){try{const key=await rpc("push_public",{});sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)})}catch(_){sub=null}}
  if(!sub)return;const j=sub.toJSON();
  if(LS.get("y_pushep")!==j.endpoint||LS.get("y_pushgun")!==new Date().toISOString().slice(0,10)){const r=await rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_on:true});if(r&&r.ok)pushEpYaz(j.endpoint)}
  if(PUSH.st!=="acik"){PUSH.st="acik";render(true)}}catch(_){}}
/* 22 Aralık (Mihraç "her girişlerinde uyarı gelsin", A · Alttan Pencere): bildirimi kapalı üyeye her girişte Ana'da alttan açılan uyarı. Eski tam sayfa (12 saatte bir) kalktı.
   Giriş: yeni oturum ya da en az BU_DK dakika arkada kaldıktan sonra dönüş; sayfa yenileme ve yeni sürüm yüklemesi giriş sayılmaz (y_giz: arkaya atılma anı, y_bu: bekleyen uyarı; ikisi de oturumluk).
   Oy verme, skor girme gibi işler ve maç saati bitene kadar bekler, Ana'ya dönünce gelir. Yalnız telefonda; başka yerde bildirimi açık olan (sunucudaki cihaz sayısı) tarayıcıdan girince görmez. */
const BU_DK=10,BUD={ac:0,haz:0};
const buOku=k=>{try{return sessionStorage.getItem(k)}catch(_){return null}};
const buYaz=(k,v)=>{try{if(v==null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(_){}};
function buGiris(ilk){const g=+buOku("y_giz")||0;if(g?Date.now()-g>=BU_DK*6e4:ilk){buYaz("y_bu","1");if(!BUD.ac)BUD.haz=0}if(ilk)buYaz("y_giz",Date.now())}
function buIs(){const me=myPid();const om=zOyM();if(om&&vOpen(om)&&me&&plAll(om).includes(me)){const vs=S.vst[om.id];if(!(vs&&vs.mine))return true}
  if(["Skoru gir","Saha verisini gir","Kupa Penaltısını Gir"].includes(yStep()))return true;
  const m=openMatch();return !!m&&m.state==="takim"&&Date.now()>=matchTs(m)&&!mEnded(m)}
function buOlur(){if((!BUD.haz)||buOku("y_bu")!=="1"||!S.loaded||!S.session||!isMember()||S.fol||gated()||!kurMobil())return false;
  if(!["kapali","ios","red"].includes(PUSH.st)||(!isStandalone()&&(PUSH.cihaz===undefined||PUSH.cihaz>0)))return false;
  if(S.tab!=="mac"||S.view||S.sheet||S.story||S.pg||S.f.herAc)return false;
  return !!BUD.ac||!buIs()}
function buHtml(){const st=PUSH.st,ios=isIOS();
  const adim=L=>`<div class="bu-l">${L.map((t,i)=>`<div class="yk-adm"><i>${i+1}</i><span>${t}</span></div>`).join("")}</div>`;
  const tur=(ic,t,c)=>`<span style="--c:${c}"><i>${ynI(ic,24)}</i><b>${t}</b></span>`;
  const [t,ic]=st==="ios"?["Önce Ana Ekrana Ekle",adim(["Safari'de Paylaş düğmesine bas","Ana Ekrana Ekle'yi seç","Yelek'i ana ekrandan aç, izin ver"])]
    :st==="red"?["Bildirim İzni Kapalı",adim(ios?["Telefonun Ayarlar'ını aç","Bildirimler › Yelek'e gir","Bildirimlere İzin Ver'i aç"]:isStandalone()?["Yelek simgesine basılı tut","Uygulama bilgisi › Bildirimler'e gir","Bildirimleri aç"]:["Adres çubuğundaki ayar simgesine bas","İzinler › Bildirimler › İzin ver","Yelek'i kapatıp yeniden aç"])]
    :["Bildirimlerin Kapalı",`<div class="bu-k">${tur("users-three","Kadro","#8F8BFF")+tur("soccer-ball","Maç Sonucu","#FF8A5C")+tur("star","Oylama","#FFC75C")+tur("sword","Düello","#7BE0B0")}</div>`];
  return `<div class="bu-pr" data-act="buKapat"></div><section class="bu-p" role="dialog" aria-modal="true" aria-label="${t}"><span class="yn-tut" aria-hidden="true"></span><span class="bu-z" aria-hidden="true">${ynI("bell",32)}</span><h2>${t}</h2>${ic}`+
    (st==="kapali"?ykB(PUSH.busy?"Açılıyor…":"Bildirimleri Aç",'data-act="pushOn"'+(PUSH.busy?" disabled":""),"ana k56")+ykB("Şimdi Değil",'data-act="buKapat"',"sade"):ykB("Tamam",'data-act="buKapat"',"k56"))+`</section>`}
function buTasi(){try{if(PUSH.st==="acik"&&buOku("y_bu"))buYaz("y_bu",null);const ac=buOlur();let h=document.getElementById("buH");
  if(!ac){if(BUD.ac){BUD.ac=0;const e=h&&h.firstChild;if(e&&!RM){h.classList.add("kap");setTimeout(()=>{if(!BUD.ac&&h){h.replaceChildren();h.classList.remove("kap")}},HZ.orta)}else if(h)h.replaceChildren();if(h)h._yx="";shHist()}return}
  if(!h)h=document.body.appendChild(Object.assign(document.createElement("div"),{id:"buH",className:"yn"}));const x=buHtml();
  if(h._yx!==x||h.classList.contains("kap")){h.classList.remove("kap");h.classList.toggle("sabit",!!BUD.ac);h.innerHTML=x;h._yx=x}
  if(!BUD.ac){BUD.ac=1;shHist()}}catch(e){console.warn("bildirim uyarısı",e)}}
const buHaz=ms=>setTimeout(()=>{BUD.haz=1;buTasi()},ms);
function buKapat(){buYaz("y_bu",null);buTasi()}
const pushSub=()=>({acik:(t=>`Açık · ${t.t} türden ${t.n}\u2019${["ı","i","si","ü","ü","i","sı","si","i","u","u","i","si"][t.n]||"i"}`)(pushTurSay()),kapali:"Kapalı",red:"İzin kapalı · telefon ayarlarından aç",ios:"Önce ana ekrana eklemelisin",yok:isIOS()&&!isStandalone()?"Önce Telefona ekle ile ana ekrana ekle":"Desteklenmiyor · Chrome ya da Safari ile aç","?":"…"}[PUSH.st]||"");
function waitPush(){const st=PUSH.st;if(st==="acik")return `<p class="wpush on">${SI.zil} Onaylanınca bildirim gelecek.</p>`;
  if(st==="kapali")return `<button class="btn block wpush" data-act="pushOn">${SI.zil} Onaylanınca bana haber ver</button>`;
  if(st==="ios")return `<p class="wpush">${SI.zil} Onaylanınca haber almak için önce uygulamayı ana ekrana ekle: Paylaş → Ana Ekrana Ekle.</p>`;return""}
const pushTurSay=()=>{const o=PUSH.off||[],C=pushCats();return{n:C.filter(([k])=>!o.includes(k)).length,t:C.length}};
const PUSH_CATS=[["mac","Maç","Kadrolar, Maç Sonucu ve Oylama"],["kupa","Kupa","Kura, Tur Atlama ve Şampiyon"],["sezon","Sezon ve Ödüller","Yeni sezon, sezon sonu ve şampiyon"],["duello","Düello","Meydan okuma, cevap, sonuç ve düello kralı"],["kupon","Tahminlerim","Tahminin tuttu, tahminine yorum, beğeni ve etiket"],["arkadas","Arkadaşların Tahminleri","Günde bir özet; takip ettiklerinin iddialı ve tutan tahminleri"],["yaris","Haftanın Tahmin Kralı","Haftalık Yarışın Kazananı"],["sohbet","Soyunma Odası Sohbeti","Yeni mesajlar (sonrakiler 10 dakikada bir toplu) ve anketler"],["oda","Duyuru, Görev ve Etiket","Duyuru, dürtme, sana verilen görev, senden bahsedilmesi"]];
// 21 Ara: "Paylaşım" türü yalnız paylaşım ekibinde (private.pv_ekip)
const pushCats=()=>[...PUSH_CATS,...(myPid()&&pvEkip().includes(String(myPid()))?[["paylasim","Paylaşım","Planlı paylaşımın saati gelince"]]:[])];
function pushAsk(){if(!S.session||!(isMember()||S.fol)||LS.get("y_pushask")||!(PUSH.st==="kapali"||PUSH.st==="ios"))return"";
  return `<section class="card pask"><span class="seti">${SI.zil}</span><span class="setx"><b>Bildirimleri Aç</b><small>${PUSH.st==="ios"?"iPhone'da önce ana ekrana ekle, sonra buradan aç.":"Takımlar belli olunca ve maç sonucunda haber verelim."}</small></span><div class="pab"><button class="btn sm primary" data-act="pushOn">${PUSH.st==="ios"?"Nasıl?":"Aç"}</button><button class="btn sm ghost" data-act="pushNo" aria-label="Kapat">${ICON.x}</button></div></section>`}
const SI={
  uye:sv('<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 4.5a3 3 0 0 1 0 6M18.5 14c1.5.7 2.4 2.4 2.5 5"/>'),
  kilit:sv('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  grup:sv('<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>'),
  sezon:sv('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>'),
  kural:ICON.kural,
  tel:sv('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
  pay:ICON.share||ICON.copy,
  gecmis:sv('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'),
  bulut:sv('<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/><path d="M4 4l16 16"/>'),
  plus:sv('<path d="M12 5v14M5 12h14"/>'),
  platform:sv('<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>'),
  zil:sv('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  cik:sv('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>'),
  ay:sv('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')};
/* alt sayfalar: tek tip satır dili */
const XI={eye:sv('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),link:sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  chart:sv('<path d="M5 20V10M12 20V4M19 20v-7"/>'),flag:sv('<path d="M5 21V4h11l-2 4 2 4H5"/>'),trash:sv('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),chat:sv('<path d="M4 5h16v11H9l-5 4z"/><path d="M9 10h6"/>'),
  help:sv('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>'),shield:sv('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>'),mail:sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  user:sv('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),img:sv('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m20 15-4-4-8 8"/>'),swap:sv('<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  play:sv('<path d="M8 5v14l11-7z"/>'),info:sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'),gizli:sv('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')};

/* ilk giriş: hoş geldin */
function sheetHos(){const p=S.me&&P(S.me);const nm=p?p.name.split(" ")[0]:"";const ios=isIOS(),sa=isStandalone();const st=PUSH.st;
  const step=(n,t,body)=>`<div class="hstep"><i>${n}</i><div><b>${t}</b>${body}</div></div>`;let n=1;
  return `<div class="hos"><div class="hhd">${IGLOGO}<h2>Hoş geldin${nm?", "+esc(nm):""}!</h2><p class="muted">Artık takımdasın. ${["Bir","İki","Üç"][(p?1:0)+(sa?0:1)]} şey yeterli:</p></div>
    ${p?step(n++,"Bu Senin Kartın",`<button class="hcard" data-act="open" data-id="${esc(p.id)}">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(posOf(p))} · ${ovrOf(p.id)}</small></span><i>›</i></button>`):""}
    ${sa?"":step(n++,"Ana ekrana ekle",`<p>${ios?"Safari'de alttaki <b>Paylaş</b> düğmesine bas, <b>Ana Ekrana Ekle</b>'yi seç. Sonra uygulamayı oradan aç.":"Chrome'da sağ üstteki <b>üç noktaya</b> bas, <b>Ana Ekrana Ekle</b>'yi seç."}</p>${kurBtn()}`)}
    ${step(n++,"Bildirimleri Aç",st==="acik"?`<p class="ok">Açık. Kadro ve sonuçlar telefonuna gelecek.</p>`:st==="kapali"?`<p>Kadro açıklanınca ve maç bitince haber verelim.</p><button class="btn sm primary" data-act="pushOn" ${PUSH.busy?"disabled":""}>Bildirimleri Aç</button>`:st==="ios"?`<p>iPhone'da bildirim için önce ana ekrana eklemelisin. Ekledikten sonra Ayarlar'dan açabilirsin.</p>`:`<p>Bu tarayıcı bildirim desteklemiyor.</p>`)}
    <button class="btn primary block" data-act="hosOk">Başla</button></div>`}

/* yönetici: değişiklik geçmişi */
async function audLoad(){const a=await A("admin_audit",{});S.audit=a?.rows||[];render(true)}
const AUD_COL=[[/^state$/,"maç durumunu değiştirdi"],[/^(team_|lineup_|form_|pos_)/,"kadroyu düzenledi"],[/^(score_|stats$)/,"skor ve istatistikleri girdi"],[/^(motm|gol_id|fiy_id)$/,"ödülleri belirledi"],[/^cap_/,"kaptanları seçti"],[/^kadro_/,"kadroyu kimin kuracağını değiştirdi"],[/^(date|time)$/,"tarihi değiştirdi"],[/^rsvp$/,"oynayacakları işaretledi"],[/^name_/,"takım adlarını değiştirdi"],[/^tac_/,"taktikleri düzenledi"],[/^archived$/,"arşivledi"],[/^links$/,"linkleri ekledi"],
  [/^attrs$/,"özelliklerini değiştirdi"],[/^(status|status_log)$/,"durumunu değiştirdi"],[/^(name|pos|epos|alt_pos|no|yedek)$/,"bilgilerini düzenledi"],[/^photo_v$/,"fotoğrafını değiştirdi"],[/^gate$/,"uygulama kilidini değiştirdi"],[/^(group_name|field_name|day|time|team_a_name|team_b_name)$/,"ekip ayarlarını değiştirdi"],[/^(season_len|season_closed)$/,"sezon ayarını değiştirdi"]];
function audText(r){const m=r.tbl==="matches"&&S.matches.find(x=>x.id===r.row_id);const pl=(r.tbl==="players"||r.tbl==="player_photos")&&(S.all.find(x=>x.id===r.row_id));
  const obj=m?`${fmtShort(m.date)} maçı`:pl?pl.name:r.tbl==="matches"?"Bir Maç":r.tbl==="settings"?"":"Bir Oyuncu";
  if(r.op==="INSERT")return r.tbl==="matches"?`${obj}: yeni maç açtı`:r.tbl==="player_photos"?`${obj}: fotoğraf yükledi`:`${obj}: yeni oyuncu ekledi`;
  if(r.op==="DELETE")return `${obj}: sildi`;
  const L=[];(r.cols||[]).forEach(c=>{const h=AUD_COL.find(([re])=>re.test(c));const t=h?h[1]:"düzenledi";if(!L.includes(t))L.push(t)});
  return (obj?obj+": ":"")+(L.join(", ")||"düzenledi")}
function audAgo(t){const d=(Date.now()-new Date(t))/6e4;return d<1?"şimdi":d<60?Math.round(d)+" dk önce":d<1440?Math.round(d/60)+" sa önce":new Date(t).toLocaleDateString("tr-TR",{day:"numeric",month:"short"})}
const SUBT={ayar:"Ayarlar",takimy:"Takım",yardim:"Yardım",hesapy:"Hesap",destek:"Destek ve Şikâyet",sikayet:"Şikâyetler",hesap:"Hesabı Sil",sil:"Takımı Sil",platform:"Platform",gecmis:"Değişiklik Geçmişi",uyeler:"Üyeler",grup:"Ekip ve Saha",sezon:"Sezon",tel:"Telefona Ekle",pay:"Davet Linki",pin:"Yönetici Girişi"};
const APPL=location.origin+location.pathname;
const teamLink=k=>S.settings&&S.settings.slug?APPL+"?t="+encodeURIComponent(S.settings.slug)+(k?"&katil":""):APPL;

/* ================= Olaylar ================= */
document.addEventListener("click",async e=>{
  const tb=e.target.closest(".nav button[data-tab]");if(tb){if(S.sheet){S.sheet=null;try{listKapat()}catch(_){}if(tb.dataset.tab===S.tab){render(true);window.scrollTo(0,0);return}}if(tb.dataset.tab==="ben"&&S.f.setp){S.f.setp="";if(S.tab==="ben"){render(true);window.scrollTo(0,0);return}}if(tb.dataset.tab===S.tab){window.scrollTo({top:0,behavior:RM?"auto":"smooth"});return}goTab(tb.dataset.tab,true);return}
  if(e.target.closest(".top .brand")&&S.session&&!gated()){S.hub=null;S.f.hkod=false;goTab("takimlar");return}
  if(S.f&&S.f.setp==="pay"&&e.target.closest(".lnkc .btn"))LS.set("y_shr_"+TID,"1");
  const el=e.target.closest("[data-act]");if(!el)return;try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}const a=el.dataset.act;if(a==="closeBg"&&e.target!==el)return;if(!/^(close|closeBg|tog|tab|setp)$/.test(a))useHit("act:"+(a==="tog1"?el.dataset.k+"_"+el.dataset.v:a).replace(/[^a-zA-Z0-9_]/g,"").slice(0,24));if(S.fol&&FBLOCK.includes(a))return;const id=el.dataset.id;const t=S.teams;
  switch(a){
    case"rosterSet":{const m=S.matches.find(x=>x.id===id);if(!m)break;const v=el.dataset.v;const ok=p=>!UNAVAIL.includes(stOf(p));let ids=[];
      if(v==="prev"){const pm=lastFinM();ids=pm?plAll(pm).filter(x=>P(x)&&!P(x).guest&&ok(P(x))).slice(0,CAP):[]}
      else if(v==="ready")ids=S.players.filter(p=>!p.guest&&!p.yedek&&ok(p)).map(p=>p.id);
      const r=await A("admin_set_roster",{p_match:id,p_ids:ids},v==="none"?"Kadro temizlendi":ids.length+" oyuncu işaretlendi");break}
    case"copyTxt":{const m=S.matches.find(x=>x.id===id);if(!m)break;if(el.dataset.v==="rsvp"&&kdFark(m)){toast("Önce seçimini kaydet");break}const tx=el.dataset.v==="teams"?teamsText(m):waText(m,rsvpLists(m));
      try{await navigator.clipboard.writeText(tx);toast("Kopyalandı")}catch(_){S.f.copyTx=tx;S.sheet={type:"txt"};render(true)}break}
    case"archList":S.f.kmenu=false;S.sheet={type:"arch"};render(true);break;
    case"restoreP":{const p=S.all.find(x=>x.id===id);await A("admin_restore_player",{p_id:id},(p?p.name:"Oyuncu")+" kadroya geri döndü");render(true);break}
    case"leaveTeam":{if(!S.f.leave){S.f.leave=1;render(true);break}S.f.leave=0;
      try{const r=await rpc("leave_team",{});if(r&&r.ok){LS.del("y_me");toast("Takımdan ayrıldın");setTimeout(()=>location.reload(),900)}else toast(r&&r.error==="tek_yonetici"?"Takımın tek yöneticisisin; önce başka birini yönetici yap":"Yapılamadı");render(true)}catch(_){toast("Yapılamadı, bağlantını kontrol et")}break}
    case"myStatus":{const v=el.dataset.v;const p=P(S.me);if(!p)break;S.f.bst=Object.assign({until:"",note:""},S.f.bst,{type:v});if(v==="hazir"){if(stOf(p)!=="hazir")await act("set_status",{p_player:p.id,p_type:"hazir",p_until:null,p_note:""},"Durum güncellendi");S.f.bst=null;S.f.benSt=false}render(true);break}
    case"myStatusSave":{const p=P(S.me);const b=S.f.bst;if(!p||!b||!b.type)break;await act("set_status",{p_player:p.id,p_type:b.type,p_until:b.type==="hazir"?null:(b.until||null),p_note:b.type==="hazir"?"":(b.note||"")},"Durum güncellendi");S.f.bst=null;S.f.benSt=false;render(true);break}
    case"gizlilik":window.open("gizlilik.html","_blank","noopener");break;
    case"duNew":pgOpen({type:"duello",mid:id,nw:true,rival:null,kind:null});render(true);break;
    case"pgBack":if(navGeri())break;pgBack();break;
    case"kartSec":S.sheet={type:"kartsec"};render(true);break;
    case"herAc":S.f.herAc=1;render(true);break;
    case"herKapa":{const h=document.querySelector("#ynHerH .yn-herm");if(h&&!RM&&!h.classList.contains("kap")){h.classList.add("kap");setTimeout(()=>{S.f.herAc=0;render(true)},HZ.orta)}else{S.f.herAc=0;render(true)}break}
    case"zGeri":{if(S.tab==="oyun"&&S.pg&&S.pg.type==="duello"&&(S.pg.nw||S.pg.rtab==="red")){if(S.pg.nw){S.pg.nw=false;S.pg.rival=null;S.pg.kind=null}else S.pg.rtab="";render(true);window.scrollTo(0,0);break}if(!(S.tab==="yonet"&&S.teams)&&navGeri())break;NAV.back=true;const g=zGeriHedef();if(g==="yGeri"||g==="mGeri"){g==="yGeri"?yGeri():mGeri();render(true);window.scrollTo(0,0);break}if(g==="setBack"){const st=S.f.setpS||[];const k=S.f.setp;const par=st[st.length-1]===k?(st[st.length-2]||""):"";st.pop();S.f.setp=par;render(true);window.scrollTo(0,0)}else if(S.tab==="oyun")pgBack();else{if(S.tab==="ben")S.f.setp="";goTab(g||"mac");if(g==="ben")render(true)}break}
    case"zDuello":{const me=myPid();const d=(DU.rows||[]).find(x=>x.s==="bekliyor"&&x.b===me);const m=(el.dataset.mid&&S.matches.find(x=>x.id===el.dataset.mid))||(d&&S.matches.find(x=>x.id===d.m))||openMatch()||lastFinM();S.sheet=null;if(m){pgOpen({type:"duello",mid:m.id,rtab:el.dataset.v==="sira"?"sira":""});render(true)}else toast("Sıradaki maç bekleniyor");break}
    case"zSiraListe":S.sheet={type:"zSira"};render(true);break;
    case"kurOpen":S.sheet={type:"kur"};render(true);break;
    case"zOkundu":{const mx=Math.max(0,...(DU.rows||[]).map(d=>+d.id||0));LS.set("y_bno_"+TID,String(mx));LS.set("y_bnk_"+TID,JSON.stringify([...new Set([...zBnSeen(),...zBnVeri().map(x=>x.key).filter(Boolean)])].slice(-40)));if(!tahminYok())betMarkSeen();render(true);break}
    case"gmInfo":S.sheet={type:"gmInfo",v:el.dataset.v};render(true);break;
    case"gmNotes":S.sheet={type:"gmNotes",v:el.dataset.v};render(true);break;
    case"duTab":if(S.pg&&S.pg.type==="duello"){S.pg.rtab=el.dataset.v||"";render(true)}break;
    case"duList":pgOpen({type:"duello",mid:id});render(true);break;
    case"duBack":if(S.pg&&S.pg.type==="duello"){const m=S.matches.find(x=>x.id===S.pg.mid);if(m&&duMine(m,myPid()).length){pgOpen({type:"duello",mid:S.pg.mid})}else{pgBack();break}render(true)}break;
    case"duPick":if(S.pg&&S.pg.type==="duello"){S.pg.rival=(S.pg.rival===el.dataset.p)?null:el.dataset.p;S.pg.kind=null;S.pg.pick=false;render(true)}break;
    case"duKind":if(S.pg&&S.pg.type==="duello"){S.pg.kind=el.dataset.v;render(true)}break;
    case"duSec":if(S.pg&&S.pg.type==="duello"){const on=S.pg.rival===el.dataset.p&&S.pg.kind===el.dataset.v;S.pg.rival=on?null:el.dataset.p;S.pg.kind=on?null:el.dataset.v;render(true)}break;
    case"duSend":{const sh=S.pg;if(!sh||!sh.rival||!sh.kind)break;if(await duDo("duel_send",{p_match:sh.mid,p_rival:sh.rival,p_kind:sh.kind},"Düello daveti gönderildi"))pgOpen({type:"duello",mid:sh.mid});render(true);break}
    case"duYes":await duDo("duel_answer",{p_id:+el.dataset.v,p_ok:true},"Düello başladı");render(true);break;
    case"duNo":await duDo("duel_answer",{p_id:+el.dataset.v,p_ok:false},"Reddedildi");render(true);break;
    case"duCancel":await duDo("duel_cancel",{p_id:+el.dataset.v},"Geri çekildi");render(true);break;
    case"oySonuc":S.sheet={type:"oysonuc",mid:id};render(true);break;
    case"msGo":S.view=id;S.tab="gecmis";S.f.mtab=el.dataset.v||"ozet";render(true);window.scrollTo(0,0);break;
    case"thkGo":S.f.bt=el.dataset.v||"oyna";goTab("iddia");break;
    case"odulOpen":stSeason(+id);break;
    case"stShare":stShot();break;
    case"stNext":stGo(1);break;
    case"tab":{let tt=el.dataset.tab;{const hm=el.closest&&el.closest("#ynHerH .yn-herm");if(hm)hm.classList.add("gec")}// Her şey'den geçişte arkadaki Ana görünmesin: menü düz zemine döner, yeni sayfa onun yerine gelir
S.f.ymid="";if(tt==="yonet"){S.f.ysub="";S.f.yTkBen=0}if(S.sheet&&ZSF[S.sheet.type])S.sheet=null;listKapat();document.body.style.minHeight="";if(tt==="ayarlar")tt="ben";if(tt==="ben")S.f.setp="";if(S.f.sezV==="rekor"){S.f.sezV="";if(tt==="sezon"&&S.tab==="sezon"){render(true);window.scrollTo(0,0);break}}goTab(tt);if(tt===S.tab)render(true);break}
    case"open":S.f.ptab="genel";S.f.kSz="";S.sheet={type:"player",id};S.f.st=null;S.f.stOpen=false;S.f.ed=null;S.f.delP=null;render(true);break;
    case"intSet":LS.set("y_int",el.dataset.v);if(el.dataset.v==="takip"&&LS.get("y_kat")){LS.del("y_kat");await load(true)}render(true);window.scrollTo(0,0);break;
    case"folKatil":LS.set("y_int","katil");LS.set("y_kat",String(TID));S.fol=false;S.sheet=null;await load(true);render(true);window.scrollTo(0,0);break;
    case"folLogin":LS.set("y_folnext",String(TID));S.sheet={type:"login"};render(true);break;
    case"folJoin":{try{const r=await rpc("follow_set",{p_team:TID,p_on:true});if(r&&r.ok){LS.set("y_int","takip");LS.del("y_kat");S.fol=true;S.follows=null;S.tab="lig";await load(true);toast("Takip ediyorsun")}else toast(r&&r.error==="kapali"?"Bu lig takibe kapalı":"Yapılamadı")}catch(_){toast("Yapılamadı")}break}
    case"ligs":case"hub":S.hub=null;S.f.hkod=false;S.sheet=null;if(gated()){render(true);break}goTab("takimlar");break;
    case"folSet":{const on=el.dataset.v==="1";const tid=+id;try{const r=await rpc("follow_set",{p_team:tid,p_on:on});if(!r||!r.ok){toast(r&&r.error==="kapali"?"Bu lig takibe kapalı":"Yapılamadı");break}}catch(_){toast("Yapılamadı");break}
      toast(on?"Takip ediyorsun":"Takibi bıraktın");if(!on&&S.fol&&tid===TID){const mt=(S.myTeams||await rpc("my_teams",{}).catch(()=>[])||[]).find(t=>t.status==="onayli");teamGo(mt?mt.id:0,mt?mt.slug:"");break}
      S.flist=null;S.follows=null;if(S.hub)hubLoad();render(true);break}
    case"folOpen":{const on=el.dataset.v==="1";if(!on&&S.f.folOpA!=="0"){S.f.folOpA="0";toast("Takibi kapatmak bütün takipçileri siler. Emin misin? Tekrar dokun");break}S.f.folOpA="";try{const r=await rpc("admin_set_followable",{p_on:on});if(r&&r.ok){S.settings.followable=on;toast(on?"Lig takibe açıldı":"Lig takibe kapandı");render(true)}else toast("Yapılamadı")}catch(_){toast("Yapılamadı")}break}
    case"meSheet":if(S.session&&isMember()){S.sheet=null;S.f.setp="";goTab("ben");render(true);break}if(S.fol){S.hub=null;S.f.hkod=false;goTab("takimlar");break}if(el.id==="meBtn"||(isMember()&&!S.admin&&!el.dataset.zben)){S.f.setp="";S.view=null;goTab("ben");render(true);window.scrollTo(0,0)}else{S.sheet={type:"me"};render(true)}break;
    case"bhTab":{const y0=el.getBoundingClientRect().top;S.f.bht=el.dataset.v;render();sesSave();const b=document.querySelector('.bht [data-v="'+el.dataset.v+'"]');if(b){const dy=b.getBoundingClientRect().top-y0;if(Math.abs(dy)>1){const y=scrollY;kayDuz(b,dy);if(scrollY===y)window.scrollBy(0,dy)}}break}
    case"tog":{if(el.dataset.k==="mem_x"){const f=S.f.mem||(S.f.mem={});f["x_"+el.dataset.u]=!f["x_"+el.dataset.u]}else{const k=el.dataset.k,on=!S.f[k];// aynı gruptan biri açılınca öncekiler kapanır
      if(on){const g=(/^(pr_|bxs_|bx_|mw_|mn_)/.exec(k)||[])[1];// krallık başlıkları birbirini kapatmaz: üstteki kapanınca basılan başlık kayıyordu
      if(g){const G=g==="mw_"||g==="mn_"?["mw_","mn_"]:[g];Object.keys(S.f).forEach(x=>{if(x!==k&&G.some(p=>x.startsWith(p)))S.f[x]=false})}}S.f[k]=on}
      // öncekiler kapanınca basılan başlık parmağın altından kaymasın
      const y0=el.getBoundingClientRect().top;render(true);
      {const n=[...document.querySelectorAll('[data-act="tog"]')].find(x=>x.dataset.k===el.dataset.k&&(el.dataset.u==null||x.dataset.u===el.dataset.u));if(n){const dy=n.getBoundingClientRect().top-y0;kayDuz(n,dy)}}break}
    case"ynSecAc":S.f.ynAc=el.dataset.v||"";S.f.ynAra="";render(true);break;
    case"pvPaylas":pvPaylas();break;
    case"pvAc":{const f=S.f.pv||(S.f.pv={});f.k=el.dataset.k||"";if(PV_MD[f.k]&&PV_MD[f.k].fmt==="g")f.fmt="gonderi";f.mid=el.dataset.mid||"";f.pid=el.dataset.pid||"";PVS.vid=null;S.f.ynAc="";render(true);document.querySelector("#modal .yn")?.scrollTo?.(0,0);break}
    case"pvBek":toast(el.dataset.v||"Henüz hazır değil");break;
    case"pvKopya":{const f=S.f.pv;if(!f||!f.k)break;const t=pvMetin(f.k,f);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast("Metin kopyalandı"),()=>toast("Kopyalanamadı, metni basılı tutup seç"));break}
    case"pvYon":{const f=S.f.pv,x=f&&PV_AN[f.k]&&pvAnSlot(f.k)[el.dataset.h];if(!x)break;x.yon=+el.dataset.v;PVS.anV=(PVS.anV||0)+1;PVS.vid=null;render(true);break}
    case"pvOk":{const f=S.f.pv;if(!f||!f.k)break;const a=pvPAnah(f.k,f);const v=!pvOkL()[a];pvOkYaz(a,v);if(v){f.k="";toast("Plana işlendi")}render(true);break}
    case"ynSec":{const k=el.dataset.k,v=el.dataset.v;S.f.ynAc="";if(k&&k.startsWith("ap.")&&S.f.ap){S.f.ap[k.slice(3)]=v;render(true);break}if(k&&k.startsWith("pv_")){const f=S.f.pv||(S.f.pv={});f[k.slice(3)]=v;PVS.vid=null;render(true);break}vtFiltre(()=>{if(k==="yr"){S.yr=v==="all"?"all":+v;S.view=null}else if(k==="filter")S.filter=v;else if(k)S.f[k]=v;render(true);if(k)window.scrollTo(0,0)});break}
    case"yn":S.f[el.dataset.k]=el.dataset.v||"";if(el.dataset.k2)S.f[el.dataset.k2]=el.dataset.v2||"";render(true);window.scrollTo(0,0);break;
case"tog1":if(["dsr","brs"].includes(el.dataset.k)&&S.f[el.dataset.k]!==el.dataset.v){const k=el.dataset.k,v=el.dataset.v;vtFiltre(()=>{S.f[k]=v;render(true)});break}S.f[el.dataset.k]=el.dataset.v;if(el.dataset.k==="bdk"||el.dataset.k==="ddk")S._dst={};render(true);if(el.dataset.k==="sezV"){listKapat();render(true);window.scrollTo(0,0)}break;
    case"setNames":{const m=S.matches.find(x=>x.id===id);const w=S.f["nm_"+id]||{};const a=cleanName(w.a??m.name_a??""),b=cleanName(w.b??m.name_b??"");if(!a||!b){eksik("İki takımın adını da yaz",!a&&`[data-bind="nm_${id}.a"]`,!b&&`[data-bind="nm_${id}.b"]`);break}
      const r=await A("admin_set_names",{p_id:id,p_a:a,p_b:b},"Takım isimleri kaydedildi");if(r){delete S.f["nm_"+id];await load(true)}break}
    case"storyTotw":{const m=S.matches.find(x=>x.id===id);if(S.sheet&&S.sheet.type==="share"){S.sheet=null;render(true)}if(m)storyTotw(m);break}
    case"storyRes":case"storyMotm":{if(S.story)stPause(true);const m=S.matches.find(x=>x.id===id);if(S.sheet&&S.sheet.type==="share"){S.sheet=null;render(true)}if(m)shareStory(m,a==="storyMotm"?"motm":"res");break}
    case"addSheet":S.sheet={type:"add"};render(true);break;
    case"pickMe":if(!id&&S.me)LS.set("y_me_last",S.me);S.me=id||"";if(S.me){LS.set("y_me",S.me);LS.set("y_me_last",S.me)}if(S.me)LS.set("y_me",S.me);else LS.del("y_me");S.sheet=null;if(S.me){S.tab="ben";S.view=null}else if(S.tab==="ben")S.tab="mac";render(true);if(S.me)toast("Merhaba "+firstName(nameOf(S.me))+"!");break;
    case"close":case"closeBg":S.f.kSz="";try{const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)){ae.blur();kbKapat()}}catch(_){}if(S.sheet&&S.sheet.type==="hos")LS.set("y_hos","1");{const tam=S.sheet&&(S.sheet.type==="oda"||S.sheet.type==="betCom");S.f.tnSent=null;S.f.bk=null;S.sheet=null;if(tam&&document.activeElement&&document.activeElement.blur){document.activeElement.blur();kbKapat()}render(true);if(tam){window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));setTimeout(()=>window.scrollTo(0,0),320)}setTimeout(sonucPop,400)}break;
    case"hosOk":LS.set("y_hos","1");S.sheet=null;render(true);break;
    case"ykSik":{const k=(YK_KONU.find(x=>x[0]===(S.f.dsK||"mesaj"))||YK_KONU[0])[1];const t=(S.f.dsT||"").trim();if(!t){eksik("Ne olduğunu kısaca yaz",'[data-bind="dsT"]');break}location.href="mailto:"+YK_POSTA+"?subject="+encodeURIComponent("Şikâyet · "+k+" · "+((S.settings&&S.settings.group_name)||""))+"&body="+encodeURIComponent(t);break}
    case"audLoad":S.audit=null;render(true);break;
    case"ftTek":ftTek(id);break;
    case"ftTekKaydet":ftTekKaydet();break;
    case"ftTekVaz":S.f.ftPrev=null;render(true);break;
    case"oauth":signIn(el.dataset.v);break;
    case"hubJoin":{const tid=+el.dataset.id;if(!tid){toast("Takım bulunamadı");break}LS.set("y_int","katil");teamGo(tid);break}
    case"loginSheet":S.f.ygE=0;S.sheet={type:"login"};render(true);break;
    case"ygEposta":S.f.ygE=1;S.sheet={type:"login"};render(true);break;
    case"hzFoto":if(S.admin&&S.me){S.f.ed=null;S.f.phPrev=null;S.f.delP=null;S.sheet={type:"pedit",id:S.me};render(true)}break;
    case"pick":S.f.claim=el.dataset.id;render(true);break;
    case"signOut":signOut();break;
    case"joinReq":{const pid=S.f.claim||S.mem?.claim;if(!pid){toast("Önce kartını seç");break}try{const r=await rpc("request_join",{p_player:pid});if(r&&r.ok){toast("İsteğin yöneticiye gönderildi");S.mem=await rpc("my_membership",{});S.f.claim="";S.f.chg=false;render(true)}else toast(r&&r.error==="reddedildi"?"İsteğin yakın zamanda reddedildi. Takımın yöneticisiyle konuş.":"İstek gönderilemedi")}catch(_){toast("İstek gönderilemedi")}break}
    case"gateSet":{const on=el.dataset.v==="1";if(!on&&S.f.gateA!=="0"){S.f.gateA="0";toast("Kilidi kaldırınca kartlar ve maçlar herkese açılır. Emin misin? Tekrar dokun");break}S.f.gateA="";const r=await act("admin_set_gate",{p_pin:"",p_gate:on},on?"Uygulama kilitlendi":"Kilit kaldırıldı");if(r){S.gate=on;await load(true)}break}
    case"retry":load(true);break;
    case"gdHide":LS.set("y_gd_"+TID,"1");render(true);break;
    case"gdLink":S.f.lk=el.dataset.v;S.f.setp="pay";goTab("ayarlar");render(true);window.scrollTo(0,0);break;
    case"teamNew":S.f.tn=null;S.sheet={type:"teamNew"};render(true);break;
    case"teamGo":teamGo(+id,el.dataset.v);break;
    case"teamDel":{const r=await rpc("team_delete",{p_pin:"",p_confirm:S.f.tdel||""});if(r&&r.ok){toast("Takım silindi");cacheClear();LS.set("y_team","0");location.href=location.pathname}else toast(r&&r.error==="confirm"?"Takım adını aynen yaz":"Silinemedi");break}
    case"delAcc":S.f.dac=undefined;S.f.dacT="";S.sheet={type:"delAcc"};render(true);break;
    case"delAccGo":{const v=String(S.f.dacT||"").trim().toLocaleUpperCase("tr");if(v!=="SİL"&&v!=="SIL"){eksik("Onay için SİL yaz",'[data-bind="dacT"]');break}if(S.f.dacBusy)break;S.f.dacBusy=true;render(true);
      try{const r=await rpc("delete_my_account",{p_confirm:v});if(r&&r.ok){S.sheet=null;cacheClear();LS.del("y_me");LS.set("y_team","0");LS.del("y_int");AUTH.byUser=true;LS.del("y_auth_bk");try{if(AUTH.sb)await AUTH.sb.auth.signOut()}catch(_){}try{localStorage.removeItem("y_auth")}catch(_){}toast("Hesabın silindi");setTimeout(()=>location.replace(location.pathname),900)}
        else toast(r&&r.error==="tek_yonetici"?"Önce başka bir yönetici seç":r&&r.error==="sahip"?"Platform sahibinin hesabı buradan silinmez":"Silinemedi")}catch(_){toast("Silinemedi")}finally{S.f.dacBusy=false;render(true)}break}
    case"bkKey":{if(el.dataset.v!=="1"){S.sheet={type:"bkKey"};S.f.bk=null;render(true);break}
      try{const a=new Uint8Array(32);crypto.getRandomValues(a);const k=[...a].map(x=>x.toString(16).padStart(2,"0")).join("");
        const hb=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(k));const hx=[...new Uint8Array(hb)].map(x=>x.toString(16).padStart(2,"0")).join("");
        const r=await rpc("platform_backup_key",{p_hash:hx});if(r&&r.ok){S.f.bk=k;S.pbk=null;render(true)}else toast("Anahtar kaydedilemedi")}catch(_){toast("Anahtar oluşturulamadı")}break}
    case"pushOn":pushOn();break;
    case"pushOff":pushOff();break;
    case"pushNo":LS.set("y_pushask","1");render(true);break;
    case"buKapat":buKapat();break;
    case"memDel":S.f.memDel=id||"";render(true);break;
    case"memRole":{const f=S.f.mem||(S.f.mem={});f["r_"+id]=!f["r_"+id];render(true);break}
    case"setp":{const nv=el.dataset.v||"";if(nv)useHit("set:"+nv.replace(/[^a-zA-Z0-9_]/g,"").slice(0,24));const st=S.f.setpS||(S.f.setpS=[]);if(st.length&&st[st.length-1]!==(S.f.setp||""))st.length=0;if(!nv)st.length=0;else{const i=st.indexOf(nv);if(i>=0)st.length=i+1;else st.push(nv)}}S.f.setp=el.dataset.v||"";if(S.f.setp==="platform"){S.perr=null;S.plat=null}render(true);window.scrollTo(0,0);break;
    case"memNew":{const m=(S.memList||[]).find(x=>x.user_id===id);const c=m&&m.new_card;if(!c)break;const pos=GROUP_POS[EPOS[c.epos]?.[0]]||"Orta saha";
      const a={};for(const[k,,,subs]of attrSet(pos))for(const[sk]of subs)a[k+"_"+sk]=65;
      const r=await A("admin_save_player_v2",{p_id:null,p_name:c.name,p_pos:pos,p_epos:c.epos,p_alt:c.alt||"",p_attrs:cleanAttrs(pos,a)});if(!r||!r.id)break;
      if(c.age)await A("admin_set_age",{p_id:r.id,p_age:+c.age});
      const d=await A("admin_member_decide",{p_user:id,p_status:"onayli",p_player:r.id,p_role:"uye"},"Kart oluşturuldu, üye onaylandı");
      if(d){memLoad();S.f.ptab="genel";S.f.ed=null;S.f.edOpen=true;S.sheet={type:"player",id:r.id};render(true);toast("Kartın özelliklerini düzenle")}break}
    case"otpReset":S.f.otp={email:(S.f.otp||{}).email||"",code:"",sent:false};render(true);break;
    case"ncReq":{const c=S.f.nc||{};const nm=String(c.name||"").trim().replace(/\s+/g," ");const ag=+c.age;
      if(nm.length<3||!nm.includes(" ")){eksik("Adını ve soyadını yaz",'[data-bind="nc.name"]');break}if(!Number.isInteger(ag)||ag<13||ag>80){eksik(Number.isInteger(ag)&&ag>0&&ag<13?"Yelek 13 yaş ve üstü içindir":"Yaşını yaz",'[data-bind="nc.age"]');break}
      try{const r=await rpc("request_join",{p_card:{name:nm,epos:c.epos||"MO",alt:c.alt&&c.alt!==c.epos?c.alt:"",age:ag}});
        if(r&&r.ok){toast("Yeni kart isteğin yöneticiye gönderildi");S.f.ncOpen=false;S.mem=await rpc("my_membership",{});render(true)}
        else toast(r&&r.error==="reddedildi"?"İsteğin yakın zamanda reddedildi. Takımın yöneticisiyle konuş.":"İstek gönderilemedi")}catch(_){toast("İstek gönderilemedi")}break}
    case"memOk":{const f=S.f.mem||{};const pid=f["p_"+id]||(S.memList||[]).find(m=>m.user_id===id)?.claim||null;if(!pid){eksik("Önce bağlanacak kartı seç",`[data-bind="mem.p_${id}"]`);break}const r=await A("admin_member_decide",{p_user:id,p_status:"onayli",p_player:pid,p_role:f["r_"+id]?"yonetici":"uye"},"Üye onaylandı");if(r&&r.error==="player_taken")toast("Bu kart başka bir hesaba bağlı; kartı taşıyarak onaylayabilirsin");memLoad();break}
    case"memMove":{const f=S.f.mem||{};const pid=f["p_"+id]||(S.memList||[]).find(m=>m.user_id===id)?.claim||null;if(!pid){toast("Önce bağlanacak kartı seç");break}await A("admin_member_move",{p_user:id,p_player:pid,p_role:f["r_"+id]?"yonetici":"uye"},"Kart taşındı, üye onaylandı");memLoad();break}
    case"memNo":{const mm=(S.memList||[]).find(m=>m.user_id===id);const bek=mm&&mm.status==="bekliyor";if(S.f.memNoA!==id){S.f.memNoA=id;toast(bek?"Reddetmek için tekrar dokun · 7 gün yeniden isteyemez":"Üyeliği kaldırmak için tekrar dokun");render(true);break}S.f.memNoA="";const r=await A("admin_member_decide",{p_user:id,p_status:"reddedildi",p_player:null,p_role:null},bek?"İstek reddedildi":"Üyelik kaldırıldı");S.f.memDel="";memLoad();break}
    case"pvSerit":{pvOkYukle(true);S.f.pm=S.f.pm||{tab:"mac",fmt:"post"};S.f.pm.pvU=1;const f=S.f.pv||(S.f.pv={});f.sek="plan";f.k=el.dataset.k||"";f.fmt=PV_MD[f.k]&&PV_MD[f.k].fmt==="g"?"gonderi":f.fmt;f.mid=el.dataset.mid||"";f.pid=el.dataset.pid||"";PVS.vid=null;S.f.ynAc="";S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break}
    case"pmOpen":pvOkYukle(true);S.f.pm=S.f.pm||{tab:"mac",fmt:"post"};if(S.f.pv){S.f.pv.k="";S.f.pv.sek=""}if(S.tab==="gecmis"&&S.view){const vm=S.matches.find(x=>x.id===S.view&&x.state==="bitti");if(vm){S.f.pm.tab=["mac","not"].includes(S.f.pm.tab)?S.f.pm.tab:"mac";S.f.pm.mid=vm.id}}S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break;
    case"betPick":{if(!BET.amt)BET.amt=betDefAmt();const k=el.dataset.k,v=el.dataset.v;const ix=BET.slip.findIndex(l=>l.k===k&&l.s===v);
      if(ix>=0)BET.slip.splice(ix,1);else{const n0=BET.slip.length;if(k==="skor")BET.slip=BET.slip.filter(l=>l.k.includes(":")||l.k==="skor");else if(!k.includes(":"))BET.slip=BET.slip.filter(l=>l.k!=="skor");if(BET.slip.length<n0)toast("Skor tahmini, diğer maç seçimleriyle aynı tahmine girmez");const g=betGrp(k);const j=BET.slip.findIndex(l=>betGrp(l.k)===g);const leg={k,s:v,l:el.dataset.l,odd:+el.dataset.o};
        if(j>=0){if(BET.slip[j].k!==k)toast("Bu iki seçim aynı tahmine konamaz; öncekinin yerine geçti");BET.slip[j]=leg}else if(BET.slip.length>=4){toast(BET_ERR.legs);break}else BET.slip.push(leg)}
      render(true);break}
    case"betSk":{const m=betNext();const bd=m&&BET.board[m.id];if(!bd||!bd.skor)break;const c=betSk(bd);const t=el.dataset.t;c[t]=Math.max(0,Math.min(20,c[t]+(+el.dataset.d)));BET.sk=c;render(true);break}
    case"betClear":BET.slip=[];if(S.sheet&&S.sheet.type==="betSlip")S.sheet=null;render(true);break;
    case"tkYaris":S.tab="iddia";S.view=null;S.f.bt="sira";S.f.brs="sezon";S.f.bsz="";render(true);window.scrollTo(0,0);break;
    case"pushQuiet":{const was=!!PUSH.quiet;PUSH.quiet=!was;render(true);
      try{const r=await rpc("push_prefs_set",{p_off:PUSH.off||[],p_quiet:PUSH.quiet});if(!r||!r.ok)throw 0;PUSH.quiet=!!r.quiet}catch(_){PUSH.quiet=was;toast("Kaydedilemedi");render(true)}break}
    case"kurEkle":{const e=BIP;if(!e)break;BIP=null;try{e.prompt();await e.userChoice}catch(_){}render(true);break}
    case"pushCat":{const k=el.dataset.k;const o=PUSH.off||[];const was=o.slice();PUSH.off=o.includes(k)?o.filter(x=>x!==k):[...o,k];render(true);
      try{const r=await rpc("push_prefs_set",{p_off:PUSH.off});if(!r||!r.ok)throw 0;PUSH.off=r.off||[]}catch(_){PUSH.off=was;toast("Kaydedilemedi");render(true)}break}
    case"betDaily":{const m=betNext();const bd=m&&BET.board[m.id];if(!bd)break;BET.slip=betDailyLegs(bd);if(!BET.amt)BET.amt=betDefAmt();S.sheet={type:"betSlip"};render(true);break}
    case"betCopy":{const m=betNext();const bd=m&&BET.board[m.id];const c=BET.feed&&BET.feed.rows.find(x=>x.id===id);if(!bd||!c)break;const me=myPid();const L=[];
      for(const l of c.legs||[]){if(l.k.includes(":")){if(l.k.split(":")[1]===me)continue;const pl=(bd.players||[]).find(p=>p.p===l.k.split(":")[1]);const o=pl&&pl.o.find(x=>x.k===l.k);if(o)L.push({k:l.k,s:"e",l:l.l,odd:o.odd})}
        else if(l.k==="skor"){const[a,b]=String(l.s).split("-").map(Number);const od=bd.skor&&bd.skor[a]&&bd.skor[a][b];if(od)L.push({k:l.k,s:l.s,l:l.l,odd:od})}
        else{const mk=bd.markets.find(x=>x.k===l.k);const o=mk&&mk.o.find(x=>x.s===l.s);if(o)L.push({k:l.k,s:l.s,l:l.l,odd:o.odd})}}
      if(!L.length){toast("Bu tahminin seçimleri artık oynanamıyor");break}if(L.length<(c.legs||[]).length)toast("Bazı seçimler eklenemedi (kendi adına tahmin ya da kapanan seçenek)");
      BET.slip=L;if(!BET.amt)BET.amt=betDefAmt();S.f.bt="oyna";S.sheet={type:"betSlip"};render(true);break}
    case"betCom":if(tahminYok()){toast(tahminYokMsg());break}S.sheet={type:"betCom",id};BET.com=null;render(true);try{const r=await rpc("bet_comments_read",{p_coupon:id});if(r&&r.ok){betComPut(id,r);if(S.sheet&&S.sheet.type==="betCom"){betComPatch();odaBottom()}}}catch(_){}break;
    case"betComSel":if(S.sheet){if(Date.now()-(ODA.tch||0)<900){ODA.lp=false;break}S.sheet.info=null;S.sheet.rep=null;S.sheet.sel=String(S.sheet.sel)===String(el.dataset.v)?null:el.dataset.v;betComPatch()}break;
    case"betComReply":if(S.sheet){S.sheet.reply=el.dataset.v||null;S.sheet.sel=null;S.sheet.info=null;betComPatch();const t=$("#betComTxt");if(t&&el.dataset.v)try{t.focus()}catch(_){}}break;
    case"betComInfo":if(S.sheet){S.sheet.info=el.dataset.v;S.sheet.sel=null;betComPatch()}break;
    case"betComCopy":{const x=BET.com&&BET.com.rows.find(r=>String(r.id)===String(el.dataset.v));if(!x)break;let ok=false;try{await navigator.clipboard.writeText(x.b);ok=true}catch(_){try{const t=document.createElement("textarea");t.value=x.b;t.style.cssText="position:fixed;opacity:0";document.body.appendChild(t);t.select();ok=document.execCommand("copy");t.remove()}catch(_){}}toast(ok?"Kopyalandı":"Kopyalanamadı");if(S.sheet){S.sheet.sel=null;betComPatch()}break}
    case"betComSend":{const t=$("#betComTxt");const v=(t&&t.value||"").trim();if(!v)break;t.value="";odaGrow(t);betAtList(null);const sh=S.sheet;sh.sel=null;sh.info=null;sh.busy=1;const rpId=sh.reply||null;sh.reply=null;
      if(BET.com&&BET.com.id===id){BET.com.rows.push({id:"t"+Date.now(),p:myPid(),b:v,r:rpId,at:new Date().toISOString(),tmp:1});betComPatch();odaBottom()}
      const men=Object.keys(sh.men||{}).filter(p=>new RegExp("(^|\\s)@"+firstName(nameOf(p)).replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?=$|[\\s.,!?;:])","iu").test(v));sh.men={};
      try{const r=await rpc("bet_comment",Object.assign({p_coupon:id,p_body:v},rpId?{p_reply:rpId}:{},men.length?{p_men:men}:{}));if(r&&r.ok){betComPut(id,r);const up=L=>{if(!L)return;const c=L.rows.find(x=>x.id===id);if(c)c.nc=r.rows.length};up(BET.feed);Object.values(BET.lists).forEach(up)}else{toast("Yorum gönderilemedi");if(BET.com)BET.com.rows=BET.com.rows.filter(x=>!x.tmp);if(t&&!t.value)t.value=v}}catch(_){toast("Bağlantı yok");if(BET.com)BET.com.rows=BET.com.rows.filter(x=>!x.tmp);if(t&&!t.value)t.value=v}
      if(S.sheet===sh){sh.busy=0;betComPatch();odaBottom()}break}
    case"betComDel":if(S.sheet){S.sheet.sel=null}try{const r=await rpc("bet_comment_del",{p_id:el.dataset.v});if(r&&r.ok&&BET.com){BET.com.rows=BET.com.rows.filter(x=>x.id!==el.dataset.v);const up=L=>{if(!L)return;const c=L.rows.find(x=>x.id===BET.com.id);if(c)c.nc=BET.com.rows.length};up(BET.feed);Object.values(BET.lists).forEach(up);if(S.sheet)S.sheet.sel=null;betComPatch()}}catch(_){}break;
    case"betFollow":{const on=!betFollows().includes(id);try{const r=await rpc("bet_follow",{p_target:id,p_on:on});if(r&&r.ok){if(BET.feed)BET.feed.f=r.f;toast(on?"Takip ediliyor: tahminleri zilde görünür, iddialı tahmin yapınca ve tutunca bildirim gelir":"Takipten çıkıldı");render(true)}}catch(_){toast("Bağlantı yok")}break}
    case"odaOpen":S.sheet={type:"oda",mid:id,tab:"sohbet",from:+LS.get("y_oda_"+id)||0,nwP:true};odaSeen(id);odaSeenSrv(id);odaReadSrv(id);render(true);odaYerles();odaLoad(id,true);{const c=document.getElementById("odaCard"),m=S.matches.find(x=>x.id===id);if(c&&m)c.outerHTML=odaCard(m)}break;
    case"odaSide":if(S.sheet){S.sheet.side=el.dataset.v;S.sheet.sel=null;S.sheet.info=null;S.sheet.reply=null;odaRender(true);odaReadSrv(S.sheet.mid)}break;
    case"odaSend":{const t=$("#odaTxt");const v=(t&&t.value||"").trim();if(!v)break;t.value="";odaGrow(t);odaAtList(null);const sh=S.sheet,rp=sh.reply||null,an=!!sh.ann;sh.reply=null;sh.sel=null;sh.ann=false;sh.plus=false;sh.nwP=false;sh.dn=0;
      if(sh.edit){const eid=sh.edit;sh.edit=null;try{const r=await rpc("room_edit",{p_msg:+eid,p_body:v});if(r&&r.ok){ODA.d[sh.mid]=r;odaPatch()}else{toast(r&&r.error==="late"?"Düzenleme süresi doldu (5 dakika)":"Düzenlenemedi");odaPatch()}}catch(_){toast("Bağlantı yok");odaPatch()}break}
      const d=odaRoom(ODA.d[sh.mid]);if(d&&d.msgs&&!an){d.msgs.push({id:"t"+Date.now(),p:myPid(),k:"msg",b:v,t:new Date().toISOString(),r:rp,tmp:1});odaPatch();odaBottom()}
      if(await odaDo("room_send",{p_match:sh.mid,p_body:v,p_quick:an?"duyuru":null,p_reply:rp&&!an?+rp:null},an)){if(an)toast("Duyuru gönderildi");odaBottom()}else{const d2=odaRoom(ODA.d[sh.mid]);if(d2&&d2.msgs){d2.msgs=d2.msgs.filter(x=>!x.tmp);odaPatch()}if(t&&!t.value)t.value=v}break}
    case"betAtPick":{const t=$("#betComTxt");if(!t)break;if(S.sheet&&el.dataset.v!=="*")(S.sheet.men=S.sheet.men||{})[el.dataset.v]=1;const p=t.selectionStart??t.value.length;const a=t.value.slice(0,p).replace(/(^|\s)@[^\s@]*$/,"$1@"+(el.dataset.v==="*"?"herkes":firstName(nameOf(el.dataset.v)))+" ");t.value=(a+t.value.slice(p)).slice(0,140);try{t.focus();t.setSelectionRange(a.length,a.length)}catch(_){}odaGrow(t);betAtList(null);break}
    case"odaAtPick":{const t=$("#odaTxt");if(!t)break;const p=t.selectionStart??t.value.length;const a=t.value.slice(0,p).replace(/(^|\s)@[^\s@]*$/,"$1@"+(el.dataset.v==="*"?"herkes":firstName(nameOf(el.dataset.v)))+" ");t.value=a+t.value.slice(p);try{t.focus();t.setSelectionRange(a.length,a.length)}catch(_){}odaGrow(t);odaAtList(null);break}
    case"odaEdit":{const sh=S.sheet;const x=odaMsgOf(odaRoom(ODA.d[sh.mid]),el.dataset.v);if(!x)break;sh.edit=x.id;sh.sel=null;sh.reply=null;odaPatch();const t=$("#odaTxt");if(t){t.value=x.b;odaGrow(t);try{t.focus()}catch(_){}}break}
    case"odaEditX":if(S.sheet){S.sheet.edit=null;const t=$("#odaTxt");if(t){t.value="";odaGrow(t)}odaPatch()}break;
    case"odaDown":{const L=document.getElementById("odaMsgs");if(L)L.scrollTo({top:L.scrollHeight,behavior:"smooth"});if(S.sheet)S.sheet.dn=0;break}
    case"odaMute":{const d=odaRoom(ODA.d[S.sheet.mid]);const on=!(d&&d.mute);if(await odaDo("room_mute",{p_match:S.sheet.mid,p_on:on},true))toast(on?"Sessize alındı. Bahsetmeler ve duyurular yine gelir":"Oda bildirimleri açıldı");break}
    case"odaMk":if(S.sheet){const v=el.dataset.v,saha=el.classList.contains("oda-tk");S.sheet.mk=S.sheet.mk===v?null:v;S.sheet.mkTop=saha&&S.sheet.mk?v:null;odaRender(true);if(S.sheet.mk){const x=document.getElementById("mk-"+v);const t=x&&(saha?x.querySelector(".oda-mr"):x);if(t)t.scrollIntoView({block:"nearest",behavior:"smooth"})}}break;
    case"odaNote":{const v=($("#odaNt")||{}).value||"";if(await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{pnote:{r:el.dataset.v,t:v}}},true))toast(v.trim()?"Not kaydedildi":"Not silindi");break}
    case"odaDone":await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{done:+el.dataset.v}},true);break;
    case"odaTaskQ":{const t=$("#odaTask");if(t)t.value=el.dataset.v;break}
    case"odaSel":if(S.sheet){if(Date.now()-(ODA.tch||0)<900){ODA.lp=false;break}S.sheet.info=null;S.sheet.rep=null;S.sheet.sel=String(S.sheet.sel)===String(el.dataset.v)?null:el.dataset.v;odaPatch()}break;
    case"odaSelX":if(ODA.lpX){ODA.lpX=false;break}// basılı tutup bırakınca gelen dokunuş menüyü kapatmasın
      if(S.sheet){S.sheet.sel=null;S.sheet.info=null;S.sheet.rep=null;chatPatch()}break;
    case"odaInfo":if(S.sheet){S.sheet.info=el.dataset.v;S.sheet.sel=null;odaPatch()}break;
    case"odaCopy":{const x=S.sheet&&odaMsgOf(odaRoom(ODA.d[S.sheet.mid]),el.dataset.v);if(!x)break;let ok=false;try{await navigator.clipboard.writeText(x.b);ok=true}catch(_){try{const t=document.createElement("textarea");t.value=x.b;t.style.cssText="position:fixed;opacity:0";document.body.appendChild(t);t.select();ok=document.execCommand("copy");t.remove()}catch(_){}}toast(ok?"Kopyalandı":"Kopyalanamadı");S.sheet.sel=null;odaPatch();break}
    case"odaLike":S.sheet.sel=null;await odaDo("room_like",{p_msg:+id,p_v:+el.dataset.v});break;
    case"odaReply":if(S.sheet){S.sheet.reply=el.dataset.v?+el.dataset.v:null;S.sheet.sel=null;odaPatch();const t=$("#odaTxt");if(t&&el.dataset.v)try{t.focus()}catch(_){}}break;
    case"odaVote":await odaDo("room_vote",{p_msg:+id,p_opt:+el.dataset.v});break;
    case"odaDel":await odaDo("room_del",{p_msg:+el.dataset.v});break;
    case"odaFwd":{const sh=S.sheet;if(!sh)break;sh.sel=null;try{const r=await rpc("room_hsend",{p_match:sh.mid,p_fwd:+el.dataset.v});if(r&&r.ok){ODA.d[sh.mid]=r;sh.side="H";sh.reply=null;toast("Maç sonu odasına iletildi");odaRender(true);odaBottom()}else{toast(r&&r.error==="dup"?"Bu mesaj zaten iletilmiş":ODA_ERR[r&&r.error]||"İletilemedi");odaPatch()}}catch(_){toast("Bağlantı yok");odaPatch()}break}
    case"odaAssign":{const p=($("#odaTaskP")||{}).value||"",t=$("#odaTask");const v=(t&&t.value||"").trim();if(!p){eksik("Önce oyuncu seç","#odaTaskP");break}if(v.length<2){eksik("Görevi yaz","#odaTask");break}const hh=($("#odaTaskH")||{}).value||"";t.value="";$("#odaTaskP").value="";if($("#odaTaskH"))$("#odaTaskH").value="";if(await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{assign:{t:v,p,h:hh}}},true))toast(p===myPid()?"Görev eklendi":"Görev verildi, bildirim gitti");break}
    case"odaTaskDel":await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{deltask:+el.dataset.v}},true);break;
    case"odaAnnT":if(S.sheet){S.sheet.ann=!S.sheet.ann;S.sheet.reply=null;S.sheet.plus=false;odaRender(true);const t=$("#odaTxt");if(t&&S.sheet.ann)try{t.focus()}catch(_){}}break;
    case"odaPinX":if(S.sheet){S.sheet.pinE=false;odaRender(true)}break;
    case"odaNudge":try{const r=await rpc("room_nudge",{p_msg:+id});toast(r&&r.ok?(r.n?r.n+" kişi dürtüldü":"Dürtülecek Kimse Yok"):r&&r.error==="wait"?"Az önce dürtüldü, 10 dakika bekle":"Yapılamadı")}catch(_){toast("Bağlantı yok")}break;
    case"odaPollT":if(S.sheet){S.sheet.poll=!S.sheet.poll;S.sheet.plus=false;odaRender(true);const q=$("#odaPq");if(q)try{q.focus()}catch(_){}}break;
    case"odaPlus":if(S.sheet){S.sheet.plus=!S.sheet.plus;odaRender(true)}break;
    case"odaGstT":if(S.sheet){S.sheet.gst=!S.sheet.gst;S.sheet.plus=false;S.sheet.gl=null;odaRender(true);if(S.sheet.gst){const mid=S.sheet.mid;try{const r=await rpc("room_guest_list",{p_match:mid});if(S.sheet&&S.sheet.mid===mid&&S.sheet.gst){S.sheet.gl=r&&r.ok?r:{in:[],rows:[]};odaRender(true)}}catch(_){if(S.sheet&&S.sheet.gst){S.sheet.gl={in:[],rows:[]};odaRender(true)}}}}break;
    case"odaGstSet":{if(!S.sheet)break;const mid=S.sheet.mid;const on=!!el.dataset.v;const self=id===myPid();let r=null;try{r=await rpc("room_guest_set",{p_match:mid,p_player:id,p_on:on})}catch(_){}
      if(!r||!r.ok){toast(({var:"Bu oyuncu zaten bir odada misafir",kadro:"Bu oyuncu bu hafta kadroda",uye:"Sadece onaylı üyeler misafir olabilir",dolu:"Bir odaya en fazla 5 misafir alınabilir",guest:"Misafirler Bunu Yapamaz",closed:"Oda kapalı"})[r&&r.error]||"Yapılamadı");break}
      if(self&&!on){S.sheet=null;ODA.at[mid]=0;delete ODA.d[mid];render(true);odaLoad(mid,true);toast("Odadan çıktın");break}
      toast(on?firstName(nameOf(id))+" odaya misafir alındı":firstName(nameOf(id))+" odadan çıkarıldı");const G=S.sheet.gl;if(G){if(on){G.rows=(G.rows||[]).filter(x=>x!==id);G.in=[...(G.in||[]),id]}else{G.in=(G.in||[]).filter(x=>x!==id);G.rows=[...(G.rows||[]),id]}}odaRender(true);odaLoad(mid,true);break}
    case"odaPollSend":{const q=($("#odaPq")||{}).value||"";const o=[0,1,2].map(i=>(($("#odaPo"+i)||{}).value||"").trim()).filter(Boolean);if(q.trim().length<2||o.length<2){eksik("Soru ve en az iki seçenek yaz",q.trim().length<2&&"#odaPq",...(o.length<2?["#odaPo0","#odaPo1"].filter(x=>!String(($(x)||{}).value||"").trim()):[]));break}S.sheet.poll=false;await odaDo("room_poll",{p_match:S.sheet.mid,p_q:q,p_opts:o},true);break}
    case"odaPinT":if(S.sheet){S.sheet.pinE=true;S.sheet.plus=false;odaRender(true);const q=$("#odaPin");if(q)try{q.focus()}catch(_){}}break;
    case"odaPinSave":{const v=($("#odaPin")||{}).value||"";S.sheet.pinE=false;await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{pin:v}},true);break}
    case"betInfo":S.sheet={type:"betInfo"};render(true);break;
    case"betNotes":S.sheet={type:"betNotes",seen:betSeen()};betMarkSeen();render(true);betLoad("notes",null,true);break;
    case"betNoteGo":{const k=el.dataset.v,c=el.dataset.c;if((k==="yorum"||k==="yorum2"||k==="bahset")&&c){S.sheet={type:"betCom",id:c};BET.com=null;render(true);try{const r=await rpc("bet_comments_read",{p_coupon:c});if(r&&r.ok){betComPut(c,r);if(S.sheet&&S.sheet.type==="betCom")render(true)}}catch(_){}break}
      routeGo("iddia/"+((k==="kupon"||k==="tuttu")?"herkes":"kupon")+(c?"/"+c:""));break}
    case"betAmt":BET.amt=el.dataset.v;{const i=$("#betAmt");if(i)i.value=el.dataset.v;const w=$("#betWin");if(w&&BET.slip.length)w.textContent=fJ(Math.round(+el.dataset.v*betOdd()))}if(!(S.sheet&&S.sheet.type==="betSlip"))render(true);break;
    case"betPlace":{const amt=Math.floor(+BET.amt||+($("#betAmt")?.value)||0);if(!BET.slip.length||BET.busy)break;if(amt<10){eksik("Ne kadar oynayacağını seç",".tz-kp,.tz-mk");const kp=document.querySelector(".tz-kp,.tz-mk");if(kp)kp.scrollIntoView({block:"center",behavior:RM?"auto":"smooth"});break}BET.busy=1;render(true);
      try{const r=await rpc("bet_place",{p_match:id,p_legs:BET.slip.map(l=>({k:l.k,s:l.s})),p_stake:amt});
        if(r&&r.ok){toast(`Tahmin yapıldı · olası kazanç ${fJ(Math.round(amt*r.odd))} sikke`);BET.slip=[];if(S.sheet&&S.sheet.type==="betSlip")S.sheet=null;BET.amt="";const me=myPid();BET.at={};betLoad("board",id,1);betLoad("tbl",0,1);if(me)betLoad("list",me,1)}
        else toast(BET_ERR[r&&r.error]||"Tahmin yapılamadı")}catch(_){toast("Bağlantı yok, tahmin yapılamadı")}
      BET.busy=0;render(true);break}
    case"betCancel":try{const r=await rpc("bet_cancel",{p_bet:id});if(r&&r.ok){toast("Tahmin geri alındı, sikke iade edildi");BET.at={};const m=betNext();if(m)betLoad("board",m.id,1);betLoad("tbl",0,1);const me=myPid();if(me)betLoad("list",me,1)}else toast(r&&r.error==="closed"?"Geri alma süresi doldu":BET_ERR[r&&r.error]||"Geri alınamadı")}catch(_){toast("Bağlantı yok")}break;
    case"filter":S.filter=el.dataset.v;render(true);break;
    case"cmpOpen":S.sheet={type:"cmp",a:id||S.me||"",b:id&&S.me&&id!==S.me?S.me:""};render(true);break;
    case"sqMode":S.f.sqMode=!S.f.sqMode;S.f.kmenu=false;render(true);break;
    case"setSq":{const p=P(id);if(!p)break;const v=!!el.dataset.v;if(!!p.yedek===v)break;p.yedek=v;render(true);await A("admin_set_yedek",{p_id:id,p_yedek:v},p.name+(v?" yedek kadroda":" as kadroda"));break}
    case"back":S.view=null;S.f.htw=0;render(true);window.scrollTo(0,0);break;
    case"htwOpen":S.f.htw=id;render(true);window.scrollTo(0,0);break;
    case"seasonStory":stSeason(+id);break;
    case"seasonSave":{const L=+(S.f.sLen||sLen());await A("admin_season",{p_len:L,p_close:false},"Sezon ayarı kaydedildi");await load(true);break}
    case"calcReset":{if(!S.f.cReset){S.f.cReset=1;render(true);break}S.f.cReset=0;const r=await A("admin_calc_reset",{p_season:curYr()},"Oyuncu kartları yeniden hesaplanıyor");if(r){await load(true);compute();const n=await calcSync();toast(n+" maç yeniden hesaplandı");render(true)}break}
    case"szOnTog":{if(!S.admin)break;if(SZ_ON){SZ_ON=0;S.sheet=null;toast("Önizleme kapandı");render(true);break}
      if(yeniSez()){toast("Yeni sezon zaten başladı");break}const w=seasonAwards(sonYr());if(!w||!w.champ){toast("Bu sezonda biten maç yok");break}const mod=el.dataset.v==="2"?2:1;SZ_ON=mod;S.f.setp="";S.tab="mac";S.sheet=null;
      if(mod===2){render(true);toast("Önizleme: yeni sezon başlamış gibi")}else{render(true);stSeason(sonYr())}break}
    case"seasonClose":{if(!S.f.sClose){S.f.sClose=1;render(true);break}S.f.sClose=0;await A("admin_season",{p_len:sLen(),p_close:true},"Sezon bitirildi");await load(true);break}
    case"story":S._stChain=false;stOpen(id,0);break;
    case"stDetail":stClose();S.view=id;S.tab="gecmis";render(true);window.scrollTo(0,0);break;
    case"stX":stClose();break;
    case"viewm":S.view=id;S.f.htw=0;S.tab="gecmis";render(true);window.scrollTo(0,0);break;
    case"suggNew":{const o=S.f.sugg;let n;do{n=NAMEP[Math.floor(Math.random()*NAMEP.length)]}while(n===o);S.f.sugg=n;render(true);break}
    case"createMatch":{const sg=sugg();const na=cleanName(S.f.newNameA||"")||sg[0],nb=cleanName(S.f.newNameB||"")||sg[1];
      const r=await A("admin_create_match",{p_date:S.f.newDate||nextDay(+S.settings.day),p_time:S.f.newTime||S.settings.time},"Maç açıldı, şimdi kadroyu kur");if(r&&r.id){const c=CUP(),cn=cupNext(c);if(cn){const pa=cupSide(c,cn,"a"),pb=cupSide(c,cn,"b");const c2=JSON.parse(JSON.stringify(c));c2.res[cn.id]={mid:r.id,sa:"A"};
        await A("admin_set_names",{p_id:r.id,p_a:cupTakim(pa),p_b:cupTakim(pb)});await A("admin_set_captains",{p_id:r.id,p_cap_a:pa,p_cap_b:pb});await cupSave(c2,"Kupa maçı açıldı · gelenler işaretlenince Dengeli kur");S.f.newNameA=S.f.newNameB="";await load(true);render(true);break}
      await A("admin_set_names",{p_id:r.id,p_a:na,p_b:nb});S.f.newNameA=S.f.newNameB="";TEAM.A=na;TEAM.B=nb;startEditor(r.id,[],[]);S.teams.poolOpen=true;render(true)}break}
    case"perf":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f[el.dataset.s||"sd_"+el.dataset.m];if(!m||!sd)break;sd.perf=sd.perf||{};const pid=el.dataset.p,v=+el.dataset.v;
      if(sd.perf[pid]===v){delete sd.perf[pid]}else{sd.perf[pid]=v}
      S.f.confirmFinish=null;if(sd.events)sdSave(m,sd);render(true);break}
    case"trkOpen":{const m=S.matches.find(x=>x.id===id);if(!m)break;const f={};plAll(m).forEach(pid=>{const t=trkOf(m,pid)||{};f[pid]={};TRK.forEach(([k])=>{f[pid][k]=t[k]!=null?String(Math.round(t[k]*10)/10).replace(".",","):""})});S.f.trk=f;S.f.trkOpen=plAll(m).find(pid=>!trkOf(m,pid))||null;S.sheet={type:"trk",mid:id};render(true);break}
    case"trkYok":{const m=S.matches.find(x=>x.id===id);if(!m)break;if(S.f.trkYok!==id){S.f.trkYok=id;render(true);break}S.f.trkYok=null;
      const r=await A("admin_track_skip",{p_id:id},"Saha verisi yok olarak işaretlendi, notlar açıklandı");if(r){m.track={_yok:true};compute();await notesSync(id);if(S.sheet&&S.sheet.type==="trk")S.sheet=null}render(true);break}
    case"trkSave":{const m=S.matches.find(x=>x.id===id);const f=S.f.trk||{};const out={};let bad=null;
      for(const[pid,v]of Object.entries(f)){const o={};for(const[k,l]of TRK){const raw=String(v[k]??"").trim().replace(",",".").replace("%","");if(raw==="")continue;const x=+raw;const lim={rt:10,km:15,hiz:45,spr:200,pas:400,isa:100,pp:150,tk:60,pa:60,dri:60,pt:150}[k];if(!isFinite(x)||x<0||x>lim){bad=nameOf(pid)+": "+l;break}o[k]=Math.round(x*10)/10}if(bad)break;if(Object.keys(o).length)out[pid]=o}
      if(bad){toast("Değeri kontrol et · "+bad);break}
      const n=Object.keys(out).length;
      if(m&&trkWait(m)&&n>0&&n<TRK_MIN&&S.f.trkAz!==id){S.f.trkAz=id;toast(`Yalnız ${n} oyuncu: notlar şimdi açıklanır, saha verisi notu etkilemez · emin isen yine Kaydet`);render(true);break}
      const eks=Object.keys(out).filter(i=>(out[i].pas==null)!==(out[i].isa==null));// biri eksikse Pas Puanı çıkmaz
      if(eks.length&&S.f.trkAz!==id){S.f.trkAz=id;toast(`Pas ya da isabet eksik: ${eks.length>3?eks.length+" oyuncu":eks.map(i=>firstName(nameOf(i))).join(", ")} · emin isen yine Kaydet`,0,"uyari");render(true);break}
      S.f.trkAz=null;const r=await A("admin_track_save",{p_id:id,p_data:out},n?(n<TRK_MIN?n+" oyuncu kaydedildi · yansıması için en az "+TRK_MIN+" gerekir":n+" oyuncunun verisi kaydedildi, notlar güncellendi"):"Saha verileri silindi");if(r){S.sheet=null;S.f.mtab="saha";if(m)m.track=out;compute();await notesSync(id)}render(true);break}
    case"elOpen":{const m=S.matches.find(x=>x.id===id);if(!m)break;S.f["el_"+id]={};S.sheet={type:"elnot",mid:id};render(true);break}
    case"saveEl":{const m=S.matches.find(x=>x.id===id);const f=S.f["el_"+id]||{};const inf=S.mInfo[id];if(!m||!inf||!inf.pts)break;let bad="";const n={};
      for(const[pid,r]of Object.entries(inf.pts)){if(!r||!isFinite(r.pts))continue;const au=r.auto!=null?r.auto:r.pts;let el=r.el;
        if(f[pid]!=null){const t=String(f[pid]).trim().replace(",",".");if(t==="")el=null;else{const v=+t;if(!isFinite(v)||v<NOTE.min||v>NOTE.max){bad=nameOf(pid);break}el=Math.round(v*10)/10}}
        n[pid]={n:Math.round((el!=null?el:au)*10)/10};if(el!=null)n[pid].el=el}
      if(bad){toast(bad+" için 1 ile 10 arası bir not yaz");break}
      const r=await A("admin_set_notes",{p_id:id,p_notes:n},"Maç notları kaydedildi, kartlar güncellendi");if(r){delete S.f["el_"+id];S.sheet=null;render(true)}break}
    case"evalOpen":{const m=S.matches.find(x=>x.id===id);if(!m)break;S.f["ev_"+id]=exFrom(m.stats);S.sheet={type:"eval",mid:id};render(true);break}
    case"saveEval":{const m=S.matches.find(x=>x.id===id);const ev=S.f["ev_"+id];if(!m||!ev)break;const pl=plAll(m);const q=perfQuota(pl.length),c=[0,0,0,0];for(const pid of pl){const v=+ev.perf[pid];if(v)c[v-1]++}
      const ex={};for(const pid of pl){const o={};if(ev.perf[pid])o.k=ev.perf[pid];EXK.forEach(k=>{if((ev[k]||{})[pid])o[k]=ev[k][pid]});if(Object.keys(o).length)ex[pid]=o}
      const r=await A("admin_set_extras",{p_id:id,p_extras:ex},"Değerlendirme kaydedildi, kartlar güncellendi");if(r){delete S.f["ev_"+id];S.sheet=null;render(true)}break}
    case"setWhen":{const w=S.f["when_"+id]||{};const m=S.matches.find(x=>x.id===id);if(!m)break;const d=w.d||m.date,t=(w.t||m.time||"").slice(0,5);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)){eksik("Tarih ve saati kontrol et",`[data-bind^="when_${id}."]`);break}
      const r=await A("admin_move_match",{p_id:id,p_date:d,p_time:t});if(r){delete S.f["when_"+id];toast(r.notified?"Maç ertelendi, oyunculara haber verildi":"Tarih ve saat güncellendi")}break}
    case"kdZaman":{const m=S.matches.find(x=>x.id===id);if(!m||!S.admin)break;const w=S.f["kz_"+id]||{},z=kdYer(kdTs(m));const d=w.d||z.y,t=w.t||z.t;const ts=Date.parse(d+"T"+t+":00+03:00");
      if(!ts){eksik("Günü ve saati kontrol et",`[data-bind^="kz_${id}."]`);break}if(ts<Date.now()){eksik("Geçmiş bir zaman seçilemez",`[data-bind^="kz_${id}."]`);break}
      if(ts>Date.parse(m.date+"T"+String(m.time||"21:00").slice(0,5)+":00+03:00")-72e5){eksik("Kadro maçtan en az 2 saat önce açıklanmalı",`[data-bind^="kz_${id}."]`);break}
      const r=await A("admin_kadro_zaman",{p_id:id,p_ts:new Date(ts).toISOString()});if(r){delete S.f["kz_"+id];S.f["kdz_"+id]=false;const y=S.matches.find(x=>x.id===id)||m;toast("Kadro "+kdNe(y,1)+" açıklanacak");render(true)}break}
    case"iptalAsk":S.f.iptal=S.f.iptal===id?null:id;render(true);break;
    case"iptalOk":{S.f.iptal=null;if(S.sheet&&S.sheet.type==="mng")S.sheet=null;S.teams=null;delete S.f["sd_"+id];LS.del("y_sd_"+id);
      const r=await A("admin_cancel_match",{p_id:id});if(r){toast(r.iade?"Maç iptal edildi · tahminler iade edildi":"Maç iptal edildi");iptalLoad()}break}
    case"delMatch":if(S.f.delMatch!==id){S.f.delMatch=id;render(true);break}S.f.delMatch=null;if(S.sheet&&S.sheet.type==="mng")S.sheet=null;S.teams=null;S.view=null;delete S.f["sd_"+id];LS.del("y_sd_"+id);await A("admin_archive_match",{p_id:id},"Maç silindi, tüm etkileri geri alındı");break;
    case"copy":{const tx=el.dataset.txt;try{await navigator.clipboard.writeText(tx);toast("Kopyalandı")}catch(_){toast("Kopyalanamadı, metni elle seç")}break}
    case"balance":{const ids=t?[...t.A,...t.B]:[];if(ids.length<4){toast("Önce en az 4 oyuncu seç");break}
      {const ck=cupKap(id);if(ck&&(!ids.includes(ck.A)||!ids.includes(ck.B))){toast("Önce iki kupa kaptanını da takıma ekle");break}}dengeYaz(id,ids,t);break}
    case"editTeams":{const m=S.matches.find(x=>x.id===id);startEditor(id,m.team_a||[],m.team_b||[],m.form_a,m.form_b,m.lineup_a,m.lineup_b,m.pos_a,m.pos_b);render(true);break}
    case"kTog":{if(!S.admin||el.disabled)break;const m=S.matches.find(x=>x.id===el.dataset.m);if(!m)break;const v=(m.rsvp||{})[el.dataset.p]==="g"?"n":"g";
      if(v==="g"&&m.kadro_oto!=null&&yIsaretli(m)>=CAP){toast(CAP+" oyuncu tamam, önce birini çıkar");break}
      m.rsvp={...(m.rsvp||{}),[el.dataset.p]:v};render(true);const r=await act("rsvp",{p_match:m.id,p_player:el.dataset.p,p_value:v});if(!r){toast("Kaydedilemedi");await load()}else kdPlanla();break}
    case"kdSis":{if(!S.admin)break;const m=S.matches.find(x=>x.id===id);if(!m)break;const v=!m.kadro_oto;m.kadro_oto=v;render(true);if(!await A("admin_kadro_oto",{p_id:id,p_on:v},v?"Kadroyu sistem belirleyecek":"Kadroyu sen kuracaksın")){m.kadro_oto=!v;render(true)}else{KDP.k="";kdPlanla()}break}
    case"dsAc":{const m=S.matches.find(x=>x.id===id);if(!m||!S.admin)break;if(m.state==="kayit")S.f.ysub="kadro";const ids=rsvpLists(m).kadro.map(p=>p.id);if(ids.length<4||ids.length%2){toast(ids.length<4?"Önce en az 4 oyuncu işaretle":"Oyuncu sayısı çift olmalı");break}
      const ck=cupKap(id);if(ck){const yok=[ck.A,ck.B].filter(x=>!ids.includes(x));if(yok.length){toast(shortName(nameOf(yok[0]))+" işaretli değil");break}dsBasla(id,ids,ck.A,ck.B)}else S.f.ds={mid:id,ids,A:[],B:[],kap:[],gec:[]};S.teams=null;render(true);window.scrollTo(0,0);break}
    case"dsKap":{const d=S.f.ds;if(!d)break;d.kap=d.kap.includes(id)?d.kap.filter(x=>x!==id):[...d.kap,id].slice(-2);render(true);break}
    case"dsBas":{const d=S.f.ds;if(!d||d.kap.length!==2)break;dsBasla(d.mid,d.ids,d.kap[0],d.kap[1]);render(true);window.scrollTo(0,0);break}
    case"dsAl":{const d=S.f.ds;if(!d)break;const z=dsDurum(d);if(!z.k||!z.kalan.includes(id)||!z.ok(id))break;d[z.k].push(id);d.gec.push(z.k);render(true);break}
    case"dsGeri":{const d=S.f.ds;const k=d&&d.gec.pop();if(k){d[k].pop();render(true)}break}
    case"dsCik":S.f.ds=null;render(true);break;
    case"dsBit":{const d=S.f.ds;if(!d||dsDurum(d).k)break;const D=dengeVeri([...d.A,...d.B],d.mid);startEditor(d.mid,d.A,d.B,dengeForm(d.A,D),dengeForm(d.B,D));S.teams.ca=d.A[0];S.teams.cb=d.B[0];S.f.ds=null;render(true);window.scrollTo(0,0);break}
    case"kdTog":case"kdAs":case"kdAl":{if(!S.admin||S.f.kdIs)break;const m=S.matches.find(x=>x.id===el.dataset.m),p=P(a==="kdTog"?el.dataset.p:id);if(!m||!p||m.state!=="kayit")break;const on=a!=="kdTog"||!kdSec(m,p);
      if(on&&!kdSec(m,p)&&kdDolu(m))break;kdDeg(m,p,on);if(a==="kdAs")S.f.kdS.as[p.id]=1;render(true);break}
    case"kdOnce":{if(!S.admin||S.f.kdIs)break;const m=S.matches.find(x=>x.id===id),pm=lastFinM();if(!m||!pm)break;let k=CAP-kdSecL(m).length,e=0;plAll(pm).map(P).forEach(p=>{if(p&&!p.guest&&!p.archived&&!kdYok(p)&&!kdSec(m,p)&&k>0){kdDeg(m,p,true);k--;e++}});if(!e)toast("Eklenecek oyuncu yok");render(true);break}
    case"kdKay":{if(!S.admin)break;const m=S.matches.find(x=>x.id===id);if(!m)break;const v=el.dataset.v;if(await kdKaydet(m)&&v==="cik"){S.f.ysub="";S.f.ymid="";render(true);window.scrollTo(0,0)}break}
    case"kdCik":S.f.kdSor=1;render(true);break;
    case"kdAt":S.f.kdS=null;S.f.kdSor=0;S.f.ysub="";S.f.ymid="";render(true);window.scrollTo(0,0);break;
    case"kdKur":{if(!S.admin)break;const m=S.matches.find(x=>x.id===id);if(!m)break;if(kdFark(m)){toast("Önce seçimini kaydet");break}const ids=rsvpLists(m).kadro.map(p=>p.id);if(ids.length<4){toast("Önce en az 4 oyuncu seç");break}
      const ck=cupKap(id),yok=ck?[ck.A,ck.B].filter(x=>!ids.includes(x)):[];if(yok.length){toast(shortName(nameOf(yok[0]))+" seçili değil, yukarıdaki kupa kartından ertele");break}dengeYaz(id,ids);window.scrollTo(0,0);break}
    case"cupKura":{if(!S.admin)break;if(!S.f.cupKuraOk){S.f.cupKuraOk=1;render(true);break}S.f.cupKuraOk=0;const k=cupKura();if(k.err){toast(k.err);break}
      if(k.om){const a=k.om.cap_a,b=k.om.cap_b;await A("admin_set_names",{p_id:k.om.id,p_a:cupTakim(a),p_b:cupTakim(b)})}
      if(await cupSave(k.cup,"Kura çekildi · Yelek Kupası başladı")){await load(true);render(true);window.scrollTo(0,0)}break}
    case"cupPen":{const c=CUP();if(!S.admin||!c||!c.res[id])break;const pk=id+(el.dataset.v==="B"?"B":"A");if(S.f.cupPenOk!==pk){S.f.cupPenOk=pk;render(true);break}S.f.cupPenOk="";
      if(c.res[id].pen){const m=cupMatch(c,id),k=el.dataset.v==="B"?"B":"A";if(!cupPenDuzL(c).includes(id)||c.res[id].pen===k)break;const sd={a:+m.score_a,b:+m.score_b,kp:k};const cd=cupDuz(m,sd);await cupFin(m.id,sd,cd);
        const ok=CUP().res[id].pen===k;if(ok){S.f.cupPenAc="";if(!cd)toast("Penaltı sonucu düzeltildi");else await load(true)}render(true);break}
      const c2=JSON.parse(JSON.stringify(c));c2.res[id].pen=el.dataset.v==="B"?"B":"A";if(await cupSave(c2,"Penaltı sonucu kaydedildi"))render(true);break}
    case"cupPenAc":S.f.cupPenAc=id||"";S.f.cupPenOk="";render(true);if(id)window.scrollTo(0,0);break;
    case"cupErt":{const c=CUP();if(!S.admin||!c)break;if(S.f.cupErt!==id){S.f.cupErt=id;render(true);break}S.f.cupErt=null;
      const r0=c.res[id];const m=cupMatch(c,id);if(!r0||!m||m.state==="bitti")break;const i0=c.order.indexOf(id);
      const y=cupErtY(c,id);
      if(!y){toast("Bu turda başka eşleşme yok · hükmen kararı ver");render(true);break}
      const c2=JSON.parse(JSON.stringify(c));c2.order=c2.order.filter(x=>x!==id);c2.order.splice(c2.order.indexOf(y)+1,0,id);delete c2.res[id];c2.res[y]={mid:m.id,sa:"A"};
      const n=cupN(c,y),pa=cupSide(c,n,"a"),pb=cupSide(c,n,"b");
      await A("admin_set_names",{p_id:m.id,p_a:cupTakim(pa),p_b:cupTakim(pb)});await A("admin_set_captains",{p_id:m.id,p_cap_a:pa,p_cap_b:pb});
      if(m.state==="takim")await A("admin_set_state",{p_id:m.id,p_state:"kayit"});
      if(await cupSave(c2,"Eşleşme sonraki haftaya kaydı · bu hafta "+shortName(nameOf(pa))+" – "+shortName(nameOf(pb)))){await load(true);render(true)}break}
    case"cupHk":{const c=CUP();if(!S.admin||!c)break;const k=el.dataset.v==="b"?"b":"a";if(S.f.cupHk!==id+":"+k){S.f.cupHk=id+":"+k;render(true);break}S.f.cupHk=null;
      const n=cupN(c,id),r0=c.res[id]||{};const m=cupMatch(c,id);if(!n||cupErtY(c,id)||m&&m.state==="bitti")break;const w=cupSide(c,n,k);
      const c2=JSON.parse(JSON.stringify(c));c2.res[id]={hk:k};
      if(m){const sg=NAMEP[rnd(NAMEP.length)];await A("admin_set_names",{p_id:m.id,p_a:sg[0],p_b:sg[1]});await A("admin_set_captains",{p_id:m.id,p_cap_a:null,p_cap_b:null});if(m.state==="takim")await A("admin_set_state",{p_id:m.id,p_state:"kayit"})}
      if(await cupSave(c2,shortName(nameOf(w))+" hükmen tur atladı"+(m?" · bu hafta kupasız lig maçı":""))){S.teams=null;await load(true);render(true)}break}
    case"manual":{const m=S.matches.find(x=>x.id===id);if(m.team_a&&m.team_a.length)startEditor(id,m.team_a,m.team_b,m.form_a,m.form_b,m.lineup_a,m.lineup_b,m.pos_a,m.pos_b);else startEditor(id,[],[],t?.fa,t?.fb);S.teams.poolOpen=true;render(true);break}
    case"fwdTakim":await A("admin_set_state",{p_id:id,p_state:"takim"},"Kadrolar değişmeden geri açıldı");break;
    case"cancelTeams":S.teams=null;render(true);break;
    case"fv":S.fv=el.dataset.v;render(true);break;
    case"setCap":{if(cupKap(t.mid)){toast("Kupa maçında kaptanlar eşleşmeden gelir");break}const s2=t.sel;const k=s2.team.toLowerCase();const pid=s2.kind==="slot"?t["l"+k][s2.idx]:s2.pid;if(!pid)break;
      const was=t["c"+k]===pid;t["c"+k]=was?null:pid;t.sel=null;toast(was?"Kaptanlık kaldırıldı":shortName(nameOf(pid))+" "+TEAM[s2.team]+" kaptanı");render(true);break}
    case"swapBibs":{if(cupKap(t.mid)){toast("Kupa maçında yelekler eşleşmeye göre sabit");break}[t.ca,t.cb]=[t.cb,t.ca];[t.A,t.B]=[t.B,t.A];[t.fa,t.fb]=[t.fb,t.fa];[t.la,t.lb]=[t.lb,t.la];[t.pa,t.pb]=[t.pb,t.pa];t.sel=null;toast("Yelekler değişti");render(true);break}
    case"form":{const k=el.dataset.k.toLowerCase();const r=alignTo(t["l"+k],t["p"+k],el.dataset.f);t["f"+k]=el.dataset.f;t["p"+k]=r.P;t["l"+k]=r.L;t.sel=null;render(true);break}
    case"autoPlace":t.la=autoLineup(t.A,t.fa);t.lb=autoLineup(t.B,t.fb);t.pa=slotsOf(t.fa);t.pb=slotsOf(t.fb);t.sel=null;render(true);break;
    case"poolAdd":{const k=el.dataset.k;if(t.A.includes(id)||t.B.includes(id))break;t[k].push(id);t.view=k;const L=t["l"+k.toLowerCase()];
      if(posOf(P(id))==="KL"&&!L[0])L[0]=id;else{let e2=L.findIndex((x,i)=>i>0&&!x);if(e2<0&&!L[0])e2=0;if(e2>=0)L[e2]=id}render(true);break}
    case"toPool":{const s2=t.sel;const k=s2.team;const L=t["l"+k.toLowerCase()];const pid=s2.kind==="slot"?L[s2.idx]:s2.pid;if(!pid)break;if(cupKilit(t,pid)){toast("Kupa kaptanı takımdan çıkarılamaz · yedeğe alınabilir");break}t[k]=t[k].filter(x=>x!==pid);const i=L.indexOf(pid);if(i>=0)L[i]=null;t.sel=null;render(true);break}
    case"slot":tapSlot(el.dataset.k,+el.dataset.i);render(true);break;
    case"bench":tapBench(el.dataset.k,id);render(true);break;
    case"unsel":t.sel=null;render(true);break;
    case"subWith":{const s2=t.sel;if(!s2||s2.kind!=="slot")break;const k=s2.team,o=k==="A"?"B":"A",L=t["l"+k.toLowerCase()],LO=t["l"+o.toLowerCase()];const cur=L[s2.idx];
      if(t[o].includes(id)&&(cupKilit(t,id)||cupKilit(t,cur))){toast("Kupa kaptanı diğer takıma geçemez");break}
      if(t[k].includes(id)){const j=L.indexOf(id);if(j>=0){L[j]=cur;L[s2.idx]=id}else L[s2.idx]=id}
      else if(t[o].includes(id)){const j=LO.indexOf(id);t[o]=t[o].filter(x=>x!==id);t[k].push(id);L[s2.idx]=id;
        if(cur){t[k]=t[k].filter(x=>x!==cur);t[o].push(cur);if(j>=0)LO[j]=cur}else if(j>=0)LO[j]=null}
      else{t[k].push(id);L[s2.idx]=id}
      t.sel=null;toast(cur?`${shortName(nameOf(cur))} ⇄ ${shortName(nameOf(id))}`:`${shortName(nameOf(id))} sahaya girdi`);render(true);break}
    case"toBench":{const L=t["l"+t.sel.team.toLowerCase()];L[t.sel.idx]=null;t.sel=null;render(true);break}
    case"saveTeams":{if(!t.A.length||!t.B.length){toast("İki takımda da oyuncu olmalı");break}if(!t.la[0]||!t.lb[0]){toast("İki takıma da kaleci yerleştir");break}
      {const ck=cupKap(t.mid);if(ck){if(!t.A.includes(ck.A)||!t.B.includes(ck.B)){toast(`Kupa: ${shortName(nameOf(ck.A))} ${TEAM.A}, ${shortName(nameOf(ck.B))} ${TEAM.B} takımında olmalı`);break}t.ca=ck.A;t.cb=ck.B}}
      const c=capsOf(t);const pd={team_a:t.A,team_b:t.B,form_a:t.fa,form_b:t.fb,lineup_a:t.la,lineup_b:t.lb,pos_a:t.pa,pos_b:t.pb,cap_a:c.A,cap_b:c.B};const m0=S.matches.find(x=>x.id===t.mid);const r=await A("admin_publish_lineup",{p_id:t.mid,p_data:pd});if(r){if(!m0||m0.state!=="bitti")for(const x of[...t.A,...t.B]){const p=P(x);if(p&&!p.guest&&UNAVAIL.includes(stOf(p)))await act("set_status",{p_player:x,p_type:"hazir",p_until:null,p_note:""})}// kadroya alınan gelemeyen artık Hazır
        toast(r.guncel>0?`Kadrolar kaydedildi · ${r.guncel} kişiye haber verildi`:"Kadrolar Kaydedildi");S.teams=null;render(true)}break}
    case"gStart":{const sd=S.f["sd_"+el.dataset.m];if(!sd)break;S.f.stOwn=false;sd.step={ph:"scorer",side:el.dataset.side};render(true);break}
    case"mngOpen":{S.sheet=null;{const m=S.matches.find(x=>x.id===id);if(m&&m.state!=="bitti"){S.f.ysub="mng";S.f.ymid=""}else{S.f.ymid=id;S.f.ysub="duz"}}S.f.htw=0;S.view=null;goTab("yonet");render(true);window.scrollTo(0,0);break}
    case"ySub":S.f.ysub=el.dataset.v||"";S.f.ymid="";S.f.yTkBen=0;render(true);window.scrollTo(0,0);break;
    case"benTakim":if(!S.admin)break;S.f.ysub="takim";S.f.ymid="";S.f.yTkBen=1;goTab("yonet");break;
    case"ySet":S.f.ysub="set:"+(el.dataset.v||"");render(true);window.scrollTo(0,0);break;
    case"stTab":{S.f.stTab=el.dataset.v;const sd=Object.values(S.f).find(x=>x&&x.step);if(sd)sd.step=null;render(true);const sh=$(".sheet");if(sh)sh.scrollTop=0;break}
    case"gEdit":{const sd=S.f["sd_"+el.dataset.m];if(!sd)break;sd.step={ph:"assist",i:+el.dataset.i};render(true);break}
    case"gBack":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd||!m)break;if(sd.step&&sd.step.fresh&&sd.undo.length){const u=JSON.parse(sd.undo.pop());Object.assign(sd,{events:u.events,a:u.a,b:u.b,manual:u.manual,touched:u.touched});toast("Gol iptal edildi")}sd.step=null;sdSave(m,sd);render(true);break}
    case"awPick":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd||!m)break;const k=el.dataset.k,pid=el.dataset.p;snap(sd,{motm:"Maçın Adamı",gol:"Haftanın Golü",fiy:"Fiyasko"}[k]);sd[k]=sd[k]===pid?"":pid;S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"exTap":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f[el.dataset.s||"sd_"+el.dataset.m];const k=el.dataset.k,pid=el.dataset.p;if(!m||!sd)break;sd[k]=sd[k]||{};sd[k][pid]=(sd[k][pid]||0)+(+el.dataset.d);if(sd[k][pid]<=0)delete sd[k][pid];S.f.confirmFinish=null;if(sd.events)sdSave(m,sd);render(true);break}
    case"gCancel":{const sd=S.f["sd_"+el.dataset.m];if(sd){sd.step=null;render(true)}break}
    case"gScorer":case"gOwn":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd||!m)break;const pid=el.dataset.p;
      if(a==="gScorer"){snap(sd,shortName(nameOf(pid))+" golü");sd.events.push({t:"g",g:pid,a:null});sd.step={ph:"assist",i:sd.events.length-1,fresh:true}}
      else{snap(sd,shortName(nameOf(pid))+" kendi kalesine");sd.events.push({t:"og",p:pid});sd.step=null;toast(shortName(nameOf(pid))+" kendi kalesine")}
      syncScore(m,sd);S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"gAssist":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd||!sd.step)break;const e=sd.events[sd.step.i];if(e&&!sd.step.fresh)snap(sd,"asist değişikliği");S.f.confirmFinish=null;if(e){e.pk=!!el.dataset.pk;e.a=e.pk?null:(el.dataset.p||null)}sd.step=null;
      toast(e?("⚽ "+shortName(nameOf(e.g))+(e.pk?" · penaltı golü":e.a?" · asist "+shortName(nameOf(e.a)):"")):"");sdSave(m,sd);render(true);break}
    case"evPk":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd||!m)break;const e=sd.events[+el.dataset.i];if(!e||e.t!=="g")break;
      snap(sd,"penaltı işareti");e.pk=!e.pk;if(e.pk)e.a=null;S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"ywOl":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=m&&sdOf(m);if(!sd)break;const v=el.dataset.v,k=el.dataset.k,p=el.dataset.p;
      if(v==="ac"){S.f.ywOl="sec";S.f.ywOlM=m.id;render(true);window.scrollTo(0,0);break}if(v==="kapat"){S.f.ywOl="";render(true);break}if(v==="tur"){S.f.ywOl=k;render(true);break}
      if(v==="pksil"){const e=sd.events[+el.dataset.i];if(!e||e.t!=="g")break;snap(sd,"penaltı işareti kaldırıldı");e.pk=false}
      else if(v==="ekle"&&p){const nm=shortName(nameOf(p));
        if(k==="og"){snap(sd,nm+" kendi kalesine");sd.events.push({t:"og",p});sd.touched=true;syncScore(m,sd)}
        else if(k==="pg"){const ev=sd.events;let i=-1;for(let j=ev.length-1;j>=0;j--)if(ev[j].t==="g"&&ev[j].g===p&&!ev[j].pk){if(i<0||!ev[j].a){i=j;if(!ev[j].a)break}}if(i<0)break;
          snap(sd,nm+" penaltı golü");const e=ev[i];if(e.a){ev.push({t:"a",p:e.a});e.a=null}e.pk=true}
        else if(EXK.includes(k)){sd[k]=sd[k]||{};sd[k][p]=(sd[k][p]||0)+1}
        else break;
        toast(nm+" · "+(YW_OLA[k]||"").toLocaleLowerCase("tr"));S.f.ywOl=""}
      else break;
      S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"ywGA":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=m&&sdOf(m);if(!sd)break;const p=el.dataset.p,k=el.dataset.k,d=+el.dataset.d;const ev=sd.events;const nm=shortName(nameOf(p));
      if(k==="g"&&d>0){snap(sd,nm+" golü");ev.push({t:"g",g:p,a:null})}
      else if(k==="g"){let i=-1;for(let j=ev.length-1;j>=0;j--)if(ev[j].t==="g"&&ev[j].g===p){if(i<0||!ev[j].a){i=j;if(!ev[j].a)break}}if(i<0)break;snap(sd,nm+" golü silindi");const e=ev[i];ev.splice(i,1);if(e.a)ev.push({t:"a",p:e.a})}
      else if(d>0){const sdP=sideOf(m,p);let i=-1;for(let j=ev.length-1;j>=0;j--){const e=ev[j];if(e.t==="g"&&!e.a&&!e.pk&&e.g!==p&&sideOf(m,e.g)===sdP){i=j;break}}snap(sd,nm+" asisti");if(i>=0)ev[i].a=p;else ev.push({t:"a",p})}
      else{let i=-1;for(let j=ev.length-1;j>=0;j--)if(ev[j].t==="a"&&ev[j].p===p){i=j;break}snap(sd,nm+" asisti silindi");if(i>=0)ev.splice(i,1);else{for(let j=ev.length-1;j>=0;j--)if(ev[j].t==="g"&&ev[j].a===p){ev[j].a=null;break}}}
      sd.step=null;sd.touched=true;syncScore(m,sd);S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"ywAt":{const a=S.f.ed;if(!a)break;const g=attrSet(a.pos).find(x=>x[0]===el.dataset.k);if(!g)break;const d=+el.dataset.d;for(const[sk]of g[3]){const kk=g[0]+"_"+sk;a.attrs[kk]=clamp(subVal(a.attrs,g[0],sk)+d,30,95)}render(true);break}
    case"evDel":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd)break;const i=+el.dataset.i;const e=sd.events[i];if(!e)break;
      snap(sd,evLabel(e)+" silindi");sd.events.splice(i,1);sd.step=null;syncScore(m,sd);S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"undo":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd||!sd.undo.length)break;const u=JSON.parse(sd.undo.pop());
      Object.assign(sd,{events:u.events,a:u.a,b:u.b,manual:u.manual,touched:u.touched,motm:u.motm,gol:u.gol||"",fiy:u.fiy||"",step:null});S.f.confirmFinish=null;sdSave(m,sd);toast("Geri alındı: "+u.l);render(true);break}
    case"draftDel":{if(S.f.delDraft!==id){S.f.delDraft=id;render(true);setTimeout(()=>{if(S.f.delDraft===id){S.f.delDraft=null;render()}},4000);break}
      S.f.delDraft=null;delete S.f["sd_"+id];LS.del("y_sd_"+id);S.f.confirmFinish=null;const m=S.matches.find(x=>x.id===id);if(S.sheet&&S.sheet.type==="stats"&&m)sdOf(m);toast("Taslak silindi");render(true);break}
    case"statSheet":{const m=S.matches.find(x=>x.id===id);if(m){sdOf(m);S.f.stTab="gol";S.sheet={type:"stats",mid:id};render(true)}break}
    case"zeroScore":{const m=S.matches.find(x=>x.id===id);const sd=S.f["sd_"+id];if(!sd)break;snap(sd,"0–0");sd.a=0;sd.b=0;sd.touched=true;sd.manual=true;sdSave(m,sd);render(true);break}
    case"stKp":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd||!m)break;sd.kp=sd.kp===el.dataset.v?null:(el.dataset.v==="B"?"B":"A");S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"sc":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f["sd_"+el.dataset.m];if(!sd)break;snap(sd,"skor değişikliği");sd.touched=true;sd.manual=true;sd[el.dataset.side]=clamp(sd[el.dataset.side]+(+el.dataset.d),0,60);S.f.confirmFinish=null;sdSave(m,sd);render(true);break}
    case"fillScore":{const m=S.matches.find(x=>x.id===id);const sd=S.f["sd_"+id];if(!sd)break;snap(sd,"skor düzeltme");sd.manual=false;sd.touched=true;syncScore(m,sd);sdSave(m,sd);render(true);break}
    case"voteOpen":{const m=S.matches.find(x=>x.id===id);const voter=el.dataset.v;if(!m||!voter)break;let v={};
      {const vs0=S.vst[id];if(vs0&&((voter===myPid()&&vs0.mine)||(Array.isArray(vs0.voters)&&vs0.voters.includes(voter)))){toast("Oy verildi, değiştirilemez");break}}
      if(voter===myPid()&&S.vst[id]&&S.vst[id].mine)v={...S.vst[id].mine};
      let motm="",fiy="",gol="";
      if(voter!==myPid()&&S.admin){const r=await A("admin_votes",{p_match:id});if(r){for(const x of r.rows||[])if(x.f===voter)v[x.t]=x.v;const pk=(r.picks||[]).find(x=>x.f===voter);if(pk){motm=pk.m||"";fiy=pk.y||"";gol=pk.g||""}}}
      else if(S.admin&&!(S.vst[id]&&S.vst[id].mine)){const r=await A("admin_votes",{p_match:id});if(r)for(const x of r.rows||[])if(x.f===voter)v[x.t]=x.v}if(voter===myPid()&&S.vst[id]&&S.vst[id].pick){motm=S.vst[id].pick.motm||"";fiy=S.vst[id].pick.fiy||"";gol=S.vst[id].pick.gol||""}
      const all=voteList(m,voter);const first=all.findIndex(x=>!v[x]);S.f.vt={mid:id,voter,v,motm,fiy,gol,i:first<0?0:first,son:first<0&&all.length>0};S.sheet={type:"vote",mid:id};render(true);break}
    case"vPick":{const vt=S.f.vt;const m=vt&&S.matches.find(x=>x.id===vt.mid);if(!vt||!m)break;const p=el.dataset.p,k=+el.dataset.v;vt.v[p]=k;if(vt.motm===p&&k!==1)vt.motm="";if(vt.fiy===p&&k!==4)vt.fiy="";
      {const all=voteList(m,vt.voter);if(all.every(x=>vt.v[x])){vt.son=true;vt.sa=0}else{const q=all.findIndex((x,j)=>j>vt.i&&!vt.v[x]);vt.i=q>=0?q:all.findIndex(x=>!vt.v[x])}}// seçince sıradaki oyuncu (PRT 3)
      render(true);break}
    case"vNext":{const vt=S.f.vt;const m=vt&&S.matches.find(x=>x.id===vt.mid);if(!vt||!m)break;const all=voteList(m,vt.voter);if(all.every(x=>vt.v[x])){vt.son=true;vt.sa=0}else if(vt.i<all.length-1)vt.i++;else{const q=all.findIndex(x=>!vt.v[x]);if(q>=0)vt.i=q}render(true);break}
    case"vBack":{const vt=S.f.vt;const m=vt&&S.matches.find(x=>x.id===vt.mid);if(!vt||!m)break;if(vt.son&&vt.sa>=1){vt.sa--}else if(vt.son){vt.son=false;vt.i=voteList(m,vt.voter).length-1}else if(vt.i>0)vt.i--;render(true);break}
    case"vSa":{const vt=S.f.vt;if(!vt||!vt.motm)break;const k=+el.dataset.v||1;if(k===2&&!vt.fiy)break;vt.sa=k;render(true);break}
    case"vGol":{const vt=S.f.vt;if(!vt)break;vt.gol=vt.gol===el.dataset.p?"":el.dataset.p;render(true);break}
    case"rzBas":if(S.sheet&&S.sheet.type==="player"){S.sheet.bas=el.dataset.v?1:0;S.sheet.rz=null;if(S.sheet.bas)rzHepsiGoruldu(S.sheet.id);render(true);window.scrollTo(0,0);{const sh=document.querySelector(".sheet");if(sh)sh.scrollTop=0}}break;
    case"rzSz":if(S.sheet){S.sheet.rzSz=+el.dataset.v;S.sheet.rz=null;render(true)}break;
    case"rzSec":if(S.sheet){S.sheet.rz=el.dataset.v||null;render(true)}break;
    case"rzGor":{const me=myPid();if(!me)break;rzHepsiGoruldu(me);S.f.kSz="";S.sheet={type:"player",id:me,bas:1,rz:el.dataset.v||null};render(true);window.scrollTo(0,0);break}
    case"vMotm":{const vt=S.f.vt;if(!vt)break;vt.motm=vt.motm===el.dataset.p?"":el.dataset.p;render(true);break}
    case"vFiy":{const vt=S.f.vt;if(!vt)break;vt.fiy=vt.fiy===el.dataset.p?"":el.dataset.p;render(true);break}
    case"vSend":{const vt=S.f.vt;if(!vt)break;const r=await act("vote_submit",{p_match:vt.mid,p_voter:vt.voter,p_votes:vt.v,p_motm:vt.motm||null,p_fiy:vt.fiy||null,p_gol:vt.gol||null},"Oyların kaydedildi");if(r){S.f.vt=null;S.sheet=null;await vsLoad(vt.mid,true);render(true)}break}
    case"vDet":{const r=await A("admin_votes",{p_match:id});if(!r)break;S.f.vd={mid:id,rows:r.rows||[],dir:"f",sel:plAll(S.matches.find(x=>x.id===id)||{}).includes(myPid())?myPid():null};S.sheet={type:"vdet",mid:id};render(true);break}
    case"vdDir":if(S.f.vd){S.f.vd.dir=el.dataset.v;render(true)}break;
    case"vdSel":if(S.f.vd){S.f.vd.sel=el.dataset.p;render(true)}break;
    case"vCloseNo":S.f.vClose=null;render(true);break;
    case"vClose":{const m=S.matches.find(x=>x.id===id);if(!m)break;if(S.f.vClose!==id){S.f.vClose=id;render(true);break}await voteClose(m);break}
    case"vReopen":{if(S.f.vReopen!==id){S.f.vReopen=id;render(true);break}S.f.vReopen=null;const r=await A("admin_vote_reopen",{p_match:id},"Oylama yeniden açıldı");if(r){delete S.vst[id];render(true)}break}
    case"finish":{if(S.f.confirmFinish!==id){S.f.confirmFinish=id;render(true);break}S.f.confirmFinish=null;
      const sd=S.f["sd_"+id];const m=S.matches.find(x=>x.id===id);const so=statsOf(sd);const stats={};for(const pid of plAll(m)){const o=so[pid]||{};stats[pid]={g:+o.g||0,a:+o.a||0,og:+o.og||0};if(+o.pg)stats[pid].pg=+o.pg;if(+o.k)stats[pid].k=+o.k;EXK.forEach(k=>{if(+o[k])stats[pid][k]=+o[k]})}
      if(vOn(m))for(const pid in stats){delete stats[pid].k;const k=+(m.stats||{})[pid]?.k;if(k)stats[pid].k=k}
      if(!sd.touched){eksik("Önce skoru gir",".yw-sk");break}
      {const ck=cupOfMid(CUP(),id);if(ck&&sd.a===sd.b&&!sd.kp&&!CUP().res[ck.id].hk){toast("Kupa maçı berabere · penaltıları kazananı seç");render(true);break}}
      const cd=cupDuz(m,sd);if(cd&&cd.blok){toast("Sonraki tur maçı oynandı · tur atlayan değiştirilemez");break}
      {const pl0=plAll(m);const q=perfQuota(pl0.length),c=[0,0,0,0];for(const pid of pl0){const v=+(sd.perf||{})[pid];if(v)c[v-1]++}
}
      const pl=new Set(plAll(m));const links=sd.events.filter(e=>e.t==="g"&&pl.has(e.g)).map(x=>x.pk?{g:x.g,a:null,pk:true}:{g:x.g,a:x.a&&pl.has(x.a)&&sideOf(m,x.a)===sideOf(m,x.g)?x.a:null});
      const r=await A("admin_finish_match_v3",{p_id:id,p_score_a:sd.a,p_score_b:sd.b,p_stats:stats,p_motm:sd.motm||null,p_links:links});
      const sc=new Set(links.map(x=>x.g));const wasFin=m.state==="bitti";if(r)await cupFin(id,sd,cd);if(r)await A("admin_set_awards",{p_id:id,p_gol:sd.gol&&sc.has(sd.gol)?sd.gol:null,p_fiy:sd.fiy&&pl.has(sd.fiy)?sd.fiy:null},wasFin?"Maç güncellendi, kartlar yeniden hesaplandı":vPend(m)?"Skor kaydedildi, oylama açıldı":"Maç bitti, kartlar güncellendi");if(r){delete S.f["sd_"+id];LS.del("y_sd_"+id);S.sheet=null;await load(true);compute();await notesSync(id);const m2=S.matches.find(x=>x.id===id);if(!wasFin&&m2&&vPend(m2)){window.scrollTo(0,0);render(true)}else if(!wasFin){window.scrollTo(0,0);confetti();setTimeout(()=>{if(S.sheet)return;S.f.pm={tab:"mac",item:"skor",fmt:"post",mid:id};S.sheet={type:"pm"};render(true);toast("Maç sonucunu paylaş")},1800)}}break}
    case"reopen":{const m=S.matches.find(x=>x.id===id);if(!m)break;S.f.confReopen=null;delete S.f["sd_"+id];LS.del("y_sd_"+id);sdOf(m);S.f.stTab="gol";S.f.confirmFinish=null;S.sheet={type:"stats",mid:id};render(true);break}
    case"stType":S.f.st.type=el.dataset.v;render(true);break;
    case"stOpen":S.f.stOpen=!S.f.stOpen;S.f.st=null;render(true);break;
    case"peditOpen":S.f.ed=null;S.f.phPrev=null;S.f.ftPrev=null;S.f.ftMenu=0;S.f.delP=null;S.sheet={type:"pedit",id:S.sheet.id};render(true);{const sh=document.querySelector(".sheet");if(sh)sh.scrollTop=0}break;
    case"pback":S.sheet={type:"player",id:S.sheet.id};render(true);break;
    case"mePos":S.f.mePos=el.dataset.v;document.querySelectorAll(".mepos button").forEach(b=>{b.classList.toggle("on",b.dataset.v===S.f.mePos);b.setAttribute("aria-selected",b.dataset.v===S.f.mePos)});meFilter($("#meQ")?.value||"");break;
    case"prOpen":S.f.prOpen=el.dataset.v;render(true);break;
    case"apAna":{const ap=S.f.ap;if(!ap)break;const k=el.dataset.k,d=+el.dataset.d;const A=attrSet(ap.pos).find(x=>x[0]===k);if(!A)break;A[3].forEach(([sk])=>{ap.attrs[k+"_"+sk]=clamp(subVal(ap.attrs,k,sk)+d,30,95)});render(true);break}
    case"apMevki":{const ap=S.f.ap;if(!ap)break;const v=el.dataset.v;if(GROUP_POS[v]){if(EPOS[ap.epos]&&EPOS[ap.epos][0]===v)break;ap.epos=DEF_EPOS[GROUP_POS[v]]}else if(EPOS[v])ap.epos=v;const np=GROUP_POS[EPOS[ap.epos][0]];if(np!==ap.pos){ap.pos=np;ap.attrs={}}if(ap.alt===ap.epos)ap.alt="";render(true);break}
    case"apKadro":if(S.f.ap){S.f.ap.yedek=el.dataset.v;render(true)}break;
    case"atStep":{const inp=document.querySelector(`input[data-attr="${el.dataset.p}"][data-k="${el.dataset.k}"]`);if(inp){inp.value=clamp((+inp.value||30)+(+el.dataset.d),30,95);inp.dispatchEvent(new Event("input",{bubbles:true}))}break}
    case"saveStatus":{const p=P(S.sheet.id);const sf=S.f.st;await act("set_status",{p_player:p.id,p_type:sf.type,p_until:sf.type==="hazir"?null:(sf.until||null),p_note:sf.type==="hazir"?"":(sf.note||"")},"Durum güncellendi");S.f.st=null;S.f.stOpen=false;render(true);break}
    case"saveCard":{const p=P(S.sheet.id);const a2=S.f.ed;if(!String(a2.name||"").trim()){eksik("Ad boş olamaz",'[data-bind="ed.name"]');break}
      const ok=await A("admin_save_player_v2",{p_id:p.id,p_name:a2.name.trim(),p_pos:a2.pos,p_epos:a2.epos,p_alt:a2.alt||"",p_attrs:cleanAttrs(a2.pos,a2.attrs)},"Kart güncellendi");
      {const ag=String(a2.age??"").trim();const nv=ag===""?null:+ag;const cur=p.age!=null?p.age:null;
        if(ok&&nv!==cur){if(nv!=null&&(!Number.isInteger(nv)||nv<13||nv>80))toast("Yaş 13 ile 80 arasında olmalı");else await A("admin_set_age",{p_id:p.id,p_age:nv},"Yaş kaydedildi")}}
      if(ok&&!!a2.yedek!==!!p.yedek)await A("admin_set_yedek",{p_id:p.id,p_yedek:!!a2.yedek},a2.yedek?"Yedek kadroya alındı":"As kadroya alındı");S.f.ed=null;if(ok)S.sheet={type:"player",id:p.id};render(true);break}
    case"delPlayer":{const p=P(S.sheet.id);if(S.f.delP!==p.id){S.f.delP=p.id;render(true);break}const r=await A("admin_archive_player",{p_id:p.id},"Oyuncu kadrodan çıkarıldı");if(r){S.sheet=null;render(true)}break}
    case"phUse":await phSave();break;
    case"phCancel":S.f.phPrev=null;render(true);break;
    case"repAsk":if(S.sheet){S.sheet.rep=String(S.sheet.rep)===String(el.dataset.v)?null:(el.dataset.v||null);modPatch()}break;
    case"repSend":{let r=null;try{r=await rpc("report_add",{p_kind:el.dataset.k,p_ref:el.dataset.ref||null,p_target:id||null,p_reason:el.dataset.v,p_snap:el.dataset.s||null})}catch(_){}
      toast(r&&r.ok?"Şikâyetin yöneticiye iletildi":r&&r.error==="limit"?"Bugün çok fazla şikâyet gönderdin":"Gönderilemedi, tekrar dene");if(r&&r.ok&&S.sheet){S.sheet.rep=null;S.sheet.sel=null}modPatch();break}
    case"blkSet":{let r=null;try{r=await rpc("block_set",{p_player:id,p_on:el.dataset.v==="1"})}catch(_){}
      if(r&&r.ok){if(S.mem)S.mem.blocks=r.blocks||[];if(S.sheet){S.sheet.rep=null;S.sheet.sel=null}toast(el.dataset.v==="1"?"Engellendi: mesajları ve yorumları artık görünmez":"Engel kaldırıldı")}else toast("Yapılamadı, tekrar dene");modPatch();break}
    case"repClose":{let r=null;try{r=await rpc("report_close",{p_id:+el.dataset.v})}catch(_){}
      if(r&&r.ok){S.reps=(S.reps||[]).filter(x=>String(x.id)!==el.dataset.v);if(S.mem)S.mem.reports=S.reps.length;toast("Şikâyet kapatıldı")}else toast("Kapatılamadı, tekrar dene");render(true);break}
    case"kfrT":LS.set("y_kfr",kfrOn()?"0":"1");render(true);break;
    case"delLogo":{const r=await A("admin_set_logo",{p_data:""},"Logo kaldırıldı");if(r){S.logo="";S.logoV=0;S.settings.logo_v=(+S.settings.logo_v||0)+1;idbSet("lg","");phdRender();render(true)}break}
    case"delPhoto":{S.f.ftMenu=0;const r=await A("admin_set_photo",{p_id:id,p_data:""},"Fotoğraf kaldırıldı");if(r){delete S.photos[id];render(true)}break}
  }
});
function tapSlot(k,i){const t=S.teams;const L=t["l"+k.toLowerCase()];const s=t.sel;
  if(!s){t.sel={kind:"slot",team:k,idx:i};return}
  if(s.kind==="slot"&&s.team===k&&s.idx===i){t.sel=null;return}
  if(s.kind==="slot"&&s.team===k){const a1=L[s.idx],b1=L[i];[L[s.idx],L[i]]=[L[i],L[s.idx]];if(a1&&b1)toast(`${shortName(nameOf(a1))} ⇄ ${shortName(nameOf(b1))}`);t.sel=null;return}
  if(s.kind==="slot"){// takımlar arası (20 Aralık): iki oyuncu takım ve yer değiştirir; biri boşsa oyuncu o boş yere geçer
    const o=s.team,LO=t["l"+o.toLowerCase()];const a=LO[s.idx],b=L[i];
    if(!a&&!b){t.sel={kind:"slot",team:k,idx:i};return}
    if(cupKilit(t,a)||cupKilit(t,b)){toast("Kupa kaptanı diğer takıma geçemez");t.sel=null;return}
    if(a){t[o]=t[o].filter(x=>x!==a);t[k].push(a)}if(b){t[k]=t[k].filter(x=>x!==b);t[o].push(b)}
    L[i]=a||null;LO[s.idx]=b||null;t.sel=null;
    toast(a&&b?`${shortName(nameOf(a))} ⇄ ${shortName(nameOf(b))}`:`${shortName(nameOf(a||b))} ${TEAM[a?k:o]} takımına geçti`);return}
  if(s.team!==k){t.sel={kind:"slot",team:k,idx:i};return}
  L[i]=s.pid;t.sel=null}
function tapBench(k,pid){const t=S.teams;const s=t.sel;
  if(s&&s.kind==="slot"&&s.team===k){t["l"+k.toLowerCase()][s.idx]=pid;t.sel=null;return}
  t.sel=(s&&s.kind==="bench"&&s.pid===pid)?null:{kind:"bench",team:k,pid}}
/* fotoğraf: arka planı telefonda sil, baş-omuz hizala (model ilk kullanımda iner) */
const PHC={p:null};
function phLib(){return PHC.p||(PHC.p=(async()=>{
  if(!window.ort)await new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/ort/ort.wasm.min.js";s.onload=ok;s.onerror=()=>no(new Error("lib"));document.head.appendChild(s)});
  ort.env.wasm.wasmPaths=new URL("vendor/ort/",location.href).href;ort.env.wasm.numThreads=1;
  return ort.InferenceSession.create(new URL("vendor/ort/u2netp.onnx",location.href).href,{executionProviders:["wasm"]})})().catch(e=>{PHC.p=null;throw e}))}
/* arka plan silme modeli bir bölgeyi 320x320 görür; dönen maske bölge boyutunda (yalnız alfa) */
async function phAg(ses,wc,x,y,w,h){const N=320,sc=document.createElement("canvas");sc.width=sc.height=N;const sx=sc.getContext("2d",{willReadFrequently:true});sx.imageSmoothingQuality="high";sx.drawImage(wc,x,y,w,h,0,0,N,N);
  const px=sx.getImageData(0,0,N,N).data,f=new Float32Array(3*N*N);let mx=1;for(let i=0;i<px.length;i+=4)mx=Math.max(mx,px[i],px[i+1],px[i+2]);
  const mu=[.485,.456,.406],sd=[.229,.224,.225];for(let i=0,p=0;i<N*N;i++,p+=4)for(let c=0;c<3;c++)f[c*N*N+i]=(px[p+c]/mx-mu[c])/sd[c];
  const out=await ses.run({[ses.inputNames[0]]:new ort.Tensor("float32",f,[1,3,N,N])}),o=out[ses.outputNames[0]].data;
  let lo=1e9,hi=-1e9;for(let i=0;i<N*N;i++){if(o[i]<lo)lo=o[i];if(o[i]>hi)hi=o[i]}
  const md=sx.createImageData(N,N);for(let i=0;i<N*N;i++){let v=(o[i]-lo)/((hi-lo)||1);v=Math.max(0,Math.min(1,(v-.3)/.55));md.data[i*4+3]=Math.round(v*255)}sx.putImageData(md,0,0);
  const mc=document.createElement("canvas");mc.width=w;mc.height=h;const g=mc.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(sc,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<w*h;i++)a[i]=d[i*4+3];return a}
/* kenar temizliği: zemin rengi kenardan bulunur; kenar şeridinde zemine benzeyen pikseller silinir, yarı saydam saç tellerinden zemin rengi ayıklanır */
function phTemiz(D,A,W,H){const T=Math.max(2,Math.round(Math.min(W,H)*.02)),hs=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)],S=[];
  for(let y=0;y<H*.7;y+=2)for(let x=0;x<W;x+=2){if(x>=T&&x<W-T&&y>=T)continue;const k=(y*W+x)*4;S.push(k);for(let c=0;c<3;c++)hs[c][D[k+c]]++}
  if(S.length<50)return;const bg=hs.map(h=>{let n=0;for(let v=0;v<256;v++){n+=h[v];if(n>=S.length/2)return v}return 255});
  const dist=k=>Math.hypot(D[k]-bg[0],D[k+1]-bg[1],D[k+2]-bg[2]);let sp=0;for(const k of S)sp+=dist(k);if(sp/S.length>30)return;
  // kenara yakın mı: çevresinde (R) tam dolu olmayan bir piksel varsa
  const R=Math.max(3,Math.round(W*.02)),I=new Uint32Array((W+1)*(H+1));
  for(let y=0;y<H;y++){let r=0;for(let x=0;x<W;x++){r+=A[y*W+x]>=250?1:0;I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+r}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let a=A[i];if(!a)continue;
    const xa=Math.max(0,x-R),xb=Math.min(W,x+R+1),ya=Math.max(0,y-R),yb=Math.min(H,y+R+1);
    if(I[yb*(W+1)+xb]-I[ya*(W+1)+xb]-I[yb*(W+1)+xa]+I[ya*(W+1)+xa]===(xb-xa)*(yb-ya))continue;
    const k=i*4,d=dist(k);a=Math.round(a*Math.max(0,Math.min(1,(d-16)/44)));A[i]=a;
    if(a<80){A[i]=a>>1}else if(a<243){const f=a/255;for(let c=0;c<3;c++)D[k+c]=Math.max(0,Math.min(255,Math.round((D[k+c]-(1-f)*bg[c])/f)))}}}
async function phCut(img){
  const ses=await phLib(),iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,k=Math.min(1,1600/Math.max(iw,ih)),W=Math.round(iw*k),H=Math.round(ih*k);
  const wc=document.createElement("canvas");wc.width=W;wc.height=H;const wx=wc.getContext("2d",{willReadFrequently:true});wx.imageSmoothingQuality="high";wx.drawImage(img,0,0,W,H);
  const A=await phAg(ses,wc,0,0,W,H);
  // ikinci bakış: baş ve omuz çevresi kare kırpılıp yeniden; saç kenarı 2-3 kat daha ayrıntılı çıkar
  const ac=document.createElement("canvas");ac.width=W;ac.height=H;const ag=ac.getContext("2d");const AD=ag.createImageData(W,H);for(let i=0;i<W*H;i++)AD.data[i*4+3]=A[i];ag.putImageData(AD,0,0);
  const m0=phOlc(ac);if(!m0)throw new Error("bos");
  const S=Math.round(Math.min(W,H,m0.hw*2.2));if(S>=32&&S<Math.min(W,H)*.92){const x0=Math.round(Math.max(0,Math.min(W-S,m0.cx-S/2))),y0=Math.round(Math.max(0,Math.min(H-S,m0.y0-S*.12)));
    const B=await phAg(ses,wc,x0,y0,S,S),F=Math.max(2,Math.round(S*.08));
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){const e=Math.min(x,S-1-x,y,S-1-y),t=Math.min(1,e/F),i=(y0+y)*W+x0+x;A[i]=Math.round(A[i]*(1-t)+B[y*S+x]*t)}}
  // geçişi daralt: büyütülmüş maskenin bulanık kenarı beyaz hale bırakmasın
  for(let i=0;i<W*H;i++){const v=A[i];A[i]=v<=64?0:v>=192?255:Math.round((v-64)*255/128)}
  // kenarı içeri çek (yaklaşık 1/600 genişlik): zeminle karışmış en dış piksel halkası kalmasın
  {const r=Math.max(1,Math.round(W/600)),T=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let m=255;for(let dx=-r;dx<=r;dx++){const v=A[y*W+Math.max(0,Math.min(W-1,x+dx))];if(v<m)m=v}T[y*W+x]=m}
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){let m=255;for(let dy=-r;dy<=r;dy++){const v=T[Math.max(0,Math.min(H-1,y+dy))*W+x];if(v<m)m=v}A[y*W+x]=m}}
  const O=wx.getImageData(0,0,W,H),D=O.data;phTemiz(D,A,W,H);for(let i=0;i<W*H;i++)D[i*4+3]=A[i];wx.putImageData(O,0,0);
  const m=phOlc(wc);if(!m)throw new Error("bos");const c=phYerles(wc,m,768).c;if(!phUygun(c))throw new Error("olcu");
  return phKodla(c)}
async function uploadPhoto(id,file){S.f.ftMenu=0;
  if(!/^image\//.test(file.type||"image/")){toast("Lütfen bir fotoğraf seç");return}
  S.f.phPrev=null;S.f.phBusy=true;render(true);
  try{const url=URL.createObjectURL(file);let d="";
    let ne="";try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("img"));i.src=url});d=await phCut(img)}
    catch(e){console.warn(e);ne=String(e&&e.message||"")}finally{URL.revokeObjectURL(url)}
    // ölçüye oturmayan fotoğraf kaydedilmez: herkes aynı boyda kalsın
    if(d)S.f.phPrev={id,d};else toast(ne==="bos"||ne==="olcu"?"Yüz ölçülemedi, başı ve omuzları görünen bir fotoğraf dene":ne==="img"?"Fotoğraf okunamadı, başka bir fotoğraf dene":"Arka plan silinemedi, fotoğraf kaydedilmedi. Bağlantını kontrol edip tekrar dene")}
  catch(_){toast("Fotoğraf okunamadı, başka bir fotoğraf dene")}
  S.f.phBusy=false;render(true);
}
async function phSave(){const v=S.f.phPrev;if(!v||S.f.phBusy)return;S.f.phBusy=true;render(true);
  try{const d=v.d;const r=await A("admin_set_photo",{p_id:v.id,p_data:d},"Fotoğraf yüklendi");if(r){S.photos[v.id]=d;S.f.phPrev=null}}
  catch(_){toast("Fotoğraf yüklenemedi, tekrar dene")}
  S.f.phBusy=false;render(true)}
function cleanAttrs(pos,a){const o={};for(const[k,,,subs]of attrSet(pos)){for(const[sk]of subs)o[k+"_"+sk]=clamp(subVal(a,k,sk),30,95);o[k]=mainVal(o,k,pos)}return o}
document.addEventListener("submit",async e=>{
  const f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();const kind=f.dataset.form;
  if(kind==="otpSend"){const o=S.f.otp||(S.f.otp={});const em=String(o.email||"").trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){eksik("Geçerli bir e-posta yaz",'[data-bind="otp.email"]');return}
    if(o.busy)return;o.busy=true;o.email=em;render(true);const sb=await authStart();
    try{if(!sb)throw 0;const{error}=await sb.auth.signInWithOtp({email:em,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});if(error)throw error;o.sent=true;o.code="";LS.set("y_auth","1");toast("Kod gönderildi")}
    catch(e){toast(/rate|limit|seconds/i.test(e&&e.message||"")?"Çok sık denedin, biraz bekleyip tekrar dene":"Kod gönderilemedi, tekrar dene")}finally{o.busy=false;render(true)}return}
  if(kind==="otpVerify"){const o=S.f.otp||{};const code=String(o.code||"").replace(/\D/g,"");if(code.length<6){eksik("Kodu yaz",'[data-bind="otp.code"]');return}
    if(o.busy)return;o.busy=true;render(true);const sb=await authStart();
    try{if(!sb)throw 0;const{data,error}=await sb.auth.verifyOtp({email:o.email,token:code,type:"email"});if(error||!data.session)throw error||0;
      S.f.otp={email:"",code:"",sent:false};if(S.sheet&&(S.sheet.type==="login"||S.sheet.type==="inapp"))S.sheet=null;S.session=data.session;sessionBackup(data.session);await afterAuth()}
    catch(e){toast(/expired/i.test(e&&e.message||"")?"Kodun süresi dolmuş, yeni kod iste":"Kod yanlış, tekrar dene")}finally{o.busy=false;render(true)}return}
  if(kind==="tcode"){const code=String(S.f.tcode||"").trim().toLowerCase();if(!code){eksik("Takım kodunu yaz",'[data-bind="tcode"]');return}
    try{const t=await rpc("team_by_code",{p_code:code});if(t&&t.id){LS.set("y_int","katil");S.f.tcode="";if(t.id!==TID&&TID>0)LS.set("y_onceki",String(TID));teamGo(t.id)}else toast("Bu kodla takım bulunamadı")}catch(_){toast("Takım bulunamadı")}return}
  if(kind==="addPlayer"){const ap=S.f.ap;const name=String(ap.name||"").trim();if(!name){eksik("Ad gir",'[data-bind="ap.name"]');return}
    const ag=String(ap.age??"").trim()===""?null:+ap.age;if(ag!=null&&(!Number.isInteger(ag)||ag<13||ag>80)){toast("Yaş 13 ile 80 arasında olmalı");return}
    if(ag==null&&S.f.apNoAge!==name){S.f.apNoAge=name;toast("Yaş boş: bu oyuncu Tahmin oynayamaz. Yine de eklemek için tekrar dokun");return}S.f.apNoAge="";
    const r=await A("admin_save_player_v2",{p_id:null,p_name:name,p_pos:ap.pos,p_epos:ap.epos,p_alt:ap.alt||"",p_attrs:cleanAttrs(ap.pos,ap.attrs)},name+" kadroya eklendi");
    if(r&&r.id&&ap.yedek)await A("admin_set_yedek",{p_id:r.id,p_yedek:true});
    if(r&&r.id&&ag!=null)await A("admin_set_age",{p_id:r.id,p_age:ag});
    if(r){S.f.ap={name:"",age:"",pos:ap.pos,epos:ap.epos,alt:"",yedek:ap.yedek||"",attrs:{}};render(true);setTimeout(()=>$("#apName")?.focus(),0)}}
  if(kind==="extGuest"){const f=S.f.ext;const name=String(S.f.extGuest||"").trim().replace(/\s+/g," ");if(!f||!name){toast("Misafirin adını yaz");return}
    const r=await A("admin_add_guest",{p_name:name},name+" misafir olarak kadroya eklendi");
    if(r&&r.id){f.team.push(r.id);(f.newG||(f.newG=[])).push(r.id);S.f.extGuest="";render(true)}}
  if(kind==="addGuest"){const t=S.teams;const name=String(S.f.guestName||"").trim();if(!t||!name){eksik("Misafirin adını yaz",'[data-bind="guestName"]');return}
    const k=t.view||"A";const r=await A("admin_add_guest",{p_name:name},name+" "+TEAM[k]+" takımına eklendi");
    if(r&&r.id){t[k].push(r.id);const L=t["l"+k.toLowerCase()];const e2=L.findIndex((x,i)=>i>0&&!x);if(e2>=0)L[e2]=r.id;S.f.guestName="";render(true)}}
  if(kind==="teamNew"){const f=S.f.tn||{};if(!String(f.name||"").trim()){eksik("Takım adını yaz",'[data-bind="tn.name"]');return}
    const pn=String(f.pn||"").trim().replace(/\s+/g," "),ag=+f.age;if(pn.length<3||!pn.includes(" ")){eksik("Kartın için adını ve soyadını yaz",'[data-bind="tn.pn"]');return}
    if(!Number.isInteger(ag)||ag<13||ag>80){toast(Number.isInteger(ag)&&ag>0&&ag<13?"Yelek 13 yaş ve üstü içindir":"Kartın için yaşını yaz");return}if(S.f.tnBusy)return;S.f.tnBusy=true;render(true);
    try{const r=await rpc("create_team",{p_name:f.name,p_field:f.field||"",p_day:+f.day||1,p_time:f.time||"21:00",p_ig:f.ig||"",p_card:tnCard(pn,f.epos||"MO",f.alt,ag)});
      if(r&&r.ok){if(r.pending){S.f.tnSent=f.name;S.f.tn=null;S.myTeams=null;return}LS.set("y_hos","");toast("Takım kuruldu");teamGo(r.id,r.slug);return}
      toast(r&&r.error==="limit"?"En fazla 3 takım kurabilirsin":r&&r.error==="card_name"?"Kartın için adını ve soyadını yaz":r&&r.error==="card_age"?"Yaş 13 ile 80 arasında olmalı":"Takım kurulamadı")}catch(_){toast("Takım kurulamadı")}finally{S.f.tnBusy=false;render(true)}}
  if(kind==="settings"){const s=S.f.set;if(!String(s.group_name||"").trim()){eksik("Ekip adını yaz",'[data-bind="set.group_name"]');return}await A("admin_save_settings_v2",{p_group:s.group_name,p_field:s.field_name,p_day:+s.day,p_time:s.time||"21:00",p_team_a:cleanName(s.team_a_name)||"Yelekliler",p_team_b:cleanName(s.team_b_name)||"Yeleksizler"},"Ayarlar kaydedildi");S.f.set=null;render(true)}
});
function setPath(path,v){const ks=path.split(".");let o=S.f;for(let i=0;i<ks.length-1;i++)o=o[ks[i]]||(o[ks[i]]={});o[ks[ks.length-1]]=v}
document.addEventListener("input",e=>{const t=e.target;
  if(t.classList&&t.classList.contains("eln")){const k="el_"+t.dataset.m;(S.f[k]||(S.f[k]={}))[t.dataset.el]=t.value;return}
  if(t.id==="meQ"){meFilter(t.value);return}
  if(t.id==="kartQ"){S.f.kq=t.value;const r=document.getElementById("kartG");if(r)r.innerHTML=kartGrid();return}
  if(t.id==="clQ"){S.f.clq=t.value;const r=document.getElementById("clR");if(r)r.innerHTML=pickRows();return}
  if(t.id==="hubQ"){S.f.hq=t.value;const r=document.getElementById("hubR");if(r)r.innerHTML=hubResults();return}
  if(t.id==="betAmt"){BET.amt=t.value;const w=$("#betWin");if(w&&BET.slip.length)w.textContent=fJ(Math.round((+t.value||0)*betOdd()));const k=$("#betStk");if(k)k.textContent=fJ(+t.value||0);
    document.querySelectorAll('.yn-tbq [data-act="betAmt"]').forEach(x=>{const on=+x.dataset.v===+t.value;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});
    if(!k){const bb=document.querySelector(".yn-tbt b");if(bb&&BET.slip.length&&+t.value>0)bb.innerHTML=`<span id="betStk">${fJ(+t.value)}</span> → <span id="betWin">${fJ(Math.round(+t.value*betOdd()))}</span>`}
    {const g=document.querySelector(".yn-tbg");if(g&&!BET.busy)g.disabled=!(+t.value>0)}return}
  if(t.dataset.bind)setPath(t.dataset.bind,t.value);
  if(t.dataset.attr){const pre=t.dataset.attr,k=t.dataset.k;const obj=S.f[pre];if(!obj)return;const v=clamp(+t.value||30,30,95);obj.attrs[k]=v;
    document.querySelectorAll(`[data-attr="${pre}"][data-k="${k}"]`).forEach(x=>{if(x!==t)x.value=v});const mk=k.split("_")[0];const me=$("#"+pre+"_m_"+mk);if(me)me.textContent=mainVal(obj.attrs,mk,obj.pos);const o=$("#"+pre+"_ovr");if(o)o.textContent=baseOf({pos:obj.pos,epos:obj.epos,attrs:obj.attrs});document.querySelectorAll(`[data-attrbar="${pre}"][data-k="${k}"]`).forEach(b=>b.style.width=Math.round((v-30)/65*100)+"%")}
});
document.addEventListener("change",e=>{const t=e.target;
  if(t.dataset.bind){setPath(t.dataset.bind,t.value);const bd=t.dataset.bind;
    if(bd==="ap.epos"||bd==="ed.epos"){const o=S.f[bd.slice(0,2)];o.pos=GROUP_POS[EPOS[o.epos][0]];if(o.alt===o.epos)o.alt=""}
    if(bd.startsWith("pm.")){render(true);return}
    if(["sort","wrapP","ap.epos","ed.epos","newDate","newTime","ext.motm","ext.date","sahaM"].includes(bd)||bd.startsWith("when_"))render(true);return}
  if(t.dataset.cmp&&S.sheet&&S.sheet.type==="cmp"){S.sheet[t.dataset.cmp]=t.value;render(true);return}
  if(t.dataset.vote){const k="v_"+t.dataset.m;(S.f[k]||(S.f[k]={}))[t.dataset.vote]=t.value;return}
  if(t.dataset.logo&&t.files&&t.files[0]){uploadLogo(t.files[0]);t.value="";return}
  if(t.dataset.photo&&t.files&&t.files[0]){uploadPhoto(t.dataset.photo,t.files[0]);t.value="";return}
  if(t.dataset.actChange==="ywForm"){const tm=S.teams;const f=t.value;if(tm&&FORMS[f]){const k=t.dataset.k.toLowerCase();const r=alignTo(tm["l"+k],tm["p"+k],f);tm["f"+k]=f;tm["p"+k]=r.P;tm["l"+k]=r.L;tm.sel=null;render(true)}return}
  if(t.dataset.actChange==="sahaK"){S.f.sahaK=t.value;render(true);return}
  if(t.dataset.actChange==="yr"){S.yr=t.value==="all"?"all":+t.value;S.f.ptab=S.f.ptab;S.view=null;render(true);return}
  if(t.dataset.actChange==="evA"){const m=S.matches.find(x=>x.id===t.dataset.m);const sd=S.f["sd_"+t.dataset.m];const e=sd&&sd.events[+t.dataset.i];if(e){snap(sd,"asist değişikliği");e.a=t.value||null;S.f.confirmFinish=null;sdSave(m,sd);render(true)}return}
  if(t.dataset.actChange==="aw"){const m=S.matches.find(x=>x.id===t.dataset.m);const sd=S.f["sd_"+t.dataset.m];if(sd){snap(sd,t.dataset.k==="gol"?"Haftanın Golü":"Fiyasko");sd[t.dataset.k]=t.value;sdSave(m,sd);render(true)}return}
  if(t.dataset.actChange==="awR"){const m=S.matches.find(x=>x.id===t.dataset.m);if(m){const g=t.dataset.k==="gol"?(t.value||null):(m.gol_id||null),f=t.dataset.k==="fiy"?(t.value||null):(m.fiy_id||null);A("admin_set_awards",{p_id:m.id,p_gol:g,p_fiy:f},"Kaydedildi")}return}
  if(t.dataset.actChange==="motm"){const m=S.matches.find(x=>x.id===t.dataset.m);const sd=S.f["sd_"+t.dataset.m];if(sd){snap(sd,"Maçın Adamı");sd.motm=t.value;S.f.confirmFinish=null;sdSave(m,sd);render(true)}}
});
document.addEventListener("toggle",e=>{const d=e.target;if(!d.dataset)return;if(d.open&&d.parentElement){const c=["nrow","rdet","trkr"].find(x=>d.classList.contains(x));if(c){const sm=d.querySelector("summary")||d;const y1=sm.getBoundingClientRect().top;[...d.parentElement.children].forEach(o=>{if(o!==d&&o.tagName==="DETAILS"&&o.classList.contains(c)&&o.open)o.open=false});const dy=sm.getBoundingClientRect().top-y1;kayDuz(d,dy)}}if(d.dataset.actToggle)S.f[d.dataset.actToggle]=d.open;if(d.dataset.actToggleTeam&&S.teams)S.teams[d.dataset.actToggleTeam]=d.open},true);
document.addEventListener("focusout",()=>{setTimeout(()=>{if(S.pending&&!isEditing())render()},0)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&S.sheet){S.sheet=null;render(true)}});
// yeni sürüm varsa (ana ekran uygulaması dahil) sayfayı taze yükle
// adres çubuğundaki ?v=… izi silinir ki sonraki açılış telefondaki kopyadan anında gelsin
try{const u=new URL(location.href);if(u.searchParams.has("v")){u.searchParams.delete("v");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}}catch(_){}
async function newVer(){try{const r=await fetch("./index.html?t="+Date.now(),{cache:"no-store"});if(!r.ok)return false;
  const v=((await r.text()).match(/const APP_V="(\w+)"/)||[])[1];
  if(v&&v!=="dev"&&APP_V!=="dev"&&v!==APP_V){sesSave();
    // 20 Aralık: yeni sürümün dosyaları yeniden yüklemeden önce telefona alınır; yeni sayfa beklemeden çizilir, arada boş ekran kalmaz
    if(/^\w+$/.test(v))try{await Promise.race([Promise.all(["app.css","yeni-koyu.css","yeni.css","ikonlar.js","app.js"].map(f=>fetch(f+"?v="+v).catch(()=>{}))),new Promise(r=>setTimeout(r,4000))])}catch(_){}
    location.replace(location.pathname+"?v="+v+(S._r0&&Date.now()-S._r0t<30000?"#"+S._r0:location.hash));return true}}catch(_){}return false}
/* değişiklik var mı? sunucudan tek bir sayı sorulur, değiştiyse veri indirilir */
async function revCheck(force){if(TID===0||!S.loaded||S._rc)return;S._rc=true;
  try{const r=await rpc("team_rev",{});if(!r){if(force)load();return}if(!S.rev||r.r!==S.rev.r||force){S.rev=r;await load()}}catch(_){}finally{S._rc=false}}
window.addEventListener("pagehide",sesSave);
// bildirim uyarısının giriş ölçüsü: sürüm denetiminden önce, çünkü yeni sürüm sayfayı yeniden yükler
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")buYaz("y_giz",Date.now());else buGiris()});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")sesSave();if(document.visibilityState==="visible"){newVer().then(n=>{if(!n){revCheck();wakeSync();if(pushOk()){const st0=PUSH.st;pushCheck().then(pushKeep).then(()=>{if(PUSH.st!==st0)render(true);buHaz(500)})}else buHaz(500)}})}});
setInterval(()=>{if(document.visibilityState==="visible"&&!S.teams&&!S.sheet)revCheck()},30000);

/* Sahada sürükle-bırak */
let DRAG=null,SUPPRESS=false;
document.addEventListener("pointerdown",e=>{const tok=e.target.closest(".field.edit .tok,.field.edit .tc,.field.edit .tcard");if(!tok||!S.teams)return;if(e.pointerType==="mouse")e.preventDefault();
  const fld=tok.closest(".field");DRAG={tok,k:tok.dataset.k,i:+tok.dataset.i,mode:fld.dataset.mode,zed:fld.classList.contains("zed"),sx:e.clientX,sy:e.clientY,f:fld.getBoundingClientRect(),moved:false,id:e.pointerId}});
document.addEventListener("pointermove",e=>{if(!DRAG||e.pointerId!==DRAG.id)return;const d=DRAG;
  if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<7)return;
  if(!d.moved){d.moved=true;d.tok.classList.add("dragging");try{d.tok.setPointerCapture(e.pointerId)}catch(_){}}
  e.preventDefault();const l=clamp((e.clientX-d.f.left)/d.f.width*100,8,92);let tp=clamp((e.clientY-d.f.top)/d.f.height*100,5,95);
  if(d.mode==="both"&&!d.zed)tp=d.k==="A"?clamp(tp,52,95):clamp(tp,5,48);d.tok.style.left=l+"%";d.tok.style.top=tp+"%";d.l=l;d.t=tp},{passive:false});
function endDrag(e){if(!DRAG||(e&&e.pointerId!==DRAG.id))return;const d=DRAG;DRAG=null;if(!d.moved)return;SUPPRESS=true;setTimeout(()=>SUPPRESS=false,50);
  const t=S.teams;if(!t||d.l==null){render(true);return}
  const u=d.mode==="both"?unpos2(d.k,d.l,d.t):{x:d.l,y:(95-d.t)/.88};const x=Math.round(clamp(u.x,4,96)),y=Math.round(clamp(u.y,2,100));
  const lk=d.k.toLowerCase();if(d.i===0){render(true);return}
  if(d.zed){const bx=ZBOX.map((b,k)=>[zbRect(b),k]);let hit=bx.find(([r])=>d.l>=r.l&&d.l<=r.l+r.w&&d.t>=r.t&&d.t<=r.t+r.h);
    if(!hit)hit=bx.slice().sort((a,b)=>Math.hypot(a[0].l+a[0].w/2-d.l,a[0].t+a[0].h/2-d.t)-Math.hypot(b[0].l+b[0].w/2-d.l,b[0].t+b[0].h/2-d.t))[0];
    const to=hit[1];const K=boxesOf(t["p"+lk]);if(to!==13&&to!==K[d.i]){const j=K.indexOf(to);if(j>0)K[j]=K[d.i];K[d.i]=to}
    t["p"+lk]=boxPS(K);t.sel=null;render(true);return}
  const PSd=t["p"+lk];PSd[d.i]=[x,Math.max(y,16),roleFromY(d.i,Math.max(y,16))];t["p"+lk]=canonPS(PSd);t.sel=null;render(true)}
document.addEventListener("pointerup",endDrag);document.addEventListener("pointercancel",endDrag);
document.addEventListener("click",e=>{if(SUPPRESS){e.stopImmediatePropagation();e.preventDefault()}},true);

/* Dizilişi görsel olarak paylaş */
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
// ===== Story görselleri (1080×1920) =====
function confetti(n){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const c=document.createElement("canvas");c.className="cfx";const W=c.width=innerWidth*devicePixelRatio,H=c.height=innerHeight*devicePixelRatio;document.body.appendChild(c);const x=c.getContext("2d");
  const cols=["#C6F432","#00E676","#8B6CFF","#B7A6FF","#F1F5F9"];const ps=Array.from({length:n||140},()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.32,vx:(Math.random()-.5)*W*.022,vy:-Math.random()*H*.02-H*.006,r:(6+Math.random()*8)*devicePixelRatio,a:Math.random()*6,va:(Math.random()-.5)*.3,c:cols[Math.random()*5|0],s:Math.random()<.3}));
  const t0=performance.now();(function f(t){const k=(t-t0)/2600;x.clearRect(0,0,W,H);for(const p of ps){p.vy+=H*.0006;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;x.save();x.globalAlpha=Math.max(0,1-k);x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;
    if(p.s){x.beginPath();for(let i=0;i<5;i++){const q=i*1.2566-1.5708;x.lineTo(Math.cos(q)*p.r,Math.sin(q)*p.r);x.lineTo(Math.cos(q+.628)*p.r*.45,Math.sin(q+.628)*p.r*.45)}x.fill()}else x.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);x.restore()}
    if(k<1)requestAnimationFrame(f);else c.remove()})(t0)}
function shareCanvas(c,fname,title){c.toBlob(async blob=>{if(!blob){toast("Görsel oluşturulamadı");return}
    const file=new File([blob],fname,{type:"image/png"});
    try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title});return}}catch(err){if(err&&err.name==="AbortError")return}
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=fname;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);toast("Görsel indirildi")},"image/png")}
const loadImg=src=>new Promise(r=>{if(!src)return r(null);const im=new Image();im.onload=()=>r(im);im.onerror=()=>r(null);im.src=src});
function fitFont(x,txt,max,min,weight,fam,w){let f=max;x.font=`${weight} ${f}px ${fam}`;while(f>min&&x.measureText(txt).width>w){f-=2;x.font=`${weight} ${f}px ${fam}`}return f}
const NOTE_COL=v=>v>=8?"#00A35B":v>=7?"#5BBF2E":v>=6.5?"#F2B800":v>=6?"#F28C00":"#E90052";
const NOTE_TX=v=>v<6?"#FFFFFF":"#0E1A12";
/* Paylaşım görselleri: Gece Stadı dili. Koyu zemin, stadyum ışığı, buzlu cam kartlar, gece sahası, parlayan rozetler */
const SD='"Inter Tight",Inter,system-ui,sans-serif',SF='Inter,system-ui,sans-serif';
const C_INK="#FFFFFF",C_MUT="#56665B",C_BG="#0E1A12",C_TB="#6FB8F0",C_TA="#FF8A5C",C_V="#FF8A5C",C_CARD="#1E1442",C_CARD2="#2C2060";
const tcol=k=>k==="A"?C_TA:C_TB;
async function fontsOk(){try{await Promise.race([Promise.all([document.fonts.load('900 40px "Inter Tight"'),document.fonts.load('800 40px "Inter Tight"'),document.fonts.load('700 30px Inter'),document.fonts.ready]),new Promise(r=>setTimeout(r,1000))])}catch(_){}}
function storyBase(x,W,H){x.fillStyle=C_BG;x.fillRect(0,0,W,H);
  const BH=x.__bh||600;{const gl=x.createRadialGradient(W*.15,0,10,W*.15,0,W*1.1);gl.addColorStop(0,"rgba(123,63,242,.55)");gl.addColorStop(1,"rgba(123,63,242,0)");x.fillStyle=gl;x.fillRect(0,0,W,H)}const g=x.createLinearGradient(0,0,W*.6,BH);g.addColorStop(0,"#0B5C33");g.addColorStop(.6,"#3A1A9E");g.addColorStop(1,"#0E1A12");x.fillStyle=g;rr(x,0,-80,W,BH+80,64);x.fill();
  x.save();x.globalAlpha=.05;x.fillStyle="#fff";for(const[px,w]of[[W*.55,120],[W*.72,60],[W*.86,140]]){x.beginPath();x.moveTo(px,-80);x.lineTo(px+w,-80);x.lineTo(px+w-260,BH);x.lineTo(px-260,BH);x.closePath();x.fill()}x.restore();
  x.textAlign="center";x.textBaseline="alphabetic"}
function cSticker(x,k,c,cx,cy,sz,rot){const d=DI[k];if(!d)return;const b=new Path2D(d[0]||d[1]);x.save();x.translate(cx,cy);x.rotate((rot||-8)*Math.PI/180);x.scale(sz/24,sz/24);x.translate(-12,-12);x.lineCap="round";x.lineJoin="round";
  x.fillStyle="#fff";x.strokeStyle="#fff";x.lineWidth=5.5;x.fill(b);x.stroke(b);if(d[0]){x.fillStyle=DC[c]||c;x.strokeStyle="#0E1A12";x.lineWidth=1.6;x.fill(b);x.stroke(b)}if(d[1]){x.strokeStyle="#0E1A12";x.lineWidth=1.6;x.stroke(new Path2D(d[1]))}x.restore()}
function cHead(x,W,h,label,meta){
  x.save();rr(x,0,-60,W,h+60,56);x.clip();x.strokeStyle="rgba(255,255,255,.06)";x.lineWidth=4;x.beginPath();x.arc(W/2,h,300,Math.PI,0);x.stroke();x.beginPath();x.moveTo(0,h-2);x.lineTo(W,h-2);x.stroke();
  const g=x.createRadialGradient(W/2,h,20,W/2,h,700);g.addColorStop(0,"rgba(255,62,165,.16)");g.addColorStop(1,"rgba(255,62,165,0)");x.fillStyle=g;x.fillRect(0,0,W,h);x.restore();
  x.save();x.shadowColor="rgba(55,0,60,.25)";x.shadowBlur=14;rr(x,60,58,64,64,16);x.fillStyle="#fff";x.fill();x.restore();x.save();x.translate(60,58);x.fillStyle="#37003C";x.fill(new Path2D("M32 8.8l18.8 6v15.2c0 12.5-8.3 20.8-18.8 25.8C21.5 50.8 13.2 42.5 13.2 30V14.8z"));x.strokeStyle="#fff";x.lineWidth=4.8;x.lineCap="round";x.lineJoin="round";x.stroke(new Path2D("M23.2 22l8.8 11.5 8.8-11.5M32 33.5v12"));x.fillStyle="#0F7A45";x.beginPath();x.arc(32,16,2,0,Math.PI*2);x.fill();x.restore();
  x.textAlign="left";x.fillStyle="#fff";x.font=`900 44px ${SD}`;x.fillText("YELEK",142,106);
  if(label){x.font=`800 26px ${SF}`;const w=x.measureText(label).width+44;rr(x,W-60-w,64,w,52,26);x.fillStyle="#FF8A5C";x.fill();x.fillStyle="#fff";x.textAlign="center";x.fillText(label,W-60-w/2,99);
    {const t=label.toLocaleLowerCase("tr");const m=YP_IC.find(q=>q[0].test(t))||[0,"top","pink"];cSticker(x,m[1],m[1]==="top"?"gold":m[2]==="pink"?"gold":m[2],W-60-w-44,90,72,-8)}}
  if(meta){x.textAlign="left";x.fillStyle="rgba(255,255,255,.9)";x.font=`600 30px ${SF}`;x.fillText(meta,60,192,W-120)}
  x.textAlign="center"}
function cCard(x,X,Y,w,h,r,fill,stroke){x.save();x.shadowColor="rgba(0,0,0,.35)";x.shadowBlur=30;x.shadowOffsetY=10;rr(x,X,Y,w,h,r||32);x.fillStyle=fill==="#F3EEFF"?C_CARD2:(fill||C_CARD);x.fill();x.restore();rr(x,X,Y,w,h,r||32);x.lineWidth=stroke?4:2;x.strokeStyle=stroke||C_CARD2;x.stroke()}
function storyFoot(x,W,H){x.textAlign="center";x.fillStyle="#8C7FC0";x.font=`600 26px ${SF}`;x.fillText(location.host+location.pathname,W/2,H-46)}
function noteBadge(x,v,cx,cy,fs,motm){x.font=`900 ${fs}px ${SD}`;const t=(motm?"★":"")+fN(v);const w=Math.max(fs*2.2,x.measureText(t).width+fs*.9),h=fs*1.5;x.save();x.shadowColor=NOTE_COL(v);x.shadowBlur=fs*.7;rr(x,cx-w/2,cy-h/2,w,h,h*.28);x.fillStyle=NOTE_COL(v);x.fill();x.restore();if(motm){rr(x,cx-w/2,cy-h/2,w,h,h*.28);x.lineWidth=Math.max(3,fs*.09);x.strokeStyle="#fff";x.stroke()}x.fillStyle=NOTE_TX(v);x.textAlign="center";x.textBaseline="middle";x.fillText(t,cx,cy+fs*.04);x.textBaseline="alphabetic";return w}
function drawAv(x,id,cx,cy,R,team,im){x.save();x.shadowColor=team==="B"?"rgba(95,227,245,.6)":team==="A"?"rgba(255,62,165,.6)":"rgba(0,0,0,.45)";x.shadowBlur=R*.6;x.beginPath();x.arc(cx,cy,R+Math.max(3,R*.07),0,Math.PI*2);x.fillStyle=team==="B"?C_TB:team==="A"?C_TA:"rgba(255,255,255,.9)";x.fill();x.restore();
  x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.fillStyle=zAvRenk(P(id)||{id})[0];x.fill();
  x.save();x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.clip();
  if(im){const pS=R*2,sc=Math.max(pS/im.width,pS/im.height);x.drawImage(im,cx-R+(pS-im.width*sc)/2,cy-R,im.width*sc,im.height*sc)}
  else{x.fillStyle="#fff";x.font=`900 ${Math.round(R*.7)}px ${SD}`;x.textAlign="center";x.textBaseline="middle";x.fillText(initials(nameOf(id)),cx,cy+2)}
  x.restore();x.textBaseline="alphabetic"}
const evTxt=o=>{o=o||{};const pg=Math.min(+o.pg||0,+o.g||0);const g=(+o.g||0)-pg;const t=[];if(g)t.push(g+" gol");if(pg)t.push(pg+" penaltı golü");if(+o.a)t.push(o.a+" asist");if(+o.cl)t.push("çizgiden çıkardı");if(+o.ps)t.push("penaltı kurtardı");if(+o.og)t.push("kendi kalesine");return t.join(" · ")};
async function shareStory(m,kind){await fontsOk();
  const W=1080,H=1920,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  const inf=S.mInfo[m.id]||{pts:{}};const st=m.stats||{};const sa=+m.score_a||0,sb=+m.score_b||0;
  const meta=`${fmtDate(m.date)}${S.settings.field_name?" · "+S.settings.field_name:""}`;const nA=nmOf(m,"A"),nB=nmOf(m,"B");
  const IMS={};await Promise.all(plAll(m).map(async id=>{IMS[id]=await loadImg(photoOf(id))}));
  x.__bh=kind==="res"?780:600;storyBase(x,W,H);
  if(kind==="res"){
    cHead(x,W,760,"MAÇ SONUCU",meta);
    x.textAlign="center";x.fillStyle="#fff";fitFont(x,nA,58,32,900,SD,W/2-140);x.fillText(nA,W/4+20,350);fitFont(x,nB,58,32,900,SD,W/2-140);x.fillText(nB,W*3/4-20,350);
    rr(x,W/4-20,374,80,10,5);x.fillStyle=C_TA;x.fill();rr(x,W*3/4-60,374,80,10,5);x.fillStyle=C_TB;x.fill();
    x.font=`900 280px ${SD}`;x.textAlign="right";x.fillStyle=sa>=sb?"#fff":"rgba(255,255,255,.5)";x.fillText(String(sa),W/2-50,640);x.textAlign="left";x.fillStyle=sb>=sa?"#fff":"rgba(255,255,255,.5)";x.fillText(String(sb),W/2+50,640);
    rr(x,W/2-22,540,44,14,7);x.fillStyle="rgba(255,255,255,.7)";x.fill();
    x.textAlign="center";x.font=`800 32px ${SF}`;x.fillStyle="#fff";x.fillText(sa===sb?"Berabere":(sa>sb?nA:nB)+" kazandı",W/2,712);
    // oyuncular: iki sütun, nota göre sıralı
    const cy0=800,rowH=94;const n=Math.max(plOf(m,"A").length,plOf(m,"B").length);const ch=96+n*rowH+20;cCard(x,40,cy0,W-80,ch,36);
    x.fillStyle="rgba(255,255,255,.1)";x.fillRect(W/2-1,cy0+30,2,ch-60);
    const col=(k,X0)=>{const ids=plOf(m,k).slice().sort((a,b)=>((inf.pts[b]||{}).pts||0)-((inf.pts[a]||{}).pts||0));
      x.textAlign="left";x.fillStyle=C_INK;x.font=`900 34px ${SD}`;x.fillText(nmOf(m,k),X0,cy0+64,360);rr(x,X0,cy0+78,64,7,4);x.fillStyle=tcol(k);x.fill();
      let y=cy0+96;for(const id of ids){const r=inf.pts[id];drawAv(x,id,X0+34,y+rowH/2,32,k,IMS[id]);
        x.textAlign="left";x.fillStyle=C_INK;x.font=`700 29px ${SF}`;x.fillText(shortName(nameOf(id)),X0+84,y+rowH/2-4,260);
        x.fillStyle=C_MUT;x.font=`500 23px ${SF}`;x.fillText(evTxt(st[id])||(r?roleAd(r):""),X0+84,y+rowH/2+28,270);
        if(r)noteBadge(x,r.pts,X0+410,y+rowH/2,30,inf.motm===id);y+=rowH}};
    col("A",70);col("B",W/2+24);
    const mo=inf.motm;if(mo){const r=inf.pts[mo];const y0=cy0+ch+30;cCard(x,40,y0,W-80,180,36,"#F3EEFF",C_V);
      drawAv(x,mo,130,y0+90,58,r?r.side:null,IMS[mo]);
      x.textAlign="left";x.fillStyle=C_V;x.font=`800 26px ${SF}`;x.fillText("★ MAÇIN ADAMI",224,y0+70);x.fillStyle=C_INK;fitFont(x,nameOf(mo),54,32,900,SD,560);x.fillText(nameOf(mo),224,y0+126);
      if(r)noteBadge(x,r.pts,W-130,y0+90,48,false)}
  }else{
    const mo=inf.motm;if(!mo){toast("Maçın Adamı seçilmemiş");return}const r=inf.pts[mo];const p=P(mo);
    cHead(x,W,980,"MAÇIN ADAMI",meta);
    const fw=560,fx=(W-fw)/2,fy=250,fh=fw*1000/700;
    const gl=x.createRadialGradient(W/2,fy+fh/2,60,W/2,fy+fh/2,520);gl.addColorStop(0,"rgba(255,62,165,.35)");gl.addColorStop(1,"rgba(255,62,165,0)");x.fillStyle=gl;x.fillRect(0,fy-60,W,700);
    if(p)await drawFut(x,p,fx,fy,fw,{border:"#0B5C33",noTrend:true});
    if(r)noteBadge(x,r.pts,fx+fw-20,fy+14,66,false);
    const k=r?r.side:sideOf(m,mo);x.textAlign="center";x.fillStyle=C_INK;x.font=`700 34px ${SF}`;x.fillText(`${p?EPOS[epIn(m,mo)||eposOf(p)][1]:""}${k?" · "+nmOf(m,k):""}`,W/2,fy+fh+80);
    const o=st[mo]||{};const kl=r&&r.role==="KL";const boxes=[[kl?"YENİLEN":"GOL",kl?(r.op):(+o.g||0)],["ASİST",+o.a||0],["NOT",r?fN(r.pts):"–"],["KART",ovrOf(mo)]];
    const bw=216,bg=20,bx0=(W-(bw*4+bg*3))/2,by=fy+fh+120;
    boxes.forEach(([l,v],i)=>{const X=bx0+i*(bw+bg);if(i===0){cCard(x,X,by,bw,170,28,"#F3EEFF",C_V)}else cCard(x,X,by,bw,170,28);x.textAlign="center";x.fillStyle=C_MUT;x.font=`800 24px ${SF}`;x.fillText(l,X+bw/2,by+52);x.fillStyle=i===0?C_V:C_INK;x.font=`900 80px ${SD}`;x.fillText(String(v),X+bw/2,by+138)});
    const yS=by+220;cCard(x,60,yS,W-120,130,32);x.textAlign="center";const sT=`${nA}   ${sa} – ${sb}   ${nB}`;fitFont(x,sT,52,28,900,SD,W-260);x.fillStyle=C_INK;x.fillText(sT,W/2,yS+84);
    const tw=x.measureText(sT).width;x.beginPath();x.arc(W/2-tw/2-30,yS+66,11,0,Math.PI*2);x.fillStyle=tcol("A");x.fill();x.beginPath();x.arc(W/2+tw/2+30,yS+66,11,0,Math.PI*2);x.fillStyle=C_TB;x.fill();
    const aw=[inf.gol?["Haftanın Golü",shortName(nameOf(inf.gol))]:null,inf.fiy?["Fiyasko",shortName(nameOf(inf.fiy))]:null].filter(Boolean);
    if(aw.length){x.font=`600 28px ${SF}`;x.fillStyle=C_MUT;x.fillText(aw.map(([a,b])=>a+": "+b).join("   ·   "),W/2,yS+200)}
  }
  storyFoot(x,W,H);shareCanvas(c,kind==="motm"?"macin-adami.png":"mac-sonucu.png",kind==="motm"?"Maçın Adamı":"Maç sonucu");
}
function drawPhoto(x,im,X,Y,w,h,r){x.save();rr(x,X,Y,w,h,r);x.clip();if(im){const sc=Math.max(w/im.width,h/im.height);x.drawImage(im,X+(w-im.width*sc)/2,Y,im.width*sc,im.height*sc)}x.restore()}
const TIER_COL={t1:["#FFD400","#B4570A","#2A1300"],t5:["#F2702E","#9A300C","#FFFFFF"],t2:["#FF8A5C","#B3261E","#FFFFFF"],t3:["#0B5C33","#3A1A9E","#FFFFFF"],t4:["#3A2C78","#22164A","#FFFFFF"]};

// büyük FUT kartı (700×1000 taban ölçü, cw'ye göre ölçeklenir)
async function drawFut(x,p,cx,cy,cw,opt){opt=opt||{};const f=cw/700,cw0=700,ch=1000;const s=S.stats[p.id]||{ovr:baseOf(p),attrs:p.attrs||{}};const o=s.ovr;const[c1,c2,tx]=TIER_COL[p.guest?"t4":tierOf(o)];const tw=opt.tw;
  const im=await loadImg(photoOf(p.id));x.save();x.translate(cx,cy);x.scale(f,f);
  const gr=x.createLinearGradient(0,0,cw0,ch);gr.addColorStop(0,c1);gr.addColorStop(1,c2);rr(x,0,0,cw0,ch,56);x.fillStyle=gr;x.fill();
  x.save();rr(x,0,0,cw0,ch,56);x.clip();const sh=x.createRadialGradient(cw0*.3,0,10,cw0*.3,0,cw0*.9);sh.addColorStop(0,"rgba(255,255,255,.45)");sh.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=sh;x.fillRect(0,0,cw0,ch);
  x.strokeStyle="rgba(255,255,255,.18)";x.lineWidth=10;for(let i=-4;i<10;i++){x.beginPath();x.moveTo(cw0*.55+i*34,40);x.lineTo(cw0*.55+i*34-160,640);x.stroke()}
  const pw=430,ph=540;if(im){drawPhoto(x,im,cw0-pw-40,60,pw,ph,0);const fd=x.createLinearGradient(0,60+ph*.7,0,60+ph);fd.addColorStop(0,"rgba(0,0,0,0)");fd.addColorStop(1,c2);x.fillStyle=fd;x.fillRect(cw0-pw-40,60+ph*.7,pw,ph*.3+2)}
  else{x.fillStyle=tx;x.globalAlpha=.35;x.font=`900 170px ${SD}`;x.textAlign="center";x.textBaseline="alphabetic";x.fillText(initials(p.name),cw0-pw/2-20,400);x.globalAlpha=1}
  x.restore();const border=opt.border||(s.lastD>0?"#00E676":tw?"#0B5C33":"rgba(255,255,255,.4)");rr(x,0,0,cw0,ch,56);x.lineWidth=opt.border||s.lastD>0||tw?8:3;x.strokeStyle=border;x.stroke();
  x.textBaseline="alphabetic";x.fillStyle=tx;x.textAlign="center";x.font=`900 190px ${SD}`;x.fillText(p.guest?"MİS":String(o),150,230);x.font=`900 56px ${SD}`;x.fillText(opt.ep||eposOf(p),150,300);
  if(s.lastD&&!opt.noTrend){x.font=`900 44px ${SD}`;x.fillStyle=s.lastD>0?"#0A8A45":"#C8372D";x.fillText((s.lastD>0?"▲":"▼")+fA(s.lastD),150,365)}
  if(tw){x.font=`900 34px ${SD}`;const t="HAFTANIN TAKIMI";const w=x.measureText(t).width+30;rr(x,150-w/2,400,w,50,12);x.fillStyle="#FF8A5C";x.fill();x.fillStyle="#fff";x.fillText(t,150,437)}
  x.fillStyle=tx;fitFont(x,up(shortName(p.name)),84,48,900,SD,cw0-80);x.fillText(up(shortName(p.name)),cw0/2,690);
  x.globalAlpha=.3;x.fillRect(60,720,cw0-120,3);x.globalAlpha=1;
  attrSet(p.pos).forEach(([k,l],i)=>{const col=i%2,row=i/2|0;const X=70+col*(cw0/2-20),Y=800+row*80;const v=+(s.attrs?.[k])||0;
    x.textAlign="left";x.fillStyle=tx;x.font=`900 52px ${SD}`;x.fillText(String(v||"–"),X,Y);x.font=`800 30px ${SF}`;x.fillText(l,X+88,Y-4);
    x.globalAlpha=.2;rr(x,X,Y+14,cw0/2-110,6,3);x.fill();x.globalAlpha=.75;rr(x,X,Y+14,(cw0/2-110)*Math.min(1,v/100),6,3);x.fill();x.globalAlpha=1});
  x.restore();return ch*f}
async function storyTotw(m){await fontsOk();
  const inf=S.mInfo[m.id]||{pts:{},totw:[]};const ids=(inf.totw||[]).slice(0,7);if(!ids.length){toast("Haftanın takımı henüz yok");return}
  const W=1080,H=1920,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");storyBase(x,W,H);
  const sa=+m.score_a||0,sb=+m.score_b||0;cHead(x,W,330,"HAFTANIN TAKIMI",fmtDate(m.date));
  x.textAlign="left";x.fillStyle="#fff";const sT=`${nmOf(m,"A")} ${sa}–${sb} ${nmOf(m,"B")}`;fitFont(x,sT,56,30,900,SD,W-120);x.fillText(sT,60,280);
  const ims=await Promise.all(ids.map(id=>loadImg(photoOf(id))));
  const rowH=184,gap=16,y0=380;
  ids.forEach((id,i)=>{const Y=y0+i*(rowH+gap),r=inf.pts[id]||{};const k=r.side||sideOf(m,id);const mo=inf.motm===id;
    cCard(x,50,Y,W-100,rowH,32,mo?"#F3EEFF":null,mo?C_V:null);
    drawAv(x,id,150,Y+rowH/2,58,k,ims[i]);
    const p=P(id);x.textAlign="left";x.fillStyle=C_INK;fitFont(x,nameOf(id),52,30,900,SD,520);x.fillText(nameOf(id),250,Y+84);
    const o=(m.stats||{})[id]||{};const ev=[];if(+o.g)ev.push(o.g+" gol");if(+o.a)ev.push(o.a+" asist");if(r.role==="KL")ev.push((r.op??"")+" yenilen");
    x.fillStyle=C_MUT;x.font=`600 28px ${SF}`;x.fillText(`${r.role==="KL"?"Kaleci":p?EPOS[eposOf(p)][1]:""}${ev.length?" · "+ev.join(", "):""}${mo?" · ★ Maçın Adamı":""}`,250,Y+132,540);
    if(r.pts!=null)noteBadge(x,r.pts,W-140,Y+rowH/2,48,false)});
  storyFoot(x,W,H);shareCanvas(c,"haftanin-takimi.png","Haftanın Takımı");
}


setTimeout(async()=>{ // betiğin tamamı yüklendikten sonra başla (sonradan tanımlanan sabitler hazır olsun)
  // takım linki (?t=slug): takımı bul, telefonda hatırla, adres çubuğundan temizle
  {const q=new URLSearchParams(location.search);const sl=q.get("t");
    if(sl){S.viaLink=true;LS.set("y_int",q.has("katil")?"katil":"takip");q.delete("katil");try{const t=await rpc("team_by_slug",{p_slug:sl});if(t&&t.id){if(t.id!==TID){cacheClear();TID=t.id;LS.set("y_team",String(t.id));LS.del("y_me");S.me=""}}else S.badTeam=true}catch(_){}
      q.delete("t");history.replaceState(history.state,"",location.pathname+(q.toString()?"?"+q:"")+location.hash)}}
  buGiris(true);cacheLoad();
  render(true);photosLoadCache();
  newVer();
  const ap=authInit();// giriş kütüphanesi veriyle aynı anda yüklensin
  await load();
  await ap;pushInit().then(async()=>{await pushKeep();render(true);buHaz(900)});
  if(S.badTeam)toast("Takım linki geçersiz ya da takım kapatılmış");
  if(S.loaded&&!S.me&&!S.session&&!gated()&&S.players.length&&!LS.get("y_asked")){LS.set("y_asked","1");S.sheet={type:"me"};render(true)}
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target&&(e.target.id==="betComTxt"||e.target.id==="odaTxt")&&!e.shiftKey&&!("ontouchstart"in window)){e.preventDefault();const b=document.querySelector(".oda-send");if(b)b.click()}});
},0);

// tahmin oranları için kadro reytingleri: yönetici cihazı hesaplayıp sunucuya yazar
async function betRateSync(){if(!S.admin||S.fol||S._brs)return;const m=betNext();if(!m||matchTs(m)<=Date.now())return;
  const av=k=>{const L=plOf(m,k).filter(id=>P(id));return L.length?L.reduce((t,id)=>t+ovrOf(id),0)/L.length:null};const ra=av("A"),rb=av("B");if(ra==null||rb==null)return;
  const r0=m.bet_r||{};if(Math.abs((+r0.ra||0)-ra)<.3&&Math.abs((+r0.rb||0)-rb)<.3)return;S._brs=1;
  try{const r=await rpc("bet_rate",{p_match:m.id,p_ra:+ra.toFixed(1),p_rb:+rb.toFixed(1)});if(r&&r.ok){m.bet_r={ra:+ra.toFixed(1),rb:+rb.toFixed(1)};delete BET.board[m.id];delete BET.at["board"+m.id];if(S.tab==="iddia")render(true)}}catch(_){}S._brs=0}
// ===== TAHMİN: sembolik sikkeyle maç tahminleri (iç adı "iddia") =====
const BET={feed:null,board:{},tbl:null,lists:{},kings:null,week:{},slip:[],amt:"",busy:0,at:{}};
const fJ=n=>(Math.round(+n||0)).toLocaleString("tr-TR");
const fO=n=>(+n).toFixed(2).replace(".",",");
const betNext=()=>S.matches.filter(m=>!m.archived&&!isExt(m)&&m.state==="takim").sort((a,b)=>matchTs(a)-matchTs(b))[0];
const betGrp=k=>["sonuc","fark","hnd"].includes(k)?"sonuc":["aralik","t95","t125","t155","iki6"].includes(k)?"toplam":k.includes(":")?"p:"+k.split(":")[1]:k;
function betSk(bd){const c=BET.sk;if(c&&c.a>=0&&c.b>=0)return{a:c.a,b:c.b};return{a:Math.round(+bd.la||6),b:Math.round(+bd.lb||6)}}
// kuponda yazan oran: seçimlerin çarpımı iki haneye yuvarlanır (sunucu da ödemeyi bununla yapar)
const betOdd=()=>Math.min(999,Math.round(BET.slip.reduce((t,l)=>t*l.odd,1)*100+1e-9)/100);
// oturum anahtarı süresi dolmak üzereyse önce tazele (ilk açılışta tahmin verisi takılmasın)
async function freshAuth(){const e=S.session?.expires_at;if(!e||e*1000-Date.now()>60000||!AUTH.sb)return;await refreshOnce()}
async function betLoad(k,arg,force,tries){const key=k+(arg||"");if(!force&&BET.at[key]&&Date.now()-BET.at[key]<60000)return;if(BET.at[key]===-1)return;BET.at[key]=-1;
  let ok=false;try{await freshAuth();let r;if(k==="board"){r=await rpc("bet_board",{p_match:arg});if(r&&r.ok)BET.board[arg]=r}
    else if(k==="tbl"){r=await rpc("bet_table",{p_week:(betNext()||{}).date||null});if(r&&r.ok)BET.tbl=r}
    else if(k==="kings"){r=await rpc("bet_kings",{});if(r&&r.ok){BET.kings=r.rows}}
    else if(k==="tbls"){r=await rpc("bet_table",{p_season:+arg,p_week:null});if(r&&r.ok)(BET.tbls=BET.tbls||{})[arg]=r}
    else if(k==="week"){r=await rpc("bet_week",{p_match:arg});if(r&&r.ok)BET.week[arg]=r}
    else if(k==="list"){const[pp,ss]=String(arg).split("|");r=await rpc("bet_list",ss?{p_player:pp,p_season:+ss}:{p_player:pp});if(r&&r.ok)BET.lists[arg]=r}
    else if(k==="feed"){r=await rpc("bet_feed",{});if(r&&r.ok)BET.feed=r}
    else if(k==="notes"){r=await rpc("bet_notes",{});if(r&&r.ok){BET.notes=r.rows||[];BET.nseen=+r.seen||0}}
    ok=!!(r&&r.ok);BET.at[key]=ok?Date.now():0}catch(_){BET.at[key]=0}
  if(!ok&&(tries||0)<4){setTimeout(()=>betLoad(k,arg,true,(tries||0)+1),800*((tries||0)+1));return}
  betSave();
  if(S.tab==="iddia"||S.tab==="ben"||(S.sheet&&S.sheet.type==="pm"))render(true)}
const BET_ERR={age:"Tahmin 18 Yaş ve Üzeri İçin",noage:"Tahmin için yaşın girilmeli; yöneticine söyle",closed:"Tahminler kapandı",own:"Kendi Adına Tahmin Yapamazsın",min:"En Az 10 Sikke Oynayabilirsin",bal:"Bakiyen Yetmiyor",auth:"Önce giriş yapmalısın",market:"Bu Seçenek Artık Yok",grp:"Bu iki seçim aynı tahmine konamaz",legs:"Bir tahmine en fazla 4 seçim"};
const BET_UNDO=5*60000,BET_CLOSE=3600000;
const betCanUndo=b=>b.at&&Date.now()<Date.parse(b.at)+BET_UNDO&&(!b.d||Date.now()<betKick(b.m)-BET_CLOSE);
const betKick=mid=>{const m=S.matches.find(x=>x.id===mid);return m?matchTs(m):Infinity};
// geri alma süresi dolunca düğme kendiliğinden kaybolsun
setInterval(()=>{if(S.tab==="iddia"&&(S.f.bt||"oyna")==="kupon"&&!S.sheet){const me=myPid();const L=me&&BET.lists[me];if(L&&L.rows.some(b=>b.z==="acik"&&b.at&&Date.now()-Date.parse(b.at)<BET_UNDO+60000))render(true)}},30000);
function betRankW(T){return (T&&T.wrows||[]).filter(r=>P(r.p)&&(r.n>0||r.open>0)).sort((a,b)=>b.net-a.net||b.won-a.won||(b.best||0)-(a.best||0)||nameOf(a.p).localeCompare(nameOf(b.p),"tr"))}
function betMon(d){const x=parseYmd(String(d).slice(0,10));x.setDate(x.getDate()-((x.getDay()+6)%7));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")}
function betRank(T){return (T&&T.rows||[]).filter(r=>P(r.p)&&(r.n>0||r.open>0)).sort((a,b)=>b.net-a.net||b.won-a.won||(b.best||0)-(a.best||0)||nameOf(a.p).localeCompare(nameOf(b.p),"tr"))}
// Zilin "son gördüğüm"ü sunucuda (T3 Ö7); telefondaki değer yalnız bağlantı gelene kadar yedek
function betSeen(){let l=0;try{l=+localStorage.getItem("y_bn_"+TID)||0}catch(_){}return Math.max(l,+BET.nseen||0)}
function betMarkSeen(){const N=BET.notes||[];const mx=N.reduce((a,n)=>Math.max(a,+n.id||0),0);if(!mx||mx<=betSeen())return;try{localStorage.setItem("y_bn_"+TID,String(mx))}catch(_){}BET.nseen=mx;rpc("bet_notes_seen",{p_id:mx}).catch(()=>{})}
// yorum, beğeni ve etiket kaldırıldı (19 Aralık): eski bildirimleri sayılmaz
const BET_YORUM=["tepki","yorum","yorum2","bahset"];
function betUnread(){if(tahminYok())return 0;const sn=betSeen();return (BET.notes||[]).filter(n=>+n.id>sn&&!BET_YORUM.includes(n.k)).length}
function betNoteTxt(n){const nm=`<b>${esc(shortName(nameOf(n.a)))}</b>`,q=n.b?`<q>${esc(n.b)}</q>`:"";
  return ({kupon:`${nm} tahmin yaptı <span>${esc(n.b||"")}</span>`,tuttu:`${nm} tahminini tutturdu 🎉 <span>${esc(n.b||"")}</span>`,kazandi:`Tahminin tuttu 🎉 <span>${esc(n.b||"")}</span>`,kaybetti:`Tahminin yattı <span>${esc(n.b||"")}</span>`,
    tepki:n.e==="down"?`${nm} tahminini beğenmedi`:`${nm} tahminini beğendi`,yorum:`${nm} tahminine yorum yaptı ${q}`,yorum2:`${nm} yorumladığın tahmine yazdı ${q}`,bahset:`${nm} bir yorumda senden bahsetti ${q}`})[n.k]||esc(n.b||"")}
function sheetBetNotes(){const N=BET.notes;const sn=S.sheet.seen||0;// satırlar Bildirimler ekranıyla aynı kalıp (yn-bn)
  const ic=n=>n.k==="kazandi"||n.k==="kaybetti"?`<span class="yn-bni" style="color:${n.k==="kazandi"?"#7BE0B0":"#FF8F8F"}">${ynI(n.k==="kazandi"?"check":"x",20)}</span>`:ynFoto(n.a,"yn-bnf");
  const ks=n=>{const c=betFind(n.c);return c&&["tepki","yorum","yorum2","bahset","kazandi","kaybetti"].includes(n.k)?esc(betCTitle(c))+" · ":""};
  return `<div class="ch"><div><div class="eyebrow">Tahmin</div><h2>Bildirimler</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
  ${!N?`<div class="yn-bos">Yükleniyor</div>`:N.length?`<div class="yn-bnl">${N.map(n=>`<button class="yn-bn${+n.id>sn?" yeni":""}" data-act="betNoteGo" data-v="${esc(n.k)}" data-c="${esc(n.c||"")}">${ic(n)}<span class="yn-bnt" data-bh="0"><b>${betNoteTxt(n)}</b><small>${ks(n)}${betAgo(n.t)}</small></span>${+n.id>sn?`<i class="yn-bnn" aria-label="yeni"></i>`:""}</button>`).join("")}</div>`:`<div class="yn-bos">Henüz Bildirim Yok</div>`}`}
// ===== Soyunma odası: takıma özel sohbet, taktik, görevler =====
// Maç Sonu odasının kapanış anı. Sunucuyla aynı kural (private.room_until, room_side):
// maç gününden 2 gün sonra 00.00 ile bitişten 24 saat sonrası, hangisi önce gelirse; sonraki kadro açıklanınca hemen.
// Sunucu mesajları bu andan sonra siler (room_cleanup, tr_room_clean); ekranda açık görünen oda boş kalmaz.
function odaKapan(m){if(!m||m.state!=="bitti")return 0;
  if(S.matches.some(n=>n.id!==m.id&&n.state==="takim"&&!n.archived))return 0;
  const u=ODA.d[m.id]&&ODA.d[m.id].after&&ODA.d[m.id].until;if(u&&isFinite(+new Date(u)))return +new Date(u);
  const d=parseYmd(m.date);d.setDate(d.getDate()+2);
  return Math.min(d.getTime(),(m.finished_at?+new Date(m.finished_at):matchTs(m))+864e5)}
function odaKapanYazi(m){const t=odaKapan(m),k=new Date(t),n=new Date();if(!t)return"";
  const gun=(a,b)=>Math.round((new Date(a.getFullYear(),a.getMonth(),a.getDate())-new Date(b.getFullYear(),b.getMonth(),b.getDate()))/864e5);
  if(!k.getHours()&&!k.getMinutes()){const g=gun(new Date(t-1),n);return (g<=0?"bu gece":g===1?"yarın gece":fmtShort(ymd(new Date(t-1)))+" gecesi")+" kapanır"}
  const g=gun(k,n),sa=String(k.getHours()).padStart(2,"0")+"."+String(k.getMinutes()).padStart(2,"0");
  return "kapanış "+(g<=0?"bugün ":g===1?"yarın ":fmtShort(ymd(k))+" ")+sa}
const ODA={d:{},at:{}};const ODA_ERR={closed:"Oda kapalı",cap:"Bunu kaptan ya da yönetici yapabilir",slow:"Biraz yavaş, çok hızlı yazıyorsun",value:"Eksik ya da hatalı",auth:"Önce giriş yapmalısın"};
function odaLoad(mid,force){if(!mid||!myPid())return;const t=ODA.at[mid]||0;if(t===-1){if(force)ODA.yine=mid;return}if(!force&&Date.now()-t<15000)return;ODA.at[mid]=-1;
  const son=()=>{if(ODA.yine===mid){ODA.yine=null;odaLoad(mid,true)}};
  rpc("room_get",{p_match:mid}).then(r=>{ODA.at[mid]=Date.now();if(r&&r.ok)odaPut(mid,r);son()}).catch(()=>{ODA.at[mid]=Date.now()-9000;son()})}
/* canlı haber: odada biri yazınca öbür telefonlara küçük bir "yeni var" işareti gider, onlar hemen yeniler.
   İşaret mesajın kendisini taşımaz. Bağlantı kurulamazsa 6 saniyelik yoklama aynen sürer. */
function odaCanli(){const sh=S.sheet;const d0=sh&&sh.type==="oda"&&ODA.d[sh.mid];const key=d0&&AUTH.sb&&document.visibilityState==="visible"?"oda-"+sh.mid+"-"+(d0.after?odaSide(d0):(d0.side||"A")):null;
  const C=ODA.ch;if(C&&C.key===key)return;if(C){ODA.ch=null;try{AUTH.sb.removeChannel(C.ch)}catch(_){}}if(!key)return;
  try{const mid=sh.mid;const ch=AUTH.sb.channel(key,{config:{broadcast:{self:false}}});ch.on("broadcast",{event:"yeni"},()=>{if(S.sheet&&S.sheet.type==="oda"&&S.sheet.mid===mid)odaLoad(mid,true)});ch.subscribe();ODA.ch={key,ch}}catch(_){ODA.ch=null}}
function odaHaber(){const C=ODA.ch;if(!C)return;try{C.ch.send({type:"broadcast",event:"yeni",payload:{}})}catch(_){}}
function odaPut(mid,r){const ilk=!ODA.d[mid];const o=JSON.stringify(ODA.d[mid]||null),n=JSON.stringify(r);const ac=d=>!!(d&&(d.open||d.after)),dg=ac(ODA.d[mid])!==ac(r);ODA.d[mid]=r;if(o===n)return;
  if(dg&&true&&S.tab==="mac"&&!S.sheet&&!S.pg&&!S.view)setTimeout(()=>render(true),0);// oda açılınca alttaki kilit hemen kalksın
  if(S.sheet&&S.sheet.type==="oda"&&S.sheet.mid===mid){odaSeen(mid);odaRender();if(ilk)odaYerles();odaSeenSrv(mid);odaReadSrv(mid)}
  else{const c=document.getElementById("odaCard"),m=S.matches.find(x=>x.id===mid);if(c&&m)c.outerHTML=odaCard(m)}odaFab()}
function odaSeenSrv(mid){const d0=ODA.d[mid],me=myPid();const d=d0&&d0.after?d0.H:d0;if(!d||!d.open||!d.msgs||!me)return;if(!d.msgs.some(x=>x.k==="duyuru"&&!(x.sn||[]).includes(me)))return;if(ODA.sn===mid+":"+d.msgs.length)return;ODA.sn=mid+":"+d.msgs.length;rpc("room_seen",{p_match:mid}).then(r=>{if(r&&r.ok)odaPut(mid,r)}).catch(()=>{})}
function odaReadSrv(mid){const d=ODA.d[mid],me=myPid();if(d&&d.after){const H=d.H;if(!H||!me||document.visibilityState!=="visible"||!(S.sheet&&S.sheet.type==="oda"&&odaSide(d)==="H"))return;const mx=H.msgs.reduce((a,x)=>Math.max(a,+x.id||0),0);if(!mx||+((H.rd||{})[me]||0)>=mx||ODA.rdS===mid+":"+mx)return;ODA.rdS=mid+":"+mx;rpc("room_hread",{p_match:mid,p_id:mx}).then(r=>{if(r&&r.ok)odaPut(mid,r)}).catch(()=>{ODA.rdS=null});return}
  if(!d||!d.open||d.after||!d.msgs||!me||document.visibilityState!=="visible")return;const mx=d.msgs.reduce((a,x)=>Math.max(a,+x.id||0),0);if(!mx||+((d.rd||{})[me]||0)>=mx)return;if(ODA.rdS===mid+":"+mx)return;ODA.rdS=mid+":"+mx;rpc("room_read",{p_match:mid,p_id:mx}).then(r=>{if(r&&r.ok)odaPut(mid,r)}).catch(()=>{ODA.rdS=null})}
function odaTipOff(){if(LS.get("y_oda_tip"))return;LS.set("y_oda_tip","1");const e=document.getElementById("odaTip");if(e)e.remove()}
const ODA_TK={c:'<svg class="oda-tk1" viewBox="0 0 16 12" aria-hidden="true"><path d="M1.500 6.500 5 10l7-8.500"/></svg>',d:'<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1.500 6.500 5 10l7-8.500M9.500 8.500 11 10l7-8.500"/></svg>'};
function odaTick(c,x){const o=odaOthers(c);if(!o.length||x.tmp)return"";const rd=c.d.rd||{};const n=o.filter(i=>+(rd[i]||0)>=+x.id).length;return `<i class="oda-rt${n===o.length?" all":""}" role="img" aria-label="${n===o.length?"Herkes Gördü":n?n+" kişi gördü":"Gönderildi"}">${n?ODA_TK.d:ODA_TK.c}</i>`}
function odaOthers(c){return [...new Set([...c.team,...((c.d.guests||[]).filter(i=>P(i)))])].filter(i=>i!==c.me)}
const MN_I={fw:'<path d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>',re:'<path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>',cp:'<rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',at:'<circle cx="12" cy="12" r="4"/><path d="M16 12v1.500a2.500 2.500 0 0 0 5 0V12a9 9 0 1 0-3.500 7.100"/>',ed:'<path d="M4 20h4L19 9l-4-4L4 16v4zM13.500 6.500l4 4"/>',del:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',inf:'<path d="M2 12.500 6 16.500l7-9M11 15l1.500 1.500 8-9"/>',rp:'<path d="M5 21V4h11l-1.500 4L16 12H5"/>',blk:'<circle cx="12" cy="12" r="9"/><path d="m5.700 5.700 12.600 12.600"/>'};
const MN_PH={fw:"arrow-bend-up-right",re:"arrow-bend-up-left",cp:"copy",at:"at",ed:"pencil-simple",del:"trash",inf:"checks",rp:"flag",blk:"prohibit"};
const mnI=k=>MN_PH[k]?ynI(MN_PH[k],20):`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MN_I[k]}</svg>`;
// basılı tutunca açılan menü ve sola çekince açılan okundu bilgisi: mesajın yanında, ekranın üstünde çizilir
function odaMenuDraw(){const old=document.getElementById("odaMenu");const sh=S.sheet,T=sh&&sh.type;let x=null,mine=false,h="",inf=false,id=null;const it=(act,ic,t,ex,cls)=>`<button class="kbkeep${cls?" "+cls:""}" data-act="${act}" ${ex}>${mnI(ic)}<span>${t}</span></button>`;
  const nfo=(y,n,none)=>{const li=L=>L.map(i=>`<li>${ynFoto(i,"yn-nff")}<span>${esc(nameOf(i))}</span></li>`).join("");return `<div class="oda-nf"><b>Okundu Bilgisi</b>${y.length?`<small>Gören · ${y.length}</small><ul>${li(y)}</ul>`:""}${n.length?`<small>Görmeyen · ${n.length}</small><ul class="no">${li(n)}</ul>`:""}${!y.length&&!n.length?`<small>${none}</small>`:""}</div>`};
  if(T==="oda"){const c=odaCtx();const ok=c&&c.tab==="sohbet";inf=ok&&c.chat&&sh.sel==null&&sh.info!=null;id=ok?(sh.sel!=null?sh.sel:sh.info):null;x=id!=null?odaMsgOf(c.d,id):null;
    if(x){mine=x.p===c.me;
      if(inf){const o=odaOthers(c),rd=c.d.rd||{};const y=o.filter(i=>+(rd[i]||0)>=+x.id);h=nfo(y,o.filter(i=>!y.includes(i)),"Odada başka kimse yok")}
      else if(!c.live)h=((x.k==="msg"||x.k==="quick"||x.k==="duyuru")&&c.d0.H?it("odaFwd","fw","Maç Sonu Odasına İlet",`data-v="${x.id}"`):"")+it("odaCopy","cp","Kopyala",`data-v="${x.id}"`);
      else if(String(sh.rep)===String(x.id))h=`<div class="oda-mrp">${repBtns("mesaj",x.id,x.p,x.b)}</div>`;
      else h=`<div class="oda-mrx"><button class="kbkeep${x.ml===1?" on":""}" data-act="odaLike" data-id="${x.id}" data-v="1" aria-label="Beğen">${ynI("thumbs-up",20)}</button><button class="kbkeep${x.ml===-1?" on dn":""}" data-act="odaLike" data-id="${x.id}" data-v="-1" aria-label="Beğenme">${ynI("thumbs-down",20)}</button></div>`
        +it("odaReply","re","Yanıtla",`data-v="${x.id}"`)+it("odaCopy","cp","Kopyala",`data-v="${x.id}"`)
        +(mine?it("odaInfo","inf","Okundu Bilgisi",`data-v="${x.id}"`):"")+(mine&&x.k==="msg"&&Date.now()-Date.parse(x.t)<3e5?it("odaEdit","ed","Düzenle",`data-v="${x.id}"`):"")
        +(mine||S.admin?it("odaDel","del","Sil",`data-v="${x.id}"`,"dng"):"")}}
  else if(T==="betCom"&&BET.com&&BET.com.id===sh.id){inf=sh.sel==null&&sh.info!=null;id=sh.sel!=null?sh.sel:sh.info;x=id!=null?BET.com.rows.find(r=>String(r.id)===String(id)&&!r.tmp):null;
    if(x){const me=myPid();mine=x.p===me;const v=esc(x.id);
      if(inf){const o=betComOthers();const y=[...new Set([...o,...Object.keys(BET.com.rd||{})])].filter(i=>i!==me&&P(i)&&betComSaw(i,x));h=nfo(y,o.filter(i=>!y.includes(i)),"Henüz kimse görmedi")}
      else h=it("betComReply","re","Yanıtla",`data-v="${v}"`)+it("betComCopy","cp","Kopyala",`data-v="${v}"`)+(mine?it("betComInfo","inf","Okundu Bilgisi",`data-v="${v}"`):"")+(mine||S.admin?it("betComDel","del","Sil",`data-v="${v}"`,"dng"):"")}}
  const b=x&&[...document.querySelectorAll("#odaMsgs .oda-b[data-v]")].find(e=>e.dataset.v===String(id));
  if(!b){if(old)old.remove();if(sh&&(T==="oda"||T==="betCom")&&id!=null){sh.sel=null;sh.info=null}return}
  const E=old||document.body.appendChild(Object.assign(document.createElement("div"),{id:"odaMenu"}));
  E.innerHTML=`<button class="oda-mbg" data-act="odaSelX" aria-label="Menüyü kapat"></button><i class="oda-mhl" aria-hidden="true"></i><div class="oda-mn" role="menu">${h}</div>`;
  const r=b.getBoundingClientRect(),M=E.querySelector(".oda-mn"),H=E.querySelector(".oda-mhl");const vw=innerWidth,vh=(window.visualViewport&&visualViewport.height)||innerHeight;
  H.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(b).borderRadius}`;
  const w=M.offsetWidth,hh=M.offsetHeight;let top=r.bottom+8;if(top+hh>vh-12)top=r.top-8-hh;if(top<56)top=Math.max(56,vh-hh-12);let left=mine?r.right-w:r.left;left=Math.max(12,Math.min(vw-w-12,left));M.style.left=left+"px";M.style.top=top+"px"}
function odaSide(d){const s=S.sheet&&S.sheet.type==="oda"&&S.sheet.side;return s&&d[s]?s:d.H?"H":d.side||"A"}
function odaRoom(d){return d&&d.after?d[odaSide(d)]:d}
const odaHMsgs=d=>d&&d.after?((d.H&&d.H.msgs)||[]):(d&&d.msgs)||[];
function odaSeen(mid){const d0=ODA.d[mid];const d={msgs:odaHMsgs(d0)};if(!d0||!d.msgs.length)return;const mx=d.msgs.reduce((a,x)=>Math.max(a,+x.id||0),0);if(mx)LS.set("y_oda_"+mid,String(mx))}
function odaUnread(mid){const d0=ODA.d[mid];const d={msgs:odaHMsgs(d0)};if(!d0)return 0;const sn=+LS.get("y_oda_"+mid)||0,me=myPid();return d.msgs.filter(x=>+x.id>sn&&x.p!==me&&x.k!=="sys").length}
// soyunma odası: Maç simgesinde okunmamış noktası
function odaCur(){if(!S.session||!isMember()||S.fol||!myPid())return null;const ok=m=>!isExt(m)&&!m.archived;
  return S.matches.find(m=>ok(m)&&m.state==="takim")||S.matches.find(m=>ok(m)&&m.state==="bitti"&&Date.now()<odaKapan(m))||null}
function odaFab(){const m=odaCur();const d=m&&ODA.d[m.id];if(m)odaLoad(m.id);const un=m&&d&&(d.open||d.after)?odaUnread(m.id):0;
  const nb=document.querySelector('#navIn button[data-tab="mac"]');if(nb)nb.classList.toggle("bdot",S.tab!=="mac"&&un>0)}
setInterval(()=>{if(document.visibilityState!=="visible"||(S.sheet&&S.sheet.type==="oda"))return;const m=odaCur();if(m)odaLoad(m.id,true)},30000);
function odaCard(m){if(!m||!myPid()||isExt(m)||m.archived)return"";const fin=m.state==="bitti";
  if(m.state!=="takim"&&!(fin&&Date.now()<odaKapan(m)))return"";
  odaLoad(m.id);const d=ODA.d[m.id];const M=esc(m.id);const ic=`<span class="oda-ci">${lIc("yorum")}</span>`;
  if(!d)return fin?"":`<div id="odaCard"></div>`;
  if(d.after){const H=((d.H||{}).msgs||[]).filter(x=>x.p&&!isBlk(x.p));const lv=H[H.length-1];const wr=[...new Set(H.map(x=>x.p).reverse())];const un=odaUnread(m.id);
    return `<div id="odaCard"><button class="oda-c od2 oda-A" data-act="odaOpen" data-id="${M}"><span class="od2-h">${ic}<span class="od2-t"><b>Maç Sonu Sohbeti</b><small>Herkes Yazabilir</small></span>${wr.length?`<span class="od2-av">${wr.slice(0,3).map(id=>pFace(id)).join("")}</span>`:""}${un?`<em class="num">${un>9?"9+":un}</em>`:""}</span>
    <span class="od2-f"><span class="od2-m">${lv?`<b>${esc(firstName(nameOf(lv.p)))}:</b> ${esc(temiz(lv.b))}`:"Maç bitti, söz sizde."}</span><span class="od2-go">Sohbete Gir</span></span></button></div>`}
  if(!d.open)return `<div id="odaCard"></div>`;
  const sd=d.side,ot=sd==="A"?"B":"A";const last=[...d.msgs].reverse().find(x=>x.k!=="sys");const un=odaUnread(m.id);
  const W=d.msgs.filter(x=>x.k!=="sys"&&x.p&&!isBlk(x.p));const lastV=W[W.length-1];const wr=[...new Set(W.map(x=>x.p).reverse())];
  return `<div id="odaCard"><button class="oda-c od2 oda-${sd}" data-act="odaOpen" data-id="${M}"><span class="od2-h">${ic}<span class="od2-t"><b>Soyunma Odası</b><small>${esc(nmOf(m,sd))} · ${wr.length?wr.length+" kişi yazdı":"sadece takımın görür"}</small></span>${wr.length?`<span class="od2-av">${wr.slice(0,3).map(id=>pFace(id)).join("")}</span>`:""}${un?`<em class="num">${un>9?"9+":un}</em>`:""}</span>
    <span class="od2-f"><span class="od2-m">${lastV?`<b>${esc(firstName(nameOf(lastV.p)))}:</b> ${esc(temiz(lastV.b))}`:"Henüz mesaj yok. İlk mesajı sen yaz."}</span><span class="od2-go">Odaya Gir</span></span></button>
    </div>`}
function odaPos(m,sd,tac){const ids=plOf(m,sd).filter(id=>P(id));const G={KL:[],DF:[],OS:[],FV:[]};const PG={Defans:"DF","Orta saha":"OS",Forvet:"FV",Kaleci:"KL",DF:"DF",OS:"OS",FV:"FV",KL:"KL"};
  ids.forEach(id=>{const p=P(id);let g="OS";try{g=cardGrp(p)||"OS"}catch(_){}(G[g]||G.OS).push(id)});
  const Y={KL:86,DF:66,OS:44,FV:20};const out={};for(const g in G)G[g].forEach((id,i)=>{out[id]=tac&&tac[id]?tac[id]:[Math.round((i+1)/(G[g].length+1)*100),Y[g]]});return out}
function odaRender(full){if(!full&&odaPatch())return;const keep={};document.querySelectorAll("#sheetBody [data-kp]").forEach(e=>keep[e.id]=e.value);const act=document.activeElement&&document.activeElement.id;render(true);
  for(const k in keep){const e=document.getElementById(k);if(e)e.value=keep[k]}odaGrow(document.getElementById("odaTxt"));if(act){const e=document.getElementById(act);if(e&&e.dataset.kp!=null&&e.tagName!=="SELECT")try{e.focus({preventScroll:true})}catch(_){}}odaBottom()}
// oda açılışı: son görülen yerden (yeni mesaj çizgisi), yenisi yoksa en alttan. Pencere açılırken ve mesajlar/fotoğraflar
// yerleşirken konum birkaç kare boyunca yeniden uygulanır; ekrana dokununca bırakılır.
function odaYerles(){const t0=Date.now();ODA.pinT=t0;const sh=S.sheet;const step=()=>{if(ODA.pinT!==t0||S.sheet!==sh||!sh||sh.type!=="oda")return;const b=document.getElementById("odaMsgs");
    if(b){const n=document.getElementById("odaNw");b.scrollTop=n?Math.max(0,n.offsetTop-b.offsetTop-8):b.scrollHeight;odaDnUpd()}
    if(Date.now()-t0<800)requestAnimationFrame(step);else{sh.nwP=false;ODA.pinT=0}};step()}
function odaBottom(){const b=document.getElementById("odaMsgs");if(!b)return;const n=document.getElementById("odaNw");if(S.sheet&&S.sheet.nwP&&n){S.sheet.nwP=false;b.scrollTop=Math.max(0,n.offsetTop-b.offsetTop-8)}else if(!(S.sheet&&S.sheet.nwP&&S.sheet.from!=null&&!ODA.d[S.sheet.mid]))b.scrollTop=b.scrollHeight;odaDnUpd()}
async function odaDo(fn,args,full){const mid=S.sheet&&S.sheet.mid;try{const r=await rpc(fn,args);if(r&&r.ok){ODA.d[mid]=r;odaSeen(mid);odaRender(full);odaHaber();return true}toast(ODA_ERR[r&&r.error]||"Yapılamadı")}catch(_){toast("Bağlantı yok")}return false}
function odaMsgOf(d,id){return (d.msgs||[]).find(x=>+x.id===+id)}
function odaRakip(m,sd,d,cap,live){const ot=sd==="A"?"B":"A";const R=plOf(m,ot).filter(id=>P(id)),O=plOf(m,sd).filter(id=>P(id));if(!R.length)return `<p class="muted">Rakip kadro henüz belli değil.</p>`;
  const st=id=>S.stats[id]||{};const avg=L=>L.length?L.reduce((t,id)=>t+ovrOf(id),0)/L.length:0;const ao=avg(O),ar=avg(R);const df=ao-ar;
  const top=(f,min)=>{const x=R.slice().sort((a,b)=>f(b)-f(a))[0];return x&&f(x)>(min||0)?x:null};
  const gol=top(id=>+st(id).goals||0),ast=top(id=>+st(id).ast||0),form=top(id=>st(id).games>=2?+st(id).avgPts||0:0),weak=R.slice().sort((a,b)=>ovrOf(a)-ovrOf(b))[0];
  const row=(l,id,v)=>id?`<div><small>${l}</small><b>${esc(shortName(nameOf(id)))}</b><em class="num">${v}</em></div>`:"";
  let h=`<section class="oda-rp"><div class="oda-pw"><span><b class="num">${fN(ao)}</b><small>${esc(nmOf(m,sd))}</small></span><i>${Math.abs(df)<.5?"Güçler Denk":df>0?"Kâğıt Üstünde Öndesiniz":"Kâğıt Üstünde Rakip Önde"}</i><span><b class="num">${fN(ar)}</b><small>${esc(nmOf(m,ot))}</small></span></div>
    <div class="oda-rr">${row("En Golcü",gol,gol?(st(gol).goals)+" gol":"")}${row("Pasör",ast,ast?(st(ast).ast)+" asist":"")}${row("Formda",form,form?"not "+fN(st(form).avgPts):"")}${row("En zayıf halka",weak,weak?"reyting "+ovrOf(weak):"")}</div></section>`;
  const pos=odaPos(m,ot,{});const sh=S.sheet;const AT=[["hiz","Hız"],["sut","Şut"],["pas","Pas"],["dri","Dribling"],["def","Defans"],["fiz","Fizik"]];const at=id=>(P(id)&&P(id).attrs)||{};
  h+=`<h3 class="oda-t">Rakip Diziliş</h3><div class="oda-fd oda-fr">${Object.entries(pos).map(([id,[x,y]])=>{const w=(d.marks||{})[id];return `<button class="oda-tk${sh.mk===id?" on":""}" style="left:${x}%;top:${100-y}%" data-act="odaMk" data-v="${esc(id)}" aria-label="${esc(nameOf(id))}">${avatar(P(id),"sm")}<small>${esc(firstName(nameOf(id)))}</small>${w?`<em>${esc(firstName(nameOf(w)))}</em>`:""}</button>`}).join("")}</div>`;
  h+=`<h3 class="oda-t">Adam Paylaşımı</h3><ul class="oda-mk">${R.slice().sort((a,b)=>(b===sh.mkTop)-(a===sh.mkTop)||ovrOf(b)-ovrOf(a)).map(id=>{const w=(d.marks||{})[id];const nt=(d.notes||{})[id];const op=sh.mk===id;const vs=w||myPid();
    return `<li class="${op?"op":""}" id="mk-${esc(id)}"><div class="oda-mr"><button class="oda-mb" data-act="odaMk" data-v="${esc(id)}" aria-expanded="${op}">${avatar(P(id),"sm")}<span><b>${esc(shortName(nameOf(id)))}</b><small>${ovrOf(id)} · ${+st(id).goals||0} gol · ${+st(id).ast||0} asist</small>${nt?`<i>“${esc(nt)}”</i>`:""}</span></button>${cap?`<select data-oda-mark="${esc(id)}" aria-label="${esc(nameOf(id))} kimde"><option value="">Boşta</option>${O.map(o=>`<option value="${esc(o)}"${w===o?" selected":""}>${esc(shortName(nameOf(o)))}</option>`).join("")}</select>`:`<em class="${w?"on":""}">${w?(w===myPid()?"Sende":esc(shortName(nameOf(w)))):"Boşta"}</em>`}</div>
      ${op?`<div class="oda-vs"><div class="oda-vh"><b>${esc(firstName(nameOf(id)))}</b><span>Eşleşme</span><b>${vs===myPid()?"Sen":esc(firstName(nameOf(vs)))}</b></div>${AT.map(([k,l])=>{const a=+at(id)[k]||0,b=+at(vs)[k]||0;return `<div class="oda-vr"><b class="num${a>b?" w":""}">${a||"–"}</b><span><i class="l" style="width:${Math.min(100,a)}%"></i></span><small>${l}</small><span><i style="width:${Math.min(100,b)}%"></i></span><b class="num${b>a?" w":""}">${b||"–"}</b></div>`}).join("")}
        ${live?`<div class="oda-f"><input id="odaNt" data-kp maxlength="140" value="${esc(nt||"")}" placeholder="Not ekle (ör. sola kaçıyor)" aria-label="${esc(nameOf(id))} için not"><button class="btn sm" data-act="odaNote" data-v="${esc(id)}">Kaydet</button></div><p class="muted small oda-n">Not takımda kalır; bu oyuncu sonraki maçlarda rakip olunca yine görünür. Kendisi göremez.</p>`:""}</div>`:""}</li>`}).join("")}</ul>${cap?`<p class="muted small oda-n">Bir rakibi takım arkadaşına verince ona bildirim gider.</p>`:""}`;
  return h}
function odaCtx(){const sh=S.sheet;if(!sh||sh.type!=="oda")return null;const m=S.matches.find(x=>x.id===sh.mid),d0=ODA.d[sh.mid];if(!m||!d0||(!d0.after&&!d0.open))return null;
  const d=odaRoom(d0),sd=d0.after?odaSide(d0):d.side,me=myPid(),isH=sd==="H",live=!d0.after||isH;return{sh,m,d0,d,live,isH,chat:live,sd,me,cap:live&&!isH&&d.cap,tab:!isH&&["rakip","gorev"].includes(sh.tab)?sh.tab:"sohbet",capId:isH?null:sd==="A"?m.cap_a:m.cap_b,team:(isH?plAll(m):plOf(m,sd)).filter(i=>P(i)),myAt:"@"+firstName(nameOf(me)).toLocaleLowerCase("tr")}}
const odaHM=t=>{try{const d=new Date(t);return isNaN(d)?"":d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})}catch(_){return""}};
// mesaj listesi parça parça güncellenir: yalnızca değişen satır yeniden çizilir (liste baştan kurulmaz)
const LY=new Map();// ekranda ne çizili: anahtar → satırın HTML'i (ilk çizimde de dolar; ilk güncelleme listeyi baştan kurmaz)
function listYama(L,items){const old=new Map();[...L.children].forEach(e=>{if(e.dataset.mk!=null)old.set(e.dataset.mk,e);else e.remove()});const tpl=document.createElement("template");let prev=null;const yeni=new Map();
  for(const[k,h]of items){let e=old.get(k);if(e){old.delete(k);if(LY.get(k)!==h){tpl.innerHTML=h;const n=tpl.content.firstElementChild;if(n){n.dataset.mk=k;e.replaceWith(n);e=n}}}else{tpl.innerHTML=h;e=tpl.content.firstElementChild;if(!e)continue;e.dataset.mk=k}
    yeni.set(k,h);const want=prev?prev.nextSibling:L.firstChild;if(e!==want)L.insertBefore(e,want);prev=e}
  old.forEach(e=>e.remove());LY.clear();yeni.forEach((h,k)=>LY.set(k,h))}
// anahtarsız liste (tahmin yorumları): sıra sıra karşılaştır, yalnızca farklı satırı değiştir
function listYamaSira(L,html){const tpl=document.createElement("template");tpl.innerHTML=html;const N=[...tpl.content.children],O=[...L.children];
  N.forEach((n,i)=>{const h=n.outerHTML,o=O[i];if(!o){n._h=h;L.appendChild(n)}else if((o._h||o.outerHTML)!==h){n._h=h;o.replaceWith(n)}else o._h=h});for(let i=N.length;i<O.length;i++)O[i].remove()}
function odaMsgsHtml(c){const it=odaMsgItems(c);LY.clear();return it.map(([k,h])=>{LY.set(k,h);return h.replace(/^<li/,`<li data-mk="${k}"`)}).join("")}
function odaMsgItems(c){const{sh,d,live,chat,isH,m,me,team,capId,myAt}=c;const M=d.msgs.filter(x=>x.k!=="score");if(!M.length)return [["bos",`<li class="sys">${isH?"Maç bitti, söz sizde. İlk mesajı sen yaz.":live?"Henüz mesaj yok. İlk mesajı sen yaz.":"Bu odada kimse yazmamış."}</li>`]];
  const from=sh.from;const nw=chat&&from!=null?M.filter(x=>+x.id>from&&x.p!==me&&x.k!=="sys"):[];const nwId=nw.length?nw[0].id:null;
  let prev=null,blkP=false;const out=[];const oth=odaOthers(c),rdM=d.rd||{};const HC=ODA.hc||(ODA.hc=new Map());if(HC.size>3000)HC.clear();M.forEach(x=>{if(nwId!=null&&x.id===nwId)out.push(["nw",`<li class="nw" id="odaNw"><span>${nw.length} yeni mesaj</span></li>`]);const h=(()=>{const mine=x.p===me;const nm=mine?"Sen":esc(shortName(nameOf(x.p)));const sel=String(sh.sel)===String(x.id);const grp=prev&&prev.k!=="sys"&&prev.k!=="poll"&&prev.k!=="duyuru"&&prev.p===x.p&&(x.k==="msg"||x.k==="quick");prev=x;
    if(x.k==="sys")return `<li class="sys">${esc(x.b)}</li>`;
    if(!mine&&isBlk(x.p)){prev=null;const f=!blkP;blkP=true;return f?`<li class="sys">Engellediğin bir oyuncunun mesajları gizlendi</li>`:""}blkP=false;
    if(x.k==="poll"){const tot=Object.values(x.v||{}).reduce((a,b)=>a+b,0);const mis=live?team.filter(i=>!(x.vp||[]).includes(i)):[];return `<li class="poll"><div class="oda-p"><span class="oda-h"><b>${esc(x.b)}</b>${live&&(mine||S.admin)?`<button class="oda-x" data-act="odaDel" data-v="${x.id}" aria-label="Anketi sil">Sil</button>`:""}</span><small>${nm} · anket · ${tot} oy · ${odaHM(x.t)}</small>${(x.o||[]).map((o,i)=>{const n=(x.v||{})[i]||0;return `<button class="${x.my===i?"on":""}"${live?"":" disabled"} data-act="odaVote" data-id="${x.id}" data-v="${i}" aria-pressed="${x.my===i}"><i style="width:${tot?Math.round(n/tot*100):0}%"></i><span>${esc(o)}</span><em class="num">${n}</em></button>`}).join("")}${mis.length?`<div class="oda-ng"><span>Cevap vermeyen: ${mis.map(i=>esc(firstName(nameOf(i)))).join(", ")}</span><button data-act="odaNudge" data-id="${x.id}">Dürt</button></div>`:""}</div></li>`}
    if(x.k==="duyuru"){const sn=x.sn||[];const mis=team.filter(i=>!sn.includes(i));return `<li class="poll"><div class="oda-dy"><span class="oda-h">${dIcon("duduk","gold",20)}<b>Duyuru · ${nm}</b><time>${odaHM(x.t)}</time>${live&&(mine||S.admin)?`<button class="oda-x" data-act="odaDel" data-v="${x.id}" aria-label="Duyuruyu sil">Sil</button>`:""}</span><p>${esc(x.b)}</p><div class="oda-ng"><span>${mis.length?`Görmeyen: ${mis.map(i=>esc(firstName(nameOf(i)))).join(", ")}`:"Herkes gördü"}</span>${live&&mis.length?`<button data-act="odaNudge" data-id="${x.id}">Dürt</button>`:""}</div></div></li>`}
    // değişmeyen mesajın satırı yeniden üretilmez
    const rp0=x.r&&odaMsgOf(d,x.r);const pp=P(x.p);const sig=[x.b,x.t,x.ed,x.up,x.dn,x.ml,x.tmp,x.fw&&x.fw.p+x.fw.s,sel,grp,live,nm,x.p===capId,(d.guests||[]).includes(x.p),pp&&pp.photo_v,rp0?rp0.p+"\u0001"+rp0.b+isBlk(rp0.p):"",mine?oth.filter(i=>+(rdM[i]||0)>=+x.id).length+"/"+oth.length:"",S.admin,sh.mid].join("\u0002");
    {const hit=HC.get(x.id);if(hit&&hit.s===sig)return hit.h}
    const rp=x.r&&odaMsgOf(d,x.r);const bl=x.b.toLocaleLowerCase("tr");const at=!mine&&(bl.includes(myAt)||bl.includes("@herkes"));const isC=x.p&&x.p===capId;const isG=x.p&&(d.guests||[]).includes(x.p);
    const lk=(x.up||x.dn)?`<span class="oda-lk">${x.up?`<i class="${x.ml===1?"on":""}">${lIc("begen")}${x.up}</i>`:""}${x.dn?`<i class="dn${x.ml===-1?" on":""}">${lIc("begenme")}${x.dn}</i>`:""}</span>`:"";
    const HH=`<li class="${mine?"me":""}${grp?" g":""}${at?" at":""}${sel?" sel":""}${isC?" cap":""}${x.tmp?" tmp":""}">${mine?"":(grp?`<span class="oda-sp"></span>`:avatar(P(x.p)||{id:x.p,name:"?"},"sm"))}<div class="oda-bw"><div class="oda-b"${!x.tmp?` data-act="odaSel" data-v="${x.id}" role="button" tabindex="0" aria-expanded="${sel}"`:""}>${!grp&&(!mine||isC||isG)?`<span class="oda-h">${isC?`<i class="oda-cb" title="Kaptan" aria-label="Kaptan">K</i>`:""}<b>${nm}</b>${isC?`<em>Kaptan</em>`:""}${isG?`<em class="gs">Misafir</em>`:""}</span>`:""}${rp?`<q>${esc(shortName(nameOf(rp.p)))}: ${esc(isBlk(rp.p)?"…":temiz(rp.b))}</q>`:""}${x.fw?`<q class="oda-fw">İletildi · ${esc(shortName(nameOf(x.fw.p)))} · ${esc(nmOf(m,x.fw.s==="B"?"B":"A"))} odası</q>`:""}<p>${esc(temiz(x.b))}<time>${x.ed?"düzenlendi · ":""}${odaHM(x.t)}${mine?odaTick(c,x):""}</time></p></div>${lk}
      </div></li>`;HC.set(x.id,{s:sig,h:HH});return HH})();if(h)out.push(["m"+x.id,h])});return out}
function odaReplyHtml(c){if(c.sh.edit)return `<div class="oda-rb ed"><span><small>Mesajı Düzenliyorsun</small>Gönderince Eskisinin Yerine Geçer</span><button class="kbkeep" data-act="odaEditX" aria-label="Düzenlemeden vazgeç">×</button></div>`;const rp=c.sh.reply&&odaMsgOf(c.d,c.sh.reply);return rp?`<div class="oda-rb"><span><small>Yanıtlanan</small>${esc(shortName(nameOf(rp.p)))}: ${esc(rp.b)}</span><button class="kbkeep" data-act="odaReply" data-v="" aria-label="Yanıtı kaldır">×</button></div>`:""}
const ZBAYRAK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';
function odaPinHtml(c){return c.d.pin?`<div class="oda-pin">${ZBAYRAK}<span><b>Sabit not:</b> ${esc(c.d.pin)}</span></div>`:""}
function odaTyHtml(c){return"";const T=(c.d.ty||[]).filter(i=>P(i));if(!c.live||!T.length)return"";const n=T.slice(0,2).map(i=>esc(firstName(nameOf(i)))).join(" ve ");return `<span><i></i><i></i><i></i></span>${n}${T.length>2?" ve diğerleri":""} yazıyor…`}
function odaDnUpd(){const L=document.getElementById("odaMsgs"),b=document.getElementById("odaDn");if(!L||!b)return;const near=L.scrollHeight-L.scrollTop-L.clientHeight<90;if(near&&S.sheet)S.sheet.dn=0;b.hidden=near;const n=(S.sheet&&S.sheet.dn)||0;b.lastElementChild.textContent=n?(n>9?"9+":n):"";b.classList.toggle("n",n>0)}
function odaPatch(){const c=odaCtx();const L=document.getElementById("odaMsgs");if(!c||!L||c.tab!=="sohbet")return false;
  const near=L.scrollHeight-L.scrollTop-L.clientHeight<90,st=L.scrollTop;const cnt=c.d.msgs.filter(x=>x.p!==c.me&&x.k!=="sys").length;if(c.sh.cnt!=null&&cnt>c.sh.cnt&&!near)c.sh.dn=(c.sh.dn||0)+(cnt-c.sh.cnt);c.sh.cnt=cnt;
  listYama(L,odaMsgItems(c));const nwE=document.getElementById("odaNw");if(c.sh.nwP&&nwE){c.sh.nwP=false;L.scrollTop=Math.max(0,nwE.offsetTop-L.offsetTop-8)}else L.scrollTop=near?L.scrollHeight:st;
  const r=document.getElementById("odaRb");if(r)r.innerHTML=odaReplyHtml(c);const p=document.getElementById("odaPinW");if(p)p.innerHTML=odaPinHtml(c);const ty=document.getElementById("odaTy");if(ty)ty.innerHTML=odaTyHtml(c);odaDnUpd();odaMenuDraw();return true}
document.addEventListener("scroll",e=>{if(e.target&&e.target.id==="odaMsgs"){odaDnUpd();if(typeof KB!=="undefined"&&!(Date.now()<KB.hold))kbGap()}},true);
function odaGrow(t){if(!t)return;t.style.height="auto";t.style.height=Math.min(t.scrollHeight,116)+"px"}
function sheetOda(){const sh=S.sheet,m=S.matches.find(x=>x.id===sh.mid),d0=ODA.d[sh.mid];
  const hd=(t,s,x)=>`<div class="oda-hd"><button class="oda-bk" data-act="close" aria-label="Geri"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div><b>${t}</b>${s?`<small>${s}</small>`:""}</div>${x||""}</div>`;
  if(!m||!d0)return `<div class="oda">${hd("Soyunma Odası","Yükleniyor…")}<div class="oda-sc"><div class="vskl"><i></i><i></i><i></i></div></div></div>`;
  sh.tab="sohbet";// oda yalnızca sohbet: görev ve rakip sekmeleri kaldırıldı
  const c=odaCtx();if(!c)return `<div class="oda">${hd("Soyunma Odası","Oda Kapalı")}<div class="oda-sc">${zBos(zIc("sohbet",28),"Oda Kapalı")}</div></div>`;
  const{d,live,sd,me,cap,tab,team,isH}=c;const kp=odaKapanYazi(m);
  let h=`<div class="oda oda-${isH?"X":sd}">${hd(isH?"Maç Sonu":"Soyunma Odası",[isH?"Herkes":esc(nmOf(m,sd)),team.length+" oyuncu",d.guest?"Misafirsin":"",live?"":"Sadece Okunur",live&&!isH?"":kp].filter(Boolean).join(" · "),live?`<button class="oda-mu${d.mute?" on":""}" data-act="odaMute" aria-pressed="${!!d.mute}" aria-label="${d.mute?"Bildirimleri Aç":"Sessize Al"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.6 2H4.4z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>${d.mute?`<path d="M4 4l16 16"/>`:""}</svg></button>`:"")}`;
  if(d0.after)h+=`<div class="mzseg oda-sd" role="group" aria-label="Oda">${[...(d0.H?["H"]:[]),"A","B"].map(k=>`<button data-act="odaSide" data-v="${k}" class="${sd===k?"on":""}" aria-pressed="${sd===k}">${k==="H"?"Maç Sonu":esc(nmOf(m,k))}</button>`).join("")}</div>`;
  if(tab==="sohbet"){
    h+=`<div id="odaPinW">${odaPinHtml(c)}</div>`;
    if(!live&&!isH){const best=d.msgs.filter(x=>x.up>0&&(x.k==="msg"||x.k==="quick")).sort((a,b)=>b.up-a.up)[0];if(best)h+=`<div class="oda-best">${dIcon("begen","gold",20)}<span><small>En çok beğenilen · ${best.up} beğeni</small><b>${esc(shortName(nameOf(best.p)))}:</b> ${esc(best.b)}</span></div>`}
    h+=`<div class="oda-mw"><ul class="oda-m" id="odaMsgs">${odaMsgsHtml(c)}</ul><button id="odaDn" class="oda-dn" data-act="odaDown" aria-label="En alta in" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b class="num"></b></button></div><div id="odaTy" class="oda-ty">${odaTyHtml(c)}</div>`;
    if(live){h+=`<div class="oda-cmp">`;
      if(sh.pinE&&cap)h+=`<div class="oda-pf"><input id="odaPin" data-kp maxlength="140" value="${esc(d.pin||"")}" placeholder="Sabit mesaj (boş bırakırsan kalkar)" aria-label="Sabit mesaj"><div class="oda-pa"><button class="btn sm" data-act="odaPinX">Vazgeç</button><button class="btn primary sm" data-act="odaPinSave">Kaydet</button></div></div>`;
      else if(sh.poll)h+=`<div class="oda-pf"><input id="odaPq" data-kp maxlength="120" placeholder="Soru (ör. Maçtan sonra nereye?)" aria-label="Anket sorusu">${[0,1,2].map(i=>`<input id="odaPo${i}" data-kp maxlength="40" placeholder="${i+1}. seçenek${i===2?" (isteğe bağlı)":""}" aria-label="${i+1}. seçenek">`).join("")}<div class="oda-pa"><button class="btn sm" data-act="odaPollT">Vazgeç</button><button class="btn primary sm" data-act="odaPollSend">Anketi Aç</button></div></div>`;
      else if(sh.gst&&!d.guest){const G=sh.gl;const row=(id,on)=>{const p=P(id);return p?`<button class="oda-gr" data-act="odaGstSet" data-id="${esc(id)}" data-v="${on?"":"1"}">${avatar(p,"sm")}<b>${esc(p.name)}</b><span>${on?"Çıkar":"Ekle"}</span></button>`:""};
        h+=`<div class="oda-pf oda-gp"><div class="oda-gh"><b>Misafir Ekle</b></div>${!G?`<p class="muted small">Yükleniyor…</p>`:`${(G.in||[]).length?`<span class="oda-gl">Odadaki Misafirler</span>${G.in.map(id=>row(id,true)).join("")}`:""}${(G.rows||[]).length?`<span class="oda-gl">Eklenebilecekler</span><div class="oda-gs2">${G.rows.slice().sort((a,b)=>nameOf(a).localeCompare(nameOf(b),"tr")).map(id=>row(id,false)).join("")}</div>`:`<p class="muted small">${(G.in||[]).length?"Eklenebilecek başka üye yok.":"Kadro dışında onaylı üye yok."}</p>`}`}<div class="oda-pa"><button class="btn sm" data-act="odaGstT">Kapat</button></div></div>`}
      else h+=`<div id="odaRb">${odaReplyHtml(c)}</div>${sh.plus?`<div class="oda-pm">${d.guest?`<button data-act="odaGstSet" data-id="${esc(me)}" data-v="">${ynI("sign-out",20,"oda-i")}Odadan çık</button>`:`<button data-act="odaPollT">${ynI("chart-bar",20,"oda-i")}Anket aç</button><button data-act="odaAnnT">${ynI("megaphone",20,"oda-i")}Duyuru yap</button>${cap?`<button data-act="odaPinT">${ynI("push-pin",20,"oda-i")}Sabit mesaj</button>`:""}${isH?"":`<button data-act="odaGstT">${ynI("user-plus",20,"oda-i")}Misafir ekle</button>`}`}</div>`:""}
        ${sh.ann?`<p class="oda-an">${ynI("megaphone",18,"oda-i")}<span>Duyuru</span><button class="kbkeep" data-act="odaAnnT" aria-label="Duyurudan vazgeç">×</button></p>`:""}
        <div id="odaAtL" class="oda-al"></div><div class="oda-cr"><button class="oda-pl${sh.plus?" on":""}" data-act="odaPlus" aria-label="${d.guest?"Oda Seçenekleri":isH?"Anket, Duyuru":"Anket, Duyuru, Misafir Ekle"}" aria-expanded="${!!sh.plus}">${ynI("plus",22)}</button><textarea id="odaTxt" data-kp rows="1" maxlength="300" placeholder="${sh.ann?"Duyurunu Yaz":"Mesaj Yaz"}" aria-label="Mesaj" autocomplete="off"></textarea><button class="oda-send kbkeep" data-act="odaSend" aria-label="Gönder">${ynI("arrow-up",22)}</button></div>`;
      h+=`</div>`}
  }else if(tab==="rakip"){h+=`<div class="oda-sc">${odaRakip(m,sd,d,cap,live)}</div>`
  }else{const T=d.tasks||[];
    h+=`<div class="oda-sc">${T.length?`<ul class="oda-g">${T.map((t,i)=>`<li>${t.p&&P(t.p)?avatar(P(t.p),"sm"):""}<span><b>${t.p===me?"Sen":esc(shortName(nameOf(t.p)))}${t.h?`<i>${t.h}. yarı</i>`:""}</b><small>${esc(t.t)}</small></span>${t.p===me&&live?`<button class="oda-ok${t.ok?" on":""}" data-act="odaDone" data-v="${i}" aria-pressed="${!!t.ok}">${t.ok?"✓ Tamam":"Tamam"}</button>`:t.ok?`<em class="oda-okl">✓ Tamam</em>`:""}${cap?`<button class="oda-gx" data-act="odaTaskDel" data-v="${i}" aria-label="Görevi sil">×</button>`:""}</li>`).join("")}</ul>`:`<div class="bcm-e">${dIcon("kalkan","gold",30)}<b>Henüz Görev Yok</b><span>${cap?"Bir oyuncu seç, görevini yaz. Ona bildirim gider.":"Kaptan görev verince burada görünür."}</span></div>`}
      ${cap?`<div class="oda-gf"><label class="f" for="odaTaskP">Kime<select id="odaTaskP" data-kp><option value="">Oyuncu Seç</option>${team.map(id=>`<option value="${esc(id)}">${esc(nameOf(id))}</option>`).join("")}</select></label><label class="f" for="odaTask">Görev<input id="odaTask" data-kp maxlength="60" placeholder="ör. Eren'i tut, kornerleri at"></label><div class="oda-q oda-tq">${["Korner","Serbest Vuruş","Penaltı"].map(x=>`<button data-act="odaTaskQ" data-v="${x}">${x}</button>`).join("")}</div><label class="f" for="odaTaskH">Ne Zaman<select id="odaTaskH" data-kp><option value="">Bütün Maç</option><option value="1">1. yarı</option><option value="2">2. yarı</option></select></label><button class="btn primary" data-act="odaAssign">Görev Ver</button></div>`:""}</div>`}
  return h+`</div>`}
document.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.odaMark&&S.sheet&&S.sheet.type==="oda")odaDo("room_set",{p_match:S.sheet.mid,p_patch:{mark:{r:t.dataset.odaMark,p:t.value||""}}},true)});
function odaAtList(t){const L=document.getElementById("odaAtL");if(!L)return;const c=odaCtx();const m=t&&/(^|\s)@([^\s@]*)$/.exec(t.value.slice(0,t.selectionStart??t.value.length));if(!c||!m){L.innerHTML="";return}
  const q=m[2].toLocaleLowerCase("tr");const R=c.team.filter(i=>i!==c.me&&(!q||nameOf(i).toLocaleLowerCase("tr").split(/\s+/).some(w=>w.startsWith(q))));
  const hk=c.team.length>1&&"herkes".startsWith(q)?`<button class="kbkeep" data-act="odaAtPick" data-v="*"><i class="oda-hk" aria-hidden="true">@</i><span>herkes<small>Takımdaki Herkese Bildirim Gider</small></span></button>`:"";
  L.innerHTML=hk+R.map(i=>`<button class="kbkeep" data-act="odaAtPick" data-v="${esc(i)}">${avatar(P(i),"sm")}<span>${esc(nameOf(i))}</span></button>`).join("")}
// tahmin yorumlarında @ ile kişi etiketleme: takımdaki herkes seçilebilir
function betAtList(t){const L=document.getElementById("betAtL");if(!L)return;const me=myPid();const m=t&&/(^|\s)@([^\s@]*)$/.exec(t.value.slice(0,t.selectionStart??t.value.length));if(!m){L.innerHTML="";return}
  const q=m[2].toLocaleLowerCase("tr");const R=S.players.filter(p=>!p.guest&&!p.archived&&p.id!==me&&(!q||p.name.toLocaleLowerCase("tr").split(/\s+/).some(w=>w.startsWith(q)))).sort((a,b)=>a.name.localeCompare(b.name,"tr")).slice(0,30);
  const hk="herkes".startsWith(q)?`<button class="kbkeep" data-act="betAtPick" data-v="*"><i class="oda-hk" aria-hidden="true">@</i><span>herkes<small>Takımdaki Herkese Bildirim Gider</small></span></button>`:"";
  L.innerHTML=hk+R.map(p=>`<button class="kbkeep" data-act="betAtPick" data-v="${esc(p.id)}">${avatar(p,"sm")}<span>${esc(p.name)}</span></button>`).join("")}
document.addEventListener("input",e=>{if(e.target&&e.target.id==="odaTxt"){odaGrow(e.target);odaAtList(e.target)}else if(e.target&&e.target.id==="betComTxt"){odaGrow(e.target);betAtList(e.target)}});
// klavye açıkken düğmeye basınca klavye kapanmasın
document.addEventListener("mousedown",e=>{if(e.target.closest&&e.target.closest(".kbkeep"))e.preventDefault()},true);
// sohbet ve yorum hareketleri: sağa çek = yanıtla, sola çek (kendi mesajın) = okundu bilgisi, basılı tut = menü
{let g=null;const B=t=>t&&t.closest&&t.closest("#odaMsgs .oda-b[data-act='odaSel'],#odaMsgs .oda-b[data-act='betComSel']");const live=()=>S.sheet&&(S.sheet.type==="oda"||S.sheet.type==="betCom");
  document.addEventListener("touchstart",e=>{ODA.tch=Date.now();ODA.lp=false;ODA.lpX=false;ODA.pinT=0;if(g){clearTimeout(g.tm);g=null}const b=e.touches.length===1&&B(e.target);if(!b)return;const t=e.touches[0];
    g={w:b.closest(".oda-bw"),me:!!b.closest("li.me"),x:t.clientX,y:t.clientY,dx:0,mode:0,dir:0,id:b.dataset.v};g.tm=setTimeout(()=>{if(!g||g.mode||!live())return;g.mode=3;ODA.lp=true;ODA.lpX=true;try{getSelection().removeAllRanges()}catch(_){}S.sheet.info=null;S.sheet.rep=null;S.sheet.sel=g.id;try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}odaTipOff();chatPatch()},430)},{passive:true,capture:true});
  document.addEventListener("touchmove",e=>{if(!g||g.mode>=2)return;const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(!g.mode){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;clearTimeout(g.tm);const hz=Math.abs(dx)>Math.abs(dy)*1.6;if(hz&&dx>=10&&g.x>24){g.mode=1;g.dir=1;g.w.classList.add("odsw")}else if(hz&&dx<=-10&&g.me){g.mode=1;g.dir=-1;g.w.classList.add("odsw","odsl")}else{g.mode=2;return}}
    if(e.cancelable)e.preventDefault();g.dx=Math.max(0,Math.min(84,dx*g.dir));g.w.style.transform="translateX("+(g.dx*g.dir)+"px)";g.w.classList.toggle("odgo",g.dx>=56)},{passive:false,capture:true});
  const end=()=>{if(!g)return;clearTimeout(g.tm);const o=g;g=null;if(o.mode!==1)return;ODA.lp=true;o.w.style.transform="";o.w.classList.remove("odsw","odsl","odgo");
    if(o.dx<56||!live())return;if(S.sheet.type==="oda"){const c=odaCtx();if(!c||!c.chat)return}odaTipOff();try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}const bc=S.sheet.type==="betCom";
    if(o.dir===1){S.sheet.reply=bc?o.id:+o.id;S.sheet.sel=null;S.sheet.info=null;chatPatch();const t=$(bc?"#betComTxt":"#odaTxt");try{t&&t.focus()}catch(_){}}else{S.sheet.sel=null;S.sheet.info=o.id;chatPatch()}};
  document.addEventListener("touchend",end,{capture:true,passive:true});document.addEventListener("touchcancel",end,{capture:true,passive:true});
  document.addEventListener("contextmenu",e=>{if(B(e.target))e.preventDefault()},true);
  document.addEventListener("selectstart",e=>{const t=e.target&&(e.target.nodeType===1?e.target:e.target.parentElement);if(t&&t.closest&&t.closest("#odaMsgs,#odaMenu"))e.preventDefault()},true)}
document.addEventListener("touchend",e=>{const b=e.target.closest&&e.target.closest(".kbkeep");if(b&&document.activeElement&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)){e.preventDefault();b.click()}},{capture:true,passive:false});
setInterval(()=>{if(S.sheet&&S.sheet.type==="oda"&&document.visibilityState==="visible")odaLoad(S.sheet.mid,true)},6000);
setInterval(()=>{try{odaCanli()}catch(_){}},1500);
// klavye açılınca alttan açılan pencere görünen alana sığsın (iOS pencereyi yukarı itip bozuyordu)
// üst güvenli alan (saat ve pil satırı) bir kez ölçülür; klavye açıkken sistem bu değeri sıfır verebildiği için sabit tutulur
{const satM=()=>{if(document.body.classList.contains("kb"))return;const p=document.createElement("div");p.style.cssText="position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden";document.body.appendChild(p);const h=p.getBoundingClientRect().height;p.remove();const cur=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat"))||0;if(h>0||!cur)document.documentElement.style.setProperty("--sat",Math.max(h,0)+"px")};
  setTimeout(satM,0);addEventListener("orientationchange",()=>setTimeout(satM,400));addEventListener("pageshow",()=>setTimeout(satM,50))}
const KB={ios:!!window.__ios||/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),open:0,full:0,hold:0,want:false,hedef:null};
{const m=/^(\d+)\/(\d+)$/.exec(LS.get("y_kbh")||"");if(m&&+m[2]===Math.round(screen.height))KB.open=+m[1]}
addEventListener("orientationchange",()=>{KB.full=0});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")KB.full=0});
const kbYazi=t=>!!t&&(t.tagName==="TEXTAREA"||(t.tagName==="INPUT"&&["text","number","search","tel",""].includes((t.getAttribute("type")||"").toLowerCase())));
// klavye açılıp kapanırken pencereyi klavyeyle aynı anda, yumuşak bir geçişle boyutlandırır (sistem ölçüyü ancak geçiş bitince bildirir)
// klavye açılıp kapanırken sohbet, alt kenara göre olduğu yerde kalır (en alttaysa en altta; ortadaysa aynı mesajlar görünür)
// iOS: odak kalktıktan sonra klavye üst çubuğu (oklar, tamam) ekranda kalmasın
function kbKapat(){try{const a=document.activeElement;if(a&&a.blur&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))a.blur();getSelection().removeAllRanges()}catch(_){}}
function kbGap(){const b=document.getElementById("odaMsgs");if(!b)return;const g=b.scrollHeight-b.scrollTop-b.clientHeight;KB.gap=g<90?0:g}
function kbYer(){const b=document.getElementById("odaMsgs");if(!b||KB.gap==null)return;b.scrollTop=b.scrollHeight-b.clientHeight-KB.gap;odaDnUpd()}
// klavyesiz tam yükseklik: klavye kapalıyken o anki ölçü kullanılır; saklı değer yalnız dikey ve makul aralıktaysa (uygulama
// arka plandan dönerken ya da yan çevrilmişken alınan yanlış ölçü ilk açılışta pencereyi bir an çok kısaltıyordu)
function kbTam(acik){const ih=Math.round(innerHeight),vh=Math.round(visualViewport.height);if(!acik&&vh>=ih*.78)return vh;return KB.full&&KB.full>=ih*.85&&KB.full<=ih*1.1?KB.full:ih}
function kbDik(){return innerHeight>innerWidth}
function kbGit(ac){if(!KB.ios||!window.visualViewport)return;const bg=document.querySelector("#modal .sheet-bg");if(!bg)return;const on=document.body.classList.contains("kb");if(ac===KB.want&&Date.now()<KB.hold)return;if(ac===on&&!(Date.now()<KB.hold))return;
  const full=kbTam(on);const hedef=ac?(KB.open&&KB.open>=full*.4&&KB.open<full*.8?KB.open:Math.round(full*.6)):full;const b=document.getElementById("odaMsgs");kbGap();
  KB.want=ac;KB.hold=Date.now()+900;document.body.classList.toggle("kbs",ac);if(!ac)document.body.classList.add("kbk");
  // yükseklik, alt kenar serbest bırakılmadan ÖNCE ölçülür: önce bottom:auto yapılınca pencere içeriği kadar (başlık + yazı kutusu)
  // ölçülüyordu; ilk açılışta pencere bir an o boya iniyor, sonra büyüyordu (zıplama)
  const h0=bg.style.height?"":Math.round(bg.getBoundingClientRect().height)+"px";bg.style.top="0px";bg.style.bottom="auto";if(h0)bg.style.height=h0;void bg.offsetHeight;bg.style.height=hedef+"px";
  const t0=Date.now();const tik=()=>{if(b&&b.isConnected)kbYer();if(Date.now()-t0<380)requestAnimationFrame(tik)};requestAnimationFrame(tik);
  clearTimeout(KB.tm);KB.tm=setTimeout(()=>{KB.hold=0;document.body.classList.remove("kbk");if(KB.fix)KB.fix()},950)}
if(window.visualViewport){let kbT=0;const show=()=>{const a=document.activeElement;if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName))return;if(a.id==="odaTxt"||a.id==="betComTxt"){if(KB.gap==null)odaBottom();else kbYer();return}try{a.scrollIntoView({block:"center"})}catch(_){}};
  const vvFix=()=>{const v=visualViewport;
    // iOS klavye kalkarken bir an çok küçük ölçü bildirebiliyor; dikeyde ekranın %40'ından kısa ölçü geçici sayılır, biraz sonra yeniden bakılır
    if(KB.ios&&kbDik()&&v.height<innerHeight*.4){clearTimeout(vvFix.tt);vvFix.tt=setTimeout(vvFix,90);return}
    const kb=v.height<innerHeight*.78;document.documentElement.style.setProperty("--vvh",Math.round(v.height)+"px");document.documentElement.style.setProperty("--vvt",Math.max(0,Math.round(v.offsetTop))+"px");const was=document.body.classList.contains("kb");document.body.classList.toggle("kb",kb);if(was&&!kb&&KB.ios){setTimeout(()=>{const v2=visualViewport;if(v2&&v2.height>=innerHeight*.78){const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA)$/.test(ae.tagName))try{ae.blur();getSelection().removeAllRanges()}catch(_){}}},250)}
    const tam=S.sheet&&(S.sheet.type==="oda"||S.sheet.type==="betCom");if(tam&&(v.offsetTop>1||scrollY>1)&&(vvFix.n=(vvFix.n||0)+1)<=4){try{window.scrollTo(0,0)}catch(_){}}
    if(kbDik()&&!(Date.now()<KB.hold&&kb!==KB.want)){const h=Math.round(v.height),ih=Math.round(innerHeight);if(kb){if(h>=ih*.4&&h<ih*.8){KB.open=h;LS.set("y_kbh",String(KB.open)+"/"+Math.round(screen.height))}}else if(h>=ih*.85)KB.full=h}
    const bek=Date.now()<KB.hold&&kb!==KB.want;if(!bek&&kb===KB.want)KB.hold=0;if(!kb&&!bek)document.body.classList.remove("kbs","kbk");
    const bg=document.querySelector("#modal .sheet-bg");if(bg&&!bek){if(kb||tam){bg.style.top=Math.round(v.offsetTop)+"px";bg.style.height=Math.round(v.height)+"px";bg.style.bottom="auto"}else{bg.style.top=bg.style.height=bg.style.bottom=""}}
    if(kb){clearTimeout(kbT);kbT=setTimeout(show,was?40:120)}};
  KB.fix=vvFix;visualViewport.addEventListener("resize",vvFix);visualViewport.addEventListener("scroll",vvFix);
  document.addEventListener("focusin",e=>{if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName||"")){vvFix.n=0;if(!(Date.now()<KB.hold))kbGap();if(kbYazi(e.target)&&e.target.closest("#modal"))kbGit(true);setTimeout(vvFix,60);setTimeout(()=>{vvFix();show()},380)}});
  document.addEventListener("focusout",()=>{setTimeout(()=>{const a=document.activeElement;if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName))kbGit(false)},0);setTimeout(vvFix,120)});
  // iOS: yazı alanına dokununca klavye, ekranın tepesindeki görünmez bir alan üzerinden açılır; böylece sistem sayfayı yukarı itmez,
  // pencere klavyeyle birlikte tek harekette kısalır. Klavye yerleşince asıl alana geçilir.
  if(KB.ios){let mv=0;const px=document.createElement("input");px.id="kbpx";px.setAttribute("aria-hidden","true");px.tabIndex=-1;px.autocomplete="off";px.style.cssText="position:fixed;top:0;left:0;width:2px;height:2px;opacity:0;border:0;padding:0;margin:0;font-size:16px;background:none;color:transparent;caret-color:transparent;pointer-events:none;z-index:-1";document.body.appendChild(px);
    px.addEventListener("input",()=>{let t=KB.hedef;if(t&&!t.isConnected&&t.id){t=document.getElementById(t.id);if(t)KB.hedef=t}if(!t||!t.isConnected){px.value="";return}const v=px.value;px.value="";if(!v)return;t.value+=v;t.dispatchEvent(new Event("input",{bubbles:true}))});
    document.addEventListener("touchstart",()=>{mv=0},{passive:true,capture:true});document.addEventListener("touchmove",()=>{mv=1},{passive:true,capture:true});
    document.addEventListener("touchend",e=>{const t=e.target;if(mv||!t||!t.closest||!kbYazi(t)||!t.closest("#modal .sheet")||t.disabled||t.readOnly)return;const a=document.activeElement;if(a===t)return;
      if(a&&a!==px&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return; // klavye zaten açık: sistem kendi geçişini yapar
      e.preventDefault();KB.hedef=t;px.inputMode=t.inputMode||(t.type==="number"?"decimal":"text");px.setAttribute("enterkeyhint",t.getAttribute("enterkeyhint")||"");px.autocapitalize=t.tagName==="TEXTAREA"?"sentences":(t.autocapitalize||"off");
      try{px.focus({preventScroll:true})}catch(_){px.focus()}kbGit(true);
      const g0=Date.now();const gec=()=>{if(document.activeElement!==px)return;if(!document.body.classList.contains("kb")&&Date.now()-g0<1500){setTimeout(gec,80);return}let h=KB.hedef&&KB.hedef.isConnected?KB.hedef:(t.id&&document.getElementById(t.id));if(!h||!h.isConnected)return;KB.hedef=h;try{h.focus({preventScroll:true})}catch(_){h.focus()}try{const n=h.value.length;h.setSelectionRange(n,n)}catch(_){}};setTimeout(gec,330)},{passive:false,capture:true})}}

const lIc=k=>{const d=DI[k]||["",""];return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d[0]?`<path d="${d[0]}"/>`:""}${d[1]?`<path d="${d[1]}"/>`:""}</svg>`};
// T3 Ö5: maç bitmiş ama tahmin sonuçlanmamışsa nedeni (yoksa "")
function betBekle(b){if(!b||b.z!=="acik")return"";const m=(S.matches||[]).find(x=>x.id===b.m);const d=m?m.date:b.d;if(!(m&&m.state==="bitti")&&!(d&&String(d)<ymd(new Date())))return"";
  const ak=(b.legs||[]).filter(l=>l.z==="acik"||!l.z).map(l=>String(l.k||"").split(":")[0]);
  return ak.some(k=>k==="motm"||k==="fiy")?"Maçın Adamı ve Fiyasko belli olunca sonuçlanır":m&&m.state==="bitti"?"Saha Verisi Bekleniyor":"Skor Girilince Sonuçlanır"}
// Tahmin 18 yaş altına kapalı: bilgi sunucudan gelir (doğum yılı diğer üyelere açılmaz)
const tahminYok=()=>!!(S.mem&&(S.mem.minor||S.mem.noage));
// yaşı girilmemiş yetişkin mi (18 yaş altı değil): ekranda "yaşın girilmeli" yazar
const tahminYasYok=()=>!!(S.mem&&S.mem.noage&&!S.mem.minor);
const tahminYokMsg=()=>tahminYasYok()?"Tahmin için yaşın girilmeli; yöneticine söyle":"Tahmin 18 Yaş ve Üzeri İçin";
// 3B · Tahmin (PRT 7): yalnız görünüm. Başlık: alt satır ve sağda sikke
function bjKalan(ts){const ms=ts-Date.now();if(ms<=0)return"tahminler kapandı";const g=Math.floor(ms/864e5),s=Math.floor(ms%864e5/36e5),d=Math.floor(ms%36e5/6e4);return "kapanışa "+(g?g+"g "+s+"s":s?s+"s "+d+"dk":Math.max(1,d)+"dk")}
function bjSum(){const me=myPid();const m=betNext();const bd=m&&BET.board[m.id];const row=BET.tbl&&me?(BET.tbl.wrows||[]).find(r=>r.p===me):null;return (bd&&bd.sum)||row}
function bjUst(){if(!isMember()||tahminYok())return{t:"Tahmin",geri:1};
  const tab=S.f.bt||"oyna";const m=betNext();let alt="";
  if(tab==="kupon")alt="Kuponlarım";
  else if(tab==="sira")alt=S.f.brs==="sezon"?"Sezon Sıralaması":"Bu hafta · tahmin kralı yeleği";
  else if(m){const cx=cupOfM(m);const bd=BET.board[m.id];const ad=cx?"Kupa "+CUP_RN[cx.n.r]:finalMi(m)?"Final":fmtShort(m.date);alt=tab==="oyna"&&bd?ad+" · "+(bd.open?bjKalan(matchTs(m)-BET_CLOSE):"tahminler kapandı"):ad}
  const sum=bjSum();
  return{t:"Tahmin",geri:1,alt,sag:`${sum?`<button class="tz-sk num" data-act="betInfo" aria-label="Sikke ve kurallar, bakiyen ${fJ(sum.bal)} sikke">${fJ(sum.bal)}</button>`:""}`}}
// Oyna sayfasındaki Sıralamalar kartının Tahmin satırı
const bjGrp=k=>k==="sonuc"||k==="hnd"||k==="fark"||k==="skor"?k:k.includes(":")?"oyuncu":"gol";
// kupon kartı (Benim ve sıralamadaki açılan liste)
function bjEt(b){const bk=betBekle(b);return bk?zEtiket("Bekliyor","gri"):b.z==="acik"?zEtiket("Açık","mavi"):b.z==="kazandi"?zEtiket("Kazandı · +"+fJ(b.py-b.st),"yesil"):b.z==="kaybetti"?zEtiket("Kaybetti","gri"):b.z==="iade"?zEtiket("İade","gri"):""}
function bjEylem(b,mine,who){const own=b.p===myPid();
  return `<div class="tz-ey">${""}
    ${who&&!own&&b.z==="acik"&&betCopyOk(b)?`<button class="tz-a tz-a-m" data-act="betCopy" data-id="${esc(b.id)}">Ben de Oynarım</button>`:""}${mine&&b.z==="acik"&&betCanUndo(b)?`<button class="tz-a tz-a-g" data-act="betCancel" data-id="${esc(b.id)}" aria-label="Tahmini geri al">Geri al · ${Math.max(1,Math.ceil((Date.parse(b.at)+BET_UNDO-Date.now())/60000))} dk</button>`:""}</div>`}
// tahmin verisini cihazda sakla: sekme ilk açılışta da anında dolu gelsin
function betSave(){try{const m=betNext();const me=myPid();localStorage.setItem("y_bet_"+(TID),JSON.stringify({b:m&&BET.board[m.id]?{[m.id]:BET.board[m.id]}:{},t:BET.tbl,l:me&&BET.lists[me]?{[me]:BET.lists[me]}:{},k:BET.kings}))}catch(_){}}
function betRestore(){try{const d=JSON.parse(localStorage.getItem("y_bet_"+(TID))||"null");if(!d)return;Object.assign(BET.board,d.b||{});if(!BET.tbl)BET.tbl=d.t||null;Object.assign(BET.lists,d.l||{});if(!BET.kings)BET.kings=d.k||null}catch(_){}}
// uygulama açılınca arka planda yükle
// Ö6: ortak krallar (birinciyle tam eşit olanlar); k: {p, co}
const krKs=k=>k?[k.p,...(k.co||[])].filter(id=>P(id)):[];
const krAd=k=>krKs(k).map(id=>nameOf(id)).join(" ve ");
const krHas=(k,pid)=>!!k&&(k.p===pid||(k.co||[]).includes(pid));
// ödül: haftanın tahmin kralı, bir sonraki haftanın maçında yelek giymez
function yelekMuaf(m){const k=BET.kral;if(!k||!k.wk||!m||!krKs(k).length)return null;const d=parseYmd(String(k.wk).slice(0,10));d.setDate(d.getDate()+7);const w=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");return betMon(m.date)===w?krKs(k):null}
// yeni arayüz: tahmin kralı ödülü tek satır (Ana maç kutusu, Kadrolar, Kim oynuyor). Dokunulmaz; ayrı ekran yok (18 Aralık kararı)
function ynYelek(m){try{if(!m||S.fol||!isMember())return"";const ks=yelekMuaf(m);if(!ks||!ks.length)return"";const me=myPid();const pl=plAll(m);const nm=listeVe(ks.map(id=>esc(firstName(nameOf(id)))));
  let t;if(!pl.length)t=ks.includes(me)?"Tahmin kralısın: bu maçta takımın yelek giymeyecek":(ks.length>1?nm+" ortak tahmin kralı: takımları yelek giymeyecek":iyelik(nm)+" takımı bu maçta yelek giymeyecek");
  else{const sd=[...new Set(ks.filter(id=>pl.includes(id)).map(id=>sideOf(m,id)).filter(Boolean))];if(!sd.length)return"";t=sd.length>1?"Bu maçta iki takım da yelek giymiyor":(sd[0]===sideOf(m,me)?"Takımın":esc(nmOf(m,sd[0])))+" bu maçta yelek giymiyor"}
  if(ynYelek.yazi)return t;return `<div class="yn-sat yn-sat-k yn-yelek"><span><small>tahmin kralı ödülü</small><b>${t}</b></span></div>`}catch(_){return""}}
const ynYelekT=m=>{ynYelek.yazi=1;try{return ynYelek(m)}finally{ynYelek.yazi=0}};
function kralLoad(){if(tahminYok()){BET.kral=null;return Promise.resolve()}return rpc("bet_kral",{}).then(r=>{if(!r||!r.ok)return;BET.kwks=r.wks||[];BET.kral=r.wk&&P(r.p)?r:null;if(!BET.kral){if(S.tab==="iddia")render(true);return}
  if(!open&&torenAc())return;// tören önce; tahmin kralı penceresi sonraki açılışa kalır
  if(S.tab==="iddia"||S.tab==="mac")render(true)}).catch(()=>{})}
// ortak krallar: iki takımdaysalar iki takım da yelek giymez
const KRL_TAC='<svg class="krl-tac" viewBox="0 0 64 40" aria-hidden="true"><path d="M6 34 2 10l16 12L32 3l14 19 16-12-4 24z" fill="#FFD400" stroke="#B8860B" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="3.5" r="3.5" fill="#FF8A5C"/><circle cx="2.5" cy="10" r="2.5" fill="#12C46B"/><circle cx="61.5" cy="10" r="2.5" fill="#12C46B"/></svg>';
// sezonun tahmin kralı (sunucu sezonun bütün tahminleri sonuçlanınca yazar; yalnız unvan)
function skralSon(){const K=(BET.kings||[]).filter(k=>P(k.p));return K[K.length-1]||null}
function skralOf(s){return (BET.kings||[]).find(k=>k.s===s&&P(k.p))||null}
// sezon finali ekranı (A3) için: o sezonun tahmin kralı ya da null (tahminler sonuçlanmadıysa henüz yok)
function betSezonKrali(s){const k=skralOf(+s);return k?{p:k.p,net:k.net,co:(k.co||[]).filter(id=>P(id))}:null}
function betPrefetch(){if(!isMember()||S.fol)return;if(tahminYok()){BET.kral=null;BET.notes=[];duLoad();return}betRestore();kralLoad();betLoad("kings");duLoad();const m=betNext();if(m)betLoad("board",m.id);betLoad("tbl");betLoad("feed");betLoad("notes");const me=myPid();if(me)betLoad("list",me)}
function betFind(id){if(!id)return null;const L=[BET.feed,...Object.values(BET.lists||{})];for(const x of L){const c=x&&x.rows&&x.rows.find(r=>r.id===id);if(c)return c}return null}
function betMini(id){const c=betFind(id);if(!c){betLoad("feed");return""}const L=c.legs||[];
  return `<div class="tz-mini">${P(c.p)?zAv(c.p,40):""}<span class="tz-mt"><b>${esc(shortName(nameOf(c.p)))} · ${L.length>1?"Kombine · "+L.length+" seçim":esc(L[0]?.l||"Tahmin")}</b>${L.length>1?`<small>${L.map(l=>esc(l.l)).join(" + ")}</small>`:""}<small><span class="num">${fJ(c.st)}</span> sikke · <span class="num">${fO(c.odd)}</span></small></span>${bjEt(c)}</div>`}
function betAgo(t){const d=(Date.now()-Date.parse(t))/60000;if(!(d>=0)||d<1)return"az önce";if(d<60)return Math.floor(d)+" dk";if(d<1440)return Math.floor(d/60)+" sa";return Math.floor(d/1440)+" gün"}
function betComPut(id,r){BET.com={id,rows:r.rows||[],rd:r.rd||{},own:r.own||null}}
function betComReadSrv(id){const C=BET.com,me=myPid();if(!C||C.id!==id||!me||document.visibilityState!=="visible"||!C.rows.length)return;const last=C.rows[C.rows.length-1];if(last.tmp)return;const mine=Date.parse((C.rd||{})[me]||0)||0;if(mine>=Date.parse(last.at))return;if(BET.rdS===id+":"+last.id)return;BET.rdS=id+":"+last.id;rpc("bet_comments_read",{p_coupon:id}).then(r=>{if(r&&r.ok&&BET.com&&BET.com.id===id&&!(S.sheet&&S.sheet.busy)){betComPut(id,r);betComPatch()}}).catch(()=>{BET.rdS=null})}
const chatPatch=()=>S.sheet&&S.sheet.type==="betCom"?betComPatch():odaPatch();
function betComOthers(){const C=BET.com,me=myPid();if(!C)return[];return [...new Set([C.own,...C.rows.map(r=>r.p)])].filter(i=>i&&i!==me&&P(i))}
function betComSaw(i,c){const t=BET.com&&(BET.com.rd||{})[i];return !!t&&Date.parse(t)>=Date.parse(c.at)}
function betComTick(c){if(c.tmp)return"";const me=myPid(),o=betComOthers();const n=o.filter(i=>betComSaw(i,c)).length;const any=n||Object.keys((BET.com&&BET.com.rd)||{}).some(i=>i!==me&&betComSaw(i,c));const all=o.length>0&&n===o.length;return `<i class="oda-rt${all?" all":""}" role="img" aria-label="${all?"Yazışanların Hepsi Gördü":any?"Görenler Var":"Gönderildi"}">${any?ODA_TK.d:ODA_TK.c}</i>`}
function betComReplyHtml(){const sh=S.sheet,rp=sh&&sh.reply&&BET.com&&BET.com.rows.find(r=>String(r.id)===String(sh.reply));return rp?`<div class="oda-rb"><span><small>Yanıtlanan</small>${esc(shortName(nameOf(rp.p)))}: ${esc(temiz(rp.b))}</span><button class="kbkeep" data-act="betComReply" data-v="" aria-label="Yanıtı kaldır">×</button></div>`:""}
function betComMsgs(){const sh=S.sheet,C=BET.com&&BET.com.id===sh.id?BET.com.rows:null,me=myPid();if(!C)return `<li class="sys">Yükleniyor…</li>`;if(!C.length)return `<li class="sys">Henüz yorum yok. İlk yorumu sen yaz.</li>`;
  const myAt=me?"@"+firstName(nameOf(me)).toLocaleLowerCase("tr"):null;
  let prev=null,blkP=false;return C.map(c=>{const mine=c.p===me;if(!mine&&isBlk(c.p)){prev=null;const f=!blkP;blkP=true;return f?`<li class="sys">Engellediğin bir oyuncunun yorumları gizlendi</li>`:""}blkP=false;const grp=prev&&prev.p===c.p&&!c.r;prev=c;const sel=String(sh.sel)===String(c.id);const can=!c.tmp&&isMember();const bl=String(c.b||"").toLocaleLowerCase("tr");const at=!mine&&((myAt&&bl.includes(myAt))||bl.includes("@herkes"));
    const rp=c.r&&C.find(r=>String(r.id)===String(c.r));
    return `<li class="${mine?"me":""}${at?" at":""}${grp?" g":""}${sel?" sel":""}${c.tmp?" tmp":""}">${mine?"":(grp?`<span class="oda-sp"></span>`:avatar(P(c.p)||{id:c.p,name:"?"},"sm"))}<div class="oda-bw"><div class="oda-b"${can?` data-act="betComSel" data-v="${esc(c.id)}" role="button" tabindex="0" aria-expanded="${sel}"`:""}>${!grp&&!mine?`<span class="oda-h"><b>${esc(shortName(nameOf(c.p)))}</b></span>`:""}${rp?`<q>${esc(shortName(nameOf(rp.p)))}: ${esc(isBlk(rp.p)?"…":temiz(rp.b))}</q>`:""}<p>${esc(temiz(c.b))}<time>${odaHM(c.at)}${mine?betComTick(c):""}</time></p></div></div></li>`}).join("")}
function betComPatch(){const L=document.getElementById("odaMsgs");if(!L||!S.sheet||S.sheet.type!=="betCom")return false;const near=L.scrollHeight-L.scrollTop-L.clientHeight<90,st=L.scrollTop;listYamaSira(L,betComMsgs());L.scrollTop=near?L.scrollHeight:st;const rb=document.getElementById("betRb");if(rb)rb.innerHTML=betComReplyHtml();odaDnUpd();odaMenuDraw();return true}
function sheetBetCom(){const id=S.sheet.id;const c=betFind(id);
  return `<div class="oda oda-T tz-com"><div class="oda-hd"><button class="oda-bk" data-act="close" aria-label="Geri"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div><b>Yorumlar</b></div></div>${betMini(id)}
    <div class="oda-mw"><ul class="oda-m" id="odaMsgs">${betComMsgs()}</ul><button id="odaDn" class="oda-dn" data-act="odaDown" aria-label="En alta in" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b class="num"></b></button></div>
    <div class="oda-cmp"><div id="betRb">${betComReplyHtml()}</div><div id="betAtL" class="oda-al"></div><div class="oda-cr"><textarea id="betComTxt" data-kp rows="1" maxlength="140" placeholder="Yorum yaz · @ ile etiketle" aria-label="Yorum" autocomplete="off"></textarea><button class="oda-send kbkeep" data-act="betComSend" data-id="${esc(id)}" aria-label="Gönder"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-6 16-3-7-7-1z"/></svg></button></div></div></div>`}
setInterval(()=>{const sh=S.sheet;if(!sh||sh.type!=="betCom"||document.visibilityState!=="visible"||sh.busy)return;const id=sh.id;rpc("bet_comments",{p_coupon:id}).then(r=>{if(r&&r.ok&&S.sheet&&S.sheet.type==="betCom"&&S.sheet.id===id&&!S.sheet.busy&&JSON.stringify([r.rows,r.rd])!==JSON.stringify([(BET.com&&BET.com.rows)||null,(BET.com&&BET.com.rd)||null])){betComPut(id,r);betComPatch();betComReadSrv(id)}}).catch(()=>{})},6000);
// Ben sayfasındaki küçük tahmin kartı
// alttan açılan pencere ya da liste açıkken arkadaki sayfa kaymaz (22 Aralık, Mihraç: Takımları Düzenle'de diziliş listesi açıkken saha kayıyordu).
// Pencerenin içi taşıyorsa kendi kayar; taşmıyorsa parmak hareketi arkaya geçmez. Sayfanın kilidi yeni.css sonunda
{const UST=".csel-w,.yn-perde,.yn-panel,.yw-perde,.yw-dlg,.yn-da-ort,.yn-da,#buH,#ynHerH";let x=0,y=0,tut=false;
  const kayar=(e,u)=>{for(let n=e;n;n=n.parentElement){if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))return true;if(n===u)break}return false};
  document.addEventListener("touchstart",e=>{const t=e.touches[0],u=e.target.closest&&e.target.closest(UST);tut=!!u&&!kayar(e.target,u);x=t.clientX;y=t.clientY},{passive:true,capture:true});
  document.addEventListener("touchmove",e=>{if(!tut||e.touches.length>1||!e.cancelable)return;const t=e.touches[0];if(Math.abs(t.clientY-y)>=Math.abs(t.clientX-x))e.preventDefault()},{passive:false,capture:true})}
// ---- uygulamaya uygun seçim menüsü: telefonun kendi açılır listesi yerine ----
(()=>{let pop=null,src=null,tx=0,ty=0,tsel=null,lastTouch=0;
  const close=()=>{if(!pop)return;const k=pop,m=k.querySelector(".csel");pop=null;if(k.classList.contains("csel-yn")){k.classList.add("kap");altCik(m,k.querySelector(".csel-x"),()=>k.remove())}else k.remove();const s=src;src=null;if(Date.now()-lastTouch<1500)return;/* dokunmatik: odağı seçime geri verme, iOS kendi listesini açıyor */try{s&&s.focus({preventScroll:true})}catch(_){}};
  document.addEventListener("focusin",e=>{if(e.target&&e.target.tagName==="SELECT"&&("ontouchstart"in window)&&!pop)try{e.target.blur()}catch(_){}},true);
  const open=sel=>{if(sel.disabled)return;close();src=sel;
    const box=(sel.closest(".yrsel,.cv-s,.mzsel,.pe-r,label.f")||sel).getBoundingClientRect();
    const opts=[...sel.querySelectorAll("option,optgroup")];
    const html=opts.map(o=>o.tagName==="OPTGROUP"?`<span class="cselg">${esc(o.label)}</span>`:`<button type="button" role="option" aria-selected="${o.selected}" class="${o.selected?"on":""}" data-v="${esc(o.value)}"${o.disabled?" disabled":""}><span>${esc(o.textContent)}</span>${o.selected?'<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>':""}</button>`).join("");
    {// yeni arayüz: koyu, ızgaralı kısa alt sayfa (ynSecim ile aynı görünüm); 8'den fazla seçenekte arama
      const bas=sel.getAttribute("aria-label")||sel.closest("label")?.querySelector("span,small")?.textContent?.trim()||sel.closest("label")?.firstChild?.textContent?.trim()||"Seç";const nO=opts.filter(o=>o.tagName==="OPTION").length;
      const g=opts.map(o=>o.tagName==="OPTGROUP"?`<div class="yn-secgb">${esc(o.label.toLocaleUpperCase("tr"))}</div>`:`<button type="button" role="option" aria-selected="${o.selected}" class="yn-seclr${o.selected?" on":""}" data-v="${esc(o.value)}"${o.disabled?" disabled":""}><span class="yn-seclt"><b>${esc(o.textContent)}</b></span><span class="yn-seclk" aria-hidden="true">${o.selected?ynI("check",20):""}</span></button>`).join("");
      pop=document.createElement("div");pop.className="csel-w csel-yn";
      pop.innerHTML=`<button type="button" class="csel-x" aria-label="Kapat" tabindex="-1"></button><div class="csel yn-panel yn-secp yn-secl" role="listbox" aria-label="${esc(bas)}"><span class="yn-tut" aria-hidden="true"></span><div class="yn-sech"><span>${esc(bas.toLocaleUpperCase("tr"))}</span><button type="button" class="yn-sechk">Kapat</button></div>${nO>8?`<label class="yn-secara">${ynI("magnifying-glass",18)}<input type="search" placeholder="Ara" aria-label="${esc(bas)} ara" autocomplete="off"></label>`:""}<div class="yn-secll">${g}</div></div>`;
      document.body.appendChild(pop);const m=pop.querySelector(".csel");
      const ar=m.querySelector(".yn-secara input");if(ar)ar.addEventListener("input",()=>ynSecSuz(m,trq(ar.value.trim())));
      const on=m.querySelector("button.on");if(on&&on.offsetTop+on.offsetHeight>m.clientHeight)m.scrollTop=on.offsetTop-m.clientHeight/2;
      pop.addEventListener("click",e=>{if(e.target.closest(".yn-sechk")){close();return}if(e.target.closest(".yn-secara,.yn-sech,.yn-tut,.yn-secgb"))return;const b=e.target.closest(".csel button");if(!b){close();return}if(b.disabled)return;const s=src;
        if(s.value!==b.dataset.v){s.value=b.dataset.v;close();s.dispatchEvent(new Event("input",{bubbles:true}));s.dispatchEvent(new Event("change",{bubbles:true}))}else close()});
      pop.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();close()}});altGir(m,pop.querySelector(".csel-x"));return}
    pop=document.createElement("div");pop.className="csel-w";
    pop.innerHTML=`<button type="button" class="csel-x" aria-label="Kapat" tabindex="-1"></button><div class="csel" role="listbox" aria-label="${esc(sel.getAttribute("aria-label")||sel.closest("label")?.firstChild?.textContent?.trim()||"Seç")}">${html}</div>`;
    document.body.appendChild(pop);const m=pop.querySelector(".csel");
    const vw=innerWidth,vh=innerHeight;m.style.width="max-content";const nat=Math.ceil(m.getBoundingClientRect().width)+4;// menü içeriği kadar genişler
    const w=Math.min(vw-24,Math.max(box.width,Math.min(nat,320),150));m.style.width=w+"px";
    m.style.left=Math.max(12,Math.min(box.left+w>vw-12?box.right-w:box.left,vw-12-w))+"px";
    const below=vh-box.bottom-16,above=box.top-16,mh=Math.min(m.scrollHeight,420);
    if(below>=Math.min(mh,260)||below>=above){m.style.top=(box.bottom+6)+"px";m.style.maxHeight=Math.max(160,below-80)+"px"}
    else{m.style.bottom=(vh-box.top+6)+"px";m.style.maxHeight=Math.max(160,above)+"px"}
    const on=m.querySelector("button.on");if(on)on.scrollIntoView({block:"center"});(on||m.querySelector("button"))?.focus({preventScroll:true});
    pop.addEventListener("click",e=>{const b=e.target.closest(".csel button");if(!b){close();return}if(b.disabled)return;const s=src;
      if(s.value!==b.dataset.v){s.value=b.dataset.v;close();s.dispatchEvent(new Event("input",{bubbles:true}));s.dispatchEvent(new Event("change",{bubbles:true}))}else close()});
    pop.addEventListener("keydown",e=>{const bs=[...m.querySelectorAll("button:not([disabled])")];const i=bs.indexOf(document.activeElement);
      if(e.key==="Escape"){e.preventDefault();close()}else if(e.key==="ArrowDown"){e.preventDefault();bs[Math.min(bs.length-1,i+1)]?.focus()}else if(e.key==="ArrowUp"){e.preventDefault();bs[Math.max(0,i-1)]?.focus()}})};
  const selOf=t=>t.closest?.("select")||(t.closest?.("label")?.querySelector("select"))||null;
  document.addEventListener("touchstart",e=>{lastTouch=Date.now();const s=selOf(e.target);tsel=s;if(s){tx=e.touches[0].clientX;ty=e.touches[0].clientY}},{capture:true,passive:true});
  document.addEventListener("touchend",e=>{lastTouch=Date.now();const s=tsel;tsel=null;if(!s||selOf(e.target)!==s)return;const t=e.changedTouches[0];if(Math.abs(t.clientX-tx)>10||Math.abs(t.clientY-ty)>10)return;e.preventDefault();open(s)},{capture:true,passive:false});
  document.addEventListener("mousedown",e=>{if(Date.now()-lastTouch<800)return;const s=selOf(e.target);if(!s||e.button)return;e.preventDefault();open(s)},true);
  document.addEventListener("click",e=>{const s=selOf(e.target);if(s&&e.target.tagName!=="SELECT")e.preventDefault()},true);
  document.addEventListener("keydown",e=>{const s=e.target;if(s.tagName==="SELECT"&&[" ","Enter","ArrowDown","ArrowUp"].includes(e.key)&&!e.altKey){e.preventDefault();open(s)}},true);
  addEventListener("resize",()=>{if(pop&&pop.classList.contains("csel-yn"))return;close()});document.addEventListener("scroll",e=>{if(pop&&!pop.classList.contains("csel-yn")&&!pop.contains(e.target))close()},true);})();

/* ================= YENİ ARAYÜZ ================= */
/* Yelek · yeni arayüz (Kurgu A · Hafta şeridi)
   Tek görünüm. Eski görünüm yalnız otomatik testlerde açılır.
   Görünüşü yeni.css'te. */
// eski görünüm kullanıcılara kapalı; yalnız otomatik testler (y_test) eski sayfaları açabilir
(function(){try{if(localStorage.getItem("y_test")!=="1")localStorage.removeItem("y_yeni")}catch(_){}})();
try{document.documentElement.classList.toggle("ynon",true)}catch(_){}
// 19 Aralık · Y1: yeni arayüzde yenileme göstergesi Yelek logosu (çektikçe mor dolar, yüklenirken parlar)
try{{const pm=document.querySelector("#ptr .ptm");const sh='<path d="M256 70l150 48v122c0 100-66 166-150 206C172 406 106 340 106 240V118z"/>';if(pm)pm.innerHTML=`<svg class="ptlogo" viewBox="106 70 300 376" aria-hidden="true"><g class="ptl0">${sh}</g><g class="ptl1">${sh}</g><path class="ptly" d="M186 176l70 92 70-92M256 268v96"/></svg>`}}catch(_){}
// soyunma odası avatarları: çizimdeki açık renkler
try{if((typeof ZAV_SEV==="object")){const Z={ikon:["#B5F5D6","#0F1220"],alt:["#FFE3A8","#0F1220"],yes:["#B9E6FF","#0F1220"],gum:["#D8D5FF","#0F1220"],bro:["#FFC9B5","#0F1220"]};for(const k in ZAV_SEV)ZAV_SEV[k]=Z[k]||Z.bro}}catch(_){}

const ynE=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// ikonlar: Phosphor (vendor/phosphor, ikonlar.js) · elle çizilmiş ikon yok
function ynI(ad,boy,cls){const I=(window.YN_IKON||{})[ad]||"";const b=boy||20;
  if(ad==="user-dolu")return `<svg class="${cls||"yn-sil"}" aria-hidden="true" viewBox="28 20 200 204" preserveAspectRatio="xMidYMax meet" fill="currentColor">${I}</svg>`;
  return `<svg${cls?` class="${cls}"`:""} aria-hidden="true" width="${b}" height="${b}" viewBox="0 0 256 256" fill="currentColor">${I}</svg>`}
var YN_IC={get pay(){return ynI("export",20)},get zil(){return ynI("bell",20)},get her(){return ynI("squares-four",24)},get x(){return ynI("x",22)},
  get suz(){return ynI("funnel-simple",20)},get ok(){return ynI("caret-right",18)},get asagi(){return ynI("caret-down",18)},get tamam(){return ynI("check",18)},get arti(){return ynI("plus",20)}};

// hangi sekmeler yeni arayüzle çizilir; ok() yanlışsa eski ekran gösterilir
var YN_V={
  mac:{ok:()=>true,v:()=>ynAna()},
  hersey:{ok:()=>true,v:()=>{S.tab="mac";S.f.herAc=1;return YN_V.mac.v()}},
  lig:{ok:()=>true,v:()=>ynSiralama()},
  gecmis:{ok:()=>true,v:()=>S.view?(ynMacVar()&&ynMacSayfa())||(S.view=null,ynFikstur()):ynFikstur()},
  sezon:{ok:()=>true,v:()=>{S.f.sezV="";return ynIstatistik()}},
  kupa:{ok:()=>true,v:()=>ynKupa()},
  kartlar:{ok:()=>true,v:()=>ynKartlar()},
  iddia:{ok:()=>true,v:()=>ynTahmin()},
  oyun:{ok:()=>true,v:()=>{if(S.pg&&S.pg.type==='duello')return ynDuello();S.tab="mac";return ynAna()}},
  oyna:{ok:()=>true,v:()=>{S.tab="mac";return YN_V.mac.v()}},
  yonet:{ok:()=>true,v:()=>{if(S.admin&&S.teams){const m=S.matches.find(x=>x.id===S.teams.mid);if(m)return inM(m,()=>ywEdit(m))}if(!S.admin){S.tab="mac";return ynAna()}if(S.teams)S.teams=null;const h=ywAlt();if(h)return h;S.f.ysub="";S.f.ymid="";return ywKok()}},
  ben:{ok:()=>true,v:()=>{if(S.f.setp){const h=ykAlt();if(h)return h;S.f.setp=""}return ykBen()||ynBen()}},
  bildirim:{ok:()=>true,v:()=>ynBildirim()},
  bdurum:{ok:()=>true,v:()=>ynDurum()},
  kurallar:{ok:()=>true,v:()=>ykKurallar()},
  takimlar:{ok:()=>true,v:()=>ygTakimlar()},
  ayarlar:{ok:()=>true,v:()=>{S.tab="ben";S.f.setp="ayar";return YN_V.ben.v()}},
  saha:{ok:()=>true,v:()=>{S.tab="sezon";S.f.sezV="";return ynIstatistik()}}};
function ynPick(){if(!YN_V)return null;if(S.loaded&&!gated()&&!YN_V[S.tab])S.tab="mac";if(S.tab!=="sezon")S.f.ynSz="";if(S.tab!=="kartlar")S.f.ynKf="";if(S.tab!=="gecmis"||!S.view)S.f.ynMt="";const x=S.loaded&&!gated()&&YN_V[S.tab];const ok=!!(x&&x.ok());
  document.body.classList.toggle("ynv",ok);{const m=document.querySelector('meta[name="theme-color"]');if(m){if(!m.dataset.y0)m.dataset.y0=m.content;m.content=ok?"#0F1220":m.dataset.y0}}
  return ok?x.v:null}

/* ---- ortak parçalar ---- */
const ynGun=m=>{const d=parseYmd(m.date);return GUNK[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)};
function ynKalan(ts){const ms=ts-Date.now();if(ms<=0)return"başladı";const g=Math.floor(ms/864e5);if(g>=1)return g+" gün kaldı";const s=Math.floor(ms/36e5);if(s>=1)return s+" saat kaldı";return Math.max(1,Math.floor(ms/6e4))+" dk kaldı"}
function ynSezon(){const y=curYr();return fin().filter(m=>(+m.season||1)===y)}
function ynSira(){const F=ynSezon();if(!F.length)return null;const L=ligTable(F,false);const me=myPid();const i=me?L.findIndex(r=>r.id===me):-1;return{L,i,r:i>=0?L[i]:null}}

function ynDock(her){if(!her&&S.tab!=="mac")return"";// çizimde alt bar yalnız Ana ve Her şey ekranında
  const me=myPid();let oda="";
  if(me&&!S.fol){const mm=openMatch()||lastFinM();const d=mm&&ODA.d[mm.id];if(mm){const hal=mm.id+mm.state,yeni=!!ODA.hal&&ODA.hal!==hal&&mm.state==="takim";ODA.hal=hal;odaLoad(mm.id,yeni)}const ok=!!(d&&(d.open||d.after));const un=ok?odaUnread(mm.id):0;
    // 20 Aralık D + renkli gruplar: açık Oda yeşil daire içinde, kapalıyken gri simge + kilit rozeti
    oda=ok?`<button class="yn-pil yn-dk yn-dk-oda" data-act="odaOpen" data-id="${ynE(mm.id)}" aria-label="Oda"><span class="yn-dki">${ynI("chats-circle",22)}</span>${un?`<span class="yn-say">${un>9?"9+":un}</span>`:""}</button>`
          :`<button class="yn-pil yn-dk yn-dk-oda yn-pasif" aria-disabled="true" title="Kadro açıklanınca açılır" aria-label="Oda, kadro açıklanınca açılır"><span class="yn-dki">${ynI("chats-circle",22)}</span><span class="yn-dk-kilit">${ynI("lock-simple",12)}</span></button>`}
  else oda=`<span class="yn-pil-bos"></span>`;
  const mid=S.f.herAc?`<button class="yn-mid yn-mid-on" data-act="herKapa" aria-label="Menüyü kapat">${YN_IC.x}</button>`
               :`<button class="yn-mid" data-act="herAc" aria-label="Menü">${YN_IC.her}</button>`;
  let sv="bro";if(me){try{sv=fcSev(ovrOf(me))}catch(_){}}// Ben: seviye renkli halka
  const kart=`<button class="yn-pil yn-dk yn-ben sv-${sv}" data-act="tab" data-tab="ben" aria-label="Ben">${ynFoto(me||"","yn-dkf")}</button>`;
  return `<nav class="yn-dock" aria-label="Ana menü">${oda}${mid}${kart}</nav>`}

/* ---- Ana: hafta şeridi ---- */
// H3 ilerleme çubuğu (19 Aralık): "Hafta 3 / 13", senin sezon özetin ve dokunulabilir 13 parça
function ynHafta(){const L=sLen();const F=ynSezon();const om=openMatch();const cur=Math.min(L,F.length+(om||!F.length?1:0))||1;const me=myPid();
  const R={g:0,b:0,m:0};F.forEach(m=>{if(m.score_a==null)return;const sd=me&&sideOf(m,me);if(!sd)return;const d=sd==="A"?(+m.score_a||0)-(+m.score_b||0):(+m.score_b||0)-(+m.score_a||0);R[d>0?"g":d<0?"m":"b"]++});
  const oz=[["g","G","#3DD68C"],["b","B","#A9AEC6"],["m","M","#FF6B6B"]].filter(([k])=>R[k]).map(([k,l,c])=>`<span><i style="background:${c}"></i>${R[k]}${l}</span>`).join("");
  const b=[];for(let i=1;i<=L;i++){const m=i<=F.length?F[i-1]:(i===F.length+1&&om?om:null);const on=i===cur;
    b.push(`<span class="yn-wk3${on?" on":i<cur?" gecti":""}"><i></i></span>`)}
  return{cur,h:`<button class="yn-h3" data-act="tab" data-tab="gecmis" aria-label="Hafta ${cur} / ${L} · fikstürü aç"><div class="yn-h3t"><b>Hafta ${cur}</b><span>/ ${L}</span>${oz?`<span class="yn-h3o">${oz}</span>`:""}</div><div class="yn-h3b" style="--n:${L}" aria-hidden="true">${b.join("")}</div></button>`}}
// Ana · A3 bölümlü liste (19 Aralık): üstte maç kartı, altında BU HAFTA ve SEZON satırları; her satırın ikonu konusuna göre
const YN_LOGO=`<svg viewBox="106 70 300 376" width="22" height="27" aria-hidden="true"><path d="M256 70l150 48v122c0 100-66 166-150 206C172 406 106 340 106 240V118z" fill="#8F8BFF"/><path d="M186 176l70 92 70-92M256 268v96" fill="none" stroke="#0F1220" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/><circle cx="256" cy="128" r="16" fill="#0F1220"/></svg>`;
const ynLi=(ic,renk,t,alt,at,sag)=>`<${at?"button":"div"} class="yn-li" style="--c:${renk}"${at?" "+at:""}><span class="yn-lic" style="--c:${renk}" aria-hidden="true">${ynI(ic,20)}</span><span class="yn-lt"><b>${t}</b>${alt?`<small>${alt}</small>`:""}</span>${sag||""}${at?`<span class="yn-lok" aria-hidden="true">${ynI("caret-right",14)}</span>`:""}</${at?"button":"div"}>`;
// 21 Aralık (Mihraç, A · Çipler): maç kartında ve biten maç sayfasında "n. Hafta" + kupa maçıysa "Kupa n. Tur"
function ynHc(m){if(!m||isExt(m))return"";const x=cupOfM(m);const r=x&&x.n&&x.n.r;return `<span class="yn-hc" data-bh="0"><span>${pvHafta(m)}. Hafta</span>${r?`<span class="r${r}">${ynI("trophy",13)}Kupa ${esc(bhCase(CUP_RN[r]))}</span>`:""}</span>`}
/* Sistemin kadrosu (22 Aralık, Mihraç): kadroyu yöneticinin seçtiği gün ve saatte (m.kadro_zaman; seçmediyse maçtan önceki son çarşamba 12:30) sistem açıklar (sunucuda private.kadro_kur).
   Hesap o an sunucuda yapılır (yelek-kadro; aşağıdaki kdPaket'in kendisi, tools/kadro-hesap.js ayırır). Buradan yazılan gizli plan yalnız yedektir: sunucu hesaplayamazsa kullanılır.
   Kimse önceden bilemesin diye (Mihraç) kadro, en dengeliye çok yakın bölünmeler arasından rastgele seçilir. Bu hesap değişirse fonksiyon da yeniden yayınlanmalı.
   Yönetici önce kendisi kurarsa ya da "Sistem Kursun" kapalıysa sistem dokunmaz. */
const KD_SAAT="12:30";
function kdTs(m){const z=m.kadro_zaman&&Date.parse(m.kadro_zaman);if(z)return z;const d=parseYmd(m.date);d.setDate(d.getDate()-((d.getDay()-3+7)%7||7));const y=d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());return Date.parse(y+"T"+KD_SAAT+":00+03:00")}
// saatin bulunma eki okunuşuna göre: 12:30'da, 20:00'de, 12:40'ta
function kdSaatEk(t){const[h,d]=t.split(":").map(Number);const n=d||h;return t+"'"+(n===0?"da":n%10===0?["","da","de","da","ta","de"][n/10]:["","de","de","te","te","te","da","de","de","da"][n%10])}
const kdYer=ts=>{const d=new Date(ts+108e5);return{y:d.toISOString().slice(0,10),g:d.getUTCDay(),t:d.toISOString().slice(11,16)}};
// "Çarşamba 12:30'da"; bir haftadan uzaktaysa tarihiyle
function kdNe(m,k){const ts=kdTs(m),z=kdYer(ts);const g=GUNLER[z.g];return(ts-Date.now()>6048e5?fmtShort(z.y)+" ":"")+(k?g.toLocaleLowerCase("tr"):g)+" "+kdSaatEk(z.t)}
// açıklama zamanı formu: Maç Ayarları'nda ve Kim Oynuyor ekranında aynı
function ywKdz(m){const k="kz_"+m.id,w=S.f[k]||{},z=kdYer(kdTs(m)),M=esc(m.id);const d=w.d||z.y,t=w.t||z.t;
  return `<div class="yw-form"><div class="yk-iki2"><label class="yk-lab"><span>Gün</span><input type="date" data-bind="${k}.d" value="${esc(d)}" min="${kdYer(Date.now()).y}" max="${esc(m.date)}"></label><label class="yk-lab"><span>Saat</span>${timeSel("kz_"+M,k+".t",t)}</label></div><button class="yk-b ana k48" data-act="kdZaman" data-id="${M}">Açıklama Zamanını Kaydet</button></div>`}
// sistemin kuracağı maç mı: sunucuda sütun yoksa (eski düzen), kapalıysa ya da kadro bir kez açıklandıysa hayır
const kdAcik=m=>!!m&&m.state==="kayit"&&!isExt(m)&&m.kadro_oto===true&&!(m.team_a||[]).length;
const kdKal=ms=>{if(ms<=0)return"Bekleniyor";const g=Math.floor(ms/864e5),s=Math.floor(ms%864e5/36e5),d=Math.floor(ms%36e5/6e4);return g?g+" gün"+(s?" "+s+" saat":""):s?s+" saat"+(d?" "+d+" dk":""):Math.max(1,d)+" dk"};
setInterval(()=>document.querySelectorAll("[data-kdt]").forEach(e=>{const t=kdKal(+e.dataset.kdt-Date.now());if(e.textContent!==t)e.textContent=t}),20000);
// kupa olmayan haftada kaptan: bu sezon en az kaptan olmuş, eşitse reytingi en yüksek
function kdKaptan(L){const F=fin().filter(m=>(+m.season||1)===curYr());const n=id=>F.filter(m=>m.cap_a===id||m.cap_b===id).length;return L.slice().sort((a,b)=>n(a)-n(b)||(+ovrOf(b)||0)-(+ovrOf(a)||0))[0]||null}
const kdRast=n=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(_){return Math.floor(Math.random()*n)}};
const kdAday=(ids,ck,mid)=>{const R=dengeKur(ids,ck&&ck.A,ck&&ck.B,mid);return R.filter(r=>r.c<=R[0].c+3)};
function kdPaket(m){const ids=rsvpLists(m).kadro.filter(p=>!p.guest).map(p=>p.id);if(ids.length!==CAP)return null;const ck=cupKap(m.id);if(ck&&(!ids.includes(ck.A)||!ids.includes(ck.B)))return null;
  const L=kdAday(ids,ck,m.id);let o=L[kdRast(L.length||1)];if(o&&!ck&&kdRast(2))o={...o,A:o.B,B:o.A,fa:o.fb,fb:o.fa};if(!o||o.A.length!==TEAM_SIZE||o.B.length!==TEAM_SIZE)return null;const la=autoLineup(o.A,o.fa),lb=autoLineup(o.B,o.fb);if(la.includes(null)||lb.includes(null))return null;
  return{team_a:o.A,team_b:o.B,form_a:o.fa,form_b:o.fb,lineup_a:la,lineup_b:lb,pos_a:canonPS(slotsOf(o.fa)),pos_b:canonPS(slotsOf(o.fb)),cap_a:ck?ck.A:kdKaptan(o.A),cap_b:ck?ck.B:kdKaptan(o.B)}}
const KDP={k:"",ok:"",t:0,is:false};
const kdAnah=m=>m.id+"|"+rsvpLists(m).kadro.map(p=>p.id).sort().join()+"|"+(S.sig?S.sig.length+":"+(S.rev?S.rev.r:0):"");
// işaretler ya da veriler değişince planı yeniden hesaplayıp yazar; aynı durum için bir kez
function kdPlanla(ms){clearTimeout(KDP.t);if(!S.admin||S.fol||!S.loaded||S.offline)return;KDP.t=setTimeout(kdYaz,ms==null?1200:ms)}
async function kdYaz(){const m=openMatch();if(!S.admin||!kdAcik(m))return;if(KDP.is){kdPlanla();return}const k=kdAnah(m);if(k===KDP.k)return;
  const once=kdHazir(m);let d=null;try{d=kdPaket(m)}catch(e){console.error(e)}if(!d){KDP.k=k;KDP.ok="";return}
  KDP.is=true;try{const r=await rpc("admin_kadro_plan",{p_pin:S.pin,p_id:m.id,p_data:d});KDP.k=r&&r.ok?k:"";KDP.ok=r&&r.ok?kdIds(m):"";if(!(r&&r.ok))kdPlanla(20000)}catch(_){KDP.k="";kdPlanla(20000)}finally{KDP.is=false}
  if(once!==kdHazir(m)&&S.tab==="yonet"&&!S.teams&&!S.sheet)render(true)}
const kdIds=m=>m.id+"|"+rsvpLists(m).kadro.map(p=>p.id).sort().join();
const kdHazir=m=>!!KDP.ok&&KDP.ok===kdIds(m);
/* Oyuncu seçimi Kaydet'e kadar yalnız ekranda durur (22 Aralık, Mihraç: "yönetici kaydet demeden oynayacak oyuncular güncellenmesin").
   S.f.kdS={mid,v:{oyuncu:seçili mi},as:{yedekten gelen},al:{gelemeyenden gelen}}: kayıtlı listenin üstündeki farklar. Plan yalnız kayıtlı 14'ten çıkar. */
const kdTas=m=>{const d=S.f.kdS;return d&&m&&d.mid===m.id&&m.state==="kayit"?d:null};
const kdYok=p=>UNAVAIL.includes(stOf(p));
function kdSec(m,p){const d=kdTas(m);if(d&&d.al[p.id])return true;if(kdYok(p))return false;return d&&p.id in d.v?d.v[p.id]:(m.rsvp||{})[p.id]==="g"}
const kdSecL=m=>S.players.filter(p=>!p.guest&&!p.archived&&kdSec(m,p));
const kdListTam=m=>yIsaretli(m)>=CAP;
const kdFark=m=>{const d=kdTas(m);return !!d&&(Object.keys(d.as).some(id=>P(id)&&P(id).yedek)||S.players.some(p=>!p.guest&&!p.archived&&kdSec(m,p)!==((m.rsvp||{})[p.id]==="g"&&!kdYok(p))))};
function kdDeg(m,p,on){let d=kdTas(m);if(!d)d=S.f.kdS={mid:m.id,v:{},as:{},al:{}};d.v[p.id]=on;if(on&&kdYok(p))d.al[p.id]=1;if(!on){delete d.al[p.id];delete d.as[p.id]}S.f.kdSor=0}
const kdDolu=m=>{if(kdSecL(m).length<CAP)return false;toast(CAP+" oyuncu tamam, önce birini çıkar");return true};
async function kdKaydet(m){const d=kdTas(m);if(!d||S.f.kdIs)return false;const ids=kdSecL(m).map(p=>p.id);S.f.kdIs=1;render(true);let ok=false;const ky=KAY;KAY=null;// birkaç istek gider: tik yalnız sonuncuda
  try{ok=true;for(const id of Object.keys(d.al))if(ok&&P(id)&&kdYok(P(id)))ok=!!await act("set_status",{p_player:id,p_type:"hazir",p_until:null,p_note:""});
    for(const id of Object.keys(d.as))if(ok&&P(id)&&P(id).yedek)ok=!!await act("admin_set_yedek",{p_id:id,p_yedek:false});
    KAY=ky;if(ok)ok=!!await A("admin_set_roster",{p_match:m.id,p_ids:ids})}finally{S.f.kdIs=0}
  if(ok){S.f.kdS=null;S.f.kdSor=0;const y=openMatch()||m,n=ids.length;toast(n!==CAP?`Kaydedildi, ${Math.abs(CAP-n)} oyuncu ${n<CAP?"eksik":"fazla"}`:kdAcik(y)?(Date.now()<kdTs(y)?`Kaydedildi, kadroyu ${kdNe(y,1)} sistem belirleyecek`:"Kaydedildi, sistem kadroyu 15 dakika sonra açıklayacak"):"Kaydedildi");kdPlanla()}
  render(true);return ok}
function ynKadroBek(m){const me=myPid(),ts=kdTs(m),rs=m.rsvp||{};const n=S.players.filter(p=>rs[p.id]==="g"&&!UNAVAIL.includes(stOf(p))).length;const p=me&&P(me);const var_=p&&rs[me]==="g"&&!UNAVAIL.includes(stOf(p));const gec=Date.now()>=ts;
  return `<div class="yn-kdb"><div class="yn-kdb-u"><span class="yn-kdb-i">${ynI("users-three",20)}</span><span class="yn-kdb-m"><b>Kadroyu Sistem Belirleyecek</b><small>${gec?(n>=CAP?"Birazdan açıklanacak":CAP+" oyuncu tamamlanınca açıklanacak"):kdNe(m)+" açıklanacak"}</small></span></div>${gec&&!p?"":`<div class="yn-kdb-a">${gec?"":`<span><small>Kalan</small><b class="num" data-kdt="${ts}">${kdKal(ts-Date.now())}</b></span>`}${var_?`<em class="var">Oynuyorsun</em>`:p&&n>=CAP?"<em>Bu Hafta Yoksun</em>":""}</div>`}</div>`}
function ynTakimin(m){const me=myPid(),sd=sideOf(m,me);if(!sd)return"";const ck=cupKap(m.id);const cap=(sd==="A"?m.cap_a:m.cap_b)||ck&&ck[sd];
  return `<button class="yn-tkm yn-tkm-${sd}" data-act="viewm" data-id="${esc(m.id)}"><span class="yn-tkm-u"><small>TAKIMIN</small><b>${esc(nmOf(m,sd))}</b></span><span class="yn-tkm-l">${zKadroSirali(m,sd).map(x=>`<span class="${x.id===me?"ben":""}">${ynFoto(x.id,"")}<b>${esc(firstName(nameOf(x.id)))}</b><small>${esc(x.e)}</small>${x.id===cap?"<i>K</i>":""}</span>`).join("")}</span></button>`}
function ynMacKutu3(m,sag2){const d=parseYmd(m.date);const ck=cupKap(m.id);const kp=k=>{const c=k==="A"?m.cap_a:m.cap_b;return c&&P(c)?c:ck&&ck[k]&&P(ck[k])?ck[k]:""};
  const kur=m.state==="kayit";const bt=m.state==="bitti";const inf=S.mInfo[m.id];const g=k=>{if(kur||bt)return"";const L=plOf(m,k);if(!L.length)return"";const v=inf&&inf.str?inf.str[k]:sumAvg(L);return v?"Güç "+fN(v):""};
  const ust=(bt?"MAÇ BİTTİ · ":"SIRADAKİ MAÇ · ")+GUNK[d.getDay()].toLocaleUpperCase("tr")+" "+(bt?d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3).toLocaleUpperCase("tr"):String(m.time||"21:00").slice(0,5));
  // iki takım adı aynı düzende: biri iki kelimeyse ikisi de son boşluktan iki satıra bölünür
  const NA=nmOf(m,"A"),NB=nmOf(m,"B");const iki=/\s/.test(String(NA).trim())||/\s/.test(String(NB).trim());const ad=n=>{n=String(n).trim();const i=n.lastIndexOf(" ");return iki&&i>0?ynE(n.slice(0,i))+"<br>"+ynE(n.slice(i+1)):ynE(n)};
  const t=k=>`<div class="yn-m3s${k==="B"?" yn-m3sb":""}">${k==="A"?ynFoto(kp(k),"yn-m3f yn-mk-a"):""}<b>${ad(k==="A"?NA:NB)}</b>${k==="B"?ynFoto(kp(k),"yn-m3f yn-mk-b"):""}</div>`;
  const dg=kur?`<span class="yn-m3k">Kadro Kuruluyor</span>`:`<button class="yn-m3d" data-act="viewm" data-id="${ynE(m.id)}">${bt?"Maçı aç":"Kadroları Gör"}</button>`;
  const hc=ynHc(m);const ut=hc?`<div class="yn-m3t">${hc}<span class="yn-m3g">${bt?ynE(ynGun(m)):ynE(GUNK[d.getDay()]+" "+String(m.time||"21:00").slice(0,5))+" · <b>"+ynKalan(matchTs(m)).replace(" kaldı","")+"</b>"}</span></div>`:`<div class="yn-m3t"><small>${ynE(ust)}</small><span>${bt?ynE(sag2||""):ynKalan(matchTs(m)).replace(" kaldı","")}</span></div>`;
  return `<section class="yn-m3">${ut}<div class="yn-m3r">${t("A")}<b class="yn-m3o${bt?" num":""}">${bt?(+m.score_a||0)+" – "+(+m.score_b||0):"VS"}</b>${t("B")}</div>${kdAcik(m)?ynKadroBek(m):`<div class="yn-m3b"><span class="num">${g("A")}</span>${dg}<span class="num">${g("B")}</span></div>`}</section>`}
// 21 Ara (Mihraç, C seçildi): paylaşım vakti şeridi. Yalnız paylaşım ekibinde (Mihraç, Yafes, Emin) görünür; plandaki saati gelmiş ve hazır paylaşım
// Paylaşıldı işaretlenene kadar Sıra sende'nin üstünde durur, işaretlenince kendiliğinden kaybolur. Önizlemeler bir kez çizilip saklanır (her çizimde yeniden çizilmez)
const PVSR={};
function ynPvSerit(){const me=myPid();if(!me||S.fol||!pvEkip().includes(String(me)))return"";let L;try{L=pvPlan()}catch(_){return""}const now=Date.now();
  const D=L.filter(x=>!x.ok&&!x.gec&&x.ts<=now&&pvGunNo(x.ts)===0&&(x.hazir||x.an)).sort((a,b)=>b.ts-a.ts);if(!D.length)return"";const x=D[0],dv=window.__pvdv||0,ciz=[];
  const kk=D.slice(0,3).map((o,i)=>{const key=o.a+"|"+dv;if(PVSR[key])return `<img class="yn-pvs-o" src="${PVSR[key]}" alt="" style="--i:${i}">`;const cid="pvSr_"+i;ciz.push({cid,key,k:o.k,f:o.f});return `<canvas id="${cid}" class="yn-pvs-o" width="108" height="192" style="--i:${i}" aria-hidden="true"></canvas>`}).join("");
  if(ciz.length)setTimeout(()=>ynPvSeritCiz(ciz),0);
  return `<button class="yn-pvs" data-act="pvSerit" data-k="${esc(x.k)}" data-mid="${esc(x.f.mid||"")}" data-pid="${esc(x.f.pid||"")}"><span class="yn-pvs-ok" style="--n:${Math.min(3,D.length)}">${kk}</span><span class="yn-pvs-t"><small>PAYLAŞIM VAKTİ</small><b>${esc(pvAd(x.k))}${D.length>1?" + "+(D.length-1):" · "+pvSaat(x.ts)}</b></span><span class="yn-pvs-d">Paylaş</span></button>`}
async function ynPvSeritCiz(L){for(const o of L){let d=null;try{d=pvVeri(o.k,o.f)}catch(_){}if(!d)continue;try{await Promise.race([pvYukle(d),new Promise(r=>setTimeout(r,4000))])}catch(_){}
  try{const cv=document.createElement("canvas");cv.width=108;cv.height=192;pvCiz(cv.getContext("2d"),d,6,{olcek:cv.width/PV_W,kayit:1});PVSR[o.key]=cv.toDataURL("image/jpeg",.8);
    const el=document.getElementById(o.cid);if(el){const im=document.createElement("img");im.className="yn-pvs-o";im.src=PVSR[o.key];im.alt="";im.setAttribute("style",el.getAttribute("style")||"");el.replaceWith(im)}}catch(e){console.warn("şerit önizleme",o.k,e)}}}
// Sıra sende kartları: oylama sarı, düello turuncu, yönetici yeşil; her iş ayrı kart, tamamı dokunulur
function ynSiraBlok(){const O=zSiraIsler();if(!O.length)return"";
  const E={oy:["OYLAMA","yn-ss-sari","star","Oy Ver"],du:["DÜELLO","yn-ss-tur","sword","Cevapla"],yo:["YÖNETİCİ","yn-ss-yes","sliders-horizontal","Yönet"]};
  const k=x=>{const [et,cls,ic,dg]=E[x.k]||["İŞ","yn-ss-tur","bell","Aç"];let t=x.t,alt=`<em>${x.alt||""}</em>`,sim=`<span class="yn-ss-i">${ynI(ic,24)}</span>`;
    if(x.k==="oy"){const m=zOyM();const vs=m&&S.vst[m.id];const n=vs&&vs.n||0;const N=m?plAll(m).filter(id=>P(id)&&!P(id).guest).length:0;
      alt=N?`<em class="yn-ss-p"><i><i style="width:${Math.min(100,Math.round(n/N*100))}%"></i></i><span class="num">${n} / ${N} oy</span></em>`:""}
    else if(x.k==="du"&&x.p){t=esc(shortName(nameOf(x.p)));sim=ynFoto(x.p,"yn-ss-f")}
    else if(x.k==="yo")alt=`<em>Maçı Yönet</em>`;
    if(x.k==="rz"&&x.d)return `<button class="yn-ss-k" style="--c:${RZR[x.d.r]}" data-act="${x.act}"${x.at}>${rzMad(x.d,true,1,1,"yr-m-s")}<span class="yn-ss-t"><small>YENİ ROZET</small><b>${t}</b><em>${x.alt||""}</em></span><span class="yn-ss-d">Gör</span></button>`;
    return `<button class="yn-ss-k ${cls}" data-act="${x.act}"${x.at}>${sim}<span class="yn-ss-t"><small>${et}</small><b>${t}</b>${alt}</span><span class="yn-ss-d">${dg}</span></button>`};
  return `<section class="yn-ss" aria-label="Sıra sende"><h3 class="yn-ss-et">SIRA SENDE<span class="num">${O.length}</span></h3>${O.map(k).join("")}</section>`}
function ynAna(){const me=myPid();const {cur,h:hafta}=ynHafta();const om=openMatch(),lm=lastFinM();
  const BU=[],SZ=[];let kart="";
  const pm=om&&om.state==="bitti"?om:(!om?lm:null);const son=pm&&!pm.archived&&yrOf(pm)===curYr();
  // takip eden ya da kartı olmayan üye
  {const hal=zAnaHal();if(hal==="takip")BU.push(ynLi("user-plus","var(--yn-simdi)","Bu Takımda Oynuyor musun?","Takip Ediyorsun",'data-act="folKatil"','<span class="yn-lpil">Takıma Katıl</span>'));
    else if(hal==="kartsiz")BU.push(ynLi("identification-card","var(--yn-simdi)","Kim Olduğunu Seç","Kartın Yok",'data-act="kartSec"','<span class="yn-lpil">Kartını Seç</span>'))}
  // sıra sende: 20 Aralık A · Işıklı yığın, bütün işler maç kartının üstünde ayrı ışıklı kartlar
  const sira=ynPvSerit()+ynSiraBlok();
  if(son){const vo=vOpen(pm);let sag="";if(vo){const vs=S.vst[pm.id];vsLoad(pm.id);const pl=plAll(pm).filter(id=>P(id)&&!P(id).guest);sag=`oylama ${vs&&vs.n||0} / ${pl.length}`}else if(trkWait(pm))sag="notlar bekleniyor";
    kart=ynMacKutu3(pm,sag);
    const inf=S.mInfo[pm.id];const r=me&&inf&&inf.pts&&inf.pts[me];
    if(!vo&&inf&&(inf.motm||r))BU.push(ynLi("star","#7BE0B0",inf.motm&&P(inf.motm)?"Maçın Adamı "+ynE(shortName(nameOf(inf.motm))):"Notlar Çıktı","Oylama Sonucu",`data-act="oySonuc" data-id="${ynE(pm.id)}"`,(q=>q&&isFinite(q.pts)?`<b class="yn-lsg num">${fN(q.pts)}</b>`:"")(inf.motm&&P(inf.motm)?inf.pts[inf.motm]:r)));
    {const R=rzMacta(pm);if(R.length){const d=R[0];BU.push(`<button class="yn-li" style="--c:${RZR[d.r]}" data-act="rzGor" data-v="${d.k}"><span class="yn-lic" style="--c:${RZR[d.r]}" aria-hidden="true">${rzSvg(d.ic,20)}</span><span class="yn-lt"><b>${R.map(x=>esc(x.ad)).join(", ")}</b><small>${R.length>1?"Yeni rozetlerin":"Yeni Rozetin"}</small></span><span class="yn-lok" aria-hidden="true">${ynI("caret-right",14)}</span></button>`)}}
    if(me&&!S.fol&&!tahminYok()){const C=betMine(pm.id).filter(c=>c.z!=="iptal"&&c.z!=="iade");if(C.length){const bit=C.filter(c=>c.z==="kazandi"||c.z==="kaybetti");const w=C.filter(c=>c.z==="kazandi").length;const net=bit.reduce((t,c)=>t+(+c.py||0)-(+c.st||0),0);
      BU.push(ynLi("coins","#FF8A5C",`${w} / ${C.length} tuttu`,"Tahminlerin",'data-act="tab" data-tab="iddia"',bit.length?`<b class="yn-lsg num">${net>0?"+":""}${fJ(net)}</b>`:""))}}}
  else if(lm&&!lm.archived&&yrOf(lm)===curYr()){const sa=+lm.score_a||0,sb=+lm.score_b||0;const r=me&&S.mInfo[lm.id]&&S.mInfo[lm.id].pts[me];
    SZ.push(ynLi("soccer-ball","#5CC8FF",`${ynE(nmOf(lm,"A"))} ${sa} – ${sb} ${ynE(nmOf(lm,"B"))}`,ynE(ynGun(lm))+" · bitti",`data-act="viewm" data-id="${ynE(lm.id)}"`,r&&isFinite(r.pts)?`<b class="yn-lsg num">${fN(r.pts)}</b>`:""))}
  if(om&&om.state!=="bitti"){kart=ynMacKutu3(om)+(om.state==="takim"?ynTakimin(om):"");const y=ynYelekT(om);if(y)BU.push(ynLi("t-shirt","#FFC75C",y,"Tahmin Kralı Ödülü"))}
  if(!om&&!son)BU.push(ynLi("calendar-dots","#5CC8FF","Sıradaki Maç Bekleniyor",""));
  // puan durumu
  const sr=ynSira();if(sr){let alt,sag="";if(sr.r){const ust=sr.L.filter(x=>x.p>sr.r.p).length,es=sr.L.filter(x=>x.p===sr.r.p).length;alt=sr.r.p+" puan"+(es>1?" · "+es+" kişi eşit":"");sag=`<b class="yn-lsg num">${ust+1}.</b>`}else{const t=sr.L[0];alt="lider "+ynE(shortName(nameOf(t.id)))+" · "+t.p+" puan"}
    SZ.unshift(ynLi("list-numbers","#8F8BFF","Puan Durumu",alt,'data-act="tab" data-tab="lig"',sag))}
  const grp=(et,L)=>L.length?`<h3 class="yn-et yn-a3et">${et}</h3><div class="yn-a3g">${L.join("")}</div>`:"";
  const pay=canPM()?`<button class="yn-yuv" data-act="pmOpen" aria-label="Paylaş">${YN_IC.pay}</button>`:"";
  return `<div class="yn yn-a3"><header class="yn-bas yn-bas-l"><span class="yn-logo">${YN_LOGO}<b>YELEK</b></span><span class="yn-sagg">${pay}${ynZil()}</span></header>${hafta}${sira}${kart}${grp(son?"MAÇ SONU":"BU HAFTA",BU)}${grp("SEZON",SZ)}${ynDock(false)}</div>`}


/* ---- yeni arayüz: ortak alt sayfa parçaları ---- */
const YN_SIL={toString(){return ynI("user-dolu")}};
const YN_GERI={toString(){return ynI("caret-left",20)}};
// düello kralı tacı: son biten maçın kralı(ları), sıradaki maç bitene kadar (18 Aralık 2026'dan sonra)
function duTacL(){try{if(typeof DU==="undefined")return[];const m=S.matches.filter(x=>x.state==="bitti"&&!isExt(x)&&!x.archived&&x.date>="2026-12-18").sort((a,b)=>matchTs(b)-matchTs(a))[0];return m?duKs(duKingRec(m.id)):[]}catch(_){return[]}}
function duTac(id){return id&&duTacL().includes(id)?`<span class="yn-tac" role="img" aria-label="Düello kralı">${ynI("crown",14)}</span>`:""}
function ynFoto(id,cls){const x=id?photoOf(id):"";return `<span class="yn-foto ${cls||""}${id&&id===myPid()?" ben":""}">${x?`<img src="${esc(x)}" alt="" loading="lazy">`:YN_SIL}</span>`}
// alt sayfa başlığı: geri, iki satır başlık, sağda düğme
function ynUstBar(ust,t,sag,geri){return `<header class="yn-ub"><button class="yn-yuv" ${geri||'data-act="zGeri"'} aria-label="Geri">${YN_GERI}</button><div><h1>${t}</h1></div>${sag||'<span class="yn-yuv-bos"></span>'}</header>`}
function ynSekme(L,on,aria){return `<nav class="yn-sek" aria-label="${aria}">${L.map(([k,t,at])=>`<button ${at} ${k===on?'aria-current="page" class="on"':""}>${t}</button>`).join("")}</nav>`}
const ynEtiket=(t)=>`<h3 class="yn-et">${t}</h3>`;
// sade filtre: dokununca alttan açılan tek seçimli liste
const ynSecBtn=(ac,t,cls)=>`<button class="yn-secb${cls?" "+cls:""}" data-act="ynSecAc" data-v="${ac}" aria-haspopup="dialog">${t}${ynI("caret-down",14)}</button>`;
// Seçim alt sayfası (gruplu liste): tek sütun satır; L öğesi [değer, ad, kısa bilgi, {g:grup, ic:soldaki html, sag:sağdaki html}]
function ynSecim(ac,t,L,on,k){if(S.f.ynAc!==ac)return"";const q=trq((S.f.ynAra||"").trim());const ara=L.length>8;let g0=null;
  const R=L.map(([v,l,n,x])=>{x=x||{};const sec=String(v)===String(on);const gz=q&&!trq(l+" "+(n||"")).includes(q);let h="";
    if(x.g&&x.g!==g0){g0=x.g;h+=`<div class="yn-secgb">${esc(x.g)}</div>`}
    return h+`<button class="yn-seclr${sec?" on":""}" data-act="ynSec" data-k="${k}" data-v="${esc(String(v))}" aria-pressed="${sec}"${gz?" hidden":""}>${x.ic?`<span class="yn-secli">${x.ic}</span>`:""}<span class="yn-seclt"><b>${l}</b>${n?`<small>${n}</small>`:""}</span>${x.sag?`<span class="yn-secls">${x.sag}</span>`:""}<span class="yn-seclk" aria-hidden="true">${sec?ynI("check",20):""}</span></button>`}).join("");
  return `<div class="yn-perde" data-act="ynSec"></div><section class="yn-panel yn-secp yn-secl" role="dialog" aria-label="${t}"><span class="yn-tut" aria-hidden="true"></span><div class="yn-sech"><span>${esc(t.toLocaleUpperCase("tr"))}</span><button class="yn-sechk" data-act="ynSec">Kapat</button></div>${ara?`<label class="yn-secara">${ynI("magnifying-glass",18)}<input type="search" data-yn-ara="1" value="${esc(S.f.ynAra||"")}" placeholder="Ara" aria-label="${t} ara" autocomplete="off"></label>`:""}<div class="yn-secll">${R}</div></section>`}
// aramada eşleşmeyen satırları ve boş kalan grup başlıklarını gizle
function ynSecSuz(kok,q){kok.querySelectorAll(".yn-seclr,.yn-sect").forEach(b=>{b.hidden=!!q&&!trq(b.textContent).includes(q)});kok.querySelectorAll(".yn-secgb").forEach(h=>{let n=h.nextElementSibling,var_=false;while(n&&!n.classList.contains("yn-secgb")){if(!n.hidden)var_=true;n=n.nextElementSibling}h.hidden=!var_})}
function ynBolme(L,on,k,aria,cls){return `<div class="yn-seg${cls?" "+cls:""}" role="group" aria-label="${aria}">${L.map(([v,l])=>{const sec=String(v)===String(on);return `<button class="${sec?"on":""}" data-act="ynSec" data-k="${k}" data-v="${esc(String(v))}" aria-pressed="${sec}">${l}</button>`}).join("")}</div>`}
document.addEventListener("input",e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.ynAra)return;S.f.ynAra=t.value;const p=t.closest(".yn-secp");if(p)ynSecSuz(p,trq(t.value.trim()))});
const ynHap=(L,on,k)=>`<div class="yn-hap" role="tablist">${L.map(([v,t])=>`<button role="tab" aria-selected="${v===on}" class="${v===on?"on":""}" data-act="yn" data-k="${k}" data-v="${esc(v)}">${t}</button>`).join("")}</div>`;
function ynSatirO(i,id,alt,deger,cls,ek){const p=P(id);return `<button class="yn-os ${cls||""}${id===myPid()?" ben":""}" data-act="open" data-id="${esc(id)}"><span class="yn-os-k num">${i}</span>${ynFoto(id)}<span class="yn-os-n"><b>${esc(shortName(p?p.name:"?"))}${duTac(id)}</b>${alt?(alt.startsWith("<small")?alt:`<small>${alt}</small>`):""}</span>${ek||""}<b class="yn-os-v num">${deger}</b></button>`}

/* ---- Sezon grubu: Sıralama · Fikstür · İstatistik · Kupa ---- */
function ynSezonBas(on){const y=selYr();const F=fin().filter(inYr);const L=y==="all"?0:sLenOf(y);
  const ust=esc((S.settings&&S.settings.group_name)||"Yelek")+(y==="all"?" · Tüm Zamanlar":"");
  const SZ=[...new Set([...seasonsAll(),...(curYr()>1?[curYr()]:[])])].sort((a,b)=>a-b);
  const T=[["lig","Puan Durumu",'data-act="tab" data-tab="lig"'],["gecmis","Fikstür",'data-act="tab" data-tab="gecmis"'],["sezon","İstatistik",'data-act="tab" data-tab="sezon"']];
  const bas=y==="all"?"Tüm Zamanlar":y+". Sezon";const cy=curYr();
  const sec=SZ.length>1?ynSecim("yr","Sezon",[...[...SZ].reverse().map(n=>[String(n),n+". Sezon",n===cy?"bu sezon":""]),["all","Tüm Zamanlar"]],String(y),"yr"):"";
  return ynUstBar(ust,SZ.length>1?ynSecBtn("yr",bas,"yn-secb-bas"):bas,"")+ynSekme(T,on,"Sezon")+sec}
function ynSiralama(){const F=fin().filter(inYr);const Z=bosSez(F);const L=Z?asList().map(p=>({id:p.id,G:0,B:0,M:0,f:[],n:0,p:0,av:0,z:1})):ligTable(F,false,false);// Mihraç (20 Ara): "Sıralama dışı" bölümü yok
  let h=`<div class="yn">${ynSezonBas("lig")}`;
  if(!L.length){h+=`<div class="yn-bos">Henüz Biten Maç Yok</div></div>`;return h}
  const R=L.filter(o=>!o.yd&&!o.dis);
  const fr=f=>`<span class="yn-form" aria-hidden="true">${[0,1,2].map(i=>{const r=f.slice(-3)[i];return `<i class="${r||""}"></i>`}).join("")}</span>`;
  const isk=(i,yd)=>Z||yd||R.length<5?"":i===0?" lid":i>=R.length-3?" dus":"";
  const row=(o,i,yd)=>{const p=P(o.id);if(!p)return"";return `<button class="yn-tr${o.id===myPid()?" ben":""}${yd?" yd":""}${isk(i,yd)}" data-act="open" data-id="${esc(o.id)}" aria-label="${esc(p.name)}: ${yd?"sıralama dışı":(i+1)+". sıra"}, ${o.n} maç, ${o.G} galibiyet, ${o.B} beraberlik, ${o.M} mağlubiyet, averaj ${o.av}, ${o.p} puan"><span class="num">${yd?"":i+1}</span><span class="yn-trn">${ynFoto(o.id,"yn-trf")}<b>${esc(shortName(p.name))}${duTac(o.id)}</b></span><span class="num">${o.n}</span><span class="num">${o.G}</span><span class="num">${o.B}</span><span class="num">${o.M}</span><span class="num">${o.av>0?"+":""}${o.av}</span><b class="num">${o.p}</b>${fr(o.f||[])}</button>`};
  h+=`<section class="yn-tablo"><div class="yn-th"><span>#</span><span>OYUNCU</span><span>O</span><span>G</span><span>B</span><span>M</span><span>AV</span><span>P</span><span>FORM</span></div>${R.map((o,i)=>row(o,i)).join("")}`;
  return h+`</section>${ynDock(false)}</div>`}
function ynFikstur(){const y=selYr();let h=`<div class="yn">${ynSezonBas("gecmis")}`;const me=myPid();
  const F=fin().filter(inYr);const om=openMatch();const omIn=om&&(y==="all"||yrOf(om)===y);const L=y==="all"?F.length:Math.max(sLenOf(y),F.length+(omIn?1:0));
  const gun=d=>GUNK[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3);const saat=m=>String((m&&m.time)||(S.settings&&S.settings.match_time)||"21:00").slice(0,5);
  const it=[];const c=y!=="all"?cupOf(y):null;
  if(c&&c.order&&c.order.length){const kul=new Set();
    c.order.forEach((id,i)=>{const n=cupN(c,id);const m=cupMatch(c,id);if(m)kul.add(m.id);const t=cupWkTarih(c,id);
      const ad=k=>{const p=cupSide(c,n,k);return p?esc(cupTakim(p)):(n&&n[k]&&n[k].w?cupGalibi(c,n[k].w):"belli değil")};
      it.push({w:i+1,r:n&&n.r,m,d:t?parseYmd(t):null,a:ad("a"),b:ad("b"),pen:c.res[id]&&c.res[id].pen,hk:c.res[id]&&c.res[id].hk?id:null})});
    // hükmen biten eşleşme kendi haftasında kalır; o hafta oynanan lig maçı aynı satıra bağlanır (sona düşmez)
    it.forEach(x=>{if(!x.hk||x.m||!x.d)return;const z=[...F,...(omIn?[om]:[])].find(m=>!kul.has(m.id)&&Math.abs(parseYmd(m.date)-x.d)<=3*864e5);if(z){x.m=z;kul.add(z.id)}const w=cupWin(c,x.hk);x.hkT="Kupa hükmen"+(w?" · "+esc(firstName(nameOf(w)))+" tur atladı":"")});
    F.filter(m=>!kul.has(m.id)).forEach(m=>it.push({w:it.length+1,m,d:parseYmd(m.date)}));
    if(omIn&&!kul.has(om.id)&&!F.includes(om))it.push({w:it.length+1,m:om,d:parseYmd(om.date)});
    for(let w=it.length+1;w<=L;w++){const b=it[it.length-1];let d=null;if(b&&b.d){d=new Date(b.d);d.setDate(d.getDate()+7)}it.push({w,d})}}
  else{F.forEach((m,i)=>it.push({w:i+1,m,d:parseYmd(m.date)}));if(omIn)it.push({w:F.length+1,m:om,d:parseYmd(om.date)});
    const base=omIn?om:F[F.length-1];const bw=omIn?F.length+1:F.length;
    for(let w=it.length+1;w<=L;w++){let d=null;if(base){d=parseYmd(base.date);d.setDate(d.getDate()+7*(w-bw))}it.push({w,d})}}
  if(!it.length)return h+`<div class="yn-bos">Henüz Maç Yok</div>${ynDock(false)}</div>`;
  const W={g:"Galibiyet",b:"Beraberlik",m:"Mağlubiyet",o:"Oynamadın"};
  h+=`<div class="yn-f3">`+it.map(x=>{const m=x.m;const tl=`<span class="yn-hc" data-bh="0"><span>${x.w}. Hafta</span></span>`;const g=x.d?gun(x.d):"";/* 21 Aralık (Mihraç): fikstürde yalnız hafta çipi, kupa turu yazmaz */
    const A=m?esc(nmOf(m,"A")):x.a||"belli değil",B=m?esc(nmOf(m,"B")):x.b||"belli değil";
    if(m&&m.state==="bitti"&&m.score_a!=null){const sa=+m.score_a||0,sb=+m.score_b||0;const sd=me&&sideOf(m,me);const k=sd?((sd==="A"?sa-sb:sb-sa)>0?"g":sa===sb?"b":"m"):"o";
      const oy=om&&om.id===m.id;
      return `<button class="yn-f3r ${k}" data-act="viewm" data-id="${esc(m.id)}"><em>${tl}<i aria-hidden="true"></i>${W[k]}${g?" · "+g:""}</em><span class="yn-f3s"><b>${A}</b><strong class="num">${sa} – ${sb}</strong><b>${B}</b></span></button>`}
    const sir=m&&omIn&&om.id===m.id;const ac=sir&&m.state!=="kayit";const orta=sir?ynKalan(matchTs(m)).replace(/ kaldı$/,""):saat(m);
    if(x.hkT&&(!m||m.state!=="bitti"))return `<div class="yn-f3r gel"><em>${tl}${g}</em><span class="yn-f3s"><b>${m?esc(nmOf(m,"A")):x.a}</b><small class="num">${esc(orta)}</small><b>${m?esc(nmOf(m,"B")):x.b}</b></span></div>`;
    if(!m&&!x.a&&!x.b)return `<div class="yn-f3r gel"><em>${tl}${g}</em><span class="yn-f3s yn-f3t"><b>Henüz Belli Değil</b><small class="num">${esc(orta)}</small></span></div>`;
    return `<${ac?"button":"div"} class="yn-f3r ${sir?"sir":"gel"}"${ac?` data-act="viewm" data-id="${esc(m.id)}"`:""}><em>${tl}${sir?"Sıradaki · ":""}${g}</em><span class="yn-f3s"><b>${A}</b><small class="num">${esc(orta)}</small><b>${B}</b></span></${ac?"button":"div"}>`}).join("")+`</div>`;
  return h+ynDock(false)+`</div>`}

/* İstatistik: gol, asist, sezonun oyuncusu, mevki yarışı */
function ynYs(F){const ys={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;for(const[id,r]of Object.entries(inf.pts||{})){if(!r)continue;const y=ys[id]||(ys[id]={g:0,a:0,n:0});y.n++;y.g+=r.g||0;y.a+=r.a||0}}return ys}
function ynKral(F,k){const ys=ynYs(F);return S.players.filter(p=>!p.guest&&ys[p.id]&&ys[p.id][k]>0).sort((a,b)=>ys[b.id][k]-ys[a.id][k]||ys[b.id].n-ys[a.id].n||a.name.localeCompare(b.name,"tr")).map(p=>({id:p.id,v:ys[p.id][k],n:ys[p.id].n,ok:odulOk(p.id)}))}
function ynIstatistik(){const F=fin().filter(inYr);const sz=S.f.ynSz||"";if(sz)return ynIstAlt(F,sz);let h=`<div class="yn">${ynSezonBas("sezon")}`;
  if(!F.length&&!bosSez(F)){return h+`<div class="yn-bos">Henüz Biten Maç Yok</div>${ynDock(false)}</div>`}
  const G=F.length?ynKral(F,"g").filter(o=>o.ok)[0]:null,A=F.length?ynKral(F,"a").filter(o=>o.ok)[0]:null;const M=F.length?yelekAll(F).filter(o=>ypMv(o))[0]:null;
  const tile=(t,o,v,renk,k)=>`<button class="yn-kt yn-kt-${renk}" data-act="yn" data-k="ynSz" data-v="${k}"><small>${t}</small><b class="num">${o?v:"–"}</b>${o?ynFoto(o.id,"yn-kt-f"):""}<span class="yn-kt-n">${o?esc(shortName(nameOf(o.id))):""}</span></button>`;
  h+=`<div class="yn-ktg${F.length?"":" yn-ktg-bos"}">${tile("Gol kralı",G,G&&G.v,"turuncu","gol")}${tile("Asist kralı",A,A&&A.v,"mor","asist")}${tile("Sezonun oyuncusu",M,M&&ypAV(M),"altin","yelek")}</div>`;
  // mevki yarışı: eski düzen (Mihraç 20 Ara: değişmesin; 23:17'de mevki renginde ışık istedi); boş sezonda aynı satırlar "–" ile
  const YR=F.length?yelekRace(F):{};const mvAd=k=>YR.c?GRP_MAC[k]:POS_AW.find(x=>x[0]===k)[3];
  const MV=["KL","DF","OS","FV"].map(k=>({k,o:(YR[k]||[]).find(o=>ypAday(YR,o))||null})).filter(x=>x.o||!F.length);
  if(MV.length)h+=ynEtiket("MEVKİ YARIŞI")+MV.map(({k,o})=>o?`<button class="yn-mv yn-mv-${k.toLowerCase()}" data-act="yn" data-k="ynSz" data-v="mevki" data-k2="prOpen" data-v2="${k}">${ynFoto(o.id)}<span><small>${esc(mvAd(k).toLocaleUpperCase("tr"))}</small><b>${esc(shortName(nameOf(o.id)))}</b></span><b class="num">${fP(ypVal(YR,o))}</b></button>`:`<div class="yn-mv yn-mv-${k.toLowerCase()} yn-mv-bos"><span class="yn-mv-d"></span><span><small>${esc(mvAd(k).toLocaleUpperCase("tr"))}</small></span><b class="num">–</b></div>`).join("");
  {const R=TRK_IST.map(([k,l])=>{const o=F.length?trkSezon(F,k).L.find(x=>x.ok):null;return{k,l,o}});const bos=!R.some(x=>x.o);
    if(!bos||!F.length)h+=ynEtiket("AKILLI SAHA")+R.map(({k,l,o})=>o?`<button class="yn-mv yn-mv-as" data-act="yn" data-k="ynSz" data-v="trk_${k}">${ynFoto(o.id)}<span><small>${esc(l.toLocaleUpperCase("tr"))}</small><b>${esc(shortName(nameOf(o.id)))}</b></span><b class="num">${trkIstV(k,o.v,1)}</b></button>`:`<div class="yn-mv yn-mv-as yn-mv-bos"><span class="yn-mv-d"></span><span><small>${esc(l.toLocaleUpperCase("tr"))}</small></span><b class="num">–</b></div>`).join("")}
  // 20 Ara 23:18 (Mihraç): boş sezonda "n. Sezonu gör" düğmesi kalktı; sezon üstteki seçiciden değişir
  return h+ynDock(false)+`</div>`}
const YN_MVR={KL:"altin",DF:"yesil",OS:"mor",FV:"turuncu"};
/* İstatistik · Akıllı Saha (20 Ara, Mihraç: A · Satırlar; Saha reytingi kalsın): maç başı ortalama; sıralamaya girmek için veri girilen maçların en az yarısı.
   Pas, Pas Puanı'yla sıralanır (isabetli − kaçanın yarısı), altında maç başı isabetli / toplam pas yazar; kaleci olarak oynanan maçlar ve 5 pastan az olanlar sayılmaz. Yalnız gösterim, nota etkisi yok. */
const TRK_IST=[["rt","Saha Reytingi",""],["km","Koşu Mesafesi","km"],["ps","Pas Puanı",""],["tk","Top Kapma",""],["pa","Pas Arası",""]];
function trkSezon(F,k){const TM=F.filter(m=>trkHas(m)&&!isExt(m));const need=Math.max(1,Math.ceil(TM.length/2));const T={};
  TM.forEach(m=>plAll(m).forEach(id=>{const p=P(id);if(!p||p.guest)return;const t=trkOf(m,id),v=trkV(t,k);if(v==null)return;if(k==="ps"&&!trkIsaOk(m,id,t))return;
    const o=T[id]||(T[id]={id,n:0,s:0,w:0,a:0,p:0});o.n++;o.s+=v;o.w++;if(k==="ps"){o.a+=psAc(t);o.p+=+t.pas}}));
  const L=Object.values(T).filter(o=>o.w).map(o=>({id:o.id,n:o.n,v:o.s/o.w,alt:k==="ps"?" · "+Math.round(o.a/o.n)+" / "+Math.round(o.p/o.n)+" pas":"",ok:o.n>=need&&odulOk(o.id)})).sort((a,b)=>b.ok-a.ok||b.v-a.v||nameOf(a.id).localeCompare(nameOf(b.id),"tr"));
  return{L,need,n:TM.length}}
const trkIstV=(k,v,bir)=>fN1(v)+(k==="km"?(bir?` <i class="yn-bir">km</i>`:" km"):"");
function ynIstAlt(F,sz){const geri='data-act="yn" data-k="ynSz" data-v=""';let h,L=[],hero=null,hr="mor";const y=selYr();const ust=(y==="all"?"Tüm Zamanlar":y+". Sezon")+" · İstatistik";
  if(sz==="mevki"){const YR=yelekRace(F);const K=["KL","DF","OS","FV"].filter(k=>(YR[k]||[]).length);const on=K.includes(S.f.prOpen)?S.f.prOpen:(K.find(k=>(YR[k]||[]).some(o=>o.id===myPid()))||K[0]);
    h=`<div class="yn">${ynUstBar(ust,"Mevki yarışı","",geri)}`+(K.length?ynHap(K.map(k=>[k,YR.c?GRP_MAC[k]:POS_AW.find(x=>x[0]===k)[3]]),on,"prOpen"):"");
    const Q=on?YR[on]:[];const ad=Q.filter(o=>ypAday(YR,o)),dis=Q.filter(o=>!ypAday(YR,o));
    hr=YN_MVR[on]||"mor";if(ad[0])hero={o:ad[0],et:(YR.c?GRP_MAC[on]:POS_AW.find(x=>x[0]===on)[3]).toLocaleUpperCase("tr")+" · 1. SIRADA",v:fP(ypVal(YR,ad[0])),alt:(YR.c?"not ortalaması · ":"")+ad[0].n+" maç"};
    L=[...ad.slice(1).map((o,i)=>({id:o.id,r:i+2,v:fP(ypVal(YR,o)),alt:o.n+" maç"})),...dis.map(o=>({id:o.id,r:"",v:fP(ypVal(YR,o)),alt:o.ust?GRP_MAC[o.ust]+" yarışında":regMsg(F,o.n),yd:1}))]}
  else if(sz.startsWith("trk_")&&TRK_IST.some(x=>x[0]===sz.slice(4))){const k=sz.slice(4),l=TRK_IST.find(x=>x[0]===k)[1];hr="yesil";h=`<div class="yn">${ynUstBar(ust,l,"",geri)}`;
    const{L:A,need}=trkSezon(F,k);const ad=A.filter(o=>o.ok),dis=A.filter(o=>!o.ok);const mc=o=>o.n+" maç"+o.alt;
    if(ad[0])hero={o:ad[0],et:l.toLocaleUpperCase("tr")+" · 1. SIRADA",v:trkIstV(k,ad[0].v,1),alt:"maç başı · "+mc(ad[0])};
    L=[...ad.slice(1).map((o,i)=>({id:o.id,r:i+2,v:trkIstV(k,o.v),alt:mc(o)})),...dis.map(o=>({id:o.id,r:"",v:trkIstV(k,o.v),alt:odulOk(o.id)?mc(o)+" · en az "+need+" maç gerekir":"yedek",yd:1}))]}
  else if(sz==="yelek"){hr="altin";h=`<div class="yn">${ynUstBar(ust,"Sezonun oyuncusu","",geri)}`;const A=yelekAll(F).filter(o=>o.c?o.n>0:o.tot>0);const ad=A.filter(o=>ypMv(o)),dis=A.filter(o=>!ypMv(o));
    if(ad[0])hero={o:ad[0],et:"1. SIRADA",v:ypAV(ad[0]),alt:esc(CG_AD[cardGrp(P(ad[0].id))]||"")+" · "+ad[0].n+" maç"};
    L=[...ad.slice(1).map((o,i)=>({id:o.id,r:i+2,v:ypAV(o),alt:esc(CG_AD[cardGrp(P(o.id))]||"")})),...dis.map(o=>({id:o.id,r:"",v:ypAV(o),alt:odulOk(o.id)?regMsg(F,o.n):"yedek",yd:1}))]}
  else{const k=sz==="asist"?"a":"g";hr=k==="g"?"turuncu":"mor";h=`<div class="yn">${ynUstBar(ust,k==="g"?"Gol kralı":"Asist kralı","",geri)}`;const A=ynKral(F,k);const ad=A.filter(o=>o.ok),dis=A.filter(o=>!o.ok);
    if(ad[0])hero={o:ad[0],et:"1. SIRADA",v:ad[0].v,alt:ad[0].n+" maçta"};let rk=1,pv=ad[0]&&ad[0].v;
    L=[...ad.slice(1).map((o,i)=>{if(o.v!==pv){rk=i+2;pv=o.v}return{id:o.id,r:rk,v:o.v,alt:o.n+" maç"}}),...dis.map(o=>({id:o.id,r:"",v:o.v,alt:"yedek",yd:1}))]}
  if(hero)h+=`<button class="yn-hero yn-hk-${hr}" data-act="open" data-id="${esc(hero.o.id)}"><span class="yn-hero-y"><small>${hero.et}</small><b class="num">${hero.v}</b><em>${esc(shortName(nameOf(hero.o.id)))}</em><span>${hero.alt}</span></span>${ynFoto(hero.o.id,"yn-hero-f")}</button>`;
  else h+=`<div class="yn-bos">Henüz Aday Yok</div>`;
  h+=`<div class="yn-ol yn-olr-${hr}">${L.map(x=>ynSatirO(x.r,x.id,x.alt,x.v,x.yd?"yd":"")).join("")}</div>`;
  return h+ynDock(false)+`</div>`}

/* Kupa */
function ynKupa(){let h=`<div class="yn">${ynUstBar(esc((S.settings&&S.settings.group_name)||"Yelek")+" · "+curYr()+". Sezon","Kupa","")}`;const c=CUP();// 20 Aralık: Lig sekmelerinden çıktı, menüden açılan ayrı ekran
  if(!c)return h+`<div class="yn-bos">${curYr()<2?"Yelek Kupası 2. sezonla başlar":"Kura Henüz Çekilmedi"}</div>${S.admin&&curYr()>=2?`<div class="yn-dg yn-orta"><button class="yn-d yn-d-ana" data-act="cupKura">${S.f.cupKuraOk?"Emin misin? Kurayı Çek":"Kurayı Çek"}</button></div>`:""}${ynDock(false)}</div>`;
  // 20 Aralık · A Turlar: Maçlar / Ağaç / Krallar sekmeleri; sıradaki maç kartı (ertele içinde), tur çipleri, iki satırlı maç kartları
  const sek=S.f.kupaSek||"";const sk=(v,t)=>[v,t,`data-act="yn" data-k="kupaSek" data-v="${v}"`];
  h+=`<div class="yn-mtab">${ynSekme([sk("","Maçlar"),sk("agac","Ağaç"),sk("sans","Şampiyonluk")],sek,"Kupa Bölümleri")}</div>`;
  if(sek==="agac")return h+ykAgac(c)+ynDock(false)+`</div>`;
  if(sek==="sans")return h+ykSans(c)+ynDock(false)+`</div>`;
  h+=cupPenKart(c);const me=myPid();
  const cur=Object.keys(c.res).find(id=>{const m=cupMatch(c,id);return m&&m.state!=="bitti"});const nx=cupNext(c);const heroId=cur||(nx&&nx.id);const sp=cupWin(c,"f");
  if(sp){const fm=cupMatch(c,"f");const g=cupSz(c.season);h+=`<button class="yn-hero yn-hero-altin" data-act="open" data-id="${esc(sp)}"><span class="yn-hero-y"><small>KUPA ŞAMPİYONU · ${c.season}. SEZON</small><em>${esc(shortName(nameOf(sp)))}</em><span>${fm?"Final "+esc(fmtShort(fm.date))+(g&&g.sk?" · "+cupSkor(g):"")+(c.res.f&&c.res.f.pen?" · pen.":""):""}</span></span>${ynFoto(sp,"yn-hero-f")}</button>`}
  // 20 Aralık (Mihraç): sıradaki maç kartı ve Tur/Kalan/Final kutuları yok; Ertele listedeki sıradaki maç satırında
  const tr0=heroId?cupN(c,heroId).r:sp?4:1;const tr=String(S.f.kupaTur||tr0);
  h+=`<nav class="yn-sek yk2-tur" aria-label="Turlar">${["1. tur","2. tur","Yarı Final","Final"].map((t,i)=>`<button data-act="yn" data-k="kupaTur" data-v="${i+1}"${+tr===i+1?' aria-current="page" class="on"':""}>${t}</button>`).join("")}</nav>`;
  let g=c.order.filter(id=>cupN(c,id).r===+tr).map(id=>ykMac(c,id,heroId,me,cur)).join("");
  if(tr==="2"&&c.bye){const bw=cupWin(c,c.bye);g+=`<div class="yn-f3r yk4 gel"><div class="yk4-h"><em>Bay · Yarı Finalde</em></div><span class="yn-f3s yn-f3t">${bw?`<b class="yk4-y">${ynFoto(bw,"yk4-f")}<span>${esc(firstName(nameOf(bw)))}</span></b>`:`<b class="yk4-y yk4-bos">${cupGalibi(c,c.bye)}</b>`}</span></div>`}
  h+=`<div class="yn-f3 yk4-l">${g}</div>`;
  return h+ynDock(false)+`</div>`}
const ykHf=id=>`<span class="yw-hf yk2-hf sv-${id?ywSv(id):"bro"}">${ynFoto(id||"","")}</span>`;
// tur listesindeki maç satırı (21 Aralık, Mihraç): Lig fikstürüyle aynı satır; yalnız fotoğraf + ad, hafta çipi ve "Galibiyet" yok;
// bitince kazanan yeşil halkalı ve kalın, kaybeden soluk; belli olmayan taraf "x ya da y" soluk
function ykMac(c,id,heroId,me,cur){const n=cupN(c,id),m=cupMatch(c,id),r=c.res[id]||{};const wk=cupWinK(c,id);const bit=!!(m&&m.state==="bitti"&&m.score_a!=null);
  const on=id===heroId&&!bit&&!r.hk;const t=m?m.date:cupWkTarih(c,id);const d=t?parseYmd(t):null;const gun=d?GUNK[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3):"";
  const not=r.hk?"Hükmen":bit&&r.pen&&+m.score_a===+m.score_b?"Penaltılar":!bit&&c.bye===id?"Galibi Yarı Finale":"";
  const ust=[on?"Sıradaki":"",gun,not].filter(Boolean).join(" · ");
  const yan=k=>{const p=cupSide(c,n,k);if(!p)return `<b class="yk4-y yk4-bos">${cupGalibi(c,(n[k]||{}).w)}</b>`;const f=ynFoto(p,"yk4-f");
    return `<b class="yk4-y${wk===k?" w":wk?" l":""}${k==="b"?" yk4-yb":""}">${k==="a"?f:""}<span>${esc(firstName(nameOf(p)))}</span>${k==="b"?f:""}</b>`};
  const sa=r.sa||"A";const saat=String((m&&m.time)||(S.settings&&S.settings.match_time)||"21:00").slice(0,5);
  const orta=bit?`<strong class="num">${sa==="A"?+m.score_a:+m.score_b} – ${sa==="A"?+m.score_b:+m.score_a}</strong>`:r.hk?`<strong>–</strong>`:`<small class="num">${on&&m?ynKalan(matchTs(m)).replace(/ kaldı$/,""):saat}</small>`;
  const at=m?` role="button" tabindex="0" data-act="viewm" data-id="${esc(m.id)}"`:"";
  let ert="";if(S.admin&&cur&&cur===id&&m&&m.state!=="bitti"){const e=cupErtBtn(c,id,cupEksik(m),1);if(e)ert=`<div class="yk2-ert-d yk3-mert">${e}</div>`}
  return `<div class="yn-f3r yk4 ${on?"sir":bit||r.hk?"bit":"gel"}"${at}><div class="yk4-h"><em>${esc(ust)}</em>${ert}</div><span class="yn-f3s">${yan("a")}${orta}${yan("b")}</span></div>`}
// kupa ağacı: yaprak sırası finalden geriye; her kutu çocuklarının ortasında, çizgiler svg ile
function ykAgac(c){const me=myPid();const kid=(n,k)=>{const s=n[k];return s&&s.w?cupN(c,s.w):null};const L=[];
  const yap=n=>{const a=kid(n,"a"),b=kid(n,"b");if(!a&&!b){L.push(n.id);return}if(a)yap(a);if(b)yap(b)};const f=cupN(c,"f")||c.nodes[c.nodes.length-1];yap(f);
  const BW=150,BH=62,GY=14,GX=30;const Y={};L.forEach((id,i)=>Y[id]=i*(BH+GY)+BH/2);
  const yy=n=>{if(Y[n.id]!=null)return Y[n.id];const a=kid(n,"a"),b=kid(n,"b");const v=[a,b].filter(Boolean).map(yy);return Y[n.id]=v.reduce((x,z)=>x+z,0)/v.length};
  c.nodes.forEach(yy);const X=r=>(r-1)*(BW+GX);const Wt=X(4)+BW,Ht=L.length*(BH+GY)-GY;const heroId=(Object.keys(c.res).find(id=>{const m=cupMatch(c,id);return m&&m.state!=="bitti"}))||(cupNext(c)||{}).id;
  let svg="",kut="";
  for(const n of c.nodes){for(const k of["a","b"]){const ch=kid(n,k);if(!ch)continue;const x1=X(ch.r)+BW,y1=Y[ch.id],x2=X(n.r),y2=Y[n.id],xm=x2-GX/2;
      svg+=`<path d="M${x1} ${y1}H${xm}V${y2}H${x2}"/>`}
    const wk=cupWinK(c,n.id);const mine=me&&(cupSide(c,n,"a")===me||cupSide(c,n,"b")===me);const m=cupMatch(c,n.id);
    const sat=k=>{const p=cupSide(c,n,k);return `<span class="${wk===k?"w":wk?"l":""}${p?"":" bos"}">${p?ynFoto(p,"yk2-af"):""}${p?esc(firstName(nameOf(p))):cupGalibi(c,(n[k]||{}).w)}</span>`};
    const tag="div";
    for(const k of["a","b"]){const ch=kid(n,k);if(ch&&n.r-ch.r>1)kut+=`<i class="yk3-bay" style="left:${X(ch.r+1)+BW/2}px;top:${Y[ch.id]}px">bay</i>`}
    kut+=`<${tag} class="yk2-ak r${n.r}${n.r===4?" f":""}${n.id===heroId?" on":""}${mine?" ben":""}" style="left:${X(n.r)}px;top:${Y[n.id]-BH/2}px"${m?` role="button" tabindex="0" data-act="viewm" data-id="${esc(m.id)}"`:""}>${sat("a")}${sat("b")}</${tag}>`}
  const bas=["1. TUR","2. TUR","YARI FİNAL","FİNAL"].map((t,i)=>`<small class="r${i+1}" style="left:${X(i+1)}px">${t}</small>`).join("");
  return `<div class="yk2-agac"><div class="yk2-agac-i" style="width:${Wt}px;height:${Ht+26}px">${bas}<svg width="${Wt}" height="${Ht}" style="top:26px" fill="none" stroke="#2A2F4A" stroke-width="1.5" aria-hidden="true">${svg}</svg><div class="yk2-agac-k" style="top:26px">${kut}</div></div></div>`}
// 20 Aralık · Şampiyonluk şansı: her kaptanın kupayı alma ihtimali. Kaptanın kart puanından maç başına kazanma şansı,
// ağaç boyunca birebir hesap (rastgele deneme yok). Biten eşleşmede kazanan kesin. Son biten eşleşmeden önceki hâliyle fark gösterilir.
const ykPw=(x,y)=>1/(1+Math.exp(-((+ovrOf(x)||60)-(+ovrOf(y)||60))/10));
// yüzdeleri en büyük kalanla yuvarla: toplam hep tam 100
const ykYuz=L=>{const b=L.map(v=>Math.floor(v));const k=100-b.reduce((a,z)=>a+z,0);L.map((v,i)=>[v-b[i],i]).sort((p,q)=>q[0]-p[0]).slice(0,Math.max(0,k)).forEach(([,i])=>b[i]++);return b};
function ykSansHesap(c){const memo={};const pw=ykPw;
  const yan=(n,k)=>{const sd=n[k];if(!sd)return{};if(sd.p)return{[sd.p]:1};if(sd.w)return dag(cupN(c,sd.w));return{}};
  const dag=n=>{if(!n)return{};if(memo[n.id])return memo[n.id];const wk=cupWinK(c,n.id);let D={};
    if(wk){const w=cupSide(c,n,wk);if(w)D={[w]:1}}
    else{const A=yan(n,"a"),B=yan(n,"b");for(const[x,px]of Object.entries(A))for(const[y,py]of Object.entries(B)){const q=pw(x,y);D[x]=(D[x]||0)+px*py*q;D[y]=(D[y]||0)+px*py*(1-q)}}
    return memo[n.id]=D};
  return dag(cupN(c,"f")||c.nodes[c.nodes.length-1])}
function ykSans(c){const me=myPid();const K=[];for(const n of c.nodes.filter(x=>x.r===1))for(const k of["a","b"]){const p=n[k]&&n[k].p;if(p)K.push(p)}
  const S1=ykSansHesap(c);let S0=null;{const son=[...c.order].reverse().find(id=>cupWinK(c,id));if(son){const c2={...c,res:{...c.res}};delete c2.res[son];S0=ykSansHesap(c2)}}
  const L=K.map(p=>({p,v:(S1[p]||0)*100,d:S0?((S1[p]||0)-(S0[p]||0))*100:0})).sort((x,y)=>y.v-x.v||String(nameOf(x.p)).localeCompare(String(nameOf(y.p)),"tr"));
  const A=L.filter(x=>x.v>0);const Y=ykYuz(A.map(x=>x.v));A.forEach((x,i)=>x.y=Y[i]);const yz=x=>x.y?String(x.y):"<1";
  // bay: 2. turu atlayan eşleşmenin kaptanları, yarı finale kadar
  const bay=new Set();if(c.bye){const bn=cupN(c,c.bye);const ust=c.nodes.find(n=>["a","b"].some(k=>n[k]&&n[k].w===c.bye));if(bn&&!(ust&&cupWinK(c,ust.id))){const w=cupWin(c,c.bye);(w?[w]:[cupSide(c,bn,"a"),cupSide(c,bn,"b")]).filter(Boolean).forEach(p=>bay.add(p))}}
  const df=x=>{const v=Math.round(x.d);return v&&x.v>0?`<small class="yk2-df ${v>0?"up":"dn"}">${v>0?"▲":"▼"} ${Math.abs(v)}</small>`:""};
  const bt=p=>bay.has(p)?'<i class="yk3-bt">bay</i>':"";
  const top=A.slice(0,3);const sira=top.length===3?[1,0,2]:top.length===2?[1,0]:[0];const RN=["altin","mor","yesil"];
  let h=top.length?`<div class="yk3-pod" style="grid-template-columns:repeat(${top.length},minmax(0,1fr))">${sira.map(i=>{const x=top[i];
    return `<button class="yn-kt yk3-pk yn-kt-${RN[i]}${i===0?" bir":""}${x.p===me?" ben":""}" data-act="open" data-id="${esc(x.p)}"><small class="num">${i+1}.${i===0?ynI("crown",16):""}</small><b class="num">%${yz(x)}</b>${df(x)}${bt(x.p)}${ynFoto(x.p,"yn-kt-f")}<span class="yn-kt-n">${esc(shortName(nameOf(x.p)))}</span></button>`}).join("")}</div>`:"";
  const R=L.slice(top.length);const mx=Math.max(1,...R.map(x=>x.v));
  h+=`<div class="yk3-sl">${R.map((x,i)=>{const el=x.v<=0;
    return `<div class="yk3-sr${x.p===me?" ben":""}${el?" l":""}" role="button" tabindex="0" data-act="open" data-id="${esc(x.p)}"><span class="num">${el?"":top.length+i+1}</span>${ykHf(x.p)}<span class="yk2-ky"><b>${esc(shortName(nameOf(x.p)))}${bt(x.p)}</b><i class="yk2-bar"><i style="width:${el?0:Math.max(3,x.v/mx*100).toFixed(1)}%"></i></i></span><span class="yk2-pc">${el?'<small>elendi</small>':`<b class="num">%${yz(x)}</b>`}${df(x)}</span></div>`}).join("")}</div>`;
  return h}


/* ---- Kartlar: liste, filtre paneli ---- */
/* ---- Oyuncu etiketi (22 Aralık, Mihraç: "güzel komik kötü etiketler", son maça göre; adın altında, sebebiyle. "Çeşitlendir, her hafta aynı etiketler tekrar etmesin") ----
   Son sonuçlanan maçta (fin: oylama kapanmış, saha verisi girilmiş) oynayan herkese bir etiket. ETK: durum → [tür, adlar]; tür: i iyi · k komik · o kötü. Yalnız oyunla ilgili.
   Durumlar etkDurum'da önem sırasıyla. İlk beşi (ETK_KESIN) hep geçer; ötekilerde oyuncunun son iki maçında çıkmış durum atlanır. Ad, o durumun en uzun süredir kullanılmayan adıdır; aynı maçta iki kişiye aynı ad düşmez.
   Seçim ilk etiket haftasından (ETK_BAS) bu yana maç maç hesaplanır, bu yüzden bütün telefonlarda aynıdır. "En" etiketleri yalnız gerçek sahibine gider. */
const ETK_BAS="2026-12-14",ETK_KESIN=["kk","pen","motm","hat","fiy"];
const ETK={
  kk:["o",["Rakibin Golcüsü","Pusulası Şaştı","Dost Ateşi","Yanlış Kale","Gizli Ajan","Rakibe Hediye"]],
  pen:["o",["Penaltıyı Dağa Yolladı","Topu Aya Yolladı","Kaleciyi Isıttı","Beyaz Nokta Küstü","Kuşları Vurdu"]],
  motm:["i",["Şov Yaptı","Sahne Onundu","Manşetlik","Maçı Cebine Koydu","Başrol Oyuncusu","Gecenin Adamı","Resital Verdi","Alkışlar Ona"]],
  hat:["i",["Dükkânı Açtı","Gol Yağdırdı","Kaleciye Kâbus","Topu Eve Götürdü","Seri Üretim","Durdurulamadı","Gol Makinesi","Tabelayı Bozdu"]],
  fiy:["o",["Bugünü Saymayın","Ekranı Dondu","Yanlış Gün Geldi","Formu İzinde","Ayağı Ters Düştü","Rövanş İster"]],
  dusuk:["o",["Uçak Modunda","Kapsama Dışı","Şarjı Bitti","Güncelleme Bekliyor","Sessize Alındı","Sinyal Zayıf","Yedek Pilde","Bağlantı Koptu","Bakımda","Çekmiyor"]],
  klG:["i",["Sağlam Eldiven","Panter Gibi","Kapıda Nöbetçi","Son Kale","Ellerine Sağlık","Bekçi Baba","Mıknatıs Eldiven","Kalesini Verdirmedi"]],
  klM:["o",["Kapı Açık Kaldı","Fileler Yoruldu","Topu Ağdan Topladı","Mesaisi Uzadı","Yalnız Bırakıldı","Eldiveni Kaygan","Gişe Serbest","Kapıyı Kilitlemedi"]],
  klB:["k",["Terazi Gibi","Puanı Paylaştı","Yarım Kapı","Ne Aldı Ne Verdi"]],
  asist:["i",["Postacı","Adrese Teslim","Altın Tepsi","İkram Ondan","Hızlı Kurye","Servis Şefi","Kapıya Teslim","Ziyafet Verdi","Eli Bol","Hediye Paketi"]],
  km:["i",["Üç Ciğerli","Maraton Koştu","Motoru Soğumadı","Pili Bitmiyor","Sahayı Ölçtü","Dur Durak Bilmedi","Ayakkabı Eskitti","Çift Motorlu"]],
  df:["i",["Duvar","Geçit Yok","Beton Döktü","Sınır Kapısı","Trafiği Kesti","Çelik Kapı","Yol Kapalı","Kuş Uçurtmadı"]],
  hiz:["i",["Radara Yakalandı","Rüzgâr Gibi","Ceza Yazıldı","Turbo Açtı","Sol Şeritte","Kaşla Göz Arası","Işık Hızında","Jet Yakıtlı"]],
  spr0:["k",["El Freni Çekik","Rölantide","Acelesi Yok","Vitesi Boşta","Park Hâlinde","Tasarruf Modunda","Sakin Sürücü","Keyfine Baktı"]],
  kmAz:["k",["Yürüyüşe Çıktı","Manzara Seyretti","Gezintide","Konumu Sabit","Adımsayar Küstü","Enerji Tasarrufu","Çay Molasında","Sahil Yürüyüşü"]],
  isaAz:["o",["Yanlış Adres","Kargosu Kayıp","İade Geldi","Navigasyon Bozuk","Rakibe İkram","Paslar Firarda","Alıcı Bulunamadı","Posta Kutusu Dolu"]],
  golM:["k",["Golü Güme Gitti","Attı da Yetmedi","Sevinci Yarım","Teselli Golü","Boşa Attı","Yazık Oldu","Kutlayamadı","Golü Hatıra Kaldı"]],
  cizgi:["i",["Çizgi Bekçisi","Son Anda Yetişti","Golü Geri Aldı","Çizgide Nöbetçi"]],
  dri:["k",["Çalım Sevdalısı","Slalom Yaptı","Topla Evli","Pas Bilmez","Dans Pisti Onun","Topu Vermem Dedi"]],
  spr:["i",["Gaza Bastı","Yerinde Duramadı","Depar Ustası","Nefes Aldırmadı","Vitesi Yüksek","Fren Bilmez"]],
  ps:["i",["Orkestra Şefi","Cetvelle Pas","Maestro","Trafik Polisi","Şifreyi Çözdü","Pas Santrali"]],
  tk:["i",["Top Avcısı","Haciz Memuru","Topa El Koydu","Mıknatıs Ayak","Top Müfettişi","Cepten Aldı"]],
  pa:["i",["Araya Girdi","Pası Okudu","Falcı Çıktı","Hattı Kesti","Yolu Kesti","Gözünden Kaçmaz"]],
  ga:["i",["Çift Vardiya","İki İşte Birden","Tam Paket","Joker Kart","Her Yerde O","İki Kanallı"]],
  don:["i",["Geri Döndü","Tatil Bitti","Özletti","Aramıza Döndü","Eve Döndü"]],
  ilk:["i",["Hoş Geldi","Siftah Yaptı","Yeni Transfer","İlk Gün Heyecanı"]],
  golG:["i",["Ağları Salladı","Tabelayı Yazdı","Golünü Kaptı","Fileyi Öptü","İşini Gördü","İmzasını Attı","Payını Aldı","Skora Dokundu"]],
  oruc:["k",["Gol Orucunda","Kale Ona Küs","Golü Rötarlı","Fileye Hasret","Şifresini Unuttu"]],
  iyiM:["i",["Hak Etmedi","Tek Başına Yetmedi","Yalnız Savaşçı","Elinden Geleni Yaptı"]],
  seriG:["i",["Seriye Bağladı","Tılsımlı","Uğurlu Geldi","Yenilmiyor"]],
  seriM:["k",["Talihi Küs","Şansı Tatilde","Nazar Değdi","Uğuru Kayıp"]],
  pasAz:["k",["Topu Özledi","Bana da At","Davetiye Bekledi","Topla Tanışamadı","Misafir Oyuncu","Hattı Meşgul"]],
  tasin:["k",["Otostopla Kazandı","Bedava Üç Puan","Şanslı Bilet","Takım Sırtladı","Rüzgâr Arkasında","Hazıra Kondu"]],
  asist1:["i",["Golü Hazırladı","Servis Açtı","Asisti Cepte","Pasını Verdi","Payı Büyük","Bir El Verdi"]],
  temiz:["i",["Saat Gibi","Güven Verdi","Temiz İş","Sessiz Kahraman","Tıkır Tıkır","Ustaca"]],
  orta:["k",["Gizli Görevde","Görünmez Adam","Ne Şiş Ne Kebap","Sakin Akşam","İdare Etti","Olay Yok","Kamera Görmedi","Sessiz Sedasız","Sahada Var Dediler","Gölge Oyuncu"]]};
/* maçta her oyuncuya uyan durumlar, önem sırasıyla: {id:[[durum, sebep], …]}; F: bu maça kadar bitenler (bu maç sonda) */
function etkDurum(m,F){const I=S.mInfo[m.id];if(!I)return{};const pts=I.pts,ids=plAll(m).filter(id=>P(id)&&pts[id]);
  const kal={},gr={},T={};for(const id of ids){kal[id]=trkKale(m,id);gr[id]=grpIn(m,id);T[id]=trkOf(m,id)}
  const sah=ids.filter(id=>!kal[id]&&T[id]),yet=sah.length>=TRK_MIN;
  const uc=(L,f,az)=>{const v=L.map(id=>[id,f(id)]).filter(x=>x[1]!=null&&isFinite(x[1]));if(!v.length)return[];const e=(az?Math.min:Math.max)(...v.map(x=>x[1]));return v.filter(x=>x[1]===e).map(x=>x[0])};
  const V=(k,id)=>trkV(T[id],k),en=(k,az,L)=>yet?uc(L||sah,id=>V(k,id),az):[];
  const E={km:en("km"),kmAz:en("km",1),hiz:en("hiz"),spr:en("spr"),ps:en("ps"),tk:en("tk"),pa:en("pa"),dri:en("dri"),pas:en("pas",1),isa:en("isa",1,sah.filter(id=>(T[id].pas||0)>=10)),df:uc(ids.filter(id=>gr[id]==="DF"&&!kal[id]),id=>pts[id].pts)};
  const psL=sah.map(id=>V("ps",id)).filter(x=>x!=null),psO=psL.reduce((a,b)=>a+b,0)/(psL.length||1);// çok pas atıp yüzdesi düşen "Yanlış Adres" olmaz: Pas Puanı da maç ortalamasının altında olmalı
  const farkOf=(q,id)=>((+q.score_a||0)-(+q.score_b||0))*(sideOf(q,id)==="A"?1:-1);
  const o={};for(const id of ids){const r=pts[id],s=(m.stats||{})[id]||{},g=+r.g||0,a=+r.a||0,n=r.pts,kl=kal[id],fark=farkOf(m,id),yed=+(sideOf(m,id)==="A"?m.score_b:m.score_a)||0;
    const not=n==null?"":fN(n)+" not",f=(k,b)=>fTrk(k,V(k,id))+" "+b,L=[],D=(ok,k,sb)=>{if(ok)L.push([k,sb||""])};
    const oyn=F.filter(q=>q!==m&&plAll(q).includes(id)),son=[...oyn.slice(-2),m],uc3=son.length===3,ara=oyn.length?F.length-2-F.indexOf(oyn[oyn.length-1]):0;
    D(+s.og>0,"kk",s.og+" gol");D(+s.pm>0,"pen");D(I.motm===id,"motm",g?g+" gol":a?a+" asist":not);D(g>=3,"hat",g+" gol");D(I.fiy===id,"fiy","fiyasko");
    D(n!=null&&n<5,"dusuk",not);D(kl&&fark>0,"klG",yed+" yedi");D(kl&&fark<0,"klM",yed+" yedi");D(kl&&!fark,"klB",yed+" yedi");
    D(a>=2,"asist",a+" asist");D(E.km.includes(id),"km",f("km","km"));D(E.df.includes(id)&&n>=7.5,"df",not);D(E.hiz.includes(id),"hiz",f("hiz","km/s"));
    D(yet&&!kl&&V("spr",id)===0,"spr0","0 sprint");D(E.kmAz.includes(id),"kmAz",f("km","km"));D(E.isa.includes(id)&&V("isa",id)<80&&V("ps",id)<psO,"isaAz",f("isa","pas"));
    D(g&&fark<0,"golM",g+" gol");
    D(E.spr.includes(id)&&V("spr",id)>=5,"spr",f("spr","sprint"));D(E.ps.includes(id),"ps",psAc(T[id])+"/"+T[id].pas+" pas");D(E.tk.includes(id)&&V("tk",id)>=5,"tk",f("tk","top"));D(E.pa.includes(id)&&V("pa",id)>=5,"pa",f("pa","pas arası"));D(E.dri.includes(id)&&V("dri",id)>=4,"dri",f("dri","dripling"));
    D(g&&a,"ga",g+" gol "+a+" asist");D(oyn.length&&ara>=2,"don",ara+" maç sonra");D(!oyn.length&&F.length>3,"ilk","ilk maç");
    D(g&&fark>=0,"golG",g+" gol");D(+s.cl>0,"cizgi");
    D(gr[id]==="FV"&&uc3&&son.every(q=>!(+((S.mInfo[q.id]||{pts:{}}).pts[id]||{}).g>0)),"oruc","3 maç");
    D(n>=7.5&&fark<0,"iyiM",not);D(uc3&&son.every(q=>farkOf(q,id)>0),"seriG","3 galibiyet");D(uc3&&son.every(q=>farkOf(q,id)<0),"seriM","3 yenilgi");
    D(E.pas.includes(id),"pasAz",f("pas","pas"));D(n!=null&&n<6&&fark>0,"tasin",not);D(a===1,"asist1","1 asist");D(n>=7,"temiz",not);D(true,"orta",n<7?not:"");
    o[id]=L}
  return o}
function etkSec(bas){const F=fin(),kul={},gec={};let o={},no=0;
  for(let i=0;i<F.length;i++){const m=F[i];if(m.date<bas||!S.mInfo[m.id])continue;no++;const du=etkDurum(m,F.slice(0,i+1)),bu=new Set();o={};
    for(const id of Object.keys(du)){const L=du[id],G=gec[id]||(gec[id]=[]),son=G.slice(-2);
      const c=ETK_KESIN.includes(L[0][0])?L[0]:L.find(x=>!son.includes(x[0]))||L.find(x=>x[0]!==son[son.length-1])||L[0];
      const[tur,adlar]=ETK[c[0]],K=kul[c[0]]||(kul[c[0]]={});let ad=null;for(const x of adlar)if(!bu.has(x)&&(ad===null||(K[x]||0)<(K[ad]||0)))ad=x;ad=ad||adlar[0];
      K[ad]=no;bu.add(ad);G.push(c[0]);o[id]=[tur,ad,c[1],c[0]]}}
  return o}
function etkOf(id){const F=fin(),m=F[F.length-1],I=m&&S.mInfo[m.id];if(!I)return null;return(I.etk||(I.etk=etkSec(ETK_BAS)))[id]||null}
const etkHtml=e=>e?`<small class="yn-etk yn-etk-${e[0]}"><b>${esc(e[1])}</b>${e[2]?` <i>· ${esc(e[2])}</i>`:""}</small>`:"";
function ynKartlar(){const ps=kartListe();const sort=S.f.sort||"ovr";
  if(!["ovr","form","mv"].includes(sort))S.f.sort="ovr";const so=["ovr","form","mv"].includes(sort)?sort:"ovr";
  const MVL=[["all","Hepsi"],["Kaleci","Kaleci"],["Defans","Defans"],["Orta saha","Orta Saha"],["Forvet","Forvet"]],SRL=[["ovr","Reyting"],["form","Form"],["mv","Değer"]];
  const fv=!S.filter||["as","yedek"].includes(S.filter)?"all":S.filter;
  const adm=S.admin?`<button class="yn-yuv" data-act="yn" data-k="ynKf" data-v="1" aria-label="Kadro işlemleri">${ynI("user-plus",20)}</button>`:"";
  let h=`<div class="yn">${ynUstBar(ps.length+" oyuncu","Oyuncular",adm)}`;
  if(S.admin&&S.f.sqMode){const nAs=S.players.filter(p=>!p.yedek).length,nYd=S.players.length-nAs;
    h+=`<div class="yn-sqb"><span><b>As / yedek seçiliyor</b><small>${nAs} as · ${nYd} yedek</small></span><button class="yn-d yn-d-ana" data-act="sqMode">Bitti</button></div>`+ps.map(p=>`<div class="yn-sq">${ynFoto(p.id)}<b>${esc(shortName(p.name))}</b><div class="yn-sq-t" role="group" aria-label="${esc(p.name)} kadro"><button data-act="setSq" data-id="${esc(p.id)}" data-v="" class="${p.yedek?"":"on"}" aria-pressed="${!p.yedek}">As</button><button data-act="setSq" data-id="${esc(p.id)}" data-v="1" class="${p.yedek?"on":""}" aria-pressed="${!!p.yedek}">Yedek</button></div></div>`).join("");
    return h+ynDock(false)+`</div>`}
  h+=`<div class="yn-secs">${ynSecBtn("kmv",fv==="all"?"Tüm Mevkiler":(MVL.find(x=>x[0]===fv)||MVL[0])[1])}${S.fol?"":ynSecBtn("ksr",SRL.find(x=>x[0]===so)[1])}${S.players.some(p=>p.yedek&&!p.guest&&!p.archived)?ynSecBtn("ksq",S.f.sq==="yedek"?"Yedekler":"As Kadro"):""}</div>`;
  h+=`<div class="yn-ol yn-kl">${ps.map((p,i)=>{const o=ovrOf(p.id);const st=stOf(p);const x=STATUS[st];const alt=[p.yedek?"Yedek":"",st!=="hazir"&&x?x.label:""].filter(Boolean).join(" · ");
    const etk=S.fol||so==="mv"||(st!=="hazir"&&x)?"":etkHtml(etkOf(p.id));// sakat, izinli gibi durumda durum yazar, espri yapılmaz; Değer sırasında yer dar
    // sıralamaya göre: büyük sayı + son maçın ona etkisi
    const sx=S.stats[p.id]||{};let ana=so==="mv"||so==="form"?o:`<span class="yn-sevr yn-sev-${fcSev(o)}">${o}</span>`,dd=0;
    if(so==="mv"){ana=fN1(mvOf(p.id))+" M€";dd=mvSon(p.id)}
    else if(so==="form"){const P2=(sx.hist||[]).filter(h=>h.kind==="oynadi"&&h.r&&h.r.pts!=null);const av=L=>L.length?L.reduce((q,h)=>q+h.r.pts,0)/L.length:null;const fn=av(P2.slice(-3)),fo=av(P2.slice(-4,-1));ana=fn!=null?fN(fn):"–";dd=fn!=null&&fo!=null&&P2.length>1?Math.round((fn-fo)*10)/10:0}
    else dd=Math.round((sx.lastD||0)*10)/10;
    const ek=S.fol?"":`<span class="yn-kdd num ${dd>0?"up":dd<0?"dn":""}">${dd?(dd>0?"▲ ":"▼ ")+fA(dd):"–"}</span>`;if(S.fol)ana="";// takipçiye reyting ve değer gelmez (follow_data); yanlış sayı göstermeyelim
    return ynSatirO(i+1,p.id,etk||esc(alt),ana,(UNAVAIL.includes(st)?"yd ":"")+"yn-os-b"+(so==="mv"?" yn-os-mv":""),ek)}).join("")}</div>`;
  h+=ynSecim("kmv","Mevki",MVL,fv,"filter")+ynSecim("ksr","Sırala",SRL.map(([v,l])=>[v,l,{ovr:"Kart Reytingi",form:"Son 3 Maçın Not Ortalaması",mv:"Piyasa Değeri"}[v]]),so,"sort")+ynSecim("ksq","Kadro",[["as","As Kadro"],["yedek","Yedekler"]],S.f.sq==="yedek"?"yedek":"as","sq");
  if(S.f.ynKf&&S.admin){h+=`<div class="yn-perde" data-act="yn" data-k="ynKf" data-v=""></div><section class="yn-panel" role="dialog" aria-label="Kadro işlemleri"><span class="yn-tut" aria-hidden="true"></span>
      ${ynEtiket("YÖNETİCİ")}<button class="yn-her-s yn-her-k" data-act="sqMode"><span>As / Yedek seç</span><small>${YN_IC.ok}</small></button><button class="yn-her-s yn-her-k" data-act="addSheet"><span>Oyuncu Ekle</span><small>${YN_IC.ok}</small></button>${S.all.some(p=>p.archived&&!p.guest)?`<button class="yn-her-s yn-her-k" data-act="archList"><span>Çıkarılan Oyuncular</span><small>${YN_IC.ok}</small></button>`:""}</section>`}
  return h+ynDock(false)+`</div>`}

/* ---- Oyuncu kartı (pencere, tam ekran) ---- */
const YN_FX={ikon:"yn-fx-ikon",alt:"yn-fx-alt",yes:"yn-fx-yes",gum:"yn-fx-gum",bro:"yn-fx-bro"};
// 19 Aralık: kart seviyeleri (takımın çeyreklerine göre) · R2 renkleri
const YN_SEV={ikon:"İkon",alt:"Efsane",yes:"Yıldız",gum:"Parlayan",bro:"Yükselen"};const ynSevE=(sev,cls)=>`<em class="yn-sev yn-sev-${sev}${cls?" "+cls:""}">${YN_SEV[sev]||""}</em>`;
var ynDurumAlt="";
function ynKart(){ynDurumAlt="";const p=P(S.sheet.id);if(!p)return"";if(S.sheet.bas){const r=rzSayfa(p);return `<div class="yn yn-pen yr">${r.h}</div>${r.alt}`}const s=S.stats[p.id]||{};const ben=p.id===myPid();const o=ovrOf(p.id);const sev=fcSev(o);const st=stOf(p);const x=STATUS[st];
  const m=mvInfo(p.id)||{v:0};const d=mvSon(p.id);
  const H=(s.hist||[]).filter(h=>h.kind==="oynadi"&&h.r);const y=curYr();const Hs=H.filter(h=>yrOf(h.m)===y);const kar=S.f.kSz==="kariyer";const L=kar?H:Hs;const N=L.filter(h=>h.r.pts!=null);
  const g=L.reduce((t,h)=>t+(h.r.g||0),0),a=L.reduce((t,h)=>t+(h.r.a||0),0);
  let h=ynUstBar(esc([EPOS[eposOf(p)]?EPOS[eposOf(p)][1]:"",(S.settings&&S.settings.group_name)||""].filter(Boolean).join(" · ")),(ben?"Kartım":esc(shortName(p.name)))+duTac(p.id),"",'data-act="close"');
  h+=`<section class="yn-oyk ${YN_FX[sev]}"><div class="yn-kart-u"><span><b class="num">${(Math.floor((+genOf(p.id)||o)*10+1e-9)/10).toFixed(1).replace(".",",")}</b><small>${esc(eposOf(p))}</small>${ynSevE(sev)}</span><span class="yn-kart-d"><small>Değer</small><b class="num">${fN1(m.v)} M€</b>${d?`<em class="${d>0?"up":"dn"}">${d>0?"▲":"▼"} ${fN1(Math.abs(d))}</em>`:""}</span></div>${ynFoto(p.id,"yn-kart-f")}
    <div class="yn-kart-o">${fcOzl(p.id).map(([l,v])=>`<span><b class="num">${v}</b><small>${esc(l)}</small></span>`).join("")}</div></section>`;
  h+=rzGiris(p);
  h+=`<nav class="yn-sek yn-sek-2 yn-ksz" aria-label="Dönem"><button class="${kar?"":"on"}" ${kar?"":'aria-current="page"'} data-act="tog1" data-k="kSz" data-v="">Bu Sezon</button><button class="${kar?"on":""}" ${kar?'aria-current="page"':""} data-act="tog1" data-k="kSz" data-v="kariyer">Kariyer</button></nav>`;
  h+=ynOyIst(p,L,kar,H);
  if(st!=="hazir"||(S.admin&&!ben)){const canSt=S.admin&&p.id!==myPid();h+=`<button class="yn-sat yn-sat-k yn-mt" ${canSt?'data-act="stOpen"':'aria-disabled="true"'}><b>Durum</b><span class="yn-sag"><b>${esc(x.label)}</b>${p.status&&p.status.until&&st!=="hazir"?" · "+esc(fmtShort(p.status.until)):""}</span></button>`;
    if(canSt&&S.f.stOpen){const sf=S.f.st||(S.f.st={type:st,until:p.status?.until||"",note:p.status?.note||""});
      const SI2={hazir:["check-circle","#3DD68C"],sakat:["bandaids","#FF6B6B"],hasta:["thermometer","#FF8A5C"],izinli:["airplane-tilt","#5CC8FF"],yogun:["briefcase","#FFC75C"],belirsiz:["question","#A9AEC6"]};
      ynDurumAlt=`<div class="yn-da-ort" data-act="stOpen" aria-hidden="true"></div><section class="yn-da" role="dialog" aria-label="Durumu değiştir"><i class="yn-da-tut" aria-hidden="true"></i><small class="yn-da-t">DURUMU DEĞİŞTİR</small><div class="yn-da-iz" role="radiogroup">${Object.entries(STATUS).map(([k,v])=>{const z=SI2[k]||["question","#A9AEC6"];return`<button role="radio" data-act="stType" data-v="${k}" class="${sf.type===k?"on":""}" aria-checked="${sf.type===k}" style="--c:${z[1]}">${ynI(z[0],20)}<span>${esc(k==="izinli"?"İzinde":v.label)}</span></button>`}).join("")}</div>${sf.type!=="hazir"?`<div class="yn-da-iki"><label class="yn-da-al"><span>Tahmini Dönüş</span><input type="date" data-bind="st.until" value="${esc(sf.until)}"></label><label class="yn-da-al"><span>Not</span><input type="text" maxlength="60" data-bind="st.note" value="${esc(sf.note)}" placeholder="Örn. ayak bileği"></label></div>`:""}<button class="yn-buyuk yn-da-k" data-act="saveStatus">Kaydet</button></section>`}}
  h+=ynOyAlt(p,L,kar);
  if(S.admin)h+=`<div class="yn-alt"><button class="yn-buyuk" data-act="peditOpen">Kartı Düzenle</button></div>`;
  return `<div class="yn yn-pen">${h}</div>${ynDurumAlt}`}

// 20 Aralık · Rozetler (Mihraç kararı): sezonluk 21 rozet (genel 7, mevki 8, Akıllı Saha 6); her sezon sıfırlanır, kazanılan sezonun adıyla kalır.
// Mevki rozetleri o maçta oynanan yere göre (grpIn), saha rozetleri sezonda 3 kez maçın 1.si olunca (eşitlikte hepsi). Kupalar trophiesOf'tan, bütün sezonlar.
const RZR={turuncu:"#FF8A5C",mor:"#8F8BFF",yesil:"#7BE0B0",altin:"#FFC75C"};
const RZ_TRK={roket:"hiz",maraton:"km",miknatis:"tk",temiz:"pa",metronom:"ps",yildizs:"rt"};
const RZL=[
  ["hat","Hat-Trick","hat","turuncu","genel","Tek maçta 3 gol at",1,"kez"],
  ["golavci","Gol Avcısı","gol","turuncu","genel","Sezonda 10 gol at",10,"gol"],
  ["golu","Haftanın Golü","file","turuncu","genel","Haftanın golünü at",1,"kez"],
  ["pasor","Pasör","pas","mor","genel","Sezonda 10 asist yap",10,"asist"],
  ["motm","Maçın Adamı","yildiz","yesil","genel","Oylamada maçın adamı seçil",1,"kez"],
  ["demir","Demir Adam","takvim","yesil","genel","",0,"maç"],
  ["yenilmez","Yenilmez","duvar","yesil","genel","5 maç üst üste yenilme",5,"maç"],
  ["kb","Kale Bekçisi","eldiven","altin","KL","Kalede 5 maçta 5'ten az gol ye",5,"maç"],
  ["kga","Gol Atan Kaleci","eltop","altin","KL","Kaleciyken gol ya da asist yap",1,"kez"],
  ["beton","Beton","duvar","yesil","DF","Savunmada 5 maçta 5'ten az gol ye",5,"maç"],
  ["bekgol","Bek Golü","bek","yesil","DF","Savunmada oynarken 2 gol at",2,"gol"],
  ["orkestra","Orkestra Şefi","nota","mor","OS","Orta sahada tek maçta 3 asist yap",1,"kez"],
  ["cift","Çift Yönlü","cift","mor","OS","Orta sahada 3 maçta hem gol hem asist yap",3,"kez"],
  ["bitirici","Bitirici","alev","turuncu","FV","Forvette 3 maç üst üste gol at",3,"maç"],
  ["firsat","Fırsatçı","goz","turuncu","FV","Forvette 2 maçta takımının gollerinin yarısından fazlasını at",2,"kez"],
  ["roket","Roket","roket","yesil","saha","3 maçta maçın en hızlısı ol",3,"kez"],
  ["maraton","Maratoncu","kosu","yesil","saha","3 maçta maçın en çok koşanı ol",3,"kez"],
  ["miknatis","Mıknatıs","miknatis","yesil","saha","3 maçta maçın en çok top kapanı ol",3,"kez"],
  ["temiz","Temizlikçi","supurge","yesil","saha","3 maçta maçın en çok pas arası yapanı ol",3,"kez"],
  ["metronom","Metronom","saat","yesil","saha","3 maçta maçın en iyi pasörü ol",3,"kez"],
  ["yildizs","Saha Yıldızı","elmas","yesil","saha","3 maçta maçın en yüksek saha reytingini al",3,"kez"]].map(([k,ad,ic,r,g,kos,t,b])=>({k,ad,ic,r,g,kos,t,b}));
const RZ_GRP={KL:"KALECİ",DF:"DEFANS",OS:"ORTA SAHA",FV:"FORVET"},RZ_GRR={KL:"altin",DF:"yesil",OS:"mor",FV:"turuncu"};
const rzDemirT=sz=>Math.max(1,sLenOf(sz)-2);
const rzKos=(d,sz)=>d.k==="demir"?`Sezonun ${rzDemirT(sz)} maçında oyna`:d.kos;
const rzSvg=(ic,b)=>`<svg viewBox="0 0 256 256" width="${b}" height="${b}" fill="currentColor" aria-hidden="true">${RZ_I[ic]||RZ_I.yildiz}</svg>`;
// maçın saha 1.leri (eşitlikte hepsi); Metronom Pas Puanı'yla; kaleci ve 5'ten az pas atan girmez
const _rzEn=new Map();
function rzEnler(m){const key=m.id+"|"+JSON.stringify(m.track||0).length;const c=_rzEn.get(m.id);if(c&&c.key===key)return c.v;const o={};
  for(const[k,f]of Object.entries(RZ_TRK)){let mx=null,ids=[];for(const id of plAll(m)){const p=P(id);if(!p||p.guest)continue;const t=trkOf(m,id);const v=trkV(t,f);
      if(v==null||v<=0||(f==="ps"&&!trkIsaOk(m,id,t)))continue;if(mx==null||v>mx){mx=v;ids=[id]}else if(v===mx)ids.push(id)}o[k]=ids}
  _rzEn.set(m.id,{key,v:o});return o}
// bir oyuncunun bir sezondaki rozetleri: {k:{v,t,on}}; haric verilirse o maç sayılmaz (maçta yeni kazanılanı bulmak için)
const _rzC=new Map();
function rzHesap(pid,sz,haric){const F=fin().filter(m=>yrOf(m)===sz&&m.id!==haric);const key=pid+"|"+sz+"|"+(haric||"")+"|"+F.length+"|"+(F.length?F[F.length-1].id:"")+"|"+Object.keys(S.mInfo||{}).length;
  const c=_rzC.get(key);if(c&&c.mi===S.mInfo)return c.v;
  const n={hat:0,golavci:0,golu:0,pasor:0,motm:0,demir:0,yenilmez:0,kb:0,kga:0,beton:0,bekgol:0,orkestra:0,cift:0,bitirici:0,firsat:0};for(const k in RZ_TRK)n[k]=0;
  let run=0,fvR=0;
  for(const m of F){const inf=S.mInfo[m.id];const r=inf&&inf.pts&&inf.pts[pid];if(!r)continue;const g=+r.g||0,a=+r.a||0;
    n.demir++;n.golavci+=g;n.pasor+=a;if(g>=3)n.hat++;if(inf.gol===pid)n.golu++;if(inf.motm===pid)n.motm++;
    if(r.res!=="M"){run++;n.yenilmez=Math.max(n.yenilmez,run)}else run=0;
    const my=r.side==="A"?+m.score_a||0:+m.score_b||0,op=+r.op||0,gp=grpIn(m,pid);
    if(gp==="KL"){if(op<5)n.kb++;if(g+a>0)n.kga++}
    else if(gp==="DF"){if(op<5)n.beton++;n.bekgol+=g}
    else if(gp==="OS"){if(a>=3)n.orkestra++;if(g>0&&a>0)n.cift++}
    if(gp==="FV"){if(g>0){fvR++;n.bitirici=Math.max(n.bitirici,fvR)}else fvR=0;if(g>0&&g*2>my)n.firsat++}
    const E=rzEnler(m);for(const k in E)if(E[k].includes(pid))n[k]++}
  const o={};for(const d of RZL){const t=d.k==="demir"?rzDemirT(sz):d.t;const v=n[d.k]||0;o[d.k]={v,t,on:v>=t}}
  _rzC.set(key,{mi:S.mInfo,v:o});if(_rzC.size>400)_rzC.clear();return o}
const rzSay=(pid,sz)=>{const o=rzHesap(pid,sz);return RZL.filter(d=>o[d.k].on).length};
const rzSezonlar=pid=>{const L=seasonsAll().filter(n=>fin().some(m=>yrOf(m)===n&&S.mInfo[m.id]&&S.mInfo[m.id].pts&&S.mInfo[m.id].pts[pid]));const c=curYr();if(!L.includes(c))L.push(c);return L.sort((a,b)=>b-a)};
// kupalar (bütün sezonlar): ad, simge, renk
const RZ_KUPA={"Şampiyon":["Şampiyon","kupa2","altin"],"Gol kralı":["Gol Kralı","gol","turuncu"],"Asist kralı":["Asist Kralı","pas","mor"],"Sezonun oyuncusu":["Sezonun Oyuncusu","yildiz","altin"],
  "Panter":["Panter","eldiven","altin"],"Duvar":["Duvar","duvar","yesil"],"Maestro":["Maestro","nota","mor"],"Golcü":["Golcü","gol","turuncu"]};
function rzKupalar(pid){const g={};let T=[];try{T=trophiesOf(pid)}catch(_){}
  for(const[,t,n]of T){const x=t===CUP_SAMP?["Yelek Kupası","kupa2","altin"]:t===CUP_MAD?["Kupa Madalyası","madalya","turuncu"]:RZ_KUPA[t]||[t,"madalya","altin"];(g[x[0]]=g[x[0]]||{ad:x[0],ic:x[1],r:x[2],ss:[]}).ss.push(n)}
  return Object.values(g)}
// madalya: düz daire, ince halka = seviye, kazanılınca rozet renginde yumuşak ışık
function rzMad(d,on,v,t,cls){const p=on?100:Math.max(0,Math.min(100,Math.round(v/t*100)));
  return `<span class="yr-m${on?" on":""}${cls?" "+cls:""}" style="--c:${RZR[d.r]};--p:${p}"><i>${rzSvg(d.ic,24)}</i></span>`}
const rzAlt=(d,x)=>x.on?(d.t===1?x.v+" kez":x.v+" "+d.b):x.t-x.v>0&&(x.v>0||x.t>1)?(x.t-x.v)+" kaldı":"";
function rzHucre(d,x,pid,sz){return `<button class="yr-h${x.on?" on":""}" data-act="rzSec" data-v="${d.k}" style="--c:${RZR[d.r]}">${rzMad(d,x.on,x.v,x.t)}<b>${esc(d.ad)}</b><small>${rzAlt(d,x)}</small></button>`}
// yeni rozet (yalnız kendine): son biten maçın sezonunda kazanılıp görülmeyenler; ilk açılışta mevcutlar görülmüş sayılır
function rzYeni(){const me=myPid();if(!me||S.fol)return[];const lm=lastFinM();if(!lm)return[];const sz=yrOf(lm);const o=rzHesap(me,sz);const on=RZL.filter(d=>o[d.k].on).map(d=>sz+":"+d.k);
  const kk="y_rzg_"+TID;let seen=null;try{seen=JSON.parse(LS.get(kk)||"null")}catch(_){}
  if(!Array.isArray(seen)){try{LS.set(kk,JSON.stringify(on))}catch(_){}return[]}
  return on.filter(k=>!seen.includes(k)).map(k=>RZL.find(d=>d.k===k.split(":")[1]))}
function rzGoruldu(keys){const kk="y_rzg_"+TID;let seen=[];try{seen=JSON.parse(LS.get(kk)||"[]")||[]}catch(_){}for(const k of keys)if(!seen.includes(k))seen.push(k);try{LS.set(kk,JSON.stringify(seen))}catch(_){}}
function rzHepsiGoruldu(pid){if(pid!==myPid())return;const L=[];for(const sz of rzSezonlar(pid)){const o=rzHesap(pid,sz);for(const d of RZL)if(o[d.k].on)L.push(sz+":"+d.k)}rzGoruldu(L)}
// son biten maçta kazandığın rozetler (Ana · maç sonu satırı, yalnız kendine)
function rzMacta(m){const me=myPid();if(!me||!m)return[];const inf=S.mInfo[m.id];if(!inf||!inf.pts||!inf.pts[me])return[];const sz=yrOf(m);const a=rzHesap(me,sz,m.id),b=rzHesap(me,sz);return RZL.filter(d=>b[d.k].on&&!a[d.k].on)}
// oyuncu sayfası: Başarılar kartı
function rzGiris(p){const K=rzKupalar(p.id);const kn=K.reduce((t,x)=>t+x.ss.length,0);let rn=0;const mini=[];
  for(const x of K)if(mini.length<4)mini.push(`<span class="yr-mini" style="--c:${RZR[x.r]}">${rzSvg(x.ic,14)}</span>`);
  for(const sz of rzSezonlar(p.id)){const o=rzHesap(p.id,sz);for(const d of RZL)if(o[d.k].on){rn++;if(mini.length<4)mini.push(`<span class="yr-mini" style="--c:${RZR[d.r]}">${rzSvg(d.ic,14)}</span>`)}}
  const alt=[kn?kn+" kupa":"",rn?rn+" rozet":""].filter(Boolean).join(" · ")||"Henüz yok";
  return `<button class="yr-gir" data-act="rzBas" data-v="1"><span class="yr-gir-t"><b>Başarılar</b><small>${alt}</small></span><span class="yr-gir-m">${mini.join("")}</span><span class="yr-gir-o" aria-hidden="true">${ynI("caret-right",16)}</span></button>`}
// Başarılar sayfası
function rzSayfa(p){const pid=p.id;const SZ=rzSezonlar(pid);const oyn=n=>fin().some(m=>yrOf(m)===n&&S.mInfo[m.id]&&S.mInfo[m.id].pts&&S.mInfo[m.id].pts[pid]);const sz=SZ.includes(+S.sheet.rzSz)?+S.sheet.rzSz:(SZ.find(oyn)||SZ[0]);const o=rzHesap(pid,sz);
  let h=ynUstBar("","Başarılar",'<span class="yn-yuv-bos"></span>','data-act="rzBas" data-v=""');
  h+=`<p class="yr-kim">${esc(shortName(p.name))}</p>`;
  const K=rzKupalar(pid);
  if(K.length)h+=ynEtiket("KUPALAR")+`<div class="yr-kg">${K.map(x=>`<div class="yr-ku" style="--c:${RZR[x.r]}">${rzMad({ic:x.ic,r:x.r},true,1,1,"yr-m-k")}<b>${x.ss.length>1?x.ss.length+"× ":""}${esc(x.ad)}</b><small>${x.ss.map(n=>n+". Sezon").join(", ")}</small></div>`).join("")}</div>`;
  const on=RZL.filter(d=>o[d.k].on).length;
  h+=`<h3 class="yn-et yr-et">ROZETLER<span class="num">${on} / ${RZL.length}</span></h3>`;
  if(SZ.length>1)h+=`<div class="yn-kap yr-kap" role="group" aria-label="Sezon">${SZ.map(n=>`<button class="${n===sz?"on":""}" data-act="rzSz" data-v="${n}" aria-pressed="${n===sz}">${n}. Sezon<small>${rzSay(pid,n)}</small></button>`).join("")}</div>`;
  const G=RZL.filter(d=>d.g==="genel"),S2=RZL.filter(d=>d.g==="saha");
  h+=ynEtiket("GENEL")+`<div class="yr-g">${G.map(d=>rzHucre(d,o[d.k])).join("")}</div>`;
  const M=["KL","DF","OS","FV"];
  h+=ynEtiket("MEVKİ")+`<div class="yr-g yr-gm">${M.map(g=>`<span class="yr-mt" style="--c:${RZR[RZ_GRR[g]]}">${RZ_GRP[g]}</span>`).join("")}${[0,1].map(i=>M.map(g=>{const d=RZL.filter(x=>x.g===g)[i];return rzHucre(d,o[d.k])}).join("")).join("")}</div>`;
  h+=ynEtiket("AKILLI SAHA")+`<div class="yr-g">${S2.map(d=>rzHucre(d,o[d.k])).join("")}</div>`;
  let alt="";const d=RZL.find(x=>x.k===S.sheet.rz);
  if(d){const x=o[d.k];const kac=asList().filter(q=>rzHesap(q.id,sz)[d.k].on).length;const p2=Math.round(Math.min(x.v,x.t)/x.t*100);
    const et=d.g==="genel"?"GENEL":d.g==="saha"?"AKILLI SAHA":"MEVKİ · "+RZ_GRP[d.g];
    alt=`<div class="yn-perde" data-act="rzSec" data-v=""></div><section class="yn-panel yr-d" role="dialog" aria-label="${esc(d.ad)}" style="--c:${RZR[d.r]}"><span class="yn-tut" aria-hidden="true"></span>${rzMad(d,x.on,x.v,x.t,"yr-m-b")}
      <span class="yr-d-et">${et}</span><h2>${esc(d.ad)}</h2><p class="yr-d-k">${esc(rzKos(d,sz))}</p>
      <div class="yr-d-c"><i style="width:${p2}%"></i></div><div class="yr-d-s"><b class="num">${Math.min(x.v,x.t)} / ${x.t}</b><span>${x.on?(x.v>x.t||d.t===1?rzAlt(d,x):"Kazanıldı"):(x.t-x.v)+" kaldı"}</span></div>
      <p class="yr-d-n">${sz}. Sezon · ${kac?"takımda "+kac+" kişide var":"takımda henüz kimsede yok"}</p></section>`}
  return {h,alt}}
// 20 Aralık · oyuncu sayfası A · Işıklı kartlar: renkli sayı kutuları, son 5 maç, reyting
function ynOyKut(L){const N=L.filter(x=>x.r.pts!=null);const g=L.reduce((t,x)=>t+(x.r.g||0),0),a=L.reduce((t,x)=>t+(x.r.a||0),0);
  const o={G:0,B:0,M:0};L.forEach(x=>{if(o[x.r.res]!=null)o[x.r.res]++});const n=L.length;
  const k=(t,v,alt,r)=>`<div class="yn-kt yo-kt yn-kt-${r}"><small>${t}</small><b class="num">${v}</b><span>${alt}</span></div>`;
  return `<div class="yo-ktg">${k("Maç",n,n?`${o.G}G · ${o.B}B · ${o.M}M`:"","yesil")}${k("Gol",g,n?"maç başı "+fN(g/n):"","turuncu")}${k("Asist",a,n?"maç başı "+fN(a/n):"","mor")}${k("Ort. not",N.length?fN(N.reduce((t,x)=>t+x.r.pts,0)/N.length):"–",N.length?"en iyi "+fN(Math.max(...N.map(x=>x.r.pts))):"","altin")}</div>`}
function ynOyIst(p,L,kar,H){if(L.length||kar)return ynOyKut(L);
  // sezonun ilk maçı oynanmadı: geçen sezon
  let h="";
  const py=curYr()-1;const E=py>=1?H.filter(x=>yrOf(x.m)===py):[];
  return h+(E.length?ynEtiket("GEÇEN SEZON")+ynOyKut(E):ynOyKut(L))}
function ynOyAlt(p,L){if(!L.length)return"";let h="";
  // son 5 maç: sonuç rengi, not, skor, tarih; maçın adamı yıldızlı
  const SM=L.slice(-5).reverse();
  h+=ynEtiket("SON 5 MAÇ")+`<div class="yo-fs">${SM.map(x=>{const m=x.m;const A=plOf(m,"A").includes(p.id);const us=A?m.score_a:m.score_b,th=A?m.score_b:m.score_a;const r=x.r.res||"B";const mo=(S.mInfo[m.id]||{}).motm===p.id;const d=parseYmd(m.date);
    return `<button class="yo-f yo-f-${r}" data-act="viewm" data-id="${esc(m.id)}" aria-label="${esc(ynGun(m))}">${mo?`<i class="yo-f-y" aria-label="Maçın adamı">${ynI("star",11)}</i>`:""}<b class="num">${x.r.pts!=null?fN(x.r.pts):"–"}</b><span class="num">${us!=null?us+"–"+th:""}</span><small>${d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)}</small></button>`}).join("")}</div>`;
  // kart reytingi: maç maç değişim
  const R=L.filter(x=>isFinite(x.gx));
  if(R.length>=2){const V=[R[0].gx-(R[0].d||0),...R.map(x=>x.gx)];const lo=Math.min(...V)-.2,hi=Math.max(...V)+.2;const W=160,Hh=60;
    const pt=V.map((v,i)=>[(i*W/(V.length-1)).toFixed(1),(Hh-(v-lo)/(hi-lo)*Hh).toFixed(1)]);const dd=Math.round((V[V.length-1]-V[0])*10)/10;const ls=pt[pt.length-1];
    const cur=(Math.floor((+genOf(p.id)||ovrOf(p.id))*10+1e-9)/10).toFixed(1).replace(".",",");
    h+=`<section class="yn-kt yn-kt-mor yo-rt"><span class="yo-rt-s"><small>Kart Reytingi</small><b class="num">${cur}${dd?`<em class="${dd>0?"up":"dn"}">${dd>0?"▲":"▼"} ${fN(Math.abs(dd))}</em>`:""}</b><span>${R.length} maçta</span></span>
      <svg viewBox="-6 -6 ${W+12} ${Hh+12}" aria-hidden="true"><path class="yo-rt-a" d="M${pt.map(q=>q.join(" ")).join("L")}L${W} ${Hh}L0 ${Hh}Z"/><path class="yo-rt-c" d="M${pt.map(q=>q.join(" ")).join("L")}"/><circle cx="${ls[0]}" cy="${ls[1]}" r="4.5"/></svg></section>`}
  return h}


/* ---- Maç sayfası (S.view): önizleme, bitti, notlar, diziliş, özet ---- */
// sahadaki kısa ad: aynı ada sahip iki oyuncu varsa soyadının baş harfi de yazar (Ahmet Ö. / Ahmet G.)
function sahaAd(ids){const AD={};const f=id=>firstName(shortName(nameOf(id)));ids.forEach(id=>{const a=f(id);AD[a]=(AD[a]||0)+1});return id=>AD[f(id)]>1?shortName(nameOf(id)):f(id)}
function ynSahaCiz(m,yuk){// iki yarı saha: A altta, B üstte; FORMS dizilişi yoksa satır satır
  const inf=S.mInfo[m.id]||{pts:{}};const me=myPid();const hat=k=>{const f=FORMS[k==="A"?m.form_a:m.form_b]||FORMS["2-3-1"];return new Set(f.slots.map(s=>ynSira3(s[1]))).size};const cok=Math.max(hat("A"),hat("B"));const H=yuk||(cok>4?96+cok*2*70:660);const bit=m.state==="bitti"&&m.score_a!=null;
  const kisa=sahaAd(plAll(m));
  const tok=(id,x,y,k)=>{const v=bit&&inf.pts[id]?fN(inf.pts[id].pts):ovrOf(id);const cap=(k==="A"?m.cap_a:m.cap_b)===id;
    let sv="bro";try{sv=fcSev(ovrOf(id))}catch(_){}// halka rengi: kartın seviyesi
    return `<button class="yn-tk yn-tkh sv-${sv} yn-tk-${k}${id===me?" ben":""}" style="left:${x}%;top:${y}px" data-act="open" data-id="${esc(id)}" aria-label="${esc(nameOf(id))}${cap?", kaptan":""}">${ynFoto(id,"yn-tk-f")}<span class="num yn-tk-r">${v}</span><b>${esc(kisa(id))}</b>${cap?"<i>K</i>":""}</button>`};
  let o="";for(const k of ["A","B"]){const f=FORMS[k==="A"?m.form_a:m.form_b]||FORMS["2-3-1"];const L=lineupOf(m,k).filter(Boolean);const ids=L.length?L:plOf(m,k);
    const R=ynHatlar(ids.map((_,i)=>f.slots[i]?f.slots[i][1]:54));ids.forEach((id,i)=>{const sl=f.slots[i],x=sl?6+sl[0]*.88:50,r=R[i];const half=(H-40)/2;const y=k==="A"?20+half+(1-r)*(half-80)+4:20+r*(half-80);o+=tok(id,x,y,k)})}
  return `<div class="yn-saha yn-sahah" style="height:${H}px"><svg aria-hidden="true" viewBox="0 0 350 ${H}" preserveAspectRatio="none"><rect x="12" y="12" width="326" height="${H-24}" rx="18"/><path d="M12 ${H/2}h326"/><circle cx="175" cy="${H/2}" r="42"/><path d="M110 12v44h130V12M110 ${H-12}v-44h130v44"/></svg>${bit?"":`<b class="yn-sht b">${esc(nmOf(m,"B"))}</b><b class="yn-sht a">${esc(nmOf(m,"A"))}</b>`}${o}</div>`}
function ynMacVar(){const m=S.matches.find(x=>x.id===S.view);return m&&!isExt(m)&&!m.archived?m:null}
// dizilişte satır yüksekliği: kale 0, savunma 1, ön libero 1,5, orta saha 2, on numara 2,5, forvet 3
// bir takımın hatları kale ile en öndeki hat arasına eşit dağılır (0-1): ön libero ve on numaralı dizilişlerde alt alta oyuncular binmez; dört hatlı dizilişte yerler aynı
function ynHatlar(Y){const R=Y.map(ynSira3),u=[...new Set(R)].sort((a,b)=>a-b),n=u.length-1;return R.map(r=>n<1?r/3:u.indexOf(r)/n*u[n]/3)}
function ynSira3(y){const P=[[7,0],[24,1],[38,1.5],[54,2],[69,2.5],[85,3]];if(y<=7)return 0;if(y>=85)return 3;for(let i=1;i<P.length;i++)if(y<=P[i][0]){const[a,ra]=P[i-1],[b,rb]=P[i];return ra+(rb-ra)*(y-a)/(b-a)}return 2}
function ynMacGeri(){return 'data-act="zGeri"'}
// kadro açıklanınca maç sayfası doğrudan diziliştir (22 Aralık, Mihraç: "aradaki ekrana gerek yok")
function ynMacOnce(m){
  if(m.state!=="kayit")return `<div class="yn">${ynUstBar(esc(nmOf(m,"A"))+" – "+esc(nmOf(m,"B")),"Kadrolar ve diziliş","",ynMacGeri())}${ynSahaCiz(m)}${ynDock(false)}</div>`;
  const d=parseYmd(m.date);const cx=cupOfM(m);
  return `<div class="yn">${ynUstBar(esc([cx?"Kupa "+CUP_RN[cx.n.r]:"",ynKalan(matchTs(m))].filter(Boolean).join(" · ")),esc(GUNLER[d.getDay()]+" "+String(m.time||"21:00").slice(0,5)),"",ynMacGeri())}${kdAcik(m)?`<section class="yn-m3 yn-mt">${ynKadroBek(m)}</section>`:`<div class="yn-bos">Kadro Kuruluyor</div>`}${S.admin?`<button class="yn-buyuk" data-act="tab" data-tab="yonet">Maçı Yönet</button>`:""}${ynDock(false)}</div>`}
function ynMacBitti(m,F){const inf=S.mInfo[m.id]||{pts:{},totw:[]};const stt=m.stats||{};const me=myPid();const sa=+m.score_a||0,sb=+m.score_b||0;
  const wk=(()=>{const L=fin().filter(x=>yrOf(x)===yrOf(m));const i=L.findIndex(x=>x.id===m.id);return i>=0?(i+1)+". hafta · ":""})();
  let h=`<div class="yn">${ynUstBar(wk+esc(ynGun(m)),"Maç bitti","",ynMacGeri())}`;
  {const hc=ynHc(m);if(hc){const d=parseYmd(m.date);h+=`<div class="yn-hcw">${hc}<small>${esc(GUNLER[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()])}</small></div>`}}
  h+=`<section class="yn-skor yn-skor-y"><div><b>${esc(nmOf(m,"A"))}</b></div><span class="num">${sa}<i>–</i>${sb}</span><div><b>${esc(nmOf(m,"B"))}</b></div></section>`;
  // 21 Aralık (Mihraç): biten maç sayfasında oylama kartı yok (oy Ana'daki Sıra sende kartından verilir); oylama ve saha verisi bitene kadar her sekmede "Sonuçlar bekleniyor"
  const bek=vOpen(m)||trkWait(m);
  // sekmeler: Özet, Olaylar, Notlar, Kadro (aynı sayfada değişir)
  const th=trkHas(m);const k=["ist","notlar","kadro"].includes(S.f.ynMt)||(S.f.ynMt==="saha"&&th)?S.f.ynMt:"";const sk=(v,t)=>[v,t,`data-act="yn" data-k="ynMt" data-v="${v}"`];
  h+=`<div class="yn-mtab${th?" n5":""}">${ynSekme([sk("","Özet"),sk("ist","Olaylar"),...(th?[sk("saha","Saha")]:[]),sk("notlar","Notlar"),sk("kadro","Kadro")],k,"Maç Bölümleri")}</div>`;
  if(bek)h+=`<div class="yn-bos yn-bek">Sonuçlar Bekleniyor</div>`;
  else if(k)h+=ynMacAlt(m,k);
  else{h+=ynOdulKart(m,inf);
    const r=me&&inf.pts[me];if(r&&isFinite(r.pts)){const x=((S.stats[me]||{}).hist||[]).find(q=>q.kind==="oynadi"&&q.m&&q.m.id===m.id);
      h+=`<button class="yn-sen" ${m.vsum?`data-act="oySonuc" data-id="${esc(m.id)}"`:`data-act="open" data-id="${esc(me)}"`}>${ynFoto(me)}<b>Senin Maçın</b><small>not</small><em class="num">${fN(r.pts)}</em>${x&&isFinite(x.d)?`<small>kart</small><em class="num ${x.d>0?"up":x.d<0?"dn":""}">${x.d>0?"+":x.d<0?"−":""}${fA(x.d).replace(/^[-−+]/,"")}</em>`:""}</button>`}
    if(inf.totw&&inf.totw.length)h+=ynHtwSerit(m,inf);
    if(S.admin&&m.state==="bitti"&&m.score_a!=null){const pl=plAll(m);const scorers=pl.filter(id=>(+stt[id]?.g||0)>0);const o=(list,cur)=>`<option value="">Seçilmedi</option>`+list.map(id=>`<option value="${esc(id)}"${cur===id?" selected":""}>${esc(nameOf(id))}</option>`).join("");
      h+=`<details class="yn-elle"><summary><span>Ödülleri Elle Düzelt</span><small>yönetici${YN_IC.ok}</small></summary><div class="yn-iki"><label class="yn-alan"><span>Haftanın Golü</span><select data-act-change="awR" data-k="gol" data-m="${esc(m.id)}">${o(scorers,m.gol_id||"")}</select></label><label class="yn-alan"><span>Haftanın Fiyaskosu</span><select data-act-change="awR" data-k="fiy" data-m="${esc(m.id)}">${o(pl,m.fiy_id||"")}</select></label></div></details>`}}
  const i=F.indexOf(m);h+=`<div class="yn-iki2 yn-mt">${F[i+1]?`<button class="yn-d yn-d-gri" data-act="viewm" data-id="${esc(F[i+1].id)}">‹ Önceki maç</button>`:"<span></span>"}${F[i-1]?`<button class="yn-d yn-d-gri" data-act="viewm" data-id="${esc(F[i-1].id)}">Sonraki maç ›</button>`:""}</div>`;
  return h+ynDock(false)+`</div>`}
const ynKapi=(t,s,at)=>`<button class="yn-her-s yn-her-k" ${at}><span>${t}</span><small>${s||""}${YN_IC.ok}</small></button>`;
function ynMacAlt(m,k){const inf=S.mInfo[m.id]||{pts:{},totw:[]};const stt=m.stats||{};const me=myPid();
  if(k==="notlar"){const L=Object.entries(inf.pts||{}).filter(([id,r])=>r&&realP(id)&&isFinite(r.pts)).sort((a,b)=>b[1].pts-a[1].pts);
    let h=(m.vsum?ynKapi("Oylama Sonucu",m.vsum._n?m.vsum._n+" oy":"",`data-act="oySonuc" data-id="${esc(m.id)}"`):"")+`<div class="yn-nth"><span></span><span>KART</span><span>NOT</span></div>`;
    h+=L.map(([id,r],i)=>{const x=((S.stats[id]||{}).hist||[]).find(q=>q.kind==="oynadi"&&q.m&&q.m.id===m.id);const d=x&&isFinite(x.d)?x.d:0;
      const alt=[+r.g?r.g+" gol":"",+r.a?r.a+" asist":"",inf.motm===id?"maçın adamı":"",inf.fiy===id?"fiyasko":""].filter(Boolean).join(" · ");
      return `<button class="yn-os yn-nt${id===me?" ben":""}" data-act="open" data-id="${esc(id)}"><span class="yn-os-k num">${i+1}</span>${ynFoto(id)}<span class="yn-os-n"><b>${esc(shortName(nameOf(id)))}</b>${alt?`<small>${esc(alt)}</small>`:""}</span><em class="num ${d>0?"up":d<0?"dn":""}">${d>0?"+":d<0?"−":""}${d?fA(d).replace(/^[-−]/,""):"0"}</em><b class="yn-os-v num">${fN(r.pts)}</b></button>`}).join("");
    if(oyYok(m))h+=`<p class="yn-not">Oylama yapılmadı; notlar maç verisinden.</p>`;return h}
  if(k==="saha")return ynSaha(m);
  // yedek bölümü yok: maça yalnız as oyuncular gidiyor (Mihraç, 20 Aralık)
  if(k==="kadro")return ynSahaCiz(m);
  // istatistikler: takım takım, katkı yapan oyuncular (sırasız; yönetici olayları maçtan sonra karışık giriyor)
  let h="";
  const E=eventsFrom(m);const pk={},og={};E.forEach(e=>{if(e.t==="g"&&e.pk)pk[e.g]=(pk[e.g]||0)+1;if(e.t==="og")og[e.p]=(og[e.p]||0)+1});
  // olay simgeleri (Mihraç'ın seçimi): G gol (turuncu), P penaltı golü (sarı), A asist, KK kendi kalesine (kırmızı, rakip takımda), PK+ kurtardı, PK- kaçırdı, PK! yaptırdı, ÇİZ çizgiden çıkardı
  const U=new Set();const EV=(k,n,r)=>(U.add(k),`<span class="yn-ev" style="--ev:${r}"><i>${k}</i>${n}</span>`);const EXT=[["ps","PK+","#7BE0B0"],["pm","PK-","#A9AEC6"],["pen","PK!","#F28AC5"],["cl","ÇİZ","#5CC8FF"]];
  const ort=sd=>{const V=plOf(m,sd).map(id=>inf.pts[id]?.pts).filter(v=>v!=null&&isFinite(v));return V.length?V.reduce((q,v)=>q+v,0)/V.length:null};
  for(const sd of ["A","B"]){const sk=sd==="A"?+m.score_a||0:+m.score_b||0;const on=ort(sd);const rv=sd==="A"?"B":"A";
    const L=plOf(m,sd).filter(id=>P(id)).map(id=>{const t=stt[id]||{};const c=[];const p=pk[id]||0,g=Math.max(0,(+t.g||0)-p);
      if(g)c.push(EV("G",g,"#FF8A5C"));if(p)c.push(EV("P",p,"#FFD166"));if(+t.a)c.push(EV("A",+t.a,"#C9CCFF"));for(const[k,l,r]of EXT)if(+t[k])c.push(EV(l,+t[k],r));
      return {id,c,g:(+t.g||0),a:+t.a||0}}).filter(x=>x.c.length);
    // kendi kalesine: gol bu takıma yazılır, oyuncu rakip takımdan
    plOf(m,rv).filter(id=>og[id]).forEach(id=>L.push({id,c:[EV("KK",og[id],"#FF6B6B")],g:0,a:0,rk:1}));
    L.sort((x,y)=>(x.rk||0)-(y.rk||0)||y.g-x.g||y.a-x.a||y.c.length-x.c.length);
    h+=`<section class="yn-tt yn-tt-${sd.toLowerCase()}"><header><i class="yn-nk-${sd.toLowerCase()}"></i><b>${esc(nmOf(m,sd))}</b>${on!=null?`<small>ort. not <b class="num">${fN(Math.round(on*10)/10)}</b></small>`:""}<span class="num">${sk} gol</span></header>${L.length?L.map(x=>`<button data-act="open" data-id="${esc(x.id)}"${x.rk?' class="rk"':""}>${ynFoto(x.id)}<b>${esc(shortName(nameOf(x.id)))}${x.rk?"<em>rakip</em>":""}</b><span class="yn-tcs">${x.c.join("")}</span></button>`).join(""):`<p>Kayıtlı katkı yok</p>`}</section>`}
  {const T=[["G","gol","#FF8A5C"],["P","penaltı golü","#FFD166"],["A","asist","#C9CCFF"],["KK","kendi kalesine","#FF6B6B"],["PK+","kurtardı","#7BE0B0"],["PK-","kaçırdı","#A9AEC6"],["PK!","penaltı yaptırdı","#F28AC5"],["ÇİZ","çizgiden çıkardı","#5CC8FF"]];
    const T2=T.filter(x=>U.has(x[0]));if(T2.length)h+=`<div class="yn-evl">${T2.map(([k,l,r])=>`<span><span class="yn-ev" style="--ev:${r}"><i>${k}</i></span>${l}</span>`).join("")}</div>`}
  return h}
// Saha sekmesi (Akıllı Saha verisi girilen maçlarda): maçın en'leri + takım karşılaştırması; 20 Ara: yalnız koşu, pas, top kapma, pas arası
function ynSaha(m){const pl=plAll(m).filter(id=>P(id));
  const EN=[["km","En Çok Koşan","km"],["ps","En İyi Pasör","pas"],["tk","En Çok Top Kapan",""],["pa","En Çok Pas Arası",""]].map(([k,l,u])=>{const o=trkEn(m,k);return o?{l,o,v:trkEnV(m,k,o)+(u?" "+u:"")}:null}).filter(Boolean);
  let h="";if(EN.length)h+=ynEtiket("MAÇIN EN'LERİ")+`<div class="yn-sen4">${EN.map(x=>`<button data-act="open" data-id="${esc(x.o.id)}">${x.o.ids.length>1?`<span class="yn-foto yn-ikf">${x.o.ids.slice(0,2).map(i=>ynFoto(i)).join("")}</span>`:ynFoto(x.o.id)}<span><small>${x.l}</small><b>${esc(trkEnAd(x.o,i=>shortName(nameOf(i))))}</b><em class="num">${x.v}</em></span></button>`).join("")}</div>`;
  const R=[["km","Koşu (km)"],["ac","İsabetli Pas"],["tk","Top Kapma"],["pa","Pas Arası"]].map(([k,l])=>{const a=trkSum(m,"A",k),b=trkSum(m,"B",k);return a==null&&b==null?null:[k,l,a||0,b||0]}).filter(Boolean);
  if(R.length)h+=ynEtiket(`TAKIMLAR <span class="yn-et-s">AKILLI SAHA</span>`)+`<section class="yn-sk"><div class="yn-skh"><span><i class="yn-nk-a"></i>${esc(nmOf(m,"A"))}</span><span>${esc(nmOf(m,"B"))}<i class="yn-nk-b"></i></span></div>${R.map(([k,l,a,b])=>{const t=Math.max(a,b)||1;
    return `<div class="yn-skr"><b class="num${a>b?" on":""}">${fTrk(k,a)}</b><span>${l}</span><b class="num${b>a?" on":""}">${fTrk(k,b)}</b><div class="yn-skb"><i style="width:${a/t*100}%"></i><i style="width:${b/t*100}%"></i></div></div>`}).join("")}</section>`;
  const n=plAll(m).filter(id=>trkOf(m,id)).length;if(n<plAll(m).length)h+=`<p class="yn-not">${n} / ${plAll(m).length} oyuncu girildi</p>`;
  return h}
// Maç bitti: üç ödül, İstatistik ekranındaki kral kartlarına benzer (oylamadan gelir; yalnız gösterim)
function ynOdulKart(m,inf){const vs=m.vsum||{};const stt=m.stats||{};const nt=id=>inf.pts&&inf.pts[id]&&isFinite(inf.pts[id].pts)?fN(inf.pts[id].pts):"";
  const gv=id=>vs._gol===id&&+vs._golN?[String(vs._golN),"oy"]:+stt[id]?.g?[String(stt[id].g),"gol"]:["",""];
  const L=[["Maçın Adamı",inf.motm,"yesil",id=>[nt(id),"not"]],["Haftanın Golü",inf.gol,"turuncu",gv],["Haftanın Fiyaskosu",inf.fiy,"kirmizi",id=>[nt(id),"not"]]].filter(x=>x[1]&&P(x[1]));
  if(!L.length)return"";const n=+vs._n||0;
  return ynEtiket(`ÖDÜLLER${m.vsum&&!oyYok(m)&&n?` <span class="yn-et-s">OYLAMADAN · ${n} OY</span>`:""}`)+`<div class="yn-ktg yn-kog n${L.length}">${L.map(([t,id,renk,fv])=>{const[v,u]=fv(id);
    return `<button class="yn-kt yn-ko yn-kt-${renk}" data-act="open" data-id="${esc(id)}"><small>${t}</small><b class="num">${v||"–"}${v&&u?`<i>${u}</i>`:""}</b>${ynFoto(id,"yn-kt-f")}<span class="yn-kt-n">${esc(shortName(nameOf(id)))}</span></button>`}).join("")}</div>`}
// Maç bitti: haftanın takımı tek şerit (foto + seviye halkası, rozette maç notu, yalnız maçın adamında yıldız)
function ynHtwSerit(m,inf){const T=inf.totw||[];if(!T.length)return"";const me=myPid();const nA=T.filter(id=>sideOf(m,id)==="A").length;
  return ynEtiket(`HAFTANIN TAKIMI <span class="yn-et-s"><i class="yn-nk-a"></i>${nA}<i class="yn-nk-b"></i>${T.length-nA}</span>`)+`<div class="yn-hts" style="grid-template-columns:repeat(${T.length},minmax(0,1fr))">${T.map(id=>{const v=inf.pts[id]?.pts;let sv="bro";try{sv=fcSev(ovrOf(id))}catch(_){}
    return `<button class="yn-ht sv-${sv}${id===me?" ben":""}" data-act="open" data-id="${esc(id)}" aria-label="${esc(nameOf(id))}${inf.motm===id?", maçın adamı":""}">${ynFoto(id,"yn-ht-f")}<span class="num yn-ht-r">${v!=null&&isFinite(v)?fN(v):""}</span><b>${esc(firstName(shortName(nameOf(id))))}</b>${inf.motm===id?`<em class="yn-ht-y">${YN_YILDIZ}</em>`:""}</button>`}).join("")}</div>`}
// haftanın takımı sahası: "Dizilişi sahada gör" ile aynı oyuncu görünümü; yalnız maçın adamında yıldız
const YN_YILDIZ='<svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
function ynHtwSaha(m,H){const inf=S.mInfo[m.id]||{pts:{}};const T=inf.totw||[];const sl=T.slot||{};const me=myPid();const f=FORMS[T.form]||FORMS["2-3-1"];
  const bosY={};f.slots.forEach((q,i)=>(bosY[q[2]]=bosY[q[2]]||[]).push(i));const kul=new Set();let o="";
  T.forEach((id,i)=>{const r0=sl[id]||"OS";let si=(bosY[r0]||[]).find(k=>!kul.has(k));if(si==null)si=f.slots.findIndex((_,k)=>!kul.has(k));if(si!=null&&si>=0)kul.add(si);const q=si!=null&&si>=0?f.slots[si]:null;
    const x=q?6+q[0]*.88:50,yy=q?q[1]:54;const r=ynSira3(yy)/3;const y=28+(1-r)*(H-130);const v=inf.pts[id]?.pts;let sv="bro";try{sv=fcSev(ovrOf(id))}catch(_){}
    o+=`<button class="yn-tk yn-tkh sv-${sv}${id===me?" ben":""}" style="left:${x}%;top:${y}px" data-act="open" data-id="${esc(id)}" aria-label="${esc(nameOf(id))}${inf.motm===id?", maçın adamı":""}">${ynFoto(id,"yn-tk-f")}<span class="num yn-tk-r">${v!=null&&isFinite(v)?fN(v):ovrOf(id)}</span><b>${esc(firstName(shortName(nameOf(id))))}</b>${inf.motm===id?`<em class="yn-tk-y">${YN_YILDIZ}</em>`:""}</button>`});
  return `<div class="yn-saha" style="height:${H}px"><svg aria-hidden="true" viewBox="0 0 350 ${H}" preserveAspectRatio="none"><rect x="12" y="12" width="326" height="${H-24}" rx="18"/><path d="M12 ${H/2}h326"/><circle cx="175" cy="${H/2}" r="42"/><path d="M110 12v44h130V12M110 ${H-12}v-44h130v44"/></svg>${o}</div>`}
function ynHtw(m){const inf=S.mInfo[m.id]||{pts:{}};const T=inf.totw||[];const nA=T.filter(id=>sideOf(m,id)==="A").length;
  let h=`<div class="yn">${ynUstBar(esc(ynGun(m)),"Haftanın takımı","",'data-act="htwOpen" data-id=""')}`;
  if(!T.length)return h+`<div class="yn-bos">Haftanın Takımı Yok</div>${ynDock(false)}</div>`;
  h+=`<div class="yn-htwu"><span><i class="yn-nk-a"></i>${nA} ${esc(nmOf(m,"A"))}</span><span><i class="yn-nk-b"></i>${T.length-nA} ${esc(nmOf(m,"B"))}</span></div>`;
  return h+ynHtwSaha(m,620)+ynDock(false)+`</div>`}
function ynMacSayfa(){const F=[...fin(),...extFin()].filter(inYr).sort((a,b)=>matchTs(b)-matchTs(a));if(S.f.ynMtV!==S.view){S.f.ynMtV=S.view;S.f.ynMt=""}
  const vm=F.find(m=>m.id===S.view);const m=vm||S.matches.find(x=>x.id===S.view&&!x.archived&&!isExt(x));if(!m)return null;
  return inM(m,()=>{if(vm&&S.f.htw===vm.id)return ynHtw(vm);return vm?ynMacBitti(vm,F):(m.state==="bitti"?ynMacBitti(m,[m]):ynMacOnce(m))})}

/* ---- Oylama penceresi: oyuncu oyuncu, sonra maçın adamı ve fiyasko ---- */
function ynOy(){const m=S.matches.find(x=>x.id===S.sheet.mid);const vt=S.f.vt;if(!m||!vt)return"";const me=vt.voter;const v=vt.v;const all=voteList(m,me);
  const n1=all.filter(id=>v[id]===1).length,n4=all.filter(id=>v[id]===4).length,dn=all.filter(id=>v[id]).length;
  if(!(vt.i>=0&&vt.i<all.length))vt.i=0;const son=!!vt.son&&dn===all.length;const ust=me===myPid()?"Takımını Oyla":esc(shortName(nameOf(me)))+" adına oyla";
  const ilerle=(a,b)=>`<div class="yn-ilr" style="--n:${b}">${[...Array(b)].map((_,i)=>`<i class="${i<a?"on":""}"></i>`).join("")}</div>`;
  if(son){const c1=all.filter(id=>v[id]===1),c4=all.filter(id=>v[id]===4);if(vt.motm&&!c1.includes(vt.motm))vt.motm="";if(vt.fiy&&!c4.includes(vt.fiy))vt.fiy="";
    const GL=vGolcu(m,me);if(vt.gol&&!GL.includes(vt.gol))vt.gol="";const nA=GL.length?3:2;
    const sa=vt.sa===2&&GL.length&&vt.motm&&vt.fiy?2:vt.sa>=1&&vt.motm?1:0;vt.sa=sa;const hazir=vt.motm&&vt.fiy&&(!GL.length||vt.gol);const son2=sa===nA-1;
    if(sa===2){let h=ynUstBar(ust,`3 / 3`,'<span class="yn-yuv-bos"></span>','data-act="vBack"')+`<h2 class="yn-soru">Haftanın Golü Kimin?</h2>`;
      h+=GL.map(id=>{const on=vt.gol===id;const g=+((m.stats||{})[id]||{}).g||0;return `<button class="yn-sec${on?" on":""}" data-act="vGol" data-p="${esc(id)}" aria-pressed="${on}"><span><b>${esc(shortName(nameOf(id)))}</b><small>${g} gol</small>${on?"<em>SEÇTİN</em>":""}</span>${ynFoto(id,"yn-sec-f")}</button>`}).join("");
      h+=`<div class="yn-alt-sabit"><button class="yn-buyuk yn-buyuk-ak" data-act="vSend"${hazir?"":" disabled"}>Oyları Gönder</button></div>`;
      return `<div class="yn yn-pen yn-oy">${h}</div>`}
    const L=sa?c4:c1;const sec=sa?vt.fiy:vt.motm;
    let h=ynUstBar(ust,`${sa+1} / ${nA}`,'<span class="yn-yuv-bos"></span>','data-act="vBack"')+`<h2 class="yn-soru">${sa?"Fiyasko Kim?":"Maçın Adamı Kim?"}</h2>`;
    h+=L.length?L.map(id=>{const on=sec===id;const p=P(id);return `<button class="yn-sec${on?" on":""}" data-act="${sa?"vFiy":"vMotm"}" data-p="${esc(id)}" aria-pressed="${on}"><span><b>${esc(shortName(nameOf(id)))}</b><small>${esc(p&&!p.guest?(EPOS[eposOf(p)]?.[1]||""):"Misafir")}</small>${on?"<em>SEÇTİN</em>":""}</span>${ynFoto(id,"yn-sec-f")}</button>`}).join(""):`<div class="yn-bos">${sa?"Kötü Verdiğin Kimse Yok":"Çok İyi Verdiğin Kimse Yok"}</div><button class="yn-buyuk yn-buyuk-koyu" data-act="vBack">Geri Dön</button>`;
    h+=`<div class="yn-alt-sabit">${son2?`<button class="yn-buyuk yn-buyuk-ak" data-act="vSend"${hazir?"":" disabled"}>Oyları Gönder</button>`:`<button class="yn-buyuk yn-buyuk-ak" data-act="vSa" data-v="${sa+1}"${sec?"":" disabled"}>Devam</button>`}</div>`;
    return `<div class="yn yn-pen yn-oy">${h}</div>`}
  const id=all[vt.i];const p=P(id);const side=plOf(m,"A").includes(id)?"A":"B";const cur=v[id];const o=(m.stats||{})[id]||{};
  const bil=[p&&!p.guest?(EPOS[eposOf(p)]?.[1]||""):"Misafir",TEAM[side],+o.g?o.g+" gol":"",+o.a?o.a+" asist":""].filter(Boolean).slice(0,3);
  let h=ynUstBar(ust,`${vt.i+1} / ${all.length}`,'<span class="yn-yuv-bos"></span>','data-act="close" aria-label="Kapat"').replace(String(YN_GERI),ynI("x",20)).replace('aria-label="Geri"','')+ilerle(dn,all.length);
  h+=`<section class="yn-oyk yn-oyk-oy"><div class="yn-kart-u"><span><b class="yn-oy-ad">${esc(shortName(nameOf(id)))}</b><small class="yn-oy-alt">${esc(bil.join(" · "))}</small></span></div>${ynFoto(id,"yn-kart-f")}</section>`;
  h+=`<div class="yn-oyd" role="group" aria-label="${esc(firstName(nameOf(id)))} nasıldı">${[1,2,3,4].map(k=>{const on=cur===k;const dol=!on&&((k===1&&n1>=3)||(k===4&&n4>=3));return `<button class="yn-oyd-${k}${on?" on":""}"${dol?" disabled":""} data-act="vPick" data-p="${esc(id)}" data-v="${k}" aria-pressed="${on}">${VL[k-1]}</button>`}).join("")}</div>`;
  h+=`<div class="yn-oyn"><button data-act="vBack"${vt.i===0?" disabled":""}>← Önceki</button>${cur?`<button data-act="vNext">${dn===all.length?"Son adım →":"Sonraki →"}</button>`:""}</div>`;
  return `<div class="yn yn-pen yn-oy">${h}</div>`}
function ynOySonuc(){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!m)return"";
  if(!m.vsum)return `<div class="yn yn-pen">${ynUstBar("","Oylama",'<span class="yn-yuv-bos"></span>','data-act="close"')}<div class="yn-bos">Sonuçlar Oylama Kapanınca Görünür</div></div>`;
  return inM(m,()=>{const vs=m.vsum||{};const inf=S.mInfo[m.id]||{pts:{}};const me=myPid();const oy0=oyYok(m);
    const L=Object.entries(inf.pts||{}).filter(([id,r])=>r&&realP(id)&&isFinite(r.pts));const has=id=>id&&inf.pts&&inf.pts[id]&&P(id);const cur=has(S.sheet.sel)?S.sheet.sel:has(me)?me:(L.sort((a,b)=>b[1].pts-a[1].pts)[0]||[])[0];const r=cur&&inf.pts[cur];
    const mo=inf.motm&&P(inf.motm)?inf.motm:null,fy=inf.fiy&&P(inf.fiy)?inf.fiy:null,go=inf.gol&&P(inf.gol)?inf.gol:null;const n=vs._n||0;
    let h=ynUstBar(esc(ynGun(m))+(oy0?" · oylama yapılmadı":n?" · "+n+" oy":""),oy0?"Maç Notları":"Oylama Sonucu","",'data-act="close"');
    if(r){const x=((S.stats[cur]||{}).hist||[]).find(q=>q.kind==="oynadi"&&q.m&&q.m.id===m.id);const tak=L.length?L.reduce((t,[,q])=>t+q.pts,0)/L.length:null;const c=Array.isArray(vs[cur])&&!oy0?vs[cur]:null;
      h+=`<div class="yn-daire"><small>${cur===me?"Senin Notun":esc(shortName(nameOf(cur)))}</small><b class="num">${fN(r.pts)}</b>${tak!=null?`<span>takım ortalaması ${fN(tak)}</span>`:""}</div>`;
      if(x&&isFinite(x.d))h+=`<div class="yn-kd">Kartın <b class="${x.d>0?"up":x.d<0?"dn":""}">${x.d>0?"▲":x.d<0?"▼":"="} ${fA(x.d)}</b>${x.gx!=null?` <b class="num">${f1(x.gx)}</b>`:""}</div>`;
      if(c)h+=`<div class="yn-dag">${c.map((k,i)=>`<span class="q${i+1}"><b class="num">${k}</b><small>${VL[i]}</small></span>`).join("")}</div>`}
    if(mo)h+=`<button class="yn-oys" data-act="open" data-id="${esc(mo)}">${ykAv(photoOf(mo))}<span><small class="mo">MAÇIN ADAMI</small><b>${esc(shortName(nameOf(mo)))}</b></span>${vs._motm===mo&&vs._motmN?`<span class="yn-sag">${vs._motmN} oy</span>`:""}</button>`;
    if(go)h+=`<button class="yn-oys" data-act="open" data-id="${esc(go)}">${ykAv(photoOf(go))}<span><small class="go">HAFTANIN GOLÜ</small><b>${esc(shortName(nameOf(go)))}</b></span>${vs._gol===go&&vs._golN?`<span class="yn-sag">${vs._golN} oy</span>`:""}</button>`;
    if(fy)h+=`<button class="yn-oys" data-act="open" data-id="${esc(fy)}">${ykAv(photoOf(fy))}<span><small class="fy">HAFTANIN FİYASKOSU</small><b>${esc(shortName(nameOf(fy)))}</b></span>${vs._fiy===fy&&vs._fiyN?`<span class="yn-sag">${vs._fiyN} oy</span>`:""}</button>`;
    if(S.admin)h+=`<button class="yn-link yn-mt" data-act="vReopen" data-id="${esc(m.id)}">${S.f.vReopen===m.id?"Açmak İçin Tekrar Bas":"Oylamayı Yeniden Aç"}</button>`;
    h+=`<div class="yk-alt">${ykB(S.view===m.id?"Kapat":"Notlara Git",S.view===m.id?'data-act="close"':`data-act="viewm" data-id="${esc(m.id)}"`,"ana")}</div>`;
    return `<div class="yn yn-pen yk" style="--yk-alt:60px">${h}</div>`})}

// Oyuncu ekle (Ö3 · tek sayfa sade)
function ynEkle(){if(!S.admin)return"";const f=S.f.ap||(S.f.ap={name:"",pos:"Orta saha",epos:"MO",alt:"",yedek:"",attrs:{}});const g=EPOS[f.epos][0];
  const o=baseOf({pos:f.pos,epos:f.epos,attrs:f.attrs});
  const alts=[["","Yok"],...EPOS_KEYS.filter(k=>k!==f.epos).map(k=>[k,EPOS[k][1]])];
  let h=ynUstBar("","Oyuncu Ekle","",'data-act="close"')+`<form data-form="addPlayer" class="yk-ekle">`;
  h+=`<div class="yk-ekk"><div class="yk-ekm"><b class="num" id="ap_ovr">${o}</b><small>${esc(f.epos)}</small></div><div class="yk-ekf"><label class="yw-pf"><small>Ad Soyad</small><input id="apName" type="text" data-bind="ap.name" value="${esc(f.name)}" required maxlength="40" autocomplete="off" placeholder="Örn. Arda Yılmaz"></label><label class="yw-pf"><small>Yaş</small><input id="apAge" type="number" inputmode="numeric" min="13" max="80" data-bind="ap.age" value="${esc(f.age||"")}" placeholder="Örn. 24"></label></div></div>`;
  h+=ynEtiket("MEVKİ")+`<div class="yk-ch4">${Object.keys(GROUP_POS).map(k=>`<button type="button" class="${g===k?"on":""}" data-act="apMevki" data-v="${k}" aria-pressed="${g===k}">${k}</button>`).join("")}</div>`;
  const alt=EPOS_KEYS.filter(k=>EPOS[k][0]===g);if(alt.length>1)h+=`<div class="yk-chs">${alt.map(k=>`<button type="button" class="${f.epos===k?"on":""}" data-act="apMevki" data-v="${k}" aria-pressed="${f.epos===k}">${esc(EPOS[k][1])}</button>`).join("")}</div>`;
  h+=`<div class="yk-eki"><span class="yk-ekl"><small>Alternatif</small>${ynSecBtn("apAlt",esc(f.alt?EPOS[f.alt][1]:"Yok"))}</span><span class="yk-ekl"><small>Kadro</small><span class="yk-ch2"><button type="button" class="${!f.yedek?"on":""}" data-act="apKadro" data-v="">As</button><button type="button" class="${f.yedek?"on":""}" data-act="apKadro" data-v="1">Yedek</button></span></span></div>`;
  h+=ynEtiket("GÜÇ")+`<div class="yk-att">${attrSet(f.pos).map(([k,l])=>{const v=mainVal(f.attrs,k,f.pos);return `<div class="yk-at"><span>${l}</span><div><button type="button" data-act="apAna" data-k="${k}" data-d="-1" aria-label="${l} azalt"${v<=30?" disabled":""}>−</button><b class="num">${v}</b><button type="button" data-act="apAna" data-k="${k}" data-d="1" aria-label="${l} artır"${v>=95?" disabled":""}>+</button></div></div>`}).join("")}</div>`;
  h+=`<div class="yk-alt"><button class="yk-b ana" type="submit">Kadroya Ekle</button></div></form>`;
  h+=ynSecim("apAlt","Alternatif Mevki",alts.map(([k,l])=>[k,l,"",k?{g:{KL:"KALECİ",DF:"DEFANS",OS:"ORTA SAHA",FV:"FORVET"}[EPOS[k][0]],ic:`<b class="yn-seckod">${esc(k)}</b>`}:{}]),f.alt||"","ap.alt");
  return `<div class="yn yk" style="--yk-alt:60px">${h}</div>`}
function ynCikan(){if(!S.admin)return"";const L=S.all.filter(p=>p.archived&&!p.guest).sort((a,b)=>a.name.localeCompare(b.name,"tr"));
  let h=ynUstBar("","Çıkarılan Oyuncular","",'data-act="close"');
  h+=L.length?`<div class="yn-cik">${L.map(p=>`<div class="yn-cikr">${ynFoto(p.id,"yn-psf")}<span class="yn-psn"><b>${esc(shortName(p.name))}</b><em>${esc((EPOS[eposOf(p)]||[])[1]||posOf(p))} · ${ovrOf(p.id)}</em></span><button class="yn-pilk" data-act="restoreP" data-id="${esc(p.id)}">Geri Al</button></div>`).join("")}</div>`:`<div class="yn-bos">Çıkarılan Oyuncu Yok</div>`;
  return `<div class="yn">${h}</div>`}
function ynKartSec(geri){const L=S.players.filter(p=>!p.guest&&!p.archived&&!kartBagli(p.id)).slice().sort((a,b)=>a.name.localeCompare(b.name,"tr"));
  return `<div class="yn">${ynUstBar("","Kartını Seç","",geri||'data-act="close"')}<div class="yn-psl yn-mt">${L.map(p=>ynOyS(p.id,eposOf(p),false,`data-act="pickMe" data-id="${esc(p.id)}"`).replace(/<span class="yn-psr"[\s\S]*?<\/span><\/button>$/,`<span class="yn-psr" aria-hidden="true">${ynI("caret-right",16)}</span></button>`)).join("")}</div></div>`}
/* ================= Eski pencerelerin yeni hali (22 Aralık): sikke ve kurallar, tarayıcıda aç, telefona ekle, yedek anahtarı, kim olduğunu seç, metni kopyala ================= */
const ynKapat='data-act="close"';
const ynShSayfa=(t,ic,alt)=>ykSayfa("",t,ic,alt).replace('data-act="zGeri"',ynKapat);
const YN_BK=[["Hafta ve Bakiye","Her hafta ayrı bir yarış: pazartesi herkes 5.000 sikkeyle başlar, kalan sikke ertesi haftaya geçmez. Bakiyen 100 sikkenin altına düşer ve açık tahminin kalmazsa hemen 100'e tamamlanır."],
  ["Maç Primi ve Oy Bonusu","Geçen maçta oynadıysan 200 sikke; notun çok iyiyse +300, iyiyse +200, ortaysa +100, maçın adamı olduysan +300. Oy verdiysen +200. İkisi de maçtan sonra gelir, bir sonraki haftanın 5.000 sikkesine eklenir ve birlikte haftada en fazla 1.000 sikke eder. Sıralamayı etkilemez, sadece oynayacak sikken artar."],
  ["Açılış ve Kapanış","Tahminler kadrolar açıklanınca açılır, maçtan 1 saat önce kapanır. Yaptığın tahmini ilk 5 dakika içinde geri alabilirsin."],
  ["Tutar","Bir tahmine en az 10 sikke oynanır, üst sınır yok: istersen bütün haftalık bakiyeni tek tahmine koyabilirsin. Kendi adına oyuncu tahmini yapılamaz."],
  ["Kombine","Bir tahmine 1–4 seçim koyarsın. Birden fazlaysa kombine olur, oranlar çarpılır, hepsi tutarsa kazanırsın."],
  ["Birlikte Konamayanlar","Aynı şeyi iki kez oynatmamak için bazı seçimler birlikte konamaz: maç sonucu, handikap ve fark birbirleriyle; skor tahmini ise oyuncu seçimleri dışındaki hiçbir seçimle aynı tahmine girmez."],
  ["Handikap","Bir takıma kâğıt üstünde gol avansı verilir. \"-1,5\" yazan takım en az 2 farkla kazanırsa tutar. \"+1,5\" yazan takım kazanır, berabere kalır ya da 1 farkla kaybederse tutar. 2,5'te bu sınır 3 fark olur."],
  ["Skor Tahmini","İki takımın golünü seçersin, skor tam tutarsa kazanırsın. Oranı yüksektir."],
  ["Maçın Adamı ve Fiyasko","Oylamayla sonuçlanır. Oylama kapanır da seçim çıkmazsa bu tahminler kaybetmiş sayılır, sikke geri gelmez. Seçtiğin oyuncu maçta oynamazsa o seçim geçersiz olur: tek seçimse sikken geri gelir, kombinede o seçim çıkarılır."],
  ["Kupa Maçı","Penaltılar tahminleri etkilemez: berabere biten maç Tahmin'de berabere sayılır."],
  ["Kadro Değişirse","Kadro yeniden kurulursa (kaptan gelemedi, eşleşme değişti) o maçın açık tahminleri iade edilir."],
  ["Haftanın Tahmin Kralı","Haftanın bütün tahminleri sonuçlanınca en çok kazanan haftanın tahmin kralı ilan edilir. Ödülü: bir sonraki maçta takımı yelek giymez. Eşitlikte çok tutan öne geçer, o da eşitse az tahmin yapan; yine eşitse ikisi birlikte kral olur ve ikisinin takımı da yelek giymez."],
  ["Sezonun Tahmin Kralı","Haftalık sıralama o haftanın tahmin kazancına göre. Bütün haftaların tahmin kazançları sezon yarışında toplanır; sezonun bütün tahminleri sonuçlanınca en çok kazanan sezonun tahmin kralı olur (unvan ve rozet). Sıralamaya sadece tahmin yapanlar girer."],
  ["Düello Kralı","Haftanın düello kralı sonraki haftaya +500 sikkeyle başlar; haftada en çok +500, prim sınırına girmez."],
  ["Sikke Temsilidir","Sikke, yalnızca eğlence için kullanılan sanal bir puandır; gerçek para değildir ve hiçbir parasal değeri yoktur. Satın alınamaz, satılamaz, başkasına devredilemez ve paraya çevrilemez. Katılmak ücretsizdir, hiçbir aşamada ödeme istenmez. Karşılığında para, hediye ya da parasal değeri olan bir ödül verilmez; haftanın tahmin kralının tek kazancı, bir sonraki maçta takımının yelek giymemesidir. Bu oyun bir bahis, şans oyunu ya da kumar hizmeti değildir; tahminler arkadaşlar arasında sıralama ve sohbet konusu olsun diye vardır. 18 yaş ve üzeri içindir."]];
function ynBetInfo(){const me=myPid();const m=betNext();const bd=m&&BET.board[m.id];const row=BET.tbl&&me?(BET.tbl.wrows||[]).find(r=>r.p===me):null;const s=(bd&&bd.sum)||row;let h="";
  if(s){const R=[["Haftanın Başlangıcı",s.start||5000,1],["Maç Primi",s.oyn||0],["Oy Verme",s.oy||0],...(s.kral?[["Düello Kralı",s.kral]]:[]),...(s.kurt?[["Kurtarma",s.kurt]]:[]),["Tahminler",s.net||0],["Açık Tahminde",-(s.open||0)]];
    h+=`<div class="yp-bak"><small>Bu Haftaki Bakiyen</small><b class="num">${fJ(s.bal)}</b></div>`+R.map(([l,v,ilk])=>`<div class="yp-sat"><span>${l}</span><b class="num${v<0?" eksi":v>0&&!ilk?" arti":""}">${v>0&&!ilk?"+":""}${fJ(v)}</b></div>`).join("")}
  h+=ynEtiket("KURALLAR")+YN_BK.map(([t,b],i)=>{const on=S.f.ypBk===String(i);return `<button class="yk-git" data-act="tog1" data-k="ypBk" data-v="${on?"":i}" aria-expanded="${on}"><span>${t}</span><span>${YN_IC.ok}</span></button>${on?`<p class="yp-kr">${b}</p>`:""}`}).join("");
  return ynShSayfa("Sikke ve Kurallar",h)}
function ynInApp(){const u=curLink(),br=brName(),ios=isIOS();const e=brName()==="Safari"?"Safari'de":"Chrome'da";
  const h=`<div class="yk-pz"><span class="yk-pz-zil">${ynI("export",34)}</span><h2>${br} ile Aç</h2><p>${esc(inAppName())} içindeki tarayıcıda Google ile giriş yapılamıyor.</p></div>
    <div class="yk-kutu"><h4>AÇILMAZSA</h4>${[ios?"Sağ üstteki ••• düğmesine bas":"Sağ üstteki ⋮ düğmesine bas",(ios?"Dış Tarayıcıda Aç":"Tarayıcıda Aç")+"'ı seç",e+" Google ile giriş yap"].map((t,i)=>`<div class="yk-adm"><i>${i+1}</i><span>${t}</span></div>`).join("")}</div>
    ${OTP_ON?ykGit("E-posta ile Giriş Yap","",'data-act="ygEposta"'):""}`;
  return ynShSayfa("Giriş Yap",h,[`<a class="yk-b ana" href="${esc(extLink(u))}" rel="noopener">${e} Aç</a>`,ykB("Linki Kopyala",`data-act="copy" data-txt="${esc(u)}"`,"mor")])}
function ynBkKey(){if(!S.f.bk)return ynShSayfa("Yedek Anahtarı",`<div class="yk-uyari">Yeni anahtar oluşunca eskisi geçersiz olur. GitHub'daki değeri de yenisiyle değiştirmen gerekir.</div>`,[ykB("Anahtarı Oluştur",'data-act="bkKey" data-v="1"',"ana"),ykB("Vazgeç",ynKapat,"sade")]);
  return ynShSayfa("Yedek Anahtarı",`<div class="yk-uyari">Bu anahtar bir daha gösterilmeyecek.</div><label class="yk-lab"><span>Anahtar</span><input type="text" readonly value="${esc(S.f.bk)}"></label>
    <div class="yk-kutu"><h4>SIRADAKİ ADIMLAR</h4>${["GitHub'da mhrcynk/yelek › Settings › Secrets and variables › Actions","New repository secret: adı <b data-bh=\"0\">YELEK_YEDEK_ANAHTAR</b>, değeri bu anahtar","Actions › Haftalık Dış Yedek › Run workflow ile ilk yedeği al","Bir kopyasını şifre yöneticinde sakla; yoksa yedekler açılamaz"].map((t,i)=>`<div class="yk-adm yp-adm" data-bh="0"><i>${i+1}</i><span>${t}</span></div>`).join("")}</div>`,[ykB("Kopyala",`data-act="copy" data-txt="${esc(S.f.bk)}"`,"ana")])}
function ynTxt(){return ynShSayfa("Metni Kopyala",`<label class="yk-lab yp-txt"><span>Basılı Tutup Seç ve Kopyala</span><textarea readonly rows="14">${esc(S.f.copyTx||"")}</textarea></label>`)}
function ynKimsin(){const ps=[...S.players].sort((a,b)=>a.name.localeCompare(b.name,"tr"));if(!ps.length)return ynShSayfa("Sen Kimsin?",`<div class="yn-bos">Henüz Oyuncu Yok</div>`);
  const om=openMatch(),rs=om?.rsvp||{};const last=S.me||LS.get("y_me_last")||"";const lp=last&&P(last);const used=new Set();const pg=S.f.mePos||"";
  const row=p=>{used.add(p.id);const g=cardGrp(p),e=eposOf(p),ben=p.id===S.me;return `<button class="yp-ki mer${ben?" on":""}" data-act="pickMe" data-id="${esc(p.id)}" data-q="${esc(trq(p.name))}" data-g="${g}"${pg&&pg!==g?" hidden":""}>${ynFoto(p.id)}<span><b>${esc(shortName(p.name))}</b><small>${esc(EPOS[e]?EPOS[e][1]:"")}</small></span>${ben?ynI("check",20):""}</button>`};
  const sec=(l,A)=>A.length?`<div class="mes">${l?ynEtiket(l):""}${A.map(row).join("")}</div>`:"";
  let h=`<label class="yn-secara">${ynI("magnifying-glass",18)}<input id="meQ" type="search" placeholder="İsmini Yaz" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="İsmini ara"></label>
    <div class="yn-hap mepos">${[["","Tümü"],["KL","Kaleci"],["DF","Defans"],["OS","Orta Saha"],["FV","Forvet"]].map(([v,t])=>`<button role="tab" class="${v===pg?"on":""}" aria-selected="${v===pg}" data-act="mePos" data-v="${v}">${t}</button>`).join("")}</div><div id="meL">`;
  if(lp)h+=sec(S.me?"ŞU AN SEN":"BU CİHAZDA SON",[lp]);
  if(om)h+=sec("BU HAFTA GELENLER",ps.filter(p=>rs[p.id]==="g"&&!used.has(p.id)));
  h+=sec(used.size?"DİĞERLERİ":"",ps.filter(p=>!used.has(p.id)));
  return ynShSayfa("Sen Kimsin?",h+`<div class="yn-bos mee" hidden>Bu İsimde Oyuncu Yok</div></div>`,[S.me?ykB("Çıkış",'data-act="pickMe" data-id=""',"sade"):""])}
var YN_SH={betInfo:()=>ynBetInfo(),inapp:()=>ynInApp(),kur:()=>ykTel().replace('data-act="zGeri"',ynKapat),bkKey:()=>ynBkKey(),me:()=>ynKimsin(),txt:()=>ynTxt(),add:ynEkle,kartsec:()=>ynKartSec(),arch:ynCikan,pm:()=>{const f=S.f.pv||(S.f.pv={k:"",mid:"",pid:""});if(!f.mid&&S.f.pm&&S.f.pm.mid)f.mid=S.f.pm.mid;if(S.f.pm&&S.f.pm.item&&!S.f.pm.pvU){S.f.pm.pvU=1;if(PV_L.some(x=>x[0]===S.f.pm.item))f.k=S.f.pm.item}return ynPaylas()},share:()=>{const f=S.f.pv||(S.f.pv={k:"",mid:"",pid:""});if(S.sheet.mid)f.mid=S.sheet.mid;return ynPaylas()},player:ynKart,vote:ynOy,oysonuc:ynOySonuc,login:()=>ygLogin(),teamNew:()=>ygTeamNew(),hub:()=>ygTakimlar('data-act="close"'),stats:()=>ywSkor(),rules:()=>ykKurallar().replace('data-act="zGeri"','data-act="close"'),delAcc:()=>ykDelAcc('data-act="close"'),pedit:()=>ywKartDuz(),eval:ywEval,elnot:ywElnot,vdet:ywVdet,trk:ywTrk,ligs:()=>ygTakimlar('data-act="close"')};
const YN_ESKI_SH=["rozet","rztyeni","oyafis","duafis","ext","betSlip"];// saha verisi (trk), değerlendirme (eval) ve "kim kime ne verdi" (vdet) yeni kabukta açılır (18 Aralık kararı)
function ynSheet(){if(S.sheet&&YN_ESKI_SH.includes(S.sheet.type))S.sheet=null;const f=S.sheet&&YN_SH&&YN_SH[S.sheet.type];const h=f?f():"";const host=document.getElementById("modal");if(host){host.classList.toggle("ynsh",!!h);host.classList.toggle("yneski",(!h))}return h}


/* ---- eski içerik, yeni kabukta: başlık çubuğu + yeni renklerle eski bileşenler ---- */
function ynEski(f){const b=zBaslik()||{};const t=b.t||"";const ust=b.geri?(b.alt||""):(b.ust||"");const ic=f();
  const sag=b.sag?`<span class="yn-sag-e">${b.sag}</span>`:"";
  return `<div class="yn yn-eski">${ynUstBar(typeof ust==="string"?ust:"",esc(t),sag,'data-act="zGeri"')}<div class="yn-ic">${ic}</div>${ynDock(false)}</div>`}


function ynBen(){const p=P(S.me);if(!p)return ynKartSec('data-act="zGeri"');const o=Math.floor(+ovrOf(p.id)||0);const e=eposOf(p);const sev=fcSev(o);
  const h=`<button class="yn-benh ${YN_FX[sev]}" data-act="open" data-id="${esc(p.id)}"><span class="yn-benh-y"><b>${esc(shortName(p.name))}</b><small>${esc((EPOS[e]?EPOS[e][1]:e)+" · reyting "+o)}</small><span class="yn-benh-a">${ynSevE(sev)}<em>KARTIMI AÇ</em></span></span>${ynFoto(p.id,"yn-benh-f")}</button>`;
  return `<div class="yn yn-eski">${ynUstBar(esc((S.settings&&S.settings.group_name)||""),"Ben",'<span class="yn-yuv-bos"></span>','data-act="zGeri"')}<div class="yn-ic">${h}${zBenListe(p)}</div>${ynDock(false)}</div>`}


function ynDurum(){const p=P(S.me);if(!p||!(S.session&&isMember())){S.tab="ben";return YN_V.ben.v()}const om=openMatch();const stK=stOf(p);
  const bs=S.f.bst&&S.f.bst.type?S.f.bst:(S.f.bst={type:stK,until:(p.status&&p.status.until)||"",note:(p.status&&p.status.note)||""});const pk=bs.type;
  let ust="";if(om){const d=parseYmd(om.date);ust=GUNK[d.getDay()]+" "+String(om.time||"21:00").slice(0,5)+" · "+(fin().filter(m=>(+m.season||1)===curYr()).length+1)+". hafta"}
  let h=ynUstBar(esc(ust),"Bu Hafta Durumum",'<span class="yn-yuv-bos"></span>','data-act="zGeri"');
  if(om){const sd=sideOf(om,p.id);const kad=om.state==="kayit"?(om.rsvp||{})[p.id]==="g":plAll(om).includes(p.id);const e=sd?(epIn(om,p.id)||eposOf(p)):eposOf(p);
    h+=`<div class="yn-sat yn-sat-k yn-mt"><span>${kdAcik(om)?`<small>${Date.now()<kdTs(om)?kdNe(om)+" açıklanacak":kdListTam(om)?"Birazdan açıklanacak":CAP+" oyuncu tamamlanınca açıklanacak"}</small><b>Kadroyu Sistem Belirleyecek</b>`:`<small>${om.state==="kayit"?"Kadro Kuruluyor":kad?"Kadrodasın":"Kadroda Yoksun"}</small><b>${sd?esc(nmOf(om,sd))+" · "+esc(EPOS[e]?EPOS[e][1]:e):esc(S.settings.field_name||"")}</b>`}</span></div>`}
  h+=`<h2 class="yn-soru">Bu Hafta Nasılsın?</h2><div class="yn-dur" role="radiogroup" aria-label="Durum">${[["hazir","Hazır"],["sakat","Sakat"],["hasta","Hasta"],["izinli","İzinde"],["yogun","Yoğun"]].map(([k,l])=>`<button role="radio" aria-checked="${pk===k}" class="${pk===k?"on":""}" data-act="myStatus" data-v="${k}">${l}</button>`).join("")}</div>`;
  if(pk!=="hazir")h+=`<div class="yn-iki"><label class="yn-alan"><span>Tahmini Dönüş</span><input type="date" data-bind="bst.until" value="${esc(bs.until||"")}"></label><label class="yn-alan"><span>Not</span><input type="text" maxlength="60" data-bind="bst.note" value="${esc(bs.note||"")}" placeholder="Örn. ayak bileği"></label></div>`;
  return `<div class="yn yk" style="--yk-alt:60px">${h}<div class="yk-alt">${ykB("Kaydet",'data-act="myStatusSave"',"ana")}</div></div>`}




/* ---- Tahmin ve Düello · Işıklı kartlar (20 Aralık, Mihraç: sarı = menüdeki Oyun rengi; tuttu/galibiyet yeşil, yattı/mağlubiyet kırmızı) ---- */
const ytSn=v=>(v>0?"+":v<0?"−":"")+fJ(Math.abs(v));
const ytRk=v=>v>0?"yt-ar":v<0?"yt-ek":"";
function ytPod(top,me,f){const sira=top.length===3?[1,0,2]:top.length===2?[1,0]:[0];
  return `<div class="yk3-pod yt-pod" style="grid-template-columns:repeat(${top.length},minmax(0,1fr))">${sira.map(i=>{const x=top[i];const o=f(x);
    return `<button class="yn-kt yk3-pk yn-kt-altin${i===0?" bir":""}${x.p===me?" ben":""}" ${o.at}><small class="num">${i+1}.${i===0?ynI("crown",16):""}</small><b class="num${String(o.v).length>6?" uz":""}">${o.v}</b><span class="yt-pa">${o.alt}</span>${ynFoto(x.p,"yn-kt-f")}<span class="yn-kt-n">${esc(shortName(nameOf(x.p)))}</span></button>`}).join("")}</div>`}
function ytNok(w,n){const k=Math.min(n,10);return `<span class="yt-nk" aria-hidden="true">${Array.from({length:k},(_,i)=>`<i${i<w?' class="ok"':""}></i>`).join("")}</span><small class="num">${w}/${n} tuttu</small>`}
function ytKupon(b,mine,who){const bk=betBekle(b);const L=b.legs||[];const kb=L.length>1;const z=bk?"bek":b.z;
  const cp=who&&b.p!==myPid()&&b.z==="acik"&&betCopyOk(b);const ac=cp&&S.f.kuAc===b.id;
  const et={kazandi:"TUTTU",kaybetti:"YATTI",acik:"AÇIK",iade:"İADE",bek:"BEKLİYOR"}[z]||"";
  const bm=(S.matches||[]).find(x=>x.id===b.m);const hw=bm?pvHafta(bm):0;
  const alt=[who?`<b>${esc(shortName(nameOf(b.p)))}</b>`:"",b.sa!=null&&(b.z!=="acik"||bk)?`<span class="num">${b.sa}–${b.sb}</span>`:"",hw?`<span>${hw}. hafta</span>`:esc(fmtShort(b.d))].filter(Boolean).join("<i>·</i>");
  const sag=z==="kazandi"?`<strong class="num yt-ar">+${fJ(b.py-b.st)}</strong>`:z==="kaybetti"?`<strong class="num yt-ek">−${fJ(b.st)}</strong>`:z==="acik"||z==="bek"?`<strong class="num yt-tu"><small>tutarsa</small>${fJ(Math.round(b.st*b.odd))}</strong>`:"";
  return `<article class="yt-ku yt-ku-${z}${cp?" yt-ku-cp":""}${ac?" ac":""}" id="bk-${esc(b.id)}"${cp?` data-act="tog1" data-k="kuAc" data-v="${ac?"":esc(b.id)}" role="button" tabindex="0" aria-expanded="${ac}"`:""}><div class="yt-ku-u"><b class="yt-ku-t">${kb?`Kombine · ${L.length} seçim`:esc((L[0]||{}).l||"")}</b>${et?`<em class="yt-et">${et}</em>`:""}</div>
    ${kb?`<ul class="yt-ku-l">${L.map(l=>`<li class="${l.z==="kaybetti"?"bad":l.z==="kazandi"?"ok":""}"><i aria-hidden="true">${ynI(l.z==="kaybetti"?"x":l.z==="kazandi"?"check":"minus",12)}</i><span>${esc(l.l)}</span><em class="num">${fO(l.odd)}</em></li>`).join("")}</ul>`:""}
    <div class="yt-ku-a"><b class="num">${fJ(b.st)}</b><small>sikke</small><small class="num">×${fO(b.odd)}</small>${sag}</div><small class="yt-ku-alt">${alt}${cp?`<span class="yt-ku-ok" aria-hidden="true">${ynI("caret-down",14)}</span>`:""}</small>${bk?`<small class="yt-ku-n">${esc(bk)}</small>`:""}${bjEylem(b,mine,who&&(!cp||ac))}</article>`}
function ytAc(p,me,wk,sz){const lk=sz?p+"|"+sz:p;betLoad("list",lk);const L=BET.lists[lk];
  const inW=b=>{if(!wk)return true;const d=String(b.d||"").slice(0,10),a=String(wk).slice(0,10);const e=parseYmd(a);e.setDate(e.getDate()+6);const z=e.getFullYear()+"-"+String(e.getMonth()+1).padStart(2,"0")+"-"+String(e.getDate()).padStart(2,"0");return d>=a&&d<=z};
  const LR=L?L.rows.filter(inW):[];
  return `<div class="yt-ac">${p!==me?`<button class="yn-pilk yt-tk${betFollows().includes(p)?" on":""}" data-act="betFollow" data-id="${esc(p)}">${betFollows().includes(p)?"Takip ediliyor":"Takip Et"}</button>`:""}${!L?`<div class="yn-bos">Yükleniyor…</div>`:LR.length?LR.map(b=>ytKupon(b,p===me,false)).join(""):`<div class="yn-bos">Görünen Tahmin Yok</div>`}</div>`}
function ytSira(R,me,wk,sz){const op=S.f.betOpen;const top=R.some(r=>r.n>0)?R.slice(0,3):[];const kral=p=>wk?krHas(BET.kral,p):(()=>{const K=skralSon();return K&&K.s===(sz||(+(BET.tbl||{}).cur||1)-1)&&krHas(K,p)})();
  let h=!top.length?"":ytPod(top,me,x=>({v:ytSn(x.net),alt:`${x.won}/${x.n} tuttu`,at:`data-act="tog1" data-k="betOpen" data-v="${op===x.p?"":esc(x.p)}" aria-expanded="${op===x.p}"`}));
  if(top.some(x=>x.p===op))h+=ytAc(op,me,wk,sz);
  h+=`<div class="yk3-sl">${R.slice(top.length).map((r,i)=>{const o=op===r.p;
    return `<button class="yk3-sr yt-sr${r.p===me?" ben":""}" data-act="tog1" data-k="betOpen" data-v="${o?"":esc(r.p)}" aria-expanded="${o}"><span class="num">${i+top.length+1}</span>${ykHf(r.p)}<span class="yk2-ky"><b>${esc(shortName(nameOf(r.p)))}${r.p===me?" · sen":""}${kral(r.p)?'<em class="yn-kral">KRAL</em>':""}</b><span class="yt-nks">${r.n?ytNok(r.won,r.n):`<small class="num">${fJ(r.open||0)} sikke açıkta</small>`}</span></span><b class="num yt-v ${ytRk(r.net)}">${r.n?ytSn(r.net):"–"}</b></button>${o?ytAc(r.p,me,wk,sz):""}`}).join("")}</div>`;
  return h}
function ytKralK(wk){if(!wk)return"";const W=(BET.kwks||[]).filter(x=>x.wk<wk);const g=W[W.length-1];if(!g)return"";const K=BET.kral;
  if(g.st==="kral"){const r=K&&(K.wk===g.wk?K:(K.hist||[]).find(x=>x.wk===g.wk));const ks=krKs(r);if(!ks.length)return"";const co=ks.length>1;
    return `<div class="yt-kral">${ynI("crown",20)}<span><small>${co?"GEÇEN HAFTANIN ORTAK KRALLARI":"GEÇEN HAFTANIN KRALI"}</small><b>${esc(ks.map(id=>shortName(nameOf(id))).join(" ve "))} · ${co?"takımları":"takımı"} yelek giymiyor</b></span><em class="num">+${fJ(r.net)}</em></div>`}
  const t=g.st==="bekliyor"?"Sonuçlar Bekleniyor":g.st==="bos"?"Tahmin Yapılmadı":"Kimse Artıda Bitirmedi";
  return `<div class="yt-kral yt-kral-0">${ynI("crown",20)}<span><small>${g.st==="bekliyor"?"GEÇEN HAFTANIN KRALI":"GEÇEN HAFTA KRAL ÇIKMADI"}</small><b>${t}</b></span></div>`}
function ynTahminAlt(tab,me,m,bd,sum){const sira=tab==="sira";
  const sag=sira?`<button class="yn-pilk" data-act="tog1" data-k="bt" data-v="kupon">Kuponlarım</button>`:`<button class="yn-pilk" data-act="tog1" data-k="bt" data-v="sira">Sıralama</button>`;
  let h=ynUstBar("","Tahmin",sag,'data-act="tog1" data-k="bt" data-v="oyna"');
  const seg=(k,L,v)=>`<nav class="yn-sek yn-sek-2" aria-label="${k==="bt"?"Kuponlar":"Dönem"}">${L.map(([x,l])=>`<button data-act="tog1" data-k="${k}" data-v="${x}" class="${v===x?"on":""}"${v===x?' aria-current="page"':""}>${l}</button>`).join("")}</nav>`;
  if(sira){const T=BET.tbl;betLoad("feed");const rs=S.f.brs==="sezon"?"sezon":"hafta";h+=seg("brs",[["hafta","Bu Hafta"],["sezon","Hepsi"]],rs);
    if(rs==="hafta"){const nm0=betNext();h+=ytKralK(T&&T.wk?String(T.wk).slice(0,10):nm0?betMon(nm0.date):"")}
    if(!T)h+=`<div class="yn-bos">Yükleniyor…</div>`;
    else if(rs==="hafta"){const R=betRankW(T);const nz=(T.wrows||[]).filter(r=>P(r.p)&&!(r.n>0||r.open>0)).length;
      h+=R.length?ytSira(R,me,T.wk,null):`<div class="yn-bos">Bu Hafta Tahmin Yok</div>`;
      if(nz&&R.length)h+=`<p class="yt-not">${nz} kişi bu hafta henüz tahmin yapmadı</p>`}
    else{const cur=+T.cur||+T.season||1;const K=skralSon();
      if(K)h+=`<div class="yt-kral">${ynI("crown",20)}<span><small>${K.s}. SEZONUN ${krKs(K).length>1?"ORTAK TAHMİN KRALLARI":"TAHMİN KRALI"}</small><b>${esc(krAd(K))}</b></span><em class="num">+${fJ(K.net)}</em></div>`;
      const TS=[];let eks=false;for(let z=1;z<=cur;z++){const t=z===cur?T:(BET.tbls&&BET.tbls[z]);if(t)TS.push(t);else{eks=true;betLoad("tbls",z)}}
      if(eks)h+=`<div class="yn-bos">Yükleniyor…</div>`;
      else{const A={};TS.forEach(t=>(t.rows||[]).forEach(r=>{const x=A[r.p]||(A[r.p]={p:r.p,net:0,won:0,n:0,open:0,best:0});x.net+=+r.net||0;x.won+=+r.won||0;x.n+=+r.n||0;if(t===T)x.open+=+r.open||0;x.best=Math.max(x.best,+r.best||0)}));
        const RR=betRank({rows:Object.values(A)});h+=RR.length?ytSira(RR,me,null,null):`<div class="yn-bos">Henüz Tahmin Yok</div>`}}}
  else{h+=seg("bt",[["kupon","Benim"],["herkes","Arkadaşlar"]],tab);
    if(tab==="kupon"){const L=me&&BET.lists[me];const nb=betUnread();betLoad("notes");
      if(L&&L.rows.length){const R=L.rows;const z=R.filter(b=>b.z==="kazandi"||b.z==="kaybetti");const w=R.filter(b=>b.z==="kazandi").length;const net=z.reduce((t,b)=>t+(b.z==="kazandi"?b.py-b.st:-b.st),0);
        const k=(t,v,alt,r)=>`<div class="yn-kt yk3-kt yn-kt-${r}"><small>${t}</small><b class="num${/^[^<]{6,}$/.test(v)?" uz":""}">${v}</b><span>${alt}</span></div>`;
        h+=`<div class="yk3-ktg yt-ktg">${k("Tahmin",R.length,"bu sezon","altin")}${k("Tutan",w+"/"+(z.length||0),z.length?"%"+Math.round(w/z.length*100):"sonuç yok","yesil")}${k("Net",ytSn(net),"sikke",net>0?"yesil":net<0?"kirmizi":"mor")}</div>`}
      if(nb)h+=`<button class="yn-sat yn-sat-k yn-mt" data-act="betNotes"><b>Bildirimler</b><span class="yn-sag"><em class="yn-say">${nb>9?"9+":nb}</em></span></button>`;
      if(!L)h+=`<div class="yn-bos">Yükleniyor…</div>`;
      else if(!L.rows.length)h+=`<div class="yn-bos">Bu Sezon Tahminin Yok</div><div class="yt-alt">${ykB("Tahmin Yap",'data-act="tog1" data-k="bt" data-v="oyna"',"ana")}</div>`;
      else h+=L.rows.map(b=>ytKupon(b,true,false)).join("")}
    else{betLoad("feed");const F=BET.feed;
      if(m&&bd&&bd.pop&&bd.pop.n>=2){const so=bd.markets.find(x=>x.k==="sonuc");const K=so?so.o.map(o=>[o.l,(bd.pop.k||{})["sonuc|"+o.s]||0]):[];const top=K.reduce((t,x)=>t+x[1],0);
        if(top){const C=["#FFB48F","#A9AEC6","#C9CCFF"];const pc=K.map(x=>Math.round(x[1]/top*100));
          h+=`<section class="yt-pop" role="img" aria-label="${esc(K.map((x,i)=>"%"+pc[i]+" "+x[0]).join(", "))}"><small>KİM NEYE OYNADI</small><div class="yt-popb">${K.map((x,i)=>pc[i]?`<i style="width:${pc[i]}%;background:${C[i]}"></i>`:"").join("")}</div><div class="yt-popl">${K.map((x,i)=>`<span><b class="num" style="color:${C[i]}">%${pc[i]}</b><small>${esc(x[0])}</small></span>`).join("")}</div></section>`}}
      if(!F)h+=`<div class="yn-bos">Yükleniyor…</div>`;
      else{const R=F.rows.filter(b=>b.p!==me);h+=R.length?R.map(b=>ytKupon(b,false,true)).join(""):`<div class="yn-bos">Görünen Tahmin Yok</div>`}}}
  h+=`<p class="yt-not">Para yok, bahis değil · sikke temsili</p>`;
  return `<div class="yn yt">${h}${ynDock(false)}</div>`}
// Düello: sıralama podyumu + G-M çubuklu satırlar
function ytDuSira(R,me,ks){const pod=R.some(r=>r.n>0);const top=pod?R.slice(0,3):[];
  let h=!pod?"":ytPod(top,me,x=>({v:x.w+" puan",alt:`<i class="yt-g">${x.w}G</i> · <i class="yt-m">${x.l}M</i>`,at:`data-act="open" data-id="${esc(x.p)}"`}));
  h+=`<div class="yk3-sl">${R.slice(top.length).map((r,i)=>{const t=Math.max(1,r.w+r.l);
    return `<button class="yk3-sr yt-sr${r.p===me?" ben":""}" data-act="open" data-id="${esc(r.p)}" aria-label="${esc(nameOf(r.p))}: ${i+top.length+1}. sıra, ${r.w} galibiyet, ${r.l} mağlubiyet, ${r.w} puan"><span class="num">${i+top.length+1}</span>${ykHf(r.p)}<span class="yk2-ky"><b>${esc(shortName(nameOf(r.p)))}${r.p===me?" · sen":""}${ks.includes(r.p)?'<em class="yn-kral">KRAL</em>':""}</b><span class="yt-gm"><i class="yt-gmc" aria-hidden="true">${r.w?`<i class="g" style="width:${(r.w/t*100).toFixed(1)}%"></i>`:""}${r.l?`<i class="m" style="width:${(r.l/t*100).toFixed(1)}%"></i>`:""}</i><small class="num"><i class="yt-g">${r.w}G</i> · <i class="yt-m">${r.l}M</i>${r.o?" · "+r.o+" sürüyor":""}</small></span></span><span class="yt-pu"><b class="num">${r.w}</b><small>puan</small></span></button>`}).join("")}</div>`;
  return h}
// Düello: bu haftanın düelloları tek kartta kısa satırlar (20 Aralık, Mihraç: liste çok uzundu)
function ytDuSatir(m,x,me){const ot=x.a===me?x.b:x.a;const bz=x.s==="gecersiz"||(x.s==="kabul"&&duBz(m,x));const r=x.s==="kabul"&&!bz?duRes(m,x,me):null;
  const kim=x.a===me?"Sen Söyledin":esc(firstName(shortName(nameOf(x.a))))+" söyledi";
  const st=bz?["sayılmadı",""]:!r?[m.state==="bitti"?"bekleniyor":"sürüyor","s"]:r.r==="G"?["kazandın","g"]:r.r==="M"?["kaybettin","m"]:["berabere",""];
  return `<div class="yt-dr">${ykHf(ot)}<span class="yt-drt"><small class="yt-drk">${esc(shortName(nameOf(ot))).toLocaleUpperCase("tr")} İLE${r?` · ${duNum(x,r.x)} – ${duNum(x,r.y)}`:""}</small><b>“${esc(duK(x.k))}”</b><small>${kim}</small></span><span class="yt-drs ${st[1]}"><i></i>${st[0]}</span></div>`}

/* ---- Tahmin (yeni): üstte sikke, açılır pazarlar, altta seçim çubuğu ---- */
const YN_TG=[["sonuc","Maç Sonucu"],["gol","Toplam Gol"],["fark","Gol Farkı"],["hnd","Handikap"],["skor","Skor"],["oyuncu","Oyuncu Tahminleri"]];
function ynTahmin(){if(!isMember()||tahminYok()){S.tab="mac";return ynAna()}const me=myPid();const m=betNext();if(m)betLoad("board",m.id);betLoad("tbl");if(me)betLoad("list",me);
  const bd=m&&BET.board[m.id];const sum=bjSum();const tab=S.f.bt||"oyna";
  if(tab!=="oyna")return ynTahminAlt(tab,me,m,bd,sum);
  // T2 · Vitrin (19 Aralık): büyük sikke, maç kartı (1-X-2), hızlı seçimler, tüm tahminler listesi
  let h=ynUstBar("","Tahmin",`<button class="yn-pilk" data-act="tog1" data-k="bt" data-v="kupon">Kuponlarım</button>`,'data-act="zGeri"');
  // 20 Aralık: sikke üç ışıklı kutuda (Tahmin sarı)
  if(sum)h+=`<button class="yk3-ktg yt-ktg yt-sik" data-act="betInfo" aria-label="Sikke ve kurallar"><span class="yn-kt yk3-kt yn-kt-altin"><small>Sikken</small><b class="num${fJ(sum.bal).length>5?" uz":""}">${fJ(sum.bal)}</b><span>bu hafta</span></span><span class="yn-kt yk3-kt yn-kt-altin"><small>Açıkta</small><b class="num${fJ(sum.open||0).length>5?" uz":""}">${fJ(sum.open||0)}</b><span>sikke</span></span><span class="yn-kt yk3-kt yn-kt-yesil"><small>Tuttu</small><b class="num${fJ(sum.won||0).length>5?" uz":""}">${fJ(sum.won||0)}</b><span>sikke</span></span></button>`;
  const uy="";
  if(!m)return `<div class="yn yn-eski yn-tz">${h}<div class="yn-bos">Kadrolar Açıklanınca Tahminler Açılır</div>${uy}${ynDock(false)}</div>`;
  if(!bd)return `<div class="yn yn-eski yn-tz">${h}<div class="yn-bos">Yükleniyor…</div>${uy}${ynDock(false)}</div>`;
  const ot=(k,o,lab,dl,cls)=>{const on=BET.slip.some(l=>l.k===k&&l.s===o.s);return `<button class="yn-od${cls?" "+cls:""}${on?" on":""}" ${!bd.open?"disabled":""} data-act="betPick" data-k="${esc(k)}" data-v="${esc(o.s)}" data-l="${esc(dl)}" data-o="${o.odd}" aria-pressed="${on}"><small>${lab}</small><b class="num">${fO(o.odd)}</b></button>`};
  {const d=parseYmd(m.date);const kap=matchTs(m)-3600e3-Date.now();let zl="";if(!bd.open)zl="TAHMİNLER KAPANDI";else if(kap>0){const g=Math.floor(kap/864e5),sa=Math.floor(kap%864e5/36e5),dk=Math.floor(kap%36e5/6e4);zl="KAPANMAYA "+(g?g+" G "+sa+" SA":sa?sa+" SA "+dk+" DK":dk+" DK")}
    const so=bd.markets.find(x=>x.k==="sonuc");const lb=(o,i)=>so.o.length===3?["1","X","2"][i]:esc(o.l);
    h+=`<section class="yn-t2h"><small class="yn-t2e">${esc(GUNK[d.getDay()].toLocaleUpperCase("tr")+" "+String(m.time||"21:00").slice(0,5))}${zl?" · "+zl:""}</small><div class="yn-t2t"><span><i class="yn-t2d"></i>${esc(nmOf(m,"A"))}</span><em>VS</em><span>${esc(nmOf(m,"B"))}<i class="yn-t2d yn-t2db"></i></span></div>${so?`<div class="yn-t2o yn-t2o${so.o.length}">${so.o.map((o,i)=>ot(so.k,o,lb(o,i),so.t+" · "+o.l)).join("")}</div>`:""}</section>`}
  const P2=(bd.players||[]).filter(x=>!x.x).sort((a,b)=>(a.side||"").localeCompare(b.side||""));
  if(bd.open){const HS=[];const L=betDailyLegs(bd);if(L.length>=2){const od=L.reduce((t2,l)=>t2*l.odd,1);HS.push(`<button class="yn-t2k" data-act="betDaily"><small>${esc(L.map(l=>l.l).join(" + "))}</small><b>Günün Tahmini</b><em class="num">${fO(od)}</em></button>`)}
    const fv=P2.map(x=>({x,o:(x.o||[])[0]})).filter(z=>z.o).sort((a,b)=>a.o.odd-b.o.odd)[0];
    if(fv){const on=BET.slip.some(l=>l.k===fv.o.k&&l.s==="e");HS.push(`<button class="yn-t2k${on?" on":""}" data-act="betPick" data-k="${esc(fv.o.k)}" data-v="e" data-l="${esc(nameOf(fv.x.p)+" · "+fv.o.l)}" data-o="${fv.o.odd}" aria-pressed="${on}"><small>${esc(fv.o.l)}</small><b>${esc(shortName(nameOf(fv.x.p)))}</b><em class="num">${fO(fv.o.odd)}</em></button>`)}
    if(HS.length)h+=`<h3 class="yn-et yn-t2et">${ynI("lightning",12)} HIZLI SEÇİMLER</h3><div class="yn-t2hs">${HS.join("")}</div>`}
  const G=YN_TG.filter(([g])=>g!=="oyuncu"&&(g==="skor"?!!bd.skor:bd.markets.some(x=>bjGrp(x.k)===g)));
  const nSec=bd.markets.reduce((t2,k)=>t2+k.o.length,0)+P2.reduce((t2,x)=>t2+(x.o||[]).length,0);const tum=!!S.f.btum;
  h+=`<button class="yn-sat yn-sat-k yn-t2tum" data-act="tog" data-k="btum" aria-expanded="${tum}"><b>Tüm Tahminler</b><span class="yn-sag">${nSec} seçenek ${ynI(tum?"caret-up":"caret-down",14)}</span></button>`;
  if(tum){const dk=S.f.bdk==="oy"&&P2.length?"oy":"mac";const nM=BET.slip.filter(x=>bjGrp(x.k)!=="oyuncu").length,nO=BET.slip.length-nM;
    h+=`<nav class="yn-sek yn-sek-2 yn-mt" aria-label="Tahmin türü"><button class="${dk==="mac"?"on":""}" data-act="tog1" data-k="bdk" data-v="mac">Maç${nM?` <em class="yn-say">${nM}</em>`:""}</button><button class="${dk==="oy"?"on":""}" data-act="tog1" data-k="bdk" data-v="oy">Oyuncular${nO?` <em class="yn-say">${nO}</em>`:""}</button></nav>`;
    if(dk==="mac")for(const [g,t] of G){let c="";
      if(g==="skor"){const sk=betSk(bd);const v=sk.a+"-"+sk.b;const od=(bd.skor[sk.a]||[])[sk.b];const dis=bd.open?"":" disabled";
        const st=tt=>{const nm=esc(nmOf(m,tt.toUpperCase()));const nn=sk[tt];return `<div class="yn-skt"><small>${nm}</small><div><button data-act="betSk" data-t="${tt}" data-d="-1" aria-label="${nm} golünü azalt"${dis||(nn<=0?" disabled":"")}>−</button><b class="num" aria-live="polite">${nn}</b><button data-act="betSk" data-t="${tt}" data-d="1" aria-label="${nm} golünü artır"${dis||(nn>=20?" disabled":"")}>+</button></div></div>`};
        c=`<div class="yn-sk2">${st("a")}${st("b")}</div>`+(od?`<div class="yn-t2o yn-t2o1">${ot("skor",{s:v,odd:od},`${sk.a}–${sk.b} biter`,`Skor tahmini · ${sk.a}–${sk.b}`)}</div>`:"")}
      else{const M=bd.markets.filter(k=>bjGrp(k.k)===g);c=M.map(k=>`${M.length>1?`<small class="yn-t2alt">${esc(k.t)}</small>`:""}<div class="yn-t2o yn-t2o${Math.min(k.o.length,3)}">${k.o.map(o=>ot(k.k,o,esc(o.l),k.t+" · "+o.l)).join("")}</div>`).join("")}
      h+=`<section class="yn-t2m"><h3>${t}</h3>${c}</section>`}
    else h+=`<section class="yn-t2m yn-t2p">${P2.map(x=>`<div class="yn-t2r">${ynFoto(x.p,"yn-t2f")}<span class="yn-t2rn"><b>${esc(shortName(nameOf(x.p)))}</b><small>${esc((EPOS[ynPosM(m,x.p)]||[])[1]||ynPosM(m,x.p))} · ${esc(nmOf(m,x.side||"A"))}</small></span><div class="yn-t2ro">${x.o.map(o=>ot(o.k,{s:"e",odd:o.odd},esc(o.l),nameOf(x.p)+" · "+o.l,"yn-od-k")).join("")}</div></div>`).join("")}</section>`}
  let bar="";
  if(bd.open&&BET.slip.length){const mx=sum?Math.max(0,sum.bal):0;const od=betOdd();const a=+BET.amt||0;const kb=BET.slip.length>1;
    const Q=[[100,"100"],[500,"500"],[1000,"1.000"]].filter(([v])=>v<mx);const hep=mx>0&&a===mx;const dg=a>0&&!hep&&!Q.some(([v])=>v===a);
    h+=`<h3 class="yn-et">SEÇİMLERİN</h3>${BET.slip.map(l=>`<div class="yn-tl"><span>${esc(l.l)}</span><b class="num">${fO(l.odd)}</b><button data-act="betPick" data-k="${esc(l.k)}" data-v="${esc(l.s)}" aria-label="Seçimi çıkar">${YN_IC.x}</button></div>`).join("")}`;
    // 20 Aralık (Mihraç: "Diğer" gizli ve anlaşılmıyordu): tutar paneli seçim olunca hep açık; bakiye yetmezse bunu söyler
    const ac=true;const pan=mx<10?`<div class="yn-tbp"><p class="yt-tbn">Sikken Yetmiyor</p></div>`:`<div class="yn-tbp"><div class="yn-tbq">${Q.map(([v,l])=>`<button class="${a===v?"on":""}" data-act="betAmt" data-v="${v}" aria-pressed="${a===v}">${l}</button>`).join("")}${mx>0?`<button class="${hep?"on":""}" data-act="betAmt" data-v="${mx}" aria-pressed="${hep}">Tümü</button>`:""}</div><label class="yn-tbi"><span>Tutar</span><input id="betAmt" type="number" inputmode="numeric" min="10" max="${mx}" step="10" value="${dg?esc(a):""}" placeholder="yaz (en çok ${fJ(mx)})"></label></div>`;
    bar=`<div class="yn-tbar yn-t2bar${ac?" ac":""}">${pan}<div class="yn-tbr"><button class="yn-tbu yn-t2n" data-act="tog" data-k="tbAc" aria-expanded="${ac}" aria-label="Tutarı seç">${BET.slip.length}</button><button class="yn-tbt" data-act="tog" data-k="tbAc" aria-expanded="${ac}"><small>KUPONUM · ORAN ${fO(od)}</small><b class="num">${a?"<span id=\"betStk\">"+fJ(a)+"</span> → <span id=\"betWin\">"+fJ(Math.round(a*od))+"</span>":"Tutar Seç"}</b></button><button class="yn-tbg" data-act="betPlace" data-id="${esc(m.id)}"${BET.busy||!a?" disabled":""}>Tahmin Yap</button><button class="yn-tbx" data-act="betClear" aria-label="Seçimleri temizle">${YN_IC.x}</button></div></div>`}
  return `<div class="yn yn-eski yn-tz yn-t2${bar?" yn-tz-bar":""}">${h}${uy}${bar||ynDock(false)}</div>`}


// Tahmin ve Düello ortak oyuncu satırı: küçük fotoğraf + ad + mevki, dokununca seçenekleri altında açılır
function ynOyS(id,pos,on,at,dis){return `<button class="yn-ps${on?" on":""}" ${at}${dis?" disabled":""} aria-expanded="${!!on}">${ynFoto(id,"yn-psf")}<span class="yn-psn"><b>${esc(shortName(nameOf(id)))}</b><em>${esc(pos||"")}</em></span><span class="yn-psr" aria-hidden="true">${ynI(on?"minus":"plus",16)}</span></button>`}
const ynPosM=(m,id)=>{const e=epIn(m,id)||eposOf(P(id));return e||""};
/* ---- Düello (yeni): gelen teklifler, meydan oku (kime, neyine), sıralama ---- */
function ynDuello(){const sh=S.pg,m=sh&&S.matches.find(x=>x.id===sh.mid);const me=myPid();if(!m||!me)return ynEski(viewOyun);
  return inM(m,()=>{const open=duOpen(m);const D0=duMine(m,me);const sira=sh.rtab==="sira";const red=sh.rtab==="red";
    const d=parseYmd(m.date);const wk=(()=>{const L=fin().filter(x=>yrOf(x)===yrOf(m));const i=L.findIndex(x=>x.id===m.id);return(i>=0?i+1:L.length+1)+". hafta"})();
    const ust=esc(GUNLER[d.getDay()]+" "+String(m.time||"21:00").slice(0,5)+" · "+wk);
    const sag=sira?"":`<button class="yn-pilk" data-act="duTab" data-v="sira">Sıralama</button>`;
    const geri=sira||red?'data-act="duTab" data-v=""':'data-act="pgBack"';
    if(red)return `<div class="yn yn-eski">${ynUstBar(ust,"Reddedilenler","",geri)}<div class="yn-ic">${duRedHtml(m,me)}</div>${ynDock(false)}</div>`;
    if(sira){const md=S.f.dsr==="sezon"?"sezon":"hafta";const R=md==="hafta"?duTally(duOf(m)):duTally(fin().filter(x=>!isExt(x)).concat(m.state==="bitti"?[]:[m]).filter((x,i,A)=>A.indexOf(x)===i).flatMap(duOf));
      const pm=m.state==="bitti"?m:duPrevM(m);const kr=pm&&duKingRec(pm.id);const ks=kr?duKs(kr):[];
      const SZ=[...new Set([...seasonsAll(),curYr()])].sort((a,b)=>b-a);const yy=selYr();let su="galibiyete göre",ssec="";
      {}
      let h=ssec+ynUstBar("","Düello",sag,geri)+`<nav class="yn-sek yn-sek-2" aria-label="Dönem"><button class="${md==="hafta"?"on":""}" data-act="tog1" data-k="dsr" data-v="hafta">Bu Hafta</button><button class="${md==="sezon"?"on":""}" data-act="tog1" data-k="dsr" data-v="sezon">Hepsi</button></nav>`+(su!=="galibiyete göre"?`<div class="yn-secs">${su}</div>`:"");
      if(R.length)h+=ytDuSira(R,me,md==="hafta"?ks:[]);
      else h+=`<div class="yn-bos">${md==="hafta"?"Bu Hafta Sonuç Yok":"Henüz Düello Yok"}</div>`;
      const akt=duOf(m).filter(x=>x.s==="kabul"&&!duBz(m,x));if(akt.length)h+=ynEtiket("SON DÜELLOLAR")+akt.slice(0,6).map(x=>{const r=duRes(m,x,x.a);const w=r&&r.r==="G"?x.a:r&&r.r==="M"?x.b:null;const ad=id=>id===me?`<span class="yn-benad">${esc(shortName(nameOf(id)))}</span>`:esc(shortName(nameOf(id)));
        return `<div class="yn-sat yn-sat-k yn-du-s"><b>${ad(x.a)} – ${ad(x.b)}</b><span class="yn-sag">${esc(duKisa(x.k))}${r?" · "+(w?(w===me?"sen kazandın":ad(w)+" kazandı"):"berabere"):""}</span></div>`}).join("");
      return `<div class="yn">${h}${ynDock(false)}</div>`}
    const acc=D0.filter(x=>x.b===me&&x.s==="kabul").length;const gel=D0.filter(x=>x.s==="bekliyor"&&x.b===me);const ben=D0.filter(x=>x.s==="bekliyor"&&x.a===me);const akt=D0.filter(x=>x.s==="kabul"||x.s==="gecersiz");const RD=D0.filter(x=>x.s==="red"||x.s==="iptal");
    const left=DU_MAX-D0.filter(x=>x.a===me&&(x.s==="bekliyor"||x.s==="kabul")).length;
    const T=duTally(fin().filter(x=>inYr(x)&&!isExt(x)).flatMap(duOf)).find(r=>r.p===me)||{w:0,l:0};
    const nk=(n,r)=>`<span class="yn-du2n" aria-hidden="true">${Array.from({length:DU_MAX},(_,i)=>`<i${i<n?` style="background:${r}"`:""}></i>`).join("")}</span>`;const lD=Math.max(0,left),lK=Math.max(0,DU_MAX-acc);
    const nk2=n=>`<span class="yt-nok" aria-hidden="true">${Array.from({length:DU_MAX},(_,i)=>`<i${i<n?' class="on"':""}></i>`).join("")}</span>`;
    let h=ynUstBar(ust,"Düello",sag,geri)+`<div class="yk3-ktg yt-ktg yt-duk"><div class="yn-kt yk3-kt yn-kt-altin"><small>Davet</small><b class="num">${lD}${nk2(lD)}</b><span>hakkın kaldı</span></div><div class="yn-kt yk3-kt yn-kt-altin"><small>Kabul</small><b class="num">${lK}${nk2(lK)}</b><span>hakkın kaldı</span></div><div class="yn-kt yk3-kt"><small>Sezon</small><b class="num"><i class="yt-g">${T.w}<small>G</small></i> <i class="yt-m">${T.l}<small>M</small></i></b><span>bu sezon</span></div></div>`;
    h+=gel.map(x=>`<section class="yn-sira yn-mt"><small>SIRA SENDE · ${esc(shortName(nameOf(x.a))).toLocaleUpperCase("tr")}</small><b data-bh="0">“${esc(duK(x.k))}”</b>${open?`<div class="yn-dg"><button class="yn-d yn-d-koyu" data-act="duYes" data-v="${x.id}"${acc>=DU_MAX?" disabled":""}>${acc>=DU_MAX?"Kabul hakkın doldu":"Kabul Et"}</button><button class="yn-d yn-d-cizgi" data-act="duNo" data-v="${x.id}">Reddet</button></div>`:""}</section>`).join("");
    if(ben.length)h+=ynEtiket("SENİN TEKLİFİN")+ben.map(x=>`<div class="yn-sat yn-sat-k yn-mt"><span><b>${esc(shortName(nameOf(x.b)))}</b><small>cevap bekliyor · ${esc(duKisa(x.k).toLocaleLowerCase("tr"))}</small></span>${open?`<button class="yn-d yn-d-gri" data-act="duCancel" data-v="${x.id}">Geri Çek</button>`:""}</div>`).join("");
    if(akt.length)h+=`<h3 class="yn-et yt-et2">${m.state==="bitti"?"SONUÇLAR":"BU HAFTA"} · ${akt.length} DÜELLO</h3>`+`<div class="yt-dul">${akt.map(x=>ytDuSatir(m,x,me)).join("")}</div>`;
    let alt="";
    if(open&&left>0){const L=plAll(m).filter(id=>id!==me&&realP(id)&&duKinds(m,me,id).length);const cnt=id=>(DU.rows||[]).filter(x=>x.m===m.id&&x.b===id&&x.s==="kabul").length;const rv=sh.rival&&L.includes(sh.rival)&&cnt(sh.rival)<DU_MAX?sh.rival:null;
      const K=rv?duKinds(m,me,rv):[];const has=k=>D0.some(x=>x.k===k&&(x.a===rv||x.b===rv));const kind=rv&&K.includes(sh.kind)&&!has(sh.kind)?sh.kind:null;
      const sdMe=sideOf(m,me);const rk=L.filter(id=>sideOf(m,id)!==sdMe),tm=L.filter(id=>sideOf(m,id)===sdMe);const dk=S.f.ddk==="tm"&&tm.length?"tm":"rk";
      if(tm.length)h+=`<nav class="yn-sek yn-sek-2 yn-mt" aria-label="Kime">${rk.length?`<button class="${dk==="rk"?"on":""}" data-act="tog1" data-k="ddk" data-v="rk">Rakipler</button>`:""}${tm.length?`<button class="${dk==="tm"?"on":""}" data-act="tog1" data-k="ddk" data-v="tm">Takımın</button>`:""}</nav>`;
      // 20 Aralık (Mihraç: kaydırmalı büyük kartlar kötü): A · Izgara, seçilen oyuncunun sözleri altta
      {const DL=(dk==="tm"?tm:rk);const sel=sh.rival&&DL.includes(sh.rival)&&cnt(sh.rival)<DU_MAX?sh.rival:null;
        h+=`<div class="yt-izg">${DL.map(id=>{const full=cnt(id)>=DU_MAX;const on=sel===id;return `<button class="yt-iz${on?" on":""}${full?" dolu":""}" data-act="duSec" data-p="${esc(id)}" data-v=""${full?" disabled":""} aria-pressed="${on}">${ykHf(id)}<b>${esc(shortName(nameOf(id)))}</b><small class="num">${full?"hakkı doldu":Math.floor(+ovrOf(id)||0)+" · "+esc(ynPosM(m,id))}</small></button>`}).join("")}</div>`;
        if(sel){const KK=duKinds(m,me,sel);const hs=k=>D0.some(x=>x.k===k&&(x.a===sel||x.b===sel));
          h+=`<h3 class="yn-et yt-et2">${esc(firstName(shortName(nameOf(sel)))).toLocaleUpperCase("tr")} · SÖZÜN</h3><div class="yt-soz" role="radiogroup">${KK.filter(k=>!hs(k)).map(k=>`<button role="radio" class="${kind===k?"on":""}" data-act="duSec" data-p="${esc(sel)}" data-v="${k}" aria-checked="${kind===k}"><span>${esc(duK(k))}</span><i aria-hidden="true">${kind===k?ynI("check",14):""}</i></button>`).join("")||`<div class="yn-bos">Bütün Düellolar Yapıldı</div>`}</div>`}}
      if(rv&&kind)alt=`<div class="yn-tbar yn-t2bar yt-dubar"><div class="yn-tbr"><span class="yn-tbt yn-dbt"><small>${esc(firstName(shortName(nameOf(rv)))).toLocaleUpperCase("tr")}</small><b>“${esc(duK(kind))}”</b></span><button class="yn-tbg" data-act="duSend">Düelloya Çağır</button></div></div>`}
    if(!gel.length&&!ben.length&&!akt.length&&!(open&&left>0))h+=`<div class="yn-bos">${m.state==="bitti"?"Bu Maçta Düello Yok":"Bu Hafta Düello Yok"}</div>`;
    if(RD.length)h+=`<button class="yn-link" data-act="duTab" data-v="red">Reddedilenler (${RD.length})</button>`;
    return `<div class="yn${alt?" yn-tz-bar":""}">${h}${alt||ynDock(false)}</div>`})}


function ynBildirim(){const n=zYeniBildirim();const me=myPid();const L=[];
  const tic=(ad)=>`<span class="yn-bni" style="color:#F3F4FA">${ynI(ad,20)}</span>`;
  const TUR={kadro:["t-shirt","#8F8BFF"],not:["star","#7BE0B0"],kura:["trophy","#FFE3A8"],oda:["chats-circle","#C9CCFF"]};
  try{zBnVeri().forEach(x=>{const t=TUR[x.tur]||["bell","#C9CCFF"];L.push({ts:x.ts||0,ic:tic(t[0],t[1]),t:x.t,alt:x.alt,act:x.act,at:x.at,nw:x.nw})})}catch(_){}
  try{const T=betUnread();if(T)L.push({ts:Date.now(),ic:tic("coins"),t:"Tahmin",alt:T+" yeni bildirim",act:"tab",at:' data-tab="iddia"',nw:true})}catch(_){}
  try{gmNotes("du").forEach(x=>L.push({ts:x.ts||0,ic:x.p?ynFoto(x.p,"yn-bnf"):tic(x.ic==="kupa"?"crown":"sword",x.ic==="kupa"?"#FFE3A8":"#FF8A5C"),t:x.t,alt:"",act:"zDuello",at:x.m?` data-mid="${esc(x.m)}"`:"",nw:x.nw}))}catch(_){}
  L.sort((a,b)=>b.ts-a.ts);const bug=new Date();bug.setHours(0,0,0,0);const B0=bug.getTime(),H0=B0-6*864e5;
  const grp=ts=>ts>=B0?"BUGÜN":ts>=H0?"BU HAFTA":"DAHA ÖNCE";let son="",h="";
  L.forEach(x=>{const g=grp(x.ts);if(g!==son){h+=`<h3 class="yn-et yn-bng">${g}</h3>`;son=g}
    h+=`<button class="yn-bn${x.nw?" yeni":""}" data-act="${x.act}"${x.at||""}>${x.ic}<span class="yn-bnt"><b>${x.t}</b>${x.alt?`<small>${x.alt}</small>`:""}</span>${x.nw?'<i class="yn-bnn" aria-label="yeni"></i>':""}</button>`});
  if(!L.length)h=`<div class="yn-bos">Henüz Bildirim Yok</div>`;
  return `<div class="yn">${ynUstBar("","Bildirimler",n?`<button class="yn-pilk" data-act="zOkundu">Okundu Yap</button>`:'<span class="yn-yuv-bos"></span>','data-act="zGeri"')}<div class="yn-bnl">${h}</div>${ynDock(false)}</div>`}

/* ---- Her şey: orta düğmeyle açılan kare ızgara (H3) ---- */
function ynZil(){const bn=zYeniBildirim();return `<button class="yn-yuv yn-zil" data-act="tab" data-tab="bildirim" aria-label="Bildirimler${bn?", "+bn+" yeni":""}">${YN_IC.zil}${bn?'<span class="yn-nokta"></span>':""}</button>`}
// kadro açıklanmış ve oyuncu kadroda değilse Düello karesi hiç görünmez (18 Aralık kararı)
function duKadroDisi(){const me=myPid();const om=openMatch();if(!me||!om||om.state!=="takim")return false;return !sideOf(om,me)}
// 20 Aralık renkli gruplar: Lig mor, Oyuncular yeşil, Oyun sarı, Yönetim turuncu; simge renkli dairede
function ynHerMenu(){const me=myPid();const T=[];const t=(ad,ic,at,ek,g)=>T.push(`<button class="yn-her-k yn-hg-${g}" ${at}><span class="yn-her-i">${ynI(ic,22)}</span><b>${ad}</b>${ek||""}</button>`);
  // 20 Aralık: Lig (Puan durumu açılır; Fikstür ve İstatistik onun sekmeleri), Kupa ayrı ekran
  t("Lig","list-numbers",'data-act="tab" data-tab="lig"',"","lig");if(CUP())t("Kupa","trophy",'data-act="tab" data-tab="kupa"',"","lig");t("Oyuncular","users-three",'data-act="tab" data-tab="kartlar"',"","oyuncu");
  if(me&&!S.fol){const du=(DU.rows||[]).filter(d=>d.s==="bekliyor"&&d.b===me).length;if(!tahminYok())t("Tahmin","coins",'data-act="tab" data-tab="iddia"',"","oyun");if(!duKadroDisi())t("Düello","sword",'data-act="zDuello"',du?`<span class="yn-say">${du}</span>`:"","oyun")}
  if(S.admin)t("Maçı Yönet","sliders-horizontal",'data-act="tab" data-tab="yonet"',yStep()?'<span class="yn-nokta"></span>':"","yonet");
  return `<div class="yn yn-her yn-herm"><button class="yn-her-dim" data-act="herKapa" aria-label="Kapat"></button><div class="yn-her-ic"><div class="yn-her-g">${T.join("")}</div></div></div>`}
function ynHerTasi(){try{const ac=S.f.herAc&&S.tab==="mac"&&!S.view&&!S.sheet&&!S.pg;if(!ac)S.f.herAc=0;let h=document.getElementById("ynHerH");
  if(!ac){if(h){h.replaceChildren();h._yx=""}document.documentElement.classList.remove("yn-herac");return}
  // 21 Aralık: her çizimde menü baştan kurulup açılış hareketi yeniden oynuyordu (tarayıcı kodu farklı yazdığı için karşılaştırma hep "farklı" çıkıyordu): son çizilen metinle karşılaştır;
  // menü açıkken içeriği değişirse (veri yeni geldi) yalnız düğmeler yenilenir, açılış hareketi tekrar oynamaz
  if(!h)h=document.body.appendChild(Object.assign(document.createElement("div"),{id:"ynHerH"}));const x=ynHerMenu();
  if(h._yx!==x){const m=h.querySelector(".yn-herm");const g=m&&!m.classList.contains("kap")&&m.querySelector(".yn-her-g");
    if(g){const t=document.createElement("div");t.innerHTML=x;const g2=t.querySelector(".yn-her-g");if(g2){m.classList.add("sabit");g.innerHTML=g2.innerHTML}else h.innerHTML=x}else h.innerHTML=x;h._yx=x}
  document.documentElement.classList.add("yn-herac")}catch(_){}}
/* ---- Her şey ---- */

/* ================= çizim kiti: Ben alt sayfaları (P2–P11, Y15–Y19) ================= */
const ykUst=(ust,t,sag)=>ynUstBar(ust,t,sag,'data-act="zGeri"');
const ykEt=(t,sag)=>`<div class="yk-et"><span>${t}</span><span>${sag==null?"":sag}</span></div>`;
const ykGit=(t,sag,at,k)=>`<button class="yk-git${k?" k":""}" ${at}><span>${t}</span><span>${sag||""}${YN_IC.ok}</span></button>`;
const ykAlan=(l,v,at)=>at?`<button class="yk-alan" ${at}><span><small>${l}</small><b>${v}</b></span>${YN_IC.ok}</button>`:`<div class="yk-alan"><span><small>${l}</small><b>${v}</b></span></div>`;
const ykSw=(t,on,at,alt)=>`<div class="yk-ac"><span>${t}${alt?`<small>${alt}</small>`:""}</span><button class="yk-sw" role="switch" aria-checked="${!!on}" aria-label="${ynE(t)}" ${at}><i><i></i></i></button></div>`;
const ykAv=(src,cls)=>`<span class="yk-av${cls?" "+cls:""}">${src?`<img src="${ynE(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:YN_SIL}</span>`;
function ykSayfa(ust,t,ic,alt,sag){const A=(alt||[]).filter(Boolean);const H=A.reduce((s,b)=>s+(/yk-b (sade|kirmizi)/.test(b)?44:60),0)+Math.max(0,A.length-1)*8;
  return `<div class="yn yk" style="--yk-alt:${H}px">${ykUst(ust,t,sag)}${ic}${A.length?`<div class="yk-alt">${A.join("")}</div>`:""}</div>`}
const ykB=(t,at,cls)=>`<button class="yk-b${cls?" "+cls:""}" ${at}>${t}</button>`;
const ykSurum=()=>/^\d{12}$/.test(APP_V)?APP_V.slice(4,6)+"."+APP_V.slice(2,4):"";
const ykGrup=()=>ynE((S.settings&&S.settings.group_name)||"");

function ykBen(){const p=P(S.me);if(!p)return null;const o=Math.floor(+ovrOf(p.id)||0);const e=eposOf(p);const sev=fcSev(o);
  const h=`<button class="yn-benh ${YN_FX[sev]}" data-act="open" data-id="${esc(p.id)}"><span class="yn-benh-y"><b>${esc(shortName(p.name))}</b><small>${esc((EPOS[e]?EPOS[e][1]:e)+" · reyting "+o)}</small><span class="yn-benh-a">${ynSevE(sev)}<em>KARTIMI AÇ</em></span></span>${ynFoto(p.id,"yn-benh-f")}</button>`;
  // 19 Aralık (A · Sade liste): BU HAFTA (Durumum, Bildirimler) ve HESAP (Takımlarım, Arkadaş davet et, Ayarlar, Yardım ve destek)
  const nk=c=>`<i class="yk-nk" style="background:${c}"></i>`;let R="";
  if(S.session&&isMember()){const st=stOf(p);const yn=zYeniBildirim();
    R+=ykEt("BU HAFTA")+`<div>${ykGit("Durumum",nk(st==="hazir"?"#7BE0B0":st==="sakat"||st==="hasta"?"#FF8A5C":"#6E7391")+esc((STATUS[st]||{}).label||"Hazır"),'data-act="tab" data-tab="bdurum"')}${ykGit("Bildirimler",yn?nk("#FF8A5C")+yn+" yeni":"",'data-act="tab" data-tab="bildirim"')}</div>`}
  let H="";const nt=S.hub?(S.hub.mine||[]).length:0;
  if(S.session)H+=ykGit("Takımlarım",nt?nt+" takım":"",'data-act="hub"');
  if(S.admin)H+=ykGit("Takım ve Sezon",curYr()+". Sezon",'data-act="benTakim"');// 19 Aralık: Maçı yönet içinden buraya taşındı (yalnız yönetici)
  if(S.session&&isMember())H+=ykGit("Arkadaş Davet Et","",'data-act="setp" data-v="pay"');
  if(isMember()&&tahminYasYok())H+=`<div class="yk-git yk-not"><span>Tahmin için yaşın girilmeli · yöneticine söyle</span></div>`;// yaşı boş oyuncuya tek satır (19 Aralık kararı)
  H+=ykGit("Ayarlar","",'data-act="setp" data-v="ayar"');
  H+=ykGit("Yardım ve Destek","",'data-act="setp" data-v="yardim"');
  return `<div class="yn yk">${ykUst("","Ben")}${h}${R}${ykEt("HESAP")}<div>${H}</div></div>`}

function ykAyar(){let h="";
  if(S.session&&isMember()){const on=PUSH.st==="acik",can=on||PUSH.st==="kapali"||PUSH.st==="ios";
    h+=ykEt("BİLDİRİMLER")+"<div>"+ykSw("Bildirimler",on,`data-act="${on?"pushOff":"pushOn"}"${can&&!PUSH.busy?"":" disabled"}`,on||PUSH.st==="kapali"?"":ynE(pushSub()));
    if(on){const t=pushTurSay();h+=ykGit("Bildirim Türleri",t.n===t.t?"hepsi açık":turKac(t),'data-act="setp" data-v="pturler"');h+=ykSw("Sessiz Saatler",!!PUSH.quiet,'data-act="pushQuiet"',"00:00–08:00")}
    h+=ykSw("Uygunsuz Kelimeleri Gizle",kfrOn(),'data-act="kfrT"',"Soyunma Odasında")+"</div>"}
  let R="";if(S.session){const p=S.me&&P(S.me);R+=ykGit("Hesap",p?esc(shortName(p.name)):"",'data-act="setp" data-v="hesapy"')}
  if(!S.session)R+=ykGit("Giriş Yap","",'data-act="loginSheet"');
  if(isOwner())R+=ykGit("Platform","",'data-act="setp" data-v="platform"');
  h+=(S.session&&isMember()?ykEt("HESAP"):"")+`<div class="yk-ic">${R}</div>`;const v=ykSurum();
  return ykSayfa(v?"Sürüm "+v:"","Ayarlar",h)}

function ykTurler(){if(!(S.session&&isMember())||PUSH.st!=="acik")return null;const t=pushTurSay();
  const h=`<div class="yk-ic">${pushCats().map(([k,ad,alt])=>ykSw(ad,!(PUSH.off||[]).includes(k),`data-act="pushCat" data-k="${k}"`,ynE(alt))).join("")}</div>`;
  return ykSayfa(t.n===t.t?"hepsi açık":turKac(t)+" açık","Bildirim Türleri",h)}
const turKac=t=>t.t+" türden "+t.n+(["","'i","'si","'ü","'ü","'i","'sı","'si","'i","'u"][t.n]||"'i");

function ykHesap(){if(!S.session)return null;const u=S.session.user||{},md=u.user_metadata||{};const p=S.me&&P(S.me);const yas=p?ageOf(p):null;
  const ed=S.admin&&p?'data-act="hzFoto"':"";
  let h=`<div class="yk-ic">${ykAlan("Ad",esc((p?p.name:md.full_name||md.name)||"–"),ed)}${ykAlan("E-posta",esc(u.email||"–"))}`;
  if(p){h+=ykAlan("Yaş",yas!=null?String(yas):"Girilmedi · Tahmin İçin Gerekli",ed);if(S.admin)h+=ykAlan("Fotoğraf","Değiştir",ed)}
  h+=ykGit("Gizlilik","",'data-act="setp" data-v="gizlilik"')+"</div>";
  const A=[ykB("Çıkış Yap",'data-act="signOut"')];
  if(S.mem&&S.mem.status==="onayli")A.push(ykB(S.f.leave?"Emin misin? Tekrar Dokun":"Takımdan Ayrıl",'data-act="leaveTeam"',"kirmizi"));
  A.push(ykB("Hesabı Sil",'data-act="setp" data-v="hesap"',"sade"));
  return ykSayfa(ykGrup()+" · "+(S.mem&&S.mem.role==="yonetici"?"yönetici":"oyuncu"),"Hesap",h,A)}

const YK_SSS=[["Ücretli mi?","Hayır, Yelek ücretsiz."],
  ["Takıma Nasıl Katılırım?","Yöneticinin gönderdiği linke gir, giriş yap ve listeden kartını seç. Linkin yoksa takım kodunu yazabilirsin. Kartın yoksa yeni kart iste. Yönetici onaylayınca içeridesin."],
  ["Kendi Takımımı Nasıl Kurarım?","Giriş yap, Takımlarım ekranında “Yeni takım kur”a dokun; takımın adını ve maç gününü yaz. İsteğin onaylanınca oyuncularını ekler, ekibini linkle davet edersin."],
  ["Soyunma Odasını Kimler Görür?","Sadece o maçta aynı takımda oynayanlar. Karşı takım ve takipçiler göremez. Maç bitince iki oda da bir gün boyunca takımın bütün üyelerine açılır, sonra kapanır ve mesajlar silinir. Sonraki maçın kadrosu açıklanırsa daha erken kapanır."],
  ["Reytingim Neye Göre Değişir?","Maç notuna göre. Not; gol, asist, maç sonucu, takım arkadaşlarının oyları ve varsa saha verilerinden çıkar."],
  ["Oylamada kimin ne verdiği görünür mü?","Hayır. Herkes oyların dağılımını görür; kimin kime ne verdiğini sadece yönetici görür."],
  ["Verilerimizi Kimler Görür?","Sadece takımın onayladığı üyeler. Takipçiler yalnızca skor ve puan durumunu görür. Takımlar birbirinin verisini göremez."],
  ["Tahmin oyunu nedir, para gerekir mi?","Hayır. Her hafta her oyuncuya 5.000 sikke verilir; maç sonucu, gol sayısı ve oyuncular üzerine arkadaşlar arasında tahmin yaparsın. Sikke tamamen temsilidir: satın alınamaz, paraya çevrilemez, karşılığında ödül verilmez. Bir bahis ya da şans oyunu değildir. Yine de tahmin oyunu yalnızca 18 yaş ve üzeri oyunculara açıktır; yaş, oyuncu kartındaki doğum yılına göre belirlenir."],
  ["Instagram'dan Açınca Giriş Olmuyor","Instagram'ın tarayıcısı Google girişine izin vermiyor. E-postana gelen kodla gir ya da linki Safari veya Chrome'da aç."],
  ["Mağazadan mı İndiriliyor?","Hayır, tarayıcıdan açılır. Ana ekrana eklersen uygulama gibi çalışır ve bildirim alırsın."]];
const ykAcc=(k,i,t,ic)=>{const on=S.f[k]===String(i);return `<button class="yk-acc" data-act="tog1" data-k="${k}" data-v="${on?"":i}" aria-expanded="${on}"><span>${t}</span>${YN_IC.asagi}</button>${on?`<div class="yk-acc-p">${ic}</div>`:""}`};
const YK_POSTA="yelek.destek@gmail.com";
function ykYardim(){const uy=S.session&&isMember();const nb=((S.mem&&S.mem.blocks)||[]).length;
  let h=`<div class="yk-ic">${ykGit("Puanlama Kuralları","",'data-act="tab" data-tab="kurallar"')}${ykGit("Telefona ekle",isIOS()?"iPhone":/Android/i.test(navigator.userAgent)?"Android":"",'data-act="setp" data-v="tel"')}<a class="yk-git" href="mailto:${YK_POSTA}"><span>Bize Yaz</span><span>e-posta${YN_IC.ok}</span></a>${ykGit("Şikâyet Et","",'data-act="setp" data-v="destek"')}${uy?ykGit("Engellediklerin",String(nb),'data-act="setp" data-v="engel"'):""}</div>`;
  h+=ykEt("SIK SORULANLAR")+"<div>"+YK_SSS.map(([q,a],i)=>ykAcc("ykSss",i,q,`<p>${a}</p>`)).join("")+"</div>";
  return ykSayfa("","Yardım ve Destek",h)}

const YK_KONU=[["mesaj","Mesaj ya da Yorum"],["oyuncu","Oyuncu ya da Fotoğraf"],["yonetici","Yönetici Hakkında"]];
function ykDestek(){const k=S.f.dsK||"mesaj";
  let h=ykEt("KONU")+`<div class="yk-cipg" role="radiogroup" aria-label="Konu">${YK_KONU.map(([v,t])=>`<button class="yk-cip" role="radio" aria-checked="${k===v}" data-act="tog1" data-k="dsK" data-v="${v}">${t}</button>`).join("")}</div>`;
  h+=`<label class="yk-lab"><span>Ne Oldu?</span><textarea rows="4" placeholder="Kısaca yaz" data-bind="dsT">${esc(S.f.dsT||"")}</textarea></label>`;
  return ykSayfa("","Şikâyet Et",h,[ykB("Şikâyeti Gönder",'data-act="ykSik"',"ana")])}
function ykEngel(){if(!(S.session&&isMember()))return null;const B=(S.mem&&S.mem.blocks)||[];
  const h=B.length?`<div class="yk-ic">${B.map(i=>`<div class="yk-kisi b">${ykAv(photoOf(i))}<span><b>${esc(nameOf(i))}</b></span><button class="yk-kb" data-act="blkSet" data-id="${esc(i)}" data-v="0">Engeli Kaldır</button></div>`).join("")}</div>`:`<div class="yn-bos">Engellediğin Kimse Yok</div>`;
  return ykSayfa(B.length?B.length+" kişi":"","Engellediklerin",h)}

function ykGizlilik(){if(!S.gz){S.gz="…";fetch("gizlilik.html",{cache:"no-cache"}).then(r=>r.text()).then(t=>{const d=new DOMParser().parseFromString(t,"text/html");const L=[];
    d.querySelectorAll("h2").forEach(h=>{if(h.id==="en")return;let b="",x=h.nextElementSibling;while(x&&x.tagName!=="H2"){b+=x.outerHTML;x=x.nextElementSibling}L.push([h.textContent.replace(/^\s*\d+\.\s*/,"").trim(),b])});S.gz=L;render(true)}).catch(()=>{S.gz=[];render(true)})}
  const L=Array.isArray(S.gz)?S.gz:[];
  const h=`<div style="margin-top:4px">${L.map(([t,b],i)=>{const on=S.f.ykGz===String(i);return `<button class="yk-nacc" data-act="tog1" data-k="ykGz" data-v="${on?"":i}" aria-expanded="${on}"><em>${i+1}</em><span>${esc(t)}</span>${YN_IC.asagi}</button>${on?`<div class="yk-acc-p">${b.replace(/<script[\s\S]*?<\/script>/gi,"")}</div>`:""}`}).join("")}</div>`;
  return ykSayfa(L.length?L.length+" başlık":"","Gizlilik",S.gz==="…"?`<div class="yn-bos">Yükleniyor…</div>`:h)}

function ykTel(){const k=(b,A)=>`<div class="yk-kutu"><h4>${b}</h4>${A.map((t,i)=>`<div class="yk-adm"><i>${i+1}</i><span>${t}</span></div>`).join("")}</div>`;
  const ip=k("IPHONE · SAFARI",["Alttaki Paylaş düğmesine bas","Ana Ekrana Ekle'yi seç"]),an=k("ANDROID · CHROME",["Sağ üstteki üç noktaya bas","Ana Ekrana Ekle'yi seç"]);
  const h=isIOS()?ip:/Android/i.test(navigator.userAgent)?an:ip+an;// yalnız kendi telefonunun adımları; bilgisayarda ikisi
  return ykSayfa("uygulama gibi tam ekran","Telefona Ekle",h,[BIP?ykB("Ana Ekrana Ekle",'data-act="kurEkle"',"ana"):""])}


function ykDavet(){const u=teamLink(true);const code=S.settings.slug||"";
  let h=`<div class="yk-kopya"><span><small>Davet Linki</small><b>${esc(u.replace(/^https?:\/\//,""))}</b></span><button data-act="copy" data-txt="${esc(u)}">Kopyala</button></div>`;
  if(code)h+=`<div class="yk-kopya"><span><small>Takım Kodu</small><b data-bh="0">${esc(code)}</b></span><button data-act="copy" data-txt="${esc(code)}">Kopyala</button></div>`;
  return ykSayfa(ykGrup(),"Arkadaş Davet Et",h)}

function ykUyeler(){if(!S.admin)return null;if(!S.memList){memLoad();return ykSayfa("","Üyelik İstekleri",`<div class="yn-bos">Yükleniyor…</div>`)}
  const L=S.memList,pend=L.filter(m=>m.status==="bekliyor"),ok=L.filter(m=>m.status==="onayli");const myId=S.session&&S.session.user&&S.session.user.id;
  const taken=new Set(ok.map(m=>m.player_id).filter(Boolean));const f=S.f.mem||(S.f.mem={});
  const kartAd=id=>{const p=P(id);if(!p)return"Kart Seç";const e=eposOf(p);return esc(shortName(p.name))+" · "+esc(EPOS[e]?EPOS[e][1]:e)+" · "+Math.round(ovrOf(p.id))};
  const opt=sel=>`<option value="">Kart seç…</option>`+S.players.filter(p=>!taken.has(p.id)||p.id===sel).sort((a,b)=>a.name.localeCompare(b.name,"tr")).map(p=>`<option value="${esc(p.id)}"${p.id===sel?" selected":""}>${esc(p.name)}</option>`).join("");
  const ust=(m,alt)=>`<div class="yk-ist">${ykAv(m.avatar)}<div><b>${esc(m.name||m.email||"İsimsiz")}</b><small>${alt}</small></div></div>`;
  const pc=m=>{const no=`<button data-act="memNo" data-id="${esc(m.user_id)}">Reddet</button>`;
    if(m.new_card&&!f["x_"+m.user_id]){const c=m.new_card;
      return `<div class="yk-kart b">${ust(m,"Yeni kart · "+esc(EPOS[c.epos]?EPOS[c.epos][1]:c.epos)+(c.alt?" / "+esc(EPOS[c.alt]?EPOS[c.alt][1]:c.alt):"")+" · "+c.age+" yaş")}<div class="yk-iki">${no}<button class="ana" data-act="memNew" data-id="${esc(m.user_id)}">Kartı Oluştur ve Onayla</button></div><button class="yk-lnk" data-act="tog" data-k="mem_x" data-u="${esc(m.user_id)}">Mevcut Bir Karta Bağla</button></div>`}
    const cl=m.claim&&P(m.claim);const sel=f["p_"+m.user_id]||m.claim||"";const adm=!!f["r_"+m.user_id];const hd=sel&&ok.find(o=>o.player_id===sel&&o.user_id!==m.user_id);
    return `<div class="yk-kart b">${ust(m,cl?esc(shortName(cl.name))+" kartını seçti":"Kart Seçmedi")}
      <label class="yk-sec"><span><small>Bağlanacak Kart</small><b>${kartAd(sel)}</b></span>${YN_IC.asagi}<select data-bind="mem.p_${esc(m.user_id)}" aria-label="Bağlanacak kart">${opt(sel)}</select></label>
      <button class="yk-swk" role="switch" aria-checked="${adm}" data-act="memRole" data-id="${esc(m.user_id)}">Yönetici Yap<i><i></i></i></button>
      ${hd?`<p class="yk-uyar2">Bu kart ${esc(hd.name||hd.email||"başka bir hesap")} hesabına bağlı. Aynı kişinin ikinci hesabıysa kartı bu hesaba taşı.</p><div class="yk-iki">${no}<button class="ana" data-act="memMove" data-id="${esc(m.user_id)}">Kartı Taşı ve Onayla</button></div>`
        :`<div class="yk-iki">${no}<button class="ana" data-act="memOk" data-id="${esc(m.user_id)}">Onayla</button></div>`}${m.new_card?`<button class="yk-lnk" data-act="tog" data-k="mem_x" data-u="${esc(m.user_id)}">Yeni Kart İsteğine Dön</button>`:""}</div>`};
  const or=m=>{const pl=m.player_id&&P(m.player_id);const me=m.user_id===myId;const ask=S.f.memDel===m.user_id;const e=pl?eposOf(pl):"";
    return `<div class="yk-kisi">${ykAv(pl?photoOf(pl.id):m.avatar)}<span><b>${esc(pl?shortName(pl.name):(m.name||m.email))}${m.role==="yonetici"?" <em>YÖNETİCİ</em>":""}</b><small>${pl?esc(EPOS[e]?EPOS[e][1]:e):"kart bağlı değil"}</small></span>
      ${me?'<span class="yk-sen">SEN</span>':ask?`<button class="yk-kb" data-act="memNo" data-id="${esc(m.user_id)}">Kaldır</button><button class="yk-kb" data-act="memDel" data-id="">Vazgeç</button>`:`<button class="yk-yuvx" data-act="memDel" data-id="${esc(m.user_id)}" aria-label="Üyeliği kaldır">${ynI("x",20)}</button>`}</div>`};
  let h="";if(pend.length)h+=ykEt("ONAY BEKLEYEN",pend.length)+pend.map(pc).join("");
  h+=ykEt("ONAYLI",ok.length)+(ok.length?`<div>${ok.map(or).join("")}</div>`:`<div class="yn-bos">Onaylı Üye Yok</div>`);
  return ykSayfa((pend.length?pend.length+" bekliyor · ":"")+ok.length+" üye","Üyelik İstekleri",h)}

function ykGecmis(){if(!S.admin)return null;const sag='<button class="yk-kb" data-act="audLoad">Yenile</button>';
  if(!S.audit){audLoad();return ykSayfa("son değişiklikler","Değişiklik Geçmişi",`<div class="yn-bos">Yükleniyor…</div>`,null,sag)}
  const h=S.audit.length?`<div class="yk-ic">${S.audit.map(r=>`<div class="yk-kay"><b>${esc(audText(r))}</b><small>${esc(r.who||"Yönetici")} · ${audAgo(r.at)}</small></div>`).join("")}</div>`:`<div class="yn-bos">Henüz Kayıt Yok</div>`;
  return ykSayfa("son değişiklikler","Değişiklik Geçmişi",h,null,sag)}

/* yönetici: oyuncu düzenlemede fotoğraf temizliği. Kayıtlı fotoğraf telefonda temizlenir, önce/sonra gösterilir; Kaydet'e basılmadan değişmez */
/* fotoğraf menüsü: düzenleme penceresinin dışında, sayfanın en üstünde çizilir; böylece ekranın altına yapışır */
function ftMenuHtml(){const p=P(S.sheet.id);if(!p)return"";const ph=photoOf(p.id);
  return `<div class="yw-perde" data-act="tog" data-k="ftMenu"></div><div class="yw-dlg" role="dialog" aria-label="Fotoğrafı Düzenle"><div class="tut"></div><div class="yk-et"><span>FOTOĞRAF</span><span></span></div>`+
    `<label class="yw-dlg-r ft-dos">${ph?"Fotoğrafı Değiştir":"Fotoğraf Yükle"}<input type="file" accept="image/*" data-photo="${esc(p.id)}" aria-label="${ph?"Fotoğrafı Değiştir":"Fotoğraf Yükle"}"></label>`+
    (ph&&S.photos[p.id]?`<button class="yw-dlg-r" data-act="ftTek" data-id="${esc(p.id)}"${S.f.ftB?" disabled":""}>Fotoğrafı Temizle</button><button class="yw-dlg-r k" data-act="delPhoto" data-id="${esc(p.id)}">Fotoğrafı Kaldır</button>`:"")+
    `<button class="yw-dlg-v" data-act="tog" data-k="ftMenu">Vazgeç</button></div>`}
function ftMenuTasi(){try{const ac=S.admin&&S.f.ftMenu&&S.sheet&&S.sheet.type==="pedit";let h=document.getElementById("ftMenuH");
  if(!ac){if(S.f.ftMenu&&!(S.sheet&&S.sheet.type==="pedit"))S.f.ftMenu=0;if(h){h.replaceChildren();h._yx=""}return}
  if(!h)h=document.body.appendChild(Object.assign(document.createElement("div"),{id:"ftMenuH",className:"yn"}));const x=ftMenuHtml();if(h._yx!==x){h.innerHTML=x;h._yx=x}}catch(_){}}
async function ftTek(id){const d=S.photos[id];S.f.ftMenu=0;if(!S.admin||!d||S.f.ftB)return;S.f.ftB=1;S.f.ftPrev=null;render(true);
  try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=d});const r=phArtik(img);const u=r.n?phKodla(r.c):"";
    if(u)S.f.ftPrev={id,once:d,sonra:u};else toast("Temizlenecek yer bulunamadı")}catch(_){toast("Fotoğraf okunamadı")}
  S.f.ftB=0;render(true)}
async function ftTekKaydet(){const v=S.f.ftPrev;if(!S.admin||!v||S.f.ftB)return;S.f.ftB=1;render(true);
  try{const w=await rpc("admin_set_photo",{p_pin:S.pin||"",p_id:v.id,p_data:v.sonra});if(w&&w.ok){S.photos[v.id]=v.sonra;idbSet("ph",{ph:S.photos,v:S.phv});S.f.ftPrev=null;toast("Fotoğraf temizlendi")}else toast("Fotoğraf kaydedilemedi, tekrar dene")}
  catch(_){toast("Fotoğraf kaydedilemedi, tekrar dene")}S.f.ftB=0;render(true)}


const YK_SKT={mesaj:"MESAJ YA DA YORUM",yorum:"MESAJ YA DA YORUM",oyuncu:"OYUNCU YA DA FOTOĞRAF"};
function ykSikayetler(){if(!S.admin)return null;
  if(!S.reps||S._repsT!==TID){S._repsT=TID;S.reps=null;rpc("report_list",{}).then(r=>{S.reps=(r&&r.rows)||[];if(S.mem)S.mem.reports=S.reps.length;render(true)}).catch(()=>{S.reps=[];render(true)});return ykSayfa("","Şikâyetler",`<div class="yn-bos">Yükleniyor…</div>`)}
  const T=x=>x.k==="mesaj"?"Soyunma Odasındaki Bir Mesaj":x.k==="yorum"?"Bir Tahmin Yorumu":(x.p?esc(shortName(nameOf(x.p)))+" kartı ya da fotoğrafı":"Bir Oyuncu Kartı");
  const h=S.reps.length?S.reps.map(x=>`<div class="yk-kart"><div class="yk-kart-u"><span>${YK_SKT[x.k]||"İÇERİK"}</span><span>${new Date(x.at).toLocaleDateString("tr-TR",{day:"numeric",month:"long"}).toLocaleUpperCase("tr-TR")}</span></div><b>${T(x)}</b>${x.snap&&x.k!=="oyuncu"?`<q>${esc(x.snap)}</q>`:""}<small>Şikâyet eden: ${x.by?esc(shortName(nameOf(x.by))):"üye"}${x.why?" · "+esc(x.why):""}</small><button class="yk-kb2" data-act="repClose" data-v="${x.id}">Şikâyeti Kapat</button></div>`).join(""):`<div class="yn-bos">Açık Şikâyet Yok</div>`;
  return ykSayfa(S.reps.length+" açık","Şikâyetler",h)}

function ykTakimSil(){if(!(S.admin&&TID!==1))return null;
  return ykSayfa("geri alınamaz","Takımı Sil",`<div class="yk-uyari">Oyuncular, maçlar, kartlar, fotoğraflar ve üyelikler kalıcı olarak silinir.</div><label class="yk-lab"><span>Onaylamak için takımın adını yaz</span><input type="text" data-bind="tdel" value="${esc(S.f.tdel||"")}" placeholder="${esc(S.settings.group_name)}" autocomplete="off"></label>`,
    [ykB("Takımı Kalıcı Olarak Sil",'data-act="teamDel"',"tehlike")])}

var YK_ALT={pturler:ykTurler,engel:ykEngel,ayar:ykAyar,hesapy:ykHesap,yardim:ykYardim,destek:ykDestek,gizlilik:ykGizlilik,tel:ykTel,hesap:()=>ykDelAcc(),pay:ykDavet,uyeler:ykUyeler,gecmis:ykGecmis,sikayet:ykSikayetler,sil:ykTakimSil};
function ykAlt(){const f=YK_ALT[S.f.setp];return f?f():null}

/* ================= çizim kiti: giriş ve katılma (G1–G8) ================= */
function ykPos(bind,val,none,skip){return `<select data-bind="${bind}" aria-label="Mevki">${none?`<option value=""${val?"":" selected"}>Yok</option>`:""}${Object.keys(EPOS).filter(k=>k!==skip).map(k=>`<option value="${esc(k)}"${k===val?" selected":""}>${esc(EPOS[k][1])}</option>`).join("")}</select>`}
function ygBas(ust){const c=S.tcard;if(c===undefined&&TID>0){S.tcard=null;tcardLoad()}const nm=(c&&c.name)||S.settings.group_name||"Takım";
  const meta=c?[c.players?c.players+" oyuncu":"",((GUNLER[+c.day]||"")+" "+String(c.time||"").slice(0,5)).trim(),c.season?c.season+". Sezon":""].filter(Boolean).join(" · "):"";
  return `<div class="yg-hero"><div class="yg-av">${S.logo?`<img src="${esc(S.logo)}" alt="">`:esc(initials(nm))}</div><h1>${esc(nm)}</h1>${meta?`<p>${esc(meta)}</p>`:""}</div>`}
const ygSayfa=(ic,alt)=>ykSayfa("","",ic,alt).replace(/<header class="yn-ub">[\s\S]*?<\/header>/,"");
function ygGiris(){
  /* giriş: Maç gecesi sahnesi (Mihraç 21 Ara seçti C). Adlar ve lig adı temsili, gerçek oyunculardan bağımsız. Sahneler CSS ile döner. */
  const sil=ynI("user-dolu");const oy=(c,ad,alt,cls)=>`<span class="yg2-oy ${c}"><i>${sil}</i><b>${ad}</b>${alt?`<small>${alt}</small>`:""}</span>`;
  const k=[
    `<div class="yg2-k yg2-k1"><span class="yn-gh-1 yg2-i yg2-ia"></span><span class="yn-gh-1 yg2-i yg2-ib"></span><em class="yg2-et">MATCH DAY</em><small class="yg2-al">Gece Ligi · Pazartesi 21:00</small><div class="yg2-vs">${oy("efsane","Kaan","Takım Gücü 78")}<strong>VS</strong>${oy("yildiz","Arda","Takım Gücü 81")}</div></div>`,
    `<div class="yg2-k yg2-k2"><span class="yn-gh-1 yg2-i yg2-ic"></span><em class="yg2-et">8. HAFTA</em><span class="yg2-ta">${ynI("crown",22)}</span>${oy("ikon yg2-tek","Berk","Maçın Adamı · 9 Oy")}</div>`,
    `<div class="yg2-k yg2-k3"><span class="yn-gh-1 yg2-i yg2-id"></span><em class="yg2-et">KUPA FİNALİ</em><span class="yg2-ku">${ynI("trophy",72)}</span><b class="yg2-kb">Gece Ligi Kupası</b></div>`,
    `<div class="yg2-k yg2-k4"><span class="yn-gh-1 yg2-i yg2-ie"></span><em class="yg2-et">PUAN DURUMU</em><ol class="yg2-pd">${[["Kaan",19],["Arda",16],["Berk",15]].map(([n,p],i)=>`<li${i?"":' class="ilk"'}><span>${i+1}</span><i>${sil}</i><b>${n}</b><em>${p}</em></li>`).join("")}</ol></div>`];
  const sl=[["Sahada Oyna,","Burada Efsane Ol"],["Maçın Adamını","Takım Seçer"],["Kupa Gecesi","Bizim"],["Her Maç Puan,","Her Puan Sayılır"]];
  const cip=[["turuncu","soccer-ball","Gol"],["yesil","crown","Maçın Adamı"],["altin","trophy","Kupa"],["mor","ranking","Puan Durumu"],["sari","sword","Düello"],["yesil","identification-card","Oyuncu Kartı"]];
  const A=[];if(inApp()){A.push(`<a class="yk-b acik" href="${esc(extLink(curLink()))}" rel="noopener">${esc(brName())}'de aç</a>`)}else A.push(ykB(`<span class="yg-g">${G_SVG}</span>Google ile Devam Et`,'data-act="oauth" data-v="google"',"acik"));
  if(OTP_ON)A.push(ykB("E-postayla Devam Et",'data-act="ygEposta"'));
  return `<div class="yn yk yn-giris yg2" style="--yk-alt:${A.length*68-8}px"><div class="yg2-m"><span class="yn-logo">${YN_LOGO}<b>YELEK</b></span></div>
    <div class="yg2-sah" aria-hidden="true">${k.join("")}</div>
    <div class="yg2-cip" aria-hidden="true">${cip.map(([c,i,t])=>`<span class="yg2-c ${c}">${ynI(i,16)}${t}</span>`).join("")}</div>
    <div class="yg2-slo">${sl.map((x,i)=>`<h1 class="yg2-s yg2-s${i+1}"${i?' aria-hidden="true"':""}>${x[0]}<span>${x[1]}</span></h1>`).join("")}</div>
    <div class="yg2-nok" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="yk-alt">${A.join("")}</div></div>`}
function ygDavet(sess){const c=S.tcard;if(c===undefined&&TID>0){S.tcard=null;tcardLoad()}
  const A=[ykB("Evet, Oynuyorum",'data-act="intSet" data-v="katil"',"ana")];
  if(c&&c.followable)A.push(ykB("Hayır, Sadece Takip Edeceğim",`data-act="${sess?"folJoin":"folLogin"}"`));
  A.push(sess?ykB("Takımlarım",'data-act="hub"',"mor"):ykB("Zaten Üyeysen Giriş Yap",'data-act="loginSheet"',"mor"));
  return ygSayfa(ygBas(S.viaLink?"Davet Edildin":"Takım")+`<div class="yg-q">Bu Takımda Oynuyor musun?</div>`,A)}
function ygKatil(sess){
  if(!sess)return ygSayfa(ygBas(S.viaLink?"Davet Edildin":"Takım")+`<div class="yg-q">Bu Takımda Oynuyor musun?</div>`,[ykB("Giriş Yap ve Katıl",'data-act="loginSheet"',"ana"),ykB("Oynamıyorum, Sadece Takip Edeceğim",'data-act="intSet" data-v="takip"')]);
  const st=(S.mem&&S.mem.status)||"yok";const gn=esc(S.settings.group_name||"Takım");
  if(st==="bekliyor"&&!S.f.chg){const cl=S.mem.claim,nc=S.mem.new_card;const nm=cl?(claimList().find(p=>p.id===cl)||{}).n:nc?nc.name:"";
    const wp=PUSH.st==="acik"?"<p>Onaylanınca bildirim gelecek</p>":PUSH.st==="kapali"?ykB("Onaylanınca Bana Haber Ver",'data-act="pushOn"'):PUSH.st==="ios"?"<p>Haber almak için önce ana ekrana ekle</p>":"";
    return ygSayfa(ygBas("Katılma İsteği")+`<div class="yg-bek"><b>İsteğin Yöneticide</b>${nm?`<small>${esc(shortName(nm))} · ${cl?"seçtiğin kart":"yeni kart"}</small>`:""}${wp}</div>`,[ykB("Yanlış kart mı? Değiştir",'data-act="tog" data-k="chg"'),ykB("Çıkış yap",'data-act="signOut"',"sade")])}
  if(st==="reddedildi")return ygSayfa(ygBas("Katılma İsteği")+`<div class="yg-bek"><b>İsteğin Onaylanmadı</b></div>`,[ykB("Takımlarım",'data-act="hub"'),ykB("Çıkış Yap",'data-act="signOut"',"sade")]);
  // Geri oturumu kapatmaz: kodla başka takıma bakan üye kendi takımına döner, yoksa Takımlarım açılır
  const onc=+LS.get("y_onceki")||0;const geri=st==="bekliyor"?'data-act="tog" data-k="chg"':LS.get("y_kat")===String(TID)?'data-act="intSet" data-v="takip"':onc&&onc!==TID?`data-act="teamGo" data-id="${onc}" data-v=""`:'data-act="hub"';
  if(S.f.ncOpen){const c=S.f.nc||(S.f.nc={name:"",epos:"MO",alt:"",age:""});
    const h=`<label class="yk-lab"><span>Ad Soyad</span><input type="text" maxlength="40" autocomplete="name" data-bind="nc.name" value="${esc(c.name)}" placeholder="Adın ve soyadın"></label>
      <div class="yk-iki2"><label class="yk-lab"><span>Mevki</span>${ykPos("nc.epos",c.epos)}</label><label class="yk-lab"><span>Alternatif Mevki</span>${ykPos("nc.alt",c.alt,true,c.epos)}</label></div>
      <label class="yk-lab"><span>Yaş</span><input type="number" inputmode="numeric" min="13" max="80" data-bind="nc.age" value="${esc(c.age)}" placeholder="Yaşın"></label>`;
    return ykSayfa(gn+" · takıma katıl","Yeni Kart İste",h,[ykB("Kart İsteği Gönder",'data-act="ncReq"',"ana"),ykB("Listeden Kartımı Seçeyim",'data-act="tog" data-k="ncOpen"',"mor")]).replace('data-act="zGeri"','data-act="tog" data-k="ncOpen"')}
  const L=claimList().slice().sort((a,b)=>a.n.localeCompare(b.n,"tr"));const q=trq(S.f.clq||"");const v=S.f.claim||"";const R=q?L.filter(p=>trq(p.n).includes(q)):L;
  const sat=p=>{const pl=P(p.id);const e=pl?eposOf(pl):"";const on=p.id===v;return `<button class="yg-kart" role="radio" aria-checked="${on}" data-act="pick" data-id="${esc(p.id)}">${ykAv(pl?photoOf(pl.id):"")}<span><b>${esc(shortName(p.n))}</b>${pl?`<small>${esc(EPOS[e]?EPOS[e][1]:e)}</small>`:""}</span>${pl?`<em class="num">${Math.round(ovrOf(pl.id))}</em>`:""}</button>`};
  let h=L.length>8?`<label class="yk-lab yg-ara"><input type="text" id="clQ" enterkeyhint="search" value="${esc(S.f.clq||"")}" placeholder="Adını ara" autocomplete="off" aria-label="Kart ara"></label>`:"";
  h+=`<div role="radiogroup" aria-label="Kartını seç" id="clR" style="margin-top:4px">${!L.length?`<div class="yn-bos">Yükleniyor…</div>`:R.length?R.map(sat).join(""):`<div class="yn-bos">Bu Adla Oyuncu Yok</div>`}</div>`;
  const out=ykSayfa(gn+" · takıma katıl","Hangisi Sensin?",h,[ykB(st==="bekliyor"?"Seçimi Güncelle":"Katılma İsteği Gönder",'data-act="joinReq"'+(v?"":" disabled"),"ana"),st==="bekliyor"?"":ykB("Kartım listede yok",'data-act="tog" data-k="ncOpen"',"mor")]);
  return out.replace('data-act="zGeri"',geri)}
function ygTakimlarIc(){if(!S.hub){hubLoad();return `<div class="yn-bos">Yükleniyor…</div>`}
  const M=S.hub.mine||[];const TAG={yonetici:"Oyuncu · Yönetici",uye:"Oyuncu",bekliyor:"Onay Bekliyor",takim_onay:"Takım Onayı Bekliyor",takip:"Takipçi"};
  let h=M.map(t=>{const cur=t.id===TID;const go=!cur&&t.tag!=="takim_onay";
    return `<button class="yk-takim"${cur?' aria-current="true"':""}${go?` data-act="teamGo" data-id="${t.id}" data-v="${esc(t.slug||"")}"`:""}><i>${esc(initials(t.name))}</i><span><b>${esc(t.name)}</b><small>${TAG[t.tag]||""}</small></span>${t.tag==="takip"?`<em data-act="folSet" data-id="${t.id}" data-v="0" role="button" aria-label="${esc(t.name)} takibini bırak">BIRAK</em>`:cur?"<em>AÇIK</em>":go?YN_IC.ok:""}</button>`}).join("");
  h+=ykEt("TAKIMA KATIL")+`<form data-form="tcode"><label class="yk-lab"><span>Takım Kodu</span><input type="text" data-bind="tcode" value="${esc(S.f.tcode||"")}" autocomplete="off" autocapitalize="off"></label><div style="margin-top:12px"><button class="yk-b" type="submit">Devam</button></div></form>`;
  return h}
function ygTakimlar(geri){if(!S.session)return ykSayfa("","Takımlarım",ykGit("Giriş Yap","",'data-act="loginSheet"'));
  const n=S.hub?(S.hub.mine||[]).length:0;const A=[ykB("Yeni Takım Kur",'data-act="teamNew"',"ana")];
  if(S.fol||!isMember()){A.push(ykB("Çıkış Yap",'data-act="signOut"',"sade"));A.push(ykB("Hesabımı Sil",'data-act="delAcc"',"sade"))}
  const o=ykSayfa(n?n+" takım":"","Takımlarım",ygTakimlarIc(),A);return geri?o.replace('data-act="zGeri"',geri):o}
function ygVitrin(){const sess=!!S.session;const gen=!sess&&!S.viaLink;
  if(TID>0&&!gen&&(LS.get("y_int")||"takip")!=="katil")return ygDavet(sess);
  if(TID>0&&!gen)return ygKatil(sess);
  if(sess){const nm=(S.session.user&&S.session.user.user_metadata&&S.session.user.user_metadata.full_name||"").split(" ")[0];
    return ygTakimlar().replace(/<button class="yn-yuv"[^>]*data-act="zGeri"[^>]*>[\s\S]*?<\/button>/,'<span class="yn-yuv-bos"></span>').replace(/<small>[^<]*<\/small><h1>Takımlarım<\/h1>/,`<small>${nm?"Hoş geldin, "+esc(nm):"Hoş Geldin"}</small><h1>Takımlarım</h1>`)}
  return ygGiris()}
/* sayfa olarak açılan pencereler: Giriş (G2), Takım kur (G4), Takımlarım (G3) */
function ygLogin(){const o=S.f.otp||(S.f.otp={email:"",code:"",sent:false});const X='data-act="close"';
  if(!o.sent){const h=`<form data-form="otpSend" id="ygOtp"><div class="yg-h1">E-posta Adresin</div><label class="yk-lab"><span>E-posta</span><input type="email" inputmode="email" autocomplete="email" autocapitalize="off" data-bind="otp.email" value="${esc(o.email)}" placeholder="ornek@eposta.com"></label></form><div class="yg-not">Yöneticin yalnızca adını, e-postanı ve profil fotoğrafını görür.</div>`;
    const A=[];if(!inApp()&&!S.f.ygE)A.push(ykB(`<span class="yg-g">${G_SVG}</span>Google ile devam et`,'data-act="oauth" data-v="google"',"acik"));
    A.push(`<button class="yk-b ana" type="submit" form="ygOtp"${o.busy?" disabled":""}>${o.busy?"Gönderiliyor…":"Giriş Kodu Gönder"}</button>`);
    return ykSayfa("","Giriş Yap",h,A).replace('data-act="zGeri"',X)}
  const h=`<form data-form="otpVerify" id="ygOtp"><div class="yg-h1">E-postana Bak</div><div class="yg-not"><b>${esc(o.email)}</b> adresine bir giriş kodu gönderdik. Gelmediyse gereksiz klasörüne bak.</div><label class="yk-lab"><span>Giriş Kodu</span><input type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" data-bind="otp.code" value="${esc(o.code)}" placeholder="Kod"></label></form>`;
  return ykSayfa("","Giriş Yap",h,[`<button class="yk-b ana" type="submit" form="ygOtp"${o.busy?" disabled":""}>${o.busy?"Kontrol ediliyor…":"Giriş Yap"}</button>`,ykB("E-postayı Değiştir",'type="button" data-act="otpReset"',"mor")]).replace('data-act="zGeri"',X)}
function ygTeamNew(){const X='data-act="close"';
  if(!S.session)return ygLogin();
  if(S.f.tnSent)return ykSayfa("","Takım Kur",`<div class="yg-bek"><b>İsteğin Gönderildi</b><small>${esc(S.f.tnSent)}</small><p>Genelde 1 gün içinde onaylanır. Durumu Takımlarım'da görürsün.</p></div>`,[ykB("Tamam",X,"ana")]).replace('data-act="zGeri"',X);
  const f=S.f.tn||(S.f.tn={name:"",field:"",day:1,time:"21:00",ig:"",pn:(S.session.user&&S.session.user.user_metadata&&S.session.user.user_metadata.full_name)||"",epos:"MO",alt:"",age:""});
  const h=`<form data-form="teamNew" id="ygTn"><label class="yk-lab"><span>Takım Adı</span><input type="text" maxlength="40" required data-bind="tn.name" value="${esc(f.name)}" placeholder="Örn. Çarşamba Gücü"></label>
    <label class="yk-lab"><span>Halı Saha</span><input type="text" maxlength="60" data-bind="tn.field" value="${esc(f.field)}" placeholder="Örn. Yıldız Halı Saha"></label>
    <div class="yk-iki2"><label class="yk-lab"><span>Maç Günü</span><select data-bind="tn.day">${GUNLER.map((g,i)=>`<option value="${i}"${+f.day===i?" selected":""}>${g}</option>`).join("")}</select></label><label class="yk-lab"><span>Maç Saati</span>${timeSel("tnTime","tn.time",f.time)}</label></div>
    
    ${ykEt("SENİN KARTIN")}<label class="yk-lab"><span>Ad Soyad</span><input type="text" maxlength="40" autocomplete="name" data-bind="tn.pn" value="${esc(f.pn||"")}" placeholder="Adın ve soyadın"></label>
    <div class="yk-iki2"><label class="yk-lab"><span>Mevki</span>${ykPos("tn.epos",f.epos||"MO")}</label><label class="yk-lab"><span>Yaş</span><input type="number" inputmode="numeric" min="13" max="80" data-bind="tn.age" value="${esc(f.age||"")}" placeholder="Yaşın"></label></div>
</form>`;
  return ykSayfa("","Takım Kur",h,[`<button class="yk-b ana" type="submit" form="ygTn"${f.busy?" disabled":""}>Takım İsteği Gönder</button>`]).replace('data-act="zGeri"',X)}

/* ================= çizim kiti: Yönet (Y1–Y14) ================= */
const ywGeri='data-act="yn" data-k="ysub" data-v="" data-k2="ymid" data-v2=""';
const ywSayfa=(ust,t,ic,alt,sag)=>ykSayfa(ust,t,ic,alt,sag).replace('data-act="zGeri"',ywGeri);
const ywEski=h=>`<div class="yn-eski yw-esk">${h}</div>`;
const YW_ACK={"Maçı aç":"","Kadroyu kur":"oynayacakları işaretle","Skoru gir":"skor, goller ve asistler","Oylamayı kapat":"oylar gelince kapat","Saha verisini gir":"Akıllı Saha Verileri"};
/* Maçı yönet kökü (19 Aralık, A yönü): üstte bu maç kartı, yatay adım çubuğu, tek büyük "sıradaki" kartı; altta TAKIM satırları */
const YW_KISA={"Maçı aç":"Maç","Kadroyu kur":"Kadro","Skoru gir":"Skor","Oylamayı kapat":"Oylama","Saha verisini gir":"Saha"};
const YW_BEK={"Kadroyu kur":"Maç Açılınca","Skoru gir":"Maç Bitince Açılır","Oylamayı kapat":"Skor Girilince Açılır","Saha verisini gir":"Oylamadan Sonra"};
function ywHafta(om){const L=yAdimlar();const at=a=>a.act?` data-act="${a.act}"${a.at||""}`:"";let h="";
  if(om){const bt=om.state==="bitti";const saat=String(om.time||"").slice(0,5);
    const alt=[S.settings.field_name||"",bt?(+om.score_a||0)+" – "+(+om.score_b||0):om.state==="kayit"?yIsaretli(om)+" oyuncu işaretli":plOf(om,"A").length+" – "+plOf(om,"B").length+" kadro hazır"].filter(Boolean).join(" · ");
    const ac=bt?`data-act="mngOpen" data-id="${esc(om.id)}"`:'data-act="ySub" data-v="mng"';
    // 20 Aralık (A · Takımlı maç kartı): bitmemiş maçta tarih, iki takım ve kadro fotoğrafları; Maç ayarları kartın içinde geniş düğme. Saha ve hafta yazmaz (Mihraç)
    if(bt)h+=`<button class="yw-mk" ${ac}><span><small>BU MAÇ</small><b>${esc(yGunAd(om)+(saat?" · "+saat:""))}</b><span>${esc(alt)}</span></span><em>Düzelt${YN_IC.ok}</em></button>`;
    else{const d=parseYmd(om.date);const srt=k=>`<span class="yw-mk2-f">${plOf(om,k).slice(0,TEAM_SIZE).map(id=>ynFoto(id,"")).join("")}</span>`;
      const tk=k=>`<div class="yw-mk2-t"><i style="background:${YW_TR[k]}"></i><b>${esc(nmOf(om,k))}</b>${om.state==="kayit"?"":srt(k)}</div>`;
      h+=`<div class="yw-mk2"><small>BU MAÇ${yKupaAd(om)?" · "+esc(yKupaAd(om)).toLocaleUpperCase("tr"):""}</small><b class="yw-mk2-g">${esc(GUNLER[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()]+(saat?" · "+saat:""))}</b>${tk("A")}${tk("B")}${om.state==="kayit"?`<p class="yw-mk2-k">${kdAcik(om)?(yIsaretli(om)===CAP?CAP+" / "+CAP+" oyuncu seçili":Date.now()<kdTs(om)?`Kadroyu ${kdNe(om,1)} sistem belirleyecek`:`${CAP} oyuncu tamamlanınca kadroyu sistem belirleyecek`):`Kadro kuruluyor · ${yIsaretli(om)} oyuncu işaretli`}</p>`:om.kadro_sis?`<p class="yw-mk2-k">Kadroyu sistem kurdu</p>`:""}<button class="yw-mk2-a" ${ac}>${ynI("sliders-horizontal",18)}<span>Maç Ayarları</span><small>tarih · adlar · kadro</small>${YN_IC.ok}</button></div>`}}
  const son=L.reduce((x,a,i)=>a.dur==="ok"?i:x,-1);
  const s=L.find(a=>a.dur==="sira");const b=s?null:L.find(a=>a.dur!=="ok");
  // 20 Aralık (A · Çubuk ve kart ayrı): üç renk (yeşil bitti, turuncu sıradaki, gri sonra); sıradaki adım vakti gelmeden de saatli turuncu halkayla görünür
  const SH='<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 13V9"/></svg>';
  h+=`<div class="yw-adb" style="--d:${Math.max(0,son)/(L.length-1)}">${L.map(a=>{const tag=a.act?"button":"div";const c=a===b?"sonra":a.dur;return `<${tag} class="yw-ad ${c}"${at(a)}${a===s||a===b?' aria-current="step"':""}><i>${a.dur==="ok"?ynI("check",14):c==="sonra"?SH:""}</i><span>${YW_KISA[a.t]||a.t}</span></${tag}>`}).join("")}</div>`;
  // 20 Aralık (A · Simgeli satır): solda adımın simgesi, sağda açılış saati çipi ya da ok; sırası gelince turuncu dolu
  const YW_IC2={"Maçı aç":"calendar-dots","Kadroyu kur":"users-three","Skoru gir":"soccer-ball","Oylamayı kapat":"check-circle","Saha verisini gir":"chart-bar"};
  const SAAT='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 2.5h5"/></svg>';
  const kart=(a,on,alt,cip)=>{const tag=a.act?"button":"div";return `<${tag} class="yw-sira2${on?" on":""}"${at(a)}><span class="yw-sira2-i">${ynI(YW_IC2[a.t]||"check",22)}</span><span class="yw-sira2-m"><small>SIRADAKİ</small><b${a.ad?' class="uz"':""}>${a.ad||a.t}</b><span>${esc(alt?alt.charAt(0).toLocaleUpperCase("tr")+alt.slice(1):"")}</span></span>${cip?`<em class="yw-sira2-c">${SAAT}${esc(cip)}</em>`:on||a.act?`<i class="yw-sira2-o">${ynI("caret-right",18)}</i>`:""}</${tag}>`};
  if(s)h+=kart(s,1,s.alt||YW_ACK[s.t]||"");
  else if(b){const sk=b.t==="Skoru gir"&&om&&!mEnded(om);const cip=sk?(()=>{const d=new Date(matchTs(om)+36e5);return GUNK[d.getDay()]+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")})():"";
    h+=kart(b,0,sk?(YW_ACK[b.t]||""):(b.alt||YW_BEK[b.t]||""),cip)}
  return h}
function ywKok(){const om=openMatch(),lm=lastFinM();const tn=(S.settings&&S.settings.group_name)||"Yelek";
  const ust=om?[yGunAd(om),yKupaAd(om)||(fin().filter(m=>(+m.season||1)===curYr()).length+(om.state==="bitti"?0:1))+(yKupaAd(om)?"":". hafta")].filter(Boolean).join(" · "):tn;
  let h=(cupPenKart(CUP())||"")+cupPenDuzKart(CUP());
  h+=yRehberAcik()?ywEski(yRehber()):ywHafta(om);
  let R="";
  if(lm&&!lm.archived&&!(om&&om.state==="bitti"))R+=ykGit("Son Maçı Düzelt",esc([finalMi(lm)?"Final":"",fmtShort(lm.date),(+lm.score_a||0)+"–"+(+lm.score_b||0)].filter(Boolean).join(" · ")),`data-act="mngOpen" data-id="${esc(lm.id)}"`);
  cupPenDuzL(CUP()).slice(-2).forEach(i=>{const c=CUP(),m=cupMatch(c,i);R+=ykGit("Kupa Penaltısını Düzelt",esc(cupTakim(cupWin(c,i))),`data-act="cupPenAc" data-id="${esc(i)}"`)});
  {const n=S.players.filter(p=>!p.guest&&!p.archived).length;R+=ykGit("Oyuncular",String(n),'data-act="ySub" data-v="oyuncu"')}
  // 19 Aralık: Takım ve sezon Ben > HESAP altına taşındı (yalnız yönetici); Kupa satırı kaldırıldı (Kupa Lig içinden açılır, kura düğmesi orada)
  return ykSayfa(esc(ust),yRehberAcik()?"Hoş Geldin":"Maçı Yönet",h+`<div style="margin-top:22px">${ykEt("TAKIM")}</div><div class="yk-ic">${R}</div>`).replace('data-act="zGeri"','data-act="tab" data-tab="hersey"')}
function ywAc(){const d=S.f.newDate||nextDay(+S.settings.day);const tm=S.f.newTime||S.settings.time;const sg=sugg();const c=CUP(),cn=cupNext(c);
  let h=`<div class="yk-iki2"><label class="yk-lab"><span>Tarih</span><input type="date" data-bind="newDate" value="${esc(d)}"></label><label class="yk-lab"><span>Saat</span>${timeSel("nmTime","newTime",tm)}</label></div>`;
  if(S.settings.field_name)h+=`<label class="yk-lab"><span>Saha</span><input type="text" value="${esc(S.settings.field_name)}" readonly></label>`;
  h+=`<div class="yw-tur">Maç Türü</div><div class="yw-turg"><button aria-pressed="${!cn}" aria-disabled="true">Lig Maçı</button><button aria-pressed="${!!cn}" aria-disabled="true">Kupa Maçı</button></div>`;
  if(cn)h+=`<div class="yk-kart"><b>Kupa ${esc(CUP_RN[cn.r])}</b><small>${esc(cupTakim(cupSide(c,cn,"a")))} – ${esc(cupTakim(cupSide(c,cn,"b")))}</small></div>`;
  else h+=`<div class="yk-iki2"><label class="yk-lab"><span>1. takım</span><input type="text" maxlength="20" data-bind="newNameA" value="${esc(S.f.newNameA||"")}" placeholder="${esc(sg[0])}"></label><label class="yk-lab"><span>2. takım</span><input type="text" maxlength="20" data-bind="newNameB" value="${esc(S.f.newNameB||"")}" placeholder="${esc(sg[1])}"></label></div><button class="yk-lnk" style="width:auto;text-align:left;margin-top:12px" data-act="suggNew">Başka İsim Öner</button>`;
  return ywSayfa("Sıradaki Maç","Maçı aç",h,[ykB("Maçı aç",'data-act="createMatch"',"ana")])}
/* 20 Aralık: adım ekranları yeni görünüm (halka foto, seviye renkli not, simgeli üst kart). İşleyiş aynı. */
const ywSv=id=>{try{return fcSev(ovrOf(id))}catch(_){return"bro"}};
const ywHF=id=>`<span class="yw-hf sv-${ywSv(id)}">${ynFoto(id,"")}</span>`;
const ywRz=id=>`<em class="yw-rz sv-${ywSv(id)} num">${P(id)&&P(id).guest?"MİS":Math.round(ovrOf(id))}</em>`;
const ywUK=(ic,b,sm,pc)=>`<div class="yw-uk"><span class="yw-uk-i">${ynI(ic,22)}</span><span class="yw-uk-m"><b>${b}</b><small>${sm}</small>${pc==null?"":`<i class="yw-uk-b"><i style="width:${Math.max(0,Math.min(100,pc)).toFixed(0)}%"></i></i>`}</span></div>`;
/* 22 Aralık (Mihraç): yedek ve gelemeyen oyuncular da buradan kadroya girer. Yedekte "As Yap" oyuncuyu as kadroya geçirir;
   gelemeyende "Kadroya Al" durumunu Hazır yapıp işaretler. */
const ywHap=(tx,act,at,ad)=>`<button class="yw-hap" data-act="${act}" ${at} aria-label="${esc(ad)}: ${tx}">${tx}</button>`;
const ywDrm=p=>stOf(p)==="izinli"?"İzinde":STATUS[stOf(p)].label;
const ywAyir=L=>{const no=L.filter(p=>UNAVAIL.includes(stOf(p))),ok=L.filter(p=>!UNAVAIL.includes(stOf(p)));return{as:ok.filter(p=>!p.yedek),yd:ok.filter(p=>p.yedek),no}};
function ywKadro(m){if(S.f.ds&&S.f.ds.mid===m.id)return ywSecme(m);const M=esc(m.id);const prev=lastFinM();const d=kdTas(m),fark=kdFark(m),L=kdSecL(m),n=L.length,tam=n===CAP;const as=p=>!!(d&&d.as[p.id]),al=p=>!!(d&&d.al[p.id]);
  const R=S.players.filter(p=>!p.guest&&!p.archived).sort((a,b)=>(((m.rsvp||{})[b.id]==="g")-((m.rsvp||{})[a.id]==="g"))||a.name.localeCompare(b.name,"tr"));
  const G={as:R.filter(p=>al(p)||as(p)||(!kdYok(p)&&!p.yedek)),yd:R.filter(p=>!al(p)&&!as(p)&&!kdYok(p)&&p.yedek),no:R.filter(p=>!al(p)&&kdYok(p))};
  const ac=kdAcik(m),ts=kdTs(m),gec=Date.now()>=ts;
  const kz="kdz_"+m.id,zv=m.kadro_zaman!==undefined;let h=ac?`<${zv?"button":"div"} class="yw-sis${zv?" yw-sis-b":""}"${zv?` data-act="tog" data-k="${esc(kz)}" aria-expanded="${!!S.f[kz]}"`:""}><span class="yn-kdb-i">${ynI("users-three",22)}</span><span><b>Kadroyu Sistem Belirleyecek</b><small>${gec?(kdListTam(m)?"Birazdan açıklanacak":CAP+" oyuncu tamamlanınca açıklanacak"):kdNe(m)+" açıklanacak"}</small><span class="yw-sis-a">${gec?"":`<em data-bh="0"><span data-kdt="${ts}">${kdKal(ts-Date.now())}</span> kaldı</em>`}${zv?"<i>Değiştir</i>":""}</span></span></${zv?"button":"div"}>${zv&&S.f[kz]?ywKdz(m):""}`:"";
  h+=`<div class="yw-say${tam?" tam":""}" role="status"><span><b class="num">${n} / ${CAP}</b><small>${n<CAP?(CAP-n)+" oyuncu eksik":n>CAP?(n-CAP)+" oyuncu fazla":"Oyuncular tamam"}</small><em class="${fark?"":"ok"}">${fark?"Kaydedilmedi":"Kaydedildi"}</em></span><i><i style="width:${(Math.min(1,n/CAP)*100).toFixed(0)}%"></i></i></div>`+(fark?"":cupKadroUyari(m));
  if((m.team_a||[]).length&&(m.team_b||[]).length)h+=ykGit("Vazgeç, Kadrolar Aynı Kalsın","",`data-act="fwdTakim" data-id="${M}"`,1);
  if(prev&&n<CAP)h+=`<div class="yw-cipg"><button class="yw-cip" data-act="kdOnce" data-id="${M}">Geçen Maçtakileri Ekle</button></div>`;
  const mv=p=>esc(EPOS[eposOf(p)]?EPOS[eposOf(p)][1]:posOf(p));const ad=p=>shortName(p.name);
  const sec=(p,hap)=>{const on=kdSec(m,p);const b=`<button class="yw-sec" role="checkbox" aria-checked="${on}" data-act="kdTog" data-m="${M}" data-p="${esc(p.id)}">${ywHF(p.id)}<span><b>${esc(ad(p))}</b><small>${mv(p)}</small></span>${ywRz(p.id)}<i class="yw-tik">${on?ynI("check",16):""}</i></button>`;
    return hap?`<div class="yw-secr">${b}${hap}</div>`:b};
  h+=`<div style="margin-top:4px">${G.as.map(p=>sec(p)).join("")}</div>`;
  if(G.yd.length)h+=ykEt("YEDEKLER",G.yd.length+" oyuncu")+G.yd.map(p=>sec(p,ywHap("As Yap","kdAs",`data-m="${M}" data-id="${esc(p.id)}"`,ad(p)))).join("");
  if(G.no.length)h+=ykEt("GELEMEYENLER",G.no.length+" oyuncu")+G.no.map(p=>`<div class="yw-secr"><div class="yw-sec">${ywHF(p.id)}<span><b>${esc(ad(p))}</b><small>${mv(p)} · ${esc(ywDrm(p))}</small></span></div>${ywHap("Kadroya Al","kdAl",`data-m="${M}" data-id="${esc(p.id)}"`,ad(p))}</div>`).join("");
  if(ac)h+=`<div style="margin-top:18px">${ykGit("Beklemeden Kendin Kur","",`data-act="kdKur" data-id="${M}"`)}</div>`;
  h+=S.f.kdSor&&fark?`<div class="yw-alt2 kds-s"><p>Kaydetmeden çıkılsın mı?</p><button data-act="kdAt">Kaydetmeden Çık</button><button class="ana" data-act="kdKay" data-id="${M}" data-v="cik">Kaydet ve Çık</button></div>`
    :`<div class="yw-alt2 tek">${fark||ac?`<button class="${fark&&!S.f.kdIs?"ana":"pas"}" data-act="kdKay" data-id="${M}"${fark&&!S.f.kdIs?"":" disabled"}>${S.f.kdIs?"Kaydediliyor":fark?"Kaydet":"Kaydedildi"}</button>`:`<button class="ana" data-act="kdKur" data-id="${M}">Kadroyu Kur</button>`}</div>`;
  const sy=ywSayfa(esc(yGunAd(m)),"Kim Oynuyor?",h,null,`<button class="yn-yuv" data-act="copyTxt" data-id="${M}" data-v="rsvp" aria-label="Listeyi kopyala">${YN_IC.pay}</button>`);
  return fark?sy.replace(ywGeri,'data-act="kdCik"'):sy}
/* Maç ayarları (20 Aralık, B · Simgeli ayar kartları): üç ayar simgeli kartlarda; Katılım (kim geliyor listesini yeniden açma) kalktı, Mihraç'ın kararı; İptal et ince çerçeveli */
function ywMng(m){const M=esc(m.id);const kw="mw_"+m.id,kn="mn_"+m.id;const w=S.f["when_"+m.id]||{};const wch=(w.d&&w.d!==m.date)||(w.t&&w.t!==m.time);const kay=m.state==="kayit";
  const kart=(ic,l,v,at)=>`<button class="yw-ak" ${at}><span class="yw-ak-i">${ynI(ic,20)}</span><span class="yw-ak-m"><small>${l}</small><b>${v}</b></span>${YN_IC.ok}</button>`;
  let h=`<div class="yw-akl">${kart("calendar-dots","Tarih ve Saat",esc(GUNLER[parseYmd(m.date).getDay()]+" "+fmtShort(m.date)+" · "+String(m.time||"").slice(0,5)),`data-act="tog" data-k="${kw}" aria-expanded="${!!S.f[kw]}"`)}${S.f[kw]||wch?ywWhen(m):""}
    ${kdAcik(m)&&m.kadro_zaman!==undefined?kart("megaphone","Kadro Açıklama Zamanı",esc((z=>GUNLER[z.g]+" "+fmtShort(z.y)+" · "+z.t)(kdYer(kdTs(m)))),`data-act="tog" data-k="kdz_${M}" aria-expanded="${!!S.f["kdz_"+m.id]}"`)+(S.f["kdz_"+m.id]?ywKdz(m):""):""}
    ${kart("t-shirt","Takım Adları",esc(nmOf(m,"A"))+" · "+esc(nmOf(m,"B")),`data-act="tog" data-k="${kn}" aria-expanded="${!!S.f[kn]}"`)}${S.f[kn]?ywNames(m):""}
    ${kay?kart("users-three","Kim Oynuyor?",yIsaretli(m)+" / "+CAP+" oyuncu seçili",'data-act="ySub" data-v="kadro"'):kart("users-three","Kadrolar",plOf(m,"A").length+" – "+plOf(m,"B").length+" · Takımları düzenle",`data-act="editTeams" data-id="${M}"`)}</div>`;
  if(kay&&m.kadro_oto!=null&&!(m.team_a||[]).length)h+=`<button class="yw-kds" role="switch" aria-checked="${!!m.kadro_oto}" data-act="kdSis" data-id="${M}"><span><b>Kadroyu Sistem Belirlesin</b><small>${m.kadro_oto?kdNe(m)+" açıklar":"Kapalı, kadroyu sen kurarsın"}</small></span><i class="yk-an${m.kadro_oto?" on":""}"><i></i></i></button>`;
  if(S.f.iptal===m.id)h+=ywIptal(m);
  const A=[S.f.iptal===m.id?"":ykB("Maçı iptal et",`data-act="iptalAsk" data-id="${M}"`,"tehlike k56"),
    hasDraft(m)?ykB(S.f.delDraft===m.id?"Taslağı silmek için tekrar bas":"Taslağı Sil",`data-act="draftDel" data-id="${M}"`,"sade sil"):""];
  return ywSayfa(esc(yGunAd(m)),"Maç Ayarları",h,A)}
function ywDuz(m){const M=esc(m.id);const kn="mn_"+m.id;const vk=vOn(m)&&m.vote_closed_at&&!vOpen(m);
  let R=ykGit("Skoru, Golleri ve Asistleri Düzelt","",`data-act="reopen" data-id="${M}"`)+ykGit("Değerlendirme","",`data-act="evalOpen" data-id="${M}"`)+ykGit("Maç notunu elle değiştir","",`data-act="elOpen" data-id="${M}"`);
  if(vk)R+=ykGit(S.f.vReopen===m.id?"Açmak İçin Tekrar Bas":"Oylamayı Yeniden Aç","",`data-act="vReopen" data-id="${M}"`);
  if(vOpen(m))R+=ykGit("Oylama","açık",'data-act="ySub" data-v="oy"');
  R+=ykGit("Takım Adları",esc(nmOf(m,"A"))+" · "+esc(nmOf(m,"B")),`data-act="tog" data-k="${kn}" aria-expanded="${!!S.f[kn]}"`)+(S.f[kn]?ywNames(m):"");
  const h=(S.f.delMatch===m.id?`<div class="yk-uyari">Maç ve kartlara etkisi tamamen silinir. Maçta tahmin varsa sikkeler iade edilir.</div>`:"")+`<div style="margin-top:8px">${R}</div>`;
  return ywSayfa(esc([yKupaAd(m),fmtShort(m.date),(+m.score_a||0)+"–"+(+m.score_b||0)].filter(Boolean).join(" · ")),!m.calc&&!mDone(m)?"Maçı düzelt":"Son Maçı Düzelt",h,[ykB(S.f.delMatch===m.id?"Silmek için tekrar bas":"Maçı Sil",`data-act="delMatch" data-id="${M}"`,"sade sil")])}
function ywOy(m){const M=esc(m.id);const vs=S.vst[m.id];vsLoad(m.id);const pl=plAll(m).filter(id=>P(id)&&!P(id).guest);const vt=new Set(vs&&vs.voters||[]);
  const no=pl.filter(id=>!vt.has(id)),yes=pl.filter(id=>vt.has(id));const conf=S.f.vClose===m.id;const ust=fmtShort(m.date)+" · oylama "+(vOpen(m)?"açık":"kapandı");
  if(!vOpen(m)){const vk=m.vote_closed_at;let h=ywUK("check-circle",(vs&&vs.n!=null?vs.n:"–")+" oy verildi","Oylama Kapandı",null);
    if(vk)h+=`<div style="margin-top:8px">${ykGit(S.f.vReopen===m.id?"Açmak İçin Tekrar Bas":"Oylamayı Yeniden Aç","",`data-act="vReopen" data-id="${M}"`)}${m.vsum?ykGit("Oylama sonuçları","",`data-act="oySonuc" data-id="${M}"`):""}</div>`;
    return ywSayfa(esc(ust),"Oylama",h)}
  let h=ywUK("check-circle",vt.size+" / "+pl.length+" oy verildi",no.length?no.length+" kişi bekleniyor":"Herkes Oy Verdi",pl.length?vt.size/pl.length*100:0);
  if(no.length)h+=ykEt("OY VERMEYENLER",no.length)+no.map(id=>`<div class="yw-oyr">${ywHF(id)}<b>${esc(shortName(nameOf(id)))}</b><button class="yw-cip" data-act="voteOpen" data-id="${M}" data-v="${esc(id)}">Onun Adına Oyla</button></div>`).join("");
  if(yes.length)h+=ykEt("OY VERENLER",yes.length)+`<div class="yw-hfs" aria-label="${esc(yes.map(id=>shortName(nameOf(id))).join(", "))}">${yes.map(id=>ywHF(id)).join("")}</div><button class="yk-lnk" style="width:auto;text-align:left" data-act="vDet" data-id="${M}">Kim Kime Ne Verdi</button>`;
  if(conf)h+=vt.size<6?`<div class="yk-sor"><b>Oy yetersiz · ${vt.size}/6</b><p>Maçın Adamı, Fiyasko ve Haftanın golü seçilmeyecek. Notlar yalnız maç verisinden ve senin değerlendirmenden çıkacak. Değerlendirmeyi girdin mi?</p><div class="yk-iki"><button data-act="evalOpen" data-id="${M}">Değerlendirmeyi Gir</button><button class="ana" data-act="vClose" data-id="${M}">Yine de Kapat</button></div><button class="yk-lnk" data-act="vCloseNo">Vazgeç</button></div>`
    :`<div class="yk-sor"><b>Oylama Kapansın mı?</b><p>${vt.size} kişi oy verdi. Değerlendirmeler, Maçın Adamı, Fiyasko ve Haftanın golü oylardan çıkar; notlar ve kartlar kesinleşir, sonuç bildirimi gider.</p><div class="yk-iki"><button data-act="vCloseNo">Vazgeç</button><button class="ana" data-act="vClose" data-id="${M}">Onayla ve Kapat</button></div></div>`;
  return ywSayfa(esc(ust),"Oylama",h,conf?[]:[ykB("Oylamayı kapat",`data-act="vClose" data-id="${M}"`,"turuncu")])}
function ywOyuncu(){const L=S.players.filter(p=>!p.guest&&!p.archived).sort((a,b)=>(UNAVAIL.includes(stOf(b))-UNAVAIL.includes(stOf(a)))||(!!a.yedek-!!b.yedek)||a.name.localeCompare(b.name,"tr"));
  const h=`<div style="margin-top:6px">${L.map(p=>{const s=stOf(p);const lab=s==="hazir"&&p.yedek?"Yedek":s==="izinli"?"İzinde":(STATUS[s]||{}).label||"Hazır";const cls=s==="hazir"?(p.yedek?" m":""):UNAVAIL.includes(s)?" k":" g";
    return `<button class="yw-oyc" data-act="open" data-id="${esc(p.id)}">${ykAv(photoOf(p.id))}<span><b>${esc(shortName(p.name))}</b><small>${esc(eposOf(p))}</small></span><em class="yw-dur${cls}">${esc(lab)}</em>${YN_IC.ok}</button>`}).join("")}</div>`;
  return ywSayfa(L.length+" oyuncu","Oyuncular",h,null,`<button class="yw-ekle" data-act="addSheet" aria-label="Oyuncu ekle">${ynI("plus",20)}</button>`)}
function ywKura(){if(curYr()<2)return ywSayfa("","Kupa Kurası",`<div class="yn-bos">Kupa 2. Sezonda Başlar</div>`);
  if(CUP())return ywSayfa("","Kupa Kurası",`<div style="margin-top:8px">${ykGit("Kupa Ağacını Gör","",'data-act="tab" data-tab="kupa"')}</div>`);
  const L=asList();const om=openMatch();const fx=om&&om.state!=="bitti"&&om.cap_a&&om.cap_b;const hazir=L.length===14;
  let h=`<div class="yw-kura"><small>${hazir?"KURA HAZIR":"KURA BEKLİYOR"}</small><div><b class="num">${L.length}</b><span>as oyuncu${hazir?" · 7 eşleşme":" · 14 gerekir"}</span></div></div>`;
  h+=ykEt("OYUNCULAR",L.length)+`<div class="yw-cips">${L.map(p=>`<span>${esc(firstName(p.name))}</span>`).join("")}</div>`;
  if(fx)h+=ykEt("1. MAÇ SABİT")+`<div class="yw-sabit"><span>${esc(shortName(nameOf(om.cap_a)))}</span><small>kaptanlar</small><span>${esc(shortName(nameOf(om.cap_b)))}</span></div>`;
  return ywSayfa(curYr()+". Sezon · Yelek Kupası","Kupa Kurası",h,[ykB(S.f.cupKuraOk?"Emin misin? Kurayı Çek":"Kurayı Çek",'data-act="cupKura"',"turuncu")])}
function ywTakim(){const yon=S.mem&&S.mem.role==="yonetici";if(!S.memList&&yon)memLoad();const pend=(S.memList||[]).filter(m=>m.status==="bekliyor").length;const fo=!!S.settings.followable;const u=teamLink(true);
  const sw=(t,on,at)=>`<div class="yk-ac b"><span>${t}</span><button class="yk-sw" role="switch" aria-checked="${on}" aria-label="${t}" ${at}><i><i></i></i></button></div>`;
  let h=`<div class="yk-ic">${ykAlan("Takım",esc([S.settings.group_name||"Takım",[GUNLER[+S.settings.day]||"",String(S.settings.time||"").slice(0,5)].join(" ").trim(),S.settings.field_name||""].filter(Boolean).join(" · ")),'data-act="ySet" data-v="grup"').replace('class="yk-alan"','class="yk-alan" style="height:64px"')}
    ${ykGit("Davet Bağlantısı","kopyala",`data-act="copy" data-txt="${esc(u)}"`)}
    ${yon?ykGit("Üyelik İstekleri",pend?pend+" bekliyor":S.memList?"yok":"",'data-act="ySet" data-v="uyeler"'):""}
    ${ykGit("Sezon Uzunluğu",sLen()+" maç",'data-act="ySet" data-v="sezon"')}
    <div class="yk-git" style="cursor:default"><span>Sıralama Barajı</span><span>en az ${REG_MIN} maç</span></div>
    ${SZ_ON?ykGit("Önizlemeyi Kapat","",'data-act="szOnTog"'):""}
    ${yon?sw("Kilitli",!!S.gate,`data-act="gateSet" data-v="${S.gate?"0":"1"}"`)+sw("Takip edilebilir",fo,`data-act="folOpen" data-v="${fo?"0":"1"}"`):""}
    ${yon?ykGit("Değişiklik Geçmişi","",'data-act="ySet" data-v="gecmis"'):""}
    ${ykGit("Şikâyetler",S.mem&&S.mem.reports?S.mem.reports+" açık":"",'data-act="ySet" data-v="sikayet"')}
    ${yon&&TID!==1?ykGit("Takımı Sil","",'data-act="ySet" data-v="sil"'):""}</div>`;
  return S.f.yTkBen?ykSayfa("yönetici","Takım ve Sezon",h):ywSayfa("yönetici","Takım ve Sezon",h)}
function ywGrup(){const s=S.f.set||(S.f.set={...S.settings});
  let h=`<form data-form="settings" id="ywSet"><label class="yk-lab"><span>Ekip Adı</span><input type="text" maxlength="40" data-bind="set.group_name" value="${esc(s.group_name)}"></label>
    <label class="yk-lab"><span>Halı Saha</span><input type="text" maxlength="60" data-bind="set.field_name" value="${esc(s.field_name)}" placeholder="Örn. Yıldız Halı Saha"></label>
    <div class="yk-iki2"><label class="yk-lab"><span>Maç Günü</span><select data-bind="set.day">${GUNLER.map((g,i)=>`<option value="${i}"${+s.day===i?" selected":""}>${g}</option>`).join("")}</select></label><label class="yk-lab"><span>Saat</span>${timeSel("sTime","set.time",s.time)}</label></div></form>`;
  if("logo_v" in S.settings)h+=ykEt("LOGO")+`<div class="yk-kisi b">${ykAv(S.logo)}<span><b>Takım Logosu</b><small>${S.f.lgBusy?"Yükleniyor…":"Kare görsel en iyi sonucu verir"}</small></span><label class="yk-kb" for="lgFile" style="display:flex;align-items:center">${S.logo?"Değiştir":"Yükle"}</label><input class="vh" id="lgFile" type="file" accept="image/*" data-logo="1">${S.logo?`<button class="yk-yuvx" data-act="delLogo" aria-label="Logoyu kaldır">${ynI("x",20)}</button>`:""}</div>`;
  return ywSayfa("","Ekip ve saha",h,[`<button class="yk-b ana" type="submit" form="ywSet">Kaydet</button>`]).replace(ywGeri,'data-act="yn" data-k="ysub" data-v="takim"')}
function ywSezon(){const n=seasonCount(curYr()),L=sLen(),dn=seasonDone(curYr());const F=fin(),fz=F.filter(m=>m.calc).length;
  let h=`<div class="yw-sayi"><b class="num">${n}<small> / ${L}</small></b><span>${curYr()}. Sezon${dn?" · tamamlandı":""}</span></div><div class="yw-cub" style="--n:${L}">${Array.from({length:L},(_,i)=>`<i${i<n?' class="on"':""}></i>`).join("")}</div>`;
  h+=`<label class="yk-lab"><span>Sezondaki maç sayısı</span><select data-bind="sLen">${sezonSec(L).map(x=>`<option value="${x}"${x===+(S.f.sLen||L)?" selected":""}>${x} maç</option>`).join("")}</select></label>`;
  h+=ykEt("GELİŞMİŞ")+`<div>${ykGit(S.f.cReset?"Emin misin?":"Sezonu Yeniden Hesapla",F.length?fz+"/"+F.length+" maç kesin":"",'data-act="calcReset"')}${dn||!n?"":ykGit(S.f.sClose?"Emin misin?":"Sezonu Şimdi Bitir","",'data-act="seasonClose"')}</div>`;
  return ywSayfa(curYr()+". Sezon","Sezon",h,[ykB("Kaydet",'data-act="seasonSave"',"ana")]).replace(ywGeri,'data-act="yn" data-k="ysub" data-v="takim"')}
/* Maçı yönet alt parçaları yeni düzende (19 Aralık): tarih, takım adları, iptal, değerlendirme, elle not, kim kime ne verdi, saha verisi. Eylemler eskisiyle aynı. */
const ywKapat=o=>o.replace('data-act="zGeri"','data-act="close"');
function ywWhen(m){const k="when_"+m.id;const w=S.f[k]||{};const d=w.d||m.date,t=w.t||m.time||"21:00";const M=esc(m.id);
  return `<div class="yw-form"><div class="yk-iki2"><label class="yk-lab"><span>Tarih</span><input type="date" data-bind="${k}.d" value="${esc(d)}"></label><label class="yk-lab"><span>Saat</span>${timeSel("wt_"+M,k+".t",t)}</label></div><button class="yk-b ana k48" data-act="setWhen" data-id="${M}">${m.state==="takim"?"Ertele ve Haber Ver":"Tarihi Kaydet"}</button></div>`}
function ywNames(m){const k="nm_"+m.id;const w=S.f[k]||{};const a=w.a??(m.name_a||""),b=w.b??(m.name_b||"");const M=esc(m.id);
  return `<div class="yw-form"><div class="yk-iki2"><label class="yk-lab"><span>1. takım</span><input type="text" maxlength="20" data-bind="${k}.a" value="${esc(a)}" placeholder="1. takım adı" autocomplete="off"></label><label class="yk-lab"><span>2. takım</span><input type="text" maxlength="20" data-bind="${k}.b" value="${esc(b)}" placeholder="2. takım adı" autocomplete="off"></label></div><button class="yk-b ana k48" data-act="setNames" data-id="${M}">İsimleri Kaydet</button></div>`}
function ywIptal(m){if(isExt(m)||m.state==="bitti")return"";const M=esc(m.id);
  return `<div class="yk-sor"><b>Maç İptal Edilsin mi?</b><p>Fikstürde "İptal" olarak kalır. Tahminler iade edilir, düellolar iptal olur, oyunculara haber gider. Geri alınamaz.${cupOfMid(CUP(),m.id)?" Kupa eşleşmesi bir sonraki maça kalır.":""}</p><div class="yk-iki"><button data-act="iptalAsk" data-id="${M}">Vazgeç</button><button class="ana tur" data-act="iptalOk" data-id="${M}">İptal Et</button></div></div>`}
// değerlendirme: oyuncu başına dört seçenek; penaltı ve çizgi isteğe bağlı
function ywPerf(m,sd,skey){skey=skey||"sd_"+m.id;const SK=esc(skey),M=esc(m.id);const pl=plAll(m);const pf=sd.perf||{};const c=[0,0,0,0];pl.forEach(id=>{if(pf[id])c[pf[id]-1]++});
  const qd=perfQuota(pl.length);const ad=i=>NOTE.perf[i+1][1].toLocaleLowerCase("tr");
  let h=`<p class="yk-bos">Önerilen: ${qd.map((x,i)=>x+" "+ad(i)).join(" · ")}<br>Seçtiğin: ${c.map((x,i)=>x+" "+ad(i)).join(" · ")}</p>`;
  h+=["A","B"].map(k=>ykEt(esc(TEAM[k]).toLocaleUpperCase("tr"))+plOf(m,k).map(id=>`<div class="yw-dg"><b>${esc(shortName(nameOf(id)))}</b><div class="yw-pfs">${[1,2,3,4].map(v=>`<button class="p${v}" aria-pressed="${pf[id]===v}" data-act="perf" data-s="${SK}" data-m="${M}" data-p="${esc(id)}" data-v="${v}">${NOTE.perf[v][1]}</button>`).join("")}</div></div>`).join("")).join("");
  const exOpen=S.f["exo_"+skey]||EXK.some(k=>Object.values(sd[k]||{}).some(Boolean));
  if(!exOpen)h+=`<button class="yw-lnk" data-act="tog" data-k="exo_${SK}">Penaltı ve Çizgiden Çıkarma Ekle</button>`;
  else h+=EXK.map(k=>ykEt(EXL[k].toLocaleUpperCase("tr"))+`<div class="yw-cipg">${pl.map(id=>{const v=(sd[k]||{})[id]||0;const at=d=>`data-act="exTap" data-s="${SK}" data-m="${M}" data-k="${k}" data-p="${esc(id)}" data-d="${d}"`;
    return `<button class="yw-cip" aria-pressed="${!!v}" ${at(v?-1:1)}>${esc(shortName(nameOf(id)))}${v>1?" ×"+v:""}</button>${v?`<button class="yw-cip" ${at(1)} aria-label="${esc(shortName(nameOf(id)))} bir daha ekle">+1</button>`:""}`}).join("")}</div>`).join("");
  return h}
function ywEval(){const m=S.matches.find(x=>x.id===S.sheet.mid);const ev=m&&S.f["ev_"+m.id];if(!m||!S.admin||!ev)return"";
  return inM(m,()=>ywKapat(ykSayfa(esc(fmtShort(m.date)+" · "+TEAM.A+" "+m.score_a+" – "+m.score_b+" "+TEAM.B),"Değerlendirme",ywPerf(m,ev,"ev_"+m.id),[ykB("Kaydet, kartları güncelle",`data-act="saveEval" data-id="${esc(m.id)}"`,"ana")])))}
function ywElnot(){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!m||!S.admin)return"";
  return inM(m,()=>{const inf=S.mInfo[m.id]||{pts:{}};const f=S.f["el_"+m.id]||(S.f["el_"+m.id]={});
    const rows=plAll(m).map(id=>{const r=inf.pts[id];if(!r)return"";const au=r.auto!=null?r.auto:r.pts;const v=f[id]!=null?f[id]:r.el!=null?fN(r.el):"";
      return `<label class="yw-eln"><span><b>${esc(shortName(nameOf(id)))}</b><small>otomatik ${fN(au)}</small></span><input class="eln" type="text" inputmode="decimal" maxlength="4" data-el="${esc(id)}" data-m="${esc(m.id)}" value="${esc(v)}" placeholder="${fN(au)}" aria-label="${esc(nameOf(id))} maç notu"></label>`}).join("");
    return ywKapat(ykSayfa(esc(fmtShort(m.date)),"Maç Notunu Değiştir",`<div style="margin-top:6px">${rows||`<div class="yn-bos">Notlar Henüz Hesaplanmadı</div>`}</div>`,[ykB("Kaydet, Kartları Güncelle",`data-act="saveEl" data-id="${esc(m.id)}"`,"ana")]))})}
function ywVdet(){const d=S.f.vd;const m=d&&S.matches.find(x=>x.id===d.mid);if(!m||!S.admin)return"";
  return inM(m,()=>{const pl=plAll(m);const sel=d.sel||pl[0];const dir=d.dir||"f";
    const R=(d.rows||[]).filter(r=>dir==="f"?r.f===sel:r.t===sel).sort((a,b)=>a.v-b.v);const oth=r=>dir==="f"?r.t:r.f;const c=[1,2,3,4].map(k=>R.filter(r=>r.v===k).length);
    let h=`<div class="yw-seg" role="tablist" aria-label="Yön"><button role="tab" aria-selected="${dir==="f"}" data-act="vdDir" data-v="f">Verdiği Oylar</button><button role="tab" aria-selected="${dir==="t"}" data-act="vdDir" data-v="t">Aldığı Oylar</button></div>`;
    h+=`<div class="yw-cipg">${pl.map(id=>`<button class="yw-cip" aria-pressed="${id===sel}" data-act="vdSel" data-p="${esc(id)}">${esc(shortName(nameOf(id)))}</button>`).join("")}</div>`;
    h+=ykEt(esc(shortName(nameOf(sel))).toLocaleUpperCase("tr"),c.map((x,i)=>x+" "+VL[i].toLocaleLowerCase("tr")).join(" · "));
    h+=R.map(r=>{const id=oth(r);return `<div class="yw-oyr">${ykAv(photoOf(id))}<b>${esc(shortName(nameOf(id)))}${r.a?`<small class="yw-oyr-k">yönetici girdi</small>`:""}</b><em class="yw-oyv q${r.v}">${VL[r.v-1]}</em></div>`}).join("")||`<div class="yn-bos">Oy Yok</div>`;
    return ywKapat(ykSayfa("yalnız yönetici görür","Kim Kime Ne Verdi",h))})}
function ywTrk(){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!m||!S.admin)return"";
  return inM(m,()=>{const f=S.f.trk||{};const M=esc(m.id);const ANA=["km","pas","isa","tk"];const TA=TRK.filter(([k])=>ANA.includes(k)),TD=TRK.filter(([k])=>!ANA.includes(k));// Pas Puanı pas ve isabet ister: isabet de açıkta
    const dolu=v=>v!==""&&v!=null;
    const inp=(id,[k,l])=>`<input type="text" inputmode="decimal" data-bind="trk.${esc(id)}.${k}" value="${esc((f[id]||{})[k]??"")}" placeholder="–" autocomplete="off" aria-label="${esc(shortName(nameOf(id)))} · ${l}">`;
    const row=id=>{if(!P(id))return"";const v=f[id]||{};const ek=TD.filter(([k])=>dolu(v[k])).length;const ac=S.f["trkx_"+id];
      const has=TRK.some(([k])=>dolu(v[k]));const kl={km:"KM",pas:"Pas",isa:"Pas %",tk:"Top"};
      return `<div class="yw-trk"><div class="yw-trk-u">${ywHF(id)}<b>${esc(shortName(nameOf(id)))}</b>${has?`<i class="yw-trk-ok">${ynI("check",12)}</i>`:""}<button data-act="tog" data-k="trkx_${esc(id)}" aria-expanded="${!!ac}" aria-label="${esc(shortName(nameOf(id)))} · diğer değerler">${ek?"+"+ek:ac?"−":"+"}</button></div><div class="yw-trk-a">${TA.map(c=>`<label><span>${kl[c[0]]||c[1]}</span>${inp(id,c)}</label>`).join("")}</div></div>`+
        (ac?`<div class="yk-iki2 yw-trd">${TD.map(([k,l,u])=>`<label class="yk-lab"><span>${l}${u?" ("+u+")":""}</span><input type="text" inputmode="decimal" data-bind="trk.${esc(id)}.${k}" value="${esc(v[k]??"")}" placeholder="–" autocomplete="off"></label>`).join("")}</div>`:"")};
    const n=plAll(m).filter(id=>{const v=f[id]||{};return TRK.some(([k])=>dolu(v[k]))}).length,tot=plAll(m).length;
    let h=ywUK("chart-bar",n+" / "+tot+" oyuncu girildi","Akıllı Saha Ekranından Gir",tot?n/tot*100:0);
    h+=["A","B"].map(k=>ykEt(esc(TEAM[k]).toLocaleUpperCase("tr"))+plOf(m,k).map(row).join("")).join("");
    if(TRK_YOK_RPC&&m.state==="bitti"&&!trkHas(m)&&trkWait(m))h+=`<div style="margin-top:14px">${ykGit(S.f.trkYok===m.id?"Emin misin? Notlar verisiz açıklanır":"Bu maç saha verisi yok","",`data-act="trkYok" data-id="${M}"`)}</div>`;
    return ywKapat(ykSayfa("Akıllı Saha · "+esc(fmtShort(m.date)),"Saha Verisi",h,[ykB(S.f.trkAz===m.id?"Yine de Kaydet":trkWait(m)?"Kaydet, Notları Açıkla":"Kaydet ve Hesapla",`data-act="trkSave" data-id="${M}"`,"ana")]))})}
function ywAlt(){if(!S.admin)return null;if(S.teams)return null;
  if(S.f.ymid&&S.f.ysub!=="duz")S.f.ysub="duz";const sub=S.f.ysub||"";const om=openMatch();
  if(!sub)return ywKok();
  if(sub.startsWith("set:")){const k=sub.slice(4);if(k==="grup")return ywGrup();if(k==="sezon")return ywSezon();const f=YK_ALT[k];const o=f&&f();return o?o.replace('data-act="zGeri"','data-act="yn" data-k="ysub" data-v="takim"'):null}
  if(sub==="ac")return om?null:ywAc();
  if(sub==="kadro")return om&&om.state==="kayit"?inM(om,()=>ywKadro(om)):null;
  if(sub==="mng")return om&&om.state!=="bitti"?inM(om,()=>ywMng(om)):null;
  if(sub==="duz"){const m=yDuzM();return m?inM(m,()=>ywDuz(m)):null}
  if(sub==="oy"){const m=zOyM();return m&&vOn(m)&&m.state==="bitti"?inM(m,()=>ywOy(m)):null}
  if(sub==="oyuncu")return ywOyuncu();if(sub==="kura")return ywKura();if(sub==="takim")return ywTakim();
  return null}

/* Skoru gir > Diğer olaylar (19 Aralık): penaltı golü, kendi kalesine, penaltı kaçıran/kurtaran/yaptıran, çizgiden çıkaran. Kayıt biçimi eskisiyle aynı (events ve EXK). */
const YW_OL=[["pg","Penaltı Golü"],["og","Kendi Kalesine"],["pm","Penaltı Kaçırdı"],["ps","Penaltı Kurtardı"],["pen","Penaltı Yaptırdı"],["cl","Çizgiden Çıkardı"]];
const YW_OLA=Object.fromEntries(YW_OL);
function ywOlaylar(m,sd){const M=esc(m.id);const O=[];const nm=id=>shortName(nameOf(id));
  sd.events.forEach((e,i)=>{if(e.t==="og")O.push({t:sideOf(m,e.p)||"A",l:nm(e.p)+" · kendi kalesine",sil:`data-act="evDel" data-m="${M}" data-i="${i}"`});
    else if(e.t==="g"&&e.pk)O.push({t:sideOf(m,e.g)||"A",l:nm(e.g)+" · penaltı golü",sil:`data-act="ywOl" data-v="pksil" data-m="${M}" data-i="${i}"`})});
  for(const k of EXK)for(const[id,v]of Object.entries(sd[k]||{}))if(v)O.push({t:sideOf(m,id)||"A",l:nm(id)+" · "+YW_OLA[k].toLocaleLowerCase("tr")+(v>1?" ×"+v:""),sil:`data-act="exTap" data-m="${M}" data-k="${k}" data-p="${esc(id)}" data-d="-1"`});
  return O}
function ywOlay(m,sd){const M=esc(m.id);const k=S.f.ywOl;const kap=`<button class="yw-lnk" data-act="ywOl" data-v="kapat" data-m="${M}">Vazgeç</button>`;
  let h=`<div class="yw-olh"><b>${k==="sec"?"Olay Ekle":esc(YW_OLA[k]||"")+" · kim?"}</b>${kap}</div>`;
  if(k==="sec")return h+`<div class="yw-olt">${YW_OL.map(([t,l])=>`<button data-act="ywOl" data-v="tur" data-k="${t}" data-m="${M}">${l}</button>`).join("")}</div>`;
  const sc=new Set(sd.events.filter(e=>e.t==="g"&&!e.pk).map(e=>e.g));
  if(k==="pg"&&!sc.size)return h+`<p class="yk-bos">Önce golü yukarıdaki tabloya gir, sonra penaltı olarak işaretle.</p>`;
  if(k==="pg")h+=`<p class="yk-bos">Gol atanlardan seç; golü penaltı olarak işaretlenir.</p>`;
  return h+`<div class="yw-awl">${["A","B"].map(t=>`<div><span><i class="t${t}"></i>${esc(TEAM[t])}</span>${plOf(m,t).map(id=>{const off=k==="pg"&&!sc.has(id);
    return `<button data-act="ywOl" data-v="ekle" data-k="${k}" data-p="${esc(id)}" data-m="${M}"${off?" disabled":""}><b>${esc(shortName(nameOf(id)))}</b></button>`}).join("")}</div>`).join("")}</div>`}
/* Skoru gir (Y4): oyuncu başına gol ve asist sayacı; olaylar eski taslak biçiminde tutulur */
function ywSkor(){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!(m&&S.admin&&(m.state==="takim"||m.state==="bitti")))return"";
  return inM(m,()=>{const sd=sdOf(m);const M=esc(m.id);const X='data-act="close"';const tab=S.f.stTab||"gol";const conf=S.f.confirmFinish===m.id;
    const d=parseYmd(m.date);const ust=esc(GUNK[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)+" · "+String(m.time||"").slice(0,5));
    const sk=(k,side)=>`<div><small><i></i>${esc(TEAM[k])}</small><div><button data-act="sc" data-m="${M}" data-side="${side}" data-d="-1" aria-label="${esc(TEAM[k])} skor azalt">−</button><b class="num">${sd[side]}</b><button data-act="sc" data-m="${M}" data-side="${side}" data-d="1" aria-label="${esc(TEAM[k])} skor artır">+</button></div></div>`;
    let h=`<div class="yw-sk">${sk("A","a")}${sk("B","b")}</div>`;
    const BL=[["gol","Goller"],["deg","Değerlendirme"]].filter(b=>!(vOn(m)&&b[0]==="deg"));const bt=BL.some(b=>b[0]===tab)?tab:"gol";// 19 Aralık: ödüller oylamadan çıkar, Ödüller sekmesi yok
    if(!sd.step&&BL.length>1)h+=`<div class="yw-seg" role="tablist" aria-label="Bölüm" style="grid-template-columns:repeat(${BL.length},minmax(0,1fr))">${BL.map(([k,l])=>`<button role="tab" aria-selected="${bt===k}" data-act="tog1" data-k="stTab" data-v="${k}">${l}</button>`).join("")}</div>`;
    if(sd.step&&sd.step.ph==="scorer"){const s1=sd.step.side==="B"?"B":"A",o1=s1==="A"?"B":"A";
      h+=ykEt("KENDİ KALESİNE · KİM ATTI?")+`<p class="yk-bos">${esc(TEAM[o1])} oyuncusu seç; gol ${esc(TEAM[s1])} hanesine yazılır.</p>`+plOf(m,o1).map(id=>`<button class="yw-sec" data-act="gOwn" data-m="${M}" data-p="${esc(id)}">${ykAv(photoOf(id))}<span><b>${esc(shortName(nameOf(id)))}</b></span></button>`).join("")+`<div class="yw-cipg" style="margin-top:14px"><button class="yw-cip" data-act="gCancel" data-m="${M}">Vazgeç</button></div>`}
    else if(sd.step){let o=statEntry(m);o=o.replace(/^[\s\S]*?<\/div><\/div>(?=)/,"");const i=o.lastIndexOf('<div class="stBot">');if(i>=0)o=o.slice(0,i);
      h+=`<div style="margin-top:8px">${ykGit("Vazgeç","",`data-act="gCancel" data-m="${M}"`)}</div>`+ywEski(o)}
    else if(bt==="deg")h+=ywPerf(m,sd);
    else if(S.f.ywOl&&S.f.ywOlM===m.id)h+=ywOlay(m,sd);
    else{/* 19 Aralık (B · Sade sayaç): takım bölmesi, sıfırda yalnız +, altta Diğer olaylar */
      const tk=S.f.ywTk==="B"?"B":"A";const ev=sd.events;
      const gN=id=>ev.filter(e=>e.t==="g"&&e.g===id).length;const aN=id=>ev.filter(e=>(e.t==="g"&&e.a===id)||(e.t==="a"&&e.p===id)).length;
      const st=(id,k,n)=>{const nm=esc(shortName(nameOf(id)));const l=k==="g"?"gol":"asist";const at=d=>`data-act="ywGA" data-m="${M}" data-p="${esc(id)}" data-k="${k}" data-d="${d}"`;
        return n?`<span class="yw-st2 on"><button ${at(-1)} aria-label="${nm} ${l} azalt">−</button><em class="num">${n}</em><button ${at(1)} aria-label="${nm} ${l} artır">+</button></span>`
          :`<span class="yw-st2"><em>${k==="g"?"Gol":"Asist"}</em><button ${at(1)} aria-label="${nm} ${l} artır">+</button></span>`};
      h+=`<div class="yw-tks" role="tablist">${["A","B"].map(x=>`<button role="tab" aria-selected="${tk===x}" data-act="tog1" data-k="ywTk" data-v="${x}"><i class="t${x}"></i>${esc(TEAM[x])}</button>`).join("")}</div>`;
      h+=`<div style="height:8px"></div>`;
      h+=plOf(m,tk).map(id=>{const g=gN(id),a=aN(id);return `<div class="yw-gr2 yw-gr3${g||a?"":" bos"}">${ywHF(id)}<b>${esc(shortName(nameOf(id)))}</b>${st(id,"g",g)}${st(id,"a",a)}</div>`}).join("");
      const[gA,gB]=goalSums(m,sd);if(sd.touched&&sd.manual&&(gA!==sd.a||gB!==sd.b))h+=`<div class="yk-uyari">Girilen goller (${gA}–${gB}) skorla tutmuyor.<br><button class="yw-lnk" data-act="fillScore" data-id="${M}">Skoru Gollerden Al</button></div>`;
      const O=ywOlaylar(m,sd);
      h+=ykEt("DİĞER OLAYLAR")+`<div class="yw-ols">${O.map(o=>`<span class="yw-ol"><i class="t${o.t}"></i>${esc(o.l)}<button ${o.sil} aria-label="${esc(o.l)} sil">${ynI("x",14)}</button></span>`).join("")}<button class="yw-ole" data-act="ywOl" data-v="ac" data-m="${M}">+ Olay ekle</button></div>`;
      h+=`<div class="yw-cipg" style="margin-top:14px">${sd.touched||ev.length?"":`<button class="yw-cip" data-act="zeroScore" data-id="${M}">0–0 bitti</button>`}${hasDraft(m)?`<button class="yw-cip" data-act="draftDel" data-id="${M}">${S.f.delDraft===m.id?"Emin misin? Tekrar bas":"Taslağı Sil"}</button>`:""}</div>`}
    const ck=cupOfMid(CUP(),m.id);if(ck&&sd.kp===undefined)sd.kp=CUP().res[ck.id].pen||null;const ckp=ck&&sd.touched&&sd.a===sd.b&&!CUP().res[ck.id].hk;const kpY=ckp&&!sd.kp;const cd=cupDuz(m,sd);
    if(ckp)h+=ykEt("KUPA · PENALTILARI KİM KAZANDI?")+`<div class="yw-turg">${["A","B"].map(k=>`<button aria-pressed="${sd.kp===k}" data-act="stKp" data-m="${M}" data-v="${k}">${esc(TEAM[k])}</button>`).join("")}</div>`;
    if(cd)h+=`<div class="yk-uyari">${cd.blok?`Kupa: bu düzeltme tur atlayanı değiştirir ama sonraki tur maçı (${fmtShort(cd.dm.date)}) oynandı. Kaydedilemez.`:`Kupa: tur atlayan ${esc(shortName(nameOf(cd.yeni)))} olur · ${fmtShort(cd.dm.date)} maçının adı ve kaptanı güncellenir.`}</div>`;
    if(conf){const[gA,gB]=goalSums(m,sd);h+=`<div class="yk-kart"><b>${esc(TEAM.A)} ${sd.a} – ${sd.b} ${esc(TEAM.B)}</b><small>${gA+gB} gol${sd.motm?" · Maçın Adamı "+esc(shortName(nameOf(sd.motm))):""}</small></div>`}
    const last=sd.undo.length?JSON.parse(sd.undo[sd.undo.length-1]).l:"";
    const A=[sd.undo.length?ykB("Geri Al",`data-act="undo" data-m="${M}" aria-label="Geri al${last?": "+esc(last):""}"`,"mor"):"",
      ykB(kpY?"Önce Penaltıyı Seç":conf?(m.state==="bitti"?"Onayla ve Kaydet":"Onayla ve Bitir"):"Kaydet ve Hesapla",`data-act="finish" data-id="${M}"${sd.touched&&!kpY&&!(cd&&cd.blok)?"":" disabled"}`,"ana")];
    return ykSayfa(ust,"Skoru gir",h,A).replace('data-act="zGeri"',X)})}

/* Takımları düzenle (20 Aralık, B · Tek saha): iki takım tek sahada halka görünümüyle; iki oyuncuya dokun, yer değiştirsinler (takımlar arası da).
   Seçilince altta kayan şerit: kaptan, yedeğe al, çıkar; boş yere dokununca aday oyuncular. Oyuncu ekleme alt pencerede. İşlemler eskisiyle aynı (slot, subWith, poolAdd, setCap, toBench, toPool, balance, saveTeams). */
const YW_TR={A:"#FF8A5C",B:"#C9CCFF"};
/* hatlar gerçek derinliğinde (Kadrolar'daki gibi: savunma 1, ön libero 1,5, orta saha 2, on numara 2,5, forvet 3); aynı sütunda iki oyuncu üst üste binecekse aradaki boşluk açılır.
   Dönen: {o: her yerin [x %, kendi kalesinden px], n: gereken derinlik px} (20 Aralık düzeltmesi: yana kaydırma kalktı) */
const YW_BIR=69,YW_TH=76;
function ywSahaKoy(PS){const it=PS.map((p,i)=>({r:i===0?0:ynSira3(p[1]),x:i===0?50:8+p[0]*.84}));
  const U=[...new Set(it.map(o=>o.r))].sort((a,b)=>a-b);const off={};let y=0;
  U.forEach((r,j)=>{if(j){const alt=it.filter(o=>o.r===r);let ny=y+(r-U[j-1])*YW_BIR;
    for(const e of U.slice(0,j))if(alt.some(a=>it.some(b=>b.r===e&&Math.abs(a.x-b.x)<14)))ny=Math.max(ny,off[e]+YW_TH-4);y=ny}off[r]=y});
  return{o:it.map(o=>[o.x,off[o.r]]),n:y}}
function ywEdit(m){const t=S.teams;const sel=t.sel;const caps=capsOf(t);let H=600;const kisa=sahaAd([...t.A,...t.B]);
  const gA=+sumAvg(t.A)||0,gB=+sumAvg(t.B)||0;
  const tok=(k,i,pos)=>{const L=t["l"+k.toLowerCase()],PS=t["p"+k.toLowerCase()];const id=L[i];const s=sel&&sel.kind==="slot"&&sel.team===k&&sel.idx===i;
    const ep=i===0?"KL":slotPos(PS[i][0],PS[i][1],PS[i][2]);const st=`left:${pos.x.toFixed(1)}%;top:${Math.round(pos.y)}px`;
    if(!id)return `<button class="yn-tk yn-tkh yw-et bos${s?" sel":""}" style="${st}" data-act="slot" data-k="${k}" data-i="${i}" aria-label="Boş yer, ${esc(EPOS[ep][1])}, ${esc(TEAM[k])}"><span class="yn-tk-f">+</span><b>${esc(EPOS[ep][1])}</b></button>`;
    let sv="bro";try{sv=fcSev(ovrOf(id))}catch(_){}const g=P(id)&&P(id).guest;
    return `<button class="yn-tk yn-tkh yw-et sv-${sv} yn-tk-${k}${s?" sel":""}" style="${st}" data-act="slot" data-k="${k}" data-i="${i}" aria-pressed="${s}" aria-label="${esc(kisa(id))}, ${esc(TEAM[k])}, ${esc(EPOS[ep][1])}${caps[k]===id?", kaptan":""}">${ynFoto(id,"yn-tk-f")}<span class="num yn-tk-r">${g?"MİS":Math.round(ovrOf(id))}</span><b>${esc(kisa(id))}</b>${caps[k]===id?"<i>K</i>":""}</button>`};
  const fs=k=>{const f=t["f"+k.toLowerCase()];const ok=samePos(t["p"+k.toLowerCase()],f);
    return `<label class="yw-fs"><span>${ok?esc(f):"Özel"}</span>${ynI("caret-down",14)}<select data-act-change="ywForm" data-k="${k}" aria-label="${esc(TEAM[k])} dizilişi">${ok?"":`<option value="" selected>Özel</option>`}${Object.keys(FORMS).map(x=>`<option value="${esc(x)}"${ok&&x===f?" selected":""}>${esc(x)}</option>`).join("")}</select></label>`};
  const th=(k,g)=>{const n=t["l"+k.toLowerCase()].filter(Boolean).length;
    return `<div class="yw-th"><i style="background:${YW_TR[k]}"></i><b>${esc(TEAM[k])}</b><small>${g?"Reyting "+fN(g):""}${n<TEAM_SIZE?(g?" · ":"")+n+"/"+TEAM_SIZE:""}</small>${fs(k)}</div>`};
  const KA=ywSahaKoy(t.pa),KB=ywSahaKoy(t.pb);H=2*(10+YW_TH+8+Math.max(3*YW_BIR,KA.n,KB.n));
  let toks="";for(const[k,K]of[["B",KB],["A",KA]]){const PS=t["p"+k.toLowerCase()];PS.forEach((_,i)=>{const[x,d]=K.o[i];toks+=tok(k,i,{x,y:k==="B"?10+d:H-10-YW_TH-d})})}
  let h=th("B",gB)+`<div class="yn-saha yn-sahah yw-sahab" style="height:${H}px"><svg aria-hidden="true" viewBox="0 0 350 ${H}" preserveAspectRatio="none"><rect x="12" y="12" width="326" height="${H-24}" rx="18"/><path d="M12 ${H/2}h326"/><circle cx="175" cy="${H/2}" r="40"/><path d="M110 12v40h130V12M110 ${H-12}v-40h130v40"/></svg>${toks}</div>`+th("A",gA);
  const bench=["A","B"].flatMap(k=>t[k].filter(x=>!t["l"+k.toLowerCase()].includes(x)).map(id=>[k,id]));
  if(bench.length)h+=ykEt("YEDEKTE",bench.length+" oyuncu")+`<div class="yw-cr">${bench.map(([k,id])=>`<button class="${sel&&sel.kind==="bench"&&sel.pid===id?"sel":""}" data-act="bench" data-k="${k}" data-id="${esc(id)}"><i class="yw-nk" style="background:${YW_TR[k]}"></i>${esc(kisa(id))}<span class="num">${Math.round(ovrOf(id))}</span></button>`).join("")}</div>`;
  h+=`<p class="yw-ipucu">İki oyuncuya dokun, yerleri değişsin. Takımlar arasında da olur.</p>`;
  h+=`<div class="yw-cipg yw-cipk"><button class="yw-cip" data-act="autoPlace">Otomatik Yerleştir</button><button class="yw-cip" data-act="swapBibs">Yelekleri Değiştir</button>${m.state==="kayit"&&!isExt(m)?`<button class="yw-cip" data-act="dsAc" data-id="${esc(m.id)}">Kaptan Seçmesi</button>`:""}</div>`;
  if(sel)h+=ywSecSerit(t);
  h+=dengeKarne(t);
  if(S.f.ywEkle)h+=ywEkle(t);
  const alt=`<div class="yw-alt3"><button class="yk-b" data-act="tog" data-k="ywEkle">+ Oyuncu</button><button class="yk-b" data-act="balance" data-id="${esc(m.id)}"${t.A.length+t.B.length<4?" disabled":""}>Dengele</button><button class="yk-b ana" data-act="saveTeams">Kaydet</button></div>`;
  return ykSayfa(esc(yGunAd(m)),m.state==="kayit"?"Kadroyu kur":"Takımları Düzenle",h,[alt]).replace('data-act="zGeri"','data-act="cancelTeams"')}
/* Denge karnesi (22 Aralık): sahadaki dizilişe göre hat hat eşler. Sayı = reyting + maç performansı; oyuncu yer değiştirince kendiliğinden yenilenir */
const DK_AD={KL:"Kaleci",DF:"Savunma",OS:"Orta Saha",FV:"Hücum"};
function dengeKarne(t){const L=[...t.la,...t.lb].filter(Boolean);if(L.length<4)return"";const V=dengeVeri([...new Set(L)],t.mid).V;const g=id=>V[id]?V[id].guc:0;
  const hat=(l,ps)=>{const h={KL:[],DF:[],OS:[],FV:[]};l.forEach((id,i)=>{if(id&&V[id])h[i===0?"KL":YP_GRP[slotPos(ps[i][0],ps[i][1],ps[i][2])]||"OS"].push(id)});for(const k in h)h[k].sort((a,b)=>g(b)-g(a));return h};
  const b=hat(t.lb,t.pb),a=hat(t.la,t.pa);const ort=x=>x.length?x.reduce((s,i)=>s+g(i),0)/x.length:0;const r1=x=>Math.round(x*10)/10;
  const sinif=f=>f<1.5?"iyi":f<3?"":"uz";
  const oran=(ad,x,y,cls)=>{if(!x||!y)return"";const f=r1(Math.abs(x-y)),p=clamp(50+(x-y)*5,14,86);
    return `<div class="yd-o${cls||""}"><b class="num">${fN(x)}</b><span><small>${ad}</small><i class="${sinif(f)}"><u style="width:${p.toFixed(1)}%"></u></i></span><b class="num">${fN(y)}</b></div>`};
  const kisi=(id,sg)=>{if(!id)return `<span class="yd-k${sg?" s":""} bos">Boş</span>`;const pf=Math.round(g(id))-Math.floor(V[id].kart);
    return `<span class="yd-k${sg?" s":""}"><b>${esc(firstName(shortName(nameOf(id))))}</b><small class="num">${Math.floor(V[id].kart)}${pf?`<em class="${pf>0?"arti":"eksi"}">${pf>0?"+":"−"}${Math.abs(pf)}</em>`:""}${V[id].se?`<i>${DNG_SV[V[id].se][2]}</i>`:""}</small></span>`};
  const T1=t.la.filter(Boolean),T2=t.lb.filter(Boolean);const saha=Object.keys(DNG_SV).map(k=>{const[ad,br,,iy,uz]=DNG_SV[k],x=dengeSahaT(T2,V,k,"sv"),y=dengeSahaT(T1,V,k,"sv");if(x==null||y==null)return"";const f=Math.abs(x-y),y1=v=>fN1(v);
    return `<div class="yd-o"><b class="num">${y1(x)}</b><span><small>${ad}${br}</small><i class="${f<iy?"iyi":f<uz?"":"uz"}"><u style="width:${clamp(50+(x-y)/uz*18,14,86).toFixed(1)}%"></u></i></span><b class="num">${y1(y)}</b></div>`}).join("");
  const es=k=>{const n=Math.max(a[k].length,b[k].length);let h="";for(let i=0;i<n;i++){const x=b[k][i],y=a[k][i];const f=x&&y?r1(Math.abs(g(x)-g(y))):null;
      h+=`<div class="yd-e">${kisi(x)}<em class="num">${x?Math.round(g(x)):"–"}</em><i class="${f==null?"uz":sinif(f)}" aria-hidden="true"></i><em class="num">${y?Math.round(g(y)):"–"}</em>${kisi(y,1)}</div>`}return h?`<div class="yd-h">${DK_AD[k]}</div>`+h:""};
  return `<section class="yd" aria-label="Denge karnesi">${ykEt("DENGE KARNESİ")}<div class="yd-t"><span><i style="background:${YW_TR.B}"></i>${esc(TEAM.B)}</span><span>${esc(TEAM.A)}<i style="background:${YW_TR.A}"></i></span></div>
    ${oran("Genel",ort(t.lb.filter(Boolean)),ort(t.la.filter(Boolean))," g")}${["DF","OS","FV"].map(k=>oran(DK_AD[k],ort(b[k]),ort(a[k]))).join("")}${saha?`<div class="yd-h">Saha Verisi</div>`+saha:""}${["KL","DF","OS","FV"].map(es).join("")}</section>`}
/* Kaptan seçmesi (22 Aralık): iki kaptan aynı telefonda sırayla oyuncu seçer. Güçsüz kaptan başlar, sıra 1-2-2-1 döner; iki kaleci ayrı takımlara gider */
function dsSira(d){const n=d.ids.length-2,s=[];for(let i=0;i<n;i++)s.push(i%4===0||i%4===3?0:1);return s.map(x=>x?(d.ilk==="A"?"B":"A"):d.ilk)}
function dsDurum(d){const sira=dsSira(d),i=d.A.length+d.B.length-2,k=sira[i]||null;const kalan=d.ids.filter(x=>!d.A.includes(x)&&!d.B.includes(x));if(!k)return{k:null,kalan,ok:()=>false};
  const kl=x=>cardGrp(P(x))==="KL",o=k==="A"?"B":"A",son=sira.slice(i).filter(x=>x===k).length===1,var_=d[k].some(kl),karsi=d[o].some(kl),kk=kalan.filter(kl);
  return{k,kalan,ok:x=>kl(x)?!(var_&&!karsi):!(son&&!var_&&kk.length)}}
function dsBasla(mid,ids,a,b){const V=dengeVeri(ids,mid).V;S.f.ds={mid,ids:[...ids],A:[a],B:[b],ilk:V[a].guc<=V[b].guc?"A":"B",gec:[]}}
function ywSecme(m){const d=S.f.ds,V=dengeVeri(d.ids,d.mid).V;const ad=x=>esc(firstName(shortName(nameOf(x))));const X=h=>h.replace(ywGeri,'data-act="dsCik"');
  const satir=(id,act,ok,on)=>`<button class="yw-sec" data-act="${act}" data-id="${esc(id)}"${ok?"":" disabled"}${on==null?"":` aria-pressed="${on}"`}>${ywHF(id)}<span><b>${esc(shortName(nameOf(id)))}</b><small>${esc(EPOS[eposOf(P(id))][1])}${V[id].se?" · "+DNG_SV[V[id].se][2]:""}</small></span><em class="yw-rz sv-${ywSv(id)} num">${Math.round(V[id].guc)}</em></button>`;
  const grup=(L,f)=>["KL","DF","OS","FV"].map(g=>{const x=L.filter(i=>V[i].g===g).sort((p,q)=>V[q].guc-V[p].guc);return x.length?ykEt({KL:"KALECİ",DF:"DEFANS",OS:"ORTA SAHA",FV:"FORVET"}[g],x.length)+x.map(f).join(""):""}).join("");
  if(!d.A.length){const n=d.kap.length;return X(ywSayfa(n+" / 2 kaptan","İki Kaptanı Seç",`<div style="margin-top:4px">${grup(d.ids,i=>satir(i,"dsKap",true,d.kap.includes(i)))}</div>`,[ykB("Seçmeye Başla",`data-act="dsBas"${n===2?"":" disabled"}`,"ana")]))}
  const z=dsDurum(d);const tak=k=>`<div class="ds-t${!z.k||z.k===k?" on":""}"><b><i style="background:${YW_TR[k]}"></i>${esc(cupTakim(d[k][0]))}</b><small class="num">${fN(d[k].reduce((s,x)=>s+V[x].guc,0)/d[k].length)}</small><p>${d[k].map((x,i)=>`<span${i?"":' class="k"'}>${ad(x)}</span>`).join("")}</p></div>`;
  let h=`<div class="ds-u">${tak("B")}${tak("A")}</div>`;
  if(z.k)h+=`<div class="ds-s" role="status">Sıra ${esc(bulunma(firstName(shortName(nameOf(d[z.k][0])))))}</div>`+grup(z.kalan,i=>satir(i,"dsAl",z.ok(i)));
  return X(ywSayfa(z.k?z.kalan.length+" oyuncu kaldı":"Takımlar Hazır","Kaptan Seçmesi",h,[ykB("Geri Al",`data-act="dsGeri"${d.gec.length?"":" disabled"}`,"mor"),ykB("Sahada Göster",`data-act="dsBit"${z.k?" disabled":""}`,"ana")]))}
/* seçim şeridi: sahadaki seçili oyuncu, boş yer ya da yedekteki oyuncu */
function ywSecSerit(t){const s=t.sel,k=s.team,lk=k.toLowerCase(),L=t["l"+lk];const cur=s.kind==="slot"?L[s.idx]:s.pid;const ck=cupKap(t.mid);
  const nm=id=>esc(firstName(shortName(nameOf(id))));const cp=(tx,at,cls)=>`<button class="yw-sc${cls?" "+cls:""}" ${at}>${tx}</button>`;let b="",c="";
  if(s.kind==="slot"&&cur){b=`<b>${nm(cur)} seçildi</b><small>Yer Değiştireceği Oyuncuya Dokun</small>`;
    if(!ck)c+=cp(t["c"+lk]===cur?"Kaptanlığı kaldır":"Kaptan Yap",'data-act="setCap"');
    c+=cp("Yedeğe Al",'data-act="toBench"');if(!cupKilit(t,cur))c+=cp("Çıkar",'data-act="toPool"',"k")}
  else if(s.kind==="slot"){const PS=t["p"+lk];const ep=s.idx===0?"KL":slotPos(PS[s.idx][0],PS[s.idx][1],PS[s.idx][2]);
    b=`<b>Boş yer · ${esc(EPOS[ep][1])}</b><small>Sahadan birine dokun ya da buradan seç</small>`;
    const inT=id=>t.A.includes(id)||t.B.includes(id);const bn=t[k].filter(id=>!L.includes(id));
    const pool=S.players.filter(p=>!inT(p.id)&&!p.archived&&!UNAVAIL.includes(stOf(p))&&(!p.guest||S.guests.some(g=>g.id===p.id))).map(p=>p.id).sort(byPos);
    c=[...bn,...pool].map(id=>cp(`${nm(id)}<span class="num">${P(id)&&P(id).guest?"MİS":Math.round(ovrOf(id))}</span>`,`data-act="subWith" data-id="${esc(id)}"`)).join("")||`<span class="yw-sbos">Müsait oyuncu yok · + Oyuncu ile ekle</span>`}
  else{b=`<b>${nm(cur)} yedekte</b><small>Sahada bir yere dokun, oraya girsin</small>`;if(!cupKilit(t,cur))c+=cp("Çıkar",'data-act="toPool"',"k")}
  return `<div class="yw-serit" role="status"><div class="yw-serit-u"><span>${b}</span><button class="yw-serit-x" data-act="unsel" aria-label="Seçimi bırak">${ynI("x",16)}</button></div><div class="yw-serit-c">${c}</div></div>`}
/* + Oyuncu: kime eklensin, müsaitler önce, gelemeyenler ayrı */
function ywEkle(t){const k=S.f.ywEkK||(S.f.ywEkK=t.A.length<=t.B.length?"A":"B");const inT=id=>t.A.includes(id)||t.B.includes(id);
  const L=S.players.filter(p=>!inT(p.id)&&!p.archived&&(!p.guest||S.guests.some(g=>g.id===p.id))).sort((a,b)=>byPos(a.id,b.id));
  const G=ywAyir(L);// gelemeyen eklenirse Kaydet'te durumu Hazır olur
  const row=(p,hap)=>{const st=UNAVAIL.includes(stOf(p))&&ywDrm(p);let sv="bro";try{sv=fcSev(ovrOf(p.id))}catch(_){}const ep=EPOS[eposOf(p)];
    const r=`<button class="yw-ek sv-${sv}" data-act="poolAdd" data-k="${k}" data-id="${esc(p.id)}">${ynFoto(p.id,"yw-ek-f")}<span class="yw-ek-a"><b>${esc(shortName(p.name))}</b><small>${esc(ep?ep[1]:posOf(p))}${st?" · "+esc(st):""}</small></span><em class="num">${p.guest?"MİS":Math.round(ovrOf(p.id))}</em></button>`;
    return hap?`<div class="yw-secr">${r}${ywHap("As Yap","kdAs",`data-id="${esc(p.id)}"`,shortName(p.name))}</div>`:r};
  t.view=k;let h=`<div class="yw-dlg-u"><div><b>Oyuncu Ekle</b><small>Dokunduğun Oyuncu Takıma Girer</small></div></div>`;
  h+=`<div class="yw-seg" role="tablist" aria-label="Takım">${["A","B"].map(x=>`<button role="tab" aria-selected="${k===x}" data-act="tog1" data-k="ywEkK" data-v="${x}">${esc(TEAM[x])} · ${t[x].length}</button>`).join("")}</div>`;
  h+=G.as.length?G.as.map(p=>row(p)).join(""):`<div class="yn-bos">Müsait As Oyuncu Yok</div>`;
  if(G.yd.length)h+=ykEt("YEDEKLER",G.yd.length+" oyuncu")+G.yd.map(p=>row(p,1)).join("");
  if(G.no.length)h+=ykEt("GELEMEYENLER",G.no.length+" oyuncu")+G.no.map(p=>row(p)).join("");
  h+=S.f.ywMis?`<form data-form="addGuest" class="yw-mis"><input type="text" maxlength="40" placeholder="Misafirin adı" autocomplete="off" data-bind="guestName" value="${esc(S.f.guestName||"")}"><button type="submit">Ekle</button></form>`:`<button class="yw-ek yw-ek-mis" data-act="tog" data-k="ywMis">+ Misafir oyuncu</button>`;
  return `<div class="yw-perde" data-act="tog" data-k="ywEkle"></div><div class="yw-dlg" role="dialog" aria-label="Oyuncu ekle"><div class="tut"></div>${h}<button class="yw-dlg-v" data-act="tog" data-k="ywEkle">Bitti</button></div>`}

/* Kartı düzenle (Y10) */
function ywKartDuz(){const p=P(S.sheet.id);if(!p||!S.admin)return"";const ph=photoOf(p.id);
  const a=S.f.ed||(S.f.ed={name:p.name,pos:p.pos,epos:eposOf(p),alt:altOf(p),yedek:p.yedek?"1":"",age:p.age!=null?String(p.age):"",attrs:{...(p.attrs||{})}});
  const o0=ovrOf(p.id);const AS=attrSet(a.pos);const op=S.f.agT;
  const fld=(l,ic)=>`<label class="yw-pf"><small>${l}</small>${ic}</label>`;const posAd=k=>k&&EPOS[k]?EPOS[k][1]:"Yok";
  let h=`<div class="yw-pe"><span class="yw-pe-k"><span class="yw-pe-f">${ph?`<img src="${esc(ph)}" alt="" draggable="false">`:YN_SIL}</span><button class="yw-pe-d" data-act="tog" data-k="ftMenu" aria-haspopup="dialog">Fotoğrafı Düzenle</button></span><input class="vh" id="phFile" type="file" accept="image/*" data-photo="${esc(p.id)}"><div>
    ${fld("Ad",`<input type="text" data-bind="ed.name" value="${esc(a.name)}" maxlength="40">`)}${fld("Yaş",`<input type="number" inputmode="numeric" min="13" max="80" data-bind="ed.age" value="${esc(a.age??"")}" placeholder="–">`)}
    ${fld("Mevki",`<b>${esc(posAd(a.epos))}</b>${ykPos("ed.epos",a.epos)}`)}${fld("Alternatif",`<b>${esc(posAd(a.alt))}</b>${ykPos("ed.alt",a.alt,true,a.epos)}`)}</div></div>`;
  if(String(a.age??"").trim()==="")h+=`<p class="yk-bos">Yaş boş: bu oyuncu Tahmin oynayamaz.</p>`;
  if(+a.age>0&&+a.age<18)h+=`<p class="yk-bos">18 yaşından küçük: kart, fotoğraf ve yaş için velisinin onayını almış olmalısın.</p>`;
  if(S.f.phBusy)h+=`<p class="yk-bos">${S.f.phPrev?"Yükleniyor…":"Arka plan siliniyor… İlk seferde biraz sürebilir."}</p>`;
  if(S.f.phPrev&&S.f.phPrev.id===p.id){// yeni fotoğraf iki takım arkadaşının arasında: boyu aynı mı, kaydetmeden görünür
    const ko=S.players.filter(x=>x.id!==p.id&&!x.guest&&!x.yedek&&photoOf(x.id)).slice(0,2);const kf=(u,ad,y)=>`<span class="ph-yk${y?" y":""}"><span class="yk-av"><img src="${esc(u)}" alt=""></span><b>${esc(ad)}</b></span>`;
    h+=`<div class="yk-kart ph-on">${ykEt("BÖYLE GÖRÜNECEK")}<div class="ph-yy">${ko[0]?kf(photoOf(ko[0].id),firstName(ko[0].name)):""}${kf(S.f.phPrev.d+"#pyeni",firstName(p.name),1)}${ko[1]?kf(photoOf(ko[1].id),firstName(ko[1].name)):""}</div><div class="yw-cipg"><button class="yw-cip on" data-act="phUse"${S.f.phBusy?" disabled":""}>Kullan</button><label class="yw-cip" for="phFile" style="display:inline-flex;align-items:center">Başka Fotoğraf</label><button class="yw-cip" data-act="phCancel">Vazgeç</button></div></div>`}
  if(S.f.ftB&&!S.f.ftPrev)h+=`<p class="yk-bos">Fotoğraf Temizleniyor…</p>`;
  if(S.f.ftPrev&&S.f.ftPrev.id===p.id)h+=`<div class="yk-kart ft-kart"><div class="ft-ik"><span class="ft-f"><img src="${esc(blobU(S.f.ftPrev.once))}" alt=""><small>Önce</small></span><span class="ft-f"><img src="${esc(blobU(S.f.ftPrev.sonra))}" alt=""><small>Sonra</small></span></div><div class="yw-cipg"><button class="yw-cip on" data-act="ftTekKaydet"${S.f.ftB?" disabled":""}>${S.f.ftB?"Kaydediliyor…":"Kullan"}</button><button class="yw-cip" data-act="ftTekVaz">Vazgeç</button></div></div>`;
  h+=ykEt("ÖZELLİKLER")+AS.map(([k,l,full,subs])=>{const on=op===k;const v=mainVal(a.attrs,k,a.pos);
    return `<div class="yw-at" aria-expanded="${on}"><button data-act="tog1" data-k="agT" data-v="${on?"":k}" aria-label="${esc(full)} ayrıntıları">${esc(full)}</button><span class="yw-st"><button data-act="ywAt" data-k="${k}" data-d="-1" aria-label="${l} azalt">−</button><em class="num" id="ed_m_${k}">${v}</em><button data-act="ywAt" data-k="${k}" data-d="1" aria-label="${l} artır">+</button></span></div>`+
      (on?`<div class="yw-atl">${subs.map(([sk,sl])=>{const sv=subVal(a.attrs,k,sk);const kk=k+"_"+sk;return `<div class="yw-at"><label for="ed_${kk}">${sl}</label><span class="yw-st"><button data-act="atStep" data-p="ed" data-k="${kk}" data-d="-1" aria-label="${sl} azalt">−</button><input id="ed_${kk}" type="number" min="30" max="95" inputmode="numeric" data-attr="ed" data-k="${kk}" value="${sv}"><button data-act="atStep" data-p="ed" data-k="${kk}" data-d="1" aria-label="${sl} artır">+</button></span></div>`}).join("")}</div>`:"")}).join("");
  h+=`<div style="display:flex;gap:16px;flex-wrap:wrap"><button class="yw-sil" data-act="delPlayer">${S.f.delP===p.id?"Kadrodan çıkarmak için tekrar bas":"Oyuncuyu kadrodan çıkar"}</button></div>`;
  return ykSayfa(`şu anki reyting ${o0}`,esc(shortName(a.name||p.name)),h,null,`<button class="yw-kb" data-act="saveCard">Kaydet</button>`).replace('data-act="zGeri"','data-act="pback"')}

/* Kurallar ve puanlama (A32): eski içerik bölümleri, çizimdeki satırlarla */
function ykKurallar(){let L=[];try{const d=new DOMParser().parseFromString(`<div>${viewKurallar()}</div>`,"text/html");
    d.querySelectorAll("details").forEach(x=>{if(x.parentElement&&x.parentElement.closest("details"))return;const sm=x.querySelector("summary");const t=(sm&&sm.querySelector("h2")?sm.querySelector("h2").textContent:sm?sm.textContent:"").trim();if(sm)sm.remove();L.push([t,x.innerHTML])})}catch(_){L=[]}
  const h=`<div style="margin-top:6px">${L.map(([t,b],i)=>{const on=S.f.ykKr===String(i);return `<button class="yk-git b64" data-act="tog1" data-k="ykKr" data-v="${on?"":i}" aria-expanded="${on}"><span>${esc(t)}</span><span>${YN_IC.ok}</span></button>${on?`<div class="yk-kp yn-eski">${b}</div>`:""}`}).join("")}</div>`;
  return ykSayfa("nasıl hesaplanıyor","Kurallar ve Puanlama",h,null,"")}

/* Hesabı sil (P10): onay kutusu bu sayfada */
function ykDelAcc(geri){if(!S.session)return null;const c=S.f.dac;if(c===undefined){S.f.dac=null;rpc("my_account_check",{}).then(r=>{S.f.dac=r||{solo_admin:[]};render(true)}).catch(()=>{S.f.dac={solo_admin:[]};render(true)})}
  const G=o=>geri?o.replace('data-act="zGeri"',geri):o;
  if(!c)return G(ykSayfa("geri alınamaz","Hesabı Sil",`<div class="yn-bos">Yükleniyor…</div>`));
  const solo=c.solo_admin||[];
  if(solo.length)return G(ykSayfa("geri alınamaz","Hesabı Sil",`<div class="yk-uyari">${solo.map(esc).join(", ")} takımının tek yöneticisisin. Önce başka birini yönetici yap ya da takımı sil.</div>`,[ykB("Vazgeç",geri||'data-act="zGeri"')]));
  return G(ykSayfa("geri alınamaz","Hesabı Sil",`<div class="yk-uyari">Giriş hesabın, takım üyeliklerin, takip ettiğin ligler ve bildirim kayıtların kalıcı olarak silinir. Oyuncu kartın takımda kalır.</div><label class="yk-lab"><span>Onaylamak İçin SİL Yaz</span><input type="text" data-bind="dacT" value="${esc(S.f.dacT||"")}" placeholder="SİL" autocomplete="off" autocapitalize="characters"></label>`,
    [ykB(S.f.dacBusy?"Siliniyor…":"Hesabımı Kalıcı Olarak Sil",'data-act="delAccGo"'+(S.f.dacBusy?" disabled":""),"tehlike"),ykB("Vazgeç",geri||'data-act="zGeri"')]))}

/* çizimi olmayan eski pencereler: başlık çizimdeki üst çubukla değiştirilir, içerik kit renklerinde */
function ynEskiSheet(html){if((!html))return html;try{const d=document.createElement("div");d.innerHTML=html;
    const ch=d.querySelector(":scope > .ch, :scope > .zsfb, :scope > div > .ch");let t="",ust="",geri='data-act="close"',sag="";
    if(!ch||d.querySelector(".oda-hd,.pmw,.hos"))return html;
    if(ch){const h=ch.querySelector("h2,b,.zsfb-t");t=h?h.textContent.trim():"";const e=ch.querySelector(".eyebrow,small");ust=e&&e!==h?e.textContent.trim():"";
      const bk=ch.querySelector('[data-act="pback"]');if(bk)geri='data-act="pback"';
      const sv=[...ch.querySelectorAll("button,label")].find(b=>b.dataset.act!=="close"&&b.dataset.act!=="pback");if(sv){sv.className="yw-kb";sag=sv.outerHTML}
      ch.remove()}
    return `<div class="yn yk yn-eski">${ynUstBar(esc(ust),esc(t),sag||'<span class="yn-yuv-bos"></span>',geri)}<div class="yk-eic">${d.innerHTML}</div></div>`}catch(_){return html}}

})();
