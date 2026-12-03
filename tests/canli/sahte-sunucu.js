(()=>{const me=myPid();let ids=S.players.filter(p=>!p.guest&&!p.archived&&!p.yedek).map(p=>p.id);
 ULT_SRV.wk=ultWk();ULT_SRV.dt=0;ULT_SRV.ev=[];ULT_SRV.dv={};ULT_SRV.pubs={};ULT_SRV.kupa=null;ULT_SRV.uye=new Set(ids);
 for(let d=0;d<3;d++){ULT_SRV.lig={season:1,start:ULT_SRV.wk,len:4,sz:1,players:ids};if(ultLigS().nx)break;ids=ids.slice(0,-1)}
 const lg=ultLigS();window.__K=lg.key;window.__OPP=lg.nx;
 window.__setT0=sec=>{const ws=(ULT_SRV.lig.start*7-3)*864e5,t0=Date.now()+sec*1000;ULT_SRV.cfg={lig_d:0,lig_m:(t0-ws)/6e4+180,lig_since:"2020-01-01T00:00:00Z",kp_d:null,kp_m:null,kp_since:null};return t0};
 const iso=t=>new Date(t).toISOString(),FS=window.FS={row:null,evs:[],log:[],d1:150000,bot:{var:true,k1:2500,c1:{t:"pres"},k2:2000,c2:{t:"hucum"}}};
 window.__sifirla=sec=>{FS.row=null;FS.evs=[];ULT_SRV.ev=[];const st=ultSt();st.lig=st.lig.filter(x=>x.k!==__K);st.cmK=[];st.cmP={};st.izG=[];ULT.run=null;S.sheet=null;ULT_CM.oda=null;document.getElementById("ulKarar")?.remove();__setT0(sec);render(true)};
 const MV=r=>r.mv??ULT_MV,KRS=(c1,c2,mv)=>c1!=null?[c1,c2||{}]:mv>=16&&c2&&typeof c2==="object"&&(c2.t||Array.isArray(c2.s))?[{p:1},c2]:null;
 const view=(r,tam)=>{const m=r.my;return{ok:true,now:iso(Date.now()),kind:r.kind,k:r.k,a:r.a,b:r.b,mv:MV(r),t0:r.t0?iso(r.t0):null,ja:!!r.ja,jb:!!r.jb,pa:!!r.ja&&r.pra,pb:!!r.jb&&r.prb,k1:{a:!!r.k1a,b:!!r.k1b},k2:{a:!!r.k2a,b:!!r.k2b},r1:r.r1?iso(r.r1):null,r2:r.r2?iso(r.r2):null,
   c1:r.r1?{a:r.c1a??null,b:r.c1b??null}:m?{[m]:r["c1"+m]??null}:{},c2:r.r2?{a:r.c2a??null,b:r.c2b??null}:m?{[m]:r["c2"+m]??null}:{},...(tam?{ka:r.ka||null,kb:r.kb||null}:{sa:!!r.ka,sb:!!r.kb}),...(r.gi?{gi:r.gi,...(Date.now()>=r.t0?{tuz:r.tuz}:{})}:{})}};
 const skor=r=>Motor20.skorHesap({kind:r.kind,k:r.k,a:r.a,b:r.b,ka:r.ka,kb:r.kb,gi:r.gi,tuz:r.tuz,mv:MV(r),ja:!!r.ja,jb:!!r.jb},TID);
 ultSkorSunucu=async D=>{const r=FS.row;FS.skor=(FS.skor||0)+1;return r&&r.gi&&r.r2?skor(r):null};
 const ileri=(r,n)=>{const e=n-r.t0;for(let m=1;m<=40;m++)if(ult20Bas(m)>=e+ULT20.ileri)return m;return null};
 const coz=r=>{const n=Date.now();if(n<r.t0)return;const o=r.my==="a"?"b":"a";
   if(r.gi){for(const b of FS.bot.gi||[]){if(b.tm||n<r.t0+b.at)continue;const dk=b.geri?Math.max(1,ileri(r,n)-b.geri):ileri(r,n);b.tm=1;if(dk){const h=1+new Set(r.gi.filter(x=>x.s===o&&x.h).map(x=>x.h)).size;for(const x of b.it)r.gi.push({...x,s:o,dk,h})}}
     if(!r.r1&&n>=r.t0+ult20Bas(21)-ULT20.ht)r.r1=n;if(r.r1&&!r.r2&&n>=r.t0+ult20Bas(41))r.r2=n;return}
   if(FS.bot.var&&r.my){if(!r["k1"+o]&&r.bot1&&n>=r.bot1&&!r.r1){r["k1"+o]=n;r["c1"+o]=FS.bot.c1}if(r.r1&&!r.r2&&!r["k2"+o]&&r.bot2&&n>=r.bot2&&(r["c1"+o]!=null||MV(r)>=16)){r["k2"+o]=n;r["c2"+o]=FS.bot.c2}}
   const pa=!!r.ja&&r.pra,pb=!!r.jb&&r.prb;
   if(!r.r1&&(n>r.t0+FS.d1||((pa||pb)&&(!pa||r.k1a)&&(!pb||r.k1b)&&(r.k1a||r.k1b))))r.r1=n;
   if(r.r1&&!r.r2){const la=r.c1a!=null||(MV(r)>=16&&!!r.ja),lb=r.c1b!=null||(MV(r)>=16&&!!r.jb);if((!la&&!lb)||n>r.r1+120000||(((la&&pa)||(lb&&pb))&&(!(la&&pa)||r.k2a)&&(!(lb&&pb)||r.k2b)))r.r2=n}};
 const botSnap=()=>{const L=ultRakipKadro(__OPP);L.t="hucum";return ultSnap(L)};
 rpc=async(fn,a)=>{FS.log.push(fn);await new Promise(z=>setTimeout(z,50));const n=Date.now();
   if(fn==="ult_cm_gir"){const t0=ultCmT0(a.p_kind,a.p_k);if(!t0)return{ok:false,error:"saatsiz"};if(n<t0-6e5)return{ok:false,error:"erken"};
     if(!FS.row){const[x,y]=ultCmTaraf(a.p_kind,a.p_k),my=me===x?"a":me===y?"b":null,o=my==="a"?"b":"a";FS.row={kind:a.p_kind,k:a.p_k,a:x,b:y,t0,my,pra:!!my,prb:!!my};if(my)FS.row["pr"+o]=FS.bot.var;
       if(FS.bot.var&&my){const L=ultRakipKadro(my==="a"?y:x);L.t="hucum";FS.row["k"+o]=ultSnap(L);FS.row["j"+o]=n}}
     const r=FS.row,m=r.my,o=m==="a"?"b":"a";if(m){if(a["p_k"+m]&&(!r["k"+m]||n<r.t0))r["k"+m]=a["p_k"+m];if(a["p_k"+o]&&!r["k"+o]&&n>=r.t0)r["k"+o]=a["p_k"+o];r["j"+m]=r["j"+m]||n}else for(const q of["a","b"])if(a["p_k"+q]&&!r["k"+q]&&n>=r.t0)r["k"+q]=a["p_k"+q];coz(r);return view(r,true)}
   if(fn==="ult_cm_durum"){const r=FS.row;if(!r)return{ok:false,error:"yok"};if(!r.t0&&FS.bot.kabul&&n>r.cgAt+3000){if(!r.kb)r.kb=botSnap();r.ja=r.ja||n;r.jb=r.jb||n;r.t0=n+4000}if(r.t0)coz(r);return view(r,a.p_tam)}
   if(fn==="ult_cm_girdi"){const r=FS.row,m=r&&r.my;FS.gir=(FS.gir||[]).concat([a.p_in]);if(!r||!r.gi||!m||n<r.t0)return{ok:false,error:"yok"};const dk=ileri(r,n);if(!dk)return{ok:false,error:"bitti"};
     const B=r.gi.filter(x=>x.s===m&&x.tip!=="ai"),h=new Set(B.map(x=>x.h)).size+1;if(a.p_in.some(x=>x.tip==="tak")&&B.filter(x=>x.tip==="tak").length>=3)return{ok:false,error:"hak"};if(a.p_in.some(x=>x.tip==="deg")&&B.filter(x=>x.tip==="deg").length>=3)return{ok:false,error:"hak"};for(const x of a.p_in)r.gi.push({...x,s:m,dk,h});coz(r);return{...view(r,false),dk}}
   if(fn==="ult_cm_gol"){FS.gol=(FS.gol||[]).concat([a]);return{ok:true}}
   if(fn==="ult_cm_karar"){const r=FS.row,m=r.my;if(n<r.t0)return{ok:false,error:"yok"};if(a.p_n===1&&!r.r1&&!r["k1"+m]){r["k1"+m]=n;r["c1"+m]=a.p_c;r.bot1=n+FS.bot.k1}else if(a.p_n===2&&r.r1&&!r.r2&&(r["c1"+m]!=null||MV(r)>=16)&&!r["k2"+m]){r["k2"+m]=n;r["c2"+m]=a.p_c;r.bot2=n+FS.bot.k2}coz(r);return view(r,false)}
   if(fn==="ult_event"){const r=FS.row;if(!r||!r.r2)return{ok:false,error:"erken"};const kr={};for(const s of["a","b"]){const x=KRS(r["c1"+s],r["c2"+s],MV(r));if(x)kr[s]=x}const p={...a.p_payload,ka:r.ka,kb:r.kb,h:r.a,cm:1};delete p.kr;delete p.m20;if(kr.a||kr.b)p.kr=kr;if(r.gi){const f=s=>r.gi.filter(x=>x.s===s).map(x=>{const y={...x};delete y.s;return y});const mv=MV(r),ins=s=>mv>=21&&r["j"+s]?[{tip:"insan",dk:0}]:[];p.m20={a:ins("a").concat(f("a")),b:ins("b").concat(f("b"))};p.v=p.motor_v=mv;const S1=skor(r);p.ga=S1.ga;p.gb=S1.gb;p.tuz=r.tuz}FS.evs.push({kind:a.p_kind,k:a.p_k,gelen:a.p_payload,p});return{ok:true,id:1}}
   if(fn==="ult_nabiz")return{ok:true,now:iso(n),on:FS.on||[],mc:FS.mc||[],ak:FS.ak||[],cg:FS.cg||[]};
   if(fn==="ult_davet_gonder"){FS.dv={k:a.p_k,a:me,b:a.p_b,ka:a.p_ka,created_at:iso(n),accepted_at:null,red_at:null};return{ok:true,dv:FS.dv}}
   if(fn==="ult_cm_cagir"){if(FS.cagriYok)return{ok:false,error:"cevrimdisi"};const ben=FS.dv.a===me?"a":"b";FS.row={kind:String(a.p_k).split("|")[0],k:a.p_k,a:FS.dv.a,b:FS.dv.b,t0:null,my:ben,ka:FS.dv.ka,kb:FS.dv.kb,pra:true,prb:true,cgAt:n,...(FS.sn?{gi:[],mv:ULT_MV,tuz:"tz"+n%997}:{})};FS.row["j"+ben]=n;return view(FS.row,false)}
   // tek taraflı canlı Meydan maçı: FS.tekVar varsa rakip başlatmış (bu taraf katılmamış, izler); yoksa bu taraf başlatır, rakip planla oynar
   if(fn==="ult_cm_tek"){if(FS.tekVar&&FS.row){const r=FS.row,m=r.my;r["j"+m]=r["j"+m]||n;r["pr"+m]=true;coz(r);return view(r,true)}const ben=FS.dv.a===me?"a":"b";FS.row={kind:String(a.p_k).split("|")[0],k:a.p_k,a:FS.dv.a,b:FS.dv.b,t0:n+3000,my:ben,ka:FS.dv.ka,kb:FS.dv.kb||botSnap(),pra:ben==="a",prb:ben==="b",...(FS.sn?{gi:[],mv:ULT_MV,tuz:"tz"+n%997}:{})};FS.tek=(FS.tek||0)+1;FS.row["j"+ben]=n;return view(FS.row,true)}
   // hazırlık daveti (hz): gönder / kabul / iptal
   if(fn==="ult_hz_gonder"){FS.dv={k:"hz|"+me+"|"+a.p_b+"|"+n,a:me,b:a.p_b,ka:a.p_ka,created_at:iso(n),accepted_at:null,red_at:null};return{ok:true,dv:FS.dv}}
   if(fn==="ult_hz_kabul"){const d=FS.dv&&FS.dv.k===a.p_k?FS.dv:{k:a.p_k,a:__OPP,b:me,ka:botSnap(),created_at:iso(n-5000),red_at:null};FS.dv={...d,kb:a.p_kb,accepted_at:iso(n)};FS.hzKabul=(FS.hzKabul||0)+1;return{ok:true,dv:FS.dv}}
   if(fn==="ult_hz_iptal")return{ok:true};
   // Draft: sunucu maç kaydı (tür 'dr'); rakip yoksa b = ben (kura kadrosu)
   if(fn==="ult_dr_cm"){FS.drCm=a;FS.row={kind:"dr",k:"dr|t|"+me+"|"+a.p_n,a:me,b:a.p_opp||me,t0:n+3000,my:"a",ka:a.p_ka,kb:a.p_kb,pra:true,prb:false,gi:[],mv:ULT_MV,tuz:"tz"+n%997,ja:n};return{...view(FS.row,true),yeni:true}}
   if(fn==="ult_dr_mac"){const r=FS.row,sk=r&&r.r2?skor(r):null;FS.drMac=a;FS.drSkor=sk;if(!sk)return{ok:false,error:"erken"};return{ok:true,ms:[{opp:a.p_opp,ga:sk.ga,gb:sk.gb}]}}
   if(fn==="ult_cm_sk"){FS.sk=(FS.sk||0)+1;return{ok:true}}
   if(fn==="ult_ozel_yaz"){const r=FS.row;if(!r||!r.r2)return{ok:false,error:"erken"};const kr={};for(const q of["a","b"]){const x=KRS(r["c1"+q],r["c2"+q],MV(r));if(x)kr[q]=x}const p={...a.p_payload,ka:r.ka,kb:r.kb,h:r.a,aw:r.b,cm:1};delete p.kr;if(kr.a||kr.b)p.kr=kr;FS.evs.push({kind:"sk",k:a.p_k,gelen:a.p_payload,p});return{ok:true,k:a.p_k,p,at:iso(n)}}
   if(fn==="ult_cm_iptal"){FS.iptal=(FS.iptal||0)+1;FS.row=null;return{ok:true}}
   if(fn==="ult_davet_kabul"){FS.dv={k:a.p_k,a:__OPP,b:me,ka:botSnap(),kb:a.p_kb,created_at:iso(n-5000),accepted_at:iso(n),red_at:null};return{ok:true,dv:FS.dv}}
   if(fn==="ult_cm_kabul"){if(FS.kabulYok)return{ok:false,error:"yok"};const ben=FS.dv.a===me?"a":"b";FS.row={kind:String(a.p_k).split("|")[0],k:a.p_k,a:FS.dv.a,b:FS.dv.b,t0:n+4000,my:ben,ka:FS.dv.ka,kb:FS.dv.kb,ja:n,jb:n,pra:true,prb:true,...(FS.sn?{gi:[],mv:ULT_MV,tuz:"tz"+n%997}:{})};return view(FS.row,true)}
   return{ok:false}};
 {const st0=ultSt();if(!(st0.kulup||[]).length)st0.kulup=ultBuild().C.filter(c=>c.type==="temel").map(c=>c.id).slice(0,40);const L=ultAuto(me);st0.kadro=Array.from(L);st0.dz=L.f;ultSave()}
 const st=ultSt();st.tab="mac";st.mt="lig";st.lt="mac";__setT0(900);S.sheet=null;render(true);
 return JSON.stringify({k:__K,opp:nameOf(__OPP),kart:(document.querySelector(".ulcm")||{}).textContent})})()
