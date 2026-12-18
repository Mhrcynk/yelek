#!/usr/bin/env python3
"""vendor/phosphor/*.svg dosyalarından ikonlar.js üretir (Phosphor Icons, MIT).
Yeni ikon gerekince: svg'yi @phosphor-icons/core paketinden vendor/phosphor/ altına kopyala, sonra
  python3 tools/ikon.py
"""
import os, re, json

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KLAS = os.path.join(KOK, "vendor", "phosphor")
I = {}
for f in sorted(os.listdir(KLAS)):
    if not f.endswith(".svg"):
        continue
    s = open(os.path.join(KLAS, f), encoding="utf-8").read()
    ic = re.search(r"<svg[^>]*>(.*)</svg>", s, re.S).group(1).strip()
    ad = re.sub(r"-(bold|fill)\.svg$", "", f)
    if f.endswith("-fill.svg"):
        ad += "-dolu"
    I[ad] = ic

js = ("/* Phosphor Icons (MIT, phosphoricons.com) · tools/ikon.py üretir, elle düzenleme */\n"
      "window.YN_IKON=" + json.dumps(I, ensure_ascii=False, separators=(",", ":")) + ";\n")
open(os.path.join(KOK, "ikonlar.js"), "w", encoding="utf-8").write(js)
print(len(I), "ikon ->", "ikonlar.js")
