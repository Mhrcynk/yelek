/* Motor 20 — dikey 7'li saha. Saf modül: DOM yok. Kayan nokta ve üstel fonksiyon yok.
   Aynı tohum + aynı girdi her cihazda aynı olayı üretir. Eski motorlara dokunmaz.
   1 adım = 15 sn maç saati. 40 dakikalık maç saati, oynatıcıda 1x = 5 gerçek dakika.
   TODO (senkron): iki oyuncunun girdisi aynı saatte birleşsin; skor Edge Function'da aynı fonksiyonla yazılsın. */
(function(root){
"use strict";
const MV=20,W=5000,H=3000,BEAT=200,DK=40;
const TAC={dengeli:0,hucum:1,savunma:2,kontra:3,pres:4};
const ES=[
  [8,0,6,4,6],
  [10,0,28,-12,-6],
  [8,-8,0,6,22],
  [6,26,-4,0,-16],
  [4,8,-10,24,0]
];
function fnv(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0||1}
function rng(seed){let x=fnv(seed);return function(){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x>>>0}}
function isqrt(n){if(n<=0)return 0;let x=n,y=(x+1)>>1;while(y<x){x=y;y=(x+((n/x)|0))>>1}return x}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function slot(form,i,side){
  const f=form||"2-2-2";
  const rows=f==="2-3-1"?[0,1,1,2,2,2,3]:f==="3-2-1"?[0,1,1,1,2,2,3]:f==="3-1-2"?[0,1,1,1,2,3,3]:f==="2-1-3"?[0,1,1,2,3,3,3]:[0,1,1,2,2,3,3];
  const row=rows[i]||0,n=[1,2,2,2][row]||2;
  let k=0;for(let j=0;j<i;j++)if((rows[j]||0)===row)k++;
  const x=n===1?2500:800+((k*(3400/(n-1)))|0);
  const yA=[2700,2100,1400,700][row];
  const y=side==="a"?yA:H-yA;
  return [clamp(x,400,4600),clamp(y,200,2800)];
}
function pack(t){
  const oy=(t.oy||[]).slice(0,7);
  while(oy.length<7)oy.push({i:oy.length,pid:"",r:70,rol:"OS",y:""});
  return {str:t.str|0,chem:t.chem|0,tac:TAC[t.tac]!=null?t.tac:"dengeli",pen:t.pen|0,oy:oy.map((p,i)=>({i,pid:p.pid||"",r:p.r|0||70,rol:p.rol||"OS",y:p.y||"",cap:p.cap?1:0,out:p.pid?0:1,sakat:0})),yd:(t.yd||[]).slice(0,3)};
}
function createMatch(opt){
  const o=opt||{},A=pack(o.a||{}),B=pack(o.b||{}),R=rng(o.seed||"0");
  const kopya=L=>Array.isArray(L)?L.map(c=>c&&typeof c==="object"?Object.assign({},c,c.s?{s:c.s.slice()}:null):c):null;
  A.kr=kopya(o.a&&o.a.kr);B.kr=kopya(o.b&&o.b.kr);
  const inputs=(o.inputs||[]).map(x=>Object.assign({},x)).sort((x,y)=>(x.dk|0)-(y.dk|0));
  const kur=o.kur==="kimya"?1:0;
  let gap=(A.str-B.str)-(A.pen)+(B.pen)+(kur?((A.chem-B.chem)*3/10|0):((A.chem-B.chem)/20|0));
  gap=clamp(gap,-80,80);
  const tac=[A.tac,B.tac];
  const posA=A.oy.map((_,i)=>slot(o.a&&o.a.form,i,"a"));
  const posB=B.oy.map((_,i)=>slot(o.b&&o.b.form,i,"b"));
  let bx=2500,by=1500,poss=0,car=2;
  const ev=[],frames=o.lite?null:[];
  const st={sut:[0,0],isb:[0,0],gol:[0,0],faul:[0,0],sari:[0,0],kirmizi:[0,0],kor:[0,0],tac:[0,0],pen:[0,0],pas:[0,0],pasOk:[0,0],xg:[0,0]};
  const dkGol={};const hist=[[-1,-1],[-1,-1]];
  const subN=[0,0],ham=[0,0];
  let hsh=fnv(o.seed||"0");
  const side=i=>i?B:A, home=i=>i?posB:posA;
  function mix(n){hsh^=n>>>0;hsh=Math.imul(hsh^(hsh>>>16),2246822507)>>>0}
  function nearest(def,x,y){
    const P=home(def);let best=999999,j=-1;
    for(let i=0;i<7;i++){const p=side(def).oy[i];if(!p||p.out||p.sakat)continue;const d=(P[i][0]-x)*(P[i][0]-x)+(P[i][1]-y)*(P[i][1]-y);if(d<best){best=d;j=i}}
    return {j,d:isqrt(best)};
  }
  function shooter(si,ban){
    const T=side(si);let best=-1,bj=-1;
    for(let j=1;j<7;j++){const p=T.oy[j];if(!p||p.out||p.sakat||!p.pid||p.rol==="KL"||(ban&&ban[j]))continue;let w=p.r+(p.rol==="FV"?18:p.rol==="OS"?8:0)+(p.y==="bitirici"?12:0);if(w>best){best=w;bj=j}}
    const h=hist[si];if(h[0]===bj&&h[1]===bj){let alt=-1,aw=-1;for(let j=1;j<7;j++){if(j===bj)continue;const p=T.oy[j];if(!p||p.out||p.sakat||p.rol==="KL")continue;const w=p.r+(j*3);if(w>aw){aw=w;alt=j}}if(alt>0)bj=alt}
    return bj;
  }
  function note(si,j){const h=hist[si];h[0]=h[1];h[1]=j}
  function applyIn(dk){
    for(const inp of inputs){if((inp.dk|0)!==dk||inp._u)continue;inp._u=1;const si=inp.side==="b"?1:0;
      if(inp.tip==="tak"&&TAC[inp.t]!=null){if(ham[si]>=3)continue;ham[si]++;tac[si]=inp.t;ev.push({fx:"tak",us:si===0,dk,t:inp.t});mix(1);mix(dk);mix(si)}
      else if(inp.tip==="deg"&&subN[si]<3){const j=inp.j|0,yd=side(si).yd[inp.yd|0];const T=side(si);if(yd&&j>0&&j<7&&T.oy[j]&&!T.oy[j].out){const old=T.oy[j];T.oy[j]={i:j,pid:yd.pid||"",r:yd.r|0||70,rol:yd.rol||old.rol,y:yd.y||"",out:0,sakat:0};subN[si]++;
        ev.push({fx:"deg",us:si===0,dk,j,c:{pid:T.oy[j].pid,r:T.oy[j].r},o:old.pid});mix(2);mix(j)}}}}
  function krUygula(L,si,dk){if(!L||!L.length)return;const n=dk>=31?1:0;if(n===1&&!L._1)return;const c=L[n];if(!c||c._u)return;c._u=1;if(n===0)L._1=1;
    if(c.t&&TAC[c.t]!=null){tac[si]=c.t;ev.push({fx:"tak",us:si===0,dk,t:c.t});mix(3);mix(dk)}
    if(Array.isArray(c.s)&&subN[si]<3){const j=+c.s[0],yd=side(si).yd[+c.s[1]];const T=side(si);if(yd&&j>0&&j<7&&T.oy[j]){const old=T.oy[j];T.oy[j]={i:j,pid:yd.pid,r:yd.r|0||70,rol:yd.rol||old.rol,y:yd.y||"",out:0,sakat:0};subN[si]++;ev.push({fx:"deg",us:si===0,dk,j,c:{pid:yd.pid,r:yd.r|0||70},o:old.pid});mix(4);mix(j)}}}
  for(let b=0;b<BEAT;b++){
    const dk=clamp(1+((b*DK/BEAT)|0),1,DK);
    if(dk===21||dk===31){krUygula(A.kr,0,dk);krUygula(B.kr,1,dk)}
    applyIn(dk);
    const r1=R(),r2=R(),r3=R(),r4=R();
    const us=poss===0;
    const atk=poss===0?by<1250:by>1750;
    const def=poss^1;
    const nd=nearest(def,bx,by);
    const boost=poss===0?gap:-gap;
    const ti=TAC[tac[poss]]|0,to=TAC[tac[def]]|0;
    const es=ES[ti][to]|0;
    const late=dk>=36?30:0;
    let shotP=atk?(250+(tac[poss]==="hucum"?70:0)+(tac[poss]==="savunma"?-70:0)+(tac[poss]==="kontra"?24:0)+((boost/2)|0)+late):28;
    shotP=clamp(shotP,24,640);
    const foulP=clamp(120+(tac[def]==="pres"?90:0)+(nd.d<240?70:0),30,340);
    if(nd.d<280&&(r1%1000)<foulP){
      st.faul[def]++;
      const j=nd.j;
      let fx="faul";
      if((r2%1000)<115){fx="sari";st.sari[def]++}
      if((r2%1000)<5){fx="kirmizi";st.kirmizi[def]++;if(side(def).oy[j])side(def).oy[j].out=1}
      const box=poss===0?by<750:by>2250;
      if(j>=0){ev.push({fx,us:def===0,dk,j});mix(10);mix(dk);mix(j)}
      if(j>=0&&box&&fx==="faul"&&(r3%1000)<90){
        st.pen[poss]++;
        const sh=shooter(poss,null);
        const p=sh>=0?side(poss).oy[sh]:null;if(sh<0){/* penaltı atacak oyuncu yok */}else{
        const q=clamp(740+(p&&p.y==="penalti"?80:0)+((p?p.r:70)-70),600,920);
        const goal=(r4%1000)<q;
        st.sut[poss]++;st.xg[poss]+=q;if(goal||(r4%1000)<480)st.isb[poss]++;
        if(goal){st.gol[poss]++;dkGol[dk]=(dkGol[dk]||0)+1}
        ev.push({us,dk,kind:"pen",path:[sh],kp:[],goal,miss:!goal,q:q/1000,from:[50,us?78:22]});
        mix(11);mix(sh);mix(goal?1:0);
        note(poss,sh);
        }
      }
      poss=def;by=clamp(by+(poss===0?-420:420),280,2720);
    }else if((r1%1000)<shotP){
      const sh=shooter(poss,null);
      const p=sh>=0?side(poss).oy[sh]:null;
      if(sh<0){poss=def}else{
      const duvar=side(def).oy.some(x=>x&&x.y==="duvar"&&!x.out)?22:0;
      let q=176+((p?p.r:70)-70)+((boost*3)/2|0)+es+(p&&p.y==="bitirici"?34:0)-(nd.d<190?26:0)+(late/2|0)-duvar;
      q=clamp(q,50,460);
      const goal=(r2%1000)<q;
      const sot=goal||(r3%1000)<300;
      st.sut[poss]++;st.xg[poss]+=q;if(sot)st.isb[poss]++;
      let gdk=dk;if(goal){dkGol[dk]=(dkGol[dk]||0)+1;if(dkGol[dk]>2&&dk<DK){dkGol[dk]--;gdk=dk+1;dkGol[gdk]=(dkGol[gdk]||0)+1}st.gol[poss]++}
      const fy=us?clamp(100-((by/30)|0),16,86):clamp((by/30)|0,14,84);
      ev.push({us,dk:gdk,kind:"ak",path:[sh],kp:[],goal,miss:!goal&&!sot,q:q/1000,from:[clamp((bx/50)|0,8,92),fy]});
      mix(12);mix(sh);mix(goal?1:0);mix(gdk);
      note(poss,sh);
      if(!goal&&sot&&(r4%1000)<720){
        st.kor[poss]++;
        const ban={};ban[sh]=1;const hd=shooter(poss,ban);if(hd<0){/* kornerci yok */}else{
        let q2=100+((boost/5)|0)+(es/2|0);q2=clamp(q2,40,240);
        const g2=(R()%1000)<q2;
        st.sut[poss]++;st.xg[poss]+=q2;if(g2){st.gol[poss]++;st.isb[poss]++;dkGol[dk]=(dkGol[dk]||0)+1}else if((r4%1000)<430)st.isb[poss]++;
        ev.push({us,dk,kind:"kor",path:[hd],kp:[],goal:g2,miss:!g2,q:q2/1000,from:[(r4%2)?8:92,us?6:94],ard:1});note(poss,hd);
        mix(13);mix(g2?1:0)}}
      poss=goal?(poss^1):def;
      by=goal?1500:(poss===0?2200:800);bx=2500;
      }
    }else{
      st.pas[poss]++;
      const kaptan=side(poss).oy.some(x=>x&&(x.y==="kaptan"||x.cap)&&!x.out)?18:0;
      const passP=clamp(770+((boost/6)|0)+(tac[poss]==="dengeli"?16:0)+kaptan-(nd.d<210?36:0),540,900);
      const ok=(r2%1000)<passP;
      if(ok){st.pasOk[poss]++;
        const dir=poss===0?-1:1;by=clamp(by+dir*(420+(r3%240)),160,2840);bx=clamp(bx+((r4%1100)-550),280,4720);
        if(bx<900||bx>4100){st.tac[poss]++;ev.push({fx:"tac",us,dk,j:car<0?1:car,side:bx<900?6:94});mix(14);mix(dk);bx=bx<900?1200:3800}
      }else{poss=def;by=clamp(by+(poss===0?-300:300),220,2780)}
    }
    if((r3%1000)<3){const T=side(poss);for(let j=1;j<7;j++)if(T.oy[j]&&!T.oy[j].sakat&&!T.oy[j].out){T.oy[j].sakat=1;break}}
    car=shooter(poss,null);
    if(frames){
      const fa=[],fb=[];
      for(let i=0;i<7;i++){fa.push([(posA[i][0]/5)|0,(posA[i][1]/30)|0]);fb.push([(posB[i][0]/5)|0,(posB[i][1]/30)|0])}
      frames.push({t:b*15,bx:(bx/50)|0,by:(by/30)|0,a:fa,b:fb});
    }
    const hp=home(poss)[car];if(hp){hp[0]=clamp(((hp[0]*3+bx)/4)|0,300,4700);hp[1]=clamp(((hp[1]*3+by)/4)|0,160,2840)}
  }
  const istat={gol:st.gol[0]+st.gol[1],sut:st.sut[0]+st.sut[1],isb:st.isb[0]+st.isb[1],faul:st.faul[0]+st.faul[1],sari:st.sari[0]+st.sari[1],kirmizi:st.kirmizi[0]+st.kirmizi[1],kor:st.kor[0]+st.kor[1],tac:st.tac[0]+st.tac[1],pen:st.pen[0]+st.pen[1],pas:st.pas[0]+st.pas[1],pasOk:st.pasOk[0]+st.pasOk[1],xg:st.xg[0]+st.xg[1],ga:st.gol[0],gb:st.gol[1],dk:dkGol};
  const played={ev,frames,hash:(hsh>>>0),istat,v:MV};
  return {play(){return played},events(){return ev},hash(){return hsh>>>0},snapshot(){return {v:MV,bx,by,tac:tac.slice(),gol:st.gol.slice()}},step(){return played},istat(){return istat}};
}
root.Motor20={createMatch,MV,isqrt};
if(typeof module!=="undefined"&&module.exports)module.exports=root.Motor20;
})(typeof globalThis!=="undefined"?globalThis:this);
