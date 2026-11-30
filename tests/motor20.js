// Motor 20 kalibrasyonu. Binlerce maç, tam sayı, aynı tohum aynı sonuç.
// Çalıştır: node tests/motor20.js
const fs=require("fs"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"..","motor20.js"),"utf8");
for(const bad of ["Math.pow","Math.sin","Math.cos","Math.exp","Math.random","Math.hypot"])if(src.includes(bad)){console.log("HATA kayan nokta:",bad);process.exit(1)}
const M=require(path.join(__dirname,"..","motor20.js"));
function team(str,tac){const R=["KL","DF","DF","OS","OS","FV","FV"],oy=[];for(let i=0;i<7;i++)oy.push({pid:"p"+i,r:72,rol:R[i],y:i===5?"bitirici":""});return {str:str*10,chem:30,tac:tac||"dengeli",pen:0,form:"2-2-2",oy,yd:[]}}
function batch(n,sa,sb){const A={gol:0,sut:0,isb:0,faul:0,sari:0,kir:0,kor:0,pen:0,pas:0,po:0,xg:0,w:0,d:0,l:0,fin:0,tac:0},dk={};
  for(let i=0;i<n;i++){const m=M.createMatch({a:team(sa),b:team(sb),seed:"k"+sa+"-"+sb+"-"+i,lite:1}).play();const I=m.istat;
    A.gol+=I.gol;A.sut+=I.sut;A.isb+=I.isb;A.faul+=I.faul;A.sari+=I.sari;A.kir+=I.kirmizi;A.kor+=I.kor;A.pen+=I.pen;A.pas+=I.pas;A.po+=I.pasOk;A.xg+=I.xg;A.tac+=I.tac;
    if(I.ga>I.gb)A.w++;else if(I.ga===I.gb)A.d++;else A.l++;
    for(const q in I.dk)dk[q]=(dk[q]||0)+I.dk[q];
    let last=null,nr=0;for(const e of m.ev){if(e.kind==="ofsayt"||e.fx==="ofsayt")A.off=1;if(e.fx||!e.path)continue;const id=(e.us?"a":"b")+e.path[e.path.length-1];if(id===last){nr++;if(nr>=3)A.fin++}else{last=id;nr=1}}}
  const ks=Object.keys(dk);let mx=0,sm=0;ks.forEach(q=>{mx=Math.max(mx,dk[q]);sm+=dk[q]});
  return {gol:A.gol/n,sut:A.sut/n,sot:100*A.isb/A.sut,xg:A.xg/A.sut/1000,faul:A.faul/n,sari:A.sari/n,kir:A.kir/n,kor:A.kor/n,pen:A.pen/n,pas:100*A.po/A.pas,tac:A.tac/n,W:100*A.w/n,D:100*A.d/n,L:100*A.l/n,fin:A.fin,off:A.off||0,yig:mx/(sm/ks.length),n}}
const ar=(ad,v,a,b)=>v<a||v>b?ad+" "+v.toFixed(2)+" ("+a+"–"+b+")":"";
const esit=batch(6000,76,76),fark=batch(4000,80,76);
const hata=[
  ar("gol",esit.gol,5,7),ar("şut",esit.sut,24,34),ar("isabet",esit.sot,40,50),ar("xg",esit.xg,.18,.24),
  ar("faul",esit.faul,6,12),ar("sarı",esit.sari,.8,1.5),ar("kırmızı",esit.kir,.03,.08),ar("korner",esit.kor,3,6),
  ar("penaltı",esit.pen,.2,.45),ar("pas",esit.pas,72,82),ar("beraberlik",esit.D,15,22),ar("yığılma",esit.yig,1,1.4),
  esit.fin?"üst üste 3 bitirici "+esit.fin:"",esit.off?"ofsayt var":"",
  ar("+4 kayıp",fark.L,9,17)
].filter(Boolean);
const a=M.createMatch({a:team(76),b:team(76),seed:"ayna",lite:1}).play();
const b=M.createMatch({a:team(76),b:team(76),seed:"ayna",lite:1}).play();
if(a.hash!==b.hash||JSON.stringify(a.ev)!==JSON.stringify(b.ev))hata.push("aynı tohum farklı sonuç");
if(M.isqrt(10)!==3)hata.push("karekök");
const yaz=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==="number"?+v.toFixed(2):v]));
console.log("eşit",JSON.stringify(yaz(esit)));
console.log("+4",JSON.stringify(yaz(fark)));
if(hata.length){console.log("HATA\n- "+hata.join("\n- "));process.exit(1)}
console.log("Tamam: Motor 20 kalibrasyonu geçti ("+esit.n+" + "+fark.n+" maç).");
