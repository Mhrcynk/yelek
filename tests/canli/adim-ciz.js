// Çizgi ve vurgu denetimi: maç boyunca her 100 ms'de sahadaki çizgiler (#ulTr), top ve büyütülmüş oyuncu (.ulm-p.on) okunur.
// Hata sayılanlar: çizginin başı toptan uzak; pas çizgisinin ucu hiçbir oyuncuya yakın değil; büyütülmüş oyuncu toptan uzak ya da topu taşımıyor;
// küçük haritada (aradaki dakikalar) çizgi ya da büyütülmüş oyuncu (geçiş karesi dışında; çizgiler orada CSS ile de gizli); gol sonrası pozisyon tekrarı; aynı anda birden çok büyütülmüş oyuncu.
module.exports=async({pg,E,W,shot})=>{
 await E(`(()=>{const o=rpc;window.__rpc0=window.__rpc0||o;rpc=async(fn,a)=>{if(fn==="ult_event"&&!FS.row){FS.evs.push({kind:a.p_kind,k:a.p_k,p:a.p_payload});return{ok:true,id:FS.evs.length}}return window.__rpc0(fn,a)};return 1})()`);
 const kos=+(process.env.KOS||2),say={ornek:0,cizgi:0,basUzak:0,ucBos:0,onUzak:0,onCok:0,harCiz:0,harOn:0,tekrar:0},ornek={basUzak:[],ucBos:[],onUzak:[],harCiz:[],onCok:[]};
 for(let n=0;n<kos;n++){
  await E(`FS.row=null;FS.evs=[];ULT.run=null;S.sheet=null;{const k=ultChKey(__OPP)+'|cz${n}',me=myPid(),my=ultSnap(ultMy()),op=ultSnap(ultRakipKadro(__OPP)),d={k,a:me,b:__OPP,ka:my,kb:op};d.accepted_at=new Date().toISOString();ultCanliBasla('ch',k,d,ultSnapA(d.ka),d.kb)}1`);
  await W("!!(ULT.run&&ULT.run.P0&&ULT.run.P0.v>=20)",10000);
  const t0=Date.now();let shots=0,bs=0;
  while(!(await E("!!(ULT.run&&ULT.run.done)"))&&Date.now()-t0<200000){
   const s=JSON.parse(await E(`(()=>{const r=ULT.run,f=document.querySelector(".ulm2"),b=document.getElementById("ulBall");if(!f||!b)return "null";
     const pc=el=>[parseFloat(el.style.left),parseFloat(el.style.top)];const L=[...document.querySelectorAll("#ulTr line,#ulTr path")].map(x=>{if(x.tagName==="line")return{k:x.getAttribute("class")||"",a:[+x.getAttribute("x1"),+x.getAttribute("y1")],b:[+x.getAttribute("x2"),+x.getAttribute("y2")]};const m=(x.getAttribute("d")||"").match(/-?[\\d.]+/g)||[];return{k:x.getAttribute("class")||"",a:[+m[0],+m[1]],b:[+m[m.length-2],+m[m.length-1]]}});
     const P=[...document.querySelectorAll(".ulm-p")].filter(x=>x.style.display!=="none"&&!x.hidden).map(x=>({s:x.dataset.s,p:pc(x),on:x.classList.contains("on")}));
     return JSON.stringify({dk:r.dk|0,har:f.classList.contains("har"),tkr:r.anEt==="tkr",ball:pc(b),L,P,an:r.anKur||r.yv>1||!!r.onem})})()`));
   if(!s){await pg.waitForTimeout(100);continue}
   say.ornek++;if(s.tkr)say.tekrar++;
   const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),on=s.P.filter(x=>x.on);
   if(on.length>1){say.onCok++;if(ornek.onCok.length<4)ornek.onCok.push({dk:s.dk,on:on.map(x=>x.s)})}
   if(s.har){if(s.L.length){say.harCiz++;if(ornek.harCiz.length<4)ornek.harCiz.push({dk:s.dk,L:s.L})}if(on.length)say.harOn++}
   else{
    for(const l of s.L){say.cizgi++;const sutMu=/sut|ok|kbay/.test(l.k);
     const ab=[l.b[0]-l.a[0],l.b[1]-l.a[1]],q=Math.max(0,Math.min(1,((s.ball[0]-l.a[0])*ab[0]+(s.ball[1]-l.a[1])*ab[1])/((ab[0]**2+ab[1]**2)||1))),dsg=d(s.ball,[l.a[0]+q*ab[0],l.a[1]+q*ab[1]]);
     if(!/kbay/.test(l.k)&&dsg>6){say.basUzak++;if(ornek.basUzak.length<6)ornek.basUzak.push({dk:s.dk,k:l.k,a:l.a,b:l.b,top:s.ball});if(bs<5){bs++;await shot("bas-"+n+"-"+bs)}}
     if(!sutMu&&!s.P.some(p=>d(p.p,l.b)<6)){say.ucBos++;if(ornek.ucBos.length<6)ornek.ucBos.push({dk:s.dk,k:l.k,b:l.b});if(bs<10){bs++;await shot("uc-"+n+"-"+bs)}}}
    for(const p of on){const yk=s.L.some(l=>d(l.b,p.p)<6);if(d(p.p,s.ball)>9&&!yk){say.onUzak++;if(ornek.onUzak.length<6)ornek.onUzak.push({dk:s.dk,s:p.s,p:p.p,top:s.ball,an:s.an,L:s.L.length});if(shots<8){shots++;await shot("on-"+n+"-"+shots)}}}
   }
   
   if(!s.har&&s.L.length&&shots<3&&s.dk>=8*(shots+1)){shots++;await shot("ornek-"+n+"-"+shots)}
   await pg.waitForTimeout(100);
  }
 }
 console.log("CIZ",JSON.stringify(say));console.log("ORNEK",JSON.stringify(ornek));
 const o=say.ornek||1;
 const ok=say.basUzak/o<.01&&say.ucBos/o<.01&&say.onUzak/o<.01&&say.harCiz/o<.005&&say.harOn/o<.005&&!say.onCok&&!say.tekrar;
 if(!ok)throw new Error("çizgi/vurgu denetimi");console.log("Tamam: çizgi ve vurgu denetimi");
};
