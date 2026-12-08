-- Tahmin T1 · 8 Aralık kararları (Ö2, Ö3 A, Ö4 A, Ö5)
-- Temel: canlıdaki t2_tahmin + t2b_tahmin_kararlar sürümü. Sıra: T2 → T1 → T3.
-- Gerçek kupon, yorum, düello kaydı silinmez. Bu dosyanın kendisi bildirim göndermez
-- (yalnız önbellek temizlenir; hiçbir maç yeniden sonuçlandırılmaz).
--
-- Ö2:   ödeme, kuponda yazan iki haneli orandan (tutan seçimlerin yuvarlanmış çarpımı, 999 tavanı).
-- Ö3 A: oyuncu oranlarında ortalamaya çekme 3 maçtan 1 maça iner; 2+ gol ve 2+ asistte
--       oyuncunun kendi geçmişteki oranı (en az 3 maç varsa) yarı yarıya hesaba katılır.
-- Ö4 A: kuponu olan maç silinemez (takım silme hariç); uygulamadaki "Maçı sil" zaten arşivler.
-- Ö5:   sonuç düzeltilince "tuttu" denip kaybeden kupona tek satır bildirim; haftanın kralı
--       yeniden hesaplanır, değişirse düzeltme bildirimi.

-- ---------------------------------------------------------------- Ö3 A
create or replace function private.bet_prates(m matches)
 returns table(pid text, side text, v numeric, va numeric)
 language sql
 stable security definer
 set search_path to ''
as $function$
  with ap as (select x.key pid, coalesce((x.value->>'g')::int,0) g, coalesce((x.value->>'a')::int,0) a from public.matches mm, jsonb_each(coalesce(mm.stats,'{}'::jsonb)) x
     where mm.team_id=m.team_id and mm.state='bitti' and coalesce(mm.kind,'ic')<>'dis' and not coalesce(mm.archived,false) and jsonb_typeof(x.value)='object'),
   av as (select coalesce(sum(g)::numeric/nullif(count(*),0),0.85) pg, coalesce(sum(a)::numeric/nullif(count(*),0),0.4) pa from ap),
   r as (select ap.pid, (sum(g)+1*av.pg)/(count(*)+1) v, (sum(a)+1*av.pa)/(count(*)+1) va from ap, av group by ap.pid, av.pg, av.pa),
   t as (select jsonb_array_elements_text(coalesce(m.team_a,'[]'::jsonb)) pid, 'A' side union all select jsonb_array_elements_text(coalesce(m.team_b,'[]'::jsonb)), 'B')
  select t.pid, t.side, coalesce(r.v,(select 0.6*pg from av)), coalesce(r.va,(select 0.8*pa from av)) from t left join r on r.pid=t.pid $function$;

-- oyuncunun kendi geçmişi: kaç maç, 2+ gol ve 2+ asist yaptığı maçların oranı
create or replace function private.bet_phist(m matches)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(jsonb_object_agg(q.pid, jsonb_build_array(q.n, q.g2, q.a2)),'{}'::jsonb) from (
    select x.key pid, count(*)::int n,
      avg((coalesce((x.value->>'g')::int,0)>=2)::int)::numeric g2,
      avg((coalesce((x.value->>'a')::int,0)>=2)::int)::numeric a2
    from public.matches mm, jsonb_each(coalesce(mm.stats,'{}'::jsonb)) x
    where mm.team_id=m.team_id and mm.id<>m.id and mm.state='bitti' and coalesce(mm.kind,'ic')<>'dis'
      and not coalesce(mm.archived,false) and jsonb_typeof(x.value)='object'
    group by 1) q $function$;

create or replace function private.bet_pmarkets(m matches)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare la numeric; lb numeric; mu numeric; aa numeric; ab numeric; w2 numeric; wm numeric; wf numeric; r record; out jsonb:='[]'::jsonb; o jsonb; lp numeric; lap numeric; lo numeric; ro text;
  c5 numeric; c9 numeric; i int; p numeric; hs jsonb; h jsonb; pg2 numeric; pa2 numeric;
