// Bütün otomatik testler. Çalıştır: npm test
// tests/eski/: eski arayüze göre yazılmış testler (çalışmaz; yerlerini akis.js ve paylasim.js aldı)
// Gerçek sunucuya ve gerçek veriye bağlanmaz.
const {spawnSync}=require("child_process");const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const run=(cmd,args,env)=>{const r=spawnSync(cmd,args,{cwd:root,stdio:"inherit",env:{...process.env,...env}});
  if(r.status){console.log("Durdu:",cmd,args.join(" "),"çıkış",r.status);process.exit(r.status||1)}};
for(const f of ["smoke.js","yeni.js","akis.js","sezon.js","paylasim.js","paytas.js","oylama.js","elnot.js","acilis.js","motor.js","okunur.js","zipla.js"])run("node",["tests/"+f]);
const den=path.join("/tmp","yelek-deneme"),out=path.join("/tmp","yelek-cikti");
fs.mkdirSync(den,{recursive:true});fs.mkdirSync(out,{recursive:true});
run("node",["tools/deneme.js",den]);
if(!fs.existsSync(path.join(den,"sw.js"))){console.log("HATA: deneme klasöründe sw.js yok");process.exit(1)}
console.log("Tamam: bütün testler geçti.");
