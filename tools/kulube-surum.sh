#!/bin/sh
# kulube/motor.js, kulube/oynat.js ya da kulube/bot.js değişince: ES modülü kopyalarını yeniler (kulube/*.mjs) ve sunucu işlevlerine
# kopyalar (supabase/functions/kulube-mac/: motor, oynat; supabase/functions/kulube-bot/: motor, bot). Sunucu bu kopyaları kullanır; elle düzenlenmez.
# Kopyaların güncel olduğunu tests/kulube-motor.js ve tests/kulube-mac.js denetler.
cd "$(dirname "$0")/.." || exit 1
for f in motor oynat bot; do
  { printf '// kulube/%s.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh\nconst module = { exports: {} };\n' "$f"; cat kulube/$f.js; printf '\nexport default module.exports;\n'; } > kulube/$f.mjs
done
cp kulube/motor.mjs kulube/oynat.mjs supabase/functions/kulube-mac/
cp kulube/motor.mjs kulube/bot.mjs supabase/functions/kulube-bot/
echo "kulube/*.mjs ve supabase/functions/kulube-mac/, kulube-bot/ kopyaları yenilendi"
