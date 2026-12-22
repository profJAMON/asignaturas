-- ============================================================
--  Campus — 08: notas por actividad y comentarios (03/12/2026)
-- ============================================================
--  El profesor corrige en revisar.html (una sesión → cada alumno):
--  nota de 0 a 10, un comentario general y, si quiere, un comentario
--  en cada pregunta. El alumno NO ve nada hasta que el profesor la
--  envía (enviada = true). Nunca hay medias: cada actividad, su nota.
--  El alumno las ve en «Tu panel» (panel.html).
--
--  · notas: una fila por alumno y sesión.
--  · comentarios: una fila por alumno, sesión y pregunta. Se ven solo
--    si la nota de esa sesión está enviada.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  02-respuestas.sql. Se puede repetir sin romper nada.
-- ============================================================

create table if not exists public.notas (
  correo        text not null references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  sesion_id     text not null,
  nota          numeric(4, 2) check (nota is null or (nota >= 0 and nota <= 10)),
  comentario    text not null default '' check (length(comentario) <= 1000),
  enviada       boolean not null default false,
  enviada_en    timestamptz,
  cambiada      timestamptz not null default now(),
  primary key (correo, sesion_id)
);

create table if not exists public.comentarios (
  correo    text not null references public.lista_clase (correo) on delete cascade on update cascade,
  sesion_id text not null,
  pregunta  text not null,
  texto     text not null default '' check (length(texto) <= 1000),
  cambiado  timestamptz not null default now(),
  primary key (correo, sesion_id, pregunta)
);

create index if not exists notas_sesion on public.notas (sesion_id);

-- La hora de envío la pone la base de datos la primera vez que se envía.
create or replace function public.notas_envio()
returns trigger language plpgsql
as $$
begin
  new.cambiada := now();
  if new.enviada and new.enviada_en is null then new.enviada_en := now(); end if;
  if not new.enviada then new.enviada_en := null; end if;
  return new;
end;
$$;

drop trigger if exists notas_envio on public.notas;
create trigger notas_envio
  before insert or update on public.notas
  for each row execute function public.notas_envio();


-- ---------- Reglas RLS ----------
alter table public.notas       enable row level security;
alter table public.comentarios enable row level security;

drop policy if exists "notas: el profesor todo" on public.notas;
create policy "notas: el profesor todo" on public.notas
  for all to authenticated
  using (public.soy_profesor()) with check (public.soy_profesor());

drop policy if exists "notas: el alumno las enviadas" on public.notas;
create policy "notas: el alumno las enviadas" on public.notas
  for select to authenticated
  using (correo = public.mi_correo() and enviada);

drop policy if exists "comentarios: el profesor todo" on public.comentarios;
create policy "comentarios: el profesor todo" on public.comentarios
  for all to authenticated
  using (public.soy_profesor()) with check (public.soy_profesor());

drop policy if exists "comentarios: el alumno, si está enviada" on public.comentarios;
create policy "comentarios: el alumno, si está enviada" on public.comentarios
  for select to authenticated
  using (
    correo = public.mi_correo()
    and exists (
      select 1 from public.notas n
      where n.correo = comentarios.correo and n.sesion_id = comentarios.sesion_id and n.enviada
    )
  );


-- ---------- Permisos para la web (Data API) ----------
grant select, insert, update, delete on public.notas, public.comentarios to authenticated;
grant select on public.notas, public.comentarios to service_role;  -- copia semanal a Drive
