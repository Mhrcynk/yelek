// ÜRETİLDİ: tools/kadro-hesap.js (app.js'ten). Elle düzenleme.
const S={all:[],players:[],matches:[],settings:{},stats:{},mInfo:{},guests:[],f:{}};
const STATUS={hazir:{label:"Hazır",cls:"ok"},sakat:{label:"Sakat",cls:"bad",flag:"SAKAT"},hasta:{label:"Hasta",cls:"bad",flag:"HASTA"},
  izinli:{label:"İzinde / şehir dışı",cls:"info",flag:"İZİNDE"},yogun:{label:"İş Yoğun",cls:"warn",flag:"YOĞUN"},belirsiz:{label:"Belirsiz",cls:"muted",flag:"?"}};
const UNAVAIL=["sakat","hasta","izinli","yogun"];
const POS={"Kaleci":"KL","Defans":"DF","Orta saha":"OS","Forvet":"FV"};
const EPOS={KL:["KL","Kaleci"],STP:["DF","Stoper"],"SĞB":["DF","Sağ Bek"],SLB:["DF","Sol Bek"],DOS:["OS","Defansif Orta Saha"],MO:["OS","Merkez Orta Saha"],MOO:["OS","Ofansif Orta Saha"],"SĞO":["OS","Sağ Orta Saha"],SLO:["OS","Sol Orta Saha"],"SĞK":["FV","Sağ Kanat"],SLK:["FV","Sol Kanat"],SNT:["FV","Santrafor"]};
function cardGrp(p){if(!p)return"OS";return YP_GRP[eposOf(p)]||posOf(p)}
const DEF_EPOS={"Kaleci":"KL","Defans":"STP","Orta saha":"MO","Forvet":"SNT"};
const ATTR_OUT=[["hiz","HIZ","Hız",[["acc","Hızlanma"],["spr","Sprint Hızı"]]],["sut","ŞUT","Şut",[["bit","Bitiricilik"],["guc","Şut Gücü"],["poz","Pozisyon Alma"]]],
  ["pas","PAS","Pas",[["kis","Kısa Pas"],["uzn","Uzun Pas"],["viz","Vizyon"]]],["dri","DRI","Top Sürme",[["kon","Top Kontrolü"],["sur","Top Sürme"],["cev","Çeviklik"]]],
  ["def","DEF","Savunma",[["kes","Top Kesme"],["bil","Savunma Bilinci"],["mud","Ayakta Müdahale"]]],["fiz","FİZ","Fizik",[["day","Dayanıklılık"],["guc","Güç"],["agr","Agresiflik"]]]];
const ATTR_GK=[["dal","PLO","Plonjon",[["uza","Uzanma"],["kos","Köşe Kurtarışı"]]],["ref","REF","Refleks",[["ref","Refleks"],["yak","Yakın Mesafe Kurtarışı"]]],
  ["ell","ELL","Elle Oyun",[["tut","Top Tutma"],["bas","Elle Oyun Başlatma"]]],["ayk","AYK","Ayakla Oyun",[["pas","Ayakla Pas"],["deg","Uzun Degaj"]]],
  ["poz","POZ","Pozisyon Alma",[["yer","Yer Tutma"],["bir","Bire Birde Çıkış"]]],["hiz","HIZ","Hız",[["acc","Hızlanma"],["cab","Çabukluk"]]]];
const attrSet=pos=>pos==="Kaleci"?ATTR_GK:ATTR_OUT;
const subVal=(a,k,sk)=>clamp(Math.round(+a[k+"_"+sk]||+a[k]||65),30,99);
const flo=v=>Math.floor(v+1e-9);
const mainX=(a,k,pos)=>{const d=attrSet(pos).find(x=>x[0]===k);if(!d)return +a[k]||65;return d[3].reduce((s,[sk])=>s+subVal(a,k,sk),0)/d[3].length};
const W={KL:{ref:.25,dal:.22,poz:.22,ell:.15,ayk:.08,hiz:.08},
  SNT:{hiz:.2,sut:.35,pas:.1,dri:.2,def:0,fiz:.15},"SĞK":{hiz:.3,sut:.2,pas:.15,dri:.3,def:0,fiz:.05},
  MOO:{hiz:.1,sut:.2,pas:.3,dri:.3,def:.02,fiz:.08},MO:{hiz:.08,sut:.1,pas:.32,dri:.25,def:.1,fiz:.15},DOS:{hiz:.05,sut:.03,pas:.25,dri:.12,def:.35,fiz:.2},
  "SĞO":{hiz:.25,sut:.1,pas:.25,dri:.25,def:.05,fiz:.1},STP:{hiz:.1,sut:0,pas:.1,dri:.05,def:.5,fiz:.25},"SĞB":{hiz:.25,sut:0,pas:.15,dri:.1,def:.35,fiz:.15}};
W.SLK=W["SĞK"];
W.SLO=W["SĞO"];
W.SLB=W["SĞB"];
const TEAM_SIZE=7;
const CAP=14;
const FORMS={
  // 7'li futbol, bölgeli saha (y: kendi kalesi 0 → rakip kale 100; kullanıcı kararı, 15 Aralık). Her yer bir bölgenin ortası; bir bölgede bir oyuncu
  "2-3-1":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[10,54,"OS"],[50,54,"OS"],[90,54,"OS"],[50,85,"FV"]],d:"İki stoper, ortada üçlü, tek santrfor; en dengeli düzen"},
  "3-2-1":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[10,54,"OS"],[90,54,"OS"],[50,85,"FV"]],d:"Bek-stoper-bek, sol ve sağ orta saha, tek santrfor"},
  "2-1-2-1":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[10,54,"OS"],[90,54,"OS"],[50,85,"FV"]],d:"Stoperlerin önünde ön libero, sol ve sağ orta saha, tek santrfor"},
  "2-1-1-2":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[50,69,"OS"],[10,85,"FV"],[90,85,"FV"]],d:"Ön libero ve on numara, önde sol ve sağ kanat"},
  "3-1-1-1":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[50,38,"OS"],[50,69,"OS"],[50,85,"FV"]],d:"Üçlü savunma, ön libero, on numara, santrfor"},
  "2-2-2":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[10,54,"OS"],[90,54,"OS"],[10,85,"FV"],[90,85,"FV"]],d:"İki stoper, sol ve sağ orta saha, önde sol ve sağ kanat"},
  "3-1-2":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[50,54,"OS"],[10,85,"FV"],[90,85,"FV"]],d:"Üçlü savunma, tek merkez orta saha, önde sol ve sağ kanat"},
  "2-1-3":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,54,"OS"],[10,85,"FV"],[50,85,"FV"],[90,85,"FV"]],d:"Merkezde tek orta saha, önde sol kanat, santrfor, sağ kanat"},
  "2-4":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[10,54,"OS"],[50,54,"OS"],[90,54,"OS"],[50,69,"OS"]],d:"Forvetsiz: ortada üçlü, önde on numara (sahte 9)",nf:1},
  "3-3":{slots:[[50,7,"KL"],[10,24,"DF"],[50,24,"DF"],[90,24,"DF"],[10,54,"OS"],[90,54,"OS"],[50,69,"OS"]],d:"Forvetsiz: bek-stoper-bek, sol ve sağ orta saha, önde on numara",nf:1},
  "2-1-2-1 S9":{slots:[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[10,54,"OS"],[90,54,"OS"],[50,69,"OS"]],d:"Forvetsiz: ön libero, sol ve sağ orta saha, önde on numara",nf:1}
};
const ZBOX=[["SNT",2,0,50,85],["SLK",0,1,10,85],["MOO",2,1,50,69],["SĞK",4,1,90,85],["SLO",0,2,10,54],["MO",2,2,50,54],["SĞO",4,2,90,54],["DOS",2,3,50,38],
  ["SLB",0,4,10,24],["STP",1,4,30,24],["STP",2,4,50,24],["STP",3,4,70,24],["SĞB",4,4,90,24],["KL",2,5,50,7]];
const ZROLE={SLB:"DF",STP:"DF","SĞB":"DF",DOS:"OS",SLO:"OS",MO:"OS","SĞO":"OS",MOO:"OS",SLK:"FV",SNT:"FV","SĞK":"FV",KL:"KL"};
const NOTE={base:6,esik:6.5,esikAdim:.12,kat:.25,katMax:.6,min:1,max:10,motm:.6,fiy:-.6,kk:-1,
  // oylamadan gelen maç değerlendirmesi (oyuncular birbirini oylar; kalecide daha ağır) ve özel olaylar (forvetin o maçtaki gol değerine göre)
  penGol:.5,penKurtar:1,penKL:.5,perf:[null,[1.5,"Çok İyi"],[.6,"İyi"],[0,"Orta"],[-.8,"Kötü"]],perfKL:[null,2,.8,0,-1],
  // 2. Sezondan oyuncu oylamasının payı küçüldü (kullanıcı kararı, 15 Aralık): sahadaki olaylar da ağırlık taşısın
  perf2:[null,1.1,.45,0,-.65],perfKL2:[null,1.3,.5,0,-.75],perfQ:[3,4,4,3],cizgi:1,penalti:-.5,
  // skor farkına göre sonuç ve gol/asist değeri: [en fazla fark, kazanan, kaybeden, gol çarpanı (kazanan), gol çarpanı (kaybeden), ad]
  fark:[[0,0,0,1,1,"Beraberlik"],[2,.3,-.3,1,1,"Çekişmeli Maç"],[5,.45,-.45,1,1,"Net Maç"],[999,.6,-.6,1,1,"Farklı Maç"]],fiyKotu:.5,tavan:8.5,tavanK:.5,bantK:.25,
  gol:{KL:2,DF:1,DOS:1,OS:.8,FV:.6},asist:{KL:1.2,DF:.7,DOS:.6,OS:.5,FV:.4},tamGol:3,
  // yenilen gol, grubun maç başı ortalamasına göre: [ortalamadan en fazla şu kadar fazla, puanlar]
  savunma:[[-3,{KL:1.6,DF:1.3,DOS:.8}],[-1,{KL:1,DF:.8,DOS:.5}],[1,{KL:.3,DF:.2,DOS:.1}],[3,{KL:-.3,DF:-.3,DOS:-.1}],[999,{KL:-.8,DF:-.7,DOS:-.4}]],gyOrt:7,gyOnc:4,bos:{OS:-.3,FV:-.7},
  // kart seviyesi: iyi oyuncu iyi oynamış sayılır (başlangıç notu), zayıf oyuncunun artıları çarpanla daha çok sayılır
  // azalan getiri: 1-3. gol tam, 4-5. ×0,6, 6+ ×0,3 · alternatif forvet ×0,7
  golAz:[3,2,.6,.3],altFV:.7,golRef:12,golF:{min:.7,max:1.15},orta:7,bant:[[5.6,7.6],[7.4,10],[6.6,8.8],[5.6,7.6],[4.8,6.4]],ref:74,seviye:{adim:.15,min:5,max:7.5,esikKay:.75},carpan:{alt:.04,ust:.03,min:.7,max:1.4}};
