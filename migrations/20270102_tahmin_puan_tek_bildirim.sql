-- Tahmin: "Hepsi" sıralaması haftalık puanla, tutan tahminler kişi başı tek bildirim (2 Ocak 2027, Mihraç: A ve A)
-- Önce bu göç, sonra uygulama. Uygulama puan gelmezse net sikkeyle sıralar; eski uygulama 'puan' alanını yok sayar.
-- Geri alma: 20270102_tahmin_puan_tek_bildirim_geri.sql

CREATE OR REPLACE FUNCTION private.bet_puan(t integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  -- Tahmin "Hepsi" sıralaması (2 Ocak 2027): her hafta net kazanca göre 1. 5, 2. 3, 3. 2, tahmin yapan diğer herkes 1 puan.
  -- Açık tahmini kalan hafta sayılmaz; eşit kazananlar aynı sırayı ve puanı alır.
  with w as (
    select c.player_id p, private.bet_wk(m.date) wk, sum(c.payout-c.stake) net
    from private.coupons c join public.matches m on m.id=c.match_id
    where c.team_id=t and c.status in ('kazandi','kaybetti') and not private.is_minor(c.player_id)
    group by 1,2),
  r as (
    select w.p, rank() over (partition by w.wk order by w.net desc) s from w
    where not exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id
      where c2.team_id=t and c2.status='acik' and private.bet_wk(m2.date)=w.wk))
  select coalesce(jsonb_agg(jsonb_build_object('p',q.p,'pu',q.pu,'h',q.h)),'[]'::jsonb)
  from (select r.p, sum(case r.s when 1 then 5 when 2 then 3 when 3 then 2 else 1 end)::int pu, count(*)::int h from r group by r.p) q
$function$;

revoke all on function private.bet_puan(integer) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.bet_table(p_season integer DEFAULT NULL::integer, p_week date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); s int; wk date; st text; k text; d jsonb;
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  s:=coalesce(p_season,private.bet_season(t));
  wk:=coalesce(private.bet_wk(p_week),private.bet_wk((now() at time zone 'Europe/Istanbul')::date));
  -- girdiler: maçlar/ayarlar (takım sürümü), tahminler, oylar, üyeler, içinde bulunulan hafta; güvenlik için 10 dakikada bir yeniden hesaplanır
  st:=md5(concat_ws('|',
    (select rev from private.team_rev where team_id=t),
    (select md5(coalesce(string_agg(c.id::text||c.status||coalesce(c.payout,0)||c.stake||c.player_id,',' order by c.id),'')) from private.coupons c where c.team_id=t),
    (select count(*)||':'||coalesce(max(v.at)::text,'') from private.match_votes v join public.matches m on m.id=v.match_id where m.team_id=t),
    (select md5(coalesce(string_agg(mm.player_id::text,',' order by mm.player_id),'')) from private.members mm where mm.team_id=t and mm.status='onayli' and mm.player_id is not null),
    private.bet_wk((now() at time zone 'Europe/Istanbul')::date), private.bet_season(t), floor(extract(epoch from now())/600)));
  k:='tbl:'||s||':'||wk;
  d:=private.calc_get(t,k,st);
  if d is null then d:=private.bet_table_calc(t,s,wk); perform private.calc_put(t,k,st,d); end if;
  -- Hepsi sıralaması puanı önbelleğe girmez, her çağrıda hesaplanır
  return d||jsonb_build_object('puan',private.bet_puan(t));
end $function$
;

