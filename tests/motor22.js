// Motor 22 kuralları: son 10 dakikada yorgunluk artar; 38. dakikadan sonra 1 farkla geride olan takımın kalecisi öne çıkar (boş kale);
// uzatma dakikaları (yalnız ekran); kontra / karşı karşıya / boş kale etiketleri (hesaba girmez).
// Eski kayıtlar (motor 20–21) aynen oynar: sabit özetler motor 21 dosyasından alındı.
const M0=require("../motor20.js"),M={...M0,createMatch:o=>M0.createMatch(o&&o.v==null?{...o,v:22}:o)};/* motor 22 kuralları motor 22 ile denetlenir */let hata=0,n=0;const ok=(v,m)=>{n++;console.log((v?"tamam  ":"HATA   ")+m);if(!v)hata++};
const R=["KL","DF","DF","OS","OS","FV","FV"],TAC=["dengeli","hucum","savunma","kontra","pres"];
const T=(s,tac)=>({str:700+s*7%60,tac,form:"2-2-2",oy:R.map((r,i)=>({pid:"p"+i,r:68+(s+i*3)%14,rol:r,rl:[r],k:1})),yd:[{pid:"y1",r:72,rol:"OS",rl:["OS"],a:[70,70,70,70,70,70]}]});
const T74=o=>({str:(o&&o.str||74)*10,tac:(o&&o.tac)||"dengeli",form:"2-2-2",oy:R.map((r,i)=>({pid:"p"+i,r:(o&&o.r)||74,rol:r,rl:[r],k:1})),yd:[]});
// 1-3: eski sürümler değişmez
const SABIT=[138661794,2740209660,3851204695,2229712604,3416566011,979798590,1716033354,2737883494,3613984124,2282970537,2381623587,1589423646];
let f21=0;for(let s=0;s<12;s++){const m=M.createMatch({a:T(s,TAC[s%5]),b:T(s+5,TAC[(s+2)%5]),seed:"sabit"+s,lite:1,v:21}).play();if(m.hash!==SABIT[s])f21++}
ok(f21===0,`motor 21 kayıtları aynı özetle oynar (farklı ${f21}/12)`);
let f20=0;for(let s=0;s<12;s++){const a=M.createMatch({a:T(s,TAC[s%5]),b:T(s+5,TAC[(s+2)%5]),seed:"sabit"+s,lite:1,v:20}).play();if(a.hash!==SABIT[s])f20++}
ok(f20===0,`motor 20 kayıtları aynı özetle oynar (farklı ${f20}/12)`);
let eskiEk=0;for(let s=0;s<30;s++){const m=M.createMatch({a:T74(),b:T74({tac:TAC[s%5]}),seed:"e"+s,lite:1,v:21}).play();if(m.uz||m.ev.some(e=>e.fx==="kln"||e.ko||e.kk||e.bos))eskiEk++}
ok(eskiEk===0,`motor 21 maçında yeni alanlar yok (uzatma, kaleci, etiket: ${eskiEk}/30)`);
// 4-5: sürüm
ok(M.MV>=22,"motor sürümü 22 ya da yeni ("+M.MV+")");
{const D={kind:"lig",k:"x",a:"a",b:"b",ka:{c:R.map((r,i)=>({pid:"p"+i,r:70}))},kb:{c:R.map((r,i)=>({pid:"q"+i,r:72}))},gi:[]};let fark=0,ayni=0;
  for(let i=0;i<20;i++){const d={...D,k:"x"+i},a=M.skorHesap({...d,mv:21},1),b=M.skorHesap({...d,mv:22},1);if(a.hash!==b.hash)fark++;if(a.v===21&&b.v===22)ayni++}
  ok(fark>0&&ayni===20,`sunucu skor hesabı kaydın sürümüyle oynar (21 ≠ 22: ${fark}/20, sürüm doğru ${ayni}/20)`)}
