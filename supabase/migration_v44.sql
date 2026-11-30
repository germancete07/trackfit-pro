-- migration_v44: fotos de progreso privadas + retiro del puente de invitaciones
--
-- >>> NO APLICAR AHORA. Va DESPUÉS de que el deploy de esta rama esté <<<
-- >>> activo en producción (verificar el hash del commit en Vercel).   <<<
--
-- Con la versión vieja de `main`:
--   * las fotos nuevas se verían rotas (usa URLs públicas);
--   * las invitaciones de Configuración quedarían sin entrenador.
-- Datos existentes: 0 fotos en progress_photos al 2026-11-29. Idempotente.

BEGIN;

UPDATE storage.buckets
   SET public = false,
       file_size_limit = 10485760, -- 10 MB
       allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif']
 WHERE id = 'progress-photos';

DROP POLICY IF EXISTS "Public read progress photos" ON storage.objects;
DROP POLICY IF EXISTS "progress_photos_private_read" ON storage.objects;
CREATE POLICY "progress_photos_private_read" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'progress-photos' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (SELECT 1 FROM public.profiles p
                 WHERE p.id::text = (storage.foldername(objects.name))[1]
                   AND p.trainer_id = auth.uid())));

-- El código nuevo vincula explícitamente: el puente de v39 ya no hace falta.
DROP TRIGGER IF EXISTS on_auth_user_invited ON auth.users;
DROP FUNCTION IF EXISTS public.link_invited_student();

COMMIT;

-- VERIFICACIÓN (false, 0):
-- SELECT (SELECT public FROM storage.buckets WHERE id='progress-photos') AS publico,
--        (SELECT count(*) FROM pg_policies WHERE policyname='Public read progress photos') AS policy_vieja;

-- ROLLBACK (dejar el bucket público otra vez y recrear la policy de lectura):
-- UPDATE storage.buckets SET public = true WHERE id = 'progress-photos';
-- CREATE POLICY "Public read progress photos" ON storage.objects FOR SELECT USING (bucket_id = 'progress-photos');
-- Además, correr de nuevo SOLO el bloque "PUENTE" de v39.
