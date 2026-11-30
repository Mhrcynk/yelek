// Motor 20 tek taraflı canlı maç: maç içi taktik ve değişiklik hamlesi ekranda görülen geçmişi değiştirmez, kayda girer; kayıt = yeniden kurulum = ekran (iki taraftan)
module.exports=async({pg,E,W,shot})=>{
 await E("Object.assign(ULT20,{dk:350,ht:700});1");// maç 2 dk saatle akar; denemede kısaltılır
 await E(`(()=>{const o=rpc;window.__rpc0=window.__rpc0||o;rpc=async(fn,a)=>{if(fn==="ult_event"&&!FS.row){FS.evs.push({kind:a.p_kind,k:a.p_k,p:a.p_payload});return{ok:true,id:FS.evs.length}}return window.__rpc0(fn,a)};return 1})()`);
 await E("{const st=ultSt(),me=myPid(),var_=new Set((st.kadro||[]).map(id=>(ultCard(id)||{}).pid));st.yd=ultCards().filter(c=>c.type===\"temel\"&&ultIzin(c,me)&&!var_.has(c.pid)).slice(0,2).map(c=>c.id);ultSave()}1");
 console.log("M20 yedek",await E("JSON.stringify(ultYdSec().length)"));
 for(const taraf of["a","b"]){
  await E(`FS.row=null;FS.evs=[];ULT.run=null;S.sheet=null;{const k=ultChKey(__OPP)+'|m20${taraf}',me=myPid(),my=ultSnap(ultMy()),op=ultSnap(ultRakipKadro(__OPP)),d=${taraf==="a"}?{k,a:me,b:__OPP,ka:my,kb:op}:{k,a:__OPP,b:me,ka:op,kb:my};d.accepted_at=new Date().toISOString();ultCanliBasla('ch',k,d,ultSnapA(d.ka),d.kb)}1`);
  await W("!!(ULT.run&&ULT.run.P0&&ULT.run.P0.v>=20)",10000);
  await E("ULT.run.hiz=4;1");
  await W("ULT.run&&ULT.run.dk>=8",120000);
  const once=await E(`(()=>{const r=ULT.run;window.__d1=Math.floor(r.dk)+1;window.__g1=JSON.stringify(r.P0.ev.filter(e=>e.dk<window.__d1));document.querySelector('[data-act=ult20Pan][data-v=tak]').click();return 1})()`);await pg.waitForTimeout(300);
  await E("document.querySelector('[data-act=ult20T]:not(.on)').click();1");await pg.waitForTimeout(200);await E("document.querySelector('[data-act=ult20Uy]').click();1");await pg.waitForTimeout(400);
  const ayni1=await E("JSON.stringify(ULT.run.P0.ev.filter(e=>e.dk<window.__d1))===window.__g1");
  await W("ULT.run&&ULT.run.dk>=18",120000);
  await E(`(()=>{const r=ULT.run;window.__d2=Math.floor(r.dk)+1;window.__g2=JSON.stringify(r.P0.ev.filter(e=>e.dk<window.__d2));document.querySelector('[data-act=ult20Pan][data-v=deg]').click();return 1})()`);await pg.waitForTimeout(300);
  const yd2=await E("(()=>{const b=document.querySelector('[data-act=ult20Y]');if(!b)return 0;b.click();return 1})()");await pg.waitForTimeout(200);if(yd2){await E("document.querySelector('[data-act=ult20Uy]').click();1")}
  await pg.waitForTimeout(400);
  const ayni2=await E("JSON.stringify(ULT.run.P0.ev.filter(e=>e.dk<window.__d2))===window.__g2");
  await shot("m20-"+taraf);
  await W("ULT.run&&ULT.run.done",200000);await pg.waitForTimeout(3000);
  console.log("M20",taraf,await E(`(()=>{const r=ULT.run,e=FS.evs[0];if(!e)return "KAYIT YOK";const p=e.p,LA=ultFromSnap(p.ka),LB=ultFromSnap(p.kb);if(p.m20){LA.m20in=p.m20.a;LB.m20in=p.m20.b}const R=ultResult(ultPlan(LA,LB,TID+"ch"+e.k,ultMvOku(p)));const fl=r.htSor.flip;
    return JSON.stringify({v:p.motor_v,hamle:${once}>0,ayniGecmis1:${ayni1},degisiklik:${yd2},ayniGecmis2:${ayni2},m20:p.m20,kayit:[p.ga,p.gb],bagimsiz:[R.ga,R.gb],ekran:fl?[r.sk.b,r.sk.a]:[r.sk.a,r.sk.b],tak:r.P0.ev.filter(x=>x.fx==="tak"&&x.us).map(x=>x.dk+":"+x.t),deg:r.P0.ev.filter(x=>x.fx==="deg"&&x.us).map(x=>x.dk)})})()`));
 }
};
