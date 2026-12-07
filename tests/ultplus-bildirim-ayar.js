// Ultimate bildirim ayarları (İletişim 1.3, Arayüz "Bildirim ayarları"): push_prefs.off'a ne yazıldığını dener.
// Tarayıcı ve sunucu gerekmez; app.js'ten yalnız ilgili işlevler alınır. Çalıştır: node tests/ultplus-bildirim-ayar.js
const fs=require("fs"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"..","app.js"),"utf8");
const al=(bas,son)=>{const i=src.indexOf(bas);if(i<0)throw new Error("bulunamadı: "+bas);const j=src.indexOf(son,i);return src.slice(i,j+son.length)};
const kod=[al("function ultGolBildirim(){","}"),al("const PUSH_CATS=[","]];"),al("const PUSH_ULT=[","]];"),al("const pushUltAcik=","};"),al("const pushTurSay=","};"),al("function pushUltYeni(k){","\n  return o}")].join("\n");
const PUSH={off:[]};const T=new Function("PUSH",kod+";return{ultGolBildirim,PUSH_CATS,PUSH_ULT,pushUltAcik,pushTurSay,pushUltYeni}")(PUSH);
let hata=0;const yaz=(ok,s)=>{console.log((ok?"✓ ":"✗ ")+s);if(!ok)hata++};const es=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
const H=["ult_mac","ult_davet","ult_pazar","ult_haftalik"];
yaz(T.PUSH_CATS.length===8&&!T.PUSH_CATS.some(x=>x[0]==="ultimate")&&es(T.PUSH_ULT.map(x=>x[0]),H),"türler: Yelek'in 8 türü + Ultimate'in 4 başlığı (03 göçünün anahtarları), eski tek 'Ultimate' satırı yok");
PUSH.off=[];yaz(T.pushTurSay().n===12&&T.pushTurSay().t===12,"hepsi açık: 12/12");
PUSH.off=["sohbet","ultgol"];yaz(T.pushTurSay().n===11,"gol sayılmaz (bugünkü gibi): 11/12");
PUSH.off=[];PUSH.off=T.pushUltYeni("ult_mac");yaz(es(PUSH.off,["ult_mac"])&&!T.pushUltAcik("ult_mac")&&T.pushUltAcik("ult_davet"),"Maçlarım kapat → yalnız ult_mac dizide");
PUSH.off=T.pushUltYeni("ult_mac");yaz(es(PUSH.off,[]),"Maçlarım aç → diziden çıktı");
PUSH.off=["sohbet"];for(const h of H)PUSH.off=T.pushUltYeni(h);yaz(es(PUSH.off,["sohbet",...H,"ultimate"]),"dört başlık kapanınca eski 'ultimate' anahtarı da yazıldı (eski gönderim yolu da susar)");
PUSH.off=T.pushUltYeni("ult_pazar");yaz(es(PUSH.off,["sohbet","ult_mac","ult_davet","ult_haftalik"]),"biri açılınca 'ultimate' çıktı, yalnız o başlık açık");
PUSH.off=["ultimate","ultgol"];yaz(H.every(h=>!T.pushUltAcik(h))&&T.pushTurSay().n===8,"bugün Ultimate'i kapatmış oyuncu (eski anahtar): 4 başlık kapalı görünür");
PUSH.off=T.pushUltYeni("ult_davet");yaz(es(PUSH.off,["ultgol","ult_mac","ult_pazar","ult_haftalik"]),"eski anahtarla biri açılınca 'ultimate' çıkar, diğer üçü kapalı kalır, gol değişmez");
PUSH.off=["ultgol"];yaz(T.ultGolBildirim()===true,"gol: 'ultgol' dizide = açık (bugünkü kural aynen)");
PUSH.off=["ultgol"];PUSH.off=T.pushUltYeni("ult_mac");yaz(PUSH.off.includes("ultgol")&&T.ultGolBildirim(),"Maçlarım kapanınca gol değeri silinmez");
console.log(hata?hata+" denetim düştü.":"Tamam: bildirim ayarları push_prefs.off'a doğru yazılıyor.");process.exitCode=hata?1:0;
