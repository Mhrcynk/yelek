// Bakım 1 · süre ve Meydan Kralı mantık denemesi (Ekranlar): uygulamanın içinde, sahte veriyle.
// Çalıştır: node tests/bakim1-sure.js   (Playwright gerekli). Gerçek veri ve sunucu kullanmaz.
const http=require("http"),fs=require("fs"),path=require("path");
const {chromium}=require("playwright");
const root=require("path").join(__dirname,"..");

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
let _s=7;const rnd=()=>{_s=(_s*9301+49297)%233280;return _s/233280};const attrs=()=>{const a={};for(const k of["hiz","sut","pas","dri","def","fiz"])a[k]=60+Math.round(rnd()*22);return a};
const players=AD.map((n,i)=>({id:uid(i+1),name:n+" Test"+i,pos:POS[i],epos:null,alt_pos:null,no:String(i+1),attrs:attrs(),status:{type:"hazir"},status_log:[],created_at:"2026-01-01T00:00:00Z",archived:false,photo_v:0,guest:false,yedek:false}));
const ids=players.map(p=>p.id);
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const soon=new Date(Date.now()+3*36e5);// 3 saat sonra: geri sayım görünmeli
const mk=(k,date,time,state,sa,sb)=>({id:uid(100+k),date,time,state,kind:"ic",archived:false,season:1,rsvp:{},rsvp_at:{},late:{},
  team_a:ids.slice(0,7),team_b:ids.slice(7),form_a:"2-3-1",form_b:"2-3-1",lineup_a:ids.slice(0,7),lineup_b:ids.slice(7),pos_a:null,pos_b:null,
  score_a:sa,score_b:sb,stats:state==="bitti"?{[ids[5]]:{g:2,a:0},[ids[8]]:{g:1,a:1}}:{},votes:{},motm:state==="bitti"?ids[5]:null,cap_a:ids[0],cap_b:ids[7],preds:{},links:null,gol_id:null,fiy_id:null,
  tac_a:null,tac_b:null,opponent:null,name_a:"Kırmızılar",name_b:"Maviler",created_at:date+"T10:00:00Z",finished_at:state==="bitti"?date+"T22:00:00Z":null,notes:null});
const past=n=>ymd(new Date(Date.now()-n*864e5));
const DB1={settings:[{id:1,logo_v:0,group_name:"Test FC",field_name:"Test Saha",day:1,time:"21:00",team_a_name:"Kırmızılar",team_b_name:"Maviler",season_len:8,season_closed:0,gate:true,slug:"test",followable:true}],
  players,matches:[mk(3,ymd(soon),String(soon.getHours()).padStart(2,"0")+":"+String(soon.getMinutes()).padStart(2,"0"),"takim",null,null),mk(2,past(1),"21:00","bitti",3,2),mk(1,past(8),"21:00","bitti",1,1)],season_votes:[],player_photos:[]};
const DB0={...DB1,settings:[{...DB1.settings[0],id:6,field_name:"Yeni Saha",followable:false}],players:players.slice(0,3),matches:[]};
const OWNER="d8bac3ce-40c8-4ef7-babe-0732872cd273";

const RPC={team_rev:{r:1,p:1},player_ages:[],my_membership:{status:"onayli",role:"yonetici",player_id:ids[4]},
  teams_hub:{mine:[{id:1,name:"Test FC",slug:"test",tag:"yonetici"}],all:[{id:1,name:"Test FC",slug:"test",followable:true,players:14},{id:9,name:"Başka FC",slug:"baska",followable:true,players:9}]},
  platform_teams:{ok:true,rows:[{id:1,name:"Test FC",slug:"test",active:true,pending:false,followable:true,players:14,members:5,matches:2,owner:"Test"}]},
  platform_errors:{ok:true,rows:[]},platform_backup_info:{ok:true,last_used:null,uses:0},my_account_check:{solo_admin:[]},
  follow_set:{ok:true},platform_backup_key:{ok:true},log_error:null,my_teams:[],my_follows:[]};


