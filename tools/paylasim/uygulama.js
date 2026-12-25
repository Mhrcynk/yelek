// app.js'i tarayıcısız çalıştırır: plan (pvPlan) ve çizim (pvVeri, pvCiz) uygulamanın kendi kodundan gelir, burada ikinci bir kural yazılmaz.
// Veri dışarıdan verilir ({s,p,m,f,ok,ben}); hiçbir adrese istek atılmaz.
const fs=require("fs"),path=require("path"),os=require("os"),{execFileSync}=require("child_process");const CV=require("canvas");const{JSDOM,VirtualConsole}=require("jsdom");
// canvas (Cairo) çizim yollarını (Path2D) tanımaz: kupa, taç ve kalkan ikonları için
const P2=require("path2d");P2.applyPath2DToCanvasRenderingContext(CV.CanvasRenderingContext2D);
const KOK=path.join(__dirname,"../..");for(const w of [500,600,700,800])CV.registerFont(path.join(__dirname,"font","sora-"+w+".ttf"),{family:"Sora",weight:String(w)});
// canvas webp okuyamaz: fotoğraf önce png'ye çevrilir
function png(d){const m=/^data:image\/([a-z]+);base64,(.+)$/s.exec(d||"");if(!m)return null;if(m[1]==="png"||m[1]==="jpeg")return d;
  const t=fs.mkdtempSync(path.join(os.tmpdir(),"pf-"));try{fs.writeFileSync(t+"/a",Buffer.from(m[2],"base64"));execFileSync("ffmpeg",["-v","error","-y","-i",t+"/a","-frames:v","1","-pix_fmt","rgba",t+"/b.png"]);return"data:image/png;base64,"+fs.readFileSync(t+"/b.png").toString("base64")}catch(_){return null}finally{fs.rmSync(t,{recursive:true,force:true})}}
