// Ultimate+ ekranları · uçtan uca deneme: uygulama tarayıcıda, Ultimate+ işlevleri yerel Postgres'teki gerçek sunucu kodunda.
// Gerçek sunucuya ve gerçek veriye bağlanmaz. Önce Yapım'ın yerel kurulumu: PGHOST=… PGPORT=… PGUSER=postgres node tools/ultplus-yerel.js
// Çalıştır: PGHOST=/tmp/pgu PGPORT=5434 PGUSER=postgres node tests/ultplus-ekran-uc.js [--shots klasör]
// Yaptığı: kopya veritabanında taklit takım kurar; Ultimate+ kapalıyken bugünkü ekranın aynen kaldığını, açılınca Kampüs, Tesisler,
// stadyuma ad, Sponsor (ilk 3 maç ve ödül), kampüs durum satırları, son hafta satırı, paket ve kart satışının sunucudan geldiğini dener.
const http=require("http"),fs=require("fs"),path=require("path"),{spawnSync}=require("child_process");
const {chromium}=require("playwright");
const root=path.join(__dirname,"..");
const DB=process.env.UPDB||"ultplus_ekran";
const ps=(db,input)=>spawnSync("psql",["-X","-q","-At","-v","ON_ERROR_STOP=1","-d",db],{input,encoding:"utf8"});
let hata=0;const yaz=(ok,s)=>{console.log((ok?"✓ ":"✗ ")+s);if(!ok)hata++};
const OUT=process.argv.includes("--shots")?process.argv[process.argv.indexOf("--shots")+1]:null;if(OUT)fs.mkdirSync(OUT,{recursive:true});

// 1) kopya veritabanı: ortam + göçler
ps("postgres",`drop database if exists ${DB}`);let r=ps("postgres",`create database ${DB}`);if(r.status){console.error(r.stderr);process.exit(1)}
for(const f of ["tests/ultplus-ortam.sql",...fs.readdirSync(path.join(root,"migrations/ultplus")).filter(x=>/\.sql$/.test(x)).sort().map(x=>"migrations/ultplus/"+x)]){
  r=ps(DB,fs.readFileSync(path.join(root,f),"utf8"));if(r.status){console.error(f,r.stderr);process.exit(1)}}
yaz(true,"yerel veritabanı kuruldu ("+DB+")");
const uid=i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0"),usr=i=>"11111111-0000-4000-8000-"+String(i).padStart(12,"0");
const AD=["Ali","Veli","Can","Cem","Efe","Ege","Mert","Kaan","Onur","Umut","Emre","Arda","Deniz","Burak"];
const ME=5;// okunur.js ile aynı: ben = 5. oyuncu (ids[4])
r=ps(DB,`insert into public.settings(id,slug) values(1,'test') on conflict do nothing;
insert into public.players(id,name,team_id) values ${AD.map((n,i)=>`('${uid(i+1)}','${n} Test${i}',1)`).join(",")};
insert into private.members(user_id,player_id,role,status,team_id) values ${AD.map((n,i)=>`('${usr(i+1)}','${uid(i+1)}','${i===4?"yonetici":"oyuncu"}','onayli',1)`).join(",")};
-- diğer oyuncuların tesisi: ortanca 2 (Kampüs desteği ölçüsü)
insert into private.ult_tesis(team_id,player_id,tesis,seviye) select 1,p.id,'stadyum',2 from public.players p where p.id<>'${uid(ME)}';`);
if(r.status){console.error(r.stderr);process.exit(1)}
const sql=s=>{const x=ps(DB,s);if(x.status)throw new Error(x.stderr);return x.stdout.trim()};
const lit=v=>v===null||v===undefined?"NULL":typeof v==="number"?String(v):typeof v==="boolean"?String(v):typeof v==="object"?"$j$"+JSON.stringify(v)+"$j$::jsonb":"$s$"+String(v)+"$s$";
// üye olarak işlev çağrısı (Supabase'teki gibi: rol authenticated, kimlik ve takım başlıkta)
const UPF=new Set(["ult_ter","ult_tesis_oku","ult_tesis_yukselt","ult_stadyum_ad","ult_ter_paket","ult_ter_sat","ult_ter_beyan","ult_sponsor_say","ult_ilk_adim","ult_kampus_durum","ult_save"]);
const cagri=(fn,args)=>{const a=Object.entries(args||{}).map(([k,v])=>`${k}=>${lit(v)}`).join(",");
  const out=sql(`begin; set local role authenticated; select set_config('request.jwt.claims','{"sub":"${usr(ME)}","role":"authenticated"}',true), set_config('request.headers','{"x-team":"1"}',true) \\g /dev/null
select public.${fn}(${a})::text; commit;`);return out.split("\n").filter(Boolean).pop()};
const SAY={};