CREATE OR REPLACE FUNCTION private.bet_settle(m matches)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; pw uuid[]; s int; vk date; k record; z record; nm text; u uuid[]; tie boolean; tp jsonb;
begin
  select coalesce(array_agg(cp.id),'{}') into pw from private.coupons cp where cp.match_id=m.id and cp.status='kazandi' and cp.notified;
  update private.bets bb set status=case when cp.void_at is not null then 'iade' else private.bet_leg(bb.market,bb.sel,m) end
    from private.coupons cp where cp.id=bb.coupon_id and bb.match_id=m.id;
  for c in select cp.id, cp.stake,
      bool_or(b.status='kaybetti') l, bool_or(b.status='acik') o, bool_and(b.status='iade') i,
      exp(sum(ln(b.odds)) filter (where b.status='kazandi')) od
    from private.coupons cp join private.bets b on b.coupon_id=cp.id where cp.match_id=m.id group by cp.id, cp.stake loop
    if c.l then update private.coupons set status='kaybetti', payout=0, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    elsif c.o then update private.coupons set status='acik', payout=0, settled_at=null, season=null where id=c.id;
    elsif c.i then update private.coupons set status='iade', payout=stake, settled_at=coalesce(settled_at,now()), season=coalesce(m.season,season,private.bet_season(m.team_id)) where id=c.id;
    else update private.coupons set status='kazandi', payout=round(c.stake*least(999,round(coalesce(c.od,1),2)))::int, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    end if;
  end loop;
  for c in select cp.id, cp.user_id, cp.player_id, cp.status from private.coupons cp where cp.id=any(pw) and cp.status<>'kazandi' loop
    if c.status<>'acik' and not private.bet_off(c.player_id) then
      begin perform private.push_send(array[c.user_id],'Tahmin sonucu düzeltildi',
        case when c.status='iade' then 'Maç sonucu düzeltildi; bu tahmin artık iade sayılıyor.' else 'Maç sonucu düzeltildi; bu tahmin artık tutmuyor.' end,
        private.team_url(m.team_id,'#iddia/kupon/'||c.id),'tahmin-'||c.id);
      exception when others then null; end;
    end if;
    update private.coupons set notified=false where id=c.id;
  end loop;
  -- tutan tahminler kişi başı tek bildirim (2 Ocak 2027): tek kuponda eski metin, birden çoksa toplam
  for c in select cp.user_id, cp.player_id, count(*)::int n, sum(cp.payout-cp.stake) kz, sum(cp.payout) top, (array_agg(cp.id order by cp.created_at, cp.id))[1] ilk
      from private.coupons cp where cp.match_id=m.id and cp.status='kazandi' and not cp.notified group by cp.user_id, cp.player_id loop
    if not private.is_minor(c.player_id) then
      begin
        if c.n=1 then
          perform private.push_send(array[c.user_id],'Tahminin tuttu! 🎉','+'||private.sikke_fmt(c.kz)||' sikke kazandın. Toplam '||private.sikke_fmt(c.top)||' sikke hesabına geçti.',private.team_url(m.team_id,'#iddia/kupon/'||c.ilk),'tahmin-'||c.ilk);
        else
          perform private.push_send(array[c.user_id],c.n||' tahminin tuttu 🎉','+'||private.sikke_fmt(c.kz)||' sikke kazandın.',private.team_url(m.team_id,'#iddia/kupon'),'tahmin-m-'||m.id);
        end if;
      exception when others then null; end;
    end if;
  end loop;
  update private.coupons set notified=true where match_id=m.id and status='kazandi' and not notified;
  vk:=private.bet_wk(m.date); s:=coalesce(m.season,private.bet_season(m.team_id));
  select * into k from private.bet_kral bk where bk.team_id=m.team_id and bk.wk=vk;
  if found and not exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id
      where c2.team_id=m.team_id and c2.status='acik' and private.bet_wk(m2.date)=vk) then
    select * into z from private.bet_wwins(m.team_id, s) ww where ww.wk=vk;
    if not found then
      delete from private.bet_kral bk where bk.team_id=m.team_id and bk.wk=vk;
      if vk >= (now() at time zone 'Europe/Istanbul')::date - 14 then
        begin perform private.push_send(private.bet_adults(m.team_id),'Tahmin kralı düzeltildi',
          'Maç sonucu düzeltildi; bu hafta artıda bitiren olmadığı için tahmin kralı çıkmadı.',
          private.team_url(m.team_id,'#iddia/kral'),'tkral-'||vk||'-d');
        exception when others then null; end;
      end if;
    elsif z.pid<>k.player_id or z.net<>k.net or array_remove(z.co,z.pid)::uuid[] is distinct from k.co then
      tp:=private.bet_wtop(m.team_id, vk);
      update private.bet_kral bk set player_id=z.pid, net=z.net, top=tp, co=array_remove(z.co,z.pid) where bk.team_id=m.team_id and bk.wk=vk;
      if (z.pid||array_remove(z.co,z.pid)) @> (k.player_id||k.co) and (k.player_id||k.co) @> (z.pid||array_remove(z.co,z.pid)) then
        null;
      elsif vk >= (now() at time zone 'Europe/Istanbul')::date - 14 then
        u:=private.bet_adults(m.team_id); tie:=cardinality(array_remove(z.co,z.pid))>0;
        select private.liste_ve(array_agg(coalesce(p.name,'Biri') order by x.o)) into nm
          from unnest(z.pid||array_remove(z.co,z.pid)) with ordinality x(id,o) left join public.players p on p.id=x.id;
        begin perform private.push_send(u,'Tahmin kralı düzeltildi 👑',
          'Maç sonucu düzeltildi. Haftanın tahmin '||case when tie then 'kralları: ' else 'kralı: ' end||nm||' (+'||private.sikke_fmt(z.net)||' sikke).',
          private.team_url(m.team_id,'#iddia/kral'),'tkral-'||vk||'-d');
        exception when others then null; end;
      end if;
    end if;
  end if;
  begin perform private.bet_announce(m.team_id); exception when others then null; end;
end $function$
;
