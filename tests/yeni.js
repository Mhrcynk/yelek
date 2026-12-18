// Yeni arayüz testi: varsayılan (yeni) görünümde bütün ekranlar hatasız, taşmasız açılıyor mu; ?yeni=0 ile eski görünüm geliyor mu?
// Çalıştır: node tests/yeni.js [--shots klasör]   (Playwright gerekli)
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
const DB={settings,players,matches,season_votes:[],player_photos:[]};

(async()=>{
  const SH=(()=>{const i=process.argv.indexOf("--shots");return i>0?process.argv[i+1]:null})();if(SH)fs.mkdirSync(SH,{recursive:true});
  await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
  const b=await chromium.launch();const fails=[];
  const run=async(on)=>{const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
    await ctx.route(/\/rest\/v1\//,r=>{const u=r.request().url();
      if(u.includes("/rpc/"))return r.fulfill({status:200,contentType:"application/json",body:u.includes("player_ages")?"[]":"{}"});
      const k=Object.keys(DB).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB[k]:[])})});
    const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
    await pg.addInitScript(()=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1")});
    await pg.goto(`http://localhost:${port}/${on?"":"?yeni=0"}`);await pg.waitForTimeout(1500);
    const E=s=>pg.evaluate(s=>window.__E(s),s);
    await E(`AUTH.ready=true;S.session={access_token:"x",user:{id:"u1",email:"t@x"}};S.mem={status:"onayli",role:"yonetici",player_id:"${ids[4]}"};S.me="${ids[4]}";S.admin=true;S.tab="mac";render(true)`);
    await pg.waitForTimeout(400);
    const look=async(name)=>{const r=await pg.evaluate(()=>({ynv:document.body.classList.contains("ynv"),len:(document.getElementById("view").innerText||"").trim().length,ov:document.documentElement.scrollWidth>innerWidth+1,
        small:[...document.querySelectorAll(".yn button")].filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.height<40||q.width<40)}).map(e=>e.innerText.trim()||e.getAttribute("aria-label")).slice(0,5)}));
      if(SH)await pg.screenshot({path:path.join(SH,(on?"yeni_":"eski_")+name+".png"),fullPage:true});return r};
    if(on){let r=await look("ana");if(!r.ynv)fails.push("Ana: yeni arayüz açılmadı");if(r.len<20)fails.push("Ana: boş");if(r.ov)fails.push("Ana: yatay taşma");if(r.small.length)fails.push("Ana: küçük düğme "+r.small.join(", "));
      await pg.click('.yn-dock [data-act="herAc"]');await pg.waitForTimeout(500);r=await look("hersey");if(!r.ynv)fails.push("Her şey açılmadı");if(r.ov)fails.push("Her şey: yatay taşma");if(r.small.length)fails.push("Her şey: küçük düğme "+r.small.join(", "));
      // menüdeki her satır kendi sekmesini açmalı; yeni çizilenler taşmasız ve küçük düğmesiz olmalı
      for(const t of ["lig","gecmis","sezon","kupa","kartlar","iddia","yonet","ben","bildirim"]){await E("S.tab='hersey';S.sheet=null;render(true)");await pg.waitForTimeout(200);
        const ok=await pg.evaluate(t=>{const e=document.querySelector(`.yn-her [data-tab="${t}"],#ynDockH [data-tab="${t}"],.yn-zil[data-tab="${t}"]`);if(!e)return false;e.click();return true},t);await pg.waitForTimeout(450);
        if(!ok){if(t!=="kupa")fails.push("Her şey: "+t+" satırı yok");continue}const tab=await E("S.tab");if(tab!==t)fails.push("Her şey: "+t+" açılmadı ("+tab+")");
        const r=await look("s_"+t);if(r.ynv){if(r.ov)fails.push(t+": yatay taşma");if(r.small.length)fails.push(t+": küçük düğme "+r.small.join(", "));if(r.len<20)fails.push(t+": boş")}}
      for(const v of ["gol","asist","yelek","mevki"]){await E(`S.tab='sezon';S.f.ynSz='${v}';render(true)`);await pg.waitForTimeout(300);const r=await look("ist_"+v);if(!r.ynv||r.len<20)fails.push("İstatistik "+v+": açılmadı");if(r.ov)fails.push("İstatistik "+v+": taşma");if(r.small.length)fails.push("İstatistik "+v+": küçük düğme "+r.small.join(", "))}
      await E("S.tab='kartlar';S.f.ynKf='1';render(true)");await pg.waitForTimeout(300);{const r=await look("kart_filtre");if(r.ov)fails.push("Kart filtresi: taşma")}
      await E("S.f.ynKf='';S.sheet={type:'player',id:S.players[3].id};render(true)");await pg.waitForTimeout(400);{const r=await look("kart_oyuncu");const ok=await pg.evaluate(()=>!!document.querySelector("#modal.ynsh .yn-oyk"));if(!ok)fails.push("Oyuncu kartı yeni değil")}
      await E("S.sheet={type:'cmp',a:S.players[3].id,b:S.players[5].id};render(true)");await pg.waitForTimeout(400);{const r=await look("kart_karsilastir");const ok=await pg.evaluate(()=>!!document.querySelector("#modal.ynsh .yn-kvg"));if(!ok)fails.push("Karşılaştır yeni değil")}
      await E("S.sheet=null;render(true)");await pg.waitForTimeout(300);
      for(const [n,c] of [["mac_once","S.tab='gecmis';S.view=openMatch().id;S.f.ynMt='';render(true)"],["mac_dizilis","S.f.ynMt='kadro';render(true)"],["mac_bitti","S.view=lastFinM().id;S.f.ynMtV=S.view;S.f.ynMt='';render(true)"],["mac_notlar","S.f.ynMt='notlar';render(true)"],["mac_kadro","S.f.ynMt='kadro';render(true)"],["mac_ozet","S.f.ynMt='ozet';render(true)"],["mac_htw","S.f.ynMt='';S.f.htw=S.view;render(true)"]]){await E(c);await pg.waitForTimeout(350);const r=await look(n);if(!r.ynv||r.len<20)fails.push(n+": açılmadı");if(r.ov)fails.push(n+": taşma");if(r.small.length)fails.push(n+": küçük düğme "+r.small.join(", "))}
      await E("S.f.htw='';S.view=null;const m=lastFinM();S.f.vt={voter:S.me,v:{},i:0};S.sheet={type:'vote',mid:m.id};render(true)");await pg.waitForTimeout(400);{await look("oy_1");if(!(await pg.evaluate(()=>!!document.querySelector("#modal.ynsh .yn-oyd"))))fails.push("Oylama penceresi yeni değil")}
      await E("const m=lastFinM();const L=voteList(m,S.me);L.forEach((id,i)=>S.f.vt.v[id]=i<2?1:i<4?4:2);S.f.vt.son=true;render(true)");await pg.waitForTimeout(300);await look("oy_motm");
      await E("S.sheet={type:'oysonuc',mid:lastFinM().id};render(true)");await pg.waitForTimeout(300);await look("oy_sonuc");
      await E("S.sheet=null;S.f.vt=null;S.tab='mac';render(true)");await pg.waitForTimeout(300);
      for(const [n,c] of [["e_iddia","S.tab='iddia';S.f.bt='oyna'"],["e_kupon","S.f.bt='kupon'"],["e_tsira","S.f.bt='sira'"],["e_oyna","S.tab='oyna'"],["e_yonet","S.tab='yonet'"],["e_ben","S.tab='ben';S.f.setp=''"],["e_ayar","S.tab='ben';S.f.setp='ayar'"],["e_bildirim","S.tab='bildirim'"],["e_bdurum","S.tab='bdurum'"],["e_kurallar","S.tab='kurallar'"],["e_takimlar","S.tab='takimlar'"]]){await E(c+";render(true)");await pg.waitForTimeout(400);const r=await look(n);if(!r.ynv||r.len<20)fails.push(n+": açılmadı");if(r.ov)fails.push(n+": taşma")}
      await E("S.tab='mac';S.f.setp='';render(true)");await pg.waitForTimeout(200);
      for(const [n,c] of [["p_oda","const m=openMatch();m.state='takim';ODA.d[m.id]={ok:true,open:true,side:'A',msgs:[{id:1,p:S.players[0].id,b:'Selam',at:new Date().toISOString()},{id:2,p:S.me,b:'Geliyorum',at:new Date().toISOString()}]};S.sheet={type:'oda',mid:m.id,tab:'sohbet',from:0}"],["p_pay","S.f.pm={tab:'mac',fmt:'post'};S.sheet={type:'pm'}"],["p_duello","S.sheet=null;S.tab='oyun';S.pg={type:'duello',mid:openMatch().id}"]]){await E(c+";render(true)");await pg.waitForTimeout(600);await look(n)}
      await E("S.sheet=null;S.pg=null;S.tab='mac';render(true)");await pg.waitForTimeout(300);
      await E("S.tab='hersey';S.f.ynSz='';render(true)");await pg.waitForTimeout(200);
      await pg.evaluate(()=>document.querySelector('.yn-dock [data-act="herKapa"]').click());await pg.waitForTimeout(400);if(await E("S.tab")!=="mac"||await E("S.f.herAc?1:0"))fails.push("Kapat Ana'ya dönmedi");
      await pg.evaluate(()=>document.querySelector('.yn-dock .yn-ben').click());await pg.waitForTimeout(500);if(!(await pg.evaluate(()=>window.__E("S.tab")).then(t=>t==="ben")))fails.push("Ben açılmadı");await pg.evaluate(()=>window.__E("S.tab=\"mac\";render(true)"));await pg.waitForTimeout(300);
      // maç günü ve oylama hâlleri
      await E("S.sheet=null;history.replaceState(null,'');const m=openMatch();m.state='kayit';render(true)");await pg.waitForTimeout(300);r=await look("kadro");if(r.len<20)fails.push("Kadro kuruluyor: boş");
      await E("const m=S.matches.find(x=>x.state==='kayit');m.state='bitti';m.score_a=4;m.score_b=4;m.votes={};compute();render(true)");await pg.waitForTimeout(300);r=await look("oylama");if(r.len<20)fails.push("Oylama: boş");
    }else{const r=await look("ana");if(r.ynv)fails.push("?yeni=0 iken yeni arayüz göründü");if(await pg.evaluate(()=>!document.querySelector(".nav button")))fails.push("?yeni=0 iken eski alt bar yok")}
    if(errs.length)fails.push((on?"açık":"kapalı")+" · JS hatası: "+errs.join(" | "));await ctx.close()};
  await run(true);await run(false);
  await b.close();srv.close();
  if(fails.length){console.log("HATA\n- "+fails.join("\n- "));process.exit(1)}console.log("Tamam: yeni arayüz bütün ekranlarda açılıyor; ?yeni=0 eski görünümü getiriyor.");
})().catch(e=>{console.error(e);process.exit(1)});
