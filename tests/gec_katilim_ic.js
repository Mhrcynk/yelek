// Motor 16: ilk kararı kaçırıp ikinciyi veren taraf ([{p:1},c2]) · 40 rastgele maç
// 1) 30. dakikaya kadar olaylar planla oynanan maçla aynı  2) ikinci karar gerçekten uygulanır  3) sonuca etkisi var
(()=>{const ids=S.players.filter(p=>!p.guest).map(p=>p.id),T=Object.keys(ULT_TK),f=P=>JSON.stringify(P.ev.filter(x=>x.dk<=30).map(x=>[x.dk,x.fx,x.us,x.j,x.t,x.g]));let planYd=0,ayni=0,uyg=0,fark=0,yd=0,N=40,hata=[];
 const obj=L=>{const X=Array.from(L,id=>id?{...(typeof id==="object"?id:ultCard(id))}:null);X.f=L.f;X.t=L.t;X.yd=L.yd;return X};
 for(let i=0;i<N;i++){const r=k=>ids[(i*7+k)%ids.length],A=obj(ultAuto(r(1))),B=obj(ultAuto(r(4)));A.t=T[i%T.length];B.t=T[(i+2)%T.length];const seed="gk"+i;{const var_=new Set(Array.from(B).filter(Boolean).map(c=>c.pid));B.yd=ultCards().filter(c=>c.type==="temel"&&!var_.has(c.pid)).slice(i%5,i%5+2)}
  const Pp=ultPlan(A,B,seed,16),sonT=(()=>{let t=B.t;for(const e of Pp.ev)if(e.fx==="tak"&&!e.us&&e.dk<=30)t=e.t;return t})(),yeni=T.find(t=>t!==sonT);
  const B2=obj(B);B2.kr=[{p:1},i%2?{t:yeni}:(()=>{const dg=Pp.ev.filter(e=>e.fx==="deg"&&!e.us&&e.dk<=30),js=dg.map(e=>e.j),ps=dg.map(e=>e.c.pid),YD=ultYdL(B,ultLineX(B)),yi=YD.findIndex(c=>!ps.includes(c.pid)),j=[1,2,3,4,5,6].find(j=>!js.includes(j));planYd+=dg.length;return{t:yeni,s:[j,yi]}})()];const Pk=ultPlan(A,B2,seed,16);
  if(f(Pp)===f(Pk))ayni++;else hata.push(i);
  if(Pk.ev.some(e=>e.fx==="tak"&&!e.us&&e.dk===31&&e.t===yeni))uyg++;
  if(i%2===0&&Pk.ev.some(e=>e.fx==="deg"&&!e.us&&e.dk===31))yd++;
  const R1=ultResult(Pp),R2=ultResult(Pk);if(R1.ga!==R2.ga||R1.gb!==R2.gb||JSON.stringify(Pp.ev.slice(-5))!==JSON.stringify(Pk.ev.slice(-5)))fark++;
  // v15'te işaret etkisiz kalmalı (eski kayıtlar aynı oynar)
 }
 return JSON.stringify({N,ilk30Ayni:ayni,taktikUygulandi:uyg,yedekUygulandi:yd+"/"+N/2,planinYedegi:planYd,sonDegisti:fark,hata})})()