const lvEsik=lv=>Math.round((NOTE.esik+(lv-NOTE.ref)*NOTE.esikAdim)*1000)/1000;
const lvMul=lv=>1;
const fN=x=>x==null?"–":(Math.round(x*10)/10).toFixed(1).replace(".",",");
const DEF_SET={group_name:"Takım",field_name:"",day:2,time:"21:00"};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const parseYmd=s=>{const[y,m,d]=String(s).split("-").map(Number);return new Date(y,(m||1)-1,d||1)};
const sLen=()=>Math.max(2,+S.settings.season_len||8);
const seasonsAll=()=>{const st=new Set(fin().map(m=>+m.season||0).filter(Boolean));return[...st].sort((a,b)=>a-b)};
const sonYr=()=>{const L=seasonsAll();return L.length?L[L.length-1]:1};
const yeniSez=()=>{const L=seasonsAll();if(!L.length)return 0;const n=L[L.length-1];if(SZ_ON===2)return n+1;return seasonDoneR(n)&&(S.matches||[]).some(m=>!mDone(m)&&!m.archived&&m.kind!=="dis")?n+1:0};
const curYr=()=>yeniSez()||sonYr();
const seasonCount=n=>fin().filter(m=>+m.season===n).length;
const seasonDoneR=n=>seasonCount(n)>=sLen()||n<=(+S.settings.season_closed||0);
let SZ_ON=0;
const seasonStart=n=>{const F=fin().filter(m=>+m.season===n);return F.length?matchTs(F[0]):Infinity};
const yrOf=m=>{if(+m.season)return +m.season;if(m.state!=="bitti"&&m.kind!=="dis"&&yeniSez())return yeniSez();const t=matchTs(m);const L=seasonsAll();let r=L[0]||1;for(const n of L)if(seasonStart(n)<=t)r=n;return r};
const matchTs=m=>{const d=parseYmd(m.date);const[h,mi]=String(m.time||"21:00").split(":").map(Number);d.setHours(h||0,mi||0,0,0);return d.getTime()};
const P=id=>S.all.find(p=>p.id===id);
const eposOf=p=>EPOS[p?.epos]?p.epos:(DEF_EPOS[p?.pos]||"MO");
const rateEp=p=>{const r=EPOS[p?.rate_epos]?p.rate_epos:eposOf(p);return (r==="KL")!==(p?.pos==="Kaleci")?(DEF_EPOS[p?.pos]||"MO"):r};
const altOf=p=>EPOS[p?.alt_pos]&&p.alt_pos!==eposOf(p)?p.alt_pos:"";
const posOf=p=>p&&EPOS[p.epos]?EPOS[p.epos][0]:(POS[p?.pos]||"OS");
const stOf=p=>(p&&p.status&&STATUS[p.status.type])?p.status.type:"hazir";
const isExt=m=>m.kind==="dis";
const vOn=m=>!!m&&!!m.vote_on&&!isExt(m);
const vPend=m=>vOn(m)&&!m.vote_closed_at;
const mDone=m=>m.state==="bitti"&&!vPend(m)&&!trkWait(m);
const fin=()=>S.matches.filter(m=>mDone(m)&&!isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b));
const sideOf=(m,pid)=>(m.team_a||[]).includes(pid)?"A":(m.team_b||[]).includes(pid)?"B":null;
const lineupOf=(m,k)=>(k==="A"?m.lineup_a:m.lineup_b)||[];
const plOf=(m,k)=>{const T=(k==="A"?m.team_a:m.team_b)||[];if(isExt(m))return T;const L=lineupOf(m,k).filter(id=>id&&T.includes(id));return L.length?L:T};
const plAll=m=>[...plOf(m,"A"),...plOf(m,"B")];
function roleIn(m,pid,side){
  const L=lineupOf(m,side);const i=L.indexOf(pid);if(i===0)return"KL";
  const PS=side==="A"?m.pos_a:m.pos_b;if(i>0&&PS&&PS.length===TEAM_SIZE&&PS[i])return PS[i][2];
  const F=FORMS[side==="A"?m.form_a:m.form_b];if(i>0&&F&&F.slots[i])return F.slots[i][2];
  const p=posOf(P(pid));return p==="KL"?"DF":p;
}
function topVote(m,key){const t={};for(const v of Object.values(m.votes||{})){const id=v&&v[key];if(id)t[id]=(t[id]||0)+1}
  const e=Object.entries(t).sort((a,b)=>b[1]-a[1]);if(!e.length)return null;if(e[1]&&e[1][1]===e[0][1])return null;return e[0][0]}
let GA_K=.88;
const gaK=m=>s2On(m)?GA_K:1;
const rGrp=r=>r&&(r.grp||r.role);
const golEff=x=>{const[a,b,c,d]=NOTE.golAz;return Math.min(x,a)+c*Math.min(Math.max(x-a,0),b)+d*Math.max(x-a-b,0)};
function matchPoints(m,pid,motmId,golId,fiyId,lvIn){
  const side=sideOf(m,pid);if(!side)return null;const pp=P(pid);
  // 2. Sezondan (kullanıcı kararı, 16 Aralık): maç notu nerede oynarsa oynasın kart mevkisinin kriterleriyle (kart grubu; kartı ön libero olan ön libero ağırlıklarıyla)
  // istisna: kaleci ile saha arasında yer değişirse o maç oynadığı yerin kriterleri (kaleci sahada, saha oyuncusu kalede)
  const role0=roleIn(m,pid,side);const cardS2=s2On(m)&&!!pp&&(cardGrp(pp)==="KL")===(role0==="KL");const role=cardS2?cardGrp(pp):role0;const st=(m.stats||{})[pid]||{};
  const my=side==="A"?+m.score_a||0:+m.score_b||0,op=side==="A"?+m.score_b||0:+m.score_a||0;
  const altFV=pp&&posOf(pp)!=="FV"&&altOf(pp)&&EPOS[altOf(pp)][0]==="FV";
  // DOS kuralı yalnızca savunma karakterli DOS için; alternatifi forvet olan DOS orta saha sayılır
  // 2. Sezondan: dizilişte ön libero yerinde oynayan ön libero ağırlıklarıyla (az gol yeme artısı dahil) puanlanır (kullanıcı kararı, 15 Aralık)
  // 2. Sezondan (kullanıcı kararı, 15 Aralık): ön libero → ön libero ağırlıkları; sol/sağ kanat (SLK, SĞK) → forvet ağırlıkları; sol/sağ orta saha (SLO, SĞO) → orta saha ağırlıkları
  const nr=cardS2?(eposOf(pp)==="DOS"?"DOS":role):+m.season>=2?(e=>e==="DOS"&&role==="OS"?"DOS":(e==="SLK"||e==="SĞK")?"FV":(e==="SLO"||e==="SĞO")?"OS":role)(role==="KL"||role==="DF"?null:epIn(m,pid)):role==="OS"&&pp&&eposOf(pp)==="DOS"&&!altFV?"DOS":role;
  // bol gollü maçta orta saha ve forvetin gol/asist değeri düşer: 10 gollü maç = ×1; 15 gol ×0,67; 5 gol ×1,2
  const gAll=Math.round(clamp(NOTE.golRef/Math.max(my+op,1),NOTE.golF.min,NOTE.golF.max)*100)/100;const gf=nr==="OS"||nr==="FV"?gAll:1;
  // alternatif pozisyonu forvet olan (kartı forvet değil) oyuncuda gol/asist etkisi yarı
  const gaF=1;
  const lv=lvIn!=null?lvIn:pp&&S.stats?.[pid]?genOf(pid):pp?baseOf(pp):NOTE.ref;const mul=lvMul(lv);
  const parts=[];let sum=0;const add=(l,v,x)=>{if(x&&v>0)v*=mul;v=Math.round(v*100)/100;if(v){parts.push([l,v]);sum+=v}};
  const g=+st.g||0,a=+st.a||0,og=+st.og||0;
  const df=Math.abs(my-op),fk=NOTE.fark.find(x=>df<=x[0]),won=my>op;const tf=won||!df?fk[3]:fk[4];
  add(!df?"Beraberlik":(won?"Galibiyet":"Yenilgi")+` (${df} fark)`,(!df?0:won?fk[1]:fk[2])*(s2On(m)?S2P.res:1));
  const pg=Math.min(+st.pg||0,g),gE=g-pg*(1-NOTE.penGol);const gk=gaK(m);add(g+" gol"+(pg?` (${pg} penaltı)`:""),golEff(gE)*NOTE.gol[nr]*gaF*gf*tf*gk,1);add(a+" asist",a*NOTE.asist[nr]*gaF*gf*tf*gk,1);
  if(!g&&!a)add("Gol/asist yok",(NOTE.bos[nr]||0)*gk);
  const fvG=NOTE.gol.FV*gAll,cl=+st.cl||0,pen=+st.pen||0,pk=+st.k||0;
  if(cl)add(cl>1?cl+" kez çizgiden çıkardı":"Çizgiden Çıkardı",cl*fvG*NOTE.cizgi,1);
  const pm=+st.pm||0,ps=+st.ps||0;
  if(pm)add(pm>1?pm+" penaltı kaçırdı":"Penaltı Kaçırdı",-pm*NOTE.gol[nr]*NOTE.penGol*gaF*gf*tf*gk);
  if(ps)add(ps>1?ps+" penaltı kurtardı":"Penaltı Kurtardı",ps*fvG*NOTE.penKurtar,1);
  if(pen)add(pen>1?pen+" penaltı yaptırdı":"Penaltı Yaptırdı",pen*fvG*NOTE.penalti);
  if(NOTE.perf[pk]){const s2=s2On(m);add(NOTE.perf[pk][1]+" oynadı",nr==="KL"?(s2?NOTE.perfKL2:NOTE.perfKL)[pk]:s2?NOTE.perf2[pk]:NOTE.perf[pk][0])}
  // kalecide rakibin penaltı golleri yarım gol sayılır
  const opPen=nr==="KL"?plOf(m,side==="A"?"B":"A").reduce((q,id)=>{const o=(m.stats||{})[id]||{};return q+Math.min(+o.pg||0,+o.g||0)},0):0;const opE=op-opPen*(1-NOTE.penKL);
  const gyO=gyOrt(),opR=opE-gyO;if(NOTE.savunma[0][1][nr]!=null)for(const[lim,v]of NOTE.savunma){if(opR<=lim){add((op===0?"Gol Yemedi":op+" gol yediler"+(opPen?` (${opPen} penaltı)`:""))+` · ort. ${fN(gyO)}`,v[nr],1);break}}
  add("Kendi Kalesine",og*NOTE.kk);add("Maçın Adamı",motmId===pid?NOTE.motm:0,1);add("Fiyasko",fiyId&&fiyId===pid?NOTE.fiy*(pk===4?NOTE.fiyKotu:1):0);
  const raw=NOTE.base+sum;const pts=clamp(Math.round((raw>NOTE.tavan?NOTE.tavan+(raw-NOTE.tavan)*NOTE.tavanK:raw)*10)/10,NOTE.min,NOTE.max);
  return{pts,raw,parts,lv,mul,gf:Math.round(gf*tf*100)/100,mt:fk[5],pk,role,nr,g,a,res:my>op?"G":my<op?"M":"B",side,op,grp:+m.season>=2?(grpIn(m,pid)||role):undefined};
}
function gyOrt(){const F=S.matches.filter(m=>mDone(m)&&!isExt(m));let t=0;for(const m of F)t+=(+m.score_a||0)+(+m.score_b||0);
  return Math.round((t+NOTE.gyOrt*NOTE.gyOnc)/(F.length*2+NOTE.gyOnc)*10)/10}
