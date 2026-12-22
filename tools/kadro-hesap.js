// Çarşamba kadrosunun denge hesabını app.js'ten ayırır: supabase/functions/yelek-kadro/hesap.js
// Sunucu (Edge Function yelek-kadro) uygulamayla birebir aynı kodu çalıştırır; hesap yalnız app.js'te düzenlenir.
// Kullanım: node tools/kadro-hesap.js [--kontrol]   (acorn gerekir: NODE_PATH ile verilebilir)
const fs=require("fs"),path=require("path");let acorn;try{acorn=require("acorn")}catch(_){console.log("acorn yok: kadro hesabı kontrol edilmedi (NODE_PATH ile ver)");process.exit(0)}
const K=path.join(__dirname,".."),HEDEF=path.join(K,"supabase/functions/yelek-kadro/hesap.js");
const src=fs.readFileSync(path.join(K,"app.js"),"utf8");const ast=acorn.parse(src,{ecmaVersion:2023,sourceType:"script"});const govde=ast.body[0].expression.callee.body.body;
const T=new Map();// ad -> bildirim
const adlar=p=>p.type==="Identifier"?[p.name]:p.type==="ObjectPattern"?p.properties.flatMap(x=>adlar(x.value||x.argument)):p.type==="ArrayPattern"?p.elements.filter(Boolean).flatMap(adlar):p.type==="AssignmentPattern"?adlar(p.left):p.type==="RestElement"?adlar(p.argument):[];
govde.forEach((n,i)=>{if(n.type==="FunctionDeclaration")T.set(n.id.name,{i,k:src.slice(n.start,n.end),n});
  else if(n.type==="VariableDeclaration")for(const d of n.declarations){const kod=(n.kind==="const"?"const ":"let ")+src.slice(d.start,d.end)+";";for(const a of adlar(d.id))T.set(a,{i:i+d.start/1e9,k:kod,n:d})}});
// yalnız serbest (o parçanın dışında tanımlı) adlar: kapsam dikkate alınır
function serbest(kok){const R=new Set();
  const topla=(L,s)=>{for(const n of L||[]){if(!n)continue;if(n.type==="VariableDeclaration")n.declarations.forEach(d=>adlar(d.id).forEach(a=>s.add(a)));else if(n.type==="FunctionDeclaration"||n.type==="ClassDeclaration")s.add(n.id.name)}};
  const gez=(n,z)=>{if(!n)return;if(Array.isArray(n)){n.forEach(x=>gez(x,z));return}if(typeof n.type!=="string")return;
    if(n.type==="Identifier"){if(!z.some(s=>s.has(n.name)))R.add(n.name);return}
    if(/Function/.test(n.type)){const s=new Set(["arguments"]);if(n.id)s.add(n.id.name);n.params.forEach(p=>adlar(p).forEach(a=>s.add(a)));if(n.body.type==="BlockStatement")topla(n.body.body,s);const y=[...z,s];n.params.forEach(p=>desen(p,y));n.body.type==="BlockStatement"?gez(n.body.body,y):gez(n.body,y);return}
    let y=z;if(n.type==="BlockStatement"){const s=new Set();topla(n.body,s);y=[...z,s]}else if(n.type==="SwitchStatement"){const s=new Set();n.cases.forEach(c=>topla(c.consequent,s));y=[...z,s]}
    else if(/^For/.test(n.type)){const s=new Set();topla([n.init||n.left],s);y=[...z,s]}else if(n.type==="CatchClause"){const s=new Set(n.param?adlar(n.param):[]);y=[...z,s]}
    if(n.type==="VariableDeclarator"){desen(n.id,y);gez(n.init,y);return}
    for(const k in n){if(k==="type"||(k==="property"&&n.type==="MemberExpression"&&!n.computed)||(k==="key"&&(n.type==="Property"||n.type==="MethodDefinition")&&!n.computed)||k==="label")continue;const v=n[k];if(v&&typeof v==="object")gez(v,y)}};
  const desen=(p,z)=>{if(!p)return;if(p.type==="AssignmentPattern"){desen(p.left,z);gez(p.right,z)}else if(p.type==="ObjectPattern")p.properties.forEach(x=>{if(x.computed)gez(x.key,z);desen(x.value||x.argument,z)});else if(p.type==="ArrayPattern")p.elements.forEach(x=>desen(x,z));else if(p.type==="RestElement")desen(p.argument,z)};
  if(kok.type==="VariableDeclarator")gez(kok.init,[]);else gez(kok,[]);return R}
