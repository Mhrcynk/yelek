// Draft maçı sunucu maç kaydıyla: canlı oynanır, sonucu ult_dr_mac'a sunucunun skoruyla gider; Meydan ödülü verilmez
module.exports=async({pg,E,W,shot})=>{
 await E(`(()=>{const st=ultSt();st.dr=st.dr||{};const B=ultBuild();const me=myPid();const pick=Array.from(ultAuto(me)).filter(Boolean).slice(0,7);
   window.__drPick=pick;window.__ter0=(st.ter&&st.ter.bak)||0;return 1})()`);
 const D=await E(`(async()=>{const L=ultDrL(__drPick);const b=await rpc("ult_dr_cm",{p_n:0,p_opp:null,p_ka:ultSnap(L),p_kb:ultSnap(ultDrL(__drPick,1)),p_mv:ULT_MV});ULT_DR.on="Kura Kadrosu";ultCmBasla(b);return JSON.stringify({ok:b.ok,kind:b.kind})})()`);
 console.log("basla",D);
 for(let i=0;i<80;i++){await pg.waitForTimeout(5000);const d=await E("JSON.stringify({done:!!(ULT.run&&ULT.run.done),mac:FS.drMac||null})");const o=JSON.parse(d);if(o.done&&o.mac)break}
 const sonuc=await E(`JSON.stringify({on:ULT.run&&ULT.run.on,ekran:ULT.run?[ULT.run.R0.ga,ULT.run.R0.gb]:null,sunucu:FS.drSkor?[FS.drSkor.ga,FS.drSkor.gb]:null,gonderilen:FS.drMac?[FS.drMac.p_payload.ga,FS.drMac.p_payload.gb]:null,odul:ULT.run&&ULT.run.odul||null,terFark:((ultSt().ter&&ultSt().ter.bak)||0)-__ter0})`);
 console.log("DRAFT",sonuc);await shot("draft-son")};
