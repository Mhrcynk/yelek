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
// çıkartma ikon (paylaşım görselleri)
function sIcon(k,c,sz,rot){const d=DI[k];if(!d)return"";c=DC[c]||c||DC.gold;sz=sz||28;rot=rot==null?-8:rot;const b=d[0]||d[1];
  return `<svg class="si" width="${sz}" height="${sz}" viewBox="-3 -3 30 30" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(${rot} 12 12)"><path d="${b}" fill="#fff" stroke="#fff" stroke-width="5.5"/>${d[0]?`<path d="${d[0]}" fill="${c}" stroke="#0E1A12" stroke-width="1.6"/>`:""}${d[1]?`<path d="${d[1]}" fill="none" stroke="#0E1A12" stroke-width="1.6"/>`:""}</g></svg>`}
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
function themeApply(){document.documentElement.classList.add("dk")}

/* ================= Sabitler ================= */
const STATUS={hazir:{label:"Hazır",cls:"ok"},sakat:{label:"Sakat",cls:"bad",flag:"SAKAT"},hasta:{label:"Hasta",cls:"bad",flag:"HASTA"},
  izinli:{label:"İzinde / şehir dışı",cls:"info",flag:"İZİNDE"},yogun:{label:"İş yoğun",cls:"warn",flag:"YOĞUN"},belirsiz:{label:"Belirsiz",cls:"muted",flag:"?"}};
const UNAVAIL=["sakat","hasta","izinli","yogun"];
const POS={"Kaleci":"KL","Defans":"DF","Orta saha":"OS","Forvet":"FV"};
const POS_KEYS=Object.keys(POS);
const EPOS={KL:["KL","Kaleci"],STP:["DF","Stoper"],"SĞB":["DF","Sağ bek"],SLB:["DF","Sol bek"],DOS:["OS","Defansif orta saha"],MO:["OS","Merkez orta saha"],MOO:["OS","Ofansif orta saha"],"SĞO":["OS","Sağ orta saha"],SLO:["OS","Sol orta saha"],"SĞK":["FV","Sağ kanat"],SLK:["FV","Sol kanat"],SNT:["FV","Santrafor"]};
const EPOS_KEYS=Object.keys(EPOS);
const POS_ORDER={KL:0,STP:1,"SĞB":2,SLB:3,DOS:4,MO:5,"SĞO":6,SLO:7,MOO:8,"SĞK":9,SLK:10,SNT:11};
const byPos=(a,b)=>{const pa=P(a),pb=P(b);return (POS_ORDER[eposOf(pa)]??99)-(POS_ORDER[eposOf(pb)]??99)||genOf(b)-genOf(a)};
const GROUP_POS={KL:"Kaleci",DF:"Defans",OS:"Orta saha",FV:"Forvet"};
/* Kartta mevki (15 Aralık): kart mevkisinin grubu (Kaleci · Savunmacı · Oyun kurucu · Hücumcu); yönetici kart mevkisini değiştirerek belirler. Reyting rateEp ile, değişmez. */
const CG_K={KL:"KL",DF:"SAV",OS:"OYN",FV:"HÜC"},CG_AD={KL:"Kaleci",DF:"Savunmacı",OS:"Oyun kurucu",FV:"Hücumcu"};
function cardGrp(p){if(!p)return"OS";return YP_GRP[eposOf(p)]||posOf(p)}
const DEF_EPOS={"Kaleci":"KL","Defans":"STP","Orta saha":"MO","Forvet":"SNT"};
const ROLE_NAME={KL:"Kaleci",DF:"Defans",OS:"Orta saha",FV:"Forvet"};

const ATTR_OUT=[["hiz","HIZ","Hız",[["acc","Hızlanma"],["spr","Sprint hızı"]]],["sut","ŞUT","Şut",[["bit","Bitiricilik"],["guc","Şut gücü"],["poz","Pozisyon alma"]]],
  ["pas","PAS","Pas",[["kis","Kısa pas"],["uzn","Uzun pas"],["viz","Vizyon"]]],["dri","TOP","Top sürme",[["kon","Top kontrolü"],["sur","Top sürme"],["cev","Çeviklik"]]],
  ["def","DEF","Savunma",[["kes","Top kesme"],["bil","Savunma bilinci"],["mud","Ayakta müdahale"]]],["fiz","FİZ","Fizik",[["day","Dayanıklılık"],["guc","Güç"],["agr","Agresiflik"]]]];
const ATTR_GK=[["dal","PLO","Plonjon",[["uza","Uzanma"],["kos","Köşe kurtarışı"]]],["ref","REF","Refleks",[["ref","Refleks"],["yak","Yakın mesafe kurtarışı"]]],
  ["ell","ELL","Elle oyun",[["tut","Top tutma"],["bas","Elle oyun başlatma"]]],["ayk","AYK","Ayakla oyun",[["pas","Ayakla pas"],["deg","Uzun degaj"]]],
  ["poz","POZ","Pozisyon alma",[["yer","Yer tutma"],["bir","Bire birde çıkış"]]],["hiz","HIZ","Hız",[["acc","Hızlanma"],["cab","Çabukluk"]]]];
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
const ZAD={SLB:"Sol bek",STP:"Stoper","SĞB":"Sağ bek",DOS:"Ön libero",SLO:"Sol orta saha",MO:"Merkez","SĞO":"Sağ orta saha",MOO:"On numara",SLK:"Sol kanat",SNT:"Santrfor","SĞK":"Sağ kanat",KL:"Kaleci"};

const NOTE={base:6,esik:6.5,esikAdim:.12,kat:.25,katMax:.6,min:1,max:10,motm:.6,fiy:-.6,kk:-1,
  // oylamadan gelen maç değerlendirmesi (oyuncular birbirini oylar; kalecide daha ağır) ve özel olaylar (forvetin o maçtaki gol değerine göre)
  penGol:.5,penKurtar:1,penKL:.5,perf:[null,[1.5,"Çok iyi"],[.6,"İyi"],[0,"Orta"],[-.8,"Kötü"]],perfKL:[null,2,.8,0,-1],
  // 2. Sezondan oyuncu oylamasının payı küçüldü (kullanıcı kararı, 15 Aralık): sahadaki olaylar da ağırlık taşısın
  perf2:[null,1.1,.45,0,-.65],perfKL2:[null,1.3,.5,0,-.75],perfQ:[3,4,4,3],cizgi:1,penalti:-.5,
  // skor farkına göre sonuç ve gol/asist değeri: [en fazla fark, kazanan, kaybeden, gol çarpanı (kazanan), gol çarpanı (kaybeden), ad]
  fark:[[0,0,0,1,1,"Beraberlik"],[2,.3,-.3,1,1,"Çekişmeli maç"],[5,.45,-.45,1,1,"Net maç"],[999,.6,-.6,1,1,"Farklı maç"]],fiyKotu:.5,tavan:8.5,tavanK:.5,bantK:.25,
  gol:{KL:2,DF:1,DOS:1,OS:.8,FV:.6},asist:{KL:1.2,DF:.7,DOS:.6,OS:.5,FV:.4},tamGol:3,
  // yenilen gol, grubun maç başı ortalamasına göre: [ortalamadan en fazla şu kadar fazla, puanlar]
  savunma:[[-3,{KL:1.6,DF:1.3,DOS:.8}],[-1,{KL:1,DF:.8,DOS:.5}],[1,{KL:.3,DF:.2,DOS:.1}],[3,{KL:-.3,DF:-.3,DOS:-.1}],[999,{KL:-.8,DF:-.7,DOS:-.4}]],gyOrt:7,gyOnc:4,bos:{OS:-.3,FV:-.7},
  // kart seviyesi: iyi oyuncu iyi oynamış sayılır (başlangıç notu), zayıf oyuncunun artıları çarpanla daha çok sayılır
  // azalan getiri: 1-3. gol tam, 4-5. ×0,6, 6+ ×0,3 · alternatif forvet ×0,7
  golAz:[3,2,.6,.3],altFV:.7,golRef:12,golF:{min:.7,max:1.15},orta:7,bant:[[5.6,7.6],[7.4,10],[6.6,8.8],[5.6,7.6],[4.8,6.4]],ref:74,seviye:{adim:.15,min:5,max:7.5,esikKay:.75},carpan:{alt:.04,ust:.03,min:.7,max:1.4}};
const EXK=["pen","cl","pm","ps"];const EXL={pen:"Penaltı yaptıran",cl:"Çizgiden çıkaran",pm:"Penaltı kaçıran",ps:"Penaltı kurtaran"};
const exFrom=st=>{const o={perf:{}};EXK.forEach(k=>o[k]={});for(const[id,x]of Object.entries(st||{})){if(+x?.k)o.perf[id]=+x.k;EXK.forEach(k=>{if(+x?.[k])o[k][id]=+x[k]})}return o};
const perfQuota=n=>{const b=NOTE.perfQ,t=b.reduce((a,x)=>a+x,0);const q=b.map(x=>Math.floor(x*n/t));let r=n-q.reduce((a,x)=>a+x,0);for(const i of[1,2,0,3]){if(r<=0)break;q[i]++;r--}return q};
const lvBase=lv=>clamp(Math.round((NOTE.base+(lv-NOTE.ref)*NOTE.seviye.adim)*100)/100,NOTE.seviye.min,NOTE.seviye.max);
// kartın yükselmesi için gereken not: başlangıç notuyla birlikte kayar (iyi oyuncu sessiz maçta şişmez, zayıf oyuncu çok düşmez)
const lvEsik=lv=>Math.round((NOTE.esik+(lv-NOTE.ref)*NOTE.esikAdim)*1000)/1000;
const lvMul=lv=>1;const lvMulOld=lv=>Math.round(clamp(lv<NOTE.ref?1+(NOTE.ref-lv)*NOTE.carpan.alt:1-(lv-NOTE.ref)*NOTE.carpan.ust,NOTE.carpan.min,NOTE.carpan.max)*100)/100;
const fN=x=>x==null?"–":(Math.round(x*10)/10).toFixed(1).replace(".",",");
const AYLAR=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const GUNLER=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
const DEF_SET={group_name:"Takım",field_name:"",day:2,time:"21:00"};
const TABS=[["gecmis","Fikstür","gecmis"],["lig","Lig","lig"],["mac","Ana","ev"],["kartlar","Kartlar","kart"],["iddia","Tahmin","iddia"],["oyna","Oyna","oyna"],["bildirim","Bildirimler","zil"],["bdurum","Bu hafta durumum","tik"],["kurallar","Kurallar","kural"],["takimlar","Takımlarım","takim"]];
// Alt bar: haftanın akışına göre dört sekme. Fikstür ve istatistik Lig'in, tahmin Bu hafta'nın içinde.
// 3B (17 Aralık): Ana · Lig · Kartlar · Oyna; yöneticide Yönet en sonda. Ben alt menüde yok (sağ üstte avatar). Takipçi ve kartsız üyede Oyna yok.
const NAV3=[["mac","Ana","ev"],["lig","Lig","lig"],["kartlar","Kartlar","kart"]],NAV0=[...NAV3,["oyna","Oyna","oyna"]],NAVY=[...NAV0,["yonet","Yönet","yonet"]];
// takipçi alt menüsü: Fikstür · Lig, kupa verisi varsa Kupa (salt okunur ağaç)
const folNav=()=>NAV3;
const kupaNav=()=>{try{return curYr()>=2&&!!(CUP()||S.admin)}catch(_){return false}};// Kupa alt menüde ayrı başlık (16 Aralık)
const navL=()=>S.fol?NAV3:S.admin?NAVY:myPid()?NAV0:NAV3;// Ö4: "Yönet" yalnız yöneticide
const navOf=t=>t==="iddia"||t==="oyun"?"oyna":(t==="gecmis"||t==="sezon"||t==="saha"||t==="kupa")?"lig":["kurallar","ayarlar","ben","bdurum","bildirim","takimlar"].includes(t)?"":t;
/* ===================== 3B "Saha" · ortak bileşenler (17 Aralık) =====================
   2. aşama sohbetleri bunları kullanır; yeniden yazmaz. Sınıflar app.css sonundaki "3B" bölümünde.
   zHap · zKart · zBlok · zHero · zDug · zSatir · zEtiket · zIlerleme · zAlt · zAv · fcKart · fcKartP · zBos */
const ZOK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const ZGERI='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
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
const ZAVR=[["#FF8A5C","#2A0F04"],["#BFE3FF","#0B2E4A"],["#CDEBD6","#0B5C33"],["#D9FF4A","#0E1A12"],["#E3EEE2","#0E1A12"]];
// 3B (17 Aralık, Mihraç): oyuncu arka planı her yerde kart rengine göre (takımın kendi sıralamasındaki dört dilim)
const ZAV_SEV={alt:["#0E1A12","#D9FF4A"],yes:["#0F7A45","#FFFFFF"],gum:["#CDEBD6","#0B5C33"],bro:["#E3EEE2","#33433A"]};
function zAvRenk(p,renk){if(p&&p.id&&!p.guest&&S.players&&S.players.some(x=>x.id===p.id)){try{return ZAV_SEV[fcSev(ovrOf(p.id))]}catch(_){}}return ZAV_SEV.bro}
function zAv(id,boy,renk){const p=typeof id==="object"?id:P(id);const s=boy||44;const nm=p?p.name:"?";const ph=p&&p.id?photoOf(p.id):"";
  const [bg,fg]=zAvRenk(p,renk);
  return `<span class="zav" style="width:${s}px;height:${s}px;--zb:${bg};--zf:${fg};font-size:${Math.max(11,Math.round(s*.32))}px"><span class="zav-p">${ph?`<img src="${esc(ph)}" alt="">`:`<i>${esc(initials(nm))}</i>`}</span></span>`}
// FC tarzı oyuncu kartı (kalkan). o={r, ond, mev, tk, ad, ini, foto, ozl:[[ad,değer],...] (6), boy:"k"|"o"|"b"}
const fcSev=r=>{r=Math.floor(+r||0);const c=tierCuts();return r>=c[0]?"alt":r>=c[1]?"yes":r>=c[2]?"gum":"bro"};// takımın kendi dağılımına göre dört dilim (eski sistem gibi)
const FC_SEV_AD={alt:"Altın",yes:"Yeşil",gum:"Gümüş",bro:"Bronz"};
// 3B · koleksiyon kartı (17 Aralık, Mihraç onayı): metal çerçeve, folyo zemin, desen ve parıltı; dört dilim dört malzeme
const FX_AD={alt:"SİYAH FOLYO",yes:"ZÜMRÜT",gum:"İNCİ",bro:"TAŞ"};
const FX_M={alt:["#F6FFD0","#8FAE1C","#E9FF8A","#2E3B22","#1B2418","#0A0F09"],yes:["#FFFFFF","#7FD3A2","#E6FFF0","#16A05C","#0F7A45","#0A5A33"],gum:["#E9F7EE","#9CC9AE","#FFFFFF","#FFFFFF","#EAF6EE","#B9DCC6"],bro:["#E6ECE7","#A9B5AC","#FFFFFF","#F8FAF8","#EEF3EE","#C9D3CB"]};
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
function zSfBas(t,alt,sag){const g=S.sheet&&S.sheet.geri;return `<div class="zsfb"><button class="zsfg" data-act="${g?"zSfGeri":"close"}" aria-label="Geri">${ZGERI}</button><span class="zsfb-t"><b>${t}</b>${alt?`<small>${alt}</small>`:""}</span>${sag||""}</div>`}
const zPayDug=at=>`<button class="zsfp" data-act="zPay"${at} aria-label="Paylaş">${zIc("pay",22)}</button>`;
// dalgalı ilerleme çizgisi: biten kısım dalga, kalan düz çizgi
function zDalga(v,max){const W=330;let d="M2 7 Q 9 1 16 7";for(let x=16;x<W-14;x+=14)d+=` T ${x+14} 7`;const w=max?Math.max(0,Math.min(1,v/max))*W:0;
  return `<svg class="zdal" viewBox="0 0 ${W} 14" preserveAspectRatio="none" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${v}"><defs><clipPath id="zdc"><rect width="${w.toFixed(1)}" height="14"/></clipPath></defs><line x1="${Math.max(2,w).toFixed(1)}" x2="${W-2}" y1="7" y2="7" class="zdal-a"/><path d="${d}" class="zdal-b" clip-path="url(#zdc)"/></svg>`}

/* ---- Oylama: her seferinde tek oyuncu, 4 düğme tek parça; sonda Maçın adamı ve Fiyasko (iki adım) ---- */
function sheetVote(){const m=S.matches.find(x=>x.id===S.sheet.mid);const vt=S.f.vt;if(!m||!vt)return"";const me=vt.voter;const v=vt.v;const all=voteList(m,me);
  const n1=all.filter(id=>v[id]===1).length,n4=all.filter(id=>v[id]===4).length,dn=all.filter(id=>v[id]).length;
  if(!(vt.i>=0&&vt.i<all.length))vt.i=0;const son=!!vt.son&&dn===all.length;const ust=me===myPid()?"Takımını oyla":esc(shortName(nameOf(me)))+" adına oyla";
  const bas=(t,geri)=>`<div class="zvb">${geri?`<button class="zvx" data-act="vBack" aria-label="Geri">${ZGERI}</button>`:`<button class="zvx" data-act="close" aria-label="Kapat">${zIc("carpi",24)}</button>`}<b>${t}</b><span></span></div>`;
  const tile=(id,act,on)=>`<button class="vtl${on?" on":""}" data-act="${act}" data-p="${esc(id)}" aria-pressed="${on}">${zAv(id,52,on?3:2)}<b>${esc(shortName(nameOf(id)))}</b></button>`;
  if(son){const c1=all.filter(id=>v[id]===1),c4=all.filter(id=>v[id]===4);if(vt.motm&&!c1.includes(vt.motm))vt.motm="";if(vt.fiy&&!c4.includes(vt.fiy))vt.fiy="";
    const sa=vt.sa===1&&vt.motm?1:0;vt.sa=sa;const L=sa?c4:c1;const sec=sa?vt.fiy:vt.motm;
    const bos=sa?'"Kötü" verdiğin kimse yok':'"Çok iyi" verdiğin kimse yok';
    return `<div class="zv">${bas(`Son adım · ${sa+1} / 2`,true)}${zDalga(all.length+sa+1,all.length+2)}
      <h2 class="zv-s">${sa?"Haftanın fiyaskosu kim?":"Maçın adamı kim?"}</h2>
      ${L.length?`<div class="vtg">${L.map(id=>tile(id,sa?"vFiy":"vMotm",sec===id)).join("")}</div>`:zBos(zIc("yildiz",26),bos,zDug("Geri dön","vBack","","acik"))}
      ${sa?"":`<p class="zv-n">Sıradaki: Haftanın fiyaskosu</p>`}
      <div class="zvalt one">${sa?`<button class="zd zd-koyu vsend" data-act="vSend"${vt.motm&&vt.fiy?"":" disabled"}>Oyları gönder</button>`:`<button class="zd zd-koyu" data-act="vSa" data-v="1"${vt.motm?"":" disabled"}>Devam</button>`}</div></div>`}
  const id=all[vt.i];const p=P(id);const side=plOf(m,"A").includes(id)?"A":"B";const cur=v[id];const o=(m.stats||{})[id]||{};
  const bil=[p&&!p.guest?(EPOS[eposOf(p)]?.[1]||CG_AD[cardGrp(p)]||""):"Misafir",+o.g?o.g+" gol":"",+o.a?o.a+" asist":"",+o.og?o.og+" kendi kalesine":"",+o.pm?"penaltı kaçırdı":""].filter(Boolean);if(bil.length===1)bil.push(TEAM[side]);
  return `<div class="zv">${bas(`${ust} · ${vt.i+1} / ${all.length}`)}${zDalga(dn,all.length)}
    <div class="zvk">${zAv(id,128,1)}<h2>${esc(nameOf(id))}</h2><p>${esc(bil.join(" · "))}</p>
      <div class="vg4" role="group" aria-label="${esc(firstName(nameOf(id)))} nasıldı">${[1,2,3,4].map(k=>{const on=cur===k;const dol=!on&&((k===1&&n1>=3)||(k===4&&n4>=3));return `<button class="p${k}${on?" on":""}"${dol?" disabled":""} data-act="vPick" data-p="${esc(id)}" data-v="${k}" aria-pressed="${on}">${VL[k-1]}</button>`}).join("")}</div></div>
    <div class="zvalt"><button class="zd zd-acik" data-act="vBack"${vt.i===0?" disabled":""}>← Önceki</button>${cur?`<button class="zd zd-acik" data-act="vNext">${dn===all.length?"Son adım →":"Sonraki →"}</button>`:"<span></span>"}</div></div>`}

/* ---- Oylama sonucu: Maçın adamı, Fiyasko, senin notun ve kart değişimi, oy dağılımı, notlar ---- */
function sheetOySonuc(){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!m)return"";
  if(!m.vsum)return zSfBas("Oylama","Oylama yeniden açıldı")+zBos(zIc("yildiz",26),"Sonuçlar oylama kapanınca görünür","");
  return inM(m,()=>{const vs=m.vsum||{};const inf=S.mInfo[m.id]||{pts:{}};const stt=m.stats||{};const me=myPid();const oy0=oyYok(m);
  const L=Object.entries(inf.pts||{}).filter(([id,r])=>r&&realP(id)&&isFinite(r.pts)).sort((a,b)=>Math.round(b[1].pts*10)-Math.round(a[1].pts*10)||(a[1].pk||9)-(b[1].pk||9)||b[1].pts-a[1].pts);
  const has=id=>id&&inf.pts&&inf.pts[id]&&P(id);const cur=has(S.sheet.sel)?S.sheet.sel:has(me)?me:(L[0]||[])[0];const r=cur&&inf.pts[cur];
  const mo=inf.motm&&P(inf.motm)?inf.motm:null,fy=inf.fiy&&P(inf.fiy)?inf.fiy:null;const n=vs._n||0;
  const odul=(id,t,nn,cls)=>`<div class="zor ${cls}">${zAv(id,44,cls==="zor-ma"?4:0)}<span><small>${t}</small><b>${esc(shortName(nameOf(id)))}</b>${nn?`<small class="num">${nn} oy</small>`:""}</span></div>`;
  let h=zSfBas(oy0?"Maç notları":"Oylama sonucu",`${esc(fmtShort(m.date))}${oy0?" · Oylama yapılmadı":n?` · ${n} oy`:""}`);
  if(mo||fy)h+=`<div class="zor2${mo&&fy?"":" one"}">${mo?odul(mo,"Maçın adamı",vs._motm===mo?vs._motmN:0,"zor-ma"):""}${fy?odul(fy,"Haftanın fiyaskosu",vs._fiy===fy?vs._fiyN:0,"zor-fy"):""}</div>`;
  if(r){const x=((S.stats[cur]||{}).hist||[]).find(q=>q.kind==="oynadi"&&q.m&&q.m.id===m.id);const tak=L.length?L.reduce((t,[,q])=>t+q.pts,0)/L.length:null;const c=Array.isArray(vs[cur])&&!oy0?vs[cur]:null;
    const kd=x&&isFinite(x.d)?`<span class="zon-k ${x.d>0?"up":x.d<0?"dn":""}">Kartın ${x.d>0?"▲":x.d<0?"▼":"="}${fA(x.d)}${x.gx!=null?` → ${f1(x.gx)}`:""}</span>`:"";
    h+=zKart(`<small class="zon-e">${cur===me?"Senin notun":esc(shortName(nameOf(cur)))+" · not"}</small><div class="zon"><b class="num">${fN(r.pts)}</b>${kd}</div>
      ${tak!=null?`<p class="zon-a">Takım ortalaması ${fN(tak)}</p>`:""}
      ${c?`<div class="osrf">${c.map((k,i)=>`<span class="q${i+1}"><b class="num">${k}</b><small>${VL[i]}</small></span>`).join("")}</div>`:""}`,"zon-k0")}
  h+=zKart(`<h3 class="zk-t">Notlar</h3><div class="osrl">${L.map(([id,q],i)=>`<button class="rw${id===cur?" me":""}" data-act="oySel" data-p="${esc(id)}" aria-pressed="${id===cur}"><i class="num">${i+1}</i>${zAv(id,34,2)}<b class="nm">${esc(shortName(nameOf(id)))}${id===me?" · sen":""}</b>${NOTE.perf[q.pk]&&!oy0?`<span class="pfc p${q.pk}">${NOTE.perf[q.pk][1]}</span>`:"<span></span>"}<span class="nt num">${fN(q.pts)}</span></button>`).join("")}</div>`);
  if(oy0)h+=`<p class="zv-n">6 kişiden az oy verdiği için oylama sayılmadı · notlar maç verisinden${Object.values(stt).some(x=>+(x&&x.k))?" ve yönetici değerlendirmesinden":""}</p>`;
  if(S.admin)h+=`<p class="zv-n"><button class="zd zd-acik" data-act="vReopen" data-id="${esc(m.id)}">${S.f.vReopen===m.id?"Yeniden açmak için tekrar bas":"Oylamayı yeniden aç"}</button></p>`;
  h+=`<div class="zvalt">${S.view===m.id?zDug("Kapat","close","","koyu"):zDug("Notlara git","msGo",` data-id="${esc(m.id)}" data-v="notlar"`,"koyu")}</div>`;
  return h})}

/* ---- Kartım ve oyuncu kartı: Özet · Performans · Maçlar ---- */
function zKartSayi(p){const s=S.stats[p.id]||{};const H=(s.hist||[]).filter(x=>x.kind==="oynadi"&&x.r);const y=curYr(),Hs=H.filter(x=>yrOf(x.m)===y);const iki=pvIki()&&H.length>0;const kar=iki&&S.f.pvK==="k";const L=kar||!iki?H:Hs;
  const N=L.filter(x=>x.r.pts!=null);const g=L.reduce((t,x)=>t+(x.r.g||0),0),a=L.reduce((t,x)=>t+(x.r.a||0),0);
  const st=`<div class="zk4">${[[L.length,"Maç"],[g,"Gol"],[a,"Asist"],[N.length?fN(N.reduce((t,x)=>t+x.r.pts,0)/N.length):"–","Ort. not"]].map(([v,l])=>`<div><b class="num">${v}</b><small>${l}</small></div>`).join("")}</div>`;
  return iki?zHap([["s","Sezon"],["k","Kariyer"]],kar?"k":"s","pvK")+st:st}
function zKartBilgi(p){const s=S.stats[p.id]||{};return [`Değer ${fN1(mvOf(p.id))} M€`,s.lastD?`Son maç ${s.lastD>0?"▲":"▼"}${fA(s.lastD)}`:"",altOf(p)?`İkinci mevki ${altOf(p)}`:""].filter(Boolean).join(" · ")}
function zPerf(p){const s=S.stats[p.id]||{};const a=p.attrs||{};const cur=s.cur||{};
  return zKart(attrSet(p.pos).map(([k,l,full,subs])=>{const mv=s.attrs&&s.attrs[k]!=null?s.attrs[k]:mainVal(a,k,p.pos);
    return `<div class="zpg"><div class="zpg-h"><b class="num">${mv}</b><span>${esc(full)}</span><small>${esc(l)}</small></div>${subs.map(([sk,sl])=>{const b=subVal(a,k,sk);const c=cur[k+"_"+sk]??b;const dd=Math.round((c-b)*10)/10;
      return `<div class="zpr"><span>${esc(sl)}</span><i class="zpb${c>=75?" y":""}"><i style="width:${Math.max(0,Math.min(100,c))}%"></i></i><b class="num">${flo(c)}${Math.abs(dd)>=1?`<em class="${dd>0?"up":"dn"}">${fD(dd)}</em>`:""}</b></div>`}).join("")}</div>`}).join(""),"zpf")}
function zMaclar(p){const s=S.stats[p.id]||{};const H=(s.hist||[]).slice(-12).reverse();
  if(!H.length)return zBos(zIc("takvim",26),"Henüz maç yok","");
  return zKart(`<div class="zml">${H.map(x=>{const m=x.m;const inf=S.mInfo[m.id]||{};
    if(x.kind!=="oynadi")return `<button class="zmr x" data-act="viewm" data-id="${esc(m.id)}"><span class="zmr-d">${esc(fmtShort(m.date))}</span><span class="zmr-s">${x.kind==="iptal"?"Son dakika iptal":"Gelmedi"}</span><span></span><span></span></button>`;
    const r=x.r;const A=plOf(m,"A").includes(p.id);const us=A?m.score_a:m.score_b,th=A?m.score_b:m.score_a;const sk=us!=null&&th!=null?`${us}–${th} `:"";const res=r.res==="G"?"G":r.res==="B"?"B":"M";
    const tag=inf.motm===p.id?' <i class="zmr-y" title="Maçın adamı">★</i>':"";const d=isFinite(x.d)?x.d:0;
    return `<button class="zmr" data-act="viewm" data-id="${esc(m.id)}"><span class="zmr-d">${esc(fmtShort(m.date))}</span><span class="zmr-s">${sk}${res}${tag}</span><b class="num">${fN(r.pts)}</b><span class="num zmr-k ${d>0?"up":d<0?"dn":""}">${d>0?"+":d<0?"−":""}${fA(d).replace(/^(\d+)$/,"$1,0")}</span></button>`}).join("")}</div>`)}
function sheetPlayer(pid){
  const p=P(pid||S.sheet.id);if(!p)return"";const s=S.stats[p.id]||{};const st=stOf(p);const canSt=S.admin&&p.id!==myPid();const ben=p.id===myPid();
  const sf=S.f.st||(S.f.st={type:st,until:p.status?.until||"",note:p.status?.note||""});
  const tab={genel:"ozet",kar:"ozet",ist:"perf"}[S.f.ptab]||S.f.ptab||"ozet";const tn=(S.settings&&S.settings.group_name)||"";
  let h=zSfBas(ben?"Kartım":esc(shortName(p.name)),ben?"":esc([CG_AD[cardGrp(p)],tn].filter(Boolean).join(" · ")),"");
  const sekme=zHap([["ozet","Özet"],["perf","Performans"],["mac","Maçlar"]],tab,"ptab");
  if(tab!=="ozet"){h+=`<div class="zkh">${fcKartP(p.id,"k",null)}<span><b>${esc(p.name)}</b><small>${esc([eposOf(p),altOf(p),`Değer ${fN1(mvOf(p.id))} M€`].filter(Boolean).join(" · "))}</small>${s.lastD?zEtiket(`Son maç ${s.lastD>0?"▲":"▼"}${fA(s.lastD)}`,"sari"):""}</span></div>`+sekme;
    if(tab==="perf")return h+zPerf(p)+`<div class="zpf2">${istNote(p)}${istTrk(p)}</div>`;
    h+=zMaclar(p);
    h+=(()=>{const E=extFin().filter(m=>(m.team_a||[]).includes(p.id));if(!E.length)return"";const o={G:0,B:0,M:0};let g=0,a=0;E.forEach(m=>{o[extRes(m)]++;g+=+(m.stats||{})[p.id]?.g||0;a+=+(m.stats||{})[p.id]?.a||0});
      return zKart(`<h3 class="zk-t">Dış maçlar</h3><div class="zk4">${[[E.length,"Maç"],[o.G+"-"+o.B+"-"+o.M,"G-B-M"],[g,"Gol"],[a,"Asist"]].map(([v,l])=>`<div><b class="num">${v}</b><small>${l}</small></div>`).join("")}</div>`)})();
    return h+chemHtml(p)}
  h+=`<div class="zkc">${fcKartP(p.id,"b",undefined,1)}</div><p class="zkinf">${esc(zKartBilgi(p))}</p>`+zKartSayi(p)+sekme+champLine(p.id);
  const x=STATUS[st];const dc=st==="hazir"?"var(--z-yes)":x.cls==="bad"?"#C2410C":"#8A6D00";
  const stLbl=`<span class="pv-dot" style="background:${dc}"></span><span class="pv-dx"><small>Durum</small><b>${esc(x.label)}${p.status?.until&&st!=="hazir"?` · ${fmtShort(p.status.until)}`:""}</b></span>`;
  if(canSt)h+=`<div class="pv-g2 one"><button class="pv-d" data-act="stOpen" aria-expanded="${!!S.f.stOpen}">${stLbl}<i>${CHVD}</i></button></div>`;else if(st!=="hazir")h+=`<div class="pv-g2 one"><div class="pv-d">${stLbl}</div></div>`;
  if(canSt&&S.f.stOpen){const ch=sf.type!==st||(sf.type!=="hazir"&&(sf.until!==(p.status?.until||"")||sf.note!==(p.status?.note||"")));
    h+=`<div class="pv-sp"><div class="pv-sc">${Object.entries(STATUS).map(([k,v])=>`<button data-act="stType" data-v="${k}" class="${sf.type===k?"on":""}">${v.label}</button>`).join("")}</div>
    ${sf.type!=="hazir"?`<div class="grid2"><label class="f" for="stUntil">Tahmini dönüş<input id="stUntil" type="date" data-bind="st.until" value="${esc(sf.until)}"></label><label class="f" for="stNote">Not<input id="stNote" type="text" maxlength="60" data-bind="st.note" value="${esc(sf.note)}" placeholder="Örn. ayak bileği"></label></div>`:""}
    ${ch||sf.type!=="hazir"?`<button class="btn primary block" data-act="saveStatus">Kaydet</button>`:""}
    ${(p.status_log||[]).length?`<details><summary class="small">Durum geçmişi</summary><div class="hist">${p.status_log.slice().reverse().map(e=>`<div style="grid-template-columns:4.4em 1fr"><span class="d">${fmtShort(e.at)}</span><span>${esc(STATUS[e.type]?.label||e.type)}${e.note?" · "+esc(e.note):""}</span></div>`).join("")}</div></details>`:""}</div>`}
  if(s.streak)h+=`<div class="row">${zEtiket(esc(s.streak.t),s.streak.hot?"turuncu":"mavi")}</div>`;
  {const r=rtHist(s);if(r)h+=zKart(r,"zrth")}
  {const L=rztList(p.id);const N=L.filter(b=>!b.shame);const on=L.filter(b=>b.on&&!b.shame);if(N.length)h+=zKart(`<div class="zrzh"><h3 class="zk-t">Rozetler · ${on.length}</h3><button class="zrzh-a" data-act="zRozet" data-id="${esc(p.id)}">Hepsi ›</button></div><div class="zrzm">${(on.length?on:N).slice(0,6).map(b=>rzMed(b.t,"sm"+(on.length?"":" lk"))).join("")}</div>`)}
  h+=cupYol(p.id)+trophyCase(p.id);
  if(!ben&&isMember()){const om=openMatch();const ik=om&&plAll(om).includes(p.id)&&plAll(om).includes(myPid());
    h+=`<div class="zvalt zkalt">${zDug("Karşılaştır","cmpOpen",` data-id="${esc(p.id)}"`,"acik")}${ik?zDug("Düelloya çağır","ezlRev",` data-id="${esc(om.id)}" data-v="${esc(p.id)}"`,"turuncu"):""}</div>`}
  else h+=`<div class="zvalt zkalt one">${zDug("Karşılaştır","cmpOpen",` data-id="${esc(p.id)}"`,"acik")}</div>`;
  h+=modRow(p.id);
  if(S.admin)h+=`<div class="pv-ad"><button data-act="peditOpen"><span class="pv-ai">${ICON_PEN}</span><span>Kartı düzenle</span><small>Yönetici</small><i>${CHVR}</i></button></div>`;
  return h}

/* ---- Rozetler: kazanılanlar renkli, takımda en çok 2 kişide olan altın çerçeveli, kalanlar soluk ---- */
function sheetRozet(){const pid=S.sheet.id;const p=P(pid);if(!p)return"";const L=rztList(pid);const c=rztCnt();const N=L.filter(b=>!b.shame);const on=N.filter(b=>b.on),sh=L.filter(b=>b.shame&&b.on),lk=N.filter(b=>!b.on);
  const kut=b=>{const n=c[b.t]||1;const alt=!b.shame&&n<=2;return `<div class="zrk${alt?" alt":""}${b.shame?" sh":""}">${rzMed(b.t,"big")}<b>${esc(b.t)}</b><small>${esc(b.on&&b.d?b.d:RZ_D[b.t]||b.d||"")}</small>${alt?zEtiket(n<=1?`Takımda yalnız ${pid===myPid()?"sende":"onda"}`:`Takımda ${n} kişide`,"sari"):""}</div>`};
  let h=zSfBas("Rozetler",`${on.length} / ${N.length} kazanıldı`);
  h+=on.length||sh.length?`<div class="zrg">${on.concat(sh).map(kut).join("")}</div>`:zBos(zIc("yildiz",26),"Henüz rozet yok","");
  if(lk.length)h+=zKart(`<h3 class="zk-t">Kazanılacaklar</h3><div class="zrl">${lk.map(b=>`<span>${rzMed(b.t,"sm lk")}<small>${esc(b.t)}</small></span>`).join("")}</div>`);
  return h}
/* ---- Yeni rozet: kazanınca bir kez alttan açılır (Mihraç kararı, 17 Aralık) ---- */
function sheetRztYeni(){const sh=S.sheet,me=myPid(),L=rztList(me);const T=(sh.ts||[]).map(t=>L.find(b=>b.t===t)).filter(Boolean);const b=T[sh.i]||T[0];if(!b)return"";const last=sh.i>=T.length-1;const n=rztCnt()[b.t]||1;
  return `<div class="zyr">${rzMed(b.t,"big")}<p class="zyr-e">Yeni rozet${T.length>1?` · ${sh.i+1} / ${T.length}`:""}</p><h2>${esc(b.t)}</h2><p class="zyr-s">${esc(b.d||RZ_D[b.t]||"")} · ${n<=1?"takımda yalnız sende":"takımda "+n+" kişide var"}</p>
    <div class="zvalt">${zDug("Paylaş","zPay",` data-t="oyuncu" data-v="rozet" data-p="${esc(me)}"`,"acik")}${last?zDug("Rozetlerim","zRozet",` data-id="${esc(me)}"`,"koyu"):zDug("Sıradaki","rztNext","","koyu")}</div></div>`}

/* ---- sayfa başlığı: üst satır + büyük başlık; alt sayfalarda geri düğmesi. Sağda Paylaş (yalnız izinli sayfalarda) ve Ben ---- */
const ZALT=["ben","ayarlar","kurallar","bdurum","bildirim","iddia","oyun","takimlar"];// geri düğmeli sayfalar
function zGeriHedef(){const t=S.tab;if(t==="yonet"&&(S.teams||S.f.ysub||S.f.ymid))return"yGeri";if(t==="gecmis"&&S.view)return"mGeri";if(t==="ben"&&S.f.setp)return"setBack";if(t==="takimlar")return S.fol||!isMember()?"mac":"ben";if(["ayarlar","kurallar","bdurum","bildirim"].includes(t))return"ben";if(t==="iddia"||t==="oyun")return"oyna";if(t==="ben")return S._zDon||"mac";return null}
function zAnaHal(){if(!S.loaded)return"yuk";if(S.fol)return"takip";if(isMember()&&!P(S.me)&&!S.admin)return"kartsiz";const om=openMatch();
  if(om){if(om.state==="kayit")return"kadro";if(vOpen(om))return"oylama";if(om.state==="bitti")return"bekle";if(macGunu(om))return"gun";return"once"}
  const lm=lastFinM();if(lm&&!lm.archived&&vOpen(lm))return"oylama";if(lm&&!lm.archived&&S.mInfo[lm.id]&&matchTs(lm)>Date.now()-5*864e5)return"sonra";return"macsiz"}
// oylaması süren maç: açık maç ya da son biten maç
const zOyM=()=>{const om=openMatch();if(om&&vOpen(om))return om;const lm=lastFinM();return lm&&!lm.archived&&vOpen(lm)?lm:om};
function zPayIzin(){if(S.tab==="mac")return zAnaHal()==="sonra";if(S.tab==="gecmis"&&S.view)return true;return false}
function zBaslik(){const t=S.tab,tn=(S.settings&&S.settings.group_name)||"Yelek";const me=P(S.me);const sel=me?firstName(me.name):"";
  if(t==="mac"){const h=zAnaHal();const om=openMatch(),lm=lastFinM();const cx=om&&cupOfM(om);
    if(h==="takip")return{ust:"Takip ediyorsun",t:tn};
    if(h==="gun")return{ust:[cx?"Kupa "+CUP_RN[cx.n.r]:"",S.settings.field_name||""].filter(Boolean).join(" · ")||tn,t:"Bugün maç var"};
    if(h==="oylama"||h==="bekle"){const m=zOyM();return{ust:[cx?"Kupa "+CUP_RN[cx.n.r]:finalMi(m)?"Final":"",fmtShort(m.date),(+m.score_a||0)+"–"+(+m.score_b||0)].filter(Boolean).join(" · "),t:h==="oylama"?"Oylama sürüyor":"Notlar bekleniyor"}}
    if(h==="sonra"){const d=parseYmd(lm.date);return{ust:GUNLER[d.getDay()]+" "+d.getDate()+" "+AYLAR[d.getMonth()]+(+lm.season?" · "+lm.season+". Sezon":""),t:"Maç bitti"}}
    return{ust:tn,t:sel?"Selam "+sel:"Selam"}}
  if(t==="gecmis"&&S.view){const b=mdBaslik();if(b)return b}
  if(t==="lig"||t==="gecmis"||t==="sezon"||t==="saha"||t==="kupa")return S.loaded?{ustH:zLigUst(),t:"Lig"}:{ust:tn,t:"Lig"};
  if(t==="kartlar")return S.loaded?{ust:S.players.filter(p=>!p.guest&&!p.archived).length+" oyuncu"+(curYr()>1?" · "+curYr()+". Sezon":""),t:"Kartlar"}:{ust:tn,t:"Kartlar"};
  if(t==="yonet")return yBaslik();
  if(t==="oyna"){const om=openMatch();return{ust:om&&!isExt(om)?esc(nmOf(om,"A"))+" – "+esc(nmOf(om,"B"))+" · "+fmtShort(om.date)+(om.time?" "+String(om.time).slice(0,5):""):tn,t:"Oyna"}}
  if(t==="iddia")return bjUst();
  if(t==="oyun"){const sh=S.pg;const m=sh&&S.matches.find(x=>x.id===sh.mid);const yeni=sh&&sh.nw&&m&&duOpen(m);return{t:yeni?"Meydan oku":sh&&sh.rtab==="red"?"Reddedilenler":"Düello",alt:typeof duBaslikAlt==="function"?duBaslikAlt():"",geri:1}}
  if(t==="ben"&&S.f.setp)return{t:SUBT[S.f.setp]||"Ben",geri:1};
  if(t==="ben")return{t:"Ben",geri:1};
  if(t==="bdurum"){const om=openMatch();return{t:"Bu hafta durumum",alt:om?[cupOfM(om)?"Kupa "+CUP_RN[cupOfM(om).n.r]:"",hkWhen(om)].filter(Boolean).join(" · "):"",geri:1}}
  if(t==="bildirim")return{t:"Bildirimler",geri:1};
  if(t==="takimlar")return{t:"Takımlarım",geri:1};
  if(t==="kurallar")return{t:"Kurallar ve puanlama",geri:1};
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
function zSiraIsler(){const O=[];const me=myPid();if(!me||S.fol)return O;
  const om=zOyM();if(om&&vOpen(om)&&plAll(om).includes(me)){const vs=S.vst[om.id];vsLoad(om.id);if(vs&&!vs.mine)O.push({k:"oy",t:"Oyunu ver",alt:plAll(om).length-1+" oyuncu",act:"voteOpen",at:` data-id="${esc(om.id)}" data-v="${esc(me)}"`,renk:"sari"})}
  (DU.rows||[]).filter(d=>d.s==="bekliyor"&&d.b===me).forEach(d=>O.push({k:"du",t:esc(iyelik(shortName(nameOf(d.a))))+" düellosunu cevapla",alt:esc(DU_T[d.k]||"Düello"),act:"zDuello",at:"",renk:"turuncu"}));
  if(S.admin){const y=yStep();if(y)O.push({k:"yo",t:y,alt:"Yönet",act:"tab",at:' data-tab="yonet"',renk:"yesil"})}
  return O}
function zSiraSende(){const O=zSiraIsler();if(!O.length)return"";const x=O[0];
  return `<section class="zsira zsira-${x.renk}"><button class="zsira-b" data-act="${x.act}"${x.at}><span class="zsira-n" aria-hidden="true"></span><span class="zsira-t"><b>Sıra sende:</b> ${x.t}</span>${ZOK}</button>${O.length>1?`<button class="zsira-p num" data-act="zSiraListe" aria-label="${O.length-1} iş daha">+${O.length-1}</button>`:""}</section>`}
// 3B pencere başlığı (zPencere): büyük başlık + Kapat; 2. aşama sohbetleri pencerelerde bunu kullanır
const zPenBas=(t,kapat,act)=>`<div class="ch zpb"><h2>${t}</h2><button class="zd zd-acik zpb-k" data-act="${act||"close"}">${kapat||"Kapat"}</button></div>`;
function sheetZSira(){const O=zSiraIsler();return `${zPenBas("Sıra sende")}<div class="zliste">${O.map(x=>zSatir({ic:`<span class="zsira-n zsira-${x.renk}"></span>`,t:x.t,alt:x.alt,act:x.act,at:x.at})).join("")}</div>`}

/* ---- Ana ekranı (eski "Bu hafta"): alt sekme yok ---- */
const ZSIRA=["KL","SLB","STP","SĞB","DOS","SLO","MO","SĞO","MOO","SLK","SĞK","SNT"];
function zKadroSirali(m,k){const cap=k==="A"?m.cap_a:m.cap_b;return plOf(m,k).map(id=>({id,e:epIn(m,id)||eposOf(P(id)),k:id===cap})).sort((a,b)=>ZSIRA.indexOf(a.e)-ZSIRA.indexOf(b.e))}
function zPuanSatir(){const F=fin().filter(m=>+m.season===sonYr()||(!m.season&&sonYr()===1));if(!F.length)return"";const L=ligTable(F,false);const me=myPid();const i=me?L.findIndex(r=>r.id===me):-1;
  if(i<0){const top=L.slice(0,1)[0];if(!top)return"";return zSatir({ic:`<span class="zno zno-tur num">1.</span>`,t:"Puan durumu",alt:esc(shortName(nameOf(top.id)))+" · "+top.p+" puan",act:"tab",at:' data-tab="lig"',cls:"zs-k"})}
  const r=L[i],up=i>0?L[i-1]:null;return zSatir({ic:`<span class="zno zno-tur num">${i+1}.</span>`,t:"Puan durumu",alt:r.p+" puan"+(up?" · "+(up.p<=r.p?i+". ile eşit":i+".’ye "+(up.p-r.p)+" puan"):" · lider"),act:"tab",at:' data-tab="lig"',cls:"zs-k"})}
function zOdaSatir(m){const me=myPid();if(!me||S.fol)return"";const mm=m||openMatch()||lastFinM();
  const d=mm&&ODA.d[mm.id];if(mm)odaLoad(mm.id);let son=null,un=0,ok=false;
  if(d&&(d.open||d.after)){ok=true;un=odaUnread(mm.id);const W=(d.after?((d.H||{}).msgs||[]):d.msgs||[]).filter(x=>x.k!=="sys"&&x.p&&!isBlk(x.p));son=W[W.length-1]}
  const ic=son?zAv(son.p,36):`<span class="zs-ic">${zIc("sohbet",20)}</span>`;
  return zSatir({ic,t:`Soyunma odası${un?` <em class="zrozet num">${un>9?"9+":un}</em>`:""}`,alt:son?esc(firstName(nameOf(son.p)))+": "+esc(temiz(son.b)):ok?"Henüz mesaj yok":"Kadro açıklanınca açılır",act:ok?"odaOpen":"",at:ok?` data-id="${esc(mm.id)}"`:"",cls:"zs-k"+(ok?"":" zs-pasif")})}
function zKalan(ts){const ms=ts-Date.now();if(ms<=0)return["","başladı"];const g=Math.floor(ms/864e5);if(g>30)return["",""];if(g>=1)return[g+"g","kaldı"];const s=Math.floor(ms/36e5);if(s>=1)return[s+"s","kaldı"];return[Math.max(1,Math.floor(ms/6e4))+"dk","kaldı"]}
function zMacHero(om,dug){const cx=cupOfM(om);const d=parseYmd(om.date);const ust=[cx?"Kupa "+CUP_RN[cx.n.r]:"",GUNLER[d.getDay()].slice(0,3)+" "+String(om.time||"21:00").slice(0,5)].filter(Boolean).join(" · ");const [kv,kl]=zKalan(matchTs(om));
  return zHero(`${kv?`<span class="zh-blob"><span><b>${kv}</b><small>${kl}</small></span></span>`:""}<small class="zh-ust">${esc(ust)}</small><h2 class="zh-vs">${esc(nmOf(om,"A"))}<span>VS</span>${esc(nmOf(om,"B"))}</h2>${dug?`<div class="zh-d">${dug}</div>`:""}`)}
function zBenimYer(om){const me=myPid();if(!me)return"";const sd=sideOf(om,me);if(!sd)return"";const e=epIn(om,me)||eposOf(P(me));return (EPOS[e]?EPOS[e][1]:e)+" · sen"}
function zAna(){const h=zAnaHal();let o=zSiraSende();
  if(h==="takip")return zAnaTakip();if(h==="kartsiz")return zAnaKartsiz();
  const om=openMatch(),lm=lastFinM();
  if(h==="kadro"){const cx=cupOfM(om);const d=parseYmd(om.date);
    o+=zKart(`<div class="zkk"><span class="zkk-i">${zIc("takim",26)}</span><span><b>Kadro kuruluyor</b><small>${esc(GUNLER[d.getDay()]+" "+String(om.time||"21:00").slice(0,5)+(cx?" · Kupa "+CUP_RN[cx.n.r]:""))}</small></span></div>`,"zk-kadro");
    o+=zKurKart()+zPuanSatir()+zOdaSatir(om);return o}
  if(h==="once"){const yer=zBenimYer(om);o+=zMacHero(om,zDug("Kadroları gör","viewm",` data-id="${esc(om.id)}"`,"sari")+(yer?`<span class="zd zd-saydam zd-yok">${esc(yer)}</span>`:""));o+=zPuanSatir()+zOdaSatir(om);return o}
  if(h==="gun"){const ts=matchTs(om);o+=zHero(`<div class="mcd zgs"><small>Başlamasına</small><b class="num" data-mcd="${ts}">${mcdT(ts)}</b><small>${esc(String(om.time||"21:00").slice(0,5)+(S.settings.field_name?" · "+S.settings.field_name:""))}</small></div>`,"zh-gun");
    const me=myPid();const kol=k=>`<div class="zkol zkol-${k}"><b>${esc(nmOf(om,k))}</b>${zKadroSirali(om,k).map(x=>`<span class="${x.id===me?"ben":""}"><i>${esc(shortName(nameOf(x.id)))}${x.k?" (K)":""}</i><em>${esc(x.e)}</em></span>`).join("")}</div>`;
    o+=`<section class="zkols">${kol("A")}${kol("B")}</section>`;o+=zSatir({t:"Tam kadro ve diziliş",sag:"Aç",act:"viewm",at:` data-id="${esc(om.id)}"`,cls:"zs-k"});o+=zOdaSatir(om);return o}
  if(h==="oylama"||h==="bekle"){const om=zOyM();const vs=S.vst[om.id];vsLoad(om.id);const pl=plAll(om).filter(id=>P(id)&&!P(id).guest);const n=vs&&vs.n||0;const me=myPid();const can=me&&plAll(om).includes(me);const mine=!!(vs&&vs.mine);
    if(h==="oylama"){if(can&&!mine)o+=zBlok("sari",`<div class="zoy"><span><b>Oylama açık</b><small class="num">${n} / ${pl.length}</small></span>${zDug("Oy ver","voteOpen",` data-id="${esc(om.id)}" data-v="${esc(me)}"`,"koyu")}</div>`);
      else o+=zKart(`<div class="zoy"><span class="zoy-i">${zIc("tik",24)}</span><span><b>${can?"Oyunu verdin":"Oylama sürüyor"}</b></span></div><div class="zoy-p">${zIlerleme(n,pl.length)}<b class="num">${n} / ${pl.length}</b></div>`)}
    else o+=zKart(`<div class="zoy"><span class="zoy-i">${zIc("yildiz",24)}</span><span><b>Notlar bekleniyor</b></span></div>`);
    o+=zSatir({t:"Kadrolar ve goller",sag:"Maça git",act:"viewm",at:` data-id="${esc(om.id)}"`,cls:"zs-k"})+zOdaSatir(om);return o}
  if(h==="sonra"){o+=inM(lm,()=>zSkorHero(lm)+zNotlar(lm));o+=zOdaSatir(lm);return o}
  // maçsız hafta
  o+=zBos(zIc("takvim",28),"Sıradaki maç bekleniyor");
  if(lm&&!lm.archived){const me=myPid();const sd=me&&playSide(lm,me);const sa=+lm.score_a||0,sb=+lm.score_b||0;const r=me&&S.mInfo[lm.id]&&S.mInfo[lm.id].pts[me];
    const sn=sd?(sa===sb?"berabere":(sd==="A"?sa>sb:sb>sa)?"kazandın":"kaybettin"):"";o+=zSatir({t:"Geçen maç",alt:`${sa}–${sb}${sn?" "+sn:""}${r&&isFinite(r.pts)?" · notun "+fN(r.pts):""}`,act:"viewm",at:` data-id="${esc(lm.id)}"`,cls:"zs-k"})}
  o+=zPuanSatir()+zOdaSatir(lm);return o}
function zSkorHero(m){const inf=S.mInfo[m.id]||{};const sa=+m.score_a||0,sb=+m.score_b||0;const mo=inf.motm&&P(inf.motm)?inf.motm:null;const ks=cupSonuc(m);
  const alt=[ks&&ks.t?"Kupa "+ks.rn+" · "+ks.t:"",mo?"Maçın adamı "+shortName(nameOf(mo)):""].filter(Boolean).join(" · ");
  return zHero(`<div class="zsk"><b>${esc(nmOf(m,"A"))}</b><span class="num">${sa}–${sb}</span><b>${esc(nmOf(m,"B"))}</b></div>${alt?`<small class="zsk-a">${esc(alt)}</small>`:""}`,"zh-skor",` data-act="viewm" data-id="${esc(m.id)}" role="button" tabindex="0"`)}
function zNotlar(m){const inf=S.mInfo[m.id]||{pts:{}};const me=myPid();const L=Object.entries(inf.pts||{}).filter(([id,r])=>r&&realP(id)&&isFinite(r.pts)).sort((a,b)=>b[1].pts-a[1].pts);if(!L.length)return"";
  const top=L.slice(0,4);if(me&&inf.pts[me]&&!top.some(x=>x[0]===me))top.push([me,inf.pts[me]]);
  return zKart(`<div class="zkh"><b>Maç notları${oyYok(m)?zEtiket("Oylama yapılmadı","gri"):""}</b><button class="zlnk" data-act="${m.vsum?"oySonuc":"msGo"}" data-id="${esc(m.id)}" data-v="notlar">Hepsi ›</button></div>${top.map(([id,r])=>`<div class="znot"><span>${esc(shortName(nameOf(id)))}${id===inf.motm?zEtiket("Maçın adamı","sari"):""}${id===me?zEtiket("sen","yesil"):""}</span><b class="num">${fN(r.pts)}</b></div>`).join("")}`,"zk-not")}
function zAnaTakip(){const om=openMatch();let o=zBlok("sari",`<div class="zoy"><span><b>Bu takımda oynuyor musun?</b></span>${zDug("Takıma katıl","folKatil","","ana")}</div>`);
  if(om)o+=zMacHero(om,"");const F=fin().filter(m=>+m.season===sonYr()||(!m.season&&sonYr()===1));const L=F.length?ligTable(F,false).slice(0,3):[];
  if(L.length)o+=zKart(`<div class="zkh"><b>Puan durumu</b><button class="zlnk" data-act="tab" data-tab="lig">Hepsi ›</button></div>${L.map((r,i)=>`<div class="znot"><span>${i+1} · ${esc(shortName(nameOf(r.id)))}</span><b class="num">${r.p}</b></div>`).join("")}`,"zk-not");
  return o+pushAsk()}
function zAnaKartsiz(){const L=S.players.filter(p=>!p.guest&&!p.archived&&!p.yedek).slice().sort((a,b)=>a.name.localeCompare(b.name,"tr")).slice(0,8);const om=openMatch();
  let o=zKart(`<h3 class="zk-b">Kim olduğunu seç</h3><div class="zcip">${L.map(p=>`<button class="zcp" data-act="pickMe" data-id="${esc(p.id)}">${zAv(p,28)}<span>${esc(shortName(p.name))}</span></button>`).join("")}</div>${zDug("Listede yokum · kart iste","meSheet",' data-zben="1"',"ana")}`,"zk-kim");
  if(om)o+=zHero(`<small class="zh-ust">${esc([cupOfM(om)?"Kupa "+CUP_RN[cupOfM(om).n.r]:"",hkWhen(om)].filter(Boolean).join(" · "))}</small><h2 class="zh-vs zh-tek">${esc(nmOf(om,"A"))} – ${esc(nmOf(om,"B"))}</h2>`,"zh-kucuk");
  const lm=lastFinM();if(lm&&!lm.archived)o+=zSatir({t:"Maç notları",sag:"Aç",act:"viewm",at:` data-id="${esc(lm.id)}"`,cls:"zs-k"});return o}
// "Uygulama gibi kullan": pencere yerine Ana'da tek kart (haftada en çok bir, toplam üç kez; görünen gün boyunca kalır)
function zKurKart(){if(!(S.f.kurZorla||(!isStandalone()&&kurMobil())))return"";const a=(LS.get("y_kur")||"0|0").split("|");let n=+a[0]||0,ts=+a[1]||0;
  if(!S.f.kurZorla){if(Date.now()-ts>=7*864e5){if(n>=3)return"";n++;ts=Date.now();LS.set("y_kur",n+"|"+ts)}else if(Date.now()-ts>864e5)return""}
  return zBlok("acik",`<div class="zoy"><span><b>Uygulama gibi kullan</b><small>Ana ekrana ekle, tek dokunuşla aç</small></span>${zDug("Ekle","kurOpen","","koyu")}</div>`,"zk-kur")}

/* ---- Oyna: Tahmin ve Düello girişleri (içerik Tahmin ve Düello sohbetlerinden) ---- */
function viewOyna(){const me=myPid();let o="";
  const st=L=>`<div class="zoy-s">${L.filter(Boolean).map(([k,v])=>`<span><small>${k}</small><b class="num">${v}</b></span>`).join("")}</div>`;
  if(isMember()&&!tahminYok()){betLoad("tbl");const T=BET.tbl;const row=T&&me?(T.wrows||[]).find(r=>r.p===me):null;const R=T?betRankW(T):[];const ri=me?R.findIndex(r=>r.p===me):-1;
    o+=zBlok("mavi",`<div class="zoy-u"><h2 class="zbb-t">Tahmin</h2>${ri>=0?`<button class="zoy-l" data-act="bjGit" data-v="sira">${ri+1}. sıradasın ›</button>`:""}</div>
      ${st([["Sikken",row?fJ(row.bal):"–"],row&&row.open>0?["Açıkta",fJ(row.open)]:null,row&&row.n?["Tuttu",row.won+"/"+row.n]:null])}
      <div class="zoy-a">${zDug("Tahmin yap","bjGit",' data-v="oyna"',"mavi")}${zDug("Kuponlarım","bjGit",' data-v="kupon"',"saydam")}</div>
      <p class="zoy-n">Para yok, bahis değil · sikke temsili</p>`,"zoy")}
  if(me){duLoad();const m=openMatch();const inR=m&&!isExt(m)&&plAll(m).includes(me);const D=inR?duMine(m,me).filter(d=>d.s!=="red"&&d.s!=="iptal"):[];
    const gel=D.filter(d=>d.s==="bekliyor"&&d.b===me).length;const hak=inR&&duOpen(m)?Math.max(0,DU_MAX-D.filter(d=>d.a===me).length):null;const rc=duRec(me);
    const L=fin().filter(x=>inYr(x)&&!isExt(x));if(m&&!L.includes(m))L.push(m);const DR=DU.rows?duTally(L.flatMap(duOf)):[];const di=DR.findIndex(r=>r.p===me);
    o+=zBlok("turuncu",`<div class="zoy-u"><h2 class="zbb-t">Düello</h2>${di>=0?`<button class="zoy-l" data-act="zDuello" data-v="sira">${di+1}. sıradasın ›</button>`:""}</div>
      ${st([hak!=null?["Teklif",hak]:null,gel?["Bekleyen",gel]:null,["Galibiyet",rc.w],["Yenilgi",rc.l]])}
      <div class="zoy-a">${zDug(gel?"Cevapla":"Düelloya gir","zDuello","","koyu")}</div>`,"zoy")}
  return o}

/* ---- Ben (sağ üstteki avatardan) ---- */
function zBen(){const p=P(S.me);
  if(!p)return zBos(zIc("takim",28),"Kim olduğunu seç",zDug("Kimsin?","meSheet",' data-zben="1"',"ana"))+zBenListe(null);
  const s=S.stats[p.id]||{};const e=eposOf(p);const tn=(S.settings&&S.settings.group_name)||"";const o=Math.floor(+ovrOf(p.id)||0);
  let h=`<section class="zbenh">${zAv(p,72)}<span><b>${esc(p.name)}</b><small>${esc([EPOS[e]?EPOS[e][1]:e,o,tn].filter(x=>x!==""&&x!=null).join(" · "))}</small></span></section>`;
  const of=s.games?ovrOf(p.id):null;const ds=s.games?s.lastD:null;const rz=(s.badges||[]).filter(b=>!b.shame).length;
  const alt=[of!=null?fN(of):"",ds!=null&&ds!==0?"son maç "+(ds>0?"▲":"▼")+fA(ds):"",rz?rz+" rozet":""].filter(Boolean).join(" · ");
  h+=zBlok("yesil",`<button class="zkartim" data-act="open" data-id="${esc(p.id)}">${fcKartP(p.id,"k")}<span><b>Kartım</b>${alt?`<small>${esc(alt)}</small>`:""}</span><span class="zd zd-sari">Aç</span></button>`,"zk-kartim");
  if(!s.games)h+=`<p class="zipucu">İlk maçına çık, kartın uyanır.</p>`;
  return h+zBenListe(p)}
function zBenListe(p){const R=[];const ic=(k,c)=>`<span class="zs-ic zs-ic-${c}">${zIc(k,20)}</span>`;
  if(p&&S.session&&isMember()){const sl=(STATUS[stOf(p)]||{}).label||"Hazır";R.push(zSatir({ic:ic("tik","yesil"),t:"Bu hafta durumum",alt:esc(sl),act:"tab",at:' data-tab="bdurum"'}))
    const om=openMatch()||lastFinM();if(om&&ODA.d[om.id]&&(ODA.d[om.id].open||ODA.d[om.id].after))R.push(zSatir({ic:ic("sohbet","mavi"),t:"Soyunma odası",act:"odaOpen",at:` data-id="${esc(om.id)}"`}));
    const yn=zYeniBildirim();R.push(zSatir({ic:ic("zil","turuncu"),t:"Bildirimler",sag:yn?`<em class="zrozet num">${yn}</em>`:null,act:"tab",at:' data-tab="bildirim"'}))}
  if(S.admin){const pend=(S.memList||[]).filter(m=>m.status==="bekliyor").length;if(!S.memList&&S.mem?.role==="yonetici")memLoad();R.push(zSatir({ic:ic("takim","sari"),t:"Takım",alt:pend?pend+" katılma isteği":"",act:"setp",at:' data-v="takimy"'}))}
  R.push(zSatir({ic:ic("kural","gri"),t:"Kurallar",act:"tab",at:' data-tab="kurallar"'}));
  R.push(zSatir({ic:ic("ayar","gri"),t:"Ayarlar",act:"setp",at:' data-v="ayar"'}));
  if(!isMember()||S.admin)R.push(zSatir({ic:ic("takim","gri"),t:"Oyuncuyu değiştir",act:"meSheet",at:' data-zben="1"'}));
  return `<section class="zliste">${R.join("")}</section>`+(S.session?"":memCard())+verTxt()}
/* ---- Bu hafta durumum ---- */
function zBDurum(){const p=P(S.me);if(!p){S.tab="ben";return zBen()}const om=openMatch();const stK=stOf(p);let h="";
  if(om){const sd=sideOf(om,p.id);const kad=om.state==="kayit"?(om.rsvp||{})[p.id]==="g":plAll(om).includes(p.id);const e=sd?(epIn(om,p.id)||eposOf(p)):eposOf(p);
    const cap=sd?(sd==="A"?om.cap_a:om.cap_b):null;const ust=om.state==="kayit"?(kad?"GELİYORSUN":"BELLİ DEĞİL"):kad?"KADRODASIN":"KADRODA YOKSUN";
    h+=zBlok("yesil",`<div class="zbd">${fcKartP(p.id,"k")}<span><small>${ust}</small><b>${sd?esc(nmOf(om,sd)):"Kadro kuruluyor"}</b>${sd?`<small>${esc((EPOS[e]?EPOS[e][1]:e)+(cap&&P(cap)?" · kaptan "+firstName(nameOf(cap)):""))}</small>`:""}</span></div>`);
    const R=[zSatir({t:"Durumu",sag:esc((STATUS[stK]||{}).label||"Hazır")})];if(sd)R.push(zSatir({t:"Rakibin",sag:esc(nmOf(om,sd==="A"?"B":"A"))}));if(S.settings.field_name)R.push(zSatir({t:"Saha",sag:esc(S.settings.field_name)}));
    h+=`<section class="zliste">${R.join("")}</section>`}
  else h+=zBos(zIc("takvim",28),"Sıradaki maç bekleniyor");
  if(S.session&&isMember()){const bs=S.f.bst&&S.f.bst.type?S.f.bst:(S.f.bst={type:stK,until:(p.status&&p.status.until)||"",note:(p.status&&p.status.note)||""});const pk=bs.type;
    h+=zKart(`<b class="zk-b">Durumun</b><div class="zhap zhap-sar" role="group">${[["hazir","Hazır"],["sakat","Sakat"],["hasta","Hasta"],["izinli","İzinde"]].map(([k,l])=>`<button class="${pk===k?"on":""}" data-act="myStatus" data-v="${k}" aria-pressed="${pk===k}">${l}</button>`).join("")}</div>
      ${pk!=="hazir"?`<div class="grid2"><label class="f" for="bstU">Tahmini dönüş<input id="bstU" type="date" data-bind="bst.until" value="${esc(bs.until||"")}"></label><label class="f" for="bstN">Not<input id="bstN" type="text" maxlength="60" data-bind="bst.note" value="${esc(bs.note||"")}" placeholder="Örn. ayak bileği"></label></div>${zDug("Kaydet","myStatusSave","","ana")}`:""}`,"zk-dur")}
  return h}
/* ---- Bildirimler (3B · İletişim): düello ve tahmin bildirimlerine ek olarak uygulamadaki verilerden türeyen satırlar:
   kadrolar açıklandı, notun ve kart değişimi, kupa kurası, soyunma odasında yeni mesaj. Okunmamışta turuncu nokta. ---- */
const zBnSeen=()=>{try{return JSON.parse(LS.get("y_bnk_"+TID)||"[]")}catch(_){return[]}};
function zBnVeri(){const me=myPid();const O=[];if(!me||S.fol)return O;const sn=zBnSeen();const ic=(k,c)=>`<span class="zs-ic zs-ic-${c}">${zIc(k,20)}</span>`;
  const om=openMatch();
  if(om&&om.state==="takim"){const sd=sideOf(om,me);O.push({key:"k:"+om.id,ic:ic("takim","mavi"),t:"Kadrolar açıklandı",alt:sd?"Takımın "+esc(nmOf(om,sd))+" · "+esc(hkWhen(om)):"Bu hafta kadroda değilsin · "+esc(hkWhen(om)),act:"tab",at:' data-tab="mac"'})}
  const lm=lastFinM();if(lm&&!lm.archived&&mDone(lm)&&matchTs(lm)>Date.now()-7*864e5){const r=(S.mInfo[lm.id]||{pts:{}}).pts[me];if(r&&isFinite(r.pts)){const st=S.stats[me]||{};const ds=st.lastD;
    O.push({key:"n:"+lm.id,ic:ic("yildiz","acik"),t:"Notun "+fN(r.pts)+" · kartın "+fN(ovrOf(me))+(ds?" ("+(ds>0?"▲":"▼")+fA(ds)+")":""),alt:esc(fmtShort(lm.date))+" · "+esc(nmOf(lm,"A"))+" "+(+lm.score_a||0)+"–"+(+lm.score_b||0)+" "+esc(nmOf(lm,"B")),act:"open",at:` data-id="${esc(me)}"`})}}
  const c=CUP();if(c&&c.at){const n=(c.nodes||[]).find(x=>+x.r===1&&((x.a&&x.a.p===me)||(x.b&&x.b.p===me)));const rk=n&&(n.a.p===me?n.b&&n.b.p:n.a&&n.a.p);
    O.push({key:"c:"+c.at,ic:ic("kupa","sari"),t:rk?"Kura çekildi: "+esc(cupTakim(rk))+" ile eşleştin":"Yelek Kupası kurası çekildi",alt:esc(fmtShort(String(c.at).slice(0,10))),act:"tab",at:' data-tab="kupa"'})}
  const mm=om||lm;const d=mm&&ODA.d[mm.id];if(mm&&d&&(d.open||d.after)){const un=odaUnread(mm.id);if(un)O.push({key:"",nw:true,ic:ic("sohbet","gri"),t:"Soyunma odasında "+un+" yeni mesaj",alt:esc(nmOf(mm,sideOf(mm,me)||"A")),act:"odaOpen",at:` data-id="${esc(mm.id)}"`})}
  O.forEach(x=>{if(x.key)x.nw=!sn.includes(x.key)});return O}
function zBnYeni(){try{return zBnVeri().filter(x=>x.nw&&x.key).length}catch(_){return 0}}
function zBildirim(){const N=gmNotes("du");const T=betUnread();const V=zBnVeri();let h="";
  if(zYeniBildirim())h+=`<div class="zkh zkh-ust"><span></span><button class="zlnk" data-act="zOkundu">Hepsini okundu yap</button></div>`;
  const R=[];
  N.filter(n=>n.nw).forEach(n=>R.push(zSatir({ic:n.p?zAv(n.p,40):`<span class="zs-ic zs-ic-turuncu">${zIc("kilic",20)}</span>`,t:`<span>${n.t}</span>`,act:"zDuello",cls:"zs-yeni"})));
  if(T)R.push(zSatir({ic:`<span class="zs-ic zs-ic-mavi">${zIc("hedef",20)}</span>`,t:"Tahmin",alt:T+" yeni bildirim",act:"tab",at:' data-tab="iddia"',cls:"zs-yeni"}));
  V.forEach(x=>R.push(zSatir({ic:x.ic,t:x.t,alt:x.alt,act:x.act,at:x.at,cls:x.nw?"zs-yeni":""})));
  N.filter(n=>!n.nw).forEach(n=>R.push(zSatir({ic:n.p?zAv(n.p,40):`<span class="zs-ic zs-ic-turuncu">${zIc(n.ic==="kupa"?"kupa":"kilic",20)}</span>`,t:`<span>${n.t}</span>`,act:"zDuello"})));
  if(R.length)h+=`<section class="zliste zbn">${R.join("")}</section>`;else h+=zBos(zIc("zil",28),"Henüz bildirim yok");
  return h}


const sv=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON_GRID='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',ICON_LIST='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg>',ICON_DOTS='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',ICON_SRCH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',ICON={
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
// açılış: uygulama arka plandan dönerse (ya da güncelleme için yenilenirse) kaldığı yerden; kapatılıp açılırsa "Bu hafta" ekranından başlar.
// "oturum" bilgisi sessionStorage'da: telefon uygulamayı kapatınca kendiliğinden silinir.
{const old={hafta:"mac",oyuncular:"kartlar",kurallar:"ayarlar"};const ses=sesGet();S._ses=ses;
 if(ses){const t=old[ses.tab]||ses.tab;if(t==="oyun")S.tab="mac";else if(TABS.some(x=>x[0]===t)||t==="ben")S.tab=t;if(ses.bht)S.f.bht=ses.bht}else{S.tab="mac";S.f.bht="mac";LS.del("y_pg")}
 S._route=location.hash.slice(1);let bd=false;try{const u=new URL(location.href);bd=u.searchParams.get("bd")==="1";if(bd){u.searchParams.delete("bd");history.replaceState(null,"",u.pathname+u.search+u.hash)}}catch(_){}
 if(!bd&&!S._route.includes("/"))S._route="";// bildirimden ya da derin bağlantıdan gelmediyse adresteki eski sekme dikkate alınmaz// soğuk açılışta yalnızca derin bağlantı (bildirim vb.) yönlendirir
 S._r0=S._route;S._r0t=Date.now();routeTab(S._route,old);if(!ses&&!S._route){try{history.replaceState(null,"","#mac")}catch(_){}}sesSave()}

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
const nameOf=id=>P(id)?.name||"Eski oyuncu";
const eposOf=p=>EPOS[p?.epos]?p.epos:(DEF_EPOS[p?.pos]||"MO");
// reyting mevkisi (15 Aralık): reyting bu mevkinin ağırlıklarıyla hesaplanır; kart mevkisi (epos) değişse de reyting değişmez
const rateEp=p=>{const r=EPOS[p?.rate_epos]?p.rate_epos:eposOf(p);return (r==="KL")!==(p?.pos==="Kaleci")?(DEF_EPOS[p?.pos]||"MO"):r};
const altOf=p=>EPOS[p?.alt_pos]&&p.alt_pos!==eposOf(p)?p.alt_pos:"";
/* A5: ekranda mevki dört grupla yazılır (KL · DF · OS · FV); ikinci mevki ancak başka gruptaysa */
const altGrp=p=>{const a=altOf(p);return a&&EPOS[a][0]!==posOf(p)?EPOS[a][0]:""};
const posOf=p=>p&&EPOS[p.epos]?EPOS[p.epos][0]:(POS[p?.pos]||"OS");
const posLabel=p=>eposOf(p)+(altOf(p)?" / "+altOf(p):"");
const stOf=p=>(p&&p.status&&STATUS[p.status.type])?p.status.type:"hazir";
const initials=n=>String(n||"?").trim().split(/\s+/).map(x=>x[0]||"").join("").slice(0,2).toLocaleUpperCase("tr-TR");
const shortName=n=>{const a=String(n||"").trim().split(/\s+/);return a.length>1?a[0]+" "+a[a.length-1][0]+".":a[0]};
const firstName=n=>String(n||"").trim().split(/\s+/)[0];
// maç oynarken sonucu ele veren bildirimler (görev, ödül) maç bitene kadar bekler
function toast(msg,ms){const t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,ms||2800)}
const isExt=m=>m.kind==="dis";
// oyuncu oylaması: yönetici skoru girince oylama açılır; yönetici kapatınca notlar kesinleşir
const vOn=m=>!!m&&!!m.vote_on&&!isExt(m);
const vPend=m=>vOn(m)&&!m.vote_closed_at;
const mEnded=m=>!!m&&m.state!=="kayit"&&Date.now()>=matchTs(m)+36e5;
const mDone=m=>m.state==="bitti"&&!vPend(m)&&!trkWait(m);
// oylama, yönetici skoru girip maçı bitirince açılır (maç saatine göre değil)
const vOpen=m=>!!m&&vPend(m)&&m.state==="bitti"&&m.score_a!=null&&m.score_b!=null;
// oylama 6 kişiden az oyla kapandıysa oylama sayılmaz (Maçın Adamı, Fiyasko ve değerlendirme oylamadan çıkmaz)
const oyYok=m=>!!m&&vOn(m)&&!!m.vote_closed_at&&!!m.vsum&&(+m.vsum._n||0)<6;
const VL=["Çok iyi","İyi","Orta","Kötü"];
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
function cdText(ts){const ms=ts-Date.now();if(ms<=-2*36e5)return null;if(ms<=0)return{live:1,t:"Maç oynanıyor"};if(ms>864e5){const a=new Date(ts);a.setHours(0,0,0,0);const n=new Date();n.setHours(0,0,0,0);return{day:1,t:Math.max(1,Math.round((a-n)/864e5))+" gün"}}
  const sec=Math.floor(ms/1e3);return{t:pad(Math.floor(sec/3600))+":"+pad(Math.floor(sec%3600/60))+":"+pad(sec%60)}}
function cdClock(m){const ts=matchTs(m),i=cdText(ts);
  return `<div class="clk" id="cdClk" data-ts="${ts}"${i?"":" hidden"} role="timer" aria-label="Maça kalan süre"><span class="eyebrow">${i&&i.live?"Canlı":"Maça kalan süre"}</span><b class="num${i&&i.day?" day":""}">${i?i.t:""}</b></div>`}
function tickCd(){const el=document.getElementById("cdClk");if(!el)return;const i=cdText(+el.dataset.ts);el.hidden=!i;if(!i)return;
  const b=el.querySelector("b");if(b.textContent!==i.t)b.textContent=i.t;el.classList.toggle("live",!!i.live);b.classList.toggle("day",!!i.day);el.querySelector(".eyebrow").textContent=i.live?"Canlı":"Maça kalan süre"}
/* afiş etiketi: 24 saatten uzaksa gün, son 24 saatte canlı geri sayım, başlayınca CANLI */
function tkCd(ts,dayTxt){const ms=ts-Date.now();if(ms<=0&&ms>-2*36e5)return `<em class="tkcd live" data-cd="${ts}">CANLI</em>`;
  if(ms>0&&ms<=864e5)return `<em class="tkcd num" data-cd="${ts}" role="timer" aria-label="Maça kalan süre">${cdText(ts).t}</em>`;return `<em>${dayTxt}</em>`}
function cdLabel(ts,dayTxt){const ms=ts-Date.now();if(ms<=0&&ms>-2*36e5)return `<span class="mafcd live" data-cd="${ts}">CANLI</span>`;
  if(ms>0&&ms<=864e5)return `<span class="mafcd num" data-cd="${ts}" role="timer" aria-label="Maça kalan süre">${cdText(ts).t}</span>`;return dayTxt?`<span>${dayTxt}</span>`:""}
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
const rGrp=r=>r&&(r.grp||r.role);const GRP_MAC={KL:"Kaleci",DF:"Savunma",OS:"Oyun kurucu",FV:"Hücum"};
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
  if(cl)add(cl>1?cl+" kez çizgiden çıkardı":"Çizgiden çıkardı",cl*fvG*NOTE.cizgi,1);
  const pm=+st.pm||0,ps=+st.ps||0;
  if(pm)add(pm>1?pm+" penaltı kaçırdı":"Penaltı kaçırdı",-pm*NOTE.gol[nr]*NOTE.penGol*gaF*gf*tf*gk);
  if(ps)add(ps>1?ps+" penaltı kurtardı":"Penaltı kurtardı",ps*fvG*NOTE.penKurtar,1);
  if(pen)add(pen>1?pen+" penaltı yaptırdı":"Penaltı yaptırdı",pen*fvG*NOTE.penalti);
  if(NOTE.perf[pk]){const s2=s2On(m);add(NOTE.perf[pk][1]+" oynadı",nr==="KL"?(s2?NOTE.perfKL2:NOTE.perfKL)[pk]:s2?NOTE.perf2[pk]:NOTE.perf[pk][0])}
  // kalecide rakibin penaltı golleri yarım gol sayılır
  const opPen=nr==="KL"?plOf(m,side==="A"?"B":"A").reduce((q,id)=>{const o=(m.stats||{})[id]||{};return q+Math.min(+o.pg||0,+o.g||0)},0):0;const opE=op-opPen*(1-NOTE.penKL);
  const gyO=gyOrt(),opR=opE-gyO;if(NOTE.savunma[0][1][nr]!=null)for(const[lim,v]of NOTE.savunma){if(opR<=lim){add((op===0?"Gol yemedi":op+" gol yediler"+(opPen?` (${opPen} penaltı)`:""))+` · ort. ${fN(gyO)}`,v[nr],1);break}}
  add("Kendi kalesine",og*NOTE.kk);add("Maçın Adamı",motmId===pid?NOTE.motm:0,1);add("Fiyasko",fiyId&&fiyId===pid?NOTE.fiy*(pk===4?NOTE.fiyKotu:1):0);
  const raw=NOTE.base+sum;const pts=clamp(Math.round((raw>NOTE.tavan?NOTE.tavan+(raw-NOTE.tavan)*NOTE.tavanK:raw)*10)/10,NOTE.min,NOTE.max);
  return{pts,raw,parts,lv,mul,gf:Math.round(gf*tf*100)/100,mt:fk[5],pk,role,nr,g,a,res:my>op?"G":my<op?"M":"B",side,op,grp:+m.season>=2?(grpIn(m,pid)||role):undefined};
}
// maçın gol ortalaması (takım başına): tüm bitmiş maçlardan, az maçta 7'ye yaslanır
function gyOrt(){const F=S.matches.filter(m=>mDone(m)&&!isExt(m));let t=0;for(const m of F)t+=(+m.score_a||0)+(+m.score_b||0);
  return Math.round((t+NOTE.gyOrt*NOTE.gyOnc)/(F.length*2+NOTE.gyOnc)*10)/10}
// maç içi denge: maçın not ortalaması 7'ye oturur, değerlendirme notun aralığını belirler, eşik maçın ortalama kart seviyesine göre
/* ===== Akıllı Saha verileri (isteğe bağlı, yönetici girer) =====
   Değerlendirme aynı maçta verisi girilen oyuncuların birbirine göre durumudur; en az 4 oyuncu gerekir. */
const TRK=[["rt","Reyting","",1],["km","Koşu mesafesi","km",1],["pas","Toplam pas","",0],["hiz","Maks hız","km/s",1],["spr","Sprint","",0],["isa","Pas isabeti","%",0],["tk","Top kapma","",0],["pa","Pas arası","",0],["dri","Dripling","",0],["pp","Progresif pas","",0],["pt","Progresif taşıma","",0]];
const TRKN=Object.fromEntries(TRK.map(([k,l,u])=>[k,{l,u}]));
const TRK_W={FV:{pt:.3,dri:.3,spr:.2,hiz:.2},OS:{pas:.2,isa:.2,pp:.25,km:.2,pa:.15},DF:{tk:.35,pa:.3,isa:.2,hiz:.15},KL:{isa:1}};
const TRK_MIN=4,TRK_CAP=1,TRK_K=.6;
/* 2. Sezon not dengesi (kullanıcı kararı, 16 Aralık): not farkında hedef pay ≈ oylama %30, gol-asist %30, sonuç %20, Akıllı Saha %15 (kaleci hariç), kalanı yenilen gol ve olaylar.
   Akıllı Saha oyuncuyu maçtaki kendi grubuyla kıyaslar (grupta en az 3 veri varsa); kalecide yalnız pas sayısı ve isabeti, yarım etki. Oylama aralığının dışına taşanın yarısı sayılır. */
let S2P={res:1.5,trkK:1.08,trkCap:1.45,klK:.5,bantK:.5};// 1. Sezon verisiyle ölçüldü (sahacılar): gol-asist %30, oylama %29, sonuç %19, Akıllı Saha %15, yenilen gol %10, olaylar %8
const s2On=m=>!!m&&(m.season==null||+m.season>=2);
const TRK_W2={FV:{pt:.3,dri:.3,spr:.2,hiz:.2},OS:{pas:.2,isa:.2,pp:.25,km:.2,pa:.15},DF:{tk:.35,pa:.3,isa:.2,hiz:.15},KL:{isa:.6,pas:.4}};
const trkOf=(m,id)=>{const t=m&&m.track&&m.track[id];return t&&typeof t==="object"&&Object.keys(t).length?t:null};
const trkHas=m=>!!(m&&m.track&&Object.keys(m.track).some(k=>k!=="_yok"));
const trkYok=m=>!!(m&&m.track&&m.track._yok);
const TRK_YOK_RPC=true;// sunucu: admin_track_skip
/* 2. Sezondan notlar ve kartlar Akıllı Saha verisi girilince açıklanır (kullanıcı kararı, 16 Aralık): veri girilmeden açıklanıp sonra değişmesin.
   Yönetici "bu maç veri yok" derse bekleme kalkar. 1. Sezon ve hesabı dondurulmuş maçlar etkilenmez. */
const trkWait=m=>!!m&&m.state==="bitti"&&!isExt(m)&&(m.season==null||+m.season>=2)&&!m.calc&&!trkHas(m)&&!trkYok(m);
function trkCtx(m,roleOf){if(!trkHas(m))return null;const pl=plAll(m).filter(id=>trkOf(m,id));if(pl.length<TRK_MIN)return null;const st={};
  for(const[k]of TRK){const v=pl.filter(id=>{const t=trkOf(m,id);return t[k]!=null&&isFinite(t[k])&&(k!=="isa"||(t.pas??10)>=5)}).map(id=>+trkOf(m,id)[k]);
    if(v.length<TRK_MIN)continue;const mean=v.reduce((a,b)=>a+b,0)/v.length;const sd=Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length);st[k]={mean,sd:Math.max(sd,mean*.08,.5)}}
  // 2. Sezon: grup içi kıyas (o maç aynı yerdeki oyuncularla), grupta en az 3 veri varsa
  const sr={};if(roleOf&&s2On(m)){const by={};for(const id of pl){const r=roleOf(id);if(r)(by[r]=by[r]||[]).push(id)}
    for(const[r,L]of Object.entries(by)){sr[r]={};for(const[k]of TRK){const v=L.filter(id=>{const t=trkOf(m,id);return t[k]!=null&&isFinite(t[k])&&(k!=="isa"||(t.pas??10)>=5)}).map(id=>+trkOf(m,id)[k]);
      if(v.length<(r==="KL"?2:3))continue;const mean=v.reduce((a,b)=>a+b,0)/v.length;const sd=Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length);sr[r][k]={mean,sd:Math.max(sd,mean*.08,.5)}}}}// kaleci yalnız öbür kaleciyle kıyaslanır
  return{ids:pl,st,sr}}
// maç ortalamasına göre sapma (−2…+2)
function trkDev(m,id,ctx,role){const t=trkOf(m,id);if(!t||!ctx)return null;const d={};for(const[k]of TRK){const s=(role&&ctx.sr&&ctx.sr[role]&&ctx.sr[role][k])||(role==="KL"&&ctx.sr?null:ctx.st[k]);if(!s||t[k]==null)continue;if(k==="isa"&&(t.pas??10)<5)continue;d[k]=clamp((+t[k]-s.mean)/s.sd,-2,2)}return Object.keys(d).length?d:null}
function trkBonus(role,dev,s2){const w=(s2?TRK_W2:TRK_W)[role]||TRK_W.OS;let s=0,tw=0;for(const[k,x]of Object.entries(w))if(dev[k]!=null){s+=x*dev[k];tw+=x}if(!tw)return 0;const K=s2?S2P.trkK*(role==="KL"?S2P.klK:1):TRK_K,C=s2?S2P.trkCap*(role==="KL"?S2P.klK:1):TRK_CAP;return Math.round(clamp(s/tw*K,-C,C)*100)/100}
function matchNotes(m,motm,gol,fiy,lvF){const pl=plAll(m);const R={};for(const id of pl){const r=matchPoints(m,id,motm,gol,fiy,lvF?lvF(id):undefined);if(r)R[id]=r}
  const ids=Object.keys(R);if(!ids.length)return R;
  {const s2=s2On(m);const tc=trkCtx(m,s2?(id=>R[id]&&R[id].role):null);if(tc)for(const id of ids){const dv=trkDev(m,id,tc,s2?R[id].role:null);if(!dv)continue;R[id].trk=dv;const b=trkBonus(R[id].role,dv,s2);if(b){R[id].raw+=b;R[id].tb=b;R[id].parts.push(["Saha performansı",b])}}}
  const tf=(x,id)=>{let v=x>NOTE.tavan?NOTE.tavan+(x-NOTE.tavan)*NOTE.tavanK:x;const[lo,hi]=NOTE.bant[R[id].pk]||NOTE.bant[0];{const bk=s2On(m)?S2P.bantK:NOTE.bantK;v=v>hi?hi+(v-hi)*bk:v<lo?lo-(lo-v)*bk:v}return clamp(v,NOTE.min,NOTE.max)};
  // ortadaki oyuncu 7 alır (birkaç golcünün çok yüksek notu herkesi aşağı çekmesin)
  const med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2};
  let sh=0;for(let i=0;i<6;i++){const md=med(ids.map(id=>tf(R[id].raw+sh,id)));sh+=NOTE.orta-md;if(Math.abs(NOTE.orta-md)<.005)break}
  // reyting: maçın not ortalamasına ve ortalama kart seviyesine göre; maçtaki toplam değişim sıfıra yakın
  const lvA=ids.reduce((q,id)=>q+R[id].lv,0)/ids.length;const fin1=id=>Math.round(tf(R[id].raw+sh,id)*10)/10;const mA=ids.reduce((q,id)=>q+fin1(id),0)/ids.length;
  for(const id of ids){const r=R[id];r.pts=fin1(id);r.sh=Math.round(sh*100)/100;r.esik=Math.round((mA+(r.lv-lvA)*NOTE.esikAdim)*1000)/1000;
    const b=clamp(r.raw+sh>NOTE.tavan?NOTE.tavan+(r.raw+sh-NOTE.tavan)*NOTE.tavanK:r.raw+sh,NOTE.min,NOTE.max);if(Math.abs(b-r.pts)>.05)r.parts.push([(r.pts<b?"Tavan":"Taban")+": "+(NOTE.perf[r.pk]?NOTE.perf[r.pk][1]:"Orta"),Math.round((r.pts-b)*100)/100]);
    if(Math.abs(r.sh)>=.05)r.parts.push(["Maç dengesi",r.sh])}
  // yöneticinin elle verdiği not hesaplananın yerine geçer
  {const EL=m.notes||{};for(const id of ids){const e=EL[id]&&EL[id].el;if(e==null||e===""||!isFinite(+e))continue;const r=R[id];const v=Math.round(clamp(+e,NOTE.min,NOTE.max)*10)/10;
    r.auto=r.pts;r.el=v;if(Math.abs(v-r.pts)>=.05)r.parts.push(["Yönetici notu",Math.round((v-r.pts)*100)/100]);r.pts=v}}
  return R}
const fD=d=>{const v=Math.round(d*10)/10;return (v>0?"+":"")+String(v).replace(".",",")};
const fA=d=>String(Math.round(Math.abs(d)*10)/10).replace(".",",");
function baseOf(p){const set=attrSet(p.pos);const a=p.attrs||{};let ep=rateEp(p);const w=W[ep];
  let s=0,t=0;for(const[k]of set){const x=w[k]??0;s+=x*mainX(a,k,p.pos);t+=x}return flo(t?s/t:set.reduce((q,[k])=>q+mainX(a,k,p.pos),0)/set.length)}

/* ===== Özellik motoru: maçta yapılan iş alt özellikleri değiştirir, GEN özelliklerden hesaplanır ===== */
const ENG={step:2,cap:8,decay:.05,maxGen:.3,motmGen:.5,ev:.35,evShare:.5,roleW:.5,maxStep:2,evMin:.1};
const SUBN={hiz_acc:"Hızlanma",hiz_spr:"Sprint hızı",hiz_cab:"Çabukluk",sut_bit:"Bitiricilik",sut_guc:"Şut gücü",sut_poz:"Pozisyon alma",pas_kis:"Kısa pas",pas_uzn:"Uzun pas",pas_viz:"Vizyon",
  dri_kon:"Top kontrolü",dri_sur:"Top sürme",dri_cev:"Çeviklik",def_kes:"Top kesme",def_bil:"Savunma bilinci",def_mud:"Ayakta müdahale",fiz_day:"Dayanıklılık",fiz_guc:"Güç",fiz_agr:"Agresiflik",
  dal_uza:"Uzanma",dal_kos:"Köşe kurtarışı",ref_ref:"Refleks",ref_yak:"Yakın mesafe",ell_tut:"Top tutma",ell_bas:"Elle oyun başlatma",ayk_pas:"Ayakla pas",ayk_deg:"Uzun degaj",poz_yer:"Yer tutma",poz_bir:"Bire birde çıkış"};
const subKeys=pos=>attrSet(pos).flatMap(([k,,,subs])=>subs.map(([sk])=>k+"_"+sk));
const MENTAL={FV:"sut_poz",OS:"pas_viz",DF:"def_bil",KL:"poz_yer"};
// kaleci ve defans için halı saha baremleri (takımın yediği gol)
const CONC=[[3,"iyi+"],[6,"iyi"],[9,"orta"],[12,"kötü"],[999,"kötü+"]];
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
    if(role==="KL")T(d.isa,"ayk_pas","pas isabeti",["isa"]);
    else{T(d.km,"fiz_day","koşu mesafesi",["km"]);T(d.hiz,"hiz_spr","maks hız",["hiz"]);T(d.spr,"hiz_acc","sprint",["spr"]);
      const pk=d.pas!=null&&d.isa!=null?(d.pas+d.isa)/2:(d.pas??d.isa);T(pk,"pas_kis","pas",["pas","isa"]);
      T(d.pp,"pas_viz","progresif pas",["pp"]);T(d.pt,"dri_sur","progresif taşıma",["pt"]);T(d.dri,"dri_cev","dripling",["dri"]);T(d.tk,"def_mud","top kapma",["tk"]);T(d.pa,"def_kes","pas arası",["pa"])}}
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
const vsOf=(a,b)=>{const o=(S.vs||{})[pairKey(a,b)]||{n:0,d:0,w:{}};return{n:o.n,d:o.d,a:o.w[a]||0,b:o.w[b]||0}};
const stkIcon=s=>s&&s.streak?`<span class="stk ${s.streak.hot?"hot":"cold"}" title="${esc(s.streak.t)}" aria-label="${esc(s.streak.t)}">${s.streak.hot?"🔥":"❄️"}</span>`:"";
// kart rengi takım içi sıraya göre: en iyi %25 altın (t1), sonraki %25 turuncu (t5), sonraki %25 pembe (t2), son %25 mor (t3) (reytingler birbirine yakın); ekranda görünen tam sayıya bakılır, eşit görünen kartlar aynı renkte olur
let TQ=null;function tierCuts(){if(TQ&&TQ.s===S.stats&&TQ.n===S.players.length)return TQ.c;const v=S.players.filter(p=>!p.guest&&!p.archived).map(p=>Math.floor(+ovrOf(p.id)||0)).sort((a,b)=>b-a);const n=v.length;
  const c=n<4?[80,75,70]:[v[Math.ceil(n/4)-1],v[Math.ceil(n/2)-1],v[Math.ceil(3*n/4)-1]];TQ={s:S.stats,n:S.players.length,c};return c}
// 3B (17 Aralık): seviye sınıfları FC kartı seviyeleriyle aynı eşikte (fcSev): t1 altın 80+, t5 yeşil 75–79, t2 gümüş 70–74, t3 bronz
const tierOf=o=>({alt:"t1",yes:"t5",gum:"t2",bro:"t3"})[fcSev(o)];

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
    if(same&&!force)return;
  }catch(e){console.error(e);if(S.loaded){if(!S.offline&&S.cacheAt)S.offline=S.cacheAt;if(!force){render(true);return}}else S.err="Verilere ulaşılamadı. İnternet bağlantını kontrol edip sayfayı yenile."}
  render();setTimeout(notesSync,800);
}
// iptal edilen maçlar yalnız fikstürde görünür; sunucuda sütun yoksa sessizce boş kalır
function iptalLoad(){if(!TID)return;sbGet("matches?select=id,date,time,name_a,name_b,kind,season,cancelled_at&archived=eq.true&cancelled_at=not.is.null&order=date.desc&limit=60")
  .then(r=>{const L=Array.isArray(r)?r:[];if(JSON.stringify(L)!==JSON.stringify(S.iptal||[])){S.iptal=L;if(S.tab==="gecmis")render(true)}}).catch(()=>{S.iptal=S.iptal||[]})}
/* son veriyi telefonda sakla: zayıf internette uygulama yine açılsın */
function applyData(st,pl,ms,sv2){S.settings={...DEF_SET,...(st[0]||{})};S.gate=!!S.settings.gate;TEAM.A=cleanName(S.settings.team_a_name)||"Yelekliler";TEAM.B=cleanName(S.settings.team_b_name)||"Yeleksizler";S.all=pl;S.players=pl.filter(p=>!p.archived&&!p.guest);S.guests=pl.filter(p=>p.guest&&!p.archived);S.matches=ms;S.loaded=true;if(S._ses&&S._ses.y>0&&!sesGet.sc){sesGet.sc=1;const yy=S._ses.y;setTimeout(()=>{try{window.scrollTo(0,yy)}catch(_){}},60)}S.err=null;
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
async function notesSync(force){setTimeout(photoFixRun,2500);setTimeout(calcSync,1500);setTimeout(betRateSync,2500);setTimeout(betPrefetch,600);if(!S.admin||S._ns)return;S._ns=true;
  // not yazılır: maçta not yoksa, zorla istenirse ya da maç yeniden hesaplanıyorsa (saha verisi, değerlendirme, skor düzeltmesi, elle not, kural değişikliği) ve not değiştiyse
  try{for(const m of S.matches){if(!mDone(m)||(m.notes&&m.id!==force&&m.calc)||isExt(m))continue;const inf=S.mInfo[m.id];if(!inf||!inf.pts)continue;
    const n={};for(const[id,r]of Object.entries(inf.pts)){if(r&&isFinite(r.pts)){n[id]={n:Math.round(r.pts*10)/10};if(r.el!=null)n[id].el=r.el}}
    if(!Object.keys(n).length)continue;if(m.notes&&m.id!==force&&JSON.stringify(Object.entries(n).sort())===JSON.stringify(Object.entries(m.notes).map(([k,v])=>[k,v&&v.el!=null?{n:v.n,el:v.el}:{n:v&&v.n}]).sort()))continue;try{const r=await rpc("admin_set_notes",{p_pin:S.pin||"",p_id:m.id,p_notes:n});if(r&&r.ok)m.notes=n}catch(_){}}}
  finally{S._ns=false}}
async function act(fn,args,okMsg){
  try{const r=await rpc(fn,args);
    if(r&&r.ok===false){
      if(r.error==="pin"||r.error==="locked"){toast("Bu işlem için yönetici hesabıyla giriş yapmalısın");if(0)toast(r.error==="locked"?"":"Yönetici şifresi geçersiz, tekrar giriş yap.")}
      else toast({voted:"Oy verildi, değiştirilemez.",closed:"Bu işlem için süre doldu ya da maç kapandı.",not_played:"Bu maçta oynamadığın için oy veremezsin.",self:"Kendine oy veremezsin.",incomplete:"Herkesi değerlendirmelisin.",quota:"En fazla 3 çok iyi ve 3 kötü verebilirsin.",motm:"Maçın adamını \"çok iyi\" dediklerin arasından seçmelisin.",fiy:"Fiyaskoyu \"kötü\" dediklerin arasından seçmelisin.",short:"Yeni şifre en az 6 karakter olmalı."}[r.error]||"İşlem yapılamadı.");
      await load(true);return null}
    if(okMsg)toast(okMsg);await load(true);return r||{ok:true};
  }catch(e){console.error(e);const net=e&&(e.name==="TypeError"||!navigator.onLine);if(!net)logErr("act "+fn+": "+(e&&e.message),"act",e&&e.stack);toast(net?"Kaydedilemedi. Bağlantını kontrol et.":"Kaydedilemedi. Bir aksilik oldu, biraz sonra tekrar dene.");return null}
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
  const run=()=>{window.scrollTo(0,0);if(t!=="oyun"&&S.tab==="oyun"){S.pg=null;try{LS.set("y_pg","")}catch(_){}}S.tab=t;S.view=null;if(fromNav){LS.set("y_tab",S.tab);history.replaceState(null,"","#"+S.tab)}render(true);sesSave()};
  if(RM||!document.startViewTransition){run();return}
  document.documentElement.dataset.pdir=dir;try{S._vt&&S._vt.skipTransition&&S._vt.skipTransition()}catch(_){}
  S._vt=document.startViewTransition(run);S._vt.finished.finally(()=>{S._vt=null})}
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
  return `<label class="yrsel"><span>${y==="all"?"Tüm zamanlar":y+". Sezon"}</span><i>${CHVD}</i><select data-act-change="yr" aria-label="Sezon seç">${L.map(x=>`<option value="${x}"${x===y?" selected":""}>${x}. Sezon</option>`).join("")}<option value="all"${y==="all"?" selected":""}>Tüm zamanlar</option></select></label>`}
function seasonProg(){const y=selYr();if(y==="all")return"";const n=seasonCount(y),L=sLenOf(y),done=seasonDone(y);const fin2=!done&&n>=L-2;
  return `<div class="sprog"><div class="sprt"><b>${done?"Sezon tamamlandı":`Hafta ${n}/${L}`}</b>${fin2?'<span class="sfin">Final haftaları</span>':""}</div><span class="sbar"><i style="width:${Math.min(100,Math.round((done?L:n)/L*100))}%"></i></span></div>`}
const PHD={gecmis:["Lig",0],lig:["Lig",0],kupa:["Lig",0],sezon:["Lig",0],saha:["Lig",0]};// 3B: sezon seçici başlığın üst satırında (zLigUst)
/* 3B · Lig: başlık üst satırı "2. Sezon ▾ · Hafta 3/12"; Kupa'da kupanın sıradaki turu, İstatistik alt sayfasında yol */
function zLigUst(){const y=selYr(),L=yrList();
  const sel=`<label class="zyr"><span>${y==="all"?"Tüm zamanlar":y+". Sezon"} ▾</span><select data-act-change="yr" aria-label="Sezon seç">${L.map(x=>`<option value="${x}"${x===y?" selected":""}>${x}. Sezon</option>`).join("")}<option value="all"${y==="all"?" selected":""}>Tüm zamanlar</option></select></label>`;
  let r="";const t=S.tab;
  if(t==="kupa"){const c=CUP();if(c){const f=cupWin(c,"f");if(f)r="Kupa şampiyonu "+esc(shortName(nameOf(f)));else{const ft=cupWkTarih(c,"f");if(ft){const d=parseYmd(ft);r="Kupa finali "+d.getDate()+" "+AYLAR[d.getMonth()]}}}}
  else if(t==="sezon"&&S.f.sezV){r="İstatistik › "+({yelek:"Sezonun oyuncusu",kral:"Rekorlar",mevki:"Mevki yarışı",saha:"Saha verileri"}[S.f.sezV]||"")}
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
function yrAgg(F){const g={},a={},mo={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;
    for(const[id,r]of Object.entries(inf.pts||{})){if(!r)continue;g[id]=(g[id]||0)+r.g;a[id]=(a[id]||0)+r.a}if(inf.motm)mo[inf.motm]=(mo[inf.motm]||0)+1}
  const top=o=>{const e=Object.entries(o).filter(([id,v])=>v>0&&odulOk(id)).sort((x,y)=>y[1]-x[1]);return e.length?{id:e[0][0],v:e[0][1]}:null};
  return{g:top(g),a:top(a),mo:top(mo)}}
/* sezon ödülleri ve mevki yarışları */
const POS_AW=[["KL","Panter","🧤","Kaleci"],["DF","Duvar","🛡️","Defans"],["OS","Maestro","🎯","Orta saha"],["FV","Golcü","⚡","Forvet"]];
function roleAgg(F){const R={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;for(const[id,r]of Object.entries(inf.pts||{})){if(!r||!P(id)||P(id).guest)continue;
    const k=r.role;const o=(R[k]=R[k]||{})[id]=R[k][id]||{n:0,pts:0,g:0,a:0,op:0};o.n++;o.pts+=r.pts;o.g+=r.g;o.a+=r.a;o.op+=r.op||0}}return R}
/* adil yarış: katılım eşiği + düzeltilmiş ortalama (her oyuncuya 3 "ekip ortalaması" maç eklenmiş gibi) */
const PRIOR=3;
const needAll=F=>Math.max(1,Math.ceil(F.length/2));
const needPos=F=>Math.max(1,Math.ceil(F.length*3/8));
const adjAvg=(sum,n,m0)=>(sum+PRIOR*m0)/(n+PRIOR);
function noteMean(F){let t=0,c=0;for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;for(const r of Object.values(inf.pts||{})){if(!r)continue;t+=r.pts;c++}}return c?t/c:6.5}
function roleRace(F,k){const R=roleAgg(F)[k]||{};const need=needPos(F);const m0=noteMean(F);
  let gaT=0,gaN=0;if(k==="KL")for(const o of Object.values(R)){gaT+=o.op;gaN+=o.n}const ga0=gaN?gaT/gaN:3;
  const all=Object.entries(R).map(([id,o])=>({id,n:o.n,avg:o.pts/o.n,g:o.g,a:o.a,ga:o.op/o.n,adj:k==="KL"?adjAvg(o.op,o.n,ga0):adjAvg(o.pts,o.n,m0),ok:o.n>=need,need}));
  const srt=k==="KL"?(a,b)=>a.adj-b.adj||b.n-a.n:(a,b)=>b.adj-a.adj||b.n-a.n;
  const q=all.filter(x=>x.ok).sort(srt);q.under=all.filter(x=>!x.ok).sort((a,b)=>(b.n-a.n)||srt(a,b));q.need=need;return q}
/* Yelek puanı: maçın mevkideki en iyi 3 notu 3-2-1 (6 altı puan almaz) + mevkiye göre gol/asist + az gol yeme.
   Oyuncunun sezon puanının hepsi o sezon en çok oynadığı mevkinin yarışında sayılır (eşitlikte asıl mevkisi). */
// mevki yarışı: sıralama ödülü mevkideki oyuncu sayısının yarısı kadar kişiye (en az 1, en fazla 3); az gol yeme ×2; çizgiden çıkarma; defansta top kapma + pas arası (saha verisi)
const YP={g:{FV:1,OS:1.25,DF:1.5,KL:1.5},a:{FV:.5,OS:.75,DF:1,KL:1},sav:2,cl:{KL:1,DF:1,OS:.75,FV:.5},trk:.1,trkMax:2};
// kaleci ve defansın gol yeme puanı: maç notundaki aralığın aynısı (sezon ortalamasına göre), eksiler sayılmaz
const ypSav=(role,op,avg)=>{if(role!=="KL"&&role!=="DF"||op==null)return 0;const d=op-avg;for(const[lim,v]of NOTE.savunma)if(d<=lim)return Math.max(0,v[role]||0);return 0};
const fP=v=>String(+(+v).toFixed(2)).replace(".",",");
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
/* Puan kararları (15 Aralık, 2. Sezondan): mevki grupları Kaleci · Savunma (bek, stoper, ön libero) · Orta saha (MO, MOO) · Hücum (kanatlar ve forvet).
   Mevki yarışı: o grupta oynanan maçların maç notu ortalaması (en az YP_MIN maç). Gol, asist, gol yeme, oylar ve saha verisi yalnız maç notunda sayılır.
   Sezonun oyuncusu: her maçta "not − grubun sezon ortalaması" farkının ortalaması (en az YP_ALL_MIN maç); mevki ve maç sayısı avantajı yok. */
const YP_ALL_MIN=4;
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
const ypAV=o=>(o.c&&o.tot>0?"+":"")+fP(o.tot),ypAU=o=>o.c?"fark":"puan";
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
// K33 riski: bir mevki grubunda kalan maçlarla REG_MIN'e yetişebilecek kaç as oyuncu var (sezon sürerken)
function regAday(F,YR,k){const r=regInfo(F);const n={};for(const o of YR[k]||[])n[o.id]=o.n;for(const p of asList())if(cardGrp(p)===k&&!(p.id in n))n[p.id]=0;
  return Object.keys(n).filter(id=>odulOk(id)&&n[id]+r.kalan>=REG_MIN)}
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
function mvParts(p,ovr,H,cups){const pr=[];let v=mvBase(ovr);pr.push(["Reyting "+ovr,v]);
  if(posOf(p)==="KL"&&MV.kl!==1){v*=MV.kl;pr.push(["Kaleci",MV.kl])}
  const am=ageMul(ageOf(p));if(am!==1){v*=am;pr.push([ageOf(p)+" yaş",am])}
  const pl=H.filter(h=>h.kind==="oynadi"&&h.r).slice(-5);if(pl.length>=3){const av=pl.reduce((a,h)=>a+h.r.pts,0)/pl.length;const f=1+clamp((av-NOTE.orta)*MV.formK,-MV.formMax,MV.formMax);v*=f;pr.push(["Form (son "+pl.length+" maç ort. "+fN(av)+")",f])}
  const L8=H.slice(-8);if(L8.length>=MV.attMin&&!p.yedek){const r=L8.filter(h=>h.kind==="oynadi").length/L8.length;const f=1+clamp((r-.75)*MV.attK,-MV.attMax,MV.attMax);v*=f;pr.push(["Devamlılık (son "+L8.length+" maçta "+Math.round(r*L8.length)+" maç)",f])}
  if(cups){const f=1+cups;v*=f;pr.push(["Kupalar",f])}
  return{v:Math.max(MV.floor,Math.round(v*10)/10),parts:pr}}
const _mvC=new Map();
function mvInfo(id){const p=P(id);if(!p)return null;const s=S.stats[id]||{};const key=id+"|"+(s.hist||[]).length+"|"+ovrOf(id)+"|"+(p.age??"")+"|"+!!p.yedek;const c=_mvC.get(id);if(c&&c.key===key)return c.val;
  const H=s.hist||[];let cups=0;try{const T=trophiesOf(id);const last=Math.max(0,...T.map(t=>t[2]));T.filter(t=>t[1]!==CUP_MAD).forEach(t=>cups+=t[2]===last?MV.cup:MV.cupOld)}catch(_){}
  const now=mvParts(p,ovrOf(id),H,cups);const ser=H.map((h,i)=>mvParts(p,h.ovr,H.slice(0,i+1),0).v);const prev=ser.length>1?ser[ser.length-2]:null;
  const val={...now,ser,prev,age:ageOf(p)};_mvC.set(id,{key,val});return val}
const mvOf=id=>mvInfo(id)?.v||0;
const fM=v=>fN1(v)+" M €";const fN1=v=>(Math.round(v*10)/10).toFixed(1).replace(".",",").replace(",0","");
function mvCard(p){const m=mvInfo(p.id);if(!m)return"";const d=m.prev!=null?Math.round((m.v-m.prev)*10)/10:0;
  const S2=m.ser.length>1?(()=>{const a=m.ser,mx=Math.max(...a),mn=Math.min(...a),W=220,H=44,X=i=>4+i*(W-8)/(a.length-1),Y=v=>H-4-(mx===mn?.5:(v-mn)/(mx-mn))*(H-8);return `<svg class="mvsp" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${a.map((v,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1)).join("")}" fill="none" stroke="#0B5C33" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${X(a.length-1).toFixed(1)}" cy="${Y(a[a.length-1]).toFixed(1)}" r="3.5" fill="#0B5C33"/></svg>`})():"";
  return `<section class="card mvc2"><div class="mvh"><span><small>Piyasa değeri</small><b class="num">${fM(m.v)}</b></span>${d?`<span class="mvd ${d>0?"up":"dn"}">${d>0?"▲":"▼"} ${fM(Math.abs(d))}</span>`:""}</div>${S2}
</section>`}
function trophiesOf(id){const T=[];for(const n of seasonsAll()){if(!seasonDone(n))continue;const w=seasonAwards(n);if(!w)continue;
    if(w.champ?.id===id)T.push(["🏆","Şampiyon",n]);if(w.g?.id===id)T.push(["👟","Gol kralı",n]);if(w.a?.id===id)T.push(["🤝","Asist kralı",n]);
    if(w.mvp?.id===id)T.push(["⭐","Sezonun oyuncusu",n]);for(const[k,t,ic]of POS_AW)if(w.pos[k]?.id===id)T.push([ic,t,n])}
  // Yelek Kupası (16 Aralık, kullanıcı kararı): kupayı kazanan kaptan şampiyon; finali kazanan takımdakiler madalya alır
  for(const g of cupGecmisL()){if(g.w===id)T.push(["🏅",CUP_SAMP,+g.season]);else if((g.kadro||[]).includes(id))T.push(["🎖️",CUP_MAD,+g.season])}
  return T}
/* Ö8 (8 Aralık): şampiyonluk oyuncu kartının Özet'inde tek satır; kupa dolabı da Özet'te */
function champLine(id){const T=trophiesOf(id);const ad=L=>L.length===1?L[0]+". Sezon":L.slice(0,-1).join(", ")+" ve "+L[L.length-1]+". Sezon";
  const S2=T.filter(t=>t[1]==="Şampiyon").map(t=>t[2]),K2=T.filter(t=>t[1]===CUP_SAMP).map(t=>t[2]);
  return (S2.length?`<div class="pv-chmp"><em aria-hidden="true">🏆</em><b>${ad(S2)} şampiyonu</b></div>`:"")+(K2.length?`<div class="pv-chmp"><em aria-hidden="true">🏅</em><b>${ad(K2)} Yelek Kupası şampiyonu</b></div>`:"")}
function trophyCase(id){const T=trophiesOf(id);if(!T.length)return"";const g={};for(const[ic,t,n]of T){(g[t]=g[t]||{ic,ss:[]}).ss.push(n)}
  return `<section class="tcase"><h3>Kupa dolabı</h3><div class="tcg">${Object.entries(g).map(([t,o])=>`<div class="tci"><span class="tcic">${o.ic}</span><b>${o.ss.length>1?o.ss.length+"× ":""}${esc(t)}</b><small>${o.ss.map(n=>n+". Sezon").join(", ")}</small></div>`).join("")}</div></section>`}
function raceCardsBase(F){const yr=selYr();const len=yr==="all"?0:Math.max(sLenOf(yr),F.length);
  return (k,t,ic,Q)=>{if(!Q.length)return"";const bk="pr_"+k;const open=!!S.f[bk];const L=Q.slice(0,open?10:3);const more=Q.length>3;
    const strip=o=>{if(!len)return"";const ps=Object.values(o.m).map(x=>x.p);const best=Math.max(...ps);
      return `<span class="ysr" style="--n:${len}" aria-label="Maç maç puanlar">${[...Array(len)].map((_,i)=>{if(i>=F.length)return '<i class="fu"></i>';const x=o.m[i];
        if(!x)return '<i class="no" title="Gelmedi">–</i>';return `<i class="${x.p===best&&x.p>0?"hi":"on"}${k&&x.role!==k?" ot":""}" title="${esc(fmtShort(F[i].date))}${k&&x.role!==k?" · başka mevki":""}">${fP(x.p)}</i>`}).join("")}</span>`};
    return `<section class="card tsb ytsb"><${more?`button class="tsh" data-act="tog" data-k="${bk}" aria-expanded="${open}"`:'h3 class="tsh"'}>${ic} ${t}${more?`<i class="${open?"op":""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`:""}</${more?"button":"h3"}><ol>${L.map((o,i)=>{const p=P(o.id);const ph=photoOf(o.id);
      return `<li data-act="open" data-id="${esc(o.id)}"><span class="tsr num">${i+1}</span>${zAvC(p,"tsp")}<span class="tsn"><b>${esc(p.name)}</b>${len?"":`<small>${o.n} maç</small>`}</span><b class="tsv num">${fP(o.tot)}<small>puan</small></b>${strip(o)}</li>`}).join("")}</ol></section>`}}
// "3 maç forvette": yer adının bulunma eki; sayı + 'ı/i/u/ü' (eski kuralda "8 maç · 6'sı forvette")
const YER_AD={KL:"kalede",DF:"defansta",OS:"orta sahada",FV:"forvette"},YER_C={KL:"kalede",DF:"savunmada",OS:"orta sahada",FV:"hücumda"};
const ekA=n=>{const s=String(n),d=+s[s.length-1];if(n===0)return"ı";const tbl={0:"ı",1:"i",2:"si",3:"ü",4:"ü",5:"i",6:"sı",7:"si",8:"i",9:"u"};
  if(s.length>1&&d===0){const t=+s[s.length-2];return{1:"u",2:"si",3:"u",4:"ı",5:"si",6:"ı",7:"i",8:"i",9:"ı"}[t]||"ı"}return tbl[d]};
function posRaceHtml(F){let YR=yelekRace(F);
  if(!F.length&&bosSez(F)){YR={KL:[],DF:[],OS:[],FV:[],c:true};for(const p of asList()){const k=cardGrp(p);if(YR[k])YR[k].push({id:p.id,race:k,tot:0,n:0,avg:0,ok:true,z:1,m:{},oth:{},nAll:0})}}const C={KL:"#FFD400",DF:"#6FB8F0",OS:"#0F7A45",FV:"#FF8A5C"};
  const L=POS_AW.filter(([k])=>(YR[k]||[]).length);if(!L.length)return"";
  const sel=L.some(([k])=>k===S.f.prOpen)?S.f.prOpen:L[0][0];const[k,t]=L.find(x=>x[0]===sel);const Q=YR[k];
  const yr=selYr();const len=yr==="all"?0:Math.max(sLenOf(yr),F.length);const all=!!S.f["prAll_"+k];const R=Q.slice(0,all?Q.length:6);
  const mxP=Math.max(1,...Q.flatMap(o=>Object.values(o.m).map(x=>x.p)));const lead=Q[0],sec=Q[1];
  // 3B: gruplar hap sekmede (2. Sezondan Kaleci · Savunma · Oyun kurucu · Hücum)
  const seg=zHap(L.map(([kk,tt])=>[kk,YR.c?GRP_MAC[kk]:esc(tt.replace(/^Sezonun /,""))]),sel,"prOpen");
  const bars=o=>{if(!len)return"";const best=Math.max(...Object.values(o.m).map(x=>x.p));
    return `<span class="pr-w" style="--n:${len}" aria-label="Maç maç puanlar">${[...Array(len)].map((_,i)=>{if(i>=F.length)return '<i class="fu"></i>';const x=o.m[i];if(!x)return o.oth&&o.oth[i]?`<i class="no ot" title="${esc(fmtShort(F[i].date))} · ${esc((YR.c?GRP_MAC:ROLE_NAME)[o.oth[i]]||"")} oynadı"></i>`:'<i class="no" title="Gelmedi"></i>';
      return `<i class="${x.p===best&&x.p>0?"hi":""}${x.role!==k?" ot":""}" style="--h:${Math.max(10,Math.round(x.p/mxP*100))}%" title="${esc(fmtShort(F[i].date))} · ${fP(x.p)}"><em>${fP(x.p)}</em></i>`}).join("")}</span>`};
  const uy=(()=>{if(!YR.c||!F.length||seasonDoneR(fSz(F))||selYr()==="all")return"";const A=regAday(F,YR,k);if(A.length>1)return"";const g=GRP_MAC[k];
    return `<p class="pr-uy">${A.length?`${g} ödülüne kalan maçlarla yalnız ${esc(shortName(nameOf(A[0])))} yetişebilir (en az ${REG_MIN} maç).`:`Kalan maçlarla ${g.toLocaleLowerCase("tr")} grubunda kimse ${REG_MIN} maça yetişemiyor; bu sezon ödül boş kalabilir.`}</p>`})();
  const card=`<section class="pr-c" style="--c:${C[k]}">${uy}<div class="pr-h"><span class="pr-t"><b>${YR.c?GRP_MAC[k]:esc(t)}</b></span></div>
    ${(()=>{let rk=0;const yer=(YR.c?YER_C:YER_AD)[k]||"";return R.map(o=>{const p=P(o.id);if(!p)return"";const x=photoOf(o.id);const yd=!odulOk(o.id)||!o.ok||!!(YR.c&&o.ust);if(!yd&&!o.z)rk++;
      // oyuncunun bu yerdeki maç sayısı (K1): C kuralında yarıştaki maçlar; eski kuralda sezondaki maçlardan kaçının bu yerde olduğu
      const ms=YR.c?`${o.n} maç${o.ok?"":` · ${regMsg(F,o.n)}`}${o.ust?` · ${GRP_MAC[o.ust]} yarışında birinci`:""}${o.nAll?` · +${(YP_GEL*o.nAll).toFixed(2).replace(".",",")} maça gelme`:""}`:(o.rc&&o.rc[k]||0)===o.n?`${o.n} maç ${yer}`:`${o.n} maç · ${o.rc&&o.rc[k]||0}'${ekA(o.rc&&o.rc[k]||0)} ${yer}`;
      return `<button class="pr-r${!yd&&rk===1?" l":""}${yd?" yd":""}" data-act="open" data-id="${esc(o.id)}"><span class="pr-k num">${yd||o.z?"":rk}</span><span class="pr-a">${x?`<img src="${esc(x)}" alt="">`:esc(initials(p.name))}</span><span class="pr-n"><b>${esc(p.name)}</b><small>${ms}</small></span><b class="pr-v num">${o.z?"–":fP(ypVal(YR,o))}${YR.c&&!o.z?"<small>puan</small>":""}</b>${bars(o)}</button>`}).join("")})()}
    ${Q.length>6?`<button class="pr-m" data-act="tog" data-k="prAll_${k}">${all?"Daha az göster":`Tümünü göster · ${Q.length} oyuncu`}</button>`:""}</section>`;
  return `${seg}${card}`}
function yelekAll(F){return yelekRace(F).all}
function zeroList(sub){const A=asList();if(!A.length)return"";
  return `<section class="mzsez"><div class="yl-l">${A.map(p=>{const x=photoOf(p.id);const pg=cardGrp(p);
    return `<button class="yl-r" data-act="open" data-id="${esc(p.id)}"><span class="yl-k num"></span><span class="yl-a">${x?`<img src="${esc(x)}" alt="">`:esc(initials(p.name))}</span><span class="yl-n"><b>${esc(p.name)}</b><small>${esc(CG_AD[pg])} · ${sub||"0 maç"}</small></span><span class="yl-b"><i class="g${pg}" style="width:0%"></i></span><b class="yl-v num">–</b></button>`}).join("")}</div></section>`}
function mvpHtml(F){const L0=yelekAll(F).filter(o=>(o.c?o.n>0:o.tot>0)&&o.ok!==false);// 2. Sezon: eksi farktakiler de sıralanır (16 Aralık)if(!L0.length)return"";
  const top=L0.filter(o=>odulOk(o.id)).slice(0,3);const L=[...top,...L0.filter(o=>!top.includes(o))];let rk=top.length;const ord=top.length===3?[1,0,2]:top.map((_,i)=>i);
  const ph=id=>{const x=photoOf(id);return x?`<img src="${esc(x)}" alt="">`:`<b>${esc(initials(nameOf(id)))}</b>`};
  const tr='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M12 13v4M8 20h8M7 6H4a3 3 0 0 0 3 3M17 6h3a3 3 0 0 1-3 3"/></svg>';
  // 3B: tek liste (ilk üç sarı numarayla), kalanlar "Tüm sıralama" ile
  const all=!!S.f.mvpAll;const R=L.slice(0,all?L.length:8);let k=0;
  const row=o=>{const p=P(o.id);if(!p)return"";const yd=!odulOk(o.id);const r=yd?"":++k;
    return `<button class="zmv${yd?" yd":""}" data-act="open" data-id="${esc(o.id)}"><span class="zmv-k num${r&&r<=3?" t":""}">${r}</span>${zAv(o.id,36)}<span class="zmv-n"><b>${esc(shortName(p.name))}</b><small>${esc(CG_AD[cardGrp(p)]||"")} · ${o.n} maç</small></span><b class="zmv-v num">${ypAV(o)}</b></button>`};
  return `<section class="zk zmvk"><span class="zmv-h">Sezonun oyuncusu</span>${R.map(row).join("")}${L.length>8?`<button class="zmv-m" data-act="tog" data-k="mvpAll">${all?"Daha az göster":`Tüm sıralama · ${L.length} oyuncu`}</button>`:""}</section>${(()=>{const A=yelekAll(F);if(!A.length||!A[0].c)return"";const d=A.filter(o=>o.ok===false&&odulOk(o.id)).length;
      return d?`<p class="yl-dis">Sıralama dışı: ${d} oyuncu · en az ${REG_MIN} maç gerekir</p>`:""})()}`}
function stSeason(n){const w=seasonAwards(n);if(!w||!w.champ){toast("Bu sezonda maç yok");return}
  // 3B · Sezon töreni: sayfa başına bir ödül, renk bloğu, büyük FC kartı, 2. ve 3. altta; son sayfa puan durumu. İçerik ve sıra değişmedi
  const c=w.champ;const P2=[];const OL=odulList(w);const F=w.F;
  const oz=id=>{let g=0,a=0,mo=0,np=0,nn=0,mc=0;for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;const r=inf.pts&&inf.pts[id];if(r){mc++;g+=r.g||0;a+=r.a||0;if(r.pts!=null){np+=r.pts;nn++}}if(inf.motm===id)mo++}return{g,a,mo,mc,not:nn?fN(np/nn):"–"}};
  const alt=L=>L.length?`<p class="zst-alt">${L.map((r,j)=>`${j+2}. ${esc(shortName(nameOf(r.id)))}${r.v!=null&&r.v!==""?` (${esc(String(r.v))})`:""}`).join(" · ")}</p>`:"";
  const pg=(renk,ust,id,ozl,L)=>({k:"zst zst-"+renk,h:`<span class="zst-u">${ust}</span><h2 class="zst-ad">${esc(shortName(nameOf(id)))}</h2><div class="zst-fc">${fcKartP(id,"b",ozl,1)}</div>${alt(L||[])}`});
  const KF0=cupFinal(cupOf(n));const kfAyri=KF0&&!OL.some(x=>/kupa/i.test(x[1]));
  P2.push({k:"zst zst-gri",ns:1,h:`<span class="zst-u">${n}. Sezon · ${F.length} maç</span><h2 class="zst-ad">Ödül töreni</h2><span class="zst-n">${OL.length+1+(kfAyri?1:0)} ödül sahibini buluyor</span><div class="zst-ch"><span>Şampiyon</span>${kfAyri?"<span>Kupa şampiyonu</span>":""}${OL.map(x=>`<span>${x[1]}</span>`).join("")}</div>`});
  {const o=oz(c.id);const L2=w.L.slice(1,3).map(r=>({id:r.id,v:r.p}));P2.push(pg("sari","Şampiyon",c.id,[["PUAN",c.p],["MAÇ",c.n],["GOL",o.g],["MA",o.mo],["AST",o.a],["NOT",o.not]],L2))}
  if(kfAyri){const o=oz(KF0.w);P2.push(pg("yesil","Yelek Kupası",KF0.w,[["FİNAL",KF0.fs],["KUPA",KF0.n],["GOL",o.g],["MA",o.mo],["AST",o.a],["NOT",o.not]],KF0.o?[{id:KF0.o,v:"finalist"}]:[]))}
  const RNK={"Yelek Kupası":"yesil","Sezonun oyuncusu":"sari","Gol kralı":"mavi","Asist kralı":"turuncu","En çok gelişen":"gri"};
  OL.forEach(([hl,t,L,u])=>{const x=L[0];const o=oz(x.id);P2.push(pg(RNK[t]||"acik",esc(t),x.id,[[String(u).toLocaleUpperCase("tr"),x.v],["MAÇ",o.mc],["GOL",o.g],["AST",o.a],["MA",o.mo],["NOT",o.not]],L.slice(1)))});
  P2.push({k:"zst zst-zemin",h:`<span class="zst-u">Son söz</span><h2 class="zst-ad">Puan durumu</h2><ol class="zst-pd">${w.L.slice(0,10).map((o,i)=>`<li><span class="num">${i+1}</span><b>${esc(shortName(nameOf(o.id)))}</b><em class="num">${o.p}</em></li>`).join("")}</ol>`});
  S._stChain=false;S.story={mid:String(n),i:0,P:P2,season:n};document.body.classList.add("lock");stDraw();confetti(160)}
function champWall(){const ys=yrList().filter(y=>fin().some(m=>yrOf(m)===y)&&seasonDone(y));if(!ys.length)return"";
  // 3B: her sezon bir beyaz kart; şampiyon satırı, altında kupa ve krallar, "Sezon özeti"
  return `<h3 class="zcw-h">Şampiyonlar</h3>`+ys.map(y=>{const F=fin().filter(m=>yrOf(m)===y);const L=ligTable(F);const ag=yrAgg(F);const c=L[0]&&P(L[0].id);
    const it=(lab,id,v)=>id&&P(id)?zSatir({t:lab,alt:esc(shortName(nameOf(id))),sag:`<span class="zis">${v}</span>`,act:"open",at:` data-id="${esc(id)}"`}):"";
    const mv=yelekAll(F).filter(o=>ypMv(o))[0];const g=cupSz(y);
    return `<section class="zliste zcw"><div class="zcw-y"><b>${y}. Sezon</b>${zDug("Sezon özeti","seasonStory",` data-id="${y}"`,"acik")}</div>${c?zSatir({ic:zAv(c.id,44,3),t:esc(c.name),alt:`Şampiyon · ${L[0].p} puan · ${L[0].G}G ${L[0].B}B ${L[0].M}M`,act:"open",at:` data-id="${esc(c.id)}"`}):""}${g?it("Yelek Kupası",g.w,g.hk?"hükmen":"final "+cupSkor(g)+(g.pen?" pen.":"")):""}${ag.g?it("Gol kralı",ag.g.id,ag.g.v+" gol"):""}${ag.a?it("Asist kralı",ag.a.id,ag.a.v+" asist"):""}${mv?it("Sezonun oyuncusu",mv.id,ypAV(mv)+" "+ypAU(mv)):""}</section>`}).join("")}
const ICON_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const CHV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ST_MS=6000;
function stPages(m){return inM(m,()=>{const inf=S.mInfo[m.id]||{};const sa=+m.score_a||0,sb=+m.score_b||0;const st=m.stats||{};const d=parseYmd(m.date);const P2=[];
  const scor=k=>(k==="A"?m.team_a:m.team_b||[]).filter(id=>+st[id]?.g).map(id=>`<li><span>${esc(shortName(nameOf(id)))}</span><b class="num">${+st[id].g>1?"×"+st[id].g:""}</b></li>`).join("");
  const ph=id=>{const x=photoOf(id);return x?`<img src="${esc(x)}" alt="">`:`<span class="stini">${esc(initials(nameOf(id)))}</span>`};
  P2.push({k:"res",sh:"storyRes",h:`<span class="stey">${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]}${S.settings.field_name?" · "+esc(S.settings.field_name):""}</span><span class="stey2">Maç sonucu</span>
    <div class="stsc"><div>${crest(TEAM.A,"A",64)}<b>${esc(TEAM.A)}</b></div><strong class="num">${sa}<i>–</i>${sb}</strong><div>${crest(TEAM.B,"B",64)}<b>${esc(TEAM.B)}</b></div></div>
    <p class="stres">${sa===sb?"Berabere":esc(sa>sb?TEAM.A:TEAM.B)+" kazandı"}</p><div class="stgl"><ul>${scor("A")}</ul><ul>${scor("B")}</ul></div>`});
  const mo=inf.motm,r=mo&&inf.pts?.[mo];
  if(mo)P2.push({k:"motm",sh:"storyMotm",h:`<span class="stey2">Maçın Adamı</span><div class="stph">${ph(mo)}</div><h2>${esc(nameOf(mo))}</h2>
    <div class="stkv">${r?`<div><b class="num">${fN(r.pts)}</b><small>Not</small></div>`:""}<div><b class="num">${+st[mo]?.g||0}</b><small>Gol</small></div><div><b class="num">${+st[mo]?.a||0}</b><small>Asist</small></div></div>`});
  if(inf.totw&&inf.totw.length)P2.push({k:"totw",sh:"storyTotw",h:`<span class="stey2">Haftanın Takımı</span><ol class="sttw">${inf.totw.map(id=>{const q=inf.pts[id];return `<li><span class="sttp">${ph(id)}</span><span><b>${esc(nameOf(id))}</b><small>${q?roleAd(q):""}</small></span><b class="num">${q?fN(q.pts):""}</b></li>`}).join("")}</ol>`});
  if(inf.gol||inf.fiy)P2.push({k:"aw",h:`<span class="stey2">Gecenin öteki yüzü</span><div class="staw">${inf.gol?`<div><span class="stph sm">${ph(inf.gol)}</span><small>Haftanın golü</small><b>${esc(nameOf(inf.gol))}</b></div>`:""}${inf.fiy?`<div class="fy"><span class="stph sm">${ph(inf.fiy)}</span><small>Fiyasko</small><b>${esc(nameOf(inf.fiy))}</b></div>`:""}</div>`});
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
  if(om&&S.tab!=="mac"){const d=parseYmd(om.date);it.push(b("tab",ICON.mac,"Sıradaki maç",`${d.getDate()} ${AYLAR[d.getMonth()].slice(0,3)} · ${esc(om.time||"")}`,'data-tab="mac"'))}
  if(lf)it.push(b("story",ICON_PLAY,"Son maç",`${+lf.score_a||0}-${+lf.score_b||0} · hikâye`,`data-id="${esc(lf.id)}"`));
  if(me&&S.tab!=="ben")it.push(b("tab",ICON.ben,"Formum",esc(firstName(me.name)),'data-tab="ben"'));
  if(S.tab!=="lig")it.push(b("tab",LIG_SVG,"Puan durumu","",'data-tab="lig"'));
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
      el.classList.remove("loading");el.classList.add("done");const tt=$("#ptt");if(tt){tt.classList.add("on");setTimeout(()=>tt.classList.remove("on"),1800)}await new Promise(r=>setTimeout(r,350));back(420);busy=false}
    else if(d)back(300)})})();
// yatay kayan listeler yeniden çizilince yerinde kalsın
function render(force){render0(force)}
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
function routeTab(r,old){r=decodeURIComponent(r||"");const p=r.split("/");const t=(old&&old[p[0]])||p[0];
  if(t==="m"&&p[1]){S.tab="gecmis";S.view=p[1];return}
  if(TABS.some(x=>x[0]===t)){S.tab=t;S.view=null;if(t==="iddia"&&p[1]){S.f=S.f||{};if(["oyna","kupon","herkes","sira"].includes(p[1]))S.f.bt=p[1];else if(p[1]==="kral")S.f.bt="sira";else if(p[1]==="skral"){S.f.bt="sira";S.f.brs="sezon"}else if(p[1]==="yorum")S.f.bt=S.f.bt||"kupon"}}
  else if(t==="kupa"){S.tab="kupa";S.view=null}// kupa bildirimleri (#kupa)
  else if(t==="uyeler"||t==="platform"){S.tab="ben";S.f=S.f||{};S.f.setp=t}
  else if(t==="ayarlar"){S.tab="ben";S.f=S.f||{};S.f.setp="ayar"}// 3B: Ayarlar, Ben'in alt sayfası
  else if(t==="oyun"||t==="duello"){S.tab="oyna"}}
function routeAfter(){const r=S._route;if(!r||!S.loaded)return;const p=decodeURIComponent(r).split("/");
  if((p[0]==="iddia"||p[1]==="oda")&&p.length>1&&!myPid()&&S.session&&(S._rt=(S._rt||0)+1)<30){setTimeout(routeAfter,300);return}S._rt=0;S._route=null;
  try{history.replaceState(null,"",location.pathname+location.search+"#"+(p[0]==="m"?"gecmis":p[0]))}catch(_){}
  // Haftanın bülteni kaldırıldı (Ö10): eski bildirim bağlantısı (#m/<id>/bulten) maç sayfasında açılır
  if(p[0]==="iddia"&&tahminYok()){render(true);window.scrollTo(0,0);return}
  if(p[0]==="iddia"&&p[1]==="kral"){render(true);kralLoad(true);return}
  if(p[0]==="iddia"&&p[1]==="skral"){render(true);betLoad("kings",null,true).then(()=>{const k=skralSon();if(k&&!tahminYok()){S.sheet={type:"skral",s:k.s};render(true)}});return}
  if(p[0]==="iddia"&&p[1]==="yorum"&&p[2]){const id=p[2];S.sheet={type:"betCom",id};BET.com=null;render(true);rpc("bet_comments_read",{p_coupon:id}).then(x=>{if(x&&x.ok){betComPut(id,x);if(S.sheet&&S.sheet.type==="betCom")render(true)}}).catch(()=>{});return}
  // Ultimate ve Fantezi kaldırıldı (K2): eski bildirim bağlantıları Maç ekranında açılır
  if(p[0]==="mac"&&(p[1]==="ultimate"||p[1]==="fantezi")){S.f.bht="mac";render(true);window.scrollTo(0,0);return}
  if(p[0]==="mac"&&p[1]==="oda"){const me=myPid();const m=S.matches.filter(x=>!x.archived&&!isExt(x)&&x.state==="takim"&&sideOf(x,me)).sort((a,b)=>matchTs(a)-matchTs(b))[0];if(m){S.sheet={type:"oda",mid:m.id,tab:["gorev","rakip"].includes(p[2])?p[2]:"sohbet",from:+LS.get("y_oda_"+m.id)||0,nwP:true};odaSeen(m.id);render(true);odaYerles();odaLoad(m.id,true)}return}
  const el=p[0]==="iddia"&&p[2]?"bk-"+p[2]:(p[0]!=="m"&&p[1]?p[1]:null);if(!el){window.scrollTo(0,0);return}
  if(p[0]==="mac"){const t=/^(tahmin|duel|duello)/.test(p[1])?"oyun":"mac";if(S.f.bht!==t){S.f.bht=t;render(true)}}// bağlantıdaki bölüm hangi sekmedeyse o açılsın
  let n=0;const go=()=>{const e=document.getElementById(el);if(e){if(e.tagName==="DETAILS")e.open=true;e.scrollIntoView({behavior:"smooth",block:"center"});e.classList.add("flash");setTimeout(()=>e.classList.remove("flash"),1800)}else if(n++<20)setTimeout(go,300)};setTimeout(go,150)}
function routeGo(r){S._route=r;S._r0=r;S._r0t=Date.now();S.sheet=null;routeTab(r);render(true);routeAfter()}
addEventListener("hashchange",()=>{if(typeof shHist==="function"&&Date.now()-(shHist.t||0)<700)return; // pencere kapanırken yapılan geri adımı sayfa değişimi sayma
  const r=location.hash.slice(1);if(r&&r.includes("/")||r==="m")routeGo(r);else if(r&&(TABS.some(x=>x[0]===r)||r==="kupa")&&S.tab!==r)routeGo(r)});
navigator.serviceWorker&&navigator.serviceWorker.addEventListener("message",e=>{const d=e.data||{};if(d.t==="nav"&&d.url){try{const u=new URL(d.url);if(u.hash)routeGo(u.hash.slice(1))}catch(_){}}});
// oyuna girince alt bar o oyunun bölümlerine dönüşür; ilk düğme "Çık" uygulamaya geri götürür
const GI=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GNI={x:GI('<path d="M15 6l-6 6 6 6"/>'),trf:GI('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),ev:GI('<path d="M4 11l8-6 8 6v9H4z"/><path d="M10 20v-5h4v5"/>'),kart:GI('<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 8h6M9 16h6"/>'),forma:GI('<path d="M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z"/>'),top:GI('<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>'),sira:GI('<path d="M8 21V11M12 21V5M16 21v-7"/>'),kupa:GI('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8"/>'),kilic:GI('<path d="M5 19L19 5M15 5h4v4M9 19H5v-4"/>'),ret:GI('<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>'),ev2:GI('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 2 6 5.5"/>')};
GNI.pazar=GI('<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>');GNI.menu=GI('<path d="M4 7h16M4 12h16M4 17h16"/>');GNI.kulup=GI('<path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z"/>');GNI.uBug=GI('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');GNI.uTak=GI('<path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a3 3 0 0 1-8 0z"/>');GNI.uMac=GI('<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10z"/><path d="M12 7V3M16 10l4-1.5M14.5 14.5l2.5 4M9.5 14.5 7 18.5M8 10 4 8.5"/>');GNI.uKul=GI('<path d="M12 3 4 6v6c0 5 3.6 8 8 9 4.4-1 8-4 8-9V6z"/><path d="m12 8 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z"/>');
// oyunlarda bekleyen iş: başlığın altında tek şerit (sekme sayıları alt bara taşınamadığı için)
const gStrip=(t,act,v,b)=>`<button class="gstrip dvst" data-act="${act}" data-v="${esc(v||"")}"><b>${esc(t)}</b><em>${b} ›</em></button>`;
function gameNav(){return null}
function gameNavEski(){if(S.tab==="iddia"&&!S.fol&&!tahminYok()){const on=S.f.bt||"oyna";return{k:"t",on,L:[["tab","","Çık",GNI.x,' data-tab="mac"'],["tog1","oyna","Oyna",GNI.top,' data-k="bt"'],["tog1","kupon","Benim",GNI.kart,' data-k="bt"'],["tog1","herkes","Arkadaşlar",GNI.ev2,' data-k="bt"'],["tog1","sira","Sıralama",GNI.sira,' data-k="bt"']]}}
  if(S.tab!=="oyun"||!S.pg)return null;const t=S.pg.type,X=["pgBack","","Çık",GNI.x];
  if(t==="duello"){const on=S.pg.rtab||"duel";return{k:"d",on,L:[X,["duTab","","Düellolar",GNI.kilic],["duTab","red","Reddedilen",GNI.ret],["duTab","sira","Sıralama",GNI.sira]].map(r=>r[1]===""&&r[0]==="duTab"?[r[0],"",r[2],r[3]]:r)}}
  return null}
function _render(force){if(S._route&&S.loaded)setTimeout(routeAfter,0);setTimeout(()=>{const nb=document.querySelector('#navIn button[data-tab="oyna"]');if(nb)nb.classList.toggle("bdot",!["oyna","iddia","oyun"].includes(S.tab)&&zSiraIsler().some(x=>x.k==="du"));{const yb=document.querySelector('#navIn button[data-tab="yonet"]');if(yb)yb.classList.toggle("bdot",S.tab!=="yonet"&&!!yStep())}odaFab();if(S.sheet&&(S.sheet.type==="oda"||S.sheet.type==="betCom")&&scrollY>1&&!document.body.classList.contains("kb"))window.scrollTo(0,0)},0);document.body.dataset.fs=S.f.fs||"";document.body.classList.toggle("gp",false);{const tc=document.querySelector('meta[name="theme-color"]');if(tc&&tc.content!=="#F2F7F1")tc.content="#F2F7F1"}
  if(S.tab==="ayarlar")S.tab="ben";if(S.tab==="saha"){S.tab="sezon";S.f.sezV="saha"}
  if(!force&&isEditing()){S.pending=true;return}
  S.pending=false;compute();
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
  let h="";if(S.err)h+=`<div class="note warn">${esc(S.err)}</div>`;
  if(S.offline&&S.loaded)h+=`<button class="offl" data-act="retry">${SI.bulut}<span><b>Bağlantı yok</b> · son görülen veriler</span><i>Yenile</i></button>`;
  if(!S.loaded&&!S.err)h+=`<div class="skl"><i class="sk h"></i><i class="sk"></i><i class="sk"></i><i class="sk s"></i></div><div class="skl"><i class="sk"></i><i class="sk"></i><i class="sk s"></i></div>`;
  else if(S.loaded&&gated()&&!AUTH.ready&&LS.get("y_auth"))h+=`<div class="skl"><i class="sk h"></i><i class="sk"></i><i class="sk"></i><i class="sk s"></i></div>`;
  else if(S.loaded&&gated())h+=viewVitrin();
  else if(S.loaded)h+=(ynPick()||{mac:viewMac,oyna:viewOyna,bdurum:zBDurum,bildirim:zBildirim,takimlar:hzTakimlar,gecmis:viewGecmis,ben:viewBen,iddia:viewIddia,oyun:viewOyun,kartlar:viewKartlar,lig:viewLig,kupa:viewKupa,sezon:viewSezon,saha:viewSaha,kurallar:viewKurallar,ayarlar:viewAyarlar,yonet:viewYonet}[S.tab]||viewMac)();
  const v=$("#view");const tabI=t=>navL().findIndex(x=>x[0]===navOf(t));const chg=S._tab!==undefined&&S._tab!==S.tab;if(S._tab!==S.tab)useHit("tab:"+S.tab);{const sk=S.sheet&&S.sheet.type;if(sk&&sk!==S._shk)useHit("sheet:"+sk);S._shk=sk||null}const dir=tabI(S.tab)>=tabI(S._tab)?"r":"l";S._tab=S.tab;
  {const vk=S.tab+"|"+(S.view||"");const same=v.dataset.vk===vk;const need=same?Math.round(innerHeight-v.getBoundingClientRect().top):0;v.dataset.vk=vk;v.style.paddingBottom="";v.style.minHeight="";keepX(v,()=>keepOpen(v,()=>{v.innerHTML=h}));if(same&&need>0){const hh=v.offsetHeight;if(need>hh){const pb=parseFloat(getComputedStyle(v).paddingBottom)||0;v.dataset.pb0=pb;v.style.paddingBottom=Math.round(pb+need-hh)+"px"}}}v.removeAttribute("aria-busy");phdRender();qkRender();onbBind();ldBind();
  if(chg&&!RM)reveal(v);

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
function keepX(v,fn){const sx=[...v.querySelectorAll(XS)].map(e=>e.scrollLeft);fn();[...v.querySelectorAll(XS)].forEach((e,i)=>{if(sx[i])e.scrollLeft=sx[i]})}
function renderSheet(){
  const host=$("#modal");const html=S.sheet?(ynSheet()||sheetHtml()):"";
  if(!html){S.sheet=null;document.body.classList.remove("zsfn");const bg=host.firstChild;if(bg&&!bg.classList.contains("out")){if(RM){host.innerHTML="";document.body.classList.remove("lock");return}bg.classList.add("out");document.body.classList.remove("lock");setTimeout(()=>{if(!S.sheet&&host.firstChild===bg)host.innerHTML=""},230)}return}
  if(host.firstChild&&host.firstChild.classList.contains("out")){host.innerHTML=""}
  let body=$("#sheetBody");
  if(!body){host.innerHTML=`<div class="sheet-bg" data-act="closeBg"><div class="sheet" role="dialog" aria-modal="true"><button class="grab" data-act="close" aria-label="Kapat"></button><div id="sheetBody"></div></div></div>`;body=$("#sheetBody");document.body.classList.add("lock")}
  const sk=S.sheet.type,pk=body.dataset.t;const sh=body.parentNode;
  if(pk&&pk!==sk&&!RM){body.classList.remove("shsw","shswb");void body.offsetWidth;body.classList.add(sk==="player"&&pk==="pedit"?"shswb":"shsw");sh.scrollTop=0}
  const same=pk===sk;const h0=same?sh.offsetHeight:0;if(!same)sh.style.minHeight="";body.dataset.t=sk;sh.classList.toggle("full",["player","pedit","cmp"].includes(sk));{const zf=ZSF[sk];sh.parentNode.classList.toggle("zsf",!!zf);document.body.classList.toggle("zsfn",zf===2);const gb=sh.querySelector(".grab");if(gb){if(zf)gb.removeAttribute("data-act");else gb.dataset.act="close"}}const st=sh.scrollTop;keepX(body,()=>keepOpen(body,()=>{body.innerHTML=html}));if(same&&sh.offsetHeight<h0)sh.style.minHeight=h0+"px";if(sh.scrollTop!==st)sh.scrollTop=st;
  if(S.sheet&&S.sheet.type==="pm")ypZoom();
}
/* ================= Paylaşım merkezi ================= */
let IGH="Yelek";
const HT=()=>"#"+(S.settings.ig||String(S.settings.group_name||"yelek").toLocaleLowerCase("tr").replace(/[^a-z0-9çğıöşü]/g,""));
const setBrand=()=>{IGH=S.settings.ig?"@"+S.settings.ig:(S.settings.group_name||"Yelek")};
const canPM=()=>true;
const IG_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>';
const IGLOGO=`<svg viewBox="0 0 512 512"><path d="M256 70l150 48v122c0 100-66 166-150 206C172 406 106 340 106 240V118z" fill="#37003C" stroke="#fff" stroke-width="18"/><path d="M186 176l70 92 70-92M256 268v96" fill="none" stroke="#fff" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/><circle cx="256" cy="128" r="16" fill="#0F7A45"/></svg>`;
const igWeek=m=>{if(!m||m.season==null)return"";const L=fin().filter(x=>+x.season===+m.season).sort((a,b)=>matchTs(a)-matchTs(b));const i=L.findIndex(x=>x.id===m.id);return i>=0?"HAFTA "+(i+1):""};
const igWm=t=>`<div class="igwm"><span>${IGLOGO}${IGH}</span><span>${esc(t||"")}</span></div>`;
const igAv=(id,cls="")=>{const ph=photoOf(id);const p=P(id);return zAvC(p||{id,name:"?"},"igav "+cls)};
const igDate=d=>{const x=new Date(d+"T12:00:00");return x.getDate()+" "+["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"][x.getMonth()]};
/* ===== Paylaşım paketi: 540×675 gönderi (hikâyede 540×960 çerçeve), 2 kat büyütülüp 1080 px kaydedilir =====
   Kural: içerik blokları (data-b) asla üst üste binmez; metinler kutusuna sığacak puntoya küçülür.
   Görsel kaydedilirken SVG'ler resim olarak çizildiği için SVG içinde CSS değişkeni ya da sınıf rengi kullanılmaz. */
const TRU=s=>String(s??"").toLocaleUpperCase("tr");
// yeni sezon açılmış ama ilk maçı bitmemişse paylaşım görselleri biten sezonu gösterir
const hkSeason=()=>{const yr=yeniSez()?sonYr():curYr();return{yr,F:fin().filter(m=>+m.season===+yr).sort((a,b)=>matchTs(a)-matchTs(b))}};
const hkNext=()=>S.matches.filter(m=>m.state!=="bitti"&&!isExt(m)&&(m.team_a||[]).length&&(m.team_b||[]).length).sort((a,b)=>matchTs(a)-matchTs(b))[0];
const hkNextAny=()=>S.matches.filter(m=>m.state!=="bitti"&&!isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b))[0];
const hkWhen=m=>igDate(m.date)+(m.time?" · "+String(m.time).slice(0,5):"");
const hkForm5=id=>{const H=(S.stats[id]?.hist||[]).filter(h=>h.r).slice(-5);return H.length?H.reduce((a,h)=>a+h.r.pts,0)/H.length:null};
const hkMatchFt=m=>igDate(m.date)+(igWeek(m)?" · "+igWeek(m):"");
const BC='"Bricolage Grotesque",Inter,sans-serif',INF="Inter,system-ui,sans-serif";
const YAC={"":"#FF8A5C",g:"#0F7A45",gd:"#FFC93C",r:"#FF4D6D"};
let _ypc=null;
// metnin piksel genişliği (harf aralığı dahil)
const ypW=(t,px,w,fam,ls)=>{t=String(t??"");let v;try{_ypc=_ypc||document.createElement("canvas").getContext("2d");_ypc.font=`${w||800} ${px}px ${fam||BC}`;v=_ypc.measureText(t).width}catch(_){v=t.length*px*.5}return v+t.length*px*(ls||0)};
// verilen genişliğe sığan en büyük punto
const ypFit=(t,max,wd,o={})=>{let px=max;while(px>(o.min||8)&&ypW(t,px,o.w,o.fam,o.ls)>wd*.93)px-=.5;return px};
const ypTx=(t,max,wd,o={})=>{const s=TRU(t);return `<span style="font-size:${ypFit(s,max,wd,o)}px">${esc(s)}</span>`};
const YP_SIL='<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="15" r="7" fill="#ffffff" fill-opacity=".62"/><path d="M6 40c0-9 6-14 14-14s14 5 14 14z" fill="#ffffff" fill-opacity=".62"/></svg>';
const ypSilBig=(st)=>`<svg class="yp-cut" viewBox="0 0 256 320" width="256" height="320"${st?` style="${st}"`:""} data-b aria-hidden="true"><defs><linearGradient id="ypsg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="320"><stop offset=".55" stop-color="#ffffff" stop-opacity=".3"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs><circle cx="128" cy="100" r="56" fill="url(#ypsg)"/><path d="M14 320c0-82 51-128 114-128s114 46 114 128z" fill="url(#ypsg)"/></svg>`;
// 3B: eğik hap avatar; fotoğraf yoksa baş harfler
const ypAv=(id,cls,st)=>{const ph=id&&photoOf(id);cls=String(cls||"").split(" ").filter(Boolean).map(c=>"yp-"+c).join(" ");const p=id&&P(id);
  return `<div class="yp-av ${cls}"${st?` style="${st}"`:""} data-b><span class="yp-avp">${ph?`<img src="${esc(ph)}" alt="">`:`<i>${esc(initials(p?p.name:"?"))}</i>`}</span></div>`};
// 3B: FC tarzı kalkan kart (paylaşım görselleri). Boyutu kutusundan alır (cqh); kalkan SVG, yazılar HTML (html2canvas clip-path çizmez)
const YP_KS={alt:["#E4FF7A","#B6E03A","#D9FF4A","#EFFFB0"],yes:["#1F9A5C","#0B5C33","#FFFFFF","#E6FFF0"],gum:["#F4F7F4","#C3CDC6","#0B5C33","#1E6B44"],bro:["#E6AE84","#B4703F","#33433A","#4A5A50"]};
// 3B · paylaşımda da koleksiyon kartı (17 Aralık): metal çerçeve, folyo zemin, desen ve parıltı. SVG içinde CSS değişkeni yok (html2canvas)
function ypKart(id,st,ek){const p=P(id);const r=p&&p.guest?null:ovrOf(id);const sv=r==null?"gum":fcSev(r);const [,,ink,mut]=YP_KS[sv];const c=FX_M[sv];const ph=id&&photoOf(id);
  const g="ypx"+sv+Math.random().toString(36).slice(2,7);const ad=TRU(p?firstName(p.name):"?");const pt=sv==="alt"?"#D9FF4A":sv==="yes"?"#FFFFFF":sv==="gum"?"#0B5C33":"#33433A";
  return `<div class="yp-cut yp-kc yp-kx" style="color:${ink};${st||""}" data-b data-zemin="${c[4]}"><svg class="yp-kcs" viewBox="0 0 280 392" preserveAspectRatio="none" aria-hidden="true"><defs>
<linearGradient id="${g}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".35" stop-color="${c[1]}"/><stop offset=".5" stop-color="${c[2]}"/><stop offset=".7" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></linearGradient>
<linearGradient id="${g}f" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${c[3]}"/><stop offset=".45" stop-color="${c[4]}"/><stop offset="1" stop-color="${c[5]}"/></linearGradient>
<linearGradient id="${g}s" x1="0" y1="0" x2="1" y2=".6"><stop offset=".3" stop-color="#ffffff" stop-opacity="0"/><stop offset=".45" stop-color="#ffffff" stop-opacity=".28"/><stop offset=".6" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<pattern id="${g}p" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V12" stroke="${pt}" stroke-opacity=".08" stroke-width="3"/></pattern></defs>
<path d="M140 4 C178 14 222 12 262 2 L276 18 L276 312 C276 344 214 372 140 390 C66 372 4 344 4 312 L4 18 L18 2 C58 12 102 14 140 4Z" fill="url(#${g}r)"/>
<path d="M140 13 C174 21 214 19 252 11 L261 22 L261 309 C261 336 206 360 140 378 C74 360 19 336 19 309 L19 22 L28 11 C66 19 106 21 140 13Z" fill="url(#${g}f)"/>
<path d="M140 13 C174 21 214 19 252 11 L261 22 L261 309 C261 336 206 360 140 378 C74 360 19 336 19 309 L19 22 L28 11 C66 19 106 21 140 13Z" fill="url(#${g}p)"/>
<path d="M140 13 C174 21 214 19 252 11 L261 22 L261 309 C261 336 206 360 140 378 C74 360 19 336 19 309 L19 22 L28 11 C66 19 106 21 140 13Z" fill="url(#${g}s)"/>
<path d="M140 20 C172 27 210 25 246 18 L254 25 L254 306 C254 331 202 353 140 370 C78 353 26 331 26 306 L26 25 L34 18 C70 25 108 27 140 20Z" fill="none" stroke="url(#${g}r)" stroke-width="1.6"/></svg>
<div class="yp-kcr"><b>${r==null?"MİS":Math.floor(+r)}</b><small style="color:${mut}">${esc(p?eposOf(p)||"":"")}</small></div>
<div class="yp-kcf">${ph?`<span class="yp-kcp"><img src="${esc(ph)}" alt=""></span>`:`<span class="yp-kci">${esc(initials(p?p.name:"?"))}</span>`}</div>
<div class="yp-kca" style="border-color:${ink};font-size:${Math.min(11.5,5600/Math.max(1,ypW(ad,100,800,BC,.02))).toFixed(2)}cqh">${esc(ad)}</div>${ek?`<div class="yp-kce">${ek}</div>`:""}</div>`}
const ypCut=(id,st)=>ypKart(id,st);
const YP_RAYS='<div class="yp-rays"><i></i><i></i><i></i><i></i></div>';
const YP_NET='<svg class="yp-net" width="540" height="675" viewBox="0 0 540 675" aria-hidden="true"><defs><pattern id="ypnet" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H26M0 0V26" stroke="#ffffff" stroke-opacity=".09" stroke-width="2" fill="none"/></pattern></defs><rect width="540" height="675" fill="url(#ypnet)"/></svg>';
const ypCr=(m,k,sz)=>crest(nmOf(m,k),k,sz,nmOf(m,k==="A"?"B":"A")).replace(/var\(--tA\)/g,"#D9FF4A").replace(/var\(--tB\)/g,"#BFE3FF");
const ypKs=(m,k)=>TRU(String(nmOf(m,k)||k).trim().split(/\s+/)[0]).slice(0,3);
const ypScW=m=>{const a=String(+m.score_a||0),b=String(+m.score_b||0),A=ypKs(m,"A"),B=ypKs(m,"B");return{wkH:`<div class="yp-wk yp-scw yp-scw2" data-b><span>${esc(A)}</span><b>${a}</b><i>–</i><b>${b}</b><span>${esc(B)}</span></div>`,wkW:28+ypW(a+b+"–",22)+ypW(A+B,15,800,BC,.04)+30}};
const ypWkN=m=>{if(!m)return"";if(m.state==="bitti")return igWeek(m);if(m.season==null)return"";return"HAFTA "+(fin().filter(x=>+x.season===+m.season).length+1)};
const ypSG=(id,F,f)=>F.reduce((s,m)=>s+(+(m.stats||{})[id]?.[f||"g"]||0),0);
const ypDay=()=>{const n=hkNextAny();return n?GUNLER[parseYmd(n.date).getDay()]:"–"};
const ypSn=id=>shortName(nameOf(id));
const ypGhostNone="";

// çerçeve: üst bilgi, içerik alanı (hero), alt panel (pn), alt satır
// paylaşım görselinin konusuna göre çıkartma ikon: [anahtar kelimeler, ikon, renk]
const YP_IC=[[/asist/,"krampon","cyan"],[/değer|piyasa/,"para","gold"],[/maçın adamı|oyuncusu|zirve|yıldız/,"yildiz","gold"],[/seri|istikrar|kaçırmadı|form|üst üste/,"ates","orange"],[/kaleci|eldiven/,"eldiven","green"],[/veri|kondisyon/,"simsek","green"],[/kadro|haftanın takımı|en iyi yedi|transfer|katıldı|yelek/,"yelek","pink"],[/puan durumu|şampiyon|karne|sıralama/,"kupa","gold"],[/mevki|eşleşme|kafa kafaya|ikili|defans/,"kalkan","cyan"],[/kart|rozet/,"kart","pink"],[/gol|maç sonucu|kazandı|berabere|fark attı|maç günü/,"top","pink"]];
const ypIc=(t,sz)=>{t=String(t||"").toLocaleLowerCase("tr");const m=YP_IC.find(x=>x[0].test(t))||[0,"top","pink"];return sIcon(m[1],m[2],sz||24)};
// 3B · İletişim: görselin zemini konusuna göre (yeşil · sarı · turuncu · mavi · koyu · açık); şablon o.pal ile seçebilir
const YP_PAL=[[/tahmin|oran|kupon|tuttu|kim neye/,"mavi"],[/düello|meydan/,"turuncu"],[/not karnesi|karne|notum/,"acik"],[/kupa şampiyonu|kupanın sahibi|şampiyon|sezon finali|puan durumu|maç var|maç günü|kral/,"koyu"],[/ayın oyuncusu|değer|piyasa|seri|yükselen|doğdun|kilometre/,"yesil"],[/mevki|kafa kafaya|golcü|maestro|duvar|panter|zirve|sezonun|kaçırma|kaptan/,"mavi"],[/izinde|sakat|hasta|yoğun/,"yesil"],[/sonuç|kazandı|berabere|fark attı|bitti|kadro dışı/,"sari"]];
const ypPal=o=>{if(o.pal)return o.pal;if(o.c==="t")return"mavi";if(o.c==="dz")return"turuncu";const t=((o.ey||"")+" "+(o.ti||"")).toLocaleLowerCase("tr");const x=YP_PAL.find(p=>p[0].test(t));return x?x[1]:"yesil"};
const YP_BR='<span class="yp-brl"><i>Y</i>YELEK</span>';
function ypPost(o){const wk=o.wkH||(o.wk?`<div class="yp-wk" data-b>${esc(TRU(o.wk))}</div>`:"");
  const wkW=o.wkH?o.wkW:o.wk?ypW(TRU(o.wk),14,800,INF,.06)+26:0;const tw=476-(wkW?wkW+14:0);
  const ti=TRU(o.ti),ey=TRU(o.ey||"");const ft=TRU(o.ft||""),ig=String(IGH);const pal=ypPal(o);
  const fw=476-16-ypW(ig,12,700,INF,0);
  return `<div class="yp yp-z yp-z-${pal}${o.c?" yp-"+o.c:""}" lang="tr">${o.bg||""}
<div class="yp-hd" data-b><div class="yp-br">${YP_BR}<span class="yp-ey" style="font-size:${ypFit(ey,11,476-96,{w:800,fam:INF,ls:.08})}px">${esc(ey)}</span></div><div class="yp-hdl"><div class="yp-ti" style="font-size:${ypFit(ti,o.tiMax||50,tw,{ls:-.01})}px">${esc(ti)}</div>${wk}</div></div>
<div class="yp-hero${o.hc?" yp-"+o.hc:""}">${o.hero||""}</div>${o.pn?`<div class="yp-pn" data-b>${o.pn}</div>`:""}
<div class="yp-ft" data-b><span>${esc(ig)}</span><span style="font-size:${ypFit(ft,11,fw,{w:700,fam:INF,ls:.08})}px">${esc(ft)}</span></div>${o.c==="t"?`<div class="yp-tem" data-b><div><b>PARA YOK</b><b>BAHİS DEĞİL</b><span>Sadece keyfine oynanan bir tahmin oyunu</span></div><small>Sikke temsilidir; gerçek para değildir, satın alınamaz, parasal karşılığı yoktur.</small></div>`:""}</div>`}
const ypBdg=(b,ic)=>`<div class="yp-bdg" data-b>${ic||`<strong style="font-size:${ypFit(TRU(b[0]),42,72)}px">${esc(TRU(b[0]))}</strong>`}<small style="font-size:${ypFit(TRU(b[1]),13,80,{ls:.1})}px">${esc(TRU(b[1]))}</small></div>`;
const ypSts=L=>{const w=(476-10*(L.length-1))/L.length-24;return `<div class="yp-sts">${L.map(([v,l,on])=>`<div class="${on?"yp-on":""}"><strong style="font-size:${ypFit(TRU(v),32,w)}px">${esc(TRU(v))}</strong><small>${esc(TRU(l))}</small></div>`).join("")}</div>`};
const ypBig=(nm,age)=>{nm=TRU(nm);return `<div class="yp-big" style="font-size:${ypFit(nm+(age!=null?"    ("+age+")":""),44,476,{ls:.01})}px">${esc(nm)}${age!=null?`<span>(${age})</span>`:""}</div>`};
const ypTag=(t,wd)=>`<span class="yp-tag" style="font-size:${ypFit(TRU(t),14,(wd||476)-18,{ls:.1})}px">${esc(TRU(t))}</span>`;
// tek oyuncu: büyük fotoğraf, sağ üstte rozet, altta isim ve üç kutu
function ypPerson(o){const age=o.age===undefined?ageOf(P(o.id)):o.age;
  return ypPost({...o.f,hero:(o.heroPre||"")+ypCut(o.id)+(o.bdg?ypBdg(o.bdg,o.bdgIc):""),pn:(o.pre||"")+ypBig(o.name||nameOf(o.id),age)+(o.sts?ypSts(o.sts):"")+(o.post||"")})}
const ypRing=(pct,big,small,col,sz)=>{sz=sz||120;const r=sz/2-8,c=2*Math.PI*r,d=Math.max(0,Math.min(1,pct))*c;
  return `<div class="yp-ring" style="width:${sz}px;height:${sz}px" data-b><svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".32" stroke-width="11"/><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${d.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${sz/2} ${sz/2})"/></svg><div><b style="font-size:${ypFit(big,sz*.28,sz-34)}px">${esc(big)}</b><small>${esc(TRU(small))}</small></div></div>`};
const ypSpark=(V,w,h,col)=>{if(!V||V.length<2)return"";const mn=Math.min(...V),mx=Math.max(...V),rg=mx-mn||1;const pts=V.map((v,i)=>[6+i*(w-12)/(V.length-1),h-8-(v-mn)/rg*(h-16)]);const d=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");const e=pts[pts.length-1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d} L${e[0].toFixed(1)} ${h} L6 ${h}Z" fill="${col}" fill-opacity=".15"/><path d="${d}" fill="none" stroke="${col}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="7" fill="${col}" stroke="#ffffff" stroke-width="3"/></svg>`};
// karşılaştırma çubukları: [etiket, sol yazı, sağ yazı, sol sayı, sağ sayı]
const ypCmp=(nA,nB,rows)=>`<div class="yp-cmp"><div class="yp-cmh"><span>${ypTx(nA,24,220,{ls:.06})}</span><span>${ypTx(nB,24,220,{ls:.06})}</span></div>${rows.map(([l,a,b,va,vb])=>{va=va===undefined?+a:va;vb=vb===undefined?+b:vb;const A=isFinite(va)?va:0,B=isFinite(vb)?vb:0;const mx=Math.max(Math.abs(A),Math.abs(B))||1;const w=A>B?1:B>A?-1:0;
  return `<div class="yp-cr2"><b style="font-size:${ypFit(String(a),21,64)}px">${esc(a)}</b><div class="yp-bar yp-l"><i class="${w>0?"yp-w":""}" style="width:${Math.max(6,Math.round(A/mx*100))}%"></i></div><span>${esc(TRU(l))}</span><div class="yp-bar"><i class="${w<0?"yp-w":""}" style="width:${Math.max(6,Math.round(B/mx*100))}%"></i></div><b style="font-size:${ypFit(String(b),21,64)}px">${esc(b)}</b></div>`}).join("")}</div>`;
// podyum: L sıralı (1., 2., 3.); her biri {id,v,l}
function ypPod(L){const col=(x,i)=>{if(!x)return"";const nm=TRU(ypSn(x.id));return `<div class="yp-p${i+1}"><div class="yp-podt" data-b>${ypAv(x.id,i===0?"XL":"L")}<div class="yp-nm" style="font-size:${ypFit(nm,18,148,{ls:.05})}px">${esc(nm)}</div></div><div class="yp-st" data-b><strong style="font-size:${ypFit(TRU(x.v),38,128)}px">${esc(TRU(x.v))}</strong><small style="font-size:${ypFit(TRU(x.l),10,132,{w:700,fam:INF,ls:.16})}px">${esc(TRU(x.l))}</small></div></div>`};
  return `<div class="yp-pod">${col(L[1],1)}${col(L[0],0)}${col(L[2],2)}</div>`}

/* --- saha: oyuncu kutuları birbirine ve etiketlere değmesin --- */
function ypPlace(T,W,bw,bh,obs){const gap=6;
  const hit=(A,B,w,h)=>[w+gap-Math.abs(A.x-B.x),h+gap-Math.abs(A.y-B.y)];
  const pass=xOnly=>{let mv=false;
    for(let a=0;a<T.length;a++){const A=T[a];
      for(let b=a+1;b<T.length;b++){const B=T[b];const[ox,oy]=hit(A,B,bw,bh);if(ox<=0||oy<=0||Math.abs(A.y-B.y)>2)continue;mv=true;
        {const d=(A.x>B.x||(A.x===B.x&&a%2)?1:-1)*(ox/2+.3);A.x+=d;B.x-=d}}
      for(const o of obs||[]){const ox=(bw+o.w)/2+gap-Math.abs(A.x-o.x),oy=(bh+o.h)/2+gap-Math.abs(A.y-o.y);if(ox<=0||oy<=0)continue;mv=true;
        A.x+=(A.x>=o.x?1:-1)*(ox+.3)}}
    T.forEach(t=>{t.x=clamp(t.x,bw/2,W-bw/2);t.y=clamp(t.y,t.y0+bh/2,t.y1-bh/2)});return mv};
  for(let it=0;it<500;it++)if(!pass(false))break;
  for(let it=0;it<500;it++)if(!pass(it%3===0))break;
  return T}
const ypSolC=t=>t.cl!=null?t.cl:t.x<230;
// saha oyuncusu parçaları: foto, isim, not/reyting rozeti (gerçek çizilen alanlar)
function ypParca(t,z){const top=t.y-z.h/2;let nm=TRU(t.n);if(ypW(nm,9,800,BC,0)>z.w*.93)nm=TRU(firstName(nameOf(t.id)));const fs=ypFit(nm,z.nm,z.w,{ls:0});const nw=Math.min(z.w,ypW(nm,fs,800,BC,0)+4);
  const R=[[t.x-z.av/2,top+6,t.x+z.av/2,top+6+z.av],[t.x-nw/2,top+6+z.av,t.x+nw/2,top+z.h]];
  if(t.c!=null){const cw=ypW(String(t.c),14,800,BC,0)+(t.cc==="mo"?26:12);R.push(ypSolC(t)?[t.x-z.av/2+8-cw,top,t.x-z.av/2+8,top+19]:[t.x+z.av/2-8,top,t.x+z.av/2-8+cw,top+19])}return R}
// rozeti foto'nun sağına mı soluna mı: komşusuna değmeyen tarafı seç
function ypRozetYon(T,z,obs){const ov=(a,b)=>a[0]<b[2]+2&&b[0]<a[2]+2&&a[1]<b[3]+2&&b[1]<a[3]+2;const O=(obs||[]).map(o=>[o.x-o.w/2,o.y-o.h/2,o.x+o.w/2,o.y+o.h/2]);
  const say=i=>{const A=ypParca(T[i],z);let n=0;T.forEach((B,j)=>{if(j===i)return;const pb=ypParca(B,z);A.forEach(a=>pb.forEach(b=>{if(ov(a,b))n++}))});A.forEach(a=>O.forEach(r=>{if(ov(a,r))n++}));return n};
  for(let k=0;k<3;k++)T.forEach((t,i)=>{if(t.c==null)return;const c0=ypSolC(t);const n0=say(i);if(!n0)return;t.cl=!c0;if(say(i)>=n0)t.cl=c0})}
const ypClash2=(T,z,obs)=>{const P=T.map(t=>ypParca(t,z));const ov=(a,b)=>a[0]<b[2]+2&&b[0]<a[2]+2&&a[1]<b[3]+2&&b[1]<a[3]+2;
  for(let i=0;i<T.length;i++){for(let j=i+1;j<T.length;j++)for(const a of P[i])for(const b of P[j])if(ov(a,b))return true;
    for(const o of obs||[]){const r=[o.x-o.w/2,o.y-o.h/2,o.x+o.w/2,o.y+o.h/2];for(const a of P[i])if(ov(a,r))return true}}return false};
// kalan çakışma var mı (kutular + engeller)
const ypClash=(T,bw,bh,obs)=>T.some((A,a)=>T.some((B,b)=>b>a&&Math.abs(A.x-B.x)<bw+2&&Math.abs(A.y-B.y)<bh+2)||(obs||[]).some(o=>Math.abs(A.x-o.x)<(bw+o.w)/2+2&&Math.abs(A.y-o.y)<(bh+o.h)/2+2));
const ypTok=(t,z)=>{let nm=TRU(t.n);if(ypW(nm,9,800,BC,0)>z.w*.93)nm=TRU(firstName(nameOf(t.id)));return `<div class="yp-pl${t.cap?" yp-cap":""}${t.iki?" yp-iki":""}" style="left:${(t.x-z.w/2).toFixed(1)}px;top:${(t.y-z.h/2).toFixed(1)}px;width:${z.w}px;height:${z.h}px">${ypAv(t.id,t.t,`width:${z.av}px;height:${z.av}px`)}${t.cap?(()=>{const c=Math.max(16,Math.round(z.av*.42));return `<i class="yp-cb" style="width:${c}px;height:${c}px;font-size:${Math.round(c*.6)}px;left:${(z.w/2-z.av/2-c*.2).toFixed(1)}px;top:${(6+z.av-c*.8).toFixed(1)}px">K</i>`})():""}${t.c!=null?`<span class="yp-nt${t.cc?" yp-"+t.cc:""}" style="right:auto;left:${ypSolC(t)?"auto":(z.w/2+z.av/2-8).toFixed(1)+"px"};${ypSolC(t)?"right:"+(z.w/2+z.av/2-8).toFixed(1)+"px":""}" data-b>${t.cc==="mo"?'<svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#ffffff"/></svg>':""}${esc(t.c)}</span>`:""}<div class="yp-nm" style="font-size:${ypFit(nm,z.nm,z.w,{ls:0})}px" data-b>${esc(nm)}${t.sub?`<small style="font-size:${ypFit(TRU(t.sub),9,z.w,{w:700,fam:INF,ls:.12})}px">${esc(TRU(t.sub))}</small>`:""}</div></div>`};
const YP_H=498,YP_HS=596,ypH=()=>S.f&&S.f.pm&&S.f.pm.fmt==="story"?YP_HS:YP_H,YZ1={w:104,h:94,av:64,nm:17};
const ypPitch=(H,both)=>{const W=476,m=H/2,a='fill="none" stroke="#ffffff" stroke-opacity=".38" stroke-width="2"';
  return `<svg class="yp-pitch" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect x="1" y="1" width="${W-2}" height="${H-2}" rx="22" fill="#ffffff" fill-opacity=".07" stroke="#ffffff" stroke-opacity=".38" stroke-width="2"/>`+
  (both?`<line x1="1" y1="${m}" x2="${W-1}" y2="${m}" ${a}/><circle cx="${W/2}" cy="${m}" r="44" ${a}/><rect x="138" y="1" width="200" height="64" ${a}/><rect x="188" y="1" width="100" height="26" ${a}/><rect x="138" y="${H-65}" width="200" height="64" ${a}/><rect x="188" y="${H-27}" width="100" height="26" ${a}/>`
  :`<circle cx="${W/2}" cy="1" r="56" ${a}/><rect x="128" y="${H-90}" width="220" height="89" ${a}/><rect x="186" y="${H-36}" width="104" height="35" ${a}/><path d="M190 ${H-90}a48 48 0 0 1 96 0" ${a}/>`)+`</svg>`};
// bir takımın dizilişi: kaleci üstte (top) ya da altta; y0–y1 takımın yarı sahası
function ypTeamToks(m,k,y0,y1,top,chip,z){const T=(k==="A"?m.team_a:m.team_b)||[];const L=lineupOf(m,k);const ids=L.some(x=>x&&T.includes(x))?pad7(L,T):T.slice(0,TEAM_SIZE);const ps=posArr(m,k);const cap=k==="A"?m.cap_a:m.cap_b;const out=[];
  const LU=lineUp(ps);ps.forEach(([x,y],i)=>{const id=ids[i];if(!id||!P(id))return;const fy=LU[i].n>1?LU[i].rank/(LU[i].n-1):0;const span=y1-y0-z.h;
    out.push({id,x:clamp(238+(z.w/2+4+LU[i].x/100*(476-z.w-8)-238)*1.3,z.w/2,476-z.w/2),y:top?y0+z.h/2+span*fy:y1-z.h/2-span*fy,y0,y1,t:k==="A"?"ta":"tb",n:ypSn(id),cap:cap===id,...chip(id)})});return out}
function ypSide(m,k,left,y){const nm=TRU(nmOf(m,k));const px=ypFit(nm,16,150,{ls:.08});const w=Math.ceil(ypW(nm,px,800,BC,.08)+22);
  return{html:`<div class="yp-side ${k==="A"?"yp-ta":"yp-tb"} ${left?"yp-l":"yp-r"}" style="top:${y-13}px;width:${w}px;font-size:${px}px" data-b>${esc(nm)}</div>`,o:{x:left?w/2:476-w/2,y,w,h:26}}}
// sığmazsa kutular küçülür; en küçük boyutta bile çakışma kalırsa o boy kullanılır (test bunu yakalar)
const YZ2S=[{w:100,h:71,av:46,nm:13},{w:96,h:67,av:43,nm:12.5},{w:92,h:64,av:40,nm:12},{w:88,h:60,av:37,nm:11.5},{w:84,h:70,av:44,nm:14},{w:80,h:66,av:42,nm:13.5},{w:76,h:62,av:38,nm:13},{w:72,h:58,av:34,nm:12},{w:70,h:52,av:30,nm:11.5},{w:66,h:46,av:26,nm:11}];
function ypField(m,chip){const H=ypH(),mid=H/2;let T,z,LB,LA;
  // önce takım adları orta çizgide (oyunculara daha çok yer), olmazsa çizginin iki yanında
  const dene=d=>{const lb=ypSide(m,"B",true,mid-d),la=ypSide(m,"A",false,mid+d);const t=ypPlace([...ypTeamToks(m,"B",0,mid-4,true,chip,z),...ypTeamToks(m,"A",mid+4,H,false,chip,z)],476,z.w,z.h,[lb.o,la.o]);ypRozetYon(t,z,[lb.o,la.o]);return{t,lb,la,ok:!ypClash2(t,z,[lb.o,la.o])}};
  out:for(z of YZ2S)for(const d of[0,22]){const r=dene(d);T=r.t;LB=r.lb;LA=r.la;if(r.ok)break out}
  return ypPitch(H,true)+LB.html+LA.html+T.map(t=>ypTok({...t,iki:1},z)).join("")}

/* ================= maç önü ================= */
function ypMatchDay(){const n=hkNextAny();if(!n)return null;const R={kadro:n.state==="takim"?plAll(n).filter(id=>P(id)).map(id=>P(id)):[]};/* kadro yönetici açıklayınca dolar; yoklama yok */const ts=matchTs(n);const now=new Date();const d0=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();const dd=Math.round((parseYmd(n.date).getTime()-d0)/864e5);
  const ti=dd===0?(+(String(n.time||"21").split(":")[0])>=17?"Bu akşam maç var":"Bugün maç var"):dd===1?"Yarın maç var":GUNLER[parseYmd(n.date).getDay()]+" maç var";
  const big=n.time?String(n.time).slice(0,5):TRU(igDate(n.date));const G=R.kadro.slice(0,8);const more=R.kadro.length-G.length;
  const hero=`<div class="yp-col yp-c"><div class="yp-time" data-b style="font-size:${ypFit(big,176,476)}px">${esc(big)}</div>${G.length?`<div class="yp-row1" data-b>${G.map(p=>ypAv(p.id,"","width:46px;height:46px")).join("")}${more>0?ypTag("+"+more):""}</div>`:""}</div>`;
  const html=ypPost({ey:igDate(n.date)+(S.settings.field_name?" · "+S.settings.field_name:""),ti,wk:ypWkN(n),hc:"mid",hero,pn:ypSts([[String(R.kadro.length),"Kadroda",1],[(CAP/2)+"'ye "+(CAP/2),"Maç"],[TRU(GUNLER[parseYmd(n.date).getDay()]),"Gün"]]),ft:"Kadro uygulamada"});
  return{html,cap:`${ti}! ${hkWhen(n)}${S.settings.field_name?" · "+S.settings.field_name:""} ⚽\n${R.kadro.length?"Kadroda "+R.kadro.length+" oyuncu var.":"Kadro yakında açıklanır."}\n${HT()} #halısaha`,name:"mac-gunu-"+n.date}}
function ypKadro(m,notes){const inf=S.mInfo[m.id]||{pts:{}};
  const chip=id=>{if(notes){const r=inf.pts[id];if(!r)return{};const mo=inf.motm===id;return{c:fN(r.pts),cc:mo?"mo":r.pts>=8?"hi":r.pts<6.5?"lo":""}}return{c:P(id)?.guest?"MİS":String(ovrOf(id))}};
  const ln=k=>plOf(m,k).map(id=>shortName(nameOf(id))).join(", ");
  if(notes){const html=ypPost({pal:"yesil",ey:igDate(m.date)+" · Herkesin notu",ti:"Not karnesi",...ypScW(m),hc:"top",hero:ypField(m,chip),ft:igWeek(m)||"#halısaha"});
    return{html,cap:`${igDate(m.date)} not karnesi 📝\n${nmOf(m,"A")}: ${ln("A")}\n${nmOf(m,"B")}: ${ln("B")}\n${HT()} #halısaha`,name:"not-karnesi-"+m.date}}
  const cx=cupOfM(m);const html=ypPost({pal:"yesil",ey:(cx?"Yelek Kupası · "+CUP_RN[cx.n.r]+" · ":"")+hkWhen(m)+(cx||!S.settings.field_name?"":" · "+S.settings.field_name),ti:"Kadrolar açıklandı",wk:ypWkN(m),hc:"top",hero:ypField(m,chip),ft:formLabel(formOf(m,"B"),posArr(m,"B"))+" – "+formLabel(formOf(m,"A"),posArr(m,"A"))});
  return{html,cap:`Kadrolar belli oldu! ${hkWhen(m)} 📣\n${cx?"🏆 Yelek Kupası · "+CUP_RN[cx.n.r]+"\n":""}${nmOf(m,"A")}: ${ln("A")}\n${nmOf(m,"B")}: ${ln("B")}\nSizce kim kazanır? 👇\n${HT()} #halısaha`,name:"kadrolar-aciklandi-"+m.date}}
// maç önü "İlk 7" afişi: takımın kadrosu solda büyük isimlerle, seçilen oyuncu sağda
const X7G={KL:0,DF:1,OS:2,FV:3};
function x7Grp(id){return cardGrp(P(id))}
function x7Star(m,k,pid){const L=plOf(m,k);if(pid&&L.includes(pid))return pid;const cap=k==="A"?m.cap_a:m.cap_b;return L.includes(cap)?cap:L.filter(id=>P(id)&&!P(id).guest).sort((a,b)=>ovrOf(b)-ovrOf(a))[0]||L[0]}
function ypIlk7(m,k,pid){const L=zKadroSirali(m,k).map(x=>x.id);if(!L.length)return null;
  const cap=k==="A"?m.cap_a:m.cap_b,o=k==="A"?"B":"A",st=x7Star(m,k,pid),ph=photoOf(st);
  const tn=TRU(nmOf(m,k)),when=TRU(hkWhen(m)),wk=ypWkN(m);const n=L.length,rh=Math.min(56,Math.floor(450/n));
  const rows=L.map(id=>{const nm=TRU(ypSn(id)),c=id===cap;const fs=ypFit(nm,rh*.98,c?186:222,{ls:.01});
    return `<li data-b style="height:${rh}px"><i>${CG_K[x7Grp(id)]}</i><b style="font-size:${fs}px">${esc(nm)}</b>${c?"<em>(K)</em>":""}</li>`}).join("");
  const ftR=when+(wk?" · "+TRU(wk):"");
  const sil=`<svg viewBox="0 0 220 330" aria-hidden="true"><circle cx="110" cy="120" r="52" fill="rgba(255,255,255,.22)"/><path d="M14 330c4-82 44-136 96-136s92 54 96 136z" fill="rgba(255,255,255,.22)"/></svg>`;
  const html=`<div class="yp yp-z yp-z-${k==="A"?"sari":"mavi"} yp-x7 yp-x7${k.toLowerCase()}" lang="tr">
<div class="x7-ph">${ph?`<img src="${esc(ph)}" alt="">`:sil}</div>
<div class="x7-hd" data-b>${crest(nmOf(m,k),k,58,nmOf(m,o))}<span>VS</span>${crest(nmOf(m,o),o,44,nmOf(m,k))}</div><div class="x7-t" data-b>İLK 7</div>
<ul class="x7-xi">${rows}</ul>
<div class="x7-st" data-b><small>${esc(TRU(EPOS[eposOf(P(st))]?.[1]||""))}</small><b style="font-size:${ypFit(TRU(ypSn(st)),26,150)}px">${esc(TRU(ypSn(st)))}</b><em>${P(st)?.guest?"MİS":ovrOf(st)}</em></div>
<div class="x7-ft" data-b><b style="font-size:${ypFit(tn,22,210,{ls:.02})}px">${esc(tn)}</b><span style="font-size:${ypFit(ftR,11,230,{w:700,fam:INF,ls:.12})}px">${esc(ftR)}</span></div></div>`;
  return{html,cap:`${nmOf(m,k)} ilk 7 belli! ${hkWhen(m)} ⚽\n${L.map(id=>ypSn(id)+(id===cap?" (K)":"")).join(", ")}\n${HT()} #halısaha`,name:"ilk7-"+(k==="A"?"a":"b")+"-"+m.date}}
// ===== tahmin: sosyal ve yardımcılar =====
const betFollows=()=>(BET.feed&&BET.feed.f)||[];
const betPopPct=(bd,k,s)=>{const P0=bd&&bd.pop;if(!P0||P0.n<2)return 0;const n=(P0.k||{})[k+"|"+s]||0;return n?Math.round(n/P0.n*100):0};
const betLast=n=>fin().slice(-n).reverse();
function betHint(k,m){const L=betLast(5).filter(x=>x.score_a!=null);if(L.length<3)return"";const tot=L.map(x=>x.score_a+x.score_b),dif=L.map(x=>Math.abs(x.score_a-x.score_b));
  const ln={t95:9.5,t125:12.5,t155:15.5}[k];if(ln){const u=tot.filter(x=>x>ln).length;return `Son ${L.length} maçın ${u} tanesi ${String(ln).replace(".",",")} üstü bitti (toplam gol: ${tot.join(", ")}).`}
  if(k==="aralik")return `Son ${L.length} maçta toplam gol: ${tot.join(", ")}.`;
  if(k==="sonuc"||k==="fark"||k==="hnd")return `Son ${L.length} maçta fark: ${dif.join(", ")}${dif.includes(0)?` · ${dif.filter(x=>!x).length} beraberlik`:""}.`;
  if(k==="iki6"){const n=L.filter(x=>x.score_a>=6&&x.score_b>=6).length;return `Son ${L.length} maçın ${n} tanesinde iki takım da 6+ gol attı.`}
  if(k==="ta55"||k==="tb55"){const a=(tot.reduce((t,x)=>t+x,0)/L.length/2).toFixed(1).replace(".",",");return `Son ${L.length} maçta takım başına ortalama ${a} gol.`}
  return""}
function betPHint(pid){const L=betLast(5).filter(x=>x.stats&&x.stats[pid]);if(L.length<2)return"";const g=L.map(x=>+(x.stats[pid].g||0)),a=L.reduce((t,x)=>t+(+(x.stats[pid].a||0)),0);
  return `${shortName(nameOf(pid))} son ${L.length} maçta: ${g.join(", ")} gol${a?` · ${a} asist`:""}.`}
// günün tahmini: makul oranlı 3 seçim
function betDailyLegs(bd){const me=myPid();const legs=[];const so=bd.markets.find(x=>x.k==="sonuc");
  if(so){const f=so.o.filter(o=>o.s!=="X").sort((a,b)=>a.odd-b.odd)[0];if(f)legs.push({k:"sonuc",s:f.s,l:"Maç sonucu · "+f.l,odd:f.odd})}
  const tl=["t125","t95","t155"].map(k=>bd.markets.find(x=>x.k===k)).filter(Boolean).flatMap(x=>x.o.map(o=>({k:x.k,s:o.s,l:x.t+" · "+o.l,odd:o.odd}))).filter(o=>o.odd>=1.5&&o.odd<=2.4).sort((a,b)=>a.odd-b.odd)[0];if(tl)legs.push(tl);
  let pb=null;for(const p of bd.players||[]){if(p.x||p.p===me)continue;for(const o of p.o)if(o.k.startsWith("g2:")&&o.odd>=1.35&&o.odd<=2.6&&(!pb||o.odd<pb.odd))pb={k:o.k,s:"e",l:nameOf(p.p)+" · "+o.l,odd:o.odd}}if(pb)legs.push(pb);
  return legs}
// maç önü yorumu
function betTalk(m,bd){const L=betLast(5).filter(x=>x.score_a!=null);const out=[];
  const so=bd.markets.find(x=>x.k==="sonuc");if(so){const[a,,b]=so.o;const fav=a.odd<b.odd?a:b;out.push(Math.abs(a.odd-b.odd)<.25?`Oranlar başa baş: ${a.l} ${fO(a.odd)}, ${b.l} ${fO(b.odd)}.`:`Favori ${fav.l} (${fO(fav.odd)}).`)}
  if(L.length>=3){const tot=L.map(x=>x.score_a+x.score_b);const av=(tot.reduce((t,x)=>t+x,0)/L.length).toFixed(1).replace(".",",");out.push(`Son ${L.length} maçta maç başına ortalama ${av} gol atıldı.`)}
  let top=null;for(const p of bd.players||[])for(const o of p.o)if(o.k.startsWith("g2:")&&(!top||o.odd<top.odd))top={p:p.p,odd:o.odd};
  if(top){const h=betPHint(top.p);out.push(`Golcü favorisi ${shortName(nameOf(top.p))}${h?", son maçlardaki golleri: "+h.split(": ")[1]:"."}`)}
  if(bd.pop&&bd.pop.n)out.push(`Şimdiye kadar ${bd.pop.n} kişi tahmin yaptı.`);
  return out.length?`<section class="card btalk">${dIcon("duduk","cyan",22)}<p>${out.map(esc).join(" ")}</p></section>`:""}
// rozetler (sezon tahminlerinden)
function betBadges(pid){const F=BET.feed;if(!F)return[];const C=F.rows.filter(c=>c.p===pid&&c.z!=="acik").sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));const out=[];
  if(C.some(c=>c.z==="kazandi"&&c.odd>=5))out.push(["🎯","Sürpriz avcısı"]);
  let st=0,mx=0;for(const c of C){if(c.z==="kazandi"){st++;mx=Math.max(mx,st)}else if(c.z==="kaybetti")st=0}if(mx>=3)out.push(["🔥",mx+" tahmin üst üste"]);
  if(C.some(c=>c.z==="kazandi"&&(c.legs||[]).length>=3))out.push(["🧩","Kombine ustası"]);
  const lm=fin().slice(-1)[0];if(lm){const net={};F.rows.filter(c=>c.m===lm.id&&c.z!=="acik").forEach(c=>net[c.p]=(net[c.p]||0)+c.py-c.st);const best=Object.entries(net).sort((a,b)=>b[1]-a[1])[0];if(best&&best[0]===pid&&best[1]>0&&!(BET.kral&&BET.kral.hist))out.push(["👑","Haftanın kralı"])}
  {const H=(BET.kral&&BET.kral.hist||[]).filter(x=>krHas(x,pid)).length;if(H)out.push(["👑",H>1?H+" kez haftanın tahmin kralı":"Haftanın tahmin kralı"]);(BET.kings||[]).filter(k=>krHas(k,pid)).forEach(k=>out.push(["🏆",k.s+". Sezonun tahmin kralı"]));const om=typeof openMatch==="function"?openMatch():null;if(om&&(yelekMuaf(om)||[]).includes(pid))out.push(["🦺","Bu maçta yelek giymiyor"])}
  return out}
const betCopyOk=b=>{const m=betNext();return m&&b.m===m.id&&BET.board[m.id]&&BET.board[m.id].open};
// düello: iki oyuncunun net kazancı
function betDuelData(a,b){const F=BET.feed;if(!F)return null;const net=(p,mid)=>F.rows.filter(c=>c.p===p&&(!mid||c.m===mid)&&c.z!=="acik"&&c.z!=="iade").reduce((t,c)=>t+c.py-c.st,0);
  const lm=fin().slice(-1)[0];return{a:net(a),b:net(b),wa:lm?net(a,lm.id):0,wb:lm?net(b,lm.id):0,lm}}
const betRival=(R,me)=>{const i=R.findIndex(r=>r.p===me);return S.f.bduel&&P(S.f.bduel)&&S.f.bduel!==me?S.f.bduel:(R[i>0?i-1:1]||{}).p};
function betDuelCard(R,me){if(!me||R.length<2)return"";const riv=betRival(R,me);if(!riv)return"";const d=betDuelData(me,riv);if(!d)return"";
  const side=(p,v,w)=>`<div>${avatar(P(p),"md")}<b>${esc(shortName(nameOf(p)))}</b><em class="num ${v>0?"pos":v<0?"neg":""}">${v>0?"+":""}${fJ(v)}</em><small>son maç ${w>0?"+":""}${fJ(w)}</small></div>`;
  return `<section class="card bduel"><div class="bduel-h"><b>Tahmin düellosu</b><select class="pmsel" data-bind="f.bduel" aria-label="Rakip">${R.filter(r=>r.p!==me).map(r=>`<option value="${esc(r.p)}"${r.p===riv?" selected":""}>${esc(nameOf(r.p))}</option>`).join("")}</select></div>
    <div class="bduel-v">${side(me,d.a,d.wa)}<span>VS</span>${side(riv,d.b,d.wb)}</div><p class="muted small">${d.a===d.b?"Şimdilik berabere.":(d.a>d.b?"Öndesin, ":"Gerideysin, ")+`fark ${fJ(Math.abs(d.a-d.b))} sikke.`}</p></section>`}
const betDefAmt=()=>{try{return localStorage.getItem("y_bet_amt")||""}catch(_){return""}};
// ===== tahmin paylaşımları =====
const TAHMIN_PM=["tduel","kupon","oran","kimne","tuttu","tkup","tkral","ttab"];
const betCTitle=c=>(c.legs||[]).length>1?`Kombine · ${c.legs.length} seçim`:((c.legs||[])[0]?.l||"Tahmin");
function betMine(mid,z){const me=myPid();if(!me)return[];const L=BET.lists[me];if(!L){betLoad("list",me);return[]}return L.rows.filter(c=>c.m===mid&&(!z||c.z===z))}
const ypLegs=(L,ok)=>`<ul class="yp-bl">${L.map(l=>`<li data-b>${ok?`<i>✓</i>`:""}<span style="font-size:${ypFit(l.l,16,ok?340:370,{w:600,fam:INF})}px">${esc(l.l)}</span><b>${fO(l.odd)}</b></li>`).join("")}</ul>`;
function ypKupon(m,cid){if(!isMember())return null;const L=betMine(m.id,"acik");const c=L.find(x=>x.id===cid)||L[0];if(!c)return null;const me=myPid();const nm=TRU(shortName(nameOf(me)));const lg=c.legs||[];
  const hero=`<div class="yp-tik"><div class="yp-tikh" data-b>${ypAv(me,"","width:56px;height:56px")}<div><b style="font-size:${ypFit(nm,28,300)}px">${esc(nm)}</b><small>${lg.length>1?"Kombine · "+lg.length+" seçim":"Tek tahmin"}</small></div></div>${ypLegs(lg)}
    <div class="yp-tikc"></div><div class="yp-tiks" data-b><div><small>OYNANAN SİKKE</small><b>${fJ(c.st)}</b></div><span>× ${fO(c.odd)}</span><div class="r"><small>OLASI KAZANÇ · SİKKE</small><b>${fJ(Math.round(c.st*c.odd))}</b></div></div></div>`;
  return{html:ypPost({c:"t",ey:igDate(m.date)+" · Tahmin",ti:"Tahminim",hc:"mid",hero,ft:"Oran "+fO(c.odd)}),cap:`Tahminim hazır 🎟️ ${nmOf(m,"A")} – ${nmOf(m,"B")}\n${lg.map(l=>"• "+l.l+" ("+fO(l.odd)+")").join("\n")}\nOran ${fO(c.odd)} · ${fJ(c.st)} sikke → ${fJ(Math.round(c.st*c.odd))}\n${HT()} #tahmin`,name:"kuponum-"+m.date}}
function ypTuttu(m,cid){if(!isMember())return null;const L=betMine(m.id,"kazandi");const c=L.find(x=>x.id===cid)||L.slice().sort((a,b)=>(b.py-b.st)-(a.py-a.st))[0];if(!c)return null;const me=myPid();const nm=TRU(shortName(nameOf(me)));
  const hero=`<div class="yp-tut"><div class="yp-tikh">${ypAv(me,"","width:56px;height:56px")}<div data-b><b style="font-size:${ypFit(nm,28,200)}px">${esc(nm)}</b><small>${(c.legs||[]).length>1?"Kombine · "+c.legs.length+" seçim":"Tek tahmin"} · oran ${fO(c.odd)}</small></div><span class="yp-stamp" data-b>TUTTU</span></div>${ypLegs(c.legs||[],1)}
    <div class="yp-tutb" data-b><small>${fJ(c.st)} sikke oynadı, kazandı</small><b>+${fJ(c.py-c.st)}<i>sikke</i></b></div></div>`;
  return{html:ypPost({ey:igDate(m.date)+` · ${TRU(nmOf(m,"A"))} ${m.score_a}–${m.score_b} ${TRU(nmOf(m,"B"))}`,c:"t",ti:"Tahmin tuttu",hc:"mid",hero,ft:"Oran "+fO(c.odd)}),cap:`Tahmin tuttu! 🎉 ${fJ(c.st)} sikke → ${fJ(c.py)} sikke\n${(c.legs||[]).map(l=>"✅ "+l.l).join("\n")}\n${HT()} #tahmin`,name:"kupon-tuttu-"+m.date}}
function ypOran(m){if(!isMember())return null;const bd=BET.board[m.id];if(!bd){betLoad("board",m.id);return null}const mk=k=>bd.markets.find(x=>x.k===k);const so=mk("sonuc"),ar=mk("aralik");if(!so)return null;
  let fav=null;for(const p of bd.players||[])for(const o of p.o)if(o.k.startsWith("g2:")&&(!fav||o.odd<fav.odd))fav={p:p.p,odd:o.odd};
  const mx=ar?Math.max(...ar.o.map(o=>1/o.odd)):1;const t=matchTs(m);
  const hero=`<div class="yp-or"><div class="yp-or3">${so.o.map((o,i)=>`<div class="${["a","x","b"][i]}" data-b><small style="font-size:${ypFit(TRU(o.l),13,130,{w:700,fam:INF})}px">${esc(TRU(o.l))}</small><b>${fO(o.odd)}</b></div>`).join("")}</div>
    ${ar?`<div class="yp-orr" data-b><h4>TOPLAM GOL</h4>${ar.o.map(o=>`<div><span>${esc(o.l)}</span><i style="width:${Math.round((1/o.odd)/mx*220)}px"></i><b>${fO(o.odd)}</b></div>`).join("")}</div>`:""}
    ${fav&&P(fav.p)?`<div class="yp-orf" data-b>${ypAv(fav.p,"","width:48px;height:48px")}<span><small>GOLCÜ FAVORİSİ</small>${esc(shortName(nameOf(fav.p)))} · 2+ gol</span><b>${fO(fav.odd)}</b></div>`:""}</div>`;
  return{html:ypPost({ey:igDate(m.date)+(m.time?" · "+String(m.time).slice(0,5):""),c:"t",ti:"Maçın oranları",hc:"mid",hero,ft:"Kapanış "+new Date(t-BET_CLOSE).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})}),cap:`Maçın oranları 📊 ${nmOf(m,"A")} ${fO(so.o[0].odd)} · Berabere ${fO(so.o[1].odd)} · ${nmOf(m,"B")} ${fO(so.o[2].odd)}\nTahminini Yelek'te yap!\n${HT()} #tahmin`,name:"mac-oranlari-"+m.date}}
function ypKimne(m){if(!isMember())return null;const F=BET.feed;if(!F){betLoad("feed");return null}const C=F.rows.filter(c=>c.m===m.id);if(!C.length)return null;
  const so={"1":0,"X":0,"2":0};let sn=0;const cnt={};let jet=0;let brave=null;
  for(const c of C){jet+=c.st;if(!brave||c.odd>brave.odd)brave=c;for(const l of c.legs||[]){if(l.k==="sonuc"&&so[l.s]!=null){so[l.s]++;sn++}const key=l.l;(cnt[key]=cnt[key]||new Set()).add(c.p)}}
  const top=Object.entries(cnt).sort((a,b)=>b[1].size-a[1].size)[0];const pc=k=>sn?Math.round(so[k]/sn*100):0;
  const bar=sn?`<div class="yp-kn" data-b>${[["1","a",nmOf(m,"A")],["X","x","X"],["2","b",nmOf(m,"B")]].filter(([k])=>so[k]>0).map(([k,c,l])=>`<div class="${c}" style="flex:${so[k]}"><small>${esc(TRU(l.length>10?l.slice(0,9)+"…":l))}</small>%${pc(k)}</div>`).join("")}</div>`:"";
  const hero=`<div class="yp-kno">${bar}<div class="yp-knt" data-b><div><b>${C.length}</b><small>TAHMİN</small></div><div><b>${fJ(jet)}</b><small>SİKKE OYNANDI</small></div></div>
    ${top?`<div class="yp-knc" data-b><span><small>EN ÇOK OYNANAN</small><em style="font-size:${ypFit(top[0],16,300,{w:600,fam:INF})}px">${esc(top[0])}</em></span><b>${top[1].size} kişi</b></div>`:""}
    ${brave&&P(brave.p)?`<div class="yp-knc" data-b><span><small>EN CESUR TAHMİN</small><em>${esc(shortName(nameOf(brave.p)))} · ${esc(betCTitle(brave).length>26?((brave.legs||[]).length+"'li kombine"):betCTitle(brave))}</em></span><b>× ${fO(brave.odd)}</b></div>`:""}</div>`;
  return{html:ypPost({ey:igDate(m.date)+" · Tahmin",c:"t",ti:"Kim neye oynadı?",hc:"mid",hero,ft:"#tahmin"}),cap:`Kim neye oynadı? 🤔 ${C.length} tahmin, ${fJ(jet)} sikke\n${sn?`${nmOf(m,"A")} %${pc("1")} · X %${pc("X")} · ${nmOf(m,"B")} %${pc("2")}\n`:""}${HT()} #tahmin`,name:"kim-neye-oynadi-"+m.date}}
function ypTduel(){if(!isMember())return null;const me=myPid();const T=BET.tbl;if(!T){betLoad("tbl");return null}if(!BET.feed){betLoad("feed");return null}
  const R=betRank(T);const riv=betRival(R,me);if(!me||!riv)return null;const d=betDuelData(me,riv);if(!d)return null;
  const side=(p,v,w,c)=>{const nm=TRU(shortName(nameOf(p)));return `<div class="${c}" data-b>${ypAv(p,"","width:120px;height:120px")}<b style="font-size:${ypFit(nm,30,200)}px">${esc(nm)}</b><em class="${v>0?"pos":v<0?"neg":""}">${v>0?"+":""}${fJ(v)}</em><small>son maç ${w>0?"+":""}${fJ(w)}</small></div>`};
  const hero=`<div class="yp-du">${side(me,d.a,d.wa,"a")}<span class="vs">VS</span>${side(riv,d.b,d.wb,"b")}</div>`;
  const lead=d.a===d.b?"Berabere":(d.a>d.b?shortName(nameOf(me)):shortName(nameOf(riv)))+" önde";
  return{html:ypPost({ey:T.season+". Sezon"+" · Tahmin",ti:"Tahmin düellosu",hc:"mid",hero,ft:lead}),cap:`Tahmin düellosu ⚔️ ${nameOf(me)} ${d.a>0?"+":""}${fJ(d.a)} – ${nameOf(riv)} ${d.b>0?"+":""}${fJ(d.b)}\n${HT()} #tahmin`,name:"tahmin-duellosu"}}
function ypTtab(){if(!isMember())return null;const T=BET.tbl;if(!T){betLoad("tbl");return null}const L=betRankW(T).slice(0,6);if(!L.length)return null;
  const hero=`<div class="yp-tt">${L.map((r,i)=>`<div class="${i?"":"f"}" data-b><b class="k">${i+1}</b>${ypAv(r.p,"","width:44px;height:44px")}<span><em style="font-size:${ypFit(TRU(shortName(nameOf(r.p))),17,200,{w:700,fam:INF})}px">${esc(shortName(nameOf(r.p)))}</em><small>${r.won}/${r.n} tuttu</small></span><b class="v ${r.net>0?"pos":r.net<0?"neg":""}">${r.net>0?"+":""}${fJ(r.net)}<i>sikke</i></b></div>`).join("")}</div>`;
  return{html:ypPost({c:"t",ey:betWkLabel(T.wk)+" · Tahmin",ti:"Haftanın tahmin tablosu",hc:"mid",hero,ft:"Her hafta 5.000 sikkeyle yeni yarış"}),cap:`Haftanın tahmin tablosu 📈\n${L.map((r,i)=>(i+1)+". "+nameOf(r.p)+" "+(r.net>0?"+":"")+fJ(r.net)).join("\n")}\n${HT()} #tahmin`,name:"tahmin-tablosu"}}
// paylaşım: haftanın tahmini ve tahmin kralı
function ypTkup(m){if(!isMember())return null;const W=BET.week[m.id];if(!W){betLoad("week",m.id);return null}const c=(W.rows||[])[0];if(!c||!P(c.p))return null;
  const L=c.legs||[];const nm=TRU(nameOf(c.p));
  const hero=`<div class="yp-tk"><div class="yp-tkh" data-b>${ypAv(c.p,"","width:76px;height:76px")}<div><b style="font-size:${ypFit(nm,34,330)}px">${esc(nm)}</b><small>${L.length>1?"Kombine · "+L.length+" seçim":"Tek tahmin"} · oran ${fO(c.odd)}</small></div></div>
  <ul class="yp-tkl">${L.map(l=>`<li data-b><span style="font-size:${ypFit(l.l,16,370,{w:600,fam:INF})}px">${esc(l.l)}</span><b>${fO(l.odd)}</b></li>`).join("")}</ul>
  <div class="yp-tkf" data-b><span>${fJ(c.st)} sikke oynadı</span><b>+${fJ(c.py-c.st)}</b><small>sikke kazandı</small></div></div>`;
  const html=ypPost({ey:igDate(m.date)+" · Tahmin",c:"t",ti:"Haftanın tahmini",wk:igWeek(m),hc:"mid",hero,ft:W.n?`${W.n} tahminden ${W.won} tanesi tuttu`:"#tahmin"});
  return{html,cap:`Haftanın tahmini: ${nameOf(c.p)} ${fJ(c.st)} sikkeyle ${fJ(c.py)} sikke aldı 🎯\n${L.map(l=>"• "+l.l).join("\n")}\n${HT()} #halısaha`,name:"haftanin-kuponu-"+m.date}}
function ypTkral(){if(!isMember())return null;const T=BET.tbl;if(!T){betLoad("tbl");return null}
  let L=betRank(T).slice(0,3),sz=T.season;if(!L.length){const K=skralSon();if(K){L=(K.top||[]).filter(r=>P(r.p)).slice(0,3);sz=K.s}}if(!L.length)return null;
  const html=ypPost({c:"t",ey:sz+". Sezon"+" · Tahmin",ti:"Sezonun tahmin kralı",hero:ypPod(L.map(r=>({id:r.p,v:(r.net>0?"+":"")+fJ(r.net),l:"Sikke"}))),ft:"#tahminkralı"});
  return{html,cap:`Tahmin kralı yarışı 🎯\n${L.map((r,i)=>(i+1)+". "+nameOf(r.p)+" "+(r.net>0?"+":"")+fJ(r.net)+" sikke").join("\n")}\n${HT()} #halısaha`,name:"tahmin-krali"}}
function ypDuel(m){const grp=id=>grpIn(m,id)||cardGrp(P(id));// o maç durduğu yerin grubu
  const best=(k,g)=>plOf(m,k).filter(id=>P(id)&&!P(id).guest&&grp(id)===g).sort((a,b)=>ovrOf(b)-ovrOf(a))[0];
  const R=[["DF","Savunma"],["OS","Oyun kurucu"],["FV","Hücum"]].map(([g,l])=>[l,best("A",g),best("B",g)]).filter(r=>r[1]&&r[2]);if(!R.length)return null;
  const side=(id,t,r,up)=>{const n=TRU(ypSn(id));return `<div class="yp-dqs${r?" yp-r":""}">${ypAv(id,t,"width:64px;height:64px")}<div class="yp-dqt"><b style="font-size:${ypFit(n,24,104,{ls:.04})}px">${esc(n)}</b><em class="${up?"yp-up":""}">${ovrOf(id)}</em></div></div>`};
  const na=TRU(nmOf(m,"A")),nb=TRU(nmOf(m,"B"));
  const hero=`<div class="yp-dq"><div class="yp-dqh" data-b><span class="yp-ta" style="font-size:${ypFit(na,15,176,{ls:.08})}px">${esc(na)}</span><span class="yp-tb" style="font-size:${ypFit(nb,15,176,{ls:.08})}px">${esc(nb)}</span></div>${R.map(([l,a,b])=>`<div class="yp-dqr" data-b>${side(a,"ta",0,ovrOf(a)>ovrOf(b))}<span class="yp-dqm">${esc(TRU(l))}</span>${side(b,"tb",1,ovrOf(b)>ovrOf(a))}</div>`).join("")}</div>`;
  const html=ypPost({ey:hkWhen(m)+" · Sizce kim fark yaratır?",ti:"Kritik eşleşmeler",wk:ypWkN(m),hc:"mid",hero,ft:nmOf(m,"A")+" – "+nmOf(m,"B")});
  return{html,cap:`Kritik eşleşmeler ⚔️\n${R.map(([l,a,b])=>l+": "+nameOf(a)+" vs "+nameOf(b)).join("\n")}\n${hkWhen(m)} · Sizce kim fark yaratır?\n${HT()} #halısaha`,name:"kritik-esleme-"+m.date}}
function ypOut(){const L=S.players.filter(p=>!p.guest&&!p.archived&&UNAVAIL.includes(stOf(p)));if(!L.length)return null;const sh=L.slice(0,6),n=sh.length,big=n<=3,cw=(476-20)/Math.min(n,3);
  const ready=S.players.filter(p=>!p.guest&&!p.archived&&!UNAVAIL.includes(stOf(p))).length;
  const cell=p=>{const X=STATUS[stOf(p)];const u=p.status?.until;const d=u?"Dönüş "+fmtShort(u):["izinli","yogun"].includes(stOf(p))?"Bu hafta yok":"Dönüş belirsiz";const nm=TRU(shortName(p.name));
    return `<div data-b>${ypAv(p.id,big?"XL":"L")}<div class="yp-nm" style="margin-top:10px;font-size:${ypFit(nm,big?24:20,cw-8,{ls:.05})}px">${esc(nm)}</div><div style="margin-top:8px">${ypTag(X.label,cw)}</div><div class="yp-lbl" style="margin-top:8px;font-size:${ypFit(TRU(d),11,cw-8,{w:700,fam:INF,ls:.16})}px">${esc(TRU(d))}</div></div>`};
  const html=ypPost({c:"r",ey:"Bu hafta kenarda",ti:"Kadro dışı",wk:ypWkN(hkNextAny()),hc:"mid",hero:`<div class="yp-grid" style="--n:${Math.min(n,3)}">${sh.map(cell).join("")}</div>`,
    pn:ypSts([[String(L.length),"Oyuncu kenarda",1],[String(ready),"Hazır oyuncu"],[ypDay(),"Sıradaki maç"]]),ft:"Geçmiş olsun"});
  return{html,cap:`Bu hafta kadroda olmayanlar 🚑\n${L.map(p=>p.name+" ("+STATUS[stOf(p)].label.toLowerCase()+")").join("\n")}\nGeçmiş olsun! 💜\n${HT()} #halısaha`,name:"kadro-disi"}}

/* ================= maç ================= */
function ypScore(m){const inf=S.mInfo[m.id]||{pts:{}};const a=+m.score_a||0,b=+m.score_b||0;const nA=nmOf(m,"A"),nB=nmOf(m,"B");
  const tm=k=>{const cid=k==="A"?m.cap_a:m.cap_b;const ok=cid&&P(cid);const nm=TRU(nmOf(m,k));const kp="KPT · "+TRU(ypSn(cid));
    return `<div class="yp-tm" data-b>${ok?ypAv(cid,"XL "+(k==="A"?"ta":"tb")):`<div class="yp-crw">${ypCr(m,k,100)}</div>`}<b style="font-size:${ypFit(nm,20,150,{ls:.07})}px">${esc(nm)}</b>${ok?`<small style="font-size:${ypFit(kp,10,150,{w:700,fam:INF,ls:.14})}px">${esc(kp)}</small>`:""}</div>`};
  let sp=112;while(sp>40&&ypW(String(a),sp)+ypW(String(b),sp)+44>150)sp-=2;
  const sc=k=>plOf(m,k).map(id=>[id,+(m.stats||{})[id]?.g||0]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]);
  const chips=L=>`<div class="yp-chips">${L.slice(0,5).map(([id,g])=>{const t=TRU(ypSn(id));return `<span style="font-size:${ypFit(t+(g>1?" ×"+g:""),14,210,{ls:.06})}px">${esc(t)}${g>1?`<i>×${g}</i>`:""}</span>`}).join("")}${L.length>5?`<span>+${L.length-5}</span>`:""}${L.length?"":"<span>–</span>"}</div>`;
  const hd=a===b?"Berabere":(Math.abs(a-b)>=4?(a>b?nA:nB)+" fark attı":(a>b?nA:nB)+" kazandı");const mo=inf.motm,r=mo&&inf.pts[mo];
  const lb=k=>`<div class="yp-lbl" style="font-size:${ypFit(TRU(nmOf(m,k))+" GOL",11,226,{w:700,fam:INF,ls:.16})}px">${esc(TRU(nmOf(m,k)))} GOL</div>`;
  const mt=mo?"MAÇIN ADAMI · "+TRU(ypSn(mo))+(r?" · "+fN(r.pts):""):"";const ks=cupSonuc(m);const kt=ks?TRU("Kupa "+ks.rn+(ks.t?" · "+ks.t:"")):"";
  const pn=`<div class="yp-two"><div>${lb("A")}${chips(sc("A"))}</div><div>${lb("B")}${chips(sc("B"))}</div></div>${mo?`<div class="yp-mini">${sIcon("yildiz","gold",28,-10)}<span style="font-size:${ypFit(mt,15,400,{ls:.06})}px">${esc(mt)}</span></div>`:""}${kt?`<div class="yp-mini yp-kup">${sIcon("kupa","gold",26,-6)}<span style="font-size:${ypFit(kt,15,400,{ls:.06})}px">${esc(kt)}</span></div>`:""}`;
  const html=ypPost({pal:"yesil",ey:igDate(m.date)+(ks?" · Yelek Kupası · "+ks.rn:" · Maç sonucu"),ti:hd,wk:igWeek(m),hc:"mid",hero:`<div class="yp-sb">${tm("A")}<div class="yp-sc" data-b style="font-size:${sp}px"><span>${a}</span><em></em><span>${b}</span></div>${tm("B")}</div>`,pn,ft:S.settings.field_name||"#halısaha"});
  const gl=[...sc("A"),...sc("B")].map(([id,g])=>shortName(nameOf(id))+(g>1?" "+g:"")).join(" · ");
  return{html,cap:`${igDate(m.date)} · ${nA} ${a}–${b} ${nB} ${a===b?"🤝":"🔥"}\n${ks&&ks.t?"🏆 Kupa "+ks.rn+": "+ks.nm+" tur atladı"+(ks.how==="pen."?" (penaltılarla)":ks.how?" (hükmen)":"")+"\n":""}${mo?nameOf(mo)+" maçın adamı ⭐\n":""}${gl?"⚽ "+gl+"\n":""}${HT()} #halısaha #yelek`,name:"mac-sonucu-"+m.date}}
const ypMG=(m,id)=>{const s=(m.stats||{})[id]||{};return{g:+s.g||0,a:+s.a||0}};
function ypMotm(m){const inf=S.mInfo[m.id]||{pts:{}};const id=inf.motm;if(!id)return null;const r=inf.pts[id];const{g,a}=ypMG(m,id);
  const html=ypPerson({id,f:{ey:hkMatchFt(m),ti:"Maçın adamı",...ypScW(m),ft:"#maçınadamı"},bdg:[r?fN(r.pts):"–","Not"],sts:[[String(g),"Gol",1],[String(a),"Asist"],[epIn(m,id)||eposOf(P(id)),"Mevki"]]});
  return{html,cap:`Maçın adamı: ${nameOf(id)} ⭐\n${igDate(m.date)} · ${nmOf(m,"A")} ${m.score_a}–${m.score_b} ${nmOf(m,"B")}${r?" · not "+fN(r.pts):""}\n${HT()} #maçınadamı #halısaha`,name:"macin-adami-"+m.date}}
function ypTotw(m){const inf=S.mInfo[m.id]||{pts:{}};const T=inf.totw||[];if(!T.length)return null;const fk=T.form||"2-3-1",sl=T.slot||{};const z=YZ1,H=ypH();
  const rows={KL:[],DF:[],OS:[],FV:[]};T.forEach(id=>{const r=sl[id]||inf.pts[id]?.role||"OS";(rows[r]||rows.OS).push(id)});const Y={KL:7,DF:30,OS:56,FV:83};const toks=[];
  for(const r of["KL","DF","OS","FV"])rows[r].forEach((id,i,L)=>{const x=(i+1)/(L.length+1)*100,fy=(Y[r]-7)/78,k=plOf(m,"A").includes(id)?"A":"B";const v=inf.pts[id]?.pts;const mo=inf.motm===id;
    toks.push({id,x:z.w/2+4+x/100*(476-z.w-8),y:H-z.h/2-(H-z.h)*fy,y0:0,y1:H,t:k==="A"?"ta":"tb",n:ypSn(id),c:fN(v),cc:mo?"mo":v>=8?"hi":v<6.5?"lo":""})});
  ypPlace(toks,476,z.w,z.h,[]);
  const html=ypPost({ey:igDate(m.date)+" · En iyi yedi",ti:"Haftanın takımı",wk:fk,hc:"top",hero:ypPitch(H,false)+toks.map(t=>ypTok(t,z)).join(""),ft:igWeek(m)||"#haftanıntakımı"});
  const by=r=>rows[r].map(id=>shortName(nameOf(id))+" "+fN(inf.pts[id]?.pts)).join(", ");
  return{html,cap:`Haftanın takımı · ${igDate(m.date)} · ${fk} 🟩\n🧤 ${by("KL")}\n🛡️ ${by("DF")}\n🎯 ${by("OS")}\n⚡ ${by("FV")}\n${HT()} #haftanıntakımı #halısaha`,name:"haftanin-takimi-"+m.date}}
function ypData(m){if(!trkHas(m))return null;const B=trkBest(m).filter(o=>["km","hiz","pas","tk"].includes(o.k));if(!B.length)return null;
  const U={km:"KM",hiz:"KM/S",pas:"PAS",tk:""};const tile=o=>{const v=fTrk(o.k,o.v);const nm=TRU(ypSn(o.id));return `<div class="yp-dt" data-b><small>${esc(TRU(o.l))}</small><div class="yp-dtr">${ypAv(o.id,plOf(m,"A").includes(o.id)?"ta":"tb","width:46px;height:46px;margin:0")}<b style="font-size:${ypFit(v+" "+U[o.k],34,150)}px">${esc(v)}<em>${U[o.k]}</em></b></div><span style="font-size:${ypFit(nm,15,190,{ls:.06})}px">${esc(nm)}</span></div>`};
  const rows=[["km","Koşu (km)"],["pas","Pas"],["isa","Pas isabeti"],["spr","Sprint"],["tk","Top kapma"]].map(([k,l])=>{const a=trkSum(m,"A",k),b=trkSum(m,"B",k);return a==null&&b==null?null:[l,fTrk(k,a),fTrk(k,b),a||0,b||0]}).filter(Boolean).slice(0,4);
  const hero=`<div class="yp-col"><div class="yp-grid" style="--n:2;gap:10px">${B.map(tile).join("")}</div>${rows.length?`<div data-b>${ypCmp(nmOf(m,"A"),nmOf(m,"B"),rows)}</div>`:""}</div>`;
  const html=ypPost({ey:igDate(m.date)+" · Akıllı Saha verileri",ti:"Maçın verileri",...ypScW(m),hc:"mid",hero,ft:igWeek(m)||"#halısaha"});
  return{html,cap:`Maçın verileri · ${igDate(m.date)} 📊\n${B.map(o=>o.l+": "+nameOf(o.id)+" "+fTrk(o.k,o.v)+(o.k==="km"?" km":o.k==="hiz"?" km/s":"")).join("\n")}\nVeriler: Akıllı Saha\n${HT()} #halısaha`,name:"macin-verileri-"+m.date}}
function ypGoal(m){const inf=S.mInfo[m.id]||{pts:{}};const id=inf.gol;if(!id)return null;const{g}=ypMG(m,id);const F=fin().filter(x=>+x.season===+m.season);const sg=ypSG(id,F);
  const as=[...new Set((m.links||[]).filter(x=>x&&x.g===id&&x.a&&P(x.a)).map(x=>x.a))];
  const html=ypPerson({id,f:{ey:hkMatchFt(m),ti:"Haftanın golü",...ypScW(m),bg:YP_NET,ft:"#haftanıngolü"},bdg:[String(sg||g||1),"Sezonda"],sts:[[String(g||1),"Bu maçta gol",1],[String(sg||g||1),"Sezonda gol"],[as.length?ypSn(as[0]):"–","Asist"]]});
  return{html,cap:`Haftanın golü ${nameOf(id)}'den ⚽🔥\n${igDate(m.date)}${as.length?"\nAsist: "+as.map(nameOf).join(", "):""}\n${HT()} #haftanıngolü #halısaha`,name:"haftanin-golu-"+m.date}}
function ypFiy(m){const inf=S.mInfo[m.id]||{pts:{}};const id=inf.fiy;if(!id)return null;const r=inf.pts[id];
  const html=ypPerson({id,f:{c:"r",ey:hkMatchFt(m),ti:"Haftanın fiyaskosu",...ypScW(m),ft:"Gelecek hafta telafi"},sts:[[r?fN(r.pts):"–","Maç notu",1],[String(S.stats[id]?.fiy||1),"Sezonda fiyasko"],[ypDay(),"Rövanş"]]});
  return{html,cap:`Haftanın fiyaskosu… ${nameOf(id)} 🙈\nGelecek hafta rövanş var!\n${HT()} #fiyasko #halısaha`,name:"fiyasko-"+m.date}}

/* ================= oyuncu ================= */
const ypFc=(p,tag)=>`<div class="yp-fcw" data-b>${ypKart(p.id,"height:336px;max-height:336px")}${tag?`<span class="yp-fct">${ypTag(tag,110)}</span>`:""}</div>`;
function ypCard(p){const{yr,F}=hkSeason();let g=0,a=0,n=0,mo=0;F.forEach(m=>{const r=S.mInfo[m.id]?.pts?.[p.id];if(r){n++;g+=r.g||0;a+=r.a||0}if(S.mInfo[m.id]?.motm===p.id)mo++});
  const lt=ligTable(F);const li=lt.findIndex(x=>x.id===p.id);const age=ageOf(p);
  const ch=[n+" maç",g?g+" gol":"",a?a+" asist":"",mo?mo+" kez maçın adamı":""].filter(Boolean);
  const html=ypPost({ey:yr+". Sezon",ti:"Kartını tanı",hc:"mid",hero:ypFc(p),pn:ypSts([[fM(mvOf(p.id)),"Piyasa değeri",1],[age!=null?String(age):"–","Yaş"],[li>=0?(li+1)+".":"–","Lig sırası"]])+`<div class="yp-chips">${ch.map(t=>`<span>${esc(TRU(t))}</span>`).join("")}</div>`,ft:"#yelek"});
  return{html,cap:`Kartını tanı: ${p.name} 🃏\n${ovrOf(p.id)} reyting · ${fM(mvOf(p.id))}\n${HT()} #halısaha #yelek`,name:"kart-"+p.name}}
function ypValue(p){const m=mvInfo(p.id);if(!m)return null;const d=m.prev!=null?Math.round((m.v-m.prev)*10)/10:0;const up=d>0,dn=d<0;const c=up?"g":dn?"r":"";
  const V=(S.stats[p.id]?.series||[]).slice(-10);const sp=ypSpark(V,230,120,"#D9FF4A");
  const right=`<div class="yp-side2" data-b>${d?ypTag((up?"▲ ":"▼ ")+fM(Math.abs(d)),230):ypTag(fM(m.v),230)}${sp?`<div style="margin-top:12px">${sp}</div><div class="yp-lbl" style="margin-top:6px">REYTİNG · SON ${V.length} MAÇ</div>`:""}</div>`;
  const html=ypPost({c,ey:"Transfer piyasası",ti:up?"Değeri arttı":dn?"Değeri düştü":"Piyasa değeri",wk:igWeek(lastFinM()),hero:`<div class="yp-row">${ypCut(p.id,"max-height:280px")}${right}</div>`,
    pn:ypBig(p.name,ageOf(p))+ypSts([[fM(m.v),"Piyasa değeri",1],[d?(up?"+":"−")+fM(Math.abs(d)):"–","Son değişim"],[String(ovrOf(p.id)),"Reyting"]]),ft:"#transfer"});
  return{html,cap:`${p.name} · ${fM(m.v)}${d?` (${up?"▲":"▼"} ${fM(Math.abs(d))})`:""} 📈\n${HT()} #transfer #halısaha`,name:"deger-"+p.name}}
function ypStreak(p){const st=S.stats[p.id]?.streak;if(!st)return null;const num=(String(st.t).match(/\d+/)||[])[0];
  const H=(S.stats[p.id]?.hist||[]).filter(h=>h.r).slice(-5);
  const frm=H.length?`<div class="yp-lbl" style="margin-top:14px">SON ${H.length} MAÇ NOTU</div><div class="yp-frm">${H.map(h=>`<div class="${h.r.pts>=8?"yp-hi":h.r.pts<6.5?"yp-lo":""}">${fN(h.r.pts)}</div>`).join("")}</div>`:"";
  const html=ypPerson({id:p.id,f:{c:st.hot?"":"r",ey:"Form grafiği",ti:st.hot?"Seri sürüyor":"Kötü seri",wk:igWeek(lastFinM()),ft:"#halısaha"},bdg:num?[num,"Maçtır"]:[String(ovrOf(p.id)),"Reyting"],pre:`<div class="yp-pre">${ypTag(st.t)}</div>`,post:frm});
  return{html,cap:`${p.name}: ${st.t} ${st.hot?"🔥":"🥶"}\n${HT()} #halısaha`,name:"seri-"+p.name}}
function ypBadges(p){const B=(S.stats[p.id]?.badges||[]).filter(b=>!b.shame);if(!B.length)return null;const b4=B.slice(0,4);const cw=(476-10)/2-24-46-12;
  const meds=`<div class="yp-meds">${b4.map(b=>`<div class="yp-med">${rzMed(b.t,"rzp")}<div><b style="font-size:${ypFit(TRU(b.t),18,cw,{ls:.04})}px">${esc(TRU(b.t))}</b><small>${esc(b.d)}</small></div></div>`).join("")}</div>`;
  const html=ypPost({ey:curYr()+". Sezon",ti:"Rozetler",wk:B.length+" rozet",hero:ypCut(p.id),pn:ypBig(p.name,ageOf(p))+meds,ft:"#halısaha"});
  return{html,cap:`${p.name}'in rozetleri 🏅\n${B.map(b=>b.t+" ("+b.d+")").join("\n")}\n${HT()} #halısaha`,name:"rozetler-"+p.name}}
function ypCaptain(p){const L=fin().filter(m=>m.cap_a===p.id||m.cap_b===p.id);if(!L.length)return null;const o={G:0,B:0,M:0};
  L.forEach(m=>{const k=m.cap_a===p.id?"A":"B";const my=k==="A"?+m.score_a:+m.score_b,op=k==="A"?+m.score_b:+m.score_a;o[my>op?"G":my<op?"M":"B"]++});
  const html=ypPerson({id:p.id,f:{ey:"Kaptanlık karnesi",ti:"Kaptan",wk:L.length+" maç",ft:"#kaptan"},heroPre:`<div class="yp-tl">${ypRing(o.G/L.length,"%"+Math.round(o.G/L.length*100),"Galibiyet",YAC[""],110)}</div>`,bdg:["C","Kaptan"],sts:[[String(o.G),"Galibiyet",1],[String(o.B),"Beraberlik"],[String(o.M),"Mağlubiyet"]]});
  return{html,cap:`Kaptan ${p.name} © ${L.length} maçta ${o.G}G ${o.B}B ${o.M}M\n${HT()} #halısaha`,name:"kaptan-"+p.name}}
function ypStatus(p){const st=stOf(p);if(st==="hazir"||st==="belirsiz")return null;const X=STATUS[st];const hd={sakat:"Sakatlandı",hasta:"Hasta",izinli:"İzinde",yogun:"İş yoğun"}[st]||X.label;
  const ic=["sakat","hasta"].includes(st)?`<svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" style="display:block;margin:0 auto 4px"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="#ffffff"/></svg>`:`<svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" style="display:block;margin:0 auto 4px"><circle cx="12" cy="12" r="9" fill="none" stroke="#ffffff" stroke-width="2.4"/><path d="M12 7v5l3 3" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const html=ypPerson({id:p.id,f:{c:"r",ey:"Kadro haberi",ti:hd,ft:"Geçmiş olsun"},bdg:[" ",X.flag||X.label],bdgIc:ic,sts:[[p.status?.until?fmtShort(p.status.until):"Belirsiz","Dönüş",1],[String(ovrOf(p.id)),"Reyting"],[fM(mvOf(p.id)),"Piyasa değeri"]]});
  return{html,cap:`${p.name} · ${X.label.toLowerCase()}${p.status?.until?", "+fmtShort(p.status.until)+"'e kadar yok":""} 🚑\nGeçmiş olsun! 💜\n${HT()} #halısaha`,name:"durum-"+p.name}}
function ypH2H(p,q){if(!q||q.id===p.id)return null;const{yr,F}=hkSeason();
  const agg=id=>{let n=0,g=0,a=0,s=0;F.forEach(m=>{const r=S.mInfo[m.id]?.pts?.[id];if(r){n++;g+=r.g||0;a+=r.a||0;s+=r.pts}});return{n,g,a,av:n?s/n:null}};const A=agg(p.id),B=agg(q.id);
  const html=ypPost({ey:yr+". Sezon"+" · Kim daha iyi?",ti:"Kafa kafaya",hero:`<div class="yp-duo">${ypCut(p.id)}<div class="yp-vs" data-b>VS</div>${ypCut(q.id)}</div>`,
    pn:ypCmp(ypSn(p.id),ypSn(q.id),[["Reyting",String(ovrOf(p.id)),String(ovrOf(q.id))],["Değer",fM(mvOf(p.id)),fM(mvOf(q.id)),mvOf(p.id),mvOf(q.id)],["Gol",String(A.g),String(B.g)],["Asist",String(A.a),String(B.a)],["Not ort.",fN(A.av),fN(B.av),A.av??0,B.av??0]]),ft:"Yorumlara yaz"});
  return{html,cap:`Kafa kafaya ⚔️ ${p.name} mi ${q.name} mi?\nYorumlara yaz 👇\n${HT()} #halısaha`,name:"kafa-kafaya"}}
/* Yelek Kupası paylaşımları (D3: Paylaş › Kupa) */
function ypKura(){const c=CUP();if(!c)return null;const nx=cupNext(c);const om=openMatch();const cur=om&&cupOfMid(c,om.id);const r0=(cur||nx||{r:4}).r;
  const L=c.order.map(id=>cupN(c,id)).filter(n=>n&&n.r===r0);if(!L.length)return null;
  const nm=(n,k)=>{const p=cupSide(c,n,k);return p?TRU(ypSn(p)):TRU(cupAd(c,n,k))};
  const rh=Math.min(58,Math.floor(470/L.length)-6),av=rh-16;
  const row=n=>{const wk=cupWinK(c,n.id),a=cupSide(c,n,"a"),b=cupSide(c,n,"b");const no=c.order.indexOf(n.id)+1;const ta=nm(n,"a"),tb=nm(n,"b");
    return `<div class="yp-kr" style="height:${rh}px"><b class="yp-krn">${no}</b>${a?ypAv(a,"",`width:${av}px;height:${av}px`):"<i></i>"}<span class="yp-kra${wk==="a"?" w":wk==="b"?" l":""}" style="font-size:${ypFit(ta,22,150,{ls:.03})}px">${esc(ta)}</span><em>–</em><span class="yp-krb${wk==="b"?" w":wk==="a"?" l":""}" style="font-size:${ypFit(tb,22,150,{ls:.03})}px">${esc(tb)}</span>${b?ypAv(b,"",`width:${av}px;height:${av}px`):"<i></i>"}</div>`};
  const bw=r0===2&&cupWin(c,c.bye);const ilk=r0===1&&!c.order.some(id=>cupWinK(c,id));
  const html=ypPost({ey:"Yelek Kupası · "+c.season+". Sezon",ti:ilk?"Kura çekildi":CUP_RN[r0]+" eşleşmeleri",wk:CUP_RN[r0],hc:"top",hero:`<div class="yp-kl" data-b>${L.map(row).join("")}</div>`,ft:bw?"Bay: "+ypSn(bw)+" · doğrudan yarı finalde":"Numara: kaçıncı kupa haftası"});
  return{html,cap:`🏆 Yelek Kupası · ${ilk?"kura çekildi":CUP_RN[r0]}\n${L.map(n=>{const t=k=>{const p=cupSide(c,n,k);return p?shortName(nameOf(p)):cupAd(c,n,k)};return(c.order.indexOf(n.id)+1)+". hafta: "+t("a")+" – "+t("b")}).join("\n")}\n${HT()} #halısaha`,name:"kupa-eslesmeler"}}
function ypKmac(fnl){const c=CUP();if(!c)return null;let n;if(fnl)n=cupN(c,"f");else{const om=openMatch();n=(om&&cupOfMid(c,om.id))||cupNext(c)}
  if(!n)return null;const a=cupSide(c,n,"a"),b=cupSide(c,n,"b");if(!a||!b)return null;const m=cupMatch(c,n.id);
  const ta=TRU(cupTakim(a)),tb=TRU(cupTakim(b));const fin=n.r===4;
  const kol=(id,t)=>`<div class="yp-kkol">${ypCut(id,"height:236px;max-height:236px")}<div class="yp-kkt" data-b><div class="yp-lbl">KAPTAN</div><div class="yp-big" style="font-size:${ypFit(TRU(ypSn(id)),34,196,{ls:.01})}px">${esc(TRU(ypSn(id)))}</div><div class="yp-lbl" style="font-size:${ypFit(t,12,196,{w:700,fam:INF,ls:.14})}px">${esc(t)}</div></div></div>`;
  const ws=cupWin(c,n.id);
  const html=ypPost({hc:"mid",ey:"Yelek Kupası · "+CUP_RN[n.r]+(m?" · "+igDate(m.date):""),ti:ws?ypSn(ws)+" tur atladı":fin?"Kupa finali":"Bu haftanın kupa maçı",wk:m?ypWkN(m):"",hero:`<div class="yp-kduo">${kol(a,ta)}<div class="yp-vs" data-b>VS</div>${kol(b,tb)}</div>`,ft:"Berabere biterse penaltılar"});
  return{html,cap:`🏆 Yelek Kupası · ${CUP_RN[n.r]}${m?" · "+hkWhen(m):""}\n${cupTakim(a)} – ${cupTakim(b)}\n${fin?"Kupayı kim kaldırır?":"Kim tur atlar?"} 👇\n${HT()} #halısaha`,name:fin?"kupa-finali":"kupa-maci"}}
// kupa finali: şampiyon, finaldeki rakip, final skoru (şampiyonun gözünden), kupada oynadığı tur sayısı
function cupFinal(c){const w=c&&cupWin(c,"f");if(!w)return null;const n=cupN(c,"f");const k=cupSide(c,n,"a")===w?"a":"b";const o=cupSide(c,n,k==="a"?"b":"a");
  const fm=cupMatch(c,"f"),r=c.res.f||{};const sa=r.sa||"A",my=k==="a"?sa:(sa==="A"?"B":"A");
  const fs=r.hk?"Hükmen":fm&&fm.score_a!=null?(my==="A"?+fm.score_a+"–"+(+fm.score_b):+fm.score_b+"–"+(+fm.score_a))+(+fm.score_a===+fm.score_b?" pen.":""):"–";
  return{w,o,fs,n:c.nodes.filter(x=>cupSide(c,x,"a")===w||cupSide(c,x,"b")===w).length}}
function ypKsamp(){const c=CUP();const F=cupFinal(c);if(!F)return null;const{w,fs}=F;
  const html=ypPost({ey:"Yelek Kupası · "+c.season+". Sezon",ti:"Kupa şampiyonu",wk:"Final",hero:ypCut(w),pn:ypBig(nameOf(w))+ypSts([[String(F.n),"Kupa maçı"],[fs,"Final"],[c.season+".","Sezon"]]),ft:"#halısaha"});
  return{html,cap:`🏆 Yelek Kupası şampiyonu: ${nameOf(w)}!\n${c.season}. Sezon · final ${fs}\n${HT()} #halısaha`,name:"kupa-sampiyonu"}}
/* düello ve oylama paylaşımları */
// paylaşılabilir düellolar: kabul edilmiş olanlar, önce benimkiler
function duPmL(m,res){if(typeof DU==="undefined"||!isMember())return[];duLoad();const me=myPid(),pl=plAll(m);return (DU.rows||[]).filter(d=>d.m===m.id&&d.s==="kabul"&&pl.includes(d.a)&&pl.includes(d.b)&&(!res||duRes(m,d,d.a))).sort((x,y)=>((y.a===me||y.b===me)?1:0)-((x.a===me||x.b===me)?1:0)||x.id-y.id)}
const duPmPick=(L,did)=>L.find(d=>String(d.id)===String(did))||L[0];
const duWin=(m,d)=>{const r=duRes(m,d,d.a);return !r?undefined:r.r==="G"?d.a:r.r==="M"?d.b:null};
// düello görselleri: iddia konuşma balonunda, meydan okuyan altında, rakip en altta
function ypDuBub(d,o){const q=TRU(duK(d.k)+".");const fs=q.length<=23?64:q.length<=31?54:46;const nm=id=>TRU(ypSn(id));
  return `<div class="yp-dub"><div class="yp-dubb" data-b style="font-size:${fs}px">${esc(q)}</div>
    <div class="yp-dusp" data-b>${pFace(d.a,"yp-duf")}<span><b style="font-size:${ypFit(nm(d.a),36,340,{})}px">${esc(nm(d.a))}</b><small>${o.sub}</small></span></div>
    ${o.res?`<div class="yp-dures" data-b><i class="${o.res[2]}">${esc(TRU(o.res[0]))}</i>${o.res[1]?`<b>${esc(o.res[1])}</b>`:""}</div>`:""}
    <div class="yp-duto" data-b>${pFace(d.b,"yp-duf")}<span><small>${o.lab}</small><b style="font-size:${ypFit(nm(d.b),28,o.em?230:340,{})}px">${esc(nm(d.b))}</b></span>${o.em?`<em>${esc(TRU(o.em))}</em>`:""}</div></div>`}
function ypDuello(m,did){const L=duPmL(m,true);if(!L.length)return null;const d=duPmPick(L,did);const r=duRes(m,d,d.a);
  const win=duWin(m,d);const fx=v=>duNum(d,v)+"";const sc=r.x!=null&&r.y!=null?fx(r.x)+" – "+fx(r.y):(r.x!=null?fx(r.x):r.y!=null?fx(r.y):"")+(d.k==="kl2"||d.k==="kl0"?" gol":"");
  const html=ypPost({c:"dz",ey:"Düello sonucu · "+fmtShort(m.date),ti:duT(d.k),hc:"mid",hero:ypDuBub(d,{sub:"demişti",lab:"RAKİP",res:[win===d.a?"Dedi, yaptı":win===d.b?"Dedi, yapamadı":"Berabere",sc,win===d.a?"w":win===d.b?"l":"e"],em:win===d.b?"Haklı çıktı":""}),ft:"Saha konuştu"});
  return{html,cap:`Düello ⚔️ ${nameOf(d.a)}: “${duK(d.k)}.”\n${win?nameOf(win)+" haklı çıktı.":"Berabere bitti, kimse haklı çıkmadı."}\n${HT()} #düello #halısaha`,name:"duello-"+m.date}}
function ypMeydan(n,did){const L=duPmL(n,false);if(!L.length)return null;const d=duPmPick(L,did);
  const html=ypPost({c:"dz",ey:"Meydan okuma · "+fmtShort(n.date),ti:duT(d.k),hc:"mid",hero:ypDuBub(d,{sub:"meydan okudu",lab:"KİME",em:"“Varım”"}),ft:"Gerisini saha söyler"});
  return{html,cap:`Meydan okuma ⚔️ ${nameOf(d.a)}, ${nameOf(d.b)} için konuştu: “${duK(d.k)}.”\nKim haklı çıkar? Yorumlara yaz 👇\n${HT()} #düello #halısaha`,name:"meydan-okuma-"+n.date}}
// maçın tüm düelloları tek görselde: maç önü liste, maç sonu sonuçlar. 7'şerli sayfa.
const DUL_N=7;
function ypDuList(m,res,pg){const L=duPmL(m,res);if(!L.length)return null;const pc=Math.ceil(L.length/DUL_N);const i=Math.max(0,Math.min(pc-1,+pg||0));const R=L.slice(i*DUL_N,i*DUL_N+DUL_N);
  const row=d=>{const w=res?duWin(m,d):undefined;const nm=`${ypSn(d.a)} ${res?"–":"→"} ${ypSn(d.b)}`;const qt="“"+duK(d.k)+"”";return `<div class="yp-dul" data-b><span><small>${esc(TRU(duT(d.k)))}</small><em style="font-size:${ypFit(nm,17,res?250:200,{w:700,fam:INF})}px">${esc(nm)}</em></span>${res?`<b class="${w?"":"eq"}" style="font-size:${ypFit(w?TRU(ypSn(w)):"BERABERE",24,150,{})}px">${esc(w?TRU(ypSn(w)):"BERABERE")}</b>`:`<i style="font-size:${ypFit(qt,13,205,{w:600,fam:INF})}px">${esc(qt)}</i>`}</div>`};
  const html=ypPost({c:"dz",ey:(res?hkMatchFt(m):"Sıradaki maç · "+fmtShort(m.date))+(pc>1?` · ${i+1}/${pc}`:""),ti:res?"Düello sonuçları":"Haftanın düelloları",hc:"mid",hero:`<div class="yp-dulw">${R.map(row).join("")}</div>`,ft:res?"Saha konuştu":L.length+" düello · söz verildi"});
  return{html,cap:res?`Düello sonuçları ⚔️ Saha konuştu.\n${R.map(d=>{const w=duWin(m,d);return `${nameOf(d.a)} – ${nameOf(d.b)}: ${w?shortName(nameOf(w))+" haklı çıktı":"berabere"}`}).join("\n")}\n${HT()} #düello #halısaha`:`Haftanın düelloları ⚔️ ${L.length} söz verildi, gerisini saha söyler.\n${R.map(d=>`${nameOf(d.a)} → ${nameOf(d.b)}: “${duK(d.k)}”`).join("\n")}\n${HT()} #düello #halısaha`,name:(res?"duello-sonuclari-":"haftanin-duellolari-")+m.date+(pc>1?"-"+(i+1):"")}}
function ypNotum(m){const id=myPid();const inf=S.mInfo[m.id]||{pts:{}};const r=id&&inf.pts[id];if(!r||!isFinite(r.pts)||!mDone(m))return null;const{g,a}=ypMG(m,id);
  const L=Object.entries(inf.pts).filter(([i,x])=>x&&realP(i)&&isFinite(x.pts)).sort((x,y)=>y[1].pts-x[1].pts);const rk=L.findIndex(x=>x[0]===id)+1;
  const html=ypPerson({id,f:{ey:hkMatchFt(m),ti:"Maç notum",...ypScW(m),ft:NOTE.perf[r.pk]?"Oylamada: "+NOTE.perf[r.pk][1]:"#halısaha"},bdg:[fN(r.pts),"Not"],sts:[[rk+".","Sıra",1],[String(g),"Gol"],[String(a),"Asist"]]});
  return{html,cap:`Maç notum: ${fN(r.pts)} · ${L.length} oyuncu arasında ${rk}. sıra\n${igDate(m.date)} · ${nmOf(m,"A")} ${m.score_a}–${m.score_b} ${nmOf(m,"B")}\n${HT()} #halısaha`,name:"mac-notum-"+m.date}}
function ypNew(p){const n=S.players.filter(x=>!x.guest&&!x.archived).length;
  const html=ypPost({ey:"Yeni transfer · Hoş geldin",ti:"Aramıza katıldı",hc:"mid",hero:ypFc(p,"Yeni"),pn:ypSts([[eposOf(p),"Mevki",1],[ageOf(p)!=null?String(ageOf(p)):"–","Yaş"],[fM(mvOf(p.id)),"Başlangıç değeri"]]),ft:"Kadro "+n+" kişi oldu"});
  return{html,cap:`Aramıza hoş geldin ${p.name}! 🤝\n${eposOf(p)} · ${ovrOf(p.id)} reyting\n${HT()} #halısaha #yelek`,name:"yeni-"+p.name}}
function ypBday(p){const{F}=hkSeason();const t=new Date();const age=ageOf(p);
  const html=ypPerson({id:p.id,age:null,f:{c:"gd",ey:t.getDate()+" "+AYLAR[t.getMonth()],ti:"İyi ki doğdun",ft:"Nice gollere"},bdg:age!=null?[String(age),"Yaşında"]:null,sts:[[String(ovrOf(p.id)),"Reyting",1],[String(ypSG(p.id,F)),"Bu sezon gol"],[String(S.stats[p.id]?.games||0),"Toplam maç"]]});
  return{html,cap:`İyi ki doğdun ${p.name}! 🎂${age!=null?" "+age+" yaşın kutlu olsun.":""}\nNice gollere ⚽\n${HT()} #halısaha`,name:"dogum-gunu-"+p.name}}
const YP_MS={mac:[10,25,50,75,100,150,200,250,300],gol:[10,25,50,75,100,150,200],asist:[10,25,50,75,100]};
function ypMile(p){let c={mac:0,gol:0,asist:0},last=null;
  fin().forEach((m,i)=>{if(!plAll(m).includes(p.id))return;const{g,a}=ypMG(m,p.id);const b={...c};c.mac++;c.gol+=g;c.asist+=a;
    for(const t of["mac","asist","gol"])for(const v of YP_MS[t])if(b[t]<v&&c[t]>=v)last={t,v,m}});
  if(!last)return null;const lb={mac:"maç",gol:"gol",asist:"asist"}[last.t];
  const html=ypPerson({id:p.id,f:{ey:"Kilometre taşı",ti:last.v+". "+lb,wk:igWeek(last.m),ft:igDate(last.m.date)},bdg:[String(last.v),lb],sts:[[String(c.mac),"Maç",last.t==="mac"],[String(c.gol),"Gol",last.t==="gol"],[String(c.asist),"Asist",last.t==="asist"]]});
  return{html,cap:`${p.name} ${last.v}. ${lb}ına ulaştı! 🎉\n${c.mac} maç · ${c.gol} gol · ${c.asist} asist\n${HT()} #halısaha`,name:"kilometre-"+p.name}}

/* ================= sezon ================= */
const fSz=F=>{const m=(F||[]).find(x=>x&&x.season!=null);return m?+m.season:curYr()};const ypHw=F=>"HAFTA "+F.length+"/"+sLenOf(fSz(F));
function ypMvp(){const{F}=hkSeason();const L=yelekAll(F).filter(o=>ypMv(o));if(!L.length)return null;const t=L.slice(0,3);
  const html=ypPost({pal:"koyu",ey:"Sezonun oyuncusu yarışı",ti:F.length>=sLenOf(fSz(F))?"Sezonun oyuncusu":"Zirve yarışı",wk:ypHw(F),hero:ypPod(t.map((o,i)=>({id:o.id,v:ypAV(o),l:o.c?"Fark":"Puan"}))),ft:t[1]?"Fark "+fP(t[0].tot-t[1].tot)+(t[0].c?"":" puan"):"#halısaha"});
  return{html,cap:`Sezonun oyuncusu yarışı · Hafta ${F.length} 🏆\n${t.map((o,i)=>(i+1)+". "+nameOf(o.id)+" "+ypAV(o)).join("\n")}\n${HT()} #halısaha`,name:"zirve-yarisi"}}
function ypMarket(){const L=S.players.filter(p=>!p.guest&&!p.archived).map(p=>{const m=mvInfo(p.id);return m&&m.prev!=null?{p,v:m.v,d:Math.round((m.v-m.prev)*10)/10}:null}).filter(x=>x&&x.d>0).sort((a,b)=>b.d-a.d).slice(0,3);
  if(!L.length)return null;const tot=S.players.filter(p=>!p.guest&&!p.archived).reduce((a,p)=>a+mvOf(p.id),0);
  const html=ypPost({c:"g",ey:"Transfer piyasası",ti:"Değeri artanlar",wk:igWeek(lastFinM()),hero:ypPod(L.map(x=>({id:x.p.id,v:"▲ "+fN1(x.d),l:fM(x.v)}))),ft:"Kadro değeri "+fM(tot)});
  return{html,cap:`Transfer piyasası 📈\n${L.map(x=>x.p.name+" "+fM(x.v)+" (▲ "+fM(x.d)+")").join("\n")}\n${HT()} #transfer #halısaha`,name:"transfer-piyasasi"}}
function ypRiser(){const L=S.players.filter(p=>!p.guest&&!p.archived).map(p=>{const s=S.stats[p.id];const b=s?.series?.[0];return b!=null?{p,b:Math.round(b),o:ovrOf(p.id)}:null}).filter(x=>x&&x.o-x.b>0).sort((a,b)=>(b.o-b.b)-(a.o-a.b)||b.o-a.o);if(!L.length)return null;const x=L[0];
  const V=(S.stats[x.p.id]?.series||[]).slice(-12);const nb=String(x.b),no=String(x.o);let px=92;while(px>40&&ypW(nb+no,px)+64>214)px-=2;
  const right=`<div class="yp-side2" data-b><div class="yp-arw" style="font-size:${px}px"><span>${nb}</span><svg width="40" height="30" viewBox="0 0 40 30" aria-hidden="true"><path d="M2 15h32M24 4l12 11-12 11" fill="none" stroke="#D9FF4A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${no}</b></div>${V.length>1?`<div style="margin-top:12px">${ypSpark(V,230,100,"#D9FF4A")}</div><div class="yp-lbl" style="margin-top:6px">REYTİNG · ${V.length} MAÇ</div>`:""}</div>`;
  const html=ypPost({c:"g",ey:hkSeason().yr+". Sezon",ti:"Yükselen yıldız",hero:`<div class="yp-row">${ypCut(x.p.id,"max-height:280px")}${right}</div>`,pn:ypBig(x.p.name,ageOf(x.p))+ypSts([["+"+(x.o-x.b),"Reyting artışı",1],[String(S.stats[x.p.id]?.games||0),"Maç"],[eposOf(x.p),"Mevki"]]),ft:"#halısaha"});
  return{html,cap:`Yükselen yıldız: ${x.p.name} ⬆️ ${x.b} → ${x.o}\n${HT()} #halısaha`,name:"yukselen-yildiz"}}
function ypMonth(){const lm=lastFinM();if(!lm)return null;const k=lm.date.slice(0,7);const F=fin().filter(m=>m.date.slice(0,7)===k);const L=yelekAll(F).filter(o=>o.tot>0&&o.ok!==false);if(!L.length)return null;
  const o=L[0];const ay=AYLAR[+k.slice(5,7)-1];let g=0,a=0;F.forEach(m=>{const r=S.mInfo[m.id]?.pts?.[o.id];if(r){g+=r.g||0;a+=r.a||0}});
  const html=ypPerson({id:o.id,f:{ey:ay+" "+k.slice(0,4)+" · "+F.length+" maç",ti:ay+" ayının oyuncusu",ft:"#ayınoyuncusu"},bdg:[ypAV(o),o.c?"Fark":"Puan"],sts:[[String(g),"Gol",1],[String(a),"Asist"],[String(o.n),"Maç"]]});
  return{html,cap:`${ay} ayının oyuncusu: ${nameOf(o.id)} 🌟\n${HT()} #ayınoyuncusu #halısaha`,name:"ayin-oyuncusu-"+k}}
function ypDuo(){const{yr,F}=hkSeason();const ids=S.players.filter(p=>!p.guest&&!p.archived).map(p=>p.id);let best=null;
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){let n=0,W=0,D=0;F.forEach(m=>{for(const k of["A","B"]){const T=plOf(m,k);if(T.includes(ids[i])&&T.includes(ids[j])){n++;const my=k==="A"?+m.score_a:+m.score_b,op=k==="A"?+m.score_b:+m.score_a;if(my>op)W++;else if(my===op)D++}}});
    if(n>=2){const sc=(W+D*.5)/n;if(!best||sc>best.sc||(sc===best.sc&&n>best.n))best={a:ids[i],b:ids[j],n,W,D,L:n-W-D,sc}}}
  if(!best)return null;const du=Object.entries(S.duo||{}).filter(([k])=>k.split(">").every(id=>P(id)&&!P(id).guest)).sort((x,y)=>y[1]-x[1])[0];const pct=best.W/best.n;
  const nm=ypSn(best.a)+" + "+ypSn(best.b);
  const html=ypPost({ey:yr+". Sezon"+" · Aynı takımda",ti:"En iyi ikili",hero:`<div class="yp-duo yp-sm">${ypCut(best.a)}${ypRing(pct,"%"+Math.round(pct*100),"Galibiyet",YAC[""],110)}${ypCut(best.b)}</div>`,
    pn:ypBig(nm,null)+ypSts([[String(best.n),"Birlikte maç",1],[best.W+"-"+best.D+"-"+best.L,"G-B-M"],du?[String(du[1]),"Gol: "+ypSn(du[0].split(">")[0])+" → "+ypSn(du[0].split(">")[1])]:["–","En golcü ikili"]]),ft:"#halısaha"});
  return{html,cap:`En iyi ikili 🤝 ${nameOf(best.a)} & ${nameOf(best.b)}\nBirlikte ${best.n} maç, ${best.W} galibiyet\n${HT()} #halısaha`,name:"en-iyi-ikili"}}
function ypLoyal(){const{F}=hkSeason();if(!F.length)return null;const act=S.players.filter(p=>!p.guest&&!p.archived);const c={};F.forEach(m=>plAll(m).forEach(id=>{if(P(id)&&!P(id).guest&&!P(id).archived)c[id]=(c[id]||0)+1}));
  const E=Object.entries(c).sort((a,b)=>b[1]-a[1]);if(!E.length)return null;const full=E.filter(x=>x[1]===F.length);const L=(full.length?full:E.slice(0,4)).slice(0,8);
  const avg=act.length?Math.round(act.reduce((s,p)=>s+(c[p.id]||0),0)/(act.length*F.length)*100):0;
  const cell=([id,n])=>{const nm=TRU(ypSn(id));const r=38,ci=2*Math.PI*r,d=n/F.length*ci;
    return `<div data-b><div class="yp-rav"><svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="5"/><circle cx="44" cy="44" r="${r}" fill="none" stroke="#FF8A5C" stroke-width="5" stroke-linecap="round" stroke-dasharray="${d.toFixed(1)} ${ci.toFixed(1)}" transform="rotate(-90 44 44)"/></svg>${ypAv(id,"","width:64px;height:64px")}</div><div class="yp-nm" style="margin-top:6px;font-size:${ypFit(nm,16,108,{ls:.05})}px">${esc(nm)}<small>${n}/${F.length}</small></div></div>`};
  const html=ypPost({ey:hkSeason().yr+". Sezon"+" · "+F.length+" maç",ti:full.length?"Hiç kaçırmadı":"En istikrarlılar",wk:F.length+"/"+F.length,hc:"mid",hero:`<div class="yp-grid" style="--n:${Math.min(4,L.length)}">${L.map(cell).join("")}</div>`,
    pn:ypSts([[String(full.length),"Her maçta",1],["%"+avg,"Ortalama katılım"],[String(act.length),"Kadro"]]),ft:full.length>8?"+"+(full.length-8)+" oyuncu daha":"Demir adamlar"});
  return{html,cap:`${full.length?"Hiç maç kaçırmayanlar":"En istikrarlılar"} 💪\n${L.map(([id])=>nameOf(id)).join(", ")}\n${HT()} #halısaha`,name:"devamlilik"}}
const ypTiles=(rows,cols,sz)=>`<div class="yp-grid" style="--n:${cols}">${rows.map(([l,id,v])=>{const nm=TRU(ypSn(id));const cw=(476-10*(cols-1))/cols-20;return `<div class="yp-tile" data-b>${ypAv(id,sz||"L")}<div class="yp-ey" style="font-size:${ypFit(TRU(l),10,cw,{w:700,fam:INF,ls:.14})}px">${esc(TRU(l))}</div><b style="font-size:${ypFit(nm,sz?20:24,cw,{ls:.04})}px">${esc(nm)}</b><small>${esc(TRU(v))}</small></div>`}).join("")}</div>`;
function ypMid(){const{yr,F}=hkSeason();if(F.length<3)return null;const lt=ligTable(F);const ag=yrAgg(F);const mv=yelekAll(F).filter(o=>ypMv(o))[0];
  const rows=[["Lider",lt[0]&&lt[0].id,lt[0]?lt[0].p+" puan":""],["Gol kralı",ag.g?.id,ag.g?ag.g.v+" gol":""],["Asist kralı",ag.a?.id,ag.a?ag.a.v+" asist":""],["Sezonun oyuncusu",mv?.id,mv?ypAV(mv)+" "+ypAU(mv):""]].filter(r=>r[1]);
  const pr=Math.min(1,F.length/sLenOf(fSz(F)));
  const hero=`<div class="yp-col"><div class="yp-prog" data-b><div><span>HAFTA ${F.length}</span><span>${sLenOf(fSz(F))}</span></div><div class="yp-bar yp-bb"><i class="yp-w" style="width:${Math.round(pr*100)}%"></i></div></div>${ypTiles(rows,2)}</div>`;
  const html=ypPost({ey:yr+". Sezon"+" · Yarı yol",ti:"Ara karne",hc:"top",hero,ft:"#halısaha"});
  return{html,cap:`${yr}. Sezon ara karnesi 📊\n${rows.map(([l,id,v])=>l+": "+nameOf(id)+" ("+v+")").join("\n")}\n${HT()} #halısaha`,name:"ara-karne"}}
const YP_MK={FV:"#D9FF4A",OS:"#7FD3FF",DF:"#FFB36B",KL:"#C9A7FF"};
function ypPosRace(k){const{F}=hkSeason();const YR=yelekRace(F),R=YR[k]||[];const L=R.filter(o=>ypAday(YR,o)).slice(0,3);const u="Puan";if(!L.length)return null;const aw=POS_AW.find(x=>x[0]===k);
  const hd={FV:"Sezonun golcüsü",OS:"Sezonun maestrosu",DF:"Sezonun duvarı",KL:"Sezonun panteri"}[k];
  const mad=TRU(YR.c?GRP_MAC[k]:ROLE_NAME[k]);const ac=YP_MK[k]||"#D9FF4A";
  const wm=`<svg class="yp-mkw" width="476" height="150" viewBox="0 0 476 150" aria-hidden="true"><text x="238" y="122" text-anchor="middle" font-family="Archivo Black,Archivo,sans-serif" font-weight="900" font-size="${Math.min(150,Math.floor(476*1.55/Math.max(1,mad.length)))}" fill="none" stroke="${ac}" stroke-opacity=".22" stroke-width="2">${esc(mad)}</text></svg>`;
  const l0=L[0];const sr=L.slice(1).map((o,i)=>`<div class="yp-mkr" data-b><b style="color:${ac}">${i+2}</b>${ypAv(o.id,"",`width:44px;height:44px`)}<span style="font-size:${ypFit(TRU(ypSn(o.id)),17,120,{ls:.04})}px">${esc(TRU(ypSn(o.id)))}</span><em>${esc(fP(ypVal(YR,o)))}</em></div>`).join("");
  const sag=`<div class="yp-mks"><div class="yp-mk1" data-b><small style="color:${ac}">1. SIRADA</small><strong style="font-size:${ypFit(fP(ypVal(YR,l0)),64,190)}px">${esc(fP(ypVal(YR,l0)))}</strong><small>PUAN</small></div>${sr}</div>`;
  const html=ypPost({pal:"koyu",ey:"Mevki yarışı · "+(YR.c?GRP_MAC[k]:ROLE_NAME[k]),ti:hd,wk:ypHw(F),hc:"mid",hero:`<div class="yp-mkh"><div class="yp-row yp-mkrow">${ypCut(l0.id,"height:250px;max-height:250px")}${sag}</div></div>`,pn:ypBig(nameOf(l0.id),ageOf(P(l0.id))),ft:"#"+TRU(hd).toLocaleLowerCase("tr").replace(/\s+/g,"")});
  return{html,cap:`${hd} yarışı ${aw?aw[2]:""}\n${L.map((o,i)=>(i+1)+". "+nameOf(o.id)+" "+fP(ypVal(YR,o))).join("\n")}\n${HT()} #halısaha`,name:"yaris-"+k}}
function ypTable(){const{yr,F}=hkSeason();if(!F.length)return null;const L=ligTable(F);if(!L.length)return null;const n=L.length;
  // herkes görünür: 12 kişiye kadar tek sütun, fazlasında iki sütun
  const two=n>12,per=two?Math.ceil(n/2):n,rh=Math.max(two?24:30,Math.min(46,Math.floor((506-26)/per)-4)),avs=rh-(two?8:10),fs=Math.min(17,rh*.5);
  const row=(o,i)=>{const nm=TRU(two?ypSn(o.id):nameOf(o.id));const av=o.av>0?"+"+o.av:String(o.av);const nw=two?96:196;
    return `<div class="yp-tr${two?" yp-t2":""}${i===0?" yp-lead":""}" style="height:${rh}px;font-size:${fs}px"><b class="yp-tn">${i+1}</b>${ypAv(o.id,"",`width:${avs}px;height:${avs}px`)}<span class="yp-tnm" style="font-size:${ypFit(nm,fs,nw,{ls:.04})}px">${esc(nm)}</span><span>${o.n}</span>${two?"":`<span>${o.G}-${o.B}-${o.M}</span><span>${esc(av)}</span>`}<b class="yp-tp">${o.p}</b></div>`};
  const head=two?`<div class="yp-th yp-t2"><span>#</span><span></span><span>OYUNCU</span><span>O</span><span>P</span></div>`:`<div class="yp-th"><span>#</span><span></span><span>OYUNCU</span><span>O</span><span>G-B-M</span><span>AV</span><span>P</span></div>`;
  const col=(R,o)=>`<div class="yp-tbl" data-b>${head}${R.map((x,i)=>row(x,i+o)).join("")}</div>`;
  const hero=two?`<div class="yp-tbl2">${col(L.slice(0,per),0)}${col(L.slice(per),per)}</div>`:col(L,0);
  const html=ypPost({ey:yr+". Sezon"+" · "+F.length+" maç",ti:"Puan durumu",wk:ypHw(F),hc:"top",hero,ft:n+" oyuncu"});
  return{html,cap:`Puan durumu · ${yr}. Sezon, hafta ${F.length} 📊\n${L.slice(0,5).map((o,i)=>(i+1)+". "+nameOf(o.id)+" "+o.p+" puan").join("\n")}\n${HT()} #halısaha`,name:"puan-durumu"}}
function ypKing(f){const{yr,F}=hkSeason();const t={};F.forEach(m=>Object.entries(m.stats||{}).forEach(([id,s])=>{if(!odulOk(id))return;t[id]=t[id]||{g:0,a:0};t[id].g+=+s.g||0;t[id].a+=+s.a||0}));
  const o=f==="g"?"a":"g";const L=Object.entries(t).filter(([,v])=>v[f]>0).sort((x,y)=>y[1][f]-x[1][f]||x[1][o]-y[1][o]).slice(0,3);if(!L.length)return null;
  const lb=f==="g"?"Gol":"Asist",ob=f==="g"?"asist":"gol";
  const html=ypPost({ey:yr+". Sezon"+" · "+lb+" yarışı",ti:lb+" krallığı",wk:ypHw(F),hero:ypPod(L.map(([id,v])=>({id,v:String(v[f]),l:lb}))),ft:f==="g"?"#golkralı":"#asistkralı"});
  return{html,cap:`${lb} krallığı yarışı ⚽\n${L.map(([id,v],i)=>(i+1)+". "+nameOf(id)+" "+v[f]).join("\n")}\n${HT()} #halısaha`,name:(f==="g"?"gol":"asist")+"-kralligi"}}
// şampiyon görseli: kartın iki yanında altın defne dalı (SVG, html2canvas uyumlu)
function ypDefne(){const cx=150,cy=150,r=132;const yap=ayna=>{let p="",yol="";for(let i=0;i<=9;i++){const deg=100+i*13,a=deg*Math.PI/180;const x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);yol+=(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);
    const rot=deg+90+28;p+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="16" ry="6.5" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)}) translate(-9 0)" fill="#E8C35A"/>`;if(i%2===0)p+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="14" ry="5.5" transform="rotate(${deg+90-35} ${x.toFixed(1)} ${y.toFixed(1)}) translate(-8 0)" fill="#C9A23A"/>`}
    return `<g${ayna?` transform="translate(300 0) scale(-1 1)"`:""}><path d="${yol}" fill="none" stroke="#C9A23A" stroke-width="3" stroke-linecap="round"/>${p}</g>`};
  return `<svg class="yp-dfn" width="300" height="300" viewBox="0 0 300 300" aria-hidden="true">${yap(false)}${yap(true)}</svg>`}
function ypFinal(){const n=[...seasonsAll()].reverse().find(x=>seasonDone(x));if(n==null)return null;const w=seasonAwards(n);if(!w||!w.champ)return null;
  const rows=(w.L||[]).slice(1,3).map((o,i)=>[(i+2)+". sıra",o.id,o.p+" puan"]);
  const ic=`<svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true" style="display:block;margin:0 auto 4px"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9 17h6" fill="none" stroke="#140552" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const html=ypPost({c:"gd",ey:n+". Sezon"+" finali",ti:"Şampiyon",wk:w.champ.p+" puan",hc:"mid",hero:`<div class="yp-chh"><div class="yp-chg"></div>${ypDefne()}${ypCut(w.champ.id,"max-height:300px")}</div>`,pn:`<div class="yp-cen"><div class="yp-chs" data-b>${esc(TRU(n+". sezon şampiyonu"))}</div>${ypBig(nameOf(w.champ.id),null)}</div>`+(rows.length?`<div style="margin-top:12px">${ypTiles(rows,rows.length,"S")}</div>`:""),ft:"#şampiyon"});
  return{html,cap:`${n}. Sezon şampiyonu: ${nameOf(w.champ.id)} 🏆\n${rows.map(([l,id])=>l+": "+nameOf(id)).join("\n")}\n${HT()} #şampiyon #halısaha`,name:"sezon-"+n+"-finali"}}

const PM_ITEMS={
  once:[["kadro","Kadrolar açıklandı"],["out","Kadro dışı"]],
  mac:[["skor","Maç sonucu"],["motm","Maçın adamı"],["totw","Haftanın takımı"],["fiy","Fiyasko"],["veri","Maçın verileri"]],
  not:[["kadro","Not karnesi"]],
  oyuncu:[["kart","Kartını tanı"],["deger","Piyasa değeri"],["seri","Seri"],["rozet","Rozetler"],["yeni","Aramıza katıldı"],["dogum","Doğum günü"]],
  sezon:[["tablo","Puan durumu"],["mvp","Zirve yarışı"],["golk","Gol krallığı"],["asistk","Asist krallığı"],["piyasa","Değeri artanlar"],["yildiz","Yükselen yıldız"],["yFV","Sezonun golcüsü"],["yOS","Sezonun maestrosu"],["yDF","Sezonun duvarı"],["yKL","Sezonun panteri"],["final","Sezon finali"]],
  kupa:[["kura","Eşleşmeler"],["kmac","Bu haftanın kupa maçı"],["kfinal","Kupa finali"],["ksamp","Kupa şampiyonu"]]};
const PM_EMPTY={kura:"Kupa kurası henüz çekilmedi.",kmac:"Sıradaki kupa maçının iki tarafı henüz belli değil.",kfinal:"Finalistler henüz belli değil.",ksamp:"Kupa şampiyonu henüz belli değil.",dkral:"Bu maçta düello kralı yok: ya düello yoktu, ya kimse kazanamadı, ya da sonuçlar bekleniyor.",duello:"Bu maçta sonuçlanmış düello yok.",dson:"Bu maçta sonuçlanmış düello yok.",dliste:"Sıradaki maçta kabul edilmiş düello yok.",meydan:"Sıradaki maçta kabul edilmiş düello yok. Kadrolar açıklanınca Bu hafta ekranından meydan okuyabilirsin.",notum:"Bu maçta notun yok ya da oylama henüz kapanmadı.",tduel:"Düello için iki oyuncunun da sonuçlanmış tahmini olmalı.",kupon:"Sıradaki maç için açık tahminin yok. Bu hafta ekranındaki Tahmin kartından tahmin yapınca burada paylaşabilirsin.",oran:"Sıradaki maçın kadroları açıklanınca oranlar hazır olur.",kimne:"Sıradaki maç için henüz tahmin yapılmadı.",tuttu:"Bu maçta tutan tahminin yok.",ttab:"Henüz sonuçlanmış tahmin yok.",tkup:"Bu maçta tutan tahmin yok (ya da tahmin oyununa üye girişiyle bakılmalı).",tkral:"Henüz sonuçlanmış tahmin yok.",thafta:"Henüz kazananı ilan edilmiş bir hafta yok.",veri:"Bu maçın saha verileri girilmedi. Maç detayında İstatistik sekmesinden girebilirsin.",once:"Sıradaki maçın takımları henüz kurulmadı.",gun:"Planlanmış bir maç yok.",out:"Şu an sakat, hasta ya da izinli oyuncu yok.",seri:"Bu oyuncunun şu an süren bir serisi yok.",rozet:"Bu oyuncunun henüz rozeti yok.",kaptan:"Bu oyuncu henüz kaptanlık yapmadı.",durum:"Bu oyuncu şu an hazır görünüyor; durumu sakat, hasta ya da izinli yapılınca bu gönderi açılır.",h2h:"Karşılaştırmak için ikinci bir oyuncu seç.",km:"Bu oyuncu henüz 10 maça, 10 gole ya da 10 asiste ulaşmadı.",golk:"Bu sezon henüz gol yok.",asistk:"Bu sezon henüz asist yok.",karne:"Ara karne en az 3 maç oynandıktan sonra hazırlanır.",final:"Sezon finali, sezon bitince hazırlanır."};
function pmPlayers(){return S.players.filter(p=>!p.guest&&!p.archived).sort((a,b)=>a.name.localeCompare(b.name,"tr"))}
const pmNewest=()=>S.players.filter(p=>!p.guest&&!p.archived).sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")))[0];
const pmPid=(f,it)=>f.pid||(it==="yeni"?pmNewest()?.id:null)||S.me||pmPlayers()[0]?.id;
function igBuild(){const f=S.f.pm||(S.f.pm={tab:"mac",fmt:"post"});const ms=fin().slice().sort((a,b)=>matchTs(b)-matchTs(a));const m=S.matches.find(x=>x.id===f.mid&&x.state==="bitti")||ms[0];
  const k=f.item||PM_ITEMS[f.tab][0][0];
  if(f.tab==="tahmin"){const not=x=>{if(x&&x.cap&&!x.cap.includes("bahis değil"))x.cap=x.cap.replace(/\n([^\n]*)$/,"\nPara yok, bahis değil: sadece keyfine oynanan bir tahmin oyunu. Sikke temsilidir.\n$1");return x};
    if(k==="kupon"||k==="oran"||k==="kimne"){const b=betNext();if(!b)return null;return not(k==="kupon"?ypKupon(b,f.cid):k==="oran"?ypOran(b):ypKimne(b))}
    if(k==="tuttu"||k==="tkup"){if(!m)return null;return not(k==="tuttu"?ypTuttu(m,f.cid):ypTkup(m))}return not(k==="thafta"?ypThafta():k==="tkral"?ypTkral():ypTtab())}
  if(f.tab==="duello"){if(k==="dkral"){return m?ypDuKral(m):null}if(k==="duello"||k==="dson"){if(!m)return null;return k==="duello"?ypDuello(m,f.did):ypDuList(m,true,f.dpg)}const n=hkNext();if(!n)return null;return k==="meydan"?ypMeydan(n,f.did):ypDuList(n,false,f.dpg)}
  if(f.tab==="mac"||f.tab==="not"){if(!m)return null;if(k==="tuttu")return ypTuttu(m,f.cid);return({skor:ypScore,motm:ypMotm,totw:ypTotw,gol:ypGoal,fiy:ypFiy,veri:ypData,tkup:ypTkup,notum:ypNotum,duello:ypDuello,kadro:mm=>ypKadro(mm,true)}[k]||ypScore)(m)}
  if(f.tab==="once"){if(k==="gun")return ypMatchDay();if(k==="out")return ypOut();if(k==="kupon"||k==="oran"||k==="kimne"){const b=betNext();if(!b)return null;return k==="kupon"?ypKupon(b,f.cid):k==="oran"?ypOran(b):ypKimne(b)}const n=hkNext();if(!n)return null;if(k==="ilk7")return ypIlk7(n,f.x7k||"A",f.x7p);return k==="duel"?ypDuel(n):ypKadro(n,false)}
  if(f.tab==="kupa")return({kura:ypKura,kmac:()=>ypKmac(false),kfinal:()=>ypKmac(true),ksamp:ypKsamp}[k]||ypKura)();
  if(f.tab==="oyuncu"){const p=P(pmPid(f,k))||pmPlayers()[0];if(!p)return null;
    if(k==="h2h"){const q=P(f.pid2)||pmPlayers().filter(x=>x.id!==p.id&&cardGrp(x)===cardGrp(p)).sort((a,b)=>ovrOf(b.id)-ovrOf(a.id))[0];return ypH2H(p,q)}
    return({kart:ypCard,deger:ypValue,seri:ypStreak,rozet:ypBadges,kaptan:ypCaptain,durum:ypStatus,yeni:ypNew,dogum:ypBday,km:ypMile}[k]||ypCard)(p)}
  if(f.tab==="sezon"){if(/^y(FV|OS|DF|KL)$/.test(k))return ypPosRace(k.slice(1));if(k==="tablo")return ypTable();if(k==="tkral")return ypTkral();if(k==="ttab")return ypTtab();if(k==="thafta")return ypThafta();if(k==="tduel")return ypTduel();if(k==="golk")return ypKing("g");if(k==="asistk")return ypKing("a");return({mvp:ypMvp,piyasa:ypMarket,yildiz:ypRiser,ay:ypMonth,ikili:ypDuo,sadik:ypLoyal,karne:ypMid,final:ypFinal}[k]||ypMvp)()}
  return null}
const igFrame=(x,fmt)=>{if(fmt!=="story")return x.html;const pal=(x.html.match(/yp-z-(\w+)/)||[0,"yesil"])[1];return `<div class="yp-story yp-z-${pal}${/class="yp yp-x7/.test(x.html)?" st-x7":""}">${x.html}</div>`};
// önizleme ekrana sığsın
function ypZoom(){const b=$("#pmPrev");if(!b)return;const el=b.firstElementChild;if(!el)return;const w=b.clientWidth-16;el.style.zoom=Math.min(1,w/540).toFixed(3)}
function sheetPM(){if(!canPM())return"";const f=S.f.pm||(S.f.pm={tab:"mac",fmt:"post"});if(!PM_ITEMS[f.tab])f.tab="mac";const ms=fin().slice().sort((a,b)=>matchTs(b)-matchTs(a));
  if(f.tab==="tahmin"&&(!isMember()||tahminYok()))f.tab="mac";if(f.tab==="kupa"&&!CUP())f.tab="mac";
  // 3B: hap sekmeler Sonuç · Kadro · Not karnesi · Kupa, sonra Oyuncu · Sezon · Düello · Tahmin
  const tabs=[["mac","Sonuç"],["once","Kadro"],["not","Not karnesi"],...(CUP()?[["kupa","Kupa"]]:[]),["oyuncu","Oyuncu"],["sezon","Sezon"],];if(f.tab==="duello"&&!isMember())f.tab="mac";const items=PM_ITEMS[f.tab].filter(x=>isMember()||!TAHMIN_PM.includes(x[0]));
  const it=f.item&&items.some(x=>x[0]===f.item)?f.item:items[0][0];f.item=it;
  const pOpt=(sel,ex)=>pmPlayers().filter(p=>p.id!==ex).map(p=>`<option value="${esc(p.id)}"${p.id===sel?" selected":""}>${esc(p.name)}</option>`).join("");
  let sel="";if(f.tab==="mac"||f.tab==="not"||(f.tab==="duello"&&(it==="duello"||it==="dson"||it==="dkral"))||(f.tab==="tahmin"&&(it==="tuttu"||it==="tkup"))){const mid=f.mid||(ms[0]&&ms[0].id);sel=`<select class="pmsel" data-bind="pm.mid" aria-label="Maç">${ms.map(m=>`<option value="${esc(m.id)}"${m.id===mid?" selected":""}>${fmtShort(m.date)} · ${esc(nmOf(m,"A"))} ${m.score_a}–${m.score_b} ${esc(nmOf(m,"B"))}</option>`).join("")}</select>`}
  if(f.tab==="oyuncu"){const pid=pmPid(f,it);sel=`<select class="pmsel" data-bind="pm.pid" aria-label="Oyuncu">${pOpt(pid)}</select>`;
    if(it==="h2h"){const p=P(pid);const q2=f.pid2||pmPlayers().filter(x=>x.id!==pid&&p&&cardGrp(x)===cardGrp(p)).sort((a,b)=>ovrOf(b.id)-ovrOf(a.id))[0]?.id;sel+=`<select class="pmsel" data-bind="pm.pid2" aria-label="Rakip oyuncu">${pOpt(q2,pid)}</select>`}}

  const cSel=L=>L.length>1?`<select class="pmsel" data-bind="pm.cid" aria-label="Tahmin">${L.map(c=>`<option value="${esc(c.id)}"${c.id===(f.cid||L[0].id)?" selected":""}>${esc(betCTitle(c))} · ${fJ(c.st)} sikke</option>`).join("")}</select>`:"";
  if(f.tab==="tahmin"&&it==="tuttu"){const mid=f.mid||(ms[0]&&ms[0].id);sel+=cSel(betMine(mid,"kazandi"))}
  if(f.tab==="tahmin"&&it==="kupon"){const b=betNext();sel=b?cSel(betMine(b.id,"acik")):""}else
  if(f.tab==="once"){const n=it==="gun"||it==="out"?hkNextAny():hkNext();if(n&&it==="ilk7"){const tk=f.x7k||"A";const st=x7Star(n,tk,f.x7p);sel=`<div class="vtog pmr">${["A","B"].map(q=>`<button data-act="pmX7" data-v="${q}" class="${tk===q?"on":""}">${esc(nmOf(n,q))}</button>`).join("")}</div><select class="pmsel" data-bind="pm.x7p" aria-label="Öne çıkan oyuncu">${plOf(n,tk).map(id=>`<option value="${esc(id)}"${id===st?" selected":""}>${esc(nameOf(id))}</option>`).join("")}</select>`}else sel=n?`<p class="muted small" style="margin:0 0 10px">Sıradaki maç: ${fmtShort(n.date)}${n.time?" · "+esc(String(n.time).slice(0,5)):""}${(n.team_a||[]).length?" · "+esc(nmOf(n,"A"))+" – "+esc(nmOf(n,"B")):""}</p>`:""}
  if(f.tab==="duello"&&it!=="dkral"){const res=it==="duello"||it==="dson";const dm=res?(S.matches.find(x=>x.id===f.mid&&x.state==="bitti")||ms[0]):hkNext();const one=it==="duello"||it==="meydan",all=!one;
    if(!res)sel=dm?`<p class="muted small" style="margin:0 0 10px">Sıradaki maç: ${fmtShort(dm.date)}${dm.time?" · "+esc(String(dm.time).slice(0,5)):""}</p>`:"";
    if(dm){const L=duPmL(dm,res);const pc=Math.ceil(L.length/DUL_N);
      if(one&&L.length>1){const cur=duPmPick(L,f.did);sel+=`<select class="pmsel" data-bind="pm.did" aria-label="Düello">${L.map(d=>`<option value="${d.id}"${d===cur?" selected":""}>${esc(shortName(nameOf(d.a)))} – ${esc(shortName(nameOf(d.b)))} · ${esc(duT(d.k))}</option>`).join("")}</select>`}
      if(all&&pc>1){const cp=Math.max(0,Math.min(pc-1,+f.dpg||0));sel+=`<select class="pmsel" data-bind="pm.dpg" aria-label="Sayfa">${Array.from({length:pc},(_,q)=>`<option value="${q}"${q===cp?" selected":""}>${q+1}. sayfa · ${Math.min(L.length,(q+1)*DUL_N)-q*DUL_N} düello</option>`).join("")}</select>`}}}
  const x=igBuild();const emp=PM_EMPTY[it]||(f.tab==="once"&&it!=="out"?PM_EMPTY.once:"Bunun için henüz yeterli veri yok.");
  const st=f.fmt==="story";const ad=(items.find(y=>y[0]===it)||["",""])[1];
  return `<div class="zpm"><div class="zpm-h"><button class="zpm-g" data-act="close" aria-label="Geri">${ICON_BACK}</button><h2>Paylaş</h2></div>
   ${zHap(tabs,f.tab,"pmTab")}
   ${items.length>1?`<div class="zpm-n"><button data-act="pmStep" data-v="-1" aria-label="Önceki görsel">${ICON_BACK}</button><b aria-live="polite">${esc(ad)}</b><span class="zpm-d" aria-hidden="true">${items.map(([k])=>`<i class="${it===k?"on":""}"></i>`).join("")}</span><button class="r" data-act="pmStep" data-v="1" aria-label="Sonraki görsel">${ICON_BACK}</button></div>`:""}
   ${x?`<div class="pmprev zpm-p${st?" st":""}" id="pmPrev">${igFrame(x,f.fmt)}</div>`:`<div class="pmprev zpm-p"><div class="zpm-e${st?" st":""}">${zBos(zIc("pay",28),esc(emp))}</div></div>`}
   ${sel?`<div class="pmopt">${sel}</div>`:""}
   <div class="zpm-f">${zHap([["post","Gönderi"],["story","Hikâye"]],st?"story":"post","pmFmt")}</div>
   <div class="zpm-a"><button class="zd zd-acik" data-act="pmGo" data-v="save"${x?"":" disabled"}>Kaydet</button><button class="zd zd-koyu pmgo" data-act="pmGo" data-v="share"${x?"":" disabled"}>Paylaş</button></div></div>`}
function pmStep(d){const f=S.f.pm;if(!f||!S.sheet||S.sheet.type!=="pm")return;const L=(PM_ITEMS[f.tab]||[]).filter(x=>isMember()||!TAHMIN_PM.includes(x[0]));if(L.length<2)return;const i=Math.max(0,L.findIndex(x=>x[0]===f.item));f.item=L[(i+d+L.length)%L.length][0];render(true)}
// paylaşım: görseli sağa sola kaydırınca bir sonraki / önceki görsel gelir
{let x0=0,y0=0,on=0;document.addEventListener("touchstart",e=>{const p=e.target.closest&&e.target.closest("#modal .pmprev");on=p&&e.touches.length===1?1:0;if(on){x0=e.touches[0].clientX;y0=e.touches[0].clientY}},{passive:true});
 document.addEventListener("touchend",e=>{if(!on)return;on=0;const t=e.changedTouches[0];const dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)pmStep(dx<0?1:-1)},{passive:true})}
let _h2c=null;const h2c=()=>_h2c||(_h2c=new Promise((ok,no)=>{if(window.html2canvas)return ok(window.html2canvas);const s=document.createElement("script");s.src="vendor/html2canvas-1.4.1.min.js";s.onload=()=>ok(window.html2canvas);s.onerror=()=>{_h2c=null;no(new Error("yüklenemedi"))};document.head.appendChild(s)}));
function trUp(root){const L=[...root.querySelectorAll("*")].filter(e=>getComputedStyle(e).textTransform==="uppercase");L.forEach(e=>{for(const n of e.childNodes)if(n.nodeType===3)n.nodeValue=n.nodeValue.toLocaleUpperCase("tr")});L.forEach(e=>e.style.textTransform="none")}
const ypFonts=()=>Promise.race([Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'),document.fonts.load('700 12px Inter'),document.fonts.load('600 11px Inter')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
async function pmGo(mode){toast("Görsel hazırlanıyor…");await ypFonts();const x=igBuild();if(!x)return;const f=S.f.pm;
  let h;try{h=await h2c()}catch(_){toast("Görsel aracı yüklenemedi, bağlantını kontrol et");return}
  const box=document.createElement("div");box.className="igrender";box.innerHTML=igFrame(x,f.fmt);document.body.appendChild(box);
  try{await document.fonts?.ready;const el=box.firstElementChild;trUp(el);el.style.zoom="";const c=await h(el,{scale:1080/el.offsetWidth,backgroundColor:null,useCORS:true,logging:false});
    const fn=(String(S.settings.ig||S.settings.group_name||"yelek").toLocaleLowerCase("tr").replace(/[^a-z0-9çğıöşü]+/g,"")||"yelek")+"-"+x.name+(f.fmt==="story"?"-hikaye":"")+".png";
    if(mode==="save"){c.toBlob(b=>{if(!b){toast("Görsel oluşturulamadı");return}const u=URL.createObjectURL(b);const a=document.createElement("a");a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast("Görsel kaydedildi")},"image/png")}
    else shareCanvas(c,fn,S.settings.group_name||"Yelek")}catch(e){toast("Görsel oluşturulamadı")}finally{box.remove()}}

function sheetShare(){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!m)return"";return inM(m,()=>{const M=esc(m.id);const done=m.state==="bitti";const inf=S.mInfo[m.id]||{};
  const it=(v,ic,t,d)=>zSatir({ic:`<span class="zs-ic">${zIc(ic,20)}</span>`,t,alt:d,act:"pmPick",at:` data-id="${M}" data-v="${v}"`});
  return `<div class="zpm"><div class="zpm-h"><button class="zpm-g" data-act="close" aria-label="Geri">${ICON_BACK}</button><div><h2>Paylaş</h2><small class="zpm-s">${fmtShort(m.date)} · ${esc(TEAM.A)} – ${esc(TEAM.B)}</small></div></div><section class="zliste">
    ${done?it("mac|skor","lig","Maç sonucu","Skor, goller, maçın adamı"):""}
    ${done&&inf.motm?it("mac|motm","yildiz","Maçın adamı","Not ve istatistik"):""}
    ${done&&inf.totw&&inf.totw.length?it("mac|totw","takim","Haftanın takımı","En iyi 7"):""}
    ${(m.team_a||[]).length?it(done?"not|kadro":"once|kadro","kart",done?"Not karnesi":"Kadrolar","İki takım sahada"):""}</section></div>`})}
function sheetHtml(){const em=S.sheet&&S.sheet.type==="eval"&&S.matches.find(x=>x.id===S.sheet.mid);return em?inM(em,_sheetHtml):_sheetHtml()}
function _sheetHtml(){const t=S.sheet.type;if(t==="rztyeni")return sheetRztYeni();if(t==="rozet")return sheetRozet();if(t==="dukral")return sheetDuKral();if(t==="gmInfo")return sheetGmInfo();if(t==="gmNotes")return sheetGmNotes();if(t==="oda")return sheetOda();if(t==="betInfo")return sheetBetInfo();if(t==="kral")return sheetKral();if(t==="skral")return sheetSKral();if(t==="betNotes")return sheetBetNotes();if(t==="betCom")return sheetBetCom();if(t==="betSlip"){const m=betNext();const bd=m&&BET.board[m.id];if(!m||!bd||!bd.open||!BET.slip.length)return"";return `<div class="ch"><div><div class="eyebrow">Tahmin</div><h2>${esc(nmOf(m,"A"))} – ${esc(nmOf(m,"B"))}</h2></div><button class="btn sm" data-act="close">Kapat</button></div>`+betSlip(m,bd.sum||bjSum())}if(t==="trk")return sheetTrk();if(t==="vote")return sheetVote();if(t==="oysonuc")return sheetOySonuc();if(t==="duello")return sheetDuello();if(t==="duafis")return sheetDuAfis();if(t==="oyafis")return sheetOyAfis();if(t==="vdet")return sheetVdet();if(t==="eval"){const m=S.matches.find(x=>x.id===S.sheet.mid);const ev=m&&S.f["ev_"+m.id];if(!m||!S.admin||!ev)return"";
    return `<div class="ch"><div><div class="eyebrow">Maç değerlendirmesi · ${fmtShort(m.date)}</div><h2>${TEAM.A} ${m.score_a} – ${m.score_b} ${TEAM.B}</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
      ${perfBlock(m,ev,"ev_"+m.id)}
      <button class="btn primary block" data-act="saveEval" data-id="${esc(m.id)}">${ICON.check} Kaydet, kartları güncelle</button>`}
  if(t==="elnot"){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!m||!S.admin)return"";const inf=S.mInfo[m.id]||{pts:{}};const f=S.f["el_"+m.id]||(S.f["el_"+m.id]={});
    const rows=plAll(m).map(id=>{const r=inf.pts[id];if(!r)return"";const au=r.auto!=null?r.auto:r.pts;const v=f[id]!=null?f[id]:r.el!=null?fN(r.el):"";
      return `<label class="elr"><span class="elr-n">${esc(nameOf(id))}<small>Otomatik ${fN(au)}</small></span><input class="eln" type="text" inputmode="decimal" maxlength="4" data-el="${esc(id)}" data-m="${esc(m.id)}" value="${esc(v)}" placeholder="${fN(au)}" aria-label="${esc(nameOf(id))} maç notu"></label>`}).join("");
    return `<div class="ch"><div><div class="eyebrow">Yönetici · ${fmtShort(m.date)}</div><h2>Maç notunu elle değiştir</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
      <div class="elist">${rows}</div><button class="btn primary block" data-act="saveEl" data-id="${esc(m.id)}">${ICON.check} Kaydet, kartları güncelle</button>`}
  if(t==="stats"){const m=S.matches.find(x=>x.id===S.sheet.mid);return m&&S.admin&&(m.state==="takim"||m.state==="bitti")?inM(m,()=>statEntry(m)):""}
  if(t==="rules")return `<div class="ch"><h2>Puanlama</h2><button class="btn sm" data-act="close">Kapat</button></div>`+viewKurallar(true);
  if(t==="share")return sheetShare();if(t==="pm")return sheetPM();
  return t==="inapp"?sheetInApp():t==="bkKey"?sheetBkKey():t==="delAcc"?sheetDelAcc():t==="ligs"||t==="hub"?sheetHub():t==="teamNew"?sheetTeamNew():t==="hos"?sheetHos():t==="kur"?sheetKur():t==="zSira"?sheetZSira():t==="login"?sheetLogin():t==="player"?sheetPlayer():t==="pedit"?sheetPEdit():t==="me"?(isMember()&&!S.admin?"":sheetMe()):t==="add"?sheetAdd():t==="cmp"?sheetCmp():t==="arch"?sheetArch():t==="ext"?sheetExt():t==="txt"?`<div class="ch"><h2>Metni kopyala</h2><button class="mzic" data-act="close" aria-label="Kapat">${ICON.x}</button></div><p class="muted small">Metni basılı tutup seç ve kopyala.</p><textarea readonly rows="14" style="width:100%">${esc(S.f.copyTx||"")}</textarea>`:""}

/* ================= Parçalar ================= */
const SIL=`<svg viewBox="0 0 100 104" aria-hidden="true"><circle cx="50" cy="33" r="21" fill="currentColor"/><path d="M8 104c2-27 19-42 42-42s40 15 42 42z" fill="currentColor"/></svg>`;
const BALL=`<svg class="ball" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z" fill="currentColor"/></svg>`;
function timeSel(id,bind,val){val=String(val||"21:00").slice(0,5);const o=[];for(let h=0;h<24;h++)for(const mm of["00","15","30","45"]){const t=String(h).padStart(2,"0")+":"+mm;o.push(t)}if(!o.includes(val))o.push(val);
  return `<select id="${id}" data-bind="${bind}" class="tsel">${o.map(t=>`<option${t===val?" selected":""}>${t}</option>`).join("")}</select>`}
const teamIni=(n,o)=>{const w=String(n||"").trim().split(/\s+/).filter(Boolean);let ini=(w.length>1?w[0][0]+w[1][0]:(w[0]||"?").slice(0,2));
  if(o){const v=String(o).trim().split(/\s+/).filter(Boolean);const oi=(v.length>1?v[0][0]+v[1][0]:(v[0]||"?").slice(0,2));
    if(oi.toLocaleUpperCase("tr")===ini.toLocaleUpperCase("tr")&&n!==o){const j=w.findIndex((x,i)=>x!==v[i]);const ww=w[j<0?0:j]||"";let q=1;while(q<ww.length&&(v[j<0?0:j]||"").slice(0,q+1)===ww.slice(0,q+1))q++;ini=ww[0]+(ww[q]||ww[1]||"")}}
  return ini.toLocaleUpperCase("tr")};
let _bid=0;
function ballSvg(cx,cy,r,col){const id="yb"+(_bid++);const f=v=>v.toFixed(2);
  const pent=(x,y,rr,a0)=>[...Array(5)].map((_,i)=>{const a=a0+i*2*Math.PI/5;return f(x+rr*Math.cos(a))+","+f(y+rr*Math.sin(a))}).join(" ");
  const ri=r*.32,ro=r*.3;let out="",seam="";
  for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;
    seam+=`M${f(cx+ri*Math.cos(a))} ${f(cy+ri*Math.sin(a))}L${f(cx+r*.68*Math.cos(a))} ${f(cy+r*.68*Math.sin(a))}`;
    out+=`<polygon points="${pent(cx+(r*.68+ro)*Math.cos(a),cy+(r*.68+ro)*Math.sin(a),ro,a+Math.PI)}" style="fill:${col}"/>`}
  return `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/><g clip-path="url(#${id})">${out}</g><polygon points="${pent(cx,cy,ri,-Math.PI/2)}" style="fill:${col}"/><path d="${seam}" style="stroke:${col}" stroke-width="${f(r*.08)}" fill="none"/>`}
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
const lastSide=id=>{const F=fin();for(let i=F.length-1;i>=0;i--){const sd=playSide(F[i],id);if(sd)return sd}return""};
// fotoğraf hizalama: saydam kesik fotoğrafta başı bul, herkesi aynı ölçek ve konuma getir
function photoNormC(img){const W=256,H=320;const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(img,0,0,W,H);
  const d=g.getImageData(0,0,W,H).data;const row=y=>{let a=-1,b=-1,n=0;for(let x=0;x<W;x++){if(d[(y*W+x)*4+3]>60){if(a<0)a=x;b=x;n++}}return{a,b,n}};
  let y0=-1;for(let y=0;y<H;y++){if(row(y).n>=6){y0=y;break}}if(y0<0)return null;
  // önce kaba baş genişliği, sonra baş ortasındaki satırlardan ölçüm
  const band=(f,t)=>{const L=[];for(let y=Math.round(y0+f);y<=Math.min(H-1,Math.round(y0+t));y++){const r=row(y);if(r.n>=6)L.push(r)}return L};
  const med=A=>{const s=A.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
  const w0=med(band(10,24).map(r=>r.b-r.a))||40;const hh=w0*1.45;
  const B=band(hh*.30,hh*.60);if(B.length<4)return null;const hw=med(B.map(r=>r.b-r.a));const cx=med(B.map(r=>(r.a+r.b)/2));
  // gövde başlamadan önceki en geniş baş satırını kullan: kulaklar dahil
  if(hw<20)return null;return{y0,hw,cx}}
function photoNorm(src){return new Promise(ok=>{const img=new Image();img.onload=()=>{try{const m=photoNormC(img);if(!m)return ok(null);
  const W=256,H=320,HW=124,TOP=24;const s=Math.max(.55,Math.min(1.9,HW/m.hw));const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");g.imageSmoothingQuality="high";
  g.setTransform(s,0,0,s,W/2-m.cx*s,TOP-m.y0*s);g.drawImage(img,0,0,W,H);g.setTransform(1,0,0,1,0,0);
  const gr=g.createLinearGradient(0,236,0,300);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(1,"rgba(0,0,0,0)");g.globalCompositeOperation="destination-in";g.fillStyle=gr;g.fillRect(0,0,W,H);
  let u=c.toDataURL("image/webp",.9);if(!/^data:image\/webp/.test(u))u=c.toDataURL("image/png");ok({u,m,s})}catch(e){ok(null)}};img.onerror=()=>ok(null);img.src=src})}
const PHN={};const phKey=d=>d?d.length+":"+d.slice(-32):"";
// bütün fotoğrafları aynı ölçeğe getir; sonuç telefonda saklanır, foto değişince yeniden yapılır
async function photoNormAll(){if(photoNormAll.b)return;photoNormAll.b=1;const swap=()=>{const sw=new Map();for(const[id,d]of Object.entries(S.photos||{})){const n=PHN[id];if(n&&n.u&&n.k===phKey(d)&&BU.has(d))sw.set(BU.get(d),blobU(n.u))}if(sw.size)document.querySelectorAll("img").forEach(im=>{const u=sw.get(im.getAttribute("src"));if(u)im.setAttribute("src",u)})};
  try{if(!photoNormAll.c){photoNormAll.c=1;const c=await idbGet("phn");if(c&&c.v===1&&c.m)Object.assign(PHN,c.m);swap()}
  // eksik olanları açılışı yormadan, birer birer ve arada nefes alarak hazırla
  let ch=0,nc=0;for(const[id,d]of Object.entries(S.photos||{})){if(!/^data:image\//.test(d||""))continue;const k=phKey(d);if(PHN[id]&&PHN[id].k===k)continue;
    await new Promise(r=>setTimeout(r,ch||nc?120:1500));if((S.photos||{})[id]!==d)continue;const r=await photoNorm(d);PHN[id]={k,u:r?r.u:""};if(r)ch++;else nc=1}
  for(const id of Object.keys(PHN))if(!(S.photos||{})[id])delete PHN[id];
  if(ch||nc)idbSet("phn",{v:1,m:PHN});if(ch)swap()}catch(_){}finally{photoNormAll.b=0}}
// fotoğraflar sayfaya kısa blob adresiyle girer: her çizimde megabaytlarca base64 metin işlenmez, çözülmüş görsel tekrar kullanılır
const BU=new Map();function blobU(d){if(!d)return"";let u=BU.get(d);if(u)return u;try{const i=d.indexOf(","),m=d.slice(5,d.indexOf(";")),b=atob(d.slice(i+1)),a=new Uint8Array(b.length);for(let k=0;k<b.length;k++)a[k]=b.charCodeAt(k);u=URL.createObjectURL(new Blob([a],{type:m}))}catch(_){u=d}BU.set(d,u);return u}
const PHID={};
const photoOf=id=>{const d=S.photos[id];if(!d||!/^data:image\//.test(d))return"";const n=PHN[id];let u;if(n&&n.k===phKey(d))u=blobU(n.u||d);else{if(!photoNormAll.q){photoNormAll.q=1;setTimeout(()=>{photoNormAll.q=0;photoNormAll()},300)}u=blobU(d)}u+="#p"+id;PHID[u]=id;return u};
// 3B: fotoğrafın arkası her yerde kartın rengi (FC kartının içi hariç; o zaten kart renginde)
function phZemin(root){(root||document).querySelectorAll("img").forEach(im=>{const id=PHID[im.getAttribute("src")];if(!id)return;const k=im.parentElement;if(!k||k.closest(".fc,.yp-kc,.zkh,.yp")||k.dataset.zbg===id)return;const c=zAvRenk(P(id)||{id});k.style.setProperty("background",c[0],"important");k.style.setProperty("color",c[1],"important");k.dataset.zbg=id})}
// 3B: eski seviye renkli yuvarlak yerine eğik hap (zAv ile aynı renkler); boy eski .av sınıflarından gelir
// eski yerleşim sınıfını koruyan eğik hap avatar (boy o sınıftan gelir)
function zAvC(p,cls){const ph=p&&p.id?photoOf(p.id):"";const [bg,fg]=zAvRenk(p);return `<span class="${cls} zav2${ph?" hasph":""}" style="--zb:${bg};--zf:${fg}"><span class="zav-p">${ph?`<img src="${esc(ph)}" alt="" loading="lazy">`:`<i>${esc(initials((p&&p.name)||"?"))}</i>`}</span></span>`}
function avatar(p,size){const ph=photoOf(p.id);const [bg,fg]=zAvRenk(p);return `<span class="av zav2${size?" "+size:""}${ph?" hasph":""}" style="--zb:${bg};--zf:${fg}"><span class="zav-p">${ph?`<img src="${esc(ph)}" alt="">`:`<i>${esc(initials(p.name))}</i>`}</span></span>`}
function avatarO(p){return `<span class="avw">${avatar(p)}<b class="ab num">${ovrOf(p.id)}</b></span>`}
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
      const gap=(now-matchTs(M[0]))/D;if(gap>21){const g=Math.min(20,(gap-21)*.7);tempo-=g;parts.push(["Uzun ara","takım "+Math.round(gap/7)+" haftadır maç yapmadı",-g])}
      const lg=p.status_log||[];let back=null;for(let x=lg.length-1;x>=0;x--){if(lg[x].type==="sakat"||lg[x].type==="hasta"){const h=lg.slice(x+1).find(e=>e.type==="hazir");if(h)back={at:Date.parse(h.at),t:lg[x].type};break}}
      if(back&&stOf(p)==="hazir"&&now-back.at<=42*D){const after=M.filter(m=>matchTs(m)>=back.at&&inM(m)).length;const pen=after>=2?0:after===1?8:15;if(pen){tempo-=pen;parts.push([back.t==="sakat"?"Sakatlık dönüşü":"Hastalık dönüşü",after?"dönüşten sonra 1 maç oynadı":"dönüşten sonra henüz oynamadı",-pen])}}
      tempo=Math.max(30,Math.min(100,tempo));
      const age=ageOf(p);const old=age!=null&&age>30?age-30:0;
      const rec=KREC+Math.min(48,old*8);// toparlanma süresi (saat)
      let k=60+.4*tempo;
      // maç yorgunluğu
      const last=M.find(inM);let fat=0,ready=null;
      if(last){const t=(now-matchTs(last))/H-1;if(t<rec){
        let d=22+Math.min(14,old*1.2)+(tempo<70?6:0);const tr=trkOf(last,id);
        if(tr&&tr.km!=null){const x=clamp((+tr.km-5)*4+((+tr.spr||20)-20)*.15,-8,10);d+=x;parts.push(["Gerçek koşu",fN1(+tr.km)+" km"+(tr.spr!=null?" · "+tr.spr+" sprint":"")+" (Akıllı Saha)",0])}
        const prev=M.filter(inM)[1];if(prev&&(matchTs(last)-matchTs(prev))/D<4)d+=6;
        fat=d*Math.pow(Math.max(0,1-Math.max(0,t)/rec),1.2);ready=matchTs(last)+(rec+1)*H;
        if(fat>=.5)parts.push(["Maç yorgunluğu",(old?age+" yaş, toparlanma "+(Math.round(rec/24*2)/2).toString().replace(".",",")+" gün · ":"")+fmtRec(ready),-fat])}}
      k-=fat;
      const st=stOf(p);if(st==="sakat"||st==="hasta"){k=Math.min(k,40);parts.push([STATUS[st].label,"şu an oynayamıyor",0])}
      k=Math.round(Math.max(20,Math.min(100,k)));
      r={k,n,of:M.length,tempo:Math.round(tempo),parts,ready,lv:k>=80?"hi":k>=60?"md":"lo",l:k>=80?"Zinde":k>=60?"Orta":"Düşük"}}}
  return S._kc[id]=r}
function fmtRec(ts){const d=new Date(ts),n=new Date();const dd=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);
  const hh=String(d.getHours()).padStart(2,"0")+":00";return "tamamen düzelir: "+(dd<=0?"bugün "+hh:dd===1?"yarın "+hh:GUNLER[d.getDay()]+" "+hh)}
const kondBar=(id,cls)=>{const c=kondOf(id);return c?`<span class="kbar k${c.lv}${cls?" "+cls:""}" title="Kondisyon %${c.k}" aria-label="Kondisyon yüzde ${c.k}, ${c.l}"><i style="width:${c.k}%"></i></span>`:""};
const kondChip=id=>{const c=kondOf(id);return c?`<span class="kchip k${c.lv}" title="Kondisyon">${ICON_BOLT}%${c.k}</span>`:""};
const ICON_MOON='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const ICON_BOLT='<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M13.2 2 4.5 13.4h6.1L9.8 22l8.7-11.4h-6.1z"/></svg>';
function kondCard(p){const c=kondOf(p.id);if(!c)return"";
  const top=c.parts.slice().sort((a,b)=>a[2]-b[2])[0];const gk=c.parts.find(x=>x[0]==="Gerçek koşu");const why=(c.k<100&&top?(top[0]==="Maç yorgunluğu"?"Maç yorgunluğu · "+String(top[1]).split("· ").pop():top[0]==="Sakat"||top[0]==="Hasta"?top[0]:top[0]):"")+(gk&&c.k<100?" · "+String(gk[1]).split(" (")[0]+" koştu":"");
  return `<div class="kcard k${c.lv}"><div class="kch">${ICON_BOLT}<span>Kondisyon</span><b class="num">%${c.k}</b><em>${c.l}</em></div><span class="kbar k${c.lv} big"><i style="width:${c.k}%"></i></span>${why?`<small>${esc(why)}</small>`:""}</div>`}
function stChip(p){const st=stOf(p);if(st==="hazir")return"";const x=STATUS[st];const u=p.status?.until?" · "+fmtShort(p.status.until)+"'e kadar":"";return`<span class="chip ${x.cls}"><span class="dot"></span>${x.label}${u}</span>`}

/* ================= Maç sekmesi ================= */
const openMatch=()=>S.matches.filter(m=>!mDone(m)&&!isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b))[0];
/* Bu hafta sekmeleri: Maç / Oyunlar / Haberler */
let BH=null;const bh=(k,x)=>{if(BH&&x){BH[k].push(x);return""}return x||""};
function bhWrap(top,mac){const B=BH;BH=null;const T=[["mac","Maç",mac+B.mac.join("")],["oyun","Oyunlar",B.oyun.join("")]].filter(t=>t[2].trim());
  if(T.length<2)return top+(T[0]?T[0][2]:"");let k=S.f.bht;if(!T.some(t=>t[0]===k))k=T[0][0];
  return top+`<div class="bht" role="tablist">${T.map(([id,l])=>`<button class="${id===k?"on":""}" role="tab" aria-selected="${id===k}" data-act="bhTab" data-v="${id}">${l}</button>`).join("")}</div><div class="bhp">${T.find(t=>t[0]===k)[2]}</div>`}
function viewMac(){if(S.tab==="mac"&&pgRestore())return viewOyun();if(S.fol||S.players.length)return zAna();
  if(!S.players.length)return `<section class="card"><div class="empty emp2">${empIc("kisi","pink")}<h3>Önce kadroyu kur</h3><p>${S.admin?"Kartlar sekmesinden oyuncuları ekle.":"Yönetici oyuncuları ekleyince maçlar burada görünür."}</p>${S.admin?'<button class="btn primary" data-act="tab" data-tab="kartlar">Oyuncu ekle</button>':""}</div></section>`;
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
const DU_K={gol:"Senden çok gol atarım",asist:"Senden çok asist yaparım",ga:"Senden çok skora katkı yaparım",km:"Senden çok koşarım",pa:"Senden çok pas arası yaparım",tk:"Senden çok top kaparım",pas:"Senden çok pas yaparım",isa:"Paslarım seninkinden isabetli olur",tm:"Bu maçı biz alırız",kl2:"Sana en az 2 gol atarım",kl0:"Bana gol atamazsın"};
const DU_T={gol:"Gol düellosu",asist:"Asist düellosu",ga:"Skor katkısı düellosu",km:"Koşu düellosu",pa:"Pas arası düellosu",tk:"Top kapma düellosu",pas:"Pas düellosu",isa:"İsabet düellosu",tm:"Takım düellosu",kl2:"Kaleci düellosu",kl0:"Kaleci düellosu"};
const DU_TR={km:1,pa:1,tk:1,pas:1,isa:1};const duK=k=>DU_K[k]||"Notum seninkinden yüksek olur";const duT=k=>DU_T[k]||"Düello";
const DU_ERR={kuruluyor:"Kadro yeniden kuruluyor, teklif bekliyor",closed:"Maç başladı, düello kapandı",dolu:"3 teklif hakkın doldu",rdolu:"Rakibin 3 düello kabul etmiş, yeri yok",kdolu:"3 kabul hakkın doldu",var:"Bu rakiple bu konuda zaten düellon var",uye:"Bu oyuncunun hesabı yok",kadro:"İkiniz de bu maçın kadrosunda olmalısınız",takim:"Bu düello için karşı takımlarda olmalısınız",kaleci:"Bu düello kaleciyle yapılır",yok:"Düello bulunamadı",auth:"Önce giriş yapmalısın",value:"Rakip ve iddia seç"};
const DU_IC='<svg viewBox="0 0 24 24" fill="none" stroke="#06222A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l6 8-6 8M18 4l-6 8 6 8"/></svg>';
function duLoad(force){if(!isMember()||S.fol||!myPid())return;if(DU.at===-1||(!force&&Date.now()-DU.at<60000))return;DU.at=-1;
  rpc("duel_list",{}).then(r=>{DU.at=Date.now();if(r&&r.ok){const o=JSON.stringify([DU.rows,DU.kings]);DU.rows=r.rows||[];DU.kings=r.kings||[];if(o!==JSON.stringify([DU.rows,DU.kings])&&S.tab==="mac"&&!S.sheet&&!S.view)render(true)}setTimeout(sonucPop,600)}).catch(()=>{DU.at=Date.now()-50000;setTimeout(sonucPop,600)})}
function duVal(m,d,id){const k=d.k;if(k==="not"){const r=mDone(m)&&S.mInfo[m.id]&&S.mInfo[m.id].pts[id];return r&&isFinite(r.pts)?Math.round(r.pts*10)/10:null}if(m.state!=="bitti"||m.score_a==null)return null;
  if(DU_TR[k]){const t=trkOf(m,id);const v=t?+t[k]:NaN;return isFinite(v)?v:null}const o=(m.stats||{})[id]||{};const g=+o.g||0,a=+o.a||0;
  if(k==="tm"){const sd=sideOf(m,id);return sd==="A"?+m.score_a||0:sd==="B"?+m.score_b||0:null}return k==="gol"?g:k==="asist"?a:k==="ga"?g+a:null}
function duRes(m,d,me){const ot=d.a===me?d.b:d.a;
  if(d.k==="kl2"||d.k==="kl0"){if(m.state!=="bitti"||m.score_a==null)return null;const sh=d.k==="kl2"?d.a:d.b;const g=+((m.stats||{})[sh]||{}).g||0;const shWin=d.k==="kl2"?g>=2:g>=1;const iSh=me===sh;return{x:iSh?g:null,y:iSh?null:g,r:(iSh?shWin:!shWin)?"G":"M"}}
  const x=duVal(m,d,me),y=duVal(m,d,ot);if(x==null||y==null)return null;return{x,y,r:x>y?"G":x<y?"M":"B"}}
// bu iki oyuncu arasında açılabilecek iddialar: takım ve kaleci düelloları yalnızca karşı takımlarda
function duKinds(m,me,ot){const sa=sideOf(m,me),sb=sideOf(m,ot);const K=["gol","asist","ga","km","pa","tk","pas","isa"];if(sa&&sb&&sa!==sb){K.push("tm");const kMe=roleIn(m,me,sa)==="KL",kOt=roleIn(m,ot,sb)==="KL";if(kOt&&!kMe)K.push("kl2");if(kMe&&!kOt)K.push("kl0")}return K}
function duRec(me){let w=0,l=0;(DU.rows||[]).forEach(d=>{if(d.s!=="kabul"||(d.a!==me&&d.b!==me))return;const m=S.matches.find(x=>x.id===d.m);const r=m&&!duBz(m,d)&&duRes(m,d,me);if(r){if(r.r==="G")w++;else if(r.r==="M")l++}});return{w,l}}
const duNum=(d,v)=>v==null?"":d.k==="not"||d.k==="km"?fN(v):d.k==="isa"?"%"+v:v;const duBek=d=>DU_TR[d.k]?"Saha verisi bekleniyor":d.k==="not"?"Notlar bekleniyor":"Skor bekleniyor";
const duOpen=m=>m.state==="takim"&&Date.now()<matchTs(m);
const DU_MAX=3;
function duMine(m,me){const pl=plAll(m);return (DU.rows||[]).filter(x=>x.m===m.id&&(x.a===me||x.b===me)&&(x.s==="gecersiz"||pl.includes(x.a)&&pl.includes(x.b)))}
// geçersiz düellonun nedeni: kadrodan çıkan oyuncu ya da eksik saha verisi
// kadro değişince takım ve kaleci düellosunun koşulu bozulur (sunucuda private.duel_kadro_bozuk ile aynı)
const duBz=(m,d)=>{if(d.k!=="tm"&&d.k!=="kl2"&&d.k!=="kl0")return"";const sa=sideOf(m,d.a),sb=sideOf(m,d.b);if(!sa||!sb)return"";if(sa===sb)return"takim";
  if(d.k==="kl2"&&roleIn(m,d.b,sb)!=="KL")return"kaleci";if(d.k==="kl0"&&roleIn(m,d.a,sa)!=="KL")return"kaleci";return""};
const DU_BZ={takim:"Kadro değişti, ikiniz aynı takımdasınız",kaleci:"Kadro değişti, kaleci değişti"};
const duGcs=(m,d,on)=>{const pl=plAll(m);if(!pl.includes(d.a)||!pl.includes(d.b))return"Oyunculardan biri kadrodan çıktığı için düello sayılmadı.";const bz=duBz(m,d);if(bz)return DU_BZ[bz]+"; düello sayılmadı.";return `${on?on+" için":"Bir oyuncu için"} saha verisi girilmediğinden düello sayılmadı.`}
/* kadro açıklanmadan önce: düello görünür ama kapalıdır */
function duelWait(){const me=myPid();if(!isMember()||S.fol||!me)return"";duLoad();const rc=DU.rows?duRec(me):{w:"–",l:"–"};
  return th2Kart("thC duw",DU_IC,"Düello","Kadro bekleniyor",[["Galibiyet",rc.w],["Yenilgi",rc.l]],`<span class="duw-n">Kadrolar açıklanınca açılır</span>`)}
function duelCard(m){const me=myPid();if(!isMember()||S.fol||!me||isExt(m)||m.state==="kayit")return"";duLoad();if(!DU.rows)return"";if(!plAll(m).includes(me))return"";
  const M=esc(m.id);const open=duOpen(m);const D=duMine(m,me).filter(d=>d.s!=="red"&&d.s!=="iptal");
  const B=(act,t)=>`<button class="thk-c" data-act="${act}" data-id="${M}">${t}</button>`;
  if(open){const inc=D.filter(d=>d.s==="bekliyor"&&d.b===me).length,pen=D.filter(d=>d.s==="bekliyor").length;const out=D.filter(d=>d.a===me).length,acc=D.filter(d=>d.b===me&&d.s==="kabul").length;
    if(!D.length){const rc=duRec(me);return th2Kart("thC",DU_IC,"Düello",DU_MAX+" teklif hakkın var",[["Galibiyet",rc.w],["Yenilgi",rc.l]],B("duNew","Meydan oku"))}
    return th2Kart("thC",DU_IC,"Düello",inc?inc+" meydan okuma":pen?"Yanıt bekleniyor":"Maçta belli olur",[["Teklifin",out+"/"+DU_MAX],["Kabul ettiğin",acc+"/"+DU_MAX]],B("duList",inc?"Yanıtla":"Düellolar"))}
  const A=D.filter(d=>d.s==="kabul");const nv=D.filter(d=>d.s==="gecersiz").length;if(!A.length&&!nv)return"";
  if(!A.length)return th2Kart("thC",DU_IC,"Düello","Sayılmadı",[["Düello",nv],["Sayılmayan",nv]],B("duList","Düellolar"));
  const R=A.map(d=>duRes(m,d,me));const dn=R.filter(Boolean);
  if(!dn.length)return th2Kart("thC",DU_IC,"Düello",m.state==="bitti"?"Sonuç bekleniyor":"Maçta belli olur",[["Düello",A.length],["Sonuçlanan",0]],B("duList","Düellolar"));
  const w=dn.filter(r=>r.r==="G").length,l=dn.filter(r=>r.r==="M").length;
  return th2Kart("thC",DU_IC,"Düello",dn.length<A.length?`${dn.length}/${A.length} sonuçlandı`:w>l?"Önde bitirdin":w<l?"Geride kaldın":"Berabere",[["Kazandın",w],["Kaybettin",l]],B("duList","Sonuçlar"))}
/* Ben › Sezonum › Detaylar: sezondaki maçlar tek tek */
const duPl=(me,id,val,cls)=>`<div class="dz3-p ${cls||""}">${zAv(id,56)}<b>${id===me?"Sen":esc(shortName(nameOf(id)))}</b>${val!==""&&val!=null?`<em class="num">${val}</em>`:""}</div>`;
function duKal(d,inb){if(!d.e)return"";const dk=Math.ceil((d.e-Date.now())/6e4);if(dk<=0)return"";return inb?` Yanıt için ${dk} dk kaldı.`:` ${dk} dk içinde yanıt gelmezse iptal olur, hakkın geri gelir.`}
function duCard(m,d,me,open,soz,dolu,shr){const ot=d.a===me?d.b:d.a;const on=esc(firstName(nameOf(ot)));const r=d.s==="kabul"?duRes(m,d,me):null;const iA=d.a===me;let st,sc="",q=`“${duK(d.k)}.”`,ft="",bt="",va="",vb="",ca="",cb="";
    if(d.s==="bekliyor"&&!iA){st="Yanıt bekliyor";ft=dolu?`${on} sana meydan okudu. 3 kabul hakkın doldu.`:`${on} sana meydan okudu. Var mısın?${duKal(d,true)}`;bt=open?`<div class="dz3-b">${zDug("Yokum","duNo",` data-v="${d.id}"`,"acik")}${zDug("Varım","duYes",` data-v="${d.id}"${dolu?" disabled":""}`,"koyu")}</div>`:""}
    else if(d.s==="bekliyor"){st="Yanıt bekliyor";ft=`${on} henüz yanıt vermedi.${duKal(d)}`;bt=open?`<div class="dz3-b">${zDug("Geri çek","duCancel",` data-v="${d.id}"`,"acik")}</div>`:""}
    else if(d.s==="gecersiz"){st="Sayılmadı";const pl=plAll(m);const eks=DU_TR[d.k]&&pl.includes(d.a)&&pl.includes(d.b)?[d.a,d.b].filter(id=>!trkOf(m,id)):[];ft=duGcs(m,d,eks.length===1?(eks[0]===me?"Senin":esc(firstName(nameOf(eks[0])))):"")}
    else if(d.s==="kabul"&&duBz(m,d)){st=m.state==="bitti"?"Sayılmadı":"Sayılmayacak";ft=DU_BZ[duBz(m,d)]+"; bu düello sayılmaz."}
    else if(!r){st=m.state==="bitti"?duBek(d):"Maçta belli olur";ft=m.state==="bitti"?"Sonuç veri girilince belli olur.":"Söz verildi. Gerisini saha söyler."}
    else{const mx=duNum(d,r.x),ox=duNum(d,r.y);va=iA?mx:ox;vb=iA?ox:mx;const w=r.r==="G",l=r.r==="M";st=w?"Haklı çıktın":l?"Bu sefer olmadı":"Berabere";sc=w?"w":l?"l":"";
      const mine=w?"win":l?"lose":"",their=w?"lose":l?"win":"";ca=iA?mine:their;cb=iA?their:mine;
      q=`${duT(d.k)} ${w?"senin":l?"rakibinde":"ortada kaldı"}`;ft=w?`${on} çok konuştu, sen yaptın.`:l?`Bu sefer ${on} haklı çıktı.`:"Kimse haklı çıkmadı."}
    const etr=sc==="w"?"yesil":sc==="l"?"kirmizi":st==="Sayılmadı"||st==="Sayılmayacak"||st==="Berabere"?"gri":"turuncu";
    return zKart(`<div class="dz3-ct">${zEtiket(st,etr)}</div><div class="dz3-v">${duPl(me,d.a,va,ca)}<span class="dz3-k">${esc(duKisa(d.k))}</span>${duPl(me,d.b,vb,cb)}</div><b class="dz3-q">${q}</b>${ft?`<p class="dz3-f">${ft}</p>`:""}${soz&&r?`<p class="dz3-f">“${duK(d.k)}” ${iA?"demiştin":"demişti"}</p>`:""}${bt}`,"dz3-c")}

/* sonuç ekranları: uygulama açılınca bir kez. Düello tek tek, oylama afiş. */
const AF_C={n8:"#3DF2A6",n7:"#8BE04E",n65:"#E3C33C",n6:"#EE8A2A",n5:"#FF7A93"};
/* Haftanın düello kralı: sunucu belirler (lider kesinleşince; zirvede eşitlikte ortak krallar). Yalnız unvan: kaptanı yönetici seçer. */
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
function duSerit(m){if(!isMember()||S.fol||typeof DU==="undefined")return"";const pm=duPrevM(m);const k=pm&&duKingRec(pm.id);const ks=duKs(k);if(!ks.length)return"";
  const me=ks.includes(myPid());const w=(k.top||[]).find(r=>r.p===ks[0]);const o=ks.length>1;
  const t=me?(o?"Ortak düello kralısın":"Düello kralı sensin"):(o?"Düello kralları: ":"Düello kralı: ")+esc(duKAd(k,x=>firstName(nameOf(x))));
  const s=(w?w.w+" – "+w.l+" · ":"")+esc(fmtShort(pm.date))+" düelloları";
  return `<button class="ymf ymf-du1" data-act="duKralOpen" data-id="${esc(pm.id)}">${KRL_TAC}<span><b>${t}</b><small>${s}</small></span><i aria-hidden="true">›</i></button>`}
const PG_BK='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
function pgOpen(o){const nw=S.tab!=="oyun";S.pg=o;S.sheet=null;S.view=null;S.tab="oyun";try{LS.set("y_pg",JSON.stringify({o,t:Date.now()}))}catch(_){}if(nw)window.scrollTo(0,0);sesSave()}
function pgBack(){S.pg=null;try{LS.set("y_pg","")}catch(_){}S.tab="oyna";try{history.replaceState(null,"","#oyna")}catch(_){}render(true);window.scrollTo(0,0);sesSave()}
function pgRestore(){if(pgRestore.d)return false;pgRestore.d=1;try{const x=S._ses&&S._ses.pg?{o:S._ses.pg}:null;if(x&&x.o&&x.o.type==="duello"&&S.matches.some(m=>m.id===x.o.mid)){S.pg=x.o;S.tab="oyun";setTimeout(()=>render(true),0);return true}}catch(_){}return false}
const GM_BELL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.6 2H4.4z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>';
const GM_AYAR='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.2-1.3L14 3h-4l-.4 2.4a7 7 0 0 0-2.2 1.3l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.2 1.3L10 21h4l.4-2.4a7 7 0 0 0 2.2-1.3l2.3.9 2-3.4-2-1.5c.1-.4.1-.9.1-1.3z"/></svg>';
const GM_INFO='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r=".9" fill="currentColor" stroke="none"/></svg>';
function gmHead(g,X,t,v){const n=gmNotes(g).filter(x=>x.nw).length;const ad="Düello";
  return `<header class="bjh gph gph-${g}">${X.replace('class="mzic"','class="oda-bk"')}<h1>${t}</h1><button class="bj-b" data-act="gmNotes" data-v="${g}" aria-label="${ad} bildirimleri${n?`, ${n} yeni`:""}">${GM_BELL}${n?`<b class="num">${n>9?"9+":n}</b>`:""}</button><button class="bj-i" data-act="gmInfo" data-v="${g}" aria-label="${ad} kuralları">${GM_INFO}</button><button class="bjh-v" data-act="gmInfo" data-v="${g}" aria-label="${esc(v[1])}: ${esc(String(v[0]))}"><b class="num">${esc(String(v[0]))}</b><small>${esc(v[1])}</small></button></header>`}
function gmNotes(g){const me=myPid();const O=[];if(!me)return O;
  const R=(DU.rows||[]).filter(d=>d.a===me||d.b===me).slice().sort((a,b)=>b.id-a.id).slice(0,12);
  R.forEach(d=>{const ot=d.a===me?d.b:d.a;const n=esc(shortName(nameOf(ot)));const k=esc(DU_T[d.k]||"Düello");
    if(d.s==="bekliyor")O.push({nw:d.b===me,p:ot,t:d.b===me?`<b>${n}</b> sana meydan okudu: ${k}.`:`<b>${n}</b> teklifine henüz yanıt vermedi: ${k}.`});
    else if(d.s==="kabul")O.push({p:ot,t:d.a===me?`<b>${n}</b> teklifini kabul etti: ${k}.`:`<b>${n}</b> ile ${k.toLocaleLowerCase("tr")} başladı.`});
    else if(d.s==="gecersiz")O.push({p:ot,t:`<b>${n}</b> ile ${k.toLocaleLowerCase("tr")} sayılmadı: kadro ya da saha verisi değişti.`});
    else if(d.s==="red")O.push({p:ot,t:d.a===me?`<b>${n}</b> teklifini reddetti. Hakkın geri geldi.`:`<b>${n}</b> teklifini reddettin.`});
    else if(d.s==="iptal"&&d.a===me)O.push({p:ot,t:`<b>${n}</b> 1 saat içinde cevap vermedi: ${k}. Hakkın geri geldi.`})});
  (DU.kings||[]).slice(0,3).forEach(k=>{const ks=duKs(k);if(!ks.length)return;const o=ks.length>1;O.push({ic:"kupa",t:ks.includes(me)?(o?`Haftanın ortak düello kralısın!`:`Haftanın düello kralı sensin!`):`Haftanın düello ${o?"kralları":"kralı"} <b>${esc(duKAd(k,x=>shortName(nameOf(x))))}</b>.`})});return O}
function sheetGmNotes(){const g="du";const N=gmNotes(g);const ck="duello";const on=!(PUSH.off||[]).includes(ck);
  const ic=n=>n.p?avatar(P(n.p)||{id:n.p,name:"?"},"sm"):`<span class="bn-ic">${n.ic==="kupa"?dIcon("kupa","gold",22):dIcon("kilic","cyan",22)}</span>`;
  return `<div class="ch"><div><div class="eyebrow">Düello</div><h2>Bildirimler</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
  ${N.length?`<ul class="bn">${N.map(n=>`<li><button class="${n.nw?"new":""}" data-act="close">${ic(n)}<span class="bn-t">${n.t}</span></button></li>`).join("")}</ul>`:`<div class="bcm-e">${dIcon("zil","gold",30)}<b>Henüz bildirim yok</b><span>Meydan okumalar ve yanıtlar burada görünür.</span></div>`}
  ${PUSH.st==="acik"?`<div class="setr nolink" style="margin-top:14px"><span class="setx"><b>Telefon bildirimi</b><small>Meydan okuma, cevap, sonuç ve düello kralı</small></span><button class="sw ${on?"on":""}" data-act="pushCat" data-k="${ck}" role="switch" aria-checked="${on}" aria-label="Telefon bildirimi"><i></i></button></div>`:""}`}
function sheetGmInfo(){
  const li=L=>`<ol class="gmi">${L.map((t,i)=>`<li><i>${i+1}</i><span>${t}</span></li>`).join("")}</ol>`;
  return `<div class="ch"><div><div class="eyebrow">Düello</div><h2>Nasıl oynanır?</h2></div><button class="btn sm" data-act="close">Kapat</button></div>`+li([
    "Kadrolar açıklanınca düellolar açılır, maç başlayınca kapanır.",
    "Maçtaki bir oyuncuya meydan oku: gol, asist, koşu, pas, top kapma gibi bir konu seç. Rakip takımdaysa “bu maçı biz alırız” da diyebilirsin.",
    `En çok <b>${DU_MAX} teklif</b> gönderebilir, en çok <b>${DU_MAX} teklif</b> kabul edebilirsin. Reddedilen teklifin hakkı geri gelir; 1 saat cevapsız kalan teklif iptal olur.`,
    "Kazanan maç kaydı ve saha verileriyle belli olur. Saha verisi girilmeyen ya da kadrodan çıkan oyuncunun düellosu sayılmaz; kadro değişip ikiniz aynı takıma düşerseniz ya da kaleci değişirse takım ve kaleci düellosu da sayılmaz. Takım düellosunda berabere maç berabere biter, kupa penaltıları sayılmaz.",
    "Haftanın en çok düello kazananı <b>düello kralı</b> olur. Eşitlikte az kaybeden, sonra çok düello yapan öne geçer; yine eşitse krallar ortak olur.","Düello kralı bir unvandır ve <b>Düello Kralı</b> rozeti kazandırır. Kaptanı yönetici belirler."]);}
function viewOyun(){const t=S.pg&&S.pg.type;const h=t==="duello"?sheetDuello():"";if(!h){S.pg=null;S.tab="mac";return viewMac()}return h}
function rztList(pid){const L=((S.stats[pid]||{}).rzt||[]).slice();
  const kn=(DU.kings||[]).filter(k=>duKs(k).includes(pid)).length;L.push({e:"⚔️",t:"Düello Kralı",d:kn?kn+" kez haftanın düello kralı":"Haftanın düello kralı ol",on:!!kn});
  // Yelek Kupası rozetleri (16 Aralık, kullanıcı kararı): kupa varsa görünür; kazanan takımda olmak yeter
  {const c=S.settings&&S.settings.cup;if(c){const G=cupGecmisL();const cur=cupKazananlar(c);const sum=k=>{let t=0;for(const g of G)if(+g.season!==+c.season)t+=(g[k]||{})[pid]||0;return t+(cur[k==="kaz"?"kaz":"pen"][pid]||0)};
    const kz=sum("kaz"),pn=sum("penk");const ks=G.filter(g=>g.w===pid||(g.kadro||[]).includes(pid)).map(g=>g.season+".");
    L.push({e:"🏆",t:"Kupa Şampiyonu",d:ks.length?ks.join(", ")+" Sezon Yelek Kupası finalini kazandı":"Yelek Kupası finalini kazanan takımda ol",on:!!ks.length});
    L.push({e:"🎯",t:"Penaltı Kahramanı",d:pn?pn+" kez kupada penaltılarla kazandı":"Kupada penaltılarla kazanan takımda ol",on:!!pn});
    L.push({e:"🏅",t:"Kupa Avcısı",d:kz>=CUP_AVCI?kz+" kupa maçı kazandı":kz+" / "+CUP_AVCI+" kupa maçı",on:kz>=CUP_AVCI})}}
  if(!tahminYok()&&BET.feed){const C=BET.feed.rows.filter(c=>c.p===pid&&c.z!=="acik").sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));let st=0,mx=0;for(const c of C){if(c.z==="kazandi"){st++;mx=Math.max(mx,st)}else if(c.z==="kaybetti")st=0}
    const H=(BET.kral&&BET.kral.hist||[]).filter(x=>krHas(x,pid)).length;const T=(on,e,t,d,off)=>L.push({e,t,d:on?d:off,on:!!on,bet:true});
    T(C.some(c=>c.z==="kazandi"&&c.odd>=5),"🎯","Sürpriz Avcısı","5,00 üstü oranı tutturdu","5,00 üstü bir oranı tuttur");
    T(mx>=3,"🔥","Seri Tahminci",mx+" tahmin üst üste tuttu",mx+" / 3 üst üste tahmin");
    T(C.some(c=>c.z==="kazandi"&&(c.legs||[]).length>=3),"🧩","Kombine Ustası","3'lü kombineyi tutturdu","3'lü bir kombine tuttur");
    T(H,"👑","Tahmin Kralı",H+" kez haftanın tahmin kralı","Haftanın tahmin kralı ol");
    const SK=(BET.kings||[]).filter(k=>krHas(k,pid)).map(k=>k.s);T(SK.length,"🏆","Sezonun Tahmin Kralı",SK.map(x=>x+".").join(", ")+" Sezonun tahmin kralı","Bir sezonu tahmin yarışında zirvede bitir")}
  const sh=L.filter(b=>b.shame);return L.filter(b=>b.on&&!b.shame).concat(L.filter(b=>!b.on),sh)}
function rztCnt(){const c={};for(const p of S.players)for(const b of rztList(p.id))if(b.on)c[b.t]=(c[b.t]||0)+1;return c}
/* rozet madalyonları: emoji yerine tek tip çizgi ikon + kategori rengi */
const RZ_C={gol:"#FF8A5C",pas:"#BFE3FF",def:"#CDEBD6",kl:"#D9FF4A",saha:"#E3EEE2",odul:"#FFC94D",oyun:"#FFB38F",utanc:"#D3DCD5"};// 3B renkleri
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
const RZ_M={"Hat-trick":["hat","gol"],"Süper Hat-trick":["hat5","gol"],"Golcü":["gol","gol"],"Haftanın Golü":["file","gol"],"Bitirici":["ok","gol"],"Fırsatçı":["goz","gol"],"Çift Tabanca":["cift","gol"],"Seri Golcü":["alev","gol"],
  "Pasör":["pas","pas"],"Orkestra Şefi":["nota","pas"],"Metronom":["saat","pas"],
  "Duvar":["duvar","def"],"Temizlikçi":["supurge","def"],"Bek Golü":["bek","def"],"Mıknatıs":["miknatis","def"],
  "Kale Bekçisi":["eldiven","kl"],"Gol Atan Kaleci":["eltop","kl"],
  "Maratoncu":["kosu","saha"],"Roket":["roket","saha"],"Maçın En Hızlısı":["hiz","saha"],
  "Maçın Adamı":["yildiz","odul"],"Haftanın Takımı":["forma","odul"],"Kaptan":["kaptan","odul"],"Dev Avcısı":["dev","odul"],"Yükselen":["yukselis","odul"],
  "Düello Kralı":["kilic","oyun"],"Kupa Şampiyonu":["kupa2","odul"],"Penaltı Kahramanı":["ok","odul"],"Kupa Avcısı":["madalya","odul"],"Tahmin Kralı":["tac","oyun"],"Sezonun Tahmin Kralı":["kupa2","oyun"],"Sürpriz Avcısı":["hedef","oyun"],"Seri Tahminci":["seri","oyun"],"Kombine Ustası":["yapboz","oyun"],
  "Ters Köşe":["ters","utanc"],"Fiyasko Ustası":["sasir","utanc"]};
function rzMed(t,cls){const m=RZ_M[t]||["yildiz","saha"];return `<span class="rzm ${cls||""}" style="--c:${RZ_C[m[1]]};background:${RZ_C[m[1]]}" aria-hidden="true"><svg viewBox="0 0 256 256" fill="#0E1A12">${RZ_I[m[0]]}</svg></span>`}
const RZ_D={"Hat-trick":"Tek maçta 3 gol at","Süper Hat-trick":"Tek maçta 5 gol at","Golcü":"Sezonda 10 gol at","Haftanın Golü":"Haftanın golünü at","Bitirici":"Forvet oynarken 3 maç üst üste gol at","Fırsatçı":"Forvette takımının gollerinin yarısından fazlasını at","Çift Tabanca":"Aynı maçta 2 gol, 2 asist yap","Seri Golcü":"3 maç üst üste gol at",
  "Pasör":"Sezonda 10 asist yap","Orkestra Şefi":"Orta sahada bir maçta 3 asist yap","Metronom":"Bir maçta 20 pas at, %90 isabet tut",
  "Duvar":"3 maçta en çok 5 gol ye","Temizlikçi":"Defansta bir maçta 15 pas arası yap","Bek Golü":"Defans oynarken gol at","Mıknatıs":"Bir maçta 10 top kap",
  "Kale Bekçisi":"Kalede bir maçta en çok 3 gol ye","Gol Atan Kaleci":"Kaleciyken gol ya da asist yap",
  "Maratoncu":"Bir maçta 5 km koş","Roket":"28 km/s hıza çık","Maçın En Hızlısı":"Bir maçta takımın en hızlısı ol",
  "Maçın Adamı":"Oylamada maçın adamı seçil","Haftanın Takımı":"Haftanın takımına gir","Kaptan":"Kaptan olduğun maçı kazan","Dev Avcısı":"Kâğıt üstünde zayıf takımla kazan","Yükselen":"Bir sezonda reytingini 3 artır",
  "Tahmin Kralı":"Haftanın tahmin kralı ol","Kupa Şampiyonu":"Yelek Kupası finalini kazanan takımda ol","Penaltı Kahramanı":"Kupada penaltılarla kazanan takımda ol","Kupa Avcısı":"Kupada 3 maç kazanan takımda ol","Sezonun Tahmin Kralı":"Bir sezonu tahmin yarışında zirvede bitir","Sürpriz Avcısı":"5,00 üstü bir oranı tuttur","Seri Tahminci":"3 tahmini üst üste tuttur","Kombine Ustası":"3'lü bir kombineyi tuttur","Düello Kralı":"Haftanın en çok düello kazananı ol",
  
  "Ters Köşe":"Kendi kalene gol at","Fiyasko Ustası":"2 kez maçın fiyaskosu seçil"};
const RZ_K=[["gol","Gol"],["pas","Pas"],["def","Savunma"],["kl","Kaleci"],["saha","Kondisyon"],["odul","Ödüller"],["oyun","Tahmin ve Düello"],["utanc","Eğlencelik"]];
const rzKat=t=>((RZ_M[t]||[])[1]||"saha");
function rztHtml(pid){const L=rztList(pid);if(!L.length)return"";const c=rztCnt();const N=L.filter(b=>!b.shame),n=N.filter(b=>b.on).length;
  const G=RZ_K.map(([k,ad])=>({k,ad,L:L.filter(b=>rzKat(b.t)===k)})).filter(g=>g.L.length);
  let op=S.f.rzK;if(op===undefined){const f=G.find(g=>g.L.some(b=>b.on));op=f?f.k:""}
  const sag=b=>{if(!b.on){const m=String(b.d||"").match(/^(\d+(?:,\d+)?) \/ (\d+)/);return m?`<span class="rzk-s no">${m[1]} / ${m[2]}</span>`:`<span class="rzk-s no">Kilitli</span>`}
    const k=String(b.d||"").match(/^(\d+) (kez|maçta|maç)\b/);return `<span class="rzk-s">${k&&+k[1]>1?k[1]+"×":ICON.check}</span>`};
  const row=b=>{const pr=!b.on&&String(b.d||"").match(/^(\d+(?:,\d+)?) \/ (\d+)/);const pc=pr?Math.min(100,Math.round(parseFloat(pr[1].replace(",","."))/ +pr[2]*100)):0;
    return `<div class="rzk-r ${b.on?(b.shame?"sh":c[b.t]<=2?"rr":""):"lk"}">${rzMed(b.t)}<span class="rzk-t"><b>${esc(b.t)}</b><small>${esc(RZ_D[b.t]||b.d||"")}</small>${b.on&&b.d&&RZ_D[b.t]&&b.d!==RZ_D[b.t]?`<em>${esc(b.d)}</em>`:""}${pr?`<i class="rzk-b" style="--c:${RZ_C[(RZ_M[b.t]||[])[1]]||"#A9B8AD"}"><i style="width:${pc}%"></i></i>`:""}</span>${sag(b)}</div>`};
  const kat=g=>{const on=g.L.filter(b=>b.on);const tot=g.L.filter(b=>!b.shame).length||g.L.length;const o=op===g.k;const col=RZ_C[g.k];
    return `<div class="rzk${o?" op":""}"><button class="rzk-h" data-act="rzK" data-v="${g.k}" aria-expanded="${o}"><span class="rzk-m">${(on.length?on:g.L).slice(0,3).map(b=>rzMed(b.t,"sm"+(on.length?"":" lk"))).join("")}</span><b>${g.ad}</b><em class="num">${on.length}/${tot}</em><span class="rzk-p"><i style="width:${Math.round(on.length/tot*100)}%;background:${col}"></i></span><i class="rzk-c" aria-hidden="true">›</i></button>${o?`<div class="rzk-l">${g.L.map(row).join("")}</div>`:""}</div>`};
  return `<div><h3>Rozetler <span class="rzt-n">${n} / ${N.length}</span></h3><div class="rzk-w">${G.map(kat).join("")}</div>
    ${L.some(b=>b.on&&!b.shame&&c[b.t]<=2)?`<p class="rzt-k">Altın çerçeve: takımda en çok 2 kişide olan rozet.</p>`:""}</div>`}
function rztPop(me){if(!S.stats[me])return false;const on=rztList(me).filter(b=>b.on&&!b.shame&&!b.bet).map(b=>b.t);const k="y_rzt_"+TID;let seen=null;try{seen=JSON.parse(LS.get(k)||"null")}catch(_){}
  try{LS.set(k,JSON.stringify(on))}catch(_){}if(!Array.isArray(seen))return false;const yeni=on.filter(t=>!seen.includes(t));if(!yeni.length)return false;S.sheet={type:"rztyeni",ts:yeni,i:0};render(true);return true}
function sheetDuKral(){const m=S.matches.find(x=>x.id===S.sheet.mid);const k=m&&duKingRec(m.id);const ks=duKs(k);if(!ks.length)return"";const T=(k.top||[]).filter(r=>P(r.p));const w=T.find(r=>r.p===ks[0])||{p:ks[0],w:0,l:0,n:0};const me=ks.includes(myPid());const o=ks.length>1;const rest=T.filter(r=>!ks.includes(r.p)).slice(0,2);
  return `<div class="dz3s"><div class="zb zb-turuncu dz3-kral dz3-kb">${zAv(ks[0],88)}<span><small>${me?(o?"Ortak düello kralısın":"Düello kralı sensin"):(o?"Haftanın düello kralları":"Haftanın düello kralı")}</small><b>${esc(o?duKAd(k,x=>shortName(nameOf(x))):shortName(nameOf(ks[0])))}</b><small>${w.w} galibiyet · ${w.l} yenilgi · ${esc(fmtShort(m.date))}</small></span></div>
  <div class="dz3-rz">${zEtiket("Rozet · Düello Kralı","turuncu")}</div>
  ${rest.length?`<ol class="zliste dz3-sira">${rest.map((r,i)=>`<li><div class="zs"><i class="num dz3-no">${i+1+ks.length}</i><span class="zs-t"><b>${esc(shortName(nameOf(r.p)))}</b></span><span class="zs-s num">${r.w} – ${r.l}</span></div></li>`).join("")}</ol>`:""}
  <div class="dz3-b">${zDug("Tamam","close","","koyu")}</div></div>`}
function ypDuKral(m){if(!isMember()||typeof DU==="undefined")return null;duLoad();const k=duKingRec(m.id);const ks=duKs(k);if(!ks.length)return null;const L=(k.top||[]).filter(r=>P(r.p)).slice(0,3);if(!L.length)return null;const o=ks.length>1;
  const html=ypPost({c:"dz",ey:hkMatchFt(m)+" · Düello",ti:o?"Haftanın düello kralları":"Haftanın düello kralı",hero:ypPod(L.map(r=>({id:r.p,v:String(r.w),l:"Galibiyet"}))),pn:`<div class="yp-odl"><b>${o?"Krallar":"Kral"}</b><span>${esc(duKAd(k,x=>firstName(nameOf(x))))}</span></div>`,ft:"Saha konuştu"});
  return{html,cap:`${o?"Haftanın düello kralları":"Haftanın düello kralı"}: ${duKAd(k)} 👑\n${L.map((r,i)=>(i+1)+". "+nameOf(r.p)+" "+r.w+"–"+r.l).join("\n")}\n${HT()} #düello #halısaha`,name:"haftanin-duello-krali-"+m.date}}
/* Ö6 (8 Aralık): sezon bittiyse ödül töreni diğer pencerelerden (düello, tahmin kralı, oylama) önce açılır; her üyeye bir kez */
/* Ö5 (8 Aralık): sezon bitince yöneticinin uygulaması şampiyonluk bildirimini bir kez ister; sunucu tekrarı engeller (migrations/20261208_sezon_sampiyon_bildirimi.sql) */
function champPush(){try{if(SZ_ON||!S.admin)return;const n=sonYr();if(!seasonDone(n)||LS.get("y_scp_"+TID)===String(n)||champPush.busy)return;
  const lf=fin().filter(m=>+m.season===n).pop();if(!lf||matchTs(lf)<Date.now()-7*864e5)return;const w=seasonAwards(n);if(!w||!w.champ)return;
  champPush.busy=1;rpc("season_champ_push",{p_pin:S.pin,p_season:n,p_champ:w.champ.id}).then(r=>{if(r&&r.ok)LS.set("y_scp_"+TID,String(n))}).catch(()=>{}).finally(()=>{champPush.busy=0})}catch(_){}}
function torenAc(){champPush();if(SZ_ON||S.sheet||S._route||S.story||S.view||!S.session||!isMember()||S.fol)return false;const n=sonYr();if(!seasonDone(n)||LS.get("y_trn_"+TID)===String(n)||cupPenBekle(n))return false;
  const w=seasonAwards(n);if(!w||!w.champ)return false;LS.set("y_trn_"+TID,String(n));stSeason(n);return true}
// oyun sayfasındayken başka bölümün penceresi kendiliğinden açılmaz (A4, F3 b6); sayfadan çıkınca bir sonraki yoklamada açılır
const oyunSayfa=()=>S.tab==="oyun"?((S.pg&&S.pg.type)||"oyun"):S.tab==="iddia"?"tahmin":null;
const popIzin=k=>{const o=oyunSayfa();return !o||o===k};
function sonucPop(){if(S.sheet||S._route||S.story||S.view||!S.session||!isMember()||S.fol)return;const me=myPid();if(!me)return;const yeni=m=>matchTs(m)>Date.now()-7*864e5&&!isExt(m)&&!m.archived;
  if(torenAc())return;
  if(rztPop(me))return;// yeni rozet bir kez alttan açılır (PRT 3, 17 Aralık)
  return;// 3B (17 Aralık): düello afişi, düello kralı, oylama afişi ve "Uygulama gibi kullan" kendiliğinden açılmaz; bilgiler Bildirimler'de, iş varsa Ana'da "Sıra sende"
  const dz=popIzin("duello"),ana=popIzin("ana");
  if(dz&&DU.rows){let seen=[];try{seen=JSON.parse(LS.get("y_dus_"+TID)||"[]")}catch(_){}const ids=DU.rows.filter(d=>d.s==="kabul"&&(d.a===me||d.b===me)&&!seen.includes(d.id)).filter(d=>{const m=S.matches.find(x=>x.id===d.m);return m&&yeni(m)&&duRes(m,d,me)}).map(d=>d.id);
    if(ids.length){try{LS.set("y_dus_"+TID,JSON.stringify([...seen,...ids].slice(-60)))}catch(_){}S.sheet={type:"duafis",ids,i:0};render(true);return}}
  {const km=lastFinM();const kk=km&&duKingRec(km.id);if(dz&&km&&yeni(km)&&duKs(kk).length&&LS.get("y_duk_"+TID)!==km.id){LS.set("y_duk_"+TID,km.id);S.sheet={type:"dukral",mid:km.id};render(true);return}}
  const lm=lastFinM();if(ana&&lm&&yeni(lm)&&vOn(lm)&&lm.vsum&&S.mInfo[lm.id]&&S.mInfo[lm.id].pts[me]&&LS.get("y_oya_"+TID)!==lm.id){LS.set("y_oya_"+TID,lm.id);S.sheet={type:"oyafis",mid:lm.id};render(true);return}
  // yeni rozet penceresi kaldırıldı: rozetler Bu hafta › Haberler sekmesinde görünüyor
  kurPop()}
function sheetDuAfis(){const sh=S.sheet,me=myPid();const L=(sh.ids||[]).map(id=>(DU.rows||[]).find(d=>d.id===id)).filter(Boolean);const d=L[sh.i]||L[0];if(!d)return"";const m=S.matches.find(x=>x.id===d.m);if(!m)return"";const last=sh.i>=L.length-1;
  return inM(m,()=>`<div class="dz3s"><div class="dz3s-u"><b>Düello sonucu</b><small>${esc(fmtShort(m.date))} maçı${L.length>1?` · ${sh.i+1} / ${L.length}`:""}</small></div>${duCard(m,d,me,false,true,false,true)}
    <div class="dz3-b">${last?"":zDug("Kapat","close","","acik")}${zDug(last?"Tamam":"Sıradaki düello",last?"close":"duAfN","","koyu")}</div></div>`)}
function sheetOyAfis(){const m=S.matches.find(x=>x.id===S.sheet.mid);const me=myPid();const p=P(me);if(!m||!p)return"";return inM(m,()=>{const inf=S.mInfo[m.id]||{pts:{}};const r=inf.pts[me];if(!r)return"";const vs=m.vsum||{};
  const L=Object.entries(inf.pts).filter(([id,x])=>x&&realP(id)&&isFinite(x.pts)).sort((a,b)=>Math.round(b[1].pts*10)-Math.round(a[1].pts*10)||(a[1].pk||9)-(b[1].pk||9)||b[1].pts-a[1].pts);const rk=L.findIndex(x=>x[0]===me)+1;
  const col=AF_C[noteCls(r.pts)]||"#fff";const pct=Math.max(8,Math.min(100,Math.round(r.pts*10)));const ph=photoOf(me);const mc=Array.isArray(vs[me])?vs[me]:null;const COL=["#0F7A45","#8BE04E","#FFD400","#FF7A93"];
  const mo=inf.motm&&P(inf.motm)?inf.motm:null,fy=inf.fiy&&P(inf.fiy)?inf.fiy:null;const bx=(c,l,id)=>`<div class="${c}"><small>${l}</small><span>${pFace(id)}<b>${esc(shortName(nameOf(id)))}</b></span></div>`;
  return `<div class="zyr">${zAv(me,112,3)}<p class="zyr-e">Oylama sonucu</p><h2 class="num">${fN(r.pts)}</h2><p class="zyr-s">${esc(fmtShort(m.date))} maçı · ${L.length} oyuncu arasında ${rk}.${NOTE.perf[r.pk]?" · "+NOTE.perf[r.pk][1]:""}</p>
    ${mc?`<div class="zk zyr-k"><div class="osrf">${mc.map((n,i)=>`<span class="q${i+1}"><b class="num">${n}</b><small>${VL[i]}</small></span>`).join("")}</div></div>`:""}
    ${mo||fy?`<div class="zor2${mo&&fy?"":" one"}">${mo?`<div class="zor zor-ma">${zAv(mo,44,4)}<span><small>Maçın adamı</small><b>${esc(shortName(nameOf(mo)))}</b></span></div>`:""}${fy?`<div class="zor zor-fy">${zAv(fy,44,0)}<span><small>Fiyasko</small><b>${esc(shortName(nameOf(fy)))}</b></span></div>`:""}</div>`:""}
    <div class="zvalt">${zDug("Sıralama","oySonuc",` data-id="${esc(m.id)}"`,"acik")}${zDug("Tamam","close","","koyu")}</div></div>`})}
/* ---- 3B · Düello (PRT 8): Düellolar · Sıralama, Meydan oku. Yalnız görünüm; kurallar ve sunucu değişmez ---- */
// konu hapı için kısa ad (konular uygulamadaki gerçek liste: duKinds)
const DU_KISA={gol:"Gol",asist:"Asist",ga:"Skor katkısı",km:"Koşu",pa:"Pas arası",tk:"Top kapma",pas:"Pas",isa:"Pas isabeti",tm:"Maç sonucu",kl2:"2 gol",kl0:"Gol yemem"};
const duKisa=k=>DU_KISA[k]||duT(k);
// başlığın üst satırı: teklif hakkı
function duBaslikAlt(){const sh=S.pg;const m=sh&&S.matches.find(x=>x.id===sh.mid);const me=myPid();if(!m||!me)return"";
  if(!duOpen(m))return m.state==="bitti"?"Maç bitti":"Düellolar kapandı";
  const left=DU_MAX-duMine(m,me).filter(d=>d.a===me&&(d.s==="bekliyor"||d.s==="kabul")).length;return left>0?left+" teklif hakkın var":"Teklif hakkın kalmadı"}
// sonuç etiketi (benim gözümden)
function duDurum(m,d,me){if(d.s==="gecersiz")return zEtiket("Sayılmadı","gri");if(d.s==="kabul"&&duBz(m,d))return zEtiket(m.state==="bitti"?"Sayılmadı":"Sayılmayacak","gri");
  const r=d.s==="kabul"?duRes(m,d,me):null;if(!r)return zEtiket(m.state==="bitti"?(DU_TR[d.k]?"Saha verisi bekleniyor":"Skor bekleniyor"):"Sürüyor","turuncu");
  return r.r==="G"?zEtiket("Kazandın","yesil"):r.r==="M"?zEtiket("Kaybettin","kirmizi"):zEtiket("Berabere","gri")}
const duAdK=id=>esc(firstName(nameOf(id)));
// gelen teklif kartı: Varım / Yokum
function duGelenKart(m,d,me,open,dolu){const ot=d.a;const kal=d.e?Math.ceil((d.e-Date.now())/6e4):0;
  return zKart(`<div class="dz3-ust">${zAv(ot,48)}<span><b>${duAdK(ot)} meydan okudu</b><small>“${esc(duK(d.k))}”${kal>0?` · ${kal} dk`:""}</small></span></div>
    <div class="dz3-vs"><b>Sen</b><span class="dz3-k">${esc(duKisa(d.k))}</span><b>${duAdK(ot)}</b></div>
    ${open?`<div class="dz3-b">${zDug("Yokum","duNo",` data-v="${d.id}"`,"acik")}${zDug(dolu?"3 kabul hakkın doldu":"Varım","duYes",` data-v="${d.id}"${dolu?" disabled":""}`,"koyu")}</div>`:""}`,"dz3-gel")}
// Düellolar sekmesi
function duListeHtml(m,me){const open=duOpen(m);const D0=duMine(m,me);const RD=D0.filter(d=>d.s==="red"||d.s==="iptal");
  const acc=D0.filter(d=>d.b===me&&d.s==="kabul").length;const gel=D0.filter(d=>d.s==="bekliyor"&&d.b===me);const ben=D0.filter(d=>d.s==="bekliyor"&&d.a===me);
  const akt=D0.filter(d=>d.s==="kabul"||d.s==="gecersiz");let h="";
  h+=gel.map(d=>duGelenKart(m,d,me,open,acc>=DU_MAX)).join("");
  if(ben.length)h+=zKart(`<b class="zk-b dz3-h">Senin teklifin</b>${ben.map(d=>`<div class="dz3-sr">${zAv(d.b,40)}<span><b>${duAdK(d.b)}</b> cevap bekliyor · ${esc(duKisa(d.k).toLocaleLowerCase("tr"))}</span>${open?zDug("Geri çek","duCancel",` data-v="${d.id}"`,"acik"):""}</div>`).join("")}`,"dz3-ben");
  if(akt.length)h+=zKart(`<b class="zk-b dz3-h">${m.state==="bitti"?"Sonuçlar":"Bu hafta"}</b><div class="dz3-l">${akt.map(d=>{const ot=d.a===me?d.b:d.a;const r=d.s==="kabul"&&!duBz(m,d)?duRes(m,d,me):null;
      return zSatir({ic:zAv(ot,36),t:`Sen – ${duAdK(ot)}`,alt:esc(duKisa(d.k))+(r?` · ${duNum(d,r.x)} – ${duNum(d,r.y)}`:""),sag:duDurum(m,d,me),act:""})}).join("")}</div>`,"dz3-akt");
  const pm=m.state!=="bitti"?duPrevM(m):null;const ge=pm?duMine(pm,me).filter(d=>d.s==="kabul"&&!duBz(pm,d)).map(d=>[d,duRes(pm,d,me)]).filter(x=>x[1]):[];
  if(ge.length)h+=zKart(`<b class="zk-b dz3-h">Geçen hafta</b><div class="dz3-l">${ge.map(([d,r])=>zSatir({t:`Sen – ${duAdK(d.a===me?d.b:d.a)}`,alt:esc(duKisa(d.k)),sag:r.r==="G"?zEtiket("Kazandın","yesil"):r.r==="M"?zEtiket("Kaybettin","kirmizi"):zEtiket("Berabere","gri")})).join("")}</div>`,"dz3-gec");
  if(!gel.length&&!ben.length&&!akt.length)h+=zBos(zIc("kilic",28),m.state==="bitti"?"Bu maçta düello yok":"Bu hafta düello yok");
  if(RD.length)h+=`<button class="zlnk dz3-red" data-act="duTab" data-v="red">Reddedilenler (${RD.length}) ›</button>`;
  
  const left=DU_MAX-D0.filter(d=>d.a===me&&(d.s==="bekliyor"||d.s==="kabul")).length;
  if(open&&left>0)DZ_ALT=zAlt(zDug("Meydan oku","duNew",` data-id="${esc(m.id)}"`,"turuncu"));
  return h}
// Reddedilenler (Düellolar sekmesinin altındaki bağlantıdan)
function duRedHtml(m,me){const RD=duMine(m,me).filter(d=>d.s==="red"||d.s==="iptal");
  return RD.length?zKart(`<b class="zk-b dz3-h">Reddedilenler</b><div class="dz3-l">${RD.map(d=>{const ot=d.a===me?d.b:d.a;return zSatir({ic:zAv(ot,36),t:duAdK(ot),alt:"“"+esc(duK(d.k))+"”",sag:zEtiket(d.s==="iptal"?"Cevapsız kaldı":d.a===me?"Yokum dedi":"Yokum dedin","gri")})}).join("")}</div>`):zBos(zIc("kilic",28),"Reddedilen teklif yok")}
// Sıralama: düello kralı kartı + galibiyet–yenilgi listesi
function duSiraHtml(m,me){const md=S.f.dsr==="sezon"?"sezon":"hafta";const R=md==="hafta"?duTally(duOf(m)):duTally(fin().filter(x=>inYr(x)&&!isExt(x)).concat(m.state==="bitti"?[]:[m]).filter((x,i,A)=>A.indexOf(x)===i).flatMap(duOf));
  const kr=m.state==="bitti"?(duKs(duKingRec(m.id)).length?{k:duKingRec(m.id),pm:m,t:"Düello kralı"}:null):(()=>{const pm=duPrevM(m);const k=pm&&duKingRec(pm.id);return duKs(k).length?{k,pm,t:"Geçen haftanın düello kralı"}:null})();
  const kw=kr&&(kr.k.top||[]).find(r=>r.p===duKs(kr.k)[0]);const ko=kr&&duKs(kr.k).length>1;if(ko)kr.t=kr.t.replace("kralı","kralları");
  let h=`<div class="dz3-dsr">${zHap([["hafta","Bu hafta"],["sezon","Sezon"]],md,"tog1",' data-k="dsr"')}</div>`;
  if(md==="hafta"&&kr)h+=`<button class="zb zb-turuncu dz3-kral" data-act="duKralOpen" data-id="${esc(kr.pm.id)}">${zAv(duKs(kr.k)[0],64)}<span><small>${kr.t}</small><b>${esc(duKAd(kr.k,x=>shortName(nameOf(x))))}</b>${kw?`<small>${kw.w} galibiyet · ${kw.l} yenilgi</small>`:""}</span></button>`;
  h+=R.length?`<ol class="zliste dz3-sira">${R.map((r,i)=>{const p=P(r.p);return `<li class="${r.p===me?"me":""}"><button class="zs" data-act="open" data-id="${esc(r.p)}"><i class="num dz3-no">${i+1}</i><span class="zs-t"><b>${r.p===me?"Sen":esc(shortName(p.name))}</b>${r.o?`<small>${r.o} sürüyor</small>`:""}</span><span class="zs-s num">${r.w} – ${r.l}</span></button></li>`}).join("")}</ol>`
    :zBos(zIc("kilic",28),md==="hafta"?"Bu hafta sonuç yok":"Bu sezon düello yok");
  return h}
// Oyna sayfasındaki Düello sıralama satırı: sezon sırası ve galibiyet
function duOynaSatir(){const me=myPid();if(!me||!DU.rows)return"";const L=fin().filter(x=>inYr(x)&&!isExt(x));const om=openMatch();if(om&&!L.includes(om))L.push(om);
  const R=duTally(L.flatMap(duOf));const i=R.findIndex(r=>r.p===me);if(i<0)return"";
  return zSatir({t:"Düello",sag:`${i+1}. · ${R[i].w} galibiyet`,act:"zDuello",at:' data-v="sira"'})}
// Meydan oku: rakip, konu, iddia, Teklifi gönder
function duYeniHtml(m,me,sh){const D0=duMine(m,me);const cnt=id=>(DU.rows||[]).filter(x=>x.m===m.id&&x.b===id&&x.s==="kabul").length;
  const L=plAll(m).filter(id=>id!==me&&realP(id));const rv=sh.rival&&L.includes(sh.rival)&&cnt(sh.rival)<DU_MAX?sh.rival:null;
  const K=rv?duKinds(m,me,rv):[];const has=k=>D0.some(d=>d.k===k&&(d.a===rv||d.b===rv));const kind=rv&&K.includes(sh.kind)&&!has(sh.kind)?sh.kind:null;
  return zKart(`<b class="zk-b dz3-h">Rakibin</b><div class="dz3-rk" role="group" aria-label="Rakibin">${L.map(id=>{const full=cnt(id)>=DU_MAX;return `<button class="dz3-ri${rv===id?" on":""}" data-act="duPick" data-p="${esc(id)}" aria-pressed="${rv===id}"${full?" disabled":""}>${zAv(id,52)}<b>${duAdK(id)}</b>${full?`<small>Yeri doldu</small>`:""}</button>`}).join("")}</div>`,"dz3-rak")
    +zKart(`<b class="zk-b dz3-h">Konu</b>${rv?`<div class="dz3-kn" role="group" aria-label="Konu">${K.map(k=>`<button class="${kind===k?"on":""}" data-act="duKind" data-v="${k}" aria-pressed="${kind===k}"${has(k)?" disabled":""}>${esc(duKisa(k))}${has(k)?" · var":""}</button>`).join("")}</div>`:`<p class="dz3-yok">Önce rakibini seç</p>`}`,"dz3-kon")
    +(kind?zKart(`<b class="zk-b dz3-h">İddian</b><p class="dz3-id">“${esc(duK(kind))}”</p>`,"dz3-idk"):"")
    +((DZ_ALT=zAlt(zDug("Teklifi gönder","duSend",kind?"":" disabled","turuncu"))),"")}
let DZ_ALT="";// sabit alt düğme kapsayıcının dışında kalsın (açılış kaymasında yerinden oynamasın)
function sheetDuello(){DZ_ALT="";const sh=S.pg,m=S.matches.find(x=>x.id===sh.mid);const me=myPid();if(!m||!me)return"";return inM(m,()=>{const open=duOpen(m);
  const left=DU_MAX-duMine(m,me).filter(d=>d.a===me&&(d.s==="bekliyor"||d.s==="kabul")).length;
  if(sh.nw&&open&&left>0){const h=duYeniHtml(m,me,sh);return `<div class="dz3">${h}</div>`+DZ_ALT}if(sh.nw)sh.nw=false;
  const t=sh.rtab==="sira"?"sira":"";
  return `<div class="dz3">${zHap([["","Düellolar"],["sira","Sıralama"]],t,"duTab")}${t==="sira"?duSiraHtml(m,me):sh.rtab==="red"?duRedHtml(m,me):duListeHtml(m,me)}</div>`+DZ_ALT})}
async function duDo(fn,args,okMsg){try{const r=await rpc(fn,args);if(r&&r.ok){DU.rows=r.rows||[];DU.kings=r.kings||DU.kings||[];DU.at=Date.now();if(okMsg)toast(okMsg);return true}toast(DU_ERR[r&&r.error]||"Yapılamadı")}catch(_){toast("Bağlantı yok")}duLoad(true);return false}
function th1Kart(cls,ic,t,pill,B,btn,sub){return `<div class="thk th2 th1 ${cls}"><div class="thk-b"><span class="thk-i">${ic}</span><span class="thk-x"><b>${t}</b><small>${sub||B.map(x=>x[1]).join(" · ")}</small></span>${btn}</div></div>`}
function th2Kart(cls,ic,t,pill,B,btn){return `<div class="thk th2 ${cls}"><div class="thk-b"><span class="thk-i">${ic}</span><span class="thk-x"><b>${t}</b></span><span class="th2-p">${pill}</span></div><div class="th2-r"><div class="th2-g">${B.map(([l,v])=>`<div><small>${l}</small><b class="num">${v}</b></div>`).join("")}</div>${btn}</div></div>`}
function _macSonra(m){const M=esc(m.id);const inf=S.mInfo[m.id]||{pts:{}};const me=myPid();
  const STAR='<svg viewBox="0 0 24 24" fill="none" stroke="#2A1F00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8L12 3z"/></svg>';
  const PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  BH={mac:[],oyun:[]};const top=hero(m)+odSerit()+yHint();let h=odaCard(m);
  {const L=Object.entries(inf.pts||{}).filter(([id,r])=>r&&realP(id)&&isFinite(r.pts)).sort((a,b)=>b[1].pts-a[1].pts);
    if(L.length){const mo=inf.motm&&P(inf.motm)?inf.motm:null;const mine=me&&inf.pts[me]&&isFinite(inf.pts[me].pts)?inf.pts[me]:null;
      h+=th2Kart("thG",STAR,vOn(m)&&!oyYok(m)?"Oylama":"Maç notları",oyYok(m)?"Oylama yapılmadı":"Sonuçlandı",[mo?["Maçın adamı",esc(shortName(nameOf(mo)))]:["En iyi",esc(shortName(nameOf(L[0][0])))],mine?["Senin notun",fN(mine.pts)]:["En yüksek not",fN(L[0][1].pts)]],`<button class="thk-c" data-act="${m.vsum?"oySonuc":"msGo"}" data-id="${M}" data-v="notlar">Sıralama</button>`)}}
  if(isMember()&&!S.fol&&me&&!tahminYok()){const W=BET.week[m.id];betLoad("week",m.id);const Ls=BET.lists[me];if(!Ls)betLoad("list",me);
    const mine=Ls?Ls.rows.filter(c=>c.m===m.id):[];const dn=mine.filter(c=>c.z==="kazandi"||c.z==="kaybetti");const net=dn.reduce((a,c)=>a+((c.py||0)-c.st),0);const won=mine.filter(c=>c.z==="kazandi").length;
    if(mine.length||(W&&W.n))h+=bh("oyun",th2Kart("",dIcon("bilet","green",24),"Tahmin",mine.some(c=>c.z==="acik")?"Sonuç bekleniyor":"Sonuçlandı",mine.length?[["Kazanılan sikke",(net>0?"+":net<0?"−":"")+fJ(Math.abs(net))],["Tutan tahmin",won+"/"+mine.length]]:[["Yapılan tahmin",W.n||0],["Tutan tahmin",W.won||0]],`<button class="thk-c" data-act="thkGo" data-v="kupon">Sonuçlar</button>`))}
  h+=bh("oyun",duelCard(m)||duelWait());
  return bhWrap(top,h)}
function lastCard(m,...r){return inM(m,()=>_lastCard(m,...r))}
function _lastCard(m){const inf=S.mInfo[m.id]||{pts:{}};const sa=+m.score_a||0,sb=+m.score_b||0;const M=esc(m.id);const mo=inf.motm;const r=mo&&inf.pts[mo];
  return `<section class="card lastc"><div class="ch"><div><div class="eyebrow">Son maç · ${fmtShort(m.date)}</div></div><button class="btn sm" data-act="viewm" data-id="${M}">Maç detayı ›</button></div>
    <button class="lcs" data-act="viewm" data-id="${M}"><span class="lt${sa>sb?" win":""}"><span class="bibdot"></span>${esc(TEAM.A)}</span><b class="num">${sa} - ${sb}</b><span class="lt${sb>sa?" win":""}"><span class="nobib"></span>${esc(TEAM.B)}</span></button>
    ${mo?`<div class="lcm"><span class="muted small">★ Maçın Adamı</span><b>${esc(nameOf(mo))}</b>${r?`<span class="nt ${noteCls(r.pts)}">${fN(r.pts)}</span>`:""}</div>`:""}
    </section>`}
function extRes(m){const a=+m.score_a||0,b=+m.score_b||0;return a>b?"G":a<b?"M":"B"}
function extPanel(m){const st=m.stats||{};const T=m.team_a||[];const us=+m.score_a||0,them=+m.score_b||0;const r=extRes(m);
  const sc=T.filter(id=>+st[id]?.g).sort((x,y)=>st[y].g-st[x].g).map(id=>`${esc(nameOf(id))}${+st[id].g>1?" ×"+st[id].g:""}`).join(", ");
  const as=T.filter(id=>+st[id]?.a).sort((x,y)=>st[y].a-st[x].a).map(id=>`${esc(nameOf(id))}${+st[id].a>1?" ×"+st[id].a:""}`).join(", ");
  return `<section class="card"><div class="ch"><div><div class="eyebrow">Dış maç</div><h2>${fmtDate(m.date)}</h2></div>${S.admin?`<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn ghost sm" data-act="extEdit" data-id="${esc(m.id)}">Düzelt</button><button class="btn ghost sm danger" data-act="delMatch" data-id="${esc(m.id)}">${S.f.delMatch===m.id?"Emin misin?":"Sil"}</button></div>`:""}</div>
    <div class="sb"><div class="t${us>them?" win":""}"><span class="tn">${esc(S.settings.group_name)}</span><span class="sc num">${us}</span></div><span class="dash">–</span><div class="t${them>us?" win":""}"><span class="tn">${esc(m.opponent||"Rakip")}</span><span class="sc num">${them}</span></div></div>
    ${(()=>{const k=(m.opponent||"").trim();const E=extFin().filter(x=>(x.opponent||"").trim()===k);if(E.length<2)return"";const o={G:0,B:0,M:0};E.forEach(x=>o[extRes(x)]++);
      return `<p class="muted small" style="margin:0 0 10px">${esc(k)} ile ${E.length} maç: ${o.G} galibiyet, ${o.B} beraberlik, ${o.M} mağlubiyet</p>`})()}
    <div class="awards"><div class="aw motm"><span>Maçın Adamı</span><b>${m.motm?esc(shortName(nameOf(m.motm))):"—"}</b></div><div class="aw"><span>Sonuç</span><b>${r==="G"?"Galibiyet":r==="M"?"Mağlubiyet":"Beraberlik"}</b></div></div>
    ${sc?`<div><span class="eyebrow">Goller</span><p>${sc}</p></div>`:""}${as?`<div><span class="eyebrow">Asistler</span><p>${as}</p></div>`:""}
    <div><span class="eyebrow">Kadro · ${T.length} kişi</span><div class="bench" style="margin-top:6px">${T.map(id=>`<button class="tp" data-act="open" data-id="${esc(id)}"><span class="n">${esc(nameOf(id))}</span><span class="small muted">${P(id)&&!P(id).guest?posOf(P(id)):"MİS"}</span></button>`).join("")}</div></div></section>`}
/* ===== Rekorlar · Haftalık bülten · Ödül töreni ===== */
const realP=id=>{const p=P(id);return !!p&&!p.guest};
const pFace=(id,cls)=>{const x=photoOf(id);return `<span class="${cls||"rkf"}">${x?`<img src="${esc(x)}" alt="">`:esc(initials(nameOf(id)))}</span>`};
/* rekorlar: bütün zamanlar, sezonla sıfırlanmaz. F verilirse o maça kadar olan hâli hesaplanır */
function rekorCalc(F){F=F||fin();const R={};const st={};const cnt={n:{},mo:{}};const sez={};
  const put=(k,v,o)=>{const c=R[k];if(!c||v>c.v)R[k]={v,...o,eq:0};else if(v===c.v)c.eq++};
  for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;const sa=+m.score_a||0,sb=+m.score_b||0;const yr=yrOf(m);
    if(sa!==sb)put("fark",Math.abs(sa-sb),{m,k:sa>sb?"A":"B"});
    if(inf.motm&&realP(inf.motm)){cnt.mo[inf.motm]=(cnt.mo[inf.motm]||0)+1;put("motm",cnt.mo[inf.motm],{id:inf.motm,m})}
    for(const[id,r]of Object.entries(inf.pts||{})){if(!r||!realP(id))continue;
      const s=st[id]||(st[id]={w:0,w0:null,g:0,nl:0});
      if(r.res==="G"){if(!s.w)s.w0=m;s.w++;put("seri",s.w,{id,m,m0:s.w0})}else s.w=0;
      s.g=r.g>0?s.g+1:0;s.nw=r.res==="G"?0:(s.nw||0)+1;s.last=m.id;
      if(r.g>0)put("gol",r.g,{id,m});put("not",Math.round(r.pts*10)/10,{id,m,r});
      cnt.n[id]=(cnt.n[id]||0)+1;put("mac",cnt.n[id],{id,m});
      if(r.a>0){const q=sez[yr]||(sez[yr]={});q[id]=(q[id]||0)+r.a;put("asist",q[id],{id,m,yr})}}}
  return{R,st}}
function rekorHtml(){const F=fin();const{R,st}=rekorCalc(F);
  if(!F.length||!Object.keys(R).length)return `<section class="card"><div class="empty emp2">${empIc("kupa","gold")}<h3>Henüz rekor yok</h3><p>İlk maç bitince rekorlar burada tutulur. Sezon değişse de sıfırlanmaz.</p></div></section>`;
  const eq=o=>o.eq?` <em class="rk-eq">+${o.eq} kişi daha</em>`:"";const sk=m=>`${+m.score_a||0}–${+m.score_b||0}`;
  let h="";const s=R.seri;
  if(s&&s.v>=2)h+=`<button class="rk-hero rg" data-act="open" data-id="${esc(s.id)}"><span class="rgf" aria-hidden="true">${pFace(s.id)}</span><span class="rk-ey">En uzun galibiyet serisi</span><span class="rk-big"><b class="num">${s.v}</b><i>maç üst üste</i></span><span class="rg-w"><b>${esc(nameOf(s.id))}${s.eq?` <em class="rk-eq">ve ${s.eq} kişi daha</em>`:""}</b><small>${esc(fmtShort(s.m0.date))} – ${esc(fmtShort(s.m.date))}</small></span></button>`;
  const eq2=o=>o.eq?` <em class="rk-eq">ve ${o.eq} kişi daha</em>`:"";
  const row=(lab,val,unit,col,face,name,sub,act,id)=>`<button class="rkr" data-act="${act}" data-id="${esc(id)}">${face}<span class="rkr-t"><small>${lab}</small><b>${name}</b>${sub?`<i>${sub}</i>`:""}</span><span class="rkr-v"><b class="num" style="color:${col}">${val}</b><small>${unit}</small></span></button>`;
  const grp=(t,d,L)=>L.length?`<section class="rkl"><h3>${t}</h3><div class="rkl-b">${L.join("")}</div></section>`:"";
  const G1=[],G2=[],G3=[];
  if(R.gol)G1.push(row("En çok gol atan",R.gol.v,"gol","#FF7AC3",pFace(R.gol.id),esc(nameOf(R.gol.id))+eq2(R.gol),`${esc(fmtShort(R.gol.m.date))} maçı · skor ${sk(R.gol.m)}`,"viewm",R.gol.m.id));
  if(R.not)G1.push(row("En yüksek maç notu",fN(R.not.v),"not","#0F7A45",pFace(R.not.id),esc(nameOf(R.not.id))+eq2(R.not),`${esc(fmtShort(R.not.m.date))} maçı · ${R.not.r.g} gol, ${R.not.r.a} asist`,"viewm",R.not.m.id));
  if(R.fark)G1.push(row("En farklı galibiyet",sk(R.fark.m),R.fark.v+" fark","#6FB8F0",`<span class="rkr-c">${crest(nmOf(R.fark.m,R.fark.k),R.fark.k,30)}</span>`,esc(nmOf(R.fark.m,R.fark.k))+eq2(R.fark),`${esc(fmtShort(R.fark.m.date))} maçı`,"viewm",R.fark.m.id));
  if(R.asist)G2.push(row("En çok asist yapan",R.asist.v,"asist","#6FB8F0",pFace(R.asist.id),esc(nameOf(R.asist.id))+eq2(R.asist),`${R.asist.yr}. sezonda`,"open",R.asist.id));
  if(R.motm)G3.push(row("En çok maçın adamı seçilen",R.motm.v,"kez","#FFD400",pFace(R.motm.id),esc(nameOf(R.motm.id))+eq2(R.motm),"","open",R.motm.id));
  if(R.mac)G3.push(row("En çok maça çıkan",R.mac.v,"maç","#fff",pFace(R.mac.id),esc(nameOf(R.mac.id))+eq2(R.mac),"","open",R.mac.id));
  h+=grp("Tek maçta","Bir maçta yapılan en iyiler",G1)+grp("Bir sezonda","Tek sezon içinde toplanan",G2)+grp("Bütün zamanlar","İlk maçtan bugüne toplam",G3);
  if(s){const last=F[F.length-1].id;const C=Object.entries(st).filter(([id,x])=>x.w>=2&&x.last===last&&x.w>=s.v-1).sort((a,b)=>b[1].w-a[1].w)[0];
    if(C)h+=`<div class="rk-nx">${ICON_BOLT}<span><b>Sıradaki maçta kırılabilir</b><small>${esc(nameOf(C[0]))} ${C[1].w} maçtır kazanıyor. Bir galibiyet daha ${C[1].w>=s.v?"rekoru yeniler":"rekoru egale eder"}.</small></span></div>`}
  return h+``}
/* sezon sonu ödül töreni: Lig'de biten sezonun kartından açılır */
function odulCard(n,w){const c=w.champ;return `<button class="zb zb-sari zodc" data-act="odulOpen" data-id="${n}">${zAv(c.id,52,0)}<span class="zodc-t"><small>${n}. Sezon ödül töreni</small><b>${esc(nameOf(c.id))}</b><small>Şampiyon · ${c.p} puan</small></span>${ZOK}</button>`}
function odulGelL(F){const ids=new Set(F.map(m=>m.id));const L=[];
  for(const p of S.players){if(p.guest)continue;const H=((S.stats[p.id]||{}).hist||[]).filter(x=>x.kind==="oynadi"&&ids.has(x.m.id));if(F.length&&F.every(s2On)?!regOk(F,H.length):H.length<Math.min(3,F.length))continue;
    const a=H[0].ovr-(H[0].od||0),b=H[H.length-1].ovr;if(b-a>0)L.push({id:p.id,a,b,d:b-a,v:b-a})}return L.sort((x,y)=>y.d-x.d)}
function odulSay(F,f){const t={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;for(const[id,v]of f(m,inf)){if(!v||!odulOk(id))continue;t[id]=(t[id]||0)+v}}return Object.entries(t).sort((a,b)=>b[1]-a[1]||nameOf(a[0]).localeCompare(nameOf(b[0]),"tr")).map(e=>({id:e[0],v:e[1]}))}
// tören sırası: şampiyondan sonra gelen ödüller; her birinin ilk üçü. [reklam başlığı, düz ad, liste, birim]
function odulList(w){const F=w.F;const ilk=(o,L)=>o?[o,...L.filter(x=>x.id!==o.id)].slice(0,3):[];const pts=(m,inf)=>Object.entries(inf.pts||{}).filter(e=>e[1]);const YR=yelekRace(F);
  const HL=YR.c?{KL:["GEÇİT YOK","Sezonun kalecisi"],DF:["AŞILMAZ DUVAR","Sezonun savunmacısı"],OS:["OYUNUN BEYNİ","Sezonun oyun kurucusu"],FV:["CEZA SAHASININ PATRONU","Sezonun hücumcusu"]}:{KL:["GEÇİT YOK","Sezonun kalecisi"],DF:["AŞILMAZ DUVAR","Sezonun defansı"],OS:["OYUNUN BEYNİ","Sezonun orta sahası"],FV:["CEZA SAHASININ PATRONU","Sezonun forveti"]};
  const A=[...(w.cup&&P(w.cup.w)?[["KUPANIN SAHİBİ","Yelek Kupası",[{id:w.cup.w,v:cupSkor(w.cup)},...(P(w.cup.l)?[{id:w.cup.l,v:"Finalist"}]:[])],w.cup.pen?"Final · pen.":w.cup.hk?"Hükmen":"Final"]]:[]),
    ["SAHANIN YILDIZI","Sezonun oyuncusu",yelekAll(F).filter(o=>ypMv(o)).slice(0,3).map(o=>({id:o.id,v:ypAV(o)})),YR.c?"Fark":"Puan"],
    ["AĞLARIN EFENDİSİ","Gol kralı",ilk(w.g,odulSay(F,(m,inf)=>pts(m,inf).map(([id,r])=>[id,r.g]))),"Gol"],
    ["GOLÜN MİMARI","Asist kralı",ilk(w.a,odulSay(F,(m,inf)=>pts(m,inf).map(([id,r])=>[id,r.a]))),"Asist"],
    ...POS_AW.filter(([k])=>w.pos[k]).map(([k])=>[HL[k][0],HL[k][1],(YR[k]||[]).filter(o=>ypAday(YR,o)).slice(0,3).map(o=>({id:o.id,v:fP(ypVal(YR,o))})),"Puan"]),
    ["YÜKSELEN YILDIZ","En çok gelişen",odulGelL(F).filter(o=>odulOk(o.id)).slice(0,3).map(o=>({id:o.id,v:"+"+o.d})),"Reyting"]];
  return A.filter(x=>x[2].length)}
/* Bu hafta: biten sezonun ödül töreni şeridi (yeni sezonun ilk maçı bitene kadar durur) */
function odSerit(){if(S.fol)return"";const n=sonYr();if(!seasonDone(n))return"";const w=seasonAwards(n);if(!w||!w.champ)return"";const ys=yeniSez();
  return (SZ_ON?`<button class="ymf ymf-on" data-act="szOnTog"><span><b>Önizleme açık</b><small>${SZ_ON===2?"Yeni sezon başlamış":"Sezon bitmiş"} gibi görünüyor. Yalnızca sende, kayıt yok.</small></span><i>Kapat</i></button>`:"")+(ys?`<div class="ymf ymf-ys"><em aria-hidden="true">🏁</em><span><b>${ys}. SEZON BAŞLIYOR</b><small>Tablo sıfırlandı, herkes eşit. İlk düdük bu maçta.</small></span></div>`:"")+(cupPenBekle(n)?`<div class="ymf ymf-od"><em aria-hidden="true">🏆</em><span><b>${n}. Sezon ödül töreni</b><small>Şampiyon ${esc(nameOf(w.champ.id))} · tören kupa finalinin penaltı sonucu girilince açılır</small></span></div>`:`<button class="ymf ymf-od" data-act="odulOpen" data-id="${n}"><em aria-hidden="true">🏆</em><span><b>${n}. Sezon ödül töreni</b><small>Şampiyon ${esc(nameOf(w.champ.id))}${w.cup&&P(w.cup.w)?` · Kupa ${esc(nameOf(w.cup.w))}`:""} · ödüller sahiplerini buldu</small></span><i aria-hidden="true">›</i></button>`)}// sezon tahmin kralı Bu hafta'da gösterilmez (kullanıcı isteği)
function viewGecmis(){
  const F=[...fin(),...extFin()].filter(inYr).sort((a,b)=>matchTs(b)-matchTs(a));const E=extFin();
  if(S.view){const vm=F.find(m=>m.id===S.view);if(vm){const i=F.indexOf(vm);
    if(S.f.htw===vm.id)return htwView(vm);
    return (isExt(vm)?extPanel(vm):resultPanel(vm))+`<div class="mdn">${F[i+1]?zDug("‹ Önceki maç","viewm",` data-id="${esc(F[i+1].id)}"`,"gri"):"<span></span>"}${F[i-1]?zDug("Sonraki maç ›","viewm",` data-id="${esc(F[i-1].id)}"`,"gri"):""}</div>`}
    const om=S.matches.find(m=>m.id===S.view&&!m.archived&&!isExt(m));if(om)return inM(om,()=>om.state==="kayit"?zBos(zIc("takim",26),"Kadro kuruluyor"):mdKadro(om)+(S.admin?zSatir({t:"Yönet",act:"mngOpen",at:` data-id="${esc(om.id)}"`,cls:"zs-k"}):""))}
  let h=oyTabs("gecmis");
  // fikstür hikâye şeridi kaldırıldı; maç hikâyesi yalnızca maç detayında
  if(!F.length&&!openMatch()&&!(S.iptal||[]).length)return h+zBos(zIc("takvim",28),"Henüz maç yok",S.admin?zDug("Maç oluştur","tab",' data-tab="yonet"'):"");
  // 3B · Lig › Fikstür: tarih bloğu + eşleşme kartı, eskiden yeniye; sıradaki maç vurgulu; iptal ve bekleyen işaretli; kupanın kalan haftaları
  const om0=openMatch();const om=om0&&om0.state!=="bitti"?om0:null;
  const PB=S.matches.filter(x=>x.state==="bitti"&&!isExt(x)&&!x.archived&&!mDone(x)&&x.score_a!=null&&inYr(x));
  if(S.admin)h+=zSatir({ic:`<span class="zs-ic">${ICON.plus}</span>`,t:"Dış maç ekle",alt:"Başka bir takıma karşı",act:"extNew",cls:"zs-k"});
  const tk=n=>esc(String(n||"").replace(/ Takımı$/," T."));const c=CUP();
  const dB=d=>d?`<span class="zfx-d"><b class="num">${d.getDate()}</b><small>${AYLAR[d.getMonth()].slice(0,3)}</small></span>`:`<span class="zfx-d"><b>–</b></span>`;
  const kup=m=>{const n=c&&cupOfMid(c,m.id);if(!n)return"";const r=c.res[n.id]||{};return "Kupa "+CUP_RN[n.r]+(r.pen&&+m.score_a===+m.score_b?" · pen.":"")};
  const card=(d,t,sub,cls,act,et)=>`<${act?"button":"div"} class="zfx${cls?" "+cls:""}"${act||""}>${dB(d)}<span class="zfx-t"><b>${t}</b>${sub?`<small>${sub}</small>`:""}</span>${et||""}${act?`<i class="zfx-o">${ZOK}</i>`:""}</${act?"button":"div"}>`;
  const IT=[];
  for(const m of F){const d=parseYmd(m.date);const sa=+m.score_a||0,sb=+m.score_b||0;const ext=isExt(m);
    const nA=ext?esc(S.settings.group_name):tk(nmOf(m,"A")),nB=ext?esc(m.opponent||"Rakip"):tk(nmOf(m,"B"));
    IT.push({ts:matchTs(m),h:card(d,`${nA} <span class="num">${sa}–${sb}</span> ${nB}`,[ext?"Dış maç":"Bitti",kup(m)].filter(Boolean).join(" · "),"",` data-act="viewm" data-id="${esc(m.id)}"`)})}
  for(const m of PB){const d=parseYmd(m.date);IT.push({ts:matchTs(m),h:card(d,`${tk(nmOf(m,"A"))} <span class="num">${+m.score_a||0}–${+m.score_b||0}</span> ${tk(nmOf(m,"B"))}`,kup(m),"bek",` data-act="tab" data-tab="mac"`,zEtiket(vOpen(m)?"Oylama":"Notlar bekleniyor","sari"))})}
  for(const x of (S.iptal||[]).filter(x=>x.kind!=="dis"&&inYr({...x,state:"iptal"}))){const d=parseYmd(x.date);IT.push({ts:matchTs(x),h:card(d,`${tk(nmOf(x,"A"))} – ${tk(nmOf(x,"B"))}`,"","ipt","",zEtiket("İptal","kirmizi"))})}
  if(om&&(selYr()==="all"||+selYr()===curYr())){const d=parseYmd(om.date);const t0=new Date();t0.setHours(0,0,0,0);const dd=Math.round((d-t0)/864e5);const left=dd<=0?"Bugün":dd===1?"Yarın":dd+" gün";
    IT.push({ts:matchTs(om),h:card(d,`${tk(nmOf(om,"A"))} – ${tk(nmOf(om,"B"))}`,[kup(om),GKISA[d.getDay()].charAt(0)+GKISA[d.getDay()].slice(1).toLocaleLowerCase("tr")+" "+esc(String(om.time||"").slice(0,5))].filter(Boolean).join(" · "),"on",` data-act="tab" data-tab="mac"`,`<span class="zfx-cd">${tkCd(matchTs(om),left)}</span>`)})}
  // kupanın kalan haftaları (16 Aralık): belli olmayan taraf "Rıfat ya da Efe"
  if(c&&!cupDone(c)&&(selYr()==="all"||+selYr()===+c.season)){const cu=om0&&cupOfMid(c,om0.id);const k0=cu?c.order.indexOf(cu.id):-1;const d0=om0?parseYmd(om0.date):null;
    const dOf=k=>{if(!d0||k0<0){const t=cupWkTarih(c,c.order[k]);return t?parseYmd(t):null}const d=new Date(d0);d.setDate(d.getDate()+7*(k-k0));return d};
    c.order.forEach((id,k)=>{if(k<=k0||c.res[id]&&(c.res[id].mid||c.res[id].hk))return;const n=cupN(c,id);const a=cupSide(c,n,"a"),b=cupSide(c,n,"b");const d=dOf(k);
      const yan=x=>{const p=cupSide(c,n,x);if(p)return tk(cupTakim(p));const sd=n[x];return sd&&sd.w?cupGalibi(c,sd.w):"?"};
      IT.push({ts:d?d.getTime()+1:Infinity,h:card(d,a&&b?`${tk(cupTakim(a))} – ${tk(cupTakim(b))}`:CUP_RN[n.r],a&&b?"Kupa "+CUP_RN[n.r]:`${yan("a")} – ${yan("b")}`,n.r===4?"fin":"",` data-act="tab" data-tab="kupa"`)})})}
  IT.sort((x,y)=>x.ts-y.ts);
  return h+`<div class="zfxl">${IT.map(x=>x.h).join("")}</div>`}
// kadrodan çıkarılan oyuncular: geri alınabilir (maç geçmişi ve kartı duruyor)
function sheetArch(){if(!S.admin)return"";const L=S.all.filter(p=>p.archived&&!p.guest).sort((a,b)=>a.name.localeCompare(b.name,"tr"));
  return `<div class="ch"><h2>Çıkarılan oyuncular</h2><button class="mzic" data-act="close" aria-label="Kapat">${ICON.x}</button></div>
    ${L.length?`<div class="sbox">${L.map(p=>`<div class="setr nolink">${avatar(p)}<span class="setx"><b>${esc(p.name)}</b><small>${esc(posOf(p))} · ${ovrOf(p.id)}</small></span><button class="btn sm" data-act="restoreP" data-id="${esc(p.id)}">Geri al</button></div>`).join("")}</div>`:`<p class="muted">Çıkarılan oyuncu yok.</p>`}`}
function sheetExt(){if(!S.admin)return"";const f=S.f.ext;if(!f)return"";const ps=S.players.slice().sort((a,b)=>byPos(a.id,b.id)),gs=S.guests.slice().sort((a,b)=>a.name.localeCompare(b.name,"tr"));const opps=[...new Set(extFin().map(m=>m.opponent).filter(Boolean))];
  const inT=id=>f.team.includes(id);const stp2=(id,k,l)=>{const v=(f.stats[id]||{})[k]||0;return `<span class="stp${v?" on":""}"><label>${l}</label><button data-act="extSt" data-p="${esc(id)}" data-k="${k}" data-d="-1" aria-label="${l} azalt">−</button><b>${v}</b><button data-act="extSt" data-p="${esc(id)}" data-k="${k}" data-d="1" aria-label="${l} artır">+</button></span>`};
  const us=S.settings.group_name,op=f.opp||"Rakip";
  const side=(n,k,v,isOpp)=>`<div class="xsbt"><span class="xsbc">${isOpp?crest(n,"B",40,us):`<span class="frx">${IGLOGO}</span>`}</span><span class="xsbn">${esc(n)}</span><b class="num">${v}</b><span class="xsbp"><button data-act="extSc" data-k="${k}" data-d="-1" aria-label="${esc(n)} skorunu azalt">−</button><button data-act="extSc" data-k="${k}" data-d="1" aria-label="${esc(n)} skorunu artır">+</button></span></div>`;
  return `<div class="ch"><div><div class="eyebrow">Dış maç</div><h2>${f.id?"Maçı düzelt":"Dış maç ekle"}</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
    <div class="xform">
    <label class="f" for="exOpp">Rakip takım<input id="exOpp" type="text" maxlength="40" list="oppList" data-bind="ext.opp" value="${esc(f.opp)}" placeholder="Rakip takımın adı" autocomplete="off"><datalist id="oppList">${opps.map(o=>`<option value="${esc(o)}">`).join("")}</datalist></label>
    <label class="f" for="exDate">Tarih<input id="exDate" type="date" data-bind="ext.date" value="${esc(f.date)}"></label>
    <section class="xsb" aria-label="Skor">${side(us,"us",f.us,0)}<span class="xsbd">–</span>${side(op,"them",f.them,1)}</section>
    <div><div class="xhd"><span class="eyebrow">Kadro</span><small>${f.team.length?f.team.length+" kişi seçildi":"Oynayanlara dokun"}</small></div>${(()=>{const pk=p=>`<button class="pk${inT(p.id)?" on":""}" data-act="extPick" data-p="${esc(p.id)}" aria-pressed="${inT(p.id)}">${avatar(p,"xs")}<span>${esc(shortName(p.name))}</span><i${inT(p.id)?"":' class="off"'}>${ICON.check}</i></button>`;
      return `<div class="chipsP">${ps.map(pk).join("")}</div>${gs.length?`<div class="xhd" style="margin-top:12px"><span class="eyebrow">Misafirler</span></div><div class="chipsP">${gs.map(pk).join("")}</div>`:""}`})()}
      <form data-form="extGuest" class="guestf" style="margin-top:10px"><input id="extGuestName" type="text" maxlength="40" placeholder="Kadroda olmayan oyuncu (misafir)" autocomplete="off" data-bind="extGuest" value="${esc(S.f.extGuest||"")}"><button class="btn sm" type="submit">${ICON.plus} Ekle</button></form></div>
    ${f.team.length?`<div class="tblock"><span class="eyebrow">Gol ve asist</span>${f.team.map(id=>`<div class="srow"><div class="who"><b>${esc(nameOf(id))}</b></div><div class="steps">${stp2(id,"g","GOL")}${stp2(id,"a","AST")}</div></div>`).join("")}</div>
    <label class="f" for="exMotm">Maçın adamı<select id="exMotm" data-bind="ext.motm"><option value="">Seçilmedi</option>${f.team.map(id=>`<option value="${esc(id)}"${f.motm===id?" selected":""}>${esc(nameOf(id))}</option>`).join("")}</select></label>`:""}
    <button class="btn primary block" data-act="extSave">${ICON.check} Kaydet</button></div>`}
// maç günü: maç bugün ve henüz bitmedi (başlık sayacı ve Kadrolar en üstte)
const macGunu=m=>!!m&&m.state!=="kayit"&&m.state!=="bitti"&&!mEnded(m)&&dayWord(m.date)==="Bugün";
function dayWord(date){const d=parseYmd(date),t=new Date();t.setHours(0,0,0,0);const df=Math.round((d-t)/864e5);return df===0?"Bugün":df===1?"Yarın":""}
function avgX(ids){const v=ids.map(id=>{const s=S.stats[id];return s&&s.genX!=null?s.genX:ovrOf(id)}).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:0}
function powerBar(m,A,B){const a=flo(avgX(A)),b=flo(avgX(B));const sa=Math.max(15,Math.min(85,50+(a-b)*6));
  return `<div class="pw"><div class="pwl"><span>Güç <b class="num">${a}</b></span><span>${a===b?"Denk maç":(a>b?"◀ ":"")+"Fark "+Math.abs(a-b)+(a>b?"":" ▶")}</span><span><b class="num">${b}</b> Güç</span></div>
  <div class="pwb${anim("pw_"+m.id+"_"+A.length+B.length)}" role="img" aria-label="Güç karşılaştırması"><i class="a" style="width:${sa}%;flex:none"></i><i class="b" style="width:${100-sa}%;flex:none"></i></div></div>`}
function heroVs(om){const fld=S.settings.field_name;const d=parseYmd(om.date);const dw=dayWord(om.date);const A=om.team_a||[],B=om.team_b||[];const has=A.length&&B.length;
  return `<div class="vs"><div class="vt a"><span class="vn${TEAM.A.length>11?" l2":""}">${TEAM.A}</span></div><span class="vx">vs</span><div class="vt b"><span class="vn${TEAM.B.length>11?" l2":""}">${TEAM.B}</span></div></div>${has?powerBar(om,A,B):""}
  <div class="vmeta">${ICON.pin}<span>${dw?`<b>${dw}</b> · `:""}${d.getDate()} ${AYLAR[d.getMonth()]}${dw?"":" "+GUNLER[d.getDay()]} · <b>${esc(om.time||"")}</b>${fld?" · "+esc(fld):""}</span></div>`}
function heroWhen(date,time){const d=parseYmd(date);const fld=S.settings.field_name;
  return `<div class="when"><span class="wd">${GUNLER[d.getDay()]}</span><span class="dt">${d.getDate()} ${AYLAR[d.getMonth()]}</span><span class="tm">${ICON.pin}${esc(time)}${fld?" · "+esc(fld):""}</span></div>`}
function mafEmpty(date,time,nA,nB,label,sub){const d=parseYmd(date);const fld=S.settings.field_name;const t0=new Date();t0.setHours(0,0,0,0);const dd=Math.round((d-t0)/864e5);
  const left=dd<0?"":dd===0?"BUGÜN":dd===1?"YARIN":dd+" GÜN SONRA";const side=(n,k)=>`<div class="maft"><span class="mafcap crw">${crest(n,k,64,k==="A"?nB:nA)}</span><b style="font-size:${mafFs(n)}">${esc(n)}</b></div>`;
  return `<section class="maf"><div class="mafh"><span>${GKISA[d.getDay()]} ${d.getDate()} ${AYLAR[d.getMonth()].toLocaleUpperCase("tr")}${fld?" · "+esc(fld).toLocaleUpperCase("tr"):""}</span><span>${label}</span></div>
    <div class="mafm">${side(nA,"A")}<div class="mafc">${left?`<span>${left}</span>`:""}<b class="num">${esc(String(time||"").slice(0,5))}</b></div>${side(nB,"B")}</div>
    <div class="mafb"><div class="mafme"><span>${sub}</span><em>${label==="YENİ MAÇ"?"Taslak":"Bekleniyor"}</em></div></div></section>`}
function noMatchHero(){const d=nextDay(+S.settings.day);return mafEmpty(d,S.settings.time,TEAM.A,TEAM.B,"SIRADAKİ MAÇ","Yönetici maçı açınca kadrolar burada görünür")}
const NAMEP=[["Kırmızılar","Maviler"],["Beyazlar","Siyahlar"],["Kartallar","Aslanlar"],["Şimşekler","Yıldızlar"],["Kuzey","Güney"],["Turuncular","Yeşiller"],["Fırtına","Yıldırım"],["Atmacalar","Şahinler"],["Doğu","Batı"],["Gece","Gündüz"]];
const sugg=()=>{{const c=CUP(),n=cupNext(c);if(n&&!openMatch())return[cupTakim(cupSide(c,n,"a")),cupTakim(cupSide(c,n,"b"))]}if(!S.f.sugg)S.f.sugg=NAMEP[Math.floor(Math.random()*NAMEP.length)];return S.f.sugg};
/* yeni takım rehberi: maç oynanana kadar Maç sekmesinde, adım adım */
function setupGuide(){if(!S.admin||fin().length||extFin().length||LS.get("y_gd_"+TID))return"";
  const np=S.players.length,sh=!!LS.get("y_shr_"+TID);
  const st=[["Ekip ve saha","Saha adı, maç günü ve saati",!!(S.settings.field_name&&S.settings.time),`<button class="btn sm" data-act="setpGo" data-v="grup">Düzenle</button>`],
    ["Oyuncuları ekle",np>=8?np+" oyuncu eklendi":`${np}/8 oyuncu · kadro kurmak için en az 8`,np>=8,`<button class="btn sm" data-act="tab" data-tab="kartlar">${ICON.plus} Ekle</button>`],
    ["Linki gönder","Oyuncular takımı bulup kendi kartını seçsin",sh,`<button class="btn sm" data-act="gdLink" data-v="davet">Linkler</button>`],
    ["Ligi takibe aç","İsteğe bağlı · arkadaşlar skorları izlesin",!!S.settings.followable,`<button class="btn sm" data-act="gdLink" data-v="takip">Aç</button>`],
    ["İlk maçı aç","Aşağıdan tarih ve takım adlarını seç",false,""]];
  const done=st.filter(x=>x[2]).length;const nx=st.findIndex(x=>!x[2]);
  return `<section class="card gd"><div class="gdh"><div><div class="eyebrow">Kurulum · ${done}/${st.length}</div><h2>Takımını hazırla</h2></div><button class="lnk" data-act="gdHide">Gizle</button></div>
    <span class="gdbar"><i style="width:${Math.round(done/st.length*100)}%"></i></span>
    <ol class="gdl">${st.map(([t,d,ok,b],i)=>`<li class="${ok?"ok":i===nx?"now":""}"><span class="gdc">${ok?ICON.check:i+1}</span><span class="gdt"><b>${t}</b><small>${d}</small></span>${ok?"":b}</li>`).join("")}</ol></section>`}
function createHero(){const d=S.f.newDate||nextDay(+S.settings.day);const tm=S.f.newTime||S.settings.time;
  const sg=sugg();const nA=cleanName(S.f.newNameA||"")||sg[0],nB=cleanName(S.f.newNameB||"")||sg[1];const few=S.players.length<6;
  return `${mafEmpty(d,tm,nA,nB,"YENİ MAÇ","Tarihi ve takım adlarını seç, maçı aç")}
    ${setupGuide()}
    ${createForm()}`}
function createForm(){const d=S.f.newDate||nextDay(+S.settings.day);const tm=S.f.newTime||S.settings.time;const sg=sugg();
  return `<section class="card nmf"><div class="eyebrow">Maçı aç</div>
    <div class="grid2"><label class="f" for="nmDate">Tarih<input type="date" id="nmDate" data-bind="newDate" value="${esc(d)}"></label>
    <label class="f" for="nmTime">Saat${timeSel("nmTime","newTime",tm)}</label></div>
    <div class="grid2"><label class="f" for="nmA"><span><i class="bibdot"></i> 1. takımın adı</span><input type="text" id="nmA" maxlength="20" data-bind="newNameA" value="${esc(S.f.newNameA||"")}" placeholder="${esc(sg[0])}"></label>
    <label class="f" for="nmB"><span><i class="nobib"></i> 2. takımın adı</span><input type="text" id="nmB" maxlength="20" data-bind="newNameB" value="${esc(S.f.newNameB||"")}" placeholder="${esc(sg[1])}"></label></div>
    <button class="lnk" data-act="suggNew">Başka isim öner</button>
    <button class="btn primary block" data-act="createMatch">${ICON.plus} Maçı aç</button></section>`}
function bhWhen(date,time,extra){const d=parseYmd(date);const fld=S.settings.field_name;const dw=dayWord(date);
  return `<span class="bh-ey">Sıradaki maç</span><h1 class="bh-when">${dw||GUNLER[d.getDay()]}<br>${esc(time||"")}</h1>
  <div class="bh-chips">${extra||""}<span>${d.getDate()} ${AYLAR[d.getMonth()]}</span>${fld?`<span>${esc(fld)}</span>`:""}</div>`}
const bhTeam=k=>`<div class="bh-t ${k.toLowerCase()}"><span class="bh-c" aria-hidden="true">${esc((TEAM[k]||"?").trim().charAt(0).toLocaleUpperCase("tr"))}</span><b>${esc(TEAM[k])}</b></div>`;
const sbFs=t=>{const w=Math.max(...String(t||"").split(/\s+/).map(x=>x.length));return w<=5?"2.4rem":w<=7?"1.95rem":w<=9?"1.6rem":"1.3rem"};
const mafFs=t=>{const n=String(t||"").length;return n<=8?"clamp(1rem,5.6vw,1.35rem)":n<=12?"clamp(.88rem,4.5vw,1.15rem)":"clamp(.8rem,3.9vw,1rem)"};
/* Ben başlığı: avatar ve "Kartım" yanında dar alan; "Ad S." uzunluğuna göre küçülür */
const benFs=n=>Math.max(22,Math.min(40,44-Math.max(0,String(n||"").length-6)*2.4))+"px";
const mzFs=n=>Math.max(24,Math.min(42,46-Math.max(0,String(n||"").length-8)*1.9))+"px";
/* Sezon finali (8 Aralık, Ö4): sezonun son maçı etiketlenir, altında şampiyonluk yarışı tek satır */
const finalMi=om=>!!om&&!isExt(om)&&!SZ_ON&&!yeniSez()&&!seasonDoneR(sonYr())&&seasonCount(sonYr())===sLen()-1;
// T2 (Tahmin): sezonun tahmin kralı satırı buraya gelir; yer: "final" (son maç öncesi) | "sampiyon" (sezon bitince). Boşsa hiçbir şey çizilmez.
function tkSezon(yer,n){if(!isMember()||S.fol||tahminYok()||typeof BET==="undefined")return"";
  if(yer==="sampiyon"){const k=betSezonKrali(n);if(!k||!P(k.p))return"";
    return `<button class="ymf" data-act="skralOpen" data-v="${+n}">${KRL_TAC}<span><b>${+n}. Sezonun ${k.co&&k.co.length?"ortak tahmin kralları":"tahmin kralı"}</b><small>${esc([k.p,...(k.co||[])].map(id=>nameOf(id)).join(" ve "))} · +${fJ(k.net)} sikke · unvan</small></span><i aria-hidden="true">›</i></button>`}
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
  const ms=matchTs(om)-Date.now();const kal=ended?"Maç bitti":ms<=0?"Başladı":ms<864e5?`${Math.floor(ms/36e5)} sa ${Math.floor(ms%36e5/6e4)} dk`:ms<3*864e5?`${Math.floor(ms/864e5)} gün ${Math.floor(ms%864e5/36e5)} sa`:`${Math.floor(ms/864e5)} gün`;
  const capF=k=>{const id=k==="A"?om.cap_a:om.cap_b;const x=id&&P(id)&&photoOf(id);return id&&P(id)?`<span class="mzh-cp t${k}">${x?`<img src="${esc(x)}" alt="">`:esc(initials(nameOf(id)))}</span>`:`<i class="mzd"></i>`};
  const row=k=>`<span class="mzh-t t${k}${me&&me!==k?" o":""}">${capF(k)}<b style="font-size:${mzFs(TEAM[k])}">${esc(TEAM[k])}</b>${scored?`<em class="num">${k==="A"?+om.score_a||0:+om.score_b||0}</em>`:""}</span>`;const ts=matchTs(om);
  const wx=ended?null:wxBox(om);
  const fnl=finalMi(om);
  return `<section class="mzh${fnl?" fnl":""}"><div class="mzg">${ended?`<span class="e">Maç bitti</span>`:""}${cupEt(om)}${ended?"":`<span>${MZI.cal}${wx?["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"][d.getDay()]:gun}</span><span>${MZI.clk}${esc(String(om.time||"").slice(0,5))}</span>${fld?`<span class="f">${MZI.pin}<i>${esc(fld)}</i></span>`:""}`}${wx?wx.box:""}</div>
    <div class="mzh-vs">${row("A")}${row("B")}</div>${macGunu(om)?`<div class="mcd mzgun"><div class="mcd-r"><small>Bugün maç var</small><b class="num" data-mcd="${ts}">${mcdT(ts)}</b></div></div>`:""}${cupSonucSatir(om)}${fnl?finalSatir(om)+tkSezon("final",sonYr()):""}${mDone(om)?"":haftaAkis(om)}
    </section>`;
}
function mzTiles(){const F=fin().filter(m=>!isExt(m));const lf=F[F.length-1];if(!lf)return"";const sa=+lf.score_a||0,sb=+lf.score_b||0;
  const res=sa===sb?"Berabere":esc(nmOf(lf,sa>sb?"A":"B"))+" kazandı";const L=ligTable(fin().filter(inYr));const ld=L[0]&&P(L[0].id);
  const inf=S.mInfo[lf.id]||{};const mo=inf.motm;const r=mo&&inf.pts&&inf.pts[mo];const mp=mo&&P(mo);
  return `<div class="mzts"><button class="mzt" data-act="viewm" data-id="${esc(lf.id)}"><small>${fmtShort(lf.date)}</small><b class="num">${sa}–${sb}</b><span>${res}</span></button>
    ${ld?`<button class="mzt" data-act="tab" data-tab="lig"><small>Lig lideri</small><b class="num">${L[0].p}<i> puan</i></b><span>${esc(shortName(ld.name))}</span></button>`:""}</div>
    ${mp?`<button class="mzr mzm" data-act="open" data-id="${esc(mo)}">${avatar(mp)}<span class="mzr-x"><small>MAÇIN ADAMI · ${fmtShort(lf.date)}</small><b>${esc(mp.name)}</b><span>${r?`${r.g||0} gol · ${r.a||0} asist`:""}</span></span>${r?`<b class="mzm-n num">${fN(r.pts)}</b>`:""}</button>`:""}`}
function pairList(m,notes){const A=m.team_a||[],B=m.team_b||[];const pa=posArr(m,"A"),pb=posArr(m,"B");const la=pad7(lineupOf(m,"A"),A),lb=pad7(lineupOf(m,"B"),B);
  const rows=k=>{const PS=k==="A"?pa:pb,L=k==="A"?la:lb;return L.map((id,i)=>({id,ep:i===0?"KL":slotPos(PS[i][0],PS[i][1],PS[i][2]),y:i===0?-99:PS[i][1]})).filter(x=>x.id).sort((a,b)=>b.y-a.y)};
  const ra=rows("A"),rb=rows("B");const n=Math.max(ra.length,rb.length);const caps={A:m.cap_a,B:m.cap_b};
  const cell=(x,k)=>{if(!x)return `<span class="prc ${k.toLowerCase()} none"></span>`;const r=notes&&notes.pts[x.id];const p=P(x.id);
    const nt=r?`<i class="nt ${noteCls(r.pts)}${notes.motm===x.id?" motm":""}">${notes.motm===x.id?"★":""}${fN(r.pts)}</i>`:"";
    return `<button class="prc ${k.toLowerCase()}" data-act="open" data-id="${esc(x.id)}" aria-label="${esc(nameOf(x.id))}, ${EPOS[x.ep]?.[1]||x.ep}, reyting ${p?.guest?"misafir":ovrOf(x.id)}"><span class="prp">${x.ep}</span><span class="prn">${esc(shortName(nameOf(x.id)))}${caps[k]===x.id?'<i class="prcap">C</i>':""}</span>${nt||`<b class="pro num">${p?.guest?"MİS":ovrOf(x.id)}</b>`}</button>`};
  let h=`<div class="pl2"><div class="plh a"><b>${esc(TEAM.A)}</b><span>${esc(formLabel(formOf(m,"A"),pa))}</span></div><div class="plh b"><span>${esc(formLabel(formOf(m,"B"),pb))}</span><b>${esc(TEAM.B)}</b></div>`;
  for(let i=0;i<n;i++)h+=cell(ra[i],"A")+cell(rb[i],"B");
  const bench=(ids,L)=>ids.filter(x=>!L.includes(x)).map(x=>esc(shortName(nameOf(x)))).join(", ");const ba=bench(A,la),bb=bench(B,lb);
  if(ba||bb)h+=`<span class="plb">${ba?"Yedek: "+ba:""}</span><span class="plb r">${bb?"Yedek: "+bb:""}</span>`;
  return h+`</div>`}
function rsvpLists(m){
  const rs=m.rsvp||{},at=m.rsvp_at||{};const ps=S.players;const ok=p=>!UNAVAIL.includes(stOf(p));
  const gel=ps.filter(p=>rs[p.id]==="g"&&ok(p)).sort((a,b)=>(at[a.id]||0)-(at[b.id]||0));
  return{kadro:gel,sira:[],yedek:ps.filter(p=>rs[p.id]==="y"&&ok(p)),yok:ps.filter(p=>rs[p.id]==="n"||!ok(p)),bos:ps.filter(p=>!rs[p.id]&&ok(p))};
}
function adminMore(m,extra){const k="am_"+m.id;const w=S.f["when_"+m.id]||{};const ch=(w.d&&w.d!==m.date)||(w.t&&w.t!==m.time);const open=S.f[k]||ch;
  return `<button class="morebtn${open?" on":""}" data-act="tog" data-k="${k}">Diğer işlemler <span>${open?"▴":"▾"}</span></button>${open?`<div class="morep">${whenForm(m)}${namesForm(m)}<div class="row">${extra}</div></div>`:""}`}
function namesForm(m){const k="nm_"+m.id;const w=S.f[k]||{};const a=w.a??(m.name_a||""),b=w.b??(m.name_b||"");const ch=a!==(m.name_a||"")||b!==(m.name_b||"");
  const row=(k2,id,bd,v,l)=>`<label class="mngi" for="${id}">${crest(v||l,k2,34)}<span><small>${l}</small><input type="text" maxlength="20" id="${id}" data-bind="${bd}" value="${esc(v)}" placeholder="${l} adı" autocomplete="off"></span></label>`;
  return `<div class="whenf"><span class="eyebrow">Takım isimleri</span><div class="mngn">${row("A","na_"+esc(m.id),k+".a",a,"1. takım")}${row("B","nb_"+esc(m.id),k+".b",b,"2. takım")}</div>
    <button class="btn ${ch?"primary":""} block" data-act="setNames" data-id="${esc(m.id)}">İsimleri kaydet</button></div>`}
function whenForm(m){const k="when_"+m.id;const w=S.f[k]||{};const d=w.d||m.date,t=w.t||m.time||"21:00";const ch=d!==m.date||t!==m.time;
  return `<div class="whenf"><span class="eyebrow">Tarih ve saat</span><div class="grid2"><label class="f" for="wd_${esc(m.id)}">Tarih<input type="date" id="wd_${esc(m.id)}" data-bind="${k}.d" value="${esc(d)}"></label>
    <label class="f" for="wt_${esc(m.id)}">Saat${timeSel("wt_"+esc(m.id),k+".t",t)}</label></div>
    ${ch?`<button class="btn primary block" data-act="setWhen" data-id="${esc(m.id)}">${m.state==="takim"?"Ertele ve haber ver":"Tarihi kaydet"}</button>`:""}</div>`}
// İptal: maç fikstürde "İptal" kalır; tahmin iade, düello iptal, oyunculara bildirim
function iptalBox(m){const M=esc(m.id);if(isExt(m)||m.state==="bitti")return"";
  return S.f.iptal===m.id?`<div class="mg-ask"><b>Maç iptal edilsin mi?</b><p>Fikstürde "İptal" olarak kalır. Tahminler iade edilir, düellolar iptal olur, oyunculara haber gider. Geri alınamaz.${cupOfMid(CUP(),m.id)?" Kupa eşleşmesi bir sonraki maça kalır.":""}</p><div class="grid2"><button class="btn" data-act="iptalAsk" data-id="${M}">Vazgeç</button><button class="btn danger" data-act="iptalOk" data-id="${M}">İptal et</button></div></div>`
    :`<button class="btn danger sm" data-act="iptalAsk" data-id="${M}">Maçı iptal et</button>`}
function whenCard(m){const k="when_"+m.id;const w=S.f[k]||{};const d=w.d||m.date,t=w.t||m.time||"21:00";const ch=d!==m.date||t!==m.time;
  return `<section class="card"><details${ch?" open":""}><summary>Tarih ve saat: <b>${fmtShort(m.date)} · ${esc(m.time||"")}</b> <span class="muted small">değiştir</span></summary>
    <div class="grid2" style="margin-top:10px"><label class="f" for="wd_${esc(m.id)}">Tarih<input type="date" id="wd_${esc(m.id)}" data-bind="${k}.d" value="${esc(d)}"></label>
    <label class="f" for="wt_${esc(m.id)}">Saat${timeSel("wt_"+esc(m.id),k+".t",t)}</label></div>
    <button class="btn primary block" style="margin-top:10px" data-act="setWhen" data-id="${esc(m.id)}"${ch?"":" disabled"}>Kaydet</button></details></section>`}
S.vst={};
async function vsLoad(id,force){const c=S.vst[id];if(!force&&c&&Date.now()-c.t<60000)return;S.vst[id]={...(c||{}),t:Date.now()};
  try{const r=await rpc("vote_status",{p_match:id});if(r&&r.ok){S.vst[id]={...r,t:Date.now()};render(true)}}catch(_){}}
const myPid=()=>S.mem&&S.mem.status==="onayli"?S.mem.player_id:null;
function voteCard(m){if(!vOpen(m))return"";const M=esc(m.id);const vs=S.vst[m.id];vsLoad(m.id);
  const pl=plAll(m).filter(id=>P(id)&&!P(id).guest);const n=vs&&vs.n||0;const me=myPid();const can=me&&plAll(m).includes(me);
  const mineV=!!(vs&&vs.mine);const vt0=vs&&Array.isArray(vs.voters)?new Set(vs.voters):null;const wait=vt0?pl.filter(id=>!vt0.has(id)).sort((a,b)=>(b===me)-(a===me)):null;
  const STAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.100-6.100L3.200 9.400l6.100-.8L12 3z"/></svg>';
  const wb=wait?(wait.length?`<span class="od2-av">${wait.slice(0,wait.length>3?2:3).map(id=>pFace(id)).join("")}${wait.length>3?`<span class="rkf more">+${wait.length-2}</span>`:""}</span><span class="vh2-x"><b>${wait.length} kişi bekleniyor</b><small>${can&&!mineV?"Sen de onlardansın":"Herkes verince notlar açıklanır"}</small></span>`:`<span class="vh2-x"><b>Herkes oyunu verdi</b><small>Yönetici kapatınca notlar açıklanır</small></span>`):`<span class="vh2-x"><b><span class="num">${n}/${pl.length}</span> kişi oy verdi</b><small>${can&&!mineV?`${Math.max(0,plAll(m).length-1)} oyuncuyu değerlendir, 2 dakika sürer`:"Herkes verince notlar açıklanır"}</small></span>`;
  let h=`<section class="vhero vh2${can&&!mineV?"":" ok"}" id="oylama"><div class="vh2-h"><span class="vh2-i">${STAR}</span><b>${!can?"Oylama sürüyor":mineV?"Oyunu verdin":"Sıra sende: oyunu ver"}</b>${can&&!mineV?`${tahminYok()?"":`<span class="vh2-p">+200 sikke</span>`}`:""}</div><div class="vh2-r"><div class="vh2-w">${wb}</div>${can&&!mineV?`<button class="btn vbtn" data-act="voteOpen" data-id="${M}" data-v="${esc(me)}">Oy ver</button>`:""}</div></section>`;
  return h}
// Yönet sekmesi: oylamanın yönetici kartı; "Oylamayı kapat" yalnız burada
function voteAdm(m){if(!vOpen(m))return"";const M=esc(m.id);const vs=S.vst[m.id];vsLoad(m.id);const pl=plAll(m).filter(id=>P(id)&&!P(id).guest);let h="";
  {const vt=new Set(vs&&vs.voters||[]);const no=pl.filter(id=>!vt.has(id)),yes=pl.filter(id=>vt.has(id));const conf=S.f.vClose===m.id;
    h+=`<section class="card admc" id="yoylama"><div class="ch"><div><div class="eyebrow">Yönetici</div><h2>Oylama</h2></div><b class="num vcnt">${vt.size}/${pl.length}</b></div>
      ${no.length?`<div class="vlist">${no.map(id=>`<div class="vrow">${avatar(P(id),"sm")}<b>${esc(nameOf(id))}</b><button class="btn sm" data-act="voteOpen" data-id="${M}" data-v="${esc(id)}">Onun adına oy ver</button></div>`).join("")}</div>`:""}
      ${yes.length?`<div class="vchips">${yes.map(id=>`<span class="chip ok">${esc(shortName(nameOf(id)))}</span>`).join("")}</div>`:""}
      ${conf?(vt.size<6?`<div class="mg-ask"><b>Oy yetersiz · ${vt.size}/6</b><p>Maçın Adamı ve Fiyasko seçilmeyecek. Notlar yalnız maç verisinden ve senin değerlendirmenden çıkacak. Değerlendirmeyi girdin mi?</p><div class="grid2"><button class="btn" data-act="evalOpen" data-id="${M}">Değerlendirmeyi gir</button><button class="btn primary" data-act="vClose" data-id="${M}">Yine de kapat</button></div><button class="btn ghost sm block" data-act="vCloseNo">Vazgeç</button></div>`
        :`<div class="mg-ask"><b>Oylama kapansın mı?</b><p>${vt.size} kişi oy verdi. Değerlendirmeler ve Maçın Adamı ile Fiyasko oylardan çıkar; notlar ve kartlar kesinleşir, sonuç bildirimi gider.</p><div class="grid2"><button class="btn" data-act="vCloseNo">Vazgeç</button><button class="btn primary" data-act="vClose" data-id="${M}">Onayla ve kapat</button></div></div>`)
        :`<div class="grid2"><button class="btn" data-act="vDet" data-id="${M}">Kim kime ne verdi</button><button class="btn" data-act="vClose" data-id="${M}">Oylamayı kapat</button></div>`}</section>`}
  return h}
// Oylama: oyuncular tek tek gelir; sonda maçın adamı ("çok iyi" dediklerinden) ve fiyasko ("kötü" dediklerinden, isteğe bağlı) seçilir.
function voteList(m,me){const oth=k=>plOf(m,k).filter(id=>id!==me);return[...oth("A"),...oth("B")]}
function voteStats(m,id,side){
  const fin=m.state==="bitti"&&m.score_a!=null;const o=(m.stats||{})[id]||{};const T=[];
  if(fin){const us=side==="A"?+m.score_a:+m.score_b,th=side==="A"?+m.score_b:+m.score_a;T.push([us+"–"+th,us>th?"Kazandı":us<th?"Kaybetti":"Berabere"],[+o.g||0,"Gol"],[+o.a||0,"Asist"]);
    if(+o.cl)T.push([+o.cl,"Çizgiden"]);if(+o.ps)T.push([+o.ps,"Pen. kurtardı"]);if(+o.og)T.push([+o.og,"Kendi kalesine"]);if(+o.pm)T.push([+o.pm,"Pen. kaçırdı"])}
  if(!T.length)return `<p class="vst0">Skor ve goller henüz girilmedi; şimdilik gördüğüne göre oyla.</p>`;
  return `<div class="vstt">${T.slice(0,6).map(([v,l])=>`<span><b class="num">${esc(String(v))}</b><small>${l}</small></span>`).join("")}</div>`}
function sheetVdet(){const d=S.f.vd;const m=d&&S.matches.find(x=>x.id===d.mid);if(!m||!S.admin)return"";const pl=plAll(m);const sel=d.sel||pl[0];const dir=d.dir||"f";
  const R=(d.rows||[]).filter(r=>dir==="f"?r.f===sel:r.t===sel).sort((a,b)=>a.v-b.v);const oth=r=>dir==="f"?r.t:r.f;const c=[1,2,3,4].map(k=>R.filter(r=>r.v===k).length);
  return `<div class="ch"><div style="min-width:0"><div class="eyebrow">Sadece yönetici görür</div><h2>Kim kime ne verdi</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
    <div class="vtog zhapv"><button class="${dir==="f"?"on":""}" data-act="vdDir" data-v="f">Verdiği oylar</button><button class="${dir==="t"?"on":""}" data-act="vdDir" data-v="t">Aldığı oylar</button></div>
    <div class="chips vsel">${pl.map(id=>`<button class="${id===sel?"on":""}" data-act="vdSel" data-p="${esc(id)}">${esc(shortName(nameOf(id)))}</button>`).join("")}</div>
    <div class="vq">${c.map((x,i)=>`<span class="q${i+1}">${VL[i]} ${x}</span>`).join("")}</div>
    <div class="vcard">${R.map(r=>{const id=oth(r);const p=P(id);return `<div class="vr2 vr3">${p?avatar(p,"sm"):""}<span class="vrn"><b>${esc(nameOf(id))}</b>${r.a?"<small>Yönetici girdi</small>":""}</span><span class="pfc p${r.v}">${VL[r.v-1]}</span></div>`}).join("")||'<p class="muted small">Oy yok</p>'}</div>`}
function voteResults(m,inf){const vs=m.vsum;const stt=m.stats||{};const M=esc(m.id);
  if(!m.vote_closed_at||!vs)return `<div class="empty emp2">${empIc("yildiz","gold")}<h3>Oylama sürüyor</h3></div>`;
  const n=vs._n||0;const pl=plAll(m).filter(id=>Array.isArray(vs[id]));const sc=id=>{const c=vs[id],t=c[0]+c[1]+c[2]+c[3];return t?(3*c[0]+2*c[1]+c[2])/t:-1};
  const row=id=>{const c=vs[id];const mx=Math.max(...c);const p=P(id);const r=inf&&inf.pts[id];return `<button class="degr" data-act="open" data-id="${esc(id)}">${p?avatar(p,"sm"):""}<span class="degn"><b>${esc(nameOf(id))}</b>${r?`<span class="muted small">${tDot(r.side)}${esc(TEAM[r.side])}</span>`:""}</span><span class="vdist">${c.map((x,i)=>`<span class="q${i+1}${x===mx&&x>0?" h":""}" title="${VL[i]}">${x}</span>`).join("")}</span></button>`};
  const by=v=>pl.filter(id=>+stt[id]?.k===v).sort((a,b)=>sc(b)-sc(a));
  let h="";if(vs._motm&&P(vs._motm))h+=`<p class="vpk">Oylamada maçın adamı: <b>${esc(shortName(nameOf(vs._motm)))}</b> (${vs._motmN||1} oy)${vs._fiy&&P(vs._fiy)?` · fiyasko: <b>${esc(shortName(nameOf(vs._fiy)))}</b> (${vs._fiyN} oy)`:""}</p>`;
  if(n<6)h+=`<div class="empty emp2">${empIc("yildiz","gold")}<h3>Oylama yapılmadı</h3><p>6 kişiden az oy verdi; notlar maç verisinden${Object.values(stt).some(x=>+(x&&x.k))?" ve yönetici değerlendirmesinden":""}.</p></div>`;
  else h+=`<div class="degs">${[1,2,3,4].map(v=>{const ids=by(v);return ids.length?`<div class="degc"><div class="degh"><span class="pfc p${v}">${VL[v-1]}</span></div>${ids.map(row).join("")}</div>`:""}).join("")}</div>`;
  if(S.admin)h+=`<button class="btn ghost sm" data-act="vReopen" data-id="${M}">${S.f.vReopen===m.id?"Yeniden açmak için tekrar bas":"Oylamayı yeniden aç"}</button>`;
  return h}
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
const WX_AD=c=>c===0?"Açık":c<=3?"Parçalı bulutlu":c<=48?"Sisli":c<=57?"Çiseleme":c<=67?"Yağmurlu":c<=77?"Karlı":c<=82?"Sağanak":c<=86?"Kar sağanağı":"Gök gürültülü";
function wxOneri(x){if(!x)return"";if(x.c>=95)return"⛈️ Fırtına bekleniyor: maç saatinde gökyüzünü kontrol et";if((x.c>=71&&x.c<=77)||x.c===85||x.c===86)return"❄️ Kar bekleniyor: kalın giyin, zemin kaygan olabilir";
  if(x.p>=60)return"☔ Yağmur bekleniyor: yedek çorap al";if(x.w>=30)return"💨 Rüzgârlı: uzun toplar sapabilir";if(x.f<=3)return"🥶 Soğuk: ısınmaya erken başla, eldivenini al";if(x.p>=30)return"🌦️ Yağmur ihtimali var: yedek tişört iyi olur";if(x.t>=30)return"🥵 Sıcak: bol su getir";return""}
function wxBox(om){return null;// hava durumu kaldırıldı (kullanıcı isteği, 16 Aralık)
  const ts=matchTs(om);if(!ts||ts<Date.now()-2*36e5||ts>Date.now()+15*864e5)return null;wxLoad();const W=wxAt(ts);if(!W||!W.m)return null;const m=W.m;
  const box=`<span class="mzw" title="Maç saatinde: ${WX_AD(m.c)} · hissedilen ${m.f}° · rüzgâr ${m.w} km/s · yağış %${m.p} · Open-Meteo" aria-label="Maç saatinde hava: ${WX_AD(m.c)}, ${m.t} derece">${wxIc(m.c,m.h,18)}${m.t}°</span>`;
  const o=wxOneri(m);return{box,o:o?`<p class="mzw-o">${o}</p>`:""}}
function haftaAkis(m){const kadro=m.state!=="kayit";const ended=kadro&&mEnded(m);const acik=kadro&&!ended&&Date.now()<matchTs(m);const cur=!kadro?0:vOpen(m)?3:acik?1:2;
  return `<ol class="hak" aria-label="Haftanın akışı">${["Kadro","Tahmin","Maç","Oylama"].map((l,i)=>`<li class="${i<cur?"ok":i===cur?"on":""}"${i===cur?' aria-current="step"':""}><i></i>${l}</li>`).join("")}</ol>`}
const MZI={cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',clk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>'};
function mcdT(ts){const ms=ts-Date.now();if(ms<=0)return"Maç oynanıyor";const x=Math.floor(ms/1e3);if(ms>864e5)return Math.floor(x/86400)+" gün "+Math.floor(x%86400/3600)+" sa";return pad(Math.floor(x/3600))+":"+pad(Math.floor(x%3600/60))+":"+pad(x%60)}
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
  if(open){pill=`${CLK}Kapanışa <i class="num" data-thk="${cts}" role="timer" aria-label="Tahminlerin kapanmasına kalan süre">${thkCd(cts)}</i>`;B=[["Kalan sikke",bal],["Yapılan tahmin",L?mine.length:"–"]];cta="Tahmin yap";go="oyna"}
  else if(mine.length){const dn=mine.filter(c=>c.z==="kazandi"||c.z==="kaybetti");const net=dn.reduce((a,c)=>a+((c.py||0)-c.st),0);
    if(ac.length){pill="Tahminler kapandı";B=[["Açıktaki tahmin",ac.length],["Yatırılan sikke",fJ(ac.reduce((a,c)=>a+c.st,0))]]}
    else{pill="Sonuçlandı";B=[["Bu maçtan",(net>0?"+":net<0?"−":"")+fJ(Math.abs(net))],["Tutan tahmin",mine.filter(c=>c.z==="kazandi").length+"/"+mine.length]]}
    cta="Tahminlerim";go="kupon"}
  else{pill=bd?"Tahminler kapandı":"Yükleniyor…";B=[["Kalan sikke",bal],["Yapılan tahmin",bd?0:"–"]];cta="Sıralama";go="sira"}
  return `<div class="thk th2" id="thk"><div class="thk-b"><span class="thk-i">${dIcon("bilet","green",24)}</span><span class="thk-x"><b>Tahmin${un?`<em class="num" aria-label="${un} yeni bildirim">${un>9?"9+":un}</em>`:""}</b></span><span class="th2-p">${pill}</span></div><div class="th2-r"><div class="th2-g">${B.map(([l,v])=>`<div><small>${l}</small><b class="num">${v}</b></div>`).join("")}</div><button class="thk-c" data-act="thkGo" data-v="${go}">${cta}</button></div></div>`}
// yönetici işleri ayrı sayfada: Bu hafta ekranı üyeyle aynı kısalıkta kalır
// içerik yukarıda kısalınca basılan öğe yerinde kalsın: en yakın kaydırılan kap kadar düzelt
function kayDuz(n,dy){if(Math.abs(dy)<=1)return;let e=n.parentElement;while(e&&e!==document.body){const o=getComputedStyle(e).overflowY;if((o==="auto"||o==="scroll")&&e.scrollHeight>e.clientHeight+1){const t=e.scrollTop;e.scrollTop=t+dy;if(Math.abs(e.scrollTop-t)>.5)return}e=e.parentElement}
  // sayfa kısalıp kaydırma payı kalmadıysa geçici boşluk bırak (sayfa başına dönünce kalkar)
  const need=Math.max(0,scrollY+dy)+innerHeight;if(document.documentElement.scrollHeight<need)document.body.style.minHeight=need+"px";window.scrollBy(0,dy)}
addEventListener("scroll",()=>{if(scrollY<2&&document.body.style.minHeight)document.body.style.minHeight=""},{passive:true});
// sayfadan çıkınca açık listeler kapanır
function listKapat(){Object.keys(S.f).forEach(x=>{if(/^(kg_|pr_|bxs_|bx_)/.test(x))S.f[x]=false})}
function macYonet(m){const kay=m.state==="kayit";
  return (kay?cupKadroUyari(m)+kadroCard(m,true)+`<section class="card admc"><div class="ch"><div><div class="eyebrow">Yönetici</div><h2>Takımları kur</h2></div></div>
      <div class="grid2"><button class="btn primary" data-act="autoKadro" data-id="${esc(m.id)}">Otomatik kur</button><button class="btn" data-act="manual" data-id="${esc(m.id)}">${ICON.hand} Manuel kur</button></div>
      ${(m.team_a||[]).length&&(m.team_b||[]).length?`<button class="btn mg-bk" data-act="fwdTakim" data-id="${esc(m.id)}">Vazgeç, kadrolar aynı kalsın</button>`:""}
      ${adminMore(m,`${iptalBox(m)}<button class="btn danger sm" data-act="delMatch" data-id="${esc(m.id)}">${S.f.delMatch===m.id?"Silmek için tekrar bas":"Maçı sil"}</button>`)}</section>`:finishCard(m))}
function matchBody(m){
  let h="";
  if(m.state==="kayit"){
    {const lf=lastFinM();if(lf)h+=inM(lf,()=>odaCard(lf))}// kadro açıklanana kadar geçen maçın sohbeti açık kalır
    h+=bh("oyun",duelWait());h+=kadroCard(m);
  }else{
    const ended=mEnded(m);const mg=macGunu(m);// maç günü: kadro en üstte
    const av=k=>{const L=plOf(m,k);return L.slice(0,3).map(id=>pFace(id)).join("")+(L.length>3?`<em>+${L.length-3}</em>`:"")};
    let kadroH=`<details class="card kdd kq" id="kadrolar"><summary><span class="kq-h"><span class="kq-i">${dIcon("yelek","pink",22)}</span><span class="kq-t"><i>Kadrolar</i><small>${plOf(m,"A").length} · ${plOf(m,"B").length} oyuncu</small></span><span class="kq-p"><span class="c">Dizilişi gör</span><span class="o">Kapat</span>${CHVD}</span></span><span class="kq-2">${["A","B"].map(k=>`<span class="kq-tm">${crest(nmOf(m,k),k,22)}<span class="kq-av">${av(k)}</span></span>`).join("")}</span></summary>${teamsView(m,true)}${ended?"":`<div class="kq-pv">${preview(m)}</div>`}</details>`;
    {const mp=myPid();if(mp&&!S.fol&&!ended&&P(mp)&&!plAll(m).includes(mp))kadroH+=`<p class="mzhint kdyok">Bu hafta kadroda değilsin · maçı buradan izleyebilirsin</p>`}
    if(mg)h+=kadroH;
    h+=odaCard(m);if(vOpen(m)){const v=voteCard(m);if(BH)BH.top=(BH.top||"")+v;else h+=v}else if(ended&&vPend(m)&&!S.admin)h+=`<section class="nxs"><span class="nxs-x"><small>Oylama</small><b>Skor bekleniyor</b><span>Yönetici maç skorunu girince oylama açılır</span></span></section>`;else if(!vPend(m)&&trkWait(m)&&!S.admin)h+=`<section class="nxs"><span class="nxs-x"><small>Maç notları</small><b>Saha verisi bekleniyor</b><span>Akıllı Saha verileri girilince notlar ve kartlar açıklanır</span></span></section>`;
    h+=bh("oyun",tahminKart(m));h+=bh("oyun",duelCard(m));
    if(!mg)h+=kadroH;
  }
  return h;
}
/* Kadro: yönetici işaretler, oyuncular sadece görür */
function kadroCard(m,full){const rs=m.rsvp||{};const ps=S.players.filter(p=>!p.guest);const ok=p=>!UNAVAIL.includes(stOf(p));
  const gel=ps.filter(p=>rs[p.id]==="g"&&ok(p));const n=gel.length;const pct=Math.min(100,Math.round(n/CAP*100));const need=CAP-n;
  const head=`<div class="kdh"><b class="kdn num">${n}</b><div class="kdi"><span class="muted small">${need>0?`${CAP} kişilik maç için ${need} kişi daha`:need<0?`${Math.ceil(n/2)}'e ${Math.floor(n/2)} · herkes oynar`:"Kadro tamam"}</span><span class="kdb"><i style="width:${pct}%"></i></span></div></div>`;
  if(!S.admin||!full){const me=S.me&&rs[S.me]==="g";
    return `<section class="card kad" id="kadrolar"><div class="ch"><h2>Kadro kuruluyor</h2></div>${head}
      ${n?`<div class="kdf">${gel.slice(0,12).map(p=>avatar(p)).join("")}${n>12?`<span class="av more">+${n-12}</span>`:""}</div>`:""}
      ${S.me?`<div class="kdme${me?" on":""}">${me?"✓ Kadrodasın":"Henüz kadroda değilsin"}</div>`:""}</section>`}
  const order=[...ps].sort((a,b)=>(ok(b)-ok(a))||((rs[b.id]==="g")-(rs[a.id]==="g"))||a.name.localeCompare(b.name,"tr"));
  const M=esc(m.id);const prev=lastFinM();
  const quick=`<div class="kdq">${prev?`<button class="btn sm" data-act="rosterSet" data-id="${M}" data-v="prev">Geçen maçtakiler</button>`:""}<button class="btn sm" data-act="rosterSet" data-id="${M}" data-v="ready">Hazır olanlar</button>${n?`<button class="btn sm ghost" data-act="rosterSet" data-id="${M}" data-v="none">Temizle</button>`:""}<button class="btn sm ghost" data-act="copyTxt" data-id="${M}" data-v="rsvp">${n?"Listeyi kopyala":"Kopyala"}</button></div>`;
  return `<section class="card kad" id="kadrolar"><div class="ch"><div><div class="eyebrow">Yönetici</div><h2>Kadro</h2></div></div>${head}${quick}
    <div class="kdl">${order.map(p=>{const on=rs[p.id]==="g";const av=ok(p);const st=STATUS[stOf(p)];
      return `<button class="kdr${on?" on":""}${av?"":" out"}" data-act="kTog" data-m="${esc(m.id)}" data-p="${esc(p.id)}" aria-pressed="${on}" ${av?"":"disabled"}>${avatar(p)}<span class="kdnm"><b>${esc(p.name)}</b><small>${esc(posOf(p))} · ${ovrOf(p.id)}${p.yedek?" · yedek kadro":""}</small></span>${av?"<span></span>":`<span class="chip bad">${esc(st?st.label:"")}</span>`}<i class="kdc">${on?"✓":""}</i></button>`}).join("")}</div></section>`}
// Kopyalanabilir kadro metni
function teamsText(m){const s=S.settings;const L=k=>(k==="A"?m.team_a:m.team_b)||[];
  return `⚽ ${s.group_name} · ${fmtDate(m.date)} ${String(m.time||"").slice(0,5)}${s.field_name?"\n📍 "+s.field_name:""}\n\n`+["A","B"].map(k=>`${nmOf(m,k)}${(k==="A"?m.form_a:m.form_b)?" ("+(k==="A"?m.form_a:m.form_b)+")":""}\n${L(k).map((id,i)=>`${i+1}. ${nameOf(id)}${(k==="A"?m.cap_a:m.cap_b)===id?" (K)":""}`).join("\n")}`).join("\n\n")+`\n\nKartlar ve kadro: ${location.origin+location.pathname}`}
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
function balanceIds(ids){
  const n=ids.length,half=Math.floor(n/2);if(half<1)return{A:ids,B:[]};
  const ov=Object.fromEntries(ids.map(id=>[id,ovrOf(id)]));const kl=ids.filter(id=>posOf(P(id))==="KL");const res=[];const first=ids[0],rest=ids.slice(1);
  const cnt=(T,r)=>T.filter(x=>cardGrp(P(x))===r).length;
  const rec=(start,pick)=>{
    if(pick.length===half-1){const Ta=[first,...pick];const Tb=ids.filter(x=>!Ta.includes(x));
      const sa=Ta.reduce((s,x)=>s+ov[x],0)/Ta.length,sb=Tb.reduce((s,x)=>s+ov[x],0)/Tb.length;let sc=Math.abs(sa-sb);
      if(kl.length>=2&&(kl.every(k=>Ta.includes(k))||kl.every(k=>Tb.includes(k))))sc+=50;
      for(const r of["DF","OS","FV"])sc+=Math.max(0,Math.abs(cnt(Ta,r)-cnt(Tb,r))-1)*.6;res.push([sc,Ta,Tb]);return}
    for(let i=start;i<rest.length;i++){pick.push(rest[i]);rec(i+1,pick);pick.pop();if(res.length>60000)return}};
  rec(0,[]);res.sort((a,b)=>a[0]-b[0]);const best=res[0][0];const near=res.filter(r=>r[0]<=best+.4).slice(0,40);const pk=near[Math.floor(Math.random()*near.length)];
  return Math.random()<.5?{A:pk[1],B:pk[2]}:{A:pk[2],B:pk[1]};
}
function autoLineup(ids,fk){
  const slots=FORMS[fk].slots;const out=new Array(slots.length).fill(null);let pool=[...ids];
  const gk=pickGk(pool);if(gk){out[0]=gk;pool=pool.filter(x=>x!==gk)}
  const byO=arr=>arr.sort((a,b)=>genOf(b)-genOf(a));
  const sg=i=>YP_GRP[slotPos(slots[i][0],slots[i][1],slots[i][2])]||slots[i][2];// yerin grubu (ör. sol kanat → Hücum)
  for(let i=1;i<slots.length;i++){const c=byO(pool.filter(id=>cardGrp(P(id))===sg(i)))[0];if(c){out[i]=c;pool=pool.filter(x=>x!==c)}}
  const near={DF:["OS","FV","KL"],OS:["DF","FV","KL"],FV:["OS","DF","KL"]};
  for(let i=1;i<slots.length;i++){if(out[i])continue;let c=null;for(const r of near[sg(i)]){c=byO(pool.filter(id=>cardGrp(P(id))===r))[0];if(c)break}
    if(!c)c=byO(pool)[0];if(c){out[i]=c;pool=pool.filter(x=>x!==c)}}
  return out;
}
const genOf=id=>S.stats[id]?.genX??ovrOf(id);const sumAvg=ids=>ids.length?flo(ids.reduce((s,x)=>s+genOf(x),0)/ids.length):0;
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
function pos2(k,x,y){return k==="A"?{l:x,t:96-y*.44}:{l:100-x,t:4+y*.44}}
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
  return `<button class="tcard ptk ${mode==="both"?"sm":"lg"} ${kc}${xc}" style="${st}" ${act} ${lab}><span class="ptk-c"><span class="ptk-p" style="background:${zAvRenk(p)[0]}!important;color:${zAvRenk(p)[1]}!important">${ph?`<img src="${esc(ph)}" alt="">`:SILH}</span>${cap?'<i class="ptk-cap" aria-label="Kaptan">C</i>':""}<b class="ptk-o num">${ov}</b>${nt}</span><span class="ptk-n">${esc(shortName(nameOf(id)))}</span><span class="ptk-m"><i>${T.ep}</i>${kd2}</span></button>`}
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
// dizilişin adı: kayıtlı yerler bir dizilişin bölgeleriyle aynıysa o dizilişin adı (eski kayıtlar da tanınır)
const zKey=ps=>ps.slice(1).map(p=>slotPos(p[0],p[1],p[2])).sort().join(",");
const formFind=(fk,ps)=>{if(!ps||samePos(ps,fk))return fk;const z=zKey(ps);return FORMS[fk]&&zKey(FORMS[fk].slots)===z?fk:Object.keys(FORMS).find(f=>zKey(FORMS[f].slots)===z)||null};
const formLabel=(fk,ps)=>formFind(fk,ps)||"Özel";
const formText=(fk,ps)=>formFind(fk,ps)||"Özel diziliş";
const dot=k=>k==="A"?'<span class="bibdot"></span>':'<span class="nobib"></span>';
function viewSeg(mode,act,both){
  const opts=both?[["both","İkisi"],["A",TEAM.A],["B",TEAM.B]]:[["A",TEAM.A],["B",TEAM.B]];
  return `<div class="seg3${both?"":" two"}" role="tablist" aria-label="Görünüm">${opts.map(([v,l])=>`<button data-act="${act}" data-v="${v}" class="${mode===v?"on":""} t${v.toLowerCase()}" role="tab" aria-selected="${mode===v}">${v==="both"?"":dot(v)}${esc(l)}</button>`).join("")}</div>`;
}
function roleGroups(L,PS){const g={ATT:[],MID:[],DEF:[]};L.forEach((id,i)=>{if(!id)return;const r=i===0?"KL":(PS[i]?.[2]||"OS");(r==="KL"||r==="DF"?g.DEF:r==="OS"?g.MID:g.ATT).push(id)});return g}
function strengthHtml(A,B,la,pa,lb,pb){
  const a=roleGroups(la,pa),b=roleGroups(lb,pb);
  const row=(l,x,y)=>{const w=v=>v?Math.max(6,(v-40)/59*100):0;return `<div class="sr"><b class="num${x>y?" hi":""}">${x||"–"}</b><span class="bar l"><i style="width:${w(x)}%"></i></span><span class="lbl">${l}</span><span class="bar r"><i style="width:${w(y)}%"></i></span><b class="num${y>x?" hi":""}">${y||"–"}</b></div>`};
  return `<div class="str"><div class="eyebrow">Güç karşılaştırması</div>${row("Genel",sumAvg(A),sumAvg(B))}${row("Hücum",sumAvg(a.ATT),sumAvg(b.ATT))}${row("Oyun kurucu",sumAvg(a.MID),sumAvg(b.MID))}${row("Savunma",sumAvg(a.DEF),sumAvg(b.DEF))}</div>`;
}
function legendHtml(k,fk,ps,ids,L,cap){const bench=ids.filter(x=>!L.includes(x));
  return `<div class="lg"><div class="lgh">${dot(k)}<b>${TEAM[k]}</b><span class="chip muted">${esc(formLabel(fk,ps))}</span><span class="avg num">${sumAvg(ids)}</span></div>${cap&&ids.includes(cap)?`<p class="small"><span class="capi">C</span> Kaptan: <b>${esc(nameOf(cap))}</b></p>`:""}${bench.length?`<p class="small">Yedek: ${bench.map(x=>esc(nameOf(x))).join(", ")}</p>`:""}</div>`}
function teamsView(m,noShare){
  const fa=formOf(m,"A"),fb=formOf(m,"B");const A=m.team_a||[],B=m.team_b||[];const pa=posArr(m,"A"),pb=posArr(m,"B");
  const la=pad7(lineupOf(m,"A"),A),lb=pad7(lineupOf(m,"B"),B);const mode=S.fv||"both";const NI=mDone(m)&&!isExt(m)?S.mInfo?.[m.id]:null;
  return `${viewSeg(mode,"fv",true)}${fieldHtml(mode,pa,pb,la,lb,false,null,{A:m.cap_a,B:m.cap_b},NI)}
    `;
}
function subPanel(t,selName,selHasPlayer){
  const s=t.sel,k=s.team,o=k==="A"?"B":"A",lk=k.toLowerCase(),L=t["l"+lk];const cur=s.kind==="slot"?L[s.idx]:s.pid;
  const btn=(id,extra)=>`<button class="tp" data-act="subWith" data-id="${esc(id)}"><span class="o num">${ovrOf(id)}</span><span class="n">${esc(shortName(nameOf(id)))}</span><span class="small muted">${extra||eposOf(P(id))}</span></button>`;
  const PSk=t["p"+lk];const slotEp=i=>i===0?"KL":slotPos(PSk[i][0],PSk[i][1],PSk[i][2]);
  const mates=L.map((id,i)=>[id,i]).filter(([id,i])=>id&&id!==cur).sort((x,y)=>(POS_ORDER[slotEp(x[1])]??99)-(POS_ORDER[slotEp(y[1])]??99));
  const bench=t[k].filter(id=>!L.includes(id)&&id!==cur).sort(byPos);
  const other=cupKilit(t,cur)?[]:[...t[o]].filter(id=>!cupKilit(t,id)).sort(byPos);
  const inT=id=>t.A.includes(id)||t.B.includes(id);
  const pool=S.players.filter(p=>!inT(p.id)&&!UNAVAIL.includes(stOf(p))).map(p=>p.id).sort(byPos);
  const grpH=(title,html)=>html?`<div class="subg"><span class="eyebrow">${title}</span><div class="bench">${html}</div></div>`:"";
  const ck=cupKap(t.mid),kl=cupKilit(t,cur);
  const isCap=cur&&t["c"+lk]===cur;const capBtn=ck?(kl?`<span class="xchip kk-c"><span class="capi">C</span>Kupa kaptanı</span>`:""):cur?`<button class="btn sm${isCap?"":" primary"}" data-act="setCap"><span class="capi">C</span>${isCap?"Kaptanlığı kaldır":"Kaptan yap"}</button>`:"";
  if(s.kind!=="slot")return `<div class="note"><b>${esc(selName)}</b> seçili. Sahada bir yere dokun, oraya girsin.<div class="row" style="margin-top:8px">${capBtn}${kl?"":`<button class="btn sm" data-act="moveTeam">Diğer takıma gönder</button><button class="btn sm danger" data-act="toPool">Takımdan çıkar</button>`}<button class="btn ghost sm" data-act="unsel">Bırak</button></div></div>`;
  return `<div class="note subp"><div><b>${esc(selName||"Boş yer")}</b>${cur?" ile kimi değiştirmek istiyorsun?":" yerine kimi koyalım?"}</div>
    ${grpH("Takım arkadaşıyla yer değiştir",mates.map(([id,i])=>btn(id,slotEp(i))).join(""))}
    ${grpH("Yedekten al",bench.map(id=>btn(id)).join(""))}
    ${grpH(`${TEAM[o]} ile takas`,other.map(id=>btn(id)).join(""))}
    ${pool.length?`<details class="subg"><summary class="small">Takımı olmayan oyuncular (${pool.length})</summary><div class="bench">${pool.map(id=>btn(id)).join("")}</div></details>`:""}
    <div class="row">${selHasPlayer?`${capBtn}<button class="btn sm" data-act="toBench">Yedeğe al</button>${kl?"":`<button class="btn sm danger" data-act="toPool">Takımdan çıkar</button>`}`:""}<button class="btn ghost sm" data-act="unsel">Vazgeç</button></div></div>`;
}
const KI={auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></svg>',bal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16M5 8h14M5 8l-2 6h4zM19 8l-2 6h4zM8 20h8"/></svg>',swap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>'};
function editorPanel(m){
  const t=S.teams;const k=t.view||"A";const lk=k.toLowerCase();
  const benchIds=t[k].filter(x=>!t["l"+lk].includes(x)).sort(byPos);
  const benchBtns=benchIds.map(id=>{const s=t.sel&&t.sel.kind==="bench"&&t.sel.pid===id;return `<button class="tp${s?" sel":""}" data-act="bench" data-k="${k}" data-id="${esc(id)}"><span class="o num">${ovrOf(id)}</span><span class="n">${esc(nameOf(id))}</span><span class="small muted">${posOf(P(id))}</span></button>`}).join("")||'<span class="muted small">Yedek yok</span>';
  const fp=`<div class="form-pick" role="group" aria-label="${TEAM[k]} dizilişi">${Object.keys(FORMS).map(f=>`<button data-act="form" data-k="${k}" data-f="${f}" class="${t["f"+lk]===f&&samePos(t["p"+lk],f)?"on":""}${FORMS[f].nf?" nf":""}" title="${FORMS[f].d}">${f}</button>`).join("")}</div>`;
  const selName=t.sel?nameOf(t.sel.kind==="slot"?t["l"+t.sel.team.toLowerCase()][t.sel.idx]:t.sel.pid):"";
  const selHasPlayer=t.sel&&(t.sel.kind==="bench"||t["l"+t.sel.team.toLowerCase()][t.sel.idx]);
  const L=rsvpLists(S.matches.find(x=>x.id===t.mid)||{});const inT=id=>t.A.includes(id)||t.B.includes(id);
  const free=S.players.filter(p=>!inT(p.id)).sort((x,y)=>x.name.localeCompare(y.name,"tr"));
  const poolK=free.filter(p=>!UNAVAIL.includes(stOf(p))).map(p=>p.id).sort(byPos),poolO=free.filter(p=>UNAVAIL.includes(stOf(p))).map(p=>p.id).sort(byPos);
  const poolG=S.guests.filter(p=>!inT(p.id)).map(p=>p.id);
  const poolRow=id=>{const p=P(id);return `<div class="pl">${avatarO(p)}<div class="pi"><b>${esc(p.name)}</b><span>${esc(posLabel(p))}${kondChip(p.id)}${stChip(p)}</span></div><span class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm" data-act="poolAdd" data-k="A" data-id="${esc(id)}" aria-label="${esc(p.name)} Yeleklilere">${dot("A")}A</button><button class="btn sm" data-act="poolAdd" data-k="B" data-id="${esc(id)}" aria-label="${esc(p.name)} Yeleksizlere">${dot("B")}B</button></span></div>`};
  const ks=yelekMuaf(m)||[];const kn=ks.filter(id=>P(id)).map(id=>esc(firstName(nameOf(id))));
  const kh=kn.length?`<p class="note kmuaf"><span>${kn.length>1?"Tahmin kralları "+kn.join(" ve ")+"'in takımları":"Tahmin kralı "+kn[0]+"'in takımı"} yelek giymiyor</span></p>`:"";
  return kh+`<details class="pool-box"${t.poolOpen!==false?" open":""} data-act-toggle-team="poolOpen"><summary>Oyuncu seç · ${t.A.length+t.B.length}/${CAP} kişi seçildi</summary><div class="list">
     ${poolK.length?`<div class="grp">Oyuncular</div>${poolK.map(poolRow).join("")}`:""}
     ${poolO.length?`<details><summary class="small">Sakat, hasta ya da izinde (${poolO.length})</summary>${poolO.map(poolRow).join("")}</details>`:""}
     ${poolG.length?`<div class="grp">Önceki misafirler</div>${poolG.map(poolRow).join("")}`:""}
     <div class="grp">Misafir ekle</div>
     <form data-form="addGuest" class="guestf"><input id="guestName" type="text" maxlength="40" placeholder="Misafirin adı" autocomplete="off" data-bind="guestName" value="${esc(S.f.guestName||"")}"><button class="btn sm" type="submit">${dot(k)}${esc(TEAM[k])} · ekle</button></form>
     </div></details>
   <div class="ked-t">${["A","B"].map(x=>{const lx=x.toLowerCase();return `<button data-act="tview" data-v="${x}" class="t${lx}${k===x?" on":""}" aria-pressed="${k===x}"><span class="ked-d"></span><span class="ked-x"><b>${esc(TEAM[x])}</b><small>${t[x].length} kişi · ${esc(formText(t["f"+lx],t["p"+lx]))}</small></span><b class="num">${sumAvg(t[x])||"–"}</b></button>`}).join("")}</div>
   ${fp}
   <div class="lineup">${fieldHtml(k,t.pa,t.pb,t.la,t.lb,true,t.sel,capsOf(t))}
   <div style="display:grid;gap:12px;align-content:start;min-width:0">
     ${t.sel?subPanel(t,selName,selHasPlayer)
       :``}
     <div class="side"><span class="eyebrow">Yedekler</span><div class="bench">${benchBtns}</div></div>
   </div></div>
   ${strengthHtml(t.A,t.B,t.la,t.pa,t.lb,t.pb)}
   <button class="ked-c" data-act="cancelTeams">Vazgeç</button>
   <div class="ked-bar"><button data-act="autoPlace" aria-label="Otomatik yerleştir" title="Otomatik yerleştir">${KI.auto}<span>Yerleştir</span></button><button data-act="balance" data-id="${esc(m.id)}" ${t.A.length+t.B.length<4?"disabled":""} aria-label="Dengeli dağıt" title="Dengeli dağıt">${KI.bal}<span>Dengele</span></button><button data-act="swapBibs" aria-label="Yelekleri değiştir" title="Yelekleri değiştir">${KI.swap}<span>Yelek</span></button><button class="ked-s" data-act="saveTeams" aria-label="Kadroları kaydet">${ICON.check} Kaydet</button></div>`;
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
const MGI={cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"/></svg>',shirt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3c-1 2-2 2.5-4 2.5S9 6 8 4z"/></svg>'};
// yöneticinin o anki tek işi maç başlığının hemen altında: kaydırmadan başlar
function mngHtml(m){const M=esc(m.id);
    return `<section class="card admc ymng"><div class="ch"><div><div class="eyebrow">Yönetici · ${fmtShort(m.date)}</div><h2>${esc(nmOf(m,"A"))} ${m.score_a} – ${m.score_b} ${esc(nmOf(m,"B"))}</h2></div></div>
      ${namesForm(m)}
      <div class="eyebrow mngh">Maç işlemleri</div><div class="shl">
      <button class="shi" data-act="evalOpen" data-id="${M}"><span class="shic">★</span><span class="sht"><b>Değerlendirmeyi düzenle</b><small>Çok iyi / iyi / orta / kötü, penaltı, çizgi</small></span><span class="shx">›</span></button>
      <button class="shi" data-act="elOpen" data-id="${M}"><span class="shic">✎</span><span class="sht"><b>Maç notunu elle değiştir</b><small>Boş bırakılan not otomatik hesaplanır</small></span><span class="shx">›</span></button>
      <button class="shi" data-act="trkOpen" data-id="${M}"><span class="shic">↗</span><span class="sht"><b>${trkHas(m)?"Saha verisini düzenle":"Saha verisini gir"}</b><small>Akıllı Saha: koşu, pas, hız, top kapma</small></span><span class="shx">›</span></button>
      <button class="shi" data-act="reopen" data-id="${M}"><span class="shic">⚽</span><span class="sht"><b>Skoru, golleri ve ödülleri düzelt</b><small>Kaydedince kartlar yeniden hesaplanır</small></span><span class="shx">›</span></button>
      <button class="shi dng" data-act="delMatch" data-id="${M}"><span class="shic">${ICON.x}</span><span class="sht"><b>${S.f.delMatch===m.id?"Silmek için tekrar bas":"Maçı sil"}</b><small>Geri alınamaz</small></span></button></div></section>`}
// Ö4 (15 Aralık): yöneticinin işleri tek sekmede. Bu hafta'da yöneticiye ek kart yok, en çok tek satır uyarı.
function yStep(){if(!S.admin||S.fol)return"";const om=openMatch();
  if(om){if(om.state==="kayit"){const rs=om.rsvp||{};const n=S.players.filter(p=>!p.guest&&rs[p.id]==="g"&&!UNAVAIL.includes(stOf(p))).length;return n<4?"Oynayacakları işaretle":"Takımları kur"}
    if(vOpen(om))return"Oylamayı kapat";if(!vPend(om)&&trkWait(om))return"Saha verisini gir";if(om.state!=="bitti"&&mEnded(om))return"Skoru gir";return""}
  return"Sıradaki maçı aç"}// saha verisi beklenen maç açık maç sayılır (trkWait), yukarıda; biten maç için istenmez (1. Sezon dondurulmuş, "veri yok" denmiş olabilir)
function yHint(){const t=yStep();return t?`<button class="ymf yhint" data-act="tab" data-tab="yonet"><span><small>Yönetici · sıradaki iş</small><b>${t}</b></span><i>Yönet ›</i></button>`:""}
/* ===================== 3B · Maç haftası ve Yönet (PRT 2) =====================
   Yönet kökü: haftanın işi sıralı adım listesi + Oyuncular, Kupa, Sezon. Alt ekranlar S.f.ysub ile (başlıkta geri düğmesi).
   Yalnız görünüm ve gezinme: bütün işlemler eski eylemleri (data-act) kullanır. */
const yAlt=ic=>zAlt(ic)+`<div class="yza" aria-hidden="true"></div>`;
const YSUB_T={ac:"Maçı aç",kadro:"Kim oynuyor?",mng:"Maçı yönet",duz:"Son maçı düzelt",oy:"Oylama",oyuncu:"Oyuncular ve durumları",kura:"Kupa kurası",takim:"Takım"};
const yKupaAd=m=>{const c=m&&cupOfM(m);return c?"Kupa "+CUP_RN[c.n.r]:finalMi&&m&&finalMi(m)?"Final":""};
const yGunAd=m=>{const d=parseYmd(m.date);return GUNLER[d.getDay()].slice(0,3)+" "+d.getDate()+" "+AYLAR[d.getMonth()]};
const yIsaretli=m=>{const rs=m.rsvp||{};return S.players.filter(p=>!p.guest&&rs[p.id]==="g"&&!UNAVAIL.includes(stOf(p))).length};
const yRehberAcik=()=>S.admin&&!fin().length&&!extFin().length&&!LS.get("y_gd_"+TID);
function yBaslik(){if(S.tab!=="yonet")return null;const tn=(S.settings&&S.settings.group_name)||"Yelek";
  if(S.teams){const m=S.matches.find(x=>x.id===S.teams.mid);return{t:"Kadroyu kur",alt:["Yönetici",m?yKupaAd(m):""].filter(Boolean).join(" · "),geri:1}}
  const sub=S.f.ysub||"";
  if(!sub){if(yRehberAcik())return{ust:tn+" · kurulum",t:"Hoş geldin"};const om=openMatch();return{ust:om?[yGunAd(om),yKupaAd(om)].filter(Boolean).join(" · "):tn,t:"Yönet"}}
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
  if(S.f.htw===m.id)return{t:"Haftanın takımı",alt:[kup,d.getDate()+" "+AYLAR[d.getMonth()]].filter(Boolean).join(" · "),geri:1};
  const t=[kup,d.getDate()+" "+AYLAR[d.getMonth()]].filter(Boolean).join(" · ");
  if(isExt(m))return{t,alt:esc(S.settings.group_name||"")+" "+(+m.score_a||0)+"–"+(+m.score_b||0)+" "+(m.opp||m.name_b||""),geri:1};
  const bit=m.state==="bitti"&&m.score_a!=null;
  return{t,alt:bit?nmOf(m,"A")+" "+(+m.score_a||0)+"–"+(+m.score_b||0)+" "+nmOf(m,"B"):[GUNLER[d.getDay()].slice(0,3)+" "+String(m.time||"").slice(0,5),S.settings.field_name||""].filter(Boolean).join(" · "),geri:1}}
function mdKadro(m){const me=myPid();const bit=m.state==="bitti"&&m.score_a!=null;
  const kol=k=>`<div class="zkol zkol-${k}"><b>${esc(nmOf(m,k))}</b>${zKadroSirali(m,k).map(x=>`<span class="${x.id===me?"ben":""}"><i>${esc(shortName(nameOf(x.id)))}${x.k?" (K)":""}</i><em>${esc(x.e)}</em></span>`).join("")}</div>`;
  const inf=S.mInfo[m.id];const gA=inf&&inf.str?inf.str.A:sumAvg(plOf(m,"A")),gB=inf&&inf.str?inf.str.B:sumAvg(plOf(m,"B"));const t=(+gA||0)+(+gB||0)||1;
  let h=`<section class="zkols">${kol("A")}${kol("B")}</section>`;
  if(gA||gB)h+=zKart(`<span class="zk-b">Güç karşılaştırması</span><div class="mdg"><b class="num">${fN(gA)}</b><span class="mdg-b"><i style="width:${(+gA||0)/t*100}%"></i></span><b class="num">${fN(gB)}</b></div>`);
  {const c=cupSonuc(m),cx=cupOfM(m);if(c||cx)h+=zSatir({ic:`<span class="zs-ic zs-ic-sari">${zIc("kupa",20)}</span>`,t:"Kupa "+(c?c.rn:CUP_RN[cx.n.r]),alt:c&&c.t?esc(c.t):"",act:"tab",at:' data-tab="kupa"',cls:"zs-k mdkup"})}
  h+=`<details class="zk mdx"><summary>Diziliş</summary>${teamsView(m,true)}</details>`;
  if(!bit&&!mEnded(m)&&!S.fol)h+=`<div class="mdk">${tahminYok()?"":zDug("Tahmin yap","thkGo",' data-v="oyna"',"mavi")}${zDug("Düello","zDuello","","gri")}</div>`;
  return h}
function htwView(m){const inf=S.mInfo[m.id]||{pts:{}};const T=inf.totw||[];if(!T.length)return zBos(zIc("yildiz",26),"Haftanın takımı yok");const sl=T.slot||{};
  const rows={KL:[],DF:[],OS:[],FV:[]};T.forEach(id=>{const r=sl[id]||inf.pts[id]?.role||"OS";(rows[r]||rows.OS).push(id)});const Y={FV:3,OS:27,DF:51,KL:75};
  let h="";for(const r of["FV","OS","DF","KL"])rows[r].forEach((id,i,L)=>{const x=(i+1)/(L.length+1)*100;const v=inf.pts[id]?.pts;
    h+=`<button class="htw-k" style="left:${x}%;top:${Y[r]}%" data-act="open" data-id="${esc(id)}">${fcKartP(id,"o")}${v!=null?`<em class="num${inf.motm===id?" mo":""}">${inf.motm===id?"★ ":""}${fN(v)}</em>`:""}</button>`});
  return `<section class="htw" aria-label="Haftanın takımı${T.form?" · "+esc(T.form):""}"><span class="htw-c" aria-hidden="true"></span><span class="htw-o" aria-hidden="true"></span>${h}</section>`}
function mGeri(){if(S.f.htw)S.f.htw=0;else S.view=null}
function yGeri(){if(S.teams)S.teams=null;else if((S.f.ysub||"").startsWith("set:"))S.f.ysub="takim";else{S.f.ysub="";S.f.ymid=""}}
const yDuzM=()=>{const id=S.f.ymid;const m=id&&S.matches.find(x=>x.id===id&&!x.archived);if(m)return m;const om=openMatch();if(om&&om.state==="bitti")return om;const lm=lastFinM();return lm&&!lm.archived?lm:null};
// adım satırı: dur ok (tikli) · sira (sarı, Yap) · acik (beyaz, dokunulur) · bek (soluk)
function yAdim(i,a){const at=a.act?` data-act="${a.act}"${a.at||""}`:"";const tag=a.act?"button":"div";
  const ic=a.dur==="ok"?`<span class="yad-n yad-ok">${zIc("tik",20)}</span>`:`<span class="yad-n num">${i+1}</span>`;
  return `<${tag} class="yad yad-${a.dur}"${at}>${ic}<span class="yad-t"><b>${a.t}</b>${a.alt?`<small>${a.alt}</small>`:""}</span>${a.dur==="sira"?`<span class="yad-y">Yap</span>`:a.act&&a.dur!=="bek"?`<i class="zs-o">${ZOK}</i>`:""}</${tag}>`}
function yAdimlar(){const om=openMatch();const cur=yStep();const L=[];const M=om?` data-id="${esc(om.id)}"`:"";const saat=String((om&&om.time)||S.settings.time||"21:00").slice(0,5);const saha=S.settings.field_name||"";
  // 1 · maçı aç
  if(!om)L.push({t:"Maçı aç",alt:[GUNLER[+S.settings.day]||"",saat,saha].filter(Boolean).join(" · "),dur:"sira",act:"ySub",at:' data-v="ac"'});
  else L.push({t:"Maçı aç",alt:[saat,saha].filter(Boolean).join(" · "),dur:"ok",act:om.state!=="bitti"?"ySub":"",at:' data-v="mng"'});
  // 2 · kadro
  if(!om)L.push({t:"Kadroyu kur",dur:"bek"});
  else if(om.state==="kayit")L.push({t:"Kadroyu kur",alt:yIsaretli(om)+" oyuncu işaretli",dur:"sira",act:"ySub",at:' data-v="kadro"'});
  else L.push({t:"Kadroyu kur",alt:plOf(om,"A").length+" – "+plOf(om,"B").length,dur:"ok",act:om.state==="takim"?"editTeams":"",at:M});
  // 3 · skor
  if(!om||om.state==="kayit")L.push({t:"Skoru gir",dur:"bek"});
  else if(om.state==="bitti")L.push({t:"Skoru gir",alt:(+om.score_a||0)+" – "+(+om.score_b||0),dur:"ok",act:"mngOpen",at:M});
  else{const dr=hasDraft(om)&&sdOf(om);L.push({t:"Skoru gir",alt:dr?"Taslak "+dr.a+" – "+dr.b:mEnded(om)?"":hkWhen(om),dur:cur==="Skoru gir"?"sira":mEnded(om)?"acik":"bek",act:mEnded(om)||dr?"statSheet":"",at:M})}
  // 4 · saha verisi
  if(!om||om.state!=="bitti")L.push({t:"Saha verisini gir",dur:"bek"});
  else{const has=trkHas(om),yok=trkYok(om);L.push({t:"Saha verisini gir",alt:has?"Girildi":yok?"Veri yok":"",dur:has||yok||!trkWait(om)?"ok":cur==="Saha verisini gir"?"sira":"acik",act:"trkOpen",at:M})}
  // 5 · oylama
  if(!om||om.state!=="bitti"||!vOn(om))L.push({t:"Oylamayı kapat",alt:om&&!vOn(om)&&om.state==="bitti"?"Oylama yok":"",dur:om&&om.state==="bitti"?"ok":"bek"});
  else if(vOpen(om)){const vs=S.vst[om.id];vsLoad(om.id);const n=vs&&vs.n||0;const pl=plAll(om).filter(id=>P(id)&&!P(id).guest).length;L.push({t:"Oylamayı kapat",alt:n+" / "+pl+" oy",dur:cur==="Oylamayı kapat"?"sira":"acik",act:"ySub",at:' data-v="oy"'})}
  else L.push({t:"Oylamayı kapat",alt:"Kapandı",dur:"ok"});
  return L}
function yRehber(){const np=S.players.filter(p=>!p.guest).length,sh=!!LS.get("y_shr_"+TID);
  const L=[{t:"Yeni takım kuruldu",alt:"Tamam",dur:"ok"},
    {t:"Oyuncuları davet et",alt:"Davet bağlantısını paylaş",dur:sh?"ok":"sira",act:"gdLink",at:' data-v="davet"'},
    {t:"Kartları oluştur",alt:np+" oyuncu"+(np<8?" · en az 8":""),dur:np>=8?"ok":sh?"sira":"acik",act:"tab",at:' data-tab="kartlar"'},
    {t:"İlk maçı aç",alt:"",dur:sh&&np>=8?"sira":"acik",act:"ySub",at:' data-v="ac"'}];
  return `<section class="yadl gd">${L.map((a,i)=>yAdim(i,a)).join("")}</section><p class="ynot">18 yaşından küçük oyuncu eklersen kart, fotoğraf ve yaş için velisinin onayını al.</p><button class="zlnk" data-act="gdHide">Rehberi gizle</button>`}
function viewYonet(){if(!S.admin){S.tab="mac";return viewMac()}
  if(S.teams){const m=S.matches.find(x=>x.id===S.teams.mid);if(m)return inM(m,()=>`<section class="yed">${editorPanel(m)}</section>`);S.teams=null}
  if(S.f.ymid&&S.f.ysub!=="duz")S.f.ysub="duz";
  const sub=S.f.ysub||"";if(sub){const h=ySub(sub);if(h!=null)return h;S.f.ysub="";S.f.ymid=""}
  let h=cupPenKart(CUP());
  if(yRehberAcik())h+=yRehber();
  else h+=`<section class="yadl">${yAdimlar().map((a,i)=>yAdim(i,a)).join("")}</section>`;
  const om=openMatch(),lm=lastFinM();const R=[];
  if(om&&om.state!=="bitti")R.push(zSatir({t:"Maçı yönet",alt:esc(yGunAd(om)+" · "+String(om.time||"").slice(0,5)),act:"ySub",at:' data-v="mng"'}));
  if(om&&om.state==="bitti")R.push(zSatir({t:"Maçı düzelt",alt:esc(fmtShort(om.date)+" · "+(+om.score_a||0)+"–"+(+om.score_b||0)),act:"mngOpen",at:` data-id="${esc(om.id)}"`}));
  if(lm&&!lm.archived&&!(om&&om.state==="bitti"))R.push(zSatir({t:"Son maçı düzelt",alt:esc([finalMi(lm)?"Final":"",fmtShort(lm.date),(+lm.score_a||0)+"–"+(+lm.score_b||0)].filter(Boolean).join(" · ")),act:"mngOpen",at:` data-id="${esc(lm.id)}"`}));
  {const k=S.players.filter(p=>!p.guest&&!p.archived&&UNAVAIL.includes(stOf(p))).length;R.push(zSatir({t:"Oyuncular ve durumları",sag:k?k+" oynayamaz":"",act:"ySub",at:' data-v="oyuncu"'}))}
  if(CUP()||curYr()>=2)R.push(zSatir({t:"Kupa ve kura",sag:CUP()?"":"kura bekliyor",act:CUP()?"tab":"ySub",at:CUP()?' data-tab="kupa"':' data-v="kura"'}));
  R.push(zSatir({t:"Sezon ayarları",sag:curYr()+". Sezon",act:"ySub",at:' data-v="takim"'}));
  return h+`<section class="zliste">${R.join("")}</section>`}
function ySub(sub){const om=openMatch();
  if(sub.startsWith("set:"))return setSub(sub.slice(4));
  if(sub==="ac")return om?null:yAc();
  if(sub==="kadro")return om&&om.state==="kayit"?inM(om,()=>yKadro(om)):null;
  if(sub==="mng")return om&&om.state!=="bitti"?inM(om,()=>yMng(om)):null;
  if(sub==="duz"){const m=yDuzM();return m?inM(m,()=>yDuz(m)):null}
  if(sub==="oy"){const m=zOyM();return m&&vOn(m)&&m.state==="bitti"?inM(m,()=>yOy(m)):null}
  if(sub==="oyuncu")return yOyuncu();if(sub==="kura")return yKura();if(sub==="takim")return yTakim();
  return null}
/* Maçı aç */
function yAc(){const d=S.f.newDate||nextDay(+S.settings.day);const tm=S.f.newTime||S.settings.time;const sg=sugg();const c=CUP(),cn=cupNext(c);
  const tur=cn?`Kupa ${CUP_RN[cn.r]} · ${esc(cupTakim(cupSide(c,cn,"a")))} – ${esc(cupTakim(cupSide(c,cn,"b")))}`:"Lig maçı";
  return `<section class="zk yform">
    <label class="yf" for="nmDate"><small>Tarih</small><input type="date" id="nmDate" data-bind="newDate" value="${esc(d)}"></label>
    <label class="yf" for="nmTime"><small>Saat</small>${timeSel("nmTime","newTime",tm)}</label>
    ${S.settings.field_name?`<div class="yf"><small>Saha</small><b>${esc(S.settings.field_name)}</b></div>`:""}
    <div class="yf"><small>Maç türü</small><b>${tur}</b></div>
    ${cn?"":`<label class="yf" for="nmA"><small>1. takımın adı</small><input type="text" id="nmA" maxlength="20" data-bind="newNameA" value="${esc(S.f.newNameA||"")}" placeholder="${esc(sg[0])}"></label>
    <label class="yf" for="nmB"><small>2. takımın adı</small><input type="text" id="nmB" maxlength="20" data-bind="newNameB" value="${esc(S.f.newNameB||"")}" placeholder="${esc(sg[1])}"></label>
    <button class="zlnk" data-act="suggNew">Başka isim öner</button>`}</section>`+yAlt(zDug("Maçı aç","createMatch","","koyu"))}
/* Kadro seçimi */
function yKadro(m){const rs=m.rsvp||{};const ok=p=>!UNAVAIL.includes(stOf(p));const M=esc(m.id);const f=S.f.kdF||"hazir";
  const ps=S.players.filter(p=>!p.guest&&(f==="hepsi"||ok(p)||rs[p.id]==="g"));const n=yIsaretli(m);
  const order=[...ps].sort((a,b)=>(ok(b)-ok(a))||((rs[b.id]==="g")-(rs[a.id]==="g"))||(!!a.yedek-!!b.yedek)||a.name.localeCompare(b.name,"tr"));const prev=lastFinM();
  let h=cupKadroUyari(m);
  if((m.team_a||[]).length&&(m.team_b||[]).length)h+=zSatir({t:"Vazgeç, kadrolar aynı kalsın",act:"fwdTakim",at:` data-id="${M}"`,cls:"zs-k"});
  h+=zHap([["hazir","Hazır olanlar"],["hepsi","Hepsi"]],f,"kdF");
  h+=`<div class="ykq">${prev?`<button class="ze ze-gri" data-act="rosterSet" data-id="${M}" data-v="prev">Geçen maçtakiler</button>`:""}<button class="ze ze-gri" data-act="rosterSet" data-id="${M}" data-v="ready">Hepsini seç</button>${n?`<button class="ze ze-gri" data-act="rosterSet" data-id="${M}" data-v="none">Temizle</button>`:""}<button class="ze ze-gri" data-act="copyTxt" data-id="${M}" data-v="rsvp">Listeyi kopyala</button></div>`;
  h+=`<section class="zliste ykl">${order.map(p=>{const on=rs[p.id]==="g";const av=ok(p);const st=STATUS[stOf(p)];
    return `<button class="ykr${on?" on":""}" data-act="kTog" data-m="${M}" data-p="${esc(p.id)}" aria-pressed="${on}" ${av?"":"disabled"}>${zAv(p,36)}<span class="ykr-t"><b>${esc(shortName(p.name))}</b><small>${esc(posOf(p))} · ${ovrOf(p.id)}${p.yedek?" · yedek":""}</small></span>${av?`<i class="ykc">${on?zIc("tik",18):""}</i>`:zEtiket(esc(st?st.label:""),"turuncu")}</button>`}).join("")}</section>`;
  return h+yAlt(zDug("Dengeli kur","autoKadro",` data-id="${M}"`,"acik")+zDug("Elle kur","manual",` data-id="${M}"`,"koyu"))}
/* Maçı yönet: tarih, adlar, kadrolar, ertele, iptal, sil */
function yMng(m){const M=esc(m.id);const kw="mw_"+m.id,kn="mn_"+m.id;const w=S.f["when_"+m.id]||{};const wch=(w.d&&w.d!==m.date)||(w.t&&w.t!==m.time);const kay=m.state==="kayit";
  const row=(k,l,v)=>`<button class="yrow" data-act="tog" data-k="${k}" aria-expanded="${!!S.f[k]}"><small>${l}</small><b>${v}</b></button>`;
  let h=`<section class="zk yrows">${row(kw,"Tarih ve saat",esc(GUNLER[parseYmd(m.date).getDay()]+" "+fmtShort(m.date)+" · "+String(m.time||"").slice(0,5)))}${S.f[kw]||wch?`<div class="yfx">${whenForm(m)}</div>`:""}
    ${row(kn,"Takım adları",esc(nmOf(m,"A"))+" · "+esc(nmOf(m,"B")))}${S.f[kn]?`<div class="yfx">${namesForm(m)}</div>`:""}
    ${kay?`<button class="yrow" data-act="ySub" data-v="kadro"><small>Kadrolar</small><b>Kuruluyor · ${yIsaretli(m)} işaretli</b></button>`:`<button class="yrow" data-act="editTeams" data-id="${M}"><small>Kadrolar</small><b>Açıklandı · değiştir</b></button>`}</section>`;
  if(!kay)h+=S.f.rsvpAsk===m.id?`<div class="mg-ask"><b>Kadro aşamasına dönülsün mü?</b><p>Kadrolar oyunculardan gizlenir; soyunma odası kadroyu yeniden açıklayana kadar bekler. Bu maça yapılmış tahminler iade edilir. Takımlar ve mesajlar silinmez.</p><div class="grid2"><button class="btn" data-act="rsvpNo">Vazgeç</button><button class="btn primary" data-act="backRsvp" data-id="${M}">Evet, dön</button></div></div>`:zSatir({t:"Kadro aşamasına dön",act:"backRsvp",at:` data-id="${M}"`,cls:"zs-k"});
  h+=`<div class="ydz">${S.f[kw]||wch?"":zDug("Ertele","tog",` data-k="${kw}"`,"gri")}${S.f.iptal===m.id?iptalBox(m):zDug("İptal et · tahminler iade edilir","iptalAsk",` data-id="${M}"`,"turuncu")}
    ${hasDraft(m)?zDug(S.f.delDraft===m.id?"Taslağı silmek için tekrar bas":"Taslağı sil","draftDel",` data-id="${M}"`,"sil"):""}${zDug(S.f.delMatch===m.id?"Silmek için tekrar bas":"Maçı sil","delMatch",` data-id="${M}"`,"sil")}</div>`;
  return `<div class="ymng">${h}</div>`}
/* Son maçı düzelt */
function yDuz(m){const M=esc(m.id);const kn="mn_"+m.id;const vk=vOn(m)&&m.vote_closed_at&&!vOpen(m);
  let R=[zSatir({t:"Skoru, golleri ve asistleri düzelt",act:"reopen",at:` data-id="${M}"`}),
    zSatir({t:"Değerlendirme",act:"evalOpen",at:` data-id="${M}"`}),
    zSatir({t:"Maç notunu elle değiştir",act:"elOpen",at:` data-id="${M}"`}),
    zSatir({t:"Saha verisi",sag:trkHas(m)?"girildi":trkYok(m)?"veri yok":"",act:"trkOpen",at:` data-id="${M}"`})];
  if(vk)R.push(zSatir({t:S.f.vReopen===m.id?"Yeniden açmak için tekrar bas":"Oylamayı yeniden aç",act:"vReopen",at:` data-id="${M}"`}));
  if(vOpen(m))R.push(zSatir({t:"Oylama",sag:"açık",act:"ySub",at:' data-v="oy"'}));
  R.push(`<button class="zs" data-act="tog" data-k="${kn}" aria-expanded="${!!S.f[kn]}"><span class="zs-t"><b>Takım adları</b><small>${esc(nmOf(m,"A"))} · ${esc(nmOf(m,"B"))}</small></span><i class="zs-o">${ZOK}</i></button>`+(S.f[kn]?`<div class="yfx">${namesForm(m)}</div>`:""));
  return `<div class="ymng">${S.f.delMatch===m.id?`<div class="note warn">Maç ve kartlara etkisi tamamen silinir. Maçta tahmin varsa sikkeler iade edilir.</div>`:""}<section class="zliste">${R.join("")}</section><div class="ydz">${zDug(S.f.delMatch===m.id?"Silmek için tekrar bas":"Maçı sil","delMatch",` data-id="${M}"`,"sil")}</div></div>`}
/* Oylama takibi */
function yOy(m){const M=esc(m.id);const vs=S.vst[m.id];vsLoad(m.id);const pl=plAll(m).filter(id=>P(id)&&!P(id).guest);const vt=new Set(vs&&vs.voters||[]);
  const no=pl.filter(id=>!vt.has(id)),yes=pl.filter(id=>vt.has(id));const conf=S.f.vClose===m.id;
  if(!vOpen(m)){const vk=m.vote_closed_at;return zKart(`<div class="zkh"><b>Oylama kapandı</b>${vs&&vs.n!=null?`<b class="num">${vs.n} oy</b>`:""}</div>`)+(vk?`<section class="zliste">${zSatir({t:S.f.vReopen===m.id?"Yeniden açmak için tekrar bas":"Oylamayı yeniden aç",act:"vReopen",at:` data-id="${M}"`})}${m.vsum?zSatir({t:"Oylama sonuçları",act:"oySonuc",at:` data-id="${M}"`}):""}</section>`:"")}
  let h=zKart(`<div class="zoy-p yoyp">${zIlerleme(vt.size,pl.length)}<b class="num">${vt.size} / ${pl.length} oy</b></div>`);
  if(no.length)h+=`<section class="zk yoyl"><span class="zk-b">Oy vermeyenler (${no.length})</span>${no.map(id=>`<div class="yoyr">${zAv(id,32)}<b>${esc(shortName(nameOf(id)))}</b><button class="ze ze-gri" data-act="voteOpen" data-id="${M}" data-v="${esc(id)}">Onun adına oy ver</button></div>`).join("")}</section>`;
  if(yes.length)h+=`<section class="zk"><span class="zk-b">Oy verenler (${yes.length})</span><div class="ykq">${yes.map(id=>zEtiket(esc(shortName(nameOf(id))),"yesil")).join("")}</div><button class="zlnk" data-act="vDet" data-id="${M}">Kim kime ne verdi</button></section>`;
  if(conf)h+=vt.size<6?`<div class="mg-ask"><b>Oy yetersiz · ${vt.size}/6</b><p>Maçın Adamı ve Fiyasko seçilmeyecek. Notlar yalnız maç verisinden ve senin değerlendirmenden çıkacak. Değerlendirmeyi girdin mi?</p><div class="grid2"><button class="btn" data-act="evalOpen" data-id="${M}">Değerlendirmeyi gir</button><button class="btn primary" data-act="vClose" data-id="${M}">Yine de kapat</button></div><button class="btn ghost sm block" data-act="vCloseNo">Vazgeç</button></div>`
    :`<div class="mg-ask"><b>Oylama kapansın mı?</b><p>${vt.size} kişi oy verdi. Değerlendirmeler ve Maçın Adamı ile Fiyasko oylardan çıkar; notlar ve kartlar kesinleşir, sonuç bildirimi gider.</p><div class="grid2"><button class="btn" data-act="vCloseNo">Vazgeç</button><button class="btn primary" data-act="vClose" data-id="${M}">Onayla ve kapat</button></div></div>`;
  return h+(conf?"":yAlt(zDug("Oylamayı kapat","vClose",` data-id="${M}"`,"koyu")))}
/* Oyuncular ve durumları: dokununca kart açılır (durum kartta değişir) */
function yOyuncu(){const ren={hazir:"yesil",sakat:"turuncu",hasta:"turuncu",izinli:"gri",yogun:"gri",belirsiz:"gri"};
  const L=S.players.filter(p=>!p.guest&&!p.archived).sort((a,b)=>(UNAVAIL.includes(stOf(b))-UNAVAIL.includes(stOf(a)))||(!!a.yedek-!!b.yedek)||a.name.localeCompare(b.name,"tr"));
  return `<section class="zliste">${L.map(p=>{const s=stOf(p);return zSatir({ic:zAv(p,36),t:esc(shortName(p.name)),alt:"Kart mevkisi "+esc(eposOf(p)),sag:(s==="hazir"&&p.yedek?zEtiket("Yedek","mavi"):zEtiket(esc(s==="izinli"?"İzinde":STATUS[s].label),ren[s]||"gri")),act:"open",at:` data-id="${esc(p.id)}"`})}).join("")}</section>`}
/* Kupa kurası */
function yKura(){if(curYr()<2)return zBos(zIc("kupa",26),"Kupa 2. Sezonla başlar");
  if(CUP())return `<section class="zliste">${zSatir({t:"Kupa ağacını gör",act:"tab",at:' data-tab="kupa"'})}</section>`;
  const L=asList();const om=openMatch();const fx=om&&om.state!=="bitti"&&om.cap_a&&om.cap_b;
  return zKart(`<span class="zk-b">Oyuncular (${L.length})</span><div class="ykq">${L.map(p=>`<span class="ze ze-gri">${esc(firstName(p.name))}</span>`).join("")}</div>`)+
    (fx?zKart(`<span class="zk-b">1. maç sabit</span><b>${esc(shortName(nameOf(om.cap_a)))} – ${esc(shortName(nameOf(om.cap_b)))}</b>`):"")+
    zBlok("sari",`<div class="ykura"><span class="ykura-i">${zIc("kupa",28)}</span><b>${L.length===14?"Kura hazır":"14 as oyuncu gerekir · şu an "+L.length}</b></div>`)+
    yAlt(zDug(S.f.cupKuraOk?"Emin misin? Kurayı çek":"Kurayı çek","cupKura","","koyu"))}
/* Takım ve sezon ayarları: alt sayfalar eski ayar sayfalarıdır (setSub) */
function yTakim(ben){const yon=S.mem?.role==="yonetici";if(!S.memList&&yon)memLoad();const pend=(S.memList||[]).filter(m=>m.status==="bekliyor").length;const fo=!!S.settings.followable;
  const set=(k,t,o)=>zSatir(Object.assign({t,act:ben?"setp":"ySet",at:` data-v="${k}"`},o||{}));const u=teamLink(true);
  let h=`<section class="zliste">${set("grup",esc(S.settings.group_name||"Takım"),{alt:esc([GUNLER[+S.settings.day]||"",String(S.settings.time||"").slice(0,5),S.settings.field_name||""].filter(Boolean).join(" · "))})}
    ${zSatir({t:"Davet bağlantısı",sag:"kopyala",act:"copy",at:` data-txt="${esc(u)}"`})}
    ${yon?set("uyeler","Üyelik istekleri",{sag:pend?pend+" bekliyor":S.memList?"yok":""}):""}</section>`;
  const sz=[set("sezon","Sezon uzunluğu",{sag:sLen()+" maç"}),zSatir({t:"Sıralama barajı",sag:"en az "+REG_MIN+" maç"})];
  if(SZ_ON)sz.push(zSatir({t:"Önizlemeyi kapat",act:"szOnTog"}));
  else if(!(seasonDoneR(sonYr())||!seasonCount(sonYr())))sz.push(zSatir({t:"Sezon bitmiş gibi göster",sag:"önizleme",act:"szOnTog",at:' data-v="1"'}),zSatir({t:"Yeni sezon başlamış gibi göster",sag:"önizleme",act:"szOnTog",at:' data-v="2"'}));
  h+=`<section class="zliste"><span class="ylb">Sezon</span>${sz.join("")}</section>`;
  if(yon)h+=`<section class="zliste"><span class="ylb">Görünürlük</span>${zSatir({t:"Kilitli",alt:S.gate?"Yalnız onaylı üyeler görür":"Bağlantıyı bilen herkes görür",sag:swb(!!S.gate,"gateSet","Kilitli",`data-v="${S.gate?"0":"1"}"`)})}${zSatir({t:"Takip edilebilir",alt:fo?"Herkes fikstürü ve puan durumunu izler":"Yalnız üyeler görür",sag:swb(fo,"folOpen","Takip edilebilir",`data-v="${fo?"0":"1"}"`)})}</section>`;
  const rep=S.mem&&S.mem.reports||0;
  h+=`<section class="zliste">${yon?set("gecmis","Değişiklik geçmişi"):""}${yon?set("kullanim","Kullanım"):""}${set("sikayet","Şikâyetler",{sag:rep?rep+" açık":""})}${yon&&TID!==1?`<button class="zs ysil" data-act="${ben?"setp":"ySet"}" data-v="sil"><span class="zs-t"><b>Takımı sil</b></span></button>`:""}</section>`;
  return h}
function nextStep(m){const M=esc(m.id);
  if(m.state==="kayit"){const rs=m.rsvp||{};const n=S.players.filter(p=>!p.guest&&rs[p.id]==="g"&&!UNAVAIL.includes(stOf(p))).length;
    return `<section class="nxs"><span class="nxs-x"><small>Sıradaki adım</small><b>${n<4?"Oynayacakları işaretle":"Takımları kur"}</b><span>${n} oyuncu işaretli</span></span>${n<4?"":`<button class="btn primary sm" data-act="autoKadro" data-id="${M}">Otomatik kur</button>`}</section>`}
  if(vOpen(m)){const vs=S.vst&&S.vst[m.id];const n=vs&&vs.n||0;const late=Date.now()>matchTs(m)+864e5;
    return `<section class="nxs"><span class="nxs-x"><small>Sıradaki adım</small><b>Oylamayı kapat</b><span>${n?n+" kişi oy verdi · ":""}${late?"Kapanana kadar kartlar ve puan durumu güncellenmez":"Herkes oy verince kapat"}</span></span><a class="btn ${late?"primary ":""}sm" href="#yoylama">Oylamaya git</a></section>`}
  if(m.state==="bitti"&&!vPend(m)&&trkWait(m))return `<section class="nxs"><span class="nxs-x"><small>Sıradaki adım</small><b>Saha verisini gir</b><span>Notlar ve kartlar saha verisi girilince açıklanır</span></span><button class="btn primary sm" data-act="trkOpen" data-id="${M}">Gir</button></section>${TRK_YOK_RPC?`<button class="btn ghost sm block" data-act="trkYok" data-id="${M}">${S.f.trkYok===m.id?"Emin misin? Notlar verisiz açıklanır":"Bu maç saha verisi yok"}</button>`:""}`;
  if(m.state==="bitti")return"";
  if(!mEnded(m))return"";// "Maç bitti mi?" maç saatinden 1 saat sonra görünür
  const draft=hasDraft(m),sd=draft?sdOf(m):null;
  return `<section class="nxs"><span class="nxs-x"><small>Sıradaki adım</small><b>Maç bitti mi?</b><span>${draft?`Taslak: ${sd.a} – ${sd.b} · ${sd.events.length} kayıt`:(vPend(m)?"Skoru ve golleri gir, oylama sonra açılır":"Skoru ve golleri gir")}</span></span><button class="btn primary sm" data-act="statSheet" data-id="${M}">${draft?"Devam et":"Skoru gir"}</button></section>`}
function finishCard(m){
  const draft=hasDraft(m);const sd=draft?sdOf(m):null;const M=esc(m.id);
  const kw="mw_"+m.id,kn="mn_"+m.id;const w=S.f["when_"+m.id]||{};const wch=(w.d&&w.d!==m.date)||(w.t&&w.t!==m.time);
  const row=(k,ic,c,l,v)=>`<button class="mg-r" data-act="tog" data-k="${k}" aria-expanded="${!!S.f[k]}"><span class="mg-i" style="color:${c}">${ic}</span><span class="mg-l">${l}</span><b>${v}</b><i>${S.f[k]?CHVD:CHVR}</i></button>`;
  return `<section class="card admc mgc"><div class="mg-h"><span>Yönetici · ${fmtShort(m.date)}</span><h2>Maçı yönet</h2></div>
    <span class="mg-lb">MAÇ BİLGİLERİ</span>
    <div class="mg-l2">${row(kw,MGI.cal,"#6FB8F0","Tarih ve saat",`${fmtShort(m.date)} · ${esc(String(m.time||"").slice(0,5))}`)}${S.f[kw]||wch?`<div class="mg-f">${whenForm(m)}</div>`:""}
      ${row(kn,MGI.shirt,"#FF8A5C","Takım adları",`${esc(TEAM.A)} · ${esc(TEAM.B)}`)}${S.f[kn]?`<div class="mg-f">${namesForm(m)}</div>`:""}</div>
    <span class="mg-lb">KADROLAR</span>
    ${S.f.rsvpAsk===m.id?`<div class="mg-ask"><b>Kadro aşamasına dönülsün mü?</b><p>Kadrolar oyunculardan gizlenir; soyunma odası kadroyu yeniden açıklayana kadar bekler. Bu maça yapılmış tahminler iade edilir. Takımlar ve mesajlar silinmez.</p><div class="grid2"><button class="btn" data-act="rsvpNo">Vazgeç</button><button class="btn primary" data-act="backRsvp" data-id="${M}">Evet, dön</button></div></div>`:`<div class="mg-k"><button data-act="editTeams" data-id="${M}"><b>Kadroları değiştir</b><small>Oyuncu taşı, diziliş seç</small></button><button data-act="backRsvp" data-id="${M}"><b>Kadro aşamasına dön</b><small>Oynayacakları yeniden işaretle</small></button></div>`}
    <div class="mg-dz">${iptalBox(m)}${draft?`<button class="btn sm danger" data-act="draftDel" data-id="${M}">${S.f.delDraft===m.id?"Taslağı silmek için tekrar bas":"Taslağı sil"}</button>`:""}<button class="btn danger sm" data-act="delMatch" data-id="${esc(m.id)}">${S.f.delMatch===m.id?"Silmek için tekrar bas":"Maçı sil"}</button></div></section>`;
}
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
      body=`<div class="gstep"><div class="gsh"><b>⚽ ${esc(shortName(nameOf(e.g)))} · asist kimden?</b><button class="btn sm ghost" data-act="gBack" data-m="${M}">${step.fresh?"Golü iptal et":"Vazgeç"}</button></div>
        <div class="ptiles">${mates.map(id=>ptile(id,"gAssist",M,!e.pk&&e.a===id)).join("")}</div>
        <div class="grid2"><button class="btn${!e.a&&!e.pk&&!step.fresh?" on":""}" data-act="gAssist" data-m="${M}" data-p="">Asist yok</button><button class="btn pkb${e.pk?" on":""}" data-act="gAssist" data-m="${M}" data-p="" data-pk="1">Penaltı golü</button></div></div>`}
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
        ${sd.touched||sd.events.length?"":`<button class="btn block" data-act="zeroScore" data-id="${M}">Maç 0–0 bitti</button>`}
        ${mism?`<div class="note warn">Girilen goller (${gA}–${gB}) skorla tutmuyor. <button class="btn sm" data-act="fillScore" data-id="${M}" style="margin-left:6px">Skoru gollerden al</button></div>`:""}
        <button class="lnk" data-act="tog" data-k="scm_${M}">${scm?"▴":"▾"} Skoru elle düzelt</button>
        ${scm?`<div class="scoreEdit">${scoreSide(m,"a",TEAM.A,sd.a,true)}<span class="dash">–</span>${scoreSide(m,"b",TEAM.B,sd.b,false)}</div>`:""}
        ${hasDraft(m)?`<button class="lnk danger" data-act="draftDel" data-id="${M}">${S.f.delDraft===m.id?"Emin misin? Tekrar bas":"Taslağı sil, baştan başla"}</button>`:""}`}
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
    <button class="btn ${conf?"primary":"turf"} block" data-act="finish" data-id="${M}" ${sd.touched&&!kpY&&!(cd&&cd.blok)?"":"disabled"}>${ICON.check} ${kpY?"Önce penaltıyı seç":m.state==="bitti"?(conf?"Onayla ve kaydet":"Değişiklikleri kaydet"):conf?"Onayla ve bitir":sd.touched?"Maçı bitir":"Önce golleri gir"}</button></div></div>`;
  return `${top}${body}${bot}`;
}
function perfBlock(m,...r){return inM(m,()=>_perfBlock(m,...r))}
function _perfBlock(m,sd,skey){skey=skey||"sd_"+m.id;const SK=esc(skey);const M=esc(m.id);const pl=plAll(m);const pf=sd.perf||{};const c=[0,0,0,0];for(const id of pl)if(pf[id])c[pf[id]-1]++;
  const live=!!sd.events;let stx;
  if(live)stx=statsOf(sd);else{stx={};for(const id of pl){const s={...((m.stats||{})[id]||{})};delete s.k;EXK.forEach(k=>delete s[k]);if(pf[id])s.k=pf[id];EXK.forEach(k=>{if((sd[k]||{})[id])s[k]=sd[k][id]});stx[id]=s}}
  const showN=!live||sd.touched;const tmp={...m,stats:stx,score_a:live?sd.a:m.score_a,score_b:live?sd.b:m.score_b};
  const NT=showN?matchNotes(tmp,live?sd.motm||null:m.motm,live?sd.gol||null:m.gol_id,live?sd.fiy||null:m.fiy_id):{};const nt=id=>{const r=NT[id];if(!r)return"";return `<span class="pnt num${r.pts>=7.5?" hi":r.pts<6?" lo":""}">${fN(r.pts)}</span>`};
  const facts=id=>{const s=stx[id]||{};const b=[];if(id===(live?sd.motm:m.motm))b.push("★");if(+s.g)b.push("⚽"+(+s.g>1?s.g:""));if(+s.a)b.push((+s.a>1?s.a:"")+" ast");if(+s.og)b.push("k.k.");
    EXK.forEach(k=>{if(+(sd[k]||{})[id])b.push({pen:"P yaptırdı",cl:"çizgi",pm:"P kaçırdı",ps:"P kurtardı"}[k])});return b.join(" · ")};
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
const tDot=k=>crest(k==="A"?TEAM.A:TEAM.B,k,15);
const fTrk=(k,v)=>v==null||!isFinite(v)?"–":k==="isa"?"%"+Math.round(v):TRK.find(x=>x[0]===k)[3]?fN1(v):String(Math.round(v*10)/10).replace(".",",");
const trkSum=(m,k,f)=>{const L=plOf(m,k).map(id=>trkOf(m,id)).filter(Boolean);if(!L.length)return null;const v=L.map(t=>t[f]).filter(x=>x!=null);if(!v.length)return null;
  if(f==="isa"){let s=0,w=0;L.forEach(t=>{if(t.isa!=null){const q=t.pas||1;s+=t.isa*q;w+=q}});return w?s/w:null}
  if(f==="hiz")return Math.max(...v);if(f==="rt")return v.reduce((a,b)=>a+b,0)/v.length;return v.reduce((a,b)=>a+b,0)};
// maçın en'leri
const trkBest=m=>[["rt","En yüksek reyting"],["km","En çok koşan"],["hiz","En hızlı"],["pas","Pas ustası"],["tk","Top kapma"],["pa","Pas arası"],["pt","Progresif taşıma"]].map(([k,l])=>{const c=plAll(m).filter(id=>trkOf(m,id)?.[k]!=null).sort((a,b)=>trkOf(m,b)[k]-trkOf(m,a)[k])[0];return c?{k,l,id:c,v:trkOf(m,c)[k]}:null}).filter(Boolean);
function trkPanel(m){const n=plAll(m).filter(id=>trkOf(m,id)).length,tot=plAll(m).length;const M=esc(m.id);
  if(!n)return `<div class="empty emp2">${empIc("grafik","green")}<h3>Saha verisi girilmedi</h3>${S.admin?`<button class="btn primary" data-act="trkOpen" data-id="${M}">Saha verilerini gir</button>`:""}</div>`;
  const rows=[["rt","Ort. reyting"],["km","Koşu (km)"],["pas","Pas"],["isa","Pas isabeti"],["spr","Sprint"],["hiz","En yüksek hız"],["tk","Top kapma"],["pa","Pas arası"],["pp","Progresif pas"],["pt","Progresif taşıma"],["dri","Dripling"]].map(([k,l])=>[k,l,trkSum(m,"A",k),trkSum(m,"B",k)]).filter(r=>r[2]!=null||r[3]!=null);
  let h=`<p class="muted small" style="margin:0">${n}/${tot} oyuncunun verisi girildi${n<TRK_MIN?" · notlara ve kartlara yansıması için en az "+TRK_MIN+" oyuncu gerekir":""}. Kaynak: Akıllı Saha.</p>`;
  h+=`<div class="mstat"><div class="msth"><span>${tDot("A")}${esc(TEAM.A)}</span><span>${tDot("B")}${esc(TEAM.B)}</span></div>${rows.map(([k,l,x,y])=>{x=x||0;y=y||0;const t=Math.max(x,y)||1;
    return `<div class="msr"><div class="msl"><b class="num${x>y?" hi":""}">${fTrk(k,x)}</b><span>${l}</span><b class="num${y>x?" hi":""}">${fTrk(k,y)}</b></div><div class="msb"><span class="l"><i style="width:${x/t*100}%"></i></span><span class="r"><i style="width:${y/t*100}%"></i></span></div></div>`}).join("")}</div>`;
  if(S.admin)h+=`<button class="btn ghost sm" data-act="trkOpen" data-id="${M}">Saha verilerini düzenle</button>`;
  return h}
// notlar sekmesinde oyuncunun verisi: ortalamaya göre etiketler
const trkChips=(m,id,r)=>{const t=trkOf(m,id);if(!t)return"";const d=r&&r.trk||{};const ctx=trkCtx(m);
  return `<div class="trkc">${TRK.filter(([k])=>t[k]!=null).map(([k,l,u])=>{const x=d[k];const cl=x==null?"":x>=.8?" up":x<=-.8?" dn":"";const av=ctx&&ctx.st[k]?" · ort. "+fTrk(k,ctx.st[k].mean):"";return `<span class="pillk${cl}">${l} ${fTrk(k,t[k])}${u&&u!=="%"?" "+u:""}${av}</span>`}).join("")}</div>`};
function sheetTrk(){const m=S.matches.find(x=>x.id===S.sheet.mid);if(!m||!S.admin)return"";const f=S.f.trk||{};const M=esc(m.id);
  // 3B: ana üç değer tabloda, diğerleri satır açılınca
  const ANA=["km","pas","tk"];const TA=TRK.filter(([k])=>ANA.includes(k)),TD=TRK.filter(([k])=>!ANA.includes(k));
  const inp=(id,[k,l,u])=>`<input type="text" inputmode="decimal" data-bind="trk.${esc(id)}.${k}" value="${esc((f[id]||{})[k]??"")}" placeholder="–" autocomplete="off" aria-label="${esc(shortName(nameOf(id)))} · ${l}">`;
  const row=id=>{const p=P(id);if(!p)return"";const v=f[id]||{};const ek=TD.filter(([k])=>v[k]!==""&&v[k]!=null).length;const ok=S.f["trkx_"+id];
    return `<div class="ytr"><span class="ytr-n">${esc(shortName(nameOf(id)))}</span>${TA.map(c=>inp(id,c)).join("")}<button class="ytr-x" data-act="tog" data-k="trkx_${esc(id)}" aria-expanded="${!!ok}" aria-label="${esc(shortName(nameOf(id)))} · diğer değerler">${ek?`<b class="num">+${ek}</b>`:ok?"−":"+"}</button></div>${ok?`<div class="grid2 trkg ytr-d">${TD.map(([k,l,u])=>`<label class="f">${l}${u?" ("+u+")":""}<input type="text" inputmode="decimal" data-bind="trk.${esc(id)}.${k}" value="${esc(v[k]??"")}" placeholder="–" autocomplete="off"></label>`).join("")}</div>`:""}`};
  const n=plAll(m).filter(id=>{const v=f[id]||{};return TRK.some(([k])=>v[k]!==""&&v[k]!=null)}).length,tot=plAll(m).length;
  const bas=`<div class="ytr ytr-h"><span class="ytr-n">Oyuncu</span>${TA.map(([k,l,u])=>`<span>${k==="km"?"km":k==="tk"?"top k.":l.split(" ").pop().toLocaleLowerCase("tr")}</span>`).join("")}<span></span></div>`;
  const yok=TRK_YOK_RPC&&m.state==="bitti"&&!trkHas(m)&&trkWait(m);
  return `<div class="ch"><div style="min-width:0"><div class="eyebrow">Akıllı Saha · ${fmtShort(m.date)}</div><h2>Saha verisi</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
    <div class="ytrp">${zIlerleme(n,tot)}<b class="num">${n} / ${tot}</b></div>
    <section class="zk ytrt">${bas}<span class="ytr-tm">${tDot("A")}${esc(TEAM.A)}</span>${plOf(m,"A").map(row).join("")}<span class="ytr-tm">${tDot("B")}${esc(TEAM.B)}</span>${plOf(m,"B").map(row).join("")}</section>
    ${yok?`<button class="zs zs-k ytr-yok" data-act="trkYok" data-id="${M}"><span class="zs-i">${zIc("carpi",20)}</span><span class="zs-t"><b>${S.f.trkYok===m.id?"Emin misin? Notlar verisiz açıklanır":"Bu maç saha verisi yok"}</b></span><i class="zs-o">${ZOK}</i></button>`:""}
    <button class="zd zd-koyu ytr-k" data-act="trkSave" data-id="${M}">${S.f.trkAz===m.id?"Yine de kaydet":trkWait(m)?"Kaydet, notları açıkla":"Kaydet ve hesapla"}</button>`}
// oyuncunun sezon verileri
function trkPlayer(p){const F=fin().filter(inYr).filter(m=>trkOf(m,p.id));if(!F.length)return"";const avg=(L,k)=>{const v=L.map(m=>trkOf(m,p.id)[k]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const team=(k)=>{const v=[];fin().filter(inYr).forEach(m=>plAll(m).forEach(id=>{const t=trkOf(m,id);if(t&&t[k]!=null)v.push(t[k])}));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const tiles=TRK.map(([k,l,u])=>{const a=avg(F,k);if(a==null)return"";const t=team(k);const d=t!=null?a-t:null;const cl=d==null||Math.abs(d)<(t||1)*.05?"":d>0?" up":" dn";
    return `<div class="trkt"><small>${l}</small><b class="num">${fTrk(k,a)}<em>${u&&u!=="%"?u:""}</em></b>${d!=null?`<span class="pillk${cl}">${Math.abs(d)<.05?"±0":(d>0?"+":"−")+fTrk(k,Math.abs(d)).replace("%","")+(k==="isa"?" puan":"")}</span>`:""}</div>`}).join("");
  const rec=[["km","En uzun koşu","km"],["hiz","En yüksek hız","km/s"],["tk","En çok top kapma",""],["pas","En çok pas",""]].map(([k,l,u])=>{let b=null;F.forEach(m=>{const v=trkOf(m,p.id)[k];if(v!=null&&(!b||v>b.v))b={v,m}});return b?`<div class="ln2"><span>${l}</span><b class="num">${fTrk(k,b.v)}${u?" "+u:""} <span class="muted small">· ${fmtShort(b.m.date)}</span></b></div>`:""}).join("");
  return `<div><h3>Saha verileri</h3><p class="muted small" style="margin:2px 0 8px">Maç başına ortalama · ${F.length} maç · etiket: takım ortalamasına göre</p><div class="trkb t3">${tiles}</div>${rec?`<div class="trkrec">${rec}</div>`:""}</div>`}
// lig: saha verileri sekmesi (Akıllı Saha sıralamaları)
const SAHA_G=[["Fizik",["km","hiz","spr","rt"]],["Pas",["pas","isa","pp"]],["Top kazanma",["tk","pa"]],["Top taşıma",["dri","pt"]]];
function viewSaha(){const F=fin().filter(inYr),TM=F.filter(trkHas);let h=oyTabs("saha");const SBK=`<button class="sback" data-act="tog1" data-k="sezV" data-v="">${ICON_BACK} İstatistik</button>`;
  if(!TM.length&&bosSez(F))return h+SBK+zeroList();
  if(!TM.length)return h+SBK+zBos(zIc("lig",28),"Henüz saha verisi yok","");
  const last=TM[TM.length-1];const mode=S.f.sahaM==="sez"?"sez":"son";const nm=TM.length,need=nm<3?1:2;
  const tm=id=>plOf(last,"A").includes(id)?"A":plOf(last,"B").includes(id)?"B":null;
  let rows;// [id,{k:v},sub]
  if(mode==="son")rows=plAll(last).filter(id=>trkOf(last,id)&&P(id)).map(id=>[id,trkOf(last,id),tm(id)]);
  else{const T={};TM.forEach(m=>plAll(m).forEach(id=>{const t=trkOf(m,id);if(!t||!P(id)||P(id).guest)return;const o=T[id]||(T[id]={n:0,s:{},c:{}});o.n++;TRK.forEach(([k])=>{if(t[k]!=null){o.s[k]=(o.s[k]||0)+ +t[k];o.c[k]=(o.c[k]||0)+1}})}));
    rows=Object.entries(T).filter(([,o])=>o.n>=need).map(([id,o])=>[id,Object.fromEntries(Object.keys(o.s).map(k=>[k,o.s[k]/o.c[k]])),o.n])}
  const unit=k=>({km:"km",hiz:"km/s"})[k]||"";const pct=k=>k==="isa";
  const fv=(k,v)=>(pct(k)?"%":"")+fTrk(k,v).replace(/^%/,"");
  const avail=TRK.map(([k])=>k).filter(k=>rows.some(r=>r[1][k]!=null));
  const ini=id=>{const x=photoOf(id);return x?`<img src="${esc(x)}" alt="">`:esc(initials(nameOf(id)))};
  const subOf=x=>mode==="son"?(x?esc(nmOf(last,x)):""):x+" maç";
  const LK=k=>rows.filter(r=>r[1][k]!=null).sort((a,b)=>b[1][k]-a[1][k]||nameOf(a[0]).localeCompare(nameOf(b[0]),"tr"));
  const segM=`<label class="yrsel shsel"><span>${mode==="son"?"Son maç":"Sezon"}</span><i>${CHVD}</i><select data-bind="sahaM" aria-label="Dönem seç"><option value="son"${mode==="son"?" selected":""}>Son maç</option><option value="sez"${mode==="sez"?" selected":""}>Sezon ortalaması</option></select></label>`;
  // Krallar'daki liste kartı
  const board=(k)=>{const A=LK(k);if(!A.length)return"";const bk="bxs_"+k;const open=!!S.f[bk];const more=A.length>3;
    return `<section class="card tsb"><${more?`button class="tsh" data-act="tog" data-k="${bk}" aria-expanded="${open}"`:'h3 class="tsh"'}>${esc(TRKN[k].l)}${more?`<i class="${open?"op":""}">${CHV}</i>`:""}</${more?"button":"h3"}><ol>${A.slice(0,open?A.length:3).map(([id,o,x],i)=>`<li data-act="open" data-id="${esc(id)}"><span class="tsr num">${i+1}</span><span class="tsp zav-w">${zAv(id,36)}</span><span class="tsn"><b>${esc(nameOf(id))}</b><small>${subOf(x)}</small></span><b class="tsv num">${fv(k,o[k])}${unit(k)?" "+unit(k):""}</b></li>`).join("")}</ol></section>`};
  {// Mevkiler sekmesiyle aynı düzen: ikonlu grup sekmeleri + grup içindeki her veri için liste kartı
    const GI={Fizik:["simsek","#0F7A45"],Pas:["krampon","#6FB8F0"],"Top kazanma":["kalkan","#FFD400"],"Top taşıma":["top","#FF8A5C"]};
    const G=SAHA_G.filter(([,ks])=>ks.some(k=>avail.includes(k)));const g=G.find(x=>x[0]===S.f.sahaG)||G[0];
    h+=`<div class="sbrow">${SBK}${segM}</div>${zHap(G.map(([t])=>[t,esc(t)]),g[0],"tog1",' data-k="sahaG"')}`;
    h+=`<div class="boards">${g[1].filter(k=>avail.includes(k)).map(board).join("")}</div>`}
  if(S.admin&&mode==="son")h+=zDug("Son maçın verilerini düzenle","trkOpen",` data-id="${esc(last.id)}"`,"acik");
  return h}
function resultPanel(m,...r){return inM(m,()=>_resultPanel(m))}
function _resultPanel(m,only){
  const inf=S.mInfo[m.id]||{pts:{},totw:[]};const pl=plAll(m);const stt=m.stats||{};const M=esc(m.id);
  const scorers=pl.filter(id=>(+stt[id]?.g||0)>0);const sa=+m.score_a||0,sb=+m.score_b||0;
  const tab0=S.f.mtab==="tahmin"?"ozet":S.f.mtab||"ozet";const tab=only||({odul:"ozet",oy:"notlar",deg:"notlar",saha:"ist"}[tab0]||tab0);const T=k=>plOf(m,k);
  const avgN=k=>{const v=T(k).map(id=>inf.pts[id]?.pts).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const mt=Object.values(inf.pts).find(Boolean)?.mt||"";const dot2=k=>crest(k==="A"?TEAM.A:TEAM.B,k,15);
  const d0=parseYmd(m.date);const capOf=k=>// A5: başlıkta kaptan yerine takım simgesi (kaptan adı alttaki "KPT" satırında)
    `<div class="maft${(k==="A"?sa>sb:sb>sa)?" win":""}"><span class="mafcap crw">${crest(TEAM[k],k,64,TEAM[k==="A"?"B":"A"])}</span><b style="font-size:${mafFs(TEAM[k])}">${esc(TEAM[k])}</b>${(()=>{const id=k==="A"?m.cap_a:m.cap_b;return id&&P(id)?`<small class="mafk">KPT ${esc(shortName(nameOf(id)))}</small>`:""})()}</div>`;
  const gl=k=>T(k).filter(id=>(+stt[id]?.g||0)>0).sort((x,y)=>stt[y].g-stt[x].g).map(id=>`<span>${esc(shortName(nameOf(id)))} · ${stt[id].g} gol</span>`).join("");
  const cpn=k=>{const id=k==="A"?m.cap_a:m.cap_b;return id&&P(id)?" · KPT "+esc(shortName(nameOf(id))):""};
  let h=`${S.admin&&S.f.delMatch===m.id?`<div class="note warn">Maç ve kartlara etkisi tamamen silinir. Maçta tahmin varsa sikkeler iade edilir.</div>`:""}${zHap([["kadro","Kadrolar"],["ozet","Özet ve ödüller"],["notlar","Notlar"],["ist","İstatistik"]],tab,"mtab")}<section class="mdet zmd">`;
  if(only)h="";
  if(tab==="ozet"){
    const mo=inf.motm,fi=inf.fiy;const r=mo&&inf.pts[mo],rf=fi&&inf.pts[fi];
    const odl=(cls,ust,id,q,alt)=>`<button class="mdo ${cls}" data-act="open" data-id="${esc(id)}">${zAv(id,44,cls==="mdo-m"?3:0)}<span><small>${ust}</small><b>${esc(shortName(nameOf(id)))}</b>${alt?`<small class="num">${alt}</small>`:""}</span></button>`;
    if(mo||fi)h+=`<div class="mdos">${mo?odl("mdo-m","Maçın adamı",mo,r,[r?fN(r.pts):"",(+stt[mo]?.g||0)?(+stt[mo].g)+" gol":""].filter(Boolean).join(" · ")):""}${fi?odl("mdo-f","Haftanın fiyaskosu",fi,rf,rf?fN(rf.pts):""):""}</div>`;
    // goller: kayıt sırasıyla, skor ilerleyişi (dakika verisi yok)
    {let a=0,b=0;const E=eventsFrom(m).filter(e=>e.t==="g"||e.t==="og");const L=E.map(e=>{const sd=e.t==="g"?sideOf(m,e.g):(sideOf(m,e.p)==="A"?"B":"A");sd==="A"?a++:b++;
      const kim=e.t==="g"?e.g:e.p;const ek=e.t==="og"?"kendi kalesine":e.pk?"penaltı":e.a?"asist "+esc(shortName(nameOf(e.a))):"gol";
      return `<div class="mdgl"><b class="num">${a}–${b}</b><span>${esc(shortName(nameOf(kim)))}</span><small>${ek} · ${esc(TEAM[sd])}</small></div>`});
      if(L.length)h+=zKart(`<span class="zk-b">Goller</span>${L.join("")}`)}
    {const X=[];pl.forEach(id=>{const o=stt[id]||{};[["cl","çizgiden çıkardı"],["ps","penaltı kurtardı"],["pm","penaltı kaçırdı"],["pen","penaltı yaptırdı"]].forEach(([k,l])=>{if(+o[k])X.push(`<div class="mdgl"><b class="num">${+o[k]>1?"×"+o[k]:""}</b><span>${esc(shortName(nameOf(id)))}</span><small>${l}</small></div>`)})});
      if(X.length)h+=zKart(`<span class="zk-b">Diğer</span>${X.join("")}`)}
    h+=`<section class="zliste">${zSatir({t:"Haftanın golü",sag:inf.gol?esc(shortName(nameOf(inf.gol))):"—",act:inf.gol?"open":"",at:inf.gol?` data-id="${esc(inf.gol)}"`:""})}${inf.totw.length?zSatir({t:"Haftanın takımı",sag:inf.totw.length+" oyuncu",act:"htwOpen",at:` data-id="${M}"`}):""}</section>`;
    if(S.admin){const o=(list,cur)=>`<option value="">Seçilmedi</option>`+list.map(id=>`<option value="${esc(id)}"${cur===id?" selected":""}>${esc(nameOf(id))}</option>`).join("");
      h+=`<details class="zk mdx"><summary>Ödülleri değiştir</summary><div class="grid2" style="margin-top:10px"><label class="f">Haftanın golü<select data-act-change="awR" data-k="gol" data-m="${M}">${o(scorers,m.gol_id||"")}</select></label><label class="f">Haftanın fiyaskosu<select data-act-change="awR" data-k="fiy" data-m="${M}">${o(pl,m.fiy_id||"")}</select></label></div></details>`}
  }else if(tab==="kadro"){h+=only?`<div style="display:grid;gap:12px">${teamsView(m)}</div>`:mdKadro(m)}
  else if(tab==="saha"){h+=`<div style="display:grid;gap:12px">${trkPanel(m)}</div>`}
  else if(tab==="oy")h+=voteResults(m,inf);
  else if(tab==="tahmin")h+=macTahmin(m);
  else if(tab==="deg"){const any=pl.some(id=>NOTE.perf[+stt[id]?.k]);
    if(!any)h+=`<div class="empty emp2">${empIc("yildiz","gold")}<h3>Henüz değerlendirme yok</h3><p>Yönetici maçtan sonra oyuncuları çok iyi, iyi, orta ve kötü olarak ayırınca burada görünür.</p>${S.admin?`<button class="btn primary" data-act="evalOpen" data-id="${M}">Değerlendir</button>`:""}</div>`;
    else h+=`<div class="degs">${[1,2,3,4].map(v=>{const ids=pl.filter(id=>+stt[id]?.k===v).sort((a,b)=>(inf.pts[b]?.pts||0)-(inf.pts[a]?.pts||0));
      return `<div class="degc"><div class="degh"><span class="pfc p${v}">${NOTE.perf[v][1]}</span><span class="muted small">${ids.length} kişi · ${NOTE.perf[v][0]?"not "+(NOTE.perf[v][0]>0?"+":"−")+fN(Math.abs(NOTE.perf[v][0])):"notu etkilemez"}</span></div>
        ${ids.map(id=>{const r=inf.pts[id];return `<button class="degr" data-act="open" data-id="${esc(id)}">${P(id)?avatar(P(id),"sm"):""}<span class="degn"><b>${esc(nameOf(id))}</b><span class="muted small">${r?dot2(r.side)+esc(TEAM[r.side])+" · "+roleAd(r):""}</span></span>${r?`<span class="nt ${noteCls(r.pts)}">${fN(r.pts)}</span>`:""}</button>`}).join("")||'<span class="muted small">—</span>'}</div>`}).join("")}</div>
      ${S.admin?`<button class="btn ghost sm" data-act="evalOpen" data-id="${M}">Değerlendirmeyi düzenle</button>`:""}`}
  else if(tab==="notlar"){
    const r1=id=>Math.round(inf.pts[id].pts*10);const ranked=pl.filter(id=>inf.pts[id]).sort((a,b)=>r1(b)-r1(a)||(inf.pts[a].pk||9)-(inf.pts[b].pk||9)||inf.pts[b].pts-inf.pts[a].pts);
    h+=`<div class="nlist znl"><div class="znr-h"><span>Oyuncu</span><span>Not</span><span>Kart</span></div>`+ranked.map(id=>{const r=inf.pts[id];const hh=(S.stats[id]?.hist||[]).find(x=>x.m.id===m.id);const od=hh?hh.od||0:0;const chs=hh?chText(hh.ch):"";
      const sub=[r.g?r.g+" gol":"",r.a?r.a+" asist":"",inf.motm===id?"★ Maçın Adamı":"",inf.gol===id?"Haftanın Golü":"",inf.fiy===id?"Fiyasko":""].filter(Boolean).join(" · ");
      return `<details class="nrow znr"><summary><span class="znr-a"><b>${esc(shortName(nameOf(id)))} <em>${esc(epIn(m,id)||r.role)}</em></b>${sub||NOTE.perf[r.pk]?`<small>${[NOTE.perf[r.pk]?NOTE.perf[r.pk][1]:"",sub].filter(Boolean).join(" · ")}</small>`:""}</span><b class="znr-n num">${fN(r.pts)}</b><span class="znr-k num ${od>0?"up":od<0?"dn":""}">${od>0?"+"+od:od<0?"−"+Math.abs(od):"0"}</span></summary>
        <div class="nrb"><div class="nrp">${r.parts.map(([l,v])=>`<span class="${v>0?"pos":"neg"}">${esc(l)} <b>${v>0?"+"+fN(v):"−"+fN(-v)}</b></span>`).join("")||"<span>Ortalama maç</span>"}</div>
        ${(r.g||r.a)&&r.gf&&r.gf!==1?`<p class="muted small">${esc(r.mt||"")}, ${sa+sb} gol: gol/asist ×${String(r.gf).replace(".",",")}</p>`:""}${trkChips(m,id,r)}${chs?`<p class="muted small">Karta etkisi: ${chs}</p>`:""}</div></details>`}).join("")+`</div>`+zSatir({t:"Not nasıl hesaplanır",act:"rulesSheet",cls:"zs-k"})+(S.admin&&!vOn(m)?`<button class="btn ghost sm" data-act="evalOpen" data-id="${M}">${pl.some(id=>NOTE.perf[+stt[id]?.k])?"Değerlendirmeyi düzenle":"Oyuncuları değerlendir"}</button>`:"")}
  else{
    const sum=(k,f)=>T(k).reduce((q,id)=>q+f(id),0);const cnt=(k,f)=>T(k).filter(f).length;
    const rows=[["Gol",sa,sb],["Asist",sum("A",id=>+stt[id]?.a||0),sum("B",id=>+stt[id]?.a||0)],
      ["Gol katkısı veren",cnt("A",id=>(+stt[id]?.g||0)+(+stt[id]?.a||0)>0),cnt("B",id=>(+stt[id]?.g||0)+(+stt[id]?.a||0)>0)],
      ["Ortalama not",avgN("A"),avgN("B"),fN],["En yüksek not",Math.max(0,...T("A").map(id=>inf.pts[id]?.pts||0)),Math.max(0,...T("B").map(id=>inf.pts[id]?.pts||0)),fN],
      ["Ortalama kart",sumAvg(T("A")),sumAvg(T("B"))],["Haftanın Takımı",cnt("A",id=>inf.totw.includes(id)),cnt("B",id=>inf.totw.includes(id))],
      ["Çok iyi + iyi",cnt("A",id=>[1,2].includes(+stt[id]?.k)),cnt("B",id=>[1,2].includes(+stt[id]?.k))],
      ["Çizgiden çıkarma",sum("A",id=>+stt[id]?.cl||0),sum("B",id=>+stt[id]?.cl||0)],["Penaltı golü",sum("A",id=>Math.min(+stt[id]?.pg||0,+stt[id]?.g||0)),sum("B",id=>Math.min(+stt[id]?.pg||0,+stt[id]?.g||0))],["Penaltı kaçırma",sum("A",id=>+stt[id]?.pm||0),sum("B",id=>+stt[id]?.pm||0)],["Penaltı kurtarma",sum("A",id=>+stt[id]?.ps||0),sum("B",id=>+stt[id]?.ps||0)],["Penaltı yaptırma",sum("A",id=>+stt[id]?.pen||0),sum("B",id=>+stt[id]?.pen||0)],
      ["Kendi kalesine",sum("A",id=>+stt[id]?.og||0),sum("B",id=>+stt[id]?.og||0)]];
    h+=`<div class="mstat"><div class="msth"><span>${dot2("A")}${esc(TEAM.A)}</span><span>${dot2("B")}${esc(TEAM.B)}</span></div>${rows.filter(([l,x,y])=>(x||y)||["Gol","Asist","Ortalama not","Ortalama kart"].includes(l)).map(([l,x,y,f])=>{x=x||0;y=y||0;const t=x+y||1;const F=f||(v=>v);
      return `<div class="msr"><div class="msl"><b class="num${x>y?" hi":""}">${F(x)}</b><span>${l}</span><b class="num${y>x?" hi":""}">${F(y)}</b></div><div class="msb"><span class="l"><i style="width:${x/t*100}%"></i></span><span class="r"><i style="width:${y/t*100}%"></i></span></div></div>`}).join("")}</div>`}
  if(only)return h;
  // sade dört sekme: kadro Özet'in, oylama ve takım istatistikleri Notlar'ın altında açılır
  if(tab==="notlar")h+=(vOn(m)?(m.vsum&&m.vote_closed_at?`<button class="btn block mdx-b" data-act="oySonuc" data-id="${M}">${oyYok(m)?"Maç notları":"Oylama sonuçları"}</button>`:`<details class="mdx"${tab0==="oy"?" open":""}><summary>Oylama sonuçları</summary>${_resultPanel(m,"oy")}</details>`):"");
  if(tab==="ist"&&(trkHas(m)||S.admin))h+=`<h3 class="kgg">Saha verileri</h3><div style="display:grid;gap:12px">${trkPanel(m)}</div>`;
  if(S.admin)h+=zSatir({t:"Yönet",act:"mngOpen",at:` data-id="${M}"`,cls:"zs-k"});
  return h+`</section>`;
}
// maç detayı: o maçın tahminleri
function macTahmin(m){const W=BET.week[m.id];betLoad("week",m.id);const me=myPid();const L=me&&BET.lists[me];if(me&&!L)betLoad("list",me);
  if(!W)return `<p class="muted">Yükleniyor…</p>`;const rows=(W.rows||[]).filter(c=>P(c.p));const mine=L?L.rows.filter(c=>c.m===m.id):[];
  if(!W.n&&!mine.length)return `<div class="empty emp2">${empIc("kupa","gold")}<h3>Bu maça tahmin yapılmadı</h3></div>`;
  const net=mine.filter(c=>c.z==="kazandi"||c.z==="kaybetti").reduce((a,c)=>a+((c.py||0)-c.st),0);
  let h=`<div class="mth"><div><b class="num">${W.n||0}</b><span>tahmin</span></div><div><b class="num">${W.won||0}</b><span>tuttu</span></div>${mine.length?`<div><b class="num ${net>0?"pos":net<0?"neg":""}">${net>0?"+":net<0?"−":""}${fJ(Math.abs(net))}</b><span>senin netin</span></div>`:""}</div>`;
  if(rows.length)h+=`<div class="eyebrow">En çok kazandıranlar</div><div class="mtl">${rows.slice(0,5).map(c=>`<div class="mtr">${avatar(P(c.p),"sm")}<span><b>${esc(shortName(nameOf(c.p)))}</b><small>${esc(betCTitle(c))} · oran ${fO(c.odd)}</small></span><em class="num">+${fJ((c.py||0)-c.st)}</em></div>`).join("")}</div>`;
  return h+`<button class="btn block" data-act="thkGo" data-v="sira">Tahmin sıralaması</button><p class="muted small" style="text-align:center;margin:8px 0 0">Sikke temsilidir. Para yok, bahis değil.</p>`}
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
function chemHtml(p){const others=S.players.filter(q=>q.id!==p.id);
  const mates=others.map(q=>({q,o:togOf(p.id,q.id)})).filter(x=>x.o.n>=2).sort((a,b)=>b.o.W/b.o.n-a.o.W/a.o.n||b.o.n-a.o.n).slice(0,3);
  const rivals=others.map(q=>({q,o:vsOf(p.id,q.id)})).filter(x=>x.o.n>=2).sort((a,b)=>b.o.n-a.o.n||(b.o.b-b.o.a)-(a.o.b-a.o.a)).slice(0,3);
  const D=Object.entries(S.duo||{}).map(([k,n])=>({a:k.split(">")[0],b:k.split(">")[1],n}));
  const fed=D.filter(x=>x.b===p.id&&P(x.a)).sort((x,y)=>y.n-x.n).slice(0,3),gave=D.filter(x=>x.a===p.id&&P(x.b)).sort((x,y)=>y.n-x.n).slice(0,3);
  const duoH=(fed.length||gave.length)?`<div class="chg"><span class="eyebrow">Gol–asist ortakları</span>${gave.map(x=>`<button class="chr" data-act="cmpPair" data-a="${esc(p.id)}" data-b="${esc(x.b)}"><span>Pas verdiği: ${esc(nameOf(x.b))}</span><b class="num">${x.n}</b><i class="muted small">gol</i></button>`).join("")}${fed.map(x=>`<button class="chr" data-act="cmpPair" data-a="${esc(p.id)}" data-b="${esc(x.a)}"><span>Pas aldığı: ${esc(nameOf(x.a))}</span><b class="num">${x.n}</b><i class="muted small">gol</i></button>`).join("")}</div>`:"";
  if(!mates.length&&!rivals.length&&!duoH)return"";
  const bar=o=>`<span class="pares sm">${o.a?`<i class="w" style="flex:${o.a}"></i>`:""}${o.d?`<i class="d" style="flex:${o.d}"></i>`:""}${o.b?`<i class="l" style="flex:${o.b}"></i>`:""}</span>`;
  const sn=id=>esc(shortName(nameOf(id))),me=esc(shortName(p.name));
  return `${mates.length?`<div><h3>En iyi ortakları</h3><div class="pamt">${mates.map(x=>`<button class="pamc" data-act="cmpPair" data-a="${esc(p.id)}" data-b="${esc(x.q.id)}">${avatar(x.q)}<span><b>${esc(x.q.name)}</b><small>${x.o.n} maçta ${x.o.W} G</small></span><em class="num">%${Math.round(x.o.W/x.o.n*100)}</em></button>`).join("")}</div></div>`:""}
    ${rivals.length?`<div><h3>Ezeli rakipleri</h3><div class="parv">${rivals.map(x=>`<button class="parr" data-act="cmpPair" data-a="${esc(p.id)}" data-b="${esc(x.q.id)}">${avatar(x.q)}<span><b>${esc(x.q.name)}</b><small>${x.o.n} maç · ${x.o.a}-${x.o.d}-${x.o.b}</small></span>${bar(x.o)}</button>`).join("")}</div></div>`:""}
`}
function radar(pa,pb){const set=attrSet(pa.pos);const N=set.length,C=110,Rr=78;const sa=S.stats[pa.id]?.attrs||{},sb=pb?S.stats[pb.id]?.attrs||{}:{};
  const pt=(i,v)=>{const ang=-Math.PI/2+i*2*Math.PI/N;const r=Rr*clamp((v-30)/69,0,1);return[C+r*Math.cos(ang),C+r*Math.sin(ang)]};
  const poly=a=>set.map(([k],i)=>pt(i,+a[k]||30).map(x=>x.toFixed(1)).join(",")).join(" ");
  const rings=[.25,.5,.75,1].map(f=>`<polygon points="${set.map((_,i)=>{const ang=-Math.PI/2+i*2*Math.PI/N;return (C+Rr*f*Math.cos(ang)).toFixed(1)+","+(C+Rr*f*Math.sin(ang)).toFixed(1)}).join(" ")}" fill="none" stroke="var(--line2)"/>`).join("");
  const labels=set.map(([k,l],i)=>{const ang=-Math.PI/2+i*2*Math.PI/N;const x=C+(Rr+18)*Math.cos(ang),y=C+(Rr+18)*Math.sin(ang);return `<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle">${l}</text>`}).join("");
  return `<svg class="radar" viewBox="0 0 220 220" role="img" aria-label="Özellik karşılaştırması">${rings}${labels}<polygon points="${poly(sa)}" fill="rgba(255,62,165,.25)" stroke="#C6F432" stroke-width="2"/>${pb?`<polygon points="${poly(sb)}" fill="rgba(139,108,255,.25)" stroke="#8B6CFF" stroke-width="2"/>`:""}</svg>`}
function sheetCmp(){const c=S.sheet;const pa=P(c.a),pb=P(c.b);
  const opts=v=>`<option value="">Oyuncu seç</option>${S.players.filter(q=>!q.guest&&(S.stats[q.id]?.games||0)>0).map(q=>`<option value="${esc(q.id)}"${v===q.id?" selected":""}>${esc(q.name)}</option>`).join("")}`;
  // 3B · Karşılaştır: iki FC kartı (dokununca oyuncu seçilir), satır satır kıyas
  const half=(q,k)=>`<label class="zcv-s">${q?fcKartP(q.id,"o"):`<span class="zcv-bos">?</span>`}<span class="zcv-n">${q?esc(shortName(q.name)):"Oyuncu seç"} ▾</span><select data-cmp="${k}" aria-label="${k==="a"?"Birinci":"İkinci"} oyuncu">${opts(k==="a"?c.a:c.b)}</select></label>`;
  let h=`<div class="ch"><h2>Karşılaştır</h2><button class="mzic" data-act="close" aria-label="Kapat">${ICON.x}</button></div><div class="zcv">${half(pa,"a")}${half(pb,"b")}</div>`;
  if(!pa||!pb)return h;
  const A=S.stats[pa.id]||{},B=S.stats[pb.id]||{};const same=(pa.pos==="Kaleci")===(pb.pos==="Kaleci");
  const row=(l,x,y,lowBetter,fmt)=>{const f=fmt||(v=>v??"–");const bx=x!=null&&y!=null&&(lowBetter?x<y:x>y),by=x!=null&&y!=null&&(lowBetter?y<x:y>x);const mx=Math.max(Math.abs(x||0),Math.abs(y||0))||1;
    return `<div class="cv-r"><b class="num${bx?" w":""}">${f(x)}</b><span class="cv-b l"><i class="${bx?"w":""}" style="width:${Math.round(Math.abs(x||0)/mx*100)}%"></i></span><span class="cv-l">${l}</span><span class="cv-b r"><i class="${by?"w":""}" style="width:${Math.round(Math.abs(y||0)/mx*100)}%"></i></span><b class="num${by?" w":""}">${f(y)}</b></div>`};
  if(same){const AS=attrSet(pa.pos);let wa=0,wb=0;const ra=AS.map(([k,l,full])=>{const x=+(A.attrs?.[k]??mainVal(pa.attrs||{},k,pa.pos)),y=+(B.attrs?.[k]??mainVal(pb.attrs||{},k,pb.pos));if(x>y)wa++;else if(y>x)wb++;
      const mx=100;return `<div class="cv-r"><b class="num${x>y?" w":""}">${x}</b><span class="cv-b l"><i class="${x>y?"w":""}" style="width:${x}%"></i></span><span class="cv-l">${esc(full).toLocaleUpperCase("tr")}</span><span class="cv-b r"><i class="${y>x?"w":""}" style="width:${y}%"></i></span><b class="num${y>x?" w":""}">${y}</b></div>`}).join("");
    const lead=wa===wb?"Özelliklerde eşitler":`${esc(firstName(wa>wb?pa.name:pb.name))} ${Math.max(wa,wb)} özellikte önde, ${esc(firstName(wa>wb?pb.name:pa.name))} ${Math.min(wa,wb)}'${Math.min(wa,wb)===3||Math.min(wa,wb)===4||Math.min(wa,wb)===5?"te":"de"}`;
    h+=`<div class="cv-sum"><span class="cv-d ${wa>=wb?"a":"b"}"></span><span>${lead}</span><b class="num"><i class="a">${wa}</i> – <i class="b">${wb}</i></b></div><div class="cv-t">${row("REYTİNG",A.ovr,B.ovr)}${ra}</div>`}
  else h+=`<p class="muted small">Biri kaleci olduğu için özellikler karşılaştırılamıyor.</p>`;
  const pct=s=>s.games?Math.round(s.W/s.games*100):null;
  h+=`<h3 class="cv-hh">Maç istatistikleri</h3><div class="cv-t cmpt">${row("Maç",A.games||0,B.games||0)}${row("Gol",A.goals||0,B.goals||0)}${row("Asist",A.ast||0,B.ast||0)}${row("Gol + asist",(A.goals||0)+(A.ast||0),(B.goals||0)+(B.ast||0))}${row("Galibiyet",A.W||0,B.W||0)}${row("Kazanma",pct(A),pct(B),false,v=>v==null?"–":"%"+v)}${row("Ort. not",A.avgPts!=null?+A.avgPts.toFixed(1):null,B.avgPts!=null?+B.avgPts.toFixed(1):null)}${row("Maçın Adamı",A.motm||0,B.motm||0)}${row("Devam",A.att!=null?Math.round(A.att*100):null,B.att!=null?Math.round(B.att*100):null,false,v=>v==null?"–":"%"+v)}</div>`;
  const v=vsOf(pa.id,pb.id),t=togOf(pa.id,pb.id);
  h+=`<div class="grid2"><div class="aw"><span>Karşı karşıya</span>${v.n?`<b class="num">${v.a} – ${v.d} – ${v.b}</b><span class="muted small" style="text-transform:none;letter-spacing:0">${v.n} maç · ${v.a>v.b?esc(firstName(pa.name))+" önde":v.b>v.a?esc(firstName(pb.name))+" önde":"eşitlik"}</span>`:'<span class="muted small" style="text-transform:none;letter-spacing:0">Henüz karşılaşmadılar</span>'}</div>
    ${(()=>{const d1=(S.duo||{})[pa.id+">"+pb.id]||0,d2=(S.duo||{})[pb.id+">"+pa.id]||0;return d1||d2?`<div class="aw" style="grid-column:1/-1"><span>Gol–asist</span><b class="num" style="font-size:1rem">${esc(firstName(pa.name))} → ${esc(firstName(pb.name))}: ${d1} · ${esc(firstName(pb.name))} → ${esc(firstName(pa.name))}: ${d2}</b></div>`:""})()}
    <div class="aw"><span>Aynı takımda</span>${t.n?`<b class="num">${t.W}G ${t.D}B ${t.L}M</b><span class="muted small" style="text-transform:none;letter-spacing:0">${t.n} maç · %${Math.round(t.W/t.n*100)} kazanma</span>`:'<span class="muted small" style="text-transform:none;letter-spacing:0">Henüz birlikte oynamadılar</span>'}</div></div>`;
  return h+ezlHtml(pa,pb)}
/* ezeli rakipler: iki oyuncunun düello geçmişi */
function ezlHtml(pa,pb){const me=myPid();const R=(DU.rows||[]).filter(d=>d.s==="kabul"&&((d.a===pa.id&&d.b===pb.id)||(d.a===pb.id&&d.b===pa.id))).map(d=>{const m=S.matches.find(x=>x.id===d.m);const r=m&&duRes(m,d,pa.id);return r?{d,m,r}:null}).filter(Boolean).sort((x,y)=>matchTs(y.m)-matchTs(x.m));
  const wa=R.filter(x=>x.r.r==="G").length,wb=R.filter(x=>x.r.r==="M").length;const om=openMatch();const can=!!me&&(me===pa.id||me===pb.id)&&om&&duOpen(om)&&plAll(om).includes(pa.id)&&plAll(om).includes(pb.id);
  if(!R.length&&!can)return"";const fa=esc(firstName(pa.name)),fb=esc(firstName(pb.name));
  return `<h3 class="cv-hh">${R.length>=3?"Ezeli rakipler":"Düellolar"}</h3>`+(R.length?`<div class="cv-sum"><span class="cv-d ${wa>=wb?"a":"b"}"></span><span>${wa===wb?"Düellolarda eşitler":(wa>wb?fa:fb)+" düellolarda önde"}</span><b class="num"><i class="a">${wa}</i> – <i class="b">${wb}</i></b></div>
    <div class="cv-t ezl">${R.map(({d,m,r})=>`<div class="ezl-r"><span><b>“${esc(duK(d.k))}”</b><small>${fmtShort(m.date)} · ${esc(firstName(nameOf(d.a)))} dedi${r.x!=null&&r.y!=null?" · "+duNum(d,r.x)+" – "+duNum(d,r.y):""}</small></span><i class="${r.r==="G"?"a":r.r==="M"?"b":""}">${r.r==="G"?fa:r.r==="M"?fb:"Berabere"}</i></div>`).join("")}</div>`:"")
    +(can?(()=>{const ot=me===pa.id?pb.id:pa.id;const Q=(DU.rows||[]).filter(d=>d.m===om.id);const out=Q.filter(d=>d.a===me&&(d.s==="bekliyor"||d.s==="kabul")).length;const full=Q.filter(d=>d.b===ot&&d.s==="kabul").length>=DU_MAX;
      const ks=duKinds(om,me,ot);const used=ks.every(k=>Q.some(d=>d.k===k&&((d.a===me&&d.b===ot)||(d.a===ot&&d.b===me))));
      const why=out>=DU_MAX?DU_MAX+" teklif hakkın doldu":full?esc(firstName(nameOf(ot)))+" "+DU_MAX+" düello kabul etmiş, yeri yok":used?"Bu maçta bütün konularda düellonuz var":"";
      return why?`<p class="muted small ezl-n" style="text-align:center;margin:10px 0 0">${R.length?"Rövanş":"Meydan okuma"} şu an olmaz: ${why}.</p>`:`<button class="btn block ezl-b" data-act="ezlRev" data-id="${esc(om.id)}" data-v="${esc(ot)}">${R.length?"Rövanş iste":"Meydan oku"}</button>`})():"")}

/* ================= Tahmin ve maç önü ================= */
const predPts=(pr,m)=>{if(!pr||m.score_a==null)return 0;const a=+m.score_a,b=+m.score_b;if(+pr.a===a&&+pr.b===b)return 3;return Math.sign(+pr.a-+pr.b)===Math.sign(a-b)?1:0};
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
    ${recent(T)?(()=>{const r=recent(T);return `<div><span class="eyebrow">Oyuncuların son maçları</span><div class="rec"><span class="g">${r.G}G</span><span class="b">${r.B}B</span><span class="m">${r.M}M</span></div><span class="muted pvs">%${Math.round(r.G/r.n*100)} galibiyet</span></div>`})():"<div></div>"}
    ${chem(T)?`<div><span class="eyebrow">Takım kimyası</span><b class="num pvn">%${chem(T).p}</b></div>`:"<div></div>"}
    ${kp?`<div class="pvk"><span class="eyebrow">Kilit oyuncu</span><button data-act="open" data-id="${esc(kp)}"><span class="pvkn">${esc(shortName(nameOf(kp)))}</span><span class="pchip">${eposOf(P(kp))}</span></button></div>`:"<div></div>"}
    ${inForm(T).length?`<div><span class="eyebrow">Formda</span>${inForm(T).map(id=>`<div class="small fm"><span>${esc(shortName(nameOf(id)))}</span><b class="num">${fN(formOf2(id))}</b></div>`).join("")}</div>`:"<div></div>"}
    ${cap(k)&&T.includes(cap(k))?`<div class="small"><span class="capi">C</span>${esc(nameOf(cap(k)))}</div>`:"<div></div>"}</div>`};
  const pk="pv_"+m.id,open=S.f[pk];const fav=pA===50?"Denk maç":`Favori ${esc(TEAM[pA>50?"A":"B"])} · %${Math.max(pA,100-pA)}`;
  if(!open)return `<button class="card pvc" data-act="tog" data-k="${pk}"><span><span class="eyebrow">Maç önü raporu</span><b>${fav}</b></span><span class="pvx">Aç ▾</span></button>`;
  return `<section class="card"><button class="pvc in" data-act="tog" data-k="${pk}"><span><span class="eyebrow">Maç önü raporu</span><b>${fav}</b></span><span class="pvx">Kapat ▴</span></button>
    ${strengthHtml(A,B,pad7(lineupOf(m,"A"),A),posArr(m,"A"),pad7(lineupOf(m,"B"),B),posArr(m,"B"))}
    <div class="pvbar"><span class="num">%${pA}</span><span class="bar2"><i style="width:${pA}%"></i></span><span class="num">%${100-pA}</span></div>
    <p class="muted small" style="margin-top:-6px;text-align:center">Kağıt üstünde ${pA===50?"iki takım denk":"favori "+esc(TEAM[pA>50?"A":"B"])} · reyting ortalamasına göre</p>
    <div class="pvg">${col("A",A)}${col("B",B)}</div>
    ${streaks.length?`<div class="small"><span class="eyebrow">Seriler</span>${streaks.map(id=>`<div>${S.stats[id].streak.hot?"🔥":"❄️"} ${esc(shortName(nameOf(id)))} · ${esc(S.stats[id].streak.t)}</div>`).join("")}</div>`:""}
    </section>`}
function previewText(m,avA,avB,pA,chem,key,inForm,streaks,recent){const fld=S.settings.field_name;const d=parseYmd(m.date);
  let t=`⚽ MAÇ ÖNÜ · ${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]} ${m.time||""}${fld?" · "+fld:""}\n\n${TEAM.A} (${avA}) vs ${TEAM.B} (${avB})\nKağıt üstünde: %${pA} – %${100-pA}\n`;
  for(const k of["A","B"]){const T=k==="A"?m.team_a:m.team_b;const kp=key(T);t+=`\n${TEAM[k]}: ${T.map(id=>shortName(nameOf(id))).join(", ")}\n`;const rc=recent(T);if(rc)t+=`Son maçları: ${rc.G}G ${rc.B}B ${rc.M}M\n`;const ch=chem(T);if(ch)t+=`Takım kimyası: %${ch.p}\n`;if(kp)t+=`Kilit oyuncu: ${nameOf(kp)}\n`;const f=inForm(T);if(f.length)t+=`Formda: ${f.map(id=>shortName(nameOf(id))).join(", ")}\n`}
  if(streaks.length)t+=`\n`+streaks.map(id=>`${S.stats[id].streak.hot?"🔥":"❄️"} ${shortName(nameOf(id))}: ${S.stats[id].streak.t}`).join("\n")+`\n`;
  t+=`\nKadro ve kartlar: ${location.origin+location.pathname}`;return t}

/* ================= Kartlar ================= */
const oyTabs=v=>`<div class="zhap oyt2" role="tablist" aria-label="Lig">${[["lig","Puan"],["gecmis","Fikstür"],...(kupaNav()?[["kupa","Kupa"]]:[]),...(S.fol?[]:[["sezon","İstatistik"]])].map(([k,l])=>`<button data-act="tab" data-tab="${k}" role="tab" aria-selected="${v===k}" class="${v===k?"on":""}">${l}</button>`).join("")}</div>`;
/* 3B · Kartlar: arama, sıralama (Reyting · Son maç ▲▼ · Ad), grup süzgeci, 3 sütun FC kart ızgarası */
function kartListe(){const sort=S.f.sort||"ovr";const flt=S.filter;const sq=S.f.sqMode?"all":(S.f.sq||"as");const q=(S.f.kq||"").trim().toLocaleLowerCase("tr");
  let ps=S.players.filter(p=>(sq==="all"||(sq==="yedek"?!!p.yedek:!p.yedek))&&(flt==="all"||flt==="as"||flt==="yedek"||!flt||GROUP_POS[cardGrp(p)]===flt)&&(!q||p.name.toLocaleLowerCase("tr").includes(q)));
  const ld=p=>S.stats[p.id]?.lastD||0;
  return [...ps].sort((a,b)=>sort==="mv"?mvOf(b.id)-mvOf(a.id)||genOf(b.id)-genOf(a.id):sort==="isim"?a.name.localeCompare(b.name,"tr"):sort==="son"?ld(b)-ld(a)||genOf(b.id)-genOf(a.id):sort==="sona"?ld(a)-ld(b)||genOf(b.id)-genOf(a.id):sort==="form"?(S.stats[b.id]?.form??-1)-(S.stats[a.id]?.form??-1)||genOf(b.id)-genOf(a.id):genOf(b.id)-genOf(a.id))}
function kartGrid(){const ps=kartListe();if(!ps.length)return zBos(zIc("kart",28),S.players.length?(S.f.kq?"Oyuncu bulunamadı":"Bu grupta oyuncu yok"):"Kadro boş",S.admin&&!S.players.length?zDug("Oyuncu ekle","addSheet"):"");
  // 3B (17 Aralık, Mihraç): Kartlar liste olarak
  return `<section class="zkl">${ps.map((p,i)=>{const st=stOf(p);const sx=S.stats[p.id]||{};const r=Math.floor(+ovrOf(p.id)||0);const e=eposOf(p);const ds=sx.games?sx.lastD:null;const mv=typeof mvOf==="function"?mvOf(p.id):null;
    const alt=[EPOS[e]?EPOS[e][1]:e,p.yedek?"Yedek":"",st!=="hazir"&&STATUS[st]?STATUS[st].label:""].filter(Boolean).join(" · ");
    return `<button class="zkl-r${S.me===p.id?" me":""}${UNAVAIL.includes(st)?" out":""}" data-act="open" data-id="${esc(p.id)}" aria-label="${esc(p.name)}, reyting ${r}"><span class="zkl-n num">${i+1}</span>${zAv(p,44)}<span class="zkl-t"><b>${esc(p.name)}</b><small>${esc(alt)}</small></span>${ds!=null&&ds!==0?`<span class="zkl-d num ${ds>0?"up":"dn"}">${ds>0?"▲":"▼"}${fA(ds)}</span>`:""}<span class="zkl-o num fc-${fcSev(r)}">${r}</span></button>`}).join("")}</section>`}
function viewKartlar(){
  const sort=S.f.sort||"ovr";const flt=S.filter;
  const sq=S.f.sqMode?"all":(S.f.sq||"as");const nAs=S.players.filter(p=>!p.yedek).length,nYd=S.players.length-nAs;
  const fv=!flt||flt==="as"||flt==="yedek"?"all":flt;
  let h="";S.f.kq="";// 3B: Kartlar'da arama yok (Mihraç, 17 Aralık)
  h+=zHap([["all","Hepsi"],["Kaleci","Kaleci"],["Defans","Savunma"],["Orta saha","Oyun kurucu"],["Forvet","Hücum"]],fv,"filter");
  const sn=sort==="son"||sort==="sona";
  h+=`<div class="zsr"><span class="zsr-l">Sırala</span><div class="zhap">${[["ovr","Reyting"],[sort==="son"?"sona":"son",`Son maç ${sort==="son"?"▼":sort==="sona"?"▲":"▲▼"}`],["isim","Ad"]].map(([k,l])=>{const on=k===sort||(sn&&(k==="son"||k==="sona"));return `<button class="${on?"on":""}" aria-pressed="${on}" data-act="ksort" data-v="${k}">${l}</button>`}).join("")}</div>
    <span class="kmw"><button class="mzib${sq!=="as"?" dot":""}" data-act="kmenu" aria-label="Kadro ${S.admin?"ve yönetici ":""}seçenekleri" aria-haspopup="menu" aria-expanded="${!!S.f.kmenu}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button>${S.f.kmenu?`<button class="kmx" data-act="kmenu" aria-label="Menüyü kapat" tabindex="-1"></button><div class="kmenu" role="menu">
      <span class="kml">Kadro</span><div class="kpills">${[["as","As",nAs],["yedek","Yedek",nYd],["all","Tümü",nAs+nYd]].map(([k,l,n])=>`<button data-act="sqf" data-v="${k}" class="${sq===k?"on":""}" aria-pressed="${sq===k}">${l}<small class="num">${n}</small></button>`).join("")}</div>
      <span class="kml">Diğer sıralama</span><div class="kpills">${[["mv","Değer"],["form","Form"]].map(([k,l])=>`<button data-act="ksort" data-v="${k}" class="${sort===k?"on":""}" aria-pressed="${sort===k}">${l}</button>`).join("")}</div>
      ${S.admin?`<div class="kma"><span class="kml">Yönetici</span>${[["sqMode","yelek","pink","As / Yedek seç","Kadroyu tek ekranda düzenle"],["addSheet","kisi","green","Oyuncu ekle","Yeni oyuncu kartı aç"],...(S.all.some(p=>p.archived&&!p.guest)?[["archList","kart","lila","Çıkarılan oyuncular","Geri almak için"]]:[])].map(([a,ic,c,l,d])=>`<button role="menuitem" data-act="${a}"><span class="kmi">${dIcon(ic,c,22)}</span><span class="kmt"><b>${l}</b><small>${d}</small></span><i>${CHVR}</i></button>`).join("")}</div>`:""}</div>`:""}</span></div>`;
  const ps=kartListe();
  if(S.admin&&S.f.sqMode)h+=`<div class="sqbar"><span><b>As / Yedek seçiliyor</b><small>${nAs} as · ${nYd} yedek</small></span><button class="btn sm primary" data-act="sqMode">Bitti</button></div>`;
  if(S.admin&&S.f.sqMode)return h+(ps.length?`<section class="card" style="gap:0">${ps.map(p=>`<div class="sqrow">${avatar(p)}<span class="sqn"><b>${esc(p.name)}</b><span class="muted small">${posOf(p)} · ${ovrOf(p.id)}</span></span><div class="vtog" role="group" aria-label="${esc(p.name)} kadro"><button data-act="setSq" data-id="${esc(p.id)}" data-v="" class="${p.yedek?"":"on"}" aria-pressed="${!p.yedek}">As</button><button data-act="setSq" data-id="${esc(p.id)}" data-v="1" class="${p.yedek?"on":""}" aria-pressed="${!!p.yedek}">Yedek</button></div></div>`).join("")}</section>`:"");
  return h+`<div id="kartG">${kartGrid()}</div>`;
}
function mzRow(p,rk){const s=S.stats[p.id]||{ovr:baseOf(p),lastD:0};const st=stOf(p);const o=s.ovr;const ph=photoOf(p.id);const x=STATUS[st];
  const tr=s.lastD>0?`<span class="mzpl-tr up">▲${fA(s.lastD)}</span>`:s.lastD<0?`<span class="mzpl-tr dn">▼${fA(s.lastD)}</span>`:"";
  const srt=S.f.sort;const sub=srt==="mv"?`<span class="mzpl-mv">${fM(mvOf(p.id))}</span>${ageOf(p)!=null?`<span class="mzpl-t">${ageOf(p)} yaş</span>`:""}`:srt==="form"?formNotes(s):`${kondChip(p.id)}<span class="mzpl-t">${CG_AD[cardGrp(p)]}</span>${p.guest?"":p.yedek?'<span class="mzpl-t yd">Yedek</span>':""}`;
  return `<button class="mzpl-r${UNAVAIL.includes(st)?" out":""}${S.me===p.id?" me":""}" data-act="open" data-id="${esc(p.id)}" aria-label="${esc(p.name)}, reyting ${o}, ${posOf(p)}"><span class="mzpl-k num">${rk}</span>${zAvC(p,"mzpl-p")}
    <span class="mzpl-x"><b>${esc(p.name)}</b><span class="mzpl-s">${sub}${st!=="hazir"&&x?`<span class="mzpl-t st">${x.flag} ${esc(x.label)}</span>`:""}</span></span><span class="mzpl-o"><b class="num ${tierOf(o)}">${o}</b>${tr}</span></button>`}
function mzCard(p){const s=S.stats[p.id]||{};const o=s.ovr??baseOf(p);const ph=photoOf(p.id);const st=stOf(p);
  return `<button class="mzc ${tierOf(o)}${UNAVAIL.includes(st)?" out":""}${S.me===p.id?" me":""}" data-act="open" data-id="${esc(p.id)}" aria-label="${esc(p.name)}, reyting ${o}, ${posOf(p)}"><span class="mzc-o"><b class="num">${o}</b><small>${CG_K[cardGrp(p)]}</small></span>${ph?`<img src="${esc(ph)}" alt="">`:`<span class="mzc-sil">${SIL}</span>`}<span class="mzc-n">${esc(shortName(p.name))}</span>${p.yedek?'<i class="mzc-y" title="Yedek kadro">Y</i>':""}${st!=="hazir"&&STATUS[st]?`<i class="mzc-st">${STATUS[st].flag}</i>`:""}</button>`}
const vcls=v=>v>=80?"v8":v>=70?"v7":v>=60?"v6":"v5";
function formNotes(s){const L=(s.hist||[]).filter(x=>x.kind==="oynadi"&&x.r&&x.r.pts!=null).slice(-5);
  return L.length?`<span class="fnts" aria-label="Son ${L.length} maç notu">${L.map(x=>`<i class="f${noteCls(x.r.pts)}">${fN(x.r.pts)}</i>`).join("")}</span>`:'<span class="muted small">Henüz maç yok</span>'}
function listRow(p,rk){
  const s=S.stats[p.id]||{ovr:baseOf(p),attrs:p.attrs||{},lastD:0};const st=stOf(p);const o=s.ovr;const ph=photoOf(p.id);const x=STATUS[st];
  const tr=s.lastD>0?`<span class="trend up">▲${fA(s.lastD)}</span>`:s.lastD<0?`<span class="trend down">▼${fA(s.lastD)}</span>`:"";
  const flag=st!=="hazir"?`<span class="lflag ${x.cls==="bad"?"":x.cls}">${x.flag}</span>`:"";
  return `<button class="lrow${UNAVAIL.includes(st)?" out":""}${S.me===p.id?" me":""}" data-act="open" data-id="${esc(p.id)}" aria-label="${esc(p.name)}, reyting ${o}, ${eposOf(p)}">
    <span class="lth ${tierOf(o)}">${ph?`<img src="${esc(ph)}" alt="">`:SIL}</span>
    <span class="lmid"><span class="lhd"><span class="rk">${rk}</span><span class="ln">${esc(p.name)}</span></span>
      <span class="lsub">${S.f.sort==="mv"&&S.tab==="kartlar"?`<span class="mvt">${fM(mvOf(p.id))}</span>${ageOf(p)!=null?`<span class="muted small">${ageOf(p)} yaş</span>`:""}`:S.f.sort==="form"&&S.tab==="kartlar"?formNotes(s):`${kondChip(p.id)}<span class="pchip">${CG_AD[cardGrp(p)]}</span>${p.guest?"":p.yedek?'<span class="pchip sqc">Yedek</span>':'<span class="pchip sqa">As</span>'}`}${flag}</span></span>
    <span class="lr"><b class="num ${vcls(o)}">${o}</b>${tr}</span></button>`;
}

function sqSelect(id,bind,val){return `<label class="f" for="${id}">Kadro<select id="${id}" data-bind="${bind}"><option value=""${val?"":" selected"}>As kadro</option><option value="1"${val?" selected":""}>Yedek kadro</option></select></label>`}
function posSelect(id,bind,val,none,skip){
  return `<select id="${id}" data-bind="${bind}">${none?`<option value=""${!val?" selected":""}>Yok</option>`:""}${Object.entries(GROUP_POS).map(([r,l])=>{const ks=EPOS_KEYS.filter(k=>EPOS[k][0]===r&&k!==skip);return ks.length?`<optgroup label="${l}">${ks.map(k=>`<option value="${k}"${val===k?" selected":""}>${k} · ${EPOS[k][1]}</option>`).join("")}</optgroup>`:""}).join("")}</select>`}
function chText(ch){if(!ch||!ch.length)return"";return ch.map(([k,v,c])=>v?`${esc(SUBN[k]||k)} ${fD(v)}`:`${esc(SUBN[k]||k)} ${c==="tavan"?"zirvede":"dipte"}`).join(" · ")}
function attrDetail(p){const a=p.attrs||{};const s=S.stats[p.id]||{};const cur=s.cur||{};
  return `<div><h3>Özellik detayları</h3><div class="attrs-grp ro" style="margin-top:8px">${attrSet(p.pos).map(([k,l,full,subs])=>{const mv=s.attrs?.[k]??mainVal(a,k,p.pos);const md=s.attrD?.[k]||0;
    return `<div class="ag"><div class="agh"><b>${l}</b><span>${full}</span><b class="num agv ${vcls(mv)}">${mv}</b>${md?`<span class="adt ${md>0?"up":"dn"}">${md>0?"+":""}${md}</span>`:""}</div>${subs.map(([sk,sl])=>{const b=subVal(a,k,sk);const c=cur[k+"_"+sk]??b;const v=Math.round(c);const dd=Math.round((c-b)*10)/10;
      return `<div class="sr2"><span>${sl}</span><i style="--w:${v}%"></i><b class="num ${vcls(v)}">${v}${Math.abs(dd)>=.5?`<small class="adt ${dd>0?"up":"dn"}">${fD(dd)}</small>`:""}</b></div>`}).join("")}</div>`}).join("")}</div>
    </div>`}
function attrInputs(prefix,pos,attrs){const AS=attrSet(pos);const cur=AS.some(x=>x[0]===S.f.agT)?S.f.agT:AS[0][0];
  return `<div class="at-g">${AS.map(([k,l])=>`<button data-act="agTab" data-v="${k}" class="${k===cur?"on":""}"><b class="num" id="${prefix}_m_${k}">${mainVal(attrs,k,pos)}</b><span>${l}</span></button>`).join("")}</div>
  <div class="at-l">${AS.filter(x=>x[0]===cur).map(([k,l,full,subs])=>`<span class="at-t">${full}</span>`+subs.map(([sk,sl])=>{const v=subVal(attrs,k,sk);const kk=k+"_"+sk;
    return `<div class="at-r"><label for="${prefix}_${kk}">${sl}</label><button data-act="atStep" data-p="${prefix}" data-k="${kk}" data-d="-1" aria-label="${sl} azalt">−</button><input id="${prefix}_${kk}" type="number" min="30" max="95" inputmode="numeric" data-attr="${prefix}" data-k="${kk}" value="${v}"><button data-act="atStep" data-p="${prefix}" data-k="${kk}" data-d="1" aria-label="${sl} artır">+</button><span class="at-b"><i data-attrbar="${prefix}" data-k="${kk}" style="width:${Math.round((v-30)/65*100)}%"></i></span></div>`}).join("")).join("")}</div>`;
}
function sheetAdd(){
  if(!S.admin)return"";const f=S.f.ap||(S.f.ap={name:"",pos:"Orta saha",epos:"MO",alt:"",yedek:"",attrs:{}});
  return `<div class="ch"><h2>Oyuncu ekle</h2><button class="btn sm" data-act="close">Kapat</button></div><form data-form="addPlayer" style="display:grid;gap:14px">
    <label class="f" for="apName">Ad soyad<input id="apName" type="text" data-bind="ap.name" value="${esc(f.name)}" required maxlength="40" autocomplete="off"></label>
    <label class="f" for="apAge">Yaş<input id="apAge" type="number" inputmode="numeric" min="13" max="80" data-bind="ap.age" value="${esc(f.age||"")}" placeholder="–"></label>
    
    <div class="grid2"><label class="f" for="apPos">Mevki${posSelect("apPos","ap.epos",f.epos)}</label><label class="f" for="apAlt">Alternatif mevki${posSelect("apAlt","ap.alt",f.alt,true,f.epos)}</label></div>
    ${sqSelect("apSq","ap.yedek",f.yedek)}
    ${attrInputs("ap",f.pos,f.attrs)}
    <span class="muted small">Başlangıç reytingi: <b class="num" id="ap_ovr" style="color:var(--ink);font-size:1.1rem">${baseOf({pos:f.pos,epos:f.epos,attrs:f.attrs})}</b></span>
    <button class="btn primary block" type="submit">${ICON.plus} Kadroya ekle</button></form>`;
}
const LIG_SVG=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 3M17 6h3a3 3 0 0 1-3 3M12 13v4M8 20h8M9.5 17h5"/></svg>`;
const LOCK_SVG=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
/* Ben: Takım (yönetici) ve Ayarlar kartları; kartı bağlı olsun olmasın aynı düzen */
function benAlt(){let h="";const IC=x=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${x}</svg>`;
  const B=(act,t,ex)=>`<button class="thk-c" data-act="${act}" ${ex||""}>${t}</button>`;
  if(S.admin){const pend=(S.memList||[]).filter(m=>m.status==="bekliyor").length,okN=(S.memList||[]).filter(m=>m.status==="onayli").length;if(!S.memList&&S.mem?.role==="yonetici")memLoad();
    h+=th1Kart("thP",IC('<circle cx="9" cy="9" r="3.500"/><circle cx="17" cy="10" r="2.500"/><path d="M3 20a6 6 0 0 1 12 0M15 20a4.500 4.500 0 0 1 6-4"/>'),"Takım",pend?pend+" katılma isteği":"Yönetici",[["Üye",S.memList?okN:"–"],["Sezon",`${seasonCount(curYr())}/${sLen()} maç`]],B("setp","Yönet",`data-v="takimy"`),pend?pend+" katılma isteği bekliyor":`${S.memList?okN+" üye · ":""}${seasonCount(curYr())}/${sLen()} maç`)}
  {const vv=/^\d{12}$/.test(APP_V)?"Sürüm "+APP_V.slice(4,6)+"."+APP_V.slice(2,4):"Uygulama";
    h+=th1Kart("thN",IC('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>'),"Ayarlar",vv,[["Bildirim",PUSH.st==="acik"?"Açık":"Kapalı"],["Hesap",S.session?"Bağlı":"Giriş yok"]],B("setp","Ayarlar",`data-v="ayar"`),`Bildirim ${PUSH.st==="acik"?"açık":"kapalı"} · ${vv}`)}
  return h}
function viewBen(){const k=S.f.setp||"";if(k)return setSub(k);return (S.session?memCard():"")+zBen()}
const isOwner=()=>!!(S.session&&S.session.user&&S.session.user.id==="d8bac3ce-40c8-4ef7-babe-0732872cd273");
// geri tuşu / geri kaydırma: açık pencereyi ya da alt ekranı kapatır
function shHist(){try{const on=!!S.sheet||!!S.view||S.tab==="oyun";const st=!!(history.state&&history.state.sh);if(shHist.b)return;
  if(on&&!st)history.pushState({sh:1},"");else if(!on&&st){shHist.b=1;shHist.t=Date.now();history.back();setTimeout(()=>{shHist.b=0},500)}}catch(_){}}
// içerik kısalınca kaydırma yeri korunsun diye eklenen boşluk, kullanıcı yukarı kaydırdıkça kırpılır: sayfa son içerikte biter
addEventListener("scroll",()=>{const v=document.getElementById("view");if(!v||!v.style.paddingBottom)return;const ex=document.documentElement.scrollHeight-(scrollY+innerHeight);if(ex<=0)return;
  const pb=parseFloat(v.style.paddingBottom)||0,b0=+v.dataset.pb0||0;const nw=pb-ex;if(nw<=b0)v.style.paddingBottom="";else v.style.paddingBottom=Math.round(nw)+"px"},{passive:true});
addEventListener("popstate",()=>{if(shHist.b){shHist.b=0;try{const w="#"+S.tab;if(location.hash!==w&&TABS.some(x=>x[0]===S.tab))history.replaceState(null,"",location.pathname+location.search+w)}catch(_){}return}
  if(S.sheet){const c=document.querySelector('#modal [data-act="close"]');if(c)c.click();else shHist()}
  else if(S.tab==="oyun"){const c=document.querySelector('.gpg [data-act="duBack"]');if(c)c.click();else pgBack()}
  else if(S.view){const c=document.querySelector('[data-act="back"]');if(c)c.click();else{S.view=null;render(true)}}});

function verTxt(){const v=APP_V;if(!/^\d{12}$/.test(v))return"";const d=new Date(Date.UTC(2000+ +v.slice(0,2),+v.slice(2,4)-1,+v.slice(4,6),+v.slice(6,8),+v.slice(8,10)));const p=n=>String(n).padStart(2,"0");return `<p class="vtx">Sürüm ${p(d.getDate())}.${p(d.getMonth()+1)} ${p(d.getHours())}:${p(d.getMinutes())}</p>`}
function _viewBen(){const p=P(S.me);if(!p)return `<section class="card"><div class="empty emp2">${empIc("kisi","lila")}<h3>Kim olduğunu seç</h3><p>Kendi kartını, formunu ve maçlarını görmek için oyuncunu seç.</p><button class="btn primary" data-act="meSheet">Kimsin?</button></div></section>`;
  const s=S.stats[p.id]||{};const o=s.ovr??baseOf(p);const ph=photoOf(p.id);
  const yr=curYr();const F=fin().filter(m=>+m.season===+yr);let n=0,g=0,a=0;
  for(const m of F){const r=S.mInfo[m.id]?.pts?.[p.id];if(!r)continue;n++;g+=r.g||0;a+=r.a||0}
  const L=F.length?ligTable(F):[];const li=L.findIndex(x=>x.id===p.id);
  const gear='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
  const stK=stOf(p);
  const IC=x=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${x}</svg>`;
  const B=(act,t,ex)=>`<button class="thk-c" data-act="${act}" ${ex||""}>${t}</button>`;const pos=EPOS[eposOf(p)]?.[1]||eposOf(p);
  let h=`<section class="mzh benh" data-act="open" data-id="${esc(p.id)}" role="button" tabindex="0">${p.yedek?`<div class="mzg"><span>Yedek</span></div>`:""}<div class="mzh-vs"><span class="mzh-t tA benh-t">${avatar(p)}<b style="font-size:${benFs(shortName(p.name))}">${esc(shortName(p.name))}</b><i class="benh-k">Kartım ${CHVR}</i></span></div></section>`;
  if(S.session&&isMember()){const om=openMatch();const kd=!om?"Maç yok":om.state==="kayit"?((om.rsvp||{})[p.id]==="g"?"Kadrodasın":"Belli değil"):plAll(om).includes(p.id)?"Kadrodasın":"Kadroda yoksun";const sl=esc((STATUS[stK]||{}).label||"Hazır");
    h+=th1Kart("",IC('<path d="m5 12 4.5 4.500L19 7"/>'),"Bu hafta durumum",sl,[["Durum",sl],["Kadro",kd]],B("tog",S.f.benSt?"Kapat":"Değiştir",`data-k="benSt" aria-expanded="${!!S.f.benSt}"`));
    if(S.f.benSt){const bs=S.f.bst&&S.f.bst.type?S.f.bst:(S.f.bst={type:stK,until:(p.status&&p.status.until)||"",note:(p.status&&p.status.note)||""});const pk=bs.type;
      h+=`<section class="card bdr"><div class="bdr-g">${[["hazir","Hazır"],["sakat","Sakat"],["hasta","Hasta"],["izinli","İzinde"]].map(([k,l])=>`<button class="${pk===k?"on":""}" data-act="myStatus" data-v="${k}" aria-pressed="${pk===k}">${l}</button>`).join("")}</div>
        ${pk!=="hazir"?`<div class="grid2"><label class="f" for="bstU">Tahmini dönüş<input id="bstU" type="date" data-bind="bst.until" value="${esc(bs.until||"")}"></label><label class="f" for="bstN">Not<input id="bstN" type="text" maxlength="60" data-bind="bst.note" value="${esc(bs.note||"")}" placeholder="Örn. ayak bileği"></label></div><button class="btn primary block" data-act="myStatusSave">Kaydet</button>`:""}
        <small>Yönetici kadroyu kurarken bunu görür.</small></section>`}}
  h+=benAlt();
  if(!s.games)h+=`<p class="mzhint">İlk maçına çık, kartın uyanır. Notların, formun ve rozetlerin burada birikir.</p>`;
  const it=(c,i,t,sub,act,extra)=>`<button class="mzmi" data-act="${act}" ${extra||""}><span class="mzmi-i dit" style="background:${c}22">${dIcon(i,c,26)}</span><span class="mzmi-t">${t}</span><span class="mzmi-s">${sub||""}</span><span class="mzmi-c" aria-hidden="true">›</span></button>`;
  h+=`<div class="mzmn">${(!isMember()||S.admin)?it("#A9B8AD","degis","Oyuncuyu değiştir","","meSheet",""):""}</div>`;
  return h}
const trq=t=>String(t||"").toLocaleLowerCase("tr").replace(/[çğıöşü]/g,c=>({ç:"c",ğ:"g",ı:"i",ö:"o",ş:"s",ü:"u"})[c]);
function sheetMe(){
  const ps=[...S.players].sort((a,b)=>a.name.localeCompare(b.name,"tr"));
  const head=`<div class="ch"><h2>Sen kimsin?</h2><button class="mzic" data-act="close" aria-label="Kapat">${ICON.x}</button></div>`;
  if(!ps.length)return head+zBlok("gri",`<b class="zk-b">Henüz oyuncu yok</b>`);
  const om=openMatch(),rs=om?.rsvp||{};const lastId=S.me||LS.get("y_me_last")||"";const used=new Set();const pg=S.f.mePos||"";
  const row=p=>{used.add(p.id);const g=cardGrp(p);
    return `<button class="zcp mer${p.id===S.me?" on":""}" data-act="pickMe" data-id="${esc(p.id)}" data-q="${esc(trq(p.name))}" data-g="${g}"${pg&&pg!==g?" hidden":""}>${zAv(p,28)}<span>${esc(shortName(p.name))}</span></button>`};
  const sec=(l,arr)=>arr.length?`<div class="mes">${l?`<b class="hz-gb">${l}</b>`:""}<div class="zcip hz-cip">${arr.map(row).join("")}</div></div>`:"";
  let h=head;const lp=lastId&&P(lastId);
  if(S.me&&lp){used.add(lp.id);h+=`<section class="zliste">${zSatir({ic:zAv(lp,40),t:esc(lp.name),alt:"Şu an sen",sag:zDug("Çıkış","pickMe",' data-id=""',"gri")})}</section>`}
  h+=`<input id="meQ" class="hz-ara" type="search" placeholder="İsmini yaz" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="İsmini ara">
    <div class="mepos">${zHap([["","Tümü"],["KL","Kaleci"],["DF","Savunma"],["OS","Orta saha"],["FV","Hücum"]],pg,"mePos")}</div><div id="meL" class="zk hz-me">`;
  if(!(S.me&&lp)&&lp)h+=sec("Bu cihazda son",[lp]);
  if(om)h+=sec("Bu hafta gelenler",ps.filter(p=>rs[p.id]==="g"&&!used.has(p.id)));
  const rest=ps.filter(p=>!used.has(p.id));h+=sec(om?"Diğerleri":"",rest);
  h+=`<p class="hz-p mee" hidden>Bu isimde oyuncu yok.</p></div>`;
  return h}
function meFilter(q){q=trq((q||"").trim());const L=$("#meL");if(!L)return;{const sh=document.querySelector("#modal .sheet");if(sh&&!sh.style.minHeight)sh.style.minHeight=sh.offsetHeight+"px"}let any=0;const pg=S.f.mePos||"";
  L.querySelectorAll(".mes").forEach(sc=>{let n=0;sc.querySelectorAll(".mer").forEach(b=>{const ok=(!q||b.dataset.q.includes(q)||b.dataset.q.split(" ").some(w=>w.startsWith(q)))&&(!pg||b.dataset.g===pg);b.hidden=!ok;if(ok)n++});sc.hidden=!n;any+=n});
  const e=L.querySelector(".mee");if(e)e.hidden=!!any}
function rtHist(s){const h=(s.hist||[]).filter(x=>x.kind==="oynadi"&&x.gx!=null);if(!h.length)return"";
  const arr=[s.baseX??s.base,...h.map(x=>x.gx)];const lab=["Başl.",...h.map(x=>fmtShort(x.m.date))];
  const W=260,H=86,pad=16,mn=Math.min(...arr)-.4,mx=Math.max(...arr)+.4;const X=i=>arr.length<2?W/2:pad+i*(W-2*pad)/(arr.length-1),Y=v=>10+(mx-v)/(mx-mn)*(H-36);
  const d=arr.map((v,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1)).join(" ");const dx=arr[arr.length-1]-arr[0];const dO=Math.round(dx*10)/10;const c=dx>.05?"var(--ok)":dx<-.05?"var(--bad)":"var(--acc)";
  return `<div class="rth"><div class="rthh"><span class="eyebrow">Reyting geçmişi</span><b class="num">${f1(arr[0])} → ${f1(arr[arr.length-1])}${dO?` <small style="color:${c}">${dO>0?"▲":"▼"}${f1(Math.abs(dO))}</small>`:""}</b></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Reyting geçmişi: başlangıç ${f1(arr[0])}, şimdi ${f1(arr[arr.length-1])}"><line x1="${pad}" x2="${W-pad}" y1="${Y(arr[0]).toFixed(1)}" y2="${Y(arr[0]).toFixed(1)}" stroke="var(--line2)" stroke-dasharray="3 4"/>
    <path d="${d}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    ${arr.map((v,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${i===arr.length-1?4.5:3}" fill="${i===arr.length-1?c:"var(--bg2)"}" stroke="${c}" stroke-width="2"/>`).join("")}
    ${arr.length<=7?lab.map((l,i)=>`<text x="${X(i).toFixed(1)}" y="${H-4}" text-anchor="${i===0&&arr.length>1?"start":i===arr.length-1&&arr.length>1?"end":"middle"}" class="rtl">${esc(l)}</text>`).join(""):""}</svg></div>`}
function profStats(p,s,noHead){const g=s.games||0,W=s.W||0,D=s.D||0,L=s.L||0;const cap=fin().filter(m=>m.cap_a===p.id||m.cap_b===p.id).length;const dO=(s.ovr||0)-(s.base||0);
  const seg=(n,c,l)=>n?`<i class="${c}" style="flex:${n}" title="${l} ${n}"></i>`:"";
  return `<div class="pst">
    ${noHead?"":`<div class="psh"><div><span>Reyting</span><b class="num">${s.ovr||"–"}</b><small>${dO?`<em class="${dO>0?"up":"dn"}">${dO>0?"▲":"▼"}${Math.abs(dO)}</em> · ilk ${s.base}`:"ilk "+(s.base??"–")}</small></div>
      <div><span>Ort. not</span><b class="num ${s.avgPts!=null?noteCls(s.avgPts):""}">${fN(s.avgPts)}</b><small>${s.bestM?"en iyi "+fN(s.bestM.pts):"henüz yok"}</small></div>
      <div><span>Maç</span><b class="num">${g}</b><small>${s.att!=null?"%"+Math.round(s.att*100)+" geldi":"–"}</small></div></div>`}
    ${g?`<div class="pwl2"><div class="pwlh"><span><b class="w">${W}</b> G · <b>${D}</b> B · <b class="l">${L}</b> M</span><span class="muted">kazanma %${Math.round(W/g*100)}</span></div><div class="pbar">${seg(W,"w","Galibiyet")}${seg(D,"d","Beraberlik")}${seg(L,"l","Mağlubiyet")}</div></div>`:""}
    <div class="pmini">${[["⚽","Gol",s.goals||0],["👟","Asist",s.ast||0],["★","Maçın Adamı",s.motm||0],["©","Kaptanlık",cap]].map(([i,l,v])=>`<div><i>${i}</i><b class="num">${v}</b><span>${l}</span></div>`).join("")}</div></div>`}
function attrBars(p,s){const A=s.attrs||p.attrs||{};return `<section class="abars"><h3>Özellikler</h3>${attrSet(p.pos).map(([k,l,full])=>{const v=+A[k]||0;const d=s.attrD?.[k]||0;
    return `<div class="abr"><span>${esc(full||l)}</span><b class="num">${v||"–"}${d?`<i class="${d>0?"up":"dn"}">${d>0?"▲":"▼"}</i>`:""}</b><span class="abt"><i style="width:${Math.max(0,Math.min(100,(v-30)/65*100))}%" class="${v>=80?"hi":v>=70?"md":"lo"}"></i></span></div>`}).join("")}</section>`}
function pSeason(id){const F=fin().filter(inYr);const y={games:0,g:0,a:0,W:0,D:0,L:0,pts:0,best:0,motm:0,totw:0,fiy:0,klG:0,klC:0};
  for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;const r=inf.pts?.[id];if(r){y.games++;y.g+=r.g;y.a+=r.a;y.pts+=r.pts;y[r.res==="G"?"W":r.res==="B"?"D":"L"]++;if(r.pts>y.best)y.best=r.pts;if(r.role==="KL"){y.klG++;y.klC+=r.op}}
    if(inf.motm===id)y.motm++;if(inf.fiy===id)y.fiy++;if((inf.totw||[]).includes(id))y.totw++}return y}
function pSeasonHtml(p){const y=pSeason(p.id);const g=y.games;
  const head=`<div class="pssh"><h3>Sezon istatistikleri</h3>${yrSel()}</div>`;if(!g)return `<section class="pss">${head}<p class="muted small">Bu sezon maç yok.</p></section>`;
  const seg=(n,c)=>n?`<i class="${c}" style="flex:${n}"></i>`:"";
  const k4=[["Gol",y.g],["Asist",y.a],["Maçın adamı",y.motm],["Haftanın takımı",y.totw]].map(([l,v])=>`<div class="${v?"":"z"}"><b class="num">${v}</b><small>${l}</small></div>`).join("");
  const ex=[y.klG?`Kalede ${y.klG} maç · maç başı ${fN(y.klC/y.klG)} gol yedi`:"",y.fiy?`Fiyasko ${y.fiy} kez`:""].filter(Boolean);
  // not grafiği
  const N=fin().filter(inYr).sort((a,b)=>matchTs(a)-matchTs(b)).map(m=>{const r=S.mInfo[m.id]?.pts?.[p.id];return r?{m,v:r.pts}:null}).filter(Boolean);
  let chart="";if(N.length){const W=210,H=64,lo=Math.min(5,...N.map(x=>x.v)),hi=Math.max(9,...N.map(x=>x.v));const X=i=>N.length<2?W/2:14+i*(W-28)/(N.length-1),Y=v=>H-12-(v-lo)/(hi-lo)*(H-26);
    const bi=N.reduce((b,x,i)=>x.v>N[b].v?i:b,0),av=y.pts/g;
    chart=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Maç notları: ${N.map(x=>fN(x.v)).join(", ")}"><line x1="0" x2="${W}" y1="${Y(av).toFixed(1)}" y2="${Y(av).toFixed(1)}" stroke="#E7E2EC" stroke-dasharray="3 4"/>${N.length>1?`<polyline points="${N.map((x,i)=>X(i).toFixed(1)+","+Y(x.v).toFixed(1)).join(" ")}" fill="none" stroke="#0B5C33" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`:""}${N.map((x,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="${i===bi?5:3.5}" fill="${i===bi?"#0B5C33":"#fff"}" stroke="#0B5C33" stroke-width="2"/>`).join("")}<text x="${Math.min(W-30,Math.max(30,X(bi))).toFixed(1)}" y="${Math.max(9,Y(N[bi].v)-8).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#37003C">${fmtShort(N[bi].m.date)} · ${fN(N[bi].v)}</text></svg>`}
  return `<section class="pss">${head}
    <div class="paka"><div><span class="eyebrow">Sonuçlar</span><div class="pares">${seg(y.W,"w")}${seg(y.D,"d")}${seg(y.L,"l")}</div><div class="parl"><span><b>${y.W}</b> galibiyet</span><span><b>${y.D}</b> beraberlik</span><span><b>${y.L}</b> mağlubiyet</span></div></div><div class="papc"><b class="num">%${Math.round(y.W/g*100)}</b><small>${g} maçta kazanma</small></div></div>
    <div class="pak4">${k4}</div>${ex.length?`<p class="muted small" style="margin:0">${ex.join(" · ")}</p>`:""}
    <div class="pant"><div class="big"><b class="num">${fN(y.pts/g)}</b><small>not ort.</small><small>en iyi ${fN(y.best)}</small></div>${chart}</div></section>`}
function attrRadar(p){const s=S.stats[p.id]||{};const L=attrSet(p.pos).map(([k,l,full])=>({k,l,full,v:+(s.attrs?.[k]??mainVal(p.attrs||{},k,p.pos))||0,d:s.attrD?.[k]||0}));const n=L.length;if(!n)return"";
  const C=80,R=60,pt=(i,f)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[C+R*f*Math.cos(a),C+R*f*Math.sin(a)]};const poly=f=>L.map((_,i)=>pt(i,typeof f==="function"?f(i):f).map(x=>x.toFixed(1)).join(",")).join(" ");
  const lab=L.map((x,i)=>{const[xx,yy]=pt(i,1.24);return `<text x="${xx.toFixed(1)}" y="${(yy+3).toFixed(1)}" text-anchor="middle">${esc(x.l)}</text>`}).join("");
  const srt=[...L].sort((a,b)=>b.v-a.v);
  const cur=s.cur||{},a=p.attrs||{};const subs=[];attrSet(p.pos).forEach(([k,l,full,ss])=>ss.forEach(([sk,sl])=>{const c=cur[k+"_"+sk]??subVal(a,k,sk);subs.push([sl,Math.round(c)])}));subs.sort((x,y)=>y[1]-x[1]);
  return `<section class="pss"><h3>Özellikler</h3><div class="parad"><svg viewBox="0 0 160 160" role="img" aria-label="Özellik radarı"><g fill="none" stroke="#ECE6F2"><polygon points="${poly(1)}"/><polygon points="${poly(.5)}"/></g><polygon points="${poly(i=>Math.max(.15,L[i].v/100))}" fill="rgba(123,63,242,.22)" stroke="#0B5C33" stroke-width="2" stroke-linejoin="round"/><g class="parl2">${lab}</g></svg>
    <div class="paal">${srt.map(x=>`<div><span>${esc(x.full||x.l)}</span><b class="num">${x.v}${x.d?`<em class="${x.d>0?"up":"dn"}">${x.d>0?"▲":"▼"}${Math.abs(x.d)}</em>`:""}</b></div>`).join("")}<small>En güçlü yanı ${esc((srt[0].full||srt[0].l).toLocaleLowerCase("tr"))}, en zayıfı ${esc((srt[n-1].full||srt[n-1].l).toLocaleLowerCase("tr"))}.</small></div></div>
    <details class="padet"><summary>Tüm alt özellikler</summary>${attrDetail(p)}</details></section>`}
// kartın üstündeki Sezon | Kariyer düğmesi Performans sekmesini de yönetir
// düğme yalnızca ikinci sezon başlayınca çıkar; ilk sezonda sezon ve kariyer aynı şeydir
const pvIki=()=>curYr()>1;const pvIn=m=>!pvIki()||S.f.pvK==="k"||yrOf(m)===curYr();
function istNote(p){const N=fin().filter(pvIn).sort((a,b)=>matchTs(a)-matchTs(b)).map(m=>{const r=S.mInfo[m.id]?.pts?.[p.id];return r?{m,v:r.pts}:null}).filter(Boolean);
  if(!N.length)return `<div class="in-c"><div class="in-x"><b>Not ortalaması</b><span>${!pvIki()||S.f.pvK==="k"?"Notlu maç yok.":"Bu sezon notlu maç yok."}</span></div></div>`;
  const av=N.reduce((a,x)=>a+x.v,0)/N.length,bi=N.reduce((b,x,i)=>x.v>N[b].v?i:b,0);const L=2*Math.PI*40;
  const W=200,H=44,lo=Math.min(...N.map(x=>x.v))-.3,hi=Math.max(...N.map(x=>x.v))+.3;const X=i=>N.length<2?W/2:6+i*(W-12)/(N.length-1),Y=v=>H-6-(v-lo)/((hi-lo)||1)*(H-12);
  const T=N.slice(-6),o=N.length-T.length;
  return `<div class="in-c"><div class="in-r"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="9"/><circle cx="48" cy="48" r="40" fill="none" stroke="#6FB8F0" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(L*Math.min(1,av/10)).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 48 48)"/></svg><span><b class="num">${fN(av)}</b><small>/ 10</small></span></div>
    <div class="in-x"><b>Not ortalaması</b>${N.length>1?`<svg class="in-sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Maç notları ${N.map(x=>fN(x.v)).join(", ")}"><polyline points="${N.map((x,i)=>X(i).toFixed(1)+","+Y(x.v).toFixed(1)).join(" ")}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`:""}
    <span class="in-n">${T.map((x,i)=>`<span class="${i+o===bi?"b":""}"><b class="num">${fN(x.v)}</b><small>${fmtShort(x.m.date)}</small></span>`).join("")}</span><span class="in-s">${N.length} maç · en iyi ${fN(N[bi].v)}</span></div></div>`}
function istTrk(p){const F=fin().filter(pvIn).filter(m=>trkOf(m,p.id));if(!F.length)return"";const avg=(L,k)=>{const v=L.map(m=>trkOf(m,p.id)[k]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const team=k=>{const v=[];fin().filter(pvIn).forEach(m=>plAll(m).forEach(id=>{const t=trkOf(m,id);if(t&&t[k]!=null)v.push(t[k])}));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const tiles=TRK.map(([k,l,u])=>{const a=avg(F,k);if(a==null)return"";const t=team(k);const d=t!=null?a-t:null;const z=d==null||Math.abs(d)<(t||1)*.03;const cl=z?"":d>0?"up":"dn";
    return `<div class="it-t"><small>${l}</small><span><b class="num">${fTrk(k,a)}${u&&u!=="%"?`<em>${u}</em>`:""}</b>${d!=null?`<i class="${cl}">${z?"=":d>0?"▲":"▼"} ${z?"0":fTrk(k,Math.abs(d)).replace("%","")}</i>`:""}</span></div>`}).join("");
  return `<div class="ist-h"><h3>Saha verileri</h3><small>maç başına · ${F.length} maç · ok: takım ort.</small></div><div class="it-g">${tiles}</div>`}
function istAttr(p){const s=S.stats[p.id]||{};const a=p.attrs||{};const cur=s.cur||{};const AS=attrSet(p.pos);const sel=AS.some(x=>x[0]===S.f.iaG)?S.f.iaG:AS[0][0];
  const g=AS.find(x=>x[0]===sel);const ort=(k,subs,f)=>subs.reduce((q,[sk])=>q+f(k,sk),0)/subs.length;
  return `<div class="ist-h"><h3>Özellikler</h3><small>${esc(g[2])} · fark: ilk karttan bugüne</small></div><div class="at-g ia-g">${AS.map(([k,l,,subs])=>{const b0=ort(k,subs,(k,sk)=>subVal(a,k,sk));const mv=ort(k,subs,(k,sk)=>cur[k+"_"+sk]??subVal(a,k,sk));const d=Math.round((mv-b0)*10)/10;
    return `<button data-act="iaG" data-v="${k}" class="${k===sel?"on":""}" aria-pressed="${k===sel}"><b class="num">${f1(mv)}</b><span>${l}</span>${d?`<i class="${d>0?"up":"dn"}">${d>0?"+":"−"}${f1(Math.abs(d))}</i>`:""}</button>`}).join("")}</div>
  <div class="ia-l">${g[3].map(([sk,sl])=>{const b=subVal(a,sel,sk);const c=cur[sel+"_"+sk]??b;const dd=Math.round((c-b)*10)/10;
    return `<div class="ia-r"><span><span>${sl}</span><b class="num">${f1(c)}${Math.abs(dd)>=.05?`<em class="${dd>0?"up":"dn"}">${fD(dd)}</em>`:""}</b></span><i><i style="width:${Math.round(c)}%"></i></i></div>`}).join("")}</div>`}
function pHead(p,inline){const s=S.stats[p.id]||{};const o=ovrOf(p.id);const ph=photoOf(p.id);
  const H=(s.hist||[]).filter(x=>x.kind==="oynadi"&&x.r);
  const gx=isFinite(s.genX)?s.genX:o;const gs=f1(gx).split(",");
  return `<div class="pv-h"><div class="pv-c ${tierOf(o)}"><b class="num" aria-label="Reyting ${gs.join(",")}">${gs[0]}<i>,${gs[1]}</i></b><small>${CG_K[cardGrp(p)]}</small><span class="pv-ph">${ph?`<img src="${esc(ph)}" alt="">`:SILH}</span></div>
    <div class="pv-x"><b class="pv-n">${esc(p.name)}</b><span class="pv-dl"><small>Mevki</small><b>${CG_AD[cardGrp(p)]} <i>${eposOf(p)}</i></b>${ageOf(p)!=null?`<small>Yaş</small><b class="num">${ageOf(p)}</b>`:""}<small>Değer</small><b class="num">${fN1(mvOf(p.id))} M€</b>${s.lastD?`<small>Son maç</small><b class="num ${s.lastD>0?"up":"dn"}">${s.lastD>0?"▲":"▼"} ${fA(s.lastD)}</b>`:""}</span>${reigningChamp()===p.id?`<span class="pv-chs"><span class="pv-ch ch">🏆 Şampiyon</span></span>`:""}</div>
    ${inline?"":`<div class="pv-b"><button class="mzic" data-act="close" aria-label="Kapat">${ICON.x}</button><button class="mzic" data-act="cmpOpen" data-id="${esc(p.id)}" aria-label="Karşılaştır">${ICON.scale}</button></div>`}</div>
    ${(()=>{const y=curYr(),Hs=H.filter(x=>yrOf(x.m)===y);const iki=pvIki()&&H.length>0;const kar=iki&&S.f.pvK==="k";const L=kar||!iki?H:Hs;const N=L.filter(x=>x.r.pts!=null);const g=L.reduce((t,x)=>t+(x.r.g||0),0),a=L.reduce((t,x)=>t+(x.r.a||0),0);
      const st=`<div class="pv-st">${[[L.length,"Maç","takvim","lila"],[g,"Gol","top","pink"],[a,"Asist","krampon","cyan"],[N.length?fN(N.reduce((t,x)=>t+x.r.pts,0)/N.length):"–","Not","yildiz","gold"]].map(([v,l,ic,c])=>`<div>${dIcon(ic,c,24)}<b class="num">${v}</b><span>${l}</span></div>`).join("")}</div>`;
      return iki?`<div class="pv-sb"><div class="pv-sk" role="tablist" aria-label="Dönem">${[["s","Sezon"],["k","Kariyer"]].map(([k,l])=>`<button role="tab" data-act="pvK" data-v="${k}" aria-selected="${(k==="k")===kar}" class="${(k==="k")===kar?"on":""}">${l}</button>`).join("")}</div>${st}</div>`:st})()}`}
const USE_L={"tab:mac":"Maç","tab:gecmis":"Fikstür","tab:lig":"Lig · Puan durumu","tab:sezon":"Lig · İstatistikler","tab:kartlar":"Oyuncular","tab:ben":"Ben","sheet:player":"Oyuncu kartı","sheet:cmp":"Karşılaştır","sheet:pm":"Paylaşım merkezi","sheet:share":"Paylaş","sheet:vote":"Oylama","sheet:trk":"Saha verisi girişi","sheet:pedit":"Kartı düzenle","act:sezV_yelek":"İstatistik · Yelek","act:sezV_kral":"İstatistik · Krallar","act:sezV_mevki":"İstatistik · Mevkiler","act:sezV_saha":"İstatistik · Saha","act:statSheet":"Skor girişi","act:autoKadro":"Otomatik kadro","act:shareImg":"Görsel paylaşma","act:voteOpen":"Oy verme","act:cmpOpen":"Karşılaştır düğmesi","act:viewm":"Maç detayı","act:story":"Hikâye"};
const USE_A=[["mac","Ana","#0F7A45",/^(tab:mac|tab:oyun|act:(bhTab|hbOpen|viewm|bg_|kurOk|iaG|finish|reopen|g[A-Z]|evDel|phCancel)|sheet:(haber|kur|vote|oyafis|share|stats|trk))/],
  ["tahmin","Tahmin","#6FB8F0",/^(tab:iddia|act:(bet|bt_|bpl_|kral|skral|tkYaris|thkGo|brs_)|sheet:(bet|kral|skral))/],
  ["duello","Düello","#FF8A5C",/^(act:(du|dsr_|ezl|gm|pgBack)|sheet:(duello|dukral|duafis|gm))/],
  ["oda","Soyunma odası","#0B5C33",/^(act:oda|sheet:oda)/],
  ["kart","Kartlar","#C6E83A",/^(tab:kartlar|sheet:(player|cmp|pedit|rztyeni)|act:(open|ptab|cmp|rz|pedit|saveCard|fv|filter|prOpen|kmenu|kfrT|sahaG_))/],
  ["lig","Lig ve istatistik","#0E1A12",/^(tab:(lig|gecmis|sezon)|act:(sezV_|mtab))/],
  ["pay","Paylaşım","#2A0F04",/^(sheet:pm|act:(pm|shareImg|story))/],
  ["yonet","Yönet (yönetici)","#56665B",/^(tab:yonet|act:(yBack|mngOpen))/],
  ["ben","Ben ve ayarlar","#A9B8AD",/^(tab:ben|set:|act:(hdf|push|leaveTeam|gizlilik|rules|hub|mng|back|hos|pback)|sheet:(hub|mng|rules|hos))/]];
const USE_T={"tab:mac":"Bu hafta ekranı","tab:oyun":"Düello sayfası","act:bhTab":"Bu hafta alt sekmeleri","sheet:haber":"Haber detayı","act:hbOpen":"Habere dokunma","act:viewm":"Maç detayı","act:bg_":"Haberler filtresi","act:kurOk":"Kadro kurma (yönetici)","sheet:kur":"Kadro kurma ekranı","act:finish":"Maçı bitirme","act:reopen":"Maçı yeniden açma",
  "act:gmInfo":"Kurallar (ⓘ)","sheet:gmInfo":"Kurallar penceresi","act:gmNotes":"Bildirimler (zil)","sheet:gmNotes":"Bildirimler penceresi","act:pgBack":"Geri tuşu",
  "tab:iddia":"Tahmin ekranı","act:betPick":"Tahmin seçme","act:betAmt":"Sikke miktarı","sheet:betSlip":"Tahmin kuponu","act:betSlipOpen":"Kuponu açma","act:betPlace":"Tahmin yapma","act:betSk":"Skor tahmini","act:betReact":"Tahmine tepki","sheet:betNotes":"Tahmin bildirimleri","act:betNotes":"Tahmin zili","sheet:kral":"Tahmin kralı","sheet:skral":"Sezonun tahmin kralı","act:skralOpen":"Sezonun tahmin kralını açma","act:kralOpen":"Tahmin kralını açma","act:kralOk":"Tahmin kralı onayı","act:bt_":"Tahmin sekmeleri","act:bpl_":"Oyuncu tahmini seçme","act:thkGo":"Oyunlar'dan Tahmin'e geçiş","act:betCom":"Tahmin yorumu","sheet:betCom":"Yorumlar","act:betOpen_":"Arkadaşın tahminini açma","act:brs_":"Sıralama sekmesi",
  "act:duTab":"Düello sekmeleri","sheet:duello":"Düello penceresi (eski)","act:duList":"Düelloları açma","act:duNew":"Meydan oku","act:duPick":"Rakip seçme","act:duKind":"Düello konusu seçme","act:duSend":"Meydan okuma gönderme","act:duBack":"Geri","act:duYes":"Varım","act:duNo":"Yokum","act:duShare":"Düello paylaşma","act:dsr_":"Düello sıralaması",
  "sheet:oda":"Soyunma odası","act:odaOpen":"Odayı açma","act:odaTab":"Oda sekmeleri","act:odaMk":"Mesaj kutusu","act:odaSend":"Mesaj gönderme","act:odaNudge":"Dürtme","act:odaNote":"Not","act:odaSel":"Mesaj seçme","act:odaReply":"Yanıtlama","act:odaLike":"Beğenme","act:odaInfo":"Oda bilgisi",
  "tab:kartlar":"Oyuncular ekranı","sheet:player":"Oyuncu kartı","act:open":"Oyuncuya dokunma","act:ptab":"Kart sekmeleri","act:rzK":"Rozet kategorisi","act:rztNext":"Yeni rozet","sheet:cmp":"Karşılaştırma","act:cmpOpen":"Karşılaştır düğmesi","sheet:pedit":"Kartı düzenle","act:peditOpen":"Kartı düzenle düğmesi","act:filter":"Filtre","act:prOpen":"Mevki yarışı","act:sahaG_":"Saha verisi grafiği","act:kfrT":"Kart filtresi","act:fv":"Takip",
  "tab:lig":"Lig · Puan durumu","tab:gecmis":"Fikstür","tab:sezon":"İstatistikler","act:sezV_":"İstatistik sekmeleri","act:mtab":"Maç sekmeleri",
  "sheet:pm":"Paylaşım merkezi","act:pmStep":"Görseller arası geçiş","act:pmTab":"Paylaşım sekmeleri","act:pmOpen":"Paylaşımı açma","act:pmGo":"Paylaş","act:shareImg":"Görsel paylaşma","act:story":"Hikâye",
  "tab:yonet":"Yönet ekranı","act:yBack":"Yönet'e geri dönme","tab:ben":"Ben ekranı","set:":"Ayar sayfaları","act:hdf":"Hedefler","act:push":"Bildirim ayarı","act:back":"Geri","act:leaveTeam":"Takımdan ayrılma","act:rulesSheet":"Puanlama kuralları","sheet:hub":"Takımlar","act:hub":"Takımlar"};
const useNorm=k=>k.replace(/_[0-9a-f]{8,}$/,"_").replace(/^(act:(?:bg|bt|bpl|brs|dsr|sezV|sahaG|betOpen))_.*$/,"$1_");
const useLab=k=>{const n=useNorm(k);if(USE_T[n])return USE_T[n];if(USE_L[k])return USE_L[k];const pre=Object.keys(USE_T).filter(x=>n.startsWith(x)).sort((a,b)=>b.length-a.length)[0];return pre?USE_T[pre]:"Diğer işlemler"};
function usageView(){if(!S.usage){S.usage="…";rpc("admin_usage",{p_pin:S.pin||""}).then(r=>{S.usage=(r&&r.rows)||[];render(true)}).catch(()=>{S.usage=[];render(true)});return `<div class="vskl"><i></i><i></i></div>`}
  if(S.usage==="…")return `<div class="vskl"><i></i><i></i></div>`;
  const R=S.usage;if(!R.length)return xinfo("Henüz sayım yok. Sayım 25 Kasım 2026’da başladı; bir iki hafta içinde hangi bölümlerin kullanıldığı burada görünür.");
  const W=[...new Set(R.map(r=>r.w))].sort().slice(-4);const K={};R.forEach(r=>{if(W.includes(r.w))K[r.k]=(K[r.k]||0)+r.n});
  const A={};USE_A.forEach(a=>A[a[0]]={a,t:0,L:{}});A.dig={a:["dig","Diğer","#56665B"],t:0,L:{}};
  Object.entries(K).forEach(([k,n])=>{const a=USE_A.find(x=>x[3].test(k));const g=A[a?a[0]:"dig"];g.t+=n;const l=useLab(k);g.L[l]=(g.L[l]||0)+n});
  const G=Object.values(A).filter(g=>g.t).sort((x,y)=>y.t-x.t);const mx=G.length?G[0].t:1;const tot=G.reduce((s,g)=>s+g.t,0)||1;const op=S.f.useK;
  const det=g=>{const L=Object.entries(g.L).sort((a,b)=>b[1]-a[1]);const m2=L[0]?L[0][1]:1;return `<div class="xu-l">${L.slice(0,10).map(([l,n])=>`<div class="xbr"><span>${esc(l)}</span><i style="width:${Math.max(2,Math.round(n/m2*100))}%;background:${g.a[2]}"></i><b class="num">${n}</b></div>`).join("")}</div>`};
  const zero=Object.keys(USE_L).filter(k=>!K[k]&&/^(tab|sheet|set):/.test(k));
  return `<section class="sgrp"><h3>Bölümler · toplam ${tot}</h3><div class="sbox xu">${G.map(g=>`<div class="xu-g${op===g.a[0]?" op":""}"><button class="xu-h" data-act="useK" data-v="${g.a[0]}" aria-expanded="${op===g.a[0]}"><i class="xu-d" style="background:${g.a[2]}"></i><span>${esc(g.a[1])}</span><em>%${Math.round(g.t/tot*100)}</em><i class="xu-b"><i style="width:${Math.max(3,Math.round(g.t/mx*100))}%;background:${g.a[2]}"></i></i><b class="num">${g.t}</b><i class="xu-c" aria-hidden="true">›</i></button>${op===g.a[0]?det(g):""}</div>`).join("")}</div></section>`+
    (zero.length?`<section class="sgrp"><h3>Hiç açılmayan · ${zero.length}</h3><div class="sbox">${zero.slice(0,6).map(k=>trow(XI.eye,XC.r,esc(USE_L[k]||k),`Son ${W.length} haftada 0`)).join("")}</div>${zero.length>6?`<p class="xmore">ve ${zero.length-6} bölüm daha: ${esc(zero.slice(6).map(k=>USE_L[k]||k).join(", "))}</p>`:""}</section>`:"")}
// kartın son maçta neden değiştiği, tek cümle
function whyCard(p){const s=S.stats[p.id];const h=(s&&s.hist||[]).filter(x=>x.kind==="oynadi"&&x.r);const x=h[h.length-1];if(!x)return"";
  const ch=(x.ch||[]).filter(c=>c[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));const up=x.d>0,dn=x.d<0;
  const top=ch.slice(0,3).map(c=>SUBN[c[0]]||c[0]);const why=[x.r.g?x.r.g+" gol":"",x.r.a?x.r.a+" asist":"",x.r.res==="G"?"galibiyet":x.r.res==="M"?"mağlubiyet":"beraberlik"].filter(Boolean).join(", ");
  const esk=x.r.esik!=null?fN(x.r.esik):"";
  const txt=up?`Notun ${fN(x.r.pts)}, eşiğin ${esk} idi; kart ${fA(x.d)} yükseldi.`:dn?`Notun ${fN(x.r.pts)}, eşiğin ${esk} idi; kart ${fA(x.d)} düştü.`:`Notun ${fN(x.r.pts)}, eşiğine (${esk}) yakın; kart değişmedi.`;
  return `<button class="why ${up?"up":dn?"dn":""}" data-act="viewm" data-id="${esc(x.m.id)}"><span class="why-h"><small>Son maç · ${fmtShort(x.m.date)} · ${why}</small><b class="num">${up?"▲":dn?"▼":"="} ${fA(x.d)}</b></span><span class="why-t">${txt}${top.length?` En çok ${up?"artan":"düşen"}: ${top.join(", ")}.`:""}</span></button>`}
function ligRank(id){const L=ligTable(fin().filter(inYr));const i=L.findIndex(o=>o.id===id);return i<0?"–":(i+1)+"."}
function kondMini(p){const c=kondOf(p.id);if(!c)return"";const col=c.lv==="hi"?"#0F7A45":c.lv==="md"?"#FFD400":"#FF4D6D";const L=2*Math.PI*16;
  return `<div class="pv-k"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="#2C2060" stroke-width="5"/><circle cx="20" cy="20" r="16" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(L*c.k/100).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 20 20)"/></svg><span><small>Kondisyon</small><b class="num">%${c.k} <em style="color:${col}">${esc(c.l)}</em></b></span></div>`}
const ICON_BACK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const ICON_PEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
const CHVR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function sheetPEdit(){const p=P(S.sheet.id);if(!p||!S.admin)return"";const ph=photoOf(p.id);
  const a=S.f.ed||(S.f.ed={name:p.name,pos:p.pos,epos:eposOf(p),alt:altOf(p),yedek:p.yedek?"1":"",age:p.age!=null?String(p.age):"",attrs:{...(p.attrs||{})}});
  const o0=ovrOf(p.id),o1=baseOf({pos:a.pos,epos:a.epos,rate_epos:p.rate_epos,attrs:a.attrs});
  return `<div class="zsfb"><button class="zsfg" data-act="pback" aria-label="Geri">${ZGERI}</button><span class="zsfb-t"><b>Kartı düzenle</b></span>${zDug("Kaydet","saveCard","","ana")}</div>
  <div class="pe-pv"><span class="pe-c zpe zpe-${fcSev(o1)}"><b class="num" id="ed_ovr">${o1}</b><small>${esc(a.epos)}</small></span><span class="pe-x"><b>${esc(a.name||p.name)}</b><small>Şu anki reyting: <b class="num">${o0}</b></small></span></div>
  <div class="pe-l">
    <label class="pe-r" for="edName"><span>Ad</span><input id="edName" type="text" data-bind="ed.name" value="${esc(a.name)}" maxlength="40"></label>
    <label class="pe-r" for="edAge"><span>Yaş</span><input id="edAge" type="number" inputmode="numeric" min="13" max="80" data-bind="ed.age" value="${esc(a.age??"")}" placeholder="–"></label>${String(a.age??"").trim()===""?`<p class="pe-u">Yaş boş: bu oyuncu Tahmin oynayamaz.</p>`:""}${+a.age>0&&+a.age<18?`<p class="pe-u">18 yaşından küçük: kart, fotoğraf ve yaş için velisinin onayını almış olmalısın. Durum notuna sağlık ayrıntısı yazma.</p>`:""}
    <label class="pe-r" for="edPos"><span>Mevki</span>${posSelect("edPos","ed.epos",a.epos)}</label>
    <label class="pe-r" for="edAlt"><span>Alternatif</span>${posSelect("edAlt","ed.alt",a.alt,true,a.epos)}</label>
  </div>
  ${attrInputs("ed",a.pos,a.attrs)}
  ${S.f.phPrev&&S.f.phPrev.id===p.id?`<div class="phpv"><span class="phpv-i"><img src="${esc(S.f.phPrev.d)}" alt="Yeni fotoğrafın önizlemesi"></span><div class="phpv-t"><b>Böyle görünecek</b><p class="muted small">Arka plan silindi. Beğenmediysen başka bir fotoğraf seç.</p><div class="phpv-b"><button class="btn sm primary" data-act="phUse"${S.f.phBusy?" disabled":""}>Kullan</button><label class="btn sm ghost" for="phFile">Başka fotoğraf</label><button class="btn sm ghost" data-act="phCancel">Vazgeç</button></div></div></div>`:""}
  <div class="phrow"><span class="av ${tierOf(o0)}${ph?" hasph":""}">${ph?`<img src="${esc(ph)}" alt="">`:SIL}</span><div style="flex:1;min-width:0"><b>Oyuncu fotoğrafı</b><p class="muted small">${S.f.phBusy?(S.f.phPrev?"Yükleniyor…":"Arka plan siliniyor… İlk seferde biraz sürebilir."):ph?"":""}</p></div>
    <label class="btn sm primary" for="phFile">${ph?"Değiştir":"Yükle"}</label><input class="vh" id="phFile" type="file" accept="image/*" data-photo="${esc(p.id)}">${ph?`<button class="btn sm ghost" data-act="delPhoto" data-id="${esc(p.id)}" aria-label="Fotoğrafı kaldır">${ICON.x}</button>`:""}</div>
  <button class="pe-del" data-act="delPlayer">${S.f.delP===p.id?"Kadrodan çıkarmak için tekrar bas":"Kadrodan çıkar"}</button>`}
const sparkData=s=>{const h=(s.hist||[]).filter(x=>x.kind==="oynadi"&&x.gx!=null);return h.length?[s.baseX??s.base,...h.map(x=>x.gx)]:[]};
function spark(arr){if(arr.length<3)return"";const W=240,H=52,mn=Math.min(...arr)-.3,mx=Math.max(...arr)+.3;
  const pts=arr.map((v,i)=>[i/(arr.length-1)*(W-12)+6,H-6-(v-mn)/(mx-mn)*(H-14)]);const d=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");const l=pts[pts.length-1];const up=arr[arr.length-1]>=arr[0];const c=up?"#00E676":"#FF4D6D";
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Reyting değişimi: ${flo(arr[0])} → ${flo(arr[arr.length-1])}"><defs><linearGradient id="spg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="${d} L${l[0]} ${H} L${pts[0][0]} ${H}Z" fill="url(#spg)"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===pts.length-1?4:2.4}" fill="${i===pts.length-1?"#C6F432":c}"/>`).join("")}</svg>`}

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
function rivalOf(me){if(!me)return null;const t={};
  for(const m of fin()){const sd=playSide(m,me);if(!sd)continue;const a=+m.score_a||0,b=+m.score_b||0;const my=sd==="A"?a:b,op=sd==="A"?b:a;const r=my>op?"G":my<op?"M":"B";
    for(const id of plOf(m,sd==="A"?"B":"A")){const p=P(id);if(!p||p.guest||p.archived)continue;const o=t[id]||(t[id]={id,n:0,G:0,B:0,M:0});o.n++;o[r]++}}
  const L=Object.values(t).sort((x,y)=>y.n-x.n||y.M-x.M);return L[0]||null}
/* ================= Yelek Kupası (16 Aralık): 14 as oyuncu, tek eleme, her hafta tek maç hem lig hem kupa =================
   Veri: settings.cup = {v,season,at,nodes:[{id,r,a:{p}|{w},b:{p}|{w}}],order:[node id],res:{id:{mid,sa,pen,hk}}}
   sa: node.a'nın maçtaki tarafı ("A"); pen: berabere maçta penaltıyı kazanan maç tarafı ("A"/"B"); hk: hükmen tur atlayan node tarafı ("a"/"b"). */
const CUP_RN={1:"1. tur",2:"2. tur",3:"Yarı final",4:"Final"};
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
const CUP_AVCI=3,CUP_SAMP="Yelek Kupası şampiyonu",CUP_MAD="Kupa finali madalyası";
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
function iyelik(w){w=String(w||"");const lw=w.toLocaleLowerCase("tr");const V="aeıioöuü";let v="e";for(let i=lw.length-1;i>=0;i--)if(V.includes(lw[i])){v=lw[i];break}
  const e={a:"ın",ı:"ın",e:"in",i:"in",o:"un",u:"un",ö:"ün",ü:"ün"}[v];return w+"’"+(V.includes(lw[lw.length-1])?"n":"")+e}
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
/* ---- adil kadro: kesin kurallar + en az ceza, bütün olasılıklar denenir (14 kişide en çok birkaç bin) ----
   1 kaptanlar ayrı · 2 kaleciler ayrı · sayılar eşit (tekse fark 1) · ceza: haftalık güç farkı, mevki dengesi,
   sezon boyu takım arkadaşı avantajı (geçmiş haftalar dahil), aynı ikililerin sürekli aynı takımda olması */
function cupGecmis(mid){const F=fin().filter(x=>+x.season===curYr()&&x.id!==mid&&!isExt(x));const cum={},g={},tog={};
  for(const m of F){const T={A:plOf(m,"A"),B:plOf(m,"B")};const av=L=>L.length?L.reduce((s,x)=>s+ovrOf(x),0)/L.length:0;
    for(const k of["A","B"]){const my=T[k],op=T[k==="A"?"B":"A"];for(const p of my){const mates=my.filter(x=>x!==p);cum[p]=(cum[p]||0)+av(mates)-av(op);g[p]=(g[p]||0)+1;
      for(const q of mates){const kk=p<q?p+"|"+q:q+"|"+p;tog[kk]=(tog[kk]||0)+.5}}}}
  return{cum,g,tog,n:F.length}}
function cupTeams(ids,ca,cb,mid){ids=[...new Set(ids)];const H=cupGecmis(mid);const ov=Object.fromEntries(ids.map(x=>[x,ovrOf(x)]));const gr=x=>cardGrp(P(x));
  const fa=[ca],fb=[cb];const kl=ids.filter(x=>gr(x)==="KL"&&x!==ca&&x!==cb);
  if(gr(ca)==="KL"){if(kl[0])fb.push(kl[0])}else if(gr(cb)==="KL"){if(kl[0])fa.push(kl[0])}else{if(kl[0])fa.push(kl[0]);if(kl[1])fb.push(kl[1])}
  const free=ids.filter(x=>!fa.includes(x)&&!fb.includes(x));const n=ids.length;const sizes=n%2?[Math.ceil(n/2),Math.floor(n/2)]:[n/2];
  let best=null;const avg=L=>L.reduce((s,x)=>s+ov[x],0)/L.length;
  const cost=(TA,TB)=>{let c=0;const d=avg(TA)-avg(TB);c+=4*d*d;
    for(const g of["DF","OS","FV"]){const x=TA.filter(p=>gr(p)===g).length-TB.filter(p=>gr(p)===g).length;c+=1.5*x*x}
    for(const[my,op]of[[TA,TB],[TB,TA]]){const ao=avg(op);for(const p of my){const mates=my.filter(x=>x!==p);const adv=(mates.length?avg(mates):0)-ao;const s=((H.cum[p]||0)+adv)/((H.g[p]||0)+1);c+=s*s}
      for(let i=0;i<my.length;i++)for(let j=i+1;j<my.length;j++){const p=my[i],q=my[j];const t=H.tog[p<q?p+"|"+q:q+"|"+p]||0;c+=.3*t*t/(H.n+1)}}
    return c};
  for(const na of sizes){const need=na-fa.length;if(need<0||need>free.length)continue;
    const go=(st,pick)=>{if(pick.length===need){const TA=[...fa,...pick],TB=[...fb,...free.filter(x=>!pick.includes(x))];if(TB.length!==n-na)return;const c=cost(TA,TB);if(!best||c<best.c)best={c,A:TA,B:TB};return}
      for(let i=st;i<=free.length-(need-pick.length);i++){pick.push(free[i]);go(i+1,pick);pick.pop()}};go(0,[])}
  if(!best)return null;return{A:best.A,B:best.B,gA:avg(best.A),gB:avg(best.B)}}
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
// oyuncu profili: kupa yolu (kupa kaptanlar arasında; kaptanın turları)
function cupYol(pid){const c=CUP();if(!c)return"";const N=c.nodes.filter(n=>cupSide(c,n,"a")===pid||cupSide(c,n,"b")===pid).sort((x,y)=>x.r-y.r);if(!N.length)return"";
  const rows=[];for(const n of N){const k=cupSide(c,n,"a")===pid?"a":"b",o=k==="a"?"b":"a";const m=cupMatch(c,n.id),r=c.res[n.id]||{};const wk=cupWinK(c,n.id);
    const sa=r.sa||"A",my=k==="a"?sa:(sa==="A"?"B":"A");const bitti=m&&m.state==="bitti"&&m.score_a!=null;
    const sc=bitti?(my==="A"?+m.score_a+"–"+(+m.score_b):+m.score_b+"–"+(+m.score_a)):"";
    const st=wk?(wk===k?"Tur atladı":"Elendi")+(r.hk?" · hükmen":bitti&&+m.score_a===+m.score_b?" · pen.":""):bitti?"Penaltı bekleniyor":m?fmtShort(m.date):"Sırada";
    rows.push({t:CUP_RN[n.r],o:cupAd(c,n,o),sc,st,cl:wk?(wk===k?"w":"l"):""});
    if(n.id===c.bye&&wk===k)rows.push({t:CUP_RN[2],o:"Bay",sc:"",st:"Yarı finale doğrudan",cl:"w"})}
  const sp=cupWin(c,"f")===pid;
  return `<div class="cyol"><h3>Yelek Kupası</h3>${sp?`<div class="cyol-s">${dIcon("kupa","gold",22)}<span><b>Kupa şampiyonu</b><small>${c.season}. Sezon</small></span></div>`:""}<div class="cyol-l">${rows.map(x=>`<div class="cyol-r ${x.cl}"><span class="cyol-t">${x.t}</span><span class="cyol-o">${x.o}</span><b class="num">${x.sc}</b><small>${x.st}</small></div>`).join("")}</div></div>`}
// eşleşme tarafının adı: oyuncu ya da "Mihraç ya da Yasin"
function cupAd(c,n,k){const p=cupSide(c,n,k);if(p)return esc(shortName(nameOf(p)));const s=n[k];return s&&s.w?cupGalibi(c,s.w):"?"}
// belli olmayan taraf: "Mihraç ya da Yasin"; iki taraf da belli değilse "9. hafta galibi"
function cupGalibi(c,id){const n=cupN(c,id);if(!n)return"?";const a=cupSide(c,n,"a"),b=cupSide(c,n,"b");
  return a&&b?esc(firstName(nameOf(a)))+" ya da "+esc(firstName(nameOf(b))):(c.order.indexOf(id)+1)+". hafta galibi"}
// kupa haftasının tarihi: bağlı maçın tarihi, yoksa ilk kupa maçından haftalık sayılır
function cupWkTarih(c,id){const m=cupMatch(c,id);if(m)return m.date;const f0=cupMatch(c,c.order[0]);if(!f0)return null;const d=parseYmd(f0.date);d.setDate(d.getDate()+7*c.order.indexOf(id));
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
const cupWkEt=(c,id)=>{const t=cupWkTarih(c,id);return (c.order.indexOf(id)+1)+". Hafta"+(t?" · "+fmtShort(t):"")};
function cupPenKart(c){if(!S.admin||!c)return"";const L=c.order.filter(id=>cupBerabere(c,id));if(!L.length)return"";
  return L.map(id=>{const n=cupN(c,id),m=cupMatch(c,id);return `<section class="card cupk"><div class="eyebrow">Kupa · ${CUP_RN[n.r]} · berabere ${+m.score_a}–${+m.score_b}</div><h3 style="margin:4px 0 10px">Penaltıları kim kazandı?</h3><div class="grid2">${["A","B"].map(k=>`<button class="btn" data-act="cupPen" data-id="${esc(id)}" data-v="${k}">${esc(nmOf(m,k))}</button>`).join("")}</div></section>`}).join("")}
// kupa maçının kaptanları (maç tarafına göre) · kupa maçı değilse null
function cupKap(mid){const c=CUP(),n=cupOfMid(c,mid);if(!n)return null;const sa=(c.res[n.id].sa||"A")==="A";return{A:cupSide(c,n,sa?"a":"b"),B:cupSide(c,n,sa?"b":"a"),n}}
// ertelemede yer değiştirilecek eşleşme: aynı turda, maçı bağlanmamış, iki tarafı belli
function cupErtY(c,id){const n0=cupN(c,id);const i0=c.order.indexOf(id);return c.order.slice(i0+1).find(x=>{const n=cupN(c,x);return n.r===n0.r&&!c.res[x]&&cupSide(c,n,"a")&&cupSide(c,n,"b")})||null}
// kaptan gelemiyor: turda eşleşme varsa ertele, yoksa hükmen (gelen kaptan tur atlar; ikisi de yoksa ikisi de seçilebilir)
function cupErtBtn(c,id,yok){const M=esc(id);if(cupErtY(c,id))return `<button class="btn sm${yok?" primary":" ghost"}" data-act="cupErt" data-id="${M}">${S.f.cupErt===id?(cupMatch(c,id)?.state==="takim"?"Ertele · tahminler iade":"Emin misin? Ertele"):"Kaptan gelemiyor · ertele"}</button>`;
  const n=cupN(c,id);let ks=["a","b"].filter(k=>!(yok||[]).includes(cupSide(c,n,k)));if(!ks.length)ks=["a","b"];
  return ks.map(k=>{const on=S.f.cupHk===id+":"+k;return `<button class="btn sm${on?" danger":" ghost"}" data-act="cupHk" data-id="${M}" data-v="${k}">${on?"Emin misin? ":""}Hükmen: ${esc(shortName(nameOf(cupSide(c,n,k))))} tur atlar</button>`}).join("")}
// kadro aşamasında kaptan işaretli değil ya da oynayamaz
function cupEksik(m){const k=m&&m.state==="kayit"&&cupKap(m.id);if(!k)return[];const rs=m.rsvp||{};return[k.A,k.B].filter(x=>x&&(rs[x]!=="g"||UNAVAIL.includes(stOf(P(x)))))}
function cupKadroUyari(m){const L=cupEksik(m);if(!L.length||!S.admin)return"";const c=CUP(),n=cupOfMid(c,m.id);
  const ne=x=>{const st=stOf(P(x));return esc(shortName(nameOf(x)))+(UNAVAIL.includes(st)?" oynayamaz ("+STATUS[st].label+")":" işaretli değil")};
  const y=cupErtY(c,n.id);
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
function viewKupa(){let h=oyTabs("kupa");const c=CUP();
  if(!c){if(curYr()<2)return h+zBos(zIc("kupa",28),"Yelek Kupası 2. Sezonla başlar","");
    return h+zBos(zIc("kupa",28),"Kura henüz çekilmedi",S.admin?zDug(S.f.cupKuraOk?"Emin misin? Kurayı çek":"Kurayı çek","cupKura"):"")}
  h+=cupPenKart(c);
  const me=myPid();const tk=id=>esc(cupTakim(id).replace(/ Takımı$/," T."));
  const cur=Object.keys(c.res).find(id=>{const m=cupMatch(c,id);return m&&m.state!=="bitti"});const nx=cupNext(c);const heroId=cur||(nx&&nx.id);
  const sp=cupWin(c,"f");
  // 3B · Lig › Kupa: şampiyon, tur seçici, eşleşmeler, senin maçın, kupa krallığı
  if(sp){const fm=cupMatch(c,"f");const g=cupSz(c.season);h+=zHero(`<span class="zh-ust">Yelek Kupası şampiyonu · ${c.season}. Sezon</span><div class="zkh">${zAv(sp,64,3)}<span><b>${esc(nameOf(sp))}</b>${fm?`<small>Final ${esc(fmtShort(fm.date))}${g&&g.sk?" · "+cupSkor(g):""}${c.res.f.pen?" · pen.":""}</small>`:""}</span></span></div>`,"zkh-k",` data-act="open" data-id="${esc(sp)}" role="button"`)}
  const tr0=heroId?cupN(c,heroId).r:sp?4:1;const tr=+(S.f.kupaTur||tr0);
  h+=zHap([[1,"1. tur"],[2,"2. tur"],[3,"Yarı final"],[4,"Final"]].map(([v,l])=>[String(v),l]),String(tr),"tog1",' data-k="kupaTur"');
  const box=id=>{const n=cupN(c,id),m=cupMatch(c,id),r=c.res[id]||{};const wk=cupWinK(c,id);const mine=me&&(cupSide(c,n,"a")===me||cupSide(c,n,"b")===me);
    const sc=k=>{if(!m||m.state!=="bitti"||m.score_a==null)return"";const sa=r.sa||"A";return `<em class="num">${(k==="a")===(sa==="A")?+m.score_a:+m.score_b}</em>`};
    const row=k=>{const p=cupSide(c,n,k);return `<span class="zkm-t${wk===k?" w":wk?" l":""}"><i>${p?tk(p):cupGalibi(c,(n[k]||{}).w)}</i>${sc(k)}</span>`};
    const ft=(r.hk?"Hükmen":r.pen?"Penaltılar":"")||(m&&m.state==="bitti"?"":esc(cupWkEt(c,id)));
    return `<div class="zkm${mine?" me":""}${id===heroId?" on":""}">${row("a")}${row("b")}${ft?`<small>${ft}</small>`:""}</div>`};
  const L=c.order.filter(id=>cupN(c,id).r===tr);
  let g=L.map(box).join("");
  if(tr===2&&c.bye){const bw=cupWin(c,c.bye);g+=`<div class="zkm bay"><span class="zkm-t"><i>${bw?tk(bw):cupGalibi(c,c.bye)}</i></span><small>Bay · yarı finalde</small></div>`}
  h+=`<div class="zkg${tr===4?" f":""}">${g}</div>`;
  if(S.admin&&cur){const m=cupMatch(c,cur);const e=m&&m.state!=="bitti"?cupErtBtn(c,cur,cupEksik(m)):"";if(e)h+=`<div class="zkert">${e}</div>`}
  // senin sıradaki kupa maçın
  if(me&&!sp){const mid=c.order.find(id=>{if(cupWinK(c,id)||(c.res[id]&&c.res[id].hk))return false;const n=cupN(c,id);return cupSide(c,n,"a")===me||cupSide(c,n,"b")===me});
    if(mid){const n=cupN(c,mid),m=cupMatch(c,mid);const t=m?m.date:cupWkTarih(c,mid);const d=t?parseYmd(t):null;const ot=cupSide(c,n,cupSide(c,n,"a")===me?"b":"a");
      h+=zBlok("sari",`<span class="zkb-u">Senin maçın · ${CUP_RN[n.r]}</span><span class="zkb"><span><b>${d?GKISA[d.getDay()].charAt(0)+GKISA[d.getDay()].slice(1).toLocaleLowerCase("tr")+" "+d.getDate()+" "+AYLAR[d.getMonth()]:(c.order.indexOf(mid)+1)+". Hafta"}${m&&m.time?" · "+esc(String(m.time).slice(0,5)):""}</b>${ot?`<small>Rakip ${tk(ot)}</small>`:""}${S.settings.field_name?`<small>${esc(S.settings.field_name)}</small>`:""}</span><span class="zkb-i">${zIc("kupa",26)}</span></span>`,"zkb-k")}}
  // kupa krallığı: kupa maçlarında en çok gol
  {const G={};for(const id of c.order){const m=cupMatch(c,id);const inf=m&&m.state==="bitti"&&S.mInfo[m.id];if(!inf)continue;for(const[pid,r]of Object.entries(inf.pts||{}))if(r&&r.g&&odulOk(pid))G[pid]=(G[pid]||0)+r.g}
    const E=Object.entries(G).sort((x,y)=>y[1]-x[1]);if(E.length)h+=zSatir({t:"Kupa krallığı",sag:`<span class="zkk-s">${esc(shortName(nameOf(E[0][0])))} · ${E[0][1]} gol</span>`,act:"open",at:` data-id="${esc(E[0][0])}"`,cls:"zs-k"})}
  return h}
// yeni sezon, henüz maç yok: listeler boş görünmesin, as oyuncular alfabetik ve verisiz (kullanıcı isteği, 16 Aralık)
const asList=()=>S.players.filter(p=>!p.guest&&!p.archived&&!p.yedek).sort((a,b)=>a.name.localeCompare(b.name,"tr"));
const bosSez=F=>!F.length&&selYr()!=="all"&&+selYr()>1;
function viewLig(){const avg=false;const F=fin().filter(inYr);const Z=bosSez(F);const L=Z?asList().map(p=>({id:p.id,G:0,B:0,M:0,ag:0,yg:0,f:[],n:0,p:0,av:0,z:1})):ligTable(F,avg,true),R=L.filter(o=>!o.yd&&!o.dis);
  let h=oyTabs("lig");
  // Ö9 (8 Aralık): yeni sezonun ilk günü boş tablo yeni sezonu söyler
  if(!L.length||Z)return h+zLigBos();
  // geçen haftaya göre sıra değişimi: son maç günü hariç tablo
  const lastD=F.length?F[F.length-1].date:null;const PF=F.filter(m=>m.date!==lastD);const prev=PF.length?ligTable(PF,avg).map(o=>o.id):null;
  const fd=f=>f.slice(-5).map(r=>`<i class="lf ${r}" title="${r==="G"?"Galibiyet":r==="B"?"Beraberlik":"Mağlubiyet"}"></i>`).join("");
  const elg=avg?R.filter(o=>o.n>=2).length:R.length;const nb=Z?-1:elg>=6?elg-3:-1;const MED=["g1","g2","g3"];
  const pt=o=>avg?fN(o.ppm):String(o.p);
  const sy=selYr();let champId=null;if(sy!=="all"&&!avg){const done=seasonDone(sy);const rem=done?0:Math.max(0,sLenOf(sy)-seasonCount(sy));if(R.length>1&&(done||R.slice(1).every(r=>r.p+3*rem<R[0].p)))champId=R[0].id;
    if(done&&R[0]){const w=seasonAwards(sy);if(w&&w.champ)h+=odulCard(sy,w)}}

  const mv=(o,i)=>{if(!prev)return"";const j=prev.indexOf(o.id);const d=j<0?0:j-i;return d>0?`<small class="lmv up">▲${d}</small>`:d<0?`<small class="lmv dn">▼${-d}</small>`:""};
  const sub=o=>`${o.n} maç · ${o.G}G ${o.B}B ${o.M}M · ${o.av>0?"+":""}${o.av}`;
  // eşit puanlılar: kaç kişi aynı puanda (İA işareti için)
  const eqN={};for(const o of R)eqN[o.p]=(eqN[o.p]||0)+1;let ri=-1;
  // 3B · Lig › Puan: #, oyuncu, M (maç), P; senin satırın açık yeşil; altta "Sıralama dışı" ve "Yedekler"
  h+=`<section class="zk zlt"><div class="zlt-h"><span>#</span><span>Oyuncu</span><span>M</span><span>P</span></div>`+[...R,...L.filter(o=>o.dis&&!o.yd),...L.filter(o=>o.yd)].map((o,k,AL)=>{const p=P(o.id);const yd=!!(o.yd||o.dis);const kd=o.yd?2:o.dis?1:0,kp=k?(AL[k-1].yd?2:AL[k-1].dis?1:0):0;const i=yd?ri:++ri;// yedekler tablonun altında, ayrı başlıkla (kullanıcı isteği, 16 Aralık)
      const ia=!yd&&o.ik!=null&&+o.ik!==0&&eqN[o.p]>1?`<span class="zlt-ia" data-act="iaInfo" data-v="${o.ik}" data-n="${eqN[o.p]}" data-p="${o.p}" role="button" aria-label="İkili averaj ${o.ik>0?"+":""}${o.ik}, açıklama">İA ${o.ik>0?"+":""}${o.ik}</span>`:"";
      return (kd&&kd!==kp?`<div class="zlt-s">${kd===2?"Yedekler":"Sıralama dışı · en az "+REG_MIN+" maç"}</div>`:"")+`<button class="zlt-r${o.id===S.me?" me":""}${yd?" yd":""}" data-act="open" data-id="${esc(p.id)}" aria-label="${esc(p.name)}: ${o.z?"henüz maç yok":yd?(o.yd?"yedek":"en az "+REG_MIN+" maça yetişemez")+", sıralamaya girmez":(i+1)+". sıra"}, ${o.n} maç, ${o.G} galibiyet, ${o.B} beraberlik, ${o.M} mağlubiyet, averaj ${o.av}, ${o.p} puan"><span class="zlt-k num">${yd||o.z?"":i+1}</span><span class="zlt-n"><b>${esc(shortName(p.name))}</b>${o.id===champId?'<em class="chmp" title="Şampiyon">🏆</em>':""}${ia}</span>${yd?`<span class="zlt-m">${o.n} maç</span>`:`<span class="num">${o.n}</span><b class="num">${pt(o)}</b>`}</button>`}).join("")+`</section>`+zLigCumle(F,R);
  // Ö7 (8 Aralık): biten sezon görülürken şampiyon zaten üstteki tören kartında ve tabloda; duvar yalnız yeni sezonda ve geçmiş sezon seçilince
  const cw=sy!=="all"&&+sy===+curYr()&&seasonDone(sy)?"":champWall();
  return h+cw}
/* 3B · Lig: yeni sezonun ilk maçından önce boş durum (ilk sezonda "Henüz biten maç yok") */
function zLigBos(){const y=selYr(),yeni=y!=="all"&&+y>1;const om=openMatch();const d=om&&parseYmd(om.date);
  return zKart(`<div class="zlb"><span class="zlb-i">${zIc("lig",30)}</span><b>${yeni?y+". Sezon başladı":"Henüz biten maç yok"}</b>${yeni?zDug((+y-1)+". Sezonu gör","yrSet",` data-v="${+y-1}"`,"acik"):""}</div>`,"zlb-k")
    +(om&&d?zSatir({ic:zIc("takvim",20),t:`İlk maç: ${GKISA[d.getDay()].charAt(0)+GKISA[d.getDay()].slice(1).toLocaleLowerCase("tr")} ${d.getDate()} ${AYLAR[d.getMonth()]}${om.time?" · "+esc(String(om.time).slice(0,5)):""}`,act:"tab",at:' data-tab="mac"',cls:"zs-k"}):"")}
/* 3B · Lig › Puan: tek satırlık durum cümlesi. Yalnız senin oynadığın açık maç varsa ve sonuç kesin bir sıra veriyorsa */
const zLige=n=>{const d=n%10,o=n%100;const k=o===10||o===30||o===50||o===90?"o":o===20||o===40?"i":o===60?"ı":o===70||o===80?"i":"";const h=k||["","i","i","ü","ü","i","ı","i","i","u"][d]||"u";return {i:"liğe",ü:"lüğe",ı:"lığa",u:"luğa",o:"luğa"}[h]};
function zLigCumle(F,R){try{const me=myPid();const y=selYr();if(!me||S.fol||y==="all"||+y!==curYr()||seasonDone(y))return"";const om=openMatch();if(!om||om.state==="bitti")return"";
  const side=playSide(om,me);if(!side)return"";const i=R.findIndex(o=>o.id===me);if(i<0)return"";const my=R[i].p+3;const tm=new Set(plOf(om,side));
  const P2=R.filter(o=>o.id!==me).map(o=>o.p+(tm.has(o.id)?3:0));if(P2.some(v=>v===my))return"";const yeni=P2.filter(v=>v>my).length+1;if(yeni>=i+1)return"";
  return zBlok("sari",`<span class="zlc">${zIc("yukari",20)}<b>${yeni===1?"Bu hafta kazanırsan zirveye çıkarsın":`Bu hafta kazanırsan ${yeni}.’${zLige(yeni)} çıkarsın`}</b></span>`,"zlc-k")}catch(_){return""}}
function viewSezon(){return _viewSezon().replace("<!--TRK-->","")}
function _viewSezon(){
  const yr=selYr();const F=fin().filter(inYr);
  const ys={};for(const p of S.all)ys[p.id]={g:0,a:0,motm:0,fiy:0,games:0,pts:0,W:0,D:0,L:0,totw:0,klG:0,klC:0,hat:0,best:0};
  for(const m of F){const inf=S.mInfo[m.id];for(const[id,r]of Object.entries(inf.pts)){const y=ys[id];if(!y||!r)continue;y.games++;y.g+=r.g;y.a+=r.a;y.pts+=r.pts;
      if(r.res==="G")y.W++;else if(r.res==="B")y.D++;else y.L++;if(r.g>=3)y.hat++;if(r.pts>y.best)y.best=r.pts;if(r.role==="KL"){y.klG++;y.klC+=r.op}}
    for(const id of inf.totw)if(ys[id])ys[id].totw++;
    if(inf.motm&&ys[inf.motm])ys[inf.motm].motm++;if(inf.fiy&&ys[inf.fiy])ys[inf.fiy].fiy++}
  for(const m of F){const pr=m.preds||{};for(const id of Object.keys(pr))if(ys[id]){ys[id].prN=(ys[id].prN||0)+1;ys[id].prP=(ys[id].prP||0)+predPts(pr[id],m);if(predPts(pr[id],m)===3)ys[id].prE=(ys[id].prE||0)+1}}
  const yrStart=yr==="all"?-Infinity:seasonStart(yr);
  for(const p of S.players){const s=S.stats[p.id];if(!s)continue;const before=(s.hist||[]).filter(x=>matchTs(x.m)<yrStart);ys[p.id].dOvr=s.ovr-(before.length?before[before.length-1].ovr:s.base)}
  const minG=needAll(F);const m0=noteMean(F);let tW=0,tG=0,kC=0,kG=0;for(const y of Object.values(ys)){tW+=y.W;tG+=y.games;kC+=y.klC;kG+=y.klG}const w0=tG?tW/tG:.4,ga0=kG?kC/kG:3;
  for(const y of Object.values(ys)){if(!y.games)continue;y.aN=adjAvg(y.pts,y.games,m0);y.aW=adjAvg(y.W,y.games,w0);if(y.klG)y.aK=adjAvg(y.klC,y.klG,ga0)}
  const minK=needPos(F);
  // sıralama: önce değer, eşitlikte daha az maçta yapan, sonra ikinci ölçüt, sonra isim. Eşit olanlar aynı sırayı paylaşır
  const CHV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const sLenN=yr==="all"?0:Math.max(sLenOf(yr),F.length);
  const pmStrip=(id,pm)=>{if(!sLenN||!pm)return"";const vals=F.map(m=>{const r=S.mInfo[m.id]?.pts?.[id];return r?pm(r):null});const best=Math.max(0,...vals.filter(v=>v!=null));
    return `<span class="ysr" style="--n:${sLenN}" aria-label="Maç maç">${[...Array(sLenN)].map((_,i)=>{if(i>=F.length)return '<i class="fu"></i>';const v=vals[i];if(v==null)return '<i class="no" title="Gelmedi">–</i>';return `<i class="${v===best&&v>0?"hi":v>0?"on":"zr"}" title="${esc(fmtShort(F[i].date))}">${v}</i>`}).join("")}</span>`};
  const board=(t,val,fmt,filt,asc,tie,sub,pm)=>{const v=p=>val(ys[p.id]);const all=S.players.filter(p=>!p.guest&&(ys[p.id]?.games||0)>0&&(filt?filt(ys[p.id]):v(p)>0))
      .sort((a,b)=>(asc?v(a)-v(b):v(b)-v(a))||(ys[a.id].games-ys[b.id].games)||(tie?tie(ys[b.id])-tie(ys[a.id]):0)||a.name.localeCompare(b.name,"tr"));
    if(!all.length)return"";const bk="bx_"+t.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g,"");const open=!!S.f[bk];const l=all.slice(0,open?10:3);let rk=0,prev=null;
    const more=all.length>3;
    return `<section class="card tsb${pm&&sLenN?" ytsb":""}"><${more?`button class="tsh" data-act="tog" data-k="${bk}" aria-expanded="${open}"`:'h3 class="tsh"'}>${t}${more?`<i class="${open?"op":""}">${CHV}</i>`:""}</${more?"button":"h3"}><ol>${l.map((p,i)=>{const k=v(p)+"|"+ys[p.id].games+"|"+(tie?tie(ys[p.id]):"");if(k!==prev){rk=i+1;prev=k}
      const ph=photoOf(p.id);const y=ys[p.id];
      return `<li data-act="open" data-id="${esc(p.id)}"><span class="tsr num">${rk}</span>${zAvC(p,"tsp")}<span class="tsn"><b>${esc(p.name)}</b><small>${sub?sub(y):esc(CG_AD[cardGrp(p)]||"")+" · "+y.games+" maç"}</small></span><b class="tsv num">${fmt(y)}</b>${pmStrip(p.id,pm)}</li>`}).join("")}</ol></section>`};
  if(S.f.sezV==="rekor")S.f.sezV="";
  let h=`${oyTabs("sezon")}<!--TRK-->`;
  const Z=bosSez(F);
  if(!F.length&&!Z){const yeni=yr!=="all"&&+yr>1;h+=zBos(zIc("yildiz",28),yeni?yr+". Sezon başladı":"Henüz biten maç yok","")}
  const hasT=fin().some(trkHas);const VW=[["yelek","Yelek"],["kral","Krallıklar"],["mevki","Mevkiler"],...(hasT||S.admin?[["saha","Saha"]]:[])];
  const sv=(F.length||Z)&&VW.some(x=>x[0]===S.f.sezV)?S.f.sezV:"";
  // 3B · Lig › İstatistik tek sayfa: krallık blokları, Sezonun oyuncusu, satırlar (Mevki yarışı, Rekorlar, Saha verileri, Karşılaştır)
  if(!sv&&(F.length||Z)){const top=f=>{const E=S.players.filter(p=>!p.guest&&odulOk(p.id)&&(ys[p.id]?.games||0)>0&&f(ys[p.id])>0).sort((a,b)=>f(ys[b.id])-f(ys[a.id])||ys[a.id].games-ys[b.id].games||a.name.localeCompare(b.name,"tr"));return E[0]||null};
    const blk=(renk,t,f,fmt)=>{const L=Z?null:top(f);return `<button class="zib zb-${renk}" data-act="tog1" data-k="sezV" data-v="kral"><small>${t}</small><b>${L?esc(shortName(L.name)):"–"}</b><em class="num">${L?fmt(ys[L.id]):""}</em></button>`};
    h+=`<div class="zibg">${blk("yesil","Gol kralı",x=>x.g,x=>x.g)}${blk("mavi","Asist kralı",x=>x.a,x=>x.a)}${blk("sari","Maçın adamı",x=>x.motm,x=>x.motm)}${blk("turuncu","En yüksek not",x=>x.best,x=>fN(x.best))}</div>`;
    if(F.length){const M=yelekAll(F).filter(o=>ypMv(o)).slice(0,3);if(M.length)h+=`<button class="zk zio" data-act="tog1" data-k="sezV" data-v="yelek"><span class="zio-t">Sezonun oyuncusu</span>${M.map((o,i)=>`<span class="zio-r"><span>${i+1} · ${esc(shortName(nameOf(o.id)))}</span><b class="num">${ypAV(o)}</b></span>`).join("")}</button>`}
    const R0=F.filter(m=>!isExt(m)).map(m=>({m,d:Math.abs((+m.score_a||0)-(+m.score_b||0))})).sort((x,y)=>y.d-x.d)[0];const rs=R0&&R0.d?Math.max(+R0.m.score_a,+R0.m.score_b)+"–"+Math.min(+R0.m.score_a,+R0.m.score_b):"";
    h+=`<div class="zliste">${zSatir({t:"Mevki yarışı",sag:`<span class="zis">4 grup</span>`,act:"tog1",at:' data-k="sezV" data-v="mevki"'})}${zSatir({t:"Rekorlar",sag:rs?`<span class="zis">en farklı galibiyet ${rs}</span>`:"",act:"tog1",at:' data-k="sezV" data-v="kral"'})}${hasT||S.admin?zSatir({t:"Saha verileri",act:"tog1",at:' data-k="sezV" data-v="saha"'}):""}${zSatir({t:"İki oyuncuyu karşılaştır",act:"cmpOpen"})}</div>`;
    return h}
  if(!sv){const IN={yelek:["yildiz","gold","Sezonun oyuncusu",ypC(F)||Z?"Grubunun ortalamasını en çok geçen":"Sezon boyu Yelek puanı yarışı"],kral:["top","pink","Krallıklar","Gol, asist ve maçın adamı liderleri"],mevki:["yelek","cyan","Mevkiler",ypC(F)||Z?"Kaleci, savunma, oyun kurucu, hücum yarışları":"Panter, Duvar, Maestro, Golcü"],saha:["grafik","green","Saha verileri","Koşu, hız, pas ve top kazanma"]};
    if(F.length||Z)h+=`<div class="istg">${VW.map(([k])=>{const[ic,c,t,d]=IN[k];return `<button class="istc" data-act="tog1" data-k="sezV" data-v="${k}"><span class="istc-i">${dIcon(ic,c,26)}</span><b>${t}</b><small>${d}</small><i aria-hidden="true">${CHVR}</i></button>`}).join("")}</div>`;
    return h}
  const SBK=`<button class="sback" data-act="tog1" data-k="sezV" data-v="">${ICON_BACK} İstatistik</button>`;if(sv!=="saha")h+=SBK;
  if(sv==="saha")return h+viewSaha().replace(oyTabs("saha"),"");
  if(F.length&&sv==="yelek")h+=mvpHtml(F);
  if(Z&&sv==="yelek")h+=zeroList();
  const ldCard=(t,c,val,fmt,filt,tie)=>{const v=p=>val(ys[p.id]);const all=S.players.filter(p=>!p.guest&&(ys[p.id]?.games||0)>0&&(filt?filt(ys[p.id]):v(p)>0)).sort((a,b)=>v(b)-v(a)||(ys[a.id].games-ys[b.id].games)||(tie?tie(ys[b.id])-tie(ys[a.id]):0)||a.name.localeCompare(b.name,"tr"));
    if(!all.length)return"";const[L,...R]=all.slice(0,3);const ph=photoOf(L.id);
    return `<div class="ldc ${c}"><span class="ldt">${dIcon({a:"top",b:"krampon",c:"yildiz",d:"grafik"}[c],"white",22)}${t}</span><button class="ldl" data-act="open" data-id="${esc(L.id)}"><span class="ldp">${ph?`<img src="${esc(ph)}" alt="">`:esc(initials(L.name))}</span><span class="ldn"><b>${esc(L.name)}</b><small>${esc(CG_AD[cardGrp(L)]||"")} · ${ys[L.id].games} maç</small></span><b class="num ldv">${fmt(ys[L.id])}</b></button>${R.length?`<div class="ldr">${R.map((p,i)=>`<button data-act="open" data-id="${esc(p.id)}"><span class="num">${i+2}</span><span>${esc(p.name)}</span><b class="num">${fmt(ys[p.id])}</b></button>`).join("")}</div>`:""}</div>`};
  if((F.length||Z)&&sv==="mevki")h+=posRaceHtml(F);
  if((F.length||Z)&&sv==="kral"){
    // tek tablo: her krallık bir satır (kim, kaç, birimiyle); dokununca tam sıralama açılır
    const kgRow=(t,unit,col,val,fmt,filt,asc,tie)=>{if(Z)return kgZero(t,unit,col);const v=p=>val(ys[p.id]);const all=S.players.filter(p=>!p.guest&&(ys[p.id]?.games||0)>0&&(filt?filt(ys[p.id]):v(p)>0))
        .sort((a,b)=>(asc?v(a)-v(b):v(b)-v(a))||(ys[a.id].games-ys[b.id].games)||(tie?tie(ys[b.id])-tie(ys[a.id]):0)||a.name.localeCompare(b.name,"tr"));
      // yedekler krallığa girmez: lider ilk uygun oyuncu; listede silik ve sırasız
      const E=all.filter(p=>odulOk(p.id));if(!E.length)return"";const bk="kg_"+t.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g,"");const open=!!S.f[bk];const L=E[0],f=p=>fmt(ys[p.id]);const eq=E.filter(p=>f(p)===f(L)).length-1;
      let rk=1,ri=0,prev=f(L);
      return `<div class="kgr${open?" op":""}"><button class="kgh" data-act="tog" data-k="${bk}" aria-expanded="${open}">${zAv(L.id,40)}<span class="kgt"><b>${t}</b><small>${esc(L.name)}${eq>0?` <i>+${eq} kişi</i>`:""}</small></span><span class="kgv"><b class="num" style="color:${col}">${f(L)}</b><small>${unit}</small></span><i class="kgc" aria-hidden="true">${open?CHVD:CHVR}</i></button>${open&&all.length>1?`<ol class="kgl">${all.slice(0,10).map(p=>{if(p===L)return"";const yd=!odulOk(p.id);let r="";if(!yd){ri++;const k=f(p);if(k!==prev){rk=ri+1;prev=k}r=rk}return `<li${yd?' class="yd"':""}><button data-act="open" data-id="${esc(p.id)}"><i class="num">${r}</i><span>${esc(p.name)}</span><small>${ys[p.id].games} maç</small><b class="num">${f(p)}</b></button></li>`}).join("")}</ol>`:""}</div>`};
    // yeni sezon: her krallık satırında as oyuncular alfabetik, değer yok
    const kgZero=(t,unit,col)=>{const A=asList();if(!A.length)return"";const bk="kg_"+t.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g,"");const open=!!S.f[bk];
      return `<div class="kgr${open?" op":""}"><button class="kgh" data-act="tog" data-k="${bk}" aria-expanded="${open}"><span class="rkf" style="display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.06)">${dIcon("kupa","gold",20)}</span><span class="kgt"><b>${t}</b><small>${A.length} oyuncu · henüz maç yok</small></span><span class="kgv"><b class="num" style="color:${col}">–</b><small>${unit}</small></span><i class="kgc" aria-hidden="true">${open?CHVD:CHVR}</i></button>${open?`<ol class="kgl">${A.map(p=>`<li><button data-act="open" data-id="${esc(p.id)}"><i class="num"></i><span>${esc(p.name)}</span><small>0 maç</small><b class="num">–</b></button></li>`).join("")}</ol>`:""}</div>`};
    const G=[["Gol ve asist",[kgRow("Gol kralı","gol","#FF7AC3",x=>x.g,x=>x.g,null,false,x=>x.a),kgRow("Asist kralı","asist","#6FB8F0",x=>x.a,x=>x.a,null,false,x=>x.g)]],
      ["Performans",[kgRow("En çok maçın adamı","kez","#FFD400",x=>x.motm,x=>x.motm,null,false,x=>x.pts/x.games),kgRow("Not ortalaması","not","#0F7A45",x=>x.aN,x=>fN(x.aN),x=>x.games>=minG,false,x=>x.games),kgRow("Haftanın takımı","kez","#B79CFF",x=>x.totw,x=>x.totw,null,false,x=>x.pts/x.games),
        kgRow("En iyi tek maç","not","#FF7AC3",x=>x.best,x=>fN(x.best)),kgRow(yr==="all"?"En çok yükselen":"Sezonun yükseleni","reyting","#6FB8F0",x=>x.dOvr||0,x=>"+"+x.dOvr)]],
      ["Takım",[kgRow("En çok galibiyet","galibiyet","#FFD400",x=>x.W,x=>x.W,null,false,x=>x.D),kgRow("Galibiyet oranı","oran","#0F7A45",x=>x.aW,x=>"%"+Math.round(x.aW*100),x=>x.games>=minG,false,x=>x.games),
        kgRow("En az gol yiyen kaleci","maç başı","#FFD400",x=>x.aK,x=>fN(x.aK),x=>x.klG>=minK,true,x=>x.klG),kgRow("En çok maça çıkan","maç","#fff",x=>x.games,x=>x.games,null,false,x=>x.W)]],
      ["Öteki yüz",[kgRow("En çok fiyasko","kez","#FF9DB3",x=>x.fiy,x=>x.fiy)]]].map(([t,R])=>[t,R.filter(Boolean)]).filter(x=>x[1].length);
    // 3B: maç rekorları (en farklı galibiyet, en gollü maç)
    if(!Z){const MF=F.filter(m=>!isExt(m)&&m.score_a!=null);const ml=(t,m,v)=>m?zSatir({t,alt:esc(fmtShort(m.date))+" · "+esc(nmOf(m,"A"))+" – "+esc(nmOf(m,"B")),sag:`<b class="num">${v}</b>`,act:"viewm",at:` data-id="${esc(m.id)}"`}):"";
      const fa=[...MF].sort((a,b)=>Math.abs(b.score_a-b.score_b)-Math.abs(a.score_a-a.score_b))[0],go=[...MF].sort((a,b)=>(+b.score_a+ +b.score_b)-(+a.score_a+ +a.score_b))[0];
      if(fa)h+=`<h3 class="kgg">Maç rekorları</h3><div class="zliste">${ml("En farklı galibiyet",fa,Math.max(+fa.score_a,+fa.score_b)+"–"+Math.min(+fa.score_a,+fa.score_b))}${ml("En gollü maç",go,(+go.score_a+ +go.score_b)+" gol")}</div>`}
    h+=G.map(([t,R])=>`<h3 class="kgg">${t}</h3><section class="kg">${R.join("")}</section>`).join("")}
  return h;
}

/* ================= Puanlama ================= */
// 3B: Kurallar başlıklarında tek renk simge kutusu (zs-ic)
const zRIc=k=>`<span class="zs-ic zr-ic">${dIcon(k,"currentColor",22)}</span>`;
function viewKurallar(inSheet){
  const n=NOTE;const row=(a,b)=>`<div><span>${a}</span><b>${b}</b></div>`;const f=x=>x>0?"+"+fN(x):x<0?"−"+fN(-x):"0";
  const RL=[["KL","Kaleci"],["DF","Defans"],["DOS","Defansif orta saha"],["OS","Orta saha"],["FV","Forvet"]];
  return `
  <details class="card rdet"><summary>${zRIc("para")}<h2>Piyasa değeri</h2></summary><p class="muted small">FC 27'deki oyuncu değerlerinden ayarlandı. Her maçtan sonra güncellenir.</p><div class="rules">${row("Reyting","her reytingin sabit değeri var: 65 = 5 M €, 70 = 9 M €, 75 = 16 M €, 80 = 30 M €, 85 = 47 M €, 90 = 62,6 M €, 100 = 90 M €")}${row("Kaleci","×0,85")}${row("Yaş","15 yaş ×1,2 · 22 yaş ×1,1 · 27 yaş ×1 · 31 yaş ×0,93 · 35+ ×0,85, aralar kademeli")}${row("Form","en az 3 maç oynayanlarda son 5 maçın not ortalaması 7'nin üstündeyse +, altındaysa −; en fazla ±%15")}${row("Devamlılık","en az 5 maç oynandıktan sonra, son 8 maçın katılımına göre en fazla ±%10; yedeklere uygulanmaz")}${row("Kupalar","son sezonun her kupası +%5, daha eskiler +%2")}${row("Taban","en düşük 1 M €")}</div></details>
  <details class="card rdet"><summary>${zRIc("yildiz")}<h2>Maç notu</h2></summary><p>Sahada yapılanlar (sonuç, gol, asist, yenilen gol, değerlendirme) toplanır. Sonra <b>maç dengesi</b> uygulanır: maçtaki ortadaki oyuncu ${fN(n.orta)} alacak şekilde herkesin notu aynı miktarda kaydırılır. Böylece notlar şişmez, kim maçın ortalamasının üstünde kim altında net görünür. Not ${fN(n.tavan)}'i geçerse aşan kısım yarı sayılır.</p>
   <p class="muted small">Değerlendirme notun aralığını belirler. Aralığın dışına taşan kısmın dörtte biri (2. Sezondan yarısı) sayılır:</p>
   <div class="rules">${[1,2,3,4].map(k=>{const[lo,hi]=n.bant[k];return row(n.perf[k][1],k===1?"en az "+fN(lo):k===4?"en fazla "+fN(hi):fN(lo)+" – "+fN(hi))}).join("")}</div></details>
  <details class="card rdet"><summary>${zRIc("kupa")}<h2>Sonuç</h2></summary><div class="scroll-x"><table class="tbl"><thead><tr><th>Gol farkı</th><th>Kazanan</th><th>Kaybeden</th></tr></thead><tbody>
   ${n.fark.map((x,i)=>`<tr><td>${["0 · beraberlik","1–2 · çekişmeli","3–5 · net","6+ · farklı"][i]}</td><td>${f(x[1])}</td><td>${f(x[2])}</td></tr>`).join("")}</tbody></table></div><p class="muted small">2. Sezondan sonuç puanları ×${fN(S2P.res)} (not dengesi: oylama ≈%30, gol-asist ≈%30, sonuç ≈%20, Akıllı Saha ≈%15).</p></details>
  <details class="card rdet"><summary>${zRIc("top")}<h2>Gol ve asist</h2></summary><p class="muted small">2. Sezondan oyuncu nerede oynarsa oynasın kart mevkisinin satırıyla sayılır (kaleci sahada ya da saha oyuncusu kalede oynarsa o maç oynadığı yerin satırı). Bölgesinden uzak katkı daha değerli.</p>
   <div class="scroll-x"><table class="tbl"><thead><tr><th>Mevki</th><th>Gol</th><th>Asist</th><th>Katkı yok</th></tr></thead><tbody>
   ${RL.map(([k,l])=>`<tr><td>${l}</td><td>${f(n.gol[k])}</td><td>${f(n.asist[k])}</td><td>${n.bos[k]?f(n.bos[k]):"–"}</td></tr>`).join("")}</tbody></table></div>
   <p class="muted small">İlk 3 gol tam, 4. ve 5. gol ×0,6, 6. golden sonrası ×0,3 sayılır. 2. Sezondan itibaren satır kart mevkisine göre seçilir: kartı ön libero olan DOS satırı, sol/sağ kanat Forvet satırı, sol/sağ orta saha Orta saha satırı. Ayrıca gol ve asistin artısı ve eksisi (katkı yok, penaltı kaçırma dahil) tablodakinin ×0,88'i. Penaltı golü normal golün yarısıdır. Bol gollü maçta orta saha ve forvetin gol ve asist değeri düşer: maçta 12 gol varsa ×1, 16 gol ×0,75 (en az ×0,7), 10 gol ×1,15 (en fazla).</p></details>
  <details class="card rdet"><summary>${zRIc("eldiven")}<h2>Yenilen gol</h2></summary><p class="muted small">Grubun maç başı gol ortalamasına göre bakılır (şu an <b>${fN(gyOrt())}</b>). Ortalamanın altında gol yiyen savunma artı alır, üstünde yiyen eksi.</p><div class="scroll-x"><table class="tbl"><thead><tr><th>Ortalamaya göre</th><th>Kaleci</th><th>Defans</th><th>Def. orta saha</th></tr></thead><tbody>
   ${n.savunma.map(([lim,v],i)=>`<tr><td>${i===0?Math.abs(lim)+"+ az":i===n.savunma.length-1?(n.savunma[i-1][0]+1)+"+ fazla":(()=>{const a=n.savunma[i-1][0]+1,b=lim;const t=x=>x<0?Math.abs(x)+" az":x>0?x+" fazla":"aynı";return a===b?t(a):t(a)+" – "+t(b)})()}</td><td>${f(v.KL)}</td><td>${f(v.DF)}</td><td>${f(v.DOS)}</td></tr>`).join("")}</tbody></table></div><p class="muted small">Kalecinin yediği penaltı golleri yarım gol sayılır.</p></details>
  <details class="card rdet"><summary>${zRIc("grafik")}<h2>Maç değerlendirmesi</h2></summary><p class="muted small">Yönetici maç skorunu girince oylama açılır. Oynayan herkes kendisi hariç tüm oyuncuları çok iyi, iyi, orta veya kötü diye oylar (en fazla 3 kişiye çok iyi, 3 kişiye kötü denebilir; iyi ve orta sınırsız); sonunda "çok iyi" dediklerinden birini maçın adamı, "kötü" dediklerinden birini fiyasko seçer. En çok seçilen oyuncular maçın adamı ve fiyasko olur; eşitlikte maç notu yüksek olan maçın adamı, düşük olan fiyasko olur, yine eşitse çıkmaz. Yönetici oylamayı kapatınca oyuncular aldıkları oyların ortalamasına göre sıralanır: 14 kişilik maçta ilk 3 çok iyi, sonraki 4 iyi, sonraki 4 orta, son 3 kötü olur. 6'dan az kişi oy verirse oylama sayılmaz: değerlendirme notu etkilemez, maçın adamı ve fiyasko çıkmaz. Kimin kime ne oy verdiğini sadece yönetici görür. Kurtarış sayısı tutulmadığı için kalecide değerlendirme daha ağır sayılır.</p>
   <div class="scroll-x"><table class="tbl"><thead><tr><th></th><th>Saha oyuncusu</th><th>Kaleci</th></tr></thead><tbody>${[1,2,3,4].map(k=>`<tr><td>${n.perf[k][1]}</td><td>${f(n.perf[k][0])}</td><td>${f(n.perfKL[k])}</td></tr>`).join("")}</tbody></table></div>
   <div class="rules">${row("Çizgiden çıkarma","+ forvetin o maçtaki gol değeri")}${row("Penaltı yaptırma","− forvet gol değerinin yarısı")}${row("Penaltı kaçırma","− atsaydı kazanacağı kadar")}${row("Penaltı kurtarma","+ forvetin o maçtaki gol değeri")}</div></details>
  <details class="card rdet"><summary>${zRIc("kisi")}<h2>Herkes için</h2></summary><div class="rules">${row("Maçın Adamı",f(n.motm))}${row("Fiyasko",f(n.fiy)+" (Kötü de seçildiyse "+f(n.fiy*n.fiyKotu)+")")}${row("Kendi kalesine gol",f(n.kk))}</div></details>
  <details class="card rdet"><summary>${zRIc("kart")}<h2>Kart</h2></summary><p>Eşik notu <b>maçın not ortalamasıdır</b>. Notu bunun üstünde olanın kartı yükselir, altında olanınki düşer: <b>kart değişimi = (not − eşik) × ${String(n.kat).replace(".",",")}</b>, tek maçta en fazla ±${fN(n.katMax)} (eski maçların etkisi dahil). Bir maçta yükselenlerle düşenlerin toplamı sıfıra yakındır, reytingler toplu şişmez.</p>
   <p class="muted small">Yüksek kartlı oyuncudan beklenti de yüksektir: maçtaki ortalama karttan her 1 puan yukarıda olan için eşik ${String(n.esikAdim).replace(".",",")} artar, aşağıda olan için azalır.</p></details>
  <details class="card rdet"><summary>${zRIc("grafik")}<h2>Karttaki özellikler</h2></summary><p>Kartın toplam değişimi maç notuna bağlıdır. Maçta yaptığın iş <b>kendi özelliğine</b> yazılır: gol bitiriciliği, asist pası, çok koşmak dayanıklılığı artırır; notun düşük olsa da bu özellik düşmez. Değişimin kalanı kart mevkinin önemli özelliklerine yayılır. Tek maçta bir özellik en çok <b>2 puan</b> oynar; notun tersi yönde iş (kötü maçta gol, iyi maçta düşük saha verisi) en çok <b>1 puan</b> yazılır. Kaleci sahada ya da saha oyuncusu kalede oynadıysa saha verisi yalnız notu etkiler, karta yazılmaz. Listelerde reyting tam sayıdır; küsuratlı hâli oyuncunun kartını açınca görünür.</p>
   <div class="rules">${row("Gol","bitiricilik ve pozisyon alma; hat-trick şut gücü")}${row("Asist","kısa pas ve vizyon; 2+ asist uzun pas")}${row("Defansta yenilen gol ve galibiyet","savunma bilinci, top kesme ve müdahaleye eşit")}${row("Kalecide yenilen gol","refleks ve yer tutma")}${row("Galibiyet (diğer mevkiler)","mevkinin oyun zekâsı: forvette pozisyon alma, orta sahada vizyon, kalecide yer tutma")}${row("Saha verisi","koşu, hız, pas, top kapma gibi veriler ilgili özelliğe")}${row("Kart düşerken","maçta yapılan iş düşüşten korunmaz ama ayrıca da düşmez; düşüş kartın geneline yayılır")}</div>
   <div class="rules">${row("Kurallar değişirse","sezon başından yeniden hesaplanır")}${row("Maç düzeltilirse","o maç ve sonraki maçlar yeniden hesaplanır")}${row("Maça gelmeyen","kartı değişmez")}${row("Reyting","listelerde tam sayı (74,99 → 74), kartı açınca ondalıklı görünür")}${row("Bir özellik başlangıçtan en fazla","±8")}${row("Eski maçların etkisi her maç","%5 azalır")}</div>
   <p class="muted small">Haftanın Takımı, form ve ortalamalar da maç notuna göre hesaplanır.</p></details>
  <details class="card rdet"><summary>${zRIc("yelek")}<h2>Sezon ve ödüller</h2></summary><div class="rules">${row("Sezon",sLen()+" maç (1. Sezon 8 maçtı); puan durumu ve istatistikler her sezon sıfırlanır, reyting devam eder")}${row("Puan durumu","galibiyet 3, beraberlik 1 puan. Sıralamaya girmek için sezonda en az "+REG_MIN+" maç gerekir; kalan maçlarla "+REG_MIN+"'ye yetişemeyen tablonun altında \"Sıralama dışı\" görünür (1. Sezonda 6. maçtan sonra en az 3 maç)")}${row("Sıralama","puan → ikili averaj → averaj → reyting. İkili averaj: puanı eşit oyuncuların birbirine rakip olduğu maçlarda kazandığı eksi kaybettiği. Tabloda İA işaretine dokununca görünür")}${row("Yedekler","puan tablosunun altında \"Yedekler · sıralamaya girmez\" başlığıyla görünür; şampiyon olamaz, krallık, mevki, Sezonun oyuncusu ve En çok gelişen ödüllerine girmez")}${row("Şampiyon","puan durumunda birinci")}${row("Yelek Kupası (2. Sezondan)","14 as oyuncu kurayla eşleşir, tek eleme: 1. tur 7 maç, 2. tur 3 maç (kurayla biri bay geçer), yarı final, final; toplam 13 hafta. Her hafta oynanan maç hem lig hem kupa maçıdır, o haftanın iki kaptanı kupada karşılaşır ve takımlar onların adını taşır. Kadroyu sistem o hafta gelenlerle adil kurar: kaptanlar ve kaleciler ayrı takımda, güç ve mevki dengeli, sezon boyu kimse hep zayıf tarafta kalmaz. Berabere maçta ligde herkese 1 puan, kupada penaltıları kazanan tur atlar. Kaptan gelemezse eşleşme sonraki haftaya kayar")}${row("En çok gelişen","sezon başından sonuna reytingi en çok artan; 2. Sezondan en az "+REG_MIN+" maç")}${row("Kupa şampiyonu","kupayı kazanan kaptan; finali kazanan takımdakiler madalya alır. Şampiyonluk kupa dolabına ve piyasa değerine öteki ödüller gibi girer (madalya piyasa değerine eklenmez). Final berabere biterse ödül töreni penaltı sonucu girilince açılır")}${row("Gol ve asist kralı","en çok gol / asist; eşitlikte daha az maçta yapan")}
   ${row("Sezonun oyuncusu","1. Sezon: mevki fark etmeksizin en çok Yelek puanı toplayan. 2. Sezondan: her maçta notun, kart mevkinin grubunun sezon ortalamasından farkı; bu farkların ortalaması, oynanan her maç için +0,03 eklenerek en yüksek olan. En az "+REG_MIN+" maç gerekir; sezon içinde o ana kadar oynanan maçların "+REG_MIN+"/"+sLen()+"'"+(sLen()===13?"ü":"si")+" kadar maçı olan ve "+REG_MIN+"'ye yetişebilen sıralanır")}${row("Mevki ödülleri","Yelek puanı: her maçta mevkinin en iyi 3 notu 3-2-1 puan (6 altı puan almaz); gol forvette +1, orta sahada +1,25, defansta +1,5; asist forvette +0,5, orta sahada +0,75, defans ve kalecide +1; kaleci ve defans, maç notundaki gol yeme aralığına göre puan alır: ortalamanın 3 gol altı kaleci +1,6 / defans +1,3, 1 gol altı +1 / +0,8, ortalama civarı +0,3 / +0,2. 1. Sezonda puanın hepsi sezonda en çok oynanan mevkide sayıldı. 2. Sezondan gol ve asist Yelek puanına ayrıca eklenmez, yalnız maç notu üzerinden sayılır")}${row("Mevki yarışı (2. Sezondan)","dört grup: Kaleci · Savunma (bek, stoper, ön libero) · Oyun kurucu (merkez, on numara, sol/sağ orta saha) · Hücum (sol/sağ kanat, santrfor). Herkes kart mevkisinin grubunda yarışır: nerede oynarsan oyna maç notun kart mevkinin kriterleriyle hesaplanır ve bu yarışa yazılır. Sıralama, notunun grubun ortalamasından farkı; sezonda oynanan her maç +0,03 ekler (maça gelen ödüllendirilir, hangi mevkide oynadığı fark etmez). Yarışa girmek için en az "+REG_MIN+" maç gerekir (sezon içinde o ana kadar oynanan maçların "+REG_MIN+"/"+sLen()+"'"+(sLen()===13?"ü":"si")+" kadar). Gol, asist ve gol yeme yalnız maç notunda sayılır. Kart mevkisi ön libero olan ön libero gibi, sol/sağ kanat olan forvet gibi, sol/sağ orta saha olan orta saha gibi puanlanır. Kaleci sahada ya da saha oyuncusu kalede oynarsa o maçın notu oynadığı yerin kriterleriyle hesaplanır, yine kendi yarışına yazılır. Kart mevkisini yönetici belirler; reyting bundan etkilenmez")}
   ${row("Düzeltilmiş ortalama","her oyuncuya 3 maç ekip ortalaması eklenmiş gibi hesaplanır; az maçla gelen tek parlak not öne geçemez")}</div></details>`;
}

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
const REPW=["Hakaret ya da küfür","Taciz ya da zorbalık","Uygunsuz fotoğraf ya da içerik","Diğer"];
const repBtns=(k,ref,pid,snap)=>`<span class="rpq">Neden şikâyet ediyorsun?</span>${REPW.map(w=>`<button class="kbkeep" data-act="repSend" data-k="${k}" data-ref="${esc(ref)}" data-id="${esc(pid)}" data-s="${esc(String(snap||"").slice(0,200))}" data-v="${esc(w)}">${w}</button>`).join("")}<button class="kbkeep" data-act="repAsk" data-v="">Vazgeç</button>`;
const modBtns=(ref,pid)=>`<button class="kbkeep" data-act="repAsk" data-v="${esc(ref)}">Şikâyet et</button><button class="kbkeep" data-act="blkSet" data-id="${esc(pid)}" data-v="1">Engelle</button>`;
function modRow(pid){if(!isMember()||!pid||pid===myPid())return"";const b=isBlk(pid),sh=S.sheet||{};
  return `<div class="modr">${sh.rep==="p"?repBtns("oyuncu","",pid,nameOf(pid)):`<button data-act="repAsk" data-v="p">Şikâyet et</button><button data-act="blkSet" data-id="${esc(pid)}" data-v="${b?0:1}">${b?"Engeli kaldır":"Engelle"}</button>`}</div>`}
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
  if(/[?&]code=/.test(location.search))history.replaceState(null,"",location.pathname+location.hash);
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
    if(isMember()){if(S.mem.player_id){S.me=S.mem.player_id;LS.set("y_me",S.me)}setTimeout(betPrefetch,400);rpc("push_prefs_get",{}).then(r=>{if(r&&r.ok){PUSH.off=r.off||[];PUSH.quiet=!!r.quiet;if(S.tab==="ben")render(true)}}).catch(()=>{});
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
function iabSteps(){const br=brName();return `<ol class="iabs"><li>${isIOS()?"Sağ üstteki <b>•••</b> düğmesine bas":"Sağ üstteki <b>⋮</b> düğmesine bas"}</li><li><b>${isIOS()?"Dış tarayıcıda aç":"Tarayıcıda aç"}</b>'ı seç</li><li>${br}'de açılınca Google ile giriş yap</li></ol>`}
function sheetInApp(){const u=curLink(),br=brName();
  return `<div class="ch"><div><div class="eyebrow">Giriş</div><h2>${br}'de aç</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
  <p class="muted">${esc(inAppName())} içindeki tarayıcıda Google ile giriş yapılamıyor. Yelek'i ${br}'de aç, giriş orada sorunsuz çalışır.</p>
  <a class="btn primary block" href="${esc(extLink(u))}" rel="noopener">${br}'de aç</a>
  <div class="iab"><b>Açılmazsa</b><span>${isIOS()?"Sağ üstteki <b>•••</b> düğmesine bas, <b>Dış tarayıcıda aç</b>'ı seç.":"Sağ üstteki <b>⋮</b> düğmesine bas, <b>Tarayıcıda aç</b>'ı seç."}</span><span>Ya da linki kopyalayıp ${isIOS()?"Safari'ye":"Chrome'a"} yapıştır:</span>
  <div class="surl"><input type="text" readonly value="${esc(u.replace(/^https?:\/\//,""))}" aria-label="Link"></div><button class="btn block" data-act="copy" data-txt="${esc(u)}">${ICON.copy} Linki kopyala</button></div>${OTP_ON?'<div class="orsep"><span>ya da burada e-postanla gir</span></div>':""}${otpForm()}`}
async function signIn(provider){if(inApp()){S.sheet={type:"inapp"};render(true);return}
  const sb=await authStart();if(!sb)return;
  const{error}=await sb.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+location.pathname}});
  if(error)toast(provider==="apple"?"Apple ile giriş şu an açık değil":"Google ile giriş şu an açık değil")}
async function signOut(){AUTH.byUser=true;LS.del("y_auth_bk");if(AUTH.sb){try{await AUTH.sb.auth.signOut()}catch(_){}}S.session=null;S.mem=null;S.admin=false;S.fol=false;S.sheet=null;S.view=null;S.f.setp="";S.f.leave=0;S.tab="mac";cacheClear();LS.del("y_me");S.me="";render(true);window.scrollTo(0,0);load(true)}
const G_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2-1.9 3.2-4.7 3.2-8.3z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.7 14c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2a11 11 0 0 0 0 9.9z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7l3.7 2.9C6.6 7.3 9.1 5.4 12 5.4z"/></svg>';
const APPLE_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7a4.6 4.6 0 0 0-3.6-2c-1.5-.2-3 .9-3.7.9s-2-.9-3.2-.8a4.8 4.8 0 0 0-4 2.4c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8 2.1-1.2 2.9-2.4a10 10 0 0 0 1.3-2.7c-.1 0-2.3-.9-2.3-3.9zM14 5.4a4.3 4.3 0 0 0 1-3.1 4.4 4.4 0 0 0-2.9 1.5 4.1 4.1 0 0 0-1 3c1.1.1 2.2-.5 2.9-1.4z"/></svg>';
// e-posta koduyla giriş: Supabase e-posta (SMTP) ayarı yapılınca true yapılır
const OTP_ON=true;
const SVG_MAIL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>';
const SVG_WAIT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10M7 21h10M8 3c0 4 8 5 8 9s-8 5-8 9M16 3c0 4-8 5-8 9s8 5 8 9"/></svg>';
const SVG_EXT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>';
function otpForm(){if(!OTP_ON)return"";const o=S.f.otp||(S.f.otp={email:"",code:"",sent:false});
  if(!o.sent)return `<form class="otpf" data-form="otpSend"><label class="f" for="otpEmail">E-posta adresin<input id="otpEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" data-bind="otp.email" value="${esc(o.email)}" placeholder="ornek@gmail.com"></label><button class="zd zd-ana hz-tam" type="submit"${o.busy?" disabled":""}>${o.busy?"Gönderiliyor…":"Giriş kodu gönder"}</button></form>`;
  return `<form class="otpf" data-form="otpVerify"><div class="otph"><span class="fwi">${SVG_MAIL}</span><b>E-postana bak</b><p><b>${esc(o.email)}</b> adresine bir giriş kodu gönderdik. Gelmediyse gereksiz klasörüne bak.</p></div><input id="otpCode" class="otpc" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" data-bind="otp.code" value="${esc(o.code)}" placeholder="Kod" aria-label="Giriş kodu"><button class="zd zd-ana hz-tam" type="submit"${o.busy?" disabled":""}>${o.busy?"Kontrol ediliyor…":"Giriş yap"}</button></form><div class="otpa"><button class="lnk" type="button" data-act="otpReset">E-postayı değiştir</button><form data-form="otpSend"><button class="lnk" type="submit"${o.busy?" disabled":""}>Yeni kod gönder</button></form></div>`}
function loginBtns(){if(S.f.otp&&S.f.otp.sent)return `<div class="lgb">${otpForm()}</div>`;
  return `<div class="lgb">${inApp()?"":`<button class="zd zd-koyu hz-tam" data-act="oauth" data-v="google"><span class="hz-g">${G_SVG}</span>Google ile devam et</button>${OTP_ON?'<div class="orsep"><span>ya da e-postayla</span></div>':""}`}${otpForm()}</div>`}
function sheetLogin(){const sent=!!(S.f.otp&&S.f.otp.sent);
  return `<div class="ch"><div><h2>${sent?"Kodu gir":"Giriş yap"}</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
   <div class="hzf">${loginBtns()}</div>
   <p class="flpriv">Yöneticin sadece adını, e-postanı ve profil fotoğrafını görür. <a href="gizlilik.html">Gizlilik</a></p>`}
function claimList(){const g=S.gate&&!isMember();if(g){if(!S.vit){vitrinLoad();return[]}return(S.vit.players||[]).map(p=>({id:p.id,n:p.n}))}return S.players.map(p=>({id:p.id,n:p.name}))}
function tnCard(name,ep,alt,age){const pos=GROUP_POS[EPOS[ep]?.[0]]||"Orta saha";const a={};for(const[k,,,subs]of attrSet(pos))for(const[sk]of subs)a[k+"_"+sk]=65;
  return{name,epos:ep,alt:alt&&alt!==ep?alt:"",age,attrs:cleanAttrs(pos,a)}}
function newCardForm(){const c=S.f.nc||(S.f.nc={name:"",epos:"MO",alt:"",age:""});
  return `<div class="ncf hzf"><label class="f" for="ncName">Ad soyad<input id="ncName" type="text" maxlength="40" autocomplete="name" data-bind="nc.name" value="${esc(c.name)}" placeholder="Adın ve soyadın"></label>
    <div class="grid2"><label class="f" for="ncPos">Mevki${posSelect("ncPos","nc.epos",c.epos)}</label><label class="f" for="ncAlt">Alternatif mevki${posSelect("ncAlt","nc.alt",c.alt,true,c.epos)}</label></div>
    <label class="f" for="ncAge">Yaş<input id="ncAge" type="number" inputmode="numeric" min="13" max="80" data-bind="nc.age" value="${esc(c.age)}" placeholder="Yaşın"></label>
    <div class="hz-dug">${zDug("Kart isteği gönder","ncReq","","ana")}</div></div>`}
function pickRows(){const L=claimList().slice().sort((a,b)=>a.n.localeCompare(b.n,"tr"));const q=trq(S.f.clq||"");const v=S.f.claim||"";
  if(!L.length)return `<p class="fpe">Kartlar yükleniyor…</p>`;const R=q?L.filter(p=>trq(p.n).includes(q)):L;
  if(!R.length)return `<p class="fpe">Bu adla kart yok.</p>`;
  return `<div class="zcip hz-cip">${R.map(p=>`<button type="button" class="zcp${p.id===v?" on":""}" data-act="pick" data-id="${esc(p.id)}" aria-pressed="${p.id===v}">${zAv({id:p.id,name:p.n},28)}<span>${esc(p.n)}</span></button>`).join("")}</div>`}
function pickBox(btn){const n=claimList().length;
  return `${n>8?`<input type="text" id="clQ" class="hz-ara" enterkeyhint="search" value="${esc(S.f.clq||"")}" placeholder="Adını ara" autocomplete="off" aria-label="Kart ara">`:""}<div id="clR">${pickRows()}</div><div class="hz-dug">${zDug(btn,"joinReq",S.f.claim?"":" disabled","ana")}</div>`}
function tmHead(kick){return hzTakimBas(kick)}
const flFoot=(del)=>S.session?`<div class="hz-ayak"><span>${esc(S.session.user?.email||"")}</span><button class="zlnk" data-act="signOut">Çıkış yap</button>${del?'<button class="zlnk hz-red" data-act="delAcc">Hesabı sil</button>':""}</div>`:"";
function joinFlow(sess){const L=(k,t)=>`<button class="zlnk hz-lnk" data-act="${k[0]}"${k[1]||""}>${t}</button>`;
  if(!sess)return hzTakimBas(S.viaLink?"Davet edildin":"Takım")+`<div class="hz-dug">${zDug("Giriş yap ve katıl","loginSheet","","ana")}${zDug("Oynamıyorum, sadece takip edeceğim","intSet",' data-v="takip"',"gri")}</div>`;
  const st=S.mem?.status||"yok";
  if(st==="bekliyor")return hzTakimBas("Katılma isteği")+hzBekle()+flFoot();
  if(st==="reddedildi")return hzTakimBas("Katılma isteği")+zBlok("gri",`<div class="hz-bek"><span class="hz-bi">${ICON.x}</span><b>İsteğin onaylanmadı</b></div>`)+myTeamsList()+flFoot();
  return hzTakimBas("Takıma katıl")+(S.f.ncOpen?zKart(`<b class="zk-b">Yeni kart iste</b>${newCardForm()}`)+L(["tog",' data-k="ncOpen"'],"Listeden kartımı seçeyim"):zKart(`<b class="zk-b">Hangisi sensin?</b>${pickBox("Katılma isteği gönder")}`)+L(["tog",' data-k="ncOpen"'],"Kartım listede yok"))
    +(LS.get("y_kat")===String(TID)?L(["intSet",' data-v="takip"'],"Vazgeç, takibe dön"):"")+myTeamsList()+flFoot()}
/* 3B · Hesap: giriş, karşılama, katılma, Takımlarım, Hesap */
function hzBekle(){const cl=S.mem.claim,nc=S.mem.new_card;const nm=cl?(claimList().find(p=>p.id===cl)||{}).n:nc?nc.name:"";
  return zBlok("acik",`<div class="hz-bek"><span class="hz-bi">${SVG_WAIT}</span><b>İsteğin yöneticide</b>${nm?`<small>${esc(nm)} · ${cl?"seçtiğin kart":"yeni kart"}</small>`:""}</div>${waitPush()}`)
    +(S.f.chg?zKart(`<b class="zk-b">Hangisi sensin?</b>${pickBox("Seçimi güncelle")}`)+`<button class="zlnk hz-lnk" data-act="tog" data-k="chg">Vazgeç</button>`:`<button class="zlnk hz-lnk" data-act="tog" data-k="chg">Yanlış kart mı? Değiştir</button>`)}
function hzTakimBas(ust){const c=S.tcard;if(c===undefined&&TID>0){S.tcard=null;tcardLoad()}const nm=(c&&c.name)||S.settings.group_name||"Takım";
  const meta=c?[c.players?c.players+" oyuncu":"",((GUNLER[+c.day]||"")+" "+String(c.time||"").slice(0,5)).trim(),c.season?c.season+". Sezon":""].filter(Boolean).join(" · "):"";
  return `<header class="hz-tb"><span class="hz-tav">${S.logo?`<img src="${esc(S.logo)}" alt="">`:`<i>${esc(initials(nm))}</i>`}</span><small>${esc(ust)}</small><h1>${esc(nm)}</h1>${meta?`<p>${esc(meta)}</p>`:""}</header>`}
function hzDavet(sess){const c=S.tcard;if(c===undefined&&TID>0){S.tcard=null;tcardLoad()}
  if(!c)return `<div class="vskl"><i style="height:260px"></i></div>`;
  return hzTakimBas(S.viaLink?"Davet edildin":"Takım")+zKart(`<b class="hz-q">Bu takımda oynuyor musun?</b>`,"hz-qk")
    +`<div class="hz-dug">${zDug("Evet, oynuyorum · Takıma katıl","intSet",' data-v="katil"',"ana")}${c.followable?zDug("Hayır, sadece takip edeceğim",sess?"folJoin":"folLogin","","gri"):""}${!sess?`<button class="zlnk hz-lnk" data-act="loginSheet">Zaten üyeysen giriş yap</button>`:""}</div>`
    +(sess?myTeamsList()+flFoot():"")}
function hzLogo(){return `<div class="hz-logo"><span class="hz-y" aria-hidden="true"><i>Y</i></span><b>Yelek</b></div>`}
function hzSlaytlar(){const fc=(r,m,a,i)=>fcKart({r,mev:m,tk:"YL",ad:a,ini:i,boy:"o"});
  const SL=[[`<div class="hz-v2"><span class="hz-fw">${fc(78,"FV","Onur","OS")}</span><span class="hz-fw">${fc(81,"OS","Emre","EK")}</span></div>`,"Takımının kendi ligi","Her maçtan sonra oyla, notunu gör, kartın büyüsün."],
    [`<div class="hz-mk"><b>Kerem A. nasıl oynadı?</b><div class="hz-4"><span>Çok iyi</span><span class="on">İyi</span><span>Orta</span><span>Kötü</span></div></div>`,"Maç sonu oylaması","Herkes takım arkadaşına not verir. Kimin ne verdiği gizli kalır."],
    [`<div class="hz-mk">${[["Emre K.",12],["Burak T.",10],["Mert Y.",9],["Ozan E.",7]].map(([n,v],i)=>`<div class="hz-sr"><i>${i+1}</i><span>${n}</span><b>${v}</b></div>`).join("")}</div>`,"Puan durumu ve krallıklar","Her hafta yeni sıralama, sezon sonunda ödül töreni."],
    [`<div class="hz-vs"><span><small>Kartallar</small><b>74,6</b></span><em>VS</em><span class="b"><small>Şimşekler</small><b>74,4</b></span></div>`,"Dengeli kadro","Yönetici kadroyu seçer, uygulama reytinglere göre iki dengeli takım kurar."],
    [`<div class="hz-bub"><span><small>Kerem A.</small>Kaleye kim geçiyor?</span><span class="ben">İlk yarı bende</span><span><small>Barış K.</small>Bu maç bizim</span></div>`,"Soyunma odası","Kadro açıklanınca takımının özel sohbeti açılır. Rakip göremez."],
    [`<div class="hz-2b"><span class="m"><b>Tahmin</b><small>Sikke temsili</small></span><span class="t"><b>Düello</b><small>“Senden çok gol atarım”</small></span></div>`,"Tahmin ve düello","Para yok, bahis değil; sadece keyfine. 18 yaş ve üzeri için."]];
  return `<div class="hz-sl" id="ldx">${SL.map(([v,t,d])=>`<div class="hz-s"><div class="hz-h" aria-hidden="true">${v}</div><h2>${t}</h2><p>${d}</p></div>`).join("")}</div><div class="ldd hz-dt">${SL.map((_,i)=>`<i${i?"":' class="on"'}></i>`).join("")}</div>`}
function hzGirisDug(){return `<div class="hz-dug">${inApp()?"":`<button class="zd zd-koyu" data-act="oauth" data-v="google"><span class="hz-g">${G_SVG}</span>Google ile devam et</button>`}${OTP_ON?zDug("E-postayla devam et","loginSheet","",inApp()?"koyu":"gri"):""}</div>`}
function hzTakimlarIc(){if(!S.hub){hubLoad();return `<div class="vskl"><i style="height:180px"></i></div>`}
  const M=S.hub.mine||[];const TAG={yonetici:"Oyuncu · yönetici",uye:"Oyuncu",bekliyor:"Onay bekliyor",takim_onay:"Takım onayı bekliyor · genelde 1 gün",takip:"Takipçi"};let h="";
  if(M.length)h+=`<section class="zliste hz-tl">${M.map(t=>{const cur=t.id===TID;const go=!cur&&t.tag!=="takim_onay";const tg=go?"button":"div";
      return `<div class="hz-tr"><${tg} class="zs"${go?` data-act="teamGo" data-id="${t.id}" data-v="${esc(t.slug||"")}"`:""}><span class="zs-i">${zAv({id:"t"+t.id,name:t.name},44,cur?3:4)}</span><span class="zs-t"><b>${esc(t.name)}</b><small>${TAG[t.tag]||""}</small></span>${cur?`<span class="zs-s hz-tik">${zIc("tik",22)}<span class="hz-gz">Şu an bu takım</span></span>`:go?`<i class="zs-o">${ZOK}</i>`:""}</${tg}>${t.tag==="takip"?zDug("Bırak","folSet",` data-id="${t.id}" data-v="0" aria-label="${esc(t.name)} takibini bırak"`,"gri"):""}</div>`}).join("")}</section>`;
  h+=`<div class="hz-iki">${zDug("Takıma katıl","tog",' data-k="hkod" aria-expanded="'+!!S.f.hkod+'"',"gri")}${zDug("Takım kur","teamNew","","koyu")}</div>`;
  if(S.f.hkod)h+=zKart(`<form class="hzf hz-kod" data-form="tcode"><label class="f" for="tCode">Takım kodu<input type="text" id="tCode" data-bind="tcode" value="${esc(S.f.tcode||"")}" autocomplete="off" autocapitalize="off"></label>${zDug("Devam","","","ana")}</form>`);
  return h}
function hzTakimlar(){if(!S.session)return `<section class="zliste">${zSatir({t:"Giriş yap",act:"loginSheet"})}</section>`;
  return hzTakimlarIc()+(S.fol||!isMember()?`<section class="zliste">${zSatir({t:"Çıkış yap",act:"signOut"})}${zSatir({t:"Hesabımı sil",act:"delAcc",cls:"hz-red"})}</section>`:"")}
function hzHesap(){if(!S.session)return"";const u=S.session.user||{},md=u.user_metadata||{};const p=S.me&&P(S.me);
  const kv=(l,v,sag)=>`<div class="zs hz-kv"><span class="zs-t"><small>${l}</small><b>${v}</b></span>${sag||""}</div>`;const yas=p?ageOf(p):null;
  let h=`<section class="zliste">${kv("Ad",esc((p?p.name:md.full_name||md.name)||"–"))}${kv("E-posta",esc(u.email||"–"))}`;
  if(p){h+=kv("Yaş",yas!=null?String(yas):"Girilmedi · Tahmin için gerekli");
    h+=S.admin?`<button class="zs hz-kv" data-act="hzFoto"><span class="zs-t"><small>Fotoğraf</small><b>Değiştir</b></span>${zAv(p,40)}</button>`:kv("Fotoğraf",photoOf(p.id)?"Var":"Yok",zAv(p,40))}
  if(isMember())h+=zSatir({t:"Bildirim izni",sag:PUSH.st==="acik"?"açık":PUSH.st==="?"?"…":"kapalı",act:"setp",at:' data-v="ayar"'});
  h+=`</section><section class="zliste">${zSatir({t:"Takımlarım",act:"hub"})}${zSatir({t:"Gizlilik",act:"gizlilik"})}${zSatir({t:"Kurallar ve yardım",act:"tab",at:' data-tab="kurallar"'})}${zSatir({t:"Destek ve şikâyet",act:"setp",at:' data-v="destek"'})}${zSatir({t:"Çıkış yap",act:"signOut"})}</section>`;
  return h+`<section class="zliste">${S.mem&&S.mem.status==="onayli"?zSatir({t:S.f.leave?"Emin misin? Tekrar dokun":"Takımdan ayrıl",act:"leaveTeam",cls:"hz-red"}):""}${zSatir({t:"Hesabımı sil",act:"delAcc",cls:"hz-red"})}</section>`}
/* takımlar */
async function teamsLoad(){if(!S.session)return;try{S.myTeams=await rpc("my_teams",{})}catch(_){S.myTeams=[]}render(true)}
function teamGo(id,slug){cacheClear();LS.set("y_team",String(id));LS.del("y_me");location.href=location.pathname}
function myTeamsList(){if(!S.session)return"";if(!S.myTeams){teamsLoad();return""}const L=S.myTeams.filter(t=>t.id!==TID);if(!L.length)return"";
  return `<section class="zliste hz-mtl">${L.map(t=>{const w=t.status==="takim_onay";return zSatir({ic:zAv({id:"t"+t.id,name:t.name},40,4),t:esc(t.name),alt:w?"Takım onayı bekliyor · genelde 1 gün":t.status==="bekliyor"?"Onay bekliyor":t.role==="yonetici"?"Oyuncu · yönetici":"Oyuncu",act:w?"":"teamGo",at:w?"":` data-id="${t.id}" data-v="${esc(t.slug||"")}"`})}).join("")}</section>`}
const FTABS=["mac","gecmis","lig","kupa","kartlar","takimlar"],FBLOCK=["open","viewm","seasonStory","story","stDetail","cmpOpen","pmOpen","tab"];
const ICON_EYE='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
function folBar(){return `<section class="card folb"><span class="seti">${ICON_EYE}</span><span class="setx"><b>${esc(S.settings.group_name||"")}</b><small>Takip ediyorsun · fikstür ve puan durumu</small></span><button class="btn sm" data-act="ligs">Ligler</button></section><section class="card folk"><span class="setx"><b>Bu takımda oynuyor musun?</b><small>Şu an sadece izliyorsun. Kartın ve oylama için takıma katıl.</small></span><button class="btn sm primary" data-act="folKatil">Takıma katıl</button></section>${pushAsk()}`}
async function hubLoad(){let r=null;try{r=await rpc("teams_hub",{})}catch(_){}S.hub={mine:(r&&r.mine)||[],all:(r&&r.all)||[]};render(true)}
const HTAG={yonetici:"Yönetici",uye:"Üye",bekliyor:"Onay bekliyor",takim_onay:"Takım onayı bekliyor",takip:"Takip"};
function hubResults(){const H=S.hub||{all:[]};const mine=new Map((H.mine||[]).map(t=>[t.id,t]));const q=trq(S.f.hq||"");
  const L=q?H.all.filter(t=>trq(t.name).includes(q)):H.all.filter(t=>!mine.has(t.id)).slice(0,8);
  if(!L.length)return `<p class="muted small hube">${q?"Bu adla takım yok.":"Şimdilik başka takım yok."}</p>`;
  return L.map(t=>{const m=mine.get(t.id);const btn=m&&m.tag!=="takip"?`<span class="htag">${HTAG[m.tag]||""}</span>`:`<span class="hbt"><button class="btn sm primary" data-act="hubJoin" data-id="${t.id}" data-v="${esc(t.slug||"")}">Katıl</button>${t.followable&&!m?`<button class="btn sm" data-act="folSet" data-id="${t.id}" data-v="1">Sadece takip</button>`:""}</span>`;
    return `<div class="hrow"><span class="seti">${SI.grup}</span><span class="setx"><b>${esc(t.name)}</b><small>${t.field?esc(t.field)+" · ":""}${t.players} oyuncu</small></span>${btn}</div>`}).join("")}
function hubBody(){return hzTakimlarIc()}
function sheetHub(){return `<div class="ch"><div><h2>Takımlarım</h2></div><button class="btn sm" data-act="close">Kapat</button></div>${S.session?hzTakimlarIc():`<div class="hzf">${loginBtns()}</div>`}`}
function uaShort(u){u=String(u||"");const os=/iPhone|iPad/.test(u)?"iPhone":/Android/.test(u)?"Android":/Mac OS/.test(u)?"Mac":/Windows/.test(u)?"Windows":"";const br=/CriOS|Chrome/.test(u)?"Chrome":/Instagram/.test(u)?"Instagram":/Safari/.test(u)?"Safari":/Firefox/.test(u)?"Firefox":"";return [os,br].filter(Boolean).join(" · ")}
function sheetBkKey(){const hd=`<div class="ch"><div><div class="eyebrow">Dış yedek</div><h2>Yedek anahtarı</h2></div><button class="btn sm" data-act="close">Kapat</button></div>`;
  if(!S.f.bk)return hd+`<p class="muted">Yeni bir anahtar oluşturulacak. Varsa eski anahtar geçersiz olur; GitHub'daki değeri de yenisiyle değiştirmen gerekir.</p><button class="btn primary block" data-act="bkKey" data-v="1">Anahtarı oluştur</button>`;
  return hd+`<div class="dacl"><p><b>Bu anahtar bir daha gösterilmeyecek.</b></p><div class="surl"><input type="text" readonly value="${esc(S.f.bk)}" aria-label="Yedek anahtarı"></div><button class="btn primary block" data-act="copy" data-txt="${esc(S.f.bk)}">${ICON.copy} Kopyala</button>
    <ol class="bkl"><li>GitHub'da <b>mhrcynk/yelek</b> → Settings → Secrets and variables → Actions</li><li><b>New repository secret</b>: adı <code>YELEK_YEDEK_ANAHTAR</code>, değeri bu anahtar</li><li>Actions → <b>Haftalık dış yedek</b> → <b>Run workflow</b> ile ilk yedeği hemen al</li><li>Anahtarın bir kopyasını şifre yöneticinde sakla; yoksa yedekler açılamaz</li></ol></div>`}
function platLinks(t){const r=(l,u)=>`<div class="plr"><small>${l}</small><span>${esc(u.replace(/^https?:\/\//,""))}</span><button class="btn sm" data-act="copy" data-txt="${esc(u)}">${ICON.copy} Kopyala</button></div>`;
  return `<div class="plx">${r("Uygulama linki · herkes",APPL)}<div class="plr"><small>Takım kodu</small><span>${esc(t.slug||"")}</span><button class="btn sm" data-act="copy" data-txt="${esc(t.slug||"")}">${ICON.copy} Kopyala</button></div><button class="lnk" data-act="platL" data-id="">Gizle</button></div>`}
function sheetDelAcc(){const hd=`<div class="ch"><div><h2>Hesabımı sil</h2></div><button class="btn sm" data-act="close">Kapat</button></div>`;
  if(!S.session)return "";const c=S.f.dac;if(c===undefined){S.f.dac=null;rpc("my_account_check",{}).then(r=>{S.f.dac=r||{solo_admin:[]};render(true)}).catch(()=>{S.f.dac={solo_admin:[]};render(true)})}
  if(!c)return hd+`<div class="vskl"><i style="height:120px"></i></div>`;
  const solo=c.solo_admin||[];
  if(solo.length)return hd+zBlok("sari",`<b class="zk-b">${solo.map(esc).join(", ")}</b><p class="hz-p">Takımın tek yöneticisisin. Önce Üyeler'den başka birini yönetici yap ya da takımı sil.</p>`)+`<div class="hz-dug">${zDug("Tamam","close","","gri")}</div>`;
  return hd+zKart(`<b class="zk-b">${esc(S.session.user?.email||"")}</b><ul class="hz-ul"><li>Giriş hesabın ve takım üyeliklerin kaldırılır</li><li>Takip ettiğin ligler ve bildirim ayarların silinir</li><li>Oyuncu kartın ve maç istatistiklerin takımda kalır; kart artık hesabına bağlı olmaz</li></ul><p class="hz-p">Geri alınamaz. Onay için <b>SİL</b> yaz.</p><div class="hzf"><input type="text" data-bind="dacT" value="${esc(S.f.dacT||"")}" placeholder="SİL" autocomplete="off" autocapitalize="characters" aria-label="Onay"></div>`)
    +`<div class="hz-dug">${zDug(S.f.dacBusy?"Siliniyor…":"Hesabımı kalıcı olarak sil","delAccGo",S.f.dacBusy?" disabled":"","kirmizi")}</div>`}
function sheetTeamNew(){if(S.f.tnSent)return `<div class="ch"><div><h2>İsteğin gönderildi</h2></div><button class="btn sm" data-act="close">Kapat</button></div>`+zBlok("acik",`<div class="hz-bek"><span class="hz-bi">${SVG_WAIT}</span><b>${esc(S.f.tnSent)}</b><small>Genelde 1 gün içinde onaylanır</small></div>`)+`<section class="zliste">${zSatir({t:"Onaylanınca bildirim gelir",alt:"Durumu Takımlarım'da görünür",act:"hub"})}${zSatir({t:"Sorun olursa bize yaz",alt:"Gizlilik sayfasındaki e-posta",act:"gizlilik"})}</section>`+`<div class="hz-dug">${zDug("Tamam","close","","ana")}</div>`;const f=S.f.tn||(S.f.tn={name:"",field:"",day:1,time:"21:00",ig:"",pn:(S.session?.user?.user_metadata?.full_name||"").trim().slice(0,40),epos:"MO",alt:"",age:""});
  if(!S.session)return `<div class="ch"><div><h2>Takım kur</h2></div><button class="btn sm" data-act="close">Kapat</button></div><div class="hzf">${loginBtns()}</div>`;
  return `<div class="ch"><div><h2>Takım kur</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
    <form data-form="teamNew" class="hzf">${zKart(`<b class="zk-b">Takım</b>
    <label class="f" for="tnName">Takım adı<input id="tnName" type="text" maxlength="40" required data-bind="tn.name" value="${esc(f.name)}" placeholder="Örn. Çarşamba Gücü"></label>
    <label class="f" for="tnField">Halı saha<input id="tnField" type="text" maxlength="60" data-bind="tn.field" value="${esc(f.field)}" placeholder="Örn. Yıldız Halı Saha"></label>
    <div class="grid2"><label class="f" for="tnDay">Maç günü<select id="tnDay" data-bind="tn.day">${GUNLER.map((g,i)=>`<option value="${i}"${+f.day===i?" selected":""}>${g}</option>`).join("")}</select></label>
    <label class="f" for="tnTime">Maç saati${timeSel("tnTime","tn.time",f.time)}</label></div>
    <label class="f" for="tnIg">Instagram hesabı (isteğe bağlı)<input id="tnIg" type="text" maxlength="30" data-bind="tn.ig" value="${esc(f.ig)}" placeholder="@takimhesabi" autocapitalize="off"></label>`)}
    ${zKart(`<b class="zk-b">Senin kartın</b>
    <label class="f" for="tnPn">Ad soyad<input id="tnPn" type="text" maxlength="40" autocomplete="name" data-bind="tn.pn" value="${esc(f.pn||"")}" placeholder="Adın ve soyadın"></label>
    <div class="grid2"><label class="f" for="tnPos">Mevki${posSelect("tnPos","tn.epos",f.epos||"MO")}</label><label class="f" for="tnAlt">Alternatif mevki${posSelect("tnAlt","tn.alt",f.alt||"",true,f.epos||"MO")}</label></div>
    <label class="f" for="tnAge">Yaş<input id="tnAge" type="number" inputmode="numeric" min="13" max="80" data-bind="tn.age" value="${esc(f.age||"")}" placeholder="Yaşın"></label>`)}
    <div class="hz-dug"><button class="zd zd-ana" type="submit" ${S.f.tnBusy?"disabled":""}>${S.f.tnBusy?"Gönderiliyor…":"Takım isteği gönder"}</button></div></form>`}
function memCard(){if(!S.session)return zBlok("sari",`<div class="zoy"><span><b>Hesabınla giriş yap</b></span>${zDug("Giriş yap","loginSheet","","koyu")}</div>`,"hz-mc");
  const st=S.mem?.status||"yok";
  if(st==="bekliyor")return hzBekle()+flFoot();
  if(st==="reddedildi")return zBlok("gri",`<div class="hz-bek"><span class="hz-bi">${ICON.x}</span><b>İsteğin onaylanmadı</b></div>`)+flFoot();
  if(st==="yok")return zKart(S.f.ncOpen?`<b class="zk-b">Yeni kart iste</b>${newCardForm()}`:`<b class="zk-b">${esc(S.settings.group_name||"Takım")} takımına katıl</b>${pickBox("Katılma isteği gönder")}`,"hz-mc")
    +`<button class="zlnk hz-lnk" data-act="tog" data-k="ncOpen">${S.f.ncOpen?"Listeden kartımı seçeyim":"Kartım listede yok"}</button><div class="hz-dug">${zDug("Kendi takımını kur","teamNew","","koyu")}</div>${myTeamsList()}${flFoot()}`;
  return ""}
function accountFoot(){return S.session?`<p class="muted small" style="text-align:center;margin:6px 0 0">${esc(S.session.user?.email||"")} · ${S.mem?.role==="yonetici"?"Yönetici · ":""}<button class="lnk" data-act="signOut">Çıkış yap</button></p>`:""}

/* yönetici: üyeler */
async function memLoad(){const a=await A("admin_members",{});S.memList=a?.rows||[];render(true)}
function adminMembers(){if(!S.admin)return"";if(!S.memList){memLoad();return `<div class="vskl"><i style="height:90px"></i><i style="height:180px"></i></div>`}
  const L=S.memList,pend=L.filter(m=>m.status==="bekliyor"),ok=L.filter(m=>m.status==="onayli");const myId=S.session?.user?.id;
  const taken=new Set(ok.map(m=>m.player_id).filter(Boolean));
  const opt=sel=>`<option value="">Kart seç…</option>`+S.players.filter(p=>!taken.has(p.id)||p.id===sel).sort((a,b)=>a.name.localeCompare(b.name,"tr")).map(p=>`<option value="${esc(p.id)}"${p.id===sel?" selected":""}>${esc(p.name)}</option>`).join("");
  const av=m=>`<span class="mav">${m.avatar?`<img src="${esc(m.avatar)}" alt="" referrerpolicy="no-referrer">`:esc(initials(m.name||m.email||"?"))}</span>`;
  const f=S.f.mem||(S.f.mem={});
  const pc=m=>{if(m.new_card&&!f["x_"+m.user_id]){const c=m.new_card;
      return `<div class="mreq"><div class="mrqh">${av(m)}<span class="setx"><b>${esc(m.name||c.name)}</b><small>${esc(m.email||"")}</small></span></div>
      <p class="mcl">Yeni kart istiyor: <b>${esc(c.name)}</b> · ${esc(EPOS[c.epos]?.[1]||c.epos)}${c.alt?" / "+esc(EPOS[c.alt]?.[1]||c.alt):""} · ${c.age} yaş</p>
      <div class="btns2"><button class="btn ghost" data-act="memNo" data-id="${esc(m.user_id)}">Reddet</button><button class="btn primary" data-act="memNew" data-id="${esc(m.user_id)}">Kartı oluştur ve onayla</button></div>
      <button class="lnk" data-act="tog" data-k="mem_x" data-u="${esc(m.user_id)}">Mevcut bir karta bağla</button></div>`}
    const cl=m.claim&&P(m.claim);const sel=f["p_"+m.user_id]||m.claim||"";const adm=!!f["r_"+m.user_id];
    return `<div class="mreq"><div class="mrqh">${av(m)}<span class="setx"><b>${esc(m.name||"İsimsiz")}</b><small>${esc(m.email||"")}</small></span></div>
      <p class="mcl">${cl?`Kendini <b>${esc(cl.name)}</b> olarak tanıttı`:"Kart seçmedi, aşağıdan sen bağla"}</p>
      <label class="f">Bağlanacak kart<select data-bind="mem.p_${esc(m.user_id)}">${opt(sel)}</select></label>
      <button class="mrl${adm?" on":""}" data-act="memRole" data-id="${esc(m.user_id)}" role="switch" aria-checked="${adm}"><span><b>Yönetici yap</b><small>Ayarları ve üyeleri yönetebilir</small></span><i class="sw ${adm?"on":""}"><i></i></i></button>
      ${(()=>{const hd=sel&&ok.find(o=>o.player_id===sel&&o.user_id!==m.user_id);return hd?`<div class="mtk"><b>Bu kart zaten bağlı</b><span>${esc(P(sel)?.name||"Kart")}, <b>${esc(hd.name||hd.email||"başka bir hesap")}</b>${hd.email&&hd.name?" ("+esc(hd.email)+")":""} hesabına bağlı. Aynı kişinin ikinci hesabıysa kartı bu hesaba taşı; eski hesap üye kalır ama kartsız olur, istersen aşağıdaki listeden kaldırırsın.</span></div>
      <div class="btns2"><button class="btn ghost" data-act="memNo" data-id="${esc(m.user_id)}">Reddet</button><button class="btn primary" data-act="memMove" data-id="${esc(m.user_id)}">Kartı taşı ve onayla</button></div>`:`<div class="btns2"><button class="btn ghost" data-act="memNo" data-id="${esc(m.user_id)}">Reddet</button><button class="btn primary" data-act="memOk" data-id="${esc(m.user_id)}">Onayla</button></div>`})()}</div>`};
  const or=m=>{const pl=m.player_id&&P(m.player_id);const me=m.user_id===myId;const ask=S.f.memDel===m.user_id;
    return `<div class="setr nolink">${av(m)}<span class="setx"><b>${esc(pl?pl.name:(m.name||m.email))}${m.role==="yonetici"?' <i class="mtag">Yönetici</i>':""}</b><small>${esc(m.email||"")}${pl?"":" · kart bağlı değil"}</small></span>
      ${me?'<span class="mme">Sen</span>':ask?`<button class="btn sm danger" data-act="memNo" data-id="${esc(m.user_id)}">Kaldır</button><button class="btn sm ghost" data-act="memDel" data-id="">Vazgeç</button>`:`<button class="mdel" data-act="memDel" data-id="${esc(m.user_id)}" aria-label="Üyeliği kaldır">${ICON.x}</button>`}</div>`};
  return `${pend.length?`<section class="sgrp"><h3>Onay bekleyen · ${pend.length}</h3><div class="mreqs">${pend.map(pc).join("")}</div></section>`:""}
    <section class="sgrp"><h3 class="mh3">Onaylı · ${ok.length}<button class="mref" data-act="memLoad" aria-label="Yenile">${ICON.refresh||"Yenile"}</button></h3>${ok.length?`<div class="sbox">${ok.map(or).join("")}</div>`:xinfo("Henüz onaylı üye yok.")}</section>
    `}

/* vitrin: giriş yapmamış ziyaretçiye görünen sayfa */
async function vitrinLoad(){try{S.vit=await rpc("vitrin",{})}catch(_){S.vit=null}render(true)}
async function tcardLoad(){try{S.tcard=await rpc("team_card",{})}catch(_){S.tcard=null}render(true)}
function iabCard(){const br=brName(),u=curLink();
  return zKart(`<b class="zk-b">${esc(inAppName())} tarayıcısı</b><div class="hzf">${otpForm()}</div><div class="hz-dug"><a class="zd zd-gri" href="${esc(extLink(u))}" rel="noopener">${br}'de aç</a></div>
    <details class="fdet"><summary>${br}'de açılmazsa</summary>${iabSteps()}<button class="btn block" data-act="copy" data-txt="${esc(u)}">${ICON.copy} Linki kopyala</button></details>`,"hz-iab")}
function ldBind(){const sc=document.getElementById("ldx");if(!sc||sc._b)return;sc._b=1;const ds=sc.nextElementSibling;if(!ds||!ds.classList.contains("ldd"))return;
  sc.addEventListener("scroll",()=>{const w=sc.firstElementChild?sc.firstElementChild.offsetWidth+12:1;const i=Math.round(sc.scrollLeft/w);[...ds.children].forEach((d,j)=>d.classList.toggle("on",j===i))},{passive:true})}
function onbBind(){const sc=document.getElementById("onbSc");if(!sc||sc._b)return;sc._b=1;
  sc.addEventListener("scroll",()=>{const i=Math.round(sc.scrollLeft/sc.clientWidth);document.querySelectorAll("#onbD button").forEach((b,j)=>b.classList.toggle("on",j===i))},{passive:true})}
function viewVitrin(){
  const sess=!!S.session;const gen=!sess&&!S.viaLink;const nm=(S.session?.user?.user_metadata?.full_name||"").split(" ")[0];
  let top="";
  if(TID>0&&!gen&&(LS.get("y_int")||"takip")!=="katil")top=hzDavet(sess);
  else if(TID>0&&!gen)top=joinFlow(sess);
  else if(sess)top=hzLogo()+`<h1 class="hz-hos">${nm?"Hoş geldin, "+esc(nm):"Hoş geldin"}</h1>`+hzTakimlarIc()+flFoot(true);
  if(inApp()&&!sess)top=iabCard()+top;
  const foot=`<p class="vfoot"><span>Yelek</span><span>·</span><a href="gizlilik.html">Gizlilik</a></p>`;
  if(!gen)return top+foot;
  return `${hzLogo()}${top}${hzSlaytlar()}${inApp()?"":hzGirisDug()}
    <section class="zk hz-sss"><b class="zk-b">Sık sorulanlar</b>
      <details><summary>Ücretli mi?</summary><p>Hayır, Yelek ücretsiz.</p></details>
      <details><summary>Takıma nasıl katılırım?</summary><p>Yöneticinin gönderdiği linke gir, giriş yap ve listeden kartını seç. Linkin yoksa takım kodunu yazabilirsin. Kartın yoksa yeni kart iste. Yönetici onaylayınca içeridesin.</p></details>
      <details><summary>Kendi takımımı nasıl kurarım?</summary><p>Giriş yap, Takımlar ekranında "Kendi takımını kur"a dokun; takımın adını ve maç gününü yaz. İsteğin onaylanınca oyuncularını ekler, ekibini linkle davet edersin.</p></details>
      <details><summary>Tahmin oyunu nedir, para gerekir mi?</summary><p>Hayır. Her hafta her oyuncuya 5.000 sikke verilir; maç sonucu, gol sayısı ve oyuncular üzerine arkadaşlar arasında tahmin yaparsın. Sikke tamamen temsilidir: satın alınamaz, paraya çevrilemez, karşılığında ödül verilmez. Bir bahis ya da şans oyunu değildir. Yine de tahmin oyunu yalnızca 18 yaş ve üzeri oyunculara açıktır; yaş, oyuncu kartındaki doğum yılına göre belirlenir.</p></details>
      <details><summary>Soyunma odasını kimler görür?</summary><p>Sadece o maçta aynı takımda oynayanlar. Karşı takım ve takipçiler göremez. Maç bitince iki oda da bir gün boyunca takımın bütün üyelerine açılır, sonra kapanır ve mesajlar silinir. Sonraki maçın kadrosu açıklanırsa daha erken kapanır.</p></details>
      <details><summary>Reytingim neye göre değişir?</summary><p>Maç notuna göre. Not; gol, asist, maç sonucu, takım arkadaşlarının oyları ve varsa saha verilerinden çıkar.</p></details>
      <details><summary>Oylamada kimin ne verdiği görünür mü?</summary><p>Hayır. Herkes oyların dağılımını görür; kimin kime ne verdiğini sadece yönetici görür.</p></details>
      <details><summary>Verilerimizi kimler görür?</summary><p>Sadece takımın onayladığı üyeler. Takipçiler yalnızca skor ve puan durumunu görür. Takımlar birbirinin verisini göremez.</p></details>
      <details><summary>Instagram'dan açınca giriş olmuyor</summary><p>Instagram'ın tarayıcısı Google girişine izin vermiyor. E-postana gelen kodla gir ya da linki Safari veya Chrome'da aç.</p></details>
      <details><summary>Mağazadan mı indiriliyor?</summary><p>Hayır, tarayıcıdan açılır. Ana ekrana eklersen uygulama gibi çalışır ve bildirim alırsın.</p></details></section>${foot}`}

/* bildirimler (web push) */
const PUSH={st:"?"};
const pushOk=()=>"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window;
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
/* kurulum: Android'de tek dokunuşla ekleme */
let BIP=null;const kurAcik=()=>!!S.sheet&&(S.sheet.type==="kur"||S.sheet.type==="hos");
addEventListener("beforeinstallprompt",e=>{e.preventDefault();BIP=e;if(kurAcik()||S.f.setp==="tel")render(true)});
addEventListener("appinstalled",()=>{BIP=null;if(S.sheet&&S.sheet.type==="kur")S.sheet=null;render(true)});
const kurBtn=()=>BIP?`<button class="btn sm primary" data-act="kurEkle">Ana ekrana ekle</button>`:"";
const kurMobil=()=>isIOS()||/Android/i.test(navigator.userAgent);
function kurPop(){if(isStandalone()||!kurMobil()||!LS.get("y_hos"))return false;const a=(LS.get("y_kur")||"0|0").split("|"),n=+a[0]||0,ts=+a[1]||0;if(n>=3||Date.now()-ts<7*864e5)return false;LS.set("y_kur",(n+1)+"|"+Date.now());S.sheet={type:"kur"};render(true);return true}
// 3B: "Uygulama gibi kullan" penceresi (zPenBas + adım listesi); açıklama paragrafı yok
function sheetKur(){const ios=isIOS(),st=PUSH.st;
  const adim=(n,t,alt,dn,dug)=>`<div class="zs zkur-a${dn?" dn":""}"><span class="zkur-n${dn?" ok":""}" aria-hidden="true">${dn?zIc("tik",18):n}</span><span class="zs-t"><b>${t}</b>${alt?`<small>${alt}</small>`:""}</span>${dug||""}</div>`;
  return `${zPenBas("Uygulama gibi kullan","Sonra","kurOk")}<section class="zliste zkur">
    ${adim(1,"Giriş yaptın",esc(S.settings.group_name||"Takım"),true)}
    ${adim(2,"Ana ekrana ekle",BIP?"":(ios?"Safari › <b>Paylaş</b> › <b>Ana Ekrana Ekle</b>":"Chrome › <b>⋮</b> › <b>Ana ekrana ekle</b>"),false,BIP?zDug("Ekle","kurEkle","","koyu"):"")}
    ${adim(3,"Bildirimleri aç",st==="acik"?"Açık":st==="kapali"?"":"Ana ekrandan aç › Ben › Ayarlar",st==="acik",st==="kapali"?zDug("Aç","pushOn",PUSH.busy?" disabled":"","koyu"):"")}
  </section>`}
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
  try{const perm=await Notification.requestPermission();if(perm!=="granted"){PUSH.st=perm==="denied"?"red":"kapali";toast(perm==="denied"?"Bildirim izni kapalı, telefon ayarlarından aç":"İzin verilmedi");return}
    const reg=PUSH.reg||await navigator.serviceWorker.ready;const key=await rpc("push_public",{});
    const sub=(await reg.pushManager.getSubscription())||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)});
    const j=sub.toJSON();const r=await rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_on:true});
    if(r&&r.error){toast("Bildirim açılamadı");return}PUSH.st="acik";LS.set("y_pushask","1");toast("Bildirimler açık")}
  catch(e){console.warn(e);toast("Bildirim açılamadı")}finally{PUSH.busy=false;render(true)}}
async function pushOff(){PUSH.busy=true;render(true);
  try{const reg=PUSH.reg||await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();
    if(sub){const j=sub.toJSON();try{await rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_on:false})}catch(_){}await sub.unsubscribe()}
    PUSH.st="kapali";toast("Bildirimler kapandı")}catch(_){toast("Kapatılamadı")}finally{PUSH.busy=false;render(true)}}
const pushSub=()=>({acik:(t=>`Açık · ${t.t} türden ${t.n}\u2019${["ı","i","si","ü","ü","i","sı","si","i","u","u","i","si"][t.n]||"i"}`)(pushTurSay()),kapali:"Kapalı",red:"İzin kapalı · telefon ayarlarından aç",ios:"Önce ana ekrana eklemelisin",yok:isIOS()&&!isStandalone()?"Önce Telefona ekle ile ana ekrana ekle":"Desteklenmiyor · Chrome ya da Safari ile aç","?":"…"}[PUSH.st]||"");
function waitPush(){const st=PUSH.st;if(st==="acik")return `<p class="wpush on">${SI.zil} Onaylanınca bildirim gelecek.</p>`;
  if(st==="kapali")return `<button class="btn block wpush" data-act="pushOn">${SI.zil} Onaylanınca bana haber ver</button>`;
  if(st==="ios")return `<p class="wpush">${SI.zil} Onaylanınca haber almak için önce uygulamayı ana ekrana ekle: Paylaş → Ana Ekrana Ekle.</p>`;return""}
function pushRow(){if(!S.session||!isMember())return"";const on=PUSH.st==="acik",can=PUSH.st==="acik"||PUSH.st==="kapali"||PUSH.st==="ios";
  return `<div class="setr nolink"><span class="seti" style="--c:${XC.y}">${SI.zil}</span><span class="setx"><b>Bildirimler</b><small>${pushSub()}</small></span>${can?`<button class="sw ${on?"on":""}" data-act="${on?"pushOff":"pushOn"}" role="switch" aria-checked="${on}" aria-label="Bildirimler" ${PUSH.busy?"disabled":""}><i></i></button>`:""}</div>${on?`<details class="pcd"><summary><span class="seti" style="--c:${XC.y}">${SI.zil}</span><span class="setx"><b>Bildirim türleri</b><small>${pushTurSay().n}/${pushTurSay().t} tür açık</small></span><i class="setc" aria-hidden="true">›</i></summary>`+PUSH_CATS.map(([k,t,d])=>{const o=!(PUSH.off||[]).includes(k);return `<div class="setr nolink setsub"><span class="setx"><b>${t}</b><small>${d}</small></span><button class="sw ${o?"on":""}" data-act="pushCat" data-k="${k}" role="switch" aria-checked="${o}" aria-label="${t}"><i></i></button></div>`}).join("")+`</details><div class="setr nolink"><span class="seti" style="--c:${XC.l}">${SI.ay}</span><span class="setx"><b>Sessiz saatler</b><small>23.00 – 08.00 sessiz; maç bildirimleri 08.00’de gelir</small></span><button class="sw ${PUSH.quiet?"on":""}" data-act="pushQuiet" role="switch" aria-checked="${!!PUSH.quiet}" aria-label="Sessiz saatler"><i></i></button></div>`:""}`}
const pushTurSay=()=>{const o=PUSH.off||[];return{n:PUSH_CATS.filter(([k])=>!o.includes(k)).length,t:PUSH_CATS.length}};
const PUSH_CATS=[["mac","Maç","Kadrolar, maç sonucu ve oylama"],["duello","Düello","Meydan okuma, cevap, sonuç ve düello kralı"],["kupon","Tahminlerim","Tahminin tuttu, tahminine yorum, beğeni ve etiket"],["arkadas","Arkadaşların tahminleri","Günde bir özet; takip ettiklerinin iddialı ve tutan tahminleri"],["yaris","Haftanın tahmin kralı","Haftalık yarışın kazananı"],["sohbet","Soyunma odası sohbeti","Yeni mesajlar (sonrakiler 10 dakikada bir toplu) ve anketler"],["oda","Duyuru, görev ve etiket","Duyuru, dürtme, sana verilen görev, senden bahsedilmesi"]];
function pushAsk(){if(!S.session||!(isMember()||S.fol)||LS.get("y_pushask")||!(PUSH.st==="kapali"||PUSH.st==="ios"))return"";
  return `<section class="card pask"><span class="seti">${SI.zil}</span><span class="setx"><b>Bildirimleri aç</b><small>${PUSH.st==="ios"?"iPhone'da önce ana ekrana ekle, sonra buradan aç.":"Takımlar belli olunca ve maç sonucunda haber verelim."}</small></span><div class="pab"><button class="btn sm primary" data-act="pushOn">${PUSH.st==="ios"?"Nasıl?":"Aç"}</button><button class="btn sm ghost" data-act="pushNo" aria-label="Kapat">${ICON.x}</button></div></section>`}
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
const XC={p:"#0E1A12",c:"#6FB8F0",y:"#FFD400",g:"#0F7A45",k:"#FF8A5C",l:"#A9B8AD",r:"#FF5C7A"};
const xrow=(at,ic,c,t,sub,right,cls)=>`<button class="setr ${cls||""}" ${at}><span class="seti" style="--c:${c||XC.l}">${ic}</span><span class="setx"><b>${t}</b>${sub?`<small>${sub}</small>`:""}</span>${right||""}<i class="setc" aria-hidden="true">›</i></button>`;
const trow=(ic,c,t,sub,ctrl,cls)=>`<div class="setr nolink ${cls||""}"><span class="seti" style="--c:${c||XC.l}">${ic}</span><span class="setx"><b>${t}</b>${sub?`<small>${sub}</small>`:""}</span>${ctrl||""}</div>`;
const swb=(on,act,lbl,ex)=>`<button class="sw ${on?"on":""}" data-act="${act}" ${ex||""} role="switch" aria-checked="${!!on}" aria-label="${lbl}"><i></i></button>`;
const xinfo=t=>`<div class="xinf"><span>${XI.info}</span><p>${t}</p></div>`;
const xsv=v=>`<span class="xval">${v}</span>`;
const srow=(k,ic,t,sub,extra,cls)=>`<button class="setr ${cls||""}" data-act="${k.startsWith("@")?k.slice(1):"setp"}" ${k.startsWith("@")?"":`data-v="${k}"`}><span class="seti">${ic}</span><span class="setx"><b>${t}</b>${sub?`<small>${sub}</small>`:""}</span>${extra||""}<i class="setc" aria-hidden="true">›</i></button>`;
const sgrp=(t,rows)=>rows.filter(Boolean).length?`<section class="sgrp">${t?`<h3>${t}</h3>`:""}<div class="sbox">${rows.filter(Boolean).join("")}</div></section>`:"";

/* ilk giriş: hoş geldin */
function sheetHos(){const p=S.me&&P(S.me);const nm=p?p.name.split(" ")[0]:"";const ios=isIOS(),sa=isStandalone();const st=PUSH.st;
  const step=(n,t,body)=>`<div class="hstep"><i>${n}</i><div><b>${t}</b>${body}</div></div>`;let n=1;
  return `<div class="hos"><div class="hhd">${IGLOGO}<h2>Hoş geldin${nm?", "+esc(nm):""}!</h2><p class="muted">Artık takımdasın. ${["Bir","İki","Üç"][(p?1:0)+(sa?0:1)]} şey yeterli:</p></div>
    ${p?step(n++,"Bu senin kartın",`<button class="hcard" data-act="open" data-id="${esc(p.id)}">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(posOf(p))} · ${ovrOf(p.id)}</small></span><i>›</i></button>`):""}
    ${sa?"":step(n++,"Ana ekrana ekle",`<p>${ios?"Safari'de alttaki <b>Paylaş</b> düğmesine bas, <b>Ana Ekrana Ekle</b>'yi seç. Sonra uygulamayı oradan aç.":"Chrome'da sağ üstteki <b>üç noktaya</b> bas, <b>Ana ekrana ekle</b>'yi seç."}</p>${kurBtn()}`)}
    ${step(n++,"Bildirimleri aç",st==="acik"?`<p class="ok">Açık. Kadro ve sonuçlar telefonuna gelecek.</p>`:st==="kapali"?`<p>Kadro açıklanınca ve maç bitince haber verelim.</p><button class="btn sm primary" data-act="pushOn" ${PUSH.busy?"disabled":""}>Bildirimleri aç</button>`:st==="ios"?`<p>iPhone'da bildirim için önce ana ekrana eklemelisin. Ekledikten sonra Ayarlar'dan açabilirsin.</p>`:`<p>Bu tarayıcı bildirim desteklemiyor.</p>`)}
    <button class="btn primary block" data-act="hosOk">Başla</button></div>`}

/* yönetici: değişiklik geçmişi */
async function audLoad(){const a=await A("admin_audit",{});S.audit=a?.rows||[];render(true)}
const AUD_COL=[[/^state$/,"maç durumunu değiştirdi"],[/^(team_|lineup_|form_|pos_)/,"kadroyu düzenledi"],[/^(score_|stats$)/,"skor ve istatistikleri girdi"],[/^(motm|gol_id|fiy_id)$/,"ödülleri belirledi"],[/^cap_/,"kaptanları seçti"],[/^(date|time)$/,"tarihi değiştirdi"],[/^rsvp$/,"oynayacakları işaretledi"],[/^name_/,"takım adlarını değiştirdi"],[/^tac_/,"taktikleri düzenledi"],[/^archived$/,"arşivledi"],[/^links$/,"linkleri ekledi"],
  [/^attrs$/,"özelliklerini değiştirdi"],[/^(status|status_log)$/,"durumunu değiştirdi"],[/^(name|pos|epos|alt_pos|no|yedek)$/,"bilgilerini düzenledi"],[/^photo_v$/,"fotoğrafını değiştirdi"],[/^gate$/,"uygulama kilidini değiştirdi"],[/^(group_name|field_name|day|time|team_a_name|team_b_name)$/,"ekip ayarlarını değiştirdi"],[/^(season_len|season_closed)$/,"sezon ayarını değiştirdi"]];
function audText(r){const m=r.tbl==="matches"&&S.matches.find(x=>x.id===r.row_id);const pl=(r.tbl==="players"||r.tbl==="player_photos")&&(S.all.find(x=>x.id===r.row_id));
  const obj=m?`${fmtShort(m.date)} maçı`:pl?pl.name:r.tbl==="matches"?"Bir maç":r.tbl==="settings"?"":"Bir oyuncu";
  if(r.op==="INSERT")return r.tbl==="matches"?`${obj}: yeni maç açtı`:r.tbl==="player_photos"?`${obj}: fotoğraf yükledi`:`${obj}: yeni oyuncu ekledi`;
  if(r.op==="DELETE")return `${obj}: sildi`;
  const L=[];(r.cols||[]).forEach(c=>{const h=AUD_COL.find(([re])=>re.test(c));const t=h?h[1]:"düzenledi";if(!L.includes(t))L.push(t)});
  return (obj?obj+": ":"")+(L.join(", ")||"düzenledi")}
function audAgo(t){const d=(Date.now()-new Date(t))/6e4;return d<1?"şimdi":d<60?Math.round(d)+" dk önce":d<1440?Math.round(d/60)+" sa önce":new Date(t).toLocaleDateString("tr-TR",{day:"numeric",month:"short"})}
function adminAudit(){if(!S.admin)return"";if(!S.audit){audLoad();return `<div class="vskl"><i style="height:240px"></i></div>`}
  if(!S.audit.length)return xinfo("Henüz kayıt yok. Bundan sonra yöneticilerin yaptığı değişiklikler burada görünecek.");
  return `<section class="sgrp"><h3 class="mh3">Son değişiklikler<button class="mref" data-act="audLoad">Yenile</button></h3><div class="sbox">${S.audit.map(r=>`<div class="setr nolink aud"><span class="setx"><b>${esc(audText(r))}</b><small>${esc(r.who||"Yönetici")} · ${audAgo(r.at)}</small></span></div>`).join("")}</div></section>`}
const SUBT={ayar:"Ayarlar",takimy:"Takım",yardim:"Yardım",hesapy:"Hesap",destek:"Destek ve şikâyet",sikayet:"Şikâyetler",kullanim:"Kullanım",hesap:"Hesabı sil",sil:"Takımı sil",platform:"Platform",gecmis:"Değişiklik geçmişi",uyeler:"Üyeler",grup:"Ekip ve saha",sezon:"Sezon",tel:"Telefona ekle",pay:"Davet linki",pin:"Yönetici girişi"};
const APPL=location.origin+location.pathname;
const teamLink=k=>S.settings&&S.settings.slug?APPL+"?t="+encodeURIComponent(S.settings.slug)+(k?"&katil":""):APPL;
function setSub(k){const url=teamLink();
  const st=S.f.setpS||[];const par=st[st.length-1]===k?(st[st.length-2]||""):"";
  let h="";
  if(k==="ayar")h+=ayarSayfa();
  else if(k==="takimy")h+=takimSayfa();
  else if(k==="yardim")h+=yardimSayfa();
  else if(k==="hesapy")h+=hzHesap();
  else if(k==="uyeler")h+=adminMembers();
  else if(k==="kullanim")h+=usageView();
  else if(k==="hesap")h+=xinfo("Giriş hesabın, takım üyeliklerin, takip ettiğin ligler ve bildirim kayıtların kalıcı olarak silinir; geri alınamaz. Oyuncu kartın takımda kalır, yönetici isterse siler.")+`<button class="btn danger block xbtn" data-act="delAcc">Hesabımı kalıcı olarak sil</button>`;
  else if(k==="gecmis")h+=adminAudit();
  else if(k==="destek")h+=hzDestek();
  else if(k==="sikayet"&&S.admin){if(!S.reps||S._repsT!==TID){S._repsT=TID;S.reps=null;rpc("report_list",{}).then(r=>{S.reps=(r&&r.rows)||[];if(S.mem)S.mem.reports=S.reps.length;render(true)}).catch(()=>{S.reps=[];render(true)});h+=`<div class="vskl"><i style="height:200px"></i></div>`}
    else h+=(S.reps.length?S.reps.map(x=>`<section class="card szx repc"><b>${({mesaj:"Sohbet mesajı",yorum:"Yorum",oyuncu:"Oyuncu ya da fotoğraf"})[x.k]||"İçerik"}${x.p?" · "+esc(nameOf(x.p)):""}</b>${x.snap&&x.k!=="oyuncu"?`<q>${esc(x.snap)}</q>`:""}<p class="snote" style="margin:0">Neden: ${esc(x.why)} · Şikâyet eden: ${x.by?esc(nameOf(x.by)):"üye"} · ${new Date(x.at).toLocaleDateString("tr-TR",{day:"numeric",month:"long"})}</p><button class="btn sm ghost" data-act="repClose" data-v="${x.id}">Şikâyeti kapat</button></section>`).join(""):`<section class="sgrp">${trow(XI.flag,XC.g,"Açık şikâyet yok","Yeni şikâyet gelince burada görünür")}</section>`)}
  else if(k==="sil"&&S.admin&&TID!==1)h+=xinfo("Oyuncular, maçlar, kartlar, fotoğraflar ve üyelikler kalıcı olarak silinir; geri alınamaz.")+`<section class="sgrp"><h3>Onay</h3><div class="sbox xfm"><label class="f">Onaylamak için takımın adını aynen yaz<input type="text" data-bind="tdel" value="${esc(S.f.tdel||"")}" placeholder="${esc(S.settings.group_name)}" autocomplete="off"></label></div></section><button class="btn danger block xbtn" data-act="teamDel">Takımı kalıcı olarak sil</button>`;
  else if(k==="platform"){if(!S.plat){rpc("platform_teams",{}).then(r=>{S.plat=(r&&r.rows)||[];render(true)}).catch(()=>{S.plat=[];render(true)});h+=`<div class="vskl"><i style="height:200px"></i></div>`}
    else h+=`<section class="sgrp"><h3>Takımlar · ${S.plat.length}</h3><div class="sbox">${S.plat.map(t=>`<div class="setr nolink"><span class="seti">${SI.grup}</span><span class="setx"><b>${esc(t.name)}${t.pending||t.active?"":" · kapalı"}</b><small>${[t.pending?"Onay bekliyor":"",esc(t.owner||""),t.players+" oyuncu",t.members+" üye",t.matches+" maç"].filter(Boolean).join(" · ")}</small></span>${t.pending?`<button class="btn sm primary" data-act="platOk" data-id="${t.id}" data-v="1">Onayla</button><button class="btn sm ghost danger" data-act="platOk" data-id="${t.id}" data-v="0">Reddet</button>`:t.id===1?'<span class="mme">Ana</span>':S.f.platDel===t.id?`<button class="btn sm danger" data-act="platDel" data-id="${t.id}" data-v="1">Kalıcı sil</button><button class="btn sm ghost" data-act="platDel" data-id="">Vazgeç</button>`:`<button class="sw ${t.active?"on":""}" data-act="platAct" data-id="${t.id}" data-v="${t.active?"0":"1"}" role="switch" aria-checked="${t.active}" aria-label="Takımı aç/kapat"><i></i></button><button class="mdel" data-act="platDel" data-id="${t.id}" aria-label="Takımı sil">${ICON.x}</button>`}</div>${t.pending||!t.slug?"":S.f.platL===t.id?platLinks(t):`<button class="lnk plnk" data-act="platL" data-id="${t.id}">Linkler ›</button>`}`).join("")}</div></section><p class="snote">Kapalı takımın linki çalışmaz, verisi durur. Silinen takımın bütün verisi (oyuncular, maçlar, fotoğraflar, üyeler) kaldırılır; güvenlik için bir kopyası yedekte saklanır.</p>`;
    if(!S.pbk){S.pbk="…";rpc("platform_backup_info",{}).then(r=>{S.pbk=r||{};render(true)}).catch(()=>{S.pbk={};render(true)})}
    {const b=typeof S.pbk==="object"?S.pbk:{};h+=`<section class="sgrp"><h3>Dış yedek</h3><div class="sbox"><div class="setr nolink"><span class="seti">${SI.platform}</span><span class="setx"><b>Haftalık şifreli yedek</b><small>${b.last_used?"Son yedek: "+esc(fmtShort(String(b.last_used).slice(0,10)))+" · toplam "+b.uses:"Henüz yedek alınmadı"}</small></span><button class="btn sm" data-act="bkKey">Anahtar oluştur</button></div></div><p class="snote">Her salı GitHub bütün veriyi şifreleyip Supabase dışında saklar (90 gün). Anahtar sadece bir kez gösterilir; yeni anahtar eskisini geçersiz yapar.</p></section>`}
    if(!S.perr){S.perr="…";rpc("platform_errors",{}).then(r=>{S.perr=(r&&r.rows)||[];render(true)}).catch(()=>{S.perr=[];render(true)})}
    if(Array.isArray(S.perr))h+=`<section class="sgrp"><h3>Hatalar · ${S.perr.length}</h3>${S.perr.length?`<div class="sbox perl">${S.perr.map(e=>`<div class="per"><b>${esc(e.msg)}</b><small>${esc([e.n>1?e.n+" kez":"",fmtShort(String(e.at).slice(0,10)),e.tab,e.src,e.team,"sürüm "+(e.ver||"?")].filter(Boolean).join(" · "))}</small><small class="perua">${esc(uaShort(e.ua))}</small></div>`).join("")}</div><button class="lnk" data-act="perrClear">Listeyi temizle</button>`:`<p class="snote">Kayıtlı hata yok. Birinin telefonunda beklenmeyen bir hata olursa burada görünür.</p>`}</section>`}
  else if(k==="grup"&&S.admin){const s=S.f.set||(S.f.set={...S.settings});
    if("logo_v" in S.settings)h+=`<section class="sgrp"><h3>Logo</h3><div class="sbox"><div class="setr nolink lgrow"><span class="lgv">${S.logo?`<img src="${esc(S.logo)}" alt="">`:SI.grup}</span><span class="setx"><b>Takım logosu</b><small>${S.f.lgBusy?"Yükleniyor…":"Kare görsel en iyi sonucu verir"}</small></span><label class="btn sm" for="lgFile">${S.logo?"Değiştir":"Yükle"}</label><input class="vh" id="lgFile" type="file" accept="image/*" data-logo="1">${S.logo?`<button class="btn sm ghost" data-act="delLogo" aria-label="Logoyu kaldır">${ICON.x}</button>`:""}</div></div></section>`;
    h+=`<form data-form="settings"><section class="sgrp"><h3>Bilgiler</h3><div class="sbox xfm">
      <label class="f" for="sGroup">Ekip adı<input id="sGroup" type="text" maxlength="40" data-bind="set.group_name" value="${esc(s.group_name)}"></label>
      <label class="f" for="sField">Halı saha<input id="sField" type="text" maxlength="60" data-bind="set.field_name" value="${esc(s.field_name)}" placeholder="Örn. Yıldız Halı Saha"></label>
      <div class="grid2"><label class="f" for="sDay">Maç günü<select id="sDay" data-bind="set.day">${GUNLER.map((g,i)=>`<option value="${i}"${+s.day===i?" selected":""}>${g}</option>`).join("")}</select></label>
      <label class="f" for="sTime">Saat${timeSel("sTime","set.time",s.time)}</label></div></div></section>
      <button class="btn primary block xbtn" type="submit">Kaydet</button></form>`}
  else if(k==="sezon"&&S.admin){const n=seasonCount(curYr()),L=sLen(),dn=seasonDone(curYr());
    h+=`<section class="xhero"><small>Şu an</small><b>${curYr()}. Sezon</b><span>${n} / ${L} maç oynandı${dn?" · tamamlandı":""}</span><div class="xbar"><i style="width:${Math.min(100,Math.round(n/L*100))}%"></i></div>${dn?"<em>Bir sonraki maç yeni sezonu başlatır.</em>":""}</section>`;
    h+=`<section class="sgrp"><h3>Ayar</h3><div class="sbox">${trow(SI.sezon,XC.y,"Sezondaki maç sayısı","Şu an "+L+" maç",`<select class="xsel" data-bind="sLen" aria-label="Sezondaki maç sayısı">${[4,5,6,7,8,9,10,12,14,16].map(n=>`<option value="${n}"${n===+(S.f.sLen||L)?" selected":""}>${n} maç</option>`).join("")}</select>`)}</div><button class="btn primary block xbtn" data-act="seasonSave">Kaydet</button></section>`;
    if(SZ_ON||!(seasonDoneR(sonYr())||!seasonCount(sonYr())))h+=`<section class="sgrp"><h3>Önizleme · sadece sende görünür</h3><div class="sbox">${SZ_ON?xrow('data-act="szOnTog"',XI.play,XC.l,"Önizlemeyi kapat","Uygulama gerçek haline döner"):
      xrow('data-act="szOnTog" data-v="1"',XI.play,XC.k,"Sezon bitmiş gibi göster","Şerit, ödül töreni, şampiyonlar")+xrow('data-act="szOnTog" data-v="2"',XI.play,XC.c,"Yeni sezon başlamış gibi göster","Sıfırlanan tablo")}</div></section>`;
    {const F=fin(),fz=F.filter(m=>m.calc).length;
    h+=sgrp("Gelişmiş",[xrow('data-act="calcReset"',XI.swap,XC.l,S.f.cReset?"Emin misin? "+curYr()+". Sezon yeniden hesaplansın":"Bu sezonu yeniden hesapla",`Kartlar güncel kurallarla baştan hesaplanır${F.length?" · "+fz+"/"+F.length+" maç kesin":""}`),
      dn||!n?"":xrow('data-act="seasonClose"',XI.flag,XC.r,S.f.sClose?"Emin misin? "+curYr()+". Sezon şimdi bitsin":"Sezonu şimdi bitir","Oynanan maçlarla kapanır, şampiyon belli olur","","danger")])}}
  else if(k==="tel")h+=xinfo("Ana ekrana eklersen uygulama gibi tam ekran açılır.")+`<div class="sbox">
    <div class="setr nolink tels"><span class="seti">${SI.tel}</span><span class="setx"><b>iPhone · Safari</b><span>Alttaki <b>Paylaş</b> düğmesine bas, <b>Ana Ekrana Ekle</b>'yi seç.</span></span></div>
    <div class="setr nolink tels"><span class="seti">${SI.tel}</span><span class="setx"><b>Android · Chrome</b><span>Sağ üstteki <b>üç noktaya</b> bas, <b>Ana ekrana ekle</b>'yi seç.</span></span></div></div>${BIP?`<button class="btn primary block" data-act="kurEkle" style="margin-top:10px">Ana ekrana ekle</button>`:""}`;
  else if(k==="pay"){const gn=S.settings.group_name||"Takım";const fo=!!S.settings.followable;const u=teamLink(true);
    const code=S.settings.slug||"";const wa="⚽ "+gn+" artık Yelek'te. Linke gir, Google ya da e-postanla giriş yap ve kendi kartını seç (kartın yoksa yeni kart iste): "+u;
    h+=
      `<section class="sgrp"><h3>Davet</h3><div class="sbox"><div class="setr nolink"><span class="seti" style="--c:${XC.k}">${XI.link}</span><span class="setx"><b>Davet linki</b><small>${esc(u.replace(/^https?:\/\//,""))}</small></span><button class="btn sm" data-act="copy" data-txt="${esc(u)}">Kopyala</button></div>
      ${code?trow(SI.kilit,XC.y,"Takım kodu",esc(code)+" · link açılmazsa elle yazılır",`<button class="btn sm" data-act="copy" data-txt="${esc(code)}">Kopyala</button>`):""}</div><p class="snote">Instagram ya da Facebook içinden açanlar Safari veya Chrome'a geçebilir ya da e-posta koduyla orada giriş yapabilir.</p></section>`+
      (S.mem?.role==="yonetici"?sgrp("Görünürlük",[trow(XI.eye,XC.c,"Takip edilebilir",fo?"Üye olmayanlar da fikstürü ve puan durumunu izleyebilir":"Sadece üyeler görür",swb(fo,"folOpen","Takip edilebilir",`data-v="${fo?"0":"1"}"`))]):"")}
  else if(k==="pin"){h+=`<section class="card"><form data-form="login" style="display:grid;gap:10px"><label class="f" for="pin">Şifre<input id="pin" type="password" autocomplete="current-password" data-bind="pin" value="${esc(S.f.pin||"")}"></label><button class="btn primary block" type="submit">Giriş yap</button></form></section>`}
  return `<div class="bsx${["grup","sezon","uyeler","takimy","kullanim","sikayet","gecmis","sil","pay"].includes(k)?" yb":""}">${h}</div>`}
const viewAyarlar=()=>viewBen();
function ayarBody(part){
  const adm=S.admin,pend=(S.memList||[]).filter(m=>m.status==="bekliyor").length,okN=(S.memList||[]).filter(m=>m.status==="onayli").length;
  if(adm&&!S.memList&&S.mem?.role==="yonetici")memLoad();
  let h="",acc="";
  if(S.session){const u=S.session.user||{};const md=u.user_metadata||{};const p=S.me&&P(S.me);
    acc=`<section class="sacc">${md.avatar_url?`<img src="${esc(md.avatar_url)}" alt="" referrerpolicy="no-referrer">`:`<span class="sav">${esc(initials(md.full_name||u.email||"?"))}</span>`}<span class="setx"><b>${esc(md.full_name||md.name||u.email||"")}</b><small>${esc(u.email||"")}</small><small>${p?esc(p.name)+" kartına bağlı":"Kart bağlı değil"}</small></span>${S.mem?.role==="yonetici"?'<i class="mtag">Yönetici</i>':""}</section>`}
  if(S.session){if(!S.myTeams)teamsLoad();const MT=Array.isArray(S.myTeams)?S.myTeams:[];
    const nM=MT.filter(t=>t.status==="onayli").length,nF=(S.follows||[]).length;const gn=S.settings.group_name||"Takım";
    h+=`<section class="stm"><span class="stm-c${S.logo?" lg":""}">${S.logo?`<img src="${esc(S.logo)}" alt="">`:esc(initials(gn))}</span><span class="stm-x"><small>Aktif takım${nM>1||nF?` · ${nM} takım${nF?", "+nF+" takip":""}`:""}</small><b>${esc(gn)}</b></span><button class="btn sm" data-act="hub">Değiştir</button></section>`}
  const hA=h;h="";
  if(adm&&pend)h+=`<button class="salert" data-act="setp" data-v="uyeler"><b>${pend} katılma isteği</b><span>Onaylamak için dokun</span><i>›</i></button>`;
  if(adm&&S.mem?.role==="yonetici"){const fo=!!S.settings.followable;
    const tile=(ic,c,t,sub,on,act)=>`<div class="stg-t"><div class="stg-h"><span class="stg-i" style="color:${c}">${ic}</span><button class="sw ${on?"on":""}" data-act="${act}" data-v="${on?"0":"1"}" role="switch" aria-checked="${on}" aria-label="${t}"><i></i></button></div><b>${t}</b><small>${sub}</small></div>`;
    h+=`<div class="stg">${tile(SI.kilit,"#0F7A45","Kilitli",S.gate?"Sadece onaylı üyeler görür":"Linki bilen herkes görür",!!S.gate,"gateSet")}${tile(ICON_EYE,"#6FB8F0","Takip edilebilir",fo?"Herkes fikstürü izleyebilir":"Sadece üyeler görür",fo,"folOpen")}</div>`}
  if(adm)h+=sgrp("Takım",[
    S.mem?.role==="yonetici"?srow("uyeler",SI.uye,"Üyeler",S.memList?`${okN} onaylı${pend?` · ${pend} bekliyor`:""}`:"Yükleniyor…",pend?`<span class="sbadge">${pend}</span>`:""):"",
    srow("grup",SI.grup,"Ekip ve saha",`${esc(S.settings.group_name||"")} · ${GUNLER[+S.settings.day]||""} ${esc(S.settings.time||"")}`),
    srow("sezon",SI.sezon,"Sezon",`${curYr()}. Sezon · ${seasonCount(curYr())}/${sLen()} maç`),
    S.mem?.role==="yonetici"?srow("gecmis",SI.gecmis,"Değişiklik geçmişi","Kim neyi ne zaman değiştirdi"):"",
    S.mem?.role==="yonetici"?srow("kullanim",SI.sezon,"Kullanım","Hangi bölüm kaç kez açıldı (kişi bilgisi yok)"):"",
    S.mem?.role==="yonetici"&&TID!==1?srow("sil",SI.cik,"Takımı sil","Bütün veriler kalıcı olarak silinir","","danger"):""]);
  const hT=h;h="";
  h+=sgrp("Uygulama",[
    S.session&&S.session.user?.id==="d8bac3ce-40c8-4ef7-babe-0732872cd273"?srow("platform",SI.platform,"Platform","Bütün takımlar"):"",
    pushRow(),
    srow("@rulesSheet",SI.kural,"Puanlama kuralları","Not, reyting ve yelek puanı nasıl hesaplanır"),
    srow("tel",SI.tel,"Telefona ekle","Uygulama gibi ana ekrandan aç"),
    srow("pay",SI.pay,"Linkler","Uygulamanın tek linki"),
    srow("@gizlilik",SI.kilit,"Gizlilik","Hangi bilgiler tutulur, kim görür"),
    isMember()?srow("@kfrT",SI.kilit,"Uygunsuz kelimeleri gizle",kfrOn()?"Açık · sohbet ve yorumlarda yıldızlanır":"Kapalı"):"",
    S.admin?srow("sikayet",SI.kilit,"Şikâyetler",S.mem&&S.mem.reports?S.mem.reports+" açık şikâyet":"Açık şikâyet yok"):"",
    srow("destek",XI.mail,"Destek ve şikâyet","Bize yaz, içerik şikâyet et")]);
  const hU=h;h="";
  if(S.session){const B=(S.mem&&S.mem.blocks)||[];h+=acc+sgrp("Hesap",[xrow('data-act="hub"',SI.uye,XC.p,"Takımlarım","Takım değiştir, yeni takım kur ya da takip et"),xrow('data-act="setp" data-v="destek"',XI.mail,XC.c,"Destek ve şikâyet",B.length?B.length+" kişiyi engelledin":"Bize yaz, içerik şikâyet et")])+
    sgrp("Oturum",[xrow('data-act="signOut"',SI.cik,XC.l,"Çıkış yap"),S.mem&&S.mem.status==="onayli"?xrow('data-act="leaveTeam"',SI.cik,XC.r,S.f.leave?"Emin misin? Tekrar dokun":"Takımdan ayrıl",S.f.leave?esc(S.settings.group_name)+" üyeliğin biter":"Kartın takımda kalır; istersen yeniden katılırsın","","danger"):"",xrow('data-act="setp" data-v="hesap"',XI.trash,XC.r,"Hesabı sil","Hesabın ve üyeliklerin kalıcı olarak silinir","","danger")])}
  return part==="takim"?hT:part==="hesap"?h:part==="uyg"?hA+hU+h:hA+hT+hU+h}
const bnB=(act,t,ex)=>`<button class="thk-c" data-act="${act}" ${ex||""}>${t}</button>`;
/* Ben › Yönet: takım yönetimi kutuları */
function takimSayfa(){return S.admin?yTakim(true):""}
/* Ben › Ayarlar (3B · Hesap) */
const hzGrup=(t,rows)=>{const R=rows.filter(Boolean);return R.length?`<section class="zliste hz-grp">${t?`<b class="hz-gb">${t}</b>`:""}${R.join("")}</section>`:""};
const hzAc=(t,on,act,at)=>zSatir({t,sag:swb(on,act,t,at)});
function hzBildirim(){if(!S.session||!isMember())return"";const on=PUSH.st==="acik",can=on||PUSH.st==="kapali"||PUSH.st==="ios";
  const R=[zSatir({t:"Bildirimler",alt:on||PUSH.st==="kapali"?"":pushSub(),sag:can?`<button class="sw ${on?"on":""}" data-act="${on?"pushOff":"pushOn"}" role="switch" aria-checked="${on}" aria-label="Bildirimler" ${PUSH.busy?"disabled":""}><i></i></button>`:null})];
  if(on){const n=pushTurSay();R.push(zSatir({t:"Bildirim türleri",sag:`${n.n}/${n.t}`,act:"tog",at:` data-k="pnOpen" aria-expanded="${!!S.f.pnOpen}"`,cls:"hz-ac"+(S.f.pnOpen?" on":"")}));
    if(S.f.pnOpen)PUSH_CATS.forEach(([k,t])=>R.push(hzAc(t,!(PUSH.off||[]).includes(k),"pushCat",` data-k="${k}"`).replace('class="zs"','class="zs hz-alt"')));
    R.push(hzAc("Sessiz saatler · 23:00–08:00",!!PUSH.quiet,"pushQuiet"))}
  return hzGrup("Bildirim",R)}
function ayarSayfa(){let h="";const gn=S.settings.group_name||"Takım";
  if(S.session)h+=hzGrup("Takım",[zSatir({t:"Takım değiştir",sag:esc(gn),act:"hub"}),isMember()?zSatir({t:"Arkadaş davet et",sag:"bağlantı",act:"setp",at:' data-v="pay"'}):""]);
  h+=hzBildirim();
  if(S.session&&isMember()){const B=(S.mem&&S.mem.blocks)||[];
    h+=hzGrup("Sohbet",[hzAc("Uygunsuz kelimeleri gizle",kfrOn(),"kfrT"),B.length?zSatir({t:"Engellediklerin",sag:String(B.length),act:"setp",at:' data-v="destek"'}):""])}
  {const vv=/^\d{12}$/.test(APP_V)?APP_V.slice(4,6)+"."+APP_V.slice(2,4):"";const u=S.session&&(S.session.user||{});const md=(u&&u.user_metadata)||{};
    h+=hzGrup("Diğer",[zSatir({t:"Yardım ve kurallar",sag:vv?"Sürüm "+vv:null,act:"setp",at:' data-v="yardim"'}),
      S.session?zSatir({t:"Hesap",sag:esc(firstName(md.full_name||md.name||u.email||"")),act:"setp",at:' data-v="hesapy"'}):"",
      isOwner()?zSatir({t:"Platform",act:"setp",at:' data-v="platform"'}):""])}
  return h}
function yardimSayfa(){return hzGrup("Yardım",[zSatir({t:"Puanlama kuralları",act:"rulesSheet"}),zSatir({t:"Telefona ekle",act:"setp",at:' data-v="tel"'}),
    zSatir({t:"Davet linki",act:"setp",at:' data-v="pay"'}),zSatir({t:"Gizlilik",act:"gizlilik"})])+
  hzGrup("Bize ulaş",[zSatir({t:"Bize yaz",sag:"e-posta",act:"gizlilik"}),zSatir({t:"Destek ve şikâyet",act:"setp",at:' data-v="destek"'})])}
function hzDestek(){const B=(S.mem&&S.mem.blocks)||[];
  return hzGrup("Bize ulaş",[zSatir({t:"Bize yaz",sag:"e-posta",act:"gizlilik"})])+
    hzGrup("Şikâyet et",[zSatir({t:"Mesaj ya da yorum",sag:"mesaja dokun"}),zSatir({t:"Oyuncu ya da fotoğraf",sag:"kartın altında"}),zSatir({t:"Yönetici hakkında",sag:"bize yaz",act:"gizlilik"})])+
    hzGrup(`Engellediklerin · ${B.length}`,B.length?B.map(i=>zSatir({ic:zAv(i,40),t:esc(nameOf(i)),sag:zDug("Engeli kaldır","blkSet",` data-id="${esc(i)}" data-v="0"`,"gri")})):[zSatir({t:"Kimseyi engellemedin"})])}
const SETP_N={ayar:"Ayarlar",takimy:"Takım",yardim:"Yardım",hesapy:"Hesap"};

/* ================= Olaylar ================= */
document.addEventListener("click",async e=>{
  const tb=e.target.closest(".nav button[data-tab]");if(tb){if(S.sheet){S.sheet=null;try{listKapat()}catch(_){}if(tb.dataset.tab===S.tab){render(true);window.scrollTo(0,0);return}}if(tb.dataset.tab==="ben"&&S.f.setp){S.f.setp="";if(S.tab==="ben"){render(true);window.scrollTo(0,0);return}}if(tb.dataset.tab===S.tab){window.scrollTo({top:0,behavior:RM?"auto":"smooth"});return}goTab(tb.dataset.tab,true);return}
  if(e.target.closest(".top .brand")&&S.session&&!gated()){S.hub=null;S.f.hkod=false;goTab("takimlar");return}
  if(S.f&&S.f.setp==="pay"&&e.target.closest(".lnkc .btn"))LS.set("y_shr_"+TID,"1");
  const el=e.target.closest("[data-act]");if(!el)return;try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}const a=el.dataset.act;if(a==="closeBg"&&e.target!==el)return;if(!/^(close|closeBg|tog|tab|setp)$/.test(a))useHit("act:"+(a==="tog1"?el.dataset.k+"_"+el.dataset.v:a).replace(/[^a-zA-Z0-9_]/g,"").slice(0,24));if(S.fol&&FBLOCK.includes(a))return;const id=el.dataset.id;const t=S.teams;
  switch(a){
    case"rosterSet":{const m=S.matches.find(x=>x.id===id);if(!m)break;const v=el.dataset.v;const ok=p=>!UNAVAIL.includes(stOf(p));let ids=[];
      if(v==="prev"){const pm=lastFinM();ids=pm?plAll(pm).filter(x=>P(x)&&!P(x).guest&&ok(P(x))):[]}
      else if(v==="ready")ids=S.players.filter(p=>!p.guest&&!p.yedek&&ok(p)).map(p=>p.id);
      const r=await A("admin_set_roster",{p_match:id,p_ids:ids},v==="none"?"Kadro temizlendi":ids.length+" oyuncu işaretlendi");break}
    case"copyTxt":{const m=S.matches.find(x=>x.id===id);if(!m)break;const tx=el.dataset.v==="teams"?teamsText(m):waText(m,rsvpLists(m));
      try{await navigator.clipboard.writeText(tx);toast("Kopyalandı")}catch(_){S.f.copyTx=tx;S.sheet={type:"txt"};render(true)}break}
    case"archList":S.f.kmenu=false;S.sheet={type:"arch"};render(true);break;
    case"restoreP":{const p=S.all.find(x=>x.id===id);await A("admin_restore_player",{p_id:id},(p?p.name:"Oyuncu")+" kadroya geri döndü");render(true);break}
    case"leaveTeam":{if(!S.f.leave){S.f.leave=1;render(true);break}S.f.leave=0;
      try{const r=await rpc("leave_team",{});if(r&&r.ok){LS.del("y_me");toast("Takımdan ayrıldın");setTimeout(()=>location.reload(),900)}else toast(r&&r.error==="tek_yonetici"?"Takımın tek yöneticisisin; önce başka birini yönetici yap":"Yapılamadı");render(true)}catch(_){toast("Yapılamadı, bağlantını kontrol et")}break}
    case"myStatus":{const v=el.dataset.v;const p=P(S.me);if(!p)break;S.f.bst=Object.assign({until:"",note:""},S.f.bst,{type:v});if(v==="hazir"){if(stOf(p)!=="hazir")await act("set_status",{p_player:p.id,p_type:"hazir",p_until:null,p_note:""},"Durum güncellendi");S.f.bst=null;S.f.benSt=false}render(true);break}
    case"myStatusSave":{const p=P(S.me);const b=S.f.bst;if(!p||!b||!b.type)break;await act("set_status",{p_player:p.id,p_type:b.type,p_until:b.type==="hazir"?null:(b.until||null),p_note:b.type==="hazir"?"":(b.note||"")},"Durum güncellendi");S.f.bst=null;S.f.benSt=false;render(true);break}
    case"gizlilik":window.open("gizlilik.html","_blank","noopener");break;
    case"pvK":S.f.pvK=el.dataset.v;render(true);break;
    case"szGo":S.sheet=null;S.view=id;S.tab="gecmis";S.f.mtab="ozet";render(true);window.scrollTo(0,0);break;
    case"rztNext":if(S.sheet&&S.sheet.type==="rztyeni"){S.sheet.i++;render(true)}break;
    case"duAfN":if(S.sheet&&S.sheet.type==="duafis"){S.sheet.i++;render(true)}break;
    case"ezlRev":pgOpen({type:"duello",mid:id,nw:true,rival:el.dataset.v,kind:null});render(true);break;
    case"duNew":pgOpen({type:"duello",mid:id,nw:true,rival:null,kind:null});render(true);break;
    case"duShare":{const d=(DU.rows||[]).find(x=>String(x.id)===String(el.dataset.v));const m=d&&S.matches.find(x=>x.id===d.m);if(!m)break;const fin2=m.state==="bitti";S.f.pm={tab:"duello",item:fin2?"duello":"meydan",mid:m.id,did:d.id,fmt:(S.f.pm&&S.f.pm.fmt)||"post"};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break}
    case"duAll":{const m=S.matches.find(x=>x.id===id);if(!m)break;const fin2=m.state==="bitti";S.f.pm={tab:"duello",item:fin2?"dson":"dliste",mid:m.id,dpg:0,fmt:(S.f.pm&&S.f.pm.fmt)||"post"};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break}
    case"duKralOpen":{const m=S.matches.find(x=>x.id===id);if(m&&duKingRec(m.id)){S.sheet={type:"dukral",mid:m.id};render(true)}break}
    case"duKralShare":S.f.pm={tab:"duello",item:"dkral",mid:id,fmt:(S.f.pm&&S.f.pm.fmt)||"post"};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break;
    case"pgBack":pgBack();break;
    case"zGeri":{if(S.tab==="oyun"&&S.pg&&S.pg.type==="duello"&&(S.pg.nw||S.pg.rtab==="red")){if(S.pg.nw){S.pg.nw=false;S.pg.rival=null;S.pg.kind=null}else S.pg.rtab="";render(true);window.scrollTo(0,0);break}const g=zGeriHedef();if(g==="yGeri"||g==="mGeri"){g==="yGeri"?yGeri():mGeri();render(true);window.scrollTo(0,0);break}if(g==="setBack"){const st=S.f.setpS||[];const k=S.f.setp;const par=st[st.length-1]===k?(st[st.length-2]||""):"";st.pop();S.f.setp=par;render(true);window.scrollTo(0,0)}else if(S.tab==="oyun")pgBack();else{if(S.tab==="ben")S.f.setp="";goTab(g||"mac");if(g==="ben")render(true)}break}
    case"zDuello":{const me=myPid();const d=(DU.rows||[]).find(x=>x.s==="bekliyor"&&x.b===me);const m=(d&&S.matches.find(x=>x.id===d.m))||openMatch()||lastFinM();S.sheet=null;if(m){pgOpen({type:"duello",mid:m.id,rtab:el.dataset.v==="sira"?"sira":""});render(true)}else toast("Sıradaki maç bekleniyor");break}
    case"zSiraListe":S.sheet={type:"zSira"};render(true);break;
    case"kurOpen":S.sheet={type:"kur"};render(true);break;
    case"zOkundu":{const mx=Math.max(0,...(DU.rows||[]).map(d=>+d.id||0));LS.set("y_bno_"+TID,String(mx));LS.set("y_bnk_"+TID,JSON.stringify([...new Set([...zBnSeen(),...zBnVeri().map(x=>x.key).filter(Boolean)])].slice(-40)));if(!tahminYok())betMarkSeen();render(true);break}
    case"useK":S.f.useK=S.f.useK===el.dataset.v?"":el.dataset.v;render(true);break;
    case"rzK":S.f.rzK=S.f.rzK===el.dataset.v?"":el.dataset.v;render(true);break;
    case"gmInfo":S.sheet={type:"gmInfo",v:el.dataset.v};render(true);break;
    case"gmNotes":S.sheet={type:"gmNotes",v:el.dataset.v};render(true);break;
    case"duTab":if(S.pg&&S.pg.type==="duello"){S.pg.rtab=el.dataset.v||"";render(true)}break;
    case"duRv":if(S.pg&&S.pg.type==="duello"){S.pg.pick=true;render(true)}break;
    case"duList":pgOpen({type:"duello",mid:id});render(true);break;
    case"duBack":if(S.pg&&S.pg.type==="duello"){const m=S.matches.find(x=>x.id===S.pg.mid);if(m&&duMine(m,myPid()).length){pgOpen({type:"duello",mid:S.pg.mid})}else{pgBack();break}render(true)}break;
    case"duPick":if(S.pg&&S.pg.type==="duello"){S.pg.rival=el.dataset.p;S.pg.pick=false;render(true)}break;
    case"duKind":if(S.pg&&S.pg.type==="duello"){S.pg.kind=el.dataset.v;render(true)}break;
    case"duSend":{const sh=S.pg;if(!sh||!sh.rival||!sh.kind)break;if(await duDo("duel_send",{p_match:sh.mid,p_rival:sh.rival,p_kind:sh.kind},"Meydan okuma gönderildi"))pgOpen({type:"duello",mid:sh.mid});render(true);break}
    case"duYes":await duDo("duel_answer",{p_id:+el.dataset.v,p_ok:true},"Düello başladı");render(true);break;
    case"duNo":await duDo("duel_answer",{p_id:+el.dataset.v,p_ok:false},"Reddedildi");render(true);break;
    case"duCancel":await duDo("duel_cancel",{p_id:+el.dataset.v},"Geri çekildi");render(true);break;
    case"oySel":if(S.sheet&&S.sheet.type==="oysonuc"){S.sheet.sel=el.dataset.p;render(true);const b=$("#sheetBody");[b,b&&b.closest(".sheet")].forEach(e=>{try{e&&e.scrollTo({top:0,behavior:"smooth"})}catch(_){}})}break;
    case"oySonuc":S.sheet={type:"oysonuc",mid:id};render(true);break;
    case"msGo":S.view=id;S.tab="gecmis";S.f.mtab=el.dataset.v||"ozet";render(true);window.scrollTo(0,0);break;
    case"thkGo":S.f.bt=el.dataset.v||"oyna";goTab("iddia");break;
    case"rekTab":S.f.sezV="rekor";if(S.tab==="sezon")render(true);else goTab("sezon");window.scrollTo(0,0);break;
    case"odulOpen":stSeason(+id);break;
    case"iaInfo":{const v=+el.dataset.v||0;toast(`${el.dataset.n} oyuncu ${el.dataset.p} puanda eşit. Önce ikili averaja bakılır: aralarındaki maçlarda kazandığı eksi kaybettiği${v?` (bu oyuncu ${v>0?"+":""}${v})`:""}. O da eşitse averaj, sonra reyting.`,7000);break}
    case"stShare":stShot();break;
    case"stNext":stGo(1);break;
    case"tab":{let tt=el.dataset.tab;S.f.ymid="";if(S.sheet&&ZSF[S.sheet.type])S.sheet=null;listKapat();document.body.style.minHeight="";if(tt==="ayarlar")tt="ben";if(tt==="ben")S.f.setp="";if(S.f.sezV==="rekor"){S.f.sezV="";if(tt==="sezon"&&S.tab==="sezon"){render(true);window.scrollTo(0,0);break}}goTab(tt);if(tt===S.tab)render(true);break}
    case"ptab":S.f.ptab=el.dataset.v;render(true);{const sh=document.querySelector(".sheet");if(sh)sh.scrollTop=0}break;
    case"open":S.f.ptab="genel";S.sheet={type:"player",id};S.f.st=null;S.f.stOpen=false;S.f.ed=null;S.f.delP=null;render(true);break;
    case"intSet":LS.set("y_int",el.dataset.v);if(el.dataset.v==="takip"&&LS.get("y_kat")){LS.del("y_kat");await load(true)}render(true);window.scrollTo(0,0);break;
    case"folKatil":LS.set("y_int","katil");LS.set("y_kat",String(TID));S.fol=false;S.sheet=null;await load(true);render(true);window.scrollTo(0,0);break;
    case"folLogin":LS.set("y_folnext",String(TID));S.sheet={type:"login"};render(true);break;
    case"folJoin":{try{const r=await rpc("follow_set",{p_team:TID,p_on:true});if(r&&r.ok){LS.set("y_int","takip");LS.del("y_kat");S.fol=true;S.follows=null;S.tab="lig";await load(true);toast("Takip ediyorsun")}else toast(r&&r.error==="kapali"?"Bu lig takibe kapalı":"Yapılamadı")}catch(_){toast("Yapılamadı")}break}
    case"ligs":case"hub":S.hub=null;S.f.hkod=false;S.sheet=null;if(gated()){render(true);break}goTab("takimlar");break;
    case"folSet":{const on=el.dataset.v==="1";const tid=+id;try{const r=await rpc("follow_set",{p_team:tid,p_on:on});if(!r||!r.ok){toast(r&&r.error==="kapali"?"Bu lig takibe kapalı":"Yapılamadı");break}}catch(_){toast("Yapılamadı");break}
      toast(on?"Takip ediyorsun":"Takibi bıraktın");if(!on&&S.fol&&tid===TID){const mt=(S.myTeams||await rpc("my_teams",{}).catch(()=>[])||[]).find(t=>t.status==="onayli");teamGo(mt?mt.id:0,mt?mt.slug:"");break}
      S.flist=null;S.follows=null;if(S.hub)hubLoad();render(true);break}
    case"folOpen":{const on=el.dataset.v==="1";try{const r=await rpc("admin_set_followable",{p_on:on});if(r&&r.ok){S.settings.followable=on;toast(on?"Lig takibe açıldı":"Lig takibe kapandı");render(true)}else toast("Yapılamadı")}catch(_){toast("Yapılamadı")}break}
    case"meSheet":if(S.fol){S.hub=null;S.f.hkod=false;goTab("takimlar");break}if(el.id==="meBtn"||(isMember()&&!S.admin&&!el.dataset.zben)){S.f.setp="";S.view=null;goTab("ben");render(true);window.scrollTo(0,0)}else{S.sheet={type:"me"};render(true)}break;
    case"bhTab":{const y0=el.getBoundingClientRect().top;S.f.bht=el.dataset.v;render();sesSave();const b=document.querySelector('.bht [data-v="'+el.dataset.v+'"]');if(b){const dy=b.getBoundingClientRect().top-y0;if(Math.abs(dy)>1){const y=scrollY;kayDuz(b,dy);if(scrollY===y)window.scrollBy(0,dy)}}break}
    case"tog":{if(el.dataset.k==="mem_x"){const f=S.f.mem||(S.f.mem={});f["x_"+el.dataset.u]=!f["x_"+el.dataset.u]}else{const k=el.dataset.k,on=!S.f[k];// aynı gruptan biri açılınca öncekiler kapanır
      if(on){const g=(/^(pr_|bxs_|bx_|mw_|mn_)/.exec(k)||[])[1];// krallık başlıkları birbirini kapatmaz: üstteki kapanınca basılan başlık kayıyordu
      if(g){const G=g==="mw_"||g==="mn_"?["mw_","mn_"]:[g];Object.keys(S.f).forEach(x=>{if(x!==k&&G.some(p=>x.startsWith(p)))S.f[x]=false})}}S.f[k]=on}
      // öncekiler kapanınca basılan başlık parmağın altından kaymasın
      const y0=el.getBoundingClientRect().top;render(true);
      {const n=[...document.querySelectorAll('[data-act="tog"]')].find(x=>x.dataset.k===el.dataset.k&&(el.dataset.u==null||x.dataset.u===el.dataset.u));if(n){const dy=n.getBoundingClientRect().top-y0;kayDuz(n,dy)}}break}
    case"yn":S.f[el.dataset.k]=el.dataset.v||"";if(el.dataset.k2)S.f[el.dataset.k2]=el.dataset.v2||"";render(true);window.scrollTo(0,0);break;
case"tog1":S.f[el.dataset.k]=el.dataset.v;render(true);if(el.dataset.k==="sezV"){listKapat();render(true);window.scrollTo(0,0)}break;
    case"setNames":{const m=S.matches.find(x=>x.id===id);const w=S.f["nm_"+id]||{};const a=cleanName(w.a??m.name_a??""),b=cleanName(w.b??m.name_b??"");if(!a||!b){toast("İki takımın adını da yaz");break}
      const r=await A("admin_set_names",{p_id:id,p_a:a,p_b:b},"Takım isimleri kaydedildi");if(r){delete S.f["nm_"+id];await load(true)}break}
    case"shareMenu":S.sheet={type:"share",mid:id};render(true);break;
    case"pmPick":{const [t,k]=String(el.dataset.v||"").split("|");S.f.pm={tab:t,item:k,mid:id,fmt:(S.f.pm&&S.f.pm.fmt)||"post"};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break}
    case"storyCard":{const p=P(id);if(p)storyCard(p);break}
    case"storyTotw":{const m=S.matches.find(x=>x.id===id);if(S.sheet&&S.sheet.type==="share"){S.sheet=null;render(true)}if(m)storyTotw(m);break}
    case"storyRes":case"storyMotm":{if(S.story)stPause(true);const m=S.matches.find(x=>x.id===id);if(S.sheet&&S.sheet.type==="share"){S.sheet=null;render(true)}if(m)shareStory(m,a==="storyMotm"?"motm":"res");break}
    case"addSheet":S.sheet={type:"add"};render(true);break;
    case"pickMe":if(!id&&S.me)LS.set("y_me_last",S.me);S.me=id||"";if(S.me){LS.set("y_me",S.me);LS.set("y_me_last",S.me)}if(S.me)LS.set("y_me",S.me);else LS.del("y_me");S.sheet=null;if(S.me){S.tab="ben";S.view=null}else if(S.tab==="ben")S.tab="mac";render(true);if(S.me)toast("Merhaba "+firstName(nameOf(S.me))+"!");break;
    case"close":case"closeBg":if(S.sheet&&S.sheet.type==="hos")LS.set("y_hos","1");if(S.sheet&&S.sheet.type==="kral")kralSeen();{const tam=S.sheet&&(S.sheet.type==="oda"||S.sheet.type==="betCom");S.f.tnSent=null;S.f.bk=null;S.sheet=null;if(tam&&document.activeElement&&document.activeElement.blur)document.activeElement.blur();render(true);if(tam){window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));setTimeout(()=>window.scrollTo(0,0),320)}setTimeout(sonucPop,400)}break;
    case"hosOk":LS.set("y_hos","1");S.sheet=null;render(true);break;
    case"audLoad":S.audit=null;render(true);break;
    case"oauth":signIn(el.dataset.v);break;
    case"hubJoin":{const tid=+el.dataset.id;if(!tid){toast("Takım bulunamadı");break}LS.set("y_int","katil");teamGo(tid);break}
    case"onbGo":{const sc=document.getElementById("onbSc");if(sc)sc.scrollTo({left:+el.dataset.v*sc.clientWidth,behavior:RM?"auto":"smooth"});break}
    case"loginSheet":S.sheet={type:"login"};render(true);break;
    case"hzFoto":if(S.admin&&S.me){S.f.ed=null;S.f.phPrev=null;S.f.delP=null;S.sheet={type:"pedit",id:S.me};render(true)}break;
    case"pick":S.f.claim=el.dataset.id;render(true);break;
    case"signOut":signOut();break;
    case"joinReq":{const pid=S.f.claim||S.mem?.claim;if(!pid){toast("Önce kartını seç");break}try{const r=await rpc("request_join",{p_player:pid});if(r&&r.ok){toast("İsteğin yöneticiye gönderildi");S.mem=await rpc("my_membership",{});S.f.claim="";S.f.chg=false;render(true)}else toast(r&&r.error==="reddedildi"?"İsteğin yakın zamanda reddedildi. Takımın yöneticisiyle konuş.":"İstek gönderilemedi")}catch(_){toast("İstek gönderilemedi")}break}
    case"gateSet":{const on=el.dataset.v==="1";const r=await act("admin_set_gate",{p_pin:"",p_gate:on},on?"Uygulama kilitlendi":"Kilit kaldırıldı");if(r){S.gate=on;await load(true)}break}
    case"memLoad":S.memList=null;render(true);break;
    case"retry":load(true);break;
    case"gdHide":LS.set("y_gd_"+TID,"1");render(true);break;
    case"gdLink":S.f.lk=el.dataset.v;S.f.setp="pay";goTab("ayarlar");render(true);window.scrollTo(0,0);break;
    case"setpGo":S.f.setp=el.dataset.v;goTab("ayarlar");render(true);break;
    case"teamNew":S.f.tn=null;S.sheet={type:"teamNew"};render(true);break;
    case"teamGo":teamGo(+id,el.dataset.v);break;
    case"platDel":{if(el.dataset.v==="1"){const r=await rpc("platform_team_delete",{p_id:+id});if(r&&r.ok){toast("Takım silindi");S.plat=null;S.myTeams=null}else toast("Silinemedi");S.f.platDel=null}else S.f.platDel=id?+id:null;render(true);break}
    case"teamDel":{const r=await rpc("team_delete",{p_pin:"",p_confirm:S.f.tdel||""});if(r&&r.ok){toast("Takım silindi");cacheClear();LS.set("y_team","0");location.href=location.pathname}else toast(r&&r.error==="confirm"?"Takım adını aynen yaz":"Silinemedi");break}
    case"platOk":{const r=await rpc("platform_team_approve",{p_id:+id,p_ok:el.dataset.v==="1"});if(r&&r.ok){toast(el.dataset.v==="1"?"Takım onaylandı":"İstek reddedildi");S.plat=null;render(true)}else toast("Yapılamadı");break}
    case"delAcc":S.f.dac=undefined;S.f.dacT="";S.sheet={type:"delAcc"};render(true);break;
    case"delAccGo":{const v=String(S.f.dacT||"").trim().toLocaleUpperCase("tr");if(v!=="SİL"&&v!=="SIL"){toast("Onay için SİL yaz");break}if(S.f.dacBusy)break;S.f.dacBusy=true;render(true);
      try{const r=await rpc("delete_my_account",{p_confirm:v});if(r&&r.ok){S.sheet=null;cacheClear();LS.del("y_me");LS.set("y_team","0");LS.del("y_int");AUTH.byUser=true;LS.del("y_auth_bk");try{if(AUTH.sb)await AUTH.sb.auth.signOut()}catch(_){}try{localStorage.removeItem("y_auth")}catch(_){}toast("Hesabın silindi");setTimeout(()=>location.replace(location.pathname),900)}
        else toast(r&&r.error==="tek_yonetici"?"Önce başka bir yönetici seç":r&&r.error==="sahip"?"Platform sahibinin hesabı buradan silinmez":"Silinemedi")}catch(_){toast("Silinemedi")}finally{S.f.dacBusy=false;render(true)}break}
    case"lkTab":S.f.lk=el.dataset.v;render(true);break;
    case"bkKey":{if(el.dataset.v!=="1"){S.sheet={type:"bkKey"};S.f.bk=null;render(true);break}
      try{const a=new Uint8Array(32);crypto.getRandomValues(a);const k=[...a].map(x=>x.toString(16).padStart(2,"0")).join("");
        const hb=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(k));const hx=[...new Uint8Array(hb)].map(x=>x.toString(16).padStart(2,"0")).join("");
        const r=await rpc("platform_backup_key",{p_hash:hx});if(r&&r.ok){S.f.bk=k;S.pbk=null;render(true)}else toast("Anahtar kaydedilemedi")}catch(_){toast("Anahtar oluşturulamadı")}break}
    case"perrClear":{try{await rpc("platform_errors_clear",{})}catch(_){}S.perr=null;render(true);break}
    case"platL":S.f.platL=id?+id:null;render(true);break;
    case"platAct":{const r=await rpc("platform_team_active",{p_id:+id,p_on:el.dataset.v==="1"});if(r&&r.ok){S.plat=null;render(true)}else toast("Değiştirilemedi");break}
    case"pushOn":pushOn();break;
    case"pushOff":pushOff();break;
    case"pushNo":LS.set("y_pushask","1");render(true);break;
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
      if(nm.length<3||!nm.includes(" ")){toast("Adını ve soyadını yaz");break}if(!Number.isInteger(ag)||ag<13||ag>80){toast(Number.isInteger(ag)&&ag>0&&ag<13?"Yelek 13 yaş ve üstü içindir":"Yaşını yaz");break}
      try{const r=await rpc("request_join",{p_card:{name:nm,epos:c.epos||"MO",alt:c.alt&&c.alt!==c.epos?c.alt:"",age:ag}});
        if(r&&r.ok){toast("Yeni kart isteğin yöneticiye gönderildi");S.f.ncOpen=false;S.mem=await rpc("my_membership",{});render(true)}
        else toast(r&&r.error==="reddedildi"?"İsteğin yakın zamanda reddedildi. Takımın yöneticisiyle konuş.":"İstek gönderilemedi")}catch(_){toast("İstek gönderilemedi")}break}
    case"memOk":{const f=S.f.mem||{};const pid=f["p_"+id]||(S.memList||[]).find(m=>m.user_id===id)?.claim||null;if(!pid){toast("Önce bağlanacak kartı seç");break}const r=await A("admin_member_decide",{p_user:id,p_status:"onayli",p_player:pid,p_role:f["r_"+id]?"yonetici":"uye"},"Üye onaylandı");if(r&&r.error==="player_taken")toast("Bu kart başka bir hesaba bağlı; kartı taşıyarak onaylayabilirsin");memLoad();break}
    case"memMove":{const f=S.f.mem||{};const pid=f["p_"+id]||(S.memList||[]).find(m=>m.user_id===id)?.claim||null;if(!pid){toast("Önce bağlanacak kartı seç");break}await A("admin_member_move",{p_user:id,p_player:pid,p_role:f["r_"+id]?"yonetici":"uye"},"Kart taşındı, üye onaylandı");memLoad();break}
    case"memNo":{const r=await A("admin_member_decide",{p_user:id,p_status:"reddedildi",p_player:null,p_role:null},"Üyelik kaldırıldı");S.f.memDel="";memLoad();break}
    case"invCopy":{const v=el.dataset.v;try{await navigator.clipboard.writeText(v);toast("Link kopyalandı")}catch(_){toast("Kopyalanamadı, linki elle seç")}break}
    case"pmOpen":S.f.pm=S.f.pm||{tab:"mac",fmt:"post"};if(S.tab==="gecmis"&&S.view){const vm=S.matches.find(x=>x.id===S.view&&x.state==="bitti");if(vm){S.f.pm.tab=["mac","not"].includes(S.f.pm.tab)?S.f.pm.tab:"mac";S.f.pm.mid=vm.id}}S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break;
    case"pmTab":S.f.pm.tab=el.dataset.v;S.f.pm.item=null;render(true);break;
    case"pmItem":if(el.dataset.t)S.f.pm.tab=el.dataset.t;S.f.pm.item=el.dataset.v;render(true);break;
    case"pmStep":pmStep(+el.dataset.v);break;
    case"pmFmt":S.f.pm.fmt=el.dataset.v;render(true);break;
    case"pmRace":S.f.pm.race=el.dataset.v;render(true);break;
    case"betPick":{if(!BET.amt)BET.amt=betDefAmt();const k=el.dataset.k,v=el.dataset.v;const ix=BET.slip.findIndex(l=>l.k===k&&l.s===v);
      if(ix>=0)BET.slip.splice(ix,1);else{const n0=BET.slip.length;if(k==="skor")BET.slip=BET.slip.filter(l=>l.k.includes(":")||l.k==="skor");else if(!k.includes(":"))BET.slip=BET.slip.filter(l=>l.k!=="skor");if(BET.slip.length<n0)toast("Skor tahmini, diğer maç seçimleriyle aynı tahmine girmez");const g=betGrp(k);const j=BET.slip.findIndex(l=>betGrp(l.k)===g);const leg={k,s:v,l:el.dataset.l,odd:+el.dataset.o};
        if(j>=0){if(BET.slip[j].k!==k)toast("Bu iki seçim aynı tahmine konamaz; öncekinin yerine geçti");BET.slip[j]=leg}else if(BET.slip.length>=4){toast(BET_ERR.legs);break}else BET.slip.push(leg)}
      render(true);break}
    case"betSk":{const m=betNext();const bd=m&&BET.board[m.id];if(!bd||!bd.skor)break;const c=betSk(bd);const t=el.dataset.t;c[t]=Math.max(0,Math.min(20,c[t]+(+el.dataset.d)));BET.sk=c;render(true);break}
    case"betClear":BET.slip=[];if(S.sheet&&S.sheet.type==="betSlip")S.sheet=null;render(true);break;
    case"kralOpen":if(BET.kral){S.sheet={type:"kral"};render(true)}break;
    case"kralOk":kralSeen();S.sheet=null;render(true);break;
    case"skralOpen":{const k=skralOf(+el.dataset.v)||skralSon();if(k){S.sheet={type:"skral",s:k.s};render(true)}break}
    case"skralOk":skralSeen();S.sheet=null;render(true);break;
    case"tkYaris":S.tab="iddia";S.view=null;S.f.bt="sira";S.f.brs="sezon";S.f.bsz="";render(true);window.scrollTo(0,0);break;
    case"skralShare":skralSeen();S.f.pm={tab:"tahmin",item:"tkral",fmt:(S.f.pm&&S.f.pm.fmt)||"post"};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break;
    case"kralShare":kralSeen();S.f.pm={tab:"tahmin",item:"thafta",fmt:(S.f.pm&&S.f.pm.fmt)||"post"};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break;
    case"pushQuiet":{const was=!!PUSH.quiet;PUSH.quiet=!was;render(true);
      try{const r=await rpc("push_prefs_set",{p_off:PUSH.off||[],p_quiet:PUSH.quiet});if(!r||!r.ok)throw 0;PUSH.quiet=!!r.quiet}catch(_){PUSH.quiet=was;toast("Kaydedilemedi");render(true)}break}
    case"kurEkle":{const e=BIP;if(!e)break;BIP=null;try{e.prompt();await e.userChoice}catch(_){}render(true);break}
    case"kurOk":S.sheet=null;render(true);break;
    case"pushCat":{const k=el.dataset.k;const o=PUSH.off||[];const was=o.slice();PUSH.off=o.includes(k)?o.filter(x=>x!==k):[...o,k];render(true);
      try{const r=await rpc("push_prefs_set",{p_off:PUSH.off});if(!r||!r.ok)throw 0;PUSH.off=r.off||[]}catch(_){PUSH.off=was;toast("Kaydedilemedi");render(true)}break}
    case"betShare":S.f.pm={tab:"tahmin",item:el.dataset.v==="kazandi"?"tuttu":"kupon",cid:id,mid:el.dataset.m,fmt:(S.f.pm&&S.f.pm.fmt)||"post"};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break;
    case"betDaily":{const m=betNext();const bd=m&&BET.board[m.id];if(!bd)break;BET.slip=betDailyLegs(bd);if(!BET.amt)BET.amt=betDefAmt();S.sheet={type:"betSlip"};render(true);break}
    case"betCopy":{const m=betNext();const bd=m&&BET.board[m.id];const c=BET.feed&&BET.feed.rows.find(x=>x.id===id);if(!bd||!c)break;const me=myPid();const L=[];
      for(const l of c.legs||[]){if(l.k.includes(":")){if(l.k.split(":")[1]===me)continue;const pl=(bd.players||[]).find(p=>p.p===l.k.split(":")[1]);const o=pl&&pl.o.find(x=>x.k===l.k);if(o)L.push({k:l.k,s:"e",l:l.l,odd:o.odd})}
        else if(l.k==="skor"){const[a,b]=String(l.s).split("-").map(Number);const od=bd.skor&&bd.skor[a]&&bd.skor[a][b];if(od)L.push({k:l.k,s:l.s,l:l.l,odd:od})}
        else{const mk=bd.markets.find(x=>x.k===l.k);const o=mk&&mk.o.find(x=>x.s===l.s);if(o)L.push({k:l.k,s:l.s,l:l.l,odd:o.odd})}}
      if(!L.length){toast("Bu tahminin seçimleri artık oynanamıyor");break}if(L.length<(c.legs||[]).length)toast("Bazı seçimler eklenemedi (kendi adına tahmin ya da kapanan seçenek)");
      BET.slip=L;if(!BET.amt)BET.amt=betDefAmt();S.f.bt="oyna";S.sheet={type:"betSlip"};render(true);break}
    case"betReact":try{const r=await rpc("bet_react",{p_coupon:id,p_emoji:el.dataset.v});if(r&&r.error==="own"){toast("Kendi tahminine tepki veremezsin");break}if(r&&r.ok&&r.c){const up=L=>{if(!L)return;const c=L.rows.find(x=>x.id===id);if(c){c.re=r.c.re;c.my=r.c.my}};up(BET.feed);Object.values(BET.lists).forEach(up);render(true)}}catch(_){toast("Bağlantı yok")}break;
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
    case"betDefAmt":{const v=Math.max(0,Math.floor(+($("#betDef")?.value)||0));try{if(v>=10)localStorage.setItem("y_bet_amt",String(v));else localStorage.removeItem("y_bet_amt")}catch(_){}toast(v>=10?`Varsayılan tutar ${fJ(v)} sikke`:"Varsayılan tutar kaldırıldı");break}
    case"odaOpen":S.sheet={type:"oda",mid:id,tab:"sohbet",from:+LS.get("y_oda_"+id)||0,nwP:true};odaSeen(id);odaSeenSrv(id);odaReadSrv(id);render(true);odaYerles();odaLoad(id,true);{const c=document.getElementById("odaCard"),m=S.matches.find(x=>x.id===id);if(c&&m)c.outerHTML=odaCard(m)}break;
    case"odaTab":if(S.sheet){S.sheet.tab=el.dataset.v;S.sheet.plus=false;odaRender(true)}break;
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
    case"odaTipX":odaTipOff();break;
    case"odaLike":S.sheet.sel=null;await odaDo("room_like",{p_msg:+id,p_v:+el.dataset.v});break;
    case"odaReply":if(S.sheet){S.sheet.reply=el.dataset.v?+el.dataset.v:null;S.sheet.sel=null;odaPatch();const t=$("#odaTxt");if(t&&el.dataset.v)try{t.focus()}catch(_){}}break;
    case"odaAt":if(S.sheet){S.sheet.sel=null;odaPatch();const t=$("#odaTxt");if(t){t.value=(t.value?t.value.replace(/\s*$/," "):"")+"@"+firstName(nameOf(el.dataset.v))+" ";try{t.focus()}catch(_){}}}break;
    case"odaScore":await odaDo("room_score",{p_match:S.sheet.mid});break;
    case"odaScoreSend":{const a=+($("#odaSa")||{}).value,b=+($("#odaSb")||{}).value;if(!(a>=0&&a<=40&&b>=0&&b<=40)||($("#odaSa")||{}).value===""||($("#odaSb")||{}).value===""){toast("İki skoru da yaz");break}await odaDo("room_vote",{p_msg:+id,p_opt:Math.round(a)*100+Math.round(b)});break}
    case"odaVote":await odaDo("room_vote",{p_msg:+id,p_opt:+el.dataset.v});break;
    case"odaDel":await odaDo("room_del",{p_msg:+el.dataset.v});break;
    case"odaFwd":{const sh=S.sheet;if(!sh)break;sh.sel=null;try{const r=await rpc("room_hsend",{p_match:sh.mid,p_fwd:+el.dataset.v});if(r&&r.ok){ODA.d[sh.mid]=r;sh.side="H";sh.reply=null;toast("Maç sonu odasına iletildi");odaRender(true);odaBottom()}else{toast(r&&r.error==="dup"?"Bu mesaj zaten iletilmiş":ODA_ERR[r&&r.error]||"İletilemedi");odaPatch()}}catch(_){toast("Bağlantı yok");odaPatch()}break}
    case"odaAssign":{const p=($("#odaTaskP")||{}).value||"",t=$("#odaTask");const v=(t&&t.value||"").trim();if(!p){toast("Önce oyuncu seç");break}if(v.length<2){toast("Görevi yaz");break}const hh=($("#odaTaskH")||{}).value||"";t.value="";$("#odaTaskP").value="";if($("#odaTaskH"))$("#odaTaskH").value="";if(await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{assign:{t:v,p,h:hh}}},true))toast(p===myPid()?"Görev eklendi":"Görev verildi, bildirim gitti");break}
    case"odaTaskDel":await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{deltask:+el.dataset.v}},true);break;
    case"odaAnnT":if(S.sheet){S.sheet.ann=!S.sheet.ann;S.sheet.reply=null;S.sheet.plus=false;odaRender(true);const t=$("#odaTxt");if(t&&S.sheet.ann)try{t.focus()}catch(_){}}break;
    case"odaPinX":if(S.sheet){S.sheet.pinE=false;odaRender(true)}break;
    case"odaNudge":try{const r=await rpc("room_nudge",{p_msg:+id});toast(r&&r.ok?(r.n?r.n+" kişi dürtüldü":"Dürtülecek kimse yok"):r&&r.error==="wait"?"Az önce dürtüldü, 10 dakika bekle":"Yapılamadı")}catch(_){toast("Bağlantı yok")}break;
    case"odaPollT":if(S.sheet){S.sheet.poll=!S.sheet.poll;S.sheet.plus=false;odaRender(true);const q=$("#odaPq");if(q)try{q.focus()}catch(_){}}break;
    case"odaPlus":if(S.sheet){S.sheet.plus=!S.sheet.plus;odaRender(true)}break;
    case"odaGstT":if(S.sheet){S.sheet.gst=!S.sheet.gst;S.sheet.plus=false;S.sheet.gl=null;odaRender(true);if(S.sheet.gst){const mid=S.sheet.mid;try{const r=await rpc("room_guest_list",{p_match:mid});if(S.sheet&&S.sheet.mid===mid&&S.sheet.gst){S.sheet.gl=r&&r.ok?r:{in:[],rows:[]};odaRender(true)}}catch(_){if(S.sheet&&S.sheet.gst){S.sheet.gl={in:[],rows:[]};odaRender(true)}}}}break;
    case"odaGstSet":{if(!S.sheet)break;const mid=S.sheet.mid;const on=!!el.dataset.v;const self=id===myPid();let r=null;try{r=await rpc("room_guest_set",{p_match:mid,p_player:id,p_on:on})}catch(_){}
      if(!r||!r.ok){toast(({var:"Bu oyuncu zaten bir odada misafir",kadro:"Bu oyuncu bu hafta kadroda",uye:"Sadece onaylı üyeler misafir olabilir",dolu:"Bir odaya en fazla 5 misafir alınabilir",guest:"Misafirler bunu yapamaz",closed:"Oda kapalı"})[r&&r.error]||"Yapılamadı");break}
      if(self&&!on){S.sheet=null;ODA.at[mid]=0;delete ODA.d[mid];render(true);odaLoad(mid,true);toast("Odadan çıktın");break}
      toast(on?firstName(nameOf(id))+" odaya misafir alındı":firstName(nameOf(id))+" odadan çıkarıldı");const G=S.sheet.gl;if(G){if(on){G.rows=(G.rows||[]).filter(x=>x!==id);G.in=[...(G.in||[]),id]}else{G.in=(G.in||[]).filter(x=>x!==id);G.rows=[...(G.rows||[]),id]}}odaRender(true);odaLoad(mid,true);break}
    case"odaPollSend":{const q=($("#odaPq")||{}).value||"";const o=[0,1,2].map(i=>(($("#odaPo"+i)||{}).value||"").trim()).filter(Boolean);if(q.trim().length<2||o.length<2){toast("Soru ve en az iki seçenek yaz");break}S.sheet.poll=false;await odaDo("room_poll",{p_match:S.sheet.mid,p_q:q,p_opts:o},true);break}
    case"odaPinT":if(S.sheet){S.sheet.pinE=true;S.sheet.plus=false;odaRender(true);const q=$("#odaPin");if(q)try{q.focus()}catch(_){}}break;
    case"odaPinSave":{const v=($("#odaPin")||{}).value||"";S.sheet.pinE=false;await odaDo("room_set",{p_match:S.sheet.mid,p_patch:{pin:v}},true);break}
    case"betInfo":S.sheet={type:"betInfo"};render(true);break;
    case"betNotes":S.sheet={type:"betNotes",seen:betSeen()};betMarkSeen();render(true);betLoad("notes",null,true);break;
    case"betNoteGo":{const k=el.dataset.v,c=el.dataset.c;if((k==="yorum"||k==="yorum2"||k==="bahset")&&c){S.sheet={type:"betCom",id:c};BET.com=null;render(true);try{const r=await rpc("bet_comments_read",{p_coupon:c});if(r&&r.ok){betComPut(c,r);if(S.sheet&&S.sheet.type==="betCom")render(true)}}catch(_){}break}
      routeGo("iddia/"+((k==="kupon"||k==="tuttu")?"herkes":"kupon")+(c?"/"+c:""));break}
    case"betSlipOpen":S.sheet={type:"betSlip"};render(true);break;
    case"betAmt":BET.amt=el.dataset.v;{const i=$("#betAmt");if(i)i.value=el.dataset.v;const w=$("#betWin");if(w&&BET.slip.length)w.textContent=fJ(Math.round(+el.dataset.v*betOdd()))}if(!(S.sheet&&S.sheet.type==="betSlip"))render(true);break;
    case"bjGit":S.f.bt=el.dataset.v||"oyna";if(S.tab==="iddia")render(true);else goTab("iddia");break;
    case"betPlace":{const amt=Math.floor(+BET.amt||+($("#betAmt")?.value)||0);if(!BET.slip.length||BET.busy)break;if(amt<10){toast("Ne kadar oynayacağını seç");const kp=document.querySelector(".tz-kp,.tz-mk");if(kp)kp.scrollIntoView({block:"center",behavior:RM?"auto":"smooth"});break}BET.busy=1;render(true);
      try{const r=await rpc("bet_place",{p_match:id,p_legs:BET.slip.map(l=>({k:l.k,s:l.s})),p_stake:amt});
        if(r&&r.ok){toast(`Tahmin yapıldı · olası kazanç ${fJ(Math.round(amt*r.odd))} sikke`);BET.slip=[];if(S.sheet&&S.sheet.type==="betSlip")S.sheet=null;BET.amt="";const me=myPid();BET.at={};betLoad("board",id,1);betLoad("tbl",0,1);if(me)betLoad("list",me,1)}
        else toast(BET_ERR[r&&r.error]||"Tahmin yapılamadı")}catch(_){toast("Bağlantı yok, tahmin yapılamadı")}
      BET.busy=0;render(true);break}
    case"betCancel":try{const r=await rpc("bet_cancel",{p_bet:id});if(r&&r.ok){toast("Tahmin geri alındı, sikke iade edildi");BET.at={};const m=betNext();if(m)betLoad("board",m.id,1);betLoad("tbl",0,1);const me=myPid();if(me)betLoad("list",me,1)}else toast(r&&r.error==="closed"?"Geri alma süresi doldu":BET_ERR[r&&r.error]||"Geri alınamadı")}catch(_){toast("Bağlantı yok")}break;
    case"pmX7":S.f.pm.x7k=el.dataset.v;S.f.pm.x7p=null;render(true);break;
    case"pmCopy":{const t=$("#pmCap");if(t){try{await navigator.clipboard.writeText(t.value);toast("Açıklama kopyalandı")}catch(_){t.select();document.execCommand&&document.execCommand("copy");toast("Açıklama kopyalandı")}}break}
    case"pmGo":await pmGo(el.dataset.v);break;
    case"filter":S.filter=el.dataset.v;render(true);break;
    case"yrSet":S.yr=el.dataset.v==="all"?"all":+el.dataset.v;S.view=null;render(true);scrollTo(0,0);break;
    case"cmpOpen":S.sheet={type:"cmp",a:id||S.me||"",b:id&&S.me&&id!==S.me?S.me:""};render(true);break;
    case"cmpPair":S.sheet={type:"cmp",a:el.dataset.a,b:el.dataset.b};render(true);break;
    case"extNew":S.f.ext={id:null,date:ymd(new Date()),opp:"",us:0,them:0,team:[],stats:{},motm:""};S.sheet={type:"ext"};render(true);break;
    case"extEdit":{const m=S.matches.find(x=>x.id===id);if(!m)break;S.f.ext={id:m.id,date:m.date,opp:m.opponent||"",us:+m.score_a||0,them:+m.score_b||0,team:[...(m.team_a||[])],stats:JSON.parse(JSON.stringify(m.stats||{})),motm:m.motm||""};S.sheet={type:"ext"};render(true);break}
    case"extPick":{const f=S.f.ext;const pid=el.dataset.p;if(f.team.includes(pid)){f.team=f.team.filter(x=>x!==pid);delete f.stats[pid];if(f.motm===pid)f.motm=""}else f.team.push(pid);render(true);break}
    case"extSt":{const f=S.f.ext;const o=f.stats[el.dataset.p]||(f.stats[el.dataset.p]={g:0,a:0,og:0});o[el.dataset.k]=clamp((+o[el.dataset.k]||0)+(+el.dataset.d),0,30);
      if(el.dataset.k==="g"){const sum=Object.values(f.stats).reduce((q,x)=>q+(+x.g||0),0);if(sum>f.us)f.us=sum}render(true);break}
    case"extSc":{const f=S.f.ext;f[el.dataset.k]=clamp(f[el.dataset.k]+(+el.dataset.d),0,99);render(true);break}
    case"extSave":{const f=S.f.ext;if(!String(f.opp||"").trim()){toast("Rakip ekibin adını yaz");break}if(!f.team.length){toast("Kadroyu seç");break}
      const stats={};for(const id of f.team){const o=f.stats[id]||{};stats[id]={g:+o.g||0,a:+o.a||0,og:0}}
      const r=await A("admin_save_ext_match",{p_id:f.id,p_date:f.date,p_opponent:f.opp.trim(),p_us:f.us,p_them:f.them,p_team:f.team,p_stats:stats,p_motm:f.motm||null},"Dış maç kaydedildi");
      if(r&&r.ok!==false){S.sheet=null;S.f.ext=null;S.tab="gecmis";if(r.id)S.view=r.id;render(true)}break}
    case"sqMode":S.f.sqMode=!S.f.sqMode;S.f.kmenu=false;render(true);break;
    case"kmenu":S.f.kmenu=!S.f.kmenu;render(true);break;
    case"ksort":S.f.sort=el.dataset.v;render(true);break;
    case"kreset":S.f.sort="ovr";S.f.sq="as";render(true);break;
    case"setSq":{const p=P(id);if(!p)break;const v=!!el.dataset.v;if(!!p.yedek===v)break;p.yedek=v;render(true);await A("admin_set_yedek",{p_id:id,p_yedek:v},p.name+(v?" yedek kadroda":" as kadroda"));break}
    case"sqf":S.f.sq=el.dataset.v;render(true);break;
    case"kview":S.f.kv=el.dataset.v;LS.set("y_kv",S.f.kv);render(true);break;
    case"back":S.view=null;S.f.htw=0;render(true);window.scrollTo(0,0);break;
    case"mtab":S.f.mtab=el.dataset.v;render(true);break;
    case"htwOpen":S.f.htw=id;render(true);window.scrollTo(0,0);break;
    case"seasonStory":stSeason(+id);break;
    case"seasonSave":{const L=+(S.f.sLen||sLen());await A("admin_season",{p_len:L,p_close:false},"Sezon ayarı kaydedildi");await load(true);break}
    case"calcReset":{if(!S.f.cReset){S.f.cReset=1;render(true);break}S.f.cReset=0;const r=await A("admin_calc_reset",{p_season:curYr()},"Kartlar yeniden hesaplanıyor");if(r){await load(true);compute();const n=await calcSync();toast(n+" maç yeniden hesaplandı");render(true)}break}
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
        await A("admin_set_names",{p_id:r.id,p_a:cupTakim(pa),p_b:cupTakim(pb)});await A("admin_set_captains",{p_id:r.id,p_cap_a:pa,p_cap_b:pb});await cupSave(c2,"Kupa maçı açıldı · gelenler işaretlenince Otomatik kur");S.f.newNameA=S.f.newNameB="";await load(true);render(true);break}
      await A("admin_set_names",{p_id:r.id,p_a:na,p_b:nb});S.f.newNameA=S.f.newNameB="";TEAM.A=na;TEAM.B=nb;startEditor(r.id,[],[]);S.teams.poolOpen=true;render(true)}break}
    case"perf":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f[el.dataset.s||"sd_"+el.dataset.m];if(!m||!sd)break;sd.perf=sd.perf||{};const pid=el.dataset.p,v=+el.dataset.v;
      if(sd.perf[pid]===v){delete sd.perf[pid]}else{sd.perf[pid]=v}
      S.f.confirmFinish=null;if(sd.events)sdSave(m,sd);render(true);break}
    case"exAdd":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f[el.dataset.s||"sd_"+el.dataset.m];const k=el.dataset.k;const pid=(S.f.exSel||{})[k];if(!m||!sd)break;if(!pid){toast("Önce oyuncuyu seç");break}
      sd[k]=sd[k]||{};sd[k][pid]=(sd[k][pid]||0)+1;S.f.exSel[k]="";S.f.confirmFinish=null;if(sd.events)sdSave(m,sd);render(true);break}
    case"exDel":{const m=S.matches.find(x=>x.id===el.dataset.m);const sd=S.f[el.dataset.s||"sd_"+el.dataset.m];const k=el.dataset.k,pid=el.dataset.p;if(!m||!sd||!sd[k])break;
      sd[k][pid]=(sd[k][pid]||0)-1;if(sd[k][pid]<=0)delete sd[k][pid];S.f.confirmFinish=null;if(sd.events)sdSave(m,sd);render(true);break}
    case"trkOpen":{const m=S.matches.find(x=>x.id===id);if(!m)break;const f={};plAll(m).forEach(pid=>{const t=trkOf(m,pid)||{};f[pid]={};TRK.forEach(([k])=>{f[pid][k]=t[k]!=null?String(Math.round(t[k]*10)/10).replace(".",","):""})});S.f.trk=f;S.f.trkOpen=plAll(m).find(pid=>!trkOf(m,pid))||null;S.sheet={type:"trk",mid:id};render(true);break}
    case"trkYok":{const m=S.matches.find(x=>x.id===id);if(!m)break;if(S.f.trkYok!==id){S.f.trkYok=id;render(true);break}S.f.trkYok=null;
      const r=await A("admin_track_skip",{p_id:id},"Saha verisi yok olarak işaretlendi, notlar açıklandı");if(r){m.track={_yok:true};compute();await notesSync(id);if(S.sheet&&S.sheet.type==="trk")S.sheet=null}render(true);break}
    case"trkSave":{const m=S.matches.find(x=>x.id===id);const f=S.f.trk||{};const out={};let bad=null;
      for(const[pid,v]of Object.entries(f)){const o={};for(const[k,l]of TRK){const raw=String(v[k]??"").trim().replace(",",".").replace("%","");if(raw==="")continue;const x=+raw;const lim={rt:10,km:15,hiz:45,spr:200,pas:400,isa:100,pp:150,tk:60,pa:60,dri:60,pt:150}[k];if(!isFinite(x)||x<0||x>lim){bad=nameOf(pid)+": "+l;break}o[k]=Math.round(x*10)/10}if(bad)break;if(Object.keys(o).length)out[pid]=o}
      if(bad){toast("Değeri kontrol et · "+bad);break}
      const n=Object.keys(out).length;
      if(m&&trkWait(m)&&n>0&&n<TRK_MIN&&S.f.trkAz!==id){S.f.trkAz=id;toast(`Yalnız ${n} oyuncu: notlar şimdi açıklanır, saha verisi notu etkilemez · emin isen yine Kaydet`);render(true);break}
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
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)){toast("Tarih ve saati kontrol et");break}
      const r=await A("admin_move_match",{p_id:id,p_date:d,p_time:t});if(r){delete S.f["when_"+id];toast(r.notified?"Maç ertelendi, oyunculara haber verildi":"Tarih ve saat güncellendi")}break}
    case"iptalAsk":S.f.iptal=S.f.iptal===id?null:id;render(true);break;
    case"iptalOk":{S.f.iptal=null;if(S.sheet&&S.sheet.type==="mng")S.sheet=null;S.teams=null;delete S.f["sd_"+id];LS.del("y_sd_"+id);
      const r=await A("admin_cancel_match",{p_id:id});if(r){toast(r.iade?"Maç iptal edildi · tahminler iade edildi":"Maç iptal edildi");iptalLoad()}break}
    case"delMatch":if(S.f.delMatch!==id){S.f.delMatch=id;render(true);break}S.f.delMatch=null;if(S.sheet&&S.sheet.type==="mng")S.sheet=null;S.teams=null;S.view=null;delete S.f["sd_"+id];LS.del("y_sd_"+id);await A("admin_archive_match",{p_id:id},"Maç silindi, tüm etkileri geri alındı");break;
    case"copy":{const tx=el.dataset.txt;try{await navigator.clipboard.writeText(tx);toast("Kopyalandı")}catch(_){toast("Kopyalanamadı, metni elle seç")}break}
    case"balance":{const ids=t?[...t.A,...t.B]:[];if(ids.length<4){toast("Önce en az 4 oyuncu seç");break}
      {const ck=cupKap(id);if(ck){if(!ids.includes(ck.A)||!ids.includes(ck.B)){toast("Önce iki kupa kaptanını da takıma ekle");break}const r=cupTeams(ids,ck.A,ck.B,id);if(!r){toast("Kadro kurulamadı");break}startEditor(id,r.A,r.B,t?.fa,t?.fb);render(true);toast(`Adil kadro · güç ${fN(r.gA)} – ${fN(r.gB)}`);break}}const r=balanceIds(ids);startEditor(id,r.A,r.B,t?.fa,t?.fb);render(true);break}
    case"editTeams":{const m=S.matches.find(x=>x.id===id);startEditor(id,m.team_a||[],m.team_b||[],m.form_a,m.form_b,m.lineup_a,m.lineup_b,m.pos_a,m.pos_b);render(true);break}
    case"ligAvg":S.f.ligAvg=el.dataset.v==="1";render(true);break;
    case"kTog":{if(!S.admin||el.disabled)break;const m=S.matches.find(x=>x.id===el.dataset.m);if(!m)break;const v=(m.rsvp||{})[el.dataset.p]==="g"?"n":"g";
      m.rsvp={...(m.rsvp||{}),[el.dataset.p]:v};render(true);const r=await act("rsvp",{p_match:m.id,p_player:el.dataset.p,p_value:v});if(!r){toast("Kaydedilemedi");await load()}break}
    case"cupKura":{if(!S.admin)break;if(!S.f.cupKuraOk){S.f.cupKuraOk=1;render(true);break}S.f.cupKuraOk=0;const k=cupKura();if(k.err){toast(k.err);break}
      if(k.om){const a=k.om.cap_a,b=k.om.cap_b;await A("admin_set_names",{p_id:k.om.id,p_a:cupTakim(a),p_b:cupTakim(b)})}
      if(await cupSave(k.cup,"Kura çekildi · Yelek Kupası başladı")){await load(true);render(true);window.scrollTo(0,0)}break}
    case"cupPen":{const c=CUP();if(!S.admin||!c||!c.res[id])break;const c2=JSON.parse(JSON.stringify(c));c2.res[id].pen=el.dataset.v==="B"?"B":"A";if(await cupSave(c2,"Penaltı sonucu kaydedildi"))render(true);break}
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
    case"autoKadro":{const m=S.matches.find(x=>x.id===id);if(!m)break;const ids=rsvpLists(m).kadro.map(p=>p.id);if(ids.length<4){toast("Önce en az 4 oyuncu işaretle");break}
      {const c=CUP(),cn=cupOfMid(c,id);if(cn){const r0=c.res[cn.id];const pa=cupSide(c,cn,(r0.sa||"A")==="A"?"a":"b"),pb=cupSide(c,cn,(r0.sa||"A")==="A"?"b":"a");
        const yok=[pa,pb].filter(x=>!ids.includes(x));if(yok.length){toast(shortName(nameOf(yok[0]))+" işaretli değil · yukarıdaki kupa kartından ertele");render(true);break}
        const r=cupTeams(ids,pa,pb,id);if(!r){toast("Kadro kurulamadı");break}startEditor(id,r.A,r.B);S.teams.ca=pa;S.teams.cb=pb;render(true);toast(`Adil kadro hazır · güç ${fN(r.gA)} – ${fN(r.gB)}`);break}}
      const r=balanceIds(ids);startEditor(id,r.A,r.B);render(true);toast("Dengeli takımlar hazır");break}
    case"manual":{const m=S.matches.find(x=>x.id===id);if(m.team_a&&m.team_a.length)startEditor(id,m.team_a,m.team_b,m.form_a,m.form_b,m.lineup_a,m.lineup_b,m.pos_a,m.pos_b);else startEditor(id,[],[],t?.fa,t?.fb);S.teams.poolOpen=true;render(true);break}
    case"backRsvp":if(S.f.rsvpAsk!==id){S.f.rsvpAsk=id;render(true);break}S.f.rsvpAsk=null;await A("admin_set_state",{p_id:id,p_state:"kayit"},"Kadro aşaması yeniden açıldı");break;
    case"rsvpNo":S.f.rsvpAsk=null;render(true);break;
    case"fwdTakim":await A("admin_set_state",{p_id:id,p_state:"takim"},"Kadrolar değişmeden geri açıldı");break;
    case"cancelTeams":S.teams=null;render(true);break;
    case"fv":S.fv=el.dataset.v;render(true);break;
    case"tview":t.view=el.dataset.v;t.sel=null;render(true);break;
    case"shareImg":{const m=S.matches.find(x=>x.id===id);if(S.sheet&&S.sheet.type==="share"){S.sheet=null;render(true)}if(m)shareImg(m);break}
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
    case"moveTeam":{const s2=t.sel;const k=s2.team,o=k==="A"?"B":"A";const L=t["l"+k.toLowerCase()];const pid=s2.kind==="slot"?L[s2.idx]:s2.pid;if(!pid)break;if(cupKilit(t,pid)){toast("Kupa kaptanı diğer takıma geçemez");break}
      t[k]=t[k].filter(x=>x!==pid);t[o].push(pid);const i=L.indexOf(pid);if(i>=0)L[i]=null;const LO=t["l"+o.toLowerCase()];const em=LO.indexOf(null);if(em>=0)LO[em]=pid;t.sel=null;toast(nameOf(pid)+" "+TEAM[o]+" takımına geçti");render(true);break}
    case"saveTeams":{if(!t.A.length||!t.B.length){toast("İki takımda da oyuncu olmalı");break}if(!t.la[0]||!t.lb[0]){toast("İki takıma da kaleci yerleştir");break}
      {const ck=cupKap(t.mid);if(ck){if(!t.A.includes(ck.A)||!t.B.includes(ck.B)){toast(`Kupa: ${shortName(nameOf(ck.A))} ${TEAM.A}, ${shortName(nameOf(ck.B))} ${TEAM.B} takımında olmalı`);break}t.ca=ck.A;t.cb=ck.B}}
      const c=capsOf(t);const pd={team_a:t.A,team_b:t.B,form_a:t.fa,form_b:t.fb,lineup_a:t.la,lineup_b:t.lb,pos_a:t.pa,pos_b:t.pb,cap_a:c.A,cap_b:c.B};const m0=S.matches.find(x=>x.id===t.mid);const r=await A("admin_publish_lineup",{p_id:t.mid,p_data:pd});if(r){toast(r.guncel>0?`Kadrolar kaydedildi · ${r.guncel} kişiye haber verildi`:"Kadrolar kaydedildi");S.teams=null;render(true)}break}
    case"gStart":{const sd=S.f["sd_"+el.dataset.m];if(!sd)break;S.f.stOwn=false;sd.step={ph:"scorer",side:el.dataset.side};render(true);break}
    case"mngOpen":{S.sheet=null;{const m=S.matches.find(x=>x.id===id);if(m&&m.state!=="bitti"){S.f.ysub="mng";S.f.ymid=""}else{S.f.ymid=id;S.f.ysub="duz"}}S.f.htw=0;S.view=null;goTab("yonet");render(true);window.scrollTo(0,0);break}
    case"yBack":S.f.ymid="";S.f.ysub="";render(true);window.scrollTo(0,0);break;
    case"ySub":S.f.ysub=el.dataset.v||"";S.f.ymid="";render(true);window.scrollTo(0,0);break;
    case"ySet":S.f.ysub="set:"+(el.dataset.v||"");render(true);window.scrollTo(0,0);break;
    case"kdF":S.f.kdF=el.dataset.v;render(true);break;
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
      let motm="",fiy="";
      if(voter!==myPid()&&S.admin){const r=await A("admin_votes",{p_match:id});if(r){for(const x of r.rows||[])if(x.f===voter)v[x.t]=x.v;const pk=(r.picks||[]).find(x=>x.f===voter);if(pk){motm=pk.m||"";fiy=pk.y||""}}}
      else if(S.admin&&!(S.vst[id]&&S.vst[id].mine)){const r=await A("admin_votes",{p_match:id});if(r)for(const x of r.rows||[])if(x.f===voter)v[x.t]=x.v}if(voter===myPid()&&S.vst[id]&&S.vst[id].pick){motm=S.vst[id].pick.motm||"";fiy=S.vst[id].pick.fiy||""}
      const all=voteList(m,voter);const first=all.findIndex(x=>!v[x]);S.f.vt={mid:id,voter,v,motm,fiy,i:first<0?0:first,son:first<0&&all.length>0};S.sheet={type:"vote",mid:id};render(true);break}
    case"vPick":{const vt=S.f.vt;const m=vt&&S.matches.find(x=>x.id===vt.mid);if(!vt||!m)break;const p=el.dataset.p,k=+el.dataset.v;vt.v[p]=k;if(vt.motm===p&&k!==1)vt.motm="";if(vt.fiy===p&&k!==4)vt.fiy="";
      {const all=voteList(m,vt.voter);if(all.every(x=>vt.v[x])){vt.son=true;vt.sa=0}else{const q=all.findIndex((x,j)=>j>vt.i&&!vt.v[x]);vt.i=q>=0?q:all.findIndex(x=>!vt.v[x])}}// seçince sıradaki oyuncu (PRT 3)
      render(true);break}
    case"vNext":{const vt=S.f.vt;const m=vt&&S.matches.find(x=>x.id===vt.mid);if(!vt||!m)break;const all=voteList(m,vt.voter);if(all.every(x=>vt.v[x])){vt.son=true;vt.sa=0}else if(vt.i<all.length-1)vt.i++;else{const q=all.findIndex(x=>!vt.v[x]);if(q>=0)vt.i=q}render(true);break}
    case"vBack":{const vt=S.f.vt;const m=vt&&S.matches.find(x=>x.id===vt.mid);if(!vt||!m)break;if(vt.son&&vt.sa===1){vt.sa=0}else if(vt.son){vt.son=false;vt.i=voteList(m,vt.voter).length-1}else if(vt.i>0)vt.i--;render(true);break}
    case"vSa":{const vt=S.f.vt;if(!vt||!vt.motm)break;vt.sa=1;render(true);break}
    case"zSfGeri":S.sheet=S.sheet&&S.sheet.geri?S.sheet.geri:null;render(true);break;
    case"zRozet":S.sheet={type:"rozet",id,geri:S.sheet&&S.sheet.type==="player"?{...S.sheet}:null};render(true);break;
    case"zPay":{const d=el.dataset;S.f.pm={tab:d.t||"mac",item:d.v,fmt:"post",pid:d.p||undefined,mid:d.m||undefined};S.sheet={type:"pm"};render(true);ypFonts().then(()=>{if(S.sheet&&S.sheet.type==="pm")render(true)});break}
    case"vMotm":{const vt=S.f.vt;if(!vt)break;vt.motm=vt.motm===el.dataset.p?"":el.dataset.p;render(true);break}
    case"vFiy":{const vt=S.f.vt;if(!vt)break;vt.fiy=vt.fiy===el.dataset.p?"":el.dataset.p;render(true);break}
    case"vSend":{const vt=S.f.vt;if(!vt)break;const r=await act("vote_submit",{p_match:vt.mid,p_voter:vt.voter,p_votes:vt.v,p_motm:vt.motm||null,p_fiy:vt.fiy||null},"Oyların kaydedildi");if(r){S.f.vt=null;S.sheet=null;await vsLoad(vt.mid,true);render(true)}break}
    case"vDet":{const r=await A("admin_votes",{p_match:id});if(!r)break;S.f.vd={mid:id,rows:r.rows||[],dir:"f",sel:plAll(S.matches.find(x=>x.id===id)||{}).includes(myPid())?myPid():null};S.sheet={type:"vdet",mid:id};render(true);break}
    case"vdDir":if(S.f.vd){S.f.vd.dir=el.dataset.v;render(true)}break;
    case"vdSel":if(S.f.vd){S.f.vd.sel=el.dataset.p;render(true)}break;
    case"vCloseNo":S.f.vClose=null;render(true);break;
    case"vClose":{const m=S.matches.find(x=>x.id===id);if(!m)break;if(S.f.vClose!==id){S.f.vClose=id;render(true);break}await voteClose(m);break}
    case"vReopen":{if(S.f.vReopen!==id){S.f.vReopen=id;render(true);break}S.f.vReopen=null;const r=await A("admin_vote_reopen",{p_match:id},"Oylama yeniden açıldı");if(r){delete S.vst[id];render(true)}break}
    case"finish":{if(S.f.confirmFinish!==id){S.f.confirmFinish=id;render(true);break}S.f.confirmFinish=null;
      const sd=S.f["sd_"+id];const m=S.matches.find(x=>x.id===id);const so=statsOf(sd);const stats={};for(const pid of plAll(m)){const o=so[pid]||{};stats[pid]={g:+o.g||0,a:+o.a||0,og:+o.og||0};if(+o.pg)stats[pid].pg=+o.pg;if(+o.k)stats[pid].k=+o.k;EXK.forEach(k=>{if(+o[k])stats[pid][k]=+o[k]})}
      if(vOn(m))for(const pid in stats){delete stats[pid].k;const k=+(m.stats||{})[pid]?.k;if(k)stats[pid].k=k}
      if(!sd.touched){toast("Önce skoru gir");break}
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
    case"peditOpen":S.f.ed=null;S.f.phPrev=null;S.f.delP=null;S.sheet={type:"pedit",id:S.sheet.id};render(true);{const sh=document.querySelector(".sheet");if(sh)sh.scrollTop=0}break;
    case"pback":S.sheet={type:"player",id:S.sheet.id};render(true);break;
    case"edSq":S.f.ed.yedek=el.dataset.v;render(true);break;
    case"mePos":S.f.mePos=el.dataset.v;document.querySelectorAll(".mepos button").forEach(b=>{b.classList.toggle("on",b.dataset.v===S.f.mePos);b.setAttribute("aria-selected",b.dataset.v===S.f.mePos)});meFilter($("#meQ")?.value||"");break;
    case"prOpen":S.f.prOpen=el.dataset.v;render(true);break;
    case"iaG":S.f.iaG=el.dataset.v;render(true);break;
    case"agTab":S.f.agT=el.dataset.v;render(true);break;
    case"atStep":{const inp=document.querySelector(`input[data-attr="${el.dataset.p}"][data-k="${el.dataset.k}"]`);if(inp){inp.value=clamp((+inp.value||30)+(+el.dataset.d),30,95);inp.dispatchEvent(new Event("input",{bubbles:true}))}break}
    case"saveStatus":{const p=P(S.sheet.id);const sf=S.f.st;await act("set_status",{p_player:p.id,p_type:sf.type,p_until:sf.type==="hazir"?null:(sf.until||null),p_note:sf.type==="hazir"?"":(sf.note||"")},"Durum güncellendi");S.f.st=null;S.f.stOpen=false;render(true);break}
    case"saveCard":{const p=P(S.sheet.id);const a2=S.f.ed;if(!String(a2.name||"").trim()){toast("Ad boş olamaz");break}
      const ok=await A("admin_save_player_v2",{p_id:p.id,p_name:a2.name.trim(),p_pos:a2.pos,p_epos:a2.epos,p_alt:a2.alt||"",p_attrs:cleanAttrs(a2.pos,a2.attrs)},"Kart güncellendi");
      {const ag=String(a2.age??"").trim();const nv=ag===""?null:+ag;const cur=p.age!=null?p.age:null;
        if(ok&&nv!==cur){if(nv!=null&&(!Number.isInteger(nv)||nv<13||nv>80))toast("Yaş 13 ile 80 arasında olmalı");else await A("admin_set_age",{p_id:p.id,p_age:nv},"Yaş kaydedildi")}}
      if(ok&&!!a2.yedek!==!!p.yedek)await A("admin_set_yedek",{p_id:p.id,p_yedek:!!a2.yedek},a2.yedek?"Yedek kadroya alındı":"As kadroya alındı");S.f.ed=null;if(ok)S.sheet={type:"player",id:p.id};render(true);break}
    case"delPlayer":{const p=P(S.sheet.id);if(S.f.delP!==p.id){S.f.delP=p.id;render(true);break}const r=await A("admin_archive_player",{p_id:p.id},"Oyuncu kadrodan çıkarıldı");if(r){S.sheet=null;render(true)}break}
    case"phUse":await phSave(false);break;
    case"phCancel":S.f.phPrev=null;render(true);break;
    case"repAsk":if(S.sheet){S.sheet.rep=String(S.sheet.rep)===String(el.dataset.v)?null:(el.dataset.v||null);modPatch()}break;
    case"repSend":{let r=null;try{r=await rpc("report_add",{p_kind:el.dataset.k,p_ref:el.dataset.ref||null,p_target:id||null,p_reason:el.dataset.v,p_snap:el.dataset.s||null})}catch(_){}
      toast(r&&r.ok?"Şikâyetin yöneticiye iletildi":r&&r.error==="limit"?"Bugün çok fazla şikâyet gönderdin":"Gönderilemedi, tekrar dene");if(r&&r.ok&&S.sheet){S.sheet.rep=null;S.sheet.sel=null}modPatch();break}
    case"blkSet":{let r=null;try{r=await rpc("block_set",{p_player:id,p_on:el.dataset.v==="1"})}catch(_){}
      if(r&&r.ok){if(S.mem)S.mem.blocks=r.blocks||[];if(S.sheet){S.sheet.rep=null;S.sheet.sel=null}toast(el.dataset.v==="1"?"Engellendi: mesajları ve yorumları artık görünmez":"Engel kaldırıldı")}else toast("Yapılamadı, tekrar dene");modPatch();break}
    case"repClose":{let r=null;try{r=await rpc("report_close",{p_id:+el.dataset.v})}catch(_){}
      if(r&&r.ok){S.reps=(S.reps||[]).filter(x=>String(x.id)!==el.dataset.v);if(S.mem)S.mem.reports=S.reps.length;toast("Şikâyet kapatıldı")}else toast("Kapatılamadı, tekrar dene");render(true);break}
    case"kfrT":LS.set("y_kfr",kfrOn()?"0":"1");render(true);break;
    case"mailCopy":try{await navigator.clipboard.writeText("yelek.destek@gmail.com");toast("Adres kopyalandı")}catch(_){toast("yelek.destek@gmail.com")}break;
    case"delLogo":{const r=await A("admin_set_logo",{p_data:""},"Logo kaldırıldı");if(r){S.logo="";S.logoV=0;S.settings.logo_v=(+S.settings.logo_v||0)+1;idbSet("lg","");phdRender();render(true)}break}
    case"delPhoto":{const r=await A("admin_set_photo",{p_id:id,p_data:""},"Fotoğraf kaldırıldı");if(r){delete S.photos[id];render(true)}break}
    case"rulesSheet":S.sheet={type:"rules"};render(true);break;
  }
});
function tapSlot(k,i){const t=S.teams;const L=t["l"+k.toLowerCase()];const s=t.sel;
  if(!s){t.sel={kind:"slot",team:k,idx:i};return}
  if(s.team!==k){t.sel={kind:"slot",team:k,idx:i};return}
  if(s.kind==="slot"){if(s.idx!==i){const a1=L[s.idx],b1=L[i];[L[s.idx],L[i]]=[L[i],L[s.idx]];if(a1&&b1)toast(`${shortName(nameOf(a1))} ⇄ ${shortName(nameOf(b1))}`)}t.sel=null;return}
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
async function phCut(img){
  const ses=await phLib(),N=320,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,k=Math.min(1,900/Math.max(iw,ih)),W=Math.round(iw*k),H=Math.round(ih*k);
  const wc=document.createElement("canvas");wc.width=W;wc.height=H;const wx=wc.getContext("2d");wx.imageSmoothingQuality="high";wx.drawImage(img,0,0,W,H);
  const sc=document.createElement("canvas");sc.width=sc.height=N;const sx=sc.getContext("2d",{willReadFrequently:true});sx.imageSmoothingQuality="high";sx.drawImage(wc,0,0,N,N);
  const px=sx.getImageData(0,0,N,N).data,f=new Float32Array(3*N*N);let mx=1;for(let i=0;i<px.length;i+=4)mx=Math.max(mx,px[i],px[i+1],px[i+2]);
  const mu=[.485,.456,.406],sd=[.229,.224,.225];for(let i=0,p=0;i<N*N;i++,p+=4)for(let c=0;c<3;c++)f[c*N*N+i]=(px[p+c]/mx-mu[c])/sd[c];
  const out=await ses.run({[ses.inputNames[0]]:new ort.Tensor("float32",f,[1,3,N,N])}),o=out[ses.outputNames[0]].data;
  let lo=1e9,hi=-1e9;for(let i=0;i<N*N;i++){if(o[i]<lo)lo=o[i];if(o[i]>hi)hi=o[i]}
  const md=sx.createImageData(N,N),a=new Float32Array(N*N);
  for(let i=0;i<N*N;i++){let v=(o[i]-lo)/((hi-lo)||1);v=Math.max(0,Math.min(1,(v-.3)/.55));a[i]=v;md.data[i*4+3]=Math.round(v*255)}
  sx.putImageData(md,0,0);wx.globalCompositeOperation="destination-in";wx.drawImage(sc,0,0,W,H);wx.globalCompositeOperation="source-over";
  /* baş: üstten tara; en geniş yer baş, daralan yer boyun, yeniden genişleyen yer omuz */
  const rx=W/N,ry=H/N,R=[];let y0=-1,y1=-1,bl=N,br=0,tot=0;
  for(let y=0;y<N;y++){let n=0,s=0;for(let x=0;x<N;x++)if(a[y*N+x]>.5){n++;s+=x;if(x<bl)bl=x;if(x>br)br=x}R.push({n,c:n?s/n:0});tot+=n;if(n>=3){if(y0<0)y0=y;y1=y}}
  if(y0<0||tot<N*N*.02)throw new Error("bos");
  let peak=0,py=y0,val=1e9,vy=-1,found=false;
  for(let y=y0;y<=y1;y++){const w=R[y].n*rx;
    if(vy<0&&w>=peak){peak=w;py=y}
    else if(w<peak*.93||vy>=0){if(w<val){val=w;vy=y}if(w>Math.max(val*1.3,peak*1.08)){found=true;break}}}
  const hh=found?(vy-y0)*ry:0;let hw,cx;
  if(found&&hh>peak*.8&&hh<peak*2.2){hw=peak;let s=0,n=0;for(let y=y0;y<=vy;y++){s+=R[y].c*R[y].n;n+=R[y].n}cx=s/n*rx}
  else{hw=(br-bl+1)*rx*.45;cx=(bl+br+1)/2*rx}
  const OW=256,OH=320,c=document.createElement("canvas");c.width=OW;c.height=OH;const g=c.getContext("2d");g.imageSmoothingQuality="high";
  /* oyuncunun altı kartın altına otursun: gerekirse biraz yakınlaştır, kalan boşluğu aşağı kaydırarak kapat; alt kenarda solma yok */
  let z=OW*.47/hw,ty=24-y0*ry*z;const sh=(y1+1-y0)*ry;
  if(ty+(y1+1)*ry*z<OH){const z2=Math.min((OH-24)/sh,z*1.35);if(z2>z){z=z2;ty=24-y0*ry*z}const bb=ty+(y1+1)*ry*z;if(bb<OH)ty+=OH-bb}
  g.drawImage(wc,OW/2-cx*z,ty,W*z,H*z);
  let d=c.toDataURL("image/webp",.9);if(!/^data:image\/webp/.test(d))d=c.toDataURL("image/png");
  if(d.length>=240000){const c2=document.createElement("canvas");c2.width=192;c2.height=240;c2.getContext("2d").drawImage(c,0,0,192,240);d=c2.toDataURL("image/png")}
  return d}
async function photoData(file){
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("img"));i.src=url});
    const W=320,H=400,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
    const r=Math.max(W/img.naturalWidth,H/img.naturalHeight),w=img.naturalWidth*r,h=img.naturalHeight*r;
    x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(img,(W-w)/2,Math.min(0,(H-h)*.3),w,h);
    let q=.85,d=c.toDataURL("image/jpeg",q);while(d.length>150000&&q>.4){q-=.1;d=c.toDataURL("image/jpeg",q)}return d}
  finally{URL.revokeObjectURL(url)}
}
async function uploadPhoto(id,file){
  if(!/^image\//.test(file.type||"image/")){toast("Lütfen bir fotoğraf seç");return}
  S.f.phPrev=null;S.f.phBusy=true;render(true);
  try{const url=URL.createObjectURL(file);let d="";
    try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("img"));i.src=url});d=await phCut(img)}
    catch(e){console.warn(e)}finally{URL.revokeObjectURL(url)}
    if(d)S.f.phPrev={id,d,file};
    else{const raw=await photoData(file);const r=await A("admin_set_photo",{p_id:id,p_data:raw},"Arka plan silinemedi, fotoğraf olduğu gibi yüklendi");if(r)S.photos[id]=raw}}
  catch(_){toast("Fotoğraf okunamadı, başka bir fotoğraf dene")}
  S.f.phBusy=false;render(true);
}
async function phSave(raw){const v=S.f.phPrev;if(!v||S.f.phBusy)return;S.f.phBusy=true;render(true);
  try{const d=raw?await photoData(v.file):v.d;const r=await A("admin_set_photo",{p_id:v.id,p_data:d},"Fotoğraf yüklendi");if(r){S.photos[v.id]=d;S.f.phPrev=null}}
  catch(_){toast("Fotoğraf yüklenemedi, tekrar dene")}
  S.f.phBusy=false;render(true)}
function cleanAttrs(pos,a){const o={};for(const[k,,,subs]of attrSet(pos)){for(const[sk]of subs)o[k+"_"+sk]=clamp(subVal(a,k,sk),30,95);o[k]=mainVal(o,k,pos)}return o}
document.addEventListener("submit",async e=>{
  const f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();const kind=f.dataset.form;
  if(kind==="otpSend"){const o=S.f.otp||(S.f.otp={});const em=String(o.email||"").trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){toast("Geçerli bir e-posta yaz");return}
    if(o.busy)return;o.busy=true;o.email=em;render(true);const sb=await authStart();
    try{if(!sb)throw 0;const{error}=await sb.auth.signInWithOtp({email:em,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});if(error)throw error;o.sent=true;o.code="";LS.set("y_auth","1");toast("Kod gönderildi")}
    catch(e){toast(/rate|limit|seconds/i.test(e&&e.message||"")?"Çok sık denedin, biraz bekleyip tekrar dene":"Kod gönderilemedi, tekrar dene")}finally{o.busy=false;render(true)}return}
  if(kind==="otpVerify"){const o=S.f.otp||{};const code=String(o.code||"").replace(/\D/g,"");if(code.length<6){toast("Kodu yaz");return}
    if(o.busy)return;o.busy=true;render(true);const sb=await authStart();
    try{if(!sb)throw 0;const{data,error}=await sb.auth.verifyOtp({email:o.email,token:code,type:"email"});if(error||!data.session)throw error||0;
      S.f.otp={email:"",code:"",sent:false};if(S.sheet&&(S.sheet.type==="login"||S.sheet.type==="inapp"))S.sheet=null;S.session=data.session;sessionBackup(data.session);await afterAuth()}
    catch(e){toast(/expired/i.test(e&&e.message||"")?"Kodun süresi dolmuş, yeni kod iste":"Kod yanlış, tekrar dene")}finally{o.busy=false;render(true)}return}
  if(kind==="tcode"){const code=String(S.f.tcode||"").trim().toLowerCase();if(!code){toast("Takım kodunu yaz");return}
    try{const t=await rpc("team_by_code",{p_code:code});if(t&&t.id){LS.set("y_int","katil");S.f.tcode="";teamGo(t.id)}else toast("Bu kodla takım bulunamadı")}catch(_){toast("Takım bulunamadı")}return}
  if(kind==="addPlayer"){const ap=S.f.ap;const name=String(ap.name||"").trim();if(!name){toast("Ad gir");return}
    const ag=String(ap.age??"").trim()===""?null:+ap.age;if(ag!=null&&(!Number.isInteger(ag)||ag<13||ag>80)){toast("Yaş 13 ile 80 arasında olmalı");return}
    if(ag==null&&S.f.apNoAge!==name){S.f.apNoAge=name;toast("Yaş boş: bu oyuncu Tahmin oynayamaz. Yine de eklemek için tekrar dokun");return}S.f.apNoAge="";
    const r=await A("admin_save_player_v2",{p_id:null,p_name:name,p_pos:ap.pos,p_epos:ap.epos,p_alt:ap.alt||"",p_attrs:cleanAttrs(ap.pos,ap.attrs)},name+" kadroya eklendi");
    if(r&&r.id&&ap.yedek)await A("admin_set_yedek",{p_id:r.id,p_yedek:true});
    if(r&&r.id&&ag!=null)await A("admin_set_age",{p_id:r.id,p_age:ag});
    if(r){S.f.ap={name:"",age:"",pos:ap.pos,epos:ap.epos,alt:"",yedek:ap.yedek||"",attrs:{}};render(true);setTimeout(()=>$("#apName")?.focus(),0)}}
  if(kind==="extGuest"){const f=S.f.ext;const name=String(S.f.extGuest||"").trim().replace(/\s+/g," ");if(!f||!name){toast("Misafirin adını yaz");return}
    const r=await A("admin_add_guest",{p_name:name},name+" misafir olarak kadroya eklendi");
    if(r&&r.id){f.team.push(r.id);(f.newG||(f.newG=[])).push(r.id);S.f.extGuest="";render(true)}}
  if(kind==="addGuest"){const t=S.teams;const name=String(S.f.guestName||"").trim();if(!t||!name){toast("Misafirin adını yaz");return}
    const k=t.view||"A";const r=await A("admin_add_guest",{p_name:name},name+" "+TEAM[k]+" takımına eklendi");
    if(r&&r.id){t[k].push(r.id);const L=t["l"+k.toLowerCase()];const e2=L.findIndex((x,i)=>i>0&&!x);if(e2>=0)L[e2]=r.id;S.f.guestName="";render(true)}}
  if(kind==="teamNew"){const f=S.f.tn||{};if(!String(f.name||"").trim()){toast("Takım adını yaz");return}
    const pn=String(f.pn||"").trim().replace(/\s+/g," "),ag=+f.age;if(pn.length<3||!pn.includes(" ")){toast("Kartın için adını ve soyadını yaz");return}
    if(!Number.isInteger(ag)||ag<13||ag>80){toast(Number.isInteger(ag)&&ag>0&&ag<13?"Yelek 13 yaş ve üstü içindir":"Kartın için yaşını yaz");return}if(S.f.tnBusy)return;S.f.tnBusy=true;render(true);
    try{const r=await rpc("create_team",{p_name:f.name,p_field:f.field||"",p_day:+f.day||1,p_time:f.time||"21:00",p_ig:f.ig||"",p_card:tnCard(pn,f.epos||"MO",f.alt,ag)});
      if(r&&r.ok){if(r.pending){S.f.tnSent=f.name;S.f.tn=null;S.myTeams=null;return}LS.set("y_hos","");toast("Takım kuruldu");teamGo(r.id,r.slug);return}
      toast(r&&r.error==="limit"?"En fazla 3 takım kurabilirsin":r&&r.error==="card_name"?"Kartın için adını ve soyadını yaz":r&&r.error==="card_age"?"Yaş 13 ile 80 arasında olmalı":"Takım kurulamadı")}catch(_){toast("Takım kurulamadı")}finally{S.f.tnBusy=false;render(true)}}
  if(kind==="settings"){const s=S.f.set;await A("admin_save_settings_v2",{p_group:s.group_name,p_field:s.field_name,p_day:+s.day,p_time:s.time||"21:00",p_team_a:cleanName(s.team_a_name)||"Yelekliler",p_team_b:cleanName(s.team_b_name)||"Yeleksizler"},"Ayarlar kaydedildi");S.f.set=null;render(true)}
});
function setPath(path,v){const ks=path.split(".");let o=S.f;for(let i=0;i<ks.length-1;i++)o=o[ks[i]]||(o[ks[i]]={});o[ks[ks.length-1]]=v}
document.addEventListener("input",e=>{const t=e.target;
  if(t.classList&&t.classList.contains("eln")){const k="el_"+t.dataset.m;(S.f[k]||(S.f[k]={}))[t.dataset.el]=t.value;return}
  if(t.id==="meQ"){meFilter(t.value);return}
  if(t.id==="kartQ"){S.f.kq=t.value;const r=document.getElementById("kartG");if(r)r.innerHTML=kartGrid();return}
  if(t.id==="clQ"){S.f.clq=t.value;const r=document.getElementById("clR");if(r)r.innerHTML=pickRows();return}
  if(t.id==="hubQ"){S.f.hq=t.value;const r=document.getElementById("hubR");if(r)r.innerHTML=hubResults();return}
  if(t.id==="betAmt"){BET.amt=t.value;const w=$("#betWin");if(w&&BET.slip.length)w.textContent=fJ(Math.round((+t.value||0)*betOdd()));return}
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
  if(v&&v!=="dev"&&APP_V!=="dev"&&v!==APP_V){sesSave();location.replace(location.pathname+"?v="+v+(S._r0&&Date.now()-S._r0t<30000?"#"+S._r0:location.hash));return true}}catch(_){}return false}
/* değişiklik var mı? sunucudan tek bir sayı sorulur, değiştiyse veri indirilir */
async function revCheck(force){if(TID===0||!S.loaded||S._rc)return;S._rc=true;
  try{const r=await rpc("team_rev",{});if(!r){if(force)load();return}if(!S.rev||r.r!==S.rev.r||force){S.rev=r;await load()}}catch(_){}finally{S._rc=false}}
window.addEventListener("pagehide",sesSave);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")sesSave();if(document.visibilityState==="visible"){newVer().then(n=>{if(!n){revCheck();wakeSync()}})}});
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
const C_INK="#FFFFFF",C_DK="#FFFFFF",C_MUT="#56665B",C_BG="#0E1A12",C_TB="#6FB8F0",C_TA="#FF8A5C",C_V="#FF8A5C",C_CARD="#1E1442",C_CARD2="#2C2060",C_LINE="#3A2C78";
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
  if(im){const pS=R*2,sc=Math.max(pS/im.width,pS/im.height);x.drawImage(im,cx-R+(pS-im.width*sc)/2,cy-R-(im.height*sc-pS)*.2,im.width*sc,im.height*sc)}
  else{x.fillStyle="#fff";x.font=`900 ${Math.round(R*.7)}px ${SD}`;x.textAlign="center";x.textBaseline="middle";x.fillText(initials(nameOf(id)),cx,cy+2)}
  x.restore();x.textBaseline="alphabetic"}
function cPitch(x,px,py,pw,ph){x.save();x.shadowColor="rgba(0,0,0,.4)";x.shadowBlur=40;x.shadowOffsetY=12;rr(x,px,py,pw,ph,32);const g=x.createLinearGradient(0,py,0,py+ph);g.addColorStop(0,"#2A1B66");g.addColorStop(1,"#1E1442");x.fillStyle=g;x.fill();x.restore();
  x.save();rr(x,px,py,pw,ph,32);x.clip();
  x.strokeStyle="rgba(255,255,255,.2)";x.lineWidth=4;const sx=pw/68,sy=ph/100;const R=(a,b,w,h)=>x.strokeRect(px+a*sx,py+b*sy,w*sx,h*sy);
  R(3,3,62,94);R(17,3,34,13);R(26,3,16,5);R(17,84,34,13);R(26,92,16,5);x.beginPath();x.moveTo(px+3*sx,py+50*sy);x.lineTo(px+65*sx,py+50*sy);x.stroke();
  x.beginPath();x.ellipse(px+34*sx,py+50*sy,7*sx,7*sx,0,0,Math.PI*2);x.stroke();x.fillStyle="rgba(255,255,255,.3)";x.beginPath();x.arc(px+34*sx,py+50*sy,6,0,Math.PI*2);x.fill();rr(x,px,py,pw,ph,32);x.lineWidth=2;x.strokeStyle=C_LINE;x.stroke();x.restore()}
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
async function shareImg(m){await fontsOk();
  const W=1080,H=1920,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.__bh=420;storyBase(x,W,H);
  const fin=mDone(m);const NI=fin?S.mInfo[m.id]:null;const sa=+m.score_a||0,sb=+m.score_b||0;
  cHead(x,W,400,fin?"MAÇ KADROSU":"KADROLAR",`${fmtDate(m.date)}${m.time?" · "+m.time:""}${S.settings.field_name?" · "+S.settings.field_name:""}`);
  const nA=nmOf(m,"A"),nB=nmOf(m,"B");const A0=m.team_a||[],B0=m.team_b||[];
  x.textAlign="right";x.fillStyle="#fff";fitFont(x,nA,64,34,900,SD,W/2-140);x.fillText(nA,W/2-70,290);x.textAlign="left";fitFont(x,nB,64,34,900,SD,W/2-140);x.fillText(nB,W/2+70,290);
  x.textAlign="center";x.font=`900 ${fin?56:44}px ${SD}`;x.fillStyle=fin?"#fff":"rgba(255,255,255,.55)";x.fillText(fin?`${sa}–${sb}`:"vs",W/2,286);
  x.font=`600 26px ${SF}`;x.fillStyle="rgba(255,255,255,.88)";x.textAlign="right";x.fillText(`${formText(formOf(m,"A"),posArr(m,"A"))} · ort. ${sumAvg(A0)}`,W/2-70,340);x.textAlign="left";x.fillText(`${formText(formOf(m,"B"),posArr(m,"B"))} · ort. ${sumAvg(B0)}`,W/2+70,340);
  rr(x,W/2-70-80,356,80,8,4);x.fillStyle=C_TA;x.fill();rr(x,W/2+70,356,80,8,4);x.fillStyle=C_TB;x.fill();
  const ph=1380,pw=Math.round(ph*68/140),px=Math.round((W-pw)/2),py=410;cPitch(x,px,py,pw,ph);
  const pa=posArr(m,"A"),pb=posArr(m,"B"),la=pad7(lineupOf(m,"A"),A0),lb=pad7(lineupOf(m,"B"),B0);
  const TT=layout("both",pa,pb,la,lb,true),IM={};await Promise.all(TT.filter(T=>T.id).map(async T=>{IM[T.id]=await loadImg(photoOf(T.id))}));
  const cw=Math.round(pw*.15),chh=Math.round(cw*74/56),k=cw/56;
  for(const T of TT){if(!T.id)continue;const cx=px+T.l/100*pw,cy=py+T.t/100*ph;const p=P(T.id);
    const X=cx-cw/2,Y=cy-chh/2,rad=10*k,nbH=16*k;
    // kart zemini (takım rengi)
    x.save();x.shadowColor="rgba(31,10,50,.35)";x.shadowBlur=22;x.shadowOffsetY=8;rr(x,X,Y,cw,chh,rad);
    const g=x.createLinearGradient(X,Y,X+cw*.45,Y+chh);if(T.k==="A"){g.addColorStop(0,"#FF8A5C");g.addColorStop(.8,"#0B5C33")}else{g.addColorStop(0,"#6FB8F0");g.addColorStop(.8,"#3A1A9E")}
    x.fillStyle=g;x.fill();x.restore();
    // fotoğraf: sağ altta, şeridin üstünde, kartın üstünden taşabilir
    const im=IM[T.id];const aH=chh-nbH;const piW=cw*.72,piH=aH*1.18;
    x.save();x.beginPath();x.rect(X-4,Y-60,cw+8,aH+60);x.clip();
    if(im){const sc=Math.min(piW/im.width,piH/im.height);const dw=im.width*sc,dh=im.height*sc;x.shadowColor="rgba(0,0,0,.35)";x.shadowBlur=8;x.shadowOffsetY=2;x.drawImage(im,X+cw-dw-(piW-dw)/2,Y+aH-dh,dw,dh)}
    else{x.fillStyle="rgba(255,255,255,.3)";x.font=`800 ${Math.round(22*k)}px ${SD}`;x.textAlign="right";x.fillText(initials(nameOf(T.id)),X+cw-10*k,Y+aH-6*k)}
    x.restore();
    // isim şeridi
    x.save();rr(x,X,Y,cw,chh,rad);x.clip();x.fillStyle="#0E1A12";x.fillRect(X,Y+chh-nbH,cw,nbH);x.fillStyle=tcol(T.k);x.fillRect(X,Y+chh-3*k,cw,3*k);x.restore();
    const nm=shortName(nameOf(T.id));x.textAlign="center";x.textBaseline="middle";x.fillStyle="#fff";fitFont(x,nm,Math.round(9.5*k),12,800,SF,cw-10);x.fillText(nm,cx,Y+chh-nbH/2-1);
    // reyting ve mevki (sol üst)
    const ov=p?.guest?"MİS":String(ovrOf(T.id));x.textAlign="left";x.textBaseline="top";x.save();x.shadowColor="rgba(0,0,0,.85)";x.shadowBlur=10;x.fillStyle="#fff";x.font=`900 ${Math.round(16*k)}px ${SD}`;x.fillText(ov,X+4*k,Y+4*k);
    x.font=`800 ${Math.round(7.5*k)}px ${SF}`;x.fillText(T.ep,X+5*k,Y+21*k);x.restore();x.textBaseline="alphabetic";
    // maç notu (bitti ise) sağ üst
    const r=NI&&NI.pts[T.id];if(r)noteBadge(x,r.pts,X+cw-2,Y+4,22,NI.motm===T.id);
    // kaptan
    if((T.k==="A"?m.cap_a:m.cap_b)===T.id){const ccx=X+(4+7)*k,ccy=Y+(31+7)*k;x.save();x.shadowColor="rgba(0,0,0,.35)";x.shadowBlur=6;x.beginPath();x.arc(ccx,ccy,7*k,0,Math.PI*2);x.fillStyle="#FFD400";x.fill();x.restore();x.fillStyle="#37003C";x.font=`900 ${Math.round(8.3*k)}px ${SF}`;x.textAlign="center";x.textBaseline="middle";x.fillText("C",ccx,ccy+1);x.textBaseline="alphabetic"}}
  const bench=[...A0.filter(id=>!la.includes(id)),...B0.filter(id=>!lb.includes(id))];
  x.textAlign="center";x.fillStyle=C_MUT;x.font=`600 26px ${SF}`;if(bench.length)x.fillText("Yedek: "+bench.map(id=>shortName(nameOf(id))).join(", "),W/2,py+ph+40,W-120);
  storyFoot(x,W,H);shareCanvas(c,"kadrolar.png","Kadrolar");
}
function drawPhoto(x,im,X,Y,w,h,r){x.save();rr(x,X,Y,w,h,r);x.clip();if(im){const sc=Math.max(w/im.width,h/im.height);x.drawImage(im,X+(w-im.width*sc)/2,Y+(h-im.height*sc)*.2,im.width*sc,im.height*sc)}x.restore()}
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
async function storyCard(p){await fontsOk();
  const W=1080,H=1920,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  const s=S.stats[p.id]||{ovr:baseOf(p),attrs:p.attrs||{}};const tw=lastTotw().includes(p.id);
  storyBase(x,W,H);cHead(x,W,900,"OYUNCU KARTI",`${S.settings.group_name||""}${S.settings.group_name?" · ":""}${fmtShort(new Date().toISOString().slice(0,10))}`);
  const cw=660,ch=cw*1000/700,cx=(W-cw)/2,cy=250;
  const gl=x.createRadialGradient(W/2,cy+ch/2,80,W/2,cy+ch/2,600);gl.addColorStop(0,tw?"rgba(255,62,165,.42)":"rgba(255,62,165,.22)");gl.addColorStop(1,"rgba(255,62,165,0)");x.fillStyle=gl;x.fillRect(0,cy-60,W,720);
  await drawFut(x,p,cx,cy,cw,{tw});
  const boxes=[["MAÇ",s.games||0],["GOL",s.goals||0],["ASİST",s.ast||0],["ORT. NOT",fN(s.avgPts)]];const bw=216,bgp=20,bx0=(W-(bw*4+bgp*3))/2,by=cy+ch+60;
  boxes.forEach(([l,v],i)=>{const X=bx0+i*(bw+bgp);cCard(x,X,by,bw,170,28);x.textAlign="center";x.fillStyle=C_MUT;x.font=`800 24px ${SF}`;x.fillText(l,X+bw/2,by+52);x.fillStyle=i===1?C_V:C_INK;x.font=`900 80px ${SD}`;x.fillText(String(v),X+bw/2,by+138)});
  if(s.genX!=null){x.textAlign="center";x.fillStyle=C_INK;x.font=`800 34px ${SF}`;x.fillText(`Reyting ${s.ovr}${s.motm?` · ${s.motm}× Maçın Adamı`:""}${tw?" · Haftanın Takımı":""}`,W/2,by+250)}
  storyFoot(x,W,H);shareCanvas(c,"yelek-kart.png","Oyuncu kartı");
}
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
      q.delete("t");history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:"")+location.hash)}}
  cacheLoad();
  render(true);photosLoadCache();
  newVer();
  const ap=authInit();// giriş kütüphanesi veriyle aynı anda yüklensin
  await load();
  await ap;pushInit().then(()=>render(true));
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
    else if(k==="kings"){r=await rpc("bet_kings",{});if(r&&r.ok){BET.kings=r.rows;skralAuto()}}
    else if(k==="tbls"){r=await rpc("bet_table",{p_season:+arg,p_week:null});if(r&&r.ok)(BET.tbls=BET.tbls||{})[arg]=r}
    else if(k==="week"){r=await rpc("bet_week",{p_match:arg});if(r&&r.ok)BET.week[arg]=r}
    else if(k==="list"){const[pp,ss]=String(arg).split("|");r=await rpc("bet_list",ss?{p_player:pp,p_season:+ss}:{p_player:pp});if(r&&r.ok)BET.lists[arg]=r}
    else if(k==="feed"){r=await rpc("bet_feed",{});if(r&&r.ok)BET.feed=r}
    else if(k==="notes"){r=await rpc("bet_notes",{});if(r&&r.ok){BET.notes=r.rows||[];BET.nseen=+r.seen||0}}
    ok=!!(r&&r.ok);BET.at[key]=ok?Date.now():0}catch(_){BET.at[key]=0}
  if(!ok&&(tries||0)<4){setTimeout(()=>betLoad(k,arg,true,(tries||0)+1),800*((tries||0)+1));return}
  betSave();
  if(S.tab==="iddia"||S.tab==="ben"||(S.sheet&&S.sheet.type==="pm"))render(true)}
const BET_ERR={age:"Tahmin 18 yaş ve üzeri için",noage:"Tahmin için yaşın girilmeli; yöneticine söyle",closed:"Tahminler kapandı",own:"Kendi adına tahmin yapamazsın",min:"En az 10 sikke oynayabilirsin",bal:"Bakiyen yetmiyor",auth:"Önce giriş yapmalısın",market:"Bu seçenek artık yok",grp:"Bu iki seçim aynı tahmine konamaz",legs:"Bir tahmine en fazla 4 seçim"};
const BET_UNDO=5*60000,BET_CLOSE=3600000;
const betCanUndo=b=>b.at&&Date.now()<Date.parse(b.at)+BET_UNDO&&(!b.d||Date.now()<betKick(b.m)-BET_CLOSE);
const betKick=mid=>{const m=S.matches.find(x=>x.id===mid);return m?matchTs(m):Infinity};
// geri alma süresi dolunca düğme kendiliğinden kaybolsun
setInterval(()=>{if(S.tab==="iddia"&&(S.f.bt||"oyna")==="kupon"&&!S.sheet){const me=myPid();const L=me&&BET.lists[me];if(L&&L.rows.some(b=>b.z==="acik"&&b.at&&Date.now()-Date.parse(b.at)<BET_UNDO+60000))render(true)}},30000);
const BET_ST={acik:["Açık",""],kazandi:["Kazandı","ok"],kaybetti:["Kaybetti","bad"],iade:["İade","mid"]};
function betRankW(T){return (T&&T.wrows||[]).filter(r=>P(r.p)&&(r.n>0||r.open>0)).sort((a,b)=>b.net-a.net||b.won-a.won||(b.best||0)-(a.best||0)||nameOf(a.p).localeCompare(nameOf(b.p),"tr"))}
function betMon(d){const x=parseYmd(String(d).slice(0,10));x.setDate(x.getDate()-((x.getDay()+6)%7));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")}
function betWkLabel(wk){if(!wk)return"Bu hafta";const w=betMon(wk);const sz=BET.tbl&&BET.tbl.season;
  const W=[...new Set(S.matches.filter(m=>!isExt(m)&&!m.archived&&m.date&&(m.season==null||!sz||m.season===sz)).map(m=>betMon(m.date)))].filter(x=>x<=w);if(!W.includes(w))W.push(w);
  return W.length+". Hafta"}
function betRankHtml(R,me,sub,wk,sz){const op=S.f.betOpen;const lk=p=>sz?p+"|"+sz:p;const inW=b=>{if(!wk)return true;const d=String(b.d||"").slice(0,10),a=String(wk).slice(0,10);const e=parseYmd(a);e.setDate(e.getDate()+6);const z=e.getFullYear()+"-"+String(e.getMonth()+1).padStart(2,"0")+"-"+String(e.getDate()).padStart(2,"0");return d>=a&&d<=z};
  return `<ol class="zk tz-rk">${R.map((r,i)=>{const o=op===r.p;if(o)betLoad("list",lk(r.p));const L=BET.lists[lk(r.p)];const LR=L?L.rows.filter(inW):[];const bg=betBadges(r.p);
    return `<li class="${r.p===me?"me":""}"><button class="tz-r" data-act="tog1" data-k="betOpen" data-v="${o?"":esc(r.p)}" aria-expanded="${o}"><span class="tz-rn num">${i+1}</span><span class="tz-rt"><b>${esc(shortName(nameOf(r.p)))}${bg.map(x=>`<i class="bbg" title="${esc(x[1])}">${x[0]}</i>`).join("")}</b><small>${sub(r)}</small></span><b class="tz-rv num">${r.n?(r.net>0?"+":"")+fJ(r.net):"–"}</b></button>
      ${o?`<div class="tz-rd">${r.p!==me?`<button class="tz-a tz-a-m${betFollows().includes(r.p)?" on":""}" data-act="betFollow" data-id="${esc(r.p)}">${betFollows().includes(r.p)?"Takip ediliyor":"Takip et"}</button>`:""}${bg.length?`<div class="bbgl">${bg.map(x=>`<span>${x[0]} ${esc(x[1])}</span>`).join("")}</div>`:""}${!L?`<p class="tz-not">Yükleniyor…</p>`:LR.length?LR.map(b=>bjKupon(b,r.p===me)).join(""):`<p class="tz-not">Görünen tahmin yok</p>`}</div>`:""}</li>`}).join("")}</ol>`}
function betRank(T){return (T&&T.rows||[]).filter(r=>P(r.p)&&(r.n>0||r.open>0)).sort((a,b)=>b.net-a.net||b.won-a.won||(b.best||0)-(a.best||0)||nameOf(a.p).localeCompare(nameOf(b.p),"tr"))}
// Zilin "son gördüğüm"ü sunucuda (T3 Ö7); telefondaki değer yalnız bağlantı gelene kadar yedek
function betSeen(){let l=0;try{l=+localStorage.getItem("y_bn_"+TID)||0}catch(_){}return Math.max(l,+BET.nseen||0)}
function betMarkSeen(){const N=BET.notes||[];const mx=N.reduce((a,n)=>Math.max(a,+n.id||0),0);if(!mx||mx<=betSeen())return;try{localStorage.setItem("y_bn_"+TID,String(mx))}catch(_){}BET.nseen=mx;rpc("bet_notes_seen",{p_id:mx}).catch(()=>{})}
function betUnread(){if(tahminYok())return 0;const sn=betSeen();return (BET.notes||[]).filter(n=>+n.id>sn).length}
function betNoteTxt(n){const nm=`<b>${esc(shortName(nameOf(n.a)))}</b>`,q=n.b?`<q>${esc(n.b)}</q>`:"";
  return ({kupon:`${nm} tahmin yaptı <span>${esc(n.b||"")}</span>`,tuttu:`${nm} tahminini tutturdu 🎉 <span>${esc(n.b||"")}</span>`,kazandi:`Tahminin tuttu 🎉 <span>${esc(n.b||"")}</span>`,kaybetti:`Tahminin yattı <span>${esc(n.b||"")}</span>`,
    tepki:n.e==="down"?`${nm} tahminini beğenmedi`:`${nm} tahminini beğendi`,yorum:`${nm} tahminine yorum yaptı ${q}`,yorum2:`${nm} yorumladığın tahmine yazdı ${q}`,bahset:`${nm} bir yorumda senden bahsetti ${q}`})[n.k]||esc(n.b||"")}
function sheetBetNotes(){const N=BET.notes;const sn=S.sheet.seen||0;
  const ic=n=>n.k==="kazandi"?`<span class="zs-ic zs-ic-yesil">${zIc("tik",20)}</span>`:n.k==="kaybetti"?`<span class="zs-ic">${zIc("carpi",20)}</span>`:zAv(n.a,40);
  return `<div class="ch"><div><div class="eyebrow">Tahmin</div><h2>Bildirimler</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
  ${!N?`<p class="tz-not">Yükleniyor…</p>`:N.length?`<ul class="tz-bn">${N.map(n=>`<li><button class="${+n.id>sn?"new":""}" data-act="betNoteGo" data-v="${esc(n.k)}" data-c="${esc(n.c||"")}">${ic(n)}<span class="tz-bnt">${betNoteTxt(n)}${(c=>c&&["tepki","yorum","yorum2","bahset","kazandi","kaybetti"].includes(n.k)?`<i class="bn-c">${esc(betCTitle(c))}</i>`:"")(betFind(n.c))}<time>${betAgo(n.t)}</time></span>${+n.id>sn?`<i class="tz-yn" aria-label="yeni"></i>`:""}</button></li>`).join("")}</ul>`:zBos(zIc("zil",28),"Henüz bildirim yok")}`}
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
function odaPut(mid,r){const ilk=!ODA.d[mid];const o=JSON.stringify(ODA.d[mid]||null),n=JSON.stringify(r);ODA.d[mid]=r;if(o===n)return;
  if(S.sheet&&S.sheet.type==="oda"&&S.sheet.mid===mid){odaSeen(mid);odaRender();if(ilk)odaYerles();odaSeenSrv(mid);odaReadSrv(mid)}
  else{const c=document.getElementById("odaCard"),m=S.matches.find(x=>x.id===mid);if(c&&m)c.outerHTML=odaCard(m)}odaFab()}
function odaSeenSrv(mid){const d0=ODA.d[mid],me=myPid();const d=d0&&d0.after?d0.H:d0;if(!d||!d.open||!d.msgs||!me)return;if(!d.msgs.some(x=>x.k==="duyuru"&&!(x.sn||[]).includes(me)))return;if(ODA.sn===mid+":"+d.msgs.length)return;ODA.sn=mid+":"+d.msgs.length;rpc("room_seen",{p_match:mid}).then(r=>{if(r&&r.ok)odaPut(mid,r)}).catch(()=>{})}
function odaReadSrv(mid){const d=ODA.d[mid],me=myPid();if(d&&d.after){const H=d.H;if(!H||!me||document.visibilityState!=="visible"||!(S.sheet&&S.sheet.type==="oda"&&odaSide(d)==="H"))return;const mx=H.msgs.reduce((a,x)=>Math.max(a,+x.id||0),0);if(!mx||+((H.rd||{})[me]||0)>=mx||ODA.rdS===mid+":"+mx)return;ODA.rdS=mid+":"+mx;rpc("room_hread",{p_match:mid,p_id:mx}).then(r=>{if(r&&r.ok)odaPut(mid,r)}).catch(()=>{ODA.rdS=null});return}
  if(!d||!d.open||d.after||!d.msgs||!me||document.visibilityState!=="visible")return;const mx=d.msgs.reduce((a,x)=>Math.max(a,+x.id||0),0);if(!mx||+((d.rd||{})[me]||0)>=mx)return;if(ODA.rdS===mid+":"+mx)return;ODA.rdS=mid+":"+mx;rpc("room_read",{p_match:mid,p_id:mx}).then(r=>{if(r&&r.ok)odaPut(mid,r)}).catch(()=>{ODA.rdS=null})}
function odaTipOff(){if(LS.get("y_oda_tip"))return;LS.set("y_oda_tip","1");const e=document.getElementById("odaTip");if(e)e.remove()}
const ODA_TK={c:'<svg class="oda-tk1" viewBox="0 0 16 12" aria-hidden="true"><path d="M1.500 6.500 5 10l7-8.500"/></svg>',d:'<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1.500 6.500 5 10l7-8.500M9.500 8.500 11 10l7-8.500"/></svg>'};
function odaTick(c,x){const o=odaOthers(c);if(!o.length||x.tmp)return"";const rd=c.d.rd||{};const n=o.filter(i=>+(rd[i]||0)>=+x.id).length;return `<i class="oda-rt${n===o.length?" all":""}" role="img" aria-label="${n===o.length?"Herkes gördü":n?n+" kişi gördü":"Gönderildi"}">${n?ODA_TK.d:ODA_TK.c}</i>`}
function odaOthers(c){return [...new Set([...c.team,...((c.d.guests||[]).filter(i=>P(i)))])].filter(i=>i!==c.me)}
function odaSeenBy(c,x){const o=odaOthers(c);if(!o.length)return"";const rd=c.d.rd||{};const y=o.filter(i=>+(rd[i]||0)>=+x.id),n=o.filter(i=>!y.includes(i));const nm=L=>L.map(i=>esc(firstName(nameOf(i)))).join(", ");return `<div class="oda-rd">${!n.length?"<span><b>Herkes gördü</b></span>":!y.length?"<span>Henüz kimse görmedi</span>":`<span><b>Gören:</b> ${nm(y)}</span><span><b>Görmeyen:</b> ${nm(n)}</span>`}</div>`}
const MN_I={fw:'<path d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>',re:'<path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>',cp:'<rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',at:'<circle cx="12" cy="12" r="4"/><path d="M16 12v1.500a2.500 2.500 0 0 0 5 0V12a9 9 0 1 0-3.500 7.100"/>',ed:'<path d="M4 20h4L19 9l-4-4L4 16v4zM13.500 6.500l4 4"/>',del:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',inf:'<path d="M2 12.500 6 16.500l7-9M11 15l1.500 1.500 8-9"/>',rp:'<path d="M5 21V4h11l-1.500 4L16 12H5"/>',blk:'<circle cx="12" cy="12" r="9"/><path d="m5.700 5.700 12.600 12.600"/>'};
const mnI=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MN_I[k]}</svg>`;
// basılı tutunca açılan menü ve sola çekince açılan okundu bilgisi: mesajın yanında, ekranın üstünde çizilir
function odaMenuDraw(){const old=document.getElementById("odaMenu");const sh=S.sheet,T=sh&&sh.type;let x=null,mine=false,h="",inf=false,id=null;const it=(act,ic,t,ex,cls)=>`<button class="kbkeep${cls?" "+cls:""}" data-act="${act}" ${ex}>${mnI(ic)}<span>${t}</span></button>`;
  const nfo=(y,n,none)=>{const li=L=>L.map(i=>`<li>${pFace(i)}<span>${esc(nameOf(i))}</span></li>`).join("");return `<div class="oda-nf"><b>Okundu bilgisi</b>${y.length?`<small>Gören · ${y.length}</small><ul>${li(y)}</ul>`:""}${n.length?`<small>Görmeyen · ${n.length}</small><ul class="no">${li(n)}</ul>`:""}${!y.length&&!n.length?`<small>${none}</small>`:""}</div>`};
  if(T==="oda"){const c=odaCtx();const ok=c&&c.tab==="sohbet";inf=ok&&c.chat&&sh.sel==null&&sh.info!=null;id=ok?(sh.sel!=null?sh.sel:sh.info):null;x=id!=null?odaMsgOf(c.d,id):null;
    if(x){mine=x.p===c.me;
      if(inf){const o=odaOthers(c),rd=c.d.rd||{};const y=o.filter(i=>+(rd[i]||0)>=+x.id);h=nfo(y,o.filter(i=>!y.includes(i)),"Odada başka kimse yok")}
      else if(!c.live)h=((x.k==="msg"||x.k==="quick"||x.k==="duyuru")&&c.d0.H?it("odaFwd","fw","Maç sonu odasına ilet",`data-v="${x.id}"`):"")+it("odaCopy","cp","Kopyala",`data-v="${x.id}"`);
      else if(String(sh.rep)===String(x.id))h=`<div class="oda-mrp">${repBtns("mesaj",x.id,x.p,x.b)}</div>`;
      else h=`<div class="oda-mrx"><button class="kbkeep${x.ml===1?" on":""}" data-act="odaLike" data-id="${x.id}" data-v="1" aria-label="Beğen">${lIc("begen")}</button><button class="kbkeep${x.ml===-1?" on dn":""}" data-act="odaLike" data-id="${x.id}" data-v="-1" aria-label="Beğenme">${lIc("begenme")}</button></div>`
        +it("odaReply","re","Yanıtla",`data-v="${x.id}"`)+it("odaCopy","cp","Kopyala",`data-v="${x.id}"`)
        +(mine?it("odaInfo","inf","Okundu bilgisi",`data-v="${x.id}"`):"")+(mine&&x.k==="msg"&&Date.now()-Date.parse(x.t)<3e5?it("odaEdit","ed","Düzenle",`data-v="${x.id}"`):"")
        +(mine||S.admin?it("odaDel","del","Sil",`data-v="${x.id}"`,"dng"):"")}}
  else if(T==="betCom"&&BET.com&&BET.com.id===sh.id){inf=sh.sel==null&&sh.info!=null;id=sh.sel!=null?sh.sel:sh.info;x=id!=null?BET.com.rows.find(r=>String(r.id)===String(id)&&!r.tmp):null;
    if(x){const me=myPid();mine=x.p===me;const v=esc(x.id);
      if(inf){const o=betComOthers();const y=[...new Set([...o,...Object.keys(BET.com.rd||{})])].filter(i=>i!==me&&P(i)&&betComSaw(i,x));h=nfo(y,o.filter(i=>!y.includes(i)),"Henüz kimse görmedi")}
      else h=it("betComReply","re","Yanıtla",`data-v="${v}"`)+it("betComCopy","cp","Kopyala",`data-v="${v}"`)+(mine?it("betComInfo","inf","Okundu bilgisi",`data-v="${v}"`):"")+(mine||S.admin?it("betComDel","del","Sil",`data-v="${v}"`,"dng"):"")}}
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
    return `<div id="odaCard"><button class="oda-c od2 oda-A" data-act="odaOpen" data-id="${M}"><span class="od2-h">${ic}<span class="od2-t"><b>Maç sonu sohbeti</b><small>Herkes yazabilir</small></span>${wr.length?`<span class="od2-av">${wr.slice(0,3).map(id=>pFace(id)).join("")}</span>`:""}${un?`<em class="num">${un>9?"9+":un}</em>`:""}</span>
    <span class="od2-f"><span class="od2-m">${lv?`<b>${esc(firstName(nameOf(lv.p)))}:</b> ${esc(temiz(lv.b))}`:"Maç bitti, söz sizde."}</span><span class="od2-go">Sohbete gir</span></span></button></div>`}
  if(!d.open)return `<div id="odaCard"></div>`;
  const sd=d.side,ot=sd==="A"?"B":"A";const last=[...d.msgs].reverse().find(x=>x.k!=="sys");const un=odaUnread(m.id);
  const W=d.msgs.filter(x=>x.k!=="sys"&&x.p&&!isBlk(x.p));const lastV=W[W.length-1];const wr=[...new Set(W.map(x=>x.p).reverse())];
  return `<div id="odaCard"><button class="oda-c od2 oda-${sd}" data-act="odaOpen" data-id="${M}"><span class="od2-h">${ic}<span class="od2-t"><b>Soyunma odası</b><small>${esc(nmOf(m,sd))} · ${wr.length?wr.length+" kişi yazdı":"sadece takımın görür"}</small></span>${wr.length?`<span class="od2-av">${wr.slice(0,3).map(id=>pFace(id)).join("")}</span>`:""}${un?`<em class="num">${un>9?"9+":un}</em>`:""}</span>
    <span class="od2-f"><span class="od2-m">${lastV?`<b>${esc(firstName(nameOf(lastV.p)))}:</b> ${esc(temiz(lastV.b))}`:"Henüz mesaj yok. İlk mesajı sen yaz."}</span><span class="od2-go">Odaya gir</span></span></button>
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
  let h=`<section class="oda-rp"><div class="oda-pw"><span><b class="num">${fN(ao)}</b><small>${esc(nmOf(m,sd))}</small></span><i>${Math.abs(df)<.5?"Güçler denk":df>0?"Kâğıt üstünde öndesiniz":"Kâğıt üstünde rakip önde"}</i><span><b class="num">${fN(ar)}</b><small>${esc(nmOf(m,ot))}</small></span></div>
    <div class="oda-rr">${row("En golcü",gol,gol?(st(gol).goals)+" gol":"")}${row("Pasör",ast,ast?(st(ast).ast)+" asist":"")}${row("Formda",form,form?"not "+fN(st(form).avgPts):"")}${row("En zayıf halka",weak,weak?"reyting "+ovrOf(weak):"")}</div></section>`;
  const pos=odaPos(m,ot,{});const sh=S.sheet;const AT=[["hiz","Hız"],["sut","Şut"],["pas","Pas"],["dri","Dribling"],["def","Defans"],["fiz","Fizik"]];const at=id=>(P(id)&&P(id).attrs)||{};
  h+=`<h3 class="oda-t">Rakip diziliş</h3><div class="oda-fd oda-fr">${Object.entries(pos).map(([id,[x,y]])=>{const w=(d.marks||{})[id];return `<button class="oda-tk${sh.mk===id?" on":""}" style="left:${x}%;top:${100-y}%" data-act="odaMk" data-v="${esc(id)}" aria-label="${esc(nameOf(id))}">${avatar(P(id),"sm")}<small>${esc(firstName(nameOf(id)))}</small>${w?`<em>${esc(firstName(nameOf(w)))}</em>`:""}</button>`}).join("")}</div>`;
  h+=`<h3 class="oda-t">Adam paylaşımı</h3><ul class="oda-mk">${R.slice().sort((a,b)=>(b===sh.mkTop)-(a===sh.mkTop)||ovrOf(b)-ovrOf(a)).map(id=>{const w=(d.marks||{})[id];const nt=(d.notes||{})[id];const op=sh.mk===id;const vs=w||myPid();
    return `<li class="${op?"op":""}" id="mk-${esc(id)}"><div class="oda-mr"><button class="oda-mb" data-act="odaMk" data-v="${esc(id)}" aria-expanded="${op}">${avatar(P(id),"sm")}<span><b>${esc(shortName(nameOf(id)))}</b><small>${ovrOf(id)} · ${+st(id).goals||0} gol · ${+st(id).ast||0} asist</small>${nt?`<i>“${esc(nt)}”</i>`:""}</span></button>${cap?`<select data-oda-mark="${esc(id)}" aria-label="${esc(nameOf(id))} kimde"><option value="">Boşta</option>${O.map(o=>`<option value="${esc(o)}"${w===o?" selected":""}>${esc(shortName(nameOf(o)))}</option>`).join("")}</select>`:`<em class="${w?"on":""}">${w?(w===myPid()?"Sende":esc(shortName(nameOf(w)))):"Boşta"}</em>`}</div>
      ${op?`<div class="oda-vs"><div class="oda-vh"><b>${esc(firstName(nameOf(id)))}</b><span>Eşleşme</span><b>${vs===myPid()?"Sen":esc(firstName(nameOf(vs)))}</b></div>${AT.map(([k,l])=>{const a=+at(id)[k]||0,b=+at(vs)[k]||0;return `<div class="oda-vr"><b class="num${a>b?" w":""}">${a||"–"}</b><span><i class="l" style="width:${Math.min(100,a)}%"></i></span><small>${l}</small><span><i style="width:${Math.min(100,b)}%"></i></span><b class="num${b>a?" w":""}">${b||"–"}</b></div>`}).join("")}
        ${live?`<div class="oda-f"><input id="odaNt" data-kp maxlength="140" value="${esc(nt||"")}" placeholder="Not ekle (ör. sola kaçıyor)" aria-label="${esc(nameOf(id))} için not"><button class="btn sm" data-act="odaNote" data-v="${esc(id)}">Kaydet</button></div><p class="muted small oda-n">Not takımda kalır; bu oyuncu sonraki maçlarda rakip olunca yine görünür. Kendisi göremez.</p>`:""}</div>`:""}</li>`}).join("")}</ul>${cap?`<p class="muted small oda-n">Bir rakibi takım arkadaşına verince ona bildirim gider.</p>`:""}`;
  return h}
function odaCtx(){const sh=S.sheet;if(!sh||sh.type!=="oda")return null;const m=S.matches.find(x=>x.id===sh.mid),d0=ODA.d[sh.mid];if(!m||!d0||(!d0.after&&!d0.open))return null;
  const d=odaRoom(d0),sd=d0.after?odaSide(d0):d.side,me=myPid(),isH=sd==="H",live=!d0.after||isH;return{sh,m,d0,d,live,isH,chat:live,sd,me,cap:live&&!isH&&d.cap,tab:!isH&&["rakip","gorev"].includes(sh.tab)?sh.tab:"sohbet",capId:isH?null:sd==="A"?m.cap_a:m.cap_b,team:(isH?plAll(m):plOf(m,sd)).filter(i=>P(i)),myAt:"@"+firstName(nameOf(me)).toLocaleLowerCase("tr")}}
const odaHM=t=>{try{return new Date(t).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})}catch(_){return""}};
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
function odaReplyHtml(c){if(c.sh.edit)return `<div class="oda-rb ed"><span><small>Mesajı düzenliyorsun</small>Gönderince eskisinin yerine geçer</span><button class="kbkeep" data-act="odaEditX" aria-label="Düzenlemeden vazgeç">×</button></div>`;const rp=c.sh.reply&&odaMsgOf(c.d,c.sh.reply);return rp?`<div class="oda-rb"><span><small>Yanıtlanan</small>${esc(shortName(nameOf(rp.p)))}: ${esc(rp.b)}</span><button class="kbkeep" data-act="odaReply" data-v="" aria-label="Yanıtı kaldır">×</button></div>`:""}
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
  if(!m||!d0)return `<div class="oda">${hd("Soyunma odası","Yükleniyor…")}<div class="oda-sc"><div class="vskl"><i></i><i></i><i></i></div></div></div>`;
  sh.tab="sohbet";// oda yalnızca sohbet: görev ve rakip sekmeleri kaldırıldı
  const c=odaCtx();if(!c)return `<div class="oda">${hd("Soyunma odası","Oda kapalı")}<div class="oda-sc">${zBos(zIc("sohbet",28),"Oda kapalı")}</div></div>`;
  const{d,live,sd,me,cap,tab,team,isH}=c;const kp=odaKapanYazi(m);
  let h=`<div class="oda oda-${isH?"X":sd}">${hd(isH?"Maç sonu":"Soyunma odası",[isH?"Herkes":esc(nmOf(m,sd)),team.length+" oyuncu",d.guest?"Misafirsin":"",live?"":"Sadece okunur",live&&!isH?"":kp].filter(Boolean).join(" · "),live?`<button class="oda-mu${d.mute?" on":""}" data-act="odaMute" aria-pressed="${!!d.mute}" aria-label="${d.mute?"Bildirimleri aç":"Sessize al"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.6 2H4.4z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>${d.mute?`<path d="M4 4l16 16"/>`:""}</svg></button>`:"")}`;
  if(d0.after)h+=`<div class="mzseg oda-sd" role="group" aria-label="Oda">${[...(d0.H?["H"]:[]),"A","B"].map(k=>`<button data-act="odaSide" data-v="${k}" class="${sd===k?"on":""}" aria-pressed="${sd===k}">${k==="H"?"Maç sonu":esc(nmOf(m,k))}</button>`).join("")}</div>`;
  if(tab==="sohbet"){
    h+=`<div id="odaPinW">${odaPinHtml(c)}</div>`;
    if(!live&&!isH){const best=d.msgs.filter(x=>x.up>0&&(x.k==="msg"||x.k==="quick")).sort((a,b)=>b.up-a.up)[0];if(best)h+=`<div class="oda-best">${dIcon("begen","gold",20)}<span><small>En çok beğenilen · ${best.up} beğeni</small><b>${esc(shortName(nameOf(best.p)))}:</b> ${esc(best.b)}</span></div>`}
    h+=`<div class="oda-mw"><ul class="oda-m" id="odaMsgs">${odaMsgsHtml(c)}</ul><button id="odaDn" class="oda-dn" data-act="odaDown" aria-label="En alta in" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b class="num"></b></button></div><div id="odaTy" class="oda-ty">${odaTyHtml(c)}</div>`;
    if(live){h+=`<div class="oda-cmp">`;
      if(sh.pinE&&cap)h+=`<div class="oda-pf"><input id="odaPin" data-kp maxlength="140" value="${esc(d.pin||"")}" placeholder="Sabit mesaj (boş bırakırsan kalkar)" aria-label="Sabit mesaj"><div class="oda-pa"><button class="btn sm" data-act="odaPinX">Vazgeç</button><button class="btn primary sm" data-act="odaPinSave">Kaydet</button></div></div>`;
      else if(sh.poll)h+=`<div class="oda-pf"><input id="odaPq" data-kp maxlength="120" placeholder="Soru (ör. Maçtan sonra nereye?)" aria-label="Anket sorusu">${[0,1,2].map(i=>`<input id="odaPo${i}" data-kp maxlength="40" placeholder="${i+1}. seçenek${i===2?" (isteğe bağlı)":""}" aria-label="${i+1}. seçenek">`).join("")}<div class="oda-pa"><button class="btn sm" data-act="odaPollT">Vazgeç</button><button class="btn primary sm" data-act="odaPollSend">Anketi aç</button></div></div>`;
      else if(sh.gst&&!d.guest){const G=sh.gl;const row=(id,on)=>{const p=P(id);return p?`<button class="oda-gr" data-act="odaGstSet" data-id="${esc(id)}" data-v="${on?"":"1"}">${avatar(p,"sm")}<b>${esc(p.name)}</b><span>${on?"Çıkar":"Ekle"}</span></button>`:""};
        h+=`<div class="oda-pf oda-gp"><div class="oda-gh"><b>Misafir ekle</b></div>${!G?`<p class="muted small">Yükleniyor…</p>`:`${(G.in||[]).length?`<span class="oda-gl">Odadaki misafirler</span>${G.in.map(id=>row(id,true)).join("")}`:""}${(G.rows||[]).length?`<span class="oda-gl">Eklenebilecekler</span><div class="oda-gs2">${G.rows.slice().sort((a,b)=>nameOf(a).localeCompare(nameOf(b),"tr")).map(id=>row(id,false)).join("")}</div>`:`<p class="muted small">${(G.in||[]).length?"Eklenebilecek başka üye yok.":"Kadro dışında onaylı üye yok."}</p>`}`}<div class="oda-pa"><button class="btn sm" data-act="odaGstT">Kapat</button></div></div>`}
      else h+=`<div id="odaRb">${odaReplyHtml(c)}</div>${sh.plus?`<div class="oda-pm">${d.guest?`<button data-act="odaGstSet" data-id="${esc(me)}" data-v="">${dIcon("degis","pink",20)}Odadan çık</button>`:`<button data-act="odaPollT">${dIcon("grafik","cyan",20)}Anket aç</button><button data-act="odaAnnT">${dIcon("duduk","gold",20)}Duyuru yap</button>${cap?`<button data-act="odaPinT">${dIcon("yildiz","gold",20)}Sabit mesaj</button>`:""}${isH?"":`<button data-act="odaGstT">${dIcon("kisi","green",20)}Misafir ekle</button>`}`}</div>`:""}
        ${sh.ann?`<p class="oda-an">${dIcon("duduk","gold",18)}<span>Duyuru</span><button class="kbkeep" data-act="odaAnnT" aria-label="Duyurudan vazgeç">×</button></p>`:""}
        <div id="odaAtL" class="oda-al"></div><div class="oda-cr"><button class="oda-pl${sh.plus?" on":""}" data-act="odaPlus" aria-label="${d.guest?"Oda seçenekleri":isH?"Anket, duyuru":"Anket, duyuru, misafir ekle"}" aria-expanded="${!!sh.plus}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><textarea id="odaTxt" data-kp rows="1" maxlength="300" placeholder="${sh.ann?"Duyurunu yaz":"Mesaj yaz"}" aria-label="Mesaj" autocomplete="off"></textarea><button class="oda-send kbkeep" data-act="odaSend" aria-label="Gönder"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-6 16-3-7-7-1z"/></svg></button></div>`;
      h+=`</div>`}
  }else if(tab==="rakip"){h+=`<div class="oda-sc">${odaRakip(m,sd,d,cap,live)}</div>`
  }else{const T=d.tasks||[];
    h+=`<div class="oda-sc">${T.length?`<ul class="oda-g">${T.map((t,i)=>`<li>${t.p&&P(t.p)?avatar(P(t.p),"sm"):""}<span><b>${t.p===me?"Sen":esc(shortName(nameOf(t.p)))}${t.h?`<i>${t.h}. yarı</i>`:""}</b><small>${esc(t.t)}</small></span>${t.p===me&&live?`<button class="oda-ok${t.ok?" on":""}" data-act="odaDone" data-v="${i}" aria-pressed="${!!t.ok}">${t.ok?"✓ Tamam":"Tamam"}</button>`:t.ok?`<em class="oda-okl">✓ Tamam</em>`:""}${cap?`<button class="oda-gx" data-act="odaTaskDel" data-v="${i}" aria-label="Görevi sil">×</button>`:""}</li>`).join("")}</ul>`:`<div class="bcm-e">${dIcon("kalkan","gold",30)}<b>Henüz görev yok</b><span>${cap?"Bir oyuncu seç, görevini yaz. Ona bildirim gider.":"Kaptan görev verince burada görünür."}</span></div>`}
      ${cap?`<div class="oda-gf"><label class="f" for="odaTaskP">Kime<select id="odaTaskP" data-kp><option value="">Oyuncu seç</option>${team.map(id=>`<option value="${esc(id)}">${esc(nameOf(id))}</option>`).join("")}</select></label><label class="f" for="odaTask">Görev<input id="odaTask" data-kp maxlength="60" placeholder="ör. Eren'i tut, kornerleri at"></label><div class="oda-q oda-tq">${["Korner","Serbest vuruş","Penaltı"].map(x=>`<button data-act="odaTaskQ" data-v="${x}">${x}</button>`).join("")}</div><label class="f" for="odaTaskH">Ne zaman<select id="odaTaskH" data-kp><option value="">Bütün maç</option><option value="1">1. yarı</option><option value="2">2. yarı</option></select></label><button class="btn primary" data-act="odaAssign">Görev ver</button></div>`:""}</div>`}
  return h+`</div>`}
document.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.odaMark&&S.sheet&&S.sheet.type==="oda")odaDo("room_set",{p_match:S.sheet.mid,p_patch:{mark:{r:t.dataset.odaMark,p:t.value||""}}},true)});
function odaAtList(t){const L=document.getElementById("odaAtL");if(!L)return;const c=odaCtx();const m=t&&/(^|\s)@([^\s@]*)$/.exec(t.value.slice(0,t.selectionStart??t.value.length));if(!c||!m){L.innerHTML="";return}
  const q=m[2].toLocaleLowerCase("tr");const R=c.team.filter(i=>i!==c.me&&(!q||nameOf(i).toLocaleLowerCase("tr").split(/\s+/).some(w=>w.startsWith(q))));
  const hk=c.team.length>1&&"herkes".startsWith(q)?`<button class="kbkeep" data-act="odaAtPick" data-v="*"><i class="oda-hk" aria-hidden="true">@</i><span>herkes<small>Takımdaki herkese bildirim gider</small></span></button>`:"";
  L.innerHTML=hk+R.map(i=>`<button class="kbkeep" data-act="odaAtPick" data-v="${esc(i)}">${avatar(P(i),"sm")}<span>${esc(nameOf(i))}</span></button>`).join("")}
// tahmin yorumlarında @ ile kişi etiketleme: takımdaki herkes seçilebilir
function betAtList(t){const L=document.getElementById("betAtL");if(!L)return;const me=myPid();const m=t&&/(^|\s)@([^\s@]*)$/.exec(t.value.slice(0,t.selectionStart??t.value.length));if(!m){L.innerHTML="";return}
  const q=m[2].toLocaleLowerCase("tr");const R=S.players.filter(p=>!p.guest&&!p.archived&&p.id!==me&&(!q||p.name.toLocaleLowerCase("tr").split(/\s+/).some(w=>w.startsWith(q)))).sort((a,b)=>a.name.localeCompare(b.name,"tr")).slice(0,30);
  const hk="herkes".startsWith(q)?`<button class="kbkeep" data-act="betAtPick" data-v="*"><i class="oda-hk" aria-hidden="true">@</i><span>herkes<small>Takımdaki herkese bildirim gider</small></span></button>`:"";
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
const kbYazi=t=>!!t&&(t.tagName==="TEXTAREA"||(t.tagName==="INPUT"&&["text","number","search","tel",""].includes((t.getAttribute("type")||"").toLowerCase())));
// klavye açılıp kapanırken pencereyi klavyeyle aynı anda, yumuşak bir geçişle boyutlandırır (sistem ölçüyü ancak geçiş bitince bildirir)
// klavye açılıp kapanırken sohbet, alt kenara göre olduğu yerde kalır (en alttaysa en altta; ortadaysa aynı mesajlar görünür)
function kbGap(){const b=document.getElementById("odaMsgs");if(!b)return;const g=b.scrollHeight-b.scrollTop-b.clientHeight;KB.gap=g<90?0:g}
function kbYer(){const b=document.getElementById("odaMsgs");if(!b||KB.gap==null)return;b.scrollTop=b.scrollHeight-b.clientHeight-KB.gap;odaDnUpd()}
function kbGit(ac){if(!KB.ios||!window.visualViewport)return;const bg=document.querySelector("#modal .sheet-bg");if(!bg)return;const on=document.body.classList.contains("kb");if(ac===KB.want&&Date.now()<KB.hold)return;if(ac===on&&!(Date.now()<KB.hold))return;
  const full=KB.full||Math.round(visualViewport.height);const hedef=ac?(KB.open&&KB.open<full*.8?KB.open:Math.round(full*.6)):full;const b=document.getElementById("odaMsgs");kbGap();
  KB.want=ac;KB.hold=Date.now()+900;document.body.classList.toggle("kbs",ac);if(!ac)document.body.classList.add("kbk");
  bg.style.top="0px";bg.style.bottom="auto";if(!bg.style.height)bg.style.height=Math.round(bg.getBoundingClientRect().height)+"px";void bg.offsetHeight;bg.style.height=hedef+"px";
  const t0=Date.now();const tik=()=>{if(b&&b.isConnected)kbYer();if(Date.now()-t0<380)requestAnimationFrame(tik)};requestAnimationFrame(tik);
  clearTimeout(KB.tm);KB.tm=setTimeout(()=>{KB.hold=0;document.body.classList.remove("kbk");if(KB.fix)KB.fix()},950)}
if(window.visualViewport){let kbT=0;const show=()=>{const a=document.activeElement;if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName))return;if(a.id==="odaTxt"||a.id==="betComTxt"){if(KB.gap==null)odaBottom();else kbYer();return}try{a.scrollIntoView({block:"center"})}catch(_){}};
  const vvFix=()=>{const v=visualViewport;const kb=v.height<innerHeight*.78;document.documentElement.style.setProperty("--vvh",Math.round(v.height)+"px");document.documentElement.style.setProperty("--vvt",Math.max(0,Math.round(v.offsetTop))+"px");const was=document.body.classList.contains("kb");document.body.classList.toggle("kb",kb);
    const tam=S.sheet&&(S.sheet.type==="oda"||S.sheet.type==="betCom");if(tam&&(v.offsetTop>1||scrollY>1)&&(vvFix.n=(vvFix.n||0)+1)<=4){try{window.scrollTo(0,0)}catch(_){}}
    if(kb){KB.open=Math.round(v.height);LS.set("y_kbh",String(KB.open)+"/"+Math.round(screen.height))}else KB.full=Math.round(v.height);
    const bek=Date.now()<KB.hold&&kb!==KB.want;if(!bek&&kb===KB.want)KB.hold=0;if(!kb&&!bek)document.body.classList.remove("kbs","kbk");
    const bg=document.querySelector("#modal .sheet-bg");if(bg&&!bek){if(kb||tam){bg.style.top=Math.round(v.offsetTop)+"px";bg.style.height=Math.round(v.height)+"px";bg.style.bottom="auto"}else{bg.style.top=bg.style.height=bg.style.bottom=""}}
    if(kb){clearTimeout(kbT);kbT=setTimeout(show,was?40:120)}};
  KB.fix=vvFix;visualViewport.addEventListener("resize",vvFix);visualViewport.addEventListener("scroll",vvFix);
  document.addEventListener("focusin",e=>{if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName||"")){vvFix.n=0;if(!(Date.now()<KB.hold))kbGap();if(kbYazi(e.target)&&e.target.closest("#modal"))kbGit(true);setTimeout(vvFix,60);setTimeout(()=>{vvFix();show()},380)}});
  document.addEventListener("focusout",()=>{setTimeout(()=>{const a=document.activeElement;if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName))kbGit(false)},0);setTimeout(vvFix,120)});
  // iOS: yazı alanına dokununca klavye, ekranın tepesindeki görünmez bir alan üzerinden açılır; böylece sistem sayfayı yukarı itmez,
  // pencere klavyeyle birlikte tek harekette kısalır. Klavye yerleşince asıl alana geçilir.
  if(KB.ios){let mv=0;const px=document.createElement("input");px.id="kbpx";px.setAttribute("aria-hidden","true");px.tabIndex=-1;px.autocomplete="off";px.style.cssText="position:fixed;top:0;left:0;width:2px;height:2px;opacity:0;border:0;padding:0;margin:0;font-size:16px;background:none;color:transparent;caret-color:transparent;pointer-events:none;z-index:-1";document.body.appendChild(px);
    px.addEventListener("input",()=>{const t=KB.hedef;if(!t||!t.isConnected){px.value="";return}const v=px.value;px.value="";if(!v)return;t.value+=v;t.dispatchEvent(new Event("input",{bubbles:true}))});
    document.addEventListener("touchstart",()=>{mv=0},{passive:true,capture:true});document.addEventListener("touchmove",()=>{mv=1},{passive:true,capture:true});
    document.addEventListener("touchend",e=>{const t=e.target;if(mv||!t||!t.closest||!kbYazi(t)||!t.closest("#modal .sheet")||t.disabled||t.readOnly)return;const a=document.activeElement;if(a===t)return;
      if(a&&a!==px&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return; // klavye zaten açık: sistem kendi geçişini yapar
      e.preventDefault();KB.hedef=t;px.inputMode=t.inputMode||(t.type==="number"?"decimal":"text");px.setAttribute("enterkeyhint",t.getAttribute("enterkeyhint")||"");px.autocapitalize=t.tagName==="TEXTAREA"?"sentences":(t.autocapitalize||"off");
      try{px.focus({preventScroll:true})}catch(_){px.focus()}kbGit(true);
      const gec=()=>{if(!t.isConnected||document.activeElement!==px)return;try{t.focus({preventScroll:true})}catch(_){t.focus()}try{const n=t.value.length;t.setSelectionRange(n,n)}catch(_){}};setTimeout(gec,330);setTimeout(gec,700)},{passive:false,capture:true})}}

const lIc=k=>{const d=DI[k]||["",""];return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d[0]?`<path d="${d[0]}"/>`:""}${d[1]?`<path d="${d[1]}"/>`:""}</svg>`};
// T3 Ö5: maç bitmiş ama tahmin sonuçlanmamışsa nedeni (yoksa "")
function betBekle(b){if(!b||b.z!=="acik")return"";const m=(S.matches||[]).find(x=>x.id===b.m);const d=m?m.date:b.d;if(!(m&&m.state==="bitti")&&!(d&&String(d)<ymd(new Date())))return"";
  const ak=(b.legs||[]).filter(l=>l.z==="acik"||!l.z).map(l=>String(l.k||"").split(":")[0]);
  return ak.some(k=>k==="motm"||k==="fiy")?"Maçın Adamı ve Fiyasko belli olunca sonuçlanır":m&&m.state==="bitti"?"Saha verisi bekleniyor":"Skor girilince sonuçlanır"}
function betSlip(m,sum){if(!BET.slip.length)return"";const mx=sum?Math.max(0,sum.bal):0;const hf=Math.max(10,Math.floor(mx/20)*10);const a=BET.amt;const od=betOdd();const kb=BET.slip.length>1;
  const Q=[[100,"100"],[500,"500"],...(mx>=20?[[hf,"Yarısı"]]:[]),[mx,"Tümü"]].filter(([v],i,A)=>v<=mx&&A.findIndex(x=>x[0]===v)===i);
  return `<div class="tz-sl"><div class="tz-kh"><b>${kb?`Kombine · ${BET.slip.length} seçim`:"Tahminin"}</b><em class="num">${fO(od)}</em><button class="tz-x" data-act="betClear" aria-label="Tahmini temizle">${zIc("carpi",18)}</button></div>
    ${BET.slip.map(l=>`<div class="tz-kl"><span>${esc(l.l)}</span><b class="num">${fO(l.odd)}</b>${kb?`<button class="tz-x" data-act="betPick" data-k="${esc(l.k)}" data-v="${esc(l.s)}" aria-label="Seçimi çıkar">${zIc("carpi",16)}</button>`:""}</div>`).join("")}
    <label class="tz-in"><span>Sikke</span><input id="betAmt" type="number" inputmode="numeric" min="10" max="${mx}" step="10" value="${esc(a)}" placeholder="10–${fJ(mx)}"></label>
    <div class="tz-mk">${Q.map(([v,l])=>`<button class="${+a===v?"on":""}" data-act="betAmt" data-v="${v}">${l}</button>`).join("")}</div>
    <div class="tz-alt tz-alt-s"><span><small>Kazanırsan</small><b class="num" id="betWin">${fJ(Math.round((+a||0)*od))}</b></span>${zDug("Tahmin yap","betPlace",` data-id="${esc(m.id)}"${BET.busy?" disabled":""}`,"mavi")}</div>
    <p class="tz-bd">Para yok, bahis değil · sikke temsili</p></div>`}
// Tahmin 18 yaş altına kapalı: bilgi sunucudan gelir (doğum yılı diğer üyelere açılmaz)
const tahminYok=()=>!!(S.mem&&(S.mem.minor||S.mem.noage));
// yaşı girilmemiş yetişkin mi (18 yaş altı değil): ekranda "yaşın girilmeli" yazar
const tahminYasYok=()=>!!(S.mem&&S.mem.noage&&!S.mem.minor);
const tahminYokMsg=()=>tahminYasYok()?"Tahmin için yaşın girilmeli; yöneticine söyle":"Tahmin 18 yaş ve üzeri için";
// 3B · Tahmin (PRT 7): yalnız görünüm. Başlık: alt satır ve sağda sikke
function bjKalan(ts){const ms=ts-Date.now();if(ms<=0)return"tahminler kapandı";const g=Math.floor(ms/864e5),s=Math.floor(ms%864e5/36e5),d=Math.floor(ms%36e5/6e4);return "kapanışa "+(g?g+"g "+s+"s":s?s+"s "+d+"dk":Math.max(1,d)+"dk")}
function bjSum(){const me=myPid();const m=betNext();const bd=m&&BET.board[m.id];const row=BET.tbl&&me?(BET.tbl.wrows||[]).find(r=>r.p===me):null;return (bd&&bd.sum)||row}
function bjUst(){if(!isMember()||tahminYok())return{t:"Tahmin",geri:1};
  const tab=S.f.bt||"oyna";const m=betNext();let alt="";
  if(tab==="kupon")alt="Kuponlarım";
  else if(tab==="sira")alt=S.f.brs==="sezon"?"Sezon sıralaması":"Bu hafta · tahmin kralı yeleği";
  else if(m){const cx=cupOfM(m);const bd=BET.board[m.id];const ad=cx?"Kupa "+CUP_RN[cx.n.r]:finalMi(m)?"Final":fmtShort(m.date);alt=tab==="oyna"&&bd?ad+" · "+(bd.open?bjKalan(matchTs(m)-BET_CLOSE):"tahminler kapandı"):ad}
  const sum=bjSum();
  return{t:"Tahmin",geri:1,alt,sag:`${sum?`<button class="tz-sk num" data-act="betInfo" aria-label="Sikke ve kurallar, bakiyen ${fJ(sum.bal)} sikke">${fJ(sum.bal)}</button>`:""}`}}
// Oyna sayfasındaki Sıralamalar kartının Tahmin satırı
function bjSiraSatir(){if(!isMember()||tahminYok())return"";const me=myPid();const T=BET.tbl;if(!T||!me)return"";const R=betRankW(T);const i=R.findIndex(r=>r.p===me);const row=(T.wrows||[]).find(r=>r.p===me);
  return zSatir({ic:`<span class="zs-ic zs-ic-mavi">${zIc("hedef",20)}</span>`,t:"Tahmin",alt:[i>=0?(i+1)+".":"",row?fJ(row.bal)+" sikke":""].filter(Boolean).join(" · "),act:"bjGit",at:' data-v="sira"'})}
const bjGrp=k=>k==="sonuc"||k==="hnd"||k==="fark"||k==="skor"?k:k.includes(":")?"oyuncu":"gol";
function bjSec(bd,k,o,lab,dl,cls){const on=BET.slip.some(l=>l.k===k&&l.s===o.s);const pp=betPopPct(bd,k,o.s);
  return `<button class="${cls||"tz-o"}${on?" on":""}" ${!bd.open?"disabled":""} data-act="betPick" data-k="${esc(k)}" data-v="${esc(o.s)}" data-l="${esc(dl)}" data-o="${o.odd}" aria-pressed="${on}"><span>${lab}${pp?`<small>%${pp} oynadı</small>`:""}</span><em class="num">${fO(o.odd)}</em></button>`}
function bjOyna(m,bd,sum){
  if(!m)return zBos(zIc("takvim",28),"Kadrolar açıklanınca tahminler açılır");
  if(!bd)return zKart(`<p class="tz-not">Oranlar yükleniyor…</p>`);
  const T=[["sonuc","Sonuç"],["hnd","Handikap"],["skor","Skor"],["fark","Fark"],["gol","Gol"],["oyuncu","Oyuncu"]].filter(([g])=>g==="skor"?!!bd.skor:g==="oyuncu"?(bd.players||[]).length>0:bd.markets.some(x=>bjGrp(x.k)===g));
  const bg=T.some(x=>x[0]===S.f.bg)?S.f.bg:(T[0]||[""])[0];
  let h=`<div class="tz-tur">${zHap(T.map(([g,l])=>[g,l,BET.slip.filter(x=>bjGrp(x.k)===g).length||""]),bg,"tog1",' data-k="bg"')}</div>`;
  if(bg==="skor"&&bd.skor){const c=betSk(bd);const v=c.a+"-"+c.b;const od=(bd.skor[c.a]||[])[c.b];const dis=bd.open?"":" disabled";
    const st=t=>{const nm=esc(nmOf(m,t.toUpperCase()));const n=c[t];return `<div class="tz-st"><small>${nm}</small><div><button class="tz-sb" data-act="betSk" data-t="${t}" data-d="-1" aria-label="${nm} golünü azalt"${dis||(n<=0?" disabled":"")}>−</button><b class="num" aria-live="polite">${n}</b><button class="tz-sb" data-act="betSk" data-t="${t}" data-d="1" aria-label="${nm} golünü artır"${dis||(n>=20?" disabled":"")}>+</button></div></div>`};
    h+=`<div class="tz-sk2">${st("a")}${st("b")}</div>`;if(od)h+=`<div class="tz-ol">${bjSec(bd,"skor",{s:v,odd:od},`<b>${c.a}–${c.b} biter</b>`,`Skor tahmini · ${c.a}–${c.b}`)}</div>`}
  else if(bg==="oyuncu"){const me=myPid();const P2=bd.players||[];
    const sel=S.f.bpl&&P2.some(x=>x.p===S.f.bpl)?S.f.bpl:(P2.find(x=>x.p!==me)||P2[0]).p;const cur=P2.find(x=>x.p===sel);
    const chip=x=>`<button class="tz-c${x.p===sel?" on":""}" data-act="tog1" data-k="bpl" data-v="${esc(x.p)}" aria-pressed="${x.p===sel}">${zAv(x.p,28)}<span>${esc(shortName(nameOf(x.p)))}</span>${x.r?`<em>${CG_K[x.r]||x.r}</em>`:""}</button>`;
    h+=["A","B"].map(k=>`<div class="tz-pt"><small>${esc(nmOf(m,k))}</small><div class="tz-pc" data-ks="bpc${k}">${P2.filter(x=>x.side===k).sort((a,b)=>"KLDFOSFV".indexOf(a.r||"OS")-"KLDFOSFV".indexOf(b.r||"OS")).map(chip).join("")}</div></div>`).join("");
    if(cur){const hi=betPHint(cur.p);h+=cur.x?`<p class="tz-not">Kendi adına tahmin yapamazsın</p>`:`<div class="tz-ol">${cur.o.map(o=>bjSec(bd,o.k,{s:"e",odd:o.odd},`<small>${esc(o.l)}</small><b>${esc(nameOf(cur.p))}</b>`,nameOf(cur.p)+" · "+o.l,"tz-pk")).join("")}</div>`;if(hi&&!cur.x)h+=`<p class="tz-not">${esc(hi)}</p>`}}
  else{const M=bd.markets.filter(k=>bjGrp(k.k)===bg);
    h+=M.map(k=>{const hi=betHint(k.k,m);return `${M.length>1?`<h3 class="tz-mt">${esc(k.t)}</h3>`:""}<div class="tz-ol">${k.o.map(o=>bjSec(bd,k.k,o,`<b>${esc(o.l)}</b>`,k.t+" · "+o.l)).join("")}</div>${hi?`<p class="tz-not">${esc(hi)}</p>`:""}`}).join("");
    if(bg==="sonuc"&&bd.open){const L=betDailyLegs(bd);if(L.length>=2){const od=L.reduce((t,l)=>t*l.odd,1);
      h+=zKart(`<div class="tz-gh"><b>Günün tahmini</b><em class="num">× ${fO(od)}</em></div>${L.map(l=>`<div class="tz-gr"><span>${esc(l.l)}</span><b class="num">${fO(l.odd)}</b></div>`).join("")}<div class="tz-gd">${zDug("Tahmine ekle","betDaily","","acik")}</div>`,"tz-gun")}}}
  if(bd.open&&BET.slip.length){const mx=sum?Math.max(0,sum.bal):0;const od=betOdd();const a=+BET.amt||0;const kb=BET.slip.length>1;
    const Q=[[100,"100"],[500,"500"],[1000,"1.000"]].filter(([v])=>v<mx);const hep=mx>0&&a===mx;const dg=a>0&&!hep&&!Q.some(([v])=>v===a);
    h+=zKart(`<div class="tz-kh"><b>${kb?`Kombine · ${BET.slip.length} seçim`:"Tahminin"}</b><em class="num">${fO(od)}</em><button class="tz-x" data-act="betClear" aria-label="Tahmini temizle">${zIc("carpi",18)}</button></div>
      ${BET.slip.map(l=>`<div class="tz-kl"><span>${esc(l.l)}</span><b class="num">${fO(l.odd)}</b>${kb?`<button class="tz-x" data-act="betPick" data-k="${esc(l.k)}" data-v="${esc(l.s)}" aria-label="Seçimi çıkar">${zIc("carpi",16)}</button>`:""}</div>`).join("")}
      <small class="tz-ne">Ne kadar?</small><div class="tz-mk">${Q.map(([v,l])=>`<button class="${a===v?"on":""}" data-act="betAmt" data-v="${v}" aria-pressed="${a===v}">${l}</button>`).join("")}${mx>0?`<button class="${hep?"on":""}" data-act="betAmt" data-v="${mx}" aria-pressed="${hep}">Tümü</button>`:""}<button class="${dg?"on":""}" data-act="betSlipOpen">${dg?fJ(a):"Diğer"}</button></div>
      <p class="tz-bd">Para yok, bahis değil · sikke temsili</p>`,"tz-kp");
    h+=zAlt(`<div class="tz-alt"><span><small>Kazanırsan</small><b class="num">${a?"+"+fJ(Math.round(a*od)):"–"}</b></span>${zDug("Tahmin yap","betPlace",` data-id="${esc(m.id)}"${BET.busy?" disabled":""}`,"mavi")}</div>`)}
  return h}
// kupon kartı (Benim ve sıralamadaki açılan liste)
function bjEt(b){const bk=betBekle(b);return bk?zEtiket("Bekliyor","gri"):b.z==="acik"?zEtiket("Açık","mavi"):b.z==="kazandi"?zEtiket("Kazandı · +"+fJ(b.py-b.st),"yesil"):b.z==="kaybetti"?zEtiket("Kaybetti","gri"):b.z==="iade"?zEtiket("İade","gri"):""}
function bjEylem(b,mine,who){const own=b.p===myPid();
  return `<div class="tz-ey"><button class="tz-a" data-act="betCom" data-id="${esc(b.id)}" aria-label="Yorumlar${b.nc?", "+b.nc:""}">${zIc("sohbet",18)}${b.nc?`<span class="num">${b.nc}</span>`:""}</button>${[["up","begen","Beğen"],["down","begenme","Beğenme"]].map(([e,ic,l])=>{const n=(b.re||{})[e]||0;const my=(b.my||[]).includes(e);return `<button class="tz-a${my?" on":""}" data-act="betReact" data-id="${esc(b.id)}" data-v="${e}" aria-pressed="${my}" aria-label="${l}${n?", "+n:""}"${own?" disabled":""}>${lIc(ic)}${n?`<span class="num">${n}</span>`:""}</button>`}).join("")}
    ${who&&!own&&b.z==="acik"&&betCopyOk(b)?`<button class="tz-a tz-a-m" data-act="betCopy" data-id="${esc(b.id)}">Ben de oynarım</button>`:""}${mine&&b.z==="acik"&&betCanUndo(b)?`<button class="tz-a tz-a-g" data-act="betCancel" data-id="${esc(b.id)}" aria-label="Tahmini geri al">Geri al · ${Math.max(1,Math.ceil((Date.parse(b.at)+BET_UNDO-Date.now())/60000))} dk</button>`:""}</div>`}
function bjKupon(b,mine){const bk=betBekle(b);const L=b.legs||[];const kb=L.length>1;
  return `<article class="tz-ku" id="bk-${esc(b.id)}"><div class="tz-ku-u"><small>${fmtShort(b.d)}${b.sa!=null&&(b.z!=="acik"||bk)?` · skor ${b.sa}–${b.sb}`:""}</small>${bjEt(b)}</div>
    <b class="tz-ku-t">${kb?`Kombine · ${L.length} seçim`:esc((L[0]||{}).l||"")} · <span class="num">${fO(b.odd)}</span></b>
    ${kb?`<ul class="tz-ku-l">${L.map(l=>`<li class="${l.z==="kaybetti"?"bad":l.z==="kazandi"?"ok":""}">${esc(l.l)}</li>`).join("")}</ul>`:""}
    <small class="tz-ku-a"><span class="num">${fJ(b.st)}</span> sikke${b.z==="acik"?` · tutarsa <span class="num">${fJ(Math.round(b.st*b.odd))}</span>`:""}${bk?` · ${esc(bk)}`:""}</small>${bjEylem(b,mine,false)}</article>`}
function viewIddia(){
  if(isMember()&&tahminYok()){const y=tahminYasYok();return `<div class="tz3">${zBlok("mavi",`<span class="tz-ki">${zIc("hedef",30)}</span><h2>${y?"Tahmin için yaşın girilmeli":"Tahmin 18 yaş ve üzeri için"}</h2><p>${y?"Yöneticine söyle":"18 yaş altına kapalı"}</p>`,"tz-kapali")}</div>`}
  if(!isMember())return `<div class="tz3">${zBos(zIc("hedef",28),"Tahmin için takıma üye olarak giriş yap")}</div>`;
  const me=myPid();const m=betNext();if(m)betLoad("board",m.id);betLoad("tbl");if(me)betLoad("list",me);
  const bd=m&&BET.board[m.id];const sum=bjSum();const tab=S.f.bt||"oyna";
  let h=zHap([["oyna","Oyna"],["kupon","Benim"],["herkes","Arkadaşlar"],["sira","Sıralama"]],tab,"tog1",' data-k="bt"');
  if(tab==="oyna")h+=bjOyna(m,bd,sum);
  else if(tab==="kupon"){const L=me&&BET.lists[me];const nb=betUnread();betLoad("notes");
    h+=`<div class="zliste tz-zbl">${zSatir({ic:`<span class="zs-ic zs-ic-mavi">${zIc("zil",20)}</span>`,t:"Bildirimler",alt:nb?nb+" yeni":"",sag:nb?`<em class="tz-nb num">${nb>9?"9+":nb}</em>`:"",act:"betNotes"})}</div>`;
    if(!L)h+=zKart(`<p class="tz-not">Yükleniyor…</p>`);
    else if(!L.rows.length)h+=zBos(zIc("hedef",28),"Bu sezon henüz tahmin yapmadın",zDug("Tahmin yap","tog1",' data-k="bt" data-v="oyna"',"mavi"));
    else h+=L.rows.map(b=>bjKupon(b,true)).join("")}
  else if(tab==="herkes"){betLoad("feed");const F=BET.feed;
    if(m&&bd&&bd.pop&&bd.pop.n>=2){const so=bd.markets.find(x=>x.k==="sonuc");const K=so?so.o.map(o=>[o.l,(bd.pop.k||{})["sonuc|"+o.s]||0]):[];const top=K.reduce((t,x)=>t+x[1],0);
      if(top){const C=["var(--z-maviy)","#C9D8C8","var(--z-tur)"];const pc=K.map(x=>Math.round(x[1]/top*100));
        h+=zKart(`<h2 class="tz-h">Arkadaşların ne diyor</h2><div class="tz-bar" role="img" aria-label="${esc(K.map((x,i)=>"%"+pc[i]+" "+x[0]).join(", "))}">${K.map((x,i)=>pc[i]?`<i style="width:${pc[i]}%;background:${C[i]}"></i>`:"").join("")}</div><div class="tz-bl">${K.map((x,i)=>`<span><i style="background:${C[i]}"></i><b class="num">%${pc[i]}</b> ${esc(x[0])}</span>`).join("")}</div>`,"tz-dag")}}
    if(!F)h+=zKart(`<p class="tz-not">Yükleniyor…</p>`);
    else{const R=F.rows.filter(b=>b.p!==me);
      h+=R.length?`<section class="zk tz-fl">${R.map(b=>{const o=S.f.bko===b.id;const L=b.legs||[];const kb=L.length>1;
        return `<div class="tz-fr${o?" on":""}"><button class="tz-frb" data-act="tog1" data-k="bko" data-v="${o?"":esc(b.id)}" aria-expanded="${o}">${zAv(b.p,38)}<span class="tz-frt"><b>${esc(shortName(nameOf(b.p)))}</b><small>${kb?`Kombine · ${L.length} seçim`:esc((L[0]||{}).l||"")} · <span class="num">${fO(b.odd)}</span>${b.nc?` · ${b.nc} yorum`:""}</small></span><em class="num">${fJ(b.st)}</em></button>
          ${o?`<div class="tz-frd"><div class="tz-ku-u"><small>${fmtShort(b.d)}</small>${bjEt(b)}</div>${kb?`<ul class="tz-ku-l">${L.map(l=>`<li class="${l.z==="kaybetti"?"bad":l.z==="kazandi"?"ok":""}">${esc(l.l)}</li>`).join("")}</ul>`:""}${bjEylem(b,false,true)}</div>`:""}</div>`}).join("")}</section>`:zBos(zIc("takim",28),"Henüz görünen arkadaş tahmini yok")}}
  else{const T=BET.tbl;betLoad("feed");const rs=S.f.brs==="sezon"?"sezon":"hafta";
    h+=`<div class="tz-tur">${zHap([["hafta","Bu hafta"],["sezon","Sezon"]],rs,"tog1",' data-k="brs"')}</div>`;
    if(rs==="hafta"){const nm0=betNext();h+=bjKral(T&&T.wk?String(T.wk).slice(0,10):nm0?betMon(nm0.date):"")}
    if(!T)h+=zKart(`<p class="tz-not">Yükleniyor…</p>`);
    else if(rs==="hafta"){const R=betRankW(T);const nz=(T.wrows||[]).filter(r=>P(r.p)&&!(r.n>0||r.open>0)).length;
      h+=R.length?betRankHtml(R,me,r=>`${fJ(r.bal)} sikke · ${r.won}/${r.n} tuttu${r.open?` · ${fJ(r.open)} açıkta`:""}`,T.wk):zBos(zIc("kupa",28),"Bu haftanın yarışı ilk tahminle başlar",zDug("Tahmin yap","tog1",' data-k="bt" data-v="oyna"',"mavi"));
      if(nz&&R.length)h+=`<p class="tz-not">${nz} kişi bu hafta henüz tahmin yapmadı</p>`}
    else{const cur=+T.cur||+T.season||1;const sz=Math.max(1,Math.min(+S.f.bsz||cur,cur));const TT=sz===cur?T:(BET.tbls&&BET.tbls[sz]);if(sz!==cur)betLoad("tbls",sz);
      const K=skralSon();if(K)h+=`<button class="tz-kral" data-act="skralOpen" data-v="${K.s}"><span class="tz-kt">${KRL_TAC}</span><span class="tz-krt"><small>${K.s}. Sezonun ${krKs(K).length>1?"ortak tahmin kralları":"tahmin kralı"}</small><b>${esc(krAd(K))}</b></span><em class="num">+${fJ(K.net)}</em></button>`;
      if(cur>1)h+=`<div class="tz-tur">${zHap(Array.from({length:Math.min(cur,4)},(_,i)=>cur-i).map(x=>[String(x),x+". Sezon"]),String(sz),"tog1",' data-k="bsz"')}</div>`;
      if(!TT)h+=zKart(`<p class="tz-not">Yükleniyor…</p>`);
      else{const R=betRank(TT);const nz=TT.rows.filter(r=>P(r.p)&&!(r.n>0||r.open>0)).length;
        h+=R.length?betRankHtml(R,me,r=>`${r.won}/${r.n} tuttu${r.open?` · ${fJ(r.open)} açıkta`:""}`,null,sz===cur?null:sz):zBos(zIc("kupa",28),`${sz}. Sezonun yarışı ilk tahminle açılır`);
        if(nz&&R.length&&sz===cur)h+=`<p class="tz-not">${nz} kişi henüz tahmin yapmadı</p>`}}
    h+=zKart(`<p class="tz-bd">Para yok, bahis değil · sikke temsili</p>`,"tz-bdk")}
  return `<div class="tz3${tab==="oyna"&&bd&&bd.open&&BET.slip.length?" tz-pad":""}">${h}</div>`}
// Sıralama › Bu hafta üstündeki tahmin kralı yeleği satırı: geçen haftayı anlatır (kral yoksa neden çıkmadığını)
function bjKral(wk){if(!wk)return"";const W=(BET.kwks||[]).filter(x=>x.wk<wk);const g=W[W.length-1];if(!g)return"";const K=BET.kral;
  if(g.st==="kral"){const r=K&&(K.wk===g.wk?K:(K.hist||[]).find(x=>x.wk===g.wk));const ks=krKs(r);if(!ks.length)return"";const co=ks.length>1;
    return `<button class="tz-kral" data-act="kralOpen"><span class="tz-kt">${KRL_TAC}</span><span class="tz-krt"><small>Geçen haftanın ${co?"ortak kralları":"kralı"} · ${co?"takımları":"takımı"} yelek giymiyor</small><b>${esc(krAd(r))}</b></span><em class="num">+${fJ(r.net)}</em></button>`}
  const t=g.st==="bekliyor"?["Geçen haftanın kralı henüz belli değil","Sonuçlar bekleniyor"]:g.st==="bos"?["Geçen hafta kral çıkmadı","Tahmin yapılmadı"]:["Geçen hafta kral çıkmadı","Kimse artıda bitirmedi"];
  return `<div class="tz-kral tz-kral-0"><span class="tz-kt">${KRL_TAC}</span><span class="tz-krt"><small>${t[0]}</small><b>${t[1]}</b></span></div>`}
function sheetBetInfo(){const me=myPid();const m=betNext();const bd=m&&BET.board[m.id];const row=BET.tbl&&me?(BET.tbl.wrows||[]).find(r=>r.p===me):null;const sum=(bd&&bd.sum)||row;
  const R=sum?[["Başlangıç",sum.start||5000,"Her hafta herkese"],["Maç primi",sum.oyn||0,"Geçen maçtan: oynadıysan 200 · notun çok iyi +300, iyi +200, orta +100 · maçın adamı +300"],["Oy verme",sum.oy||0,"Geçen maçta oy verdiysen +200"],...(sum.kurt?[["Kurtarma",sum.kurt,"Bakiye 100'ün altına düşünce"]]:[]),["Tahminler",sum.net,"Net kazanç ya da kayıp"],["Açık tahminde",-sum.open,"Maç bitince sonuçlanır"]]:[];
  const K=[["kombine","gold","Bir tahmine 1–4 seçim koyarsın. Birden fazlaysa kombine olur, oranlar çarpılır, hepsi tutarsa kazanırsın."],["simsek","gold","Handikap: bir takıma kâğıt üstünde gol avansı verilir. \"-1,5\" yazan takım en az 2 farkla kazanırsa tutar. \"+1,5\" yazan takım kazanır, berabere kalır ya da 1 farkla kaybederse tutar. 2,5'te bu sınır 3 fark olur."],["yildiz","gold","Skor tahmini: iki takımın golünü seçersin, skor tam tutarsa kazanırsın. Oranı yüksektir."],["kombine","cyan","Aynı şeyi iki kez oynatmamak için bazı seçimler birlikte konamaz: maç sonucu, handikap ve fark birbirleriyle; skor tahmini ise oyuncu seçimleri dışındaki hiçbir seçimle aynı tahmine girmez."],["takvim","cyan","Tahminler kadrolar açıklanınca açılır, maçtan 1 saat önce kapanır. Yaptığın tahmini ilk 5 dakika içinde geri alabilirsin."],["yildiz","cyan","Maçın adamı ve Fiyasko tahminleri oylamayla sonuçlanır. Oylama kapanır da seçim çıkmazsa bu tahminler kaybetmiş sayılır, sikke geri gelmez. Seçtiğin oyuncu maçta oynamazsa o seçim geçersiz olur: tek seçimse sikken geri gelir, kombinede o seçim çıkarılır."],["kupa","gold","Kupa maçında penaltılar tahminleri etkilemez: berabere biten maç Tahmin'de berabere sayılır."],["takvim","cyan","Kadro yeniden kurulursa (kaptan gelemedi, eşleşme değişti) o maçın açık tahminleri iade edilir."],["kalkan","green","Bir tahmine en az 10 sikke oynanır, üst sınır yok: istersen bütün haftalık bakiyeni tek tahmine koyabilirsin. Kendi adına oyuncu tahmini yapılamaz."],["podyum","gold","Her hafta ayrı bir yarış: pazartesi herkes 5.000 sikkeyle başlar, kalan sikke ertesi haftaya geçmez. Haftalık sıralama o haftanın tahmin kazancına göre. Bütün haftaların tahmin kazançları sezon yarışında toplanır; sezonun bütün tahminleri sonuçlanınca en çok kazanan sezonun tahmin kralı olur (unvan ve rozet). Sıralamaya sadece tahmin yapanlar girer."],["kupa","gold","Haftanın bütün tahminleri sonuçlanınca en çok kazanan haftanın tahmin kralı ilan edilir. Ödülü: bir sonraki maçta takımı yelek giymez. Eşitlikte çok tutan öne geçer, o da eşitse az tahmin yapan; yine eşitse ikisi birlikte kral olur ve ikisinin takımı da yelek giymez."],["kalkan","pink","Bakiyen 100 sikkenin altına düşer ve açık tahminin kalmazsa hemen 100'e tamamlanır."],["yildiz","pink","Maç primi ve oy bonusu maçtan sonra gelir, bir sonraki haftanın 5.000 sikkesine eklenir; ikisi birlikte haftada en fazla 1.000 sikke eder. Sıralamayı etkilemez, sadece oynayacak sikken artar."]];
  return `<div class="ch"><div><div class="eyebrow">Tahmin</div><h2>Sikke ve kurallar</h2></div><button class="btn sm" data-act="close">Kapat</button></div>
  ${sum?`<div class="tz-bif">${R.map(([l,v,d])=>`<div class="tz-bifr"><span><b>${l}</b><small>${d}</small></span><em class="num${v<0?" neg":""}">${v>0&&l!=="Başlangıç"?"+":""}${fJ(v)}</em></div>`).join("")}<div class="tz-bifr t"><span><b>Bu haftaki bakiyen</b></span><em class="num">${fJ(sum.bal)}</em></div></div>`:""}
  <div class="tz-def"><label class="tz-in"><span>Varsayılan tutar</span><input id="betDef" type="number" inputmode="numeric" min="10" step="10" value="${esc(betDefAmt())}" placeholder="Boş"></label>${zDug("Kaydet","betDefAmt","","acik")}</div>
  <h3 class="tz-h3">Kurallar</h3><ul class="tz-ik">${K.map(([ic,c,t])=>`<li><span class="zs-ic">${zIc(({kombine:"kart",simsek:"hedef",yildiz:"yildiz",takvim:"takvim",kupa:"kupa",kalkan:"kural",podyum:"lig"})[ic]||"kural",18)}</span><span>${t}</span></li>`).join("")}</ul><p class="tz-bd">Para yok, bahis değil · sikke temsili · 18 yaş ve üzeri</p>
  <section class="tz-bil"><h3>Sikke tamamen temsilidir</h3>
    <p>Sikke, yalnızca eğlence için kullanılan sanal bir puandır. Gerçek para değildir, herhangi bir parasal değeri yoktur.</p>
    <ul><li>Sikke satın alınamaz, satılamaz, başkasına devredilemez ve paraya çevrilemez.</li>
    <li>Tahmin oyununa katılmak ücretsizdir; hiçbir aşamada ödeme istenmez.</li>
    <li>Kazanılan sikkelerin karşılığında para, hediye ya da parasal değeri olan herhangi bir ödül verilmez. Haftanın tahmin kralının tek kazancı, bir sonraki maçta takımının yelek giymemesidir.</li>
    <li>Bu oyun bir bahis, şans oyunu ya da kumar hizmeti değildir. Tahminler arkadaşlar arasında sıralama ve sohbet konusu olsun diye vardır.</li></ul>
    <p>Sikkeler her hafta başında yenilenir ve uygulama dışında hiçbir yerde geçerli değildir.</p></section>`}
// tahmin verisini cihazda sakla: sekme ilk açılışta da anında dolu gelsin
function betSave(){try{const m=betNext();const me=myPid();localStorage.setItem("y_bet_"+(TID),JSON.stringify({b:m&&BET.board[m.id]?{[m.id]:BET.board[m.id]}:{},t:BET.tbl,l:me&&BET.lists[me]?{[me]:BET.lists[me]}:{},k:BET.kings}))}catch(_){}}
function betRestore(){try{const d=JSON.parse(localStorage.getItem("y_bet_"+(TID))||"null");if(!d)return;Object.assign(BET.board,d.b||{});if(!BET.tbl)BET.tbl=d.t||null;Object.assign(BET.lists,d.l||{});if(!BET.kings)BET.kings=d.k||null}catch(_){}}
// uygulama açılınca arka planda yükle
// Ö6: ortak krallar (birinciyle tam eşit olanlar); k: {p, co}
const krKs=k=>k?[k.p,...(k.co||[])].filter(id=>P(id)):[];
const krAd=k=>krKs(k).map(id=>nameOf(id)).join(" ve ");
const krHas=(k,pid)=>!!k&&(k.p===pid||(k.co||[]).includes(pid));
const kralSeen=()=>{try{if(BET.kral)LS.set("y_kral_"+TID,BET.kral.wk)}catch(_){}};
// ödül: haftanın tahmin kralı, bir sonraki haftanın maçında yelek giymez
function yelekMuaf(m){const k=BET.kral;if(!k||!k.wk||!m||!krKs(k).length)return null;const d=parseYmd(String(k.wk).slice(0,10));d.setDate(d.getDate()+7);const w=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");return betMon(m.date)===w?krKs(k):null}
function muafKart(m){if(!isMember()||S.fol)return"";const ks=yelekMuaf(m);if(!ks)return"";if(ks.length>1)return muafKartCo(m,ks);const id=ks[0];const me=id===myPid();const pl=plAll(m);const fn=esc(firstName(nameOf(id)));
  const [t,s]=!pl.length?[me?"Tahmin kralı sensin":fn+" tahmin kralı",me?"Ödülün: bu maçta takımın yelek giymeyecek":"Ödülü: bu maçta takımı yelek giymeyecek"]:pl.includes(id)?[me?"Takımın bu maçta yelek giymiyor":fn+"'in takımı bu maçta yelek giymiyor","Geçen haftanın tahmin kralının ödülü"]:[null,null];if(!t)return"";// kral kadroda değilse haber değil (A4 öneri 7)
  return `<button class="ymf" data-act="kralOpen">${KRL_TAC}<span><b>${t}</b><small>${s}</small></span><i aria-hidden="true">›</i></button>`}
function kralLoad(open){if(tahminYok()){BET.kral=null;return Promise.resolve()}return rpc("bet_kral",{}).then(r=>{if(!r||!r.ok)return;BET.kwks=r.wks||[];BET.kral=r.wk&&P(r.p)?r:null;if(!BET.kral){if(S.tab==="iddia")render(true);return}
  if(!open&&torenAc())return;// tören önce; tahmin kralı penceresi sonraki açılışa kalır
  if(open){S.sheet={type:"kral"};render(true)}else if(S.tab==="iddia"||S.tab==="mac")render(true)}).catch(()=>{})}
// ortak krallar: iki takımdaysalar iki takım da yelek giymez
function muafKartCo(m,ks){const me=ks.includes(myPid());const pl=plAll(m);const nm=esc(ks.map(id=>firstName(nameOf(id))).join(" ve "));
  const sd=[...new Set(ks.filter(id=>pl.includes(id)).map(id=>sideOf(m,id)).filter(Boolean))];
  const [t,s]=!pl.length?[me?"Ortak tahmin kralısın":nm+" ortak tahmin kralı",me?"Ödülün: bu maçta takımın yelek giymeyecek":"Ödül: bu maçta takımları yelek giymeyecek"]
    :sd.length>1?["Bu maçta iki takım da yelek giymiyor","Ortak tahmin krallarının ödülü: "+nm]
    :sd.length===1?[esc(nmOf(m,sd[0]))+" bu maçta yelek giymiyor","Ortak tahmin krallarının ödülü: "+nm]
    :[null,null];if(!t)return"";// krallar kadroda değilse haber değil (A4 öneri 7)
  return `<button class="ymf" data-act="kralOpen">${KRL_TAC}<span><b>${t}</b><small>${s}</small></span><i aria-hidden="true">›</i></button>`}
const KRL_TAC='<svg class="krl-tac" viewBox="0 0 64 40" aria-hidden="true"><path d="M6 34 2 10l16 12L32 3l14 19 16-12-4 24z" fill="#FFD400" stroke="#B8860B" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="3.5" r="3.5" fill="#FF8A5C"/><circle cx="2.5" cy="10" r="2.5" fill="#12C46B"/><circle cx="61.5" cy="10" r="2.5" fill="#12C46B"/></svg>';
// sezonun tahmin kralı (sunucu sezonun bütün tahminleri sonuçlanınca yazar; yalnız unvan)
function skralSon(){const K=(BET.kings||[]).filter(k=>P(k.p));return K[K.length-1]||null}
function skralOf(s){return (BET.kings||[]).find(k=>k.s===s&&P(k.p))||null}
// sezon finali ekranı (A3) için: o sezonun tahmin kralı ya da null (tahminler sonuçlanmadıysa henüz yok)
function betSezonKrali(s){const k=skralOf(+s);return k?{p:k.p,net:k.net,co:(k.co||[]).filter(id=>P(id))}:null}
function skralSeen(){const s=S.sheet&&S.sheet.s;if(s)LS.set("y_skral_"+TID,String(s))}
function skralAuto(){if(!isMember()||S.fol||tahminYok())return;const k=skralSon();if(!k||+LS.get("y_skral_"+TID)>=k.s)return;
  const cur=(BET.tbl&&+BET.tbl.cur)||0;if(cur&&k.s<cur-1){LS.set("y_skral_"+TID,String(k.s));return}
  if(S.sheet||S._route||S.story)return;if(typeof torenAc==="function"&&torenAc())return;// tören önce
  S.sheet={type:"skral",s:k.s};render(true)}
function sheetSKral(){const k=skralOf(S.sheet.s);if(!k)return"";const T=(k.top||[]).filter(r=>P(r.p));const ph=photoOf(k.p);const ks=krKs(k);const co=ks.length>1;const me=ks.includes(myPid());
  const C=["#FFD400","#12C46B","#FF8A5C","#3EC6FF","#A9B8AD"];const cf=Array.from({length:22},(_,i)=>`<i style="left:${(i*37+11)%100}%;background:${C[i%5]};animation-delay:${((i*53)%24)/10}s;animation-duration:${2.6+((i*29)%14)/10}s"></i>`).join("");
  const rest=T.filter(r=>!ks.includes(r.p)).slice(0,2);
  return `<div class="krl tz-krl"><div class="krl-cf" aria-hidden="true">${cf}</div><small class="tz-krl-u">${k.s}. Sezon · Tahmin yarışı</small>
  <div class="tz-krl-av">${KRL_TAC}${zAv(k.p,96)}</div>
  <h2>${esc(krAd(k))}</h2><p class="krl-t">${co?(me?"Sezonun ortak tahmin kralısın!":"Sezonun ortak tahmin kralları"):me?"Sezonun tahmin kralı sensin!":"Sezonun tahmin kralı"}</p>
  <div class="krl-n num">+${fJ(k.net)}<small>sikke sezon kazancı</small></div><p class="krl-o"><b>Ödül</b>Unvan ve rozet</p>${k.n?`<p class="tz-krl-s">${co?"Her biri ":""}${k.n} tahmininden ${k.won} tanesi tuttu</p>`:""}
  ${rest.length?`<ol class="krl-l">${rest.map((r,i)=>`<li><b>${i+1+ks.length}</b><span>${esc(shortName(nameOf(r.p)))}</span><em class="num ${r.net<0?"neg":""}">${r.net>0?"+":""}${fJ(r.net)}</em></li>`).join("")}</ol>`:""}
  <div class="krl-b">${zDug("Tamam","skralOk","","mavi")}</div></div>`}
function sheetKral(){const k=BET.kral;if(!k)return"";const T=(k.top||[]).filter(r=>P(r.p));const w=T.find(r=>r.p===k.p)||{p:k.p,net:k.net,n:0,won:0};const ph=photoOf(w.p);const ks=krKs(k);const co=ks.length>1;const me=ks.includes(myPid());
  const C=["#FFD400","#12C46B","#FF8A5C","#3EC6FF","#A9B8AD"];const cf=Array.from({length:22},(_,i)=>`<i style="left:${(i*37+11)%100}%;background:${C[i%5]};animation-delay:${((i*53)%24)/10}s;animation-duration:${2.6+((i*29)%14)/10}s"></i>`).join("");
  const rest=T.filter(r=>!ks.includes(r.p)).slice(0,2);
  return `<div class="krl tz-krl"><div class="krl-cf" aria-hidden="true">${cf}</div><small class="tz-krl-u">Haftalık tahmin yarışı</small>
  <div class="tz-krl-av">${KRL_TAC}${zAv(w.p,96)}</div>
  <h2>${esc(co?krAd(k):nameOf(w.p))}</h2><p class="krl-t">${co?(me?"Bu haftanın ortak tahmin kralısın!":"Haftanın ortak tahmin kralları"):me?"Bu haftanın tahmin kralı sensin!":"Haftanın tahmin kralı"}</p>
  <div class="krl-n num">+${fJ(k.net)}<small>sikke kazanç${co?" · eşit bitirdiler":""}</small></div><p class="krl-o"><b>Ödül</b>${me?"Gelecek maçta takımın yelek giymiyor":co?"Gelecek maçta takımları yelek giymiyor":"Gelecek maçta takımı yelek giymiyor"}</p>${w.n?`<p class="tz-krl-s">${co?"Her biri ":""}${w.n} tahmininden ${w.won} tanesi tuttu</p>`:""}
  ${rest.length?`<ol class="krl-l">${rest.map((r,i)=>`<li><b>${i+1+ks.length}</b><span>${esc(shortName(nameOf(r.p)))}</span><em class="num ${r.net<0?"neg":""}">${r.net>0?"+":""}${fJ(r.net)}</em></li>`).join("")}</ol>`:""}
  <div class="krl-b">${zDug("Tamam","kralOk","","mavi")}</div></div>`}
function ypThafta(){if(!isMember())return null;const k=BET.kral;if(!k){kralLoad();return null}const L=(k.top||[]).filter(r=>P(r.p)).slice(0,3);if(!L.length)return null;
  const html=ypPost({c:"t",ey:"Haftalık yarış · Tahmin",ti:"Haftanın tahmin kralı",hero:ypPod(L.map(r=>({id:r.p,v:(r.net>0?"+":"")+fJ(r.net),l:"Sikke"}))),pn:`<div class="yp-odl"><b>Ödül</b><span>${krKs(k).length>1?"Takımları gelecek maçta yelek giymiyor":"Takımı gelecek maçta yelek giymiyor"}</span></div>`,ft:"Her hafta 5.000 sikkeyle yeni yarış"});
  return{html,cap:`${krKs(k).length>1?"Haftanın tahmin kralları: "+krAd(k):"Haftanın tahmin kralı: "+nameOf(k.p)} 👑 +${fJ(k.net)} sikke\n${krKs(k).length>1?"Ödül: gelecek maçta takımları yelek giymiyor":"Ödülü: gelecek maçta takımı yelek giymiyor"}\n${L.map((r,i)=>(i+1)+". "+nameOf(r.p)+" "+(r.net>0?"+":"")+fJ(r.net)).join("\n")}\n${HT()} #tahmin`,name:"haftanin-tahmin-krali"}}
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
function betComTick(c){if(c.tmp)return"";const me=myPid(),o=betComOthers();const n=o.filter(i=>betComSaw(i,c)).length;const any=n||Object.keys((BET.com&&BET.com.rd)||{}).some(i=>i!==me&&betComSaw(i,c));const all=o.length>0&&n===o.length;return `<i class="oda-rt${all?" all":""}" role="img" aria-label="${all?"Yazışanların hepsi gördü":any?"Görenler var":"Gönderildi"}">${any?ODA_TK.d:ODA_TK.c}</i>`}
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
function betBenCard(){if(!isMember()||tahminYok())return"";const me=myPid();if(!me)return"";betLoad("tbl");betLoad("feed");const T=BET.tbl;if(!T)return"";
  const W=betRankW(T),R=betRank(T);const wi=W.findIndex(r=>r.p===me),si=R.findIndex(r=>r.p===me);const w=(T.wrows||[]).find(r=>r.p===me);const sr=R[si];
  const t=wi>=0?`Bu hafta ${wi+1}. sıra`:"Bu hafta tahmin yok";const sub=`${w?fJ(w.bal)+" sikke":""}${si>=0?` · sezonda ${si+1}.`:""}`;const net=wi>=0?W[wi].net:null;
  return `<button class="card bben" data-act="tab" data-tab="iddia">${dIcon("bilet","green",26)}<span><b>Tahmin · ${t} ${betBadges(me).map(x=>`<i class="bbg" title="${esc(x[1])}">${x[0]}</i>`).join("")}</b><small>${sub||"ilk tahminini yap, yarışa gir"}</small></span>${net!=null?`<em class="num ${net<0?"neg":net>0?"pos":""}">${net>0?"+":""}${fJ(net)}</em>`:""}</button>`}
// ---- uygulamaya uygun seçim menüsü: telefonun kendi açılır listesi yerine ----
(()=>{let pop=null,src=null,tx=0,ty=0,tsel=null,lastTouch=0;
  const close=()=>{if(!pop)return;pop.remove();pop=null;const s=src;src=null;if(Date.now()-lastTouch<1500)return;/* dokunmatik: odağı seçime geri verme, iOS kendi listesini açıyor */try{s&&s.focus({preventScroll:true})}catch(_){}};
  document.addEventListener("focusin",e=>{if(e.target&&e.target.tagName==="SELECT"&&("ontouchstart"in window)&&!pop)try{e.target.blur()}catch(_){}},true);
  const open=sel=>{if(sel.disabled)return;close();src=sel;
    const box=(sel.closest(".yrsel,.cv-s,.mzsel,.pe-r,label.f")||sel).getBoundingClientRect();
    const opts=[...sel.querySelectorAll("option,optgroup")];
    const html=opts.map(o=>o.tagName==="OPTGROUP"?`<span class="cselg">${esc(o.label)}</span>`:`<button type="button" role="option" aria-selected="${o.selected}" class="${o.selected?"on":""}" data-v="${esc(o.value)}"${o.disabled?" disabled":""}><span>${esc(o.textContent)}</span>${o.selected?'<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>':""}</button>`).join("");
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
  addEventListener("resize",close);document.addEventListener("scroll",e=>{if(pop&&!pop.contains(e.target))close()},true);})();

/* ================= YENİ ARAYÜZ ================= */
/* Yelek · yeni arayüz (Kurgu A · Hafta şeridi)
   Anahtarla açılır: adres sonuna ?yeni=1 (kapatmak için ?yeni=0). Anahtar kapalıyken hiçbir şey değişmez.
   Görünüşü yeni.css'te. */
(function(){try{const q=new URLSearchParams(location.search).get("yeni");if(q==="1")localStorage.setItem("y_yeni","1");else if(q==="0")localStorage.removeItem("y_yeni")}catch(_){}})();
var YN_ON=(()=>{try{return localStorage.getItem("y_yeni")==="1"}catch(_){return false}})();

const ynE=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
var YN_IC={
  pay:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg>',
  zil:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
  her:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="6" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="18" r="2.4"/><circle cx="12" cy="12" r="2.4"/></svg>',
  x:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  suz:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg>',
  ok:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'};

// hangi sekmeler yeni arayüzle çizilir; ok() yanlışsa eski ekran gösterilir
var YN_V={
  mac:{ok:()=>{const h=zAnaHal();return h!=="takip"&&h!=="kartsiz"},v:()=>ynAna()},
  hersey:{ok:()=>!S.fol,v:()=>ynHerSey()},
  lig:{ok:()=>true,v:()=>ynSiralama()},
  gecmis:{ok:()=>!S.view,v:()=>ynFikstur()},
  sezon:{ok:()=>S.f.sezV!=="saha",v:()=>ynIstatistik()},
  kupa:{ok:()=>true,v:()=>ynKupa()},
  kartlar:{ok:()=>true,v:()=>ynKartlar()}};
function ynPick(){if(!YN_V)return null;if(S.tab!=="sezon")S.f.ynSz="";if(S.tab!=="kartlar")S.f.ynKf="";const x=YN_ON&&S.loaded&&!gated()&&YN_V[S.tab];const ok=!!(x&&x.ok());
  document.body.classList.toggle("ynv",ok);{const m=document.querySelector('meta[name="theme-color"]');if(m){if(!m.dataset.y0)m.dataset.y0=m.content;m.content=ok?"#0F1220":m.dataset.y0}}
  return ok?x.v:null}

/* ---- ortak parçalar ---- */
const ynGun=m=>{const d=parseYmd(m.date);return GUNLER[d.getDay()].slice(0,3)+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)};
function ynKalan(ts){const ms=ts-Date.now();if(ms<=0)return"başladı";const g=Math.floor(ms/864e5);if(g>=1)return g+" gün kaldı";const s=Math.floor(ms/36e5);if(s>=1)return s+" saat kaldı";return Math.max(1,Math.floor(ms/6e4))+" dk kaldı"}
const ynUst=()=>ynE((S.settings&&S.settings.group_name)||"Yelek")+" · "+curYr()+". sezon";
function ynBas(ust,t,sag){return `<header class="yn-bas"><div><small>${ust}</small><h1>${t}</h1></div>${sag||""}</header>`}
function ynSezon(){const y=curYr();return fin().filter(m=>(+m.season||1)===y)}
function ynSira(){const F=ynSezon();if(!F.length)return null;const L=ligTable(F,false);const me=myPid();const i=me?L.findIndex(r=>r.id===me):-1;return{L,i,r:i>=0?L[i]:null}}

function ynDock(her){const me=myPid();let oda="";
  if(me&&!S.fol){const mm=openMatch()||lastFinM();const d=mm&&ODA.d[mm.id];if(mm)odaLoad(mm.id);const ok=!!(d&&(d.open||d.after));const un=ok?odaUnread(mm.id):0;
    oda=ok?`<button class="yn-pil" data-act="odaOpen" data-id="${ynE(mm.id)}">Oda${un?`<span class="yn-say">${un>9?"9+":un}</span>`:""}</button>`
          :`<button class="yn-pil yn-pasif" aria-disabled="true" title="Kadro açıklanınca açılır">Oda</button>`}
  else oda=`<span class="yn-pil-bos"></span>`;
  const mid=her?`<button class="yn-mid yn-mid-on" data-act="tab" data-tab="mac" aria-label="Kapat">${YN_IC.x}</button>`
               :`<button class="yn-mid" data-act="tab" data-tab="hersey" aria-label="Her şey">${YN_IC.her}</button>`;
  const kart=me?`<button class="yn-pil yn-kart" data-act="open" data-id="${ynE(me)}">Kartım<span class="yn-rt num">${Math.round(ovrOf(me))}</span></button>`
                :`<button class="yn-pil" data-act="tab" data-tab="ben">Ben</button>`;
  return `<nav class="yn-dock" aria-label="Ana menü">${oda}${mid}${kart}</nav>`}

/* ---- Ana: hafta şeridi ---- */
function ynHafta(){const L=sLen();const F=ynSezon();const om=openMatch();const cur=Math.min(L,F.length+(om||!F.length?1:0))||1;
  const b=[];for(let i=1;i<=L;i++){const m=i<=F.length?F[i-1]:(i===F.length+1&&om?om:null);const on=i===cur;
    const at=m?` data-act="viewm" data-id="${ynE(m.id)}"`:' aria-disabled="true" tabindex="-1"';
    b.push(`<button class="yn-wk${on?" on":i<cur?" gecti":""}"${at} aria-label="${i}. hafta${on?", bu hafta":""}"${on?' aria-current="true"':""}>${i}</button>`)}
  return{cur,h:`<div class="yn-hafta" style="--n:${L}">${b.join("")}</div>`}}
const ynAdim=(nok,ic)=>`<div class="yn-adim"><span class="yn-nok ${nok}" aria-hidden="true"></span>${ic}</div>`;
function ynAna(){const me=myPid();const {cur,h:hafta}=ynHafta();const om=openMatch(),lm=lastFinM();const T=[];
  // geçen maç (bitti ve notlar çıktı)
  if(lm&&!lm.archived&&(+lm.season||1)===curYr()){const sa=+lm.score_a||0,sb=+lm.score_b||0;const r=me&&S.mInfo[lm.id]&&S.mInfo[lm.id].pts[me];
    T.push(ynAdim("",`<button class="yn-sat" data-act="viewm" data-id="${ynE(lm.id)}"><span><small>${ynE(ynGun(lm))} · bitti</small><b>${ynE(nmOf(lm,"A"))} ${sa} – ${sb} ${ynE(nmOf(lm,"B"))}</b></span>${r&&isFinite(r.pts)?`<span class="yn-sag">notun <b class="num">${fN(r.pts)}</b></span>`:""}</button>`))}
  // oylaması süren ya da notları beklenen maç
  if(om&&om.state==="bitti"){const sa=+om.score_a||0,sb=+om.score_b||0;const vs=S.vst[om.id];vsLoad(om.id);const pl=plAll(om).filter(id=>P(id)&&!P(id).guest);const n=vs&&vs.n||0;
    T.push(ynAdim("",`<button class="yn-sat" data-act="viewm" data-id="${ynE(om.id)}"><span><small>${ynE(ynGun(om))} · ${vOpen(om)?"oylama sürüyor":"notlar bekleniyor"}</small><b>${ynE(nmOf(om,"A"))} ${sa} – ${sb} ${ynE(nmOf(om,"B"))}</b></span>${vOpen(om)?`<span class="yn-sag num">${n} / ${pl.length}</span>`:""}</button>`))}
  // puan durumu
  const sr=ynSira();if(sr){let sag;if(sr.r)sag=`${sr.r.p} puan · <b>${sr.i===0?"lidersin":(sr.i+1)+". sıradasın"}</b>`;else{const t=sr.L[0];sag=`lider <b>${ynE(shortName(nameOf(t.id)))}</b> · ${t.p} puan`}
    T.push(ynAdim("",`<button class="yn-sat yn-sat-k" data-act="tab" data-tab="lig"><b>Puan durumu</b><span class="yn-sag">${sag}</span></button>`))}
  // sıra sende
  const O=zSiraIsler();if(O.length){const x=O[0];const dl={oy:"Oy ver",du:"Cevapla",yo:"Yönet"}[x.k]||"Aç";
    T.push(ynAdim("simdi",`<section class="yn-sira"><small>ŞİMDİ · SIRA SENDE</small><b>${x.t}</b><div class="yn-dg"><button class="yn-d yn-d-koyu" data-act="${x.act}"${x.at}>${dl}</button>${O.length>1?`<button class="yn-d yn-d-cizgi" data-act="zSiraListe">${O.length-1} iş daha</button>`:""}</div></section>`))}
  // sıradaki maç
  if(om&&om.state!=="bitti"){const d=parseYmd(om.date);const cx=cupOfM(om);const ust=[cx?"Kupa "+CUP_RN[cx.n.r]:"",GUNLER[d.getDay()]+" "+String(om.time||"21:00").slice(0,5)].filter(Boolean).join(" · ");
    if(om.state==="kayit")T.push(ynAdim("sira",`<section class="yn-mac"><div class="yn-mac-u"><span>${ynE(ust)}</span><span>${ynKalan(matchTs(om))}</span></div><h2>Kadro kuruluyor</h2></section>`));
    else{const sd=me&&sideOf(om,me);const e=sd&&(epIn(om,me)||eposOf(P(me)));const yer=sd?ynE(nmOf(om,sd))+(e&&EPOS[e]?" · "+ynE(EPOS[e][1]):""):"";
      const tah=!S.fol&&!tahminYok()?`<button class="yn-d yn-d-gri" data-act="tab" data-tab="iddia">Tahmin yap</button>`:"";
      T.push(ynAdim("sira",`<section class="yn-mac"><div class="yn-mac-u"><span>${ynE(ust)}</span><span>${ynKalan(matchTs(om))}</span></div><h2>${ynE(nmOf(om,"A"))}<br>${ynE(nmOf(om,"B"))}</h2>${yer?`<p>${yer}</p>`:""}<div class="yn-dg"><button class="yn-d yn-d-ana" data-act="viewm" data-id="${ynE(om.id)}">Kadroları gör</button>${tah}</div></section>`))}
    T.push(ynAdim("bos",`<div class="yn-sonra">Oylama · maçtan sonra</div>`))}
  if(!om&&!(O.length))T.push(ynAdim("bos",`<div class="yn-sonra">Sıradaki maç bekleniyor</div>`));
  const pay=canPM()?`<button class="yn-yuv" data-act="pmOpen" aria-label="Paylaş">${YN_IC.pay}</button>`:"";
  return `<div class="yn">${ynBas(ynUst(),cur+". hafta",pay)}${hafta}<div class="yn-zaman">${T.join("")}</div>${ynDock(false)}</div>`}


/* ---- yeni arayüz: ortak alt sayfa parçaları ---- */
const YN_SIL='<svg class="yn-sil" aria-hidden="true" viewBox="0 0 40 40"><circle cx="20" cy="15" r="7"/><path d="M5 42c0-9 6.5-15 15-15s15 6 15 15z"/></svg>';
const YN_GERI='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
function ynFoto(id,cls){const x=id?photoOf(id):"";return `<span class="yn-foto ${cls||""}${id&&id===myPid()?" ben":""}">${x?`<img src="${esc(x)}" alt="" loading="lazy">`:YN_SIL}</span>`}
// alt sayfa başlığı: geri, iki satır başlık, sağda düğme
function ynUstBar(ust,t,sag,geri){return `<header class="yn-ub"><button class="yn-yuv" ${geri||'data-act="tab" data-tab="hersey"'} aria-label="Geri">${YN_GERI}</button><div><small>${ust||""}</small><h1>${t}</h1></div>${sag||'<span class="yn-yuv-bos"></span>'}</header>`}
const ynPayBtn=()=>canPM()?`<button class="yn-yuv" data-act="pmOpen" aria-label="Paylaş">${YN_IC.pay}</button>`:"";
function ynSekme(L,on,aria){return `<nav class="yn-sek" aria-label="${aria}">${L.map(([k,t,at])=>`<button ${at} ${k===on?'aria-current="page" class="on"':""}>${t}</button>`).join("")}</nav>`}
const ynEtiket=(t)=>`<h3 class="yn-et">${t}</h3>`;
const ynHap=(L,on,k)=>`<div class="yn-hap" role="tablist">${L.map(([v,t])=>`<button role="tab" aria-selected="${v===on}" class="${v===on?"on":""}" data-act="yn" data-k="${k}" data-v="${esc(v)}">${t}</button>`).join("")}</div>`;
function ynSatirO(i,id,alt,deger,cls){const p=P(id);return `<button class="yn-os ${cls||""}${id===myPid()?" ben":""}" data-act="open" data-id="${esc(id)}"><span class="yn-os-k num">${i}</span>${ynFoto(id)}<span class="yn-os-n"><b>${id===myPid()?"Sen":esc(shortName(p?p.name:"?"))}</b>${alt?`<small>${alt}</small>`:""}</span><b class="yn-os-v num">${deger}</b></button>`}

/* ---- Sezon grubu: Sıralama · Fikstür · İstatistik · Kupa ---- */
function ynSezonBas(on){const y=selYr();const F=fin().filter(inYr);const L=y==="all"?0:sLenOf(y);
  const ust=esc((S.settings&&S.settings.group_name)||"Yelek")+(y==="all"?" · tüm zamanlar":` · ${L} haftanın ${Math.min(F.length,L)}${F.length===1||F.length===5||F.length===8||F.length===11?"'i":F.length===3||F.length===4?"'ü":F.length===6||F.length===9?"'u":F.length===2||F.length===7||F.length===12?"'si":F.length===10?"'u":"'ı"}`);
  const SZ=seasonsAll();const yrs=SZ.length>1?`<div class="yn-hap">${[...SZ.map(n=>[String(n),n+". sezon"]),["all","Tümü"]].map(([v,t])=>`<button class="${v===String(y)?"on":""}" aria-pressed="${v===String(y)}" data-act="yrSet" data-v="${v}">${t}</button>`).join("")}</div>`:"";
  const T=[["lig","Sıralama",'data-act="tab" data-tab="lig"'],["gecmis","Fikstür",'data-act="tab" data-tab="gecmis"'],["sezon","İstatistik",'data-act="tab" data-tab="sezon"'],["kupa","Kupa",'data-act="tab" data-tab="kupa"']];
  return ynUstBar(ust,y==="all"?"Tüm zamanlar":y+". sezon",ynPayBtn())+ynSekme(T,on,"Sezon")+yrs}
function ynSiralama(){const F=fin().filter(inYr);const Z=bosSez(F);const L=Z?asList().map(p=>({id:p.id,G:0,B:0,M:0,f:[],n:0,p:0,av:0,z:1})):ligTable(F,false,true);
  let h=`<div class="yn">${ynSezonBas("lig")}`;
  if(!L.length){h+=`<div class="yn-bos">Henüz biten maç yok</div></div>`;return h}
  const R=L.filter(o=>!o.yd&&!o.dis),D=L.filter(o=>o.dis&&!o.yd),Y=L.filter(o=>o.yd);
  const fr=f=>`<span class="yn-form" aria-hidden="true">${[0,1,2,3,4].map(i=>{const r=f.slice(-5)[i];return `<i class="${r||""}"></i>`}).join("")}</span>`;
  const row=(o,i,yd)=>{const p=P(o.id);if(!p)return"";return `<button class="yn-tr${o.id===myPid()?" ben":""}${yd?" yd":""}" data-act="open" data-id="${esc(o.id)}" aria-label="${esc(p.name)}: ${yd?"sıralama dışı":(i+1)+". sıra"}, ${o.n} maç, ${o.G} galibiyet, ${o.B} beraberlik, ${o.M} mağlubiyet, averaj ${o.av}, ${o.p} puan"><span class="num">${yd||o.z?"":i+1}</span><b>${o.id===myPid()?"Sen":esc(shortName(p.name))}</b><span class="num">${o.n}</span><span class="num">${o.G}</span><span class="num">${o.B}</span><span class="num">${o.M}</span><span class="num">${o.av>0?"+":""}${o.av}</span><b class="num">${o.p}</b>${fr(o.f||[])}</button>`};
  h+=`<section class="yn-tablo"><div class="yn-th"><span>#</span><span>OYUNCU</span><span>O</span><span>G</span><span>B</span><span>M</span><span>AV</span><span>P</span><span>FORM</span></div>${R.map((o,i)=>row(o,i)).join("")}`;
  if(D.length)h+=`<div class="yn-tsep">Sıralama dışı · en az ${REG_MIN} maç</div>`+D.map(o=>row(o,0,1)).join("");
  if(Y.length)h+=`<div class="yn-tsep">Yedekler</div>`+Y.map(o=>row(o,0,1)).join("");
  return h+`</section>${ynDock(false)}</div>`}
function ynFikstur(){const y=selYr();let h=`<div class="yn">${ynSezonBas("gecmis")}`;const me=myPid();
  const F=fin().filter(inYr);const om=openMatch();const omIn=om&&(y==="all"||yrOf(om)===y);const L=y==="all"?F.length:Math.max(sLenOf(y),F.length+(omIn?1:0));
  const it=[];F.forEach((m,i)=>it.push({w:i+1,m,k:"bitti"}));if(omIn)it.push({w:F.length+1,m:om,k:om.state==="bitti"?"oy":"sira"});
  const base=omIn?om:F[F.length-1];const bw=omIn?F.length+1:F.length;
  for(let w=it.length+1;w<=L;w++){let d=null;if(base){d=parseYmd(base.date);d.setDate(d.getDate()+7*(w-bw))}it.push({w,d,k:"gel"})}
  if(!it.length){h+=`<div class="yn-bos">Henüz maç yok</div>`}
  const gun=d=>GUNLER[d.getDay()].slice(0,3)+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3);
  h+=`<div class="yn-zaman yn-fik">`+it.map(x=>{if(x.k==="gel")return ynAdim("bos",`<div class="yn-gel"><b>${x.w}. hafta</b>${x.d?" · "+gun(x.d):""}</div>`);
    const m=x.m,sa=+m.score_a||0,sb=+m.score_b||0;const cx=cupOfM(m);const et=cx?`<em class="yn-kupa-et">Kupa · ${esc(CUP_RN[cx.n.r].toLocaleLowerCase("tr"))}</em>`:"";
    if(x.k==="sira"){const tah=!S.fol&&!tahminYok()?`<button class="yn-d yn-d-gri" data-act="tab" data-tab="iddia">Tahmin yap</button>`:"";
      return ynAdim("sira",`<section class="yn-mac yn-mac-k"><div class="yn-mac-u"><span>${x.w}. hafta · ${esc(GUNLER[parseYmd(m.date).getDay()])} ${esc(String(m.time||"21:00").slice(0,5))}</span><span>${ynKalan(matchTs(m))}</span></div><h2>${esc(nmOf(m,"A"))} – ${esc(nmOf(m,"B"))}</h2>${et}<div class="yn-dg">${m.state==="kayit"?"":`<button class="yn-d yn-d-ana" data-act="viewm" data-id="${esc(m.id)}">Kadroları gör</button>`}${tah}</div></section>`)}
    const r=me&&S.mInfo[m.id]&&S.mInfo[m.id].pts&&S.mInfo[m.id].pts[me];
    return ynAdim("",`<button class="yn-sat" data-act="viewm" data-id="${esc(m.id)}"><span><small>${x.w}. hafta · ${esc(ynGun(m))}${x.k==="oy"?" · oylama sürüyor":""}</small><b>${esc(nmOf(m,"A"))} ${sa} – ${sb} ${esc(nmOf(m,"B"))}</b>${et}</span>${r&&isFinite(r.pts)?`<span class="yn-sag">notun <b class="num">${fN(r.pts)}</b></span>`:""}</button>`)}).join("")+`</div>`;
  return h+ynDock(false)+`</div>`}

/* İstatistik: gol, asist, sezonun oyuncusu, mevki yarışı */
function ynYs(F){const ys={};for(const m of F){const inf=S.mInfo[m.id];if(!inf)continue;for(const[id,r]of Object.entries(inf.pts||{})){if(!r)continue;const y=ys[id]||(ys[id]={g:0,a:0,n:0});y.n++;y.g+=r.g||0;y.a+=r.a||0}}return ys}
function ynKral(F,k){const ys=ynYs(F);return S.players.filter(p=>!p.guest&&ys[p.id]&&ys[p.id][k]>0).sort((a,b)=>ys[b.id][k]-ys[a.id][k]||ys[a.id].n-ys[b.id].n||a.name.localeCompare(b.name,"tr")).map(p=>({id:p.id,v:ys[p.id][k],n:ys[p.id].n,ok:odulOk(p.id)}))}
function ynIstatistik(){const F=fin().filter(inYr);const sz=S.f.ynSz||"";if(sz)return ynIstAlt(F,sz);let h=`<div class="yn">${ynSezonBas("sezon")}`;
  if(!F.length){return h+`<div class="yn-bos">${bosSez(F)?selYr()+". sezon başladı":"Henüz biten maç yok"}</div>${ynDock(false)}</div>`}
  const G=ynKral(F,"g").filter(o=>o.ok)[0],A=ynKral(F,"a").filter(o=>o.ok)[0];const M=yelekAll(F).filter(o=>ypMv(o))[0];
  const tile=(t,o,v,renk,k)=>`<button class="yn-kt yn-kt-${renk}" data-act="yn" data-k="ynSz" data-v="${k}"><small>${t}</small><b class="num">${o?v:"–"}</b>${o?ynFoto(o.id,"yn-kt-f"):""}<span class="yn-kt-n">${o?esc(shortName(nameOf(o.id))):""}</span></button>`;
  h+=`<div class="yn-ktg">${tile("Gol kralı",G,G&&G.v,"mor","gol")}${tile("Asist kralı",A,A&&A.v,"yesil","asist")}${tile("Sezonun oyuncusu",M,M&&ypAV(M),"turuncu","yelek")}</div>`;
  const YR=yelekRace(F);const MV=["KL","DF","OS","FV"].map(k=>{const o=(YR[k]||[]).find(o=>ypAday(YR,o));return o?{k,o}:null}).filter(Boolean);
  if(MV.length){h+=ynEtiket("MEVKİ YARIŞI")+MV.map(({k,o})=>`<button class="yn-mv" data-act="yn" data-k="ynSz" data-v="mevki" data-k2="prOpen" data-v2="${k}">${ynFoto(o.id)}<span><small>${esc((YR.c?GRP_MAC[k]:POS_AW.find(x=>x[0]===k)[3]).toLocaleUpperCase("tr"))}</small><b>${esc(shortName(nameOf(o.id)))}</b></span><b class="num">${fP(ypVal(YR,o))}</b></button>`).join("")}
  return h+ynDock(false)+`</div>`}
function ynIstAlt(F,sz){const geri='data-act="yn" data-k="ynSz" data-v=""';let h,L=[],hero=null;const y=selYr();const ust=(y==="all"?"Tüm zamanlar":y+". sezon")+" · İstatistik";
  if(sz==="mevki"){const YR=yelekRace(F);const K=["KL","DF","OS","FV"].filter(k=>(YR[k]||[]).length);const on=K.includes(S.f.prOpen)?S.f.prOpen:K[0];
    h=`<div class="yn">${ynUstBar(ust,"Mevki yarışı",ynPayBtn(),geri)}`+(K.length?ynHap(K.map(k=>[k,YR.c?GRP_MAC[k]:POS_AW.find(x=>x[0]===k)[3]]),on,"prOpen"):"");
    const Q=on?YR[on]:[];const ad=Q.filter(o=>ypAday(YR,o)),dis=Q.filter(o=>!ypAday(YR,o));
    if(ad[0])hero={o:ad[0],et:(YR.c?GRP_MAC[on]:POS_AW.find(x=>x[0]===on)[3]).toLocaleUpperCase("tr")+" · 1. SIRADA",v:fP(ypVal(YR,ad[0])),alt:(YR.c?"not ortalaması · ":"")+ad[0].n+" maç"};
    L=[...ad.slice(1).map((o,i)=>({id:o.id,r:i+2,v:fP(ypVal(YR,o)),alt:o.n+" maç"})),...dis.map(o=>({id:o.id,r:"",v:fP(ypVal(YR,o)),alt:o.ust?GRP_MAC[o.ust]+" yarışında":regMsg(F,o.n),yd:1}))]}
  else if(sz==="yelek"){h=`<div class="yn">${ynUstBar(ust,"Sezonun oyuncusu",ynPayBtn(),geri)}`;const A=yelekAll(F).filter(o=>o.c?o.n>0:o.tot>0);const ad=A.filter(o=>ypMv(o)),dis=A.filter(o=>!ypMv(o));
    if(ad[0])hero={o:ad[0],et:"1. SIRADA",v:ypAV(ad[0]),alt:esc(CG_AD[cardGrp(P(ad[0].id))]||"")+" · "+ad[0].n+" maç"};
    L=[...ad.slice(1).map((o,i)=>({id:o.id,r:i+2,v:ypAV(o),alt:esc(CG_AD[cardGrp(P(o.id))]||"")})),...dis.map(o=>({id:o.id,r:"",v:ypAV(o),alt:odulOk(o.id)?regMsg(F,o.n):"yedek",yd:1}))]}
  else{const k=sz==="asist"?"a":"g";h=`<div class="yn">${ynUstBar(ust,k==="g"?"Gol kralı":"Asist kralı",ynPayBtn(),geri)}`;const A=ynKral(F,k);const ad=A.filter(o=>o.ok),dis=A.filter(o=>!o.ok);
    if(ad[0])hero={o:ad[0],et:"1. SIRADA",v:ad[0].v,alt:ad[0].n+" maçta"};let rk=1,pv=ad[0]&&ad[0].v;
    L=[...ad.slice(1).map((o,i)=>{if(o.v!==pv){rk=i+2;pv=o.v}return{id:o.id,r:rk,v:o.v,alt:o.n+" maç"}}),...dis.map(o=>({id:o.id,r:"",v:o.v,alt:"yedek",yd:1}))]}
  if(hero)h+=`<button class="yn-hero" data-act="open" data-id="${esc(hero.o.id)}"><span class="yn-hero-y"><small>${hero.et}</small><b class="num">${hero.v}</b><em>${hero.o.id===myPid()?"Sen":esc(shortName(nameOf(hero.o.id)))}</em><span>${hero.alt}</span></span>${ynFoto(hero.o.id,"yn-hero-f")}</button>`;
  else h+=`<div class="yn-bos">Henüz aday yok</div>`;
  h+=`<div class="yn-ol">${L.map(x=>ynSatirO(x.r,x.id,x.alt,x.v,x.yd?"yd":"")).join("")}</div>`;
  return h+ynDock(false)+`</div>`}

/* Kupa */
function ynKupa(){let h=`<div class="yn">${ynSezonBas("kupa")}`;const c=CUP();
  if(!c)return h+`<div class="yn-bos">${curYr()<2?"Yelek Kupası 2. sezonla başlar":"Kura henüz çekilmedi"}</div>${S.admin&&curYr()>=2?`<div class="yn-dg yn-orta"><button class="yn-d yn-d-ana" data-act="cupKura">${S.f.cupKuraOk?"Emin misin? Kurayı çek":"Kurayı çek"}</button></div>`:""}${ynDock(false)}</div>`;
  h+=cupPenKart(c);const me=myPid();const tk=id=>id===me?"Sen":esc(cupTakim(id).replace(/ Takımı$/," T."));
  const cur=Object.keys(c.res).find(id=>{const m=cupMatch(c,id);return m&&m.state!=="bitti"});const nx=cupNext(c);const heroId=cur||(nx&&nx.id);const sp=cupWin(c,"f");
  if(sp){const fm=cupMatch(c,"f");const g=cupSz(c.season);h+=`<button class="yn-hero yn-hero-altin" data-act="open" data-id="${esc(sp)}"><span class="yn-hero-y"><small>KUPA ŞAMPİYONU · ${c.season}. SEZON</small><em>${esc(shortName(nameOf(sp)))}</em><span>${fm?"Final "+esc(fmtShort(fm.date))+(g&&g.sk?" · "+cupSkor(g):"")+(c.res.f&&c.res.f.pen?" · pen.":""):""}</span></span>${ynFoto(sp,"yn-hero-f")}</button>`}
  else h+=`<div class="yn-kb"><h2>Yelek Kupası</h2><small>Berabere biterse penaltılar</small></div>`;
  const tr0=heroId?cupN(c,heroId).r:sp?4:1;const tr=String(S.f.kupaTur||tr0);
  h+=ynHap([["1","1. tur"],["2","2. tur"],["3","Yarı final"],["4","Final"]],tr,"kupaTur");
  const box=id=>{const n=cupN(c,id),m=cupMatch(c,id),r=c.res[id]||{};const wk=cupWinK(c,id);const mine=me&&(cupSide(c,n,"a")===me||cupSide(c,n,"b")===me);
    const sc=k=>{if(!m||m.state!=="bitti"||m.score_a==null)return"";const sa=r.sa||"A";return `<em class="num">${(k==="a")===(sa==="A")?+m.score_a:+m.score_b}</em>`};
    const row=k=>{const p=cupSide(c,n,k);return `<span class="yn-km-t${wk===k?" w":wk?" l":""}"><i>${p?tk(p):cupGalibi(c,(n[k]||{}).w)}</i>${sc(k)}</span>`};
    const ft=(r.hk?"Hükmen":r.pen?"Penaltılar":"")||(m&&m.state==="bitti"?"":esc(cupWkEt(c,id)));
    return `<div class="yn-km${mine?" ben":""}${id===heroId?" on":""}">${row("a")}${row("b")}${ft?`<small>${ft}</small>`:""}</div>`};
  let g=c.order.filter(id=>cupN(c,id).r===+tr).map(box).join("");
  if(tr==="2"&&c.bye){const bw=cupWin(c,c.bye);g+=`<div class="yn-km"><span class="yn-km-t"><i>${bw?tk(bw):cupGalibi(c,c.bye)}</i></span><small>Bay · yarı finalde</small></div>`}
  h+=`<div class="yn-kg${tr==="4"?" f":""}">${g}</div>`;
  if(S.admin&&cur){const m=cupMatch(c,cur);const e=m&&m.state!=="bitti"?cupErtBtn(c,cur,cupEksik(m)):"";if(e)h+=`<div class="zkert">${e}</div>`}
  if(me&&!sp){const mid=c.order.find(id=>{if(cupWinK(c,id)||(c.res[id]&&c.res[id].hk))return false;const n=cupN(c,id);return cupSide(c,n,"a")===me||cupSide(c,n,"b")===me});
    if(mid){const n=cupN(c,mid),m=cupMatch(c,mid);const t=m?m.date:cupWkTarih(c,mid);const d=t?parseYmd(t):null;const ot=cupSide(c,n,cupSide(c,n,"a")===me?"b":"a");
      h+=ynEtiket("SENİN EŞLEŞMEN")+`<div class="yn-vs">${ynFoto(me)}<span><small>${d?esc(GUNLER[d.getDay()].slice(0,3)+" "+d.getDate()+" "+AYLAR[d.getMonth()].slice(0,3)):(c.order.indexOf(mid)+1)+". hafta"}${m&&m.time?" · "+esc(String(m.time).slice(0,5)):""} · ${esc(CUP_RN[n.r])}</small><b>VS</b></span>${ot?ynFoto(ot):YN_SIL}<em>Sen</em><em>${ot?tk(ot):"?"}</em></div>`}}
  {const G={};for(const id of c.order){const m=cupMatch(c,id);const inf=m&&m.state==="bitti"&&S.mInfo[m.id];if(!inf)continue;for(const[pid,r]of Object.entries(inf.pts||{}))if(r&&r.g&&odulOk(pid))G[pid]=(G[pid]||0)+r.g}
    const E=Object.entries(G).sort((x,y)=>y[1]-x[1]);if(E.length)h+=`<button class="yn-sat yn-sat-k yn-mt" data-act="open" data-id="${esc(E[0][0])}"><b>Kupa krallığı</b><span class="yn-sag">${esc(shortName(nameOf(E[0][0])))} · <b>${E[0][1]} gol</b></span></button>`}
  return h+ynDock(false)+`</div>`}


/* ---- Kartlar: liste, filtre paneli ---- */
function ynKartlar(){const ps=kartListe();const sort=S.f.sort||"ovr";const SL={ovr:"reytinge göre",son:"son maça göre",sona:"son maça göre",isim:"ada göre",mv:"değere göre",form:"forma göre"};
  const flt=!!(S.filter&&!["all","as","yedek"].includes(S.filter))||(S.f.sq&&S.f.sq!=="as")||sort!=="ovr";
  let h=`<div class="yn">${ynUstBar(ps.length+" oyuncu · "+(SL[sort]||""),"Kartlar",`<button class="yn-yuv" data-act="yn" data-k="ynKf" data-v="1" aria-label="Süz ve sırala">${YN_IC.suz}${flt?'<span class="yn-nokta"></span>':""}</button>`)}`;
  if(S.admin&&S.f.sqMode){const nAs=S.players.filter(p=>!p.yedek).length,nYd=S.players.length-nAs;
    h+=`<div class="yn-sqb"><span><b>As / yedek seçiliyor</b><small>${nAs} as · ${nYd} yedek</small></span><button class="yn-d yn-d-ana" data-act="sqMode">Bitti</button></div>`+ps.map(p=>`<div class="yn-sq">${ynFoto(p.id)}<b>${esc(shortName(p.name))}</b><div class="yn-sq-t" role="group" aria-label="${esc(p.name)} kadro"><button data-act="setSq" data-id="${esc(p.id)}" data-v="" class="${p.yedek?"":"on"}" aria-pressed="${!p.yedek}">As</button><button data-act="setSq" data-id="${esc(p.id)}" data-v="1" class="${p.yedek?"on":""}" aria-pressed="${!!p.yedek}">Yedek</button></div></div>`).join("");
    return h+ynDock(false)+`</div>`}
  h+=`<div class="yn-ol yn-kl">${ps.map((p,i)=>{const o=ovrOf(p.id);const st=stOf(p);const x=STATUS[st];const alt=[p.yedek?"Yedek":"",st!=="hazir"&&x?x.label:"",sort==="mv"?fM(mvOf(p.id)):""].filter(Boolean).join(" · ");
    return ynSatirO(i+1,p.id,esc(alt),o,(UNAVAIL.includes(st)?"yd ":"")+"yn-os-b")}).join("")}</div>`;
  if(S.f.ynKf){const fv=!S.filter||["as","yedek"].includes(S.filter)?"all":S.filter;const sq=S.f.sq||"as";
    const ch=(L,on,act,k)=>`<div class="yn-cip">${L.map(([v,t])=>`<button class="${v===on?"on":""}" aria-pressed="${v===on}" data-act="${act}" data-v="${v}"${k?` data-k="${k}"`:""}>${t}</button>`).join("")}</div>`;
    h+=`<div class="yn-perde" data-act="yn" data-k="ynKf" data-v=""></div><section class="yn-panel" role="dialog" aria-label="Süz ve sırala"><span class="yn-tut" aria-hidden="true"></span>
      ${ynEtiket("MEVKİ")}${ch([["all","Hepsi"],["Kaleci","Kaleci"],["Defans","Savunma"],["Orta saha","Oyun kurucu"],["Forvet","Hücum"]],fv,"filter")}
      ${ynEtiket("SIRALA")}${ch([["ovr","Reyting"],[sort==="son"?"sona":"son","Son maç"],["isim","Ad"],["mv","Değer"],["form","Form"]],sort==="sona"?"son":sort,"ksort").replace('data-v="sona" class=""','data-v="sona" class="on"')}
      ${ynEtiket("KADRO")}${ch([["as","As"],["yedek","Yedek"],["all","Tümü"]],sq,"sqf")}
      ${S.admin?ynEtiket("YÖNETİCİ")+`<button class="yn-her-s yn-her-k" data-act="sqMode"><span>As / Yedek seç</span><small>${YN_IC.ok}</small></button><button class="yn-her-s yn-her-k" data-act="addSheet"><span>Oyuncu ekle</span><small>${YN_IC.ok}</small></button>${S.all.some(p=>p.archived&&!p.guest)?`<button class="yn-her-s yn-her-k" data-act="archList"><span>Çıkarılan oyuncular</span><small>${YN_IC.ok}</small></button>`:""}`:""}
      <button class="yn-buyuk" data-act="yn" data-k="ynKf" data-v="">Uygula</button></section>`}
  return h+ynDock(false)+`</div>`}

/* ---- Oyuncu kartı (pencere, tam ekran) ---- */
const YN_FX={alt:"yn-fx-alt",yes:"yn-fx-yes",gum:"yn-fx-gum",bro:"yn-fx-bro"};
function ynKart(){const p=P(S.sheet.id);if(!p)return"";const s=S.stats[p.id]||{};const ben=p.id===myPid();const o=ovrOf(p.id);const sev=fcSev(o);const st=stOf(p);const x=STATUS[st];
  const m=mvInfo(p.id)||{v:0};const d=m.prev!=null?Math.round((m.v-m.prev)*10)/10:0;
  const H=(s.hist||[]).filter(h=>h.kind==="oynadi"&&h.r);const y=curYr();const Hs=H.filter(h=>yrOf(h.m)===y);const L=Hs.length?Hs:H;const N=L.filter(h=>h.r.pts!=null);
  const g=L.reduce((t,h)=>t+(h.r.g||0),0),a=L.reduce((t,h)=>t+(h.r.a||0),0);
  let h=ynUstBar(esc([EPOS[eposOf(p)]?EPOS[eposOf(p)][1]:"",(S.settings&&S.settings.group_name)||""].filter(Boolean).join(" · ")),ben?"Kartım":esc(shortName(p.name)),ynPayBtn(),'data-act="close"');
  h+=`<section class="yn-oyk ${YN_FX[sev]}"><div class="yn-kart-u"><span><b class="num">${o}</b><small>${esc(eposOf(p))} · ${esc(FX_AD[sev]||"")}</small></span><span class="yn-kart-d"><small>Değer</small><b class="num">${fN1(m.v)} M€</b>${d?`<em class="${d>0?"up":"dn"}">${d>0?"▲":"▼"} ${fN1(Math.abs(d))}</em>`:""}</span></div>${ynFoto(p.id,"yn-kart-f")}
    <div class="yn-kart-o">${fcOzl(p.id).map(([l,v])=>`<span><b class="num">${v}</b><small>${esc(l)}</small></span>`).join("")}</div></section>`;
  h+=`<div class="yn-dort">${[[L.length,"Maç"],[g,"Gol"],[a,"Asist"],[N.length?fN(N.reduce((t,h)=>t+h.r.pts,0)/N.length):"–","Ort. not"]].map(([v,l])=>`<span><b class="num">${v}</b><small>${l}</small></span>`).join("")}</div>`;
  if(st!=="hazir"||(S.admin&&!ben)){const canSt=S.admin&&p.id!==myPid();h+=`<button class="yn-sat yn-sat-k yn-mt" ${canSt?'data-act="stOpen"':'aria-disabled="true"'}><b>Durum</b><span class="yn-sag"><b>${esc(x.label)}</b>${p.status&&p.status.until&&st!=="hazir"?" · "+esc(fmtShort(p.status.until)):""}</span></button>`;
    if(canSt&&S.f.stOpen){const sf=S.f.st||(S.f.st={type:st,until:p.status?.until||"",note:p.status?.note||""});
      h+=`<div class="yn-cip yn-mt">${Object.entries(STATUS).map(([k,v])=>`<button data-act="stType" data-v="${k}" class="${sf.type===k?"on":""}" aria-pressed="${sf.type===k}">${esc(v.label)}</button>`).join("")}</div>${sf.type!=="hazir"?`<div class="yn-iki"><label class="yn-alan"><span>Tahmini dönüş</span><input type="date" data-bind="st.until" value="${esc(sf.until)}"></label><label class="yn-alan"><span>Not</span><input type="text" maxlength="60" data-bind="st.note" value="${esc(sf.note)}" placeholder="Örn. ayak bileği"></label></div>`:""}<button class="yn-buyuk yn-mt" data-act="saveStatus">Kaydet</button>`}}
  const SM=(s.hist||[]).filter(h=>h.kind==="oynadi"&&h.r).slice(-5).reverse();
  if(SM.length)h+=ynEtiket("SON MAÇLAR")+SM.map(x=>{const mm=x.m;const A=plOf(mm,"A").includes(p.id);const us=A?mm.score_a:mm.score_b,th=A?mm.score_b:mm.score_a;const res={G:"Galibiyet",B:"Beraberlik",M:"Mağlubiyet"}[x.r.res]||"";
    return `<button class="yn-sm" data-act="viewm" data-id="${esc(mm.id)}"><small>${esc(ynGun(mm).replace(/^\S+ /,""))}</small><b>${us!=null?us+"–"+th+" ":""}${res}</b><em class="num">${x.r.pts!=null?fN(x.r.pts):"–"}</em></button>`}).join("");
  h+=`<div class="yn-alt">${!ben&&isMember()&&(()=>{const om=openMatch();return om&&plAll(om).includes(p.id)&&plAll(om).includes(myPid())&&typeof duOpen==="function"&&duOpen(om)?`<button class="yn-buyuk yn-buyuk-tur" data-act="ezlRev" data-id="${esc(om.id)}" data-v="${esc(p.id)}">Düelloya çağır</button>`:""})()||""}<button class="yn-buyuk" data-act="cmpOpen" data-id="${esc(p.id)}">Karşılaştır</button>${S.admin?`<button class="yn-link" data-act="peditOpen">Kartı düzenle</button>`:""}</div>`;
  return `<div class="yn yn-pen">${h}</div>`}

/* ---- Karşılaştır ---- */
function ynKarsilastir(){const c=S.sheet;const pa=P(c.a),pb=P(c.b);
  const opts=v=>`<option value="">Oyuncu seç</option>${S.players.filter(q=>!q.guest&&!q.archived).map(q=>`<option value="${esc(q.id)}"${v===q.id?" selected":""}>${esc(q.name)}</option>`).join("")}`;
  const half=(q,k)=>{const sev=q?fcSev(ovrOf(q.id)):"bro";return `<label class="yn-kv ${q?YN_FX[sev]:""}"><span class="yn-kv-u"><b class="num">${q?ovrOf(q.id):"?"}</b><small>${q?esc(eposOf(q)):""}</small></span>${q?ynFoto(q.id,"yn-kv-f"):`<span class="yn-kv-f"></span>`}<span class="yn-kv-n">${q?(q.id===myPid()?"Sen":esc(shortName(q.name))):"Oyuncu seç"} ▾</span><select data-cmp="${k}" aria-label="${k==="a"?"Birinci":"İkinci"} oyuncu">${opts(k==="a"?c.a:c.b)}</select></label>`};
  let h=ynUstBar("iki kart yan yana","Karşılaştır",ynPayBtn(),'data-act="close"')+`<div class="yn-kvg">${half(pa,"a")}${half(pb,"b")}</div>`;
  if(pa&&pb){const A=S.stats[pa.id]||{},B=S.stats[pb.id]||{};
    const row=(l,x,y,f)=>{f=f||(v=>v==null?"–":v);const bx=x!=null&&y!=null&&x>y,by=x!=null&&y!=null&&y>x;return `<div class="yn-kr"><b class="num${bx?" w":""}">${f(x)}</b><span>${l}</span><b class="num${by?" w":""}">${f(y)}</b></div>`};
    h+=`<div class="yn-krl">${row("Maç",A.games||0,B.games||0)}${row("Gol",A.goals||0,B.goals||0)}${row("Asist",A.ast||0,B.ast||0)}${row("Ort. not",A.avgPts!=null?Math.round(A.avgPts*10)/10:null,B.avgPts!=null?Math.round(B.avgPts*10)/10:null,v=>v==null?"–":fN(v))}${row("Galibiyet",A.W||0,B.W||0)}`;
    if((pa.pos==="Kaleci")===(pb.pos==="Kaleci")){const AS=attrSet(pa.pos);h+=AS.map(([k,l,full])=>row(esc(full),+(A.attrs?.[k]??mainVal(pa.attrs||{},k,pa.pos)),+(B.attrs?.[k]??mainVal(pb.attrs||{},k,pb.pos)))).join("")}
    h+=`</div>`}
  return `<div class="yn yn-pen">${h}</div>`}
var YN_SH={player:ynKart,cmp:ynKarsilastir};
function ynSheet(){const f=YN_ON&&S.sheet&&YN_SH&&YN_SH[S.sheet.type];const h=f?f():"";const host=document.getElementById("modal");if(host)host.classList.toggle("ynsh",!!h);return h}

/* ---- Her şey ---- */
const ynSat=(t,s,at,ek)=>`<button class="yn-her-s"${at}><span>${t}</span><small>${s||""}${ek||""}</small></button>`;
function ynHerSey(){const me=myPid();const om=openMatch();const sr=ynSira();const G=[];
  const fk=om&&om.state!=="bitti"?GUNLER[parseYmd(om.date).getDay()].slice(0,3)+" "+String(om.time||"21:00").slice(0,5):"";
  let s=ynSat("Sıralama",sr&&sr.r?(sr.i+1)+". sıradasın":"",' data-act="tab" data-tab="lig"')+ynSat("Fikstür",fk,' data-act="tab" data-tab="gecmis"')+ynSat("İstatistik","gol, asist, mevki",' data-act="tab" data-tab="sezon"');
  if(CUP())s+=ynSat("Kupa","",' data-act="tab" data-tab="kupa"');G.push(["SEZON",s]);
  const n=S.players.filter(p=>!p.guest&&!p.archived).length;
  G.push(["OYUNCULAR",ynSat("Kartlar",n+" oyuncu",' data-act="tab" data-tab="kartlar"')+ynSat("Karşılaştır","iki kart yan yana",' data-act="cmpOpen" data-id=""')]);
  if(me&&!S.fol){const du=(DU.rows||[]).filter(d=>d.s==="bekliyor"&&d.b===me).length;
    G.push(["OYUN",(tahminYok()?"":ynSat("Tahmin","maça oyna",' data-act="tab" data-tab="iddia"'))+ynSat("Düello",du?"sıra sende":"",' data-act="zDuello"',du?`<span class="yn-say">${du}</span>`:"")])}
  if(S.admin){const y=yStep();G.push(["YÖNETİCİ",ynSat("Maçı yönet",y?ynE(y):"",' data-act="tab" data-tab="yonet"')])}
  G.push(["SEN",ynSat("Ben","ayarlar, takım, kurallar",' data-act="tab" data-tab="ben"')]);
  const bn=zYeniBildirim();const zil=`<button class="yn-yuv" data-act="tab" data-tab="bildirim" aria-label="Bildirimler${bn?", "+bn+" yeni":""}">${YN_IC.zil}${bn?'<span class="yn-nokta"></span>':""}</button>`;
  return `<div class="yn yn-her">${ynBas(ynUst(),"Her şey",zil)}${G.map(([b,x])=>`<section class="yn-grup"><h3>${b}</h3>${x}</section>`).join("")}${ynDock(true)}</div>`}

})();
