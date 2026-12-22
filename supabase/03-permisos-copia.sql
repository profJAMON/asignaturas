-- ============================================================
-- Permiso de lectura para la copia semanal a Drive (copia-drive.gs)
--
-- esquema.sql y 02-respuestas.sql ya lo incluyen desde el 02/12/2026.
-- Solo hace falta si se ejecutaron ANTES de esa fecha: la copia falla
-- con «permission denied for table grupos» (403, código 42501).
-- Se puede ejecutar las veces que haga falta.
-- ============================================================

grant usage on schema public to service_role;
grant select on public.grupos, public.asignaturas, public.lista_clase, public.matriculas,
                public.respuestas, public.entregas
  to service_role;
