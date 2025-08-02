-- Enhanced Product Variants System for Multiple Sizes
-- This version handles existing tables and missing columns properly

-- First, let's drop the existing table if it exists and recreate it properly
DROP TABLE IF EXISTS product_variants CASCADE;

-- Create the product_variants table with all required columns
CREATE TABLE product_variants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  
  -- Variant identification
  title VARCHAR(255) NOT NULL,
  sku VARCHAR(100) UNIQUE NOT NULL,
  
  -- Pricing
  price DECIMAL(10,2) NOT NULL,
  compare_at_price DECIMAL(10,2),
  cost_price DECIMAL(10,2),
  
  -- Inventory
  inventory_quantity INTEGER DEFAULT 0,
  track_inventory BOOLEAN DEFAULT true,
  allow_backorder BOOLEAN DEFAULT false,
  
  -- Physical properties
  weight DECIMAL(8,3),
  dimensions JSONB,
  
  -- Variant attributes
  size VARCHAR(50),
  color VARCHAR(50),
  material VARCHAR(100),
  pattern VARCHAR(50),
  
  -- Additional variant data
  variant_data JSONB DEFAULT '{}',
  
  -- Ordering and status
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX idx_product_variants_sku ON product_variants(sku);
CREATE INDEX idx_product_variants_active ON product_variants(is_active);
CREATE INDEX idx_product_variants_size ON product_variants(size);
CREATE INDEX idx_product_variants_color ON product_variants(color);

-- Create or replace the trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create the trigger
DROP TRIGGER IF EXISTS update_product_variants_updated_at ON product_variants;
CREATE TRIGGER update_product_variants_updated_at 
    BEFORE UPDATE ON product_variants 
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Enable RLS
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Allow read access to active product variants" ON product_variants;
DROP POLICY IF EXISTS "Allow full access to product variants for authenticated users" ON product_variants;

-- Create RLS policies
CREATE POLICY "Allow read access to active product variants" ON product_variants
    FOR SELECT USING (is_active = true);

CREATE POLICY "Allow full access to product variants for authenticated users" ON product_variants
    FOR ALL USING (auth.role() = 'authenticated');

-- Sample data: Create a luxury sheet set with variants
DO $$
DECLARE
    sheet_product_id UUID;
BEGIN
    -- First, let's insert or update the main product
    INSERT INTO products (
        title,
        slug,
        description,
        price,
        sku,
        is_active,
        track_inventory
    ) VALUES (
        'Luxury Cotton Sheet Set',
        'luxury-cotton-sheet-set',
        'Premium 100% cotton sheet set with deep pockets and silky smooth finish. Available in multiple sizes and colors.',
        89.99,
        'SHEET-LUX-001',
        true,
        false
    ) 
    ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        updated_at = NOW()
    RETURNING id INTO sheet_product_id;

    -- Now create the variants
    INSERT INTO product_variants (
        product_id,
        title,
        sku,
        price,
        compare_at_price,
        size,
        color,
        material,
        inventory_quantity,
        sort_order,
        is_default,
        dimensions,
        is_active
    ) VALUES 
    -- Twin Size
    (sheet_product_id, 'Twin Size - White', 'SHEET-LUX-001-TW-WHT', 89.99, 109.99, 'Twin', 'White', '100% Cotton', 25, 1, true, '{"length": 190, "width": 99, "fitted_depth": 35}', true),
    (sheet_product_id, 'Twin Size - Gray', 'SHEET-LUX-001-TW-GRY', 89.99, 109.99, 'Twin', 'Gray', '100% Cotton', 15, 2, false, '{"length": 190, "width": 99, "fitted_depth": 35}', true),
    
    -- Full Size
    (sheet_product_id, 'Full Size - White', 'SHEET-LUX-001-FL-WHT', 109.99, 129.99, 'Full', 'White', '100% Cotton', 20, 3, false, '{"length": 190, "width": 135, "fitted_depth": 35}', true),
    (sheet_product_id, 'Full Size - Gray', 'SHEET-LUX-001-FL-GRY', 109.99, 129.99, 'Full', 'Gray', '100% Cotton', 12, 4, false, '{"length": 190, "width": 135, "fitted_depth": 35}', true),
    
    -- Queen Size  
    (sheet_product_id, 'Queen Size - White', 'SHEET-LUX-001-QN-WHT', 129.99, 149.99, 'Queen', 'White', '100% Cotton', 30, 5, false, '{"length": 200, "width": 150, "fitted_depth": 35}', true),
    (sheet_product_id, 'Queen Size - Gray', 'SHEET-LUX-001-QN-GRY', 129.99, 149.99, 'Queen', 'Gray', '100% Cotton', 18, 6, false, '{"length": 200, "width": 150, "fitted_depth": 35}', true),
    (sheet_product_id, 'Queen Size - Navy', 'SHEET-LUX-001-QN-NVY', 129.99, 149.99, 'Queen', 'Navy', '100% Cotton', 10, 7, false, '{"length": 200, "width": 150, "fitted_depth": 35}', true),
    
    -- King Size
    (sheet_product_id, 'King Size - White', 'SHEET-LUX-001-KG-WHT', 149.99, 179.99, 'King', 'White', '100% Cotton', 15, 8, false, '{"length": 200, "width": 180, "fitted_depth": 35}', true),
    (sheet_product_id, 'King Size - Gray', 'SHEET-LUX-001-KG-GRY', 149.99, 179.99, 'King', 'Gray', '100% Cotton', 8, 9, false, '{"length": 200, "width": 180, "fitted_depth": 35}', true),
    
    -- California King Size  
    (sheet_product_id, 'California King - White', 'SHEET-LUX-001-CK-WHT', 159.99, 189.99, 'California King', 'White', '100% Cotton', 12, 10, false, '{"length": 215, "width": 180, "fitted_depth": 35}', true),
    (sheet_product_id, 'California King - Gray', 'SHEET-LUX-001-CK-GRY', 159.99, 189.99, 'California King', 'Gray', '100% Cotton', 6, 11, false, '{"length": 215, "width": 180, "fitted_depth": 35}', true);

    -- Update the main product price to show the range
    UPDATE products 
    SET 
        price = (SELECT MIN(price) FROM product_variants WHERE product_id = sheet_product_id AND is_active = true),
        track_inventory = false
    WHERE id = sheet_product_id;

    RAISE NOTICE 'Successfully created product variants for product ID: %', sheet_product_id;
    RAISE NOTICE 'Created % variants', (SELECT COUNT(*) FROM product_variants WHERE product_id = sheet_product_id);
