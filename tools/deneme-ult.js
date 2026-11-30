// Deneme sürümünde Ultimate: sahte sunucu (tests/canli/sahte-sunucu.js) + Draft. Sunucuya bağlanmaz.
// Uygulama açıldıktan sonra çalışır. Meydan çağrısı bot rakiple senkron canlı oynanır (FS.sn).
(function(){const bas=Date.now();const bekle=()=>{if(!window.__YD||!window.__YD("typeof ULT_SRV!=='undefined'&&typeof S!=='undefined'&&!!(S.players&&S.players.length)")){if(Date.now()-bas<20000)setTimeout(bekle,300);return}
  try{window.__YD("S.session=S.session||{access_token:'deneme',user:{id:'deneme'}};ULT_SRV.ok=true;ULT_SRV.at=Date.now();window.__RPC0=rpc;1");
    window.__YD(window.__YD_SAHTE);
    window.__YD(`(()=>{FS.sn=1;FS.bot.kabul=true;FS.bot.var=true;FS.bot.gi=[{at:90000,it:[{tip:'tak',t:'pres'}]}];FS.on=S.players.map(p=>p.id);FS.mc=[];FS.ak=[];ULT_SRV.cfg=null;
      const DR={bas:null,mac:[]},o1=rpc;
      rpc=async(fn,a)=>{const d=ultSt().dr;
        if(fn==="ult_dr")return{ok:true,wk:ultDrWk(),tz:"dn"+ultDrWk(),me:d&&d.pick.length===7?{pick:d.pick,ms:DR.mac}:null,o:[]};
        if(fn==="ult_dr_kur")return{ok:true,wk:ultDrWk(),pick:d.pick,ms:DR.mac};
        if(fn==="ult_dr_basla"){if(DR.bas&&DR.bas.n===a.p_n)return{ok:true,yeni:false,bas:DR.bas,ms:DR.mac};DR.bas={n:a.p_n,at:new Date().toISOString()};return{ok:true,yeni:true,bas:DR.bas,ms:DR.mac}}
        if(fn==="ult_dr_mac"){if(DR.mac.length>a.p_payload.n)return{ok:true,dup:true,ms:DR.mac};DR.mac.push({opp:a.p_opp,ga:a.p_payload.ga,gb:a.p_payload.gb,v:a.p_payload.v});DR.bas=null;return{ok:true,ms:DR.mac}}
        if(String(fn).startsWith("ult_"))return o1(fn,a);return window.__RPC0(fn,a)};
      ultSt().tab="mac";ultSt().mt="dr";render(true);return 1})()`)}catch(e){console.error("deneme ultimate",e)}};setTimeout(bekle,500)})();
