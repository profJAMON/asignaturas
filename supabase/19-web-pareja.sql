-- ============================================================
--  Campus — 19: entrega de la web de pareja de Proyecto (19/12/2026)
-- ============================================================
--  Pedido por Carles el 19/12/2026 (opción A de la maqueta):
--  · La pareja elige la CARPETA de su web en web-pareja.html; el
--    navegador comprueba los 12 requisitos (planificacion-proyecto §4),
--    la comprime y la sube a Storage (cubo «webs», un zip por pareja,
--    se sobrescribe al volver a entregar). Entrega uno de los dos.
--  · Se puede volver a entregar mientras el profesor no haya enviado
--    la nota. Sin fecha límite en la página (las fechas, en clase).
--  · De noche, correccion-web.gs (Apps Script) propone Sí / ½ / No por
--    requisito y un comentario. AL ALUMNO NO SE LE DICE EN NINGÚN SITIO
--    (Carles, 19/12/2026). Solo el profesor lo ve, en web-pareja.html.
--  · La nota (igual para los dos) va a «notas» con
--    sesion_id = 'proy-web-pareja'.
--
--  · web_parejas: qué alumno va en qué pareja (las pone el profesor).
--  · web_entregas: una fila por pareja con la última entrega, lo que
--    comprobó el navegador, la propuesta de la IA y lo que marque el
--    profesor.
--
--  Necesita 08-notas.sql. Se ejecuta una vez en Supabase → SQL Editor
--  → Run. Se puede repetir sin romper nada.
-- ============================================================

create table if not exists public.web_parejas (
  correo        text primary key references public.lista_clase (correo) on delete cascade on update cascade,
  asignatura_id text not null default 'proyecto' references public.asignaturas (id) on delete cascade,
  pareja        smallint not null check (pareja between 1 and 30)
);

create table if not exists public.web_entregas (
  asignatura_id  text not null default 'proyecto' references public.asignaturas (id) on delete cascade,
  pareja         smallint not null check (pareja between 1 and 30),
  entregada_por  text references public.lista_clase (correo) on delete set null on update cascade,
  entregada      timestamptz not null default now(),
  veces          integer not null default 1,
  carpeta        text not null default '' check (length(carpeta) <= 200),
  archivos       jsonb not null default '[]'::jsonb,   -- [{ruta, bytes}]
  comprobacion   jsonb not null default '{}'::jsonb,   -- {r1: {estado, nota}, …} del navegador
  ia             jsonb,                                -- {r1: {estado, motivo}, …, comentario, no_visto, …}
  ia_corregida   timestamptz,
  ia_modelo      text,
  profe          jsonb not null default '{}'::jsonb,   -- {r1: 'si'|'medio'|'no', …, comentario}
  primary key (asignatura_id, pareja)
);


-- ---------- Funciones para el alumno ----------
-- El alumno no lee las tablas: solo su pareja (nombres de pila) y su
-- última entrega, sin nada de la IA.

create or replace function public.mi_pareja(p_asignatura text default 'proyecto')
returns smallint language sql stable security definer set search_path = public
as $$
  select pareja from public.web_parejas
  where correo = public.mi_correo() and asignatura_id = p_asignatura
$$;

create or replace function public.web_mi_pareja(p_asignatura text default 'proyecto')
returns jsonb language sql stable security definer set search_path = public
as $$
  select case when public.mi_pareja(p_asignatura) is null then null else jsonb_build_object(
    'pareja', public.mi_pareja(p_asignatura),
    'nombres', (select coalesce(jsonb_agg(split_part(l.nombre, ' ', 1) order by l.nombre), '[]'::jsonb)
                from public.web_parejas w join public.lista_clase l on l.correo = w.correo
                where w.asignatura_id = p_asignatura and w.pareja = public.mi_pareja(p_asignatura)),
    'entrega', (select jsonb_build_object('entregada', e.entregada, 'veces', e.veces, 'carpeta', e.carpeta,
                         'archivos', jsonb_array_length(e.archivos), 'comprobacion', e.comprobacion)
                from public.web_entregas e
                where e.asignatura_id = p_asignatura and e.pareja = public.mi_pareja(p_asignatura)),
    'cerrada', exists (select 1 from public.notas n join public.web_parejas w on w.correo = n.correo
                       where w.asignatura_id = p_asignatura and w.pareja = public.mi_pareja(p_asignatura)
                         and n.sesion_id = 'proy-web-pareja' and n.enviada)
  ) end
