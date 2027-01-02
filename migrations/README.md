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

## Maç öncesi kontrol (19 Aralık 2026)

`20261219_mac_oncesi.sql`: düello konu kısıtı (kl1, kk, df0), düelloda mevki kuralı (yerin adı esas), "Geçen maçtakileri ekle" hatası, ilk kadroda tek bildirim, notsuz sonuç bildirimi, ertelemede düello iptali, sessiz saat (varsayılan açık, 00.00–08.00, hepsi ertelenir), bülten bildirimi kaldırıldı, Kupa ve Sezon bildirim anahtarları, cevapsız düello bildirimi, katılma isteği metni, bağlı kart listesi, bildirimlerde binlik nokta ve ek uyumu. Geri alma: `20261219_mac_oncesi_geri.sql`.

## Kulis: demeçler (31 Aralık 2026)

`20261231_kulis_demec.sql`: `private.demec`, `demec_list`, `demec_send`, `demec_reset` tetiği, haftalık yedeğe `demec`. Önce bu göç, sonra uygulama yayınlanır (uygulama göçsüz de çalışır, yalnız demeçler görünmez). Geri alma: `20261231_kulis_demec_geri.sql`.

31 Aralık 2026, 22.12: Kulis uygulamadan kaldırıldı. Sunucudaki `private.demec`, `demec_list` ve `demec_send` verilen demeçler silinmesin diye duruyor, uygulama artık kullanmıyor.

## Tahmin: haftalık puan ve tek bildirim (2 Ocak 2027)

`20270102_tahmin_puan_tek_bildirim.sql` canlıda (göç adı `tahmin_puan_tek_bildirim_20270102`): `private.bet_puan`, `bet_table` sonucunda `puan`, `bet_settle` tutan tahminleri kişi başı tek bildirimde toplar. Geri alma: `20270102_tahmin_puan_tek_bildirim_geri.sql`.

## Düello: cevap bekleyen teklife hatırlatma (2 Ocak 2027)

`20270102_duello_hatirlat.sql` canlıda (göç adı `duello_hatirlat_20270102`): `private.duel_expire` sürenin son 2 saatinde (gece sayılmaz) cevap vermeyene tek bildirim gönderir; işaret `push_log` içinde `duhat-<id>`. Geri alma: `20270102_duello_hatirlat_geri.sql`.
