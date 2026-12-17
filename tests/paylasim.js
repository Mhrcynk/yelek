// Paylaşım paketi testi: her şablon üretiliyor mu, içerik blokları üst üste biniyor mu, metin taşıyor mu?
// Çalıştır: node tests/paylasim.js [--shots klasör]   (Playwright gerekli; yazı tipleri tests/fonts içinden)
// Gerçek veri kullanmaz; uzun isimli, fotoğraflı ve fotoğrafsız uydurma oyuncularla çalışır.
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

(async()=>{
  await new Promise(r=>srv.listen(0,r));const port=srv.address().port;BASE="http://localhost:"+port;
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route(/fonts\.googleapis\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:FONTCSS()}));
  await ctx.route(/fonts\.gstatic\.com/,r=>r.abort());
  await ctx.route(/\/rest\/v1\//,r=>{const u=r.request().url();
    if(u.includes("/rpc/"))return r.fulfill({status:200,contentType:"application/json",body:u.includes("player_ages")?JSON.stringify(players.map((p,i)=>({id:p.id,age:22+i}))):"{}"});
    const k=Object.keys(DB).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB[k]:[])})});
  const pg=await ctx.newPage();const run=(fn,arg)=>pg.evaluate(([c,a])=>window.__E("("+c+")")(a),[fn.toString(),arg]);const errs=[];pg.on("pageerror",e=>errs.push(e.message));
  await pg.addInitScript(()=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1")});
  await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1500);
  // yarısına saydam arka planlı uydurma fotoğraf (256×320)
  await run(async()=>{await document.fonts.load('800 40px "Barlow Condensed"');await document.fonts.load('700 12px Inter');
    S.players.forEach((p,i)=>{if(i%2)return;const c=document.createElement("canvas");c.width=256;c.height=320;const g=c.getContext("2d");
      g.fillStyle=`hsl(${i*40},60%,55%)`;g.beginPath();g.arc(128,100,56,0,7);g.fill();g.beginPath();g.moveTo(14,320);g.quadraticCurveTo(20,190,128,190);g.quadraticCurveTo(236,190,242,320);g.fill();
      S.photos[p.id]=c.toDataURL("image/png")});S.me=S.players[0].id;render(true);S.session=S.session||{user:{id:"u"}};S.mem={status:"onayli",player_id:S.players[0].id,role:"yonetici"};const nw=Date.now();
      fin().forEach(m=>{BET.week[m.id]={ok:true,n:9,won:3,rows:[{p:S.players[2].id,odd:7.42,st:250,py:1855,legs:[{l:"Maç sonucu · "+nmOf(m,"A"),odd:2.06},{l:"Toplam gol 12,5 · Üst",odd:1.81},{l:nameOf(S.players[4].id)+" · 2+ gol",odd:1.99}]}]};BET.at["week"+m.id]=nw});
      const nx=betNext();if(nx){const mk=(k,t,o)=>({k,t,o:o.map(([s,l,odd])=>({s,l,odd}))});BET.board[nx.id]={ok:true,open:true,markets:[mk("sonuc","Maç sonucu",[["1",nmOf(nx,"A"),2.01],["X","Berabere",8.16],["2",nmOf(nx,"B"),2.15]]),mk("aralik","Toplam gol",[["a","9 ve altı",5.03],["b","10–12",2.99],["c","13–15",3.12],["d","16 ve üstü",4.28]])],players:[{p:S.players[3].id,o:[{k:"g2:"+S.players[3].id,l:"2+ gol",odd:1.49}]}]};BET.at["board"+nx.id]=nw;
        const lg=[{k:"sonuc",s:"1",l:"Maç sonucu · "+nmOf(nx,"A"),odd:2.01},{k:"t125",s:"ust",l:"Toplam gol 12,5 · Üst",odd:1.81},{k:"g3:x",s:"e",l:nameOf(S.players[3].id)+" · 3+ gol",odd:2.66}];
        BET.feed={ok:true,f:[],rows:[0,1,2,3,4].map(i=>({id:"f"+i,p:S.players[i].id,m:nx.id,d:nx.date,odd:[9.68,2.01,2.15,31.2,1.81][i],st:[500,300,250,100,400][i],z:"acik",py:0,legs:i===0?lg:i===3?[...lg,{k:"fark",s:"5",l:"Fark · 5+ fark",odd:3.2}]:[[lg[0]],[lg[0]],[{k:"sonuc",s:"2",l:"Maç sonucu · "+nmOf(nx,"B"),odd:2.15}],[],[lg[1]]][i]}))};BET.at.feed=nw;
        BET.lists[S.players[0].id]={ok:true,hidden:0,rows:[{id:"c1",p:S.players[0].id,m:nx.id,d:nx.date,odd:9.68,st:500,z:"acik",py:0,legs:lg},...fin().slice(0,3).map((m,i)=>({id:"w"+i,p:S.players[0].id,m:m.id,d:m.date,odd:9.68,st:500,z:"kazandi",py:4840,sa:m.score_a,sb:m.score_b,legs:lg}))]};BET.at["list"+S.players[0].id]=nw}
      BET.kral={ok:true,wk:"2030-01-07",p:S.players[1].id,net:1250,top:[{p:S.players[1].id,net:1250,n:3,won:2},{p:S.players[4].id,net:880,n:2,won:1},{p:S.players[0].id,net:-340,n:4,won:1}]};BET.tbl={ok:true,season:1,rows:S.players.slice(0,6).map((p,i)=>({p:p.id,bal:5300+i*90,net:[340,1250,-60,-420,880,0][i],n:4,won:2,open:0})),wk:"2030-01-07",wrows:S.players.slice(0,6).map((p,i)=>({p:p.id,bal:5000+i*90,net:[340,1250,-60,-420,880,0][i],n:3,won:2,open:0}))};BET.at.tbl=nw;
    {const me=myPid();DU.at=Date.now();DU.rows=[];{const fm=fin().slice().sort((x,y)=>matchTs(y)-matchTs(x))[0];if(fm){const q=plAll(fm);DU.kings=[{m:fm.id,p:q[0],top:[{p:q[0],w:3,l:0,n:3},{p:q[1],w:2,l:1,n:3},{p:q[2],w:1,l:1,n:2}]}]}}const nx2=hkNext();if(me&&nx2){if(!plAll(nx2).includes(me)){nx2.team_a=[me,...(nx2.team_a||[]).filter(x=>x!==me).slice(1)];nx2.lineup_a=null}const o=plAll(nx2).filter(x=>x!==me);DU.rows.push({id:1,m:nx2.id,a:o[0],b:me,k:"gol",s:"kabul"})}
      fin().forEach((m,i)=>{const pl=plAll(m);if(me&&pl.includes(me)){const o=pl.filter(x=>x!==me);DU.rows.push({id:10+i,m:m.id,a:me,b:o[i%o.length],k:["gol","asist","ga","tm"][i%4],s:"kabul"})}})}
    const P0=S.players;S.stats[P0[0].id].streak={t:"5 maçtır gol atıyor",hot:true};S.stats[P0[3].id].streak={t:"3 maçtır not 6 altında",hot:false};S.stats[P0[5].id].series=[66,68,67,70,72,71,75,78,79];S.stats[P0[5].id].ovr=79});
  const plan=[];
  const items={once:["ilk7","gun","kadro","duel","out"],mac:["skor","motm","totw","gol","fiy","kadro","notum","veri"],duello:["meydan","dliste","duello","dson","dkral"],tahmin:["kupon","oran","kimne","tkup","tuttu","tkral","ttab","thafta"],oyuncu:["kart","deger","seri","rozet","kaptan","durum","h2h","yeni","dogum","km"],sezon:["tablo","mvp","golk","asistk","piyasa","yildiz","ay","sadik","karne","yFV","yOS","yDF","yKL","final"]};
  const ms=await run(()=>fin().map(m=>m.id));const pids=await run(()=>pmPlayers().map(p=>p.id));
  for(const [tab,L] of Object.entries(items))for(const it of L){
    if(tab==="mac"||(tab==="tahmin"&&(it==="tkup"||it==="tuttu"))){for(const mid of ms)plan.push({tab,item:it,mid})}
    else if(tab==="oyuncu"){for(const pid of pids.slice(0,8))plan.push({tab,item:it,pid})}
    else if(it==="ilk7"){plan.push({tab,item:it,x7k:"A"});plan.push({tab,item:it,x7k:"B"})}
    else if(it==="yaris"){for(const race of["FV","OS","DF","KL"])plan.push({tab,item:it,race})}
    else plan.push({tab,item:it})}
  // Yelek Kupası (16 Aralık): kura, kupa maçı, final, şampiyon; maç sonucu ve kadro görsellerinde kupa etiketi. Kupa durumu üç adımda kurulur (en sonda; önceki görselleri etkilemez)
  const KS=st=>{if(st==="p0"){S.players.slice(14).forEach(p=>p.yedek=true);S.matches.forEach(m=>{m.season=2});S.settings.season_closed=1;S.settings.season_len=13;compute();
      const k=cupKura();if(k.err)throw new Error(k.err);const c=k.cup;const F=fin().sort((a,b)=>matchTs(a)-matchTs(b));
      const link=(id,m)=>{const n=cupN(c,id);m.cap_a=n.a.p;m.cap_b=n.b.p;m.name_a=cupTakim(n.a.p);m.name_b=cupTakim(n.b.p);c.res[id]={mid:m.id,sa:"A"}};
      link("r1-2",F[0]);c.res["r1-2"].pen="B";link("r1-3",F[1]);c.res["r1-4"]={hk:"a"};S.settings.cup=c;compute();return F[0].id}
    const c=S.settings.cup;for(const id of c.order){if(cupWinK(c,id))continue;if(st==="p1"&&id==="f")break;c.res[id]={hk:"a"}}compute();return null};
  {const kmid="KUPA";plan.push({tab:"kupa",item:"kura",kset:"p0"},{tab:"kupa",item:"kmac",kset:"p0"},{tab:"mac",item:"skor",mid:kmid,kset:"p0"},{tab:"once",item:"kadro",kset:"p0"},
    {tab:"kupa",item:"kfinal",kset:"p1"},{tab:"kupa",item:"kura",kset:"p1"},{tab:"kupa",item:"ksamp",kset:"p2"});items.kupa=["kura","kmac","kfinal","ksamp"]}
  let kset=null,kmid=null;
  const fails=[],empty=new Set(),made=new Set();let n=0;
  for(const f0 of plan)for(const fmt of["post","story"]){if(f0.kset&&f0.kset!==kset){const r=await run(KS,f0.kset);if(r)kmid=r;kset=f0.kset}const f=f0.mid==="KUPA"?{...f0,mid:kmid}:f0;
    const r=await run(({f,fmt})=>{S.f.pm={...f,fmt};const x=igBuild();if(!x)return{empty:true};
      let box=document.getElementById("ypTest");if(!box){box=document.createElement("div");box.id="ypTest";box.style.cssText="position:absolute;left:0;top:0;z-index:99999;background:#000";document.body.appendChild(box)}
      box.innerHTML=igFrame(x,fmt);const root=box.querySelector(".yp");const R=root.getBoundingClientRect();
      const B=[...root.querySelectorAll("[data-b]")].filter(e=>getComputedStyle(e).display!=="none");const out=[];
      const nm=e=>e.className&&e.className.baseVal!==undefined?e.className.baseVal:(e.className||e.tagName);
      for(let i=0;i<B.length;i++){const a=B[i].getBoundingClientRect();
        if(a.left<R.left-.5||a.right>R.right+.5||a.top<R.top-.5||a.bottom>R.bottom+.5)out.push("dışarı taşıyor: "+nm(B[i]));
        for(let j=i+1;j<B.length;j++){if(B[i].contains(B[j])||B[j].contains(B[i]))continue;const c=B[j].getBoundingClientRect();
          const w=Math.min(a.right,c.right)-Math.max(a.left,c.left),h=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);if(w>.5&&h>.5)out.push(`üst üste: ${nm(B[i])} × ${nm(B[j])} (${w.toFixed(0)}×${h.toFixed(0)})`)}}
      // metin kutusundan taşmasın
      root.querySelectorAll("*").forEach(e=>{if(e.closest("svg"))return;const cs=getComputedStyle(e);if(cs.whiteSpace==="nowrap"&&e.scrollWidth>e.clientWidth+1&&e.clientWidth>0)out.push("metin sığmıyor: "+nm(e)+" «"+e.textContent.slice(0,30)+"»")});
      // 3B: okunurluk: yazı ile zemini arasındaki kontrast (düz zeminlerde; fotoğraf ve gradyan üstündekiler sayılmaz)
      {const lum=c=>{const m=(c.match(/[\d.]+/g)||[0,0,0]).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return{l:.2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]),a:m[3]===undefined?1:m[3]}};
        const bgOf=e=>{for(let x=e;x;x=x.parentElement){const cs=getComputedStyle(x);if(cs.backgroundImage!=="none"||x.tagName==="svg")return null;const b=lum(cs.backgroundColor);if(b.a>.9)return b.l;if(b.a>.05)return null}return null};
        const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(w.nextNode()){const t=w.currentNode;if(!t.nodeValue.trim())continue;const e=t.parentElement;if(e.closest("svg,.yp-kc,.yp-av"))continue;/* kart ve avatar zemini kendi içinde */const cs=getComputedStyle(e);if(cs.display==="none"||cs.visibility==="hidden")continue;
          let op=1;for(let x=e;x&&x!==root.parentElement;x=x.parentElement)op*=+getComputedStyle(x).opacity;const fg=lum(cs.color);if(fg.a*op<.9)continue;const bg=bgOf(e);if(bg==null)continue;
          const cr=(Math.max(fg.l,bg)+.05)/(Math.min(fg.l,bg)+.05);const fs=parseFloat(cs.fontSize);const need=(fs>=18.66||(fs>=14&&+cs.fontWeight>=700))?3:4.5;if(cr<need)out.push("düşük kontrast "+cr.toFixed(1)+": "+nm(e)+" «"+t.nodeValue.trim().slice(0,16)+"»")}}
      // hero içeriği hero'dan taşmasın
      const hero=root.querySelector(".yp-hero");if(hero){const H=hero.getBoundingClientRect();hero.querySelectorAll("[data-b]").forEach(e=>{const a=e.getBoundingClientRect();if(a.top<H.top-.5||a.bottom>H.bottom+.5||a.left<H.left-.5||a.right>H.right+.5)out.push("alan dışında: "+nm(e))})}
      return{name:x.name,out:[...new Set(out)]}},{f,fmt});
    const key=f.tab+"/"+f.item;
    if(r.empty){empty.add(key);continue}made.add(key);n++;
    if(r.out.length)fails.push(`${key} ${fmt} ${JSON.stringify(f.pid||f.mid||f.race||"").slice(-6)}: `+r.out.join(" | "));
    if(shots&&(fmt==="story"?!made.has(key+"s"):true)){const fn=`${key.replace("/","-")}-${fmt}-${(f.pid||f.mid||f.race||f.x7k||"x").slice(-2)}.png`;
      if(!fs.existsSync(path.join(shots,key.replace("/","-")+"-"+fmt+"-ilk.png"))){await (await pg.$(fmt==="story"?"#ypTest .yp-story":"#ypTest .yp")).screenshot({path:path.join(shots,key.replace("/","-")+"-"+fmt+"-ilk.png")})}
      else if(fmt==="post"&&(f.pid===pids[0]||f.mid===ms[ms.length-1]))await (await pg.$("#ypTest .yp")).screenshot({path:path.join(shots,fn)})}
  }
  for(const k of Object.entries(items).flatMap(([t,L])=>L.map(i=>t+"/"+i)))if(!made.has(k))fails.push(k+": hiç üretilemedi");
  if(errs.length)fails.push("JS hatası: "+[...new Set(errs)].join(" | "));
  await b.close();srv.close();
  if(fails.length){console.log("HATA ("+fails.length+")\n- "+[...new Set(fails)].join("\n- "));process.exit(1)}
  console.log(`Tamam: ${n} paylaşım görseli üretildi; üst üste binme ve taşma yok.`);
})().catch(e=>{console.error(e);process.exit(1)});
