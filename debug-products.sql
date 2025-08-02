-- Debug Products Issue & Fix RLS Policies
-- Run this in your Supabase SQL Editor

-- 1. Check if products exist
SELECT 'Total products in database:' as check_type, COUNT(*) as count FROM products;

-- 2. Check if your user has admin role
SELECT 'Your user role:' as check_type, role as count FROM profiles WHERE id = '17aecd4a-0468-43a7-951c-06bfe30b0594';

-- 3. Check if RLS is enabled on products table
SELECT 'RLS enabled on products:' as check_type, 
       CASE WHEN relrowsecurity THEN 'YES' ELSE 'NO' END as count
FROM pg_class WHERE relname = 'products';

-- 4. List existing RLS policies on products table
SELECT 'RLS policies on products:' as check_type, policyname as count 
FROM pg_policy WHERE polrelid = (SELECT oid FROM pg_class WHERE relname = 'products');

-- 5. Check recent products
SELECT 'Recent products:' as info, title, is_active, created_at 
FROM products 
ORDER BY created_at DESC 
LIMIT 5;

-- 6. Fix: Ensure your user is admin
UPDATE profiles 
SET role = 'admin', is_active = true 
WHERE id = '17aecd4a-0468-43a7-951c-06bfe30b0594';

-- 7. Create/Update RLS policies for products table
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Enable read access for all users" ON products;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON products;
DROP POLICY IF EXISTS "Enable update for authenticated users only" ON products;
DROP POLICY IF EXISTS "Enable delete for authenticated users only" ON products;

-- Create comprehensive RLS policies
CREATE POLICY "Enable read access for all users" ON products
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON products
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users only" ON products
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Enable delete for authenticated users only" ON products
    FOR DELETE USING (auth.role() = 'authenticated');

-- Enable RLS on products table
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Same for product_variants
DROP POLICY IF EXISTS "Enable read access for all users" ON product_variants;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON product_variants;
DROP POLICY IF EXISTS "Enable update for authenticated users only" ON product_variants;
DROP POLICY IF EXISTS "Enable delete for authenticated users only" ON product_variants;

CREATE POLICY "Enable read access for all users" ON product_variants
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON product_variants
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users only" ON product_variants
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Enable delete for authenticated users only" ON product_variants
    FOR DELETE USING (auth.role() = 'authenticated');

ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- Fix other tables that might need RLS policies
-- Categories
DROP POLICY IF EXISTS "Enable read access for all users" ON categories;
CREATE POLICY "Enable read access for all users" ON categories
    FOR SELECT USING (true);
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Collections  
DROP POLICY IF EXISTS "Enable read access for all users" ON collections;
CREATE POLICY "Enable read access for all users" ON collections
    FOR SELECT USING (true);
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;

-- Product Categories junction
DROP POLICY IF EXISTS "Enable read access for all users" ON product_categories;
CREATE POLICY "Enable read access for all users" ON product_categories
    FOR SELECT USING (true);
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;

-- Product Collections junction
DROP POLICY IF EXISTS "Enable read access for all users" ON product_collections;
CREATE POLICY "Enable read access for all users" ON product_collections
    FOR SELECT USING (true);
ALTER TABLE product_collections ENABLE ROW LEVEL SECURITY;

-- Final verification
DO $$
BEGIN
    RAISE NOTICE '=== PRODUCTS DEBUG & FIX COMPLETE ===';
    RAISE NOTICE 'Admin user: 17aecd4a-0468-43a7-951c-06bfe30b0594';
    RAISE NOTICE 'RLS policies created for all product-related tables';
    RAISE NOTICE 'Products should now be visible in both admin and frontend';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Refresh your browser';
    RAISE NOTICE '2. Check /admin/products';
    RAISE NOTICE '3. Check /products';
    RAISE NOTICE '4. If still not working, check browser console for errors';
END $$; 