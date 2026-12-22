-- ============================================================
--  Campus — 04: ajustes que cambia el profesor (03/12/2026)
-- ============================================================
--  De momento, uno: el fondo de la pantalla de entrar.
--    clave = 'fondo_entrada'
--    valor = 'auto' | 'red' | 'navidad' | 'liso'
--      auto    → Navidad del 15/12 al 06/01; la red neón el resto.
--      red     → la red de nodos neón (lima y cian).
--      navidad → árbol de neón y nieve; el título dice «Feliz Navidad».
--      liso    → negro, sin animación.
--
--  Cómo cambiarlo: Supabase → Table Editor → ajustes → fila
--  fondo_entrada → columna valor.
--
--  Sin esta tabla la web funciona igual (usa «auto»). Ejecutarlo una
--  vez en Supabase → SQL Editor. Se puede repetir sin romper nada.
--
--  Lo lee cualquiera (también sin entrar), porque la entrada se pinta
--  antes de saber quién es: no guardar aquí nada privado.
-- ============================================================

create table if not exists public.ajustes (
  clave text primary key,
  valor text not null,
  cambiado timestamptz not null default now()
);

alter table public.ajustes enable row level security;

drop policy if exists "ajustes: leer todos" on public.ajustes;
create policy "ajustes: leer todos" on public.ajustes
  for select using (true);

drop policy if exists "ajustes: cambia el profesor" on public.ajustes;
create policy "ajustes: cambia el profesor" on public.ajustes
  for all to authenticated
  using (public.soy_profesor())
  with check (public.soy_profesor());

grant select on public.ajustes to anon, authenticated;
grant insert, update, delete on public.ajustes to authenticated;

insert into public.ajustes (clave, valor)
values ('fondo_entrada', 'auto')
on conflict (clave) do nothing;
