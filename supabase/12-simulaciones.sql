-- ============================================================
--  Campus — 12: pasos hechos en las simulaciones (06/12/2026)
-- ============================================================
--  Las preguntas enlazadas a una simulación («Apunta en tu cuaderno
--  (pregunta N)») NO las corrige Gemini: no sabe qué pasa dentro de
--  la simulación. Se puntúan solas con los pasos de la misión que el
--  alumno ha hecho: 2 de 4 pasos = la mitad de lo que vale la pregunta.
--
--  · sim_checks: una fila por alumno, sesión y simulación.
--      hechos = { "0": hora, "2": hora, … }  paso (desde 0) → primera
--               vez que se marcó. La hora la pone la base de datos.
--      total  = pasos que tiene la misión.
--  · marcar_check(): lo llama js/campus-actividades.js cada vez que se
--    marca un paso. Un paso hecho cuenta aunque luego se deshaga o se
--    pulse «Empezar otra vez». Después de entregar no se guarda nada.
--
--  Dato al azar (06/12/2026): cada simulación enseña a cada alumno un
--  dato suyo (una IP, un nombre…) y el alumno lo escribe debajo de la
--  pregunta. Se guardan los dos: dato (el bueno) y dato_alumno (lo que
--  escribió). La corrección nocturna los compara, sin IA. Si está mal
--  o en blanco, la pregunta vale la mitad de lo que den los pasos
--  (Carles, 06/12/2026). El alumno NO puede leer la columna dato: solo
--  dato_sim() se la devuelve, para pintar su simulación.
--
--  El alumno no puede escribir en la tabla directamente: solo con
--  marcar_check(). Desde la consola del navegador se puede llamar a
--  mano: riesgo aceptado (Carles, 06/12/2026).
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  02-respuestas.sql. Se puede repetir sin romper nada.
-- ============================================================

create table if not exists public.sim_checks (
  correo        text not null references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  sesion_id     text not null,
  sim           text not null check (length(sim) <= 60),
  pregunta      text not null check (length(pregunta) <= 10),
  titulo        text not null default '' check (length(titulo) <= 200),
  total         integer not null check (total between 1 and 20),
  hechos        jsonb not null default '{}'::jsonb,
  dato          text check (dato is null or length(dato) <= 100),
  dato_alumno   text not null default '' check (length(dato_alumno) <= 200),
  actualizada   timestamptz not null default now(),
  primary key (correo, sesion_id, sim)
);

alter table public.sim_checks add column if not exists dato text check (dato is null or length(dato) <= 100);
alter table public.sim_checks add column if not exists dato_alumno text not null default '' check (length(dato_alumno) <= 200);

create index if not exists sim_checks_sesion on public.sim_checks (sesion_id);


-- ---------- El dato al azar de mi simulación ----------
-- La primera vez se queda con el que propone la web; después devuelve
-- siempre el mismo (aunque recargue o cambie de ordenador).
create or replace function public.dato_sim(
  p_asignatura text, p_sesion text, p_sim text, p_pregunta text,
  p_titulo text, p_total integer, p_propuesta text
) returns text
language plpgsql security definer set search_path = public
as $$
declare
  yo text := public.mi_correo();
  d text;
begin
  if yo is null then raise exception 'sin sesión'; end if;
  if not public.estoy_matriculado(p_asignatura) then raise exception 'no matriculado'; end if;
  select dato into d from public.sim_checks where correo = yo and sesion_id = p_sesion and sim = p_sim;
  if d is not null then return d; end if;
  if p_propuesta is null or length(p_propuesta) = 0 or length(p_propuesta) > 100 then raise exception 'dato no válido'; end if;
  if p_total is null or p_total < 1 or p_total > 20 then raise exception 'total fuera de rango'; end if;
  insert into public.sim_checks as s (correo, asignatura_id, sesion_id, sim, pregunta, titulo, total, dato)
  values (yo, p_asignatura, p_sesion, left(p_sim, 60), left(p_pregunta, 10), left(coalesce(p_titulo, ''), 200), p_total, p_propuesta)
  on conflict (correo, sesion_id, sim) do update set dato = coalesce(s.dato, excluded.dato)
  returning s.dato into d;
  return d;
end;
$$;

