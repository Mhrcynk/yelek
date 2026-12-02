# İkimiz

Mihraç ve Hatice'ye özel küçük bir uygulama. Adres: https://mhrcynk.github.io/yelek/ikimiz/
Deneme modu (sunucusuz, örnek verili): https://mhrcynk.github.io/yelek/ikimiz/?demo=1

## Ekranlar

- **Bugün**: günün küçük jesti, sana düşen görevler, hatırlatması gelen notlar, evlilik sayacı, günün sorusu
- **Aklımda** (yalnızca sahibi görür): eşinin istedikleri, sevdikleri, sevmedikleri, verilen sözler; hatırlatma
- **Görevler**: birbirinize ya da birlikte yapılacak görevler; zamanı, tamamlanınca bildirim
- **Özel günler**: kaç gündür evli olduğunuz, yıl dönümü; diğer özel günler (yalnızca sahibine görünür)
- **İkimiz**: günün sorusu (ikiniz de yazınca açılır), küçük notlar, anılar

## Teknik

- Düz HTML/CSS/JS, derleme yok. Supabase kütüphanesi Yelek'inkiyle ortak: `../vendor/`.
- Veriler Yelek'in Supabase projesinde, `ikimiz_` önekli tablolarda; fotoğraflar `ikimiz` deposunda. Şema: `sql/001_ikimiz.sql`.
- Giriş e-postaya gelen kodla. Oturum anahtarı `ikimiz_auth` (Yelek'in oturumundan ayrı).
- Yelek'in `sw.js` dosyası `ikimiz/` altına karışmaz ve İkimiz'in önbelleğini silmez.
- Görevler `ikimiz_todo` tablosunda (kime, ne zamana, kim tamamladı): `sql/005_gorevler.sql`.
- Bildirimler: `sql/002_bildirimler.sql` ve `supabase/functions/ikimiz-push`. Yelek'in VAPID anahtarlarını kullanır ama abonelikler ayrıdır (`ikimiz.push_subs`).
  Evlilik tarihi ve yeni özel gün kuralları: `sql/003_evlilik_tarihi.sql`. Türler: hatırlatmalar, eşinden gelenler, günün jesti (12.30), günün sorusu (21.00). `ikimiz-bildirim` zamanlanmış işi 10 dakikada bir çalışır; gece 23.00–08.00 sessiz.
- Değişiklikten sonra `app.js?v=` ve `app.css?v=` numarasını (index.html ve sw.js içinde) birlikte artır.
- Tarih ve saat seçimi telefonun kendi seçicisiyle değil, uygulamanın kendi seçicisiyle (`openPicker`) yapılır.
- Canlı güncelleme: ortak tablolar Supabase realtime yayınında; eş bir şey ekleyince açık ekran yenilenir (yazı yazarken ya da alt sayfa açıkken bekler).
- Yedek: `.github/workflows/ikimiz-yedek.yml` her salı 10.47'de `ikimiz-yedek` edge fonksiyonundan bütün veriyi ve fotoğrafları alır,
  `YELEK_YEDEK_ANAHTAR` ile şifreler (Actions → Artifacts, 90 gün). Açmak için:
  `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in ikimiz-yedek-TARİH.tar.gz.enc -out ikimiz.tar.gz -pass pass:ANAHTAR && tar -xzf ikimiz.tar.gz`
  Not: yedek iki kişinin de gizli notlarını içerir; anahtarı bilen hepsini okuyabilir.