// 6-10: kalibrasyon (sabit kararlar: maç başı 5–7 gol, penaltı 0,15–0,40)
const N=300;let g=0,pen=0,son10=0,son10_21=0,kln=0,klnAt=0,klnYe=0,ko=0,kk=0,bos=0,sut=0,uzOk=0,uz2=0,dr=0;
for(let s=0;s<N;s++){const a=T74({tac:TAC[s%5]}),b=T74({tac:TAC[(s+3)%5]}),m=M.createMatch({a,b,seed:"k"+s,lite:1}).play(),m21=M.createMatch({a:T74({tac:TAC[s%5]}),b:T74({tac:TAC[(s+3)%5]}),seed:"k"+s,lite:1,v:21}).play();
  let ga=0,gb=0,kl=null;for(const e of m.ev){if(e.fx==="kln"){kln++;kl=e}if(!e.fx&&e.path&&!e.lost){sut++;if(e.ko)ko++;if(e.kk)kk++;if(e.bos)bos++;if(e.kind==="pen")pen++}
    if(!e.fx&&e.goal){g++;if(e.dk>=31)son10++;if(e.us)ga++;else gb++;if(kl&&e.dk>=kl.dk){if(e.us===kl.us)klnAt++;else klnYe++}}}
  for(const e of m21.ev)if(!e.fx&&e.goal&&e.dk>=31)son10_21++;if(ga===gb)dr++;
  if(Array.isArray(m.uz)&&m.uz[0]>=1&&m.uz[0]<=2&&m.uz[1]>=1&&m.uz[1]<=3)uzOk++;if(m.uz&&m.uz[1]>=2)uz2++}
ok(g/N>=5&&g/N<=7,`maç başı gol 5–7 (${(g/N).toFixed(2)})`);
ok(pen/N>=.15&&pen/N<=.4,`maç başı penaltı 0,15–0,40 (${(pen/N).toFixed(2)})`);
ok(son10>=son10_21,`son 10 dakikada gol artar ya da aynı kalır (22: ${(son10/N).toFixed(2)} · 21: ${(son10_21/N).toFixed(2)})`);
ok(dr/N>=.1&&dr/N<=.25,`beraberlik %10–25 (${(dr/N*100).toFixed(1)})`);
ok(uzOk===N,`uzatma ilk yarı 1–2, ikinci yarı 1–3 dakika (${uzOk}/${N})`);
ok(uz2>N*.3,`ikinci yarıda çoğu maçta 2+ dakika uzatma (${uz2}/${N})`);
// 12-15: kaleci öne çıkması
ok(kln>0&&kln/N<1,`geride kalan takımın kalecisi bazı maçlarda öne çıkar (${(kln/N).toFixed(2)} / maç)`);
ok(klnAt>0&&klnYe>0,`kaleci öne çıkınca iki yönde de gol olur (geride olan attı ${klnAt}, yedi ${klnYe})`);
{let yanlis=0;for(let s=0;s<N;s++){const m=M.createMatch({a:T74({tac:TAC[s%5]}),b:T74({tac:TAC[(s+3)%5]}),seed:"k"+s,lite:1}).play();let ga=0,gb=0;
  for(const e of m.ev){if(!e.fx&&e.goal){if(e.us)ga++;else gb++}if(e.fx==="kln"){const fark=e.us?gb-ga:ga-gb;if(e.dk<38||fark!==1)yanlis++}}}
  ok(yanlis===0,`kaleci yalnız 38. dakikadan sonra ve tam 1 farkla gerideyken çıkar (yanlış ${yanlis})`)}
ok(bos>0&&bos<kln*6,`boş kaleye şut olur ama sınırlı (${bos})`);
// 16-18: etiketler
ok(ko/sut>.04&&ko/sut<.2,`kontra etiketi şutların %4–20'sinde (${(ko/sut*100).toFixed(1)})`);
ok(kk/sut>.03&&kk/sut<.2,`karşı karşıya etiketi şutların %3–20'sinde (${(kk/sut*100).toFixed(1)})`);
{let yanlisT=0;for(let s=0;s<60;s++){const m=M.createMatch({a:T74(),b:T74({tac:"hucum"}),seed:"t"+s,lite:1}).play();for(const e of m.ev)if((e.ko||e.kk)&&(e.fx||e.kind!=="ak"))yanlisT++}
  ok(yanlisT===0,`kontra / karşı karşıya yalnız açık oyundaki şutlarda (${yanlisT})`)}
