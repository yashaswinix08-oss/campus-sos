DROP POLICY IF EXISTS "signed-in users can view item photos" ON storage.objects;
CREATE POLICY "view photos of visible items" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'item-photos' AND (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.photo_url = storage.objects.name)
  )
);