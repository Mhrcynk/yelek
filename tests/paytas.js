// Paylaş (25 Aralık): uzun adlarla hiçbir şablonda yazı ekrandan ya da kutusundan taşmaz; video yalnız basınca hazırlanır; Fotoğraf sabit durur ve PNG paylaşılır.
// Uydurma veri kullanır, gerçek sunucuya bağlanmaz.
const fs=require("fs"),path=require("path");const src=fs.readFileSync(path.join(__dirname,"yeni.js"),"utf8");const head=src.slice(0,src.indexOf("(async()=>{"));
eval(head+`(async()=>{const fails=[];await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route(/\\/rest\\/v1\\//,r=>{const u=r.request().url();if(u.includes("/rpc/"))return r.fulfill({status:200,contentType:"application/json",body:u.includes("player_ages")?"[]":"{}"});const k=Object.keys(DB).find(k=>u.includes("/rest/v1/"+k+"?"));return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(k?DB[k]:[])})});
for(const kupa of [0,1]){const pg=await ctx.newPage();
await pg.addInitScript(()=>{localStorage.setItem("y_asked","1");localStorage.setItem("y_hos","1");localStorage.setItem("y_kur","3|0");localStorage.setItem("y_team","1")});
const UZ=["Abdurrahman Karahasanoğlu","Muhammed Emin Büyükçelebioğlu","Mustafa Kemal Hacıosmanoğlu","Hüseyin Gümüşdoğrayan"];
DB.players.forEach((p,i)=>{p.name=UZ[i%4]});
if(!kupa)DB.matches.forEach(m=>{m.name_a="Abdurrahman’ın Takımı";m.name_b="Muhammed’in Takımı";if(m.state==="bitti"){m.track=Object.fromEntries(ids.map((id,i)=>[id,{km:5.1+i/10,pas:40+i,isa:88,tk:10+(i>10?3:0),pa:12+(i>11?3:0),hiz:24.5,sut:4,isut:3}]));m.votes=Object.fromEntries(ids.map((id,i)=>[id,Object.fromEntries(ids.filter(x=>x!==id).map((x,j)=>[x,6+(j%4)]))]))}});
await pg.goto("http://localhost:"+port+"/");await pg.waitForTimeout(1500);const E=s=>pg.evaluate(s=>window.__E(s),s);
await E('AUTH.ready=true;S.session={access_token:"x",user:{id:"u1",email:"t@x"}};S.mem={status:"onayli",role:"yonetici",player_id:"'+ids[4]+'"};S.me="'+ids[4]+'";S.admin=true;S.tab="mac";render(true)');
await pg.evaluate(()=>document.fonts.ready);
if(kupa)await E("S.matches.forEach(m=>{m.season=2});S.settings.season_closed=1;S.settings.season_len=12;compute();{const k=cupKura();if(k.cup){const c=k.cup;const F=fin();const r1=c.order.filter(id=>cupN(c,id).r===1);F.forEach((m,j)=>{const n=cupN(c,r1[j]);n.a={p:plOf(m,'A')[0]};n.b={p:plOf(m,'B')[0]};c.res[r1[j]]={mid:m.id,sa:'A'}});S.settings.cup=c}};compute();1");
await E("S.settings.season_closed=1;compute();if(!pvOdul(0)||!pvOdul(3))throw new Error('ödül paylaşımı yok');1").catch(e=>{if(!kupa)fails.push(String(e).slice(0,160))});
const r=await pg.evaluate(async()=>{const out=[],X=window.__E,P=CanvasRenderingContext2D.prototype,ft=P.fillText,rr=P.roundRect;let T=[],R=[],acik=false;
 P.fillText=function(t,x,y){if(acik&&this.globalAlpha>.5){const w=this.measureText(t).width,M=this.getTransform(),h=this.textAlign==="center"?x-w/2:this.textAlign==="right"?x-w:x;T.push({t:String(t),l:M.a*h+M.e,r:M.a*(h+w)+M.e,y:M.d*y+M.f,rot:Math.abs(M.b)>.01,n:R.length})}return ft.apply(this,arguments)};
 P.roundRect=function(x,y,w,h){const M=this.getTransform();if(acik)R.push({l:M.a*x+M.e,r:M.a*(x+w)+M.e,t:M.d*y+M.f,b:M.d*(y+h)+M.f});return rr.apply(this,arguments)};
 const bos=[];
 for(const k of X("PV_L.map(x=>x[0])")){if(!X('CUP()?1:0'))X("S.settings.season_closed="+(/^od|^final/.test(k)?1:0)+";S.settings.season_len="+(/^od|^final/.test(k)?2:12)+";compute();1");let d;try{d=X("(()=>{const f={k:'"+k+"',mid:'',pid:''};return window.__d=pvVeri('"+k+"',f)})()")}catch(e){out.push([k,"HATA "+e]);continue}if(!d){bos.push(k);continue}
  try{await X("pvYukle(window.__d)")}catch(e){}
  for(const fmt of X("pvTekFmt('"+k+"')")?[""]:["","gonderi"])for(const t of [5,9]){const c=document.createElement("canvas");c.width=360;c.height=640;const g=c.getContext("2d");T=[];R=[];acik=true;window.__g=g;try{X("pvCiz(window.__g,window.__d,"+t+",{olcek:1,fmt:'"+fmt+"'})")}catch(e){out.push([k,fmt,"HATA "+e])}acik=false;
   const L=[];for(const q of T){const o=L[L.length-1];if(o&&[...q.t].length===1&&Math.abs(o.y-q.y)<.1&&q.l>=o.r-1&&q.l-o.r<14){o.t+=q.t;o.r=q.r}else L.push({...q})}
   for(const q of L){if(q.rot)continue;if(q.l<10||q.r>350)out.push([k,fmt||"hikaye",t,"EKRAN",q.t,Math.round(q.l),Math.round(q.r)]);
    const K=R.slice(0,q.n).filter(b=>b.r-b.l<345&&q.l>=b.l&&q.l<=b.r&&q.y>=b.t&&q.y<=b.b+1&&b.b-b.t>8).sort((a,b)=>(a.r-a.l)*(a.b-a.t)-(b.r-b.l)*(b.b-b.t))[0];if(K&&q.r>K.r-1)out.push([k,fmt||"hikaye",t,"KUTU",q.t,Math.round(q.r)+">"+Math.round(K.r)])}}}
 return{out,bos}});
const g=new Set();for(const o of r.out)g.add(o.filter((x,i)=>i!==2).join(" | "));fails.push(...g);r.bos=r.bos.filter(k=>!/^od/.test(k));if(r.bos.length>9)fails.push("çok şablon boş: "+r.bos.join(","));
if(!kupa){await E("window.__pay=[];navigator.canShare=()=>true;navigator.share=o=>{window.__pay.push(o.files[0]);return Promise.resolve()};S.sheet={type:'pm'};S.f.pv={k:'veri',mid:'',pid:''};PVS.key='';render(true)");await pg.waitForTimeout(1500);
 const dug=()=>pg.evaluate(()=>{const b=document.querySelector("#modal .yn-pp-bir");return b?b.textContent.trim():"yok"});
 const iz=()=>pg.evaluate(()=>document.getElementById("pvCan").toDataURL("image/jpeg",.6));
 if(await E("PVS.kayit"))fails.push("video kendiliğinden hazırlanmaya başladı");if(await dug()!=="Videoyu Hazırla")fails.push("düğme: "+await dug());
 const a1=await iz();await pg.waitForTimeout(600);if(a1===await iz())fails.push("Video önizlemesi oynamıyor");
 await pg.evaluate(()=>document.querySelector('#modal [data-k="pv_tip"][data-v="foto"]').click());await pg.waitForTimeout(700);
 const f1=await iz();await pg.waitForTimeout(900);if(f1!==await iz())fails.push("Fotoğraf önizlemesi sabit değil");if(await dug()!=="Paylaş")fails.push("fotoğraf düğmesi: "+await dug());
 const ayni=await E("(()=>{const cv=document.getElementById('pvCan'),k=document.createElement('canvas');k.width=cv.width;k.height=cv.height;pvCiz(k.getContext('2d'),PVS.d,pvSabitT(PVS.d),{olcek:cv.width/PV_W,kayit:1,fmt:''});const A=k.getContext('2d').getImageData(0,0,k.width,k.height).data,B=cv.getContext('2d').getImageData(0,0,k.width,k.height).data;let n=0;for(let i=0;i<A.length;i++)if(Math.abs(A[i]-B[i])>24)n++;return n/A.length})()");if(ayni>.002)fails.push("Fotoğraf önizlemesi paylaşılan görselle aynı değil: "+ayni);
 await pg.click('#modal [data-act="pvPaylas"]');await pg.waitForTimeout(1500);const tp=await pg.evaluate(()=>window.__pay.map(f=>f.type+"|"+(f.size>1e4)).join());if(tp!=="image/png|true")fails.push("Fotoğraf PNG paylaşılmadı: "+tp);
 await pg.evaluate(()=>document.querySelector('#modal [data-k="pv_tip"][data-v="video"]').click());await pg.waitForTimeout(500);
 if(await E("!!pvTur()&&!!document.createElement('canvas').captureStream")){await pg.click('#modal [data-act="pvKaydet"]');await pg.waitForTimeout(1200);if(!await E("PVS.kayit")||!/^Hazırlanıyor · %\\d+$/.test(await dug()))fails.push("basınca hazırlanmadı: "+await dug());
  for(let i=0;i<60&&await E("PVS.kayit");i++)await pg.waitForTimeout(500);if(await dug()!=="Paylaş"||!await E("!!PVS.vid&&PVS.vid.size>1e4"))fails.push("video hazır olmadı: "+await dug());
  await E("PVS.vid=null;render(true)");await pg.waitForTimeout(300);await pg.click('#modal [data-act="pvKaydet"]');await pg.waitForTimeout(700);await E("S.f.pv.k='';render(true)");await pg.waitForTimeout(900);if(await E("PVS.kayit||!!PVS.vid"))fails.push("ekrandan çıkınca hazırlık durmadı")}}
await pg.close()}
await b.close();srv.close();if(fails.length){console.log("HATA: "+fails.join(" ## "));process.exit(1)}console.log("Tamam: Paylaş ekranında taşma yok; video basınca hazırlanıyor, fotoğraf sabit.")})()`);
