/* ============================================================
   Campus — conexión con Supabase

   Los dos valores salen de Supabase → Project Settings → API.
   La clave "anon" (o "publishable") es pública a propósito: puede ir
   en un repositorio público porque, sin las reglas RLS de
   supabase/esquema.sql, no da acceso a nada.

   NUNCA pongas aquí la clave "service_role" (o "secret"): esa se
   salta todas las reglas.

   Mientras estén vacíos, el campus está apagado y la web funciona
   exactamente igual que antes.
   ============================================================ */

window.CAMPUS_CONFIG = {
  url: 'https://nhjfqiyovebhvppimboc.supabase.co',
  claveAnon: 'sb_publishable_l5Pw4P5T2ljsEgcYOqyzjw_TJtSMUMr'
};
