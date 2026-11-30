# Motor 20 — devir notu

Bu dal taslaktır. `main`'e alınmaz. Canlı Supabase'e migration uygulanmaz, Edge Function yayınlanmaz.

## Ne bu

Yeni maçlar Motor 20 ile kurulur. Kayıtlı maç kendi `motor_v` (yoksa `v`, o da yoksa 1) ile tekrar açılır. Eski skor değişmez.

Motor, sahadaki hareketten olayı üretir: pas, şut, faul, taç, korner, penaltı. Ofsayt yok. Kart ve sakatlık yalnız o maçın içindedir; sonraki maça taşınmaz.

## Dosyalar

| Dosya | İş |
|---|---|
| `motor20.js` | Saf motor. DOM yok. `Motor20.createMatch({a,b,seed,inputs,kur,lite}).play()` |
| `motor20-worker.js` | Aynı hesabı işçiye alma iskeleti. Canlı yol henüz onu çağırmaz. |
| `app.js` | `ULT_MV=20`. `ultPlan` 20 ve üstünü `ultPlan20`'ye verir. Tek taraflı ekran `ul20`. |
| `app.css` | Dikey saha (`.ulmac.ul20`). |
| `tests/motor20.js` | 10.000 maç kalibrasyonu. |
| `index.html` | `motor20.js`, `app.js`'ten önce yüklenir. |

`ultPlan(kadro, rakip, tohum, sürüm)` sürüm vermezse eski davranış durur (etiketsiz kayıt motor 1). Yeni maç `ultMvYeni()` ile 20 damgası alır. `ultResult` aynı olay şeklini okur; skor hesabı değişmedi.

## Olay şekli

Şut: `{us, dk, kind, path, kp, goal, miss, q, from}`. `kind` `ak`, `kor` veya `pen`.

Duran: `{fx, us, dk, j}`. `fx` `faul`, `sari`, `kirmizi`, `tac`, `tak`, `deg`.

Dakika 1–40'tır. Ekranda `ultD` bunu 1–90'a yayar. Devre, dakika 21'de.

## Kararlılık

Rastgele sayı tam sayıdır (xorshift). Konum santimetredir. `Math.pow`, sinüs, kosinüs, exp ve `Math.random` motor dosyasında yoktur. Aynı tohum aynı olayı verir. Görüntüdeki `Math.random` yalnız topun çizgisidir; skora girmez.

## Ekran

Tek taraflı maç (Hazırlık, Draft, ve senkron odaya düşmeyen Meydan / Lig / Kupa / Süper Kupa) dikey saha açar. Altta Taktik, Değişiklik 0/3, Hamle 3/3. Hız 1x, 2x, 4x. 1x yaklaşık 5 gerçek dakika (test tarayıcısında hızlandırılır).

Durdurma yalnız Hazırlık ve Draft'ta.

Taktik ve değişiklik, o dakikadan sonrasını aynı tohumla yeniden kurar. Önceki olay yerinde kalır. Hamle hakkı 3, değişiklik hakkı 3.

Gol olunca yazıya "tribün coştu" eklenir. Tribün skoru değiştirmez. Gol bildirimi `ultSt().golB` ile açılır; varsayılan kapalıdır. Ayar ekranına bağlanmadı.

Draft kadrosunda diziliş, kaptan (C) ve 2 yedeğe kadar seçim var. 4 maç, mevki başına 3 kart duruyor.

## Senkron — yapılmadı

Lig, Kupa, Süper Kupa ve Meydan çağrısı hâlâ eski saatli odayı kullanır. Skor Motor 20'dendir; iki telefon aynı saatte oynamaz. Ekranda "Senkron canlı sonra bağlanacak" yazar.

Çıkışta 60 saniye durup yapay zekâya bırakma kodu `ult20Ayril`. Playwright bunu çağırmaz; saatli testler eski yoldan biter. Gerçek cihazda senkron maçtan çıkınca 60 saniye bekler. Karar paneli yapay zekâda kendi kendine kapanır. İki tarafın girdisini birleştiren protokol yok.

Edge Function yok. Yayın notu: sunucu `motor20.js` ile aynı `createMatch` çağrısını yapıp skoru yazmalı. İstemci skoru tek başına kalıcı saymamalı. Bu dalda fonksiyon dosyası ve SQL yok; canlıya bir şey uygulanmadı.

İşçi (`motor20-worker.js`) hazır, bağlı değil. 60 kare hedefi için hesabı oraya almak sonraki iş.

## Kalibrasyon (eşit takım, 6.000 maç)

Hedef parantezde.

- Gol 6,21 (5–7)
- Şut 30,8 (24–34)
- İsabet %47,6 (40–50)
- Şut başı xG 0,20 (0,18–0,24)
- Faul 8,3 (6–12)
- Sarı 0,95 (0,8–1,5), kırmızı 0,05 (0,03–0,08)
- Korner 4,4 (3–6), penaltı 0,34 (0,2–0,4)
- Pas isabeti %78 (72–82)
- Beraberlik %15,8 (15–22)
- +4 güçte kayıp %13,7 (yaklaşık %10, bant %10–20)
- Üst üste 3 bitirici yok
- Gol dakikası yığılması 1,21 (40. dakika yığılması yok)

Sayılar `node tests/motor20.js` ile yeniden çıkar. Takımda bir bitirici kartı vardır; bu yüzden gol, bitiricisiz denemeden biraz yüksektir ve hâlâ hedefin içindedir.

## Nasıl denenir

```
node tests/motor20.js
npm test
```

Ekran: `node tools/deneme.js /tmp/yelek-deneme` sonra deneme sayfasında Hazırlık veya Draft maçı. Tek taraflı maç dikey açılır.

## Bilinçli eksikler

- Senkron saat, ortak tohum, 60 sn sonra yapay zekânın taktiği seçmesi.
- Edge Function ve skorun sunucuda mühürlenmesi.
- İşçinin canlı yola bağlanması.
- Gol bildiriminin ayar ekranındaki anahtarı.
- Sakatlığın ekranda adı (motor oyuncuyu maçın kalanında keser, sonraki maça yazmaz).
- Taktiklerin birbirine karşı %52 tavanı ayrıca test edilmedi. Eşleşme tablosu `motor20.js` içinde `ES`.
