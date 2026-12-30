-- 30 Aralık 2026 (Mihraç): kadrolar açıklanınca soyunma odası sıfırlanır.
-- Önce: yalnız başka maçların mesajları siliniyordu; aynı maçın kadrosu geri alınıp yeniden açıklanınca eski sohbet duruyordu.
-- Sonra: kayit -> takim geçişinde bu maçın odası da boşalır. Biten maç yeniden açılırsa (bitti -> takim) sohbet kalır.
-- Kadro sonradan değişirse sohbet kalır; oyuncu hangi takımdaysa o odadadır (room_side). Misafirken kadroya giren
-- oyuncunun misafir kaydı silinir; yoksa rakip odanın bildirimleri ona gitmeye devam ederdi.
create or replace function private.tr_room_clean()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  if new.state='takim' and old.state is distinct from 'takim' then
    delete from private.room_msgs where team_id=new.team_id and (match_id<>new.id or old.state='kayit');
    delete from private.room_state where team_id=new.team_id and (match_id<>new.id or old.state='kayit');
    if old.state='kayit' then
      delete from private.room_guests where match_id=new.id;
      delete from private.room_typing where match_id=new.id;
    end if;
    if not exists(select 1 from private.room_msgs where match_id=new.id and kind='sys' and body='Kadrolar açıklandı · oda açıldı') then
      insert into private.room_msgs(team_id,match_id,side,kind,body) values(new.team_id,new.id,'A','sys','Kadrolar açıklandı · oda açıldı'),(new.team_id,new.id,'B','sys','Kadrolar açıklandı · oda açıldı');
    end if;
  end if;
  if new.state='takim' then
    delete from private.room_guests g where g.match_id=new.id
      and (coalesce(new.team_a,'[]'::jsonb) ? g.player_id::text or coalesce(new.team_b,'[]'::jsonb) ? g.player_id::text);
  end if;
  return new;
end $function$;

drop trigger if exists room_clean on public.matches;
create trigger room_clean after update of state, team_a, team_b on public.matches
  for each row execute function private.tr_room_clean();
