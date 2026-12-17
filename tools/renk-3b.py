# 3B "Saha" (17 Aralık): eski koyu temanın renklerini açık temaya çevirir. Kullanım: python3 tools/renk-3b.py app.css app.css
# Lab L* ters çevrilir, mor/pembe tonlar yeşile döner, diğer tonlar kalır. Paylaşım görselleri (.yp) dokunulmaz. Sonuç belirlenimcidir (aynı girdi, aynı çıktı).
import re,sys,math
src=open(sys.argv[1]).read()
def srgb2lin(c):c/=255;return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def lin2srgb(c):c=max(0,min(1,c));v=12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055;return max(0,min(255,round(v*255)))
def rgb2lab(r,g,b):
    R,G,B=map(srgb2lin,(r,g,b));X=(0.4124*R+0.3576*G+0.1805*B)/0.95047;Y=(0.2126*R+0.7152*G+0.0722*B);Z=(0.0193*R+0.1192*G+0.9505*B)/1.08883
    f=lambda t:t**(1/3) if t>0.008856 else 7.787*t+16/116
    fx,fy,fz=f(X),f(Y),f(Z);return 116*fy-16,500*(fx-fy),200*(fy-fz)
def lab2rgb(L,a,b):
    fy=(L+16)/116;fx=fy+a/500;fz=fy-b/200
    fi=lambda t:t**3 if t**3>0.008856 else (t-16/116)/7.787
    X,Y,Z=fi(fx)*0.95047,fi(fy),fi(fz)*1.08883
    R=3.2406*X-1.5372*Y-0.4986*Z;G=-0.9689*X+1.8758*Y+0.0415*Z;B=0.0557*X-0.2040*Y+1.0570*Z
    return lin2srgb(R),lin2srgb(G),lin2srgb(B)
def conv(r,g,b):
    L,a,bb=rgb2lab(r,g,b);C=math.hypot(a,bb);h=math.degrees(math.atan2(bb,a))%360
    L2=100-L
    if L2>80:C=min(C*0.35,9)
    elif L2>65:C=C*0.6
    if (h>=275 or h<20) and C>4:h=148;C=min(C*0.85,62)
    # çok koyu zeminden gelen açık renkler hafif yeşil kalsın
    a2=C*math.cos(math.radians(h));b2=C*math.sin(math.radians(h))
    return lab2rgb(L2,a2,b2)
def hx(m):
    s=m.group(0);h=s[1:]
    if len(h) in(3,4):h=''.join(c*2 for c in h)
    r,g,b=int(h[0:2],16),int(h[2:4],16),int(h[4:6],16);al=h[6:8] if len(h)==8 else ''
    R,G,B=conv(r,g,b);return '#%02X%02X%02X%s'%(R,G,B,al.upper())
def rg(m):
    nm=m.group(1);parts=[p.strip() for p in m.group(2).replace('/',',').split(',')]
    try:
        r,g,b=[float(p.rstrip('%'))*(2.55 if p.endswith('%') else 1) for p in parts[:3]]
    except:return m.group(0)
    R,G,B=conv(r,g,b)
    if len(parts)>3:return 'rgba(%d,%d,%d,%s)'%(R,G,B,parts[3])
    return 'rgb(%d,%d,%d)'%(R,G,B)
HEX=re.compile(r'#[0-9A-Fa-f]{8}\b|#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3,4}\b')
RGB=re.compile(r'\b(rgba?)\(([^)]*)\)')
NAMED=re.compile(r'(?<=[:\s,(])(white|black)(?=[\s;,)!}])')
def body(t):
    t=HEX.sub(hx,t);t=RGB.sub(rg,t);t=NAMED.sub(lambda m:'#0E1A12' if m.group(1)=='white' else '#FFFFFF',t);return t
out=[];i=0;n=len(src)
# kural kural ilerle: seçici{gövde}; @media/@supports içine gir
tok=re.compile(r'([^{}]*)\{|\}')
depth=[];pos=0
while pos<n:
    m=tok.search(src,pos)
    if not m:out.append(src[pos:]);break
    if m.group(0)=='}':out.append(src[pos:m.end()]);pos=m.end();
    else:
        sel=m.group(1)
        if sel.strip().startswith('@media') or sel.strip().startswith('@supports') or sel.strip().startswith('@layer'):
            out.append(src[pos:m.end()]);pos=m.end();continue
        # gövde
        e=src.find('}',m.end());bdy=src[m.end():e]
        s=sel.strip()
        skip=('.yp' in s and not 'html.dk' in s) or s.startswith('@font-face') or s.startswith('@keyframes') or 'ypc' in s
        if s.startswith('@keyframes'):
            # keyframes: içini olduğu gibi bırakma, dönüştür (renk animasyonları)
            out.append(src[pos:m.end()]);pos=m.end();continue
        out.append(src[pos:m.end()]+(bdy if skip else body(bdy))+'}');pos=e+1
open(sys.argv[2],'w').write(''.join(out))
