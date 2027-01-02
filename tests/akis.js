// Yelek akış testleri (yeni arayüz, 25 Aralık): maç haftası, kadro, kupa, hesap ve giriş akışları
// Çalıştır: node tests/akis.js   (Playwright gerekli)
// Gerçek veri ve gerçek sunucu kullanmaz. Uygulamanın test kopyası, iç durumu dışarı açan
// küçük bir kancayla geçici olarak sunulur; asıl dosyalara dokunulmaz.
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require("playwright");
const root=path.join(__dirname,"..");

// test kopyası: app.js'e window.__E kancası eklenir
const html=()=>{let s=fs.readFileSync(path.join(root,"index.html"),"utf8");const css=fs.readFileSync(path.join(root,"app.css"),"utf8");
  let js=fs.readFileSync(path.join(root,"app.js"),"utf8").replace("function compute(){","window.__E=s=>eval(s);function compute(){");
  s=s.replace(/<link rel="stylesheet" href="app\.css\?v=\w+">/,()=>"<style>"+css+"</style>").replace(/<script src="app\.js\?v=\w+"[^>]*><\/script>/,()=>"<script>"+js+"</script>");return s};
const srv=http.createServer((q,r)=>{const f=decodeURIComponent(q.url.split("?")[0]);
  if(f==="/"||f==="/index.html"){r.writeHead(200,{"Content-Type":"text/html"});return r.end(html())}
  const p=path.join(root,f);if(!p.startsWith(root)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200);fs.createReadStream(p).pipe(r)});

// uydurma veri
const uid=i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0");
const AD=["Ali","Veli","Can","Cem","Efe","Ege","Mert","Kaan","Onur","Umut","Emre","Arda","Deniz","Burak"];
const POS=["Kaleci","Defans","Defans","Orta saha","Orta saha","Forvet","Defans","Orta saha","Forvet","Kaleci","Defans","Orta saha","Forvet","Orta saha"];
const attrs=()=>({hiz:70,sut:70,pas:70,dri:70,def:70,fiz:70});
const players=AD.map((n,i)=>({id:uid(i+1),name:n+" Test"+i,pos:POS[i],epos:null,alt_pos:null,no:String(i+1),attrs:attrs(),status:{type:"hazir"},status_log:[],created_at:"2026-01-01T00:00:00Z",archived:false,photo_v:0,guest:false,yedek:false}));
const ids=players.map(p=>p.id);
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const soon=new Date(Date.now()+3*36e5);// 3 saat sonra: geri sayım görünmeli
const mk=(k,date,time,state,sa,sb)=>({id:uid(100+k),date,time,state,kind:"ic",archived:false,season:1,rsvp:{},rsvp_at:{},late:{},
  team_a:ids.slice(0,7),team_b:ids.slice(7),form_a:"2-3-1",form_b:"2-3-1",lineup_a:ids.slice(0,7),lineup_b:ids.slice(7),pos_a:null,pos_b:null,
  score_a:sa,score_b:sb,stats:state==="bitti"?{[ids[5]]:{g:2,a:0},[ids[8]]:{g:1,a:1}}:{},votes:{},motm:state==="bitti"?ids[5]:null,cap_a:ids[0],cap_b:ids[7],preds:{},links:null,gol_id:null,fiy_id:null,
  tac_a:null,tac_b:null,opponent:null,name_a:"Kırmızılar",name_b:"Maviler",created_at:date+"T10:00:00Z",finished_at:state==="bitti"?date+"T22:00:00Z":null,notes:null});
const past=n=>ymd(new Date(Date.now()-n*864e5));
const DB1={settings:[{id:1,group_name:"Test FC",field_name:"Test Saha",day:1,time:"21:00",team_a_name:"Kırmızılar",team_b_name:"Maviler",season_len:8,season_closed:0,gate:true,slug:"test",followable:true}],
  players,matches:[mk(3,ymd(soon),String(soon.getHours()).padStart(2,"0")+":"+String(soon.getMinutes()).padStart(2,"0"),"takim",null,null),mk(2,past(1),"21:00","bitti",3,2),mk(1,past(8),"21:00","bitti",1,1)],season_votes:[],player_photos:[]};
const DB0={...DB1,settings:[{...DB1.settings[0],id:6,field_name:"Yeni Saha",followable:false}],players:players.slice(0,3),matches:[]};
const OWNER="d8bac3ce-40c8-4ef7-babe-0732872cd273";

const RPC={team_rev:{r:1,p:1},player_ages:[],my_membership:{status:"onayli",role:"yonetici",player_id:ids[4]},
  teams_hub:{mine:[{id:1,name:"Test FC",slug:"test",tag:"yonetici"}],all:[{id:1,name:"Test FC",slug:"test",followable:true,players:14},{id:9,name:"Başka FC",slug:"baska",followable:true,players:9}]},
  platform_teams:{ok:true,rows:[{id:1,name:"Test FC",slug:"test",active:true,pending:false,followable:true,players:14,members:5,matches:2,owner:"Test"}]},
  platform_errors:{ok:true,rows:[]},platform_backup_info:{ok:true,last_used:null,uses:0},my_account_check:{solo_admin:[]},
  follow_set:{ok:true},platform_backup_key:{ok:true},log_error:null,my_teams:[],my_follows:[],admin_add_guest:{ok:true,id:"00000000-0000-4000-8000-000000000999"},admin_set_roster:{ok:true,n:7},admin_restore_player:{ok:true}};

