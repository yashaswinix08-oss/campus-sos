DROP POLICY "public read items" ON public.items;

CREATE POLICY "public read open items"
ON public.items
FOR SELECT
TO anon, authenticated
USING (status <> 'closed'::item_status);

CREATE POLICY "owner or admin read all items"
ON public.items
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));