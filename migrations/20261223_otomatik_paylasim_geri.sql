-- 20261223_otomatik_paylasim.sql geri alma. Önce uygulamada otomatik kapatılır, .github/workflows/paylasim.yml durdurulur.
drop function if exists public.pv_oto_durum(), public.pv_oto_set(boolean), public.pv_oto_veri(int,boolean,text), public.pv_oto_sorun(int,text,text,timestamptz,text,text), public.pv_oto_al(int,text,text,uuid,timestamptz,text), public.pv_oto_yaz(int,text,text,text,text,text), public.pv_oto_anahtar(int,text,text,text);
create or replace function private.pv_bildir()
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare r record; m public.matches; alici uuid[]; hemen uuid[]; kisi uuid; tag text; ok boolean;
begin
  for r in select p.* from private.pv_plan p
      where p.sent_at is null and p.ts<=now() and p.ts>now()-case when p.kos='' then interval '1 hour' else interval '20 hours' end
        and (p.ts at time zone 'Europe/Istanbul')::date=(now() at time zone 'Europe/Istanbul')::date
        and not exists(select 1 from private.pv_ok o where o.team_id=p.team_id and o.anah=p.anah)
      order by p.ts loop
    ok:=true;
    if r.kos<>'' then
      select * into m from public.matches x where x.id=r.mid;
      if not found then ok:=false;
      elsif r.kos='kadro' then ok:=jsonb_array_length(coalesce(to_jsonb(m.team_a),'[]'))>0 and jsonb_array_length(coalesce(to_jsonb(m.team_b),'[]'))>0;
      elsif r.kos='skor' then ok:=m.state='bitti';
      elsif r.kos='sonuc' then ok:=m.state='bitti' and (m.vote_closed_at is not null or not coalesce(m.vote_on,false)) and (coalesce(m.season,2)<2 or coalesce(m.track,'{}'::jsonb)<>'{}'::jsonb);
      end if;
    end if;
    if not ok then continue; end if;
    select array_agg(distinct mb.user_id) into alici from private.members mb join private.pv_ekip e on e.team_id=mb.team_id and e.player_id=mb.player_id
      where mb.team_id=r.team_id and mb.status='onayli' and mb.user_id is not null;
    update private.pv_plan set sent_at=now() where team_id=r.team_id and anah=r.anah;
    if alici is null then continue; end if;
    tag:='paylas-'||left(md5(r.team_id||'|'||r.anah),12);
    if private.push_sessiz_an() then
      hemen:='{}';
      foreach kisi in array alici loop
        if exists(select 1 from private.push_prefs pp where pp.user_id=kisi and pp.quiet) then
          null; -- sessiz saatteki kişiye gitmez; sabaha da ertelenmez (ertesi gün paylaşım "Paylaşılmadı" sayılır)
        else hemen:=hemen||kisi; end if;
      end loop;
      alici:=hemen;
    end if;
    if cardinality(alici)>0 then perform private.push_send(alici,r.ad,coalesce(r.metin,'Paylaşım hazır'),'#paylas',tag); end if;
  end loop;
end $function$;
delete from vault.secrets where name like 'yelek_ig_%';
drop table if exists private.pv_oto, private.pv_oto_ayar;
drop function if exists private.pv_oto_iz(int), private.pv_oto_k();
-- 'paylasim' kovası boşsa panelden silinir
