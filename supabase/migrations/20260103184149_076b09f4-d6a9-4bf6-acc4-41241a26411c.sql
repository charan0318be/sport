-- Create storage bucket for sports images
INSERT INTO storage.buckets (id, name, public) VALUES ('sports-images', 'sports-images', true);

-- Create policy for admins to upload images
CREATE POLICY "Admins can upload sports images"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'sports-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Create policy for admins to update images
CREATE POLICY "Admins can update sports images"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'sports-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Create policy for admins to delete images
CREATE POLICY "Admins can delete sports images"
ON storage.objects
FOR DELETE
USING (bucket_id = 'sports-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Create policy for public read access
CREATE POLICY "Anyone can view sports images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'sports-images');