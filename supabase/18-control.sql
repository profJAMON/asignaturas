-- ============================================================
--  Campus — 18: control de entrada (14/12/2026)
-- ============================================================
--  Reglas de Carles (14/12/2026):
--  · Al empezar la clase, un control corto SIN APUNTES de la sesión
--    anterior. Cada alumno recibe 6 preguntas AL AZAR (V/F y A-D) del
--    banco de esa sesión, para que no se puedan copiar.
--  · La nota del control (aciertos sobre 10) se guarda en «notas» con
--    sesion_id = 'control-' + la sesión, ya enviada, y CAMBIA la nota de
--    esa sesión: 70 % cuaderno + 30 % control (lo calculan el cuaderno
--    del profesor y el panel del alumno; la fila de la sesión no se toca).
--  · Al cerrar, el profesor marca quién faltó: a ese no se le pone nota
--    de control (la sesión se queda con la del cuaderno). Quien estaba y
--    no lo hizo: 0.
--
--  Banco: las preguntas de quiz_preguntas (16-quiz.sql) de ESA sesión:
--  las rondas rápidas (origen «<sesión>#n», las importa control.html
--  solo) y las del banco de control (origen «control:<sesión>#n», con
--  «⇪ Cargar banco» de quiz.html).
--
--  El alumno no lee ninguna tabla: todo le llega por las funciones, que
--  nunca le dan la respuesta buena. Cada pregunta tiene su tiempo
--  (el de quiz_preguntas.segundos) contado por el servidor.
--
--  Necesita 16-quiz.sql. Se ejecuta una vez en Supabase → SQL Editor →
--  Run. Se puede repetir.
-- ============================================================

create table if not exists public.control_partidas (
  id            bigint generated always as identity primary key,
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  unidad_id     text not null,
  sesion_id     text not null,
  grupo_id      text not null,
  n             smallint not null default 6 check (n between 1 and 20),
  estado        text not null default 'abierto' check (estado in ('abierto', 'cerrado')),
  creada        timestamptz not null default now(),
  cerrada       timestamptz
);

-- Las preguntas que le han tocado a cada alumno.
create table if not exists public.control_hojas (
  partida_id bigint not null references public.control_partidas (id) on delete cascade,
  correo     text not null references public.lista_clase (correo) on delete cascade on update cascade,
  preguntas  bigint[] not null,
  empezada   timestamptz not null default now(),
  primary key (partida_id, correo)
);

-- Una fila por pregunta enseñada: cuándo se le enseñó y qué contestó
-- (null = no contestó a tiempo).
create table if not exists public.control_respuestas (
  partida_id  bigint not null,
  correo      text not null,
  pregunta_id bigint not null,
  mostrada    timestamptz not null default now(),
  opcion      smallint check (opcion between 0 and 3),
  hora        timestamptz,
  primary key (partida_id, correo, pregunta_id),
  foreign key (partida_id, correo) references public.control_hojas (partida_id, correo) on delete cascade
);

alter table public.control_partidas   enable row level security;
alter table public.control_hojas      enable row level security;
alter table public.control_respuestas enable row level security;

drop policy if exists "control_partidas: profesor" on public.control_partidas;
create policy "control_partidas: profesor" on public.control_partidas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());
drop policy if exists "control_hojas: profesor" on public.control_hojas;
create policy "control_hojas: profesor" on public.control_hojas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());
drop policy if exists "control_respuestas: profesor" on public.control_respuestas;
create policy "control_respuestas: profesor" on public.control_respuestas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());

grant select, insert, update, delete on public.control_partidas, public.control_hojas, public.control_respuestas to authenticated;


-- ---------- Preguntas del banco de una sesión ----------
create or replace function public.control_banco(p_asignatura text, p_sesion text)
returns setof public.quiz_preguntas language sql stable security definer set search_path = public
as $$
  select * from public.quiz_preguntas q
  where q.asignatura_id = p_asignatura
    and (split_part(q.origen, '#', 1) = p_sesion or split_part(q.origen, '#', 1) = 'control:' || p_sesion)
$$;
revoke execute on function public.control_banco(text, text) from public, anon;

-- Cuántas tiene (para el profesor, antes de abrir).
create or replace function public.control_cuantas(p_asignatura text, p_sesion text)
returns integer language sql stable security definer set search_path = public
as $$
  select case when public.soy_profesor() then (select count(*)::int from public.control_banco(p_asignatura, p_sesion)) end
$$;


-- ---------- ¿Puede este alumno hacer este control? ----------
create or replace function public.control_puedo(p_partida bigint)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.control_partidas p
    join public.lista_clase l on l.correo = public.mi_correo() and l.grupo_id = p.grupo_id and l.rol = 'alumno'
    join public.matriculas m on m.correo = l.correo and m.asignatura_id = p.asignatura_id
    where p.id = p_partida
  )
