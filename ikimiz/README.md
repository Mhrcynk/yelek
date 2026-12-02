# İkimiz

Mihraç ve Hatice'ye özel küçük bir uygulama. Adres: https://mhrcynk.github.io/yelek/ikimiz/
Deneme modu (sunucusuz, örnek verili): https://mhrcynk.github.io/yelek/ikimiz/?demo=1

## Ekranlar

- **Bugün**: günün küçük jesti, hatırlatması gelen notlar, sıradaki özel gün, günün sorusu
- **Aklımda** (yalnızca sahibi görür): eşinin istedikleri, sevdikleri, verilen sözler; hatırlatma
- **Jestler** (yalnızca sahibi görür): notlardan ve fikir listesinden kart destesi
- **Özel günler** (yalnızca sahibi görür): geri sayım ve hazırlık adımları
- **İkimiz** (ikisi de görür): günün sorusu (ikiniz de yazınca açılır), küçük notlar, birlikte yapılacaklar, anılar

## Teknik

- Düz HTML/CSS/JS, derleme yok. Supabase kütüphanesi Yelek'inkiyle ortak: `../vendor/`.
- Veriler Yelek'in Supabase projesinde, `ikimiz_` önekli tablolarda; fotoğraflar `ikimiz` deposunda. Şema: `sql/001_ikimiz.sql`.
- Giriş e-postaya gelen kodla. Oturum anahtarı `ikimiz_auth` (Yelek'in oturumundan ayrı).
- Yelek'in `sw.js` dosyası `ikimiz/` altına karışmaz ve İkimiz'in önbelleğini silmez.
- Değişiklikten sonra `app.js?v=` ve `app.css?v=` numarasını (index.html ve sw.js içinde) birlikte artır.
