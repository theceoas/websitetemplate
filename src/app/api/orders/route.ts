import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '10')
  const offset = (page - 1) * limit

  // Check if user is admin to see all orders or just their own
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  let query = supabase
    .from('orders')
    .select(`
      *,
      order_items (
        *,
        products (
          title,
          featured_image
        )
      )
    `)

  if (profile?.role !== 'admin') {
    query = query.eq('user_id', user.id)
  }

  const { data: orders, error, count } = await query
    .range(offset, offset + limit - 1)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    orders,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit)
    }
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  
  try {
    console.log('🚀 Orders API - Starting order creation')
    
    const {
      items,
      shippingAddress,
      billingAddress,
      email,
      sessionId,
      deliveryMethod = 'shipping',
      pickupDate,
      pickupTime,
      customerPhone,
      specialInstructions
    } = await request.json()

    console.log('📦 Orders API - Received data:', {
      itemsCount: items?.length,
      email,
      deliveryMethod,
      hasShippingAddress: !!shippingAddress
    })

    const { data: { user } } = await supabase.auth.getUser()
    console.log('👤 Orders API - User context:', { userId: user?.id, userEmail: user?.email })

    if (!items || !Array.isArray(items) || items.length === 0) {
      console.error('❌ Orders API - No items provided')
      return NextResponse.json({ error: 'Order items are required' }, { status: 400 })
    }

    if (!shippingAddress || !email) {
      console.error('❌ Orders API - Missing shipping address or email')
      return NextResponse.json({ error: 'Shipping address and email are required' }, { status: 400 })
    }

    // Calculate order totals
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    const taxAmount = subtotal * 0.075 // 7.5% VAT
    const shippingAmount = deliveryMethod === 'pickup' ? 0 : (subtotal >= 50000 ? 0 : 5000) // Free for pickup or orders over ₦50,000
    const total = subtotal + taxAmount + shippingAmount

    // Generate order number
    const orderNumber = `BZ${Date.now()}`
    console.log('🔢 Orders API - Generated order number:', orderNumber)

    // Create order
    console.log('💾 Orders API - Creating order in database...')
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: user?.id || null,
        email,
        status: 'pending',
        payment_status: 'pending',
        subtotal,
        tax_amount: taxAmount,
        shipping_amount: shippingAmount,
        total,
        shipping_address: shippingAddress,
        billing_address: billingAddress || shippingAddress,
        currency: 'NGN',
        delivery_method: deliveryMethod,
        pickup_date: pickupDate || null,
        pickup_time: pickupTime || null,
        customer_phone: customerPhone || null,
        special_instructions: specialInstructions || null
      })
      .select()
      .single()

    if (orderError) {
      console.error('❌ Orders API - Order creation failed:', orderError)
      return NextResponse.json({ error: orderError.message }, { status: 500 })
    }

    console.log('✅ Orders API - Order created successfully:', { id: order.id, orderNumber: order.order_number })

    // Create order items
    const orderItems = items.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      product_variant_id: item.product_variant_id,
      title: item.title,
      variant_title: item.variant_title,
      sku: item.sku,
      quantity: item.quantity,
      price: item.price,
      total: item.price * item.quantity
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) {
      // Rollback order if items creation fails
      await supabase.from('orders').delete().eq('id', order.id)
      return NextResponse.json({ error: itemsError.message }, { status: 500 })
    }

    console.log('✅ Orders API - Order items created successfully')

    // Reduce inventory for each product
    console.log('📦 Orders API - Reducing inventory for products...')
    for (const item of items) {
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('inventory_quantity, track_inventory')
        .eq('id', item.product_id)
        .single()

      if (productError) {
        console.error(`❌ Failed to get product ${item.product_id}:`, productError)
        continue
      }

      // Only reduce inventory if tracking is enabled
      if (product.track_inventory) {
        const newQuantity = Math.max(0, product.inventory_quantity - item.quantity)
        
        const { error: updateError } = await supabase
          .from('products')
          .update({ inventory_quantity: newQuantity })
          .eq('id', item.product_id)

        if (updateError) {
          console.error(`❌ Failed to update inventory for product ${item.product_id}:`, updateError)
        } else {
          console.log(`✅ Updated inventory for product ${item.product_id}: ${product.inventory_quantity} → ${newQuantity}`)
        }
      }
    }

    console.log('✅ Orders API - Inventory reduction completed')

    // Clear cart after successful order
    if (user) {
      await supabase.from('carts').delete().eq('user_id', user.id)
    } else if (sessionId) {
      await supabase.from('carts').delete().eq('session_id', sessionId)
    }

    // TODO: Send confirmation email
    // TODO: Initialize payment with Paystack

    console.log('🎉 Orders API - Order process completed successfully, returning order:', order.order_number)
    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    console.error('💥 Orders API - Unexpected error:', error)
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
} 