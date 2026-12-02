-- ============================================================
--  Campus — esquema de la base de datos (fase 1: entrar y ver
--  solo tus asignaturas)
-- ============================================================
--
--  Se pega entero en Supabase → SQL Editor → Run. Se puede volver
--  a ejecutar: todo va con "if not exists" / "or replace".
--
--  Idea general
--  ------------
--  · La web (apuntes, actividades interactivas) sigue en GitHub y
--    Cloudflare. Aquí solo vive lo que es de cada persona: quién
--    puede entrar, qué asignaturas cursa y, más adelante, sus
--    entregas y notas.
--  · Nadie se registra solo. El profesor carga antes la lista de
--    correos (tabla lista_clase). Si alguien que no está en la lista
--    pide un código, Supabase no le crea la cuenta (ver el trigger
--    del final).
--  · El correo es el usuario: el mismo de Classroom. El alumno entra
--    con un código de 6 dígitos que le llega a ese correo.
--  · Las reglas RLS hacen que cada uno lea solo lo suyo aunque toque
--    la dirección o la consola del navegador. La clave "anon" que va
--    en la web es pública a propósito: sin RLS no da acceso a nada.
--
--  OJO: este archivo está en un repositorio PÚBLICO. Aquí van tablas
--  y reglas, nunca datos de alumnos. Los correos se cargan desde el
--  panel de Supabase (Table Editor → Insert → Import CSV).
-- ============================================================


-- ---------- Tablas ----------

-- Grupos de clase (p. ej. "fpb1", "fpb2").
create table if not exists public.grupos (
  id     text primary key,
  nombre text not null
);

-- Asignaturas. El id tiene que ser el MISMO que en js/asignaturas.js
-- ('operaciones', 'instalaciones', 'proyecto'), porque la web filtra
-- sus tarjetas comparando esos ids.
create table if not exists public.asignaturas (
  id     text primary key,
  nombre text not null
);

-- Quién puede entrar. El correo siempre en minúsculas.
create table if not exists public.lista_clase (
  correo   text primary key check (correo = lower(correo)),
  nombre   text not null,
  rol      text not null default 'alumno' check (rol in ('alumno', 'profesor')),
  grupo_id text references public.grupos (id) on delete set null
);

-- Qué asignaturas cursa (o imparte) cada correo.
create table if not exists public.matriculas (
  correo        text not null references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  primary key (correo, asignatura_id)
);

insert into public.asignaturas (id, nombre) values
  ('operaciones',   'Operaciones auxiliares para la configuración y la explotación'),
  ('instalaciones', 'Instalación y mantenimiento de redes para transmisión de datos'),
  ('proyecto',      'Proyecto intermodular de aprendizaje colaborativo')
on conflict (id) do nothing;


-- ---------- Quién soy ----------

-- El correo de la sesión, sacado del token que firma Supabase (no de
-- nada que mande el navegador por su cuenta).
create or replace function public.mi_correo()
returns text language sql stable
as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

-- ¿La sesión es de un profesor? security definer para poder mirar
-- lista_clase sin chocar con sus propias reglas RLS.
create or replace function public.soy_profesor()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.lista_clase
    where correo = public.mi_correo() and rol = 'profesor'
  )
$$;


-- ---------- Reglas RLS ----------
-- Solo lectura desde la web. Escribir en estas tablas se hace desde el
-- panel de Supabase, que no pasa por RLS.

alter table public.grupos      enable row level security;
alter table public.asignaturas enable row level security;
alter table public.lista_clase enable row level security;
alter table public.matriculas  enable row level security;

drop policy if exists "leer mi ficha" on public.lista_clase;
create policy "leer mi ficha" on public.lista_clase
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

drop policy if exists "leer mis matriculas" on public.matriculas;
create policy "leer mis matriculas" on public.matriculas
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

drop policy if exists "leer mis asignaturas" on public.asignaturas;
create policy "leer mis asignaturas" on public.asignaturas
  for select to authenticated
  using (
    public.soy_profesor()
    or exists (
      select 1 from public.matriculas m
      where m.asignatura_id = asignaturas.id and m.correo = public.mi_correo()
    )
  );

drop policy if exists "leer mi grupo" on public.grupos;
create policy "leer mi grupo" on public.grupos
  for select to authenticated
  using (
    public.soy_profesor()
    or exists (
      select 1 from public.lista_clase l
      where l.grupo_id = grupos.id and l.correo = public.mi_correo()
    )
  );


-- ---------- Qué puede pedir la web (Data API) ----------
-- Los proyectos nuevos de Supabase ya no exponen las tablas a la web
-- automáticamente: hay que darle permiso a cada una. Solo lectura y
-- solo a quien ha entrado ("authenticated"); las reglas RLS de arriba
-- deciden además qué FILAS ve cada uno. "anon" (sin entrar) no lee nada.

grant usage on schema public to anon, authenticated;
grant select on public.grupos, public.asignaturas, public.lista_clase, public.matriculas to authenticated;
grant execute on function public.mi_correo(), public.soy_profesor() to authenticated;
-- La copia semanal a Drive (copia-drive.gs) lee con la clave secret: solo lectura.
grant usage on schema public to service_role;
grant select on public.grupos, public.asignaturas, public.lista_clase, public.matriculas to service_role;


-- ---------- Solo entra quien está en la lista ----------
-- Se ejecuta cuando Supabase va a crear una cuenta nueva (la primera
-- vez que un correo pide código). Si el correo no está en lista_clase,
-- la creación falla y no llega ningún código.

create or replace function public.solo_lista_clase()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.lista_clase where correo = lower(new.email)) then
    raise exception 'Este correo no está en la lista de clase';
  end if;
  return new;
end;
$$;

drop trigger if exists solo_lista_clase on auth.users;
create trigger solo_lista_clase
  before insert on auth.users
  for each row execute function public.solo_lista_clase();


-- ---------- Que el proyecto no se duerma ----------
-- Supabase pausa los proyectos gratuitos tras una semana sin
-- actividad. La GitHub Action .github/workflows/supabase-despierto.yml
-- llama a esta función los lunes y los viernes.

create or replace function public.ping()
returns timestamptz language sql stable
as $$ select now() $$;

grant execute on function public.ping() to anon;
