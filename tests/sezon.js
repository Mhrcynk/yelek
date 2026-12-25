// Sezon ve kupa birlikte (25 Aralık): kupa bitmeden sezon kapanmaz, kayan hafta sonrakileri de kaydırır, ara hafta atlanır,
// skor girilince puan durumu hemen işlenir, final ertelenebilir. Uydurma veri; gerçek sunucuya bağlanmaz.
const fs=require("fs"),path=require("path");const src=fs.readFileSync(path.join(__dirname,"yeni.js"),"utf8");const head=src.slice(0,src.indexOf("(async()=>{"));
const YARDIM=`(()=>{const b0=S.matches.find(m=>m.state==='bitti');window.__b0=b0;window.__D=g=>{const d=new Date(2027,0,4+g);return ymd(d)};
 window.__kur=()=>{S.matches=S.matches.filter(m=>+m.season===1&&m.state==='bitti');S.settings.season_closed=1;S.settings.season_len=13;S.settings.cup=null;S.yr=null;S.matches.push({...b0,id:'acik',season:null,state:'kayit',date:__D(0),team_a:[],team_b:[],lineup_a:[],lineup_b:[],cap_a:null,cap_b:null,score_a:null,score_b:null,stats:{},motm:null});compute();const c=cupKura().cup;S.settings.cup=c;S.matches=S.matches.filter(m=>m.id!=='acik');compute();return c.season};
 window.__mac=(g,o)=>{o=o||{};const c=S.settings.cup,m={...b0,id:'x'+g+(o.ek||''),season:o.acik?null:2,track:o.bekle?null:{_yok:true},state:o.acik?'kayit':'bitti',date:__D(g*7),score_a:o.acik?null:3,score_b:o.acik?null:1,vote_on:false,calc:null};if(o.acik){m.team_a=[];m.team_b=[];m.stats={}}
  if(!o.lig){const n=cupNext(c);m.cap_a=cupSide(c,n,'a');m.cap_b=cupSide(c,n,'b');c.res[n.id]={mid:m.id,sa:'A'}}else{m.cap_a=m.cap_b=null}S.matches.push(m);compute();return m.id};1})()`;
