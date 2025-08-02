-- Supabase Storage Setup for Bedz&Buttonz
-- Run this in your Supabase SQL Editor to create storage buckets

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('product-images', 'product-images', true, 52428800, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']),
  ('custom-orders', 'custom-orders', true, 52428800, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for product-images bucket
CREATE POLICY "Public can view product images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can upload product images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-images' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can update product images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'product-images' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can delete product images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'product-images' 
    AND auth.role() = 'authenticated'
  );

-- Create RLS policies for custom-orders bucket
CREATE POLICY "Public can view custom order images" ON storage.objects
  FOR SELECT USING (bucket_id = 'custom-orders');

CREATE POLICY "Authenticated users can upload custom order images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'custom-orders' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can update custom order images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'custom-orders' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can delete custom order images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'custom-orders' 
    AND auth.role() = 'authenticated'
  );

-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Verify setup
DO $$
BEGIN
    RAISE NOTICE '=== STORAGE SETUP COMPLETE ===';
    RAISE NOTICE 'Buckets created:';
    RAISE NOTICE '- product-images (for product photos)';
    RAISE NOTICE '- custom-orders (for custom order references)';
    RAISE NOTICE '';
    RAISE NOTICE 'Settings:';
    RAISE NOTICE '- Public access: enabled';
    RAISE NOTICE '- File size limit: 50MB';
    RAISE NOTICE '- Allowed formats: JPEG, PNG, WebP, GIF';
    RAISE NOTICE '- RLS policies: configured';
END $$; 