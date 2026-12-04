# Veritabanı migration'ları

Bu klasördeki SQL **canlı Supabase veritabanına uygulanmadı**. Uygulama GitHub Pages'ten çalışır; bu dosyalar uygulanmayı bekleyen taslaktır.

Uygulamadan önce:

1. Yedeği al (`Haftalık dış yedek` veya `supabase db dump`).
2. SQL'i önce bir dalda dene. `tests/sunucu.sql` kupa akışını transaction içinde geri alarak yoklar.
3. `20261130_ultimate_dogrulama.sql` içindeki "TUZ" bölümü yorumdadır. Onu açmak, bu sürümden eski telefonlarla aynı maçın farklı skor üretmesine yol açar. Herkes bu sürümü açtıktan sonra aç.

Lig haftası (`private.ult_wk`) bilinçli olarak UTC'de bırakıldı. Fikstür bu sayıya bağlı; kaydırmak oynanmış haftaları kaydırır. Gün, haftalık kural, Draft ve Meydan Kralı istemcide TSİ 00:00'e bağlandı. Davet günü de TSİ; sunucu zaten UTC bugün ±1 günü kabul ediyor.

## Kulübe

`*_kulube_*.sql` dosyaları Kulübe'nin tablolarını `kulube` şemasına kurar; telefon yalnız `public.kb_*` işlevlerini çağırabilir. Canlıya uygulanmadı. Uygulamadan önce yerel Postgres'te sına: `PGHOST=… PGPORT=… PGUSER=… sh tools/kulube-sunucu-test.sh` (Supabase taklidi + göçler + `tests/kulube-sunucu.sql`, `tests/kulube-ekonomi.sql`, `tests/kulube-sezon.sql`; hepsi geri alınır).

`20261206_kulube_sezon.sql` canlıya uygulanınca dakikada bir çalışan `kulube-tik` işini kurar (pg_cron). Sezon yönetici `kb_sezon_ac` çağırmadan başlamaz; o zamana kadar iş yalnız Meydan puanını Pazartesi yarıya indirir.
