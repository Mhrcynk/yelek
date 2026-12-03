# Kulübe · maç motoru

Kulübe'nin maçını hesaplayan motor. Tasarım ve hedefler: Kulübe projesindeki `kulube-mac-motoru-tasarim.md`, `kulube-motor-js-sonuc.md`.

| Dosya | İş |
|---|---|
| `motor.js` | Saf motor, DOM yok. Telefon ve tarayıcı. |
| `motor.mjs` | Sunucu kopyası (ES modülü). `sh tools/kulube-surum.sh` üretir; elle değiştirilmez. |
| `deneme.html` | Motoru gösteren deneme sayfası (kayıt yok). Tek dosya: `node tools/kulube-deneme.js çıkış.html` |

## Kararlılık
`ENGINE_HANDOFF.md`'deki kurallar: motorda yalnız tam sayı, `rng(seed)` (xorshift32 + fnv), bölme `dv`. Adım olasılığı önceden hesaplanmış tam sayı tablosundan okunur. Aynı tohum ve aynı girdiler her yerde aynı maçı (`hash`) verir; `tests/kulube-motor.js` bunu telefon ve sunucu kopyası arasında sınar.

## Birimler
Güç ve özellikler yüzde bir güç (74,5 → 7450) · kondisyon 0 – 10000 · olasılık onbinde · olay dakikası `dk` onda bir dakika (0 – 600) · oyuncu puanı onda bir (65 = 6,5) · topa sahip olma binde.

## Kullanım
```js
const s = Kulube.mac(ev, dep, "lig" | "kupa" | "meydan", tohum, { girdiler });
// s: { skor, penalti, galip, olaylar, kalanKondisyon, uygulanan, hash, ... }
const b = Kulube.bolumBolum(ev, dep, tur, tohum);   // canlı: her bölüm başında
b.adim([{ b: 4, taraf: 0, tur: "ayar", ayar: "tarz", deger: "kontra" }]);
```
Takım: `{ad, stadyum, sahada:[7 kart], yedek:[≤4 kart], plan:{dizilis, tarz, tempo, talimatlar:[{tur, dakika}]}, kondisyon:{id: 0..10000}}`.
Kart: `{id, mevki: K|D|O|F, reyting, sut, pas, savunma, hiz, kalecilik, kademe: 0..3}`.
Girdi: `{b: bölüm 0..11, taraf: 0|1, tur}`; `tur`: `gel` / `git` (menajer maçta mı; yokken yedek talimatı oynar), `degisiklik` (`cikan`, `giren`), `ayar` (`ayar`: dizilis | tarz | tempo, `deger`). Girdi kendi bölümünün başında uygulanır, önceki olaylar değişmez; iki tarafın aynı bölümdeki kararları birlikte uygulanır.

## Araçlar
- `node tools/kulube-olcum.js [2500]`: 15 tasarım hedefi (≈ 40 sn).
- `node tools/kulube-ekonomi.js 24 10`: sayılar denemesi (Meydan 180 / 260, aynı çift günde 3, Vitrin) (≈ 2 dk).
- `node tools/kulube-tablo.js` (ve `puan`): sabitler değişince planlayıcı tablosu ve oyuncu puanı tabanı yeniden kurulur.

## Sunucu (2. adım)
- Göç: `migrations/20261204_kulube_tablolar.sql` (canlıya uygulanmadı). Tablolar `kulube` şemasında; telefon yalnız `kb_kulup_ac`, `kb_ben`, `kb_kulup`, `kb_tablo`, `kb_fikstur`, `kb_mac` işlevlerini çağırır.
- Motor kartı sunucuda `kulube.motor_kart(kart_id)` ile kurulur; kart kimliği motordaki `id`'dir. Reyting uygulamadaki `baseOf` ile aynı (`tests/kulube-reyting.js`).
- Testler: `sh tools/kulube-sunucu-test.sh` (yerel Postgres gerekir).

## Ekonomi (3. adım)
- Sayılar tek yerde: `kulube/ayar.json`. Değişince `node tools/kulube-ayar.js` sunucu göçüne işler; `tests/kulube-ayar.js` ikisinin aynı olduğunu denetler.
- Göç: `migrations/20261205_kulube_ekonomi.sql` (canlıya uygulanmadı). Telefonun çağırdıkları: `kb_paket_ac`, `kb_sat`, `kb_vitrin_al`, `kb_tesis`, `kb_teklif`, `kb_kadro`, `kb_antrenman`, `kb_meydan_oku`, `kb_pazar`. Ter değiştirenler bir istek numarası (`p_istek`, uuid) alır; aynı numara ikinci kez gelirse ilk sonuç döner.
- Saate bağlanacak işlevler (4. adım): `kulube.vitrin_kur`, `kulube.artirma_ac`, `kulube.artirma_kapat`, `kulube.hafta_karti_sure`, `kulube.meydan_kademe_ode`, `kulube.meydan_yariya`, `kulube.sponsor_kur`. Meydan maçının sonucu: `kulube.meydan_sonuc` (5. adımda maç bitince).
