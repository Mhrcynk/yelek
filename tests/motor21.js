// Motor 21 kuralı: maçta oyuncu varken ("insan" girdisi) Maç Planı o takımın yedeklerini kullanmaz; "ai" (oyuncu 60 sn yok / maçtan çıktı) planı o dakikadan açar.
// Motor 20 kayıtları ("insan" girdisi yok) aynen oynar; sunucunun skorHesap'ı katılan tarafa aynı girdiyi ekler.
const M=require("../motor20.js");let hata=0;const ok=(v,m)=>{console.log((v?"tamam  ":"HATA   ")+m);if(!v)hata++};
const R=["KL","DF","DF","OS","OS","FV","FV"],yd=[{pid:"y1",r:72,rol:"OS",rl:["OS"],a:[70,70,70,70,70,70]},{pid:"y2",r:72,rol:"FV",rl:["FV"],a:[70,70,70,70,70,70]},{pid:"y3",r:72,rol:"DF",rl:["DF"],a:[70,70,70,70,70,70]}];
const T=ins=>({str:740,tac:"dengeli",form:"2-2-2",oy:R.map((r,i)=>({pid:"p"+i,r:74,rol:r,rl:[r],k:1})),yd,in:ins||[]});
const say=(m,us,min)=>m.ev.filter(e=>e.fx==="deg"&&e.us===us&&(e.dk|0)>=(min||0)).length;
let p0=0,p1=0,p2=0,kendi=0,n=80;
for(let i=0;i<n;i++){p0+=say(M.createMatch({a:T(),b:T(),seed:"m21"+i,lite:1}).play(),true);
  p1+=say(M.createMatch({a:T([{tip:"insan",side:"a",dk:0}]),b:T(),seed:"m21"+i,lite:1}).play(),true);
  p2+=say(M.createMatch({a:T([{tip:"insan",side:"a",dk:0},{tip:"ai",side:"a",dk:30}]),b:T(),seed:"m21"+i,lite:1}).play(),true,30);
  kendi+=say(M.createMatch({a:T([{tip:"insan",side:"a",dk:0},{tip:"deg",side:"a",dk:25,j:3,yd:0,h:1}]),b:T(),seed:"m21"+i,lite:1}).play(),true)}
ok(p0>0,`oyuncusuz takımda Maç Planı değişiklik yapar (${p0} değişiklik / ${n} maç)`);
ok(p1===0,`oyuncu maçtayken Maç Planı değişiklik yapmaz (${p1})`);
ok(p2>0,`oyuncu çıkınca (ai 30') plan değişikliğe devam eder (${p2})`);
ok(kendi>=n-3,`oyuncunun kendi değişikliği uygulanır (${kendi}/${n}; olmayanlarda oyuncu o dakika sahada değil)`);
const D={kind:"kp",k:"x",a:"a",b:"b",ka:{c:R.map((r,i)=>({pid:"p"+i,r:70})),yd:yd.slice(0,2)},kb:{c:R.map((r,i)=>({pid:"q"+i,r:72})),yd:yd.slice(0,2)},gi:[],tuz:"t"};
let fark20=0,fark21=0;for(let i=0;i<20;i++){const d={...D,k:"x"+i};const a=M.skorHesap({...d,mv:20,ja:true,jb:true},1),b=M.skorHesap({...d,mv:20},1),c=M.skorHesap({...d,mv:21,ja:true,jb:true},1),e=M.skorHesap({...d,mv:21},1);if(a.hash!==b.hash)fark20++;if(c.hash!==e.hash)fark21++}
ok(fark20===0,`motor 20 kaydı: katılım bilgisi sonucu değiştirmez (farklı ${fark20}/20)`);
ok(fark21>0,`motor 21 kaydı: katılan tarafın planı kapanır (farklı ${fark21}/20)`);
ok(M.MV>=21,"motor sürümü 21 ya da sonrası");
if(hata){console.log("Hata: motor 21 kuralı ("+hata+")");process.exitCode=1}else console.log("Tamam: motor 21 kuralı.");