const TRK=[["rt","Reyting","",1],["km","Koşu Mesafesi","km",1],["pas","Toplam Pas","",0],["hiz","Maks Hız","km/s",1],["spr","Sprint","",0],["isa","Pas İsabeti","%",0],["tk","Top Kapma","",0],["pa","Pas Arası","",0],["dri","Dripling","",0],["pp","Progresif Pas","",0],["pt","Progresif Taşıma","",0]];
const TRK_W={FV:{pt:.3,dri:.3,spr:.2,hiz:.2},OS:{pas:.2,isa:.2,pp:.25,km:.2,pa:.15},DF:{tk:.35,pa:.3,isa:.2,hiz:.15},KL:{isa:1}};
const TRK_MIN=4;
const TRK_CAP=1;
const TRK_K=.6;
let S2P={res:1.5,trkK:.98,trkCap:1.45,klK:.3,bantK:.5};
const s2On=m=>!!m&&(m.season==null||+m.season>=2);
const TRK_W2={FV:{dri:.3,ps:.3,spr:.3,hiz:.1},OS:{ps:.45,pp:.1,km:.25,pa:.2},DF:{tk:.35,pa:.3,ps:.2,spr:.1,hiz:.05},KL:{ps:1}};
const psAc=t=>t&&t.pas!=null&&t.isa!=null&&isFinite(t.pas*t.isa)?Math.round(t.pas*t.isa/100):null;
const psOf=t=>{const a=psAc(t);return a==null?null:a-(t.pas-a)/2};
const trkV=(t,k)=>k==="ps"?psOf(t):k==="ac"?psAc(t):t&&t[k]!=null&&isFinite(+t[k])?+t[k]:null;
const trkKale=(m,id)=>{const k=grpIn(m,id)==="KL",c=!!P(id)&&cardGrp(P(id))==="KL";if(k===c)return k;const L=plOf(m,sideOf(m,id)).filter(x=>x!==id&&P(x)&&(k?cardGrp(P(x))==="KL":grpIn(m,x)==="KL"));
  const a=trkV(trkOf(m,id),"km"),b=L.length?trkV(trkOf(m,L[0]),"km"):null;if(a==null||b==null)return k;return a<b};
const trkOf=(m,id)=>{const t=m&&m.track&&m.track[id];return t&&typeof t==="object"&&Object.keys(t).length?t:null};
const trkHas=m=>!!(m&&m.track&&Object.keys(m.track).some(k=>k!=="_yok"));
const trkYok=m=>!!(m&&m.track&&m.track._yok);
const trkWait=m=>!!m&&m.state==="bitti"&&!isExt(m)&&(m.season==null||+m.season>=2)&&!m.calc&&!trkHas(m)&&!trkYok(m);
const trkKeys=s2=>s2?[...TRK.map(x=>x[0]),"ps"]:TRK.map(x=>x[0]);
const trkSay=(m,k)=>id=>{const t=trkOf(m,id);return trkV(t,k)!=null&&(k!=="isa"||(t.pas??10)>=5)};
const trkOrt=v=>{const mean=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length);return{mean,sd:Math.max(sd,mean*.08,.5)}};
function trkHavuz(m,r){const t0=matchTs(m);const F=fin().filter(q=>q.id!==m.id&&matchTs(q)<t0&&trkHas(q)&&!isExt(q)).slice(-15);const o=[];
  for(const q of[...F,m])for(const id of plAll(q))if(P(id)&&trkOf(q,id)&&grpIn(q,id)===r&&trkKale(q,id)===(r==="KL"))o.push([q,id]);return o}
function trkCtx(m,roleOf){if(!trkHas(m))return null;const pl=plAll(m).filter(id=>trkOf(m,id));if(pl.length<TRK_MIN)return null;const st={},s2=!!roleOf&&s2On(m),K=trkKeys(s2);
  const say=s2?pl.filter(id=>!trkKale(m,id)):pl;// 2. Sezon: genel ortalamaya kaleciler girmez
  for(const k of K){const v=say.filter(trkSay(m,k)).map(id=>trkV(trkOf(m,id),k));if(v.length<TRK_MIN)continue;st[k]=trkOrt(v)}
  // 2. Sezon: grup içi kıyas (o maç aynı yerdeki oyuncularla), grupta en az 3 veri yoksa mevkinin havuzuyla
  const sr={};if(s2){const by={};for(const id of pl){const r=roleOf(id);if(r)(by[r]=by[r]||[]).push(id)}
    for(const[r,L]of Object.entries(by)){sr[r]={};let H=null;for(const k of K){let v=L.filter(trkSay(m,k)).map(id=>trkV(trkOf(m,id),k));
      if(v.length<3||r==="KL"){H=H||trkHavuz(m,r);const h=H.filter(([q,id])=>trkSay(q,k)(id)).map(([q,id])=>trkV(trkOf(q,id),k));if(h.length>=6)v=h}
      if(v.length<(r==="KL"?2:3))continue;sr[r][k]=trkOrt(v)}}}// kaleci yalnız kalecilerle kıyaslanır
  return{ids:pl,st,sr,s2}}
function trkDev(m,id,ctx,role){const t=trkOf(m,id);if(!t||!ctx)return null;const d={};for(const k of trkKeys(ctx.s2)){const s=(role&&ctx.sr&&ctx.sr[role]&&ctx.sr[role][k])||(role==="KL"&&ctx.sr?null:ctx.st[k]);const v=trkV(t,k);if(!s||v==null)continue;if(k==="isa"&&(t.pas??10)<5)continue;d[k]=clamp((v-s.mean)/s.sd,-2,2)}return Object.keys(d).length?d:null}
function trkBonus(role,dev,s2){const w=(s2?TRK_W2:TRK_W)[role]||TRK_W.OS;let s=0,tw=0;for(const[k,x]of Object.entries(w))if(dev[k]!=null){s+=x*dev[k];tw+=x}if(!tw)return 0;const K=s2?S2P.trkK*(role==="KL"?S2P.klK:1):TRK_K,C=s2?S2P.trkCap*(role==="KL"?S2P.klK:1):TRK_CAP;return Math.round(clamp(s/tw*K,-C,C)*100)/100}
function matchNotes(m,motm,gol,fiy,lvF){const pl=plAll(m);const R={};for(const id of pl){const r=matchPoints(m,id,motm,gol,fiy,lvF?lvF(id):undefined);if(r)R[id]=r}
  const ids=Object.keys(R);if(!ids.length)return R;
  {const s2=s2On(m);const tc=trkCtx(m,s2?(id=>R[id]&&R[id].role):null);if(tc)for(const id of ids){const dv=trkDev(m,id,tc,s2?R[id].role:null);if(!dv)continue;R[id].trk=dv;const b=trkBonus(R[id].role,dv,s2);if(b){R[id].raw+=b;R[id].tb=b;R[id].parts.push(["Saha Performansı",b])}}}
  const tf=(x,id)=>{let v=x>NOTE.tavan?NOTE.tavan+(x-NOTE.tavan)*NOTE.tavanK:x;const[lo,hi]=NOTE.bant[R[id].pk]||NOTE.bant[0];{const bk=s2On(m)?S2P.bantK:NOTE.bantK;v=v>hi?hi+(v-hi)*bk:v<lo?lo-(lo-v)*bk:v}return clamp(v,NOTE.min,NOTE.max)};
  // ortadaki oyuncu 7 alır (birkaç golcünün çok yüksek notu herkesi aşağı çekmesin)
  const med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2};
  let sh=0;for(let i=0;i<6;i++){const md=med(ids.map(id=>tf(R[id].raw+sh,id)));sh+=NOTE.orta-md;if(Math.abs(NOTE.orta-md)<.005)break}
  // reyting: maçın not ortalamasına ve ortalama kart seviyesine göre; maçtaki toplam değişim sıfıra yakın
  const lvA=ids.reduce((q,id)=>q+R[id].lv,0)/ids.length;const fin1=id=>Math.round(tf(R[id].raw+sh,id)*10)/10;const mA=ids.reduce((q,id)=>q+fin1(id),0)/ids.length;
  for(const id of ids){const r=R[id];r.pts=fin1(id);r.sh=Math.round(sh*100)/100;r.esik=Math.round((mA+(r.lv-lvA)*NOTE.esikAdim)*1000)/1000;
    const b=clamp(r.raw+sh>NOTE.tavan?NOTE.tavan+(r.raw+sh-NOTE.tavan)*NOTE.tavanK:r.raw+sh,NOTE.min,NOTE.max);if(Math.abs(b-r.pts)>.05)r.parts.push([(r.pts<b?"Tavan":"Taban")+": "+(NOTE.perf[r.pk]?NOTE.perf[r.pk][1]:"Orta"),Math.round((r.pts-b)*100)/100]);
    if(Math.abs(r.sh)>=.05)r.parts.push(["Maç Dengesi",r.sh])}
  // yöneticinin elle verdiği not hesaplananın yerine geçer
  {const EL=m.notes||{};for(const id of ids){const e=EL[id]&&EL[id].el;if(e==null||e===""||!isFinite(+e))continue;const r=R[id];const v=Math.round(clamp(+e,NOTE.min,NOTE.max)*10)/10;
    r.auto=r.pts;r.el=v;if(Math.abs(v-r.pts)>=.05)r.parts.push(["Yönetici Notu",Math.round((v-r.pts)*100)/100]);r.pts=v}}
  return R}
