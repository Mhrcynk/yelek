// A2 testi: oylamasız maç ekranları, kapanışta eşitlik notu (p_note), değerlendirme dağılımı, maç başı ±0,6 sınırı,
// düzeltme sonrası notların yeniden yazılması, "Yedek kadro" yazısı.
// Çalıştır: node tests/a2_oylama.js [--shots klasör]   (Playwright gerekli; gerçek veri kullanmaz)
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require("playwright");
const root=path.join(__dirname,"..");
const shots=process.argv.includes("--shots")?process.argv[process.argv.indexOf("--shots")+1]:null;
if(shots)fs.mkdirSync(shots,{recursive:true});
const T={".html":"text/html",".css":"text/css",".js":"application/javascript",".webmanifest":"application/json",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2"};
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split("?")[0]);if(f.endsWith("/"))f+="index.html";const p=path.join(root,f);
  if(f==="/app.js"){r.writeHead(200,{"Content-Type":T[".js"]});return r.end(fs.readFileSync(p,"utf8").replace("function compute(){","window.__E=s=>eval(s);function compute(){"))}
  if(!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{"Content-Type":T[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(r)});
const LAT="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const EXT="U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
let BASE="";const face=(fam,file,w)=>[["latin",LAT],["latin-ext",EXT]].map(([s,u])=>`@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(${BASE}/tests/fonts/${file}-${s}-${w}-normal.woff2) format("woff2");unicode-range:${u}}`).join("\n");
const FONTCSS=()=>[600,700,800].map(w=>face("Barlow Condensed","barlow-condensed",w)).join("\n")+"\n"+[500,600,700,800].map(w=>face("Inter","inter",w)).join("\n");

const uid=i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0");
const AD=["Abdurrahman Yıldırımoğlu","Veli Kaya","Can Şen","Cem Öztürk","Efe Çağlayan","Ege Demirtaş","Mert İğdeli","Kaan Uçar","Onur Gülşen","Umut Ağaoğlu","Emre Karakuş","Arda Işık","Deniz Bıyıklıoğlu","Burak Ünlü","Gökhan Özdemir","İsmail Çelik"];
const POS=["KL","DF","DF","OS","OS","FV","DF","OS","FV","KL","DF","OS","FV","OS","DF","OS"];
const attrs=()=>({hiz:70,sut:70,pas:70,dri:70,def:70,fiz:70});
const st=i=>i===2?{type:"sakat",until:"2026-11-30",note:"diz"}:i===11?{type:"izinli"}:i===13?{type:"hasta"}:{type:"hazir"};
const players=AD.map((n,i)=>({id:uid(i+1),name:n,pos:POS[i],epos:null,alt_pos:null,no:String(i+1),attrs:attrs(),status:st(i),status_log:[],created_at:"2026-0"+(1+Math.min(8,i))+"-01T00:00:00Z",archived:false,photo_v:0,guest:false,yedek:false}));
const ids=players.map(p=>p.id);
const FA=["2-3-1","3-2-1","2-1-2-1","2-2-2","3-1-2","2-1-1-2","2-1-3"];
const mk=(k,date,state,sa,sb,fa,fb,shift)=>{const o=ids.slice(shift).concat(ids.slice(0,shift));const A=o.slice(0,7),B=o.slice(7,14);const S={};
  if(state==="bitti"){A.slice(3,7).forEach((id,j)=>S[id]={g:j%3?1:2,a:j%2,k:0,og:0});B.slice(4,7).forEach((id,j)=>S[id]={g:j?1:3,a:1,k:0,og:0})}
  return{id:uid(100+k),date,time:"21:00",state,kind:"ic",archived:false,season:1,rsvp:Object.fromEntries(o.slice(0,12).map(i=>[i,"g"])),rsvp_at:{},late:{},
  team_a:A,team_b:B,form_a:fa,form_b:fb,lineup_a:A,lineup_b:B,pos_a:null,pos_b:null,score_a:sa,score_b:sb,stats:S,votes:{},motm:state==="bitti"?A[4]:null,cap_a:A[0],cap_b:B[1],preds:{},
  track:state==="bitti"?Object.fromEntries(o.slice(0,11).map((id,j)=>[id,{km:4.2+((j*7+k)%9)*.3,hiz:24+((j*5+k)%8)*.8,spr:14+((j*3+k)%10)*2,pas:20+((j*11+k)%12)*3,isa:68+((j*13+k)%9)*3,pp:2+((j+k)%6),tk:1+((j*5+k)%6),pa:1+((j*3+k)%5),dri:(j+k)%5,pt:(j*2+k)%6}])):{},
  links:state==="bitti"?[{g:A[4],a:A[3]}]:null,gol_id:state==="bitti"?A[4]:null,fiy_id:state==="bitti"?B[2]:null,tac_a:null,tac_b:null,opponent:null,name_a:"Yelekliler",name_b:"Abiler Kardeşler Spor",
  created_at:date+"T10:00:00Z",finished_at:state==="bitti"?date+"T22:00:00Z":null,notes:null}};
const matches=[mk(99,"2026-11-24","takim",null,null,"3-2-1","2-1-3",2)];
["2026-09-15","2026-09-22","2026-09-29","2026-10-06","2026-10-13","2026-10-20","2026-10-27","2026-11-03","2026-11-10"].forEach((d,i)=>matches.push(mk(i+1,d,"bitti",(i*3)%7,(i*5)%4+(i===4?8:0),FA[i%7],FA[(i+3)%7],i%5)));
const settings=[{id:1,group_name:"Abiler Kardeşler FC",field_name:"Kartal Spor Tesisleri Halı Saha",day:1,time:"21:00",team_a_name:"Yelekliler",team_b_name:"Yeleksizler",season_len:16,season_closed:1,gate:false,ig:"abilerkardeslerfc"}];
const DB={settings,players,matches,season_votes:[],player_photos:[]};


// maç dün oynandı, oylama 2 oyla kapandı (oylama sayılmaz)
const today=new Date(Date.now()-864e5);const ymd=today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");
const V0=Object.fromEntries(matches[0].team_a.concat(matches[0].team_b).map(id=>[id,[0,0,0,0]]));
Object.assign(matches[0],{date:ymd,time:"21:00",vote_on:true,vote_closed_at:new Date().toISOString(),vsum:{...V0,_n:2},state:"bitti",score_a:2,score_b:2,motm:null,fiy_id:null,gol_id:null,finished_at:new Date().toISOString()});
const VOTES=[];const calls=[];
const ok=(c,m)=>{if(!c){console.log("HATA: "+m);process.exitCode=1}};
(async()=>{
  await new Promise(r=>srv.listen(0,r));const port=srv.address().port;BASE="http://localhost:"+port;
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route(/fonts\.googleapis\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:FONTCSS()}));
  await ctx.route(/fonts\.gstatic\.com/,r=>r.abort());
  await ctx.route(/\/rest\/v1\//,r=>{const u=r.request().url();const J=o=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(o)});
    if(u.includes("/rpc/")){const fn=u.split("/rpc/")[1].split("?")[0];let a={};try{a=JSON.parse(r.request().postData()||"{}")}catch(_){}calls.push([fn,a]);
      if(fn==="player_ages")return J(players.map((p,i)=>({id:p.id,age:22+i})));
      if(fn==="my_membership")return J({status:"onayli",role:"yonetici",player_id:ids[2]});
      if(fn==="vote_status")return J({ok:true,open:false,n:0,voters:[],mine:null});
      if(fn==="admin_votes")return J({ok:true,rows:VOTES});
      return J({ok:true})}
    const k=Object.keys(DB).find(k=>u.includes("/rest/v1/"+k+"?"));return J(k?DB[k]:[])});
  const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
  const E=s=>pg.evaluate(x=>window.__E(x),s);
  await pg.addInitScript(()=>{localStorage.setItem("y_yeni","0");localStorage.setItem("y_test","1");localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1")});
  await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1500);
  const shot=async n=>{if(shots)await pg.screenshot({path:path.join(shots,n+".png"),fullPage:true})};
  const M0=matches[0].id;
  // 1) oylamasız maç: yardımcı, Bu hafta kartı, sonuç penceresi, maç ayrıntısı
  ok(await E(`oyYok(S.matches.find(x=>x.id==="${M0}"))`)===true,"oyYok doğru değil");
  await E(`S.tab="mac";render(true)`);await pg.waitForTimeout(400);
  const bh=await pg.evaluate(()=>document.querySelector("#view").innerText);
  ok(bh.includes("Oylama yapılmadı"),"Bu hafta kartında 'Oylama yapılmadı' yok");await shot("1-bu-hafta");
  await E(`S.sheet={type:"oysonuc",mid:"${M0}"};render(true)`);await pg.waitForTimeout(400);
  const os=await pg.evaluate(()=>({t:document.querySelector("#modal").innerText,f:!!document.querySelector("#modal .osrf"),n:document.querySelectorAll("#modal .osrl .rw").length}));
  ok(os.t.toLocaleLowerCase("tr").includes("maç notları")&&os.t.includes("Oylama yapılmadı"),"sonuç penceresi başlığı: "+os.t.slice(0,120));ok(!os.f,"0-0-0-0 satırı hâlâ var");
  ok(!os.t.includes("etkilemedi"),"yanlış cümle hâlâ var");ok(os.t.includes("oylama sayılmadı"),"açıklama satırı yok");ok(os.n>=12,"not sıralaması yok: "+os.n);await shot("2-sonuc");
  const vr=await E(`voteResults(S.matches.find(x=>x.id==="${M0}"),S.mInfo["${M0}"])`);
  ok(vr.includes("Oylama yapılmadı")&&!vr.includes("vdist"),"maç ayrıntısı oylama sekmesi");
  // normal maçta eski görünüm sürer
  ok(await E(`oyYok(fin()[0])`)===false,"oylamasız olmayan maç işaretlendi");
  // 2) kapanışta eşitlik için not gönderilir
  await E(`(()=>{const m=S.matches.find(x=>x.id==="${M0}");m.vote_closed_at=null;m.vsum=null;compute()})()`);
  const pl=matches[0].team_a.concat(matches[0].team_b);pl.slice(0,6).forEach((f,i)=>pl.forEach(t=>{if(t!==f)VOTES.push({f,t,v:1+((i+pl.indexOf(t))%4),a:false})}));
  await E(`S.admin=true;S.pin="x";voteClose(S.matches.find(x=>x.id==="${M0}"))`);await pg.waitForTimeout(800);
  const cl=calls.filter(c=>c[0]==="admin_vote_close").pop();
  ok(cl&&cl[1].p_note&&Object.keys(cl[1].p_note).length>=12&&Object.values(cl[1].p_note).every(v=>typeof v==="number"&&v>=1&&v<=10),"p_note gönderilmedi: "+JSON.stringify(cl&&cl[1].p_note));
  ok(cl&&Object.keys(cl[1].p_perf).length>=12,"6 oyla değerlendirme gönderilmedi");
  // 3) değerlendirme ekranında önerilen dağılım
  const F1=matches[1].id;
  await E(`S.f["ev_${F1}"]=exFrom(S.matches.find(x=>x.id==="${F1}").stats);S.sheet={type:"eval",mid:"${F1}"};render(true)`);await pg.waitForTimeout(400);
  const ev=await pg.evaluate(()=>{const e=document.querySelector("#modal .pfq");return e?e.innerText:""});
  ok(/Önerilen:\s*3 çok iyi · 4 iyi · 4 orta · 3 kötü/.test(ev),"önerilen dağılım: "+ev);ok(/Seçtiğin:\s*0 çok iyi · 0 iyi · 14 orta · 0 kötü/.test(ev),"seçilen dağılım: "+ev);await shot("3-degerlendirme");
  await E(`(()=>{const id=S.matches.find(x=>x.id==="${F1}").team_a[0];S.f["ev_${F1}"].perf[id]=1;render(true)})()`);await pg.waitForTimeout(300);
  const ev2=await pg.evaluate(()=>document.querySelector("#modal .pfq").innerText);ok(/Seçtiğin:\s*1 çok iyi · 0 iyi · 13 orta/.test(ev2),"seçim sayılmadı: "+ev2);
  // 4) maç başı toplam değişim en çok ±0,6 (eski maç etkisinin azalması dahil)
  const dmax=await E(`Object.values(S.stats).flatMap(s=>s.hist.filter(h=>h.kind==="oynadi"&&!h.fz).map(h=>Math.abs(h.gx-(h.gx-h.d))))`);
  const dd=await E(`(()=>{let mx=0;for(const s of Object.values(S.stats)){let prev=s.baseX;for(const h of s.hist){if(h.kind==="oynadi"&&!h.fz)mx=Math.max(mx,Math.abs(h.gx-prev));prev=h.gx}}return mx})()`);
  ok(dd<=0.6+1e-6,"maç başı değişim 0,6'yı aştı: "+dd);ok(Array.isArray(dmax)&&dmax.length>20,"kart geçmişi boş");
  // 5) düzeltmeden sonra not yeniden yazılır: hesabı çözülmüş (calc yok) maçta not farklıysa yazılır, donmuş maçta yazılmaz
  calls.length=0;
  await E(`(()=>{const F=fin();const a=F[1],b=F[2];a.calc=null;a.notes={x:{n:1}};b.calc={v:ENG_V,p:{}};b.notes={x:{n:1}};S._ns=false;notesSync()})()`);await pg.waitForTimeout(800);
  const yaz=calls.filter(c=>c[0]==="admin_set_notes").map(c=>c[1].p_id);const F12=await E(`[fin()[1].id,fin()[2].id]`);
  ok(yaz.includes(F12[0]),"çözülmüş maçın notu yazılmadı");ok(!yaz.includes(F12[1]),"donmuş maçın notu yazıldı");
  // aynı not tekrar yazılmaz
  calls.length=0;await E(`(()=>{const a=fin()[1];S._ns=false;notesSync()})()`);await pg.waitForTimeout(600);
  ok(!calls.some(c=>c[0]==="admin_set_notes"&&c[1].p_id===F12[0]),"değişmeyen not yeniden yazıldı");
  // 7) kaleci sahada oynayınca saha verisi karta yazılmaz (2. Sezon); saha oyuncusu kendi yerinde yazılır
  const xo=await E(`(()=>{const kl={...S.all[0],pos:"Kaleci",epos:"KL",alt_pos:null},fv={...S.all[0],pos:"Forvet",epos:"SNT",alt_pos:null};const m={season:2,score_a:5,score_b:5};const r=x=>({g:0,a:0,op:5,side:"A",res:"B",role:x,trk:{spr:2,hiz:2,km:2}});
    const c=(p,x)=>matchChanges(p,r(x),m,{},{fvDry:0,osDry:0,att:1}).map(q=>q[0]);return{g:[cardGrp(kl),cardGrp(fv)],kl:c(kl,"FV"),fv:c(fv,"FV"),s1:matchChanges(kl,r("FV"),{season:1,score_a:5,score_b:5},{},{fvDry:0,osDry:0,att:1}).map(q=>q[0])}})()`);
  ok(!xo.kl.includes("hiz_acc")&&!xo.kl.includes("hiz_spr"),"kaleci sahada: saha verisi karta yazıldı "+xo.kl+" "+xo.g);ok(xo.fv.includes("hiz_acc"),"forvette saha verisi yazılmadı "+xo.fv);ok(xo.s1.includes("hiz_acc"),"1. Sezon değişti "+xo.s1);
  // 6) yedek seçicisi
  ok((await E(`sqSelect("x","y","")`)).includes(">Yedek kadro</option>"),"Yedek kadro yazısı");
  if(errs.length)ok(false,"JS hatası: "+errs.join(" | "));
  await b.close();srv.close();
  if(!process.exitCode)console.log("Tamam: A2 oylama ve kart motoru değişiklikleri çalışıyor.")})().catch(e=>{console.error(e);process.exit(1)});
