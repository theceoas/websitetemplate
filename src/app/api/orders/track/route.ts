import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const orderNumber = searchParams.get('order_number')

  if (!orderNumber) {
    return NextResponse.json({ 
      error: 'Order number is required' 
    }, { status: 400 })
  }

  const supabase = await createClient()

  try {
    // Fetch order with items
    const { data: order, error } = await supabase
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
      .eq('order_number', orderNumber.toUpperCase())
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ 
          error: 'Order not found',
          order_found: false
        }, { status: 404 })
      }
      throw error
    }

    // Format response for AI agent
    const response = {
      order_found: true,
      order_number: order.order_number,
      status: order.status,
      payment_status: order.payment_status,
      delivery_method: order.delivery_method,
      total: order.total,
      currency: order.currency,
      created_at: order.created_at,
      tracking_number: order.tracking_number,
      pickup_date: order.pickup_date,
      pickup_time: order.pickup_time,
      customer_email: order.email,
      item_count: order.order_items.length,
      items: order.order_items.map(item => ({
        title: item.title,
        variant: item.variant_title,
        quantity: item.quantity,
        price: item.price
      })),
      track_url: `https://e50e-129-222-206-177.ngrok-free.app/track-order?order=${order.order_number}`
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}

// Allow CORS for AI agent access
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
} 