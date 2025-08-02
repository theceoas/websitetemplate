-- Product Variants Setup for Bedz&Buttonz Enhanced Product Management
-- Run this script in your Supabase SQL Editor to set up proper variant support

-- Check if product_variants table exists, if not create it
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'product_variants') THEN
        
        -- Create the product_variants table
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

        RAISE NOTICE 'Created product_variants table with indexes';
    ELSE
        RAISE NOTICE 'product_variants table already exists';
    END IF;
END $$;

-- Ensure trigger function exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create or replace the trigger
DROP TRIGGER IF EXISTS update_product_variants_updated_at ON product_variants;
CREATE TRIGGER update_product_variants_updated_at
    BEFORE UPDATE ON product_variants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update products table to ensure proper columns exist
DO $$
BEGIN
    -- Add missing columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'track_inventory') THEN
        ALTER TABLE products ADD COLUMN track_inventory BOOLEAN DEFAULT TRUE;
        RAISE NOTICE 'Added track_inventory column to products table';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'low_stock_threshold') THEN
        ALTER TABLE products ADD COLUMN low_stock_threshold INTEGER DEFAULT 5;
        RAISE NOTICE 'Added low_stock_threshold column to products table';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'inventory_quantity') THEN
        ALTER TABLE products ADD COLUMN inventory_quantity INTEGER DEFAULT 0;
        RAISE NOTICE 'Added inventory_quantity column to products table';
    END IF;
END $$;

-- Create the enhanced products view with variants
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
                'inventory_quantity', pv.inventory_quantity,
                'size', pv.size,
                'color', pv.color,
                'material', pv.material,
                'pattern', pv.pattern,
                'weight', pv.weight,
                'dimensions', pv.dimensions,
                'is_active', pv.is_active,
                'is_default', pv.is_default,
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
     
    -- Total inventory from variants or main product
    CASE 
        WHEN (SELECT COUNT(*) FROM product_variants WHERE product_id = p.id AND is_active = true) > 0 THEN
            (SELECT COALESCE(SUM(pv.inventory_quantity), 0) 
             FROM product_variants pv 
             WHERE pv.product_id = p.id AND pv.is_active = true)
        ELSE p.inventory_quantity
    END as total_inventory,
    
    -- Has variants flag
    (SELECT COUNT(*) > 0 FROM product_variants WHERE product_id = p.id AND is_active = true) as has_variants

FROM products p
WHERE p.is_active = true;

-- Add helpful comments
COMMENT ON TABLE product_variants IS 'Product variants for handling different sizes, colors, and options with individual inventory tracking';
COMMENT ON COLUMN product_variants.dimensions IS 'JSON object storing length, width, height, fitted_depth in cm';
COMMENT ON COLUMN product_variants.variant_data IS 'Flexible JSON field for additional variant attributes';
COMMENT ON VIEW products_with_variants IS 'Enhanced products view with variants aggregated for easy querying';

-- Sample data setup function
CREATE OR REPLACE FUNCTION create_sample_product_with_variants()
RETURNS UUID AS $$
DECLARE
    sheet_product_id UUID;
BEGIN
    -- Insert sample product
    INSERT INTO products (
        title,
        slug,
        description,
        short_description,
        price,
        sku,
        is_active,
        track_inventory,
        material,
        care_instructions
    ) VALUES (
        'Premium Cotton Sheet Set',
        'premium-cotton-sheet-set',
        'Luxurious 100% cotton sheet set with deep pockets and silky smooth finish. Perfect for any bedroom with multiple size and color options.',
        'Premium cotton sheets available in multiple sizes and colors',
        89.99,
        'COTTON-SHEET-001',
        true,
        false, -- Track at variant level
        '100% Egyptian Cotton',
        'Machine wash cold. Tumble dry low. Do not bleach.'
    ) 
    ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        updated_at = NOW()
    RETURNING id INTO sheet_product_id;

    -- Create variants for different sizes and colors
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
        is_active,
        dimensions
    ) VALUES 
    -- Twin variants
    (sheet_product_id, 'Twin - White', 'COTTON-SHEET-001-TW-WHT', 89.99, 109.99, 'Twin', 'White', '100% Cotton', 25, 1, true, '{"length": 190, "width": 99, "fitted_depth": 35}'),
    (sheet_product_id, 'Twin - Gray', 'COTTON-SHEET-001-TW-GRY', 89.99, 109.99, 'Twin', 'Gray', '100% Cotton', 15, 2, true, '{"length": 190, "width": 99, "fitted_depth": 35}'),
    
    -- Queen variants
    (sheet_product_id, 'Queen - White', 'COTTON-SHEET-001-QN-WHT', 129.99, 149.99, 'Queen', 'White', '100% Cotton', 30, 3, true, '{"length": 200, "width": 150, "fitted_depth": 35}'),
    (sheet_product_id, 'Queen - Gray', 'COTTON-SHEET-001-QN-GRY', 129.99, 149.99, 'Queen', 'Gray', '100% Cotton', 18, 4, true, '{"length": 200, "width": 150, "fitted_depth": 35}'),
    (sheet_product_id, 'Queen - Navy', 'COTTON-SHEET-001-QN-NVY', 129.99, 149.99, 'Queen', 'Navy', '100% Cotton', 12, 5, true, '{"length": 200, "width": 150, "fitted_depth": 35}'),
    
    -- King variants
    (sheet_product_id, 'King - White', 'COTTON-SHEET-001-KG-WHT', 149.99, 179.99, 'King', 'White', '100% Cotton', 15, 6, true, '{"length": 200, "width": 180, "fitted_depth": 35}'),
    (sheet_product_id, 'King - Gray', 'COTTON-SHEET-001-KG-GRY', 149.99, 179.99, 'King', 'Gray', '100% Cotton', 8, 7, true, '{"length": 200, "width": 180, "fitted_depth": 35}')
    
    ON CONFLICT (sku) DO NOTHING;

    -- Update parent product with aggregated data
    UPDATE products 
    SET 
        price = (SELECT MIN(price) FROM product_variants WHERE product_id = sheet_product_id AND is_active = true),
        inventory_quantity = (SELECT SUM(inventory_quantity) FROM product_variants WHERE product_id = sheet_product_id AND is_active = true),
        low_stock_threshold = 10
    WHERE id = sheet_product_id;

    RETURN sheet_product_id;
END;
$$ LANGUAGE plpgsql;

-- Final verification and setup
DO $$
DECLARE
    variant_count INTEGER;
BEGIN
    -- Check if variants exist
    SELECT COUNT(*) INTO variant_count FROM product_variants;
    
    RAISE NOTICE '=== PRODUCT VARIANTS SETUP COMPLETE ===';
    RAISE NOTICE 'Current variant count: %', variant_count;
    
    IF variant_count = 0 THEN
        RAISE NOTICE 'No variants found. You can create sample data by running:';
        RAISE NOTICE 'SELECT create_sample_product_with_variants();';
    END IF;
    
    RAISE NOTICE 'Enhanced ProductForm is now ready to use!';
    RAISE NOTICE 'Features enabled:';
    RAISE NOTICE '- Individual variant stock tracking';
    RAISE NOTICE '- Size/color/material management';
    RAISE NOTICE '- Automatic parent product updates';
    RAISE NOTICE '- Smart inventory aggregation';
END $$; 