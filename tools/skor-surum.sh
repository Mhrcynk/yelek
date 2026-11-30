#!/bin/sh
# motor20.js değişince: ES modülü kopyasını (motor20.mjs) yeniler. Depoya gönderdikten sonra tekrar çalıştır:
# sunucudaki skor fonksiyonu (supabase/functions/ult-skor/index.ts) motor20.mjs'in son commitine sabitlenir; sonra fonksiyon yeniden yüklenir.
cd "$(dirname "$0")/.." || exit 1
{ printf '// motor20.js kopyası (ES modülü), sunucudaki skor hesabı (supabase/functions/ult-skor) için. Elle düzenlenmez: sh tools/skor-surum.sh\nconst module = { exports: {} };\n'; cat motor20.js; printf '\nexport default module.exports;\n'; } > motor20.mjs
c=$(git log -1 --format=%H -- motor20.mjs)
git diff --quiet -- motor20.mjs || { echo "motor20.mjs değişti: önce commit + push, sonra tekrar çalıştır"; exit 1; }
sed -i -E "s#(yelek@)[0-9a-f]{40}(/motor20.mjs)#\1$c\2#" supabase/functions/ult-skor/index.ts
echo "ult-skor motoru: $c"
