-- ============================================================
--  Campus — 13: resumen al entrar y errores frecuentes (07/12/2026)
-- ============================================================
--  · profesor_visitas: cuándo entró el profesor por última vez en
--    su escritorio (panel.html). Con eso el escritorio enseña
--    «Desde tu última conexión»: el lunes sale lo del viernes y el
--    fin de semana; después de un puente, todo el puente.
--      ultima = la última vez que abrió el escritorio.
--      desde  = desde cuándo cuenta el resumen de HOY: la última
--               visita de un día anterior. Si vuelve a entrar el
--               mismo día, el resumen no se vacía.
--    marcar_visita() lo hace todo de una vez y devuelve «desde».
--    Se guarda en la base de datos (no en el navegador) para que
--    valga igual desde casa y desde el instituto.
--
--  · errores_unidad: los errores más frecuentes de cada unidad y
--    grupo, para repasarlos en clase. Los escribe la corrección
--    nocturna (supabase/correccion-ia.gs) cuando la unidad ya ha
--    terminado en ese grupo, con una petición a Gemini por unidad.
--    A Gemini solo van enunciados, respuestas sin nombre y los
--    comentarios de la corrección: nunca nombres, correos ni ids.
--      contenido = { preguntas: [{ sesion, titulo, pregunta,
--                    enunciado, fallan, de, errores: [{ texto,
--                    cuantos }], repaso }], resumen }
--      respuestas = cuántas respuestas corregidas había al hacerlo
--                   (si llegan más, se rehace otra noche).
--    SOLO el profesor.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  11-correccion-ia.sql. Se puede repetir sin romper nada.
-- ============================================================

create table if not exists public.profesor_visitas (
  correo text primary key references public.lista_clase (correo) on delete cascade on update cascade,
  ultima timestamptz not null default now(),
  desde  timestamptz not null default now()
);

alter table public.profesor_visitas enable row level security;

drop policy if exists "profesor_visitas: el profesor la suya" on public.profesor_visitas;
create policy "profesor_visitas: el profesor la suya" on public.profesor_visitas
  for select to authenticated
  using (public.soy_profesor() and correo = public.mi_correo());

grant select on public.profesor_visitas to authenticated;

/* Apunta la visita y devuelve desde cuándo cuenta el resumen.
   El «día» es el de Madrid. La primera vez, las últimas 24 horas. */
create or replace function public.marcar_visita()
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  yo  text := public.mi_correo();
  v   public.profesor_visitas%rowtype;
  hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if not public.soy_profesor() then
    raise exception 'Solo el profesor';
  end if;
  select * into v from public.profesor_visitas where correo = yo;
  if not found then
    insert into public.profesor_visitas (correo, ultima, desde)
    values (yo, now(), now() - interval '1 day');
    return now() - interval '1 day';
  end if;
  if (v.ultima at time zone 'Europe/Madrid')::date < hoy then
    -- Primer escritorio de hoy: el resumen cuenta desde la última vez.
    update public.profesor_visitas set desde = v.ultima, ultima = now() where correo = yo;
    return v.ultima;
  end if;
  update public.profesor_visitas set ultima = now() where correo = yo;
  return v.desde;
end;
$$;

revoke all on function public.marcar_visita() from public, anon;
grant execute on function public.marcar_visita() to authenticated;


create table if not exists public.errores_unidad (
  asignatura_id text not null references public.asignaturas (id) on delete cascade,
  unidad_id     text not null check (length(unidad_id) <= 80),
  grupo_id      text not null default '' check (length(grupo_id) <= 40),
  titulo        text not null default '' check (length(titulo) <= 200),
  fin           date,
  respuestas    integer not null default 0,
  contenido     jsonb not null default '{}'::jsonb,
  modelo        text not null default '',
  generado      timestamptz not null default now(),
  primary key (asignatura_id, unidad_id, grupo_id)
);

alter table public.errores_unidad enable row level security;

drop policy if exists "errores_unidad: el profesor todo" on public.errores_unidad;
create policy "errores_unidad: el profesor todo" on public.errores_unidad
  for all to authenticated
  using (public.soy_profesor()) with check (public.soy_profesor());

-- (Ninguna regla para el alumno: no ve nada de esta tabla.)

grant select, insert, update, delete on public.errores_unidad to authenticated;
grant select, insert, update, delete on public.errores_unidad to service_role;
grant select on public.ajustes to service_role;