$$;


-- ---------- Control abierto para mí (aviso) ----------
create or replace function public.control_activo()
returns table (id bigint, asignatura_id text, sesion_id text, total integer, hechas integer)
language sql stable security definer set search_path = public
as $$
  select p.id, p.asignatura_id, p.sesion_id,
         coalesce(cardinality(h.preguntas), p.n)::int,
         (select count(*)::int from public.control_respuestas r
          where r.partida_id = p.id and r.correo = l.correo
            and (r.opcion is not null or now() > r.mostrada + make_interval(secs => (select segundos from public.quiz_preguntas where id = r.pregunta_id) + 2)))
  from public.control_partidas p
  join public.lista_clase l on l.correo = public.mi_correo() and l.grupo_id = p.grupo_id
  join public.matriculas m on m.correo = l.correo and m.asignatura_id = p.asignatura_id
  left join public.control_hojas h on h.partida_id = p.id and h.correo = l.correo
  where p.estado = 'abierto' and p.creada > now() - interval '4 hours'
  order by p.creada desc
  limit 1
$$;


-- ---------- La siguiente pregunta ----------
-- La primera vez reparte las preguntas al azar. Devuelve la pregunta que
-- está en marcha (con su hora de fin) o la siguiente; si ya no quedan,
-- el resultado. Nunca devuelve la respuesta buena.
create or replace function public.control_siguiente(p_partida bigint)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  p public.control_partidas; h public.control_hojas; q public.quiz_preguntas;
  yo text := public.mi_correo();
  r record; i int; ok int; total int;
begin
  if not public.control_puedo(p_partida) then return jsonb_build_object('estado', 'no'); end if;
  select * into p from public.control_partidas where id = p_partida;
  select * into h from public.control_hojas where partida_id = p.id and correo = yo;

  if h.partida_id is null then
    if p.estado <> 'abierto' then return jsonb_build_object('estado', 'cerrado', 'hecho', false); end if;
    insert into public.control_hojas (partida_id, correo, preguntas)
    select p.id, yo, array_agg(x.id)
    from (select b.id from public.control_banco(p.asignatura_id, p.sesion_id) b order by random() limit p.n) x
    having count(*) > 0
    returning * into h;
    if h.partida_id is null then return jsonb_build_object('estado', 'sinpreguntas'); end if;
  end if;
  total := cardinality(h.preguntas);

  -- ¿Una pregunta en marcha (enseñada, sin contestar y con tiempo)?
  select r2.pregunta_id, r2.mostrada, qq.segundos into r
  from public.control_respuestas r2 join public.quiz_preguntas qq on qq.id = r2.pregunta_id
  where r2.partida_id = p.id and r2.correo = yo and r2.opcion is null
    and now() <= r2.mostrada + make_interval(secs => qq.segundos + 2)
  limit 1;

  if r.pregunta_id is null and p.estado = 'abierto' then
    -- La siguiente sin enseñar.
    for i in 1 .. total loop
      if not exists (select 1 from public.control_respuestas where partida_id = p.id and correo = yo and pregunta_id = h.preguntas[i]) then
        insert into public.control_respuestas (partida_id, correo, pregunta_id) values (p.id, yo, h.preguntas[i]);
        select h.preguntas[i] as pregunta_id, now() as mostrada, (select segundos from public.quiz_preguntas where id = h.preguntas[i]) as segundos into r;
        exit;
      end if;
    end loop;
  end if;

  if r.pregunta_id is not null and p.estado = 'abierto' then
    select * into q from public.quiz_preguntas where id = r.pregunta_id;
    i := array_position(h.preguntas, q.id);
    return jsonb_build_object(
      'estado', 'pregunta', 'indice', i - 1, 'total', total,
      'termina', r.mostrada + make_interval(secs => q.segundos), 'ahora', now(),
      'sesion', p.sesion_id, 'asignatura', p.asignatura_id,
      'pregunta', jsonb_build_object('id', q.id, 'tipo', q.tipo, 'texto', q.texto, 'imagen', q.imagen,
                                     'opciones', to_jsonb(q.opciones), 'segundos', q.segundos));
  end if;

  select count(*) filter (where r3.opcion = qq.correcta)::int into ok
  from public.control_respuestas r3 join public.quiz_preguntas qq on qq.id = r3.pregunta_id
  where r3.partida_id = p.id and r3.correo = yo;
  return jsonb_build_object('estado', 'fin', 'aciertos', ok, 'total', total,
    'nota', round(10.0 * ok / total, 2), 'sesion', p.sesion_id, 'asignatura', p.asignatura_id, 'cerrado', p.estado <> 'abierto');