// 2) uygulama: okunur.js'teki test kopyası
const html=()=>{let s=fs.readFileSync(path.join(root,"index.html"),"utf8");const css=fs.readFileSync(path.join(root,"app.css"),"utf8");
  let js=fs.readFileSync(path.join(root,"app.js"),"utf8").replace("function compute(){","window.__E=s=>eval(s);function compute(){");
  return s.replace(/<link rel="stylesheet" href="app\.css\?v=\w+">/,()=>"<style>"+css+"</style>").replace(/<script src="app\.js\?v=\w+"[^>]*><\/script>/,()=>"<script>"+js+"</script>")};
const srv=http.createServer((q,res)=>{const f=decodeURIComponent(q.url.split("?")[0]);
  if(f==="/"||f==="/index.html"){res.writeHead(200,{"Content-Type":"text/html"});return res.end(html())}
  const p=path.join(root,f);if(!p.startsWith(root)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200);fs.createReadStream(p).pipe(res)});
const POS=["Kaleci","Defans","Defans","Orta saha","Orta saha","Forvet","Defans","Orta saha","Forvet","Kaleci","Defans","Orta saha","Forvet","Orta saha"];
let _s=7;const rnd=()=>{_s=(_s*9301+49297)%233280;return _s/233280};const attrs=()=>{const a={};for(const k of["hiz","sut","pas","dri","def","fiz"])a[k]=60+Math.round(rnd()*22);return a};
const players=AD.map((n,i)=>({id:uid(i+1),name:n+" Test"+i,pos:POS[i],epos:null,alt_pos:null,no:String(i+1),attrs:attrs(),status:{type:"hazir"},status_log:[],created_at:"2026-01-01T00:00:00Z",archived:false,photo_v:0,guest:false,yedek:false}));
const ids=players.map(p=>p.id);const ymd=d=>d.toISOString().slice(0,10);const past=n=>ymd(new Date(Date.now()-n*864e5));
const mk=(k,date,state,sa,sb)=>({id:"00000000-0000-4000-8000-0000000001"+String(k).padStart(2,"0"),date,time:"21:00",state,kind:"ic",archived:false,season:1,rsvp:{},rsvp_at:{},late:{},team_a:ids.slice(0,7),team_b:ids.slice(7),form_a:"2-3-1",form_b:"2-3-1",lineup_a:ids.slice(0,7),lineup_b:ids.slice(7),pos_a:null,pos_b:null,score_a:sa,score_b:sb,stats:state==="bitti"?{[ids[5]]:{g:2,a:0}}:{},votes:{},motm:state==="bitti"?ids[5]:null,cap_a:ids[0],cap_b:ids[7],preds:{},links:null,gol_id:null,fiy_id:null,tac_a:null,tac_b:null,opponent:null,name_a:"Kırmızılar",name_b:"Maviler",created_at:date+"T10:00:00Z",finished_at:state==="bitti"?date+"T22:00:00Z":null,notes:null});
const DB1={settings:[{id:1,logo_v:0,group_name:"Test FC",field_name:"Test Saha",day:1,time:"21:00",team_a_name:"Kırmızılar",team_b_name:"Maviler",season_len:8,season_closed:0,gate:true,slug:"test",followable:true}],players,matches:[mk(2,past(9),"bitti",3,2),mk(1,past(16),"bitti",1,1)],season_votes:[],player_photos:[]};
const RPC={team_rev:{r:1,p:1},player_ages:[],my_membership:{status:"onayli",role:"yonetici",player_id:ids[ME-1]},teams_hub:{mine:[{id:1,name:"Test FC",slug:"test",tag:"yonetici"}],all:[]},log_error:null,my_teams:[],my_follows:[]};

