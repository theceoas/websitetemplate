-- Create storage bucket for product images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5MB in bytes
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
);

-- Set up RLS policies for the storage bucket
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'product-images' );

CREATE POLICY "Admin Upload"
ON storage.objects FOR INSERT
WITH CHECK ( 
  bucket_id = 'product-images' 
  AND auth.uid() IN (
    SELECT id FROM profiles WHERE role = 'admin'
  )
);

CREATE POLICY "Admin Update"
ON storage.objects FOR UPDATE
USING ( 
  bucket_id = 'product-images' 
  AND auth.uid() IN (
    SELECT id FROM profiles WHERE role = 'admin'
  )
);

CREATE POLICY "Admin Delete"
ON storage.objects FOR DELETE
USING ( 
  bucket_id = 'product-images' 
  AND auth.uid() IN (
    SELECT id FROM profiles WHERE role = 'admin'
  )
); 