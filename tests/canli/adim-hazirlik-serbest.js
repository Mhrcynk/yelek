// Serbest hazırlık: "En Güçlü" kadro bütün kartlardan tavansız ve özel kart sınırsız kurulur (kendi kartın dahil, 7 farklı oyuncu),
// ana kadroya dokunmaz, kayıtta kural "serbest"; "Kadrom" eskisi gibi. Davet ve Maç Öncesi penceresinde seçim. 20 rastgele kadro.
// Çalıştır: OUT=/tmp/cikti TF=tests/canli/sahte-sunucu.js STEPS=tests/canli/adim-hazirlik-serbest.js node tests/canli/calistir.js /tmp/deneme /tmp/cikti
module.exports=async({E,shot})=>{
  console.log(await E(`(()=>{const me=myPid(),st=ultSt(),out=[],ok=(ad,v)=>out.push((v?"GEÇTİ ":"HATA  ")+ad);const opp=S.players.find(p=>p.id!==me).id;
    st.kadro=Array.from(ultAuto(me));const ana=JSON.stringify(st.kadro),my=ultLine(ultMy());
    ULT.hzK="guc";const L=ultHzL(),x=ultLine(L),ps=x.cs.filter(Boolean).map(c=>c.pid);
    ok("En Güçlü: 7 farklı oyuncu, kendi kartın dahil",ps.length===7&&new Set(ps).size===7&&ps.includes(me));
    ok("En Güçlü kadro gücü ("+fN(x.str)+") ana kadrodan ("+fN(my.str)+") düşük değil",x.str>=my.str-.01);
    ok("ana kadroya dokunulmadı",JSON.stringify(st.kadro)===ana);
    const sn=ultHzSnap();ok("kayıtta kural serbest",sn.kur==="serbest"&&sn.c.filter(Boolean).length===7);
    ULT.hzK="kadro";const sn2=ultHzSnap();ok("Kadrom: ana kadro, haftanın kuralı",JSON.stringify(sn2.c.map(c=>c&&c.id))===JSON.stringify(ultSnap(ultMy()).c.map(c=>c&&c.id))&&sn2.kur===ultKural()[0]);
    // kulübe çok özel kart: serbest kadro 3'ten fazla özel kart ve tavanın üstü kullanabilir, ana kadro sınırda kalır
    const SP=ultBuild().C.filter(c=>ultSPS(c.type)&&c.pid!==me).sort((a,b)=>b.r-a.r);const kp=new Set(),ek=[];for(const c of SP){if(kp.has(c.pid))continue;kp.add(c.pid);ek.push(c.id);if(ek.length>=6)break}
    st.kulup=(st.kulup||[]).concat(ek);ULT.au={};ULT.srbC=null;st.kadro=Array.from(ultAuto(me));const xa=ultLine(ultMy());ULT.hzK="guc";const xs=ultLine(ultHzL());
    ok("kulüpte "+ek.length+" özel kart: ana kadro "+xa.sp+" sınır kartı / puan "+ultPuan(ultMy())+" (tavan "+ultTavan()+"), serbest "+xs.sp+" / puan "+ultPuan(ultHzL())+" · güç "+fN(xa.str)+" → "+fN(xs.str),xa.sp<=3&&ultPuan(ultMy())<=ultTavan()&&(xs.sp>3||ultPuan(ultHzL())>ultTavan())&&xs.str>=xa.str-.01);
    S.sheet={type:"ult",v:"hzOnay",o:opp};const h=document.createElement("div");render(true);const t=document.body.innerText;ok("davet penceresinde Kadrom / En Güçlü",t.includes("Kadrom")&&t.includes("En Güçlü")&&t.includes("Özel kart sınırı yok"));
    return out.join("\\n")})()`));
  await shot("hz-serbest");
  console.log("Rastgele: "+await E(`(()=>{const me=myPid(),st=ultSt();let n=0,hata=[],r=5;const R=()=>{r=(r*16807)%2147483647;return r/2147483647};const C=ultCards().filter(c=>ultIzin(c,me));
    for(let i=0;i<20;i++){const f=ultFKeys()[Math.floor(R()*ultFKeys().length)];st.dz=f;st.kadro=Array.from(ultAuto1(me,f));ULT.srbC=null;ULT.hzK="guc";
      const L=ultHzL(),x=ultLine(L),ps=x.cs.filter(Boolean).map(c=>c.pid),yt=x.cs.filter(c=>c&&c.y).map(c=>c.y);const b=ultLine(ultMy()).str;
      const iyi=ps.length===7&&new Set(ps).size===7&&ps.includes(me)&&x.str>=b-.01&&yt.length<=2&&new Set(yt).size===yt.length;if(iyi)n++;else hata.push(i+": "+f+" güç "+fN(x.str)+"/"+fN(b)+" oyuncu "+ps.length)}
    ULT.hzK="kadro";return n+"/20 doğru"+(hata.length?"\\n"+hata.join("\\n"):"")+" · özel kart sayısı (sınır dışı dahil) "+ultLine(ultHzL()).spT})()`));
};