function baseOf(p){const set=attrSet(p.pos);const a=p.attrs||{};let ep=rateEp(p);const w=W[ep];
  let s=0,t=0;for(const[k]of set){const x=w[k]??0;s+=x*mainX(a,k,p.pos);t+=x}return flo(t?s/t:set.reduce((q,[k])=>q+mainX(a,k,p.pos),0)/set.length)}
const ENG={step:2,cap:8,decay:.05,maxGen:.3,motmGen:.5,ev:.35,evShare:.5,roleW:.5,maxStep:2,evMin:.1};
const subKeys=pos=>attrSet(pos).flatMap(([k,,,subs])=>subs.map(([sk])=>k+"_"+sk));
const MENTAL={FV:"sut_poz",OS:"pas_viz",DF:"def_bil",KL:"poz_yer"};
const concBand=op=>{const d=op-gyOrt();return d<=-3?"iyi+":d<=-1?"iyi":d<=1?"orta":d<=3?"kötü":"kötü+"};
function genF(p,cur){const set=attrSet(p.pos);let ep=rateEp(p);const w=W[ep];
  const mv=k=>{const d=set.find(x=>x[0]===k);return d[3].reduce((q,[sk])=>q+cur[k+"_"+sk],0)/d[3].length};
  let s2=0,t=0;for(const[k]of set){const x=w[k]??0;s2+=x*mv(k);t+=x}return t?s2/t:set.reduce((q,[k])=>q+mv(k),0)/set.length}
function matchChanges(p,r,m,st,ctx){const ch=[];const add=(k,v,why)=>{if(v)ch.push([k,v,why])};const g=r.g,a=r.a,og=+st.og||0,role=r.role,op=r.op;
  // alternatif pozisyonu forvet olan (kartı forvet değil) oyuncuda gol/asist etkisi yarıya iner
  const gaF=posOf(p)!=="FV"&&altOf(p)&&EPOS[altOf(p)][0]==="FV"?NOTE.altFV:1;const ga=(k,v,why)=>add(k,v*gaF,why);
  if(g){ga("sut_bit",ENG.step*Math.min(g,3),g+" gol");ga("sut_poz",ENG.step*Math.min(g,2)/2,"gol attı");if(g>=3)ga("sut_guc",ENG.step,"hat-trick")}
  else if(role==="FV"){add("sut_bit",-ENG.step,"gol yok");if(ctx.fvDry>=3)add("sut_poz",-ENG.step,ctx.fvDry+" maçtır gol yok")}
  if(a){ga("pas_kis",ENG.step*Math.min(a,3)*.6,a+" asist");ga("pas_viz",ENG.step*Math.min(a,3)*.4,a+" asist");if(a>=2)ga("pas_uzn",ENG.step/2,"2+ asist");if(role==="KL")ga("ayk_pas",ENG.step,"asist")}
  if(g&&a)ga("dri_kon",ENG.step,"gol + asist");
  if(+st.cl)add(role==="KL"?"ref_yak":"def_bil",ENG.step*(+st.cl),"çizgiden çıkardı");
  if(+st.pen)add(role==="KL"?"poz_bir":"def_mud",-ENG.step*(+st.pen),"penaltı yaptırdı");
  if(+st.pm)add(role==="KL"?"ayk_pas":"sut_bit",-ENG.step*(+st.pm),"penaltı kaçırdı");
  if(+st.ps)add(role==="KL"?"dal_kos":"def_bil",ENG.step*(+st.ps),"penaltı kurtardı");
  // defans kartında şut/pas ağırlığı düşük: gol katkısı savunmacının ana özelliklerine yazılır
  const gk=g+a;if((posOf(p)==="DF"||eposOf(p)==="DOS")&&gk){const w=gk+" gol katkısı";ga("pas_viz",ENG.step,w);if(g)ga("sut_guc",ENG.step,w);ga(/^S[ĞL]B$/.test(eposOf(p))?"hiz_spr":"fiz_agr",ENG.step*Math.min(gk,2),w)}
  if(role==="OS"&&!g&&!a&&ctx.osDry>=2)add("pas_viz",-ENG.step,ctx.osDry+" maçtır katkı yok");
  const b=concBand(op);
  if(role==="DF"){const dv=b==="iyi+"?1:b==="iyi"?.5:b==="kötü"?-.5:b==="kötü+"?-1:0;if(dv)for(const k of["def_bil","def_kes","def_mud"])add(k,ENG.step*dv*.7,op+" gol yedi")}
  if(role==="KL"){if(b==="iyi+"){add("ref_ref",ENG.step,op+" gol yedi");add("poz_yer",ENG.step,op+" gol yedi")}else if(b==="iyi")add("ref_ref",ENG.step,op+" gol yedi");
    else if(b==="kötü")add("poz_yer",-ENG.step,op+" gol yedi");else if(b==="kötü+"){add("ref_ref",-ENG.step,op+" gol yedi");add("dal_uza",-ENG.step,op+" gol yedi")}}
  if(og)add(role==="KL"?"poz_yer":"def_bil",-ENG.step*og,"kendi kalesine");
  const my=r.side==="A"?+m.score_a||0:+m.score_b||0;
  {const mk=role==="DF"?["def_bil","def_kes","def_mud"]:[MENTAL[role]],mv=ENG.step/2/mk.length;
    if(r.res==="G")for(const k of mk)add(k,mv,"galibiyet");else if(r.res==="M"&&op-my>=5)for(const k of mk)add(k,-mv,(op-my)+" farklı yenilgi")}
  // Maçın Adamı: pozisyondan bağımsız GEN'e sabit +motmGen, kartın en ağırlıklı ana özelliğine yazılır
  if(ctx.motm){const set=attrSet(p.pos);let ep=rateEp(p);const w=W[ep];
    const top=set.reduce((b,x)=>(w[x[0]]??0)>(w[b[0]]??0)?x:b,set[0]);const t=set.reduce((q,[k])=>q+(w[k]??0),0)||1;
    for(const[sk]of top[3])add(top[0]+"_"+sk,ENG.motmGen*t/(w[top[0]]||1),"Maçın Adamı")}
  if(ctx.att>0&&ctx.att%4===0)add(p.pos==="Kaleci"?"hiz_cab":"fiz_day",ENG.step,ctx.att+" maç üst üste geldi");
  // saha verileri: maç ortalamasının belirgin üstü +1, altı −1 (gol +2)
  // 2. Sezon: kaleci sahada ya da saha oyuncusu kalede oynadıysa saha verisi yalnız nota girer, kart özelliklerine yazılmaz (kullanıcı kararı, 16 Aralık)
  const xov=s2On(m)&&(cardGrp(p)==="KL")!==(role==="KL");
  if(r.trk&&!xov){const d=r.trk,h=ENG.step/2;const W2=s2On(m)?TRK_W2[role]||{}:null;const T=(x,k,why,mk)=>{if(x==null)return;if(x>=.8)add(k,h,why);else if(x<=-.8&&(!W2||(mk||[]).some(q=>q in W2)))add(k,-h,why)};// 2. Sezon: düşüş yalnız mevkinin önemli ölçülerinde
    if(role==="KL")T(W2?d.ps:d.isa,"ayk_pas",W2?"pas":"pas isabeti",["isa","ps"]);
    else{T(d.km,"fiz_day","koşu mesafesi",["km"]);T(d.hiz,"hiz_spr","maks hız",["hiz"]);T(d.spr,"hiz_acc","sprint",["spr"]);
      const pk=W2?d.ps:d.pas!=null&&d.isa!=null?(d.pas+d.isa)/2:(d.pas??d.isa);T(pk,"pas_kis","pas",["pas","isa","ps"]);
      T(d.pp,"pas_viz","progresif pas",["pp"]);if(!W2)T(d.pt,"dri_sur","progresif taşıma",["pt"]);T(d.dri,"dri_cev","dripling",["dri"]);T(d.tk,"def_mud","top kapma",["tk"]);T(d.pa,"def_kes","pas arası",["pa"])}}
  return ch}
const ROLE_EP={KL:"KL",DF:"STP",OS:"MO",FV:"SNT"};
function noteSpread(p,cur,ch,D,role){
  // Maçta yapılan iş kendi özelliğine kendi yönünde yazılır: gol atan düşük notta da bitiriciliğini korur, çok koşanın dayanıklılığı artar.
  // GEN değişiminin toplamı yine nota bağlıdır; iş payından kalan bütün özelliklere yayılır. Tek maçta bir alt özellik en çok ±maxStep oynar.
  const imp=M=>{const c={...cur};for(const k in M)c[k]+=M[k];return genF(p,c)-genF(p,cur)};
  const Ep={},En={},why={};for(const[k,v,w]of ch){if(!(k in cur)||!v)continue;const T=v>0?Ep:En;T[k]=(T[k]||0)+Math.abs(v);why[k]=why[k]||w}
  const hp=Object.keys(Ep).length>0,hn=Object.keys(En).length>0;if(Math.abs(D)<.005&&!hp&&!hn)return [];const sg=Math.sign(D);
  const set=attrSet(p.pos);let ep=rateEp(p);const wc=W[ep]||{};const wr=p.pos==="Kaleci"?wc:(W[ROLE_EP[role]]||wc);
  const U={};for(const[k,,,subs]of set){const w=(1-ENG.roleW)*(wc[k]??0)+ENG.roleW*(wr[k]??0);if(w<=0)continue;for(const[sk]of subs)if((k+"_"+sk) in cur)U[k+"_"+sk]=w/subs.length}
  const out={},tag={};const put=(M,share,w,cap=ENG.maxStep)=>{const iu=imp(M);if(Math.abs(iu)<1e-6)return 0;let f=share/iu;let mx=0;for(const k in M)mx=Math.max(mx,Math.abs(M[k]*f));if(mx>cap)f*=cap/mx;
    for(const k in M){out[k]=(out[k]||0)+M[k]*f;tag[k]=tag[k]||(typeof w==="string"?w:w[k])}return iu*f};
  const big=Math.max(Math.abs(D)*ENG.evShare,ENG.evMin);let used=0;
  // notun tersine yönde iş (kötü maçta gol, iyi maçta düşük ölçü) bir maçta en çok ±1 yazılır (16 Aralık): az ağırlıklı özellik ±2 oynamasın
  if(hp)used+=put(Ep,sg>0?big:ENG.evMin,why,sg>0?ENG.maxStep:ENG.maxStep/2);if(hn)used+=put(En,-(sg<0?big:ENG.evMin),why,sg<0?ENG.maxStep:ENG.maxStep/2);
  if(Math.abs(D-used)>1e-4)put(U,D-used,"maç notu");
  return Object.keys(out).map(k=>[k,clamp(out[k],-ENG.maxStep,ENG.maxStep),tag[k]]).filter(x=>Math.abs(x[1])>1e-6)}
