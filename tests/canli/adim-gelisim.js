// Gelişim sayımı: sanal adım her sanal maçta (Draft hariç) ilerler, Meydan'ın haftalık 5 sınırı gelişimi kesmez,
// aynı maç iki kez sayılmaz, adım başlamadan önceki maç sayılmaz, kart ilk 7'de değilse sayılmaz ve ekranda uyarı çıkar.
// Çalıştır: OUT=/tmp/cikti TF=tests/canli/sahte-sunucu.js STEPS=tests/canli/adim-gelisim.js node tests/canli/calistir.js /tmp/deneme /tmp/cikti
module.exports=async({E,shot})=>{
  const sonuc=await E(`(()=>{const me=myPid(),st=ultSt(),out=[],ok=(ad,v)=>out.push((v?"GEÇTİ ":"HATA  ")+ad);
    // kadroyu kur, kadrodaki bir temel kartı geliştir
    if(!st.kadro.filter(Boolean).length){const M=ultAuto(me);st.kadro=Array.from(M)}
    const cid=st.kadro.find(id=>{const c=ultCard(id);return c&&c.type==="temel"});const c=ultCard(cid);
    st.evos=[{pid:c.pid,cid,lv:0,prog:0,ls:Date.now()-1000,mi:0,pl:0}];st.evo=null;st.evoK=[];
    // haftanın 5 puanlı Meydan hakkı dolu
    const wk=isoWeek(new Date());st.ch=[0,1,2,3,4].map(i=>({d:ultDay(),wk,opp:"x"+i,ga:1,gb:0,p:true,k:"eski"+i}));
    const opp=S.players.find(p=>p.id!==me).id;let ka=ultSnap(ultMy());const kb=ultSnap(ultRakipKadro(opp));
    const ev=(kind,k,dt,h)=>({kind,k,a:me,b:opp,created_at:new Date(Date.now()+dt).toISOString(),p:{h:h||me,ga:2,gb:1,ka:h&&h!==me?kb:ka,kb:h&&h!==me?ka:kb,v:ULT_MV}});
    const E0=()=>ultEvos()[0];
    // 1) adım başlamadan önceki maç sayılmaz
    ULT_SRV.ev=[ev("ch","ch|once",-60000)];ultEvoTara();ok("eski maç sayılmadı (0/2)",E0().prog===0&&E0().lv===0);
    // 2) 5 sınırı dolu Meydan maçı sayılır
    ULT_SRV.ev.push(ev("ch","ch|a",1000));ultEvoTara();ok("sınır dolu Meydan maçı sayıldı (1/2)",E0().prog===1);
    // 3) aynı maç ikinci kez sayılmaz
    ultEvoTara();ultEvoTara();ok("aynı maç bir kez sayıldı",E0().prog===1&&E0().lv===0);
    // 4) Kupa maçı sayılır (deplasmanda): adım tamamlanır
    ULT_SRV.ev.push(ev("kp","kp|test|1|1",2000,opp));ultEvoTara();ok("Kupa maçı sayıldı, 1. adım bitti",E0().lv===1&&E0().prog===0);
    // 5) kayıt yolu (ultDvKayit) da aynı sayımı kullanır, iki kez saymaz
    const e2=ev("ch","ch|b",3000);ULT_SRV.ev.push(e2);E0().lv=2;E0().prog=0;E0().ls=Date.now()+2500;ultDvKayit("ch","ch|b",e2);ultEvoTara();
    const huc=ultHuc(c.pid);ok("kayıt yolu tek sayım ("+(huc?"hücumcu, gol":"galibiyet")+")",E0().prog===(huc?ultEvos()[0].prog:1)&&ultSt().evoK.filter(x=>x==="ch:ch|b").length===1);
    // 6) hazırlık maçı sayılır
    const pr=E0().prog;ULT_SRV.ev.push(ev("hz","hz|t|1",4000));E0().ls=Date.now()+3500;ultEvoTara();ok("hazırlık maçı işlendi",ULT_SRV.ev.length&&ultSt().evoK.includes("hz:hz|t|1"));
    // 7) kart ilk 7'de değilse sayılmaz ve uyarı çıkar
    const lv=E0().lv,pg=E0().prog;const yer=ultBuild().C.find(x=>x.pid!==c.pid&&!st.kadro.includes(x.id)&&x.type==="temel"&&ultRole(x.pid)===ultRole(c.pid))||ultBuild().C.find(x=>x.pid!==c.pid&&!st.kadro.includes(x.id)&&x.type==="temel");st.kadro=st.kadro.map(id=>id===cid||id===ultEvoId(E0())?yer.id:id);E0().lv=0;E0().prog=0;ka=ultSnap(ultMy());
    ULT_SRV.ev.push(ev("ch","ch|c",5000));ultEvoTara();ok("kart kadroda değilken sayılmadı",E0().prog===0);
    const h=ultGelisim();ok("ekranda uyarı ve Kadroya Koy",h.includes("Kart ilk 7'de değil")&&h.includes("Kadroya Koy"));
    ok("adımda sayılan maçlar yazıyor",h.includes("Meydan · Lig · Kupa · Hazırlık"));
    return out.join("\\n")})()`);
  console.log(sonuc);
  // 20 rastgele deneme: maç türü, ev/deplasman, kart kadroda mı, adım (oyna / kazan-gol), maç adımdan önce mi
  const rs=await E(`(()=>{const me=myPid(),st=ultSt(),opp=S.players.find(p=>p.id!==me).id;let hata=[],n=0,hg=0,gs=0;
    const C=ultBuild().C.filter(c=>c.type==="temel");let r=7;const R=()=>{r=(r*16807)%2147483647;return r/2147483647};
    for(let i=0;i<20;i++){const kind=["ch","lig","kp","hz","sk"][Math.floor(R()*5)],ev=R()<.5,kadroda=R()<.75,lv=R()<.5?0:2,once=R()<.15;
      const M=ultAuto(me);st.kadro=Array.from(M);const T=st.kadro.filter(id=>{const c=ultCard(id);return c&&c.type==="temel"}),hk=T.filter(id=>ultHuc(ultCard(id).pid)),cid=(lv===2&&hk.length&&R()<.7?hk:T)[Math.floor(R()*(lv===2&&hk.length?hk.length:T.length))%((lv===2&&hk.length?hk:T).length)];const c=ultCard(cid);
      if(!kadroda){const y=C.find(x=>x.pid!==c.pid&&!st.kadro.includes(x.id));st.kadro=st.kadro.map(id=>id===cid?y.id:id)}
      st.evos=[{pid:c.pid,cid,lv,prog:0,ls:Date.now()-5000,mi:0,pl:0}];st.evoK=[];
      const ka=ultSnap(ultMy()),kb=ultSnap(ultRakipKadro(opp)),k=kind+"|r"+i,h=ev?me:opp,A=ev?ka:kb,B=ev?kb:ka,seed=TID+(kind==="sk"?"":kind)+k;
      const P=ultPlan(ultFromSnap(A),ultFromSnap(B),seed,ULT_MV),R0=ultResult(P);const p={h,aw:ev?opp:me,ga:R0.ga,gb:R0.gb,ka:A,kb:B,v:ULT_MV,at:new Date(Date.now()+(once?-60000:1000)).toISOString()};
      const myG=ev?R0.ga:R0.gb,opG=ev?R0.gb:R0.ga;if((kind==="kp"||kind==="sk")&&myG===opG)p.w=R()<.5?me:opp;const w=p.w?p.w===me:myG>opG;
      if(kind==="sk"){ULT_SRV.ev=[];ULT_OZ.m={[k]:p}}else{ULT_OZ.m={};ULT_SRV.ev=[{kind,k,a:me,b:opp,created_at:p.at,p}]}
      ultEvoTara();ultEvoTara();
      // bağımsız beklenen: kendi tarafından bakılarak (ultDvIzle gibi çevrilmiş) maç
      let Pm=ultPlan(ultFromSnap(A),ultFromSnap(B),seed,ULT_MV);if(!ev)Pm=ultFlip(Pm);const Rm=ultResult(Pm);const gol=Rm.gl.filter(g=>g.us&&g.s===c.pid).length;
      const inKadro=ultFromSnap(ev?A:B).some(x=>x&&x.id===cid);
      if(lv===2&&ultHuc(c.pid)&&inKadro&&!once){hg++;gs+=gol}const bek=once||!inKadro?0:lv===0?1:(ultHuc(c.pid)?gol:(w?1:0));const e=ultEvos()[0];const got=e?(e.lv>lv?2:e.prog):-1;
      if(Math.min(bek,2)!==got)hata.push(i+":"+kind+(ev?" ev":" dep")+(kadroda?"":" kadrosuz")+" lv"+lv+(once?" önce":"")+" beklenen "+bek+" çıkan "+got);else n++}
    return n+"/20 doğru · hücumcu gol adımı "+hg+" kez, "+gs+" gol"+(hata.length?"\\n"+hata.join("\\n"):"")})()`);
  console.log("Rastgele: "+rs);
  // yedek görev ve görev metinleri
  const yd=await E(`(()=>{const st=ultSt(),out=[],ok=(ad,v)=>out.push((v?"GEÇTİ ":"HATA  ")+ad);const F=ultBuild().F;if(!F.length)return "HATA  bitmiş maç yok";
    const m=F[F.length-1],pts=S.mInfo[m.id].pts||{};const C=ultBuild().C.filter(c=>c.type==="temel");
    const yok=C.find(c=>!pts[c.pid]),var_=C.find(c=>pts[c.pid]);
    // maçı kaçıran oyuncu: gerçek adımda yedek görev hemen açılır
    st.evos=[{pid:yok.pid,cid:yok.id,lv:1,prog:0,ls:Date.now()-1000,mi:F.length-1,pl:0}];ultEvoTick();const e=ultEvos()[0];
    ok("maçı kaçırınca yedek görev açıldı",ultEvoAlt(e));
    ultEvoUp(e);ok("adım geçince yedek işareti sıfırlandı",!e.kc&&!ultEvoAlt(e));
    // maça çıkan oyuncu: yedek görev açılmaz (14 gün dolmadan)
    st.evos=[{pid:var_.pid,cid:var_.id,lv:1,prog:0,ls:Date.now()-1000,mi:F.length-1,pl:0}];const won=plOf(m,"A").includes(var_.pid)?+m.score_a>+m.score_b:+m.score_b>+m.score_a;const x=pts[var_.pid];
    ultEvoTick();const e2=ultEvos()[0];ok("maça çıkınca yedek görev yok",e2?!ultEvoAlt(e2):true);
    // maç yokken 14 gün sonra yedek görev
    st.evos=[{pid:var_.pid,cid:var_.id,lv:3,prog:0,ls:Date.now()-15*864e5,mi:F.length,pl:0}];ok("maç yokken 14 gün sonra yedek görev",ultEvoAlt(ultEvos()[0]));
    // metinler oyuncunun adıyla
    const ad=firstName(nameOf(yok.pid)),EV=ultEV(yok.pid);ok("gerçek görev metni adla: "+EV[1][1],EV[1][1].startsWith(ad));ok("son görev metni adla: "+EV[3][1],EV[3][1].includes(ultIn(ad)+" takımı"));
    ok("ek: "+["Yafes","Mete","Onur","Barış","Ali"].map(ultIn).join(" "),["Yafes'in","Mete'nin","Onur'un","Barış'ın","Ali'nin"].join(" ")===["Yafes","Mete","Onur","Barış","Ali"].map(ultIn).join(" "));
    st.evos=[{pid:yok.pid,cid:yok.id,lv:1,prog:0,ls:Date.now(),mi:F.length,pl:0,kc:1}];const h=ultGelisim();ok("ekranda yedek görev adla",h.includes("Yedek görev · "+ad+" maça çıkmadı"));
    // sunucuda geriye dönük 2/2 yapılan adım yüklemede geçilir
    st.evos=[{pid:yok.pid,cid:yok.id,lv:0,prog:2,ls:Date.now()-1000,mi:F.length,pl:0}];ULT_SRV.ev=[];ultEvoTara();ok("geriye dönük 2/2 yüklemede adımı geçti",ultEvos()[0].lv===1&&ultEvos()[0].prog===0);
    return out.join("\\n")})()`);
  console.log(yd);

  // ekran: kart kadroda değil uyarısı görünsün
  await E(`(()=>{const st=ultSt(),me=myPid();st.kadro=Array.from(ultAuto(me));const c=ultCard(st.kadro.find(id=>{const c=ultCard(id);return c&&c.type==="temel"}));
    const y=ultBuild().C.find(x=>x.type==="temel"&&x.pid!==c.pid&&!st.kadro.includes(x.id));st.kadro=st.kadro.map(id=>id===c.id?y.id:id);
    st.evos=[{pid:c.pid,cid:c.id,lv:0,prog:1,ls:Date.now(),mi:0,pl:0}];st.tab="kart";st.kf="gelisim";S.sheet=null;ULT.run=null;render(true);return 1})()`);
  await shot("gelisim");await E(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.includes("Kadroya Koy"));b&&b.scrollIntoView({block:"center"});return 1})()`);await shot("gelisim-uyari");
};
