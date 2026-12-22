# Yelek

Halı saha ekibi için oyuncu reyting kartları ve maç takibi.

- Oyuncu kartları: hız, şut, pas, top sürme, savunma, fizik (kaleciler için plonjon, elle oyun, ayakla oyun, refleks, hız, pozisyon alma)
- Her maç sonunda girilen gol, asist ve skora göre kart reytingi artar ya da düşer
- Sakatlık, hastalık, izin gibi durumlar kartta görünür; maça gelmeyenin kartı değişmez
- Biten maçın puanları kesinleşir (maç kaydına yazılır); kurallar değişse de geçmiş aynı kalır, yönetici isterse sezonu yeniden hesaplatır
- 7'li takımlar için dizilişler (2-3-1, 3-2-1, 2-1-2-1, 2-2-2, 3-1-2, 1-3-2, 3-3) ve saha üzerinde kadro yerleştirme
- Dengeli takım kurma ve kaptan draftı
- EA tarzı mevkiler (SNT, SĞK, MOO, STP…) ve her oyuncuya bir alternatif mevki
- Maçın Adamı (yönetici seçer), reyting sıralaması ve sezon listeleri
- Sezon krallık tabloları, haftalık reyting sıralaması ve oyuncuya özel yıl özeti

## Nasıl çalışır

Veriler Supabase'te tutulur. Giriş Google hesabıyla yapılır; takıma katılmak isteyen kendi kartını seçer, yönetici onaylar. Uygulama kilitliyken giriş yapmamış ziyaretçiler sadece vitrin sayfasını görür. Yöneticilik Google hesabına bağlıdır, şifre yoktur.

Sayfa GitHub Pages üzerinden yayınlanır.

## Dosyalar

- `index.html`: sayfa iskeleti ve sürüm numarası (`APP_V`)
- `app.css`: bütün görünüm
- `app.js`: bütün uygulama kodu
- `sw.js`: bildirimler ve internet yokken açılış
- `gizlilik.html`: gizlilik metni
- `tests/`: otomatik testler (aşağıda)
- `tools/surum.sh`: yeni sürüm numarası verir

## Ölçek

Yazı boyu ve köşe `yeni.css` başındaki değişkenlerden gelir (`--yf1`…`--yf8`, `--yk1`…`--yk5`). Yeni kuralda px yazma, bunlardan birini kullan.

## Değişiklik yaparken

1. Değişikliği yap.
2. `node tests/smoke.js` ile kontrol et (Playwright gerekir). Test uydurma verilerle çalışır, gerçek veriye dokunmaz.
3. `tools/surum.sh` ile sürümü artır; telefonlar yeni sürümü bu sayede alır.

## Dış yedek

`.github/workflows/yedek.yml` her salı bütün veriyi Supabase dışına alır (Actions → "Haftalık dış yedek" → Artifacts, 90 gün).
Dosya şifrelidir. Açmak için (Mac terminali):

```
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in yelek-yedek-TARİH.json.gz.enc -out yedek.json.gz -pass pass:ANAHTAR && gunzip yedek.json.gz
```

ANAHTAR, GitHub'daki `YELEK_YEDEK_ANAHTAR` gizli değeridir; kaybolursa yedekler açılamaz, bir kopyasını şifre yöneticinde sakla.

## Testler

```
node tests/smoke.js    # her ekran hatasız açılıyor mu
node tests/clicks.js   # ana akışlar: pencereler, geri sayım, kondisyon, linkler, platform, görünüm, takımlar, rehber, takip modu
node tests/paylasim.js # 30 paylaşım şablonu: üst üste binme ve taşma kontrolü (--shots klasör ile ekran görüntüsü)
node tests/oylama.js  # oyuncu oylaması: maç 1 saat sonra biter, kota, kapanış dağılımı, sonuç ekranı
node tests/acilis.js   # açılışta veri gecikmesi ve oturum (geçerli / süresi dolmuş)
node tests/motor.js    # puan motoru: olaylar doğru özelliğe, bir maçta tek yön, donmuş maçlar değişmez
node tests/okunur.js   # 19 ekranda küçük yazı, düşük kontrast, küçük dokunma alanı
```

