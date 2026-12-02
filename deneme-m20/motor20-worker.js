/* Motor 20 hesabı ana iş parçacığının dışında: canlı maçta ekran donmasın.
   Uygulama sayfadaki motor20.js adresini (sürüm ekiyle) ?m= ile verir; işçi tam olarak aynı motoru yükler, sonuç aynıdır.
   Mesaj: {id, o} → {id, ok, ev, hash, istat, en}. Hata olursa {id, ok:false}; uygulama aynı hesabı kendisi yapar. */
(function(){var m=null;try{m=new URL(self.location.href).searchParams.get("m")}catch(_){}
  if(!m||!/^motor20\.js(\?[\w=.&-]*)?$/.test(m))m="motor20.js";importScripts(m)})();
onmessage=function(e){var d=e.data||{};try{var r=Motor20.createMatch(d.o).play();postMessage({id:d.id,ok:true,ev:r.ev,hash:r.hash,istat:r.istat,en:r.en,uz:r.uz})}catch(err){postMessage({id:d.id,ok:false,hata:String(err&&err.message||err)})}};
