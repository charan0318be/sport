-- Fix RLS policies for sports table - change to PERMISSIVE so admin can see ALL sports
DROP POLICY IF EXISTS "Admins can manage sports" ON public.sports;
DROP POLICY IF EXISTS "Anyone can view active sports" ON public.sports;

CREATE POLICY "Admins can manage all sports" 
ON public.sports 
FOR ALL 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view active sports" 
ON public.sports 
FOR SELECT 
USING (is_active = true);

-- Fix RLS policies for courts table
DROP POLICY IF EXISTS "Admins can manage courts" ON public.courts;
DROP POLICY IF EXISTS "Anyone can view active courts" ON public.courts;

CREATE POLICY "Admins can manage all courts" 
ON public.courts 
FOR ALL 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view active courts" 
ON public.courts 
FOR SELECT 
USING (is_active = true);

-- Fix RLS policies for cms_content table
DROP POLICY IF EXISTS "Admins can manage CMS content" ON public.cms_content;
DROP POLICY IF EXISTS "Anyone can view CMS content" ON public.cms_content;

CREATE POLICY "Admins can manage CMS content" 
ON public.cms_content 
FOR ALL 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view CMS content" 
ON public.cms_content 
FOR SELECT 
USING (true);

-- Add storage policies for sports-images bucket
CREATE POLICY "Admins can upload sport images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'sports-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update sport images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'sports-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete sport images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'sports-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view sport images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'sports-images');