// Bir paylaşımın hikâye videosunu çizer: 1080x1920, 30 kare, 15 sn, sessiz ses izi. Kareler çekirdek sayısı kadar parçaya bölünür.
// Kullanım (parça): node ciz.js <veri.json> <k> <f json> <baş> <son> <çıkış.mp4> [şimdi]
const fs=require("fs"),path=require("path"),os=require("os"),{spawn}=require("child_process");const FPS=30,SN=15,W=1080,H=1920;
const kos=(c,a,o)=>new Promise((ok,no)=>{const p=spawn(c,a,{stdio:["ignore","ignore","pipe"],...o});let e="";p.stderr.on("data",d=>{e=(e+d).slice(-600)});p.on("error",no);p.on("close",k=>k?no(new Error(path.basename(c)+" "+k+" "+e)):ok())});
async function parca(vf,k,f,b,s,out,simdi){const CV=require("canvas"),uyg=require("./uygulama.js");const x=await uyg(JSON.parse(fs.readFileSync(vf,"utf8")),{simdi});if(!await x.hazirla(k,f))throw new Error("veri yok");
  const cv=CV.createCanvas(W,H);const p=spawn("ffmpeg",["-v","error","-y","-f","rawvideo","-pix_fmt","bgra","-s",W+"x"+H,"-r",String(FPS),"-i","-","-vf","scale=out_color_matrix=bt709:out_range=tv,format=yuv420p","-c:v","libx264","-preset","veryfast","-crf","18","-maxrate","12M","-bufsize","24M","-g","30","-threads","1","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-video_track_timescale","30000",out],{stdio:["pipe","ignore","inherit"]});
  const bit=new Promise((ok,no)=>{p.on("error",no);p.on("close",c=>c?no(new Error("ffmpeg "+c)):ok())});
  for(let i=b;i<s;i++){x.kare(cv,i/FPS);if(!p.stdin.write(Buffer.from(cv.toBuffer("raw"))))await new Promise(r=>p.stdin.once("drain",r))}p.stdin.end();await bit;if(x.hata.length)console.error("uyarı sayısı",x.hata.length);x.kapat()}
async function video(vf,k,f,out,simdi){const n=Math.max(1,Math.min(6,os.cpus().length)),T=FPS*SN,t=fs.mkdtempSync(path.join(os.tmpdir(),"pv-"));
  try{const P=Array.from({length:n},(_,i)=>[Math.round(T*i/n),Math.round(T*(i+1)/n),`${t}/${i}.mp4`]);await Promise.all(P.map(([b,s,o])=>kos(process.execPath,[__filename,vf,k,JSON.stringify(f||{}),b,s,o,simdi||""])));
    fs.writeFileSync(t+"/l.txt",P.map(p=>`file '${p[2]}'`).join("\n"));await kos("ffmpeg",["-v","error","-y","-f","concat","-safe","0","-i",t+"/l.txt","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","64k","-t",String(SN),"-movflags","+faststart",out])}
  finally{fs.rmSync(t,{recursive:true,force:true})}
  const b=fs.statSync(out).size;if(b<5e4||b>95e6)throw new Error("video boyutu "+b);return b}
module.exports={video};
if(require.main===module){const[,,vf,k,f,b,s,o,si]=process.argv;parca(vf,k,JSON.parse(f),+b,+s,o,si||undefined).then(()=>process.exit(0),e=>{console.error(String(e&&e.message||e).slice(0,300));process.exit(1)})}
