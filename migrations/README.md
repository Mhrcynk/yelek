# Veritabanı migration'ları

Bu klasördeki SQL **canlı Supabase veritabanına uygulanmadı**. Uygulama GitHub Pages'ten çalışır; bu dosyalar uygulanmayı bekleyen taslaktır.

Uygulamadan önce:

1. Yedeği al (`Haftalık dış yedek` veya `supabase db dump`).
2. SQL'i önce bir dalda dene. `tests/sunucu.sql` kupa akışını transaction içinde geri alarak yoklar.
3. `20261130_ultimate_dogrulama.sql` içindeki "TUZ" bölümü yorumdadır. Onu açmak, bu sürümden eski telefonlarla aynı maçın farklı skor üretmesine yol açar. Herkes bu sürümü açtıktan sonra aç.

Lig haftası (`private.ult_wk`) bilinçli olarak UTC'de bırakıldı. Fikstür bu sayıya bağlı; kaydırmak oynanmış haftaları kaydırır. Gün, haftalık kural, Draft ve Meydan Kralı istemcide TSİ 00:00'e bağlandı. Davet günü de TSİ; sunucu zaten UTC bugün ±1 günü kabul ediyor.




## K2 · Ultimate ve Fantezi kaldırıldı (15 Aralık 2026)

`20261215_k2_ultimate_fantezi_arsiv.sql` bekliyor (uygulanmadı): zamanlanmış işler durur, 38 tablo `arsiv` şemasına taşınır, işlevlerin çağırma izni kalkar. Önce uygulama yayına girer, sonra bu dosya. Geri alma için işlevlerin önceki halleri `20261215_k2_onceki_tanimlar.sql`'de.
Ultimate'e ait eski migration dosyaları (`20261130_ultimate_*`, `ultplus/`) geçmiş kaydı olarak duruyor; bir daha uygulanmaz.
