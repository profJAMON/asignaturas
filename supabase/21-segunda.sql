-- ============================================================
--  Campus — 21: segunda oportunidad (22/12/2026)
-- ============================================================
--  Reglas (Carles, 22/12/2026):
--  · Con la nota ENVIADA, el alumno puede rehacer sus dos peores
--    respuestas. En cada una saca como mucho un 5 sobre 10, y la nota
--    nunca baja.
--  Reglas propuestas (se cambian aquí):
--  · Solo preguntas tecleadas y obligatorias con menos de 5. No entran
--    las que dejó en blanco, las de cuaderno, las de simulación, «Sube
--    nota» ni las que el profesor marcó «parece IA» (mitad).
--  · Un solo intento y 7 días desde que se envió la nota
--    (función segunda_dias).
--  · La corrige Gemini de noche (correccion-ia.gs) y el profesor la
--    acepta o la descarta en revisar.html.
--
--  El alumno no lee ninguna tabla: todo le llega por las funciones,
--  que nunca le dan puntos ni nada sin aceptar.
--
--  Necesita 02, 08 y 11. Se ejecuta una vez en Supabase → SQL Editor →
--  Run. Se puede repetir.
-- ============================================================

create table if not exists public.segunda (
  correo          text not null references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id   text not null references public.asignaturas (id) on delete cascade,
  sesion_id       text not null,
  pregunta        text not null,
  texto           text not null default '' check (length(texto) <= 6000),
  intentos_pegar  integer not null default 0 check (intentos_pegar >= 0),
  cambios_pestana integer not null default 0 check (cambios_pestana >= 0),
  segundos        integer not null default 0 check (segundos >= 0),
  actualizada     timestamptz not null default now(),
  entregada       timestamptz,
  -- Lo que propone la IA (sin el tope de 5: lo pone segunda_aceptar).
  puntos          numeric(4, 1) check (puntos is null or (puntos >= 0 and puntos <= 10)),
  comentario      text not null default '' check (length(comentario) <= 1000),
  parece_ia       boolean not null default false,
  motivo_ia       text not null default '' check (length(motivo_ia) <= 500),
  corregida       timestamptz,
  -- Lo que decide el profesor.
  aplicada        timestamptz,
  aceptada        boolean not null default false,
  primary key (correo, sesion_id, pregunta)
);

alter table public.segunda enable row level security;

drop policy if exists "segunda: el profesor todo" on public.segunda;
create policy "segunda: el profesor todo" on public.segunda
  for all to authenticated
  using (public.soy_profesor()) with check (public.soy_profesor());

revoke all on public.segunda from anon, authenticated;
grant select, delete on public.segunda to authenticated;      -- solo el profesor (RLS)
grant select, update on public.segunda to service_role;       -- corrección nocturna y copia a Drive


create or replace function public.segunda_dias()
returns integer language sql immutable
as $$ select 7 $$;

-- Las dos preguntas que puede rehacer un alumno en cada sesión con la
-- nota enviada y dentro del plazo. Si ya empezó, son las que empezó.
-- Interna: no se le da permiso a nadie.
create or replace function public.segunda_elegibles(p_correo text, p_sesion text)
returns table (asignatura_id text, sesion_id text, pregunta text, hasta timestamptz)
language sql stable security definer set search_path = public
as $$
  with abiertas as (
    select n.asignatura_id, n.sesion_id, n.enviada_en + make_interval(days => public.segunda_dias()) as hasta
      from public.notas n
     where n.correo = p_correo and n.enviada and n.enviada_en is not null
       and (p_sesion is null or n.sesion_id = p_sesion)
  ),
  empezadas as (
    select a.asignatura_id, a.sesion_id, s.pregunta, a.hasta
      from abiertas a join public.segunda s on s.correo = p_correo and s.sesion_id = a.sesion_id
  ),
  peores as (
    select a.asignatura_id, a.sesion_id, c.pregunta, a.hasta,
           row_number() over (partition by a.sesion_id order by c.puntos,
             coalesce(nullif(regexp_replace(c.pregunta, '[^0-9].*$', ''), ''), '0')::int, c.pregunta) as puesto
      from abiertas a
      join public.correccion_ia c on c.correo = p_correo and c.sesion_id = a.sesion_id
      join public.respuestas r on r.correo = p_correo and r.sesion_id = a.sesion_id and r.pregunta = c.pregunta
     where c.puntos < 5 and not c.extra and not c.mitad and btrim(r.texto, E' \t\r\n') <> ''
       and a.hasta > now()
       and not exists (select 1 from empezadas e where e.sesion_id = a.sesion_id)
  )
  select * from empezadas
  union all
  select asignatura_id, sesion_id, pregunta, hasta from peores where puesto <= 2
$$;

revoke all on function public.segunda_elegibles(text, text) from public, anon, authenticated;

