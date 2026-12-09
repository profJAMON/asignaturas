-- ============================================================
--  Campus — 16: quiz de repaso en directo (09/12/2026)
-- ============================================================
--  Reglas de Carles (09/12/2026):
--  · Toda la clase a la vez, en quiz.html. Cuenta por ACIERTOS, no por
--    rapidez: cada pregunta tiene su tiempo y vale lo mismo contestar
--    al segundo 1 que al 29.
--  · Nota por puesto: 1.º 10, 2.º 9, 3.º 8… mínimo 4. Empate: misma
--    nota, y el siguiente salta puesto (10, 9, 8, 8, 6). Quien no
--    contesta ninguna: 0.
--  · Cada alumno juega con el alias que quiera (máx. 16 letras). En el
--    proyector solo salen alias; el profesor ve además el nombre.
--  · La nota se guarda en «notas» con sesion_id = 'quiz-' + la sesión
--    de repaso, y cuenta como una actividad más en la media.
--
--  Tablas (solo el profesor las lee y escribe directamente). El
--  alumno NO lee ninguna: todo le llega por las funciones de abajo,
--  que nunca le dan la respuesta buena antes de que acabe el tiempo.
--  · quiz_preguntas: el banco, por asignatura y unidad.
--  · quiz_partidas: cada partida (estado, pregunta actual, hasta cuándo).
--  · quiz_jugadores: quién juega y con qué alias.
--  · quiz_respuestas: lo que contesta cada uno.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run. Se puede repetir.
-- ============================================================

create table if not exists public.quiz_preguntas (
  id            bigint generated always as identity primary key,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  unidad_id     text not null,
  tipo          text not null default 'abcd' check (tipo in ('vf', 'abcd')),
  texto         text not null check (length(texto) between 1 and 400),
  imagen        text not null default '' check (length(imagen) <= 300),
  opciones      text[] not null check (cardinality(opciones) between 2 and 4),
  correcta      smallint not null check (correcta between 0 and 3),
  porque        text not null default '' check (length(porque) <= 600),
  segundos      smallint not null default 30 check (segundos between 5 and 120),
  origen        text not null default '' check (length(origen) <= 200),
  marcada       boolean not null default false,
  orden         integer not null default 0,
  creada        timestamptz not null default now()
);
create index if not exists quiz_preguntas_unidad on public.quiz_preguntas (asignatura_id, unidad_id);
-- Para no importar dos veces la misma pregunta de la ronda rápida.
create unique index if not exists quiz_preguntas_origen on public.quiz_preguntas (asignatura_id, origen) where origen <> '';

create table if not exists public.quiz_partidas (
  id            bigint generated always as identity primary key,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  unidad_id     text not null,
  sesion_id     text not null,
  grupo_id      text not null,
  preguntas     bigint[] not null check (cardinality(preguntas) between 1 and 100),
  estado        text not null default 'espera' check (estado in ('espera', 'pregunta', 'solucion', 'fin', 'cerrada')),
  indice        integer not null default -1,
  termina       timestamptz,
  creada        timestamptz not null default now()
);

-- Hasta 100 preguntas por partida (09/12/2026: una unidad entera).
-- Si la tabla ya existía con el límite de 60, esto lo cambia.
alter table public.quiz_partidas drop constraint if exists quiz_partidas_preguntas_check;
alter table public.quiz_partidas add constraint quiz_partidas_preguntas_check check (cardinality(preguntas) between 1 and 100);

create table if not exists public.quiz_jugadores (
  partida_id bigint not null references public.quiz_partidas (id) on delete cascade,
  correo     text not null references public.lista_clase (correo) on delete cascade on update cascade,
  alias      text not null check (length(alias) between 1 and 16),
  entro      timestamptz not null default now(),
  primary key (partida_id, correo)
);
create unique index if not exists quiz_alias_unico on public.quiz_jugadores (partida_id, lower(alias));

create table if not exists public.quiz_respuestas (
  partida_id  bigint not null references public.quiz_partidas (id) on delete cascade,
  correo      text not null,
  pregunta_id bigint not null,
  opcion      smallint not null check (opcion between 0 and 3),
  hora        timestamptz not null default now(),
  primary key (partida_id, correo, pregunta_id),
  foreign key (partida_id, correo) references public.quiz_jugadores (partida_id, correo) on delete cascade
);