const dlPack=DL=>{const o={};for(const k in DL){const v=Math.round(DL[k]*1000)/1000;if(v)o[k]=v}return o};
function calcOf(m,id,KS){const e=m.calc&&m.calc.p&&m.calc.p[id];if(!e||!e.dl||typeof e.dl!=="object")return null;
  for(const k in e.dl)if(!KS.includes(k))return null;return e}
function totwOf(pl,pts){const ok=pl.filter(id=>pts[id]&&P(id)&&!P(id).guest).sort((a,b)=>pts[b].pts-pts[a].pts);
  // mevkiye göre 7: 1 kaleci + 2-2-2 / 2-3-1 / 3-2-1 dizilişlerinden not toplamı en yüksek olanı; bir mevkide oyuncu yetmezse boşluğu en iyi kalan oyuncu doldurur
  const gk=ok.find(id=>rGrp(pts[id])==="KL");const rest=ok.filter(id=>id!==gk);let best=null;
  for(const [k,n] of [["2-3-1",[2,3,1]],["3-2-1",[3,2,1]],["2-2-2",[2,2,2]]]){const used=new Set(),slot={};let sum=0,fill=0;
    ["DF","OS","FV"].forEach((r,i)=>{rest.filter(id=>rGrp(pts[id])===r).slice(0,n[i]).forEach(id=>{used.add(id);slot[id]=r;sum+=pts[id].pts})});
    ["DF","OS","FV"].forEach((r,i)=>{let c=Object.values(slot).filter(x=>x===r).length;while(c<n[i]){const id=rest.find(x=>!used.has(x));if(!id)break;used.add(id);slot[id]=r;sum+=pts[id].pts;fill++;c++}});
    if(!best||sum>best.sum+1e-9||(Math.abs(sum-best.sum)<1e-9&&fill<best.fill))best={k,slot,sum,fill}}
  const slot=best?best.slot:{};let kp=gk;if(!kp)kp=rest.find(id=>!(id in slot));
  const O={DF:1,OS:2,FV:3};const T=(kp?[kp]:[]).concat(Object.keys(slot).sort((a,b)=>O[slot[a]]-O[slot[b]]||pts[b].pts-pts[a].pts));
  if(kp)slot[kp]="KL";T.form=best?best.k:"2-3-1";T.slot=slot;return T}
function compute(){computeCore(null);const lv={};
  for(const[pid,st]of Object.entries(S.stats)){let prev=st.baseX??st.base;for(const h of st.hist){(lv[h.m.id]??={})[pid]=prev;prev=h.gx??h.ovr}}
  computeCore(lv)}
