#!/bin/sh
# motor20.js değişince: ES modülü kopyasını (motor20.mjs) yeniler. Depoya gönderdikten sonra tekrar çalıştır:
# sunucudaki skor fonksiyonu (supabase/functions/ult-skor/index.ts) motor20.mjs'in son commitine sabitlenir; sonra fonksiyon yeniden yüklenir.
cd "$(dirname "$0")/.." || exit 1
{ printf '// motor20.js kopyası (ES modülü), sunucudaki skor hesabı (supabase/functions/ult-skor) için. Elle düzenlenmez: sh tools/skor-surum.sh\nconst module = { exports: {} };\n'; cat motor20.js; printf '\nexport default module.exports;\n'; } > motor20.mjs
{ printf '// meydan.js kopyası (ES modülü), sunucudaki Meydan Kralı hesabı (supabase/functions/ult-skor) için. Elle düzenlenmez: sh tools/skor-surum.sh\nconst module = { exports: {} };\n'; cat meydan.js; printf '\nexport default module.exports;\n'; } > meydan.mjs
git diff --quiet -- motor20.mjs meydan.mjs && git ls-files --error-unmatch meydan.mjs >/dev/null 2>&1 || { echo "motor20.mjs ya da meydan.mjs değişti: önce commit + push, sonra tekrar çalıştır"; exit 1; }
c=$(git log -1 --format=%H -- motor20.mjs)
m=$(git log -1 --format=%H -- meydan.mjs)
sed -i -E "s#(yelek@)[0-9a-f]{40}(/motor20.mjs)#\1$c\2#; s#(yelek@)[0-9a-f]{40}(/meydan.mjs)#\1$m\2#" supabase/functions/ult-skor/index.ts
echo "ult-skor motoru: $c"