const T=[];const ok=(ad,k,ek)=>{T.push([ad,!!k]);console.log((k?"tamam ":"HATA  ")+ad+(ek&&!k?" · "+ek:""))};
(async()=>{
  const src=fs.readFileSync(path.join(root,"app.js"),"utf8");
  ok("ultKilitYan yalnız oynanmış maç işleyicisinden çağrılıyor",(src.match(/ultKilitYan\(/g)||[]).length===2&&/ultSureMac[\s\S]{0,1400}ultKilitYan\(ids\)/.test(src));
  await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|cdn|jsdelivr|unpkg/,r=>r.abort());
  await ctx.route(/\/rest\/v1\//,r=>{const u=r.request().url();
    if(u.includes("/rpc/")){const fn=u.split("/rpc/")[1].split("?")[0];return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(fn in RPC?RPC[fn]:{})})}
    const k=Object.keys(DB1).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB1[k]:[])})});
  const pg=await ctx.newPage();const hata=[];pg.on("pageerror",e=>hata.push(e.message));
  await pg.addInitScript(()=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1");localStorage.setItem("y_teryeni","1")});
  await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1300);
  const E=s=>pg.evaluate(s=>window.__E(s),s);
  await E(`AUTH.ready=true;S.session={access_token:"x",user:{id:"u1",email:"t@x"}};S.mem={status:"onayli",role:"yonetici",player_id:"${ids[4]}"};S.me="${ids[4]}";S.admin=true;ULT_SRV.ok=true;ULT_SRV.at=Date.now();ULT_SRV.ev=ULT_SRV.ev||[];ultSt();1`);
  const me=ids[4],o2=ids[1],o3=ids[2];

  // ---- Meydan Kralı (B-A-2) ----
  await E(`window.__F=[];window.__Y={ok:true,yok:true};const of=window.fetch;window.fetch=(u,o)=>{if(String(u).includes("ult-skor")){__F.push(JSON.parse(o.body));return Promise.resolve({json:()=>Promise.resolve(__Y)})}return of(u,o)};
    ultMkErken=()=>false;ULT_MK.ev=[];ULT_MK.c=null;ultMkTablo=o=>({ok:[{id:"${me}",p:50},{id:"${o2}",p:40},{id:"${o3}",p:30}],tum:[],wk:ultMkWk(o),kral:null});ULT_ON.L=[];ULT_ON.at=Date.now();ultSt().mkOd=[];ultSt().kralW=null;1`);
  await E(`ultMkKontrol();1`);await pg.waitForTimeout(200);
  let r=await E(`({od:ultSt().mkOd.slice(),f:__F.length,w1:ultMkWk(-1)})`);
  ok("sunucu boş dönünce hafta işaretlenmiyor",!r.od.includes(r.w1),JSON.stringify(r));
  ok("sunucuya geçen hafta için bir kez soruldu",r.f===1,JSON.stringify(r));
  await E(`ultMkKontrol();ultMkKontrol();1`);await pg.waitForTimeout(150);
  r=await E(`({f:__F.length})`);ok("yeniden deneme hemen değil, aralıkla",r.f===1,JSON.stringify(r));
  await E(`ULT_MK.srvT[ultMkWk(-1)]=Date.now()-6e5;__Y={ok:false,error:"x"};ultMkKontrol();1`);await pg.waitForTimeout(150);
  r=await E(`({od:ultSt().mkOd.slice(),f:__F.length,w1:ultMkWk(-1)})`);ok("süre geçince yeniden soruluyor; hatada yine işaretlenmiyor",r.f===2&&!r.od.includes(r.w1),JSON.stringify(r));
  await E(`ULT_MK.srvT[ultMkWk(-1)]=Date.now()-2e7;__Y={ok:true,wk:ultMkWk(-1),p:"${o2}",uc:["${o2}","${me}","${o3}"]};ultMkKontrol();1`);await pg.waitForTimeout(250);
  r=await E(`({od:ultSt().mkOd.slice(),w1:ultMkWk(-1),kralW:ultSt().kralW,rec:!!ultMkKayit(ultMkWk(-1)),an:(ultSt().anQ||[]).filter(a=>a.id==="mk"+ultMkWk(-1)).map(a=>a.t)})`);
  ok("sunucu kaydı gelince hafta işlendi",r.od.includes(r.w1)&&r.rec,JSON.stringify(r));
  ok("sıra sunucunun ilk 3'ünden: telefonda 1. olan sunucuda 2. → 2.lik ödülü",r.an[0]==="Meydan'da 2. oldun"&&!r.kralW,JSON.stringify(r));
  await E(`__Y={ok:true,wk:ultMkWk(-1),p:"${me}"};ULT_MK.srvT={};1`);r=await E(`const n=__F.length;ultMkKontrol();({n,f:__F.length})`);
  ok("işlenmiş hafta için sunucuya bir daha sorulmuyor",r.f===r.n,JSON.stringify(r));

  // ---- süreli kartlar (D-3) ----
  r=await E(`const st=ultSt();st.yz=[];const id=ultYzVer("ikon",Math.random,"Deneme");const y=st.yz.find(x=>x.id===id);({gun:Math.round((y.bit-y.at)/864e5),ak:ultYzAk(y),k:ultYzKal(y).t})`);
  ok("İkon 14 gün, etiket \"14 gün\"",r.gun===14&&r.ak&&r.k==="14 gün",JSON.stringify(r));
  r=await E(`const id=ultYzVer("yildiz",Math.random,"Deneme");const y=ultSt().yz.find(x=>x.id===id);({gun:Math.round((y.bit-y.at)/864e5),k:ultYzKal(y).t})`);
  ok("Yıldız 7 gün",r.gun===7&&r.k==="7 gün",JSON.stringify(r));
  r=await E(`const y=ultSt().yz[1];y.bit=ultNow()+5*36e5;const k=ultYzKal(y);({t:k.t,u:k.u,son:k.son})`);ok("son 24 saatte köşede \"Son gün\", listede \"Bugün bitiyor\"",r.t==="Son gün"&&r.u==="Bugün bitiyor"&&r.son,JSON.stringify(r));
  r=await E(`const st=ultSt();st.yz.push({id:"yz-yildiz-eski",lv:"yildiz",pid:"${o2}",base:70,r:79,left:3,at:ultNow()-2*864e5,n:"eski"});ultYzSure();const y=st.yz.find(x=>x.id==="yz-yildiz-eski");({gun:Math.round((y.bit-y.bas)/864e5),bas:Math.abs(y.bas-ultNow())<12e4,g1:y.g1,k:ultYzKal(y).t})`);
  ok("G-1: eski Yıldız yeni süreyi geçiş anından alır (7 gün, bas + g1)",r.gun===7&&r.bas&&r.g1===1&&r.k==="7 gün",JSON.stringify(r));
  r=await E(`const st=ultSt();const y=st.yz[0];st.kadro=st.kadro||[];st.kadro[0]=y.id;y.bit=ultNow()-1000;ultYzSure();({bitti:!!y.bitti,kadro:st.kadro[0]!==y.id,an:(st.anQ||[]).some(a=>a.id==="yzbit-"+y.id),kart:!!ultCard(y.id),alb:ultAlbCards().some(c=>c.id===y.id&&c.bitti)})`);
  ok("süresi biten kart kadrodan çıktı",r.bitti&&r.kadro&&!r.kart,JSON.stringify(r));
  ok("bitince gelen kutusuna Bilgi düştü (B-İ-20) ve albümde duruyor",r.an&&r.alb,JSON.stringify(r));
  r=await E(`const st=ultSt();(st.anQ||[]).filter(a=>String(a.id).startsWith("yzbit-")).map(a=>[a.t,a.n])`);ok("Bilgi metni: \"… 14 günü doldu\", \"albümünde duruyor; kadrodaki yerine … geçti\"",r.length===1&&/İkon kartının 14 günü doldu$/.test(r[0][0])&&/^Kart albümünde duruyor; kadrodaki yerine .+ geçti\.$/.test(r[0][1]),JSON.stringify(r));
  r=await E(`const st=ultSt();const n=(st.anQ||[]).length;ultYzSure();({n,m:(st.anQ||[]).length})`);ok("Bilgi bir kez",r.n===r.m);
  // Formda (D-13): 24 saat, kalan saat; yenisi eskisinin yerine geçer
  r=await E(`const st=ultSt(),at=ultNow(),a={id:"yz-formda-a",lv:"formda",pid:"${o2}",base:70,r:72,left:1,bit:at+24*36e5,at,n:"Formda"};st.yz.push(a);st.kadro[4]=a.id;const k=ultYzKal(a);
    a.bit=ultNow()+30*6e4;const k2=ultYzKal(a);a.bit=at+24*36e5;
    // ikinci Formda: ultFormdaVer'in yer değiştirme kısmı
    const b={id:"yz-formda-b",lv:"formda",pid:"${o3}",base:70,r:72,left:1,bit:at+24*36e5,at,n:"Formda"};for(const o of st.yz)if(o.lv==="formda"&&!o.bitti&&o.id!==b.id){o.bitti=1;o.left=0;const i=st.kadro.indexOf(o.id);if(i>-1)st.kadro[i]=b.id}st.yz.push(b);
    ({k:k.t,k2:k2.t,akA:ultYzAk(a),akB:ultYzAk(b),kadro:st.kadro[4],tek:st.yz.filter(y=>y.lv==="formda"&&ultYzAk(y)).length})`);
  ok("Formda 24 saat, köşede kalan saat (\"24 saat\", son saatte \"Son saat\")",r.k==="24 saat"&&r.k2==="Son saat",JSON.stringify(r));
  r=await E(`String(ultFormdaVer).includes("o.lv===\\"formda\\"&&!o.bitti")`);
  ok("yeni Formda eskisinin yerine geçer, aynı anda bir tane (kod)",r,String(r));
  // eski Formda kaydı 1 güne çevrilir
  r=await E(`const st=ultSt();st.yz.push({id:"yz-formda-eski",lv:"formda",pid:"${o2}",base:70,r:72,left:3,at:ultNow()-2*864e5,n:"Formda"});ultYzSure();const y=st.yz.find(x=>x.id==="yz-formda-eski");!!y.bitti`);
  ok("G-1: daha yeni bir Formda varken eski Formda biter (aynı anda bir tane)",r===true,String(r));
  r=await E(`const st=ultSt(),yed=st.yz;st.yz=[{id:"yz-formda-e2",lv:"formda",pid:"${o2}",base:70,r:72,left:2,at:ultNow()-3*864e5,n:"Formda"},{id:"yz-formda-e1",lv:"formda",pid:"${o3}",base:70,r:72,left:3,at:ultNow()-5*864e5,n:"Formda"},{id:"yz-yildiz-srv",lv:"yildiz",pid:"${o3}",base:70,r:79,left:1,at:ultNow()-5*864e5,bas:ultNow()-36e5,bit:ultNow()+6*864e5,g1:1,n:"x"}];ultYzSure();
    const [a,b,c]=st.yz;const o={aSa:Math.round((a.bit-a.bas)/36e5),aAk:ultYzAk(a),bBitti:!!b.bitti,cAyni:c.bit>ultNow()+5*864e5&&!c.bitti};st.yz=yed;o`);
  ok("G-1: tek eski Formda geçiş anından 24 saat; daha eskisi biter",r.aSa===24&&r.aAk&&r.bBitti,JSON.stringify(r));
  ok("G-1: sunucunun yazdığı (bitişi olan) karta telefon dokunmaz",r.cAyni,JSON.stringify(r));
  // Lig İkon'u yeni sezonun ilk gerçek maçıyla başlar
  r=await E(`const st=ultSt(),id=ultYzVer("ikon",Math.random,"Lig şampiyonluğu",{bek:1}),y=st.yz.find(x=>x.id===id);const a={ak:ultYzAk(y),k:ultYzKal(y).u,kart:!!ultCard(id)};
    y.at=ultNow()-3*864e5;const d=new Date(ultNow()-864e5),m=JSON.parse(JSON.stringify(S.matches.find(x=>x.state==="bitti")));m.id="ffffffff-0000-4000-8000-000000000098";m.season=+(y.sz)+1;m.date=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");S.matches.push(m);
    ultYzSure();const b={ak:ultYzAk(y),gun:Math.round((y.bit-y.bas)/864e5),k:(ultYzKal(y)||{}).t};S.matches.pop();({a,b})`);
  ok("lig İkon'u bekliyor: kadroda yok, \"Yeni sezonda başlar\"",!r.a.ak&&!r.a.kart&&r.a.k==="Yeni sezonda başlar",JSON.stringify(r));
  ok("yeni sezonun ilk gerçek maçıyla 14 gün başladı",r.b.ak&&r.b.gun===14,JSON.stringify(r));

  // ---- maç sayılılar yalnız oynanmış maçta (D-3, B-A-9) ----
  r=await E(`const st=ultSt();delete st.smT0;const B=ultBuild(),c=B.C.find(x=>x.type!=="temel"&&x.pid!=="${me}")||B.C.find(x=>x.pid!=="${me}");st.kira=[{cid:c.id,left:2}];ULT_SRV.ev=[];const ilk=ultSureMac();({ilk,t0:!!st.smT0,left:st.kira[0].left})`);
  ok("ilk çalışmada yalnız başlangıç anı yazılır, eski maçlar sayılmaz",r.ilk===0&&r.t0&&r.left===2,JSON.stringify(r));
  r=await E(`const st=ultSt();const at=new Date(st.smT0+1000).toISOString();ULT_SRV.ev.push({kind:"hz",k:"hz|t1",a:"${me}",b:"${o2}",p:{ka:{c:[{id:"kira-0"}]}},at},{kind:"dr",k:"dr|t1",a:"${me}",b:"${o2}",p:{ka:{c:[{id:"kira-0"}]}},at});ultSureMac();st.kira[0].left`);
  ok("Hazırlık ve Draft düşürmüyor",r===2,String(r));
  r=await E(`const st=ultSt();const at=new Date(st.smT0+2000).toISOString();ULT_SRV.ev.push({kind:"ch",k:"ch|t1|1",a:"${o2}",b:"${me}",p:{kb:{c:[{id:"kira-0"}]}},at});ultSureMac();ultSureMac();st.kira[0].left`);
  ok("oynanmış Meydan maçı bir kez düşürdü (çift işlem yok)",r===1,String(r));
  r=await E(`const st=ultSt();const at=new Date(st.smT0+3000).toISOString();ULT_SRV.ev.push({kind:"lig",k:"lig|t1",a:"${me}",b:"${o2}",p:{ka:{c:[{id:"baska"}]}},at});ultSureMac();st.kira[0]&&st.kira[0].left`);
  ok("kartın kadroda olmadığı maç düşürmüyor",r===1,String(r));
  r=await E(`const st=ultSt();const at=new Date(st.smT0+4000).toISOString();ULT_SRV.ev.push({kind:"kp",k:"kp|t1",a:"${me}",b:"${o2}",p:{ka:{c:[{id:"kira-0"}]}},at});ultSureMac();st.kira.length`);
  ok("Kupa maçı son hakkı bitirdi, kiralık kart gitti",r===0,String(r));
  r=await E(`const st=ultSt();st.ustaOn={cid:"x-usta",left:5};const at=new Date(st.smT0+5000).toISOString();ULT_SRV.ev.push({kind:"ch",k:"ch|t2|1",a:"${me}",b:"${o2}",p:{ka:{c:[{id:"x-usta",u:1}]}},at});ultSureMac();st.ustaOn&&st.ustaOn.left`);
  ok("kimya ustası oynanmış maçta 1 düştü",r===4,String(r));

  // ---- D-16: Seviye Yolu Yıldızı ilk oynanan maçta başlar ----
  r=await E(`const st=ultSt(),id=ultYzOdul("yildiz",Math.random,"Seviye 8",{ilk:1}),y=st.yz.find(x=>x.id===id);const a={ak:ultYzAk(y),k:ultYzKal(y).t,bit:!!y.bit};
    ultYzSure();const a2=!!y.bit;const at=new Date(Math.max(st.smT0,y.at)+1000).toISOString();ULT_SRV.ev.push({kind:"ch",k:"ch|t9|1",a:"${me}",b:"${o2}",p:{ka:{c:[]}},at});ultSureMac();({a,a2,gun:Math.round((y.bit-y.bas)/864e5),k:ultYzKal(y).t})`);
  ok("Seviye Yolu Yıldızı kadroda, köşede \"İlk maçta\", süre işlemiyor",r.a.ak&&r.a.k==="İlk maçta"&&!r.a.bit&&!r.a2,JSON.stringify(r));
  ok("ilk oynanan maçta 7 günü başladı",r.gun===7&&r.k==="7 gün",JSON.stringify(r));
  // ---- D-17: ödül paketlerinde İkon yok · D-14: ödünç 2 maç ----
  ok("ödül paketlerinde İkon olasılığı 0 (kod)",/pi=0,py=/.test(src)&&!/maç ödülü paketlerinden çok nadir/.test(src));
  ok("rakipten ödünç her yolda 2 maç (kod)",!/left:1,ch:1/.test(src)&&(src.match(/left:2,ch:1/g)||[]).length===3);

  // ---- Ultimate+ açıkken yerel sayaçlar (B-A-10) ----
  r=await E(`UP.acik=true;UP.ter={ok:true,bak:500,tavan:{kalan:10,sinir:400},seviye:{puan:300,seviye:2}};const st=ultSt(),t=ultTerSt();ultSy();const once=JSON.stringify([t.bak,t.dis,st.sy.xp,st.sy.w]);const a=ultTer(15,"Sanal maç"),b=ultTer(30,"Galibiyet",1);
    ({a,b,ayni:once===JSON.stringify([t.bak,t.dis,st.sy.xp,st.sy.w])})`);
  ok("açıkken yerel Ter ve Seviye Yolu sayaçları değişmiyor",r.ayni,JSON.stringify(r));
  ok("açıkken dönen miktar sunucunun kalan sınırına göre",r.a===10&&r.b===30,JSON.stringify(r));
  r=await E(`const st=ultSt(),sz=ultSy().sz;st.upLv={sz,lv:2};st.anQ=(st.anQ||[]).filter(a=>!String(a.id).startsWith("sv"));upTerAl({ok:true,bak:520,son:[],tavan:{kalan:0,sinir:400},seviye:{puan:460,seviye:3}});(st.anQ||[]).filter(a=>String(a.id).startsWith("sv")).map(a=>a.t)`);
  ok("seviye atlaması sunucudan okununca duyuruldu",r.length===1&&r[0]==="Seviye 3",JSON.stringify(r));
  await E(`UP.acik=false;1`);

  // ---- D-18 · Takım desteği kadro kaydında (Y1) ----
  r=await E(`UP.acik=true;const st=ultSt();st.kulup=ultCards().filter(c=>c.type==='temel').map(c=>c.id);st.kadro=ultAuto(myPid());st.drGuc=null;
    const L=ultMy(),pu=(ultSnap(ultMy()).c||[]).reduce((t,c)=>t+(c&&+c.r||0),0),gun=864e5,bit=new Date(Date.now()+3*gun).toISOString();
    UP.ds={ok:true,tavan:pu+60,destek:{puan:pu,taban:pu+21,bit}};const a=ultSnap(ultMy());
    UP.ds={ok:true,tavan:pu+60,destek:null};const yok=ultSnap(ultMy());
    UP.ds={ok:true,tavan:pu+60,destek:{puan:pu,taban:pu+21,bit:new Date(Date.now()-1000).toISOString()}};const bitti=ultSnap(ultMy());
    UP.ds={ok:true,tavan:pu+7,destek:{puan:pu,taban:pu+21,bit}};const tv=ultSnap(ultMy());
    UP.ds={ok:true,tavan:pu+60,destek:{puan:pu,taban:pu-5,bit}};const ust=ultSnap(ultMy());
    const kart=JSON.stringify(a.c.map(c=>c&&c.r))===JSON.stringify(yok.c.map(c=>c&&c.r));
    ({pu,a:a.x,yok:yok.x,bitti:bitti.x,tv:tv.x,ust:ust.x,kart,tavan:ultTavan()})`);
  ok("destekli kadroda takım gücüne destek ayrı alanla ekleniyor, kartlar aynı",r.a.ds===21&&Math.abs(r.a.s-r.yok.s-3)<0.011&&r.kart,JSON.stringify(r));
  ok("destekli kadronun takım gücü tabanı aşmıyor",r.a.ds+r.pu<=r.pu+21&&!r.ust.ds,JSON.stringify(r));
  ok("destek süresi bitince kalkıyor",!r.bitti.ds&&r.bitti.s===r.yok.s,JSON.stringify(r));
  ok("destek tavanla çakışmıyor (kadro + destek tavanı geçmiyor)",r.tv.ds===7&&r.pu+r.tv.ds<=r.tavan,JSON.stringify(r));
  await E(`UP.acik=false;UP.ds=null;1`);

  ok("sayfa hatası yok",!hata.length,hata.join(" | "));
  await b.close();srv.close();const k=T.filter(x=>!x[1]).length;console.log(k?k+" denetim düştü.":"Tamam: süre ve Meydan Kralı denetimleri geçti ("+T.length+").");process.exit(k?1:0)})();