-- ---------- Reglas RLS: el profesor, todo; el alumno, nada directo ----------
alter table public.quiz_preguntas  enable row level security;
alter table public.quiz_partidas   enable row level security;
alter table public.quiz_jugadores  enable row level security;
alter table public.quiz_respuestas enable row level security;

drop policy if exists "quiz_preguntas: profesor" on public.quiz_preguntas;
create policy "quiz_preguntas: profesor" on public.quiz_preguntas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());
drop policy if exists "quiz_partidas: profesor" on public.quiz_partidas;
create policy "quiz_partidas: profesor" on public.quiz_partidas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());
drop policy if exists "quiz_jugadores: profesor" on public.quiz_jugadores;
create policy "quiz_jugadores: profesor" on public.quiz_jugadores
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());
drop policy if exists "quiz_respuestas: profesor" on public.quiz_respuestas;
create policy "quiz_respuestas: profesor" on public.quiz_respuestas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());

grant select, insert, update, delete on public.quiz_preguntas, public.quiz_partidas, public.quiz_jugadores, public.quiz_respuestas to authenticated;


-- ---------- ¿Puede este alumno jugar esta partida? ----------
create or replace function public.quiz_puedo(p_partida bigint)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.soy_profesor() or exists (
    select 1 from public.quiz_partidas p
    join public.lista_clase l on l.correo = public.mi_correo() and l.grupo_id = p.grupo_id
    join public.matriculas m on m.correo = l.correo and m.asignatura_id = p.asignatura_id
    where p.id = p_partida
  )
$$;


