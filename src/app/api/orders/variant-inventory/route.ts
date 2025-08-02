import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// POST: Update variant inventory (reduce on order, restore on cancellation)
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  
  try {
    const { action, items } = await request.json()
    
    if (!action || !items || !Array.isArray(items)) {
      return NextResponse.json({ 
        error: 'Invalid request. Need action and items array.' 
      }, { status: 400 })
    }

    console.log(`🔄 Processing variant inventory ${action} for ${items.length} items`)

    const results = []

    for (const item of items) {
      try {
        let targetTable = 'products'
        let targetId = item.product_id
        
        // If item has a variant_id, update variant instead of main product
        if (item.product_variant_id) {
          targetTable = 'product_variants'
          targetId = item.product_variant_id
        }

        // Get current inventory
        const { data: currentItem, error: fetchError } = await supabase
          .from(targetTable)
          .select('inventory_quantity, track_inventory, title, sku')
          .eq('id', targetId)
          .single()

        if (fetchError) {
          console.error(`❌ Failed to fetch ${targetTable} ${targetId}:`, fetchError)
          results.push({
            item_id: targetId,
            success: false,
            error: fetchError.message
          })
          continue
        }

        // Skip if inventory tracking is disabled
        if (!currentItem.track_inventory && targetTable === 'products') {
          console.log(`⏭️ Skipping inventory update for product ${targetId} - tracking disabled`)
          results.push({
            item_id: targetId,
            success: true,
            message: 'Inventory tracking disabled'
          })
          continue
        }

        let newQuantity = currentItem.inventory_quantity

        if (action === 'reduce') {
          // Reduce inventory (order placed)
          newQuantity = Math.max(0, currentItem.inventory_quantity - item.quantity)
        } else if (action === 'restore') {
          // Restore inventory (order cancelled/refunded)
          newQuantity = currentItem.inventory_quantity + item.quantity
        } else {
          results.push({
            item_id: targetId,
            success: false,
            error: 'Invalid action. Use "reduce" or "restore"'
          })
          continue
        }

        // Update inventory
        const { error: updateError } = await supabase
          .from(targetTable)
          .update({ 
            inventory_quantity: newQuantity,
            updated_at: new Date().toISOString()
          })
          .eq('id', targetId)

        if (updateError) {
          console.error(`❌ Failed to update ${targetTable} ${targetId}:`, updateError)
          results.push({
            item_id: targetId,
            success: false,
            error: updateError.message
          })
        } else {
          console.log(`✅ Updated ${targetTable} ${targetId}: ${currentItem.inventory_quantity} → ${newQuantity}`)
          results.push({
            item_id: targetId,
            success: true,
            old_quantity: currentItem.inventory_quantity,
            new_quantity: newQuantity,
            change: newQuantity - currentItem.inventory_quantity
          })

          // If we updated a variant, also update the parent product summary
          if (targetTable === 'product_variants') {
            await updateParentProductInventory(item.product_id)
          }
        }

      } catch (itemError: any) {
        console.error(`❌ Error processing item ${item.product_id}:`, itemError)
        results.push({
          item_id: item.product_id,
          success: false,
          error: itemError.message
        })
      }
    }

    const successCount = results.filter(r => r.success).length
    const failureCount = results.length - successCount

    console.log(`✅ Variant inventory ${action} completed: ${successCount} success, ${failureCount} failures`)

    return NextResponse.json({
      success: failureCount === 0,
      action,
      results,
      summary: {
        total: results.length,
        successful: successCount,
        failed: failureCount
      }
    })

  } catch (error: any) {
    console.error('💥 Variant inventory update error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// GET: Check variant inventory for cart items
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const itemsParam = searchParams.get('items')

  if (!itemsParam) {
    return NextResponse.json({ error: 'Items parameter required' }, { status: 400 })
  }

  try {
    const items = JSON.parse(itemsParam)
    const inventoryData: Record<string, any> = {}

    for (const item of items) {
      const targetTable = item.product_variant_id ? 'product_variants' : 'products'
      const targetId = item.product_variant_id || item.product_id

      const { data, error } = await supabase
        .from(targetTable)
        .select('inventory_quantity, track_inventory, title')
        .eq('id', targetId)
        .single()

      if (!error && data) {
        inventoryData[targetId] = {
          inventory_quantity: data.inventory_quantity,
          track_inventory: data.track_inventory,
          title: data.title,
          available: data.inventory_quantity >= item.quantity,
          is_variant: targetTable === 'product_variants'
        }
      }
    }

    return NextResponse.json(inventoryData)
  } catch (error: any) {
    console.error('Error checking variant inventory:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// Helper function to update parent product inventory summary
async function updateParentProductInventory(productId: string) {
  const supabase = await createClient()
  
  try {
    // Calculate total inventory from all active variants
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

    console.log(`📊 Updated parent product ${productId} inventory: ${totalInventory} total units`)

  } catch (error) {
    console.error('Error updating parent product inventory:', error)
  }
} 