## Tahmin oyunu
Sembolik sikkeyle maç tahmini (gerçek para yok). Veritabanında `private.coupons` (kuponlar) ve `private.bets` (kupondaki seçimler) tutulur; haftalık bakiye `private.bet_wsum` ile o haftanın maçlarından hesaplanır, sezon yarışı `private.bet_sum` ile kupon net kazançlarını toplar (her pazartesi 5.000 başlangıç, maç başına +100 harçlık, oynayana performansına göre prim (maçın oyuncusu 100, çok iyi 80, iyi 60, orta 40, kötü 20), oy verene +50, 100'ün altına düşene kurtarma). Oranlar `private.bet_markets` / `private.bet_pmarkets` ile sunucuda hesaplanır: takımın gol ortalaması, oyuncuların gol/asist hızı ve yöneticinin cihazından yazılan kadro reytingleri (`bet_rate`). Maç bitince `bet_settle` tetikleyicisi kuponları sonuçlandırır ve tutanlara bildirim gönderir. İstemci fonksiyonları: `bet_board`, `bet_place`, `bet_cancel`, `bet_table`, `bet_list`, `bet_kings`, `bet_week`.

## Soyunma odası

Kadrolar açıklanınca (maç `takim` durumuna geçince) iki takıma ayrı sohbet odası açılır. Veriler `private.room_msgs`, `private.room_votes` ve `private.room_state` tablolarında durur; erişim yalnızca `room_get`, `room_send`, `room_poll`, `room_vote`, `room_del`, `room_set` fonksiyonlarıyla olur ve oyuncunun o maçtaki tarafı sunucuda `private.room_side` ile belirlenir. Maç bitince odalar yazmaya kapanır, 1 gün boyunca takımın bütün üyeleri iki odayı da okuyabilir; sonra `yelek-oda-temizlik` görevi siler. Yeni maçın kadroları açıklanınca eski odalar da silinir.

## Yazı standardı (yeni arayüz)

Yeni ekran ya da değişiklik bu ölçülere uysun; `node tests/okunur.js` küçük yazı, kontrast ve dokunma alanını denetler.

| Ne | Boyut | Kalınlık | Harf |
|---|---|---|---|
| Sayfa başlığı (`.yn-ub h1`) | 17px | 600 | BÜYÜK HARF (CSS ile) |
| Bölüm etiketi (`ynEtiket`) | 11px | 700 | BÜYÜK HARF, harf aralığı .1em |
| Tablo / liste sütun başlığı (`.yn-th`, `.yn-nth`) | 11px | 700 | BÜYÜK HARF, en çok 5 harf: PUAN, MAÇ, NOT, KART, O G B M AV P |
| Liste satırı adı (Kartlar, oyuncu listeleri) | 15px | 600 | Her Kelime Büyük |
| Sıralama satırı (Lig, Düello) | ad 13px, değer 15px, fotoğraf 28px, satır 46px | 600 / 700 | Her Kelime Büyük |
| İkincil yazı (`small`) | 12px; sıralama satırında 11px | 500 | Etiket ve ad: Her Kelime Büyük; cümle: cümle düzeni |
| En küçük yazı | 11px | | |

Kurallar:

- Başlık, düğme, etiket ve kısa yazılarda her kelimenin ilk harfi büyük ("Maç Sonucu", "Oyuncu Ekle"); "ve, ile, veya, ya da, de, ki", soru eki ve sayıdan sonraki kelime küçük. Boş ekran yazısı da böyle, sonunda nokta yok. Uzun cümleler, sohbet ve notlar cümle düzeninde.
- Adlar büyük harfle başlar: "2. Sezon", "Tüm Zamanlar", "Yelek Kupası", "Maçın Adamı".
- Sütun başlığı sütuna sığmalı; sığmıyorsa kısaltılır (GALİBİYET yerine PUAN), asla kesilmez.
- Ad ve başlıklar tek satırdır; sığmazsa "…" ile kesilir.
- Seçimler: telefonun kendi listesi açılmaz; bütün seçimler koyu, ızgaralı kısa alt sayfada açılır (8'den fazla seçenekte arama).
- Filtre ya da sekme değişince üst kısım (başlık, sekmeler, filtre düğmeleri) yerinde kalır; yalnız alttaki içerik geçiş yapar.
