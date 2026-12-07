-- Ultimate+ · Bakım 1 · D-1 (B-A-1): Ter beyanında "tekrar" türü kapatılır.
-- Yalnız public.ult_ter_beyan değişir: "tekrar" çağrısı {"ok":false,"error":"durdu"} döner ("kapali" değil: telefon "kapali" yanıtında Ultimate+'ı kapalı sayıyor, upRpc), deftere hiçbir şey yazmaz.
-- Diğer türler (tw, rv, gorev, gorevh) ve yetkiler aynen. Geri alma: tests/ultplus-bakim-tekrar-geri.sql
create or replace function public.ult_ter_beyan(p_tur text, p_k text) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; h private.ult_ter_hesap; n integer; kk text; ad text;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  -- Bakım 1 · D-1 (B-A-1): "tekrar" beyanı kapalı; kalıcı çözümde tekrar Ter'ini paketi açan sunucu yazar
  if p_tur='tekrar' then return jsonb_build_object('ok',false,'error','durdu'); end if;
  n:=case p_tur when 'tw' then 30 when 'rv' then 20 when 'tekrar' then 30 when 'gorev' then 15 when 'gorevh' then 40 end;
  if n is null or p_k is null or length(p_k)>80 or p_k ~ '[[:cntrl:]]' then return jsonb_build_object('ok',false,'error','bad'); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  if p_tur in ('tw','rv') then
    if p_k !~ '^[0-9a-f-]{36}$' or not exists(select 1 from public.matches m where m.id=p_k::uuid and m.team_id=g.t and m.state='bitti'
         and m.finished_at>=h.acilis_at and (coalesce(m.team_a,'[]'::jsonb) ? g.pl::text or coalesce(m.team_b,'[]'::jsonb) ? g.pl::text)) then
      return jsonb_build_object('ok',false,'error','mac'); end if;
    if p_tur='rv' and not exists(select 1 from private.ult_ozel o where o.team_id=g.t and o.k='rv|'||p_k) then return jsonb_build_object('ok',false,'error','mac'); end if;
  end if;
  -- AÇ-a: açılış haftasında sponsor yok, bugünkü haftalık görevler sürer (görev 15, hepsi 40; tavan dışı, telefondaki gibi).
  -- Yalnız sponsor hedefi seçilmemiş haftada; haftada en çok 6 görev ve 1 "hepsi". Anahtar sunucuda haftayla kurulur.
  if p_tur in ('gorev','gorevh') then
    if exists(select 1 from private.ult_sponsor_hafta x where x.team_id=g.t and x.hafta=private.ult_hafta()) then
      return jsonb_build_object('ok',false,'error','hafta'); end if;
    if p_tur='gorev' and (select count(*) from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='beyan' and x.k like 'gorev|'||private.ult_hafta()||'|%')>=6 then
      return jsonb_build_object('ok',false,'error','hafta'); end if;
    p_k:=private.ult_hafta()||case when p_tur='gorev' then '|'||p_k else '' end;
  end if;
  kk:=p_tur||'|'||p_k;
  if exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k=kk) then return jsonb_build_object('ok',false,'error','dup'); end if;
  ad:=case p_tur when 'tw' then 'Haftanın takımı' when 'rv' then 'Rövanş' when 'gorev' then 'Görev' when 'gorevh' then 'Bütün görevler' else 'Tekrar kart' end;
  perform private.ult_ter_yaz(g.t,g.pl,kk,'beyan',ad,n,false);
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'ter',n,'bak',h.bak);
end $f$;