function computeCore(LV){
  const F=fin();const lastF=F.length?F[F.length-1]:null;const mInfo={};const out={};const lvOf=(mid,id)=>LV?.[mid]?.[id]??(P(id)?baseOf(P(id)):NOTE.ref);
  for(const m of F){const motm=m.motm||null,fiy=m.fiy_id||topVote(m,"fiyasko"),gol=m.gol_id||topVote(m,"gol");
    const pl=plAll(m);const pts=matchNotes(m,motm,gol,fiy,id=>lvOf(m.id,id));
    if(m.calc&&m.calc.p)for(const id in pts){const e=m.calc.p[id];if(e&&isFinite(e.pts)){if(pts[id].el==null)pts[id].pts=e.pts;if(isFinite(e.esik))pts[id].esik=e.esik;pts[id].fz=true}}
    const totw=totwOf(pl,pts);const avS=sd=>{const L=plOf(m,sd);return L.length?L.reduce((q,id)=>q+lvOf(m.id,id),0)/L.length:0};
    let hz=0;if(m.track&&typeof m.track==="object")for(const id in m.track){const t=m.track[id];if(t&&typeof t==="object")hz=Math.max(hz,+t.hiz||0)}
    mInfo[m.id]={motm,fiy,gol,pts,totw,str:{A:avS("A"),B:avS("B")},hz}}
  for(const p of S.all){
    const base=baseOf(p);const joined=p.created_at?new Date(new Date(p.created_at).toDateString()).getTime():0;
    const KS=subKeys(p.pos);const pa=p.attrs||{};const B0={},DL={};for(const k of KS){const[mk,sk]=k.split("_");B0[k]=subVal(pa,mk,sk);DL[k]=0}
    const curOf=()=>{const c={};for(const k of KS)c[k]=clamp(B0[k]+DL[k],30,99);return c};let gen=genF(p,curOf());let ovr=flo(gen);
    let att=0,fvDry=0,osDry=0;
    const hist=[],series=[base];let games=0,goals=0,ast=0,W=0,D=0,L=0,motm=0,fiy=0,golu=0,totw=0,hat=0,hat5=0,kb=0,gk=0,tmz=0,bg=0,os3=0,met=0,fvR=0,fvM=0,fir=0,ct=0,gR=0,gM=0,kap=0,dev=0,hz1=0,ogn=0,mk=0,mt=0,mh=0,elig=0,streak=0,best=0,late=0,cs=0,ptsSum=0,bestM=null;
    function rzB(){const rzt=[];const RZ=(on,i,e,t,d,off,shame)=>{if(shame&&!on)return;rzt.push(Object.assign({i,e,t,d:on?d:off,on:!!on},shame?{shame:true}:{}))};
    RZ(hat,"3","🎩","Hat-trick",hat+" kez tek maçta 3+ gol","Tek maçta 3 gol at");
    RZ(hat5,"5","🌟","Süper Hat-trick",hat5+" kez tek maçta 5+ gol","Tek maçta 5 gol at");
    RZ(motm,"★","⭐","Maçın Adamı",motm+" kez seçildi","Maçın adamı seçil");
    RZ(totw,"XI","🏅","Haftanın Takımı",totw+" kez seçildi","Haftanın takımına gir");
    RZ(goals>=10,"10","⚽","Golcü",goals+" gol attı",goals+" / 10 gol");
    RZ(ast>=10,"A","👟","Pasör",ast+" asist yaptı",ast+" / 10 asist");
    RZ(cs>=3,"0","🧱","Duvar",cs+" maçta en fazla 5 gol yedi",cs+" / 3 maçta en çok 5 gol ye");
    {RZ(mk>=5,"KM","🏃","Maratoncu","Bir maçta "+fN1(mk)+" km koştu","Bir maçta 5 km koş");RZ(mh>=28,"HZ","🚀","Roket","Maks hız "+fN1(mh)+" km/s","28 km/s hıza çık");RZ(mt>=10,"TK","🧲","Mıknatıs","Bir maçta "+mt+" top kapma","Bir maçta 10 top kap")}
    RZ(golu,"G","🥅","Haftanın Golü",golu+" kez","Haftanın golünü at");
    // mevkiye özel
    RZ(kb,"KB","🧤","Kale Bekçisi",kb+" maçta kaleyi 3 golle kapattı","Kaleci oynadığın maçta en fazla 3 gol ye");
    RZ(gk,"GK","🦸","Gol Atan Kaleci",gk+" kez kaleden gol ya da asist","Kaleci oynarken gol ya da asist yap");
    RZ(tmz,"TM","🧹","Temizlikçi",tmz+" maçta 15+ pas arası","Savunmada oynarken bir maçta 15 pas arası yap");
    RZ(bg,"BG","🎯","Bek Golü",bg+" kez savunmadan gol","Savunmada oynarken gol at");
    RZ(os3,"OŞ","🎼","Orkestra Şefi",os3+" kez oyun kurucu oynarken 3+ asist","Oyun kurucu oynarken bir maçta 3 asist yap");
    RZ(met,"MT","⏱️","Metronom",met+" maçta 20+ pas, %90+ isabet","Bir maçta 20 pas at, %90 isabet tut");
    RZ(fvM>=3,"BT","🏹","Bitirici",fvM+" hücum maçı üst üste gol",Math.min(fvM,3)+" / 3 hücum maçında üst üste gol at");
    RZ(fir,"FR","🦊","Fırsatçı",fir+" kez takımın gollerinin yarısından fazlası","Hücumda oynarken takımının gollerinin yarısından fazlasını at");
    // genel
    RZ(ct,"ÇT","🔫","Çift Tabanca",ct+" kez aynı maçta 2+ gol, 2+ asist","Aynı maçta 2 gol, 2 asist yap");
    RZ(gM>=3,"SG","📈","Seri Golcü",gM+" maç üst üste gol",Math.min(gM,3)+" / 3 maç üst üste gol at");
    RZ(kap,"C","🎖️","Kaptan",kap+" kez kaptanken kazandı","Kaptan olduğun maçı kazan");
    RZ(dev,"DA","🪨","Dev Avcısı",dev+" kez zayıf görünen takımla kazandı","Kâğıt üstünde zayıf takımla kazan");
    {let up=0;const by={};for(const h of hist){const y=yrOf(h.m);(by[y]=by[y]||[]).push(h)}for(const y in by){const L=by[y];up=Math.max(up,L[L.length-1].gx-(L[0].gx-L[0].d))}
      RZ(up>=3,"YK","🌱","Yükselen","Bir sezonda reyting +"+fN1(up),"Bir sezonda reytingini 3 artır")}
    RZ(hz1,"EH","⚡","Maçın En Hızlısı",hz1+" maçta en yüksek hız","Bir maçta takımın en hızlısı ol");
    RZ(ogn,"TK2","🙃","Ters Köşe",ogn+" kez kendi kalesine","",true);
    RZ(fiy>=2,"?!","🙈","Fiyasko Ustası",fiy+" kez seçildi","",true);
    return rzt}
    let rzPre=null;
    for(const m of F){
      if(matchTs(m)<joined)continue;const inf=mInfo[m.id];const r=inf.pts[p.id];if(!r&&(p.yedek||sideOf(m,p.id)))continue;if(m===lastF&&r)rzPre=rzB().filter(b=>b.on&&!b.shame).map(b=>b.t);elig++;let ch,line;
      if(r){games++;streak++;best=Math.max(best,streak);goals+=r.g;ast+=r.a;if(r.g>=3)hat++;if(r.g>=5)hat5++;
        if(r.res==="G")W++;else if(r.res==="B")D++;else L++;
        if(inf.motm===p.id)motm++;if(inf.fiy===p.id)fiy++;if(inf.gol===p.id)golu++;if(inf.totw.includes(p.id))totw++;
        if(r.op<=5&&(rGrp(r)==="KL"||rGrp(r)==="DF"))cs++;
        {const t=trkOf(m,p.id)||{},my=r.side==="A"?+m.score_a:+m.score_b,sd=r.side,os=sd==="A"?"B":"A";mk=Math.max(mk,+t.km||0);mt=Math.max(mt,+t.tk||0);mh=Math.max(mh,+t.hiz||0);
          if(rGrp(r)==="KL"){if(r.op<=3)kb++;if(r.g+r.a>0)gk++}
          if(rGrp(r)==="DF"){if((+t.pa||0)>=15)tmz++;if(r.g>0)bg++}
          if(rGrp(r)==="OS"&&r.a>=3)os3++;
          if((+t.pas||0)>=20&&(+t.isa||0)>=90)met++;
          if(rGrp(r)==="FV"){if(r.g>0){fvR++;fvM=Math.max(fvM,fvR)}else fvR=0;if(r.g>0&&r.g*2>my)fir++}
          if(r.g>=2&&r.a>=2)ct++;
          if(r.g>0){gR++;gM=Math.max(gM,gR)}else gR=0;
          if(r.res==="G"&&(m["cap_"+sd.toLowerCase()]===p.id))kap++;
          if(r.res==="G"&&inf.str&&inf.str[sd]&&inf.str[os]&&inf.str[os]-inf.str[sd]>=1)dev++;
          if(inf.hz>0&&(+t.hiz||0)>=inf.hz)hz1++;
          if(((m.stats||{})[p.id]||{}).og>0)ogn++}ptsSum+=r.pts;if(!bestM||r.pts>bestM.pts)bestM={pts:r.pts,date:m.date};
        att++;fvDry=r.role==="FV"&&!r.g?fvDry+1:0;osDry=!r.g&&!r.a?osDry+1:0;
        ch=matchChanges(p,r,m,(m.stats||{})[p.id]||{},{fvDry,osDry,att,motm:inf.motm===p.id});line={kind:"oynadi",r};
      }else{streak=0;att=0;ch=[];line={kind:"gelmedi"}} // maça gelmeyenin kartı değişmez
      if(r)for(const k of KS)DL[k]*=(1-ENG.decay);
      const fz=r&&calcOf(m,p.id,KS);
      if(fz){const before=gen;for(const k of KS)DL[k]=fz.dl[k]||0;gen=clamp(genF(p,curOf()),40,99);ovr=flo(gen);
        hist.push({m,d:Math.round((gen-before)*10)/10,od:ovr-flo(before),ovr,gx:gen,ch:fz.ch||[],dl:fz.dl,fz:true,...line});series.push(ovr);continue}
      ch=ch.filter(x=>x[0] in DL);const before=gen;const g0=genF(p,curOf());const nD=r?clamp((r.pts-(r.esik??lvEsik(r.lv??NOTE.ref)))*NOTE.kat,-NOTE.katMax,NOTE.katMax):0;if(r)ch=noteSpread(p,curOf(),ch,nD,r.role);const DL0={...DL};
      const req={};for(const[k,v]of ch){req[k]=(req[k]||0)+v;DL[k]=clamp(DL[k]+v,-ENG.cap,ENG.cap)}
      let ng=genF(p,curOf());
      if(r){const rest=before+clamp(g0-before+nD,-NOTE.katMax,NOTE.katMax)-ng;// maç başı toplam değişim (eski maç etkisinin azalması dahil) en çok ±katMax
        if(Math.abs(rest)>.01){for(const k of KS)DL[k]=clamp(DL[k]+rest,-ENG.cap,ENG.cap);ng=genF(p,curOf())}}
      else{const lim=ENG.maxGen;if(Math.abs(ng-before)>lim){const f=lim/Math.abs(ng-before);for(const k of KS)DL[k]=DL0[k]+(DL[k]-DL0[k])*f;ng=genF(p,curOf())}}
      ch=Object.keys(req).map(k=>{const v=Math.round((DL[k]-DL0[k])*10)/10;return v?[k,v]:Math.abs(req[k])>=.05?[k,0,req[k]>0?"tavan":"taban"]:null}).filter(Boolean);
      gen=clamp(ng,40,99);ovr=flo(gen);
      hist.push({m,d:Math.round((gen-before)*10)/10,od:ovr-flo(before),ovr,gx:gen,ch,dl:r?dlPack(DL):null,...line});series.push(ovr);
    }
    const last=hist[hist.length-1];const cur=curOf();const attrs={},attrD={};
    for(const[k,,,subs]of attrSet(p.pos)){const v=subs.reduce((q,[sk])=>q+cur[k+"_"+sk],0)/subs.length,b=subs.reduce((q,[sk])=>q+B0[k+"_"+sk],0)/subs.length;attrs[k]=flo(v);attrD[k]=flo(v)-flo(b)}
    const rzt=rzB();const rztNew=rzPre?rzt.filter(b=>b.on&&!b.shame&&!rzPre.includes(b.t)).map(b=>({e:b.e,t:b.t,d:b.d})):[];
    const badges=rzt.filter(b=>b.on).map(b=>Object.assign({i:b.i,t:b.t,d:b.d},b.shame?{shame:true}:{}));
    const hp=hist.filter(h=>h.r);const run=f=>{let n=0;for(let i=hp.length-1;i>=0&&f(hp[i].r);i--)n++;return n};
    const sW=run(r=>r.res==="G"),sU=run(r=>r.res!=="M"),sL=run(r=>r.res==="M"),sNW=run(r=>r.res!=="G"),sG=run(r=>r.g>0),sNG=run(r=>r.g===0);const grp=cardGrp(p);
    const stkO=sW>=3?{hot:1,t:sW+" maçtır kazanıyor"}:sU>=4?{hot:1,t:sU+" maçtır yenilmiyor"}:sG>=2&&grp!=="KL"?{hot:1,t:sG+" maçtır gol atıyor"}
      :sL>=3?{t:sL+" maçtır kaybediyor"}:sNG>=3&&grp==="FV"?{t:sNG+" maçtır gol atamıyor"}:sNW>=5?{t:sNW+" maçtır kazanamıyor"}:null;
    const f3=hp.slice(-3);const form=f3.length?f3.reduce((q,h)=>q+h.r.pts,0)/f3.length:null;
    out[p.id]={streak:stkO,form,base,ovr,genX:gen,baseX:genF(p,B0),hist,series,games,goals,ast,W,D,L,motm,fiy,golu,totw,elig,best,late,ptsSum,bestM,avgPts:games?ptsSum/games:null,att:elig?games/elig:null,lastO:last?last.od:0,lastD:last?last.d:0,attrs,attrD,cur,B0,badges,rzt,rztNew};
  }
  S.stats=out;S.mInfo=mInfo;
  const tog={},vs={};const key=(a,b)=>a<b?a+"|"+b:b+"|"+a;const real=id=>{const q=P(id);return q&&!q.guest};
  for(const m of F){const sa=+m.score_a||0,sb=+m.score_b||0;const st=m.stats||{};const ca=id=>((+st[id]?.g||0)+(+st[id]?.a||0))>0;
    for(const[k,T]of[["A",plOf(m,"A")],["B",plOf(m,"B")]]){const res=k==="A"?(sa>sb?"W":sa<sb?"L":"D"):(sb>sa?"W":sb<sa?"L":"D");const ids=T.filter(real);
      for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const o=tog[key(ids[i],ids[j])]||(tog[key(ids[i],ids[j])]={n:0,W:0,D:0,L:0,ga:0});o.n++;o[res]++;if(ca(ids[i])&&ca(ids[j]))o.ga++}}
    const A=plOf(m,"A").filter(real),B=plOf(m,"B").filter(real);
    for(const a of A)for(const b of B){const k2=key(a,b);const o=vs[k2]||(vs[k2]={n:0,d:0,w:{}});o.n++;if(sa===sb)o.d++;else{const w=sa>sb?a:b;o.w[w]=(o.w[w]||0)+1}}}
  const duo={};for(const m of F)for(const x of(m.links||[]))if(x&&x.a&&x.g&&real(x.a)&&real(x.g)){const k3=x.a+">"+x.g;duo[k3]=(duo[k3]||0)+1}
  S.tog=tog;S.vs=vs;S.duo=duo;
}
const ovrOf=id=>S.stats[id]?.ovr??(P(id)?baseOf(P(id)):60);
const YP_GRP={KL:"KL",SLB:"DF",STP:"DF","SĞB":"DF",DOS:"DF",MO:"OS",MOO:"OS",SLO:"OS","SĞO":"OS",SLK:"FV",SNT:"FV","SĞK":"FV"};
function epIn(m,pid){const side=sideOf(m,pid);if(!side)return null;const L=lineupOf(m,side);const i=L.indexOf(pid);if(i===0)return"KL";if(i<0)return null;
  const PS=side==="A"?m.pos_a:m.pos_b;let sl=PS&&PS.length===TEAM_SIZE&&PS[i]?PS[i]:null;if(!sl){const Fm=FORMS[side==="A"?m.form_a:m.form_b];sl=Fm&&Fm.slots[i]}
  return sl?slotPos(sl[0],sl[1],sl[2]):null}
function grpIn(m,pid){const e=epIn(m,pid);if(e)return YP_GRP[e]||null;const side=sideOf(m,pid);return side?roleIn(m,pid,side):null}
const fN1=v=>(Math.round(v*10)/10).toFixed(1).replace(".",",").replace(",0","");
const openMatch=()=>S.matches.filter(m=>!mDone(m)&&!isExt(m)).sort((a,b)=>matchTs(a)-matchTs(b))[0];
function rsvpLists(m){
  const rs=m.rsvp||{},at=m.rsvp_at||{};const ps=S.players;const ok=p=>!UNAVAIL.includes(stOf(p));
  const gel=ps.filter(p=>rs[p.id]==="g"&&ok(p)).sort((a,b)=>(at[a.id]||0)-(at[b.id]||0));
  return{kadro:gel,sira:[],yedek:ps.filter(p=>rs[p.id]==="y"&&ok(p)),yok:ps.filter(p=>rs[p.id]==="n"||!ok(p)),bos:ps.filter(p=>!rs[p.id]&&ok(p))};
}
function gkCounts(){const c={};for(const m of S.matches){const a=(m.lineup_a||[])[0],b=(m.lineup_b||[])[0];if(a)c[a]=(c[a]||0)+1;if(b)c[b]=(c[b]||0)+1}return c}
function pickGk(ids){const kl=ids.filter(id=>posOf(P(id))==="KL");if(kl.length)return kl.sort((a,b)=>genOf(b)-genOf(a))[0];const c=gkCounts();
  return [...ids].sort((a,b)=>(c[a]||0)-(c[b]||0)||ovrOf(a)-ovrOf(b))[0]||null}
