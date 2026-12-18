// Yelek duman testi: her ekran hatasız açılıyor mu?
// Çalıştır: node tests/smoke.js   (Playwright gerekli)
// Gerçek veri kullanmaz; uydurma oyuncu ve maçlarla çalışır.
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require("playwright");
const root=path.join(__dirname,"..");
const T=["text/html","text/css","application/javascript","application/json","image/png","image/svg+xml"];
const typ=f=>({".html":T[0],".css":T[1],".js":T[2],".webmanifest":T[3],".png":T[4],".svg":T[5]})[path.extname(f)]||"application/octet-stream";
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split("?")[0]);if(f.endsWith("/"))f+="index.html";const p=path.join(root,f);
  if(!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end()}
  if(f==="/app.js"){r.writeHead(200,{"Content-Type":typ(p)});return r.end(fs.readFileSync(p,"utf8").replace("function compute(){","window.__E=s=>eval(s);function compute(){"))}
  r.writeHead(200,{"Content-Type":typ(p)});fs.createReadStream(p).pipe(r)});

// uydurma veri
const uid=i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0");
const AD=["Ali","Veli","Can","Cem","Efe","Ege","Mert","Kaan","Onur","Umut","Emre","Arda","Deniz","Burak"];
const POS=["KL","DF","DF","OS","OS","FV","DF","OS","FV","KL","DF","OS","FV","OS"];
const attrs=()=>({hiz:70,sut:70,pas:70,dri:70,def:70,fiz:70});
const players=AD.map((n,i)=>({id:uid(i+1),name:n+" Test"+i,pos:POS[i],epos:null,alt_pos:null,no:String(i+1),attrs:attrs(),status:"aktif",status_log:[],created_at:"2026-01-01T00:00:00Z",archived:false,photo_v:0,guest:false,yedek:false}));
const ids=players.map(p=>p.id);
const mk=(k,date,state,sa,sb)=>({id:uid(100+k),date,time:"21:00",state,kind:"ic",archived:false,season:1,rsvp:Object.fromEntries(ids.map(i=>[i,"g"])),rsvp_at:{},late:{},
  team_a:ids.slice(0,7),team_b:ids.slice(7),form_a:"2-3-1",form_b:"3-2-1",lineup_a:ids.slice(0,7),lineup_b:ids.slice(7),pos_a:null,pos_b:null,
  score_a:sa,score_b:sb,stats:state==="bitti"?{[ids[5]]:{g:2,a:0,k:0,og:0},[ids[8]]:{g:1,a:1,k:0,og:0}}:{},votes:{},motm:state==="bitti"?ids[5]:null,cap_a:ids[0],cap_b:ids[7],preds:{},links:null,gol_id:null,fiy_id:null,
  tac_a:null,tac_b:null,opponent:null,name_a:"Kırmızılar",name_b:"Mavililer",created_at:date+"T10:00:00Z",finished_at:state==="bitti"?date+"T22:00:00Z":null,notes:null});
const matches=[mk(3,"2026-11-16","takim",null,null),mk(2,"2026-11-09","bitti",3,2),mk(1,"2026-11-02","bitti",1,1)];
const settings=[{id:1,group_name:"Test FC",field_name:"Test Saha",day:1,time:"21:00",team_a_name:"Kırmızılar",team_b_name:"Mavililer",season_len:8,season_closed:0,gate:false}];
const DB0={settings,players,matches,season_votes:[],player_photos:[]};

