-- ============================================================
--  Campus — 15: «Hoy damos esta sesión» (08/12/2026)
-- ============================================================
--  El profesor marca, desde la propia sesión, que HOY la da con un
--  grupo. La web recoloca a partir de ahí las fechas previstas de ese
--  grupo (las sesiones siguientes se corren los mismos días de clase);
--  los exámenes no se mueven. Lo hace js/ritmo.js en el navegador:
--  aquí solo se guardan las marcas.
--
--    asignatura = 'operaciones' | 'instalaciones' | 'proyecto'
--    grupo      = '1r' | '2n' (Instalaciones) | 'unico' (las otras)
--    sesion_id  = id de la sesión (el ?id= de tema.html)
--    fecha      = el día que se dio
--
--  «Deshacer» borra la última marca. Para volver a las fechas del
--  archivo de datos: borrar todas las filas de ese grupo.
--
--  Lo lee cualquiera (también sin entrar): todos ven el mismo
--  calendario. No guarda nada privado. Se puede repetir sin romper nada.
-- ============================================================

create table if not exists public.ritmo (
  id bigint generated always as identity primary key,
  asignatura text not null,
  grupo text not null default 'unico',
  sesion_id text not null,
  fecha date not null,
  creado timestamptz not null default now()
);

create index if not exists ritmo_orden on public.ritmo (asignatura, grupo, creado);

alter table public.ritmo enable row level security;

drop policy if exists "ritmo: leer todos" on public.ritmo;
create policy "ritmo: leer todos" on public.ritmo
  for select using (true);

drop policy if exists "ritmo: cambia el profesor" on public.ritmo;
create policy "ritmo: cambia el profesor" on public.ritmo
  for all to authenticated
  using (public.soy_profesor())
  with check (public.soy_profesor());

grant select on public.ritmo to anon, authenticated;
grant insert, delete on public.ritmo to authenticated;
