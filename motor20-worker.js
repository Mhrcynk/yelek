/* Motor 20 hesabı ana iş parçacığının dışında. Canlı ekran bugün senkron ultPlan kullanır.
   TODO: oynatmadan önce bu işçiye devret; 60 kare ana iş parçacığında kalsın. */
importScripts("motor20.js");
onmessage=function(e){const m=Motor20.createMatch(e.data).play();postMessage({ev:m.ev,hash:m.hash,istat:m.istat,v:m.v})};
