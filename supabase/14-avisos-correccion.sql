-- ============================================================
--  Campus — 14: aviso si la corrección de la noche falla (07/12/2026)
-- ============================================================
--  · ia_ejecuciones: una fila por cada vez que corre la corrección
--    (supabase/correccion-ia.gs): cuántas corrigió, cuántas quedan y
--    por qué se paró (sin cupo, Gemini saturado, error…). El
--    escritorio del profesor avisa arriba del resumen si anoche no
--    corrió o si quedaron entregas sin corregir. SOLO el profesor.
--  · Permisos para que la copia semanal (copia-drive.gs) guarde
--    también ajustes, errores frecuentes, visitas y este registro.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  13-resumen-errores.sql. Se puede repetir sin romper nada.
-- ============================================================

create table if not exists public.ia_ejecuciones (
  id          bigint generated always as identity primary key,
  empezada    timestamptz not null default now(),
  terminada   timestamptz,
  corregidas  integer not null default 0,
  pendientes  integer not null default 0,
  peticiones  integer not null default 0,
  motivo      text not null default '' check (length(motivo) <= 300),
  error       text not null default '' check (length(error) <= 1000)
);

create index if not exists ia_ejecuciones_empezada on public.ia_ejecuciones (empezada desc);

alter table public.ia_ejecuciones enable row level security;

drop policy if exists "ia_ejecuciones: el profesor lee" on public.ia_ejecuciones;
create policy "ia_ejecuciones: el profesor lee" on public.ia_ejecuciones
  for select to authenticated
  using (public.soy_profesor());

grant select on public.ia_ejecuciones to authenticated;
grant select, insert, update, delete on public.ia_ejecuciones to service_role;

-- La copia semanal (copia-drive.gs) lee estas tablas con la clave secret.
grant select on public.ajustes, public.errores_unidad, public.profesor_visitas to service_role;
