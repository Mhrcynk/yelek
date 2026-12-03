#!/bin/sh
# kulube/motor.js ya da kulube/oynat.js değişince: ES modülü kopyalarını yeniler (kulube/motor.mjs, kulube/oynat.mjs) ve
# sunucu işlevine (supabase/functions/kulube-mac/) kopyalar. Sunucu bu kopyaları kullanır; elle düzenlenmez.
# Kopyaların güncel olduğunu tests/kulube-motor.js ve tests/kulube-mac.js denetler.
cd "$(dirname "$0")/.." || exit 1
for f in motor oynat; do
  { printf '// kulube/%s.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh\nconst module = { exports: {} };\n' "$f"; cat kulube/$f.js; printf '\nexport default module.exports;\n'; } > kulube/$f.mjs
  cp kulube/$f.mjs supabase/functions/kulube-mac/$f.mjs
done
echo "kulube/motor.mjs, kulube/oynat.mjs ve supabase/functions/kulube-mac/ kopyaları yenilendi"
