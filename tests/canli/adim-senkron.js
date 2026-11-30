// Senkron canlı maç (Motor 20): maç sunucu saatine göre akar, karar arası yok, hamle sunucudaki girdi günlüğüne yazılır.
// Rakibin (bot) hamlesi de günlükten gelir; biri gecikmeli gelir (ekranın gösterdiği bir dakikaya düşer) ve ekran geri sarıp yetişir. Kayıt = günlükten bağımsız yeniden kurulum = ekran olmalı.
module.exports=async({pg,E,W})=>{
 const sifir=`FS.log=[];FS.evs=[];FS.row=null;FS.cg=[];FS.gir=[];FS.kabulYok=0;FS.cagriYok=0;ULT_SRV.ev=[];ULT_SRV.dv={};ultSt().ch=[];ULT.run=null;ULT_CM.red={};ULT_CM.cgr=null;ULT_CM.don=null;ULT_CM.birak={};S.sheet=null;`;
 await E("FS.sn=1;Object.assign(ULT20,{dk:2500,ht:3000,gec:700,ileri:1000});FS.bot.gi=[{at:20000,it:[{tip:'tak',t:'pres'}]},{at:55000,geri:4,it:[{tip:'tak',t:'savunma'}]}];FS.on=S.players.map(p=>p.id);FS.mc=[];FS.ak=[];FS.bot.kabul=true;FS.bot.var=true;ULT_SRV.cfg=null;"+sifir+"ultSt().tab='mac';ultSt().mt='ch';render(true);ultNabizTik();1");
 await pg.waitForTimeout(500);
 await E("S.sheet={type:'ult',v:'chOnay',o:__OPP};render(true);1");await pg.waitForTimeout(300);await E("document.querySelector('[data-act=ultChOnay]').click();1");
 await W("!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=4)",30000);
 const ctl=await E("JSON.stringify({ctl:!document.getElementById('ulCtl').hidden,tak:!!document.querySelector('[data-act=ult20Pan][data-v=tak]'),hiz:!!document.querySelector('[data-act=ultHizM]'),atla:!!document.querySelector('[data-act=ultSkip]')})");
 await E("document.querySelector('[data-act=ult20Pan][data-v=tak]').click();1");await pg.waitForTimeout(300);
 await E("(()=>{const c=ult20Cur(ULT.run),t=['kontra','hucum','savunma'].find(x=>x!==c);document.querySelector(`[data-act=ult20T][data-v=${t}]`).click();return 1})()");await pg.waitForTimeout(200);
 await E("{const y=document.querySelector('[data-act=ult20Y]');if(y)y.click()}1");await pg.waitForTimeout(200);
 const dk0=await E("ULT.run.dk");await E("document.querySelector('[data-act=ult20Uy]').click();1");
 let karar=0,lag=[];const t=Date.now();while(Date.now()-t<180000){await pg.waitForTimeout(500);lag.push(await E("(()=>{const r=ULT.run;if(!r||r.done)return null;const e=ultNow()-Date.parse(r.cm.D.t0)-ULT20.gec;let m=1;while(m<41&&ult20Bas(m+1)<=e)m++;return m-(r.dk||0)})()"));if(await E("!!document.querySelector('#ulKarar')"))karar++;if(await E("!!(ULT.run&&ULT.run.done)"))break}
 await W("FS.evs.length>0",20000);await pg.waitForTimeout(500);
 console.log("GECIKME (dk)",JSON.stringify(lag.filter(x=>x!=null).filter((x,i)=>i%6===0)));console.log("SENKRON",ctl,"tıklanan dk",dk0,await E(`(()=>{const e=FS.evs[0],p=e.p,LA=ultFromSnap(p.ka),LB=ultFromSnap(p.kb);LA.m20in=p.m20.a;LB.m20in=p.m20.b;const R=ultResult(ultPlan(LA,LB,ultCmSeed("ch",e.k),p.v));
   const r=ULT.run,ev=r.P0.ev.filter(x=>x.fx==="tak"||x.fx==="deg").map(x=>(x.us?"ben":"rakip")+":"+x.fx+(x.t?"-"+x.t:"")+"@"+x.dk);
   return JSON.stringify({karar:${karar},geriSarma:r.cm.geri||0,v:p.v,m20:p.m20,girdi:FS.gir.length,kayit:[p.ga,p.gb],bagimsiz:[R.ga,R.gb],ekran:[r.sk.a,r.sk.b],hamle:ev,sonuc:!document.getElementById("ulFin").hidden})})()`));
};