// 19-20: yorgunluk
{let e22=0,e21=0,e30a=0,e30b=0;for(let s=0;s<60;s++){const a=M.createMatch({a:T74(),b:T74({tac:"pres"}),seed:"y"+s,lite:1}).play(),b=M.createMatch({a:T74(),b:T74({tac:"pres"}),seed:"y"+s,lite:1,v:21}).play();
  for(let j=1;j<7;j++){e22+=a.en.a[j][40]||0;e21+=b.en.a[j][40]||0;e30a+=a.en.a[j][30]||0;e30b+=b.en.a[j][30]||0}}
  ok(e22<e21,`son 10 dakikada enerji daha çok düşer (40. dk ort. 22: ${(e22/360).toFixed(1)} · 21: ${(e21/360).toFixed(1)})`);
  ok(Math.abs(e30a-e30b)/360<6,`ilk 30 dakikada yorgunluk aşağı yukarı aynı (30. dk fark ${(Math.abs(e30a-e30b)/360).toFixed(1)})`)}
// 21: güç farkı (sabit karar: +4 güç farkında zayıf takım %9–14 kazanır)
{let zayif=0,K=400;for(let s=0;s<K;s++){const m=M.createMatch({a:T74({r:70,str:70}),b:T74({r:74,str:74}),seed:"g"+s,lite:1}).play();let ga=0,gb=0;for(const e of m.ev)if(!e.fx&&e.goal){if(e.us)ga++;else gb++}if(ga>gb)zayif++}
  ok(zayif/K>=.09&&zayif/K<=.14,`+4 güç farkında zayıf takım %9–14 kazanır (${(zayif/K*100).toFixed(1)})`)}
// 23: kırmızı kart gören takım hücumda da zayıflar (aynı maçlar motor 21 ile kıyas)
{let n=0,a21=0,a22=0,y22=0,y0=0,d0=0,d1=0;for(let s=0;s<3000;s++){const o=()=>({a:T74({tac:TAC[s%5]}),b:T74({tac:TAC[(s+2)%5]}),seed:"k"+s,lite:1});const m1=M.createMatch({...o(),v:21}).play();const e0=m1.ev.find(e=>e.fx==="kirmizi");if(!e0||e0.dk>28)continue;const m2=M.createMatch({...o(),v:22}).play();const e2=m2.ev.find(e=>e.fx==="kirmizi");if(!e2||e2.dk!==e0.dk||e2.us!==e0.us)continue;n++;
  for(const e of m1.ev)if(!e.fx&&e.goal&&e.dk>e0.dk&&e.dk<=30&&e.us===e0.us)a21++;for(const e of m2.ev)if(!e.fx&&e.goal){if(e.dk>e0.dk&&e.dk<=30){if(e.us===e0.us)a22++;else y22++}else if(e.dk<=e0.dk&&e.us!==e0.us)y0++}d0+=e0.dk;d1+=30-e0.dk}
  ok(n>100&&a22<a21*.95&&y22/d1>1.5*y0/d0,`kırmızı kart sonrası eksik takım daha az atar (motor 21: ${a21}, motor 22: ${a22} gol, ${n} maç) ve daha çok yer (10 dk: ${(y0/d0*10).toFixed(2)}→${(y22/d1*10).toFixed(2)})`)}
// 24: bitirici kartı takıma artı (motor 22: fazladan şut isteği yok, bitiricilik güçlü)
{let gd=0;const K=400;for(let s=0;s<K;s++){const u=TAC[(s*3+1)%5],b=T74({tac:u}),a1=T74(),a0=T74();a1.oy[5].y="bitirici";const g=x=>{let p=0,q=0;for(const e of x.ev)if(!e.fx&&e.goal){if(e.us)p++;else q++}return p-q};
  gd+=g(M.createMatch({a:a1,b,seed:"z"+s,lite:1}).play())-g(M.createMatch({a:a0,b:T74({tac:u}),seed:"z"+s,lite:1}).play())}
  ok(gd/K>0,`bitirici kartı gol farkını artırır (+${(gd/K).toFixed(2)})`)}
// 22: aynı girdi aynı maç
{const o={a:T74(),b:T74({tac:"kontra"}),seed:"ayni",lite:1};const a=M.createMatch(JSON.parse(JSON.stringify(o))).play(),b=M.createMatch(JSON.parse(JSON.stringify(o))).play();ok(a.hash===b.hash&&JSON.stringify(a.uz)===JSON.stringify(b.uz),"aynı tohum ve girdi aynı maçı verir")}
if(hata){console.log(`Hata: motor 22 kuralları (${hata}/${n})`);process.exitCode=1}else console.log(`Tamam: motor 22 kuralları (${n} kontrol).`);