begin
  select x.la, x.lb into la, lb from private.bet_lambda(m) x; mu:=private.bet_mu(m); hs:=private.bet_phist(m);
  select coalesce(sum(v) filter (where side='A'),0), coalesce(sum(v) filter (where side='B'),0) into aa, ab from private.bet_prates(m);
  select sum(power(q.lp,2)), sum(power(q.lp+0.5*q.lap+0.4,2)), sum(power(1/(q.lp+0.5*q.lap+0.6),2)) into w2, wm, wf from (
    select coalesce(case when side='A' then v*la/nullif(aa,0) else v*lb/nullif(ab,0) end,0) lp, va*(case when side='A' then la else lb end)/mu lap from private.bet_prates(m)) q;
  for r in select * from private.bet_prates(m) loop
    lp:=coalesce(case when r.side='A' then r.v*la/nullif(aa,0) else r.v*lb/nullif(ab,0) end,0);
    lap:=r.va*(case when r.side='A' then la else lb end)/mu;
    lo:=case when r.side='A' then lb else la end;
    c5:=0; c9:=0; p:=exp(-lo);
    for i in 0..9 loop if i<=5 then c5:=c5+p; end if; c9:=c9+p; p:=p*lo/(i+1); end loop;
    ro:=private.bet_role(m,r.pid,r.side);
    -- 2+ gol / 2+ asist: en az 3 maçlık geçmiş varsa oyuncunun kendi oranı yarı yarıya
    pg2:=private.pois_ge(lp,2); pa2:=private.pois_ge(lap,2); h:=hs->r.pid;
    if h is not null and (h->>0)::int>=3 then
      pg2:=0.5*pg2+0.5*(h->>1)::numeric; pa2:=0.5*pa2+0.5*(h->>2)::numeric;
    end if;
    o:=case ro
      when 'KL' then jsonb_build_array(
        jsonb_build_object('k','kk5:'||r.pid,'l','5 ve altı gol yer','p',c5),
        jsonb_build_object('k','kk69:'||r.pid,'l','6–9 gol yer','p',c9-c5),
        jsonb_build_object('k','kk10:'||r.pid,'l','10+ gol yer','p',1-c9),
        jsonb_build_object('k','g1:'||r.pid,'l','Gol atar','p',private.pois_ge(lp,1)),
        jsonb_build_object('k','a1:'||r.pid,'l','Asist yapar','p',private.pois_ge(lap,1)))
      when 'DF' then jsonb_build_array(
        jsonb_build_object('k','g1:'||r.pid,'l','Gol atar','p',private.pois_ge(lp,1)),
        jsonb_build_object('k','g2:'||r.pid,'l','2+ gol','p',pg2),
        jsonb_build_object('k','a1:'||r.pid,'l','Asist yapar','p',private.pois_ge(lap,1)),
        jsonb_build_object('k','kk5:'||r.pid,'l','Takımı 5 ve altı gol yer','p',c5))
      when 'FV' then jsonb_build_array(
        jsonb_build_object('k','g2:'||r.pid,'l','2+ gol','p',pg2),
        jsonb_build_object('k','g3:'||r.pid,'l','3+ gol','p',private.pois_ge(lp,3)),
        jsonb_build_object('k','a1:'||r.pid,'l','Asist yapar','p',private.pois_ge(lap,1)),
        jsonb_build_object('k','g5:'||r.pid,'l','5+ gol','p',private.pois_ge(lp,5)),
        jsonb_build_object('k','top:'||r.pid,'l','Maçın golcüsü','p',0.9*power(lp,2)/nullif(w2,0)))
      else jsonb_build_array(
        jsonb_build_object('k','g2:'||r.pid,'l','2+ gol','p',pg2),
        jsonb_build_object('k','a1:'||r.pid,'l','Asist yapar','p',private.pois_ge(lap,1)),
        jsonb_build_object('k','a2:'||r.pid,'l','2+ asist','p',pa2),
        jsonb_build_object('k','ga3:'||r.pid,'l','3+ gol katkısı','p',private.pois_ge(lp+lap,3)),
        jsonb_build_object('k','g3:'||r.pid,'l','3+ gol','p',private.pois_ge(lp,3)))
      end;
    o:=o||jsonb_build_array(
      jsonb_build_object('k','motm:'||r.pid,'l','Maçın adamı','p',power(lp+0.5*lap+0.4,2)/nullif(wm,0)),
      jsonb_build_object('k','fiy:'||r.pid,'l','Fiyasko','p',0.85*power(1/(lp+0.5*lap+0.6),2)/nullif(wf,0)));
    out:=out||jsonb_build_object('p',r.pid,'side',r.side,'r',ro,'o',(select jsonb_agg(x) from jsonb_array_elements(o) x where coalesce((x->>'p')::numeric,0)>=0.02));
  end loop;
  return out;
end $function$;

-- ---------------------------------------------------------------- Ö4 A
-- Kuponu olan maç silinemez. Takım silme (private.delete_team) bu işlemde önce
-- backup.deleted_teams'e yedek yazar; o yedek aynı işlemde yazıldıysa silmeye izin verilir.
create or replace function private.tr_match_keep_bets()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  if exists(select 1 from private.coupons c where c.match_id=old.id)
     and not exists(select 1 from backup.deleted_teams d where d.id=old.team_id and age(d.xmin)=0) then
    raise exception 'Bu maçta tahmin var; silinemez, arşivle (tahminler iade edilir)' using errcode='P0001';
  end if;
  return old;
end $function$;

drop trigger if exists keep_bets on public.matches;
create trigger keep_bets before delete on public.matches for each row execute function private.tr_match_keep_bets();

