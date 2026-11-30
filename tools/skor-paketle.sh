#!/bin/sh
# motor20.js değişince Edge Function kopyasını yeniler: sh tools/skor-paketle.sh
cd "$(dirname "$0")/.." && { printf '// motor20.js kopyası (ESM): tools/skor-paketle.sh ile üretilir, elle düzenlenmez\nconst module = { exports: {} };\n'; cat motor20.js; printf '\nexport default module.exports;\n'; } > supabase/functions/ult-skor/motor20.mjs
