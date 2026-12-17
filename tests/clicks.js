// Yelek tıklama testleri: ana akışlar gerçekten çalışıyor mu?
// Çalıştır: node tests/clicks.js   (Playwright gerekli)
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
    const pg=await ctx.newPage();pg.errs=[];pg.on("pageerror",e=>pg.errs.push(e.message));
    await pg.addInitScript(t=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team",t)},String(db.tid||db.settings[0].id));
    await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1300);pg.ctx=ctx;return pg};
  const E=(pg,s)=>pg.evaluate(s=>window.__E(s),s);
  const login=(pg,uidv,role)=>E(pg,`AUTH.ready=true;S.session={access_token:"x",user:{id:"${uidv}",email:"t@x"}};S.mem={status:"onayli",role:"${role}",player_id:"${ids[4]}"};S.me="${ids[4]}";S.admin=${role==="yonetici"};render(true)`);
  const click=async(pg,sel)=>{const n=await pg.locator(sel).first();await n.click();await pg.waitForTimeout(350)};
  const ok=(c,m)=>{if(!c)fails.push(m)};
  const sheetOpen=pg=>pg.evaluate(()=>!!document.querySelector("#modal .sheet"));
  const T=async(name,fn)=>{try{await fn()}catch(e){fails.push(name+": "+e.message.split("\n").slice(0,14).join(" / "))}};

  // --- yönetici, kurulu takım ---
  const pg=await page(DB1);await login(pg,OWNER,"yonetici");

  await T("Sen kimsin penceresi",async()=>{await E(pg,`S.sheet={type:"me"};render(true)`);await pg.waitForTimeout(300);ok(await sheetOpen(pg),"Sen kimsin açılmadı");
    await click(pg,'#modal .ch [data-act="close"]');ok(!(await sheetOpen(pg)),"Sen kimsin Kapat ile kapanmadı");
    await E(pg,`S.sheet={type:"me"};render(true)`);await pg.waitForTimeout(300);await click(pg,'#modal .grab');ok(!(await sheetOpen(pg)),"Tutamaca dokununca kapanmadı")});

  await T("Oyuncu · haftalık özet",async()=>{
    await E(pg,"S.tab='mac';S.sheet=null;S.view=null;render(true)");
    ok(await pg.locator('.wkStats .wkCard').isVisible(),"kişisel özet yok");
    ok(!await pg.locator('#navIn [data-tab="ben"]').count(),"Ben iki kez gösterildi");
    ok(await pg.locator('#meBtn').isVisible(),"profil düğmesi görünmüyor");
    await click(pg,'#meBtn');
    ok(await E(pg,"S.tab==='ben'"),"profil Ben sayfasına gitmedi");
    await click(pg,'.nav [data-tab="mac"]');
    await click(pg,'.wkCard');
    ok(await E(pg,"S.sheet?.type==='player'&&S.sheet.id===myPid()"),"kart yanlış oyuncuyu açtı");
    await E(pg,"S.sheet=null;S.yr='all';render(true)");
    await click(pg,'.wkRank');
    ok(await E(pg,"S.tab==='lig'&&selYr()===curYr()"),"lig kutusu güncel sezona gitmedi");
    await E(pg,"S.yr=null;S.tab='mac';S.sheet=null;render(true)");
    ok(await pg.locator('.wkGames #thk').count()===1,"Tahmin doğrudan erişilemiyor");
    RPC.bet_board={ok:true,open:true,closes:new Date(Date.now()+7200000).toISOString(),sum:{bal:5000},markets:[]};
    // önceki yükleme sürüyorsa betLoad bekler; sayacı sıfırla ve kutunun gelmesini 3 sn'ye kadar bekle (kararlı)
    await E(pg,"BET.at={};betLoad('board',openMatch().id,true)");
    {let n=0;for(let i=0;i<30&&!n;i++){n=await pg.locator('#thk [data-v="oyna"]').count();if(!n)await pg.waitForTimeout(100)}
    ok(n===1,"Tahmin bilgisi geldiğinde kutu yenilenmedi")}
    delete RPC.bet_board;
    await E(pg,"const m=openMatch();window._time=[m.date,m.time];m.date="+JSON.stringify(ymd(new Date()))+";m.time='23:59';render(true);tickMcd()");
    ok(await pg.locator('.mzgun [data-mcd]').count()===1,"günlük sayaç güncellenmedi");
    await E(pg,"const m=openMatch();[m.date,m.time]=window._time;render(true)");
    await click(pg,'#kadrolar summary');
    ok(await pg.locator('#kadrolar[open] .field').isVisible(),"saha açılamadı");
    await click(pg,'#kadrolar summary');
  });
  await T("Geri sayım",async()=>{await click(pg,'.nav [data-tab="mac"]');ok(!(await pg.evaluate(()=>!!document.querySelector(".mafcd"))),"Maç sekmesinde geri sayım olmamalı");
    await click(pg,'.nav [data-tab="lig"]');await click(pg,'.oyt2 [data-tab="gecmis"]');const t=await pg.evaluate(()=>document.querySelector(".mzfx.nx .tkcd")?.textContent||"");
    ok(/^\d\d:\d\d:\d\d$/.test(t),"24 saat içindeki maçta geri sayım yok ("+t+")");let t2=t;for(let i=0;i<8&&t2===t;i++){await pg.waitForTimeout(600);t2=await pg.evaluate(()=>document.querySelector(".mzfx.nx .tkcd")?.textContent||"")}
    ok(t2!==t,"geri sayım ilerlemiyor");await click(pg,'.nav [data-tab="mac"]')});

  await T("Seçim menüsü uygulamanın kendi listesiyle açılıyor",async()=>{await E(pg,"window._t=S.tab;S.sheet=null;S.tab='lig';render(true)");await pg.waitForTimeout(300);await click(pg,'.yrsel select');ok(await pg.locator('.csel').count()===1,"menü açılmadı");const v0=await pg.evaluate(()=>document.querySelector('.yrsel select').value);await click(pg,'.csel button:not(.on)');ok(await pg.locator('.csel').count()===0,"menü kapanmadı");ok(await pg.evaluate(()=>document.querySelector('.yrsel select').value)!==v0,"seçim uygulanmadı");await E(pg,"S.yr='all';render(true)");await pg.evaluate(()=>{const s=document.querySelector('.yrsel select');s.value=s.options[0].value;s.dispatchEvent(new Event('change',{bubbles:true}))});await E(pg,"S.tab=window._t;render(true)");await pg.waitForTimeout(300)});
  await T("Kadro adımları iptal edilebiliyor",async()=>{await E(pg,"S.sheet=null;S.teams=null;S.tab='mac';openMatch().state='takim';render(true)");await pg.waitForTimeout(300);
    ok(await pg.locator('[data-act="backRsvp"]').count()===0,"yönetici bölümü Bu hafta ekranında açık duruyor");ok(await pg.locator('#view .admc,#view .nxs').count()===0,"Bu hafta'da yönetici kartı kaldı (Ö4)");await click(pg,'.nav [data-tab="yonet"]');
    const n0=calls.filter(c=>c[0]==="admin_set_state").length;await click(pg,'[data-act="backRsvp"]');ok(await pg.locator(".mg-ask").count()===1,"onay sorulmadı");ok(calls.filter(c=>c[0]==="admin_set_state").length===n0,"onaysız aşama değişti");
    await click(pg,'[data-act="rsvpNo"]');ok(await pg.locator(".mg-ask").count()===0,"vazgeçince onay kapanmadı");ok(calls.filter(c=>c[0]==="admin_set_state").length===n0,"vazgeçince aşama değişti");
    await click(pg,'[data-act="editTeams"]');ok(await pg.locator('.ch [data-act="cancelTeams"]').count()===1,"düzenleyicide üstte Vazgeç yok");const s0=calls.filter(c=>c[0]==="admin_publish_lineup").length;await click(pg,'.ch [data-act="cancelTeams"]');ok(await pg.locator(".ked-bar").count()===0,"düzenleyici kapanmadı");ok(calls.filter(c=>c[0]==="admin_publish_lineup").length===s0,"vazgeçince kadro kaydedildi");
    await E(pg,"openMatch().state='kayit';render(true)");await pg.waitForTimeout(200);await click(pg,'[data-act="fwdTakim"]');ok(calls.some(c=>c[0]==="admin_set_state"&&/takim/.test(c[1])),"kadrolar aynı kalsın sunucuya gitmedi");await E(pg,"openMatch().state='takim';S.tab='mac';render(true)");await pg.waitForTimeout(200)});
  await T("Kadro ve kaptanlar tek istekte kaydediliyor",async()=>{await E(pg,"S.sheet=null;S.teams=null;S.tab='yonet';openMatch().state='takim';render(true)");await pg.waitForTimeout(300);
    await click(pg,'[data-act="editTeams"]');const ca=await E(pg,"S.teams.ca=S.teams.A[0];S.teams.cb=S.teams.B[1]||S.teams.B[0];render(true);S.teams.ca+'|'+S.teams.cb");
    const n0=calls.length;await click(pg,'[data-act="saveTeams"]');await pg.waitForTimeout(300);const nw=calls.slice(n0).map(c=>c[0]);
    ok(nw.filter(f=>f==="admin_publish_lineup").length===1,"kadro tek istekte gitmedi: "+nw.join(","));ok(!nw.includes("admin_save_lineup")&&!nw.includes("admin_set_captains"),"eski iki adımlı kayıt hâlâ çalışıyor");
    const body=JSON.parse(calls.slice(n0).find(c=>c[0]==="admin_publish_lineup")[1]);const d=body.p_data||{};ok(d.cap_a+"|"+d.cap_b===ca,"kaptanlar kadroyla birlikte gitmedi");
    ok(Array.isArray(d.team_a)&&Array.isArray(d.pos_b)&&typeof d.form_a==="string","kadro alanları eksik");ok(body.p_team_a===undefined,"eski alan adları gönderiliyor")});
  await T("Maç haftası: otomatik kur herkesi alır, iptal, ertele, fikstürde iptal (A1)",async()=>{
    // K2: 16 işaretli oyuncu → 8'e 8
    await E(pg,"S.sheet=null;S.teams=null;S.tab='yonet';const m=openMatch();m.state='kayit';m.rsvp={};m.rsvp_at={};S.players.filter(p=>!p.guest&&!UNAVAIL.includes(stOf(p))).slice(0,16).forEach((p,i)=>{m.rsvp[p.id]='g';m.rsvp_at[p.id]=i});render(true)");await pg.waitForTimeout(300);
    const nmark=await E(pg,"Object.keys(openMatch().rsvp).length");ok(!(await pg.content()).includes("kişi oynar"),"yoklama dönemi \"ilk N kişi oynar\" yazısı duruyor");
    await click(pg,'[data-act="autoKadro"]');const sz=await E(pg,"S.teams?S.teams.A.length+S.teams.B.length:0");ok(sz===nmark,"otomatik kur işaretlilerin hepsini almadı: "+sz+"/"+nmark);
    await E(pg,"S.teams=null;render(true)");
    // S2: kadro aşamasında İptal et onay ister, sonra admin_cancel_match
    await E(pg,"S.f[\"am_\"+openMatch().id]=true;render(true)");await pg.waitForTimeout(200);
    let n0=calls.length;await click(pg,'[data-act="iptalAsk"]');ok(await pg.locator('[data-act="iptalOk"]').count()===1,"iptal onayı sorulmadı");ok(!calls.slice(n0).some(c=>c[0]==="admin_cancel_match"),"onaysız iptal edildi");
    await click(pg,'[data-act="iptalOk"]');await pg.waitForTimeout(300);ok(calls.slice(n0).some(c=>c[0]==="admin_cancel_match"),"iptal sunucuya gitmedi");
    // S2: kadro açıklandıysa tarih değişikliği "Ertele ve haber ver" ve admin_move_match
    await E(pg,"S.sheet=null;S.teams=null;const m=openMatch();m.state='takim';S.tab='yonet';S.f['mw_'+m.id]=true;S.f['when_'+m.id]={d:'2099-01-05',t:'21:00'};render(true)");await pg.waitForTimeout(200);
    ok((await pg.locator('[data-act="setWhen"]').innerText()).includes("Ertele"),"kadro açıklanmışken düğme \"Ertele\" demiyor");
    n0=calls.length;await click(pg,'[data-act="setWhen"]');await pg.waitForTimeout(300);ok(calls.slice(n0).some(c=>c[0]==="admin_move_match"),"erteleme sunucuya gitmedi");ok(!calls.slice(n0).some(c=>c[0]==="admin_set_when"),"eski tarih işlevi çağrıldı");
    // fikstür: iptal satırı dokunulamaz, "İptal" yazar
    await E(pg,"const m=openMatch();S.iptal=[{id:'ipt-1',date:m.date,time:m.time,name_a:'Aslanlar',name_b:'Kaplanlar',kind:'ic'}];S.tab='gecmis';S.view=null;render(true)");await pg.waitForTimeout(300);
    ok(await pg.locator(".mzfx.ipt").count()===1,"fikstürde iptal satırı yok");ok((await pg.locator(".mzfx.ipt").innerText()).includes("İptal"),"iptal satırında \"İptal\" yazmıyor");ok(await pg.locator(".mzfx.ipt[data-act]").count()===0,"iptal satırı dokununca açılıyor");
    await E(pg,"S.iptal=[];S.tab='mac';render(true)")});
  await T("Kondisyon yok",async()=>{ok(await pg.locator(".field .ptk-k").count()===0,"sahada kondisyon rozeti kalmış");
    await click(pg,'.nav [data-tab="kartlar"]');ok(await pg.locator(".mzpl .kchip").count()===0,"listede kondisyon kalmış");
    await click(pg,'#view [data-act="open"]');ok(await pg.locator("#modal .pv-k").count()===0,"oyuncu detayında kondisyon kalmış");await click(pg,'#modal [data-act="close"]')});
  await T("Oyuncu ekle butonu",async()=>{await click(pg,'.mzib[data-act="kmenu"]');await click(pg,'[data-act="addSheet"]');ok(await sheetOpen(pg),"Oyuncu ekle açılmadı");await click(pg,'#modal [data-act="close"]')});

  await T("Dış maç formu",async()=>{await click(pg,'.nav [data-tab="lig"]');await click(pg,'.oyt2 [data-tab="gecmis"]');await click(pg,'[data-act="extNew"]');ok(await sheetOpen(pg),"Dış maç açılmadı");
    await click(pg,'#modal [data-act="extSc"][data-k="us"][data-d="1"]');const v=await pg.evaluate(()=>document.querySelector("#modal .xsbt b")?.textContent);ok(v==="1","skor artmadı ("+v+")");
    await click(pg,'#modal [data-act="close"]')});

  await T("Ayarlar: Davet linki",async()=>{await E(pg,`S.f.setp="pay";S.tab="ayarlar";render(true)`);await pg.waitForTimeout(300);
    const u=await pg.evaluate(()=>document.querySelector('.bsx [data-act="copy"]')?.dataset.txt||"");ok(u&&u.includes("?t=test&katil"),"Davet linki takıma götürmüyor ("+u+")");ok(await pg.locator(".lkt").count()===0,"Eski link sekmeleri duruyor")});

  await T("Ayarlar: Platform",async()=>{await E(pg,`S.f.setp="ayar";render(true)`);await click(pg,'[data-act="setp"][data-v="platform"]');await pg.waitForTimeout(400);
    await click(pg,'[data-act="platL"]');ok(await pg.locator(".plx").count()===1,"Platform → Linkler açılmadı");
    await click(pg,'[data-act="bkKey"]');await click(pg,'#modal [data-act="bkKey"][data-v="1"]');await pg.waitForTimeout(400);
    const k=await pg.evaluate(()=>document.querySelector("#modal .surl input")?.value||"");ok(/^[0-9a-f]{64}$/.test(k),"yedek anahtarı üretilmedi");
    ok(calls.some(c=>c[0]==="platform_backup_key"),"yedek anahtarı sunucuya gönderilmedi");await click(pg,'#modal [data-act="close"]')});

  await T("Görünüm",async()=>{await E(pg,`S.f.setp="";S.tab="ayarlar";render(true)`);await pg.waitForTimeout(300);ok(await pg.evaluate(()=>document.documentElement.classList.contains("dk")),"mor (koyu) tema açık değil");ok(await pg.locator('[data-act="theme"]').count()===0,"tema seçici hâlâ duruyor")});

  await T("Hesabımı sil",async()=>{await E(pg,`S.tab="ben";S.f.setp="hesapy";render(true)`);await click(pg,'[data-act="setp"][data-v="hesap"]');await pg.waitForTimeout(300);await click(pg,'[data-act="delAcc"]');await pg.waitForTimeout(400);ok(await pg.locator('#modal [data-act="delAccGo"]').count()===1,"hesap silme penceresi açılmadı");await click(pg,'#modal [data-act="close"]')});

  await T("Takımlar ekranı",async()=>{await click(pg,".top .brand");await pg.waitForTimeout(400);ok(await pg.locator("#tCode").count()===1,"Takımlar ekranı açılmadı");
    await pg.fill("#tCode","yokboyle");await pg.locator(".tcf button[type=submit]").click();await pg.waitForTimeout(300);ok(calls.some(c=>c[0]==="team_by_code"&&/yokboyle/.test(c[1])),"takım kodu sorgulanmadı");await click(pg,'#modal [data-act="close"]')});

  await T("Dış maç: misafir ekleme",async()=>{await E(pg,`S.sheet=null;S.f.setp="";S.tab="gecmis";render(true)`);await pg.waitForTimeout(300);
    ok(await pg.locator('.glist [data-act="extNew"]').count()===1,"fikstürde dış maç ekle satırı yok");ok(await pg.locator('.tbl').count()===0,"fikstürün üstünde tablo var");
    await click(pg,'.glist [data-act="extNew"]');ok(await pg.locator('#extGuestName').count()===1,"dış maçta misafir alanı yok");
    await pg.fill("#extGuestName","Misafir Hasan");await pg.locator('form[data-form="extGuest"] button[type=submit]').click();await pg.waitForTimeout(600);
    ok(calls.some(c=>c[0]==="admin_add_guest"&&/Misafir Hasan/.test(c[1])),"misafir sunucuya gitmedi");
    ok(await pg.evaluate(()=>window.__E("S.f.ext.team.includes('00000000-0000-4000-8000-000000000999')")),"misafir dış maç kadrosuna girmedi");await click(pg,'#modal [data-act="close"]')});
  await T("Arayüz 7: Haberler yok, Yönet sekmesi, maç günü, bülten bağlantısı",async()=>{
    await E(pg,"S.sheet=null;S.teams=null;S.tab='mac';S.f.bht='';const m=openMatch();m.state='takim';render(true)");await pg.waitForTimeout(300);
    ok(await pg.locator('.bht [data-v="haber"]').count()===0,"Haberler alt sekmesi duruyor");ok(await pg.locator('.nav [data-tab="yonet"]').count()===1,"yöneticide Yönet sekmesi yok");
    ok(await pg.locator('#view [data-act="vClose"],#view .nxs,#view .admc').count()===0,"Bu hafta'da yönetici kartı var");
    ok((await pg.locator('.hak').innerText()).includes("Tahmin"),"adım çubuğunda Tahmin yazmıyor");
    await E(pg,"const m=openMatch();const d=new Date(Date.now()+2*36e5);m.date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');m.time=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');render(true)");await pg.waitForTimeout(300);
    const gun=await pg.evaluate(()=>new Date().getHours()<22);if(gun){ok(await pg.locator('.mzgun [data-mcd]').count()===1,"maç günü sayacı yok");const k=await pg.evaluate(()=>{const b=document.querySelector('.bhp');const f=b&&b.querySelector('.card,section');return f&&f.id});ok(k==="kadrolar","maç günü Kadrolar en üstte değil ("+k+")")}
    await E(pg,"S.admin=false;render(true)");await pg.waitForTimeout(200);ok(await pg.locator('.nav [data-tab="yonet"]').count()===0,"oyuncuda Yönet sekmesi görünüyor");
    await E(pg,"S.admin=true;S.tab='gecmis';S.view=lastFinM().id;render(true)");await pg.waitForTimeout(300);await click(pg,'[data-act="mngOpen"]');
    ok(await E(pg,"S.tab")==="yonet"&&await pg.locator('.ymng [data-act="delMatch"]').count()===1,"maç ayrıntısındaki Yönet, Yönet sekmesine gitmedi");
    await click(pg,'[data-act="yBack"]');ok(await pg.locator('.ymng').count()===0,"Yönet'e geri dönülmedi");
    await E(pg,"S.view=null;S.sheet=null;routeGo('m/'+lastFinM().id+'/bulten')");await pg.waitForTimeout(400);ok(await E(pg,"!S.sheet&&S.tab==='gecmis'&&S.view===lastFinM().id"),"bülten bağlantısı maç sayfasına gitmedi");
    await E(pg,"S.view=null;S.tab='ben';render(true)");await pg.waitForTimeout(200);ok(!(await pg.content()).includes("Sezon hedeflerim"),"Sezon hedefleri duruyor");
    await E(pg,"S.tab='mac';render(true)")});
  await T("Kupa: alt menü kendini yeniler, dar ekranda yalnız seçili ad, maç ayrıntısı satırı, profil kupa yolu, Paylaş › Kupa",async()=>{
    const ok0=await E(pg,`(()=>{const sv={m:JSON.stringify(S.matches),st:JSON.stringify(S.settings),pl:S.players.map(p=>p.yedek)};window.__ksv=sv;const A=S.players.filter(p=>!p.guest&&!p.archived);A.forEach((p,i)=>p.yedek=i>=14);if(asList().length!==14)return false;
      S.matches.forEach(m=>{m.season=2;if(m.state==="bitti")m.track={_yok:true}});S.settings.season_closed=1;S.settings.season_len=13;delete S.settings.cup;compute();S.sheet=null;S.view=null;S.tab="mac";render(true);return true})()`);
    if(!ok0)return;await pg.waitForTimeout(200);
    await E(pg,`(()=>{const k=cupKura();const c=k.cup;const F=fin().sort((a,b)=>matchTs(a)-matchTs(b));const n=cupN(c,"r1-2");F[0].cap_a=n.a.p;F[0].cap_b=n.b.p;F[0].score_a=1;F[0].score_b=1;c.res["r1-2"]={mid:F[0].id,sa:"A",pen:"B"};S.settings.cup=c;compute();window.__kpen=F[0].id;window.__kp=n.b.p;render(true)})()`);await pg.waitForTimeout(300);
    ok(await pg.locator('.nav [data-tab="kupa"]').count()===1,"kura çekilince Kupa sekmesi yenilemeden çıkmadı");
    await pg.setViewportSize({width:320,height:640});await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>document.getElementById("navIn").classList.contains("nvs")),"320 px'te alt menü sıkışık düzene geçmedi");
    ok(await pg.evaluate(()=>[...document.querySelectorAll('#navIn button[data-tab]')].filter(b=>getComputedStyle(b.querySelector('.tl')).display!=="none").length===1),"dar ekranda birden çok sekme adı görünüyor");
    await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(300);ok(await pg.evaluate(()=>!document.getElementById("navIn").classList.contains("nvs")),"390 px'te sekme adları gizli kaldı");
    await E(pg,"S.yr='all';S.tab='gecmis';S.view=window.__kpen;render(true)");await pg.waitForTimeout(300);{const t=await pg.locator('.mafcup').first().innerText().catch(()=>"");ok(/Kupa 1\. tur/.test(t)&&/tur atladı · pen\./.test(t),"maç ayrıntısında kupa satırı yok ya da yanlış ("+t+")")}
    await E(pg,"S.view=null;S.tab='kartlar';S.sheet={type:'player',id:window.__kp};S.f.ptab='ozet';render(true)");await pg.waitForTimeout(300);ok((await pg.locator('.cyol').innerText().catch(()=>"")).includes("Tur atladı · pen."),"profilde kupa yolu yok");
    await E(pg,"S.sheet=null;S.f.pm={tab:'kupa',item:'kura',fmt:'post'};S.sheet={type:'pm'};render(true)");await pg.waitForTimeout(300);ok(await pg.locator('#modal [data-act="pmTab"][data-v="kupa"]').count()===1,"Paylaş'ta Kupa sekmesi yok");
    await E(pg,`S.sheet=null;S.matches=JSON.parse(window.__ksv.m);S.settings=JSON.parse(window.__ksv.st);S.players.forEach((p,i)=>p.yedek=window.__ksv.pl[i]);compute();S.tab="mac";render(true)`);await pg.waitForTimeout(300)});
  await T("Kadro: hızlı seçim ve kopyala",async()=>{await E(pg,`S.sheet=null;S.tab="yonet";const m=openMatch();m.state="kayit";render(true)`);await pg.waitForTimeout(300);
    ok(await pg.locator('[data-act="copyTxt"][data-v="rsvp"]').count()===1,"kadro listesini kopyala yok");
    await click(pg,'[data-act="rosterSet"][data-v="ready"]');ok(calls.some(c=>c[0]==="admin_set_roster"),"hazır olanlar sunucuya gitmedi");await E(pg,`openMatch().state="takim";render(true)`)});
  await T("Üye kendi durumunu günceller",async()=>{await E(pg,`S.admin=false;S.mem={status:"onayli",role:"uye",player_id:"${ids[4]}"};S.me="${ids[4]}";S.tab="ben";S.f.setp="";S.f.benSt=true;S.sheet=null;render(true)`);await pg.waitForTimeout(300);
    await click(pg,'[data-act="myStatus"][data-v="sakat"]');await pg.waitForTimeout(200);ok(await pg.locator('[data-act="myStatusSave"]').count()===1,"üye durumunu Ben ekranında seçemiyor");ok(await pg.locator('#modal [data-act="stType"]').count()===0,"durum seçince kart açılıyor");
    await E(pg,`S.admin=true;S.mem={status:"onayli",role:"yonetici",player_id:"${ids[4]}"};render(true)`)});
  await T("Çıkarılan oyuncuyu geri al",async()=>{await E(pg,`S.all.find(p=>p.id==="${ids[13]}").archived=true;S.players=S.players.filter(p=>p.id!=="${ids[13]}");S.sheet={type:"arch"};render(true)`);await pg.waitForTimeout(300);
    await click(pg,'#modal [data-act="restoreP"]');ok(calls.some(c=>c[0]==="admin_restore_player"),"geri alma sunucuya gitmedi");await E(pg,`S.sheet=null;render(true)`)});
  await T("Giriş ekranı",async()=>{await E(pg,`S.tab="ben";S.f.setp="hesap";render(true)`);await E(pg,`S.session=null;S.mem=null;S.admin=false;S.me="";S.fol=false;S.sheet=null;S.f.setp="";S.tab="mac";S.viaLink=false;render(true)`);await pg.waitForTimeout(300);
    const st=await pg.evaluate(()=>({nav:getComputedStyle(document.querySelector(".nav")).display,pm:getComputedStyle(document.querySelector("#pmBtn")).display,br:document.querySelector("#brT").textContent,txt:document.querySelector("#view").innerText}));
    ok(st.nav==="none","giriş ekranında alt bar görünüyor");ok(st.pm==="none","giriş ekranında paylaş düğmesi görünüyor");ok(st.br==="Yelek","giriş ekranında takım adı görünüyor: "+st.br);ok(!/Test FC/i.test(st.txt),"giriş ekranı içeriğinde takım adı geçiyor");
    ok(await pg.locator('.onb-cta [data-act="oauth"]').count()===1,"giriş düğmesi yok");
    await click(pg,'.onb-cta [data-act="loginSheet"]');ok(!/Test FC/i.test(await pg.locator("#modal").innerText()),"giriş penceresinde takım adı geçiyor");await click(pg,'#modal [data-act="close"]');
    await login(pg,OWNER,"yonetici")});
  await T("Hata kaydı",async()=>{await pg.evaluate(()=>setTimeout(()=>{window.__yokFonksiyon()},0));await pg.waitForTimeout(500);ok(calls.some(c=>c[0]==="log_error"),"hata kaydedilmedi");pg.errs=pg.errs.filter(x=>!/__yokFonksiyon/.test(x))});

  // dar ekranda yatay taşma
  await T("Dar ekran",async()=>{await pg.setViewportSize({width:320,height:640});
    for(const t of["mac","gecmis","lig","kartlar","ben","ayarlar","yonet"]){await E(pg,`S.sheet=null;S.view=null;S.f.setp="";S.tab="${t}";render(true)`);await pg.waitForTimeout(300);
      if(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))fails.push("320 px'te yatay taşma: "+t)}});
  if(pg.errs.length)fails.push("JS hatası (kurulu takım): "+pg.errs.join(" | "));await pg.ctx.close();

  // --- yeni takım: kurulum rehberi ---
  const p2=await page(DB0);await login(p2,"11111111-1111-1111-1111-111111111111","yonetici");
  await T("Kurulum rehberi",async()=>{await click(p2,'.nav [data-tab="yonet"]');ok(await p2.locator(".gd").count()===1,"rehber görünmüyor");
    const st=await p2.evaluate(()=>[...document.querySelectorAll(".gdl li")].map(l=>l.className));ok(st[0]==="ok"&&st[1]==="now","rehber adımları yanlış ("+st+")");
    await click(p2,'[data-act="gdHide"]');ok(await p2.locator(".gd").count()===0,"Gizle çalışmadı")});
  if(p2.errs.length)fails.push("JS hatası (yeni takım): "+p2.errs.join(" | "));await p2.ctx.close();

  // --- takipçi ---
  const p3=await page(DB1);await E(p3,`AUTH.ready=true;S.session={access_token:"x",user:{id:"22222222-2222-2222-2222-222222222222",email:"f@x"}};S.mem={status:"yok"};S.fol=true;render(true)`);
  await T("Takip modu",async()=>{await p3.waitForTimeout(300);const n=await p3.evaluate(()=>document.querySelectorAll("#navIn button").length);ok(n===2,"takipçide "+n+" sekme var");
    ok(await p3.locator(".folb").count()===1,"takip şeridi yok");await click(p3,"#meBtn");ok(await p3.locator("#tCode").count()===1,"takipçide Takımlar açılmadı")});
  await T("Takipçiden katılmaya geçiş",async()=>{await E(p3,"S.sheet=null;render(true)");await p3.waitForTimeout(200);ok(await p3.locator('[data-act="folKatil"]').count()===1,"katıl çağrısı yok");await click(p3,'[data-act="folKatil"]');await p3.waitForTimeout(600);
    ok(await p3.locator(".folb").count()===0,"takip şeridi hâlâ duruyor");ok(await p3.locator("section.fl").count()===1,"katılma ekranı açılmadı")});
  if(p3.errs.length)fails.push("JS hatası (takipçi): "+p3.errs.join(" | "));await p3.ctx.close();

  // --- silinmiş takım hatırlanıyorsa tanıtıma dön ---
  const p5=await page({...DB1,settings:[],tid:"8"});
  await T("Silinmiş takım",async()=>{await p5.waitForTimeout(800);ok(await p5.locator(".onb").count()===1,"tanıtım açılmadı");ok(await p5.evaluate(()=>localStorage.getItem("y_team"))==="0","takım unutulmadı")});
  if(p5.errs.length)fails.push("JS hatası (silinmiş takım): "+p5.errs.join(" | "));await p5.ctx.close();

  // --- katılım: kart seç, istek gönder ---
  const p4=await page({...DB1,settings:[{...DB1.settings[0],gate:true}]});RPC.vitrin={players:players.map(p=>({id:p.id,n:p.name}))};RPC.request_join={ok:true};RPC.my_membership={status:"yok"};
  await E(p4,`LS.set("y_int","katil");AUTH.ready=true;S.session={access_token:"x",user:{id:"33333333-3333-3333-3333-333333333333",email:"k@x"}};S.mem={status:"yok"};S.vit=undefined;render(true)`);
  await T("Katılım akışı",async()=>{await p4.waitForTimeout(500);ok(await p4.locator(".fst li").count()===4,"adım göstergesi yok");
    ok(await p4.locator('[data-act="joinReq"]').isDisabled(),"kart seçmeden gönder açık");
    await p4.fill("#clQ","Cem");await p4.waitForTimeout(150);ok(await p4.locator(".fpr").count()===1,"arama süzmedi");
    await click(p4,".fpr");ok(await p4.locator(".fpr.on").count()===1,"kart seçilmedi");
    await click(p4,'[data-act="joinReq"]');ok(calls.some(c=>c[0]==="request_join"&&/p_player/.test(c[1])),"katılma isteği gitmedi");
    await click(p4,'[data-act="tog"][data-k="ncOpen"]');ok(await p4.locator("#ncName").count()===1,"yeni kart formu açılmadı")});
  if(p4.errs.length)fails.push("JS hatası (katılım): "+p4.errs.join(" | "));await p4.ctx.close();

  await b.close();srv.close();
  if(fails.length){console.log("HATA\n- "+fails.join("\n- "));process.exit(1)}console.log("Tamam: tıklama testlerinin hepsi geçti.");
})().catch(e=>{console.error(e);process.exit(1)});