-- ---------------------------------------------------------------- Ö2 + Ö5
create or replace function private.bet_settle(m matches)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare c record; pw uuid[]; s int; vk date; k record; z record; nm text; u uuid[]; tie boolean; tp jsonb;
begin
  -- Ö5: daha önce "tuttu" bildirimi gitmiş kuponlar
  select coalesce(array_agg(cp.id),'{}') into pw from private.coupons cp where cp.match_id=m.id and cp.status='kazandi' and cp.notified;
  update private.bets set status=private.bet_leg(market,sel,m) where match_id=m.id;
  for c in select cp.id, cp.stake,
      bool_or(b.status='kaybetti') l, bool_or(b.status='acik') o, bool_and(b.status='iade') i,
      exp(sum(ln(b.odds)) filter (where b.status='kazandi')) od
    from private.coupons cp join private.bets b on b.coupon_id=cp.id where cp.match_id=m.id group by cp.id, cp.stake loop
    if c.l then update private.coupons set status='kaybetti', payout=0, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    elsif c.o then update private.coupons set status='acik', payout=0, settled_at=null, season=null where id=c.id;
    elsif c.i then update private.coupons set status='iade', payout=stake, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    -- Ö2: kuponda yazan oran gibi iki haneye yuvarlanmış çarpım, 999 tavanı
    else update private.coupons set status='kazandi', payout=round(c.stake*least(999,round(coalesce(c.od,1),2)))::int, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    end if;
  end loop;
  -- Ö5: "tuttu" denip artık tutmayan kupona tek satır; yeniden tutarsa yine "tuttu" gider
  for c in select cp.id, cp.user_id, cp.player_id, cp.status from private.coupons cp where cp.id=any(pw) and cp.status<>'kazandi' loop
    if c.status<>'acik' and not private.bet_off(c.player_id) then
      begin perform private.push_send(array[c.user_id],'Tahmin sonucu düzeltildi',
        case when c.status='iade' then 'Maç sonucu düzeltildi; bu tahmin artık iade sayılıyor.' else 'Maç sonucu düzeltildi; bu tahmin artık tutmuyor.' end,
        private.team_url(m.team_id,'#iddia/kupon/'||c.id),'tahmin-'||c.id);
      exception when others then null; end;
    end if;
    update private.coupons set notified=false where id=c.id;
  end loop;
  for c in select cp.id, cp.user_id, cp.payout, cp.stake, cp.player_id from private.coupons cp where cp.match_id=m.id and cp.status='kazandi' and not cp.notified loop
    if not private.is_minor(c.player_id) then
      begin perform private.push_send(array[c.user_id],'Tahminin tuttu! 🎉','+'||(c.payout-c.stake)||' sikke kazandın. Toplam '||c.payout||' sikke hesabına geçti.',private.team_url(m.team_id,'#iddia/kupon/'||c.id),'tahmin-'||c.id);
      exception when others then null; end;
    end if;
    update private.coupons set notified=true where id=c.id;
  end loop;
  -- Ö5: bu maçın haftasında kral zaten ilan edildiyse yeniden hesapla
  vk:=private.bet_wk(m.date); s:=coalesce(m.season,private.bet_season(m.team_id));
  select * into k from private.bet_kral bk where bk.team_id=m.team_id and bk.wk=vk;
  if found and not exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id
      where c2.team_id=m.team_id and c2.status='acik' and private.bet_wk(m2.date)=vk) then
    select * into z from private.bet_wwins(m.team_id, s) ww where ww.wk=vk;
    if not found then
      -- artık kimse artıda bitirmiyor: kral kaydı kalkar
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
      -- yalnız kişi değiştiyse bildirim; sikke farkı sessizce düzelir
      if (z.pid||array_remove(z.co,z.pid)) @> (k.player_id||k.co) and (k.player_id||k.co) @> (z.pid||array_remove(z.co,z.pid)) then
        null;
      elsif vk >= (now() at time zone 'Europe/Istanbul')::date - 14 then
        u:=private.bet_adults(m.team_id); tie:=cardinality(array_remove(z.co,z.pid))>0;
        select string_agg(coalesce(p.name,'Biri'),' ve ' order by x.o) into nm
          from unnest(z.pid||array_remove(z.co,z.pid)) with ordinality x(id,o) left join public.players p on p.id=x.id;
        begin perform private.push_send(u,'Tahmin kralı düzeltildi 👑',
          'Maç sonucu düzeltildi. Haftanın tahmin '||case when tie then 'kralları: ' else 'kralı: ' end||nm||' (+'||z.net||' sikke).',
          private.team_url(m.team_id,'#iddia/kral'),'tkral-'||vk||'-d');
        exception when others then null; end;
      end if;
    end if;
  end if;
  begin perform private.bet_announce(m.team_id); exception when others then null; end;
end $function$;

-- yeni oranlar hemen görünsün (önbellek; veri değil)
delete from private.calc_cache where key like 'board:%';
