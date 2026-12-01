// Senkron canlı maç (Motor 20): maç sunucu saatine göre akar, karar arası yok, hamle sunucudaki girdi günlüğüne yazılır.
// Rakibin (bot) hamlesi de günlükten gelir; biri gecikmeli gelir (ekranın gösterdiği bir dakikaya düşer) ve ekran geri sarıp yetişir. Kayıt = günlükten bağımsız yeniden kurulum = ekran olmalı.
module.exports=async({pg,E,W})=>{
 const sifir=`FS.log=[];FS.evs=[];FS.gol=[];FS.row=null;FS.cg=[];FS.gir=[];FS.kabulYok=0;FS.cagriYok=0;ULT_SRV.ev=[];ULT_SRV.dv={};ultSt().ch=[];ULT.run=null;ULT_CM.red={};ULT_CM.cgr=null;ULT_CM.don=null;ULT_CM.birak={};S.sheet=null;`;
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
 console.log("GECIKME (dk)",JSON.stringify(lag.filter(x=>x!=null).filter((x,i)=>i%6===0)));console.log("SENKRON",ctl,"tıklanan dk",dk0,await E(`(()=>{const e=FS.evs[0],p=e.p,LA=ultFromSnap(p.ka),LB=ultFromSnap(p.kb);LA.m20in=p.m20.a;LB.m20in=p.m20.b;const R=ultResult(ultPlan(LA,LB,ultCmSeed("ch",e.k,p.tuz),p.v));
   const r=ULT.run,ev=r.P0.ev.filter(x=>x.fx==="tak"||x.fx==="deg").map(x=>(x.us?"ben":"rakip")+":"+x.fx+(x.t?"-"+x.t:"")+"@"+x.dk);
   const SV=Motor20.skorHesap({kind:"ch",k:e.k,a:FS.row.a,b:FS.row.b,ka:FS.row.ka,kb:FS.row.kb,gi:FS.row.gi,tuz:FS.row.tuz},TID);return JSON.stringify({golBildirim:FS.gol.length+"/"+(p.ga+p.gb),sonGol:FS.gol.length?[FS.gol[FS.gol.length-1].p_ga,FS.gol[FS.gol.length-1].p_gb]:null,sunucu:[SV.ga,SV.gb],tuz:p.tuz,skorCagri:FS.skor||0,gonderilen:[e.gelen.ga,e.gelen.gb],m:!!(p.ka.m&&p.kb.m),karar:${karar},geriSarma:r.cm.geri||0,v:p.v,m20:p.m20,girdi:FS.gir.length,kayit:[p.ga,p.gb],bagimsiz:[R.ga,R.gb],ekran:[r.sk.a,r.sk.b],hamle:ev,sonuc:!document.getElementById("ulFin").hidden})})()`));
 // 40 rastgele senaryo: sunucunun skor hesabı (Motor20.skorHesap) = uygulamanın kayıt hesabı (ultCmPay); Kupa/Süper Kupa beraberlikte penaltı dahil
 console.log("SUNUCU-SKOR",await E(`(async()=>{const R=FS.row,K=["ch","lig","kp","sk"],T=["dengeli","hucum","savunma","kontra","pres"];let es=0,fark=[],pen=0;
   for(let i=0;i<40;i++){const kind=K[i%4],k=kind==="kp"?"kp|2026-11|1|"+i:kind==="sk"?"sk|"+(100+i):"x|"+i,gi=[];
     if(i%3)gi.push({s:"a",tip:"tak",t:T[i%5],dk:3+i%30,h:1});if(i%2)gi.push({s:"b",tip:"tak",t:T[(i+2)%5],dk:5+i%25,h:1});if(i%5===0)gi.push({s:"a",tip:"ai",dk:30});
     const D={kind,k,a:R.a,b:R.b,ka:i%2?R.ka:R.kb,kb:i%2?R.kb:R.ka,gi,mv:ULT_MV,ja:i%3!==0,jb:i%2===0,tuz:i%4?"t"+i:null},S1=Motor20.skorHesap(D,TID),P=await ultCmPay(D);
     const ok=S1.ga===P.ga&&S1.gb===P.gb&&(kind==="ch"||kind==="lig"||(S1.w===P.w&&(S1.pa??null)===(P.pa??null)&&(S1.pb??null)===(P.pb??null)));if(S1.pa!=null)pen++;if(ok)es++;else fark.push({i,kind,s:[S1.ga,S1.gb,S1.w,S1.pa,S1.pb],u:[P.ga,P.gb,P.w,P.pa,P.pb]})}
   return JSON.stringify({esit:es,toplam:40,penalti:pen,fark})})()`));
};
