-- Bakım 1 · D-2 (B-A-2): 30 Kasım – 6 Aralık haftasının (2026-49) Meydan Kralı onur kaydı, elle.
-- Sunucu yolu (ult-skor, mk) bu haftayı yazamadı: oyuncu listesi okuması 403 aldı. Telefonlar haftayı işledi
-- (taç, Kral kartı, paket ve Ter telefonda verildi); eksik olan yalnız sunucudaki onur kaydı (Şampiyonlar Duvarı, taç).
-- Sıra, telefonların ve sunucunun aynı Meydan hesabıyla bulduğu sıradır (1. 58 puan). O hafta Ultimate+ kapalıydı:
-- Ter yazılmaz; bu yüzden Ultimate+ tetikleyicisi yalnız bu ekleme için kapatılır ve hemen açılır.
-- Bir kez çalışır: kayıt varsa hiçbir şey yapmaz. Geri alma: delete from private.ult_onur where team_id=1 and k='mk|2026-49';
begin;
alter table private.ult_onur disable trigger ult_plus_ter;
insert into private.ult_onur(team_id,k,p,bilgi,created_at)
select 1,'mk|2026-49','ff3134ea-70ec-42bc-ba83-590365014168'::uuid,
       jsonb_build_object('sz',1,'puan',58,'uc',jsonb_build_array('ff3134ea-70ec-42bc-ba83-590365014168','3e705ffe-3767-4fb9-b4d1-8fc8295bc79e','a474cab0-a75b-4840-b73f-061904c90e8d'),'elle',true),
       '2026-12-07 12:00:00+03'::timestamptz
where exists(select 1 from public.players p where p.id='ff3134ea-70ec-42bc-ba83-590365014168' and p.team_id=1)
  and not exists(select 1 from private.ult_onur o where o.team_id=1 and o.k='mk|2026-49');
alter table private.ult_onur enable trigger ult_plus_ter;
commit;
