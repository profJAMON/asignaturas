-- ============================================================
--  Campus — 11: corrección propuesta por la IA (Gemini) (03/12/2026)
-- ============================================================
--  Cada noche, el script supabase/correccion-ia.gs (Google Apps
--  Script, cuenta del instituto) corrige con Gemini las entregas
--  nuevas y deja una NOTA PROPUESTA. El alumno no ve nada: la nota
--  sigue «Sin enviar» hasta que el profesor la envía en revisar.html.
--  El alumno nunca habla con Gemini.
--
--  · correccion_ia: lo que propone la IA en cada pregunta (puntos de
--    0 a 10, comentario, «parece IA» y su motivo). SOLO el profesor.
--    valor = cuánto vale esa pregunta en la nota de la sesión
--    (10 / número de preguntas obligatorias, cuaderno incluido).
--    mitad = el profesor ha pulsado «Aplicar» en «⚠ parece IA»:
--    esa respuesta vale la mitad de lo que sacó (un 9 pasa a 4,5).
--  · notas: tres columnas nuevas.
--      nota_ia          lo que suma la IA (solo lo tecleado).
--      puntos_profesor  los puntos que añade el profesor (cuaderno).
--      ia_corregida     cuándo la corrigió la IA (si el alumno vuelve
--                       a entregar después, se corrige otra vez).
--    nota = nota_ia + puntos_profesor (máx. 10) mientras el profesor
--    no la cambie a mano.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  08-notas.sql. Se puede repetir sin romper nada.
-- ============================================================

alter table public.notas add column if not exists nota_ia         numeric(4, 2) check (nota_ia is null or (nota_ia >= 0 and nota_ia <= 10));
alter table public.notas add column if not exists puntos_profesor numeric(4, 2) check (puntos_profesor is null or (puntos_profesor >= 0 and puntos_profesor <= 10));
alter table public.notas add column if not exists ia_corregida    timestamptz;
alter table public.notas add column if not exists ia_modelo       text not null default '';

create table if not exists public.correccion_ia (
  correo     text not null references public.lista_clase (correo) on delete cascade on update cascade,
  sesion_id  text not null,
  pregunta   text not null,
  valor      numeric(6, 3) not null default 0 check (valor >= 0 and valor <= 10),
  puntos     numeric(4, 1) not null default 0 check (puntos >= 0 and puntos <= 10),
  comentario text not null default '' check (length(comentario) <= 1000),
  parece_ia  boolean not null default false,
  motivo_ia  text not null default '' check (length(motivo_ia) <= 500),
  mitad      boolean not null default false,
  extra      boolean not null default false,   -- «⭐ Sube nota»
  corregida  timestamptz not null default now(),
  primary key (correo, sesion_id, pregunta)
);

create index if not exists correccion_ia_sesion on public.correccion_ia (sesion_id);


-- ---------- Reglas RLS: solo el profesor ----------
alter table public.correccion_ia enable row level security;

drop policy if exists "correccion_ia: el profesor todo" on public.correccion_ia;
create policy "correccion_ia: el profesor todo" on public.correccion_ia
  for all to authenticated
  using (public.soy_profesor()) with check (public.soy_profesor());

-- (No hay ninguna regla para el alumno: no ve nada de esta tabla.)


-- ---------- Permisos ----------
grant select, insert, update, delete on public.correccion_ia to authenticated;

-- El script de la corrección entra con la clave secret (service_role):
-- lee respuestas y entregas, y escribe la propuesta.
grant select on public.respuestas, public.entregas, public.lista_clase, public.matriculas to service_role;
grant select, insert, update on public.notas, public.comentarios to service_role;
grant select, insert, update, delete on public.correccion_ia to service_role;
