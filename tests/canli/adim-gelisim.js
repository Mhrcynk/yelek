// Gelişim: yol seçimi, 4 görev aynı anda (sıra yok), görev başına +1 güç ve yolun özelliğine +2, sanal sayım (her sanal maç, Draft hariç;
// Meydan'ın 5 sınırı kesmez; maç bir kez; gelişimden önceki maç sayılmaz; kart ilk 7'de değilse sayılmaz), yedek görev, eski gelişimlerin
// yeni düzene geçmesi, 3 özel kart sınırı (gelişim ve olay sayılmaz), rakip kadrosunda gelişim kartı; 20 rastgele maç.
// Çalıştır: OUT=/tmp/cikti TF=tests/canli/sahte-sunucu.js STEPS=tests/canli/adim-gelisim.js node tests/canli/calistir.js /tmp/deneme /tmp/cikti
module.exports=async({E,shot})=>{
  const sonuc=await E(`(async()=>{const me=myPid(),st=ultSt(),out=[],ok=(ad,v)=>out.push((v?"GEÇTİ ":"HATA  ")+ad);
    st.kadro=Array.from(ultAuto(me));const B=ultBuild(),opp=S.players.find(p=>p.id!==me).id;
    const kart=r=>st.kadro.map(ultCard).find(c=>c&&c.type==="temel"&&c.pid!==me&&ultRole(c.pid)===r)||st.kadro.map(ultCard).find(c=>c&&c.type==="temel"&&c.pid!==me);
    const yeni=(c,yol)=>{st.evos=[{pid:c.pid,cid:c.id,yol,d:[0,0,0,0],p:[0,0,0,0],ak:0,lv:0,mi:B.F.length,ls:Date.now()-1000,pl:0}];st.evoK=[];return ultEvos()[0]};
    const ev=(kind,k,dt,h)=>{const ka=ultSnap(ultMy()),kb=ultSnap(ultRakipKadro(opp));return{kind,k,a:me,b:opp,created_at:new Date(Date.now()+dt).toISOString(),p:{h:h||me,ga:2,gb:1,ka:h&&h!==me?kb:ka,kb:h&&h!==me?ka:kb,v:ULT_MV}}};
    // 1) mevkiye göre 2 yol
    const c=kart("OS"),YL=ultYollar(c.pid);ok("mevkiye göre 2 yol ("+YL.map(y=>y.ad).join(", ")+")",YL.length===2);
    // 2) oyna görevi (Motor yolu): Meydan sınırı doluyken de sayılır, aynı maç bir kez, gelişimden önceki maç sayılmaz
    const e=yeni(c,"mot");const wk=isoWeek(new Date());st.ch=[0,1,2,3,4].map(i=>({d:ultDay(),wk,opp:"x"+i,ga:1,gb:0,p:true,k:"e"+i}));
    ULT_SRV.ev=[ev("ch","ch|once",-60000)];await ultEvoTara();ok("gelişimden önceki maç sayılmadı",e.p[1]===0);
    ULT_SRV.ev.push(ev("ch","ch|a",1000));await ultEvoTara();await ultEvoTara();ok("Meydan 5 sınırı doluyken sayıldı, bir kez (oyna 1/3)",e.p[1]===1);
    ULT_SRV.ev.push(ev("kp","kp|t|1",2000,opp));ULT_SRV.ev.push(ev("hz","hz|t|1",3000));await ultEvoTara();ok("Kupa ve hazırlık sayıldı (oyna 3/3, görev bitti)",e.d[1]===1&&e.lv>=1);
    // 3) görev başına +1 güç, +2 özellik; ilk görevde kadrodaki kart gelişen kartla değişir
    const run=ultCard(ultEvoId(e)),A0=ultAt({...c,ob:null});ok("kadroda gelişen kart",st.kadro.includes(ultEvoId(e)));ok("güç +"+e.lv+" ("+c.base+" → "+run.r+")",run.r===Math.min(80,c.base+e.lv));
    ok("Fizik +"+(2*e.lv)+" ("+A0[4]+" → "+ultAt(run)[4]+")",ultAt(run)[4]===Math.min(99,A0[4]+2*e.lv));
    // 4) gerçek görev sırasız: son gerçek maça göre
    const F=B.F,m=F[F.length-1],won=plOf(m,"A").includes(c.pid)?+m.score_a>+m.score_b:+m.score_b>+m.score_a,x=(S.mInfo[m.id].pts||{})[c.pid];
    e.mi=F.length-1;ultEvoTick();ok("gerçek görev sırasız: "+(x?(won?"takımı kazandı, bitti":"kaybetti, bekliyor"):"maça çıkmadı, yedek görev açıldı"),x?(won?e.d[2]===1:e.d[2]===0):ultEvoAlt(e));
    // 5) yedek görev: oyuncu maç kaçırınca 2 sanal galibiyet bir gerçek görevi bitirir
    const e2=yeni(kart("DF"),"duv");e2.kc=1;const g0=e2.d[2]+e2.d[3];for(let i=0;i<2;i++){const v=ev("ch","ch|w"+i,1000+i);v.p.ga=3;v.p.gb=0;ULT_SRV.ev=[v];await ultEvoTara()}
    ok("yedek görev: 2 sanal galibiyet bir gerçek görevi bitirdi",e2.d[2]+e2.d[3]===g0+1);
    // 6) kart ilk 7'de değilse sanal görev sayılmaz; ekranda uyarı, Kadroya Koy, sayılan maçlar ve adla görev metni
    const c3=kart("FV"),e3=yeni(c3,"bit");const yer=B.C.find(z=>z.type==="temel"&&z.pid!==c3.pid&&!st.kadro.includes(z.id));st.kadro=st.kadro.map(id=>id===c3.id?yer.id:id);
    ULT_SRV.ev=[ev("ch","ch|yok",1000)];await ultEvoTara();ok("kart kadroda değilken sayılmadı",e3.p.every(v=>!v));
    const h=ultGelisim();ok("uyarı ve Kadroya Koy",h.includes("Kart ilk 7'de değil")&&h.includes(">Kadroya koy<"));ok("satırlarda Meydan · Lig · Kupa · Hazırlık",h.includes("Meydan · Lig · Kupa · Hazırlık"));
    ok("görev metni adla",h.includes(esc(firstName(nameOf(c3.pid))+" gerçek maçta gol atsın")));
    // 7) 4 görev bitince kalıcı kart: +4 güç, +8 özellik, kadroda
    st.kadro=st.kadro.map(id=>id===yer.id?c3.id:id);const e4=yeni(c3,"bit");[0,1,2,3].forEach(i=>ultEvoTam(e4,i));const D=st.evoDone[st.evoDone.length-1],dc=ultCard("evo-"+D.pid+"-"+D.at);
    ok("bitince kalıcı kart kadroda",!!dc&&st.kadro.includes(dc.id));ok("kalıcı kart +4 güç, Şut +8",dc.r===Math.min(80,c3.base+4)&&ultAt(dc)[0]===Math.min(99,ultAt({...c3,ob:null})[0]+8));
    // 8) eski sıralı gelişimler yeni düzene (adım 1 sanal, 2 gerçek, 3 sanal)
    const es=[{lv:1,prog:0},{lv:2,prog:0},{lv:0,prog:2},{lv:3,prog:1}].map(o=>({pid:c.pid,cid:c.id,mi:0,ls:Date.now(),pl:0,...o}));st.evos=es;ultEvos();
    ok("eski gelişimler: "+es.map(x=>x.d.join("")).join(" "),es.map(x=>x.d.join("")).join(" ")==="1000 1010 1000 1110"&&es.every(x=>x.yol===ultYollar(c.pid)[0].id));
    // 9) 3 özel kart sınırı: gelişim ve olay sayılmaz, kiralık sayılır
    st.evos=[];const L=Array.from(st.kadro);L.f=st.dz||"2-2-2";const X=ultLine(L);ok("kadroda "+X.spT+" özel kart, sınıra sayılan "+X.sp+" (kalıcı gelişim kartı sınır dışı)",X.spT===X.sp+1);
    ok("evo ve olay sınır dışı; kira ve yıldız sınırda",!ultSPS("evo")&&!ultSPS("olay")&&ultSPS("kira")&&ultSPS("yildiz"));
    // 10) rakip kadrosunda gelişim kartı
    const pub=ultPub();ok("yayında gelişim kartı",(pub.ev||[]).some(z=>z.id===dc.id)&&pub.kadro.includes(dc.id));
    ULT_SRV.pubs[me]=pub;const RK=ultRakipKadro(me);ok("rakip kadrosu gelişim kartıyla kuruldu (otomatik değil)",Array.from(RK).some(z=>z&&typeof z==="object"&&z.id===dc.id&&z.ob)&&RK.gercek===1);
    return out.join("\\n")})()`);
  console.log(sonuc);

  // 20 rastgele maç: yol, ev/deplasman, maç türü; beklenen ilerleme ve golcü sayımı maç sonucundan (ultResult) bağımsız karşılaştırılır
  const rs=await E(`(async()=>{const me=myPid(),st=ultSt(),opp=S.players.find(p=>p.id!==me).id;let hata=[],n=0;let r=11;const R=()=>{r=(r*16807)%2147483647;return r/2147483647};
    for(let i=0;i<20;i++){st.kadro=Array.from(ultAuto(me));const T=st.kadro.map(ultCard).filter(c=>c&&c.type==="temel"),c=T[Math.floor(R()*T.length)],YL=ultYollar(c.pid),y=YL[Math.floor(R()*2)];
      st.evos=[{pid:c.pid,cid:c.id,yol:y.id,d:[0,0,0,0],p:[0,0,0,0],ak:0,lv:0,mi:ultBuild().F.length,ls:Date.now()-5000,pl:0}];st.evoK=[];
      const kind=["ch","lig","kp","hz"][Math.floor(R()*4)],ev=R()<.5,ka=ultSnap(ultMy()),kb=ultSnap(ultRakipKadro(opp)),k=kind+"|r"+i,A=ev?ka:kb,Bk=ev?kb:ka;
      const P=ultPlan(ultFromSnap(A),ultFromSnap(Bk),TID+kind+k,ULT_MV),R0=ultResult(P),p={h:ev?me:opp,ga:R0.ga,gb:R0.gb,ka:A,kb:Bk,v:ULT_MV};
      ULT_SRV.ev=[{kind,k,a:me,b:opp,created_at:new Date(Date.now()+1000).toISOString(),p}];await ultEvoTara();
      const sy=ultEvoSay(P,ev?"a":"b",c.pid),my=ev?R0.ga:R0.gb,op=ev?R0.gb:R0.ga,w=my>op;
      const bek=y.g.map(([t,sg,nn])=>sg!=="s"?0:Math.min(nn,t==="oyna"?1:t==="kaz"?(w?1:0):t==="yeme"?(op<=2?1:0):t==="gol"?sy.gol:t==="golm"?(sy.gol>=2?1:0):t==="ga"?sy.gol+sy.ast:t==="ast"?sy.ast:t==="kap"?sy.kap:t==="kur"?sy.kur:0));
      const e=st.evos[0]||null,got=e?e.p.map((v,j)=>y.g[j][1]!=="s"?0:e.d[j]?y.g[j][2]:Math.min(y.g[j][2],v)):null;
      const glOk=R0.gl.filter(g=>(ev?g.us:!g.us)&&g.s===c.pid).length===sy.gol,asOk=R0.gl.filter(g=>(ev?g.us:!g.us)&&g.a===c.pid&&g.t!=="pen").length>=0;
      if(!e||JSON.stringify(bek)!==JSON.stringify(got)||!glOk)hata.push(i+": "+y.ad+" "+kind+(ev?" ev":" dep")+" beklenen "+bek+" çıkan "+got+(glOk?"":" gol sayımı tutmadı"));else n++}
    return n+"/20 doğru"+(hata.length?"\\n"+hata.join("\\n"):"")})()`);
  console.log("Rastgele: "+rs);

  // ekranlar: yol penceresi ve madde madde görevler
  await E(`(()=>{const st=ultSt(),me=myPid();st.kadro=Array.from(ultAuto(me));const c=st.kadro.map(ultCard).find(x=>x&&x.type==="temel"&&ultRole(x.pid)==="FV")||st.kadro.map(ultCard).find(x=>x&&x.type==="temel");
    st.evos=[];st.tab="kart";st.kf="gelisim";ULT.run=null;ULT.yolS=ultYollar(c.pid)[0].id;S.sheet={type:"ult",v:"yol",c:c.id};render(true);return 1})()`);
  await shot("gelisim-yol");
  await E(`(()=>{const st=ultSt();const c=ultCard(S.sheet.c);st.evos=[{pid:c.pid,cid:c.id,yol:ultYollar(c.pid)[0].id,d:[1,0,1,0],p:[3,0,0,0],ak:0,lv:2,mi:ultBuild().F.length,ls:Date.now(),pl:1}];
    st.kadro=st.kadro.map(id=>id===c.id?ultEvoId(st.evos[0]):id);S.sheet=null;render(true);setTimeout(()=>{const s=document.querySelector(".ulevo-s");s&&s.scrollIntoView({block:"start"})},50);return 1})()`);
  await shot("gelisim-gorev");
};
