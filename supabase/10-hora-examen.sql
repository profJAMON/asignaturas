-- ============================================================
--  Campus — 10: hora del examen (03/12/2026)
-- ============================================================
--  Carles (03/12/2026): una entrega «tarde» vale (como mucho un 5)
--  hasta la HORA del examen, no hasta el final de ese día. Por eso
--  cada examen guarda también su hora (hora de Mallorca).
--  Además, el alumno puede ver los exámenes de sus asignaturas y su
--  grupo (día y hora, nada más), para que «Te falta entregar» le diga
--  hasta cuándo puede entregar tarde.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  09-cuaderno.sql. Se puede repetir sin romper nada.
-- ============================================================

alter table public.examenes add column if not exists hora time;

drop policy if exists "examenes: el alumno los suyos" on public.examenes;
create policy "examenes: el alumno los suyos" on public.examenes
  for select to authenticated
  using (public.estoy_matriculado(asignatura_id) and grupo_id is not distinct from public.mi_grupo());
