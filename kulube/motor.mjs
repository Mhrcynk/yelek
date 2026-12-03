// kulube/motor.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh
const module = { exports: {} };
/* Kulübe · maç motoru (pozisyon zinciri). Saf modül: DOM yok, dış paket yok.
   Python deneme motorunun (Motor sohbeti, ikinci ayar) JavaScript karşılığı; tasarım: kulube-mac-motoru-tasarim.md.

   Kararlılık (ENGINE_HANDOFF.md ile aynı kurallar): motorda yalnız tam sayı. Math.random, exp, pow, log yok.
   Bölme dv(), rastgele sayı rng(seed) (xorshift32, fnv ile tohumlanır). Aynı tohum ve aynı girdiler her yerde
   (telefon, işçi, sunucu) aynı maçı verir.

   Birimler:
   - Güç ve özellikler: yüzde bir güç (74,5 → 7450).
   - Kondisyon: 0 – 10000 (100,00).
   - Olasılıklar: onbinde (0,55 → 5500).
   - Olay dakikası `dk`: onda bir dakika (0 – 600).
   - Hattaki adam sayısı etkisi: yüzde bir adam (2 adam → 200). */
(function(root){
"use strict";
const MV=1;

// ---------- ayarlar (Python sabitler.py, birimlere çevrilmiş) ----------
const S={
  KADEME_BONUS:[0,300,600,800],          // Bronz, Gümüş, Altın, Haftanın oyuncusu
  MEVKI_DISI_CEZA:600, KALECI_DISI_CEZA:1500, BOS_GUC:4000, YEDEK_EN_COK:4,
  DIZILISLER:{"4-1-1":[4,1,1],"3-2-1":[3,2,1],"3-1-2":[3,1,2],"2-3-1":[2,3,1],"2-2-2":[2,2,2],
              "1-4-1":[1,4,1],"2-1-3":[2,1,3],"1-3-2":[1,3,2],"1-2-3":[1,2,3]},
  TARZLAR:["baski","pas","kontra"], TEMPOLAR:["dusuk","normal","yuksek"],
  KOND_ESIK:7000, KOND_ETKI_BOL:4,       // eşiğin altındaki her kondisyon puanı 0,25 güç
  SAYI:{1:600,2:800,3:1400},
  USTUNLUK:{1:100,3:250},                // karşı hatlar arasındaki adam farkının karesel ek etkisi
  KALABALIK:100,                          // 3. ve 4. adamın katkısı (yüzde)
  OLCEK:{1:60,2:60,3:60,4:60},           // güç
  TABAN:{1:0,2:0,3:-800,4:-3000},
  TARZ_HUCUM:{baski:{1:200,2:0,3:0,4:0},pas:{1:50,2:150,3:0,4:0},kontra:{1:-100,2:-50,3:0,4:0}},
  TARZ_SAVUNMA:{baski:{2:200,3:-100},pas:{2:0,3:0},kontra:{2:0,3:100}},
  TARZ_UST:{"baski>pas":160,"pas>kontra":110,"kontra>baski":300},
  KONTRA_OLASILIK:{baski:1500,pas:1300,kontra:1200},
  TARZ_CARPAN:4, HIZLI_ATAK_BONUS:400,
  NETLIK_BONUS:600, ISABET:5500, DIREK_ORAN:889,  // direk: 0,04 / (1 − 0,55)
  KORNER:2200, KORNER_SUT:3000, SERBEST_VURUS:500, PENALTI:70, PENALTI_GOL:7200,
  SUTCU_AGIRLIK:{F:30,O:15,D:5,K:0}, ASIST:7000,
  BOLUM:12, BOLUM_DK:5,
  TEMPO_TOP:{dusuk:-300,normal:0,yuksek:300},
  POZ_BOLUM:{dusuk:460,normal:540,yuksek:620},     // yüzde bir pozisyon
  KOND_DUSUS:{dusuk:160,normal:220,yuksek:300},    // bölüm başına
  KOND_TARZ:{baski:115,pas:100,kontra:90},          // yüzde
  MEYDAN_KOND:0,                                    // Meydan maçı kondisyon harcamaz (kullanıcı kararı, 3 Aralık); yüzde
  EV_AVANTAJ:{1:0,2:50,3:100,4:150,5:200},
  HAK:3, GECIS_CEZA:1100, GECIS_BOLUM:2,
  PUAN:{gol:100,asist:60,top_kazanma:12,kesilen_atak:20,firsat_kesildi:25,kurtaris:35,isabetsiz:-10,
        kurtarilan_sut:-5,yenen_gol_K:-40,yenen_gol_D:-20,galibiyet:30,maglubiyet:-30},   // yüzde bir puan
  PUAN_TABAN:{K:24,D:103,O:361,F:112}, PUAN_HEDEF:650,
  KOND_GUNLUK:1200,
  MEVKI_DISI_PUAN:800, CANLI_ESIK:100,   // onbinde puan oranı
  TALIMATLAR:["yorgunu_degistir","geride_tempo_yuksek","onde_tempo_dusuk","rakibe_gore_tarz"]
};
// planlayıcının diziliş × diziliş ve tarz × tarz puan oranları (onbinde). tools/kulube-tablo.js kurar; elle yazılmaz.
let TAKTIK={"dizilis":{"4-1-1|4-1-1":5000,"4-1-1|3-2-1":5225,"3-2-1|4-1-1":4775,"4-1-1|3-1-2":5088,"3-1-2|4-1-1":4912,"4-1-1|2-3-1":5638,"2-3-1|4-1-1":4362,"4-1-1|2-2-2":4969,"2-2-2|4-1-1":5031,"4-1-1|1-4-1":5213,"1-4-1|4-1-1":4787,"4-1-1|2-1-3":5225,"2-1-3|4-1-1":4775,"4-1-1|1-3-2":4919,"1-3-2|4-1-1":5081,"4-1-1|1-2-3":4744,"1-2-3|4-1-1":5256,"3-2-1|3-2-1":5000,"3-2-1|3-1-2":4950,"3-1-2|3-2-1":5050,"3-2-1|2-3-1":5025,"2-3-1|3-2-1":4975,"3-2-1|2-2-2":4938,"2-2-2|3-2-1":5062,"3-2-1|1-4-1":4606,"1-4-1|3-2-1":5394,"3-2-1|2-1-3":5256,"2-1-3|3-2-1":4744,"3-2-1|1-3-2":5056,"1-3-2|3-2-1":4944,"3-2-1|1-2-3":4806,"1-2-3|3-2-1":5194,"3-1-2|3-1-2":5000,"3-1-2|2-3-1":4944,"2-3-1|3-1-2":5056,"3-1-2|2-2-2":5025,"2-2-2|3-1-2":4975,"3-1-2|1-4-1":4469,"1-4-1|3-1-2":5531,"3-1-2|2-1-3":5450,"2-1-3|3-1-2":4550,"3-1-2|1-3-2":4538,"1-3-2|3-1-2":5462,"3-1-2|1-2-3":4600,"1-2-3|3-1-2":5400,"2-3-1|2-3-1":5000,"2-3-1|2-2-2":5013,"2-2-2|2-3-1":4987,"2-3-1|1-4-1":4919,"1-4-1|2-3-1":5081,"2-3-1|2-1-3":5075,"2-1-3|2-3-1":4925,"2-3-1|1-3-2":4944,"1-3-2|2-3-1":5056,"2-3-1|1-2-3":4963,"1-2-3|2-3-1":5037,"2-2-2|2-2-2":5000,"2-2-2|1-4-1":4463,"1-4-1|2-2-2":5537,"2-2-2|2-1-3":5206,"2-1-3|2-2-2":4794,"2-2-2|1-3-2":4838,"1-3-2|2-2-2":5162,"2-2-2|1-2-3":4994,"1-2-3|2-2-2":5006,"1-4-1|1-4-1":5000,"1-4-1|2-1-3":5544,"2-1-3|1-4-1":4456,"1-4-1|1-3-2":5013,"1-3-2|1-4-1":4987,"1-4-1|1-2-3":5294,"1-2-3|1-4-1":4706,"2-1-3|2-1-3":5000,"2-1-3|1-3-2":4681,"1-3-2|2-1-3":5319,"2-1-3|1-2-3":5025,"1-2-3|2-1-3":4975,"1-3-2|1-3-2":5000,"1-3-2|1-2-3":4744,"1-2-3|1-3-2":5256,"1-2-3|1-2-3":5000},"tarz":{"baski|baski":5000,"baski|pas":5666,"pas|baski":4334,"baski|kontra":4432,"kontra|baski":5568,"pas|pas":5000,"pas|kontra":5577,"kontra|pas":4423,"kontra|kontra":5000}};

// ---------- tam sayı yardımcıları ----------
function dv(a,b){return Math.trunc(a/b)}
function fnv(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0||1}
function rng(seed){let x=fnv(seed);return function(){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x>>>0}}
const on=R=>R()%10000;                    // 0 – 9999
// 1 / (1 + e^(−i/60)), i = 0 … 360 güç, onbinde
const LOJ=[5000,5042,5083,5125,5167,5208,5250,5291,5333,5374,5416,5457,5498,5540,5581,5622,5663,5704,5744,5785,5826,5866,5907,5947,5987,6027,6067,6106,6146,6185,6225,6264,6303,6341,6380,6418,6457,6495,6532,6570,6608,6645,6682,6719,6755,6792,6828,6864,6900,6935,6971,7006,7041,7075,7109,7144,7178,7211,7245,7278,7311,7343,7376,7408,7440,7471,7503,7534,7565,7595,7625,7655,7685,7715,7744,7773,7802,7830,7858,7886,7914,7941,7968,7995,8022,8048,8074,8100,8126,8151,8176,8200,8225,8249,8273,8297,8320,8343,8366,8389,8411,8433,8455,8477,8498,8520,8540,8561,8581,8602,8622,8641,8661,8680,8699,8718,8736,8754,8773,8790,8808,8825,8843,8859,8876,8893,8909,8925,8941,8957,8972,8987,9002,9017,9032,9047,9061,9075,9089,9102,9116,9129,9142,9155,9168,9181,9193,9206,9218,9230,9241,9253,9264,9276,9287,9298,9309,9319,9330,9340,9350,9360,9370,9380,9390,9399,9408,9418,9427,9436,9445,9453,9462,9470,9478,9487,9495,9503,9510,9518,9526,9533,9541,9548,9555,9562,9569,9576,9582,9589,9596,9602,9608,9615,9621,9627,9633,9639,9644,9650,9656,9661,9666,9672,9677,9682,9687,9692,9697,9702,9707,9712,9716,9721,9725,9730,9734,9738,9743,9747,9751,9755,9759,9763,9766,9770,9774,9778,9781,9785,9788,9792,9795,9798,9802,9805,9808,9811,9814,9817,9820,9823,9826,9829,9832,9834,9837,9840,9842,9845,9847,9850,9852,9855,9857,9859,9862,9864,9866,9868,9870,9873,9875,9877,9879,9881,9883,9885,9886,9888,9890,9892,9894,9895,9897,9899,9900,9902,9904,9905,9907,9908,9910,9911,9913,9914,9916,9917,9918,9920,9921,9922,9924,9925,9926,9927,9928,9930,9931,9932,9933,9934,9935,9936,9937,9938,9939,9940,9941,9942,9943,9944,9945,9946,9947,9948,9949,9950,9950,9951,9952,9953,9954,9954,9955,9956,9957,9957,9958,9959,9959,9960,9961,9961,9962,9963,9963,9964,9964,9965,9966,9966,9967,9967,9968,9968,9969,9969,9970,9970,9971,9971,9972,9972,9973,9973,9974,9974,9974,9975,9975];
// adımın başarı olasılığı (onbinde): fark yüzde bir güç
function P(fark,adim){
  const x=dv((fark+S.TABAN[adim])*60,S.OLCEK[adim]);
  const a=x<0?-x:x,i=dv(a,100);
  const v=i>=360?LOJ[360]:LOJ[i]+dv((LOJ[i+1]-LOJ[i])*(a%100),100);
  return x<0?10000-v:v}
function secAgirlik(R,w){let t=0;for(const x of w)t+=x;let u=R()%t;for(let i=0;i<w.length;i++){if(u<w[i])return i;u-=w[i]}return w.length-1}

// ---------- oyuncu, kart, takım ----------
const OZ=["sut","pas","savunma","hiz","kalecilik"];
const i0=v=>Math.round(Number(v)||0);
// Kart: {id, mevki:"K"|"D"|"O"|"F", reyting, sut, pas, savunma, hiz, kalecilik, kademe:0..3}; güçler yüzde bir birimde.
function kartTemiz(k){const o={id:i0(k.id),mevki:k.mevki,reyting:i0(k.reyting),kademe:Math.max(0,Math.min(3,i0(k.kademe)))};for(const a of OZ)o[a]=i0(k[a]);return o}
function kartGuc(k){return k.reyting+S.KADEME_BONUS[k.kademe]}
function kartOz(k,a){return k[a]+S.KADEME_BONUS[k.kademe]}
// Takım: {ad, stadyum, sahada:[kart], yedek:[kart], plan:{dizilis,tarz,tempo,talimatlar:[{tur,dakika}]}, kondisyon:{id: 0..10000}}
function takimTemiz(t){
  const p=t.plan||{};
  const o={ad:String(t.ad||""),stadyum:Math.max(1,Math.min(5,i0(t.stadyum||1))),
    sahada:(t.sahada||[]).slice(0,7).map(kartTemiz),yedek:(t.yedek||[]).slice(0,S.YEDEK_EN_COK).map(kartTemiz),
    plan:{dizilis:S.DIZILISLER[p.dizilis]?p.dizilis:"2-2-2",tarz:S.TARZLAR.includes(p.tarz)?p.tarz:"pas",
          tempo:S.TEMPOLAR.includes(p.tempo)?p.tempo:"normal",
          talimatlar:(p.talimatlar||[]).filter(x=>x&&S.TALIMATLAR.includes(x.tur)).slice(0,2).map(x=>({tur:x.tur,dakika:i0(x.dakika)}))},
    kondisyon:{}};
  const kd=t.kondisyon||{};
  for(const k of o.sahada.concat(o.yedek))o.kondisyon[k.id]=kd[k.id]==null?10000:Math.max(0,Math.min(10000,i0(kd[k.id])));
  return o}
const kond=(t,id)=>t.kondisyon[id]==null?10000:t.kondisyon[id];

// yer: {hat, kart|null, ceza}
function yerGuc(y){return y.kart?kartGuc(y.kart)-y.ceza:S.BOS_GUC}
function yerOz(y,a){return y.kart?kartOz(y.kart,a)-y.ceza:S.BOS_GUC}
// Sahadakileri dizilişin hatlarına yerleştirir: önce kendi mevkisinin en güçlüleri, sonra kalanlar mevki dışı, en sonda boş yer.
function yerlesim(t){
  const [d,o,f]=S.DIZILISLER[t.plan.dizilis],istek={K:1,D:d,O:o,F:f};
  const kalan=t.sahada.slice().sort((a,b)=>kartGuc(b)-kartGuc(a));
  const hat={K:[],D:[],O:[],F:[]};
  for(const m of "KDOF"){let n=0;for(let i=0;i<kalan.length&&n<istek[m];){if(kalan[i].mevki===m){hat[m].push({hat:m,kart:kalan[i],ceza:0});kalan.splice(i,1);n++}else i++}}
  for(const m of "KDOF")while(hat[m].length<istek[m]){
    if(kalan.length)hat[m].push({hat:m,kart:kalan.shift(),ceza:m==="K"?S.KALECI_DISI_CEZA:S.MEVKI_DISI_CEZA});
    else hat[m].push({hat:m,kart:null,ceza:0})}
  return hat}
function takimGucu(t){const h=yerlesim(t);let s=0,n=0;for(const m of "KDOF")for(const y of h[m]){s+=yerGuc(y);n++}return dv(s,n)}

// ---------- bir bölüm için kilitlenmiş taraf görüntüsü ----------
function yuzKur(t,taraf){return {taraf,hatlar:yerlesim(t),plan:{dizilis:t.plan.dizilis,tarz:t.plan.tarz,tempo:t.plan.tempo},kond:Object.assign({},t.kondisyon),ek:0}}
function ceza(Y,y){if(!y.kart)return Y.ek;const k=Y.kond[y.kart.id]==null?10000:Y.kond[y.kart.id];return (k<S.KOND_ESIK?dv(S.KOND_ESIK-k,S.KOND_ETKI_BOL):0)+Y.ek}
function oz(Y,y,a){return yerOz(y,a)-ceza(Y,y)}
function hatOrt(Y,h,adlar){const ys=Y.hatlar[h];let s=0;for(const y of ys)for(const a of adlar)s+=oz(Y,y,a);return dv(s,ys.length*adlar.length)}
function nAdam(Y,h){const k=Y.hatlar[h].length;return Math.min(k,2)*100+S.KALABALIK*Math.max(0,k-2)}
function secilen(Y,R,hatlar,a,haric){
  const aday=[];for(const h of hatlar)for(const y of Y.hatlar[h])if(y.kart&&y!==haric)aday.push(y);
  if(!aday.length)return null;
  const w=aday.map(y=>S.SUTCU_AGIRLIK[y.hat]*Math.max(100,oz(Y,y,a)-5000));
  let t=0;for(const x of w)t+=x;
  if(t<=0)return aday[R()%aday.length];
  return aday[secAgirlik(R,w)]}
const ids=y=>(!y||!y.kart)?[]:[y.kart.id];
const ust=(fark,adim)=>dv(S.USTUNLUK[adim]*fark*(fark<0?-fark:fark),10000);
const tarzUst=(a,b)=>S.TARZ_UST[a+">"+b]||0;

function xTop(a,b){
  return hatOrt(a,"O",["pas","savunma"])+dv(3*hatOrt(a,"D",["savunma"]),10)+dv(S.SAYI[1]*nAdam(a,"O"),100)
    +dv(ust(nAdam(a,"O")-nAdam(b,"O"),1),2)+S.TEMPO_TOP[a.plan.tempo]
    +S.TARZ_CARPAN*(S.TARZ_HUCUM[a.plan.tarz][1]+tarzUst(a.plan.tarz,b.plan.tarz))}
function xKurulum(H,D){
  const xh=dv(6*hatOrt(H,"O",["pas"])+4*hatOrt(H,"F",["pas","hiz"]),10)+S.TARZ_CARPAN*S.TARZ_HUCUM[H.plan.tarz][2]
    +dv(S.SAYI[2]*(nAdam(H,"O")+nAdam(H,"F")),200);
  const xd=dv(5*hatOrt(D,"D",["savunma"])+5*hatOrt(D,"O",["savunma"]),10)+S.TARZ_CARPAN*S.TARZ_SAVUNMA[D.plan.tarz][2]
    +dv(S.SAYI[2]*(nAdam(D,"D")+nAdam(D,"O")),200);
  return [xh,xd]}
function xFirsat(H,D,hb){
  const xh=dv(7*hatOrt(H,"F",["sut","hiz"])+3*hatOrt(H,"O",["pas"]),10)+S.TARZ_CARPAN*S.TARZ_HUCUM[H.plan.tarz][3]+hb
    +dv(S.SAYI[3]*nAdam(H,"F"),100)+ust(nAdam(H,"F")-nAdam(D,"D"),3);
  const xd=hatOrt(D,"D",["savunma","hiz"])+S.TARZ_CARPAN*S.TARZ_SAVUNMA[D.plan.tarz][3]+dv(S.SAYI[3]*nAdam(D,"D"),100);
  return [xh,xd]}
const olay=(dk,tur,taraf,oyuncular,adim,kazanan)=>({dk,tur,taraf,oyuncular:oyuncular||[],adim:adim||0,kazanan:kazanan==null?-1:kazanan});

// Bir pozisyon: Top → Kurulum → Fırsat → Bitiriş. ev: a lehine ev avantajı. hizli: önceki pozisyondan kalan hızlı atak sahibi.
function pozisyon(a,b,R,dk,ev,hizli){
  const ol=[],yuz=[a,b],evx=[ev,-ev];
  let h;
  if(hizli===0||hizli===1)h=hizli;
  else{
    h=on(R)<P(xTop(a,b)-xTop(b,a)+ev,1)?0:1;
    ol.push(olay(dk,"top_kazanma",h,ids(secilen(yuz[h],R,"O","savunma")),1,h))}
  const H=yuz[h],D=yuz[1-h],sv=1-h;
  if(hizli!==0&&hizli!==1){
    const [xh,xd]=xKurulum(H,D);
    if(on(R)>=P(xh-xd,2)){
      ol.push(olay(dk,"kesilen_atak",sv,ids(secilen(D,R,"OD","savunma")),2,sv));
      const yeni=(D.plan.tarz==="kontra"&&on(R)<S.KONTRA_OLASILIK[H.plan.tarz])?sv:-1;
      return {olaylar:ol,hizli:yeni}}
    ol.push(olay(dk,"atak",h,[],2,h))}
  const hb=hizli===h?S.HIZLI_ATAK_BONUS:0;
  const [xh,xd]=xFirsat(H,D,hb);
  const pf=P(xh-xd,3),u=on(R);
  if(u<S.PENALTI)return {olaylar:ol.concat(penalti(H,D,R,dk,h)),hizli:-1};
  if(u>=pf){
    ol.push(olay(dk,"firsat_kesildi",sv,ids(secilen(D,R,"D","savunma")),3,sv));
    const x=on(R);
    if(x<S.KORNER){ol.push(olay(dk,"korner",h));if(on(R)<S.KORNER_SUT)bitiris(ol,H,D,R,dk,h,200,evx[h],0)}
    else if(x<S.KORNER+S.SERBEST_VURUS){ol.push(olay(dk,"serbest_vurus",h));bitiris(ol,H,D,R,dk,h,300,evx[h],0)}
    return {olaylar:ol,hizli:-1}}
  // netlik binde: 1 − u/pf (+0,15 pas oyunu) (+hızlı atak)
  const netlik=Math.min(1000,Math.max(0,1000-dv(u*1000,pf)+(H.plan.tarz==="pas"?150:0)+dv(hb,2)));
  ol.push(olay(dk,"firsat",h,[],3,h));
  bitiris(ol,H,D,R,dk,h,netlik,evx[h],hb);
  return {olaylar:ol,hizli:-1}}

function bitiris(ol,H,D,R,dk,h,netlik,ev,hb){
  const sv=1-h,sutcu=secilen(H,R,"FOD","sut"),kaleci=D.hatlar.K[0];
  ol.push(olay(dk,"sut",h,ids(sutcu)));
  if(on(R)>=S.ISABET+dv(3500*netlik,1000)){
    if(on(R)<S.DIREK_ORAN)ol.push(olay(dk,"direk",h,ids(sutcu)));
    ol.push(olay(dk,"isabetsiz",h,ids(sutcu),4,sv));return}
  const xs=(sutcu?oz(H,sutcu,"sut"):S.BOS_GUC)+dv(S.NETLIK_BONUS*netlik,1000)+ev+hb+S.TARZ_CARPAN*S.TARZ_HUCUM[H.plan.tarz][4];
  const xk=oz(D,kaleci,"kalecilik");
  if(on(R)<P(xs-xk,4)){
    const asist=on(R)<S.ASIST?secilen(H,R,"OFD","pas",sutcu):null;
    ol.push(olay(dk,"gol",h,ids(sutcu).concat(ids(asist)),4,h))}
  else ol.push(olay(dk,"kurtaris",sv,ids(kaleci).concat(ids(sutcu)),4,sv))}

function penGol(Hy,s,Dy,k){
  const ss=s?oz(Hy,s,"sut"):S.BOS_GUC;
  return Math.min(9500,Math.max(4000,S.PENALTI_GOL+(ss-oz(Dy,k,"kalecilik"))))}   // 0,01 / güç = 1 onbinde / yüzde bir güç
function penalti(H,D,R,dk,h){
  let sutcu=null;for(const hh of "FO")for(const y of H.hatlar[hh])if(y.kart&&(!sutcu||oz(H,y,"sut")>oz(H,sutcu,"sut")))sutcu=y;
  const kaleci=D.hatlar.K[0],ol=[olay(dk,"penalti",h,ids(sutcu))];
  if(on(R)<penGol(H,sutcu,D,kaleci))ol.push(olay(dk,"gol",h,ids(sutcu),4,h));
  else ol.push(olay(dk,"kurtaris",1-h,ids(kaleci).concat(ids(sutcu)),4,1-h));
  return ol}

// ---------- maç ----------
function durumKur(ev,dep,tur){
  return {takimlar:[takimTemiz(ev),takimTemiz(dep)],tur:tur==="kupa"||tur==="meydan"?tur:"lig",skor:[0,0],bolum:0,
    hak:[S.HAK,S.HAK],olaylar:[],hizli:-1,uygulanan:[],kullanilan:{},gecis:[0,0],burada:[false,false]}}
const dakika=d=>d.bolum*S.BOLUM_DK;
function evAv(d){return d.tur!=="lig"?0:(S.EV_AVANTAJ[d.takimlar[0].stadyum]||0)}

function bolumOyna(d,R){
  const a=yuzKur(d.takimlar[0],0),b=yuzKur(d.takimlar[1],1);
  for(const y of [a,b])if(d.gecis[y.taraf]>0){y.ek=S.GECIS_CEZA;d.gecis[y.taraf]--}
  const tempo=dv(S.POZ_BOLUM[a.plan.tempo]+S.POZ_BOLUM[b.plan.tempo],2);
  const n=dv(tempo,100)+((R()%100)<tempo%100?1:0);
  const bas=d.bolum*S.BOLUM_DK*10,ev=evAv(d);
  for(let i=0;i<n;i++){
    const dk=bas+dv(S.BOLUM_DK*10*(i*1000+R()%1000),n*1000);
    const ps=pozisyon(a,b,R,dk,ev,d.hizli);
    d.hizli=ps.hizli;
    for(const o of ps.olaylar){d.olaylar.push(o);if(o.tur==="gol")d.skor[o.taraf]++}}
  for(const t of d.takimlar){
    let dus=dv(S.KOND_DUSUS[t.plan.tempo]*S.KOND_TARZ[t.plan.tarz],100);
    if(d.tur==="meydan")dus=dv(dus*S.MEYDAN_KOND,100);
    for(const k of t.sahada)t.kondisyon[k.id]=Math.max(0,kond(t,k.id)-dus)}
  d.bolum++;
  if(d.bolum===S.BOLUM/2)d.olaylar.push(olay(dakika(d)*10,"devre",-1))}

function penaltiSerisi(d,R){
  const yuz=d.takimlar.map((t,i)=>yuzKur(t,i));
  const atici=yuz.map(Y=>{const s=[];for(const h of "FODK")for(const y of Y.hatlar[h])if(y.kart)s.push(y);
    s.sort((p,q)=>oz(Y,q,"sut")-oz(Y,p,"sut"));return s.length?s:[null]});
  const gol=[0,0];let i=0;
  for(;;){
    for(const t of [0,1]){const s=atici[t][i%atici[t].length],k=yuz[1-t].hatlar.K[0];
      if(on(R)<penGol(yuz[t],s,yuz[1-t],k))gol[t]++}
    i++;
    if(i>=5&&gol[0]!==gol[1])return gol;
    if(i<5){const kalan=5-i;if(gol[0]>gol[1]+kalan||gol[1]>gol[0]+kalan)return gol}}}

// ---------- müdahale ve yedek talimatı ----------
// Müdahale: {tur:"degisiklik", cikan, giren} | {tur:"ayar", ayar:"dizilis"|"tarz"|"tempo", deger}
const GECERLI={dizilis:Object.keys(S.DIZILISLER),tarz:S.TARZLAR,tempo:S.TEMPOLAR};
function uygula(d,taraf,m){
  if(!m||d.hak[taraf]<=0)return false;
  const t=d.takimlar[taraf];let o;
  if(m.tur==="degisiklik"){
    const ci=t.sahada.findIndex(k=>k.id===m.cikan),gi=t.yedek.findIndex(k=>k.id===m.giren);
    if(ci<0||gi<0)return false;
    const cik=t.sahada[ci],gir=t.yedek[gi];t.sahada[ci]=gir;t.yedek[gi]=cik;
    o=olay(dakika(d)*10,"degisiklik",taraf,[gir.id,cik.id])}
  else if(m.tur==="ayar"){
    if(!GECERLI[m.ayar]||!GECERLI[m.ayar].includes(m.deger)||t.plan[m.ayar]===m.deger)return false;
    t.plan[m.ayar]=m.deger;
    if(m.ayar!=="tempo")d.gecis[taraf]=S.GECIS_BOLUM;
    o=olay(dakika(d)*10,"ayar_degisikligi",taraf,[]);o.ayar=m.ayar;o.deger=m.deger}
  else return false;
  d.hak[taraf]--;d.olaylar.push(o);return true}

function yorgunDegisiklik(t,esik){
  if(!t.yedek.length)return null;
  let cik=null;for(const k of t.sahada)if(k.mevki!=="K"&&kond(t,k.id)<esik&&(!cik||kond(t,k.id)<kond(t,cik.id)))cik=k;
  if(!cik)return null;
  const ayni=t.yedek.filter(k=>k.mevki===cik.mevki),havuz=ayni.length?ayni:t.yedek;
  const deg=k=>kartGuc(k)-(kond(t,k.id)<S.KOND_ESIK?dv(S.KOND_ESIK-kond(t,k.id),S.KOND_ETKI_BOL):0);
  let gir=null;for(const k of havuz)if(!gir||deg(k)>deg(gir))gir=k;
  return {tur:"degisiklik",cikan:cik.id,giren:gir.id}}

// Menajer maçta değilken: dakikası gelen talimat, koşulu ilk sağlandığı bölümde bir kez uygulanır.
function talimatMenajeri(d,taraf){
  const t=d.takimlar[taraf],biz=d.skor[taraf],onlar=d.skor[1-taraf],out=[];
  t.plan.talimatlar.slice(0,2).forEach((tl,i)=>{
    const an=taraf+":"+i;
    if(d.kullanilan[an]||dakika(d)<tl.dakika)return;
    if(tl.tur==="yorgunu_degistir"){d.kullanilan[an]=1;const m=yorgunDegisiklik(t,10001);if(m)out.push(m)}
    else if(tl.tur==="geride_tempo_yuksek"&&biz<onlar){d.kullanilan[an]=1;out.push({tur:"ayar",ayar:"tempo",deger:"yuksek"})}
    else if(tl.tur==="rakibe_gore_tarz"){d.kullanilan[an]=1;const rk=d.takimlar[1-taraf].plan.tarz;
      let en=null;for(const tz of S.TARZLAR)if(en===null||tt(tz,rk)>tt(en,rk))en=tz;
      if(en!==t.plan.tarz)out.push({tur:"ayar",ayar:"tarz",deger:en})}
    else if(tl.tur==="onde_tempo_dusuk"&&biz>onlar){d.kullanilan[an]=1;out.push({tur:"ayar",ayar:"tempo",deger:"dusuk"})}});
  return out}
const tt=(a,b)=>TAKTIK.tarz[a+"|"+b]==null?5000:TAKTIK.tarz[a+"|"+b];
const td=(a,b)=>TAKTIK.dizilis[a+"|"+b]==null?5000:TAKTIK.dizilis[a+"|"+b];

// ---------- maç akışı ----------
/* Girdi (canlı maç): {b: bölüm 0..11, taraf: 0|1, tur, ...}. Bölümün başında uygulanır; önceki olaylar aynen kalır.
   tur "gel" / "git": menajer maça girdi / çıktı (yokken yedek talimatı oynar).
   tur "degisiklik" (cikan, giren) ya da "ayar" (ayar, deger): müdahale; menajeri maçta sayar.
   opt.menajerler[taraf]: ölçüm araçları için bot, f(d, taraf) → müdahale listesi (girdilerin yerine geçer). */
function bolumBolum(ev,dep,tur,tohum,opt){
  opt=opt||{};
  const R=rng(String(tohum)),d=durumKur(ev,dep,tur),bot=opt.menajerler||[null,null];
  const girdi=(opt.girdiler||[]).filter(g=>g&&(g.taraf===0||g.taraf===1)&&g.b>=0&&g.b<S.BOLUM);
  let bitti=null;
  function adim(ek){
    if(bitti)return bitti;
    if(ek)for(const g of ek)if(g&&(g.taraf===0||g.taraf===1)&&g.b>=d.bolum&&g.b<S.BOLUM)girdi.push(g);
    const bunlar=girdi.filter(g=>g.b===d.bolum);
    for(const g of bunlar){if(g.tur==="gel"||g.tur==="degisiklik"||g.tur==="ayar")d.burada[g.taraf]=true;else if(g.tur==="git")d.burada[g.taraf]=false}
    // iki taraf da bölüm başındaki duruma bakarak karar verir; kararlar sonra birlikte uygulanır
    const kararlar=[0,1].map(t=>bot[t]?bot[t](d,t):d.burada[t]
      ?bunlar.filter(g=>g.taraf===t&&(g.tur==="degisiklik"||g.tur==="ayar"))
      :talimatMenajeri(d,t));
    for(const t of [0,1])for(const m of kararlar[t])if(uygula(d,t,m))d.uygulanan.push({b:d.bolum,taraf:t,m:{tur:m.tur,cikan:m.cikan,giren:m.giren,ayar:m.ayar,deger:m.deger}});
    bolumOyna(d,R);
    if(d.bolum>=S.BOLUM){
      d.olaylar.push(olay(600,"mac_sonu",-1));
      let seri=null;
      if(d.tur!=="lig"&&d.skor[0]===d.skor[1])seri=penaltiSerisi(d,R);
      bitti=sonucKur(d,seri)}
    return bitti}
  return {durum:d,adim,bitti:()=>bitti,
    oyna(){while(!bitti)adim();return bitti}}}
function mac(ev,dep,tur,tohum,opt){return bolumBolum(ev,dep,tur,tohum,opt).oyna()}

function sonucKur(d,seri){
  const s={mv:MV,skor:d.skor.slice(),penalti:seri,olaylar:d.olaylar,tur:d.tur,bolumler:d.bolum,uygulanan:d.uygulanan,
    kalanKondisyon:d.takimlar.map(t=>Object.assign({},t.kondisyon)),takimlar:d.takimlar};
  s.galip=s.skor[0]!==s.skor[1]?(s.skor[0]>s.skor[1]?0:1):(seri?(seri[0]>seri[1]?0:1):-1);
  s.hash=fnv(JSON.stringify([s.skor,s.penalti,s.olaylar]));
  return s}

// ---------- rapor ----------
function istatistik(s){
  const c=(tur,t)=>{let n=0;for(const o of s.olaylar)if(o.tur===tur&&o.taraf===t)n++;return n};
  const top=[c("top_kazanma",0),c("top_kazanma",1)],tt_=Math.max(1,top[0]+top[1]);
  const sh0=dv(1000*top[0]+dv(tt_,2),tt_);
  return {sahiplik:[sh0,1000-sh0],     // binde
    sut:[c("sut",0)+c("penalti",0),c("sut",1)+c("penalti",1)],
    isabetli:[0,1].map(t=>c("gol",t)+c("kurtaris",1-t)),
    net_firsat:[c("firsat",0),c("firsat",1)],kurtaris:[c("kurtaris",0),c("kurtaris",1)],korner:[c("korner",0),c("korner",1)]}}
function oynayanlar(s){
  const mev={};
  s.takimlar.forEach((t,ti)=>{
    for(const k of t.sahada)mev[ti+":"+k.id]=k.mevki;
    const cikan=new Set(s.olaylar.filter(o=>o.tur==="degisiklik"&&o.taraf===ti).map(o=>o.oyuncular[1]));
    for(const k of t.yedek)if(cikan.has(k.id))mev[ti+":"+k.id]=k.mevki});
  return mev}
// "taraf:id" → puan (onda bir: 65 = 6,5)
function oyuncuPuanlari(s){
  const mev=oynayanlar(s),ham={},P_=S.PUAN,ek=(k,v)=>{ham[k]=(ham[k]||0)+v};
  for(const o of s.olaylar){const id=o.oyuncular;
    if(o.tur==="gol"){
      if(id.length)ek(o.taraf+":"+id[0],P_.gol);
      if(id.length>1)ek(o.taraf+":"+id[1],P_.asist);
      for(const k in mev){const ti=+k.split(":")[0];if(ti!==1-o.taraf)continue;
        if(mev[k]==="K")ek(k,P_.yenen_gol_K);else if(mev[k]==="D")ek(k,P_.yenen_gol_D)}}
    else if((o.tur==="top_kazanma"||o.tur==="kesilen_atak"||o.tur==="firsat_kesildi"||o.tur==="isabetsiz")&&id.length)ek(o.taraf+":"+id[0],P_[o.tur]);
    else if(o.tur==="kurtaris"&&id.length){ek(o.taraf+":"+id[0],P_.kurtaris);if(id.length>1)ek((1-o.taraf)+":"+id[1],P_.kurtarilan_sut)}}
  const out={};
  for(const k in mev){const ti=+k.split(":")[0];let v=ham[k]||0;
    if(s.galip===ti)v+=P_.galibiyet;else if(s.galip===1-ti)v+=P_.maglubiyet;
    const x=Math.min(1000,Math.max(300,S.PUAN_HEDEF+v-S.PUAN_TABAN[mev[k]]));
    out[k]=dv(x+5,10)}
  return out}
const HAT_ADIM={1:"orta_saha",2:"kurulum",3:"hucum",4:"bitiris"};
function raporVerisi(s){
  const anlar=s.olaylar.filter(o=>o.tur==="gol"||o.tur==="degisiklik"||o.tur==="ayar_degisikligi"||o.tur==="direk");
  const ozt=[0,1].map(()=>({orta_saha:[0,0],kurulum:[0,0],hucum:[0,0],bitiris:[0,0]}));
  for(const o of s.olaylar)if(HAT_ADIM[o.adim]&&(o.kazanan===0||o.kazanan===1)){const h=HAT_ADIM[o.adim];ozt[o.kazanan][h][0]++;ozt[1-o.kazanan][h][1]++}
  const hat=ozt.map(x=>{const r={};for(const h in x){const t=x[h][0]+x[h][1];r[h]=t?dv(100*x[h][0]+dv(t,2),t):0}return r});  // yüzde
  const oneri=[0,1].map(t=>{const l=[];
    let z=null;for(const h in hat[t])if(z===null||hat[t][h]<hat[t][z])z=h;l.push(["zayif_hat",z]);
    const sah=new Set(s.takimlar[t].sahada.map(k=>k.id));
    const yorgun=Object.keys(s.kalanKondisyon[t]).map(Number).filter(i=>s.kalanKondisyon[t][i]<6000&&sah.has(i));
    if(yorgun.length)l.push(["yorgun",yorgun]);
    const biz=s.takimlar[t].plan.tarz,onlar=s.takimlar[1-t].plan.tarz;
    if(S.TARZ_UST[onlar+">"+biz])l.push(["tarz_uymadi",biz,onlar]);
    return l});
  return {belirleyen_anlar:anlar,hat_ozeti:hat,oneri}}

// ---------- maç öncesi planlayıcı ve canlı menajer (sistem takımı ve ölçüm için) ----------
function mevkiDisi(kadro,dz){const h=yerlesim({sahada:kadro.sahada,plan:{dizilis:dz}});let n=0;for(const m of "KDOF")for(const y of h[m])if(y.ceza>0||!y.kart)n++;return n}
// planın rakip plana karşı beklenen puan oranı (onbinde), mevki dışı bedeli düşülmüş
function planSkoru(kadro,dz,tz,rakip){
  let f,t;
  if(!rakip){f=0;for(const g in S.DIZILISLER)f+=td(dz,g);f=dv(f,9);t=0;for(const g of S.TARZLAR)t+=tt(tz,g);t=dv(t,3)}
  else{f=td(dz,rakip.dizilis);t=tt(tz,rakip.tarz)}
  return f+t-10000-S.MEVKI_DISI_PUAN*mevkiDisi(kadro,dz)}
function planci(rakipPlan,kadro){
  let en=null,ep=null;
  for(const dz in S.DIZILISLER)for(const tz of S.TARZLAR){const p=planSkoru(kadro,dz,tz,rakipPlan);if(ep===null||p>ep){en=[dz,tz];ep=p}}
  return {dizilis:en[0],tarz:en[1],tempo:"normal",talimatlar:[{tur:"yorgunu_degistir",dakika:40},{tur:"geride_tempo_yuksek",dakika:45}]}}
function kadroSec(kartlar,dz){
  const [d,o,f]=S.DIZILISLER[dz],istek={K:1,D:d,O:o,F:f};
  const ks=kartlar.slice().sort((a,b)=>kartGuc(b)-kartGuc(a)),sec=[];
  for(const m of "KDOF"){let n=0;for(const k of ks)if(k.mevki===m&&n<istek[m]){sec.push(k);n++}}
  for(const k of ks){if(sec.length>=7)break;if(!sec.includes(k))sec.push(k)}
  return [sec,ks.filter(k=>!sec.includes(k)).slice(0,S.YEDEK_EN_COK)]}
function planVeKadro(kartlar,rakipPlan,ad,stadyum){
  let en=null,ep=null;
  for(const dz in S.DIZILISLER){const [sa,yd]=kadroSec(kartlar,dz);
    for(const tz of S.TARZLAR){const p=planSkoru({sahada:sa},dz,tz,rakipPlan);if(ep===null||p>ep){en=[sa,yd,dz,tz];ep=p}}}
  return {ad:ad||"T",stadyum:stadyum||1,sahada:en[0].slice(),yedek:en[1].slice(),
    plan:{dizilis:en[2],tarz:en[3],tempo:"normal",talimatlar:[{tur:"rakibe_gore_tarz",dakika:30},{tur:"yorgunu_degistir",dakika:40}]},kondisyon:{}}}
// maça canlı gelen menajerin basit temsilcisi (ölçüm botu)
function canliMenajer(d,taraf){
  const t=d.takimlar[taraf],rk=d.takimlar[1-taraf];
  if(d.hak[taraf]<=0)return [];
  const biz=d.skor[taraf],onlar=d.skor[1-taraf];
  if(d.bolum>=1&&d.bolum<=10&&d.hak[taraf]>=2){
    let edz=t.plan.dizilis,etz=t.plan.tarz,simdi=planSkoru(t,edz,etz,rk.plan);
    for(const dz in S.DIZILISLER)for(const tz of S.TARZLAR){
      const deg=(dz!==t.plan.dizilis)+(tz!==t.plan.tarz);
      if(deg>d.hak[taraf]-1)continue;
      const p=planSkoru(t,dz,tz,rk.plan)-S.CANLI_ESIK*deg;
      if(p>simdi){edz=dz;etz=tz;simdi=p}}
    const out=[];
    if(edz!==t.plan.dizilis)out.push({tur:"ayar",ayar:"dizilis",deger:edz});
    if(etz!==t.plan.tarz)out.push({tur:"ayar",ayar:"tarz",deger:etz});
    if(out.length)return out}
  const out=[];
  if(d.bolum>=8){const m=yorgunDegisiklik(t,6200);if(m)out.push(m)}
  if(d.bolum>=9&&out.length<d.hak[taraf]){
    if(biz<onlar&&t.plan.tempo!=="yuksek")out.push({tur:"ayar",ayar:"tempo",deger:"yuksek"});
    else if(biz>onlar&&t.plan.tempo!=="dusuk")out.push({tur:"ayar",ayar:"tempo",deger:"dusuk"})}
  return out.slice(0,d.hak[taraf])}

root.Kulube={MV,S,get TAKTIK(){return TAKTIK},set TAKTIK(v){TAKTIK=v},
  fnv,rng,dv,P,mac,bolumBolum,uygula,talimatMenajeri,yerlesim,takimGucu,kartGuc,takimTemiz,
  istatistik,oyuncuPuanlari,raporVerisi,planSkoru,planci,planVeKadro,kadroSec,canliMenajer,
  _ic:{pozisyon,yuzKur,xTop,durumKur,bolumOyna,penaltiSerisi}};
if(typeof module!=="undefined"&&module.exports)module.exports=root.Kulube;
})(typeof globalThis!=="undefined"?globalThis:this);

export default module.exports;
