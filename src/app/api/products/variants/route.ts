import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET: Fetch variants for a specific product
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const productId = searchParams.get('product_id')

  if (!productId) {
    return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
  }

  try {
    const { data: variants, error } = await supabase
      .from('product_variants')
      .select('*')
      .eq('product_id', productId)
      .eq('is_active', true)
      .order('sort_order')

    if (error) throw error

    return NextResponse.json(variants || [])
  } catch (error: any) {
    console.error('Error fetching variants:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST: Create new variant
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  
  try {
    const variantData = await request.json()
    
    // Validate required fields
    if (!variantData.product_id || !variantData.title || !variantData.sku || !variantData.price) {
      return NextResponse.json({ 
        error: 'Missing required fields: product_id, title, sku, price' 
      }, { status: 400 })
    }

    // Check if SKU already exists
    const { data: existingSku } = await supabase
      .from('product_variants')
      .select('id')
      .eq('sku', variantData.sku)
      .single()

    if (existingSku) {
      return NextResponse.json({ 
        error: 'SKU already exists. Please use a unique SKU.' 
      }, { status: 400 })
    }

    const { data: newVariant, error } = await supabase
      .from('product_variants')
      .insert({
        product_id: variantData.product_id,
        title: variantData.title,
        sku: variantData.sku,
        price: variantData.price,
        compare_at_price: variantData.compare_at_price || null,
        cost_price: variantData.cost_price || null,
        inventory_quantity: variantData.inventory_quantity || 0,
        size: variantData.size || null,
        color: variantData.color || null,
        material: variantData.material || null,
        pattern: variantData.pattern || null,
        weight: variantData.weight || null,
        dimensions: variantData.dimensions ? JSON.stringify(variantData.dimensions) : null,
        is_active: variantData.is_active ?? true,
        sort_order: variantData.sort_order || 0
      })
      .select()
      .single()

    if (error) throw error

    // Update parent product inventory
    await updateParentProductInventory(variantData.product_id)

    return NextResponse.json(newVariant, { status: 201 })
  } catch (error: any) {
    console.error('Error creating variant:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PUT: Update variant
export async function PUT(request: NextRequest) {
  const supabase = await createClient()
  
  try {
    const { id, ...updateData } = await request.json()
    
    if (!id) {
      return NextResponse.json({ error: 'Variant ID is required' }, { status: 400 })
    }

    // Get current variant to check product_id
    const { data: currentVariant, error: fetchError } = await supabase
      .from('product_variants')
      .select('product_id')
      .eq('id', id)
      .single()

    if (fetchError) throw fetchError

    const { data: updatedVariant, error } = await supabase
      .from('product_variants')
      .update({
        title: updateData.title,
        sku: updateData.sku,
        price: updateData.price,
        compare_at_price: updateData.compare_at_price || null,
        cost_price: updateData.cost_price || null,
        inventory_quantity: updateData.inventory_quantity,
        size: updateData.size || null,
        color: updateData.color || null,
        material: updateData.material || null,
        pattern: updateData.pattern || null,
        weight: updateData.weight || null,
        dimensions: updateData.dimensions ? JSON.stringify(updateData.dimensions) : null,
        is_active: updateData.is_active ?? true,
        sort_order: updateData.sort_order,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    // Update parent product inventory
    await updateParentProductInventory(currentVariant.product_id)

    return NextResponse.json(updatedVariant)
  } catch (error: any) {
    console.error('Error updating variant:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE: Remove variant
export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const variantId = searchParams.get('id')

  if (!variantId) {
    return NextResponse.json({ error: 'Variant ID is required' }, { status: 400 })
  }

  try {
    // Get product_id before deletion
    const { data: variant, error: fetchError } = await supabase
      .from('product_variants')
      .select('product_id')
      .eq('id', variantId)
      .single()

    if (fetchError) throw fetchError

    const { error } = await supabase
      .from('product_variants')
      .delete()
      .eq('id', variantId)

    if (error) throw error

    // Update parent product inventory
    await updateParentProductInventory(variant.product_id)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting variant:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// Helper function to update parent product inventory summary
async function updateParentProductInventory(productId: string) {
  const supabase = await createClient()
  
  try {
    // Calculate total inventory and price range from active variants
    const { data: variants, error } = await supabase
      .from('product_variants')
      .select('inventory_quantity, price')
      .eq('product_id', productId)
      .eq('is_active', true)

    if (error) throw error

    const totalInventory = variants?.reduce((sum, v) => sum + v.inventory_quantity, 0) || 0
    const prices = variants?.map(v => v.price) || []
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0

    // Update parent product
    await supabase
      .from('products')
      .update({
        inventory_quantity: totalInventory,
        price: minPrice,
        low_stock_threshold: Math.max(5, Math.floor(totalInventory * 0.1)),
        updated_at: new Date().toISOString()
      })
      .eq('id', productId)

  } catch (error) {
    console.error('Error updating parent product inventory:', error)
  }
} 