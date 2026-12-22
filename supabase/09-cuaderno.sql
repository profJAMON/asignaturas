-- ============================================================
--  Campus — 09: cuaderno de notas del profesor (03/12/2026)
-- ============================================================
--  cuaderno.html (solo profesor) calcula, por asignatura y grupo:
--    nota de unidad = examen × % + trabajos × (100 − %)
--    trabajos = media de las sesiones de la unidad que cuentan
--    evaluación = media de las unidades con su peso; GestIB redondeada
--  Reglas de entrega (Carles, 03/12/2026): a tiempo hasta las 23:59
--  del día de la sesión → su nota; tarde, hasta el día del examen →
--  como mucho un 5; después, o sin entregar → 0. Una sesión que no ha
--  entregado nadie del grupo no cuenta.
--
--  · cuaderno_ajustes: el % del examen, el peso de cada unidad y en
--    qué evaluación va, por asignatura y grupo (un JSON).
--  · examenes: día y unidades que entran (uno puede ser de 2 unidades).
--  · examen_notas: la nota de cada alumno en cada examen.
--  · unidad_alumno: lo que el profesor PUBLICA al alumno de cada
--    unidad: sus trabajos y el % del examen (para que vea qué nota
--    necesita) y, cuando está cerrada, la nota de la unidad. La de
--    evaluación no se publica nunca.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  08-notas.sql. Se puede repetir sin romper nada.
-- ============================================================

create table if not exists public.cuaderno_ajustes (
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  grupo_id      text not null default '',
  datos         jsonb not null default '{}'::jsonb,
  cambiado      timestamptz not null default now(),
  primary key (asignatura_id, grupo_id)
);

create table if not exists public.examenes (
  id            bigint generated always as identity primary key,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  grupo_id      text not null default '',
  unidades      text[] not null check (cardinality(unidades) between 1 and 6),
  dia           date not null,
  creado        timestamptz not null default now()
);

create table if not exists public.examen_notas (
  examen_id bigint not null references public.examenes (id) on delete cascade,
  correo    text not null references public.lista_clase (correo) on delete cascade on update cascade,
  nota      numeric(4, 2) check (nota is null or (nota >= 0 and nota <= 10)),
  primary key (examen_id, correo)
);

create table if not exists public.unidad_alumno (
  correo        text not null references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  unidad_id     text not null,
  trabajos      numeric(4, 2) check (trabajos is null or (trabajos >= 0 and trabajos <= 10)),
  peso_examen   integer not null default 60 check (peso_examen between 0 and 100),
  nota          numeric(4, 2) check (nota is null or (nota >= 0 and nota <= 10)),
  publicada_en  timestamptz not null default now(),
  primary key (correo, asignatura_id, unidad_id)
);


-- ---------- Reglas RLS: todo del profesor; el alumno solo lee lo suyo publicado ----------
alter table public.cuaderno_ajustes enable row level security;
alter table public.examenes         enable row level security;
alter table public.examen_notas     enable row level security;
alter table public.unidad_alumno    enable row level security;

drop policy if exists "cuaderno: profesor" on public.cuaderno_ajustes;
create policy "cuaderno: profesor" on public.cuaderno_ajustes
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());

drop policy if exists "examenes: profesor" on public.examenes;
create policy "examenes: profesor" on public.examenes
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());

drop policy if exists "examen_notas: profesor" on public.examen_notas;
create policy "examen_notas: profesor" on public.examen_notas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());

drop policy if exists "unidad_alumno: profesor" on public.unidad_alumno;
create policy "unidad_alumno: profesor" on public.unidad_alumno
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());

drop policy if exists "unidad_alumno: el alumno lo suyo" on public.unidad_alumno;
create policy "unidad_alumno: el alumno lo suyo" on public.unidad_alumno
  for select to authenticated using (correo = public.mi_correo());


-- ---------- Permisos para la web (Data API) ----------
grant select, insert, update, delete on public.cuaderno_ajustes, public.examenes, public.examen_notas, public.unidad_alumno to authenticated;
grant select on public.cuaderno_ajustes, public.examenes, public.examen_notas, public.unidad_alumno to service_role;  -- copia a Drive
