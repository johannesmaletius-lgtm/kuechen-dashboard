-- Gemeinsame Einkaufsliste. Zugriff nur über die RPC-Funktionen mit geheimem Listen-Code.
create table if not exists public.einkauf_listen (
  code text primary key,
  created_at timestamptz not null default now()
);
create table if not exists public.einkauf_artikel (
  id uuid primary key default gen_random_uuid(),
  liste text not null references public.einkauf_listen(code) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  spec text not null default '' check (char_length(spec) <= 80),
  status text not null default 'needed' check (status in ('needed','recent')),
  vielleicht boolean not null default false,   -- "haben wir meistens, nochmal nachschauen"
  updated_at timestamptz not null default now()
);
create unique index if not exists einkauf_artikel_name on public.einkauf_artikel (liste, lower(name));
alter table public.einkauf_listen enable row level security;
alter table public.einkauf_artikel enable row level security;
-- Keine Policies: direkter Tabellenzugriff ist gesperrt, nur die Funktionen unten dürfen.

create or replace function public.einkauf_liste(p_code text)
returns table (id uuid, name text, spec text, status text, vielleicht boolean, updated_at timestamptz)
language sql security definer set search_path = public stable as $$
  select a.id, a.name, a.spec, a.status, a.vielleicht, a.updated_at from einkauf_artikel a
  where a.liste = p_code and exists (select 1 from einkauf_listen l where l.code = p_code)
  order by a.updated_at desc limit 500;
$$;

create or replace function public.einkauf_hinzu(p_code text, p_name text, p_spec text, p_vielleicht boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from einkauf_listen where code = p_code) then raise exception 'unbekannte Liste'; end if;
  insert into einkauf_artikel (liste, name, spec, vielleicht) values (p_code, trim(p_name), coalesce(p_spec, ''), coalesce(p_vielleicht, false))
  on conflict (liste, lower(name)) do update
    set vielleicht = case when einkauf_artikel.status = 'needed' and not einkauf_artikel.vielleicht then false else excluded.vielleicht end,
        status = 'needed', spec = case when excluded.spec <> '' then excluded.spec else einkauf_artikel.spec end, updated_at = now();
end $$;

create or replace function public.einkauf_status(p_code text, p_id uuid, p_status text)
returns void language sql security definer set search_path = public as $$
  update einkauf_artikel set status = p_status, vielleicht = false, updated_at = now() where id = p_id and liste = p_code;
$$;

create or replace function public.einkauf_spec(p_code text, p_id uuid, p_spec text)
returns void language sql security definer set search_path = public as $$
  update einkauf_artikel set spec = coalesce(p_spec, ''), updated_at = now() where id = p_id and liste = p_code;
$$;

create or replace function public.einkauf_loeschen(p_code text, p_id uuid)
returns void language sql security definer set search_path = public as $$
  delete from einkauf_artikel where id = p_id and liste = p_code;
$$;

revoke all on function public.einkauf_liste(text), public.einkauf_hinzu(text,text,text,boolean), public.einkauf_status(text,uuid,text),
  public.einkauf_spec(text,uuid,text), public.einkauf_loeschen(text,uuid) from public;
grant execute on function public.einkauf_liste(text), public.einkauf_hinzu(text,text,text,boolean), public.einkauf_status(text,uuid,text),
  public.einkauf_spec(text,uuid,text), public.einkauf_loeschen(text,uuid) to anon, authenticated;

-- Eure Liste anlegen (Code = langer Zufallswert, steht dann im Einladungslink):
-- insert into public.einkauf_listen (code) values (encode(gen_random_bytes(18), 'hex')) returning code;

-- ===== Erweiterung: drei Listen + Nachfragen an die Küche (bereits eingespielt) =====
-- alter table einkauf_artikel add column gruppe text default 'wg' check (gruppe in ('wg','nm','ja'));
-- Tabelle einkauf_fragen (von, gruppe, artikel uuid[], erledigt) und Funktionen
-- einkauf_frage, einkauf_fragen_offen, einkauf_frage_erledigt; einkauf_hinzu hat jetzt p_gruppe.

-- ===== Erweiterung Dezember 2026: wer hat's draufgesetzt + wie oft gekauft (eingespielt) =====
-- alter table einkauf_artikel add column von text not null default '' check (char_length(von) <= 30);
-- alter table einkauf_artikel add column anzahl integer not null default 0;
-- einkauf_liste liefert zusätzlich von, anzahl.
-- einkauf_hinzu(p_code, p_name, p_spec, p_vielleicht, p_gruppe, p_von default '') merkt sich, wer den Artikel draufgesetzt hat.
-- einkauf_status zählt anzahl hoch, wenn ein Artikel von 'needed' auf 'recent' (gekauft) wechselt.

-- ===== Kauf-Protokoll fürs Lernen (eingespielt) =====
-- Tabelle einkauf_kauflog (liste, gruppe, name, von, at), RLS an, keine Policies; Einträge älter als 1 Jahr werden gelöscht.
-- einkauf_status(p_code, p_id, p_status, p_von default ''): schreibt beim Abhaken (needed -> recent, nicht "vielleicht")
--   einen Eintrag; "Rückgängig" innerhalb von 2 Minuten löscht ihn wieder und zählt anzahl zurück.
-- einkauf_verlauf(p_code): Käufe der letzten 180 Tage (name, gruppe, von, at) für shared/lernen.js.

-- ===== Ausgaben teilen (eingespielt) =====
-- Tabelle einkauf_ausgaben (id uuid vom Handy, gruppe, art 'ausgabe'|'ausgleich', wer, betrag_cent, was, fuer text[], von, created_at), RLS an.
-- einkauf_ausgaben_liste(p_code), einkauf_ausgabe_neu(p_code, p_id, p_wer, p_betrag_cent, p_was, p_fuer, p_gruppe, p_art, p_von, p_zeit)
--   (gleiche id zweimal = einmal gespeichert), einkauf_ausgabe_loeschen(p_code, p_id).