(async()=>{
  await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
  const b=await chromium.launch();const fails=[];const calls=[];
  const page=async(db,w)=>{const ctx=await b.newContext({viewport:{width:w||390,height:844}});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn|jsdelivr|unpkg/,r=>r.abort());
    await ctx.route(/\/rest\/v1\//,r=>{const u=r.request().url();
      if(u.includes("/rpc/")){const fn=u.split("/rpc/")[1].split("?")[0];calls.push([fn,r.request().postData()]);return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(fn in RPC?RPC[fn]:{})})}
      const k=Object.keys(db).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?db[k]:[])})});
    const pg=await ctx.newPage();pg.setDefaultTimeout(5000);pg.errs=[];pg.on("pageerror",e=>pg.errs.push(e.message));
    await pg.addInitScript(t=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team",t)},String(db.tid||db.settings[0].id));
    await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1300);pg.ctx=ctx;return pg};
  const E=(pg,s)=>pg.evaluate(s=>window.__E(s),s);
  const login=(pg,uidv,role)=>E(pg,`AUTH.ready=true;S.session={access_token:"x",user:{id:"${uidv}",email:"t@x"}};S.mem={status:"onayli",role:"${role}",player_id:"${ids[4]}"};S.me="${ids[4]}";S.admin=${role==="yonetici"};render(true)`);
  const click=async(pg,sel)=>{const n=await pg.locator(sel).first();await n.click();await pg.waitForTimeout(350)};
  const ok=(c,m)=>{if(!c)fails.push(m)};
  const sheetOpen=pg=>pg.evaluate(()=>!!document.querySelector("#modal .sheet"));
  const T=async(name,fn)=>{try{await fn()}catch(e){fails.push(name+": "+e.message.split("\n").slice(0,14).join(" / "))}};

  const N=fn=>calls.filter(c=>c[0]===fn).length;
  const yon=async(pg,sub,ek)=>{await E(pg,`S.sheet=null;S.teams=null;S.view=null;${ek||""};S.tab="yonet";S.f.ysub="${sub}";S.f.ymid="";render(true)`);await pg.waitForTimeout(350)};

  // --- yönetici, kurulu takım ---
  const pg=await page(DB1);await login(pg,OWNER,"yonetici");

  await T("Sen kimsin penceresi",async()=>{await E(pg,`S.sheet={type:"me"};render(true)`);await pg.waitForTimeout(300);ok(await sheetOpen(pg),"Sen kimsin açılmadı");
    await click(pg,'#modal [data-act="close"]:visible');ok(!(await sheetOpen(pg)),"Sen kimsin Kapat ile kapanmadı")});

  await T("Ana: maç kartı",async()=>{await E(pg,"S.sheet=null;S.tab='mac';render(true)");await pg.waitForTimeout(400);
    const t=await pg.textContent("#view");ok(/Kırmızılar/.test(t)&&/Maviler/.test(t),"Ana'da maç kartı yok")});

  await T("Maç haftası: iptal onaylı",async()=>{await yon(pg,"mng");
    await click(pg,'[data-act="iptalAsk"]');const n0=N("admin_cancel_match");ok(await pg.locator('[data-act="iptalOk"]').count()===1,"iptal onayı sorulmadı");ok(N("admin_cancel_match")===n0,"onaysız iptal edildi");
    await click(pg,'[data-act="iptalOk"]');await pg.waitForTimeout(300);ok(N("admin_cancel_match")===n0+1,"iptal sunucuya gitmedi")});

  await T("Maç haftası: ertele",async()=>{const yeniGun=ymd(new Date(Date.now()+9*864e5));const ac=async()=>{await E(pg,`openMatch().state="takim";delete S.f["when_"+openMatch().id];S.f.whSor=null;S.f["mw_"+openMatch().id]=false`);await yon(pg,"mng");await click(pg,'[data-act="tog"][data-k^="mw_"]')};
    const gun=async()=>{await pg.fill('input[type="date"][data-bind^="when_"]',yeniGun);await pg.waitForTimeout(200)};
    // kadro açıklandı: önce sorar, Vazgeç hiçbir şey göndermez
    await ac();await gun();let n0=N("admin_move_match"),s0=N("admin_move_match_sifirla");await click(pg,'[data-act="setWhen"]');
    ok(await pg.locator('[data-act="whKal"]').count()===1&&await pg.locator('[data-act="whSif"]').count()===1,"kadro kalsın mı sorusu çıkmadı");ok(N("admin_move_match")===n0,"sormadan ertelendi");
    await click(pg,'[data-act="whVaz"]');ok(await pg.locator('[data-act="whKal"]').count()===0&&N("admin_move_match")===n0&&N("admin_move_match_sifirla")===s0,"Vazgeç çalışmadı");
    await click(pg,'[data-act="setWhen"]');await click(pg,'[data-act="whKal"]');await pg.waitForTimeout(300);ok(N("admin_move_match")===n0+1&&N("admin_move_match_sifirla")===s0,"Kadro Kalsın yanlış istek gönderdi");
    await ac();await gun();await click(pg,'[data-act="setWhen"]');await click(pg,'[data-act="whSif"]');await pg.waitForTimeout(300);ok(N("admin_move_match_sifirla")===s0+1&&N("admin_move_match")===n0+1,"Kadroyu Sıfırla yanlış istek gönderdi");
    ok((calls.filter(c=>c[0]==="admin_move_match_sifirla").pop()||["",""])[1].includes(yeniGun),"yeni tarih gitmedi");
    // kadro yokken sormaz
    await ac();await E(pg,'openMatch().state="kayit";render(true)');await pg.waitForTimeout(200);await gun();n0=N("admin_move_match");await click(pg,'[data-act="setWhen"]');await pg.waitForTimeout(300);ok(N("admin_move_match")===n0+1,"kadro yokken tarih doğrudan kaydedilmedi");await E(pg,'openMatch().state="takim";render(true)')});

  await T("Maç aç",async()=>{await yon(pg,"ac","window._M=S.matches;S.matches=S.matches.filter(x=>x.state==='bitti')");const n0=N("admin_create_match");await click(pg,'[data-act="createMatch"]');await pg.waitForTimeout(300);ok(N("admin_create_match")===n0+1,"maç açma sunucuya gitmedi");await E(pg,"S.matches=window._M;render(true)")});

  // 29 Aralık (Mihraç): dock, alttan açılan hiçbir pencerenin üstünde kalmaz
  await T("Dock pencerelerin altında",async()=>{const p3=await page({...DB1,players:DB1.players.map((p,i)=>i===12?{...p,yedek:true}:p)});await login(p3,OWNER,"yonetici");
    const ust=()=>p3.evaluate(()=>{const d=document.querySelector("#ynDockH .yn-dock");if(!d)return"yok";const r=d.getBoundingClientRect();return[[.15,.5],[.5,.5],[.85,.5]].some(([x,y])=>{const e=document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);return e&&e.closest("#ynDockH")})?"üstte":"altta"});
    let say=0;const bak=async ad=>{await p3.waitForTimeout(500);const a=await p3.evaluate(()=>!!document.querySelector(".yn-perde,.yw-perde,.yn-da-ort,.csel-x,.bu-pr,#modal .sheet"));if(!a)return;say++;const u=await ust();if(u==="üstte")fails.push("dock pencerenin üstünde: "+ad)};
    for(const [t,e] of [["mac",""],["lig",""],["gecmis",""],["sezon",""],["saha",""],["kupa",""],["kartlar",""]]){
      const git=async()=>{await E(p3,`S.sheet=null;S.view=null;S.pg=null;S.f={};${e}S.tab="${t}";render(true)`);await p3.waitForTimeout(300)};await git();
      const n=await p3.locator('#view [data-act="ynSecAc"]:visible').count();
      for(let i=0;i<n;i++){await git();const b=p3.locator('#view [data-act="ynSecAc"]:visible').nth(i);const v=await b.getAttribute("data-v");await b.click();await bak(t+" · "+v);await p3.keyboard.press("Escape")}
      if(t==="kartlar"){await git();await E(p3,"S.f.ynKf=1;render(true)");await bak(t+" · kadro işlemleri")}
      await git();await E(p3,`S.sheet={type:"player",id:"${ids[2]}"};render(true)`);await bak(t+" · oyuncu kartı")}
    ok(say>=8,"dock denemesinde pencere açılmadı: "+say);if(process.env.DOCKV)console.log("dock penceresi",say);await p3.ctx.close()});
  // 30 Aralık (Mihraç): Tahmin'de kesilen metin olmaz (uzun takım adı ve uzun seçimlerle, 390 ve 360 genişlik)
  await T("Tahmin: kesilen metin yok",async()=>{const a="Abdullah’ın Takımı",z="Nurullah’ın Takımı",oy=ids.map((p,i)=>({p,side:i<7?"A":"B",r:"OS",x:false,o:[["g2","2+ gol",1.69],["g3","3+ gol",4.45],["a1","Asist yapar",1.26],["g5","5+ gol",42.56],["top","Maçın golcüsü",8.28],["motm","Maçın adamı",6.8]].map(([k,l,odd])=>({k:k+":"+p,l,odd}))}));
    const O=L=>L.map(x=>{const[l,s,odd]=x.split("|");return{l,s,odd:+odd}});const bd={ok:true,open:true,closes:null,skor:{},players:oy,sum:{bal:5600,open:0,won:0},markets:[{k:"sonuc",t:"Maç sonucu",o:O([a+"|1|2.02","Berabere|X|7.95",z+"|2|2.15"])},{k:"hnd",t:"Handikap",o:O([a+" -1,5|am15|2.67",z+" +1,5|bp15|1.4",a+" +1,5|ap15|1.35",z+" -1,5|bm15|2.89",a+" -2,5|am25|3.76",z+" +2,5|bp25|1.22",a+" +2,5|ap25|1.18",z+" -2,5|bm25|4.13"])},{k:"t125",t:"Toplam gol 12,5",o:O(["Alt|alt|1.64","Üst|ust|2.1"])},{k:"ta55",t:a+" golü 5,5",o:O(["Alt|alt|2.16","Üst|ust|1.6"])},{k:"iki6",t:"İki takım da 6+ gol atar",o:O(["Var|var|2.89","Yok|yok|1.35"])},{k:"fark",t:"Fark",o:O(["Berabere|0|7.95","1–2 fark|12|2.21","3–4 fark|34|3.35","5+ fark|5|4.77"])}]};
    const lg=[["sonuc","1","Maç sonucu · "+a,2.02],["am15","am15","Handikap · "+a+" -1,5",2.67],["iki6","var","İki takım da 6+ gol atar · Var",2.89]].map(([k,s,l,odd])=>({k,s,l,odd,z:"acik"}));
    const D={...DB1,matches:DB1.matches.map((m,i)=>i?m:{...m,name_a:a,name_b:z})};RPC.bet_board=bd;const kup=(id,p,legs)=>({id,p,m:DB1.matches[0].id,d:DB1.matches[0].date,odd:15.6,st:500,z:"acik",py:0,at:new Date().toISOString(),sa:null,sb:null,legs,re:{},c:0});RPC.bet_list={ok:true,rows:[kup("k1",ids[4],lg),kup("k2",ids[4],[lg[1]])],sum:{}};RPC.bet_feed={ok:true,rows:[kup("k3",ids[2],lg)]};
    for(const w of[390,360]){const p=await page(D,w);await login(p,uid(77),"uye");await E(p,"S.mem.noage=false;S.mem.minor=false;0");
      const kes=async ad=>{await p.waitForTimeout(450);const k=await p.evaluate(()=>{const R=[...document.querySelectorAll("#view *")].filter(e=>e.childElementCount<4&&e.textContent.trim()&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=="visible"&&getComputedStyle(e).textOverflow==="ellipsis").map(e=>e.textContent.trim().slice(0,40));const T=[...document.querySelectorAll(".yn-od small,.yn-t2k small,.yn-skt small,.yn-hnd-t")].filter(e=>{const b=(e.closest("button")||e.parentElement).getBoundingClientRect(),q=e.getBoundingClientRect();return q.width&&(q.left<b.left-1||q.right>b.right+1||q.top<b.top-1||q.bottom>b.bottom+1)}).map(e=>"taşan "+e.textContent.trim().slice(0,40));return[...new Set([...R,...T])]});ok(!k.length,w+" "+ad+": "+k.join(" | "))};
      await E(p,'S.tab="mac";render(true)');await kes("Ana");await E(p,'S.tab="iddia";S.f.bt="oyna";S.f.btum=1;S.f.bdk="mac";render(true)');await p.waitForTimeout(500);ok(await p.locator(".yn-hnd .yn-od").count()===8,w+" handikap 8 seçenek değil: "+await p.locator(".yn-hnd .yn-od").count());await kes("Maç");
      await click(p,".yn-hnd .yn-od");ok(await E(p,"BET.slip.length===1&&BET.slip[0].l")==="Handikap · "+a+" -2,5","handikap seçimi yanlış: "+await E(p,"JSON.stringify(BET.slip)"));await kes("seçim");
      // B · Alttan açılan seçimler (30 Aralık, Mihraç): ince çubukta sayı ve oran, Devam'da liste, tutar, kazanç
      const cx=await p.evaluate(()=>{const q=document.querySelector(".yn-t2ince").getBoundingClientRect();return[q.height,q.bottom<=innerHeight]});ok(cx[0]<=76&&cx[1],w+" seçim çubuğu ince değil: "+cx);if(process.env.KSS)await p.screenshot({path:`/tmp/ts${w}_0.png`});
      await E(p,'BET.slip.push({k:"ta55",s:"alt",l:"'+a+' golü 5,5 · Alt",odd:2.16},{k:"iki6",s:"var",l:"İki takım da 6+ gol atar · Var",odd:2.89});render(true)');await click(p,".yn-t2ince .yn-tbg");await p.waitForTimeout(500);ok(await p.locator(".yn-tsc-l li").count()===3,w+" pencerede 3 seçim yok");await kes("seçimler penceresi");
      ok(await p.locator(".yn-tsc-g").isDisabled(),"tutar yokken Tahmin Yap açık");await click(p,'.yn-tsc [data-act="betAmt"][data-v="500"]');ok(await p.locator(".yn-tsc-g").isEnabled()&&/\d/.test(await p.locator("#betWin").innerText()),"tutar seçilince kazanç yazmadı");if(process.env.KSS)await p.screenshot({path:`/tmp/ts${w}_1.png`});
      await p.locator("#betAmt").fill("250");ok(await E(p,"+BET.amt")===250&&await p.locator("#betWin").innerText()===await E(p,"fJ(Math.round(250*betOdd()))"),"yazılan tutarda kazanç yanlış");
      await click(p,".yn-tsc-l li:nth-child(1) button");ok(await p.locator(".yn-tsc-l li").count()===2,"seçim çıkarılamadı");await p.keyboard.press("Escape");await p.waitForTimeout(350);
      await E(p,"S.f.tbAc=1;render(true)");for(let i=0;i<2;i++){await click(p,".yn-tsc-l li:nth-child(1) button")}ok(await p.locator(".yn-tsc,.yn-t2ince").count()===0&&!await E(p,"S.f.tbAc"),"son seçim çıkınca pencere kapanmadı");
      await E(p,'BET.slip=[];S.f.bdk="oy";render(true)');await kes("Oyuncular");for(const t of["kupon","herkes","sira"]){await E(p,`S.f.bt="${t}";render(true)`);await p.waitForTimeout(300);await kes(t)}
      ok(!p.errs.length,"sayfa hatası: "+p.errs[0]);if(process.env.KSS)await(async()=>{let n=0;for(const c of['S.tab="mac"','S.tab="iddia";S.f.bt="oyna";S.f.btum=1;S.f.bdk="mac"','S.f.bdk="oy"','S.f.bt="kupon"','S.f.bt="herkes"']){await E(p,c+";render(true)");await p.waitForTimeout(500);await p.screenshot({path:`/tmp/th${w}_${n++}.png`,fullPage:true})}})();await p.ctx.close()}for(const k of["bet_board","bet_list","bet_feed"])delete RPC[k]});
  // 30 Aralık (Mihraç): bir olay uygulamada ve paylaşımda aynı renktedir (PVR.go/as/kl/df/du = --k-*); İstatistik, profil, maç, skor girişi, rozet, tören ve posterler buradan beslenir
  await T("Olay renkleri tek yerden",async()=>{const p=await page(DB1);await login(p,OWNER,"yonetici");
    const R=await E(p,"({gol:PVR.go,asist:PVR.as,kl:PVR.kl,df:PVR.df,du:PVR.du})"),rg=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)).join(" ");
    for(const k in R)ok(await p.evaluate(k=>getComputedStyle(document.documentElement).getPropertyValue("--k-"+k).trim(),k)===rg(R[k]),"--k-"+k+" app.js ile aynı değil");ok(new Set([...Object.values(R),...await E(p,"[PVR.a,PVR.al,PVR.sk,PVR.n,PVR.r]")]).size===10,"iki konu aynı renkte");
    for(const [k,z] of [["gol","gol"],["asist","asist"],["kl","kl"],["df","df"]]){const t=await p.evaluate(z=>{const d=document.createElement("div");d.className="stv zt zt-"+z;document.body.append(d);const v=getComputedStyle(d).getPropertyValue("--r").trim();d.remove();return v},z);ok(t.replace(/ /g,"")===rg(R[k]).replace(/ /g,","),"törende "+k+" rengi farklı: "+t)}
    ok(await E(p,"RZR[RZL.find(d=>d.k==='pasor').r]===PVR.as&&RZR[RZL.find(d=>d.k==='golavci').r]===PVR.go&&PV_MK.KL[1]===PVR.kl&&PV_MK.DF[1]===PVR.df&&PV_MK.OS[1]===PVR.as&&PV_MK.FV[1]===PVR.go&&PV_TRN[3][4]==='go'&&PV_TRN[4][4]==='as'"),"rozet ya da ödül posteri farklı renkte");
    await E(p,'S.sheet=null;S.view=null;S.f={};S.tab="sezon";render(true)');await p.waitForTimeout(300);const kt=await p.evaluate(()=>[...document.querySelectorAll("#view .yn-ktg .yn-kt")].map(e=>getComputedStyle(e,"::before").getPropertyValue("--ys").trim()));ok(kt[0]===rg(R.gol)&&kt[1]===rg(R.asist)&&kt[2]!==kt[0]&&kt[2]!==kt[1],"İstatistik kutuları: "+kt);ok(!p.errs.length,"sayfa hatası: "+p.errs[0]);await p.ctx.close()});
  // 1 Ocak (ürün psikolojisi): oyda hiçbir seçenek seçilmeden öne çıkmaz; Ana'da tek dolu düğme; teklifte ve tahminde gerçek kalan süre; oylama kapanış ekranıyla biter
  await T("Tahmin Hepsi: haftalık puanla sıralanır, puan yoksa net sikke",async()=>{const p=await page(DB1);await login(p,OWNER,"yonetici");
    const kur=pu=>E(p,`(()=>{const L=S.players.slice(0,4).map(x=>x.id);BET.tbl={ok:true,cur:1,season:1,wk:"2030-01-07",rows:[{p:L[0],net:56000,won:1,n:2,open:0,best:0},{p:L[1],net:-500,won:5,n:9,open:0,best:0},{p:L[2],net:-900,won:2,n:6,open:0,best:0},{p:L[3],net:-100,won:1,n:3,open:0,best:0}],wrows:[],wins:[]${pu?',puan:[{p:L[0],pu:5,h:1},{p:L[1],pu:11,h:4},{p:L[2],pu:7,h:3},{p:L[3],pu:7,h:3}]':''}};BET.at=BET.at||{};BET.at.tbl=Date.now();S.sheet=null;S.tab="iddia";S.f.bt="sira";S.f.brs="sezon";S.f.betOpen="";render(true);return L.map(id=>shortName(nameOf(id)))})()`);
    const oku=()=>p.evaluate(()=>({pod:[...document.querySelectorAll(".yt-pod .yk3-pk")].map(e=>[e.querySelector("small").innerText.replace(/\D/g,""),e.querySelector("b").innerText.trim(),e.querySelector(".yn-kt-n").innerText.trim(),e.querySelector(".yt-pa").innerText.trim()].join("|")).sort(),sat:[...document.querySelectorAll(".yt-sr")].map(e=>e.querySelector(".yk2-ky b").innerText.trim().replace(/ · sen$/,"")+"|"+e.querySelector(".yt-v").innerText.trim())}));
    let N=await kur(true);await p.waitForTimeout(400);let d=await oku();
    ok(d.pod.join()===["1|11|"+N[1]+"|puan · 4 hafta","2|7|"+N[3]+"|puan · 3 hafta","3|7|"+N[2]+"|puan · 3 hafta"].join(),"puanlı podyum yanlış: "+JSON.stringify(d));
    ok(d.sat.join()===N[0]+"|5","puanlı 4. satır yanlış: "+JSON.stringify(d.sat));
    N=await kur(false);await p.waitForTimeout(400);d=await oku();
    ok(d.pod[0]==="1|+56.000|"+N[0]+"|1/2 tuttu","puan gelmeyince net sikkeye dönmedi: "+JSON.stringify(d));
    if(p.errs.length)fails.push("JS hatası (tahmin hepsi): "+p.errs.join(" | "));await p.ctx.close()});
  await T("Tarafsız oy, tek dolu düğme, kalan süre, oylama bitişi",async()=>{const p=await page(DB1);await login(p,OWNER,"yonetici");
    const me=await E(p,"myPid()"),M=DB1.matches.find(m=>m.state==="bitti").id;
    await E(p,`S.sheet=null;S.f.vt={voter:"${me}",v:{},i:0};S.sheet={type:"vote",mid:"${M}"};render(true)`);await p.waitForTimeout(400);const zm=()=>p.evaluate(()=>[...document.querySelectorAll(".yn-oyd button")].map(b=>getComputedStyle(b).backgroundColor));
    const a=await zm();ok(a.length===4&&new Set(a).size===1,"seçilmeden öne çıkan oy düğmesi: "+a);
    await E(p,`S.f.vt=null;S.vst["${M}"]={ok:true,n:9,voters:[],t:Date.now()};S.sheet={type:"oybitti",mid:"${M}",mo:"${ids[1]}",fy:"${ids[2]}"};render(true)`);await p.waitForTimeout(400);const o=await p.evaluate(()=>document.querySelector(".yn-ob").innerText);ok(/Oyun Alındı/.test(o)&&/9 \/ \d+ oy/.test(o)&&/FİYASKO/.test(o)&&!/GOLÜ/.test(o),"kapanış: "+o);await click(p,".yn-ob .yn-buyuk");ok(!await E(p,"S.sheet"),"kapanış kapanmadı");
    await E(p,`{const m=openMatch();m.state="takim";m.date=ymd(new Date(Date.now()+3*864e5));const u=myPid();if(!plAll(m).includes(u))m.team_a=[u,...m.team_a.slice(1)];const r=plAll(m).find(x=>x!==u);DU.at=Date.now();DU.rows=[{id:1,m:m.id,a:r,b:u,k:"gol",s:"bekliyor",e:Date.now()+9.5*36e5}]}S.tab="mac";render(true)`);await p.waitForTimeout(400);
    const y=await p.evaluate(()=>{const g=e=>getComputedStyle(e).backgroundColor;return{t:document.querySelector(".yn-ss").innerText,d:[...document.querySelectorAll(".yn-ss-d,.yn-ss-sd,.yn-m3d,.yn-trk button:not(.yn-trk-x)")].filter(e=>/^rgb\(/.test(g(e))).length}});ok(/9 saat kaldı/.test(y.t),"düelloda kalan süre yok: "+y.t);ok(y.d===1,"Ana'da dolu düğme sayısı: "+y.d);
    await E(p,'S.pg={type:"duello",mid:openMatch().id};S.tab="oyun";render(true)');await p.waitForTimeout(300);ok(/9 SAAT KALDI/.test(await p.evaluate(()=>document.querySelector(".yn-sira").innerText)),"Düello'da kalan süre yok");
    ok(!p.errs.length,"sayfa hatası: "+p.errs[0]);await p.ctx.close()});
  // 31 Aralık (Mihraç, "renk bütünlüğü sağlanmamış"): her bölümün vurgusu, açık tahminin ışığı ve etiketi dahil, kendi konusunun renginde (ynKonu)
  await T("Bölüm renkleri",async()=>{const L=ids.slice(0,1).map(p=>({p,rows:["acik","kazandi","kaybetti"].map((z,i)=>({id:"k"+i,p,m:DB1.matches[0].id,d:"2030-01-07",z,st:100,odd:2,py:z==="kazandi"?200:0,legs:[{l:"Toplam gol 12,5 · Üst",odd:2}],lk:0,cm:0}))}))[0];
    const p=await page(DB1);await login(p,OWNER,"yonetici");const an=q=>p.evaluate(q=>getComputedStyle(document.querySelector(q)).getPropertyValue("--yn-ana").trim(),q);const git=async c=>{await E(p,'S.sheet=null;S.view=null;S.pg=null;S.f={};'+c+';render(true)');await p.waitForTimeout(250)};
    for(const [c,r] of [['S.tab="lig"',"#8F8BFF"],['S.tab="kupa"',"#FFC75C"],['S.tab="iddia"',"#7BE0B0"],['S.tab="kartlar"',"#C9CCFF"],['S.tab="yonet"',"#FF8A5C"]]){await git(c);ok(await an("#view .yn")===r,c+" rengi: "+await an("#view .yn"))}
    await git('S.tab="oyun";S.pg={type:"duello",mid:openMatch().id}');ok(await an("#view .yn")==="#4FD8E0","Düello rengi: "+await an("#view .yn"));
    await git('S.tab="iddia";S.sheet={type:"player",id:S.players[0].id}');ok(await an("#modal .yn")==="#C9CCFF"&&await an("#view .yn")==="#7BE0B0","oyuncu penceresi: "+await an("#modal .yn"));
    await git('S.tab="iddia";S.f.bt="kupon"');const K=await E(p,`(()=>{const L=${JSON.stringify(L.rows)};const d=document.createElement("div");d.className="yn yt";d.innerHTML=L.map(b=>ytKupon(b,true,false)).join("");document.querySelector("#view").append(d);const g=getComputedStyle,r=[...d.querySelectorAll(".yt-ku")].map(e=>[e.className.match(/yt-ku-(acik|bek|kazandi|kaybetti)/)[1],g(e,"::before").getPropertyValue("--ys").trim(),g(e.querySelector(".yt-et")).color,g(e.querySelector(".yt-et")).backgroundColor]);d.remove();return r})()`);
    ok(K.length===3&&K.every(k=>k[1]===(k[0]==="kaybetti"?"255 107 107":"123 224 176")),"tahmin kartı ışığı: "+JSON.stringify(K));ok(/123, 224, 176/.test(K[0][2]),"AÇIK etiketi yeşil değil: "+K[0]);ok(!p.errs.length,"sayfa hatası: "+p.errs[0]);await p.ctx.close()});
  // 30 Aralık (Mihraç): kadro değişince oyuncu yeni takımının odasına geçer; eski odanın sözü ve yarım yazısı kalmaz
  await T("Oda: takım değişince oda değişir",async()=>{const od=(sd,b)=>({ok:true,open:true,side:sd,cap:false,guest:false,guests:[],pin:null,marks:{},tasks:[],notes:{},rd:{},mute:false,ty:[],msgs:[{id:sd==="A"?5:4,p:ids[sd==="A"?1:8],k:"msg",b,t:new Date().toISOString(),up:0,dn:0}]});const eski=RPC.room_get;
    RPC.room_get=od("A","eski söz");const p=await page(DB1);await login(p,uid(77),"uye");const M=await E(p,"openMatch().id");await E(p,`S.sheet={type:"oda",mid:"${M}",tab:"sohbet"};render(true);odaLoad("${M}",true)`);await p.waitForTimeout(700);const y=()=>p.evaluate(()=>document.querySelector(".oda").innerText);ok(/eski söz/.test(await y()),"oda açılmadı");
    await p.locator("#odaTxt").fill("yarım");RPC.room_get=od("B","yeni söz");await E(p,`odaLoad("${M}",true)`);await p.waitForTimeout(700);const z=await y();ok(/yeni söz/.test(z)&&!/eski söz/.test(z)&&await p.locator("#odaTxt").inputValue()===""&&await E(p,"S.sheet.sd")==="B","oda yeni takıma geçmedi: "+z);ok(!p.errs.length,"sayfa hatası: "+p.errs[0]);await p.ctx.close();if(eski)RPC.room_get=eski;else delete RPC.room_get});
  // 30 Aralık (Mihraç): sistem yalnız taslak kurar; yönetici görür, düzenler, açıklar. Üyenin telefonu taslağı hiç istemez
  await T("Taslak kadro",async()=>{const m0=DB1.matches[0];const D={...DB1,matches:DB1.matches.map((m,i)=>i?m:{...m,date:ymd(new Date(Date.now()+5*864e5)),state:"kayit",kadro_oto:true,kadro_sis:null,kadro_zaman:null,team_a:[],team_b:[],lineup_a:[],lineup_b:[],pos_a:[],pos_b:[],cap_a:null,cap_b:null,rsvp:Object.fromEntries(ids.map(i=>[i,"g"]))})};
    const d=await (async()=>{const q=await page(D);await login(q,OWNER,"yonetici");const x=await E(q,"JSON.parse(JSON.stringify(kdPaket(openMatch())))");await q.ctx.close();return x})();
    RPC.admin_taslak_al={ok:true,data:d,yol:"sistem"};RPC.admin_taslak_kaydet={ok:true};RPC.admin_taslak_acikla={ok:true};
    const u0=N("admin_taslak_al"),u=await page(D);await login(u,uid(77),"uye");await u.waitForTimeout(600);ok(N("admin_taslak_al")===u0,"üye taslağı istedi");const tx=await u.evaluate(()=>document.body.innerText);ok(/Kadro Bekleniyor/.test(tx)&&!/taslak/i.test(tx),"üye 'Kadro Bekleniyor' görmüyor ya da taslağı görüyor");
    await E(u,'S.tab="iddia";render(true)');await u.waitForTimeout(300);ok(/Kadrolar Açıklanınca Tahminler Açılır/.test(await u.evaluate(()=>document.body.innerText)),"Tahmin kapalı değil");ok(!u.errs.length,"üye sayfa hatası: "+u.errs[0]);await u.ctx.close();
    const q=await page(D);await login(q,OWNER,"yonetici");await q.waitForTimeout(700);ok(/Kadroları Açıkla/.test(await q.evaluate(()=>document.body.innerText)),"Ana'da Kadroları Açıkla işi yok");
    await yon(q,"mng");ok(await q.locator('[data-act="tasAc"]').count()===1&&await q.locator('[data-act="kdSis"]').count()===0,"Maç Ayarları'nda taslak kartı yok");
    await yon(q,"");await click(q,'[data-act="tasAc"]');ok(await q.locator('[data-act="tasKay"]').isDisabled(),"değişiklik yokken Kaydet açık");
    const say=()=>[N("admin_taslak_kaydet"),N("admin_taslak_acikla"),N("admin_publish_lineup")].join();const s0=say();
    await E(q,"{const t=S.teams,i=t.A.findIndex(x=>x!==t.ca&&x!==t.la[0]),j=t.B.findIndex(x=>x!==t.cb&&x!==t.lb[0]),a=t.A[i],b=t.B[j];t.A[i]=b;t.B[j]=a;t.la=t.la.map(x=>x===a?b:x);t.lb=t.lb.map(x=>x===b?a:x);render(true)}0");
    await click(q,'[data-act="cancelTeams"]');ok(await q.locator('[data-act="tasAt"]').count()===1,"kaydetmeden çıkarken sormadı");await click(q,'[data-act="tasKay"][data-v="cik"]');await q.waitForTimeout(900);ok(await E(q,"!S.teams"),"Kaydet ve Çık kapanmadı");
    const s1=say().split(",").map(Number),s=s0.split(",").map(Number);ok(s1[0]===s[0]+1&&s1[1]===s[1]&&s1[2]===s[2],"kaydetmek kadroyu açıkladı");
    // Kim Oynuyor değişirse önce sorar
    await yon(q,"kadro");await click(q,`[data-act="kdTog"][data-p="${ids[13]}"]`);const k0=N("admin_kadro_kaydet");await click(q,'.ana[data-act="kdKay"]');await q.waitForTimeout(300);ok(N("admin_kadro_kaydet")===k0&&/Taslak yeniden kurulacak/i.test(await q.evaluate(()=>document.body.innerText)),"taslak varken liste sormadan kaydedildi");await click(q,'[data-act="tasKdV"]');await E(q,"S.f.kdS=null;0");
    await yon(q,"");await click(q,'[data-act="tasAc"]');await click(q,'[data-act="tasSor"]');ok(await q.locator('.ts-p [data-act="tasAcikla"]').count()===1,"açıklama penceresi yok");await click(q,'[data-act="tasAcikla"]');await q.waitForTimeout(400);
    ok(N("admin_taslak_acikla")===s[1]+1&&await E(q,"!S.teams&&!S.tas"),"Açıkla çalışmadı");ok(!q.errs.length,"sayfa hatası: "+q.errs[0]);await q.ctx.close();for(const k of["admin_taslak_al","admin_taslak_kaydet"])delete RPC[k]});
  // alttan açılan pencere: az çekilince geri döner, çok çekilince kapanır, arkadaki yenileme çalışmaz; telefonun geri tuşu pencereyi kapatır
  await T("Pencere çekerek kapanır",async()=>{const p4=await page(DB1);await login(p4,OWNER,"yonetici");const ac=async()=>{await E(p4,'S.sheet=null;S.view=null;S.tab="kartlar";S.f.ynAc="";render(true)');await p4.click('[data-act="ynSecAc"][data-v="kmv"]');await p4.waitForSelector("#view .yn-panel .yn-tut");await p4.waitForTimeout(450)};
    const cek=px=>p4.evaluate(async px=>{const e=document.querySelector(".yn-panel .yn-tut"),r=e.getBoundingClientRect(),x=r.left+20,y=r.top+2;const t=(n,yy)=>{const o=new Touch({identifier:1,target:e,clientX:x,clientY:yy});e.dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:n==="touchend"?[]:[o],changedTouches:[o]}))};
      t("touchstart",y);for(let i=1;i<=10;i++){t("touchmove",y+px*i/10);await new Promise(r=>setTimeout(r,30))}const ptr=document.body.classList.contains("pulling");t("touchend",y+px);return ptr},px);
    const var_=()=>p4.evaluate(()=>[...document.querySelectorAll("#view .yn-panel")].filter(e=>!e.closest(".alt-iz")).length);
    await ac();ok(!await cek(40),"pencere çekilirken sayfa yenileme çalıştı");await p4.waitForTimeout(400);ok(await var_()===1,"az çekince pencere kapandı");await cek(260);await p4.waitForTimeout(450);ok(await var_()===0,"çok çekince pencere kapanmadı");
    await ac();await p4.evaluate(()=>dispatchEvent(new PopStateEvent("popstate")));await p4.waitForTimeout(400);ok(await var_()===0&&await E(p4,"S.tab")==="kartlar","geri tuşu pencereyi kapatmadı");ok(!p4.errs.length,"sayfa hatası: "+p4.errs[0]);await p4.ctx.close()});
  // 29 Aralık (Mihraç): kadro değişikliği tek yerden; yedek girince Bu Maçlık / Kalıcı sorulur, hepsi tek istekte gider
  await T("Kim oynuyor: tek yerden değişiklik",async()=>{const L=ids;const Y=uid(60),H=uid(61);const ek=[{...players[6],id:Y,name:"Barış Yedek",yedek:true},{...players[7],id:H,name:"Selim Yedek",yedek:true,status:{type:"sakat"}}];
    const D={...DB1,players:[...DB1.players,...ek],matches:DB1.matches.map((m,i)=>i?m:{...m,state:"kayit",team_a:[],team_b:[],lineup_a:[],lineup_b:[],rsvp:Object.fromEntries(L.map(i=>[i,"g"]))})};
    RPC.admin_kadro_kaydet={ok:true,n:14,kupa:1};const p2=await page(D);await login(p2,OWNER,"yonetici");const cup=await E(p2,"S.settings.cup=cupKura().cup");D.settings=[{...DB1.settings[0],cup}];
    const yedekte=()=>p2.evaluate(()=>[...document.querySelectorAll('#view [data-act="kdTog"][aria-checked="false"]')].map(b=>b.dataset.p));
    const son=()=>{const c=calls.filter(c=>c[0]==="admin_kadro_kaydet").pop();return c?JSON.parse(c[1]):null};const dok=async i=>click(p2,`[data-act="kdTog"][data-p="${i}"]`);
    await yon(p2,"kadro");ok((await yedekte()).join()===Y,"açılışta yedekler yanlış");
    const y0=await p2.evaluate(()=>document.querySelector(".yw-sec").getBoundingClientRect().top+scrollY);await dok(L[0]);ok((await yedekte()).includes(L[0]),"çıkarılan oyuncu Yedekler'e düşmedi");
    ok(Math.abs(await p2.evaluate(()=>document.querySelector(".yw-sec").getBoundingClientRect().top+scrollY)-y0)<1,"oyuncu çıkınca liste kaydı");
    await dok(Y);ok(!(await yedekte()).includes(Y),"eklenen oyuncu Yedekler'den çıkmadı");calls.length=0;
    await click(p2,'.ana[data-act="kdKay"]');ok(await p2.locator(".kdg-c").count()===1&&!son(),"yedek girince sorulmadı ya da sormadan kaydedildi");
    await click(p2,'.kdg [data-act="kdKay"]');await p2.waitForTimeout(300);let q=son();ok(q&&"p_pin"in q&&q.p_ids.length===14&&q.p_ids.includes(Y)&&!q.p_ids.includes(L[0])&&q.p_degis.length===0,"Bu Maçlık yanlış gitti: "+JSON.stringify(q));
    calls.length=0;await yon(p2,"kadro");await dok(L[1]);await dok(Y);await click(p2,'.ana[data-act="kdKay"]');await click(p2,'[data-act="kdKalici"][data-v="1"]');ok(await p2.locator(".kdg-h i.on").count()===3,"Kalıcı as kadro, kupa ve fikstürü göstermedi");
    await click(p2,'.kdg [data-act="kdKay"]');await p2.waitForTimeout(300);q=son();const d=q&&q.p_degis[0];ok(d&&d.y===Y&&d.e===L[1]&&/Barış/.test(d.ad)&&calls.filter(c=>/^admin_(set_yedek|cup_degis|set_roster)$/.test(c[0])).length===0,"Kalıcı tek istekte gitmedi: "+JSON.stringify(q));
    calls.length=0;await yon(p2,"kadro");await dok(L[2]);await click(p2,`[data-act="kdAl"][data-id="${H}"]`);await click(p2,'.ana[data-act="kdKay"]');await click(p2,'.kdg [data-act="kdKay"]');await p2.waitForTimeout(300);q=son();ok(q&&q.p_hazir.join()===H&&q.p_ids.includes(H),"Kadroya Al durumu Hazır yapmadı: "+JSON.stringify(q));
    // as/yedek ve oyuncu değiştirme başka ekranda yok
    await E(p2,'S.tab="kartlar";S.f.ynKf=1;render(true)');ok(await p2.locator('[data-act="sqMode"],[data-act="setSq"]').count()===0,"Oyuncular'da as/yedek seçimi kaldı");
    ok(!p2.errs.length,"sayfa hatası: "+p2.errs[0]);await p2.ctx.close()});
  // yönetici isteği p_pin olmadan giderse sunucu işlevi bulamaz (29 Aralık, kadro kaydetme hatası); admin_set_followable p_pin almaz
  for(const x of fs.readFileSync(path.join(__dirname,"..","app.js"),"utf8").matchAll(/\b(?:act|rpc)\("(admin_\w+)",\{([^}]*)/g))ok(x[1]==="admin_set_followable"||/p_pin/.test(x[2]),x[1]+" p_pin olmadan çağrılıyor");

  await T("Kadro: kur ve tek istekte kaydet",async()=>{await yon(pg,"kadro","const m=openMatch();m.state='kayit';m.rsvp={};S.players.slice(0,12).forEach(p=>m.rsvp[p.id]='g')");
    if(await pg.locator('[data-act="kdKur"]').count()===0){fails.push("Kadroyu kur düğmesi yok");return}
    await click(pg,'[data-act="kdKur"]');await pg.waitForTimeout(500);
    const ed=await E(pg,"!!S.teams");ok(ed,"kadro düzenleyici açılmadı");if(!ed)return;
    const ca=await E(pg,"S.teams.ca=S.teams.A[0];S.teams.cb=S.teams.B[0];render(true);S.teams.ca+'|'+S.teams.cb");await pg.waitForTimeout(200);RPC.admin_taslak_acikla={ok:true};const n0=N("admin_taslak_acikla"),k0=N("admin_publish_lineup");ok(await pg.locator('[data-act="saveTeams"]').count()===0,"açıklanmamış maçta eski Kaydet var");await click(pg,'[data-act="tasSor"]');await click(pg,'[data-act="tasAcikla"]');await pg.waitForTimeout(500);
    ok(N("admin_taslak_acikla")===n0+1&&N("admin_publish_lineup")===k0,"kadro tek istekte gitmedi");const c=calls.filter(c=>c[0]==="admin_taslak_acikla").pop();
    if(c){const d=JSON.parse(c[1]).p_data||{};ok(d.cap_a+"|"+d.cap_b===ca,"kaptanlar kadroyla gitmedi");ok(Array.isArray(d.team_a)&&Array.isArray(d.team_b)&&d.team_a.length&&d.team_b.length,"takımlar boş gitti")}});

  await T("Oyuncu ekle",async()=>{await yon(pg,"oyuncu");await click(pg,'[data-act="addSheet"]');await pg.waitForTimeout(300);ok(await sheetOpen(pg),"Oyuncu ekle açılmadı")});

  await T("Takım ayarları: davet linki",async()=>{await yon(pg,"takim");const tx=await pg.locator('[data-act="copy"]').evaluateAll(a=>a.map(x=>x.dataset.txt||""));
    ok(tx.some(u=>u.includes("?t=test&katil")),"davet linki takıma götürmüyor ("+tx.join(" | ").slice(0,120)+")")});

  await T("Kupa kurası onaylı",async()=>{await yon(pg,"kura","S.settings.season_len=2;S.settings.cup=null;compute()");ok(await E(pg,"curYr()")===2,"deneme verisi 2. sezona geçmedi");if(!await pg.locator('[data-act="cupKura"]').count()){fails.push("kura düğmesi yok");return}
    await click(pg,'[data-act="cupKura"]');ok(await E(pg,"S.f.cupKuraOk")===1,"kura onay sormadan çekildi")});

  await T("Kupa yalnız izlenir",async()=>{await E(pg,`S.sheet=null;S.settings.season_len=2;S.matches.find(m=>m.state!=="bitti").state="kayit";compute();{const L=S.players.filter(p=>!p.guest);const n=[1,2,3,4,5,6].map(i=>({id:"r1-"+i,r:1,a:{p:L[i*2-2].id},b:{p:L[i*2-1].id}}));const m=S.matches.find(m=>m.state!=="bitti");S.settings.cup={at:"x",season:curYr(),bye:"",res:{"r1-1":{mid:m.id,sa:"A"}},order:n.map(x=>x.id),nodes:n}}S.view=null;S.tab="kupa";S.f.kupaSek="";S.f.kupaTur="1";render(true)`);await pg.waitForTimeout(300);
    ok(await pg.locator('#view [data-act="cupErt"],#view [data-v="deg"],#view [data-act="cupHk"]').count()===0,"Kupa ekranında yönetici işi kaldı");
    await yon(pg,"mng");await click(pg,'[data-act="tog"]:has-text("Kupa Eşleşmesi")');ok(await pg.locator('[data-act="cupErt"]').count()===1,"Maç Ayarları'nda Ertele yok")});

  await T("Paylaş: şablon grupları",async()=>{await E(pg,`S.settings.cup=null;S.tab="mac";S.f.pv={k:"",mid:"",pid:"",sek:"tum"};S.sheet={type:"pm"};render(true)`);await pg.waitForTimeout(400);
    ok(await E(pg,`(()=>{const G=PV_G.flatMap(x=>x[1]);return PV_L.every(x=>x[0]==="haber2"||/^od/.test(x[0])||G.filter(k=>k===x[0]).length===1)})()`),"her şablon tam bir grupta değil");
    const h=await pg.locator("#modal h3.yn-et").count();ok(h>=3,"gruplar görünmüyor");await click(pg,'.yn-pp-hap [data-v="Maç Sonrası"]');ok(await pg.locator("#modal h3.yn-et").count()===0&&await pg.locator(".yn-pp-gi").count()>=2,"grup hapı süzmedi");await E(pg,"S.sheet=null;S.f.pv=null;render(true)")});

  await T("Ödül Töreni düğmeleri okunuyor",async()=>{await E(pg,`S.tab="lig";render(true);stSeason(1);S.story&&clearTimeout(S._stT)`);await pg.waitForTimeout(400);
    const L=await pg.evaluate(()=>[...document.querySelectorAll(".zst-d .zd")].map(e=>{const c=getComputedStyle(e),f=x=>x.match(/[\d.]+/g).slice(0,3).reduce((a,b)=>a+ +b,0);return Math.abs(f(c.color)-f(c.backgroundColor))}));ok(L.length&&L.every(x=>x>300),"tören düğmesi okunmuyor "+L.join(","));
    const Z=await E(pg,`(()=>{const o=[];S.story.P.forEach((q,i)=>{S.story.i=i;stDraw();clearTimeout(S._stT);const s=document.querySelector("#story .stpg"),d=document.querySelector("#story .zst-d"),l=s&&s.lastElementChild;o.push({oz:/zt-oz/.test(q.k),son:/zst-zemin/.test(q.k),ad:!!document.querySelector("#story .zt-ad"),foto:!!document.querySelector("#story .zt-f"),us:!!(l&&d&&l.getBoundingClientRect().bottom>d.getBoundingClientRect().top)})});return o})()`);
    ok(Z.length>2&&Z.slice(1).every(x=>x.oz?x.ad:x.son||x.ad&&x.foto)&&Z.filter(x=>x.oz).length===3,"tören sayfasında ödül kartı yok");ok(Z.every(x=>!x.us),"tören kartı düğmelerin altında kalıyor");await E(pg,"stClose()")});

  if(pg.errs.length)fails.push("JS hatası (yönetici): "+pg.errs.join(" | "));
  await pg.ctx.close();

  // --- giriş yapmamış ziyaretçi ---
  const pz=await page(DB1);
  await T("Giriş ekranı",async()=>{await E(pz,`AUTH.ready=true;S.session=null;S.mem=null;S.admin=false;S.me="";S.fol=false;S.sheet=null;S.tab="mac";S.viaLink=false;render(true)`);await pz.waitForTimeout(400);
    ok(await pz.locator('[data-act="oauth"]').count()>=1,"Google ile giriş düğmesi yok");ok(!/Test FC/i.test(await pz.locator("#view").innerText()),"giriş ekranında takım adı geçiyor");
    await click(pz,'[data-act="ygEposta"]');await pz.waitForTimeout(300);ok(await sheetOpen(pz),"e-posta ile giriş penceresi açılmadı");ok(!/Test FC/i.test(await pz.locator("#modal").innerText()),"giriş penceresinde takım adı geçiyor")});
  await T("Dock Lig, Kupa ve Oyuncular'da da var; menü oradan açılır, ev düğmesi Ana'ya döner",async()=>{await login(pz,OWNER,"yonetici");for(const t of ["lig","kupa","kartlar"]){await E(pz,`S.sheet=null;S.view=null;S.pg=null;S.tab="${t}";render(true)`);await pz.waitForTimeout(250);ok(await pz.locator("#ynDockH .yn-mid").count()===1,t+": dock yok")}
    ok(await pz.evaluate(()=>{const d=document.querySelector("#ynDockH .yn-dock"),b=getComputedStyle(d,"::before");return getComputedStyle(d).viewTransitionName==="yndock"&&/gradient/.test(b.backgroundImage)&&parseFloat(b.width)>=innerWidth&&b.opacity==="1"}),"dock gölgesi dock'la aynı katmanda değil: sayfa geçişinde geç gelir");
    await click(pz,'#ynDockH [data-act="herAc"]');await pz.waitForTimeout(500);await click(pz,'#ynHerH [data-tab="kartlar"]');await pz.waitForTimeout(400);ok(await pz.locator("#ynHerH .yn-her-k").count()===0,"aynı sayfaya basınca menü kapanmadı");
    await click(pz,'#ynDockH [data-act="herAc"]');await pz.waitForTimeout(500);await click(pz,'#ynHerH [data-tab="lig"]');await pz.waitForTimeout(600);ok(await E(pz,"S.tab")==="lig"&&await pz.locator("#ynHerH .yn-her-k").count()===0,"menüden Lig açılmadı");
    await click(pz,'#ynDockH [data-tab="mac"]');await pz.waitForTimeout(500);ok(await E(pz,"S.tab")==="mac","ev düğmesi Ana'ya dönmedi");await E(pz,`S.tab="iddia";render(true)`);await pz.waitForTimeout(250);ok(await pz.locator("#ynDockH .yn-mid").count()===0,"Tahmin'de dock göründü")});
  await T("Çıkış yapınca alt menü kalkar",async()=>{await login(pz,OWNER,"yonetici");await E(pz,`S.sheet=null;S.tab="mac";render(true)`);await pz.waitForTimeout(300);ok(await pz.locator("#ynDockH .yn-mid").count()===1,"Ana'da alt menü yok");
    await E(pz,`S.gate=true;S.settings.gate=true;S.session=null;S.mem=null;S.admin=false;S.me="";S.fol=false;S.tab="mac";render(true)`);await pz.waitForTimeout(300);ok(await pz.locator("#ynDockH .yn-mid").count()===0,"alt menü giriş ekranında kaldı")});
  if(pz.errs.length)fails.push("JS hatası (ziyaretçi): "+pz.errs.join(" | "));await pz.ctx.close();

  // --- açılır seçim ve mevki ödülü (25 Aralık) ---
  const pq=await page(DB1);await E(pq,`AUTH.ready=true;S.fol=false;S.session={access_token:"x",user:{id:"11111111-1111-1111-1111-111111111111",email:"a@x"}};S.mem={status:"onayli",role:"yonetici",player_id:S.players[0].id};S.admin=true`);
  await T("Saat listesi: ekranı kaplar, seçili saat görünür, seçim yazılır",async()=>{
    await E(pq,`{const m=openMatch()||S.matches[0];m.state="kayit";m.archived=false;m.date="2030-01-07";m.team_a=[];m.team_b=[];S.sheet=null;S.teams=null;S.tab="yonet";S.f.ysub="mng";S.f["mw_"+m.id]=true;render(true)}`);await pq.waitForTimeout(500);
    await pq.locator("select.tsel").first().click();await pq.waitForTimeout(700);
    const r=await pq.evaluate(()=>{const c=document.querySelector(".csel").getBoundingClientRect(),o=document.querySelector(".csel .yn-seclr.on"),b=o.querySelector("b").getBoundingClientRect(),k=document.querySelector(".csel .yn-sechk").getBoundingClientRect();return{l:c.left,r:innerWidth-c.right,bl:b.left,bt:b.top,bb:b.bottom,h:innerHeight,kt:k.top}});
    ok(Math.abs(r.l-r.r)<2&&r.l>=0,"saat listesi ortada değil: "+JSON.stringify(r));ok(r.bl>0&&r.bt>0&&r.bb<r.h,"seçili saat görünmüyor: "+JSON.stringify(r));ok(r.kt>0,"Kapat düğmesi görünmüyor");
    await pq.locator('.csel [data-v="20:30"]').click();await pq.waitForTimeout(500);ok(await pq.locator("select.tsel").first().inputValue()==="20:30","seçilen saat yazılmadı")});
  await T("Mevki ödülü: barajı geçen yoksa mevkinin en iyisi alır",async()=>{
    const r=await E(pq,`(()=>{const F=[1,2,3].map(i=>({id:"mv"+i,season:2,state:"bitti",date:"2030-02-0"+i})),L=S.players.filter(p=>!p.guest&&odulOk(p.id)),cift=L.flatMap((x,i)=>L.slice(i+1).filter(y=>cardGrp(x)===cardGrp(y)).map(y=>[x,y]))[0],a=cift[0].id,b=cift[1].id,eskiM=S.matches,eskiI=S.mInfo,eskiS=S.settings;
      const dene=(n,kapali,fa,fb)=>{const G=Array.from({length:n},(_,i)=>({...F[0],id:"mv"+i}));S.matches=G;S.mInfo={};G.forEach((m,i)=>{const pts={};if(i<fa)pts[a]={pts:20};if(i<fb)pts[b]={pts:50};S.mInfo[m.id]={pts}});S.settings={...eskiS,season_len:12,season_closed:kapali};const R=yelekRaceC(G),w=[];for(const k of ["KL","DF","OS","FV"]){const o=R[k].find(o=>ypAday(R,o));if(o)w.push(o.id)}return w};
      try{return{b,a,ayni:cardGrp(P(a))===cardGrp(P(b)),bitti:dene(3,2,3,2),suren:dene(3,1,3,2),baraj:dene(9,2,8,2)}}finally{S.matches=eskiM;S.mInfo=eskiI;S.settings=eskiS}})()`);
    ok(r.bitti.includes(r.b),"sezon bitti, barajı geçen yok, ödül boş kaldı: "+JSON.stringify(r));ok(r.ayni,"aynı mevkide iki oyuncu yok");ok(!r.bitti.includes(r.a),"en iyi yerine başkası aldı: "+JSON.stringify(r));
    ok(r.baraj.includes(r.a),"barajı geçen oyuncu ödülü alamadı: "+JSON.stringify(r));ok(!r.baraj.includes(r.b),"barajı geçen varken geçmeyen aldı: "+JSON.stringify(r))});
  await T("Şablonlar: kadro kurulmadan Maç Öncesi, sezon bitmeden Ödül Töreni soluk; sonra açılır",async()=>{
    const say=()=>pq.evaluate(()=>({bek:document.querySelectorAll("#modal .yn-pp-gi.bek").length,hap:[...document.querySelectorAll("#modal .yn-pp-gb .yn-pp-c")].map(e=>e.textContent.trim()).join("|"),kadro:!!document.querySelector('#modal .yn-pp-gi[data-act="pvAc"][data-k="kadro"]'),toren:document.querySelectorAll('#modal [data-act="pvAc"][data-k^="od"]').length}));
    await E(pq,`window.__ms=S.matches;window.__st=S.settings;{const m=openMatch()||S.matches[0];m.state="kayit";m.team_a=[];m.team_b=[]}S.settings={...S.settings,season_len:12,season_closed:0};compute();S.sheet={type:"pm"};S.f.pv={k:"",mid:"",pid:"",sek:"tum"};render(true)`);await pq.waitForTimeout(600);
    let r=await say();ok(r.hap==="Kadrolar Açıklanınca|Sezon Bitince"&&r.bek===17&&!r.kadro&&!r.toren,"bekleyen gruplar yanlış: "+JSON.stringify(r));
    await click(pq,'#modal .yn-pp-gi.bek');await pq.waitForTimeout(200);ok(await E(pq,`S.f.pv.k`)==="","soluk karta basınca şablon açıldı");
    await E(pq,`{const m=openMatch()||S.matches[0];const L=S.players.filter(p=>!p.guest).map(p=>p.id);m.state="takim";m.team_a=L.slice(0,7);m.team_b=L.slice(7,14)}S.settings={...S.settings,season_closed:1};compute();render(true)`);await pq.waitForTimeout(600);
    r=await say();ok(r.hap==="Yarışlar Yeni Sezonda"&&r.bek===6&&r.kadro&&r.toren>=5,"gruplar açılmadı: "+JSON.stringify(r));
    // 25 Ara (Mihraç): sezon sürerken mevki yarışları Lig'de tek tek; sezon bitince soluk, ödül posteri yalnız en alttaki grupta
    ok(await pq.evaluate(()=>[...document.querySelectorAll("#modal h3.yn-et")].pop().textContent)==="ÖDÜL TÖRENİ","ödüller en altta değil");
    {const y=await E(pq,`(()=>{const e=S.settings;const a=["FV","OS","DF","KL","golk","asistk"].filter(k=>pvVeri(k,{}));S.settings={...S.settings,season_closed:0,season_len:12};compute();const b=["FV","OS","DF","KL"].map(k=>pvVeri(k,{})).filter(Boolean);S.settings=e;compute();return{a:a.length,b:b.length,oz:b.some(d=>d.ozel)}})()`);ok(!y.a&&y.b>=1&&!y.oz,"mevki yarışı yanlış: "+JSON.stringify(y))}
    await click(pq,'#modal [data-act="pvAc"][data-k="od3"]');await pq.waitForTimeout(300);ok(/GOL KRALI/i.test(await pq.locator("#modal .yn-ub").innerText())&&await pq.locator("#pvCan").count()===1,"ödül paylaşımı açılmadı");
    await E(pq,`S.sheet=null;render(true);stSeason(sonYr(),"Gol kralı")`);await click(pq,'#story [data-act="stShare"]');await pq.waitForTimeout(300);ok(await E(pq,`!S.story&&S.f.pv.k==="od3"`),"törendeki Paylaş hareketli paylaşımı açmadı");
    await click(pq,'#modal .yn-ub [data-act="odulDon"]');await pq.waitForTimeout(300);ok(/GOL KRALI/i.test(await pq.locator("#story").innerText()),"geri, törendeki ödüle dönmedi");await click(pq,'#story [data-act="stX"]');await E(pq,`S.sheet={type:"pm"};S.f.pv={k:"",mid:"",pid:"",sek:"tum"};render(true)`);
    // kupa: sürerken kart soluk, bitince kazananla açılır
    await E(pq,`{const k=cupKura();S.settings={...S.settings,cup:{...k.cup,season:1}};compute();render(true)}`);await pq.waitForTimeout(500);
    ok(await pq.evaluate(()=>[...document.querySelectorAll("#modal .yn-pp-gi.bek")].map(e=>e.innerText.trim()+"/"+e.dataset.v).join().replace(/[^,]*\/Yeni Sezonda,?/g,""))==="Kupa Şampiyonu/Kupa Bitince,Süper Kupa Şampiyonu/Süper Kupa Bitince"||!(await E(pq,"!!pvTorenVar()")),"süren kupada kart yanlış");
    await E(pq,`{const c=S.settings.cup;for(let i=0;i<5;i++)c.order.forEach(id=>{if(!cupWinK(c,id))c.res[id]={hk:"a"}});compute();render(true)}`);await pq.waitForTimeout(500);ok(await E(pq,"!!cupWin(S.settings.cup,'f')"),"deneme kupası bitmedi");
    await click(pq,'#modal [data-act="pvAc"][data-k="od1"]');await pq.waitForTimeout(300);ok(/KUPA ŞAMPİYONU/i.test(await pq.locator("#modal .yn-ub").innerText()),"kupa şampiyonu paylaşımı açılmadı");
    await E(pq,`S.f.pv={k:"",mid:"",pid:"",sek:"tum"};render(true)`);await pq.waitForTimeout(300);ok(await pq.evaluate(()=>[...document.querySelectorAll("#modal .yn-pp-gi.bek")].map(e=>e.innerText.trim()+"/"+e.dataset.v).join().replace(/[^,]*\/Yeni Sezonda,?/g,""))==="Süper Kupa Şampiyonu/Süper Kupa Bitince","Süper Kupa kartı beklemiyor");
    await E(pq,`{const c=S.settings.cup,L=S.players;c.sup={1:{a:L[0].id,b:L[1].id,sk:[3,5],pen:"",w:L[1].id,l:L[0].id,date:"2026-12-20",time:"21:00"}};render(true)}`);await click(pq,'#modal [data-act="pvAc"][data-k="od10"]');await pq.waitForTimeout(300);
    const sv=await E(pq,`(()=>{const a=pvOdVeri(10),b=pvOdVeri(0);return{v:a.v,w:a.id===S.players[1].id,l:a.ark[0].id===S.players[0].id,n:b.ark.length,p:b.ark.map(x=>x.v).join()}})()`);ok(sv.v==="5–3"&&sv.w&&sv.l&&sv.n===2&&/^\d+ puan,\d+ puan$/.test(sv.p),"Süper Kupa ya da 2. ve 3. yanlış: "+JSON.stringify(sv));await E(pq,`S.settings=window.__st;S.sheet=null;compute();render(true)`)});
  await T("Plan: maç uzak olsa da bütün akış görünür, bildirim planı değişmez",async()=>{
    const r=await E(pq,`(()=>{const m=openMatch()||S.matches[0],e={...m};const D=new Date();D.setDate(D.getDate()+20);m.date=D.getFullYear()+"-"+String(D.getMonth()+1).padStart(2,"0")+"-"+String(D.getDate()).padStart(2,"0");m.state="kayit";m.team_a=[];m.team_b=[];compute();
      try{return{uzak:pvPlan(true).map(x=>x.k),bil:pvPlan().filter(x=>x.f.mid===m.id).length,h:pvPlanHtml(pvPlan(true),[]).includes("Planlı Paylaşım Yok")}}finally{Object.assign(m,e);compute()}})()`);
    ok(["kadro","kafa","afis","kimkaz","skor","motm","fiy","totw","golanket","kareler","hgolvid"].every(k=>r.uzak.includes(k))&&!r.h,"planda eksik: "+JSON.stringify(r));ok(r.bil===0,"uzak maç bildirim planına girdi: "+r.bil)});
  if(pq.errs.length)fails.push("JS hatası (seçim): "+pq.errs.join(" | "));await pq.ctx.close();

  // --- takipçi ---
  const p3=await page(DB1);await E(p3,`AUTH.ready=true;S.session={access_token:"x",user:{id:"22222222-2222-2222-2222-222222222222",email:"f@x"}};S.mem={status:"yok"};S.fol=true;S.tab="mac";render(true)`);
  await T("Takip modu: katıl çağrısı",async()=>{await p3.waitForTimeout(400);ok(await p3.locator('#view [data-act="folKatil"]').count()===1,"takipçi Ana'da katıl çağrısı yok");
    ok(await E(p3,"S.admin")===false,"takipçi yönetici görünüyor")});
  await T("Hesabımı sil",async()=>{await E(p3,`S.sheet=null;S.tab="takimlar";render(true)`);await p3.waitForTimeout(300);await click(p3,'[data-act="delAcc"]');await p3.waitForTimeout(300);
    ok(await p3.locator('#modal [data-act="delAccGo"]').count()===1,"hesap silme penceresi açılmadı");const n0=N("delete_my_account");await click(p3,'#modal [data-act="delAccGo"]');await p3.waitForTimeout(300);
    ok(N("delete_my_account")===n0,"SİL yazılmadan hesap silme isteği gitti")});
  if(p3.errs.length)fails.push("JS hatası (takipçi): "+p3.errs.join(" | "));await p3.ctx.close();

  // --- katılım: kart seç, istek gönder ---
  const p4=await page(DB1);RPC.vitrin={players:players.map(p=>({id:p.id,n:p.name}))};RPC.request_join={ok:true};RPC.my_membership={status:"yok"};
  await E(p4,`LS.set("y_int","katil");AUTH.ready=true;S.session={access_token:"x",user:{id:"33333333-3333-3333-3333-333333333333",email:"k@x"}};S.mem={status:"yok"};S.fol=false;S.viaLink=true;S.vit=undefined;render(true)`);
  await T("Katılım akışı",async()=>{await p4.waitForTimeout(700);ok(await p4.locator("#clQ").count()===1,"katılma ekranı açılmadı");
    const jr=p4.locator('[data-act="joinReq"]');ok(await jr.count()===1&&await jr.isDisabled(),"kart seçmeden gönder açık");
    await p4.fill("#clQ","Cem");await p4.waitForTimeout(200);const n=await p4.locator('[data-act="pick"]:visible').count();ok(n===1,"arama süzmedi ("+n+")");
    await click(p4,'[data-act="pick"]:visible');await click(p4,'[data-act="joinReq"]');await p4.waitForTimeout(300);ok(calls.some(c=>c[0]==="request_join"&&/p_player/.test(c[1])),"katılma isteği gitmedi")});
  if(p4.errs.length)fails.push("JS hatası (katılım): "+p4.errs.join(" | "));await p4.ctx.close();

  await b.close();srv.close();
  if(fails.length){console.log("HATA\n- "+fails.join("\n- "));process.exit(1)}console.log("Tamam: akış testlerinin hepsi geçti.");
})().catch(e=>{console.error(e);process.exit(1)});
