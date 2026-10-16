DROP POLICY IF EXISTS "view photos of visible items" ON storage.objects;
CREATE POLICY "owners or admins view item photos" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'item-photos' AND (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    OR public.has_role((select auth.uid()), 'admin')
  )
);