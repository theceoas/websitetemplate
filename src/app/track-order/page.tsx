'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import Logo from '@/components/Logo'
import { 
  MagnifyingGlassIcon,
  CheckCircleIcon,
  TruckIcon,
  HomeIcon,
  ClockIcon,
  ExclamationCircleIcon,
  XCircleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'

interface OrderItem {
  id: string
  product_id: string
  title: string
  variant_title?: string
  sku: string
  quantity: number
  price: number
  total: number
  products?: {
    title: string
    featured_image?: string
  }
}

interface Order {
  id: string
  order_number: string
  user_id?: string
  email: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'
  payment_method?: string
  subtotal: number
  tax_amount: number
  shipping_amount: number
  discount_amount: number
  total: number
  currency: string
  shipping_address: any
  billing_address: any
  tracking_number?: string
  notes?: string
  delivery_method: 'shipping' | 'pickup'
  pickup_date?: string
  pickup_time?: string
  customer_phone?: string
  special_instructions?: string
  created_at: string
  updated_at: string
  order_items: OrderItem[]
}

const getStatusSteps = (deliveryMethod: string) => {
  const baseSteps = [
    {
      key: 'pending',
      title: 'Order Received',
      description: 'We have received your order',
      icon: ClockIcon,
      color: '#FFD84D'
    },
    {
      key: 'confirmed',
      title: 'Order Confirmed',
      description: 'Payment confirmed, preparing your order',
      icon: CheckCircleIcon,
      color: '#6A41A1'
    },
    {
      key: 'processing',
      title: 'Being Prepared',
      description: 'Carefully preparing your order',
      icon: InformationCircleIcon,
      color: '#6A41A1'
    }
  ]

  if (deliveryMethod === 'pickup') {
    return [
      ...baseSteps,
      {
        key: 'shipped', // Keep same key for consistency with backend
        title: 'Ready for Pickup',
        description: 'Your order is ready for collection',
        icon: CheckCircleIcon,
        color: '#E8BA38'
      },
      {
        key: 'delivered', // Keep same key for consistency with backend
        title: 'Picked Up',
        description: 'Thank you for your purchase!',
        icon: HomeIcon,
        color: '#28A745'
      }
    ]
  } else {
    return [
      ...baseSteps,
      {
        key: 'shipped',
        title: 'Shipped',
        description: 'Your order is on its way',
        icon: TruckIcon,
        color: '#E8BA38'
      },
      {
        key: 'delivered',
        title: 'Delivered',
        description: 'Enjoy your new bedding!',
        icon: HomeIcon,
        color: '#28A745'
      }
    ]
  }
}

const getStatusProgress = (status: string) => {
  const statusOrder = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
  const currentIndex = statusOrder.indexOf(status)
  return currentIndex >= 0 ? currentIndex : 0
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending':
      return 'bg-[#FFD84D]/20 text-[#6A41A1] border-[#FFD84D]'
    case 'confirmed':
      return 'bg-[#6A41A1]/20 text-[#6A41A1] border-[#6A41A1]'
    case 'processing':
      return 'bg-[#6A41A1]/20 text-[#6A41A1] border-[#6A41A1]'
    case 'shipped':
      return 'bg-[#E8BA38]/20 text-[#6A41A1] border-[#E8BA38]'
    case 'delivered':
      return 'bg-green-100 text-green-700 border-green-300'
    case 'cancelled':
      return 'bg-red-100 text-red-700 border-red-300'
    case 'refunded':
      return 'bg-gray-100 text-gray-700 border-gray-300'
    default:
      return 'bg-gray-100 text-gray-700 border-gray-300'
  }
}

