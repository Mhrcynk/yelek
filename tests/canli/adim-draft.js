// Draft maçı canlı (Motor 20): sonuç maç başında yazılmaz; taktik paneli çalışır, kayıt = yeniden kurulum = ekran.
// Başlamış maç yeniden açılırsa (çıkıp gelen) ikinci şans yok: Maç Planı ile biter.
module.exports=async({pg,E,W,shot})=>{
 await E("Object.assign(ULT20,{dk:350,ht:700});1");// maç 2 dk saatle akar; denemede kısaltılır
 await E(`(()=>{window.DR={bas:null,mac:[],log:[]};const o=rpc;rpc=async(fn,a)=>{const d=ultSt().dr;
   if(fn==="ult_dr")return{ok:true,wk:ultDrWk(),me:{pick:d.pick,ms:DR.mac.map(m=>m)},o:[]};
   if(fn==="ult_dr_kur")return{ok:true,wk:ultDrWk(),pick:d.pick,ms:DR.mac};
   if(fn==="ult_dr_basla"){DR.log.push("basla");if(DR.bas&&DR.bas.n===a.p_n)return{ok:true,yeni:false,bas:DR.bas,ms:DR.mac};DR.bas={n:a.p_n,at:new Date().toISOString()};return{ok:true,yeni:true,bas:DR.bas,ms:DR.mac}}
   if(fn==="ult_dr_mac"){DR.log.push("mac");if(DR.mac.length>a.p_payload.n)return{ok:true,dup:true,ms:DR.mac};DR.mac.push({opp:a.p_opp,ga:a.p_payload.ga,gb:a.p_payload.gb,v:a.p_payload.v});DR.bas=null;return{ok:true,ms:DR.mac}}
   return o(fn,a)};
   const st=ultSt(),me=myPid(),T=ultCards().filter(c=>c.type==="temel"&&ultIzin(c,me));const pick=[];const used=new Set();for(const c of T){if(used.has(c.pid))continue;used.add(c.pid);pick.push(c.id);if(pick.length===7)break}
   st.dr={w:ultDrWk(),pick,ms:[],k:1,f:"2-2-2",t:"dengeli",yd:T.filter(c=>!used.has(c.pid)).slice(0,2).map(c=>c.id)};ultSave();return pick.length})()`);
 const oyna=async(ad,hamle)=>{await E("ULT.run=null;S.sheet=null;ultDrOyna();1");await W("!!(ULT.run&&ULT.run.kind==='dr')",20000);
  const yon=await E("!!ult20Ben(ULT.run)");let h=0;
  if(hamle&&yon){await E("ULT.run.hiz=4;1");await W("ULT.run&&ULT.run.dk>=12",120000);await E("document.querySelector('[data-act=ult20Pan][data-v=tak]').click();1");await pg.waitForTimeout(300);
    await E("document.querySelector('[data-act=ult20T]:not(.on)').click();1");await E("document.querySelector('[data-act=ult20Y]')?.click();1");await E("document.querySelector('[data-act=ult20Uy]').click();1");h=1;await pg.waitForTimeout(300);await shot("dr-panel")}
  await E("ULT.run&&(ULT.run.hiz=4);1");await W("ULT.run&&ULT.run.done",200000);await pg.waitForTimeout(2500);
  console.log("DR",ad,await E(`(()=>{const r=ULT.run,h=r.htSor,m=DR.mac[DR.mac.length-1];const R=ultResult(ultPlan(h.A,h.B,h.seed,h.mv));return JSON.stringify({panel:${h},yon:${yon},kayit:m?[m.ga,m.gb]:null,bagimsiz:[R.ga,R.gb],ekran:[r.sk.a,r.sk.b],log:DR.log.join(","),m20:h.A.m20in||null})})()`))};
 await oyna("canli",true);
 // 2. maç başladı, uygulama kapandı: yeniden açınca Maç Planı ile biter
 await E("DR.bas={n:1,at:new Date().toISOString()};DR.log=[];1");
 await oyna("yarim",false)};
