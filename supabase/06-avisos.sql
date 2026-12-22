-- ============================================================
--  Campus — 06: avisos y post-it (03/12/2026)
-- ============================================================
--  El profesor pone un aviso en avisos.html (examen o aviso normal).
--  Al alumno le sale como un post-it que tapa la pantalla hasta que
--  pulsa «Vale», con la cuenta atrás hasta ese día. Después, en la
--  portada, sigue pegado en pequeño hasta que pasa el día.
--
--  · avisos: lo que pone el profesor. Asignatura y grupo vacíos =
--    para todos. «dia» es el día del examen o del aviso: el post-it
--    deja de salir cuando ese día ha pasado. «desde» = a partir de
--    qué día sale (para dejarlo preparado).
--  · avisos_vistos: quién ha pulsado «Vale» y cuándo. El profesor
--    lo ve («lo han visto 7 de 9»).
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  esquema.sql y 02-respuestas.sql. Se puede repetir sin romper nada.
--  Repo público: aquí solo tablas y reglas, nunca datos.
-- ============================================================

create table if not exists public.avisos (
  id            bigint generated always as identity primary key,
  tipo          text not null default 'aviso' check (tipo in ('examen', 'aviso')),
  asignatura_id text references public.asignaturas (id) on delete cascade,
  grupo_id      text references public.grupos (id) on delete cascade,
  titulo        text not null check (length(titulo) between 1 and 120),
  texto         text not null default '' check (length(texto) <= 600),
  dia           date not null,
  desde         date not null default current_date,
  creado        timestamptz not null default now()
);

create table if not exists public.avisos_vistos (
  correo   text not null default public.mi_correo()
             references public.lista_clase (correo) on delete cascade on update cascade,
  aviso_id bigint not null references public.avisos (id) on delete cascade,
  visto    timestamptz not null default now(),
  primary key (correo, aviso_id)
);

create index if not exists avisos_dia on public.avisos (dia);
create index if not exists avisos_vistos_aviso on public.avisos_vistos (aviso_id);


-- ---------- Ayudante: mi grupo ----------
create or replace function public.mi_grupo()
returns text language sql stable security definer set search_path = public
as $$ select grupo_id from public.lista_clase where correo = public.mi_correo() $$;


-- ---------- Reglas RLS ----------
alter table public.avisos        enable row level security;
alter table public.avisos_vistos enable row level security;

-- El alumno ve los avisos de sus asignaturas y de su grupo (o los
-- que son para todos), y solo desde el día «desde». El profesor, todos.
drop policy if exists "avisos: leer" on public.avisos;
create policy "avisos: leer" on public.avisos
  for select to authenticated
  using (
    public.soy_profesor()
    or (
      desde <= current_date
      and (asignatura_id is null or public.estoy_matriculado(asignatura_id))
      and (grupo_id is null or grupo_id = public.mi_grupo())
    )
  );

drop policy if exists "avisos: los pone el profesor" on public.avisos;
create policy "avisos: los pone el profesor" on public.avisos
  for all to authenticated
  using (public.soy_profesor())
  with check (public.soy_profesor());

-- Vistos: cada uno apunta y lee los suyos; el profesor lee todos.
drop policy if exists "vistos: leer" on public.avisos_vistos;
create policy "vistos: leer" on public.avisos_vistos
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

drop policy if exists "vistos: apuntar el mio" on public.avisos_vistos;
create policy "vistos: apuntar el mio" on public.avisos_vistos
  for insert to authenticated
  with check (correo = public.mi_correo());


-- ---------- Permisos para la web (Data API) ----------
grant select, insert, update, delete on public.avisos to authenticated;
grant select, insert on public.avisos_vistos to authenticated;
grant execute on function public.mi_grupo() to authenticated;
grant select on public.avisos, public.avisos_vistos to service_role;  -- copia semanal a Drive