end;
$$;


-- ---------- Contestar (una vez; contestar pasa a la siguiente) ----------
create or replace function public.control_responder(p_partida bigint, p_pregunta bigint, p_opcion integer)
returns text language plpgsql security definer set search_path = public
as $$
declare n int; q public.quiz_preguntas;
begin
  if not public.control_puedo(p_partida) then return 'no'; end if;
  if (select estado from public.control_partidas where id = p_partida) <> 'abierto' then return 'cerrado'; end if;
  select * into q from public.quiz_preguntas where id = p_pregunta;
  if q.id is null or p_opcion < 0 or p_opcion >= cardinality(q.opciones) then return 'no'; end if;
  -- Dos segundos de margen por lo que tarda la red.
  update public.control_respuestas set opcion = p_opcion, hora = now()
  where partida_id = p_partida and correo = public.mi_correo() and pregunta_id = p_pregunta
    and opcion is null and now() <= mostrada + make_interval(secs => q.segundos + 2);
  get diagnostics n = row_count;
  return case when n = 1 then 'ok' else 'tarde' end;
end;
$$;


-- ---------- Cómo va (solo el profesor): todo el grupo ----------
create or replace function public.control_resumen(p_partida bigint)
returns table (correo text, nombre text, estado text, contestadas integer, aciertos integer, total integer)
language sql stable security definer set search_path = public
as $$
  select l.correo, l.nombre,
         case when h.correo is null then 'sin'
              when (select count(*) from public.control_respuestas r where r.partida_id = p.id and r.correo = l.correo
                    and (r.opcion is not null or now() > r.mostrada + make_interval(secs => (select segundos from public.quiz_preguntas where id = r.pregunta_id) + 2)))
                   >= cardinality(h.preguntas) then 'fin'
              else 'haciendo' end,
         (select count(*)::int from public.control_respuestas r where r.partida_id = p.id and r.correo = l.correo and r.opcion is not null),
         (select count(*)::int from public.control_respuestas r join public.quiz_preguntas qq on qq.id = r.pregunta_id
          where r.partida_id = p.id and r.correo = l.correo and r.opcion = qq.correcta),
         coalesce(cardinality(h.preguntas), p.n)::int
  from public.control_partidas p
  join public.lista_clase l on l.grupo_id = p.grupo_id and l.rol = 'alumno'
  join public.matriculas m on m.correo = l.correo and m.asignatura_id = p.asignatura_id
  left join public.control_hojas h on h.partida_id = p.id and h.correo = l.correo
  where p.id = p_partida and public.soy_profesor()
  order by l.nombre
$$;


-- ---------- Cerrar y poner notas (solo el profesor) ----------
-- p_faltaron: correos de quienes no estaban en clase (sin nota de
-- control). El resto: aciertos sobre 10 (0 si no lo hizo). Las notas
-- van ya enviadas: es una corrección automática.
create or replace function public.control_cerrar(p_partida bigint, p_faltaron text[])
returns integer language plpgsql security definer set search_path = public
as $$
declare p public.control_partidas; sid text; n int;
begin
  if not public.soy_profesor() then raise exception 'Solo el profesor'; end if;
  select * into p from public.control_partidas where id = p_partida for update;
  if p.id is null then raise exception 'No existe ese control'; end if;
  sid := 'control-' || p.sesion_id;
  update public.control_partidas set estado = 'cerrado', cerrada = coalesce(cerrada, now()) where id = p.id;
  -- A quien faltó se le quita la nota de control (por si se cierra dos veces).
  delete from public.notas
  where sesion_id = sid and asignatura_id = p.asignatura_id and correo = any (coalesce(p_faltaron, '{}'));
  insert into public.notas (correo, asignatura_id, sesion_id, nota, comentario, enviada)
  select x.correo, p.asignatura_id, sid, round(10.0 * x.aciertos / greatest(x.total, 1), 2),
         case when x.estado = 'sin' then 'Control de entrada: no lo hiciste.'
              else 'Control de entrada: ' || x.aciertos || ' de ' || x.total || '. Cuenta el 30 % de la nota de esa sesión.' end,
         true
  from public.control_resumen(p.id) x
  where not (x.correo = any (coalesce(p_faltaron, '{}')))
  on conflict (correo, sesion_id) do update
    set nota = excluded.nota, comentario = excluded.comentario, enviada = true;
  get diagnostics n = row_count;
  return n;
end;
$$;

grant execute on function public.control_cuantas(text, text), public.control_puedo(bigint), public.control_activo(),
  public.control_siguiente(bigint), public.control_responder(bigint, bigint, integer),
  public.control_resumen(bigint), public.control_cerrar(bigint, text[]) to authenticated;