const DNG_ON={KL:[.1,.1],DF:[.4,.6],OS:[.8,.8],FV:[1.8,1.2]};
const DNG_SV={km:["Koşu"," · km","Çok Koşan",.2,.4],hiz:["Sprint","","Hızlı",1,2],ps:["Pas Puanı","","İyi Pasör",2,4],top:["Top Kazanma","","Top Kapan",2,4]};
const DNG_SW={DF:{km:.15,hiz:.2,ps:.25,top:.4},OS:{km:.3,hiz:.15,ps:.35,top:.2},FV:{km:.2,hiz:.35,ps:.2,top:.25}};
const DNG={not:2.2,katki:.6,saha:.6,esS:5,ogren:.15,ogrenMax:2,max:6};
function dengeSaha(F,V,hep){const K=Object.keys(DNG_SV);const T={};
  F.forEach((m,i)=>{if(!trkHas(m))return;const w=.9**(F.length-1-i);const L=plAll(m).filter(id=>V[id]&&!trkKale(m,id)).map(id=>[id,trkOf(m,id)]).filter(x=>x[1]);if(L.length<TRK_MIN)return;
    const sy=(t,k)=>t[k]==null||!isFinite(+t[k])?null:+t[k];const D={km:t=>sy(t,"km"),hiz:t=>sy(t,"hiz"),spr:t=>sy(t,"spr"),ps:psOf,top:t=>sy(t,"tk")==null&&sy(t,"pa")==null?null:(+t.tk||0)+(+t.pa||0)};
    const Z={};for(const k in D){const v=L.map(x=>D[k](x[1])),d=v.filter(x=>x!=null);if(d.length<TRK_MIN){Z[k]=v.map(()=>null);continue}const o=d.reduce((a,b)=>a+b,0)/d.length,s=Math.max(Math.sqrt(d.reduce((a,b)=>a+(b-o)**2,0)/d.length),o*.03,.01);Z[k]=v.map(x=>x==null?null:clamp((x-o)/s,-2,2))}
    const kar=(a,b,p)=>a==null?b:b==null?a:p*a+(1-p)*b;
    L.forEach(([id,t],j)=>{const o=T[id]=T[id]||{};const z={km:Z.km[j],hiz:kar(Z.hiz[j],Z.spr[j],.4),ps:Z.ps[j],top:Z.top[j]};
      for(const k of K){const g=D[k==="hiz"?"spr":k](t);if(z[k]==null)continue;const q=o[k]=o[k]||{w:0,z:0,gw:0,g:0};q.w+=w;q.z+=w*z[k];if(g!=null){q.gw+=w;q.g+=w*g}}})});
  for(const id of hep){const v=V[id];v.sz=null;v.sv=null;v.sp=0;v.se="";if(v.g==="KL"||!T[id])continue;v.sz={};v.sv={};for(const k of K){const q=T[id][k];if(!q)continue;v.sz[k]=q.z/(q.w+1);if(q.gw)v.sv[k]=q.g/q.gw}
    const mx=Math.max(...K.map(k=>v.sz[k]??-9));if(mx>=.3)v.se=K.find(k=>v.sz[k]>=mx-.15)||""}
  for(const g of["DF","OS","FV"]){const L=hep.filter(id=>V[id].g===g&&V[id].sz);if(L.length<2)continue;for(const k of K){const X=L.filter(id=>V[id].sz[k]!=null);const o=X.reduce((s,id)=>s+V[id].sz[k],0)/(X.length||1);for(const id of X)V[id].sp+=DNG_SW[g][k]*(V[id].sz[k]-o)}}}
const dengeSahaT=(T,V,k,f)=>{const L=T.filter(p=>V[p]&&V[p][f]&&V[p][f][k]!=null);return L.length?L.reduce((s,p)=>s+V[p][f][k],0)/L.length:null};
function dengeVeri(ids,mid){const F=fin().filter(m=>m.id!==mid).slice(-16);const V={},tog={},cum={},gm={};
  const hep=[...new Set([...ids,...F.flatMap(plAll)])].filter(P);let nT=0,nN=0;
  for(const id of hep){const g=cardGrp(P(id)),o=DNG_ON[g]||DNG_ON.OS;V[id]={g,o,kart:genOf(id),n:0,gol:0,as:0,nn:0,nt:0,og:0}}
  dengeSaha(F,V,hep);
  F.forEach((m,i)=>{const T={A:plOf(m,"A"),B:plOf(m,"B")},yk=.75**(F.length-1-i),yn=.9**(F.length-1-i);// ikililerde ve notta son haftalar ağır basar
    for(const k of["A","B"]){const my=T[k].filter(x=>V[x]);
      for(const p of my){const v=V[p],s=(m.stats||{})[p]||{},n=((m.notes||{})[p]||{}).n;v.n++;v.gol+=+s.g||0;v.as+=+s.a||0;if(n!=null){v.nn+=yn;v.nt+=yn*n;nT+=yn*n;nN+=yn}
        for(const q of my)if(p<q)tog[p+"|"+q]=(tog[p+"|"+q]||0)+yk}}});
  const no=nN?nT/nN:7;
  for(const id of hep){const v=V[id],z=v.n+2,bk=v.o[0]+.7*v.o[1];v.gol=(v.gol+2*v.o[0])/z;v.kat=v.gol+.7*(v.as+2*v.o[1])/z;
    v.pf=DNG.not*((v.nt+2*no)/(v.nn+2)-no)+DNG.katki*(v.kat-bk)+DNG.saha*v.sp}
  const av=(L,f)=>L.length?L.reduce((s,x)=>s+f(x),0)/L.length:0;
  for(const m of F){const a=plOf(m,"A").filter(x=>V[x]),b=plOf(m,"B").filter(x=>V[x]);if(!a.length||!b.length||m.score_a==null)continue;
    const gu=x=>V[x].kart+V[x].pf+V[x].og,s=clamp((m.score_a-m.score_b)-(av(a,gu)-av(b,gu)),-4,4)*DNG.ogren;
    for(const x of a)V[x].og=clamp(V[x].og+s,-DNG.ogrenMax,DNG.ogrenMax);for(const x of b)V[x].og=clamp(V[x].og-s,-DNG.ogrenMax,DNG.ogrenMax)}
  for(const id of hep){const v=V[id];v.pf=clamp(v.pf+v.og,-DNG.max,DNG.max);v.guc=v.kart+v.pf}
  for(const m of F){if(+m.season!==curYr())continue;const a=plOf(m,"A"),b=plOf(m,"B"),d=av(a,genOf)-av(b,genOf);for(const p of a){cum[p]=(cum[p]||0)+d;gm[p]=(gm[p]||0)+1}for(const p of b){cum[p]=(cum[p]||0)-d;gm[p]=(gm[p]||0)+1}}
  return{V,tog,cum,gm,yer:new Map(),fm:new Map(),s6:{},yk:{}}}
const DNG_ROW={SLK:0,SNT:0,"SĞK":0,MOO:1,SLO:2,MO:2,"SĞO":2,DOS:3,SLB:4,STP:4,"SĞB":4};
const DNG_YAN=k=>/^(SL|SĞ)/.test(k)?k.slice(0,2):"";
const DNG_DER=k=>({K:0,O:1,B:2})[k[2]];
function dengeYer(id,c){const p=P(id);const f=x=>x===c?0:DNG_YAN(x)&&DNG_YAN(x)===DNG_YAN(c)?.3+.5*Math.abs(DNG_DER(x)-DNG_DER(c)):(YP_GRP[x]===YP_GRP[c]?.4:.8)+.7*Math.abs((DNG_ROW[x]??2)-(DNG_ROW[c]??2));
  const a=altOf(p);return Math.min(f(eposOf(p)),a?.5+f(a):9)+(YP_GRP[eposOf(p)]==="FV"&&YP_GRP[c]==="DF"?1.5:0)}
function dengeOturt(T,fk,D){const key=fk+T.slice().sort().join();const h=D.yer.get(key);if(h)return h;const V=D.V;
  const S6=FORMS[fk].slots.slice(1).map(s=>slotPos(s[0],s[1],s[2])),Z=S6.length;
  const kl=pickGk(T),L=T.filter(x=>x!==kl),n=L.length;
  // golcü kaleden uzaklaşırsa kayıp daha büyük; yer yetmezse güçlü olan sahada
  const Y=L.map(id=>S6.map(c=>dengeYer(id,c)*(1+V[id].gol/2))),art=L.map(id=>n>Z?.3*(V[id].guc-60):0);
  let dp=new Map([[0,[0,null]]]);
  for(let i=0;i<Z;i++){const y=new Map();for(const[mask,st]of dp){const koy=(k,c,j)=>{const o=y.get(k);if(!o||c<o[0])y.set(k,[c,{j,p:st}])};
      if(n<Z)koy(mask,st[0]+50,-1);for(let j=0;j<n;j++)if(!(mask>>j&1))koy(mask|1<<j,st[0]+Y[j][i]-art[j],j)}dp=y}
  let st=null;for(const v of dp.values())if(!st||v[0]<st[0])st=v;
  const dz=Array(Z).fill(null),hat={DF:[],OS:[],FV:[]};if(kl)hat.KL=[V[kl].guc];let kayip=0;for(let i=Z-1;i>=0;i--){const{j,p}=st[1];if(j>=0){dz[i]=L[j];kayip+=Y[j][i];hat[YP_GRP[S6[i]]].push(V[L[j]].guc-Y[j][i])}st=p}
  const o={hat,kayip,L:[kl,...dz]};D.yer.set(key,o);return o}
