-- ============================================================
--  Campus — fase 2: respuestas tecleadas y entregas
-- ============================================================
--
--  Se ejecuta DESPUÉS de esquema.sql, igual: SQL Editor → Run.
--  Se puede volver a ejecutar sin romper nada.
--
--  · respuestas: una fila por alumno, sesión y pregunta. Se guarda
--    sola mientras el alumno escribe (js/campus-actividades.js).
--    Lleva también unos indicadores para el profesor: intentos de
--    pegar, veces que se fue a otra pestaña con esa pregunta abierta
--    y segundos escribiendo. No son pruebas de nada: son pistas.
--  · entregas: el alumno pulsa "Entregar" y la sesión queda cerrada.
--    A partir de ahí la base de datos NO le deja cambiar sus
--    respuestas. El profesor puede reabrirla (borrando la entrega).
-- ============================================================


create table if not exists public.respuestas (
  correo          text not null default public.mi_correo()
                    references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id   text not null references public.asignaturas (id) on delete cascade,
  sesion_id       text not null,
  pregunta        text not null,            -- "4", "17"… (o "2.4" si la sesión repite números)
  enunciado       text not null default '' check (length(enunciado) <= 2000),
  texto           text not null default '' check (length(texto) <= 6000),
  intentos_pegar  integer not null default 0 check (intentos_pegar >= 0),
  cambios_pestana integer not null default 0 check (cambios_pestana >= 0),
  segundos        integer not null default 0 check (segundos >= 0),
  actualizada     timestamptz not null default now(),
  primary key (correo, sesion_id, pregunta)
);

create table if not exists public.entregas (
  correo        text not null default public.mi_correo()
                  references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  sesion_id     text not null,
  entregada     timestamptz not null default now(),
  primary key (correo, sesion_id)
);

create index if not exists respuestas_sesion on public.respuestas (sesion_id);
create index if not exists entregas_sesion on public.entregas (sesion_id);

-- La hora de la última modificación la pone la base de datos, no el
-- navegador del alumno.
create or replace function public.respuestas_hora()
returns trigger language plpgsql
as $$ begin new.actualizada := now(); return new; end; $$;

drop trigger if exists respuestas_hora on public.respuestas;
create trigger respuestas_hora
  before insert or update on public.respuestas
  for each row execute function public.respuestas_hora();


-- ---------- Ayudantes ----------

create or replace function public.estoy_matriculado(asig text)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.matriculas
    where correo = public.mi_correo() and asignatura_id = asig
  )
$$;

create or replace function public.ya_entregada(sesion text)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.entregas
    where correo = public.mi_correo() and sesion_id = sesion
  )
$$;


-- ---------- Reglas RLS ----------

alter table public.respuestas enable row level security;
alter table public.entregas   enable row level security;

-- Respuestas: cada alumno ve las suyas; el profesor, todas.
drop policy if exists "leer respuestas" on public.respuestas;
create policy "leer respuestas" on public.respuestas
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

-- Escribir: solo las tuyas, de una asignatura que cursas y de una
-- sesión que todavía no has entregado.
drop policy if exists "escribir mis respuestas" on public.respuestas;
create policy "escribir mis respuestas" on public.respuestas
  for insert to authenticated
  with check (
    correo = public.mi_correo()
    and public.estoy_matriculado(asignatura_id)
    and not public.ya_entregada(sesion_id)
  );

drop policy if exists "cambiar mis respuestas" on public.respuestas;
create policy "cambiar mis respuestas" on public.respuestas
  for update to authenticated
  using (correo = public.mi_correo() and not public.ya_entregada(sesion_id))
  with check (
    correo = public.mi_correo()
    and public.estoy_matriculado(asignatura_id)
    and not public.ya_entregada(sesion_id)
  );

-- Entregas: el alumno entrega lo suyo; el profesor ve todas y puede
-- reabrir una (borrarla) para que el alumno corrija.
drop policy if exists "leer entregas" on public.entregas;
create policy "leer entregas" on public.entregas
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

drop policy if exists "entregar" on public.entregas;
create policy "entregar" on public.entregas
  for insert to authenticated
  with check (correo = public.mi_correo() and public.estoy_matriculado(asignatura_id));

drop policy if exists "reabrir" on public.entregas;
create policy "reabrir" on public.entregas
  for delete to authenticated
  using (public.soy_profesor());


-- ---------- Permisos para la web (Data API) ----------

grant select, insert, update on public.respuestas to authenticated;
grant select, insert, delete on public.entregas to authenticated;
grant select on public.respuestas, public.entregas to service_role;  -- copia semanal a Drive
grant execute on function public.estoy_matriculado(text), public.ya_entregada(text) to authenticated;
