-- ============================================================
--  Campus — 20: permisos para la copia semanal completa (22/12/2026)
-- ============================================================
--  Da a copia-drive.gs permiso de LECTURA sobre las tablas que
--  faltaban en la copia: «Hoy damos», quiz, control de entrada y
--  web de pareja. No cambia datos. Se puede ejecutar más de una vez.
--  Si alguna tabla aún no existe, la salta y lo dice.
-- ============================================================

grant usage on schema public to service_role;

do $$
declare t text;
begin
  foreach t in array array[
    'ritmo',
    'quiz_preguntas', 'quiz_partidas', 'quiz_jugadores', 'quiz_respuestas',
    'control_partidas', 'control_hojas', 'control_respuestas',
    'web_parejas', 'web_entregas'
  ] loop
    if to_regclass('public.' || t) is null then
      raise notice 'Falta la tabla %: ejecuta antes su .sql y repite este.', t;
    else
      execute format('grant select on public.%I to service_role', t);
    end if;
  end loop;
end $$;

-- Comprobación: todo debe salir true.
select t as tabla,
       coalesce(has_table_privilege('service_role', to_regclass('public.' || t), 'select'), false) as se_copia
from unnest(array[
  'ritmo','quiz_preguntas','quiz_partidas','quiz_jugadores','quiz_respuestas',
  'control_partidas','control_hojas','control_respuestas','web_parejas','web_entregas']) t;