const DNG_FP=fk=>FORMS[fk].nf?.6:fk==="2-3-1"||fk==="3-2-1"?0:.25;
const DNG_YER=Object.fromEntries(Object.keys(FORMS).map(fk=>[fk,FORMS[fk].slots.slice(1).map(s=>[s[0],s[1],s[2]])]));
function dengeForm(T,D){const key=T.slice().sort().join();let en=D.fm.get(key);if(en)return en;const kl=pickGk(T),L=T.filter(x=>x!==kl);let ec=Infinity;
  for(const fk in FORMS){const S6=D.s6[fk]||(D.s6[fk]=DNG_YER[fk].map(s=>slotPos(s[0],s[1],s[2])));let c;
    if(L.length!==6)c=dengeOturt(T,fk,D).kayip;
    else{const Y=L.map(id=>{const y=D.yk[id]||(D.yk[id]={});return S6.map(k=>y[k]??(y[k]=dengeYer(id,k)*(1+D.V[id].gol/2)))});const dp=new Array(64).fill(Infinity);dp[0]=0;
      for(let m=0;m<63;m++){const o=dp[m];if(o===Infinity)continue;let i=0;for(let b=m;b;b&=b-1)i++;for(let k=0;k<6;k++)if(!(m>>k&1)){const y=o+Y[k][i];if(y<dp[m|1<<k])dp[m|1<<k]=y}}c=dp[63]}
    c+=DNG_FP(fk);if(c<ec-1e-9){ec=c;en=fk}}
  D.fm.set(key,en);return en}
function dengeCeza(A,B,D,fa,fb){const{V}=D,h=(A.length+B.length)/2;const ort=(T,k)=>T.reduce((s,p)=>s+V[p][k],0)/T.length;const fark=k=>(ort(A,k)-ort(B,k))*h;let c=0;
  const x=dengeOturt(A,fa,D),y=dengeOturt(B,fb,D),es=(p,r)=>{const f=Math.abs(p-r);c+=.4*f+.1*f*f},ax=[],ay=[];c+=1.1*(x.kayip+y.kayip)+.5*Math.abs(x.kayip-y.kayip);
  for(const g of["KL","DF","OS","FV"]){const p=(x.hat[g]||[]).slice().sort((q,w)=>w-q),r=(y.hat[g]||[]).slice().sort((q,w)=>w-q),k=Math.min(p.length,r.length);ax.push(...p.slice(k));ay.push(...r.slice(k));if(!k)continue;
    for(let i=0;i<k;i++)es(p[i],r[i]);const o=L=>L.reduce((s,z)=>s+z,0)/L.length;c+=.8*Math.abs(o(p)-o(r))}
  ax.sort((q,w)=>w-q);ay.sort((q,w)=>w-q);for(let i=0;i<Math.min(ax.length,ay.length);i++)es(ax[i],ay[i]);
  const say=(T,g)=>T.reduce((s,p)=>s+(V[p].g===g?1:0),0);for(const g of["DF","OS","FV"]){const f=Math.abs(say(A,g)-say(B,g));c+=f>1?4*(f-1):0}
  if(D.alt.length>1&&(D.alt.every(p=>A.includes(p))||D.alt.every(p=>B.includes(p))))c+=8;// en düşük reytingli iki oyuncu ayrı
  c+=.2*fark("guc")**2+.08*fark("kart")**2+.3*fark("kat")**2+.3*fark("gol")**2;
  for(const k in DNG_SV){const p=dengeSahaT(A,V,k,"sz"),r=dengeSahaT(B,V,k,"sz");if(p!=null&&r!=null){const f=Math.abs(p-r);c+=DNG.esS*(f+1.6*f*f)}}// koşu, hız, pas ve top kazanma iki takıma eşit dağılsın
  for(const T of[A,B])for(const p of T)for(const q of T)if(p<q){const t=D.tog[p+"|"+q];if(t)c+=.02*t*t}
  const d=ort(A,"kart")-ort(B,"kart");for(const[T,yn]of[[A,1],[B,-1]])for(const p of T)if(D.gm[p])c+=.1*((D.cum[p]+yn*d)/(D.gm[p]+1))**2;
  return c}
function dengeKur(ids,ca,cb,mid){ids=[...new Set(ids)];const n=ids.length;if(n<2)return[];const D=dengeVeri(ids,mid);const kl=ids.filter(x=>D.V[x].g==="KL");
  D.alt=ids.filter(x=>D.V[x].g!=="KL").sort((x,y)=>D.V[x].kart-D.V[y].kart).slice(0,2);
  const fa=ca?[ca]:[ids[0]],fb=cb?[cb]:[],free=ids.filter(x=>!fa.includes(x)&&!fb.includes(x)),res=[];let say=0;
  for(const na of n%2?[(n+1)/2,(n-1)/2]:[n/2]){const need=na-fa.length;if(need<0||need>free.length)continue;const pick=[];
    const go=st=>{if(say>7000)return;if(pick.length===need){const A=[...fa,...pick],B=ids.filter(x=>!A.includes(x));if(!B.length)return;
        if(kl.length>1&&(kl.every(k=>A.includes(k))||kl.every(k=>B.includes(k))))return;say++;const da=dengeForm(A,D),db=dengeForm(B,D);res.push({c:dengeCeza(A,B,D,da,db),A,B,fa:da,fb:db});return}
      for(let i=st;i<=free.length-(need-pick.length);i++){pick.push(free[i]);go(i+1);pick.pop()}};go(0)}
  return res.sort((x,y)=>x.c-y.c)}
function autoLineup(ids,fk){return ids.length?dengeOturt(ids,fk,dengeVeri(ids)).L:new Array(TEAM_SIZE).fill(null)}
const genOf=id=>S.stats[id]?.genX??ovrOf(id);
const slotsOf=fk=>FORMS[fk].slots.map(s=>[...s]);
function slotPos(x,y,r){if(r==="KL")return"KL";
  if(y<32)return x<26?"SLB":x>74?"SĞB":"STP";
  if(y<45)return"DOS";
  if(y<64)return x<33?"SLO":x>67?"SĞO":"MO";
  if(y<74)return"MOO";
  return x<33?"SLK":x>67?"SĞK":"SNT"}
function boxesOf(PS){const used=new Set([13]);const out=[13];
  for(let i=1;i<PS.length;i++){const p=PS[i];const e=slotPos(p[0],p[1],p[2]);let c=ZBOX.map((b,k)=>[b,k]).filter(([b,k])=>b[0]===e&&!used.has(k)).sort((a,b)=>Math.abs(a[0][3]-p[0])-Math.abs(b[0][3]-p[0]));
    let k=c.length?c[0][1]:-1;if(k<0){const b0=ZBOX.find(b=>b[0]===e)||ZBOX[5];k=ZBOX.map((b,k)=>[b,k]).filter(([b,k])=>!used.has(k)).sort((a,b)=>(Math.abs(a[0][2]-b0[2])*3+Math.abs(a[0][1]-b0[1]))-(Math.abs(b[0][2]-b0[2])*3+Math.abs(b[0][1]-b0[1])))[0][1]}
    used.add(k);out.push(k)}return out}
const boxPS=K=>K.map((k,i)=>i===0?[50,7,"KL"]:[ZBOX[k][3],ZBOX[k][4],ZROLE[ZBOX[k][0]]]);
const canonPS=PS=>boxPS(boxesOf(PS));
const cupOf=sz=>{const c=S.settings&&S.settings.cup;return c&&c.nodes&&(sz==null||+c.season===+sz)?c:null};
const CUP=()=>cupOf(curYr());
const cupN=(c,id)=>c&&c.nodes.find(n=>n.id===id)||null;
const cupMatch=(c,id)=>{const r=c&&c.res&&c.res[id];if(!r||!r.mid)return null;return S.matches.find(x=>x.id===r.mid&&!x.archived)||null};
function cupSide(c,n,k){const s=n&&n[k];if(!s)return null;if(s.p)return s.p;if(s.w)return cupWin(c,s.w);return null}
function cupWinK(c,id){const n=cupN(c,id),r=c&&c.res&&c.res[id];if(!n||!r)return null;if(r.hk)return r.hk;
  const m=cupMatch(c,id);if(!m||m.state!=="bitti"||m.score_a==null)return null;const a=+m.score_a||0,b=+m.score_b||0;
  const ws=a>b?"A":b>a?"B":(r.pen||null);if(!ws)return null;return ws===(r.sa||"A")?"a":"b"}
function cupWin(c,id){const k=cupWinK(c,id);return k?cupSide(c,cupN(c,id),k):null}
const cupOfMid=(c,mid)=>{if(!c||!mid)return null;for(const id of Object.keys(c.res||{}))if(c.res[id].mid===mid)return cupN(c,id);return null};
function cupKap(mid){const c=CUP(),n=cupOfMid(c,mid);if(!n)return null;const sa=(c.res[n.id].sa||"A")==="A";return{A:cupSide(c,n,sa?"a":"b"),B:cupSide(c,n,sa?"b":"a"),n}}
function kdKaptan(L){const F=fin().filter(m=>(+m.season||1)===curYr());const n=id=>F.filter(m=>m.cap_a===id||m.cap_b===id).length;return L.slice().sort((a,b)=>n(a)-n(b)||(+ovrOf(b)||0)-(+ovrOf(a)||0))[0]||null}
const kdRast=n=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(_){return Math.floor(Math.random()*n)}};
const kdAday=(ids,ck,mid)=>{const R=dengeKur(ids,ck&&ck.A,ck&&ck.B,mid);return R.filter(r=>r.c<=R[0].c+3)};
function kdPaket(m){const ids=rsvpLists(m).kadro.filter(p=>!p.guest).map(p=>p.id);if(ids.length!==CAP)return null;const ck=cupKap(m.id);if(ck&&(!ids.includes(ck.A)||!ids.includes(ck.B)))return null;
  const L=kdAday(ids,ck,m.id);let o=L[kdRast(L.length||1)];if(o&&!ck&&kdRast(2))o={...o,A:o.B,B:o.A,fa:o.fb,fb:o.fa};if(!o||o.A.length!==TEAM_SIZE||o.B.length!==TEAM_SIZE)return null;const la=autoLineup(o.A,o.fa),lb=autoLineup(o.B,o.fb);if(la.includes(null)||lb.includes(null))return null;
  return{team_a:o.A,team_b:o.B,form_a:o.fa,form_b:o.fb,lineup_a:la,lineup_b:lb,pos_a:canonPS(slotsOf(o.fa)),pos_b:canonPS(slotsOf(o.fb)),cap_a:ck?ck.A:kdKaptan(o.A),cap_b:ck?ck.B:kdKaptan(o.B)}}
const kdIds=m=>m.id+"|"+rsvpLists(m).kadro.map(p=>p.id).sort().join();
export function kadroHesapla(v){S.settings={...DEF_SET,...v.s};S.all=v.p;S.players=v.p.filter(p=>!p.archived&&!p.guest);S.guests=v.p.filter(p=>p.guest&&!p.archived);S.matches=v.m;compute();const m=S.matches.find(x=>x.id===v.id);return m?kdPaket(m):null}
