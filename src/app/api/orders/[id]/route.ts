import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()
  
  try {
    const { status, payment_status } = await request.json()
    const orderId = params.id

    console.log(`🔄 Orders API - Updating order ${orderId}:`, { status, payment_status })

    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Get current order status
    const { data: currentOrder, error: orderError } = await supabase
      .from('orders')
      .select(`
        status,
        payment_status,
        order_items (
          product_id,
          quantity
        )
      `)
      .eq('id', orderId)
      .single()

    if (orderError) {
      return NextResponse.json({ error: orderError.message }, { status: 500 })
    }

    // Check if order is being cancelled or refunded
    const isBeingCancelled = status === 'cancelled' || status === 'refunded'
    const wasActiveOrder = currentOrder.status !== 'cancelled' && currentOrder.status !== 'refunded'

    // Restore inventory if order is being cancelled/refunded from an active state
    if (isBeingCancelled && wasActiveOrder) {
      console.log('📦 Restoring inventory for cancelled/refunded order...')
      
      for (const item of currentOrder.order_items) {
        const { data: product, error: productError } = await supabase
          .from('products')
          .select('inventory_quantity, track_inventory')
          .eq('id', item.product_id)
          .single()

        if (productError) {
          console.error(`❌ Failed to get product ${item.product_id}:`, productError)
          continue
        }

        // Only restore inventory if tracking is enabled
        if (product.track_inventory) {
          const newQuantity = product.inventory_quantity + item.quantity
          
          const { error: updateError } = await supabase
            .from('products')
            .update({ inventory_quantity: newQuantity })
            .eq('id', item.product_id)

          if (updateError) {
            console.error(`❌ Failed to restore inventory for product ${item.product_id}:`, updateError)
          } else {
            console.log(`✅ Restored inventory for product ${item.product_id}: ${product.inventory_quantity} → ${newQuantity}`)
          }
        }
      }
    }

    // Update order status
    const updateData: any = {}
    if (status) updateData.status = status
    if (payment_status) updateData.payment_status = payment_status

    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', orderId)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    console.log(`✅ Orders API - Order ${orderId} updated successfully`)
    return NextResponse.json(updatedOrder)

  } catch (error) {
    console.error('💥 Orders API - Update error:', error)
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
} 