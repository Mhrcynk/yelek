-- Ana Uygulama A3 · Ö10 (8 Aralık 2026): Altın Top artıkları
-- Canlıya UYGULANMADI. Kontrol Merkezi kullanıcı onayıyla uygular.
--
-- Uygulamada Altın Top ekranı yoktu; oy verisi her açılışta boşuna çekiliyordu (bu dalda kaldırıldı).
-- Sunucuda yalnız oy verme işlevi kaldırılır. public.season_votes tablosu (0 satır) KALIR:
-- private.delete_team ve public.backup_export bu tabloya bakıyor. Tablo, bu iki işlev
-- güncellendikten sonra ayrı bir işte silinebilir (A6 takım silme işiyle birlikte düşünülmeli).
-- Eski sürümü açık telefonlar season_votes tablosunu okumaya devam edebilir; tablo durduğu için hata olmaz.

drop function if exists public.season_vote(integer, uuid, uuid);
