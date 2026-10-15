DROP POLICY IF EXISTS "anyone can view item photos" ON storage.objects;

CREATE POLICY "signed-in users can view item photos"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'item-photos');