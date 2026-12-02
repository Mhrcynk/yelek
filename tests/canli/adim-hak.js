// Canlı maç hakları (3 Aralık): taktik ve oyuncu değişikliği ayrı hak (3 taktik; değişiklik yedek sayısı kadar, en çok 3),
// panel açılınca hiçbir oyuncu seçili gelmez; faulle başlayan anda (serbest vuruş, penaltı) yakınlaşma faule uğrayan takımın hücum ettiği kaleye.
module.exports=async({pg,E,W})=>{
 const sonuc=[];const ok=(ad,v,ek)=>{sonuc.push((v?"tamam  ":"HATA   ")+ad+(ek?" ("+ek+")":""))};
 const sifir=`FS.log=[];FS.evs=[];FS.gol=[];FS.row=null;FS.cg=[];FS.gir=[];FS.kabulYok=0;FS.cagriYok=0;ULT_SRV.ev=[];ULT_SRV.dv={};ultSt().ch=[];ULT.run=null;ULT_CM.red={};ULT_CM.cgr=null;ULT_CM.don=null;ULT_CM.birak={};S.sheet=null;`;
 await E("FS.sn=1;Object.assign(ULT20,{dk:4000,ht:3000,gec:700,ileri:1000});FS.bot.gi=[];FS.on=S.players.map(p=>p.id);FS.mc=[];FS.ak=[];FS.bot.kabul=true;FS.bot.var=true;ULT_SRV.cfg=null;"+sifir+"ultSt().tab='mac';ultSt().mt='ch';render(true);ultNabizTik();1");
 await pg.waitForTimeout(500);
 await E("{const st=ultSt(),me=myPid(),v=new Set(st.kadro.map(id=>(ultCard(id)||{}).pid)),u=new Set();st.yd=ultCards().filter(c=>c.type==='temel'&&ultIzin(c,me)&&!v.has(c.pid)&&!u.has(c.pid)&&u.add(c.pid)).map(c=>c.id).slice(0,2);ultSave()}1");
 await E("S.sheet={type:'ult',v:'chOnay',o:__OPP};render(true);1");await pg.waitForTimeout(300);await E("document.querySelector('[data-act=ultChOnay]').click();1");
 await W("!!(ULT.run&&ULT.run.cm&&ULT.run.dk>=3)",30000);
 const say0=JSON.parse(await E("JSON.stringify({...ult20Say(ULT.run),yd:(ULT.run.P0.m20a.yd||[]).length,yazi:(document.querySelector('[data-act=ult20Pan][data-v=deg]')||{}).textContent,tk:(document.querySelector('.ul20h small')||{}).textContent})"));
 ok("değişiklik hakkı = yedek sayısı (2 yedek → 2)",say0.degMax===2&&say0.yd===2&&say0.yazi.includes("/"+say0.degMax),JSON.stringify(say0));
 ok("kontrol satırında Taktik 3/3",/Taktik 3\/3/.test(say0.tk||""),say0.tk);
 // panel: seçili oyuncu yok, Uygula kapalı
 await E("document.querySelector('[data-act=ult20Pan][data-v=tak]').click();1");await pg.waitForTimeout(300);
 const p0=JSON.parse(await E("JSON.stringify({sec:document.querySelectorAll('.ul20gr.on').length,uy:document.querySelector('[data-act=ult20Uy]').disabled,o:ULT.run.pz.o,y:ULT.run.pz.y})"));
 ok("panel açılınca çıkacak ve girecek seçili değil",p0.sec===0&&p0.o==null&&p0.y===-1,JSON.stringify(p0));
 ok("hiçbir şey değişmeden Uygula kapalı",p0.uy===true);
 // yalnız taktik: değişiklik gitmez
 let son=null;const tak=async()=>{son=await E("(()=>{const c=ult20Cur(ULT.run),t=['kontra','hucum','savunma','pres','dengeli'].find(x=>x!==c&&x!=="+JSON.stringify(son)+");document.querySelector(`[data-act=ult20T][data-v=${t}]`).click();return t})()");await pg.waitForTimeout(200);await E("document.querySelector('[data-act=ult20Uy]').click();1");await pg.waitForTimeout(900)};
 const n0=await E("FS.gir.length");await tak();
 const g1=JSON.parse(await E("JSON.stringify(FS.gir.slice("+n0+"))"));
 ok("yalnız taktik seçilince yalnız taktik gider (oyuncu değişmez)",g1.length===1&&g1[0].length===1&&g1[0][0].tip==="tak",JSON.stringify(g1));
 // iki taktik daha → taktik hakkı biter
 for(let i=0;i<2;i++){await W("!ULT.run.cm.gond20",5000);await pg.waitForTimeout(4500);await E("document.querySelector('[data-act=ult20Pan][data-v=tak]').click();1");await pg.waitForTimeout(300);await tak()}
 await pg.waitForTimeout(2500);
 const s3=JSON.parse(await E("JSON.stringify(ult20Say(ULT.run))"));
 ok("3 taktikten sonra taktik hakkı 0",s3.takKal===0&&s3.tak===3,JSON.stringify(s3));
 // taktik bitince değişiklik hâlâ yapılabilir
 await E("document.querySelector('[data-act=ult20Pan][data-v=deg]').click();1");await pg.waitForTimeout(300);
 const p1=JSON.parse(await E("JSON.stringify({dis:document.querySelector('[data-act=ult20Pan][data-v=deg]').disabled,tDis:[...document.querySelectorAll('[data-act=ult20T]')].every(b=>b.disabled),os:document.querySelectorAll('[data-act=ult20Os]').length,y:document.querySelectorAll('[data-act=ult20Y]').length})"));
 ok("taktik hakkı bitince taktik düğmeleri kapalı, değişiklik açık",p1.tDis&&!p1.dis&&p1.os>0&&p1.y>0,JSON.stringify(p1));
 const n1=await E("FS.gir.length");
 await E("document.querySelector('[data-act=ult20Os]')?.click();1");await pg.waitForTimeout(150);
 const yalnizCik=await E("document.querySelector('[data-act=ult20Uy]').disabled");
 ok("yalnız çıkacak seçilince Uygula kapalı",yalnizCik===true);
 await E("document.querySelector('[data-act=ult20Y]')?.click();1");await pg.waitForTimeout(150);
 await E("document.querySelector('[data-act=ult20Uy]')?.click();1");await pg.waitForTimeout(1200);
 const g2=JSON.parse(await E("JSON.stringify(FS.gir.slice("+n1+"))"));
 ok("çıkacak ve girecek seçilince değişiklik gider",g2.length===1&&g2[0].length===1&&g2[0][0].tip==="deg",JSON.stringify(g2));
 // yakınlaşma: faulle başlayan an
 const z=JSON.parse(await E(`(()=>{const r=ULT.run,ps=new Array(30).fill(50);ps[28]=91;ps[29]=9;const s=[];
   ult20Yak(r,{fx:"faul",us:false,dk:6,ps});s.push(document.getElementById("ulZm").style.transformOrigin);
   ult20Yak(r,{fx:"faul",us:true,dk:6,ps:ps.map((v,i)=>i===29?91:v)});s.push(document.getElementById("ulZm").style.transformOrigin);
   ult20Yak(r,{us:true,dk:8,from:[31,8],path:[3]});s.push(document.getElementById("ulZm").style.transformOrigin);
   ult20Yak(r,{us:false,dk:9,from:[60,86],path:[3]});s.push(document.getElementById("ulZm").style.transformOrigin);ult20Yak(r,null);return JSON.stringify(s)})()`));
 ok("rakip faul yapınca (bizim serbest vuruş) rakip kalesine ve topun yerine yaklaşır",z[0].includes("70%")&&z[0].includes("6%"),z[0]);
 ok("biz faul yapınca rakibin hücum ettiği kaleye yaklaşır",z[1].includes("94%"),z[1]);
 ok("şutta şutu atanın kalesine yaklaşır (eskisi gibi)",z[2].includes("31%")&&z[2].includes("6%")&&z[3].includes("60%")&&z[3].includes("94%"),JSON.stringify(z.slice(2)));
 await E("ULT.run=null;S.sheet=null;render(true);1");
 console.log(sonuc.join("\n"));
 if(sonuc.some(x=>x.startsWith("HATA")))throw new Error("haklar testi");
 console.log("Tamam: hamle hakları ve yakınlaşma ("+sonuc.length+" kontrol)");
};
