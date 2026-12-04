#!/bin/sh
# Kulübe sunucu testleri yerel bir Postgres'te: geçici veritabanı + Supabase taklidi + göçler + tests/kulube-sunucu.sql, tests/kulube-ekonomi.sql, tests/kulube-sezon.sql, tests/kulube-gercek.sql, tests/kulube-test.sql, tests/kulube-hazirlik.sql, tests/kulube-bildirim.sql, tests/kulube-manset.sql, tests/kulube-mac.js (gerçek motorla maç), tests/kulube-bot.js (botlar, ayrı veritabanında).
# Canlı Supabase'e bağlanmaz. Bağlantı: PGHOST, PGPORT, PGUSER ortam değişkenleri (yetkili kullanıcı).
# Örnek: PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres sh tools/kulube-sunucu-test.sh
cd "$(dirname "$0")/.." || exit 1
DB=kulube_test_$$
P="psql -X -q -v ON_ERROR_STOP=1"
$P -d postgres -c "create database $DB" >/dev/null || exit 1
trap '$P -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
$P -d $DB -f tests/kulube-sunucu-ortam.sql >/dev/null 2>&1 || { echo "ortam kurulamadı"; exit 1; }
for f in migrations/*kulube*.sql; do $P -d $DB -f "$f" >/dev/null || { echo "göç uygulanamadı: $f"; exit 1; }; done
# göç test bayrağını açık kurar (canlıda gizli test); önceki adımların testleri bayrak kapalıyken (açılıştan sonraki hal) koşar.
# Bayrak açıkken kapı tests/kulube-test.sql'de denenir (kendi işlemi içinde açar, sonunda geri alır).
$P -d $DB -c "update kulube.test set acik = false" >/dev/null || exit 1
d=0; : > /tmp/$DB.log
for t in tests/kulube-sunucu.sql tests/kulube-ekonomi.sql tests/kulube-sezon.sql tests/kulube-gercek.sql tests/kulube-test.sql tests/kulube-hazirlik.sql tests/kulube-bildirim.sql tests/kulube-manset.sql; do $P -d $DB -f $t >> /tmp/$DB.log 2>&1 || { d=1; break; }; done
[ $d = 0 ] && { node tests/kulube-mac.js $DB >> /tmp/$DB.log 2>&1 || d=1; }
# botlar: temiz veritabanında (bayrak açık; test kendi kurar)
if [ $d = 0 ]; then
  $P -d postgres -c "drop database if exists ${DB}b" -c "create database ${DB}b" >/dev/null 2>&1
  $P -d ${DB}b -f tests/kulube-sunucu-ortam.sql >/dev/null 2>&1 || d=1
  for f in migrations/*kulube*.sql; do $P -d ${DB}b -f "$f" >/dev/null || d=1; done
  [ $d = 0 ] && { node tests/kulube-bot.js ${DB}b >> /tmp/$DB.log 2>&1 || d=1; }
  $P -d postgres -c "drop database if exists ${DB}b" >/dev/null 2>&1
fi
sed 's/^psql:[^ ]* NOTICE:  //' /tmp/$DB.log | grep -v '^$' | grep -v '^truncate cascades'; rm -f /tmp/$DB.log; exit $d