function TrackOrderContent() {
  const searchParams = useSearchParams()
  const [orderNumber, setOrderNumber] = useState(searchParams?.get('order') || '')
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(false)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (searchParams?.get('order')) {
      handleSearch()
    }
  }, [searchParams])

  // Set up real-time updates
  useEffect(() => {
    if (!order) return

    const interval = setInterval(() => {
      fetchOrderByNumber(order.order_number, true)
    }, 30000) // Poll every 30 seconds

    return () => clearInterval(interval)
  }, [order])

  const fetchOrderByNumber = async (number: string, silent = false) => {
    if (!silent) setLoading(true)
    setNotFound(false)

    try {
      const { data, error } = await supabase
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
        .eq('order_number', number)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          setNotFound(true)
          setOrder(null)
        } else {
          throw error
        }
      } else {
        setOrder(data)
        setNotFound(false)
      }
    } catch (error) {
      console.error('Error fetching order:', error)
      setNotFound(true)
      setOrder(null)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const handleSearch = () => {
    if (orderNumber.trim()) {
      fetchOrderByNumber(orderNumber.trim())
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const currentProgress = order ? getStatusProgress(order.status) : 0
  const isSpecialStatus = order && ['cancelled', 'refunded'].includes(order.status)
  const statusSteps = order ? getStatusSteps(order.delivery_method) : getStatusSteps('shipping')

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#6A41A1]/5 to-[#FFD84D]/5">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <Logo size="medium" />
            <div className="text-right">
              <h1 className="text-2xl font-bold" style={{ color: '#6A41A1' }}>
                Track Your Order
              </h1>
              <p className="text-gray-600 mt-1">
                Enter your order number to see real-time status
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search Section */}
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 mb-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-4" style={{ color: '#6A41A1' }}>
              Track Your Bedz & Buttunz Order
            </h2>
            <p className="text-gray-600 text-lg">
              Enter your order number below to see your order status and tracking information
            </p>
          </div>

          <div className="max-w-md mx-auto">
            <div className="relative">
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter order number (e.g., BNB-2024-001)"
                className="w-full px-6 py-4 pr-16 text-lg border-2 border-gray-200 rounded-2xl focus:border-[#6A41A1] focus:ring-4 focus:ring-[#6A41A1]/20 transition-all duration-300"
              />
              <button
                onClick={handleSearch}
                disabled={loading || !orderNumber.trim()}
                className="absolute right-2 top-2 bottom-2 px-6 bg-[#6A41A1] text-white rounded-xl hover:bg-[#6A41A1]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <MagnifyingGlassIcon className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Order Not Found */}
        {notFound && (
          <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 text-center">
            <ExclamationCircleIcon className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Order Not Found</h3>
            <p className="text-gray-600 mb-6">
              We couldn't find an order with that number. Please check your order number and try again.
            </p>
            <div className="bg-gray-50 rounded-2xl p-4">
              <p className="text-sm text-gray-600">
                <strong>Need help?</strong> Contact us at{' '}
                <span className="font-medium" style={{ color: '#6A41A1' }}>
                  support@bedznbuttunz.com
                </span>
              </p>
            </div>
          </div>
        )}

        {/* Order Tracking Results */}
        {order && (
          <div className="space-y-8">
            {/* Order Header */}
            <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2" style={{ color: '#6A41A1' }}>
                    Order #{order.order_number}
                  </h3>
                  <div className="space-y-1 text-gray-600">
                    <p>Placed on {new Date(order.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}</p>
                    <p>Total: <span className="font-semibold text-gray-900">₦{order.total.toLocaleString()}</span></p>
                    {order.tracking_number && (
                      <p>Tracking: <span className="font-medium">{order.tracking_number}</span></p>
                    )}
                  </div>
                </div>
                <div className="text-center md:text-right">
                  <div className={`inline-flex px-4 py-2 rounded-full text-sm font-semibold border-2 ${getStatusColor(order.status)}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    Last updated: {new Date(order.updated_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress Diagram */}
            {!isSpecialStatus && (
              <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8">
                <h4 className="text-xl font-bold mb-8 text-center" style={{ color: '#6A41A1' }}>
                  Order Progress
                </h4>
                
                <div className="relative">
                  {/* Progress Line */}
                  <div className="absolute top-12 left-0 right-0 h-1 bg-gray-200 rounded-full mx-8">
                    <div 
                      className="h-full rounded-full transition-all duration-1000 ease-out"
                      style={{
                        width: `${(currentProgress / (statusSteps.length - 1)) * 100}%`,
                        background: `linear-gradient(90deg, #6A41A1 0%, #FFD84D 50%, #E8BA38 100%)`
                      }}
                    />
                  </div>

                  {/* Status Steps */}
                  <div className="relative flex justify-between items-start">
                    {statusSteps.map((step, index) => {
                      const isCompleted = index <= currentProgress
                      const isCurrent = index === currentProgress
                      const IconComponent = step.icon

                      return (
                        <div key={step.key} className="flex flex-col items-center max-w-24">
                          {/* Icon Circle */}
                          <div 
                            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 ${
                              isCompleted 
                                ? 'bg-white shadow-lg border-4' 
                                : 'bg-gray-100 border-2 border-gray-300'
                            } ${isCurrent ? 'scale-110 animate-pulse' : ''}`}
                            style={{
                              borderColor: isCompleted ? step.color : undefined,
                              transform: isCurrent ? 'scale(1.1)' : 'scale(1)'
                            }}
                          >
                            <IconComponent 
                              className={`w-7 h-7 ${
                                isCompleted ? '' : 'text-gray-400'
                              }`}
                              style={{ color: isCompleted ? step.color : undefined }}
                            />
                          </div>

                          {/* Status Text */}
                          <div className="mt-4 text-center">
                            <h5 
                              className={`text-sm font-semibold ${
                                isCompleted ? '' : 'text-gray-400'
                              }`}
                              style={{ color: isCompleted ? '#6A41A1' : undefined }}
                            >
                              {step.title}
                            </h5>
                            <p className={`text-xs mt-1 ${
                              isCompleted ? 'text-gray-600' : 'text-gray-400'
                            }`}>
                              {step.description}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Delivery/Pickup Information */}
                {order.status === 'shipped' && (
                  <div className="mt-8 bg-gradient-to-r from-[#6A41A1]/10 to-[#FFD84D]/10 rounded-2xl p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        {order.delivery_method === 'pickup' ? (
                          <HomeIcon className="w-6 h-6 mr-3" style={{ color: '#6A41A1' }} />
                        ) : (
                          <TruckIcon className="w-6 h-6 mr-3" style={{ color: '#6A41A1' }} />
                        )}
                        <div>
                          <h6 className="font-semibold" style={{ color: '#6A41A1' }}>
                            {order.delivery_method === 'pickup' ? 'Ready for Pickup' : 'Estimated Delivery'}
                          </h6>
                          <p className="text-sm text-gray-600">
                            {order.delivery_method === 'pickup' 
                              ? 'Your order is ready for collection at our store'
                              : 'Your order should arrive within 3-5 business days'
                            }
                          </p>
                          
                          {/* Pickup Details */}
                          {order.delivery_method === 'pickup' && (
                            <div className="mt-3 p-3 bg-white rounded-xl border border-[#6A41A1]/20">
                              <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location:</p>
                              <p className="text-sm text-gray-600">
                                Bedz&Buttunz Store<br />
                                123 Victoria Island, Lagos<br />
                                +234 801 234 5678
                              </p>
                              {order.pickup_date && (
                                <div className="mt-2 pt-2 border-t border-gray-200">
                                  <p className="text-sm text-gray-600">
                                    <strong>Scheduled:</strong> {new Date(order.pickup_date).toLocaleDateString('en-US', {
                                      weekday: 'long',
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}
                                    {order.pickup_time && ` at ${order.pickup_time}`}
                                  </p>
                                </div>
                              )}
                              <div className="mt-2 pt-2 border-t border-gray-200">
                                <p className="text-xs text-[#6A41A1] font-medium">
                                  💡 Please bring a valid ID when picking up your order
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      {order.delivery_method === 'shipping' && order.tracking_number && (
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Tracking Number</p>
                          <p className="font-mono font-semibold">{order.tracking_number}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Special Status Display */}
            {isSpecialStatus && (
              <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8">
                <div className="text-center">
                  <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6"
                       style={{ 
                         backgroundColor: order.status === 'cancelled' ? '#FEE2E2' : '#F3F4F6'
                       }}>
                    <XCircleIcon className={`w-8 h-8 ${
                      order.status === 'cancelled' ? 'text-red-500' : 'text-gray-500'
                    }`} />
                  </div>
                  <h4 className="text-xl font-bold mb-2" style={{ color: '#6A41A1' }}>
                    Order {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </h4>
                  <p className="text-gray-600">
                    {order.status === 'cancelled' 
                      ? 'This order has been cancelled. If you have any questions, please contact our support team.'
                      : 'This order has been refunded. The refund will be processed within 5-7 business days.'
                    }
                  </p>
                </div>
              </div>
            )}

            {/* Order Items */}
            <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8">
              <h4 className="text-xl font-bold mb-6" style={{ color: '#6A41A1' }}>
                Order Items
              </h4>
              <div className="space-y-4">
                {order.order_items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-2xl">
                    {item.products?.featured_image && (
                      <img
                        src={item.products.featured_image}
                        alt={item.title}
                        className="w-16 h-16 object-cover rounded-xl"
                      />
                    )}
                    <div className="flex-1">
                      <h5 className="font-semibold text-gray-900">{item.title}</h5>
                      {item.variant_title && (
                        <p className="text-sm text-gray-600">{item.variant_title}</p>
                      )}
                      <p className="text-sm text-gray-600">
                        Quantity: {item.quantity} × ₦{item.price.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        ₦{item.total.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Information */}
            <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8">
              <h4 className="text-xl font-bold mb-6" style={{ color: '#6A41A1' }}>
                Delivery Information
              </h4>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-semibold text-gray-900 mb-2">Delivery Method</h5>
                  <p className="text-gray-600 capitalize">{order.delivery_method}</p>
                  
                  {order.delivery_method === 'pickup' && order.pickup_date && (
                    <div className="mt-4">
                      <h5 className="font-semibold text-gray-900 mb-2">Pickup Details</h5>
                      <p className="text-gray-600">
                        Date: {new Date(order.pickup_date).toLocaleDateString()}
                      </p>
                      {order.pickup_time && (
                        <p className="text-gray-600">Time: {order.pickup_time}</p>
                      )}
                    </div>
                  )}
                </div>
                
                {order.shipping_address && order.delivery_method === 'shipping' && (
                  <div>
                    <h5 className="font-semibold text-gray-900 mb-2">Shipping Address</h5>
                    <div className="text-gray-600 space-y-1">
                      <p>{order.shipping_address.firstName} {order.shipping_address.lastName}</p>
                      <p>{order.shipping_address.address}</p>
                      {order.shipping_address.apartment && <p>{order.shipping_address.apartment}</p>}
                      <p>{order.shipping_address.city}, {order.shipping_address.state}</p>
                      <p>{order.shipping_address.country}</p>
                      {order.shipping_address.phone && <p>Phone: {order.shipping_address.phone}</p>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Continue Shopping Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-gradient-to-r from-[#6A41A1] to-[#8B5FBF] rounded-3xl p-8 text-center text-white">
          <h3 className="text-2xl font-bold mb-4">Looking for More Items?</h3>
          <p className="text-white/90 mb-6">
            Continue shopping and discover our premium collection of Egyptian cotton bedding and home accessories.
          </p>
          <a 
            href="/products"
            className="inline-flex items-center px-8 py-4 bg-white text-[#6A41A1] rounded-full font-medium hover:bg-[#FFD84D] hover:text-[#6A41A1] transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
            </svg>
            <span>Continue Shopping</span>
            <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </a>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center space-y-4">
            <Logo size="small" />
            <p className="text-gray-600">
              Questions about your order? Contact us at{' '}
              <span className="font-medium" style={{ color: '#6A41A1' }}>
                support@bedznbuttunz.com
              </span>
            </p>
            <p className="text-sm text-gray-500">
              © 2024 Bedz & Buttunz. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-[#6A41A1]/5 to-[#FFD84D]/5 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#6A41A1]"></div>
      </div>
    }>
      <TrackOrderContent />
    </Suspense>
  )
} 