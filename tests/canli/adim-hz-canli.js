// Hazırlık maçı canlı (Meydan çağrısı düzeni): davet eden çevrim içi rakibi çağırır, kabul eden davet edeni çağırır,
// rakip yoksa maç sunucuda tek taraflı canlı başlar; gelen canlı çağrı daveti de kabul eder. Hazırlık ödülsüz kalır.
module.exports=async({pg,E,W})=>{
 const sifir=`FS.log=[];FS.evs=[];FS.gol=[];FS.row=null;FS.cg=[];FS.gir=[];FS.kabulYok=0;FS.cagriYok=0;FS.tek=0;FS.hzKabul=0;FS.dv=null;FS.bot.gi=[{at:20000,it:[{tip:'tak',t:'pres'}]}];ULT_SRV.ev=[];ULT_SRV.dv={};ULT.run=null;ULT_CM.red={};ULT_CM.cgr=null;ULT_CM.don=null;ULT_CM.birak={};ULT_CM.oda=null;S.sheet=null;document.getElementById("ulKarar")?.remove();`;
 const sonuc=[];const ok=(ad,v,ek)=>{sonuc.push((v?"tamam  ":"HATA   ")+ad+(ek?" ("+ek+")":""))};
 await E("FS.sn=1;Object.assign(ULT20,{dk:2500,ht:3000,gec:700,ileri:1000});FS.on=[__OPP];FS.mc=[];FS.ak=[];FS.bot.kabul=true;FS.bot.var=true;ULT_SRV.cfg=null;"+sifir+"ultSt().tab='mac';ultSt().mt='hz';render(true);ultNabizTik();1");
 await pg.waitForTimeout(600);
 // A: davet eden, rakip çevrim içi → canlı çağrı → maç sonuna kadar
 const ch0=await E("ultSt().ch.length");
 await E("ultHzGonder(__OPP);1");
 await W("!!(S.sheet&&S.sheet.v==='cmcagri')",8000).catch(()=>{});
 const cagriYazi=await E("document.body.textContent.includes('Hazırlık Maçı')&&document.body.innerText.includes('Çağrılıyor')");
 ok("A: çevrim içi rakibe canlı çağrı açılır, başlık Hazırlık Maçı",cagriYazi);
 await W("!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=3)",30000);
 ok("A: maç canlı (sunucu maçı) ve türü hazırlık",await E("ULT.run.cm.kind==='hz'&&ULT.run.kind==='hz'"));
 ok("A: canlı hazırlıkta duraklatma yok",await E("!document.querySelector('[data-act=ult20Dur]')"));
 ok("A: hamle paneli var",await E("!!document.querySelector('[data-act=ult20Pan]')"));
 await W("!!(ULT.run&&ULT.run.done)",200000);await W("FS.evs.length>0",20000);await pg.waitForTimeout(800);
 const A=JSON.parse(await E(`(()=>{const e=FS.evs[0],p=e.p,LA=ultFromSnap(p.ka),LB=ultFromSnap(p.kb);LA.m20in=p.m20.a;LB.m20in=p.m20.b;const R=ultResult(ultPlan(LA,LB,ultCmSeed("hz",e.k,p.tuz),ultMvOku(p)));const r=ULT.run;
   const SV=Motor20.skorHesap({kind:"hz",k:e.k,a:FS.row.a,b:FS.row.b,ka:FS.row.ka,kb:FS.row.kb,gi:FS.row.gi,tuz:FS.row.tuz,mv:FS.row.mv,ja:!!FS.row.ja,jb:!!FS.row.jb},TID);
   return JSON.stringify({kind:e.kind,v:ultMvOku(p),mv:ULT_MV,ins:(p.m20.a[0]||{}).tip,kayit:[p.ga,p.gb],bagimsiz:[R.ga,R.gb],sunucu:[SV.ga,SV.gb],ekran:r.flip?[r.sk.b,r.sk.a]:[r.sk.a,r.sk.b],hzG:(ultSt().hzG||[]).includes(e.k),ch:ultSt().ch.length,odul:!!r.odul,rovans:!!document.querySelector('[data-act=ultHzSec]')})})()`));
 ok("A: kayıt hazırlık türünde",A.kind==="hz");
 ok("A: kayıtta motor sürümü uygulamanınki",A.v===A.mv,"v "+A.v);
 ok("A: kayıtta maça giren taraf (motor 21+ kuralı)",A.ins==="insan");
 ok("A: kayıt = sunucu = bağımsız tekrar",JSON.stringify(A.kayit)===JSON.stringify(A.sunucu)&&JSON.stringify(A.kayit)===JSON.stringify(A.bagimsiz),JSON.stringify([A.kayit,A.sunucu,A.bagimsiz]));
 ok("A: ekran = kayıt",JSON.stringify(A.ekran)===JSON.stringify(A.kayit),JSON.stringify(A.ekran));
 ok("A: hazırlık ödülsüz (Meydan listesine girmez, ödül yok)",A.hzG&&A.ch===ch0&&!A.odul);
 ok("A: maç sonunda Rövanş iste",A.rovans);
 // B: kabul eden, davet eden çevrim içi → kabul + davet edeni canlı çağır
 await E(sifir+"FS.on=[__OPP];const d={k:'hz|'+__OPP+'|'+myPid()+'|1',a:__OPP,b:myPid(),ka:ultSnap(ultRakipKadro(__OPP)),created_at:new Date().toISOString(),accepted_at:null,red_at:null};ULT_SRV.dv[d.k]=d;FS.dv=d;window.__hzK=d.k;ultHzKabul(d.k);1");
 await W("!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=2)",30000).catch(()=>{});
 ok("B: kabul eden davet edeni çağırır, maç canlı başlar",await E("!!(ULT.run&&ULT.run.cm&&ULT.run.cm.kind==='hz')&&FS.hzKabul===1&&FS.log.includes('ult_cm_cagir')"));
 // C: davet eden çevrim dışı → sunucuda tek taraflı canlı maç
 await E(sifir+"FS.on=[];const d={k:'hz|'+__OPP+'|'+myPid()+'|2',a:__OPP,b:myPid(),ka:ultSnap(ultRakipKadro(__OPP)),created_at:new Date().toISOString(),accepted_at:null,red_at:null};ULT_SRV.dv[d.k]=d;FS.dv=d;ULT_CM.on=new Set();ultHzKabul(d.k);1");
 await W("!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=2)",30000).catch(()=>{});
 ok("C: rakip yoksa maç sunucuda tek taraflı canlı başlar",await E("!!(ULT.run&&ULT.run.cm&&ULT.run.cm.kind==='hz')&&FS.tek===1&&!FS.log.includes('ult_cm_cagir')"));
 // D: davet gelmiş, davet eden canlı çağırıyor → çağrı ekranından Canlı Oyna
 await E(sifir+"FS.on=[__OPP];const d={k:'hz|'+__OPP+'|'+myPid()+'|3',a:__OPP,b:myPid(),ka:ultSnap(ultRakipKadro(__OPP)),created_at:new Date().toISOString(),accepted_at:null,red_at:null};ULT_SRV.dv[d.k]=d;FS.dv=d;FS.cg=[{kind:'hz',k:d.k,a:__OPP,cg:new Date().toISOString(),t:false}];ultNabizTik();1");
 await W("!!(S.sheet&&S.sheet.v==='cmgelen')",10000).catch(()=>{});
 const gelen=await E("JSON.stringify({ac:!!(S.sheet&&S.sheet.v==='cmgelen'),yazi:document.body.textContent.includes('Hazırlık Maçı'),saat:document.body.innerText.includes('24 saat'),btn:!!document.querySelector('[data-act=ultCmKabul]:not([disabled])')})");
 const G=JSON.parse(gelen);ok("D: gelen canlı çağrı ekranı (Hazırlık Maçı, 24 saat, düğme açık)",G.ac&&G.yazi&&G.saat&&G.btn,gelen);
 await E("FS.cg=[];document.querySelector('[data-act=ultCmKabul]').click();1");
 await W("!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=2)",30000).catch(()=>{});
 ok("D: Canlı Oyna daveti kabul eder ve canlı maç başlar",await E("!!(ULT.run&&ULT.run.cm&&ULT.run.cm.kind==='hz')&&FS.hzKabul===1&&FS.log.includes('ult_cm_kabul')"));
 // E: rakip çevrim içi ama cevap vermiyor → çağrı biter, davet bekler
 await E(sifir+"FS.on=[__OPP];FS.bot.kabul=false;ULT_CM.on=new Set([__OPP]);ULT_CM.mc=new Set();ultHzGonder(__OPP);1");
 await W("!!(S.sheet&&S.sheet.v==='cmcagri')",8000).catch(()=>{});
 await E("ULT_CM.cgr&&(ULT_CM.cgr.son=Date.now()+500);1");await pg.waitForTimeout(4500);
 ok("E: cevap gelmezse çağrı kapanır, davet bekler (maç başlamaz)",await E("!ULT.run&&!ULT_CM.cgr&&FS.log.includes('ult_cm_iptal')&&!!FS.dv&&!FS.dv.accepted_at"));
 await E("FS.bot.kabul=true;ULT.run=null;S.sheet=null;render(true);1");
 console.log(sonuc.join("\n"));
 if(sonuc.some(x=>x.startsWith("HATA")))throw new Error("hazırlık canlı testi");
 console.log("Tamam: hazırlık maçı canlı ("+sonuc.length+" kontrol)");
};
