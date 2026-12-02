// motor20.js kopyası (ES modülü), sunucudaki skor hesabı (supabase/functions/ult-skor) için. Elle düzenlenmez: sh tools/skor-surum.sh
const module = { exports: {} };
/* Motor 20 · Saha — 7'li halı saha simülasyonu. Saf modül: DOM yok.
   Saha 30 × 50 m (santimetre). 1 adım = 0,1 sn maç saati; 40 dakika = 24.000 adım (ekranda 90 dakika).
   14 oyuncu ve top konumla oynar. Topu olan oyuncu her 0,3–0,5 sn'de pas, ara pası, şut ya da top sürme seçer;
   sonucu topun gidişi ve oyuncuların topa yetişmesi belirler. Faul ikili mücadeleden, korner ve taç topun
   çizgiden çıkmasından, kurtarış kalecinin topa yetişmesinden doğar.
   Yalnız tam sayı, + − × ÷ ve karekök. Aynı tohum ve aynı girdiler her cihazda aynı maçı verir.
   Yön: a takımı y=0 kalesine (ekranın üstü) hücum eder, kendi kalesi y=L'de. */
(function(root){
"use strict";
const MV=23,W=3000,L=5000,TICK=10,DKT=600,DK=40,NT=DK*DKT;
const GOAL=420,BOXW=1600,BOXD=900,PEN=700;
const TACS=["dengeli","hucum","savunma","kontra","pres"];
const YEN={kontra:"hucum",hucum:"savunma",savunma:"pres",pres:"kontra"};
const TK={
  dengeli:{blok:1350,ac:600,pres:1,pm:850,kos:1,dir:0,sut:0,hiz:0},
  hucum:  {blok:1550,ac:620,pres:1,pm:1000,kos:2,dir:1,sut:-2,hiz:1},
  savunma:{blok:1200,ac:580,pres:1,pm:700,kos:0,dir:0,sut:2,hiz:-1},
  kontra: {blok:1250,ac:600,pres:1,pm:750,kos:1,dir:1,sut:0,hiz:0},
  pres:   {blok:1550,ac:600,pres:2,pm:1500,kos:1,dir:0,sut:0,hiz:1}
};
const K={
  ka:32,ka2:18,uy:10,yen:28,m:{"dengeli>hucum":-11,"dengeli>kontra":3,"dengeli>pres":6,"dengeli>savunma":-12,"hucum>kontra":33,"hucum>pres":11,"hucum>savunma":-23,"kontra>pres":24,"kontra>savunma":-16,"pres>savunma":6},gap:10,sutHiz:2300,pasHiz:1350,araHiz:1650,surt:24,kes:25,kontrol:70,mudahale:95,
  faul:66,dene:30,sari:105,kirmizi:2,glReak:2,ulas:5,kurt:[905,770,600,420,190],yorul:190,enerji:[20,24,17,20,28],
  sakat:28,yorSon:135,klDk:38,klBos:1200,klSut:260,bitir:220,krAtak:90
};
function fnv(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0||1}
function rng(seed){let x=fnv(seed);return function(){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x>>>0}}
function isqrt(n){n=Math.floor(n);if(n<=0)return 0;let x=Math.floor(Math.sqrt(n));while(x*x>n)x--;while((x+1)*(x+1)<=n)x++;return x}// sonuç tam sayı olarak kesin
function clamp(v,a,b){return v<a?a:v>b?b:v}
function dv(a,b){return Math.trunc(a/b)}
function tacOk(t){return TACS.indexOf(t)>=0?t:"dengeli"}
function ust(a,b){return YEN[a]===b?1:YEN[b]===a?-1:0}
// taktik eşleşmesi (binde): taş-kâğıt-makas + kalibrasyon düzeltmesi. Simetrik değil, ters eşleşmede eksi
function eslesme(a,b){if(a===b)return 0;const k=a<b?a+">"+b:b+">"+a,v=(K.m[k]|0);return ust(a,b)*K.yen+(a<b?v:-v)}
function yerler(form){
  const f=form||"2-2-2";
  const rows=f==="2-3-1"?[0,1,1,2,2,2,3]:f==="3-2-1"?[0,1,1,1,2,2,3]:f==="3-1-2"?[0,1,1,1,2,3,3]:f==="2-1-3"?[0,1,1,2,3,3,3]:f==="1-2-3"?[0,1,2,2,3,3,3]:f==="3-3-0"?[0,1,1,1,2,2,2]:[0,1,1,2,2,3,3];
  const D=[250,1300,2400,3500],out=[];
  for(let i=0;i<7;i++){const r=rows[i];let n=0,k=0;for(let j=0;j<7;j++)if(rows[j]===r){if(j<i)k++;n++}
    const x=n===1?W/2:600+dv(k*(W-1200),n-1);out.push({r,d:D[r],x})}
  return out}
function pack(t){
  const oy=(Array.isArray(t.oy)?t.oy:[]).slice(0,7).map(p=>p&&typeof p==="object"?p:{});while(oy.length<7)oy.push({pid:"",r:60,rol:"OS",y:""});
  // koruma: kalede biri ve sahada en az 4 oyuncu olur (eksik kayıtta motor durmasın; boşluğa zayıf bir tamamlayıcı girer)
  if(!oy[0].pid)oy[0]=Object.assign({},oy[0],{pid:"_k0",r:50,rol:"KL",rl:["KL"],y:""});
  for(let i=1,n=oy.slice(1).filter(p=>p.pid).length;i<7&&n<4;i++)if(!oy[i].pid){oy[i]=Object.assign({},oy[i],{pid:"_k"+i,r:50,rol:oy[i].rol||"OS",y:""});n++}
  const pl=t.pl&&typeof t.pl==="object"?t.pl:null,uy={};if(t.uy&&typeof t.uy==="object")for(const k of TACS)uy[k]=clamp(t.uy[k]|0,-1,1);
  const at=(p)=>{const r=(p.r|0)||60,a=Array.isArray(p.a)&&p.a.length>=5?p.a.map(v=>clamp(v|0,30,99)):[r,r,r,r,r,r];if(a.length<6)a.push(dv(a[3]+a[4],2));return a};
  return {str:t.str|0,pen:t.pen|0,tac:tacOk(t.tac),uy,form:t.form||"2-2-2",
    ht:t.ht&&TACS.indexOf(t.ht)>=0?t.ht:null,pl:pl?{o:TACS.indexOf(pl.o)>=0?pl.o:null,g:TACS.indexOf(pl.g)>=0?pl.g:null,b:TACS.indexOf(pl.b)>=0?pl.b:null}:null,
    oy:oy.map((p,i)=>({i,pid:p.pid||"",r:(p.r|0)||60,a:at(p),rol:p.rol||"OS",rl:Array.isArray(p.rl)?p.rl:[p.rol||"OS"],yt:p.y||"",cap:p.cap?1:0,yer:p.yer===0?0:1,k:clamp(p.k|0,0,3),out:p.pid?0:1})),
    yd:(t.yd||[]).slice(0,3).map(y=>({pid:y.pid||"",r:(y.r|0)||60,a:at(y),rol:y.rol||"OS",rl:Array.isArray(y.rl)?y.rl:[y.rol||"OS"],yt:y.y||""}))};
}
function createMatch(opt){
  // V: kaydın motor sürümü. Motor 22 kuralları (son 10 dakikada yorgunluk, geride kalan takımın kalecisinin son dakikalarda öne çıkması, uzatma) yalnız V>=22 maçlarda işler; 20–21 maçlar aynı oynar.
  const o=opt||{},V=(o.v|0)>=20?(o.v|0):MV,V22=V>=22,V23=V>=23,T=[pack(o.a||{}),pack(o.b||{})],R=rng(o.seed||"0"),r1000=()=>R()%1000;
  const kopya=Lr=>Array.isArray(Lr)?Lr.map(c=>c&&typeof c==="object"?Object.assign({},c,Array.isArray(c.s)?{s:c.s.slice()}:null):c):null;
  const KR=[kopya(o.a&&o.a.kr),kopya(o.b&&o.b.kr)],krN=[0,0];
  const inputs=[].concat((o.a&&o.a.in)||[],(o.b&&o.b.in)||[],o.inputs||[]).map(x=>Object.assign({},x)).sort((x,y)=>(x.dk|0)-(y.dk|0));
  // Maç Planı ne zaman işler: kullanıcı o türde (taktik / değişiklik) bir hamle yapana kadar; "ai" girdisi (maçtan 60 sn ayrı kalan taraf) planı o dakikadan yeniden açar.
  // Aynı dakikada kullanıcı hamlesi "ai"den önce gelir. Bir girdi yalnız kendi dakikasından sonrasını etkiler.
  const LT=[[],[]],LS=[[],[]];
  for(const x of inputs){const si=x.side==="b"?1:0,d=x.dk|0;if(x.tip==="tak")LT[si].push([d,0]);else if(x.tip==="deg")LS[si].push([d,0]);else if(x.tip==="ai"){LT[si].push([d,1]);LS[si].push([d,1])}
    // motor 21: "insan" = bu takımı maçta bir oyuncu yönetiyor; Maç Planı onun yedeklerini kullanmaz ("ai" gelene kadar)
    else if(x.tip==="insan")LS[si].push([d,0])}
  for(let si=0;si<2;si++){const Lr=KR[si];if(!Lr||!Lr.length)continue;const c1=Lr[0],c2=Lr[1];
    if(c1&&typeof c1==="object"&&c1.p!==1){LT[si].push([21,0]);LS[si].push([21,0])}
    else if(c2&&typeof c2==="object"){if(c2.t)LT[si].push([31,0]);if(Array.isArray(c2.s))LS[si].push([31,0])}}
  for(const L of [LT[0],LT[1],LS[0],LS[1]])L.sort((x,y)=>x[0]-y[0]||y[1]-x[1]);
  const planAcik=(L,dk)=>{let son=null;for(const x of L){if(x[0]>dk)break;son=x}return !son||son[1]===1};
  const gap=clamp((T[0].str-T[1].str)-T[0].pen+T[1].pen,-150,150);
  const avt=si=>eslesme(tac[si],tac[si^1])+((T[si].uy[tac[si]]|0)-(T[si^1].uy[tac[si^1]]|0))*K.uy;// taktik eşleşmesi + kadronun taktiğe uyumu
  const kln=[0,0],kontraT=[-999,-999],tac=[T[0].tac,T[1].tac],ham=[0,0],subN=[0,0],ydK=[[],[]],sk=[0,0],planT=[0,0];
  const ev=[],st={sut:[0,0],isb:[0,0],gol:[0,0],faul:[0,0],sari:[0,0],kirmizi:[0,0],kor:[0,0],tac:[0,0],pen:[0,0],pas:[0,0],pasOk:[0,0],xg:[0,0],sakat:[0,0],top:[0,0]};
  const dkGol={},hist=[[-1,-1],[-1,-1]],enS=[[],[]],enG=[[],[]];
  for(let si=0;si<2;si++)for(let j=0;j<7;j++){enS[si].push([100]);enG[si].push(0)}
  let hsh=fnv(o.seed||"0");const mix=n=>{hsh^=n>>>0;hsh=Math.imul(hsh^(hsh>>>16),2246822507)>>>0};
  const Y=[yerler(T[0].form),yerler(T[1].form)];
  const gy=(si,d)=>si===0?L-d:d,dz=(si,y)=>si===0?L-y:y;
  function yerles(si,j,kick){const p=T[si].oy[j],a=Y[si][j];p.x=a.x;p.y=gy(si,kick?Math.min(a.d,L/2-150):a.d)}
  for(let si=0;si<2;si++)for(let j=0;j<7;j++){Object.assign(T[si].oy[j],{x:0,y:0,en:100000,sari:0,sakat:0,bek:0,yor:0,kos:0,surT:0,hx:0,hy:0});yerles(si,j,true)}
  function gc(p,k){let v=p.a[k]*10;if(V22&&p.eks&&k<=2)v-=p.eks*K.krAtak;v=700+dv((v-700)*(k===0||k===2?K.ka2:K.ka),100);if(!p.yer)v=dv(v*88,100);v+=p.k*8;v-=dv(100000-p.en,2200);if(p.sakat)v-=70;return v}
  function vmax(p){if(p.vt===tik-tik%10&&p.vm)return p.vm;p.vt=tik-tik%10;let v=530+(p.a[4]-60)*3;if(p.rol==="KL")v-=40;v=dv(v*(70000+dv(p.en*3,10)),100000);if(p.sakat)v-=80;p.vm=clamp(v,330,760);return p.vm}
  const CC=[null,null],KAP=[0,0],yenile=()=>{for(let si=0;si<2;si++){const A=[];let kp=0;for(let j=0;j<7;j++){const p=T[si].oy[j];if(p&&p.pid&&!p.out){A.push(j);if(p.yt==="kaptan"||p.cap)kp=1}}CC[si]=A;KAP[si]=kp}};
  const canli=si=>{if(!CC[si])yenile();return CC[si]};
  const kaleci=si=>{const p=T[si].oy[0];return p&&p.pid&&!p.out?p:null};
  const mesafe=(ax,ay,bx,by)=>isqrt((ax-bx)*(ax-bx)+(ay-by)*(ay-by));
  const B={x:W/2,y:L/2,vx:0,vy:0,sah:-1,sj:-1,son:-1,sonJ:-1,hedef:-1};
  let PR=null,DS=[-1,-1],possT=0,FB=[],tik=0,poss=0,karar=0,zincir=[],kpz=[],olu=0,durum=null,beklenen=null;const ilk=R()&1;
  function sec(Ls,w){let top=0;const A=[];for(const x of Ls){const v=Math.max(0,Math.floor(w(x)));if(v>0){A.push([x,v]);top+=v}}if(!top)return Ls.length?Ls[0]:-1;let r=R()%top;for(const[x,v]of A){if(r<v)return x;r-=v}return A[A.length-1][0]}
  function zinc(j){const z=zincir[zincir.length-1]===j?zincir.slice(0,-1):zincir;return z.concat([j]).slice(-3)}
  function zkp(j,n){const z=zincir[zincir.length-1]===j?kpz.slice(0,-1):kpz;return n>0?z.slice(-n):[]}
  function sahip(si,j){B.st=tik;B.sah=si;B.sj=j;B.vx=0;B.vy=0;B.hedef=-1;const p=T[si].oy[j];B.x=p.x;B.y=p.y;B.son=si;B.sonJ=j;
    if(poss!==si){poss=si;zincir=[];kpz=[];possT=tik}karar=tik+3+(R()%3)}
  function serbest(){B.sah=-1;B.sj=-1}
  function vur(si,j,tx,ty,hiz){B.t0=tik;const d=mesafe(B.x,B.y,tx,ty)||1;B.vx=dv((tx-B.x)*hiz,d);B.vy=dv((ty-B.y)*hiz,d);serbest();B.son=si;B.sonJ=j}
  function note(si,j){const h=hist[si];h[0]=h[1];h[1]=j}
  const ucuncu=(si,j)=>{const h=hist[si];return h[0]===j&&h[1]===j};
  const yet=(si,y)=>{for(const j of canli(si))if(T[si].oy[j].yt===y)return j;return -1};
  const dkNow=()=>clamp(1+dv(tik,DKT),1,DK);
  const fy=y=>clamp(dv(y*100,L),2,98);
  // poz: ekrandaki oynatıcı için olay anındaki konumlar (yüzde; a0..a6, b0..b6, top; sahada olmayan -1). Hesaba ve özete girmez.
  const pozAl=()=>{const a=[];for(let si=0;si<2;si++)for(let j=0;j<7;j++){const p=T[si].oy[j];if(p&&!p.out&&p.pid)a.push(dv(clamp(p.x,0,W)*100,W),dv(clamp(p.y,0,L)*100,L));else a.push(-1,-1)}/* saha dışına taşan konum 0–100'e kırpılır: -1 yalnız sahada olmayan oyuncu */a.push(dv(clamp(B.x,0,W)*100,W),dv(clamp(B.y,0,L)*100,L));return a};
  function olay(e){if(o.poz){e.ps=pozAl();if(e.path&&e.path.length){const bas=Math.max(possT,tik-60)-1,F=[];for(const f of FB)if(f[0]>=bas)for(let q=1;q<f.length;q++)F.push(f[q]);if(F.length>=60){for(const v of e.ps)F.push(v);e.fr=F}}}ev.push(e);mix(e.dk|0);mix(e.j!=null?e.j:(e.path?e.path[e.path.length-1]:9));mix(e.goal?1:0);mix(tik)}
  function tDeg(si,t,dk){if(!t||TACS.indexOf(t)<0||tac[si]===t)return;tac[si]=t;olay({fx:"tak",us:si===0,dk,t})}
  function degis(si,j,yd,dk){const Tm=T[si],old=Tm.oy[j];if(!yd||j<1||j>6||!old||old.out&&!old.sakat||subN[si]>=3)return false;if(Tm.oy.some(q=>q&&!q.out&&q.pid===yd.pid))return false;
    const rol=old.rol;Tm.oy[j]={i:j,pid:yd.pid,r:yd.r,a:yd.a.slice(),rol,rl:yd.rl,yt:yd.yt,cap:0,yer:yd.rl.indexOf(rol)>=0||yd.yt==="joker"?1:0,k:0,out:0,x:old.x,y:old.y,en:100000,sari:0,sakat:0,bek:0,yor:0,kos:0,surT:0,hx:0,hy:0,eks:old.eks|0};
    if(B.sah===si&&B.sj===j)serbest();CC[0]=CC[1]=null;subN[si]++;enG[si][j]=dk;olay({fx:"deg",us:si===0,dk,j,c:{pid:yd.pid,r:yd.r},o:old.pid});return true}
  function girdi(dk){for(const x of inputs){if((x.dk|0)!==dk||x._u)continue;x._u=1;const si=x.side==="b"?1:0;
    if(x.tip==="tak"){if(ham[si]>=3)continue;ham[si]++;tDeg(si,x.t,dk)}
    else if(x.tip==="deg"){const yi=x.yd|0;if(ydK[si].indexOf(yi)>=0)continue;if(degis(si,x.j|0,T[si].yd[yi],dk))ydK[si].push(yi)}}}
  function kararAn(si,dk){const Lr=KR[si];if(!Lr)return;const n=dk>=31?1:0;if(krN[si]>n)return;krN[si]=n+1;const c=Lr[n];if(!c||typeof c!=="object"||c.p===1)return;
    if(c.t)tDeg(si,c.t,dk);if(Array.isArray(c.s)){const yi=+c.s[1];if(ydK[si].indexOf(yi)<0&&degis(si,+c.s[0],T[si].yd[yi],dk))ydK[si].push(yi)}}
  function plan(si,dk){const Tm=T[si];
    if(planAcik(LT[si],dk)){if(dk===21&&Tm.ht&&!planT[si]){planT[si]=1;tDeg(si,Tm.ht,dk)}
      else if(dk===27&&Tm.pl&&planT[si]<2){planT[si]=2;const df=sk[si]-sk[si^1],t=df>0?Tm.pl.o:df<0?Tm.pl.g:Tm.pl.b;if(t)tDeg(si,t,dk)}}
    if(planAcik(LS[si],dk)&&dk>=29&&(dk-29)%3===0&&subN[si]<3){
      for(let yi=0;yi<Tm.yd.length;yi++){if(ydK[si].indexOf(yi)>=0)continue;const yd=Tm.yd[yi];let bj=-1,bv=1e9;
        for(let j=1;j<7;j++){const p=Tm.oy[j];if(!p||p.out&&!p.sakat||!p.pid)continue;if(yd.rl.indexOf(p.rol)<0&&yd.yt!=="joker")continue;if(yd.r<p.r-4)continue;const v=gc(p,5)-yd.r*10;if(v<bv){bv=v;bj=j}}
        ydK[si].push(yi);if(bj>=0&&bv<-15)degis(si,bj,yd,dk);break}}}
  // motor 22: rakibin kalecisi kalesinden uzakta mı (boş kale)
  function bosKale(si){const gk=kaleci(si^1);return !!gk&&Math.abs(gk.y-(si===0?0:L))>K.klBos}
  function sonSavunan(si){let m=L;for(const j of canli(si)){if(j===0)continue;const d=dz(si,T[si].oy[j].y);if(d<m)m=d}return L-m}// si'nin son savunanı, rakibin gözünden derinlik
  // yerleşim (Buckland "Simple Soccer" düzeni): her oyuncunun dizilişte bir evi var; takım topa göre bütün hâlinde kayar.
  // Topa sahip takım genişler ve derinleşir (hatlar arası ~12 m), savunan takım top ile kalesi arasında sıkışır (hatlar ~6,5 m).
  // Savunmacı adamını kale tarafından ve 2–3 m geriden tutar (üstüne yapışmaz); takım arkadaşları birbirinden en az 4 m ayrı durur.
  function hedef(si,j){const a=Y[si][j],t=TK[tac[si]],bd=dz(si,B.y),bizde=poss===si&&(B.sah===si||B.sah<0);
    if(j===0&&V22&&kln[si]&&bizde){const gx=clamp(W/2+dv((B.x-W/2)*50,100),W/2-700,W/2+700);return[gx,gy(si,clamp(bd-900,1400,L/2+500))]}
    if(j===0){const gx=clamp(W/2+dv((B.x-W/2)*35,100),W/2-260,W/2+260),gd=bd<1800?120+dv(bd,12):160+dv(Math.min(bd,4000)-1800,8);return[gx,gy(si,clamp(gd,90,420))]}
    const r=a.r,yan=W/2-600,genis=dv([0,900,1150,750][r]*t.ac,600)*(bizde?1:0.72),kay=dv((B.x-W/2)*(bizde?22:42),100);
    let x=W/2+dv((a.x-W/2)*genis,yan)+kay,d;
    if(bizde){const m=clamp(bd,1100,L-1300);d=m+[0,-1350,500,650][r]+t.kos*[0,90,140,200][r];
      d=clamp(d,[0,450,850,1300][r],L-[0,1900,1150,650][r]);
      if(r===3&&t.kos>0&&j%2===0){const son=sonSavunan(si^1);d=Math.max(d,Math.min(son+150,L-700))}
      if(r===3&&j%2===1)d=Math.min(d,Math.max(bd+200,L-1800))}
    else{const arka=clamp(bd-950,420,t.blok);d=arka+[0,0,650,1300][r]+(t.pres>1&&r>=2?350:0);
      if(r===1)d=Math.min(d,Math.max(420,bd-250));else if(r===2)d=Math.min(d,Math.max(700,bd+150));
      // adam tutma: kendi bölgesindeki en tehlikeli rakibi kalesi tarafından, mesafeli tutar
      if(r<=2){let m=-1,md=1e9;for(const k of canli(si^1)){if(k===0)continue;const q=T[si^1].oy[k],qd=dz(si,q.y);if(qd>(r===1?3200:3900))continue;const lx=Math.abs(q.x-x)+dv(qd,3);if(lx<md){md=lx;m=k}}
        if(m>=0&&md<1300){const q=T[si^1].oy[m],qd=dz(si,q.y),hd=Math.max(r===1?380:600,qd-(r===1?320:280)),hx=q.x+dv((W/2-q.x)*18,100);d=dv(d*50+hd*50,100);x=dv(x*50+hx*50,100)}}}
    // destek: topu tutana en yakın ön oyuncu boş bir pas açısına koşar
    if(bizde&&B.sah===si&&DS[si]===j){const c=T[si].oy[B.sj],cd=dz(si,c.y);let sx=c.x+(c.x<W/2?650:-650);{let yk=0;for(const k of canli(si^1)){const q=T[si^1].oy[k];if(Math.abs(q.y-c.y)<900)yk+=q.x<c.x?1:-1}if(yk>0)sx=c.x+650;else if(yk<0)sx=c.x-650}
      x=sx;d=clamp(cd+700,600,L-650)}
    // takım arkadaşından en az 4 m uzak
    let tx=clamp(x,150,W-150),ty=gy(si,clamp(d,150,L-150));
    for(let it=0;it<2;it++)for(const k of canli(si)){if(k===j||k===0)continue;const q=T[si].oy[k],qx=q.tx==null?q.x:q.tx,qy=q.ty==null?q.y:q.ty,dd=mesafe(tx,ty,qx,qy);if(dd>=400)continue;const ux=dd?dv((tx-qx)*1000,dd):(j>k?1000:-1000),uy=dd?dv((ty-qy)*1000,dd):0,it2=dv((400-dd)*55,100);tx=clamp(tx+dv(ux*it2,1000),150,W-150);ty=clamp(ty+dv(uy*it2,1000),150,L-150)}
    return[tx,ty]}
  function yuru(p,tx,ty,hiz){const d=mesafe(p.x,p.y,tx,ty);const v=dv(hiz,TICK);if(d<=v){p.x=tx;p.y=ty;return d}p.x+=dv((tx-p.x)*v,d);p.y+=dv((ty-p.y)*v,d);return v}
  function presciler(si){const t=TK[tac[si]],n=dz(si,B.y)<t.pm+2400?t.pres:1;let a=-1,ad=1e15,b=-1,bd=1e15;
    for(const j of canli(si)){if(j===0)continue;const q=T[si].oy[j],dx=q.x-B.x,dy=q.y-B.y,d=dx*dx+dy*dy;if(d<ad){b=a;bd=ad;a=j;ad=d}else if(d<bd){b=j;bd=d}}
    return n>1&&b>=0?[a,b]:a>=0?[a]:[]}
  function pasRisk(si,sx,sy,tx,ty,hiz){const d=mesafe(sx,sy,tx,ty)||1;let en=1000;
    for(const j of canli(si^1)){const q=T[si^1].oy[j],ux=tx-sx,uy=ty-sy;let tt=dv((q.x-sx)*ux+(q.y-sy)*uy,d);tt=clamp(tt,0,d);const cx=sx+dv(ux*tt,d),cy=sy+dv(uy*tt,d),dd=mesafe(q.x,q.y,cx,cy);
      const tb=dv(tt*TICK,hiz)+2,to=3+dv(Math.max(0,dd-K.kontrol-(j===0?60:0))*TICK,vmax(q)),m=to-tb;
      const r=m>=6?0:m<=-3?950:dv((6-m)*1000,10);if(1000-r<en)en=1000-r}
    return en}
  function deger(si,x,y){const d=si===0?y:L-y,yan=Math.abs(x-W/2);let v=dv((L-d)*1000,L);v=dv(v*v,1000);if(d<BOXD+200)v+=dv(Math.max(0,1100-yan)*200,1100);return v}
  function xg(si,p,x,y,bas){const d=si===0?y:L-y,gd=mesafe(x,y,W/2,si===0?0:L),yan=Math.abs(x-W/2);let q=gd<450?520:gd<800?360:gd<1200?200:gd<1700?110:gd<2300?55:20;
    q=dv(q*clamp(1400-yan+dv(d,3),300,1400),1400);q=dv(q*(1000-bas*120),1000);q+=dv((gc(p,0)-700)*q,1400);return clamp(dv(q*95,100),5,600)}
  function baski(si,x,y){let n=0;for(const j of canli(si^1)){const q=T[si^1].oy[j];const d=mesafe(q.x,q.y,x,y);if(d<160)n+=2;else if(d<320)n++}return Math.min(n,4)}
  function kararVer(si,j){const p=T[si].oy[j],t=TK[tac[si]],u=0,us=eslesme(tac[si],tac[si^1]),bas=baski(si,p.x,p.y),dk=dkNow(),geride=sk[si]<sk[si^1],onde=sk[si]>sk[si^1];
    const gs=si?-gap:gap,uy=T[si].uy[tac[si]]|0,S=[];
    if(p.rol!=="KL"&&!ucuncu(si,j)){const q=xg(si,p,p.x,p.y,bas);const gd0=mesafe(p.x,p.y,W/2,si===0?0:L),e=dv(q*235,100)-452-t.sut*12+(gd0>1200&&gd0<2200?(p.rol==="OS"?160:60)+dv(gc(p,0)-660,1):0)+(geride&&dk>=30?40:0)-(onde&&dk>=34?30:0)+(p.yt==="bitirici"&&!V22?30:0)+(V22&&bosKale(si)?K.klSut:0);if(q>=47)S.push(["sut",e,q])}
    const kapt=T[si].oy.some(q=>q&&!q.out&&(q.yt==="kaptan"||q.cap));
    for(const k of canli(si)){if(k===j)continue;const q=T[si].oy[k];const ileri=si===0?p.y-q.y:q.y-p.y;
      for(let ara=0;ara<2;ara++){if(ara&&!(ileri>200&&k>0))continue;
      const tx=q.x,ty=ara?clamp(q.y+(si===0?-1:1)*(300+t.dir*60),120,L-120):q.y,hiz=ara?K.araHiz:K.pasHiz;
      const ok=pasRisk(si,p.x,p.y,tx,ty,hiz),kimya=(p.k+q.k)*8,ek=dv(gs*K.gap,10)+(kapt&&geride?20:0);
      const basari=clamp(ok-bas*45+dv((gc(p,1)-700)*4,10)+kimya+ek-(ara?60:0)-dv(100000-p.en,1400),20,990);
      const dg=deger(si,tx,ty),d0=deger(si,p.x,p.y),risk=dz(si,p.y)<1800?260:120;
      let e=dv(basari*(dg-d0+180),1000)-dv((1000-basari)*risk,1000)+(ara?t.dir*15:0)+(k===0?-60:0);
      if(ileri<-400&&!(onde&&dk>=33))e-=40;
      S.push(["pas",e,[k,tx,ty,hiz,basari,ara]])}}
    {const tx=clamp(p.x+((R()&1)?-1:1)*(R()%300),200,W-200),ty=clamp(p.y+(si===0?-450:450),150,L-150);
      let ok=1000;for(const k of canli(si^1)){const q=T[si^1].oy[k],d=mesafe(q.x,q.y,(p.x+tx)>>1,(p.y+ty)>>1);if(d<380)ok-=(380-d)*2}
      ok=clamp(ok+dv((gc(p,2)-700)*5,10)+dv(gs*K.gap,10),30,990);{let bl=null;for(const k of canli(si^1)){if(k===0)continue;const q=T[si^1].oy[k];if(mesafe(q.x,q.y,p.x,p.y)<150){bl=q;break}}if(bl)ok=Math.min(ok,clamp(380+dv((gc(p,2)-gc(bl,3))*6,10),80,800))}
      const e=dv(ok*(deger(si,tx,ty)-deger(si,p.x,p.y)+60),1000)-dv((1000-ok)*(dz(si,p.y)<1800?520:330),1000)+(p.rol==="KL"?-200:0);S.push(["sur",e,[tx,ty,ok]])}
    {let nx=0,ny=0,nd=1e9;for(const k of canli(si^1)){const q=T[si^1].oy[k],d=mesafe(q.x,q.y,p.x,p.y);if(d<nd){nd=d;nx=q.x;ny=q.y}}
      if(nd<400){const dd=nd||1,tx=clamp(p.x+dv((p.x-nx)*250,dd),150,W-150),ty=clamp(p.y+dv((p.y-ny)*250,dd),150,L-150);const ok=clamp(560+dv((gc(p,2)-700)*6,10)+dv(nd-150,2)-bas*60,80,950);
        S.push(["koru",dv(ok*15,1000)-dv((1000-ok)*(dz(si,p.y)<1800?260:120),1000),[tx,ty,ok]])}}
    // kaleci topu sürmez; kimse topu sonsuza dek tutamaz (kaleci 4 sn, oyuncu 8 sn)
    if(j===0||tik-B.st>80){const P2=S.filter(x=>x[0]==="pas"||x[0]==="sut");if(P2.length){S.length=0;for(const x of P2)S.push(x)}}
    S.sort((a,b)=>b[1]-a[1]);const en=S[0][1],ac=40+dv(Math.max(0,800-gc(p,1))*3,10)+bas*15;
    return sec(S.slice(0,5),x=>{const v=x[1]-(en-ac);return v>0?v*v:0})}
  function uygula(si,j,s){const p=T[si].oy[j];if(o.say)o.say[s[0]]=(o.say[s[0]]||0)+1;
    if(s[0]==="sut")return sut(si,j,"ak");
    if(s[0]==="pas"){const[k,tx,ty,hiz,basari,ara]=s[2];st.pas[si]++;
      const hata=Math.max(10,dv((1100-gc(p,1))*(2+baski(si,p.x,p.y)),20)+dv(100000-p.en,2500)-avt(si)*2),ex=(R()%(2*hata+1))-hata,ey=(R()%(2*hata+1))-hata;
      if(zincir[zincir.length-1]===j)kpz[kpz.length-1]=!!ara;else{zincir.push(j);kpz.push(!!ara)}if(zincir.length>4){zincir.shift();kpz.shift()}/* top aynı oyuncuya geri döndüyse zincire ikinci kez yazılmaz: kendine pas yok */
      vur(si,j,clamp(tx+ex,260,W-260),ty+ey,hiz);B.hedef=k;if(o.dbg)o.dbg({t:tik,pas:1,si,j,k,from:[p.x,p.y],to:[tx,ty],q:[T[si].oy[k].x,T[si].oy[k].y],basari});beklenen={si,k,ok:basari};return}
    if(s[0]==="sur"||s[0]==="koru"){p.hx=s[2][0];p.hy=s[2][1];p.surT=karar;p.cal=s[0]==="koru"?1:0}}
  function sut(si,j,kind,ek){if(o.dbg)o.dbg({sut:1,t:tik,si,j,kind,P:T.map(Tm=>Tm.oy.map(q=>q.out?null:[q.x,q.y])),B:[B.x,B.y]});const p=T[si].oy[j],dk=dkNow(),bas=baski(si,p.x,p.y),gyy=si===0?0:L,q0=kind==="pen"?760:xg(si,p,p.x,p.y,bas);
    const gk=kaleci(si^1),hedefX=W/2+((R()&1)?1:-1)*(GOAL/2-60-(R()%90));
    let hata=dv((1150-gc(p,0))*(4+bas*2),10)+dv(mesafe(p.x,p.y,W/2,gyy),25)+dv(100000-p.en,2500);if(kind==="pen")hata=dv(hata,3);if(kind==="sv"&&p.yt==="penalti")hata=dv(hata,2);if(kind==="kor")hata+=60;
    const cx=hedefX+(R()%(2*hata+1))-hata;
    let sonuc=null,goal=false;
    const u3=avt(si),gs=si?-gap:gap;
    const yuksek=r1000()<clamp(40+dv(mesafe(p.x,p.y,W/2,gyy),30)-dv(gc(p,0)-700,4)-(kind==="pen"?60:0),10,450);
    if(Math.abs(cx-W/2)>GOAL/2+12||yuksek){sonuc=Math.abs(Math.abs(cx-W/2)-GOAL/2)<=12&&!yuksek?"direk":"aut"}
    else{let blok=false;if(kind==="ak"||kind==="kon"){for(const k of canli(si^1)){if(k===0)continue;const q=T[si^1].oy[k];const ux=cx-p.x,uy=gyy-p.y,dd=mesafe(p.x,p.y,cx,gyy)||1;const tt=dv((q.x-p.x)*ux+(q.y-p.y)*uy,dd);if(tt<80||tt>dd-80)continue;const px=p.x+dv(ux*tt,dd),py=p.y+dv(uy*tt,dd);if(mesafe(q.x,q.y,px,py)<45+dv(gc(q,3)-600,8)&&r1000()<550){blok=true;break}}}
      if(blok)sonuc="blok";
      else if(!gk||(V22&&bosKale(si)))goal=true;
      else{const vb=kind==="pen"?2400:kind==="kor"?1500:K.sutHiz+(gc(p,0)-700)*2,tb=dv(mesafe(p.x,p.y,cx,gyy)*TICK,vb);
        const ref=gc(gk,5)+(T[si^1].oy.some(q=>q&&!q.out&&q.yt==="duvar"&&(q.rol==="DF"||q.rol==="KL"))?40:0)-u3-dv(gs*K.gap,10),ul=dv((ref-300)*K.ulas,10);
        const gd=Math.max(0,Math.abs(gk.x-cx)-ul),tg10=K.glReak*10+dv((820-ref)*10,45)+dv(gd*TICK*10,900),c10=clamp(tg10-tb*10,0,40),i0=(c10/10)|0,f10=c10%10;
        // kalecinin yetişme payı onda bir tik çözünürlükle: tek puanlık fark sıçrama yaratmasın
        let kurt=dv(K.kurt[i0]*(10-f10)+K.kurt[Math.min(4,i0+1)]*f10,10);if(kind==="pen")kurt=clamp(250+dv(ref-700,3)-dv(gc(p,0)-700,3)-(p.yt==="penalti"?120:0),60,400);
        kurt=clamp(kurt-(p.yt==="bitirici"?(V22?K.bitir:90):0)-dv((q0-150)*2,3),30,950);
        if(r1000()<kurt)sonuc="kur";else goal=true}}
    const q=q0;st.sut[si]++;st.xg[si]+=q;if(goal||sonuc==="kur")st.isb[si]++;
    let gdk=dk;if(goal){dkGol[dk]=(dkGol[dk]||0)+1;if(dkGol[dk]>2&&dk<DK){dkGol[dk]--;gdk=dk+1;dkGol[gdk]=(dkGol[gdk]||0)+1}st.gol[si]++;sk[si]++}
    const path=(ek&&ek.path)||zinc(j),kp=(ek&&ek.kp)||zkp(j,path.length-1);while(kp.length<path.length-1)kp.unshift(false);
    const e={us:si===0,dk:gdk,kind,path,kp,goal,miss:!goal&&sonuc!=="kur",q:dv(q,10)/100,from:[clamp(dv(p.x*100,W),4,96),fy(p.y)]};if(!goal)e.o=sonuc;
    // motor 22: ekran etiketleri (hesaba ve özete girmez): kontra = kendi yarı sahasında top kazanıldıktan sonra 7 sn içinde şut; kk = kaleciyle karşı karşıya; bos = boş kale
    if(V22&&kind==="ak"){if(tik-kontraT[si]<=70&&kontraT[si]>=possT-1)e.ko=1;let n=0;for(const k of canli(si^1)){if(k===0)continue;const q2=T[si^1].oy[k];if(Math.abs(q2.y-gyy)<Math.abs(p.y-gyy)+100&&Math.abs(q2.x-p.x)<700)n++}if(!n&&mesafe(p.x,p.y,W/2,gyy)<1600)e.kk=1;if(bosKale(si))e.bos=1}
    olay(e);note(si,j);zincir=[];kpz=[];
    if(goal){olu=tik+40;durum={tip:"santra",si:si^1};return}
    if(sonuc==="kur"){if(r1000()<(kind==="kor"?330:330)){olu=tik+20;durum={tip:"kor",si}}else{sahip(si^1,0);karar=tik+15}return}
    if(sonuc==="blok"){if(r1000()<520){olu=tik+20;durum={tip:"kor",si}}else{serbest();B.vx=(R()%900)-450;B.vy=si===0?300+(R()%400):-(300+(R()%400));B.son=si^1;B.sonJ=-1}return}
    olu=tik+20;durum={tip:"aut",si:si^1}}
  function mucadele(si,j,dsi,dj,cal){if(o.say)o.say[cal?'calD':'presD']=(o.say[cal?'calD':'presD']||0)+1;const p=T[si].oy[j],q=T[dsi].oy[dj],dk=dkNow();
    const u=avt(dsi),gs=dsi?-gap:gap;
    const k=clamp(420+dv((gc(q,3)-gc(p,2))*9,10)+dv((gc(q,4)-gc(p,4))*2,10)+u+dv(gs*K.gap,10),120,800);
    const rr=r1000();
    if(rr<k){if(dz(si,p.y)>L-1100&&zincir.length&&r1000()<350&&!ucuncu(si,j)){note(si,j);const path=zinc(j),kp=zkp(j,path.length-1);while(kp.length<path.length-1)kp.unshift(false);olay({us:si===0,dk,kind:"ak",path,kp,lost:{how:"kes",j:dj},goal:false,miss:false})}
      sahip(dsi,dj);kontraTetik(dsi,dj);return}
    let f=K.faul+(tac[dsi]==="pres"?40:0)+dv(Math.max(0,700-gc(q,3)),3)+dv(100000-q.en,1500)-(q.sari?40:0);if(dz(dsi,p.y)<BOXD+100&&Math.abs(p.x-W/2)<BOXW/2+100)f=dv(f*40,100);
    if(rr<k+dv(f*(1000-k),1000)){faul(si,j,dsi,dj);return}
    q.bek=tik+(cal?12:8);if(cal){const gyy=si===0?0:L;const p2=T[si].oy[j];p2.y+=si===0?-120:120}}
  function faul(si,j,dsi,dj){const p=T[si].oy[j],q=T[dsi].oy[dj],dk=dkNow(),d=dz(dsi,p.y);st.faul[dsi]++;let fx="faul";const rr=r1000();
    const sonAdam=d<1600&&!canli(dsi).some(k=>k>0&&k!==dj&&dz(dsi,T[dsi].oy[k].y)<d);
    const azK=canli(dsi).length<=5;// en az 5 oyuncu kalır
    if(!azK&&(sonAdam&&rr<15||rr<K.kirmizi)){fx="kirmizi";q.out=1;CC[0]=CC[1]=null;st.kirmizi[dsi]++;eksik(dsi)}
    else if(rr<K.sari+dv(Math.max(0,3000-d),30)){q.sari++;if(q.sari>=2&&!azK){fx="kirmizi";q.out=1;CC[0]=CC[1]=null;st.kirmizi[dsi]++;eksik(dsi)}else if(q.sari>=2){q.sari=1;fx="sari";st.sari[dsi]++}else{fx="sari";st.sari[dsi]++}}
    olay({fx,us:dsi===0,dk,j:dj});
    const kutu=d<BOXD&&Math.abs(p.x-W/2)<BOXW/2;
    if(kutu){st.pen[si]++;olu=tik+30;durum={tip:"pen",si}}else if(d<2300){olu=tik+25;durum={tip:"sv",si,j,x:p.x,y:p.y}}else{olu=tik+15;durum={tip:"ser",si,j,x:p.x,y:p.y}}}
  // motor 22: kırmızı kartla eksik kalan takım (kalan oyuncuların şut, pas ve top sürmesi düşer)
  function eksik(si){if(!V22)return;let n=0;for(const q of T[si].oy)if(q&&q.pid&&q.out)n++;for(const q of T[si].oy)if(q)q.eks=n}
  function kontraTetik(si,j){if(dz(si,T[si].oy[j].y)<L/2)kontraT[si]=tik;const t=tac[si];let c=t==="kontra"?260:t==="hucum"?100:80;if(T[si].oy.some(q=>q&&!q.out&&q.yt==="kontraci"))c+=t==="kontra"?300:60;if(tac[si^1]==="hucum")c+=100;if(tac[si^1]==="pres")c-=150;
    if(dz(si,T[si].oy[j].y)<2800&&r1000()<c){const kj=yet(si,"kontraci");for(const k of canli(si)){if(k===0)continue;if(Y[si][k].r>=2||k===kj)T[si].oy[k].kos=tik+40}}}
  function oluTop(){const d=durum;durum=null;const dk=dkNow();
    if(d.tip==="santra"){for(let si=0;si<2;si++)for(const j of canli(si))yerles(si,j,true);B.x=W/2;B.y=L/2;const A=canli(d.si).filter(k=>Y[d.si][k].r>=2);const C=canli(d.si);sahip(d.si,A.length?sec(A,()=>1):C.length>1?C[1]:C[0]);return}
    if(d.tip==="aut"){const gk=kaleci(d.si);if(gk){gk.x=W/2;gk.y=gy(d.si,250);sahip(d.si,0)}else sahip(d.si,canli(d.si)[0]);return}
    if(d.tip==="tac"){const A=canli(d.si).filter(k=>k>0),k=sec(A,k=>{const q=T[d.si].oy[k];return 2000-Math.min(1900,mesafe(q.x,q.y,B.x,B.y))});if(k<0){sahip(d.si,canli(d.si)[0]);return}const q=T[d.si].oy[k];q.x=B.x<W/2?40:W-40;q.y=B.y;st.tac[d.si]++;olay({fx:"tac",us:d.si===0,dk,j:k,side:B.x<W/2?6:94});sahip(d.si,k);return}
    if(d.tip==="ser"){const q=T[d.si].oy[d.j];if(q&&!q.out){q.x=d.x;q.y=d.y;sahip(d.si,d.j)}else sahip(d.si,canli(d.si)[1]);return}
    if(d.tip==="sv"){let tj=yet(d.si,"penalti");if(tj<0||ucuncu(d.si,tj))tj=sec(canli(d.si).filter(k=>k>0&&!ucuncu(d.si,k)),k=>gc(T[d.si].oy[k],0)-500);const q=T[d.si].oy[tj];q.x=d.x;q.y=d.y;B.x=d.x;B.y=d.y;
      if(dz(d.si,d.y)>L-2300&&r1000()<700){zincir=[];kpz=[];sut(d.si,tj,"sv");return}sahip(d.si,tj);return}
    if(d.tip==="pen"){let tj=yet(d.si,"penalti");if(tj<0||ucuncu(d.si,tj))tj=sec(canli(d.si).filter(k=>k>0&&!ucuncu(d.si,k)),k=>{const q=T[d.si].oy[k];return(q.rol==="FV"?3:2)*(gc(q,0)-500)});const q=T[d.si].oy[tj];q.x=W/2;q.y=gy(d.si^1,PEN);B.x=q.x;B.y=q.y;zincir=[];kpz=[];sut(d.si,tj,"pen");return}
    if(d.tip==="kor"){st.kor[d.si]++;let tj=yet(d.si,"penalti");if(tj<0)tj=sec(canli(d.si).filter(k=>k>0),k=>gc(T[d.si].oy[k],1)-500);
      const sag=R()&1,q=T[d.si].oy[tj];q.x=sag?W-20:20;q.y=gy(d.si^1,20);
      const at=canli(d.si).filter(k=>k>0&&k!==tj&&!ucuncu(d.si,k)),df=canli(d.si^1).filter(k=>k>0);
      const hj=at.length?sec(at,k=>{const p=T[d.si].oy[k];return(p.rol==="DF"?4:p.rol==="FV"?3:3)*(gc(p,4)-500)}):-1,dj=df.length?sec(df,k=>gc(T[d.si^1].oy[k],4)-500):-1;
      if(hj<0){const gk=kaleci(d.si^1);if(gk)sahip(d.si^1,0);else sahip(d.si^1,canli(d.si^1)[0]);return}
      const h=T[d.si].oy[hj],dd=dj>=0?T[d.si^1].oy[dj]:null,kaz=470+dv((gc(h,4)-(dd?gc(dd,4):600))*4,10)+(q.yt==="penalti"?350:0)+avt(d.si);
      h.x=W/2+(R()%700)-350;h.y=gy(d.si^1,350+(R()%350));
      if(r1000()<clamp(kaz,150,800)){B.x=h.x;B.y=h.y;sut(d.si,hj,"kor",{path:[tj,hj],kp:[true]})}
      else{if(dd){dd.x=h.x;dd.y=h.y}B.x=h.x;B.y=h.y;serbest();B.vx=(R()%800)-400;B.vy=d.si===0?900:-900;B.son=d.si^1;B.sonJ=dj}
      return}}
  B.x=W/2;B.y=L/2;{const A=canli(ilk).filter(k=>Y[ilk][k].r>=2);sahip(ilk,A.length?A[0]:1)}
  for(tik=0;tik<NT;tik++){
    const dk=dkNow();
    if(tik%DKT===0){
      if(dk===21){for(let si=0;si<2;si++)for(const j of canli(si)){const p=T[si].oy[j];p.en=Math.min(100000,p.en+6000)}durum={tip:"santra",si:ilk^1};olu=tik}
      for(let si=0;si<2;si++){if(dk===21||dk===31)kararAn(si,dk);plan(si,dk)}
      girdi(dk);
      if(V22&&dk>=K.klDk)for(let si=0;si<2;si++){const gr=sk[si^1]-sk[si]===1&&!!kaleci(si);if(gr&&!kln[si]){kln[si]=1;olay({fx:"kln",us:si===0,dk,j:0})}else if(!gr&&kln[si])kln[si]=0}
      for(let si=0;si<2;si++)for(let j=0;j<7;j++){const p=T[si].oy[j];enS[si][j][dk]=p&&p.pid&&!p.out?dv(p.en,1000):null}
    }
    if(tik%50===0)for(let si=0;si<2;si++)if(V23?R()%100000<K.sakat:R()%10000<14){const A=canli(si).filter(j=>j>0&&!T[si].oy[j].sakat);if(A.length){const j=A[R()%A.length];T[si].oy[j].sakat=1;st.sakat[si]++;olay({fx:"yor",us:si===0,dk,j,sak:1})}}
    if(o.iz&&tik%600===300)o.iz({t:tik,durum:durum&&durum.tip,olu,sah:B.sah,sj:B.sj,b:[B.x,B.y,B.vx,B.vy],karar,surT:B.sah>=0?T[B.sah].oy[B.sj].surT:null,pas:st.pas[0]+st.pas[1]});
    if(durum){if(tik>=olu)oluTop();else continue;if(durum)continue}
    if(o.poz&&tik%2===0){FB.push([tik].concat(pozAl()));if(FB.length>40)FB.shift()}
    st.top[poss]++;
    if(tik%3===0||!PR){PR=[presciler(0),presciler(1)];for(let si=0;si<2;si++){DS[si]=-1;if(B.sah===si){let bd2=1e15;const c=T[si].oy[B.sj];for(const j of canli(si)){if(j===0||j===B.sj)continue;const q=T[si].oy[j];if(Y[si][j].r<2)continue;const d=((q.x-c.x)*(q.x-c.x)+(q.y-c.y)*(q.y-c.y))*(Y[si][j].r===2?1:3);if(d<bd2){bd2=d;DS[si]=j}}}}}const pr=PR;
    // serbest topa her takımdan en yakın oyuncu koşar
    const kos1=[-1,-1];if(B.sah<0)for(let si=0;si<2;si++){let bd2=1e15;for(const j of canli(si)){if(j===0)continue;const q=T[si].oy[j],dx=q.x-B.x,dy=q.y-B.y,d=dx*dx+dy*dy;if(d<bd2){bd2=d;kos1[si]=j}}}
    canli(0);for(let si=0;si<2;si++){const yuk=K.enerji[TACS.indexOf(tac[si])],kap=KAP[si];
      for(const j of canli(si)){const p=T[si].oy[j];if(B.sah===si&&B.sj===j)continue;let tx,ty,hiz=vmax(p),m2=1;
      if(B.sah<0&&((B.hedef===j&&B.son===si)||kos1[si]===j||(j!==0&&mesafe(p.x,p.y,B.x,B.y)<220))){tx=B.x+dv(B.vx*4,TICK);ty=B.y+dv(B.vy*4,TICK)}
      else if(B.sah>=0&&B.sah!==si&&pr[si].indexOf(j)>=0&&p.bek<=tik){const gyy=si===0?L:0,dd=mesafe(B.x,B.y,W/2,gyy)||1;tx=B.x+dv((W/2-B.x)*65,dd);ty=B.y+dv((gyy-B.y)*65,dd)}
      else if(p.kos>tik&&B.sah===si){tx=p.x+dv((W/2-p.x)*20,100);ty=si===0?Math.max(800,p.y-500):Math.min(L-800,p.y+500)}
      else{if((tik+j)&1)continue;m2=2;if((tik+j)%4===0||p.tx==null){const h=hedef(si,j);p.tx=h[0];p.ty=h[1]}tx=p.tx;ty=p.ty;hiz=dv(hiz*(B.sah<0?95:72),50)}// uzaktaki oyuncu 5 Hz
      const sp=dv(yuru(p,tx,ty,hiz),m2);
      let de=sp*TICK>=dv(vmax(p)*80,100)?yuk:sp*TICK>=200?dv(yuk,3):-4;if(kap&&de>0)de=dv(de*88,100);if(j===0)de=dv(de,3);
      p.en=clamp(p.en-dv(de*m2*(130-p.a[4])*(V22&&dk>=31&&de>0?K.yorSon:100),K.yorul*100),0,100000);if(!p.yor&&p.en<40000&&j>0){p.yor=1;olay({fx:"yor",us:si===0,dk,j})}}}
    if(B.sah>=0){const si=B.sah,j=B.sj,p=T[si].oy[j];if(!p||p.out){serbest();continue}
      // önünde kalesini kapatan savunmacı varsa top sürmek ikili mücadeledir: geçer ya da topu kaptırır
      let ond=-1;{const gyy=si===0?0:L;for(const k of canli(si^1)){if(k===0)continue;const q=T[si^1].oy[k];if(q.bek>tik)continue;if(mesafe(q.x,q.y,p.x,p.y)<110&&Math.abs(q.y-gyy)<Math.abs(p.y-gyy)+20){ond=k;break}}}
      if(ond>=0&&p.surT>tik){if(!p.cal){p.cal=1;mucadele(si,j,si^1,ond,1);if(B.sah!==si||durum)continue}}
      else if(ond>=0){}
      else if(p.surT<=tik&&tik<karar){const ty=si===0?Math.max(200,p.y-300):Math.min(L-200,p.y+300),tx=p.x+dv((W/2-p.x)*15,100);yuru(p,tx,ty,dv(vmax(p)*55,100))}
      if(p.surT>tik&&ond<0){yuru(p,p.hx,p.hy,dv(vmax(p)*85,100));p.en=clamp(p.en-dv(K.enerji[TACS.indexOf(tac[si])]*(130-p.a[4])*(V22&&dkNow()>=31?K.yorSon:100),K.yorul*100),0,100000)}
      else if(tik>=karar){karar=tik+7+(R()%6)+(TK[tac[si]].hiz<0?2:TK[tac[si]].hiz>0?-1:0);const s=kararVer(si,j);if(s&&s!==-1)uygula(si,j,s);if(durum)continue}
      if(B.sah===si){B.x=p.x;B.y=p.y+(si===0?-40:40);
        for(const k of pr[si^1]){const q=T[si^1].oy[k];if(q.bek>tik)continue;if(mesafe(q.x,q.y,p.x,p.y)<K.mudahale&&r1000()<K.dene){mucadele(si,j,si^1,k);break}}}
    }else{
      B.x+=dv(B.vx,TICK);B.y+=dv(B.vy,TICK);const v=isqrt(B.vx*B.vx+B.vy*B.vy);if(v>0){const nv=Math.max(0,v-K.surt);B.vx=dv(B.vx*nv,v);B.vy=dv(B.vy*nv,v)}
      if(B.x<0||B.x>W){B.x=clamp(B.x,0,W);olu=tik+12;durum={tip:"tac",si:B.son^1};beklenen=null;continue}
      if(B.y<0||B.y>L){const savunan=B.y<0?1:0;B.y=clamp(B.y,0,L);beklenen=null;if(B.son===savunan){olu=tik+20;durum={tip:"kor",si:savunan^1}}else{olu=tik+20;durum={tip:"aut",si:savunan}}continue}
      let best=null,bd=1e15;const ox=B.x-dv(B.vx,TICK),oy0=B.y-dv(B.vy,TICK),sl=isqrt(B.vx*B.vx+B.vy*B.vy)/TICK|0;for(let si=0;si<2;si++)for(const j of canli(si)){const p=T[si].oy[j];if(Math.abs(p.x-B.x)>sl+200||Math.abs(p.y-B.y)>sl+200)continue;if(B.son===si&&B.sonJ===j&&B.hedef!==j&&sl>30)continue;if(si!==B.son&&tik-B.t0<3&&mesafe(p.x,p.y,B.x,B.y)>45)continue;let d;if(sl>0){const ux=B.x-ox,uy=B.y-oy0;let tt=dv((p.x-ox)*ux+(p.y-oy0)*uy,sl);tt=clamp(tt,0,sl);d=mesafe(p.x,p.y,ox+dv(ux*tt,sl),oy0+dv(uy*tt,sl))}else d=mesafe(p.x,p.y,B.x,B.y);let rad=K.kontrol+(j===0?90:0)+dv(gc(p,si!==B.son&&j!==0?3:2)-600,10);if(si!==B.son&&sl>30&&j!==0)rad-=Math.min(dv(rad,2),dv(sl*K.kes,100));/* hızlı pası rakip daha zor keser */if(d<rad){const s=d*10-gc(p,2)-(B.hedef===j&&B.son===si?1200:0);if(s<bd){bd=s;best=[si,j]}}}
      if(best){const si=best[0],j=best[1],be=beklenen;beklenen=null;if(o.dbg)o.dbg({t:tik,si,j,be,bx:B.x,by:B.y,sl});
        if(be&&be.si===si)st.pasOk[si]++;
        else if(be&&be.si!==si&&dz(be.si,B.y)>L-1100&&zincir.length&&r1000()<350&&!ucuncu(be.si,be.k)){note(be.si,be.k);const path=zinc(be.k),kp=zkp(be.k,path.length-1);while(kp.length<path.length-1)kp.unshift(false);olay({us:be.si===0,dk,kind:"ak",path,kp,lost:{how:"ara",j},goal:false,miss:false})}
        sahip(si,j);if(be&&be.si!==si)kontraTetik(si,j)}
      else if(isqrt(B.vx*B.vx+B.vy*B.vy)<30){B.vx=0;B.vy=0}
    }
  }
  for(let si=0;si<2;si++)for(let j=0;j<7;j++){const Ls=enS[si][j];for(let d=1;d<=DK;d++)if(Ls[d]===undefined)Ls[d]=Ls[d-1]===undefined?100:Ls[d-1]}
  const top=st.top[0]+st.top[1]||1;
  const istat={gol:st.gol[0]+st.gol[1],sut:st.sut[0]+st.sut[1],isb:st.isb[0]+st.isb[1],faul:st.faul[0]+st.faul[1],sari:st.sari[0]+st.sari[1],kirmizi:st.kirmizi[0]+st.kirmizi[1],kor:st.kor[0]+st.kor[1],tac:st.tac[0]+st.tac[1],pen:st.pen[0]+st.pen[1],pas:st.pas[0]+st.pas[1],pasOk:st.pasOk[0]+st.pasOk[1],xg:st.xg[0]+st.xg[1],sakat:st.sakat[0]+st.sakat[1],ga:st.gol[0],gb:st.gol[1],dk:dkGol,pos:dv(st.top[0]*100,top)};
  // motor 22: uzatma dakikaları (yalnız ekran: son dakikalar 45+ / 90+ gösterilir). Devrede gol, değişiklik, kart ve sakatlık sayısından.
  let uz;if(V22){const n=[0,0];for(const e of ev){const h=(e.dk|0)<=20?0:1;if(e.goal||e.fx==="deg"||e.fx==="sari"||e.fx==="kirmizi"||e.fx==="yor"&&e.sak)n[h]++}uz=[clamp(1+dv(n[0],4),1,2),clamp(1+dv(n[1],3),1,3)]}
  const played={ev,frames:null,hash:(hsh>>>0),istat,v:V,uz,en:{a:enS[0],b:enS[1],g:{a:enG[0],b:enG[1]}}};
  return {play(){return played},events(){return ev},hash(){return hsh>>>0},istat(){return istat}};
}
// kayıtlı kadrodan (sunucudaki ka/kb) motor takımı. Uygulama ve sunucudaki skor hesabı (Edge Function ult-skor) aynı fonksiyonu kullanır.
// sn: {c:[7 kart {pid,r,a,y}], x:{s,ch}, t, pen, pl, yd:[{pid,r,a,rl,y}], m:{r:[7 mevki], l:[7 mevki listesi], u:{taktik:uyum}}}
function snapTakim(sn){sn=sn||{};const c=(Array.isArray(sn.c)?sn.c:[]).slice(0,7);while(c.length<7)c.push(null);const m=sn.m||{},x=sn.x||{},R=Math.round;
  const aa=q=>Array.isArray(q.a)&&q.a.length>=5?q.a.map(v=>R(+v||0)):null;
  return {str:R((isFinite(+x.s)&&x.s!=null?+x.s:70)*10),tac:sn.t||"dengeli",pen:R((+sn.pen||0)*10),kr:null,ht:null,pl:sn.pl&&typeof sn.pl==="object"?sn.pl:null,uy:m.u&&typeof m.u==="object"?m.u:{},
    oy:c.map((q,j)=>{const rol=(Array.isArray(m.r)&&m.r[j])||"OS",rl=Array.isArray(m.l)&&Array.isArray(m.l[j])&&m.l[j].length?m.l[j]:[rol];
      return {pid:q&&q.pid||"",r:R((q&&q.r)||70),a:q?aa(q):null,rol,rl,yer:q&&(q.y==="joker"||rl.indexOf(rol)>=0)?1:0,k:(Array.isArray(x.ch)?x.ch[j]:0)|0,y:q&&q.y||"",cap:0}}),
    yd:(Array.isArray(sn.yd)?sn.yd:[]).slice(0,3).filter(q=>q&&q.pid).map(q=>{const rl=Array.isArray(q.rl)&&q.rl.length?q.rl:["OS"];return {pid:q.pid,r:R(q.r||70),a:aa(q),rol:rl[0],rl,y:q.y||""}})}}
// penaltı serisi (Kupa ve Süper Kupa'da beraberlik): uygulamadaki ultPenSeri ile aynı hesap (aynı tohum, aynı sayı üreteci)
function penSeri(tohum,ka,kb){const R=rng(String(tohum)+"pen");// maçla aynı tam sayı üreteci; olasılıklar binde
  const kl=sn=>{const c=sn&&Array.isArray(sn.c)?sn.c[0]:null;return c&&typeof c==="object"&&(c.r|0)||72},pu=sn=>(sn&&Array.isArray(sn.c)?sn.c:[]).some(c=>c&&c.y==="penalti")?80:0;
  const klA=kl(ka),klB=kl(kb),pa=Math.min(940,clamp(760-(klB-72)*12,550,1000)+pu(ka)),pb=Math.min(940,clamp(760-(klA-72)*12,550,1000)+pu(kb)),at=p=>R()%1000<p;
  // K: atış listesi [A attı mı, B attı mı] (ekrandaki seri bununla oynar)
  let A=0,B=0,i=0;const K=[];for(;i<5;i++){const x=at(pa);if(x)A++;if(A>B+(5-i)||B>A+(4-i)){K.push([x,null]);break}const y=at(pb);if(y)B++;K.push([x,y]);if(A>B+(4-i)||B>A+(4-i))break}
  while(A===B&&K.length<20){const x=at(pa),y=at(pb);if(x)A++;if(y)B++;K.push([x,y])}if(A===B)A++;return{a:A,b:B,K}}
// sunucudaki senkron maçın skoru: kayıtlı kadrolar (ka, kb), girdi günlüğü (gi), tohum tuzu. D: ult_cm_durum cevabı; tid: takım numarası
function skorHesap(D,tid){const gi=Array.isArray(D.gi)?D.gi:[],f=s=>gi.filter(x=>x&&x.s===s).map(x=>{const y=Object.assign({},x);delete y.s;y.side=s;return y});
  const A=snapTakim(D.ka),B=snapTakim(D.kb);A.in=f("a");B.in=f("b");if((D.mv|0)>=21){if(D.ja)A.in.unshift({tip:"insan",side:"a",dk:0});if(D.jb)B.in.unshift({tip:"insan",side:"b",dk:0})}const kind=D.kind,k=D.k;
  const seed=(kind==="sk"?String(tid)+k:String(tid)+kind+k)+(D.tuz?String(D.tuz):"");const v=Math.min(MV,(D.mv|0)||MV),m=createMatch({a:A,b:B,seed,lite:1,v}).play();
  let ga=0,gb=0;for(const e of m.ev)if(!e.fx&&e.goal){if(e.us)ga++;else gb++}
  const o={ga,gb,hash:m.hash,v};
  if(kind==="kp"||kind==="sk"){if(ga===gb){const pn=penSeri(String(tid)+k,D.ka,D.kb);o.pa=pn.a;o.pb=pn.b;o.w=pn.a>pn.b?D.a:D.b}else o.w=ga>gb?D.a:D.b}
  return o}
root.Motor20={createMatch,MV,isqrt,YEN,TK,K,snapTakim,penSeri,skorHesap};
if(typeof module!=="undefined"&&module.exports)module.exports=root.Motor20;
})(typeof globalThis!=="undefined"?globalThis:this);

export default module.exports;
