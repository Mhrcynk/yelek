# Motor 20 deneme sayfası (tek dosya): python3 tools/deneme-m20.py <çıkış klasörü>
# tools/deneme.js çıktısı + karakter ayarı + bellekte depo (gerçek uygulamanın kayıtlarına dokunmaz) + motor gömülü + Ultimate sahte sunucusu.
import json,os,re,subprocess,sys
kok=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));cik=sys.argv[1]
subprocess.run(['node',os.path.join(kok,'tools/deneme.js'),cik],check=True,stdout=subprocess.DEVNULL)
h=open(os.path.join(cik,'index.html'),encoding='utf-8').read()
mot=open(os.path.join(kok,'motor20.js'),encoding='utf-8').read().replace('</script','<\\/script')
h=re.sub(r'<script src="motor20\.js[^"]*"></script>',lambda m:'<script>'+mot+'</script>',h)
bas='''<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>(function(){function bel(){var m={};var st={getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){for(var k in m)delete m[k]},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}};return new Proxy(st,{ownKeys:function(){return Object.keys(m)},getOwnPropertyDescriptor:function(t,k){return k in m?{enumerable:true,configurable:true,value:m[k]}:undefined}})}
["localStorage","sessionStorage"].forEach(function(k){try{Object.defineProperty(window,k,{value:bel(),configurable:true})}catch(_){}});if(navigator.serviceWorker){try{navigator.serviceWorker.register=function(){return Promise.reject(new Error("deneme"))}}catch(_){}}})();</script>
</head><body>
'''
sahte=open(os.path.join(kok,'tests/canli/sahte-sunucu.js'),encoding='utf-8').read()
ult=open(os.path.join(kok,'tools/deneme-ult.js'),encoding='utf-8').read().replace('</script','<\\/script')
h=bas+h+'<script>window.__YD_SAHTE='+json.dumps(sahte).replace('</','<\\/')+';</script><script>'+ult+'</script>\n</body></html>'
open(os.path.join(cik,'index.html'),'w',encoding='utf-8').write(h)
for f in ['sw.js','motor20.js','motor20-worker.js']:
  try: os.remove(os.path.join(cik,f))
  except FileNotFoundError: pass
print('tamam',len(h))
