/* Motor 20 — 7'li saha. Saf modül: DOM yok. Kayan nokta, üstel fonksiyon ve rastgele sayı üreticisi dışında rastgelelik yok.
   Aynı tohum + aynı girdi her cihazda aynı olayı üretir. Eski motorlara dokunmaz.
   1 adım = 12 sn maç saati (200 adım = 40 dakika). Oynatıcıda 1x yaklaşık 5 gerçek dakika.
   Her oyuncu kendi gücüyle oynar: pas veren, topu kapan, şut atan, kaleci, kornerde kafa vuran.
   Enerji düşer; yorgun oyuncu zayıflar, giren yedek tazedir. Maç Planı (devre arası taktiği, skora göre
   taktik, planlı yedek) kullanıcı o şeyi kendisi değiştirene kadar uygulanır. */
(function(root){
"use strict";
const MV=20,BEAT=200,DK=40;
const TACS=["dengeli","hucum","savunma","kontra","pres"];
// taş-kağıt-makas: anahtar, değerini yener (Dengeli kimseyi yenmez, kimseye yenilmez)
const YEN={kontra:"hucum",hucum:"savunma",savunma:"pres",pres:"kontra"};
// ayar (binde): kalibrasyon tests/motor20.js
const K={
  shotZ:[0,30,250],          // bölgeye göre şut denemesi (kendi yarı, orta, hücum)
  rolSut:{FV:150,OS:95,DF:45,KL:0},
  pasT:800,                  // pas başarısı tabanı
  ileri:[560,470,0],         // başarılı pasın topu bir bölge ileri taşıma olasılığı
  qT:210,                    // şut kalitesi tabanı
  qSh:6,qGk:3,qDf:3,         // şutçu, kaleci, en yakın savunmacı (puan başına binde)
  yen:{q:18,s:12,p:6},      // taktik üstünlüğü: şut kalitesi, şut sıklığı, pas
  gapP:7,gapS:6,gapQ:11,      // takım gücü farkı (0,1 güç birimi) etkileri
  faul:30,                   // adım başına faul (binde)
  enD:[30,36,27,33,40],      // adım başına enerji düşüşü (onda bir, 1000 üzerinden), taktiğe göre
  kontra:[0,0,0,170,0],      // top kazanınca hızlı hücum olasılığı (yalnız Kontra'da anlamlı)
  sakat:7                    // takım başına adım başına sakatlık (on binde)
};
function fnv(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0||1}
function rng(seed){let x=fnv(seed);return function(){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x>>>0}}
function isqrt(n){if(n<=0)return 0;let x=n,y=(x+1)>>1;while(y<x){x=y;y=(x+((n/x)|0))>>1}return x}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function tacOk(t){return TACS.indexOf(t)>=0?t:"dengeli"}
// a, b'yi yenerse +1, b a'yı yenerse -1
function ust(a,b){return YEN[a]===b?1:YEN[b]===a?-1:0}
function pack(t){
  const oy=(t.oy||[]).slice(0,7);
  while(oy.length<7)oy.push({pid:"",r:60,rol:"OS",y:""});
  const pl=t.pl&&typeof t.pl==="object"?t.pl:null;
  const uy={};if(t.uy&&typeof t.uy==="object")for(const k of TACS)uy[k]=clamp(t.uy[k]|0,-1,1);
  return {str:t.str|0,pen:t.pen|0,tac:tacOk(t.tac),uy,
    ht:t.ht&&TACS.indexOf(t.ht)>=0?t.ht:null,pl:pl?{o:TACS.indexOf(pl.o)>=0?pl.o:null,g:TACS.indexOf(pl.g)>=0?pl.g:null,b:TACS.indexOf(pl.b)>=0?pl.b:null}:null,
    oy:oy.map((p,i)=>({i,pid:p.pid||"",r:(p.r|0)||60,rol:p.rol||"OS",rl:Array.isArray(p.rl)?p.rl:[p.rol||"OS"],y:p.y||"",cap:p.cap?1:0,yer:p.yer===0?0:1,k:clamp(p.k|0,0,3),out:p.pid?0:1,sakat:0,sari:0,en:1000,yor:0})),
    yd:(t.yd||[]).slice(0,3).map(y=>({pid:y.pid||"",r:(y.r|0)||60,rol:y.rol||"OS",rl:Array.isArray(y.rl)?y.rl:[y.rol||"OS"],y:y.y||""}))};
}
function createMatch(opt){
  const o=opt||{},A=pack(o.a||{}),B=pack(o.b||{}),R=rng(o.seed||"0"),T=[A,B];
  const kopya=L=>Array.isArray(L)?L.map(c=>c&&typeof c==="object"?Object.assign({},c,Array.isArray(c.s)?{s:c.s.slice()}:null):c):null;
  const KR=[kopya(o.a&&o.a.kr),kopya(o.b&&o.b.kr)],krN=[0,0];
  const inputs=[].concat((o.a&&o.a.in)||[],(o.b&&o.b.in)||[],o.inputs||[]).map(x=>Object.assign({},x)).sort((x,y)=>(x.dk|0)-(y.dk|0));
  // kullanıcı bir şeyi kendisi yönettiyse plan o konuda o dakikadan sonra geri çekilir (önceki olaylar değişmez)
  const elT=[99,99],elS=[99,99];
  for(const x of inputs){const si=x.side==="b"?1:0,d=x.dk|0;if(x.tip==="tak")elT[si]=Math.min(elT[si],d);else if(x.tip==="deg")elS[si]=Math.min(elS[si],d)}
  for(let si=0;si<2;si++){const L=KR[si];if(!L||!L.length)continue;const c1=L[0],c2=L[1];
    if(c1&&typeof c1==="object"&&c1.p!==1){elT[si]=Math.min(elT[si],21);elS[si]=Math.min(elS[si],21)}
    else if(c2&&typeof c2==="object"){if(c2.t)elT[si]=Math.min(elT[si],31);if(Array.isArray(c2.s))elS[si]=Math.min(elS[si],31)}}
  const gap=clamp((A.str-B.str)-A.pen+B.pen,-120,120);
  const ev=[],sk=[0,0],tac=[A.tac,B.tac],ham=[0,0],subN=[0,0],ydK=[[],[]];
  const st={sut:[0,0],isb:[0,0],gol:[0,0],faul:[0,0],sari:[0,0],kirmizi:[0,0],kor:[0,0],tac:[0,0],pen:[0,0],pas:[0,0],pasOk:[0,0],xg:[0,0],sakat:[0,0]};
  const dkGol={},hist=[[-1,-1],[-1,-1]],enS=[[],[]],enG=[[],[]];
  for(let si=0;si<2;si++)for(let j=0;j<7;j++){enS[si].push([100]);enG[si].push(0)}
  let hsh=fnv(o.seed||"0");
  function mix(n){hsh^=n>>>0;hsh=Math.imul(hsh^(hsh>>>16),2246822507)>>>0}
  const r1000=()=>R()%1000;
  // oyuncunun o anki gücü: mevkisi dışında %88, kimya, yorgunluk, sakatlık
  function guc(p){if(!p||p.out)return 0;let g=p.yer?p.r*10:p.r*88/10|0;g+=p.k*6;g-=(1000-p.en)/6|0;if(p.sakat)g-=80;return g}// onda bir puan
  function canli(si){const L=[];for(let j=0;j<7;j++){const p=T[si].oy[j];if(p&&!p.out&&p.pid)L.push(j)}return L}
  function sayi(si){return canli(si).length}
  function kaleci(si){const p=T[si].oy[0];return p&&!p.out&&p.pid?p:null}
  // ağırlıklı seçim: w(j) >= 0
  function sec(si,w,ban){let top=0;const L=[];for(const j of canli(si)){if(ban&&ban.indexOf(j)>=0)continue;const v=w(T[si].oy[j],j)|0;if(v>0){L.push([j,v]);top+=v}}if(!top)return -1;let x=R()%top;for(const[j,v]of L){if(x<v)return j;x-=v}return L[L.length-1][0]}
  // bölgede topu alan: hücumda forvet, ortada orta saha, geride defans
  const RW=[{KL:6,DF:40,OS:30,FV:8},{KL:0,DF:16,OS:45,FV:30},{KL:0,DF:7,OS:34,FV:52}];
  function alici(si,z,ban){return sec(si,p=>p.rol==="KL"&&z>0?0:(RW[z][p.rol]||10)*(guc(p)/10|0)/70+1,ban)}
  // savunan: topun olduğu bölgeye göre rakip oyuncu
  const DW=[{KL:0,DF:6,OS:30,FV:50},{KL:0,DF:30,OS:50,FV:20},{KL:4,DF:60,OS:30,FV:6}];
  function savunan(si,z){return sec(si,p=>DW[z][p.rol]||5)}
  // şutçu: üst üste üçüncü kez aynı oyuncu bitiremez (motor 17 kuralı)
  function ucuncu(si,j){const h=hist[si];return h[0]===j&&h[1]===j}
  function note(si,j){const h=hist[si];h[0]=h[1];h[1]=j}
  function ban3(si){const h=hist[si];return h[0]>=0&&h[0]===h[1]?[h[0]]:[]}
  function yetenek(si,y){for(const j of canli(si))if(T[si].oy[j].y===y)return j;return -1}
  function ustaj(si){const j=yetenek(si,"penalti");if(j>=0)return j;return sec(si,p=>p.rol==="KL"?0:(p.rol==="FV"?3:p.rol==="OS"?2:1)*(guc(p)/10|0))}
  function tDeg(si,t,dk,neden){if(!t||TACS.indexOf(t)<0||tac[si]===t)return;tac[si]=t;ev.push({fx:"tak",us:si===0,dk,t});mix(3);mix(dk);mix(si)}
  function degis(si,j,yd,dk){const Tm=T[si];if(!yd||j<1||j>6||!Tm.oy[j]||Tm.oy[j].out&&!Tm.oy[j].sakat||subN[si]>=3)return false;if(Tm.oy.some(q=>q&&!q.out&&q.pid===yd.pid))return false;
    const old=Tm.oy[j],rol=old.rol;Tm.oy[j]={i:j,pid:yd.pid,r:yd.r,rol,rl:yd.rl,y:yd.y,cap:0,yer:yd.rl.indexOf(rol)>=0||yd.y==="joker"?1:0,k:0,out:0,sakat:0,sari:0,en:1000,yor:0};subN[si]++;enG[si][j]=dk;
    ev.push({fx:"deg",us:si===0,dk,j,c:{pid:yd.pid,r:yd.r},o:old.pid});mix(2);mix(j);return true}
  function girdi(dk){for(const x of inputs){if((x.dk|0)!==dk||x._u)continue;x._u=1;const si=x.side==="b"?1:0;
    if(x.tip==="tak"){if(ham[si]>=3)continue;ham[si]++;tDeg(si,x.t,dk)}
    else if(x.tip==="deg"){const yi=x.yd|0;if(ydK[si].indexOf(yi)>=0)continue;if(degis(si,x.j|0,T[si].yd[yi],dk))ydK[si].push(yi)}}}
  // devre arası (21') ve 70' (31') kararları
  function karar(si,dk){const L=KR[si];if(!L)return;const n=dk>=31?1:0;if(krN[si]>n)return;krN[si]=n+1;const c=L[n];if(!c||typeof c!=="object"||c.p===1)return;
    if(c.t)tDeg(si,c.t,dk);if(Array.isArray(c.s)){const yi=+c.s[1];if(ydK[si].indexOf(yi)<0&&degis(si,+c.s[0],T[si].yd[yi],dk))ydK[si].push(yi)}}
  // Maç Planı
  const planT=[0,0];
  function plan(si,dk){const Tm=T[si];
    if(dk<elT[si]){if(dk===21&&Tm.ht&&!planT[si]){planT[si]=1;tDeg(si,Tm.ht,dk)}
      else if(dk===27&&Tm.pl&&planT[si]<2){planT[si]=2;const df=sk[si]-sk[si^1],t=df>0?Tm.pl.o:df<0?Tm.pl.g:Tm.pl.b;if(t)tDeg(si,t,dk)}}
    if(dk<elS[si]&&dk>=29&&(dk-29)%3===0&&subN[si]<3){
      for(let yi=0;yi<Tm.yd.length;yi++){if(ydK[si].indexOf(yi)>=0)continue;const y=Tm.yd[yi];let bj=-1,bv=1e9;
        for(let j=1;j<7;j++){const p=Tm.oy[j];if(!p||p.out&&!p.sakat||!p.pid)continue;if(y.rl.indexOf(p.rol)<0&&y.y!=="joker")continue;if(y.r<p.r-4)continue;const v=guc(p)-y.r*10;if(v<bv){bv=v;bj=j}}
        if(bj>=0&&bv<-15){if(degis(si,bj,y,dk))ydK[si].push(yi);break}
        ydK[si].push(yi);break}}}
  function yorul(si,dk){const Tm=T[si],kap=Tm.oy.some(p=>p&&!p.out&&(p.y==="kaptan"||p.cap)),d0=K.enD[TACS.indexOf(tac[si])];
    for(let j=0;j<7;j++){const p=Tm.oy[j];if(!p||p.out||!p.pid)continue;let d=j===0?d0/3|0:d0;if(kap)d=d*88/100|0;p.en=clamp(p.en-(d/10|0)-((R()%10)<(d%10)?1:0),0,1000);
      if(!p.yor&&p.en<450&&j>0){p.yor=1;ev.push({fx:"yor",us:si===0,dk,j});mix(5);mix(j)}}}
  // şut olayı
  function sut(si,dk,kind,path,kp,q,from){
    q=clamp(q,30,kind==="pen"?930:560);
    const goal=r1000()<q,sot=goal||r1000()<(kind==="pen"?600:360);
    st.sut[si]++;st.xg[si]+=q;if(sot)st.isb[si]++;
    let gdk=dk;if(goal){dkGol[dk]=(dkGol[dk]||0)+1;if(dkGol[dk]>2&&dk<DK){dkGol[dk]--;gdk=dk+1;dkGol[gdk]=(dkGol[gdk]||0)+1}st.gol[si]++;sk[si]++}
    const e={us:si===0,dk:gdk,kind,path,kp,goal,miss:!goal&&!sot,q:q/1000,from};if(!goal)e.o=sot?"kur":(R()%6===0?"direk":"aut");
    ev.push(e);note(si,path[path.length-1]);mix(12);mix(path[path.length-1]);mix(goal?1:0);mix(gdk);
    return {goal,sot}}
  function kalite(si,j,dfj,kind){
    const sh=T[si].oy[j],gk=kaleci(si^1),df=dfj>=0?T[si^1].oy[dfj]:null;
    let q=K.qT+(((guc(sh)-700)*K.qSh)/10|0)-(gk?(((guc(gk)-700)*K.qGk)/10|0):-120)-(df?(((guc(df)-700)*K.qDf)/10|0):0);
    q+=ust(tac[si],tac[si^1])*K.yen.q+((si?-gap:gap)*K.gapQ/10|0);
    if(sh.y==="bitirici")q+=55;
    q+=(T[si].uy[tac[si]]|0)*16;// kadronun taktiğe uyumu
    if(T[si^1].oy.some(p=>p&&!p.out&&p.y==="duvar"&&(p.rol==="DF"||p.rol==="KL")))q-=22;
    if(sayi(si^1)<sayi(si))q+=35;
    if(tac[si^1]==="savunma")q-=(tac[si]==="hucum"?6:16);
    if(kind==="kon")q+=20+(tac[si^1]==="hucum"?15:0);
    return q}
  // maç
  let poss=R()&1,z=1,car=-1,chain=[],kpL=[],kont=0;
  const ilk=poss;
  function basla(si){poss=si;z=1;chain=[];kpL=[];kont=0;car=alici(si,1)}
  basla(poss);
  for(let b=0;b<BEAT;b++){
    const dk=clamp(1+((b*DK/BEAT)|0),1,DK),yeniDk=b===0||dk!==clamp(1+(((b-1)*DK/BEAT)|0),1,DK);
    if(yeniDk){
      if(dk===21){basla(ilk^1)}// ikinci yarı: diğer takım başlar
      for(let si=0;si<2;si++){if(dk===21||dk===31)karar(si,dk);plan(si,dk)}
      girdi(dk);
      for(let si=0;si<2;si++)for(let j=0;j<7;j++){const p=T[si].oy[j];enS[si][j][dk]=p&&p.pid&&!p.out?(p.en/10|0):null}
    }
    yorul(0,dk);yorul(1,dk);
    // sakatlık: o oyuncu maçın kalanında zayıf oynar (sonraki maça taşınmaz)
    for(let si=0;si<2;si++)if((R()%10000)<K.sakat){const L=canli(si).filter(j=>j>0&&!T[si].oy[j].sakat);if(L.length){const j=L[R()%L.length];T[si].oy[j].sakat=1;st.sakat[si]++;ev.push({fx:"yor",us:si===0,dk,j,sak:1});mix(6);mix(j)}}
    if(car<0||!T[poss].oy[car]||T[poss].oy[car].out){car=alici(poss,z);if(car<0){basla(poss^1);continue}}
    const si=poss,de=si^1,p=T[si].oy[car],dfj=savunan(de,2-z),df=dfj>=0?T[de].oy[dfj]:null;
    const t=tac[si],u=ust(t,tac[de]),geride=sk[si]<sk[de],onde=sk[si]>sk[de]+1;
    // faul
    let fP=K.faul+(tac[de]==="pres"?16:0)+(z===2?8:0);
    if(df&&r1000()<fP){
      st.faul[de]++;let fx="faul";const rr=r1000();
      if(rr<165){df.sari++;if(df.sari>=2){fx="kirmizi";df.out=1;st.kirmizi[de]++}else{fx="sari";st.sari[de]++}}
      else if(rr<146){fx="kirmizi";df.out=1;st.kirmizi[de]++}
      ev.push({fx,us:de===0,dk,j:dfj});mix(10);mix(dk);mix(dfj);
      if(z===2){
        if(r1000()<150){// ceza sahasında: penaltı
          st.pen[si]++;let tj=yetenek(si,"penalti");if(tj<0||ucuncu(si,tj))tj=sec(si,q=>q.rol==="KL"?0:(q.rol==="FV"?3:2)*(guc(q)/10|0),ban3(si));
          if(tj>=0){const tp=T[si].oy[tj],gk=kaleci(de);let q=740+(((guc(tp)-700)*3)/10|0)-(gk?(((guc(gk)-700)*4)/10|0):-150)+(tp.y==="penalti"?80:0);
            sut(si,dk,"pen",[tj],[],q,[50,si===0?12:88])}
          basla(de);continue}
        if(r1000()<550){// serbest vuruş
          let tj=ustaj(si);if(tj>=0&&ucuncu(si,tj))tj=sec(si,q=>q.rol==="KL"?0:guc(q)/10|0,ban3(si));if(tj>=0){const tp=T[si].oy[tj];let q=kalite(si,tj,-1,"sv")-90+(tp.y==="penalti"?70:0);const r=sut(si,dk,"sv",[tj],[],q,[clamp(30+(R()%40),8,92),si===0?24:76]);if(r.goal){basla(de);continue}}
          basla(de);continue}
      }
      continue}
    // hızlı hücum (kontra): top kazanıldıktan hemen sonra
    if(kont){kont=0;z=2;let kj=car;if(ucuncu(si,kj)){const x=alici(si,2,ban3(si).concat(chain));if(x>=0)kj=x}kpL.push(true);
      const q=kalite(si,kj,dfj,"kon");const r=sut(si,dk,"kon",chain.concat([kj]).slice(-3),kpL.slice(-2),q,[clamp(20+(R()%60),8,92),si===0?30:70]);
      if(r.goal)basla(de);else{if(r.sot&&r1000()<300)korner(si,dk);basla(de)}continue}
    // şut
    let sP=K.shotZ[z];if(z===2){sP+=K.rolSut[p.rol]||40;sP+=u*K.yen.s;sP+=((si?-gap:gap)*K.gapS/10|0);if(t==="hucum")sP+=40;if(t==="savunma")sP-=35;if(tac[de]==="savunma")sP-=10;if(geride&&dk>=30)sP+=40;if(onde&&dk>=30)sP-=30;if(sayi(si)<sayi(de))sP-=40;if(p.y==="bitirici")sP+=30;sP+=(T[si].uy[t]|0)*8}
    if(ucuncu(si,car)||p.rol==="KL")sP=0;
    if(r1000()<clamp(sP,0,800)){
      const q=kalite(si,car,dfj,"ak");const path=chain.concat([car]).slice(-3);const kp=kpL.slice(-(path.length-1));while(kp.length<path.length-1)kp.unshift(false);
      const r=sut(si,dk,"ak",path,kp,q,[clamp(25+(R()%50),8,92),si===0?18+(R()%14):68+(R()%14)]);
      if(r.goal){basla(de);continue}
      if(r.sot&&r1000()<420){korner(si,dk);basla(de);continue}
      basla(de);z=0;car=alici(de,0);continue}
    // pas
    st.pas[si]++;
    const kap=T[si].oy.some(q=>q&&!q.out&&(q.y==="kaptan"||q.cap));
    let pP=K.pasT+((guc(p)-(df?guc(df):650))*2/10|0)+u*K.yen.p+((si?-gap:gap)*K.gapP/10|0)+(kap&&geride?25:0)-(tac[de]==="pres"?25:0)-(z===2?70:0);
    if(sayi(si)<sayi(de))pP-=40;
    if(r1000()<clamp(pP,450,950)){
      st.pasOk[si]++;const ileri=r1000()<K.ileri[z]+(t==="hucum"?60:0)-(t==="savunma"?50:0)+(t==="kontra"?-40:0);
      const nz=ileri?Math.min(2,z+1):z;const rj=alici(si,nz,[car]);
      if(rj>=0){chain.push(car);kpL.push(nz===2&&z<2);if(chain.length>4){chain.shift();kpL.shift()}car=rj;z=nz}
      // taç
      if(r1000()<18){st.tac[si]++;ev.push({fx:"tac",us:si===0,dk,j:car,side:(R()&1)?6:94});mix(14);mix(dk)}
    }else{
      // top kaybı: hücum bölgesine gelmiş bir atak ekranda görünür
      if(z===2&&chain.length>=1&&!ucuncu(si,car)){const path=chain.concat([car]).slice(-3),kp=kpL.slice(-(path.length-1));while(kp.length<path.length-1)kp.unshift(false);note(si,car);
        ev.push({us:si===0,dk,kind:"ak",path,kp,lost:{how:r1000()<500?"ara":"calim",j:dfj},goal:false,miss:false});mix(15);mix(dk)}
      const yz=2-z;basla(de);z=yz;car=dfj>=0&&!T[de].oy[dfj].out?dfj:alici(de,yz);
      if(z<=1){const kc=K.kontra[TACS.indexOf(tac[de])]+(T[de].oy.some(q=>q&&!q.out&&q.y==="kontraci")?150:0)+(tac[si]==="hucum"?60:0);if(r1000()<kc){kont=1;const kj=yetenek(de,"kontraci");chain=[car];kpL=[];car=kj>=0&&kj!==chain[0]?kj:alici(de,2,[chain[0]]);if(car<0){kont=0;car=chain[0]}}}
    }
  }
  function korner(si,dk){st.kor[si]++;const tj=ustaj(si);if(tj<0)return;const hj=sec(si,p=>p.rol==="KL"?0:(p.rol==="DF"?5:p.rol==="FV"?4:2)*(guc(p)/10|0),[tj].concat(ban3(si)));if(hj<0)return;
    const gk=kaleci(si^1),hp=T[si].oy[hj];let q=95+(((guc(hp)-700)*3)/10|0)-(gk?(((guc(gk)-700)*3)/10|0):-80)+(T[si].oy[tj].y==="penalti"?35:0)+ust(tac[si],tac[si^1])*20;
    sut(si,dk,"kor",[tj,hj],[true],q,[(R()&1)?3:97,si===0?2:98])}
  for(let si=0;si<2;si++)for(let j=0;j<7;j++){const L=enS[si][j];for(let d=1;d<=DK;d++)if(L[d]===undefined)L[d]=L[d-1]===undefined?100:L[d-1]}
  const istat={gol:st.gol[0]+st.gol[1],sut:st.sut[0]+st.sut[1],isb:st.isb[0]+st.isb[1],faul:st.faul[0]+st.faul[1],sari:st.sari[0]+st.sari[1],kirmizi:st.kirmizi[0]+st.kirmizi[1],kor:st.kor[0]+st.kor[1],tac:st.tac[0]+st.tac[1],pen:st.pen[0]+st.pen[1],pas:st.pas[0]+st.pas[1],pasOk:st.pasOk[0]+st.pasOk[1],xg:st.xg[0]+st.xg[1],sakat:st.sakat[0]+st.sakat[1],ga:st.gol[0],gb:st.gol[1],dk:dkGol};
  const played={ev,frames:null,hash:(hsh>>>0),istat,v:MV,en:{a:enS[0],b:enS[1],g:{a:enG[0],b:enG[1]}}};
  return {play(){return played},events(){return ev},hash(){return hsh>>>0},snapshot(){return {v:MV,tac:tac.slice(),gol:st.gol.slice()}},step(){return played},istat(){return istat}};
}
root.Motor20={createMatch,MV,isqrt,YEN};
if(typeof module!=="undefined"&&module.exports)module.exports=root.Motor20;
})(typeof globalThis!=="undefined"?globalThis:this);
