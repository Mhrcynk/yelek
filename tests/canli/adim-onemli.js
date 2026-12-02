// Önemli anlar: aradaki dakikalarda katman, önemli anda etiket ve yavaş oynatma; maç yine ~2 dk; ekran saatten kopmaz; maç sonu "Maçın anları" ve tekrar izleme
// Kayıt = ekran (önemli an modu yalnız görüntüdür).
module.exports=async({pg,E,W,shot})=>{
 const hatalar=[];pg.on("pageerror",e=>hatalar.push(String(e.message||e)));
 await E(`(()=>{const o=rpc;window.__rpc0=window.__rpc0||o;rpc=async(fn,a)=>{if(fn==="ult_event"&&!FS.row){FS.evs.push({kind:a.p_kind,k:a.p_k,p:a.p_payload});return{ok:true,id:FS.evs.length}}return window.__rpc0(fn,a)};return 1})()`);
 const kos=+(process.env.KOS||1);
 for(let n=0;n<kos;n++){
  await E(`FS.row=null;FS.evs=[];ULT.run=null;S.sheet=null;{const k=ultChKey(__OPP)+'|an${n}',me=myPid(),my=ultSnap(ultMy()),op=ultSnap(ultRakipKadro(__OPP)),d={k,a:me,b:__OPP,ka:my,kb:op};d.accepted_at=new Date().toISOString();ultCanliBasla('ch',k,d,ultSnapA(d.ka),d.kb)}1`);
  await W("!!(ULT.run&&ULT.run.P0&&ULT.run.P0.v>=20)",10000);
  const t0=Date.now(),goren={},iz={kat:0,an:0,maxGec:0,et:{},gecler:[]};let sKat=0;
  while(!(await E("!!(ULT.run&&ULT.run.done)"))&&Date.now()-t0<200000){
   const s=JSON.parse(await E(`(()=>{const r=ULT.run,k=document.getElementById("ulKat"),a=document.getElementById("ulAnE");const g=r.t0l&&r.P0.ev[r.i]?ult20Gec(r,r.i,r.t0l,0):0;return JSON.stringify({kat:!!(k&&!k.hidden),et:a&&!a.hidden?r.anEt:null,g,dk:r.dk,i:r.i})})()`));
   if(s.kat)iz.kat++;if(s.et){iz.an++;iz.et[s.et]=(iz.et[s.et]||0)+1}iz.maxGec=Math.max(iz.maxGec,s.g);iz.gecler.push(s.g);
   if(n===0&&s.kat&&sKat<2&&s.dk>3){sKat++;await shot("an-katman"+sKat)}
   if(n===0&&s.et&&!goren[s.et]){goren[s.et]=1;await pg.waitForTimeout(600);await shot("an-"+s.et)}
   await pg.waitForTimeout(400)}
  const sure=(Date.now()-t0)/1000;await pg.waitForTimeout(1500);
  const sonuc=JSON.parse(await E(`(()=>{const r=ULT.run,AG=(r.anGec||[]).slice().sort((a,b)=>a-b),e=FS.evs[0],p=e&&e.p;const A=ult20Anlar(r);return JSON.stringify({ekran:[r.sk.a,r.sk.b],kayit:p?[p.ga,p.gb]:null,anSay:A.length,liste:!!document.getElementById("ulAnl"),ornek:A.slice(0,3).map(a=>a.dk+"' "+a.t),anBasGec:{n:AG.length,p50:AG[AG.length>>1],p95:AG[Math.floor(AG.length*.95)],max:AG[AG.length-1]}})})()`));
  const sir=iz.gecler.slice().sort((a,b)=>a-b),p95=sir[Math.floor(sir.length*.95)]||0;
  const ok=sonuc.kayit&&sonuc.ekran[0]===sonuc.kayit[0]&&sonuc.ekran[1]===sonuc.kayit[1]&&sure<140&&(sonuc.anBasGec.max||0)<4500&&sonuc.liste;
  console.log((ok?"":"HATA ")+"ÖNEMLİ AN",n,JSON.stringify({sure:Math.round(sure),katOrani:+(iz.kat/(iz.gecler.length||1)).toFixed(2),anOrani:+(iz.an/(iz.gecler.length||1)).toFixed(2),et:iz.et,maxGec:iz.maxGec,p95,...sonuc}));
  if(n===0){await E("document.getElementById('ulAnl')&&document.getElementById('ulAnl').scrollIntoView({block:'center'});1");await shot("an-liste");
   // tek anı izle
   const v=await E("(()=>{const b=document.querySelector('#ulAnl [data-act=ult20AnIz]:not([data-v=hep])');if(!b)return '';b.click();return b.dataset.v})()");
   await W("!!(ULT.run&&ULT.run.izAn)",5000);await pg.waitForTimeout(2500);await shot("an-izle");
   const don=await W("!!(ULT.run&&ULT.run.done&&!ULT.run.izAn)",30000);
   const ayni=await E(`(()=>{const r=ULT.run;return JSON.stringify([r.sk.a,r.sk.b])})()`);
   console.log((don?"":"HATA ")+"ANI İZLE",v,"dönüş",don,"skor",ayni);
   // hepsini izle: başlar, özete dön ile biter
   await E("document.querySelector('#ulAnl [data-act=ult20AnIz][data-v=hep]').click();1");await W("!!(ULT.run&&ULT.run.izAn)",5000);await pg.waitForTimeout(4000);await shot("an-hepsi");
   await E("document.querySelector('[data-act=ult20AnDon]').click();1");const d2=await W("!!(ULT.run&&ULT.run.done&&!ULT.run.izAn)",5000);console.log((d2?"":"HATA ")+"ÖZETE DÖN",d2)}
 }
 console.log((hatalar.length?"HATA ":"")+"sayfa hataları",JSON.stringify(hatalar.slice(0,5)));
};