-- ---------- Partida abierta para mí (aviso en el escritorio y la sesión) ----------
create or replace function public.quiz_activa()
returns table (id bigint, asignatura_id text, sesion_id text, estado text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.asignatura_id, p.sesion_id, p.estado
  from public.quiz_partidas p
  join public.lista_clase l on l.correo = public.mi_correo() and l.grupo_id = p.grupo_id
  join public.matriculas m on m.correo = l.correo and m.asignatura_id = p.asignatura_id
  where p.estado <> 'cerrada' and p.creada > now() - interval '4 hours'
  order by p.creada desc
  limit 1
$$;


-- ---------- Entrar con un alias ----------
create or replace function public.quiz_unirse(p_partida bigint, p_alias text)
returns text language plpgsql security definer set search_path = public
as $$
declare a text := btrim(regexp_replace(coalesce(p_alias, ''), '\s+', ' ', 'g'));
begin
  if not public.quiz_puedo(p_partida) or public.soy_profesor() then return 'no'; end if;
  if (select estado from public.quiz_partidas where id = p_partida) in ('fin', 'cerrada') then return 'acabada'; end if;
  if length(a) < 1 or length(a) > 16 then return 'largo'; end if;
  if exists (select 1 from public.quiz_jugadores
             where partida_id = p_partida and lower(alias) = lower(a) and correo <> public.mi_correo()) then
    return 'repetido';
  end if;
  insert into public.quiz_jugadores (partida_id, correo, alias) values (p_partida, public.mi_correo(), a)
  on conflict (partida_id, correo) do update set alias = excluded.alias;
  return 'ok';
end;
$$;


-- ---------- Contestar (se puede cambiar hasta que acaba el tiempo) ----------
create or replace function public.quiz_responder(p_partida bigint, p_opcion integer)
returns text language plpgsql security definer set search_path = public
as $$
declare p public.quiz_partidas; q public.quiz_preguntas;
begin
  select * into p from public.quiz_partidas where id = p_partida;
  if p.id is null or not public.quiz_puedo(p_partida) then return 'no'; end if;
  if not exists (select 1 from public.quiz_jugadores where partida_id = p_partida and correo = public.mi_correo()) then return 'sin-alias'; end if;
  -- Un segundo de margen por lo que tarda la red.
  if p.estado <> 'pregunta' or p.termina is null or now() > p.termina + interval '1 second' then return 'tarde'; end if;
  select * into q from public.quiz_preguntas where id = p.preguntas[p.indice + 1];
  if q.id is null or p_opcion < 0 or p_opcion >= cardinality(q.opciones) then return 'no'; end if;
  insert into public.quiz_respuestas (partida_id, correo, pregunta_id, opcion)
  values (p_partida, public.mi_correo(), q.id, p_opcion)
  on conflict (partida_id, correo, pregunta_id) do update set opcion = excluded.opcion, hora = now();
  return 'ok';
end;
$$;


-- ---------- Resultado: puesto y nota de cada jugador ----------
-- Puesto = 1 + cuántos tienen MÁS aciertos (empate: mismo puesto y el
-- siguiente salta). Nota = 11 − puesto, mínimo 4. Sin ninguna
-- respuesta: sin puesto y nota 0.
create or replace function public.quiz_tabla(p_partida bigint)
returns table (correo text, alias text, aciertos integer, contestadas integer, puesto integer, nota integer)
language sql stable security definer set search_path = public
as $$
  with p as (select * from public.quiz_partidas where id = p_partida),
  cuenta as (
    select j.correo, j.alias,
           count(r.pregunta_id)::int as contestadas,
           count(*) filter (where r.opcion = q.correcta)::int as aciertos
    from public.quiz_jugadores j
    left join public.quiz_respuestas r on r.partida_id = j.partida_id and r.correo = j.correo
    left join public.quiz_preguntas q on q.id = r.pregunta_id
    where j.partida_id = p_partida
    group by j.correo, j.alias
  ),
  pos as (
    select c.*, case when c.contestadas = 0 then null
                     else 1 + (select count(*) from cuenta o where o.contestadas > 0 and o.aciertos > c.aciertos)::int end as puesto
    from cuenta c
  )
  select correo, alias, aciertos, contestadas, puesto,
         case when puesto is null then 0 else greatest(4, 11 - puesto) end as nota
  from pos
  order by puesto nulls last, alias
$$;
revoke execute on function public.quiz_tabla(bigint) from public, anon;


-- ---------- Estado de la partida para la pantalla ----------
-- Lo pide cada pantalla cada segundo. Al alumno nunca le da la buena
-- mientras la pregunta está abierta.
create or replace function public.quiz_estado(p_partida bigint)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  p public.quiz_partidas; q public.quiz_preguntas;
  profe boolean := public.soy_profesor();
  yo text := public.mi_correo();
  res jsonb; votos int[]; mia int; t record;
begin
  if not public.quiz_puedo(p_partida) then return null; end if;
  select * into p from public.quiz_partidas where id = p_partida;
  res := jsonb_build_object(
    'id', p.id, 'asignatura', p.asignatura_id, 'unidad', p.unidad_id, 'sesion', p.sesion_id,
    'estado', p.estado, 'indice', p.indice, 'total', cardinality(p.preguntas),
    'termina', p.termina, 'ahora', now(),
    'jugadores', (select count(*) from public.quiz_jugadores where partida_id = p.id),
    'alias', (select alias from public.quiz_jugadores where partida_id = p.id and correo = yo)
  );
  if p.estado in ('pregunta', 'solucion') then
    select * into q from public.quiz_preguntas where id = p.preguntas[p.indice + 1];
    res := res || jsonb_build_object('pregunta', jsonb_build_object(
      'id', q.id, 'tipo', q.tipo, 'texto', q.texto, 'imagen', q.imagen, 'opciones', to_jsonb(q.opciones), 'segundos', q.segundos));
    res := res || jsonb_build_object('contestados',
      (select count(*) from public.quiz_respuestas where partida_id = p.id and pregunta_id = q.id));
    select opcion into mia from public.quiz_respuestas where partida_id = p.id and pregunta_id = q.id and correo = yo;
    res := res || jsonb_build_object('mia', mia);
    if p.estado = 'solucion' then
      select array_agg(coalesce(c.n, 0) order by g.i) into votos
      from generate_series(0, cardinality(q.opciones) - 1) g(i)
      left join (select opcion, count(*)::int n from public.quiz_respuestas
                 where partida_id = p.id and pregunta_id = q.id group by opcion) c on c.opcion = g.i;
      res := res || jsonb_build_object('correcta', q.correcta, 'porque', q.porque, 'votos', to_jsonb(votos));
    end if;
  end if;
  -- Marcador propio: aciertos y fallos de las preguntas ya cerradas.
  if not profe then
    res := res || jsonb_build_object('marcador', (
      select coalesce(jsonb_agg(case when r.opcion is null then null when r.opcion = qq.correcta then true else false end order by g.i), '[]'::jsonb)
      from generate_series(1, case when p.estado = 'pregunta' then p.indice else least(p.indice + 1, cardinality(p.preguntas)) end) g(i)
      join public.quiz_preguntas qq on qq.id = p.preguntas[g.i]
      left join public.quiz_respuestas r on r.partida_id = p.id and r.pregunta_id = qq.id and r.correo = yo));
  end if;
  if p.estado in ('fin', 'cerrada') then
    if profe then
      res := res || jsonb_build_object('tabla', (
        select coalesce(jsonb_agg(jsonb_build_object('alias', x.alias, 'aciertos', x.aciertos, 'contestadas', x.contestadas, 'puesto', x.puesto, 'nota', x.nota)), '[]'::jsonb)
        from public.quiz_tabla(p.id) x));
    else
      select * into t from public.quiz_tabla(p.id) x where x.correo = yo;
      res := res || jsonb_build_object('yo', jsonb_build_object('aciertos', t.aciertos, 'puesto', t.puesto, 'nota', t.nota));
    end if;
  end if;
  return res;
end;
$$;


-- ---------- Mandos del profesor (la hora la pone el servidor) ----------
-- accion: 'siguiente' (abre la pregunta siguiente o acaba), 'cerrar'
-- (enseña la solución), 'mas10' (diez segundos más), 'reabrir' (vuelve
-- a la sala de espera, sin borrar nada), 'cerrada' (archiva la partida).
create or replace function public.quiz_mover(p_partida bigint, p_accion text)
returns text language plpgsql security definer set search_path = public
as $$
declare p public.quiz_partidas; seg int;
begin
  if not public.soy_profesor() then return 'no'; end if;
  select * into p from public.quiz_partidas where id = p_partida for update;
  if p.id is null then return 'no'; end if;
  if p_accion = 'siguiente' then
    if p.indice + 1 >= cardinality(p.preguntas) then
      update public.quiz_partidas set estado = 'fin', termina = null where id = p.id;
      return 'fin';
    end if;
    select segundos into seg from public.quiz_preguntas where id = p.preguntas[p.indice + 2];
    update public.quiz_partidas
      set indice = p.indice + 1, estado = 'pregunta', termina = now() + make_interval(secs => coalesce(seg, 30))
      where id = p.id;
  elsif p_accion = 'cerrar' and p.estado = 'pregunta' then
    update public.quiz_partidas set estado = 'solucion', termina = least(coalesce(termina, now()), now()) where id = p.id;
  elsif p_accion = 'mas10' and p.estado = 'pregunta' then
    update public.quiz_partidas set termina = greatest(termina, now()) + interval '10 seconds' where id = p.id;
  elsif p_accion = 'cerrada' then
    update public.quiz_partidas set estado = 'cerrada' where id = p.id;
  else
    return 'no';
  end if;
  return 'ok';
end;
$$;

-- Tabla con nombres, solo para el profesor (su portátil, nunca el proyector).
create or replace function public.quiz_notas(p_partida bigint)
returns table (correo text, nombre text, alias text, aciertos integer, contestadas integer, puesto integer, nota integer)
language sql stable security definer set search_path = public
as $$
  select x.correo, l.nombre, x.alias, x.aciertos, x.contestadas, x.puesto, x.nota
  from public.quiz_tabla(p_partida) x
  join public.lista_clase l on l.correo = x.correo
  where public.soy_profesor()
  order by x.puesto nulls last, l.nombre
$$;

grant execute on function public.quiz_puedo(bigint), public.quiz_activa(), public.quiz_unirse(bigint, text),
  public.quiz_responder(bigint, integer), public.quiz_estado(bigint), public.quiz_mover(bigint, text),
  public.quiz_notas(bigint) to authenticated;
