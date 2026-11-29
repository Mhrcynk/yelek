// Tek taraflı canlı Meydan maçı (Motor 15 ile): 1) rakip yokken başlatan oynar, rakibi planla; 2) rakip başlatmışken gelen taraf aynı dakikadan izler, karar veremez, ikinci kopya oynanmaz
module.exports=async({pg,E,W,shot})=>{
 const sifir=`FS.log=[];FS.evs=[];FS.row=null;FS.cg=[];FS.tekVar=0;ULT_SRV.ev=[];ULT_SRV.dv={};ultSt().ch=[];ULT.run=null;ULT_CM.red={};ULT_CM.cgr=null;ULT_CM.don=null;ULT_CM.birak={};S.sheet=null;window.__kl={};`;
 const bitir=async(ad,karar)=>{await W("!!(ULT.run&&ULT.run.cm)",25000);let kr=0,kac=0;const t=Date.now();while(Date.now()-t<200000){await pg.waitForTimeout(700);
   const var_=await E("!!document.querySelector('#ulKarar [data-act=ultKrSec]')");if(var_){kac++;if(karar&&await E("(()=>{const c=ULT.run.cm,key=c.k+c.bek+c.as;if(window.__kl[key])return false;window.__kl[key]=1;return true})()")){await E("document.querySelectorAll('#ulKarar [data-act=ultKrSec]')[1].click();1");await pg.waitForTimeout(300);await E("document.querySelector('#ulKarar [data-act=ultKarar][data-v=ok]').click();1");kr++}}
   if(await E("!!(ULT.run&&ULT.run.done)"))break}
  await pg.waitForTimeout(2500);await shot(ad);
  console.log("IZLE",ad,await E(`(()=>{const e=FS.evs[0];const r=ULT.run;if(!e)return JSON.stringify({kayit:"YOK",done:r&&r.done,ekran:r&&[r.sk.a,r.sk.b],izP:r&&r.izP,taraf:r&&r.cm&&r.cm.side,tek:FS.log.filter(f=>f==="ult_cm_tek").length});const p=e.p,LA=ultFromSnap(p.ka),LB=ultFromSnap(p.kb);if(p.kr){LA.kr=p.kr.a;LB.kr=p.kr.b}const R=ultResult(ultPlan(LA,LB,ultCmSeed("ch",e.k),p.v));
   return JSON.stringify({karar:${kr},kararEkrani:${kac},v:p.v,kayit:[p.ga,p.gb],bagimsiz:[R.ga,R.gb],ekran:[r.sk.a,r.sk.b],flip:r.cm.flip,taraf:r.cm.side,izP:!!r.izP,kr:p.kr,tek:FS.log.filter(f=>f==="ult_cm_tek").length,eskiYol:!!(r.htSor)})})()`))};
 await E("ultCmGec=()=>40000;FS.on=[];FS.mc=[];FS.ak=[];FS.bot.kabul=false;FS.bot.var=false;ULT_SRV.cfg=null;"+sifir+"ultSt().tab='mac';ultSt().mt='ch';render(true);1");await pg.waitForTimeout(400);
 // 1) başlatan: davet kabul edilmiş, rakip çevrim dışı → maç sunucuda canlı başlar
 await E(sifir+"{const k=ultChKey(__OPP),me=myPid();FS.dv={k,a:me,b:__OPP,ka:ultSnap(ultMy()),kb:ultSnap(ultRakipKadro(__OPP)),created_at:new Date().toISOString(),accepted_at:new Date().toISOString(),red_at:null};ULT_SRV.dv[k]={...FS.dv};ultDvOyna('ch',k,ULT_SRV.dv[k],true)}1");
 await bitir("baslatan",true);
 // 2) izleyen: rakip 40 sn önce başlattı, bu taraf (b) katılmamış
 await E(sifir+"{const k=ultChKey(__OPP)+'|2',me=myPid(),n=Date.now();FS.dv={k,a:__OPP,b:me,ka:ultSnap(ultRakipKadro(__OPP)),kb:ultSnap(ultMy()),created_at:new Date(n-60000).toISOString(),accepted_at:new Date(n-50000).toISOString(),red_at:null};ULT_SRV.dv[k]={...FS.dv};FS.tekVar=1;FS.bot.var=true;FS.row={kind:'ch',k,a:__OPP,b:me,t0:n-40000,my:'b',ka:FS.dv.ka,kb:FS.dv.kb,ja:n-40000,pra:true,prb:false,bot1:n+15000};ultDvOyna('ch',k,ULT_SRV.dv[k],true)}1");
 await E("setTimeout(()=>{const r=FS.row;if(r&&!r.k1a){r.k1a=Date.now();r.c1a=FS.bot.c1}},20000);setInterval(()=>{const r=FS.row;if(r&&r.r1&&!r.k2a){r.k2a=Date.now();r.c2a=FS.bot.c2}},3000);1");
 await bitir("izleyen",true)};
