-- Bakım 1a · G-1 yazımının geri alınması: yedekteki satırları geri koyar (yazımdan sonraki oyuncu değişiklikleri de geri gider; yalnız acil durumda).
begin;
update private.ult_state s set data=b.data, updated_at=clock_timestamp() from private.ult_g1_yedek b where s.team_id=b.team_id and s.player_id=b.player_id;
drop table private.ult_g1_yedek;
commit;
