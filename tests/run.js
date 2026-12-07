// Bütün otomatik testler. Çalıştır: npm test
// Gerçek sunucuya ve gerçek veriye bağlanmaz.
const {spawnSync}=require("child_process");const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const run=(cmd,args,env)=>{const r=spawnSync(cmd,args,{cwd:root,stdio:"inherit",env:{...process.env,...env}});
  if(r.status){console.log("Durdu:",cmd,args.join(" "),"çıkış",r.status);process.exit(r.status||1)}};
for(const f of ["smoke.js","clicks.js","paylasim.js","oylama.js","elnot.js","acilis.js","motor.js","motor20.js","motor21.js","motor22.js","motor23.js","motor-esit.js","kulube-motor.js","kulube-reyting.js","kulube-ayar.js","okunur.js","denge.js","zipla.js"])run("node",["tests/"+f]);
const den=path.join("/tmp","yelek-deneme"),out=path.join("/tmp","yelek-cikti");
fs.mkdirSync(den,{recursive:true});fs.mkdirSync(out,{recursive:true});
run("node",["tools/deneme.js",den]);
if(!fs.existsSync(path.join(den,"sw.js"))){console.log("HATA: deneme klasöründe sw.js yok");process.exit(1)}
for(const s of ["adim-canli-mac.js","adim-saatli-lig.js","adim-gelisim.js","adim-hazirlik-serbest.js","adim-motor-tarama.js","adim-motor20.js","adim-draft.js","adim-senkron.js","adim-onemli.js","adim-hz-canli.js","adim-hak.js","adim-ciz.js"])
  run("node",["tests/canli/calistir.js",den,out],{OUT:out,TF:path.join(root,"tests/canli/sahte-sunucu.js"),STEPS:path.join(root,"tests/canli",s)});
// iki ayrı tarayıcı oturumuyla aynı senkron maç (gerçek 2 dk saat, 60 sn yapay zekâ devri; ~6 dk)
run("node",["tests/canli/iki-oturum.js",den],{TF:path.join(root,"tests/canli/sahte-sunucu.js")});
console.log("Tamam: bütün testler geçti.");