-- Lo que ve el alumno (todas sus sesiones, o una).
create or replace function public.segunda_mias(p_sesion text default null)
returns table (
  asignatura_id text, sesion_id text, pregunta text, enunciado text, antes text, comentario_antes text,
  texto text, intentos_pegar integer, cambios_pestana integer, segundos integer,
  entregada timestamptz, hasta timestamptz, aplicada timestamptz, aceptada boolean, comentario text
)
language sql stable security definer set search_path = public
as $$
  select e.asignatura_id, e.sesion_id, e.pregunta, r.enunciado, r.texto, c.texto,
         coalesce(s.texto, ''), coalesce(s.intentos_pegar, 0), coalesce(s.cambios_pestana, 0), coalesce(s.segundos, 0),
         s.entregada, e.hasta, s.aplicada, coalesce(s.aceptada, false),
         case when s.aplicada is not null then s.comentario end
    from public.segunda_elegibles(public.mi_correo(), p_sesion) e
    join public.respuestas r on r.correo = public.mi_correo() and r.sesion_id = e.sesion_id and r.pregunta = e.pregunta
    left join public.comentarios c on c.correo = public.mi_correo() and c.sesion_id = e.sesion_id and c.pregunta = e.pregunta
    left join public.segunda s on s.correo = public.mi_correo() and s.sesion_id = e.sesion_id and s.pregunta = e.pregunta
$$;

-- Guardar mientras escribe. La primera vez quedan fijadas las dos.
create or replace function public.segunda_guardar(
  p_sesion text, p_pregunta text, p_texto text, p_pegar integer, p_pestana integer, p_segundos integer
) returns void
language plpgsql security definer set search_path = public
as $$
declare yo text := public.mi_correo();
begin
  if yo is null or yo = '' then raise exception 'sin sesión'; end if;
  if not exists (select 1 from public.segunda where correo = yo and sesion_id = p_sesion) then
    insert into public.segunda (correo, asignatura_id, sesion_id, pregunta)
    select yo, e.asignatura_id, e.sesion_id, e.pregunta from public.segunda_elegibles(yo, p_sesion) e
    on conflict do nothing;
  end if;
  update public.segunda s set
    texto = left(coalesce(p_texto, ''), 6000),
    intentos_pegar = greatest(coalesce(p_pegar, 0), 0),
    cambios_pestana = greatest(coalesce(p_pestana, 0), 0),
    segundos = greatest(coalesce(p_segundos, 0), 0),
    actualizada = now()
  where s.correo = yo and s.sesion_id = p_sesion and s.pregunta = p_pregunta and s.entregada is null
    and exists (select 1 from public.notas n where n.correo = yo and n.sesion_id = p_sesion and n.enviada
                and n.enviada_en + make_interval(days => public.segunda_dias()) > now());
  if not found then raise exception 'cerrada'; end if;
end;
$$;

-- Entregar: un solo intento. Hace falta haber escrito algo.
create or replace function public.segunda_entregar(p_sesion text)
returns void
language plpgsql security definer set search_path = public
as $$
declare yo text := public.mi_correo();
begin
  if yo is null or yo = '' then raise exception 'sin sesión'; end if;
  if not exists (select 1 from public.segunda where correo = yo and sesion_id = p_sesion and btrim(texto, E' \t\r\n') <> '') then
    raise exception 'vacía';
  end if;
  update public.segunda s set entregada = now()
   where s.correo = yo and s.sesion_id = p_sesion and s.entregada is null
     and exists (select 1 from public.notas n where n.correo = yo and n.sesion_id = p_sesion and n.enviada
                 and n.enviada_en + make_interval(days => public.segunda_dias()) > now());
  if not found then raise exception 'cerrada'; end if;
end;
$$;

-- El profesor acepta o descarta. Todo a la vez, y solo una vez.
-- p_nota_ia y p_nota los calcula revisar.html (la misma cuenta que
-- usa para «parece IA»); la nota nunca baja.
create or replace function public.segunda_aceptar(
  p_correo text, p_sesion text, p_aceptar boolean, p_nota_ia numeric default null, p_nota numeric default null
) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.soy_profesor() then raise exception 'solo el profesor'; end if;
  perform 1 from public.segunda
    where correo = p_correo and sesion_id = p_sesion and entregada is not null and aplicada is null
    for update;
  if not found then raise exception 'ya decidida'; end if;
  if p_aceptar then
    update public.correccion_ia c set puntos = greatest(c.puntos, least(s.puntos, 5))
      from public.segunda s
     where s.correo = p_correo and s.sesion_id = p_sesion and s.puntos is not null and s.aplicada is null
       and c.correo = s.correo and c.sesion_id = s.sesion_id and c.pregunta = s.pregunta;
    update public.notas set
      nota_ia = greatest(coalesce(nota_ia, 0), least(coalesce(p_nota_ia, 0), 10)),
      nota = greatest(coalesce(nota, 0), least(coalesce(p_nota, 0), 10))
     where correo = p_correo and sesion_id = p_sesion;
  end if;
  update public.segunda set aplicada = now(), aceptada = p_aceptar
   where correo = p_correo and sesion_id = p_sesion and entregada is not null and aplicada is null;
end;
$$;

revoke all on function public.segunda_mias(text) from public, anon;
revoke all on function public.segunda_guardar(text, text, text, integer, integer, integer) from public, anon;
revoke all on function public.segunda_entregar(text) from public, anon;
revoke all on function public.segunda_aceptar(text, text, boolean, numeric, numeric) from public, anon;
grant execute on function public.segunda_mias(text) to authenticated;
grant execute on function public.segunda_guardar(text, text, text, integer, integer, integer) to authenticated;
grant execute on function public.segunda_entregar(text) to authenticated;
grant execute on function public.segunda_aceptar(text, text, boolean, numeric, numeric) to authenticated;
