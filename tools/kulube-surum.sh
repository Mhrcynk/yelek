#!/bin/sh
# kulube/motor.js değişince: ES modülü kopyasını (kulube/motor.mjs) yeniler. Sunucu işlevleri bu kopyayı kullanır.
# Elle düzenlenmez. Kopyanın güncel olduğunu tests/kulube-motor.js denetler.
cd "$(dirname "$0")/.." || exit 1
{ printf '// kulube/motor.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh\nconst module = { exports: {} };\n'; cat kulube/motor.js; printf '\nexport default module.exports;\n'; } > kulube/motor.mjs
echo "kulube/motor.mjs yenilendi"
