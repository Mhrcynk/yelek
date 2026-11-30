// tests/denge.js tarafından sayfanın içinde çalıştırılır; sonuçları JSON olarak döndürür
(()=>{const __P=ultPlan;ultPlan=function(a,b,s,v){return __P(a,b,s,v==null?17:v)};const N=1500,ids=S.players.filter(p=>!p.guest).map(p=>p.id),out=[];
 const obj=L=>{const X=Array.from(L,id=>id?{...(typeof id==="object"?id:ultCard(id))}:null);X.f=L.f;X.t=L.t;if(L.x)X.x=L.x;return X};
 const run=(A,B,tag)=>{let w=0,d=0,g=0,y=0;for(let i=0;i<N;i++){const r=ultResult(ultPlan(A,B,(tag||"t")+i));g+=r.ga;y+=r.gb;if(r.ga>r.gb)w++;else if(r.ga===r.gb)d++}return{G:Math.round(w/N*100),B:Math.round(d/N*100),M:Math.round((N-w-d)/N*100),g:(g/N).toFixed(1),y:(y/N).toFixed(1)}};
 const fmt=r=>`G${r.G} B${r.B} M${r.M} · gol ${r.g}-${r.y}`;
 const add=(ad,r,ok,not)=>out.push({ad,v:fmt(r),ok,not});
 const A0=obj(ultAuto(ids[2],"2-2-2"));A0.t="dengeli";const B0=obj(A0);
 const ay=run(A0,B0,"ay");add("Ayna maç (taraf avantajı yok)",ay,Math.abs(ay.G-ay.M)<=4);
 for(const[k,lo,hi]of[[2,20,45],[4,40,70],[8,70,95]]){const B=obj(A0).map(c=>c&&{...c,r:c.r-k});B.f=A0.f;B.t="dengeli";const r=run(A0,B,"g"+k);add(`Rakip ${k} güç zayıf`,r,r.G-r.M>=lo&&r.G-r.M<=hi,`galibiyet-mağlubiyet farkı ${lo}-${hi} olmalı`)}
 const T=t=>{const A=obj(A0);A.t=t;return A};
 for(const t of["hucum","savunma","kontra","pres"]){const r=run(T(t),B0,"tk"+t);add(`${t} – dengeli`,r,Math.abs(r.G-r.M)<=9,"tek başına üstün olmamalı")}
 for(const[a,b]of[["kontra","hucum"],["hucum","savunma"],["savunma","pres"],["pres","kontra"]]){const r=run(T(a),T(b),"d"+a);add(`${a} > ${b}`,r,r.G-r.M>=4,"döngü: kazanan önde olmalı")}
 // dizilişler: aynı kartlar, aynı güç ve kimya; hiçbiri tek başına üstün olmamalı
 for(const f of["2-3-1","3-2-1","3-1-2","2-1-3"]){const A=obj(A0);A.f=f;const x=ultLine(A0);A.x={s:x.str,ch:x.ch};const B=obj(A0);B.x={s:x.str,ch:x.ch};const r=run(A,B,"dz"+f);add(`${f} – 2-2-2`,r,Math.abs(r.G-r.M)<=10,"tek başına üstün olmamalı")}
 // kimya bağları: aynı kartlar, aynı güç; bağlar tam ya da hiç
 const bagli=v=>{const X=obj(A0);const x=ultLine(X);X.x={s:x.str,ch:x.ch,bg:v.repeat(49)};return X};
 {const r=run(bagli("2"),bagli("0"),"bg");add("Güçlü bağlar – bağsız (aynı güç)",r,r.G-r.M>=3,"bağ pası ve top kaybı farkı")}
 {const A=obj(A0),x=ultLine(A);A.x={s:x.str+21*.3,ch:x.ch.map(()=>3),bg:"0".repeat(49)};const B=obj(A0),y=ultLine(B);B.x={s:y.str,ch:y.ch.map(()=>0),bg:"0".repeat(49)};const r=run(A,B,"km");add("Tam kimya (21) – sıfır kimya",r,r.G-r.M>=20,"kimya güce +6,3 olarak yansır")}
 // yetenekler: bir karta yetenek, aynı kadroya karşı
 const SL=ultSL("2-2-2"),fv=SL.findIndex(s=>s[0]==="FV"),df=SL.findIndex(s=>s[0]==="DF");
 for(const[y,j,tk]of[["kaptan",fv],["bitirici",fv],["duvar",df],["penalti",fv],["kontraci",fv,"kontra"]]){const A=obj(A0);A[j]={...A[j],y};const B=obj(A0);if(tk){A.t=tk;B.t=tk}const r=run(A,B,"yt"+y);
   // aynı tohumlarla yeteneksiz maç: fark yeteneğin kendi etkisidir (tohum şansı çıkarılır)
   const A1=obj(A0);if(tk)A1.t=tk;const r0=run(A1,B,"yt"+y),et=(r.G-r.M)-(r0.G-r0.M);out.push({ad:`Yetenek: ${y}`,v:fmt(r)+` · etkisi ${et>=0?"+":""}${et}`,ok:et>=-3&&et<=14,not:"etkisi küçük ve olumlu olmalı (aynı tohumlu yeteneksiz maça göre)"})}
 {const D=obj(A0);D[fv]={...A0[df]};const J=obj(D);J[fv]={...J[fv],y:"joker"};const r=run(J,D,"jk");add("Yetenek: joker (mevki dışında)",r,r.G-r.M>=5,"mevki dışında tam oynamalı")}
 // belirlilik ve kayıt dondurma
 const ka=ultSnap(obj(ultAuto(ids[1]))),kb=ultSnap(obj(ultAuto(ids[3])));
 const seri=()=>{let s="";for(let i=0;i<25;i++){const P=ultPlan(ultFromSnap(ka),ultFromSnap(kb),"don"+i),r=ultResult(P);s+=r.ga+"-"+r.gb+(r.gl[0]?r.gl[0].s:"")+",";const f=ultResult(ultFlip(P));if(f.ga!==r.gb||f.gb!==r.ga)s+="!"}return s};
 const s1=seri(),s2=seri();out.push({ad:"Aynı tohum aynı maç, çevirince ters skor",v:s1===s2&&!s1.includes("!")?"evet":"hayır",ok:s1===s2&&!s1.includes("!")});
 const eski=window.ultBag;window.ultBag=()=>2;for(const x of Object.values(S.stats||{}))if(x){x.goals=(x.goals||0)*10+5;x.ast=(x.ast||0)*7+3}ultEgilim.c=null;
 const s3=seri();window.ultBag=eski;out.push({ad:"Gerçek veri değişince kayıtlı maç aynı",v:s1===s3?"evet":"hayır",ok:s1===s3});
 out.push({ad:"Kadro kaydı boyutu",v:JSON.stringify(ka).length+" karakter",ok:JSON.stringify(ka).length<=3000,not:"sınır 3000"});
 // regresyon: motor 17 bitirici, 40. dakika, kural sızıntısı, paket tohumu, TSİ gün sınırı
 {let uc=0,g40=0,gAll=0,n=0;const tk=["dengeli","hucum","savunma","kontra","pres"];
  for(let i=0;i<200;i++){const A=obj(ultAuto(ids[i%ids.length],"2-2-2"));A.t=tk[i%5];const B=obj(ultAuto(ids[(i+3)%ids.length],"2-2-2"));B.t=tk[(i+2)%5];
   const P=ultPlan(A,B,"rg"+i);n++;let son=null,run=0,dkG={};
   for(const e of P.ev){if(!e.path||!e.path.length||e.fx)continue;const sh=(e.us?"a":"b")+":"+e.path[e.path.length-1];if(sh===son){run++;if(run>=2)uc++}else{son=sh;run=0}if(e.goal){gAll++;dkG[e.dk]=(dkG[e.dk]||0)+1}}
   g40+=dkG[40]||0}
  const ort=gAll/40;out.push({ad:"Üst üste 3 bitirici yok",v:uc+" / "+n+" maç",ok:uc===0});
  out.push({ad:"40. dakika gol yığılması",v:g40+" gol, dakika ort. "+ort.toFixed(1),ok:!ort||g40<=ort*1.3+3,not:"40. dk ortalamanın 1,3 katını aşmasın"})}
 {const g=ultKural()[0],yaban=g==="kimya"?"temel":"kimya";
  out.push({ad:"Haftalık kural rakip kaydından sızmaz",v:ultMacKur({},{kur:yaban})+" / "+ultMacKur({kur:"kimya"},{kur:"kimya"}),ok:ultMacKur({},{kur:yaban})===g&&ultMacKur({kur:"kimya"},{kur:"kimya"})==="kimya"&&ultMacKur({kur:"temel"},{kur:"dar"})===g})}
 {const sA=ultRng(TID+"|"+ids[0]+"|p0")(),sB=ultRng(TID+"|"+ids[1]+"|p0")();
  out.push({ad:"Paket tohumu oyuncuya özel",v:sA===sB?"aynı":"farklı",ok:sA!==sB&&ultPkTohum("p0")===TID+"|"+myPid()+"|p0"})}
 {const a=Date.parse("2026-11-29T23:30:00+03:00"),b=Date.parse("2026-11-30T00:30:00+03:00"),c=Date.parse("2026-11-30T04:00:00+03:00");
  out.push({ad:"Gün ve hafta TSİ 00:00",v:ultTarih(b)+" hafta "+ultHafta(b),ok:ultHafta(b)===ultHafta(c)&&ultHafta(b)===ultHafta(a)+1&&ultTarih(a)==="2026-11-29"&&ultTarih(b)==="2026-11-30"})}
 {const iz=P=>P.ev.map(e=>[e.us?1:0,e.dk,e.fx||e.kind||"",e.goal?1:0,(e.path||[]).join(".")].join("/")).join("|");
  const A=obj(ultAuto(ids[0],"2-2-2")),B=obj(ultAuto(ids[3],"2-3-1")),seed="eski-mac-16";
  const P=__P(A,B,seed,16),R=ultResult(P),kayit={ga:R.ga,gb:R.gb,v:16,motor_v:16};
  const v=ultMvOku(kayit),P2=__P(A,B,seed,v),R2=ultResult(P2);
  const et=ultMvOku({ga:R.ga,gb:R.gb}),P3=__P(A,B,seed,et);
  let fark=false;for(let i=0;i<80&&!fark;i++){const a=obj(ultAuto(ids[i%ids.length],"2-2-2")),b=obj(ultAuto(ids[(i+4)%ids.length],"2-2-2"));if(iz(__P(a,b,"k"+i,16))!==iz(__P(a,b,"k"+i,17)))fark=true}
  out.push({ad:"Eski kayıt aynı tekrar",v:R2.ga+"-"+R2.gb+" motor "+v+(fark?" · 17 ayrı":" · 17 aynı"),ok:v===16&&iz(P2)===iz(P)&&R2.ga===R.ga&&R2.gb===R.gb&&et===1&&iz(P3)===iz(__P(A,B,seed,1))&&ultMvYeni("2026-11-29")===16&&ultMvYeni("2026-11-30")===17&&fark})}
 return JSON.stringify(out)})()