(async()=>{
  await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
  const b=await chromium.launch();const W=+(process.env.W||390),H=W===360?780:844;
  const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn|jsdelivr|unpkg/,q=>q.abort());
  await ctx.route(/\/rest\/v1\//,async q=>{const u=q.request().url();
    if(u.includes("/rpc/")){const fn=u.split("/rpc/")[1].split("?")[0];
      if(UPF.has(fn)){SAY[fn]=(SAY[fn]||0)+1;let body;try{body=cagri(fn,JSON.parse(q.request().postData()||"{}"))}catch(e){return q.fulfill({status:404,contentType:"application/json",body:JSON.stringify({message:String(e.message).slice(0,300)})})}return q.fulfill({status:200,contentType:"application/json",body})}
      return q.fulfill({status:200,contentType:"application/json",body:JSON.stringify(fn in RPC?RPC[fn]:{})})}
    const k=Object.keys(DB1).find(k=>u.includes("/rest/v1/"+k+"?"));return q.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB1[k]:[])})});
  const pg=await ctx.newPage();const HATA=[];pg.on("console",m=>{if(m.text().startsWith('CAKISMA'))console.log(m.text())});pg.on("pageerror",e=>{HATA.push(e.message);console.log("SAYFA HATASI",e.message)});
  await pg.addInitScript(()=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1");localStorage.setItem("y_teryeni","1");localStorage.setItem("y_theme","koyu")});
  await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1300);
  const E=s=>pg.evaluate(s=>window.__E(s),s),bekle=ms=>pg.waitForTimeout(ms||400);
  let n=0;const foto=async ad=>{if(OUT)await pg.screenshot({path:`${OUT}/${String(++n).padStart(2,"0")}-${ad}-${W}.png`})};
  await E(`AUTH.ready=true;S.session={access_token:"x",user:{id:"${usr(ME)}",email:"t@x"}};S.mem={status:"onayli",role:"yonetici",player_id:"${ids[ME-1]}"};S.me="${ids[ME-1]}";S.admin=true;ULT_SRV.ok=true;ULT_SRV.at=Date.now();S.tab='oyun';S.pg={type:'ult',mid:S.matches[0].id};ultOpen(ultPacks().L.find(x=>x.hos));ultSt().kadro=ultAuto(myPid());ultSt().ilkMac=1;ultTerSt().bak=3000;render(true)`);
  // telefondaki kayıt sunucuya (Ultimate+ açılınca bakiye bir kez buradan alınır)
  await E(`(async()=>{ULT_SRV.upd=null;await rpc("ult_save",{p_data:ULT.s,p_pub:ultPub(),p_upd:null})})()`);await bekle(600);
  yaz(sql(`select (data->'ter'->>'bak') from private.ult_state where player_id='${ids[ME-1]}'`)==="3000","telefonun kaydı yerel sunucuda (bakiye 3.000)");

  // A) kapalı: bugünkü Ultimate aynen
  await E(`UP.at=0;upYukle(true)`);await bekle(900);
  yaz(await E("UP.acik")===false,"Ultimate+ kapalıyken ult_ter 'kapali' döndü, telefon kapalı saydı");
  await E(`ultSt().tab='klp';ultSt().kk='gorev';render(true)`);await bekle();
  const sek=await E(`[...document.querySelectorAll('[aria-label=Kulüp] [role=tab]')].map(x=>x.textContent.replace(/\\d+$/,'')).join('·')`);
  yaz(sek==="Görevler·Ödüller·Albüm·Onur","kapalıyken Kulüp menüsü bugünkü gibi: "+sek);
  yaz(sql(`select count(*) from private.ult_ter`)==="0","kapalıyken defter yazılmadı");await foto("kapali");

  // B) aç (yerel deneme: ult_plus.acik_at dolduruldu; 8 gün önce: bu haftanın sponsor hedefleri hazırlanır)
  sql(`insert into private.ult_plus(team_id,acik_at,ter_acilis_sinir) values(1,now()-interval '8 days',2500)`);
  // bu hafta kendi başlattığım 2 Meydan maçı (ilk 3 maçın ikisi) ve bana gelen bir meydan okuma (sayılmaz)
  sql(`insert into private.ult_events(team_id,kind,a,b,k,payload,created_at) values
    (1,'ch','${ids[ME-1]}','${ids[0]}','ch|uc1|a|b','{"h":"${ids[ME-1]}","ga":3,"gb":1,"w":"${ids[ME-1]}","v":23}',now()-interval '50 minutes'),
    (1,'ch','${ids[1]}','${ids[ME-1]}','ch|uc2|a|b','{"h":"${ids[1]}","ga":0,"gb":2,"w":"${ids[ME-1]}","v":23}',now()-interval '40 minutes'),
    (1,'ch','${ids[ME-1]}','${ids[2]}','ch|uc3|a|b','{"h":"${ids[ME-1]}","ga":2,"gb":2,"v":23}',now()-interval '30 minutes')`);
  await E(`UP.at=0;upYukle(true)`);await bekle(1500);
  yaz(await E("UP.acik")===true,"Ultimate+ açıldı");
  const bak0=+sql(`select bak from private.ult_ter_hesap where player_id='${ids[ME-1]}'`);
  yaz(bak0>0&&await E("ultTerSt().bak")===bak0,`bakiye sunucudan okundu ve ekrana yansıdı (${bak0} Ter; açılış sınırı 2.500 + bu haftanın maç Ter'i)`);
  // Seviye Yolu (E1): sunucu alanı yoksa bugünkü sayım; varsa yalnız sunucudan, telefonun kazancı saymaz
  const svS=await E("[upSeviyeXp(),UP.ter.seviye&&UP.ter.seviye.puan,ultSy().xp]");
  yaz(svS[1]!=null&&svS[0]===svS[1]&&svS[2]===svS[1],`Seviye Yolu: puan sunucudaki defterden (ult_ter().seviye), telefon kendisi saymıyor (${svS.join(" / ")})`);
  const sv=await E(`(()=>{const x=UP.ter.seviye;UP.ter.seviye=760;const a=ultSy().xp;ultTer(15,"Sanal maç");ultTer(30,"Galibiyet",1);const b=ultSy();UP.ter.seviye=x;return[a,b.xp,b.lv]})()`);
  yaz(sv[0]===760&&sv[1]===760&&sv[2]===5,`Seviye Yolu: alan gelince puan sunucudan (760 → 5. seviye), telefondaki kazanç eklenmedi (${sv.join(" / ")})`);
  yaz(!/mk2|mk3/.test(require("fs").readFileSync(require("path").join(root,"app.js"),"utf8").match(/ultTer\(i===1\?100:50[^;]*/)[0]),"Meydan Kralı 2. ve 3.: telefon artık beyan göndermiyor (sunucu yazıyor)");
  await E(`ultSt().tab='klp';ultSt().kk='gorev';render(true)`);await bekle();
  const sek2=await E(`[...document.querySelectorAll('[aria-label=Kulüp] [role=tab]')].map(x=>x.textContent.replace(/\\d+$/,'')).join('·')`);
  yaz(sek2==="Kampüs·Hedefler·Müze","açıkken Kulüp menüsü: "+sek2+" (Görevler → Sponsor'a gitti: "+(await E(`document.querySelector('[aria-label=Kulüp] .on').textContent`))+")");
  await E(`ultGit('kampus')`);await bekle(500);await foto("kampus");
  // kampüs durum satırları: sunucunun tek okumasından
  const kd=JSON.parse(cagri("ult_kampus_durum",{}));
  const et=await E(`Object.fromEntries([...document.querySelectorAll('.upk-l')].map(x=>[x.querySelector('b').textContent,(x.querySelector('small')||{}).textContent||'']))`);
  yaz(et["Sponsor ofisi"]===`Sponsor hedefi ${kd.sponsor.tutan} / 3`,`Sponsor ofisi satırı sunucuyla aynı: "${et["Sponsor ofisi"]}"`);
  yaz(/^Artırma .* (başlar|biter)$/.test(et["Pazar"])||kd.pazar.artirma.durum==="bitti",`Pazar satırı: "${et["Pazar"]}" (sunucu: ${kd.pazar.artirma.durum})`);
  yaz(et["Fikstür panosu"]===(kd.fikstur.draft.oynanan?`Draft ${kd.fikstur.draft.oynanan}/4 maç`:"Draft hazır · 4 maç"),`Fikstür satırı: "${et["Fikstür panosu"]}"`);
  yaz(et["Stadyum"]===(kd.stadyum.bu_hafta_lig?et["Stadyum"]:"Bu hafta lig yok"),`Stadyum satırı: "${et["Stadyum"]}"`);
  yaz(Object.keys(et).length===7,"7 binanın adı ekranda: "+Object.keys(et).join(", "));
  // etiketler ve dokunma kutuları birbirinin üstüne binmez (Sv 1, 3, 5 sahneleriyle)
  for(const sv of [1,3,5]){await E(`UP.tes.stadyum.seviye=${sv};UP.tes.antrenman.seviye=${sv};render(true)`);await bekle(250);
    const ust=await E(`(()=>{const k=(sel)=>[...document.querySelectorAll(sel)].map(e=>e.getBoundingClientRect());const ic=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;let n=0;for(const L of [k('.upk-e'),k('.upk-b')])for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(ic(L[i],L[j])){n++;console.log('CAKISMA',JSON.stringify([L[i],L[j]].map(r=>[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)])))}const t=k('.upk-l,.upk-sv,.upk-b').filter(r=>r.height<39.5||r.width<39.5).length;const kis=[...document.querySelectorAll('.upk-l b')].filter(b=>b.scrollWidth>b.clientWidth+1).length;return n+'|'+t+'|'+kis})()`);
    yaz(ust==="0|0|0",`Sv ${sv}: etiket ve dokunma kutusu çakışması / 40 px altı / kısalan bina adı = ${ust.split("|").join(" / ")}`)}
  await E(`UP.at=0;upYukle(true)`);await bekle(1200);
  await foto("kampus-sv");
  // dokunma: bina etiketi doğru sekmeye
  await pg.click('.upk-l:has-text("Sponsor ofisi")');await bekle();yaz(await E("ultSt().tab+'/'+ultSt().kk")==="klp/sponsor","Sponsor ofisi → Kulüp › Sponsor (2 dokunuş)");
  await E(`ultGit('kampus')`);await bekle();await pg.click('.upk-l:has-text("Antrenman sahası")');await bekle();yaz(await E("ultSt().tab+'/'+ultSt().kf")==="kart/gelisim","Antrenman sahası → Takım › Gelişim");
  await E(`ultGit('kampus')`);await bekle();await pg.click('.upk-sv >> nth=0');await bekle(700);
  yaz(await E(`(()=>{const t=document.getElementById('upTes').getBoundingClientRect();return t.top<innerHeight&&t.bottom>0})()`),"SV düğmesi Tesisler'e kaydırdı");await foto("tesisler");

  // C) tesis yükseltme: önce antrenman (destek: tesis toplamı ortancanın altında → yarı fiyat), satır içi onay
  const T0=JSON.parse(cagri("ult_tesis_oku",{}));
  const y0=await E("scrollY");await pg.click('#upTes-antrenman [data-act=ultUpYuk]');await bekle();await foto("tesis-onay");
  yaz(Math.abs(await E("scrollY")-y0)<2,"onay açılınca sayfa zıplamadı (kaydırma yerinde)");
  yaz(await pg.isVisible('#upTes-antrenman .uptes-f.on'),"Yükselt → aynı kartta onay (ayrı ekran yok)");
  await pg.click('#upTes-antrenman [data-act=ultUpOnay]');await bekle(1500);
  const T1=JSON.parse(cagri("ult_tesis_oku",{}));
  yaz(T1.antrenman.seviye===2&&T1.bak===T0.bak-T0.sonraki.antrenman.fiyat,`antrenman sahası 2. seviye; ${T0.sonraki.antrenman.fiyat} Ter düştü${T0.sonraki.antrenman.fiyat<T0.sonraki.antrenman.tam_fiyat?" (Kampüs desteği, tam fiyat "+T0.sonraki.antrenman.tam_fiyat+")":""}; ekrandaki bakiye ${await E("ultTerSt().bak")}`);
  yaz(await E("ultTerSt().bak")===T1.bak,"ekrandaki bakiye sunucudaki bakiyeyle aynı");
  yaz(/Antrenman sahası 2\. seviye/.test(await pg.textContent('#upTes-antrenman')),"kartta yeni seviye satırı");
  // stadyum 2. seviye (sezonun 2. hakkı)
  await pg.click('#upTes-stadyum [data-act=ultUpYuk]');await bekle();await pg.click('#upTes-stadyum [data-act=ultUpOnay]');await bekle(1500);
  const T2=JSON.parse(cagri("ult_tesis_oku",{}));yaz(T2.stadyum.seviye===2&&T2.sezon_hakki.kalan===0,"stadyum 2. seviye; sezon hakkı doldu (2/2)");
  yaz(await pg.isVisible('#upTes-antrenman .btn.dis')&&/2 yükseltmesi kullanıldı · yenisi sezon başında/.test(await pg.textContent('#upTes')),"hak dolunca Yükselt soluk, nedeni tek satır");await foto("hak-doldu");
  // sunucu reddi: eski fiyatla doğrudan çağrı
  const red=JSON.parse(cagri("ult_tesis_yukselt",{p_tesis:"stadyum",p_fiyat:1}));yaz(red.error==="hak"&&await E(`upHata(${JSON.stringify(red)})`)==="Bu sezonun 2 yükseltmesi kullanıldı · yenisi sezon başında",`ret kodu tek satıra çevrildi: ${red.error} → "${await E(`upHata(${JSON.stringify(red)})`)}"`);
  // D) stadyuma ad
  await pg.click('#upTes-stadyum [data-act=ultUpAd]');await bekle();await pg.fill('#upAd','Poyraz Arena');await bekle(200);
  yaz(/12 \/ 20 harf/.test(await pg.textContent('#upAdN')),"harf sayacı: "+await pg.textContent('#upAdN'));await foto("stadyum-ad");
  await pg.click('#upAdK');await bekle(900);
  yaz(sql(`select ad from private.ult_tesis where player_id='${ids[ME-1]}' and tesis='stadyum'`)==="Poyraz Arena","stadyum adı sunucuya yazıldı (Poyraz Arena)");
  await pg.fill('#upAd','x').catch(()=>{});
  yaz(await pg.$('#upAd').then(x=>x?x.getAttribute('maxlength'):null)===null,"kayıttan sonra ad kutusu kapandı");
  // E) sponsor: ilk 3 maç ve ödül
  await E(`ultGit('sponsor')`);await bekle(400);await E(`UP.at=0;upYukle(true)`);await bekle(1500);
  const sp=JSON.parse(cagri("ult_sponsor_say",{}));
  const ilk=await E(`[...document.querySelectorAll('.upsp-m b')].map(x=>x.textContent).join(' | ')`);
  yaz(sp.ilk3.length===2&&ilk==="Meydan 3-1 | Meydan 2-2 | Oynanmadı",`ilk 3 maç kutusu: ${ilk} (gelen meydan okuma sayılmadı)`);
  const tut=sp.hedefler.filter(h=>h.tuttu),odul=+sql(`select count(*) from private.ult_ter where player_id='${ids[ME-1]}' and tur='sponsor'`);
  yaz(odul===tut.length,`tutan hedef ${tut.length}, defterde sponsor ödülü ${odul} satır (bir kez; ${SAY.ult_sponsor_say||0} okuma)`);
  yaz(await E(`document.querySelectorAll('.upsp-k').length`)===3,"3 hedef kartı: "+sp.hedefler.map(h=>h.zorluk+" · "+h.ad+(h.tuttu?" ✓":"")).join(" | "));await foto("sponsor");
  // F) Bugün: sponsor satırı, son hafta satırı (sezonun son haftası: 8 maçlık sezonda 7 maç bitti)
  await E(`S.settings.season_len=3;ultSt().tab='kulup';ultSt().ks='bugun';ULT.bgA=1;render(true)`);await bekle();
  const bg=await E(`[...document.querySelectorAll('.ulbh-ss b,.ulbh-r b')].map(x=>x.textContent)`);
  const bk=await E("UP.ter.bak");
  yaz(bk<=1000||bg.some(x=>x===`Sezon bitiyor · ${(bk-1000).toLocaleString("tr-TR")} Ter silinecek`),`son hafta satırı: ${bg.find(x=>/Sezon bitiyor/.test(x))||"(bakiye 1.000 altında, satır yok)"}`);
  const spAd=await E("(UP.sp.hedefler||[]).map(h=>h.ad)");yaz(spAd.length===3&&spAd.every(a=>bg.includes(a)),"Bugün › Bu hafta'da 3 sponsor satırı: "+spAd.filter(a=>bg.includes(a)).join(" · "));await foto("bugun");
  await pg.click('.ulbh-ss:has-text("Sezon bitiyor") >> nth=0').catch(()=>{});await bekle(700);
  if(bk>1000)yaz(await E("ultSt().tab+'/'+ultSt().kk")==="klp/kampus","son hafta satırı → Kulüp › Kampüs, Tesisler'e");
  await E(`S.settings.season_len=8`);
  // G) paket: önce ult_ter_paket
  const b1=+sql(`select bak from private.ult_ter_hesap where player_id='${ids[ME-1]}'`);
  await E(`ultGit('paket')`);await bekle();await pg.click('[data-act=ultTerAl][data-v="2"]');await bekle(1500);
  const b2=+sql(`select bak from private.ult_ter_hesap where player_id='${ids[ME-1]}'`);
  yaz(b2===b1-400&&await E("S.sheet&&S.sheet.v")==="pack","Paket: sunucu 400 Ter düştü, sonra kartlar açıldı");
  await E(`S.sheet=null;render(true)`);
  // H) satış: kart kayıtta kulüpte olmalı (önce kayıt gönderilir)
  const sat=await E(`(()=>{const c=(ultSt().kulup||[]).map(ultCard).find(c=>c&&ultTerSatilir(c));return c?c.id:null})()`);
  if(sat){await E(`ultGit('sat')`);await bekle();await pg.click(`[data-act=ultTerSat][data-v="${sat}"]`);await bekle();await pg.click('[data-act=ultTerSatOk]');await bekle(1800);
    const s1=sql(`select n from private.ult_ter where player_id='${ids[ME-1]}' and k='sat|${sat}'`);
    yaz(!!s1&&!(await E("ultSt().kulup")).includes(sat),`Kart sat: sunucu ${s1} Ter yazdı, kart kulüpten çıktı`)}
  else yaz(false,"satılacak kart bulunamadı");
  // I) defter bütünlüğü
  yaz(sql(`select (h.bak=(select coalesce(sum(n),0) from private.ult_ter x where x.team_id=1 and x.player_id=h.player_id))::text from private.ult_ter_hesap h where h.player_id='${ids[ME-1]}'`)==="true","defterde bakiye = hareketlerin toplamı");
  // J) yönetici silmesi (rakip keşfi)
  sql(`update private.ult_tesis set ad='Uygunsuz' where player_id='${ids[0]}' and tesis='stadyum'`);
  await E(`S.sheet={type:'ult',v:'kesif',p:'${ids[0]}'};ULT_KS['${ids[0]}']={l:[]};render(true)`);await bekle(1200);
  const silB=await pg.$('[data-act=ultUpAdSil]');if(silB){await silB.click();await bekle(900)}
  yaz(sql(`select coalesce(ad,'')||'|'||ad_silindi from private.ult_tesis where player_id='${ids[0]}' and tesis='stadyum'`)==="|true","yönetici rakip keşfinden uygunsuz adı sildi");
  await E(`S.sheet=null;render(true)`);

  // AÇ-a: açılış haftasında sponsor hedefi yoksa Kulüp › Sponsor'da bugünkü haftalık görevler sürer
  await E(`UP.sp=Object.assign({},UP.sp,{hazir:false,hedefler:[]});ultGit('sponsor')`);await bekle(500);
  const gvA=await E(`[!!document.querySelector('.ulgsy[data-act=ultGvA]'),(document.querySelector('.upsp .ult-n')||{}).textContent||'']`);
  yaz(gvA[0]&&/Pazartesi|hazırlanıyor/.test(gvA[1]),`açılış haftası: sponsor yerine haftalık görevler sürüyor ("${gvA[1]}")`);await foto("acilis-haftasi");
  await E(`UP.at=0;upYukle(true)`);await bekle(1200);

  // 2c · Ultimate+ açıkken sezon değişimi: Ter ve Seviye Yolu'nu yalnız sunucu, bir kez kırpar; telefon dokunmaz
  const t0=await E(`(()=>{const t=ultTerSt(),b=t.bak;ultTerSezon(t,'eski',0);return[b,t.bak]})()`);
  yaz(t0[0]===t0[1],`açıkken telefondaki sezon sonu Ter'e dokunmadı (${t0[0]} → ${t0[1]})`);
  const t1=await E(`(()=>{const a=UP.acik;UP.acik=null;const t=ultTerSt(),b=t.bak;ultTerSezon(t,'eski',0);const r=[b,t.bak,ultSt().upOn];UP.acik=a;return r})()`);
  yaz(t1[0]===t1[1]&&t1[2]===1,`sunucu henüz okunmadan (uygulama yeni açılırken) da telefon kırpmadı; son bilinen durum kayıtta (${t1[0]} → ${t1[1]})`);
  const sz0=+sql(`select private.ult_sezon(1)`),bk0=+sql(`select bak from private.ult_ter_hesap where player_id='${ids[ME-1]}'`);
  sql(`insert into public.matches(date,state,season,finished_at,team_id) values(current_date-1,'bitti',${sz0},now()-interval '1 day',1);
       update public.settings set season_closed=${sz0} where id=1; insert into public.matches(date,state,team_id) values(current_date+2,'kayit',1)`);
  yaz(+sql(`select private.ult_sezon(1)`)===sz0+1,`sunucuda sezon ${sz0} → ${sz0+1}`);
  await E(`UP.at=0;upYukle(true)`);await bekle(1500);await E(`UP.at=0;upYukle(true)`);await bekle(1500);
  const bk1=+sql(`select bak from private.ult_ter_hesap where player_id='${ids[ME-1]}'`),nSz=+sql(`select count(*) from private.ult_ter where player_id='${ids[ME-1]}' and tur='sezon'`);
  const ek=await E(`[ultTerSt().bak,UP.ter.seviye.puan,ultSy().lv]`);
  yaz(bk1===Math.min(1000,Math.max(400,bk0))&&nSz===1,`sezon değişimi: sunucu bakiyeyi bir kez 400–1.000'e çekti (${bk0} → ${bk1}; sezon satırı ${nSz})`);
  yaz(ek[0]===bk1&&ek[1]===0&&ek[2]===0,`ekranda bakiye sunucuyla aynı ve Seviye Yolu 0 (${ek.join(" / ")})`);
  yaz(+sql(`select sum(n) from private.ult_ter where player_id='${ids[ME-1]}'`)===bk1,"sezon değişiminden sonra da bakiye = hareketlerin toplamı");
  // kapalıyken bugünkü kural sürer: telefon kendisi 400–1.000'e çeker
  const t2=await E(`(()=>{const a=UP.acik,o=ultSt().upOn;UP.acik=false;ultSt().upOn=0;const t=ultTerSt(),b=t.bak;t.bak=5000;ultTerSezon(t,'eski',0);const r=t.bak;t.bak=b;UP.acik=a;ultSt().upOn=o;return r})()`);
  yaz(t2===1000,`kapalıyken telefondaki sezon sonu bugünkü gibi (5.000 → ${t2})`);
  yaz(!HATA.length,"sayfa hatası yok"+(HATA.length?": "+HATA.join(" | "):""));
  console.log(hata?`\n${hata} denetim düştü.`:"\nTamam.");process.exitCode=hata?1:0;
  await b.close();srv.close();ps("postgres",`drop database if exists ${DB}`)})().catch(e=>{console.error(e);process.exit(1)});
