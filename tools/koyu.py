# Eski açık renkli kuralları yeni arayüzün koyu kabuğu için çevirir.
# Çalıştır: python3 tools/koyu.py  → yeni-koyu.css (yeni.css'in hemen ardından yüklenir)
# Yalnız .yn-eski (yeni kabuktaki eski içerik) ve #modal.yneski (eski pencereler) içinde etkilidir.
# Paylaşım görselleri ve oyuncu kartı çizimleri dokunulmadan kalır.
import re,os
R=os.path.join(os.path.dirname(__file__),"..")
css=open(os.path.join(R,"app.css"),encoding="utf8").read()
css=re.sub(r"/\*.*?\*/","",css,flags=re.S)
HARIC=re.compile(r"\byp|\big[a-z-]*\b|\.fc|story|\.st-|\.stp|\.zav|\.mzc|kart-?g|\.ldp|pmc|\.pm-|crest|\.htw-k|svg|@")
def lum(h):
  h=h.lstrip("#");h="".join(c*2 for c in h) if len(h)==3 else h[:6]
  r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)];return .2126*r+.7152*g+.0722*b
def bg(h):
  L=lum(h);return "#1C2036" if L>.9 else "#232841" if L>.7 else None
def ink(h):
  L=lum(h);return "#F3F4FA" if L<.12 else "#A9AEC6" if L<.35 else None
out=[]
def walk(t):
  i=0
  while True:
    j=t.find("{",i)
    if j<0:break
    sel=t[i:j].strip();
    if sel.startswith("@media") or sel.startswith("@supports"):
      d=1;k=j+1
      while d:k+=1;d+=t[k]=="{";d-=t[k]=="}"
      walk(t[j+1:k]);i=k+1;continue
    k=t.find("}",j);body=t[j+1:k];i=k+1
    if sel.startswith("@") or not sel or HARIC.search(sel):continue
    D=[]
    for m in re.finditer(r"(background(?:-color)?|color)\s*:\s*(#[0-9a-fA-F]{3,6})\b\s*(!important)?",body):
      p,v,imp=m.groups();n=bg(v) if p.startswith("background") else ink(v)
      if n:D.append(f"{p}:{n}!important")
    if not D:continue
    S=[]
    for s in sel.split(","):
      s=s.strip().lstrip("} \n\t");s=re.sub(r"^(html\.dk\s+)?(body(\.[\w-]+)*\s+)?","",s)
      if not s or s.startswith(":root"):continue
      for pre in ("html body .yn-eski ","html body #modal.yneski "):S.append(pre+re.sub(r"^#modal\s+","",s))
    out.append(",".join(S)+"{"+";".join(D)+"}")
walk(css)
open(os.path.join(R,"yeni-koyu.css"),"w",encoding="utf8").write("/* tools/koyu.py ile üretildi; elle düzenleme */\n"+"\n".join(out)+"\n")
print(len(out),"kural")
