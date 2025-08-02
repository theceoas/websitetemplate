-- Complete Database Setup for Bedz&Buttonz E-commerce Platform
-- Run this script in your Supabase SQL Editor to set up everything

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('customer', 'admin');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'address_type') THEN
        CREATE TYPE address_type AS ENUM ('shipping', 'billing');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
        CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'coupon_type') THEN
        CREATE TYPE coupon_type AS ENUM ('percentage', 'fixed', 'free_shipping');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'content_block_type') THEN
        CREATE TYPE content_block_type AS ENUM ('hero_banner', 'featured_collection', 'announcement', 'testimonial');
    END IF;
END $$;

-- Profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    role user_role DEFAULT 'customer',
    phone TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    marketing_consent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Collections table
CREATE TABLE IF NOT EXISTS collections (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    is_featured BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products table (MAIN TABLE - must be created before variants)
CREATE TABLE IF NOT EXISTS products (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    short_description TEXT,
    sku TEXT UNIQUE NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    compare_at_price DECIMAL(10,2),
    cost_price DECIMAL(10,2),
    track_inventory BOOLEAN DEFAULT TRUE,
    inventory_quantity INTEGER DEFAULT 0,
    low_stock_threshold INTEGER DEFAULT 5,
    weight DECIMAL(8,2),
    dimensions TEXT,
    material TEXT,
    care_instructions TEXT,
    images TEXT[] DEFAULT '{}',
    featured_image TEXT,
    seo_title TEXT,
    seo_description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Product variants table (NOW we can create this since products exists)
CREATE TABLE IF NOT EXISTS product_variants (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    
    -- Variant identification
    title TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    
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

-- Product categories junction table
CREATE TABLE IF NOT EXISTS product_categories (
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (product_id, category_id)
);

-- Product collections junction table
CREATE TABLE IF NOT EXISTS product_collections (
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    collection_id UUID REFERENCES collections(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (product_id, collection_id)
);

-- Addresses table
CREATE TABLE IF NOT EXISTS addresses (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type address_type NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    address_line_1 TEXT NOT NULL,
    address_line_2 TEXT,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'Nigeria',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Carts table
CREATE TABLE IF NOT EXISTS carts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    session_id TEXT,
    items JSONB DEFAULT '[]',
    subtotal DECIMAL(10,2) DEFAULT 0,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    email TEXT NOT NULL,
    status order_status DEFAULT 'pending',
    payment_status payment_status DEFAULT 'pending',
    payment_method TEXT,
    payment_reference TEXT,
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    shipping_amount DECIMAL(10,2) DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    currency TEXT DEFAULT 'NGN',
    shipping_address JSONB NOT NULL,
    billing_address JSONB NOT NULL,
    tracking_number TEXT,
    notes TEXT,
    delivery_method TEXT DEFAULT 'shipping' CHECK (delivery_method IN ('shipping', 'pickup')),
    pickup_date DATE,
    pickup_time TEXT,
    customer_phone TEXT,
    special_instructions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    product_variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    variant_title TEXT,
    sku TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    email TEXT,
    name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title TEXT,
    comment TEXT NOT NULL,
    is_approved BOOLEAN DEFAULT FALSE,
    is_verified_purchase BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Wishlists table
CREATE TABLE IF NOT EXISTS wishlists (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

-- Coupons table
CREATE TABLE IF NOT EXISTS coupons (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    type coupon_type NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    minimum_amount DECIMAL(10,2),
    usage_limit INTEGER,
    used_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    starts_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content blocks table
CREATE TABLE IF NOT EXISTS content_blocks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    key TEXT UNIQUE NOT NULL,
    type content_block_type NOT NULL,
    title TEXT,
    content TEXT,
    image_url TEXT,
    link_url TEXT,
    link_text TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Custom orders table for custom requests
CREATE TABLE IF NOT EXISTS custom_orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    product_type TEXT NOT NULL,
    description TEXT NOT NULL,
    budget_range TEXT,
    timeline TEXT,
    special_requirements TEXT,
    reference_images TEXT[] DEFAULT '{}',
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    ai_analysis JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_is_featured ON products(is_featured);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON product_variants(sku);
CREATE INDEX IF NOT EXISTS idx_product_variants_active ON product_variants(is_active);
CREATE INDEX IF NOT EXISTS idx_product_variants_size ON product_variants(size);
CREATE INDEX IF NOT EXISTS idx_product_variants_color ON product_variants(color);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_is_approved ON reviews(is_approved);
CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON wishlists(user_id);
CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id);
CREATE INDEX IF NOT EXISTS idx_carts_session_id ON carts(session_id);

-- Create functions for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_addresses_updated_at ON addresses;
CREATE TRIGGER update_addresses_updated_at BEFORE UPDATE ON addresses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_categories_updated_at ON categories;
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_collections_updated_at ON collections;
CREATE TRIGGER update_collections_updated_at BEFORE UPDATE ON collections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_product_variants_updated_at ON product_variants;
CREATE TRIGGER update_product_variants_updated_at BEFORE UPDATE ON product_variants FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_carts_updated_at ON carts;
CREATE TRIGGER update_carts_updated_at BEFORE UPDATE ON carts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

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

-- ADD ADMIN USER
-- Insert your admin profile (using the UUID you provided)
INSERT INTO profiles (
    id,
    email,
    full_name,
    role,
    is_active,
    marketing_consent
) VALUES (
    '17aecd4a-0468-43a7-951c-06bfe30b0594',
    'admin@bedznbuttunz.com',
    'Admin User',
    'admin',
    true,
    false
) ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    is_active = true,
    updated_at = NOW();

-- Create some initial categories
INSERT INTO categories (name, slug, description, is_active, sort_order) VALUES 
('Sheet Sets', 'sheet-sets', 'Complete bedding sheet sets', true, 1),
('Pillowcases', 'pillowcases', 'Individual pillowcases and pillow covers', true, 2),
('Comforters', 'comforters', 'Comforters and duvets', true, 3),
('Decorative Pillows', 'decorative-pillows', 'Decorative throw pillows', true, 4),
('Blankets', 'blankets', 'Throws and blankets', true, 5)
ON CONFLICT (slug) DO NOTHING;

-- Create some initial collections
INSERT INTO collections (name, slug, description, is_featured, is_active, sort_order) VALUES 
('Premium Cotton', 'premium-cotton', 'High-quality cotton bedding collection', true, true, 1),
('Luxury Collection', 'luxury-collection', 'Premium luxury bedding items', true, true, 2),
('Best Sellers', 'best-sellers', 'Our most popular bedding items', false, true, 3),
('New Arrivals', 'new-arrivals', 'Latest additions to our collection', false, true, 4)
ON CONFLICT (slug) DO NOTHING;

-- Sample data setup function
CREATE OR REPLACE FUNCTION create_sample_product_with_variants()
RETURNS UUID AS $$
DECLARE
    sheet_product_id UUID;
    category_id UUID;
    collection_id UUID;
BEGIN
    -- Get category and collection IDs
    SELECT id INTO category_id FROM categories WHERE slug = 'sheet-sets' LIMIT 1;
    SELECT id INTO collection_id FROM collections WHERE slug = 'premium-cotton' LIMIT 1;
    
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

    -- Add to category
    IF category_id IS NOT NULL THEN
        INSERT INTO product_categories (product_id, category_id) 
        VALUES (sheet_product_id, category_id)
        ON CONFLICT DO NOTHING;
    END IF;
    
    -- Add to collection
    IF collection_id IS NOT NULL THEN
        INSERT INTO product_collections (product_id, collection_id, sort_order) 
        VALUES (sheet_product_id, collection_id, 1)
        ON CONFLICT DO NOTHING;
    END IF;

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
    admin_count INTEGER;
BEGIN
    -- Check admin user
    SELECT COUNT(*) INTO admin_count FROM profiles WHERE role = 'admin';
    
    -- Check if variants exist
    SELECT COUNT(*) INTO variant_count FROM product_variants;
    
    RAISE NOTICE '=== BEDZ&BUTTONZ DATABASE SETUP COMPLETE ===';
    RAISE NOTICE 'Admin users: %', admin_count;
    RAISE NOTICE 'Product variants: %', variant_count;
    RAISE NOTICE 'Admin UUID: 17aecd4a-0468-43a7-951c-06bfe30b0594';
    
    IF variant_count = 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE 'To create sample product with variants, run:';
        RAISE NOTICE 'SELECT create_sample_product_with_variants();';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE 'Your enhanced product system is ready! 🚀';
    RAISE NOTICE 'Features available:';
    RAISE NOTICE '- Complete e-commerce database schema';
    RAISE NOTICE '- Product variants with individual stock tracking';
    RAISE NOTICE '- Admin user configured';
    RAISE NOTICE '- Categories and collections setup';
    RAISE NOTICE '- Enhanced ProductForm ready to use';
END $$; 