// sunucuda yerine konanlar
const YER={S:"const S={all:[],players:[],matches:[],settings:{},stats:{},mInfo:{},guests:[],f:{}};",LS:"const LS={get:()=>null,set(){},del(){}};"};
const KOK=["DEF_SET","compute","kdPaket","kdIds","openMatch"];
const al=new Map(),sira=[...KOK];while(sira.length){const a=sira.pop();if(al.has(a))continue;if(YER[a]){al.set(a,{i:-1,k:YER[a]});continue}const t=T.get(a);if(!t)continue;al.set(a,t);serbest(t.n).forEach(x=>sira.push(x))}
// alınan adları dolduran üst düzey deyimler (ör. W[k]=…, for(…)W…): başka hiçbir uygulama parçasına bağlı değilse alınır, değilse uyarır
const ek=[];const yazar=(n,H)=>{if(!n||typeof n!=="object")return;if(Array.isArray(n)){n.forEach(x=>yazar(x,H));return}if(/Function/.test(n.type||""))return;const kok=x=>{while(x&&x.type==="MemberExpression")x=x.object;return x&&x.type==="Identifier"?x.name:""};
  if(n.type==="AssignmentExpression")H.add(kok(n.left));if(n.type==="CallExpression"&&n.callee.type==="MemberExpression"){H.add(kok(n.callee));if(kok(n.callee)==="Object"&&n.arguments[0])H.add(kok(n.arguments[0]))}
  for(const k in n)if(k!=="type"&&n[k]&&typeof n[k]==="object")yazar(n[k],H)};
govde.forEach((n,i)=>{if(!/^(Expression|For|If|Block|Try)/.test(n.type))return;const H=new Set();yazar(n,H);const h=[...H].filter(a=>al.has(a)&&a!=="S");if(!h.length)return;const dis=[...serbest(n)].filter(a=>T.has(a)&&!al.has(a));
  if(dis.length)console.error("ATLANDI satır",src.slice(0,n.start).split("\n").length,h.join(),"dış:",dis.slice(0,4).join());else ek.push({i,k:src.slice(n.start,n.end)})});
ek.forEach((x,j)=>al.set("#"+j,x));
const kod=[...new Set([...al.values()].sort((a,b)=>a.i-b.i).map(x=>x.k))].join("\n");
const cik=`// ÜRETİLDİ: tools/kadro-hesap.js (app.js'ten). Elle düzenleme.
${kod}
export function kadroHesapla(v){S.settings={...DEF_SET,...v.s};S.all=v.p;S.players=v.p.filter(p=>!p.archived&&!p.guest);S.guests=v.p.filter(p=>p.guest&&!p.archived);S.matches=v.m;compute();const m=S.matches.find(x=>x.id===v.id);return m?kdPaket(m):null}
`;
if(process.argv.includes("--liste")){console.log([...al.keys()].map(a=>a+":"+al.get(a).k.length).sort((a,b)=>b.split(":")[1]-a.split(":")[1]).join("\n"));process.exit()}
const eski=fs.existsSync(HEDEF)?fs.readFileSync(HEDEF,"utf8"):"";
if(process.argv.includes("--kontrol")){if(eski!==cik){console.log("KADRO HESABI DEĞİŞTİ: tools/kadro-hesap.js çalıştır, yelek-kadro fonksiyonunu yeniden yayınla");process.exit(1)}console.log("kadro hesabı güncel");process.exit()}
fs.mkdirSync(path.dirname(HEDEF),{recursive:true});fs.writeFileSync(HEDEF,cik);console.log("hesap.js",(cik.length/1024).toFixed(0)+" KB,",al.size,"parça",eski===cik?"aynı":"yenilendi");