const DB={...DB0};DB.matches=[...matches];DB.matches[1]={...matches[1],notes:{[ids[8]]:{n:8,el:8}},calc:{p:{[ids[8]]:{pts:6.9,esik:7}}}};
let saved=null;
(async()=>{
  await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.route(/\/rest\/v1\//,r=>{const u=r.request().url();
    if(u.includes("/rpc/admin_set_notes")){const d=JSON.parse(r.request().postData()||"{}");if(d.p_id===uid(102))saved=d;return r.fulfill({status:200,contentType:"application/json",body:'{"ok":true}'})}
    if(u.includes("/rpc/"))return r.fulfill({status:200,contentType:"application/json",body:u.includes("player_ages")?"[]":"{}"});
    const k=Object.keys(DB).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB[k]:[])})});
  const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
  await pg.addInitScript(()=>{localStorage.setItem("y_yeni","0");localStorage.setItem("y_test","1");localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1")});
  await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1500);
  const fails=[];const M=uid(102),P8=ids[8],P5=ids[5];
  const r1=await pg.evaluate(([M,P8,P5])=>{const i=window.__E("S.mInfo")[M];return{p8:i.pts[P8].pts,a8:i.pts[P8].auto,el:i.pts[P8].el,p5:i.pts[P5].pts,e5:i.pts[P5].el}},[M,P8,P5]);
  if(r1.p8!==8||r1.el!==8||r1.a8==null)fails.push("elle not uygulanmadı "+JSON.stringify(r1));
  if(r1.e5!=null)fails.push("başka oyuncuya not geçti");
  // yönetici ekranı
  const ui=await pg.evaluate(async([M,P5,P8])=>{window.__E(`S.admin=true;S.pin='x';S.sheet=null;S.tab='yonet';S.f.ymid='${M}';render(true)`);await new Promise(r=>setTimeout(r,300));
    const b=document.querySelector('#view [data-act="elOpen"]');if(!b)return"menüde düğme yok";b.click();await new Promise(r=>setTimeout(r,300));
    const ins=document.querySelectorAll('#modal input.eln');if(ins.length<14)return"satır sayısı "+ins.length;
    const i8=document.querySelector(`#modal input.eln[data-el="${P8}"]`);if(i8.value!=="8,0")return"mevcut elle not görünmüyor: "+i8.value;
    const i5=document.querySelector(`#modal input.eln[data-el="${P5}"]`);i5.value="7,5";i5.dispatchEvent(new Event("input",{bubbles:true}));
    i8.value="";i8.dispatchEvent(new Event("input",{bubbles:true}));
    window.__shot=1;
    const ov=document.documentElement.scrollWidth>innerWidth+1;if(ov)return"yatay taşma";
    document.querySelector('#modal [data-act="saveEl"]').click();await new Promise(r=>setTimeout(r,800));return""},[M,P5,P8]);
  if(process.env.SHOT){await pg.evaluate(([M])=>{window.__E(`S.sheet={type:'elnot',mid:'${M}'};render(true)`)},[M]);await pg.waitForTimeout(400);await pg.screenshot({path:process.env.SHOT})}
  if(ui)fails.push("ekran: "+ui);
  if(!saved||saved.p_id!==M)fails.push("kaydedilmedi");else{const n=saved.p_notes;
    if(!n[P5]||n[P5].el!==7.5||n[P5].n!==7.5)fails.push("7,5 kaydı yanlış "+JSON.stringify(n[P5]));
    if(!n[P8]||n[P8].el!=null)fails.push("boşaltılan elle not kalktı mı: "+JSON.stringify(n[P8]));
    if(Object.keys(n).length<14)fails.push("eksik oyuncu "+Object.keys(n).length)}
  // hatalı değer
  saved=null;const bad=await pg.evaluate(async([M,P5])=>{window.__E(`S.sheet={type:'elnot',mid:'${M}'};S.f['el_${M}']={};render(true)`);await new Promise(r=>setTimeout(r,300));
    const i5=document.querySelector(`#modal input.eln[data-el="${P5}"]`);i5.value="12";i5.dispatchEvent(new Event("input",{bubbles:true}));
    document.querySelector('#modal [data-act="saveEl"]').click();await new Promise(r=>setTimeout(r,500));return!!document.querySelector('#modal input.eln')},[M,P5]);
  if(saved&&saved.p_id===M&&saved.p_notes&&saved.p_notes[P5]&&saved.p_notes[P5].n>10)fails.push("10 üstü kaydedildi");if(!bad)fails.push("hatalı değerde pencere kapandı");
  if(errs.length)fails.push("JS hatası: "+errs.join(" | "));
  await b.close();srv.close();
  if(fails.length){console.log("HATA:\n"+fails.join("\n"));process.exit(1)}console.log("Tamam: elle maç notu çalışıyor.")})().catch(e=>{console.error(e);process.exit(1)});
