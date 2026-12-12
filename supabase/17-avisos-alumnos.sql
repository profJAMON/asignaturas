-- ============================================================
--  Campus — 17: post-its para algunos alumnos (12/12/2026)
-- ============================================================
--  Al poner un aviso, el profesor elige «Todo el grupo» (como
--  hasta ahora) o «Algunos alumnos» y los marca en una lista.
--
--  · avisos.personal: true = solo para los alumnos apuntados en
--    avisos_para. false (lo de siempre) = para todo el grupo.
--  · avisos_para: a quién va cada aviso personal. Cada alumno solo
--    ve sus propias filas, así nadie sabe a quién más le ha salido.
--  · La regla de lectura de avisos añade: si es personal, solo lo
--    ve quien esté en avisos_para. El resto del código del alumno
--    no cambia: el servidor ya no le manda lo que no es suyo.
--
--  Se ejecuta una vez en Supabase → SQL Editor → Run, después de
--  06-avisos.sql. Se puede repetir sin romper nada.
--  Repo público: aquí solo tablas y reglas, nunca datos.
-- ============================================================

alter table public.avisos add column if not exists personal boolean not null default false;

create table if not exists public.avisos_para (
  aviso_id bigint not null references public.avisos (id) on delete cascade,
  correo   text not null references public.lista_clase (correo) on delete cascade on update cascade,
  primary key (aviso_id, correo)
);

create index if not exists avisos_para_correo on public.avisos_para (correo);

alter table public.avisos_para enable row level security;

drop policy if exists "avisos_para: leer" on public.avisos_para;
create policy "avisos_para: leer" on public.avisos_para
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

drop policy if exists "avisos_para: los pone el profesor" on public.avisos_para;
create policy "avisos_para: los pone el profesor" on public.avisos_para
  for all to authenticated
  using (public.soy_profesor())
  with check (public.soy_profesor());

-- Misma regla que en 06-avisos.sql + «si es personal, solo si va para mí».
drop policy if exists "avisos: leer" on public.avisos;
create policy "avisos: leer" on public.avisos
  for select to authenticated
  using (
    public.soy_profesor()
    or (
      desde <= current_date
      and (asignatura_id is null or public.estoy_matriculado(asignatura_id))
      and (grupo_id is null or grupo_id = public.mi_grupo())
      and (not personal or exists (
        select 1 from public.avisos_para p
        where p.aviso_id = avisos.id and p.correo = public.mi_correo()
      ))
    )
  );

grant select, insert, update, delete on public.avisos_para to authenticated;
grant select on public.avisos_para to service_role;  -- copia semanal a Drive
