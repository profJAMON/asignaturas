-- ============================================================
--  Campus — 07: panel del alumno (03/12/2026)
-- ============================================================
--  «Te falta entregar» necesita saber qué sesiones se han hecho de
--  verdad. Regla de Carles (03/12/2026): si nadie del grupo entrega
--  una sesión, es que no se hizo y no cuenta. El alumno no puede leer
--  las entregas de los demás (RLS), así que esta función le dice
--  SOLO qué sesiones de su asignatura ha entregado alguien de su
--  grupo, sin decir quién: ni correos ni nombres.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  02-respuestas.sql y 06-avisos.sql. Se puede repetir sin romper nada.
-- ============================================================

create or replace function public.sesiones_hechas(asig text)
returns table (sesion_id text, primera timestamptz)
language sql stable security definer set search_path = public
as $$
  select e.sesion_id, min(e.entregada)
  from public.entregas e
  join public.lista_clase l on l.correo = e.correo
  where e.asignatura_id = asig
    and (public.soy_profesor() or public.estoy_matriculado(asig))
    and (public.soy_profesor() or l.grupo_id is not distinct from public.mi_grupo())
  group by e.sesion_id
$$;

revoke all on function public.sesiones_hechas(text) from public, anon;
grant execute on function public.sesiones_hechas(text) to authenticated;