module.exports=async function(V,o){o=o||{};const oku=f=>fs.readFileSync(path.join(KOK,f),"utf8"),kac=s=>s.replace(/<\/script/gi,"<\\/script");
  const A="function compute(){",js=oku("app.js");if(!js.includes(A))throw new Error("app.js tanınmadı");
  const govde=oku("index.html").split("<body>")[1].split(/<script src="(?:ikonlar|app)\.js/)[0];
  const sayfa=`<!doctype html><html lang="tr"><body>${govde}<script>${kac(oku("ikonlar.js"))}</script><script>${kac(js).replace(A,()=>"window.__YD=s=>eval(s);"+A)}</script></body></html>`;
  const hata=[],vc=new VirtualConsole();vc.on("jsdomError",e=>{if(!/Not implemented|parse CSS/.test(e.message))hata.push(e.message.slice(0,200))});["warn","error"].forEach(k=>vc.on(k,(...a)=>hata.push(a.map(x=>x&&x.message||String(x)).join(" ").slice(0,200))));
  const J=x=>new Response(JSON.stringify(x),{status:200,headers:{"Content-Type":"application/json"}});const okL=Object.fromEntries((V.ok||[]).map(a=>[a,{at:new Date().toISOString()}]));
  const RPC={my_membership:()=>({status:"onayli",role:"yonetici",player_id:V.ben,blocks:[],reports:0}),team_rev:()=>({r:1,p:1}),player_ages:()=>[],my_teams:()=>[{id:V.s.id,name:V.s.group_name,slug:V.s.slug||"x",tag:"yonetici"}],my_follows:()=>[],teams_hub:()=>({mine:[],all:[]}),duel_list:()=>({ok:true,rows:[],kings:[]}),push_prefs_get:()=>({ok:true,off:[],quiet:false}),pv_ok_list:()=>({ok:true,rows:okL,ekip:[]})};
  const SIM=o.simdi?+new Date(o.simdi)-Date.now():0;
  const dom=new JSDOM(sayfa,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://yelek.invalid/#mac",virtualConsole:vc,beforeParse(w){
    if(SIM){const RD=w.Date;const FD=function(...a){if(!new.target)return new RD(RD.now()+SIM).toString();return a.length?new RD(...a):new RD(RD.now()+SIM)};FD.prototype=RD.prototype;FD.now=()=>RD.now()+SIM;FD.parse=RD.parse;FD.UTC=RD.UTC;w.Date=FD}
    const bos=class{observe(){}unobserve(){}disconnect(){}};Object.assign(w,{Response,Headers,structuredClone,matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){}}),scrollTo(){},IntersectionObserver:bos,ResizeObserver:bos});w.HTMLElement.prototype.scrollIntoView=()=>{};w.Element.prototype.animate=()=>({finished:Promise.resolve(),cancel(){}});
    const ses={access_token:"x",refresh_token:"x",expires_at:Math.floor((Date.now()+SIM)/1000)+86400*365,user:{id:"u",email:"u@x.invalid"}},T=String(V.s.id);Object.entries({y_auth:JSON.stringify(ses),y_team:T,y_asked:"1",y_hos:"1",y_kur:"3|0",y_me:V.ben||"",y_yeni:"1"}).forEach(([a,b])=>w.localStorage.setItem(a,b));
    w.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:ses}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}},setSession:async()=>({data:{session:ses}}),signOut:async()=>({}),refreshSession:async()=>({data:{session:ses}})}})};
    w.fetch=async(u,q)=>{const r=String(typeof u==="string"?u:u.url).split("/rest/v1/")[1]||"";if(r.startsWith("rpc/")){const f=r.slice(4).split("?")[0];return J(RPC[f]?RPC[f]():{ok:false})}const t=r.split("?")[0];
      return J(t==="settings"?[V.s]:t==="players"?V.p:t==="matches"&&!/archived=eq\.true/.test(r)?V.m.slice().sort((a,b)=>a.date<b.date?1:-1):[])}}});
  const w=dom.window,E=s=>w.__YD(s);for(let i=0;i<100&&!(w.__YD&&E("!!S.loaded"));i++)await new Promise(r=>setTimeout(r,100));if(!w.__YD||!E("!!S.loaded"))throw new Error("uygulama açılmadı "+hata.slice(0,2).join(" / "));
  await new Promise(r=>setTimeout(r,300));
  const ce=w.document.createElement.bind(w.document);w.document.createElement=(t,...a)=>t==="canvas"?CV.createCanvas(300,300):ce(t,...a);w.Image=CV.Image;w.Path2D=P2.Path2D;
  // paylaşıldı işaretleri dışarıdan
  w.__ok=V.ok||[];E("PVOK.L=Object.fromEntries(window.__ok.map(a=>[a,Date.now()]));PVOK.t=Date.now();0");
  // fotoğraflar: uygulamadaki aynı hizalama (photoNorm), yalnız istenen kişiler
  const HZ=new Map();const foto=async ids=>{for(const id of ids){if(HZ.has(id)||!V.f||!V.f[id])continue;let d=png(V.f[id]);HZ.set(id,1);if(!d)continue;w.__d=d;const r=await E("photoNorm(window.__d)");const u=png(r&&r.u)||d;const im=await CV.loadImage(u);w.__im=im;E(`PVS.img[${JSON.stringify(id)}]=window.__im;0`)}};
  const veri=(k,f)=>{w.__v=null;return E(`(()=>{window.__v=pvVeri(${JSON.stringify(k)},${JSON.stringify(f||{})});return window.__v?JSON.stringify([...new Set((window.__v.ids||[]).filter(Boolean))]):""})()`)};
  return{w,E,hata,
    plan:()=>JSON.parse(E(`JSON.stringify(pvPlan().map(x=>({k:x.k,f:x.f,ts:x.ts,a:x.a,ok:x.ok,gec:x.gec,hazir:x.hazir,neden:x.neden})))`)),
    async hazirla(k,f){const i=veri(k,f);if(!i)return false;await foto(JSON.parse(i));return!!veri(k,f)},
    kare(cv,t){w.__c=cv.getContext("2d");E(`pvCiz(window.__c,window.__v,${+t},{olcek:3,kayit:1,anim:1,fmt:""});0`)},
    kapat:()=>w.close()}};