END $$;

-- Create the view for easier querying
DROP VIEW IF EXISTS products_with_variants;
CREATE VIEW products_with_variants AS
SELECT 
    p.*,
    COALESCE(
        (SELECT json_agg(
            json_build_object(
                'id', pv.id,
                'title', pv.title,
                'sku', pv.sku,
                'price', pv.price,
                'compare_at_price', pv.compare_at_price,
                'size', pv.size,
                'color', pv.color,
                'material', pv.material,
                'inventory_quantity', pv.inventory_quantity,
                'is_default', pv.is_default,
                'is_active', pv.is_active,
                'dimensions', pv.dimensions,
                'sort_order', pv.sort_order
            ) ORDER BY pv.sort_order
        ) FROM product_variants pv 
        WHERE pv.product_id = p.id AND pv.is_active = true),
        '[]'::json
    ) as variants,
    
    -- Price range
    CASE 
        WHEN (SELECT COUNT(*) FROM product_variants WHERE product_id = p.id AND is_active = true) > 1 THEN
            (SELECT MIN(price) FROM product_variants WHERE product_id = p.id AND is_active = true)
        ELSE p.price
    END as price_from,
    
    CASE 
        WHEN (SELECT COUNT(*) FROM product_variants WHERE product_id = p.id AND is_active = true) > 1 THEN
            (SELECT MAX(price) FROM product_variants WHERE product_id = p.id AND is_active = true)
        ELSE p.price
    END as price_to,
    
    -- Available options
    (SELECT array_agg(DISTINCT pv.size ORDER BY pv.size) 
     FROM product_variants pv 
     WHERE pv.product_id = p.id AND pv.is_active = true AND pv.size IS NOT NULL) as available_sizes,
     
    (SELECT array_agg(DISTINCT pv.color ORDER BY pv.color) 
     FROM product_variants pv 
     WHERE pv.product_id = p.id AND pv.is_active = true AND pv.color IS NOT NULL) as available_colors,
     
    -- Total inventory
    (SELECT COALESCE(SUM(pv.inventory_quantity), 0) 
     FROM product_variants pv 
     WHERE pv.product_id = p.id AND pv.is_active = true) as total_inventory,
     
    -- Has variants flag
    (SELECT COUNT(*) > 0 FROM product_variants WHERE product_id = p.id AND is_active = true) as has_variants

FROM products p
WHERE p.is_active = true;

-- Add helpful comments
COMMENT ON TABLE product_variants IS 'Product variants for handling different sizes, colors, and options';
COMMENT ON COLUMN product_variants.dimensions IS 'JSON object storing length, width, height, fitted_depth in cm';
COMMENT ON COLUMN product_variants.variant_data IS 'Flexible JSON field for additional variant attributes';
COMMENT ON VIEW products_with_variants IS 'Products with their variants aggregated for easy querying';

-- Final verification
SELECT 
    'Products created:' as description, 
    COUNT(*) as count 
FROM products 
WHERE title LIKE '%Luxury Cotton%'
UNION ALL
SELECT 
    'Variants created:', 
    COUNT(*) 
FROM product_variants
UNION ALL
SELECT 
    'View working:', 
    COUNT(*) 
FROM products_with_variants 
WHERE title LIKE '%Luxury Cotton%'; 