-- ---------- Lo que escribe el alumno ----------
create or replace function public.responder_dato(p_asignatura text, p_sesion text, p_sim text, p_texto text)
returns void
language plpgsql security definer set search_path = public
as $$
declare yo text := public.mi_correo();
begin
  if yo is null then raise exception 'sin sesión'; end if;
  if not public.estoy_matriculado(p_asignatura) then raise exception 'no matriculado'; end if;
  if public.ya_entregada(p_sesion) then raise exception 'ya entregada'; end if;
  update public.sim_checks set dato_alumno = left(coalesce(p_texto, ''), 200), actualizada = now()
   where correo = yo and sesion_id = p_sesion and sim = p_sim;
  if not found then raise exception 'sin simulación'; end if;
end;
$$;

-- ---------- Para el profesor: el dato bueno de cada alumno ----------
create or replace function public.datos_sim_sesion(p_sesion text)
returns table (correo text, sim text, dato text)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.soy_profesor() then raise exception 'solo el profesor'; end if;
  return query select s.correo, s.sim, s.dato from public.sim_checks s where s.sesion_id = p_sesion;
end;
$$;


-- ---------- Marcar un paso ----------
create or replace function public.marcar_check(
  p_asignatura text, p_sesion text, p_sim text, p_pregunta text,
  p_titulo text, p_total integer, p_paso integer
) returns integer
language plpgsql security definer set search_path = public
as $$
declare
  yo text := public.mi_correo();
  clave text := p_paso::text;
  n integer;
begin
  if yo is null then raise exception 'sin sesión'; end if;
  if not public.estoy_matriculado(p_asignatura) then raise exception 'no matriculado'; end if;
  if public.ya_entregada(p_sesion) then raise exception 'ya entregada'; end if;
  if p_total is null or p_total < 1 or p_total > 20 or p_paso is null or p_paso < 0 or p_paso >= p_total then
    raise exception 'paso fuera de rango';
  end if;

  insert into public.sim_checks as s (correo, asignatura_id, sesion_id, sim, pregunta, titulo, total, hechos)
  values (yo, p_asignatura, p_sesion, left(p_sim, 60), left(p_pregunta, 10), left(coalesce(p_titulo, ''), 200), p_total,
          jsonb_build_object(clave, now()))
  on conflict (correo, sesion_id, sim) do update
    set hechos = case when s.hechos ? clave then s.hechos else s.hechos || jsonb_build_object(clave, now()) end,
        total = excluded.total,
        pregunta = excluded.pregunta,
        titulo = excluded.titulo,
        actualizada = now()
  returning (select count(*) from jsonb_object_keys(s.hechos)) into n;
  return n;
end;
$$;


-- ---------- Reglas RLS ----------
alter table public.sim_checks enable row level security;

-- Leer: el alumno, lo suyo; el profesor, todo.
drop policy if exists "leer sim_checks" on public.sim_checks;
create policy "leer sim_checks" on public.sim_checks
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

-- El profesor puede borrar (por ejemplo, para que un alumno repita).
drop policy if exists "sim_checks: el profesor borra" on public.sim_checks;
create policy "sim_checks: el profesor borra" on public.sim_checks
  for delete to authenticated
  using (public.soy_profesor());

-- (Ninguna regla de insert/update: solo con marcar_check().)

-- Todas las columnas menos «dato» (el alumno no puede leer el bueno).
revoke all on public.sim_checks from anon, authenticated;  -- Supabase da todo por defecto
grant select (correo, asignatura_id, sesion_id, sim, pregunta, titulo, total, hechos, dato_alumno, actualizada) on public.sim_checks to authenticated;
grant delete on public.sim_checks to authenticated;
grant select on public.sim_checks to service_role;   -- corrección nocturna y copia a Drive
revoke all on function public.marcar_check(text, text, text, text, text, integer, integer) from public, anon;
grant execute on function public.marcar_check(text, text, text, text, text, integer, integer) to authenticated;
revoke all on function public.dato_sim(text, text, text, text, text, integer, text) from public, anon;
grant execute on function public.dato_sim(text, text, text, text, text, integer, text) to authenticated;
revoke all on function public.responder_dato(text, text, text, text) from public, anon;
grant execute on function public.responder_dato(text, text, text, text) to authenticated;
revoke all on function public.datos_sim_sesion(text) from public, anon;
grant execute on function public.datos_sim_sesion(text) to authenticated;
