-- Bakım 1 · D-18 geri alma (07_destek_d18_20261208.sql): tetikleyici ve üç işlev kalkar. Yazılmış kadrolar olduğu gibi kalır.
begin;
drop trigger if exists ult_cm_destek on private.ult_cm;
drop function if exists private.ult_cm_destek_tetik();
drop function if exists private.ult_kadro_destek(integer,uuid,text,jsonb);
drop function if exists private.ult_destek_izin(integer,uuid);
commit;