(async()=>{eval(head+"globalThis.__srv=srv;globalThis.__DB=DB;globalThis.__ids=ids;globalThis.__cr=chromium;");const srv=globalThis.__srv,DB=globalThis.__DB,ids=globalThis.__ids;
await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const b=await globalThis.__cr.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const calls=[];
await ctx.route(/\/rest\/v1\//,r=>{const u=r.request().url();if(u.includes("/rpc/")){const f=u.split("/rpc/")[1].split("?")[0];calls.push([f,r.request().postData()||""]);return r.fulfill({status:200,contentType:"application/json",body:f==="player_ages"?"[]":'{"ok":true}'})}const k=Object.keys(DB).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB[k]:[])})});
const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(String(e).slice(0,200)));await pg.addInitScript(()=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1")});
await pg.goto("http://localhost:"+port+"/");await pg.waitForTimeout(1500);const E=s=>pg.evaluate(s=>window.__E(s),s);const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};const T=async(ad,f)=>{try{await f()}catch(e){fails.push(ad+": "+String(e).slice(0,200))}};
await E(`AUTH.ready=true;S.session={access_token:"x",user:{id:"u1",email:"t@x"}};S.mem={status:"onayli",role:"yonetici",player_id:"${ids[4]}"};S.me="${ids[4]}";S.admin=true;1`);await E(YARDIM);
const txt=async t=>{await E(`S.sheet=null;S.view=null;S.tab='${t}';render(true)`);await pg.waitForTimeout(450);return(await pg.evaluate(()=>document.getElementById("view").innerText)).replace(/\n+/g," | ")};
const tarih=()=>E("S.settings.cup.order.map(id=>cupWkTarih(S.settings.cup,id))");

await T("Tarihler",async()=>{ok(await E("__kur()")===2,"kupa 2. sezonun değil");await E("__mac(0);__mac(1);__mac(2,{acik:1})");let L=await tarih();ok(L[3]==="2027-01-25"&&L[12]==="2027-03-29","normal takvim: "+L.join(" "));
  await E("S.matches.find(m=>m.id==='x2').date=__D(21);1");L=await tarih();ok(L[2]==="2027-01-25"&&L[3]==="2027-02-01"&&L[12]==="2027-04-05"&&new Set(L).size===13,"3. hafta kayınca: "+L.join(" "));
  const f=await txt("gecmis");ok((f.match(/25 Oca/g)||[]).length===1,"fikstürde aynı tarih iki kez");
  await E("S.settings.cup.ara=['2027-02-08','2027-03-08'];1");L=await tarih();ok(!L.includes("2027-02-08")&&!L.includes("2027-03-08")&&L[12]==="2027-04-19","ara hafta atlanmadı: "+L.join(" "))});

await T("Kupa bitmeden sezon kapanmaz",async()=>{await E("__kur()");for(let i=0;i<12;i++)await E(`__mac(${i})`);await E("__mac(12,{lig:1})");
  let r=await E("({len:sLen(),bitti:seasonDone(2),yr:curYr(),kal:kupaKalan(2),son:cupWkTarih(S.settings.cup,'f'),h:cupHafta(S.settings.cup,'f')})");ok(r.len===14&&!r.bitti&&r.yr===2&&r.kal===1&&r.son==="2027-04-05"&&r.h===14,"final kalınca: "+JSON.stringify(r));
  await E("__mac(13,{acik:1})");r=await E("({len:sLen(),yr:curYr(),cup:!!CUP(),f:cupMatch(CUP(),'f')?.id})");ok(r.len===14&&r.yr===2&&r.cup&&r.f==="x13","14. maç açılınca: "+JSON.stringify(r));
  const k=await txt("kupa");ok(!/Kurayı Çek/.test(k),"Kupa ekranı kuraya döndü");const a=await txt("mac");ok(/Hafta 14 \| ?\/ 14|Hafta 14/.test(a),"Ana hafta 14 değil: "+a.slice(0,80));const f=await txt("gecmis");ok(/14\. Hafta/.test(f)&&!/15\. Hafta/.test(f),"fikstürde 14 hafta yok");
  await E("{const m=S.matches.find(x=>x.id==='x13');Object.assign(m,{...__b0,id:'x13',date:m.date,cap_a:m.cap_a,cap_b:m.cap_b,season:2,state:'bitti',score_a:2,score_b:1,track:{_yok:true},vote_on:false,calc:null});compute()}");
  r=await E("({bitti:seasonDone(2),len:sLen(),t:(pvTorenVar()||{}).n,k:!!((pvTorenVar()||{K:{}}).K['Yelek Kupası'])})");ok(r.bitti&&r.len===14&&r.t===2&&r.k,"final bitince: "+JSON.stringify(r))});

await T("Araya kupasız hafta girince sıra",async()=>{await E("__kur()");for(let i=0;i<6;i++)await E(`__mac(${i})`);await E("__mac(6,{lig:1});__mac(7,{acik:1})");const r=await E("({len:sLen(),h:cupHafta(CUP(),CUP().order[6]),h2:cupHafta(CUP(),CUP().order[7]),d:cupWkTarih(CUP(),CUP().order[7])})");ok(r.len===14&&r.h===8&&r.h2===9&&r.d==="2027-03-01","kupasız hafta: "+JSON.stringify(r));
  const f=await txt("gecmis");const i7=f.indexOf("7. Hafta"),i8=f.indexOf("8. Hafta");ok(i7>0&&/15 Şub/.test(f.slice(i7,i8)),"kupasız hafta kendi tarihinde değil: "+f.slice(i7,i8))});

await T("Hükmende sezon uzamaz",async()=>{await E("__kur()");for(let i=0;i<12;i++)await E(`__mac(${i})`);await E("S.settings.cup.res.f={hk:'a'};__mac(12,{lig:1})");const r=await E("({len:sLen(),bitti:seasonDone(2)})");ok(r.len===13&&r.bitti,"hükmen final: "+JSON.stringify(r))});

await T("Skor girilince puan durumu",async()=>{await E("__kur()");await E("__mac(0,{bekle:1})");const r=await E("({fin:fin().filter(m=>m.season===2).length,finS:finS().filter(m=>m.season===2).length,lig:(ynSira()||{L:[]}).L.length,odul:!!(seasonAwards(2)||{}).champ})");ok(r.fin===0&&r.finS===1&&r.lig>=10&&!r.odul,"bekleyen maç: "+JSON.stringify(r));
  const l=await txt("lig");ok(/\| 3 \|/.test(l),"tabloda 3 puan yok: "+l.slice(0,200));const s=await txt("sezon");ok(/Gol [Kk]ralı \| [1-9]/.test(s)&&/Sezonun [Oo]yuncusu \| –/.test(s),"istatistik: "+s.slice(0,160));
  const a=await txt("mac");ok(/Hafta 1 /.test(a),"Ana haftası: "+a.slice(0,60));
  await E("S.fol=true;compute();1");ok(await E("fin().filter(m=>m.season===2).length")===1,"takipçide maç bekliyor görünüyor");await E("S.fol=false;compute();1")});

await T("Final haftası altın kart",async()=>{await E("__kur()");for(let i=0;i<12;i++)await E(`__mac(${i})`);await E("__mac(12,{acik:1})");const a=await txt("mac");ok(/Kupa Finali/i.test(a)&&await pg.locator('#view .yn-m3-fin').count()===1,"final kartı: "+a.slice(0,160));await E("__kur();__mac(0,{acik:1})");await txt("mac");ok(await pg.locator('#view .yn-m3-fin').count()===0,"ilk turda altın kart")});

await T("Finali ertele",async()=>{await E("__kur()");for(let i=0;i<12;i++)await E(`__mac(${i})`);await E("__mac(12,{acik:1});S.sheet=null;S.tab='kupa';S.f.kupaTur='';render(true)");await pg.waitForTimeout(500);
  const btn=pg.locator('#view [data-act="cupErt"]');ok(await btn.count()===1,"finalde Ertele yok");if(await btn.count()){calls.length=0;await btn.first().click();await pg.waitForTimeout(300);await pg.locator('#view [data-act="cupErt"]').first().click();await pg.waitForTimeout(900);
   const c=calls.find(c=>c[0]==="admin_cup_save");ok(c&&!JSON.parse(c[1]).p_cup.res.f,"final maçtan ayrılmadı: "+JSON.stringify(calls.map(x=>x[0])))}});

await T("Önerilen gün",async()=>{const r=await E("(()=>{__kur();const d=parseYmd(nextDay(+S.settings.day));S.matches.push({...__b0,id:'bugun',date:ymd(d),season:2,track:{_yok:true}});const h=new Date(d);h.setDate(h.getDate()+7);S.settings.cup.ara=[ymd(h)];compute();const e=new Date(d);e.setDate(e.getDate()+14);return[oneriGun(),ymd(e)]})()");ok(r[0]===r[1],"önerilen gün: "+r.join(" / "))});
// 25 Aralık: onaylanan öneriler (Ara Hafta takvimi, Sıra Sende tek kutu, tören kartı ve bir kez açılma, Sezon Özetin, seri, kapalı zil)
await T("Ara Hafta takvimi",async()=>{await E("__kur()");await E("__mac(0);__mac(1,{acik:1});S.sheet=null;S.view=null;S.f={ysub:'set:sezon'};S.tab='yonet';render(true)");await pg.waitForTimeout(400);
  const say=()=>pg.evaluate(()=>({n:document.querySelectorAll('.yw-tkv button').length,kap:document.querySelectorAll('.yw-tkv button[disabled]').length,ara:document.querySelectorAll('.yw-tkv .ara').length,son:(document.querySelector('.yw-tkv .son')||{}).innerText,et:[...document.querySelectorAll('.yk-et')].map(x=>x.innerText).join(' ')}));
  let r=await say();ok(r.n===13&&r.kap===2&&r.ara===0&&/29 Mar/.test(r.son)&&/29 mart/i.test(r.et),"takvim: "+JSON.stringify(r));
  await pg.locator('.yw-tkv button[data-v="2027-03-08"]').click();await pg.waitForTimeout(250);r=await say();ok(r.n===14&&r.ara===1&&/5 Nis/.test(r.son),"ara verince: "+JSON.stringify(r));
  await pg.locator('.yw-tkv button[data-v="2027-03-08"]').click();await pg.waitForTimeout(250);r=await say();ok(r.n===13&&r.ara===0,"ara geri alınca: "+JSON.stringify(r));
  await pg.locator('.yw-tkv button[data-v="2027-02-08"]').click();await pg.waitForTimeout(250);calls.length=0;await pg.locator('#view [data-act="seasonSave"]').click();await pg.waitForTimeout(2500);
  const c=calls.find(c=>c[0]==="admin_cup_save");ok(c&&JSON.stringify(JSON.parse(c[1]).p_cup.ara)==='["2027-02-08"]'&&JSON.parse(c[1]).p_cup.order.length===13&&calls.some(c=>c[0]==="admin_season"),"kayıt: "+JSON.stringify(calls.map(x=>x[0])))});

await T("Sıra Sende",async()=>{await E("__kur()");await E("__mac(0,{acik:1})");await E(`{const me=myPid(),m=S.matches.find(x=>x.id==='x0');m.id='acik';const L=S.players.filter(p=>!p.guest).map(p=>p.id);const o=[me,...L.filter(x=>x!==me)].slice(0,14);const d=new Date(Date.now()+3*864e5);Object.assign(m,{state:'takim',date:ymd(d),team_a:o.slice(0,7),team_b:o.slice(7),lineup_a:o.slice(0,7),lineup_b:o.slice(7)});S.mem.minor=false;S.mem.noage=false;BET.lists[me]={ok:true,rows:[]};DU.rows=[];S.admin=false;compute()}`);
  const L=()=>E("zSiraIsler().filter(x=>x.g).map(x=>x.t)");let r=await L();ok(r.length===2&&/Tahmin/.test(r[0])&&/^3 /.test(r[1]),"iki satır yok: "+JSON.stringify(r));
  await E("BET.lists[myPid()].rows=[{id:'k',m:'acik',z:'acik',legs:[],st:100,odd:2}];DU.rows=[0,1,2].map(i=>({id:i,m:'acik',a:myPid(),b:S.matches.find(x=>x.id==='acik').team_b[i],s:'bekliyor',k:'gol'}));1");r=await L();ok(r.length===0,"iş bitince kalkmadı: "+JSON.stringify(r));
  await E("BET.lists[myPid()].rows=[];S.mem.minor=true;DU.rows=[];1");r=await L();ok(r.length===1&&/Düello/.test(r[0]),"18 yaş altında Tahmin satırı: "+JSON.stringify(r));
  await E("{const m=S.matches.find(x=>x.id==='acik');const d=new Date(Date.now()-3600e3);m.date=ymd(d);m.time=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');S.mem.minor=false;1}");r=await L();ok(r.length===0,"maç başladıktan sonra satır duruyor: "+JSON.stringify(r));await E("S.admin=true;1")});

await T("Ödül töreni kartı ve özet",async()=>{await E("__kur();S.sheet=null;S.view=null;S.story=null;S.f={};localStorage.removeItem('y_trn_1');LS.del('y_trn_'+TID);BET.lists={[myPid()]:{ok:true,rows:[]}};BET.at['list'+myPid()]=Date.now();1");let a=await txt("mac");ok(/1\. SEZON BİTTİ \| Ödül Töreni \| Töreni İzle/.test(a),"kart yok: "+a.slice(0,200));
  const r=await E("(()=>{S.tab='lig';const l=torenAc();S.tab='mac';const x=torenAc();const st=S.story&&S.story.P.map(p=>p.k);stClose();const y=torenAc();return{l,x,y,st}})()");ok(!r.l&&r.x===true&&r.y===false&&r.st.filter(k=>/zt-oz/.test(k)).length===3,"bir kez açılma: "+JSON.stringify(r));
  const o=await E("ozSayfa(1,myPid()).map(p=>typeof p.h==='function'?p.h():p.h)");ok(o.length===3&&!/NaN|undefined|Infinity|null/.test(o.join(" ")),"özet sayfaları: "+o.join(" ").match(/.{20}(NaN|undefined|Infinity|null).{20}/));
  const top=await E("(()=>{const me=myPid();const L=((S.stats[me]||{}).hist||[]).filter(h=>h.kind==='oynadi'&&yrOf(h.m)===1);return L.length})()");ok(new RegExp('<b class="num">'+top+'</b><small>Maç').test(o[0]),"özet maç sayısı "+top);
  await E("S._route='toren';routeTab('toren');routeAfter();1");await pg.waitForTimeout(200);ok(await E("!!S.story&&S.story.season===1"),"#toren töreni açmadı");await E("stClose();1");
  await E("__mac(0)");a=await txt("mac");ok(!/Töreni İzle/.test(a),"yeni sezonun ilk maçından sonra kart duruyor")});

await T("Seri ve kapalı zil",async()=>{const r=await E("(()=>{const me=myPid();BET.tbl={seri:{[me]:{n:4,m:5}}};const x=[ytAlev(me),ytSeriKart(me),ytAlev('yok'),ytSeriKart('yok')];BET.tbl=null;const y=[ytAlev(me),ytSeriKart(me)];S.memList=S.players.slice(0,3).map((p,i)=>({user_id:'u'+i,player_id:p.id,status:'onayli',role:'uye',bil:i===1?false:i===2?undefined:true}));const h=ykUyeler();S.memList=null;return{x,y,z:(h.match(/yk-zil/g)||[]).length}})()");
  ok(/4/.test(r.x[0])&&/4 Hafta Seri/.test(r.x[1])&&/En uzun 5/.test(r.x[1])&&!r.x[2]&&!r.x[3]&&!r.y[0]&&!r.y[1]&&r.z===1,"seri/zil: "+JSON.stringify(r).slice(0,300))});

if(errs.length)fails.push("sayfa hatası: "+[...new Set(errs)].join(" | "));await b.close();srv.close();
if(fails.length){console.log("HATA\n- "+fails.join("\n- "));process.exit(1)}console.log("Tamam: sezon ve kupa birlikte ilerliyor, puan durumu hemen işleniyor.")})();
