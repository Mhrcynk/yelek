// Sunucu motoru (motor20.mjs, ult-skor) uygulamadaki motorla (motor20.js) aynı mı?
// Ayrıca ult-skor'un sabitlendiği commit, motor20.mjs'in son commiti mi? Ayrışırsa sunucu ile telefon farklı skor üretir.
const fs=require("fs"),{execSync}=require("child_process"),path=require("path");
const kok=path.join(__dirname,"..");
const js=fs.readFileSync(path.join(kok,"motor20.js"),"utf8"),mjs=fs.readFileSync(path.join(kok,"motor20.mjs"),"utf8");
const bek="// motor20.js kopyası (ES modülü), sunucudaki skor hesabı (supabase/functions/ult-skor) için. Elle düzenlenmez: sh tools/skor-surum.sh\nconst module = { exports: {} };\n"+js+"\nexport default module.exports;\n";
let hata=0;
if(mjs!==bek){console.log("HATA: motor20.mjs, motor20.js ile aynı değil · çalıştır: sh tools/skor-surum.sh");hata=1}
const ts=fs.readFileSync(path.join(kok,"supabase/functions/ult-skor/index.ts"),"utf8"),pin=(ts.match(/yelek@([0-9a-f]{40})\/motor20\.mjs/)||[])[1];
let son="";try{son=execSync("git log -1 --format=%H -- motor20.mjs",{cwd:kok}).toString().trim()}catch(_){}
if(!pin){console.log("HATA: ult-skor içinde motor sabitlemesi bulunamadı");hata=1}
else if(son&&pin!==son){try{execSync(`git diff --quiet ${pin} ${son} -- motor20.mjs`,{cwd:kok})}catch(_){console.log("HATA: ult-skor eski bir motora sabitli ("+pin.slice(0,7)+"), motor20.mjs son hali "+son.slice(0,7));hata=1}}
// Meydan Kralı modülü: meydan.mjs = meydan.js ve sunucu sabitlemesi = meydan.mjs'in son commiti
const myjs=fs.readFileSync(path.join(kok,"meydan.js"),"utf8"),mymjs=fs.existsSync(path.join(kok,"meydan.mjs"))?fs.readFileSync(path.join(kok,"meydan.mjs"),"utf8"):"";
const mybek="// meydan.js kopyası (ES modülü), sunucudaki Meydan Kralı hesabı (supabase/functions/ult-skor) için. Elle düzenlenmez: sh tools/skor-surum.sh\nconst module = { exports: {} };\n"+myjs+"\nexport default module.exports;\n";
if(mymjs!==mybek){console.log("HATA: meydan.mjs, meydan.js ile aynı değil · çalıştır: sh tools/skor-surum.sh");hata=1}
const mpin=(ts.match(/yelek@([0-9a-f]{40})\/meydan\.mjs/)||[])[1];let mson="";try{mson=execSync("git log -1 --format=%H -- meydan.mjs",{cwd:kok}).toString().trim()}catch(_){}
if(!mpin){console.log("HATA: ult-skor içinde meydan sabitlemesi yok");hata=1}else if(mson&&mpin!==mson){try{execSync(`git diff --quiet ${mpin} ${mson} -- meydan.mjs`,{cwd:kok})}catch(_){console.log("HATA: ult-skor eski bir meydan.mjs'e sabitli");hata=1}}
if(hata)process.exit(1);console.log("Tamam: sunucu motoru uygulamadaki motorla aynı ("+(pin||"").slice(0,7)+")");