$$;

-- Se llama DESPUÉS de subir el zip. Si la nota ya está enviada, no deja.
create or replace function public.web_entregar(p_carpeta text, p_archivos jsonb, p_comprobacion jsonb, p_asignatura text default 'proyecto')
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  p smallint := public.mi_pareja(p_asignatura);
begin
  if p is null then raise exception 'No tienes pareja asignada'; end if;
  if (public.web_mi_pareja(p_asignatura) ->> 'cerrada')::boolean then
    raise exception 'La web ya está corregida';
  end if;
  insert into public.web_entregas (asignatura_id, pareja, entregada_por, entregada, veces, carpeta, archivos, comprobacion)
  values (p_asignatura, p, public.mi_correo(), now(), 1, left(coalesce(p_carpeta, ''), 200), coalesce(p_archivos, '[]'::jsonb), coalesce(p_comprobacion, '{}'::jsonb))
  on conflict (asignatura_id, pareja) do update
    set entregada_por = excluded.entregada_por, entregada = now(), veces = public.web_entregas.veces + 1,
        carpeta = excluded.carpeta, archivos = excluded.archivos, comprobacion = excluded.comprobacion,
        profe = '{}'::jsonb;  -- código nuevo: las marcas del profesor empiezan de cero
  return public.web_mi_pareja(p_asignatura);
end;
$$;

grant execute on function public.mi_pareja(text) to authenticated;
grant execute on function public.web_mi_pareja(text) to authenticated;
grant execute on function public.web_entregar(text, jsonb, jsonb, text) to authenticated;


-- ---------- Permisos (este proyecto no los da solo a las tablas nuevas) ----------
grant select, insert, update, delete on public.web_parejas, public.web_entregas to authenticated;
grant select, insert, update, delete on public.web_parejas, public.web_entregas to service_role;
grant select on public.notas, public.lista_clase to service_role;

-- ---------- Reglas RLS: tablas, solo el profesor ----------
alter table public.web_parejas  enable row level security;
alter table public.web_entregas enable row level security;

drop policy if exists "web_parejas: el profesor todo" on public.web_parejas;
create policy "web_parejas: el profesor todo" on public.web_parejas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());

drop policy if exists "web_entregas: el profesor todo" on public.web_entregas;
create policy "web_entregas: el profesor todo" on public.web_entregas
  for all to authenticated using (public.soy_profesor()) with check (public.soy_profesor());


-- ---------- Storage: cubo privado «webs» ----------
-- Un archivo por pareja: «proyecto/<pareja>.zip». Máximo 25 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('webs', 'webs', false, 26214400, array['application/zip', 'application/x-zip-compressed', 'application/octet-stream'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "webs: el alumno sube la de su pareja" on storage.objects;
create policy "webs: el alumno sube la de su pareja" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'webs' and name = 'proyecto/' || public.mi_pareja('proyecto') || '.zip');

drop policy if exists "webs: el alumno la cambia" on storage.objects;
create policy "webs: el alumno la cambia" on storage.objects
  for update to authenticated
  using (bucket_id = 'webs' and name = 'proyecto/' || public.mi_pareja('proyecto') || '.zip')
  with check (bucket_id = 'webs' and name = 'proyecto/' || public.mi_pareja('proyecto') || '.zip');

-- Para sobrescribir (upsert) Storage también necesita poder leerla.
drop policy if exists "webs: el alumno ve la suya" on storage.objects;
create policy "webs: el alumno ve la suya" on storage.objects
  for select to authenticated
  using (bucket_id = 'webs' and name = 'proyecto/' || public.mi_pareja('proyecto') || '.zip');

drop policy if exists "webs: el profesor todo" on storage.objects;
create policy "webs: el profesor todo" on storage.objects
  for all to authenticated
  using (bucket_id = 'webs' and public.soy_profesor())
  with check (bucket_id = 'webs' and public.soy_profesor());

-- Que la API vea ya las tablas nuevas.
notify pgrst, 'reload schema';
