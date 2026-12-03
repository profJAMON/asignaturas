-- ============================================================
--  Campus — 05: imagen de cada alumno (03/12/2026)
-- ============================================================
--  Cada alumno puede subir una imagen (la que quiera, NADA de fotos
--  de personas), que sale en la entrada («Hola de nuevo») y, más
--  adelante, en su panel. Visto bueno de protección de datos:
--  03/12/2026 (según Carles).
--
--  · Storage: cubo público "imagenes", máximo 1 MB, solo JPG, PNG o
--    WebP. La web la reduce a 256 × 256 antes de subirla.
--    Ruta: <id de usuario>/imagen.jpg (sin correo ni nombre en la URL).
--  · Tabla imagenes: qué imagen tiene cada correo, para que el
--    profesor las vea todas con el nombre y pueda borrarlas.
--  · El alumno solo toca la suya; el profesor puede ver y borrar todas.
--
--  Ejecutarlo una vez en Supabase → SQL Editor. Se puede repetir.
--  Necesita esquema.sql (mi_correo, soy_profesor).
-- ============================================================

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- La carpeta (primer trozo de la ruta) es el id del usuario.
drop policy if exists "imagenes: ver la suya o profesor" on storage.objects;
create policy "imagenes: ver la suya o profesor" on storage.objects
  for select to authenticated
  using (bucket_id = 'imagenes' and ((storage.foldername(name))[1] = auth.uid()::text or public.soy_profesor()));

drop policy if exists "imagenes: subir la suya" on storage.objects;
create policy "imagenes: subir la suya" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'imagenes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "imagenes: cambiar la suya" on storage.objects;
create policy "imagenes: cambiar la suya" on storage.objects
  for update to authenticated
  using (bucket_id = 'imagenes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'imagenes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "imagenes: borrar la suya o profesor" on storage.objects;
create policy "imagenes: borrar la suya o profesor" on storage.objects
  for delete to authenticated
  using (bucket_id = 'imagenes' and ((storage.foldername(name))[1] = auth.uid()::text or public.soy_profesor()));

-- ---------- Tabla ----------
create table if not exists public.imagenes (
  correo   text primary key references public.lista_clase(correo) on delete cascade,
  ruta     text not null,
  cambiado timestamptz not null default now()
);

alter table public.imagenes enable row level security;

drop policy if exists "imagenes: leer la suya o profesor" on public.imagenes;
create policy "imagenes: leer la suya o profesor" on public.imagenes
  for select to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

drop policy if exists "imagenes: poner la suya" on public.imagenes;
create policy "imagenes: poner la suya" on public.imagenes
  for insert to authenticated
  with check (correo = public.mi_correo());

drop policy if exists "imagenes: cambiar la suya" on public.imagenes;
create policy "imagenes: cambiar la suya" on public.imagenes
  for update to authenticated
  using (correo = public.mi_correo())
  with check (correo = public.mi_correo());

drop policy if exists "imagenes: borrar la suya o profesor" on public.imagenes;
create policy "imagenes: borrar la suya o profesor" on public.imagenes
  for delete to authenticated
  using (correo = public.mi_correo() or public.soy_profesor());

grant select, insert, update, delete on public.imagenes to authenticated;
