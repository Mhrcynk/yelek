// Paylaş (yeni arayüz, 24 Aralık): her şablon, verisi varsa, tuvale çizilmeli ve sayfa hata vermemeli.
// Sunucu ve deneme verisi yeni.js'in baş kısmından alınır. Gerçek sunucuya bağlanmaz.
const fs=require("fs"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"yeni.js"),"utf8");
const head=src.slice(0,src.indexOf("(async()=>{"));
eval(head+`(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route(/\\/rest\\/v1\\//,r=>{const u=r.request().url();if(u.includes("/rpc/"))return r.fulfill({status:200,contentType:"application/json",body:u.includes("player_ages")?"[]":"{}"});const k=Object.keys(DB).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB[k]:[])})});
const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(String(e).slice(0,160)));
await pg.addInitScript(()=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1")});
await pg.goto("http://localhost:"+port+"/");await pg.waitForTimeout(1500);const E=s=>pg.evaluate(s=>window.__E(s),s);
await E('AUTH.ready=true;S.session={access_token:"x",user:{id:"u1",email:"t@x"}};S.mem={status:"onayli",role:"yonetici",player_id:"'+ids[4]+'"};S.me="'+ids[4]+'";S.admin=true;S.tab="mac";render(true)');
const fails=[];let ciz=0,bos=0;
const KL=await E("PV_L.map(x=>x[0])");if(!KL||KL.length<10)fails.push("şablon listesi okunamadı");
await E("S.sheet={type:'pm'};S.f.pv={k:'',mid:'',pid:''};render(true)");await pg.waitForTimeout(500);
if(!await pg.evaluate(()=>!!document.querySelector("#modal .sheet")))fails.push("Paylaş ana ekranı açılmadı");
for(const k of KL||[]){const n0=errs.length;
  const var_=await E("pvVeri('"+k+"',{k:'"+k+"',mid:'',pid:''})?1:0").catch(e=>{fails.push(k+": "+String(e).slice(0,120));return 0});if(!var_){bos++;continue}
  await E("S.sheet={type:'pm'};S.f.pv={k:'"+k+"',mid:'',pid:''};PVS.key='';render(true)");
  let ok=false;for(let i=0;i<30&&!ok;i++){await pg.waitForTimeout(250);ok=await pg.evaluate(()=>{const c=document.getElementById("pvCan");if(!c||!c.width)return false;const x=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let s=0;for(let j=0;j<x.length;j+=4000)s+=x[j]+x[j+1]+x[j+2];return s>0})}
  if(!ok)fails.push(k+": tuval boş kaldı");else ciz++;if(errs.length>n0)fails.push(k+": sayfa hatası "+errs.slice(n0).join(" | "))}
await b.close();srv.close();
if(fails.length){console.log("HATA\\n- "+fails.join("\\n- "));process.exit(1)}
console.log("Tamam: "+ciz+" şablon çizildi"+(bos?", "+bos+" şablonun deneme verisi yok":"")+".")})()`);
