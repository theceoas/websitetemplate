'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircleIcon, TruckIcon, MapPinIcon, ClockIcon, EnvelopeIcon } from '@heroicons/react/24/outline'

// Separate component for handling search params
function ThankYouPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [orderNumber, setOrderNumber] = useState('')
  const [email, setEmail] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState('')
  const [pickupDetails, setPickupDetails] = useState<any>(null)

  useEffect(() => {
    const orderParam = searchParams.get('order')
    const emailParam = searchParams.get('email')
    const deliveryParam = searchParams.get('delivery')
    const pickupParam = searchParams.get('pickup')

    console.log('🎉 Thank You page loaded with params:', {
      order: orderParam,
      email: emailParam,
      delivery: deliveryParam,
      pickup: pickupParam,
      allParams: Object.fromEntries(searchParams.entries())
    })

    if (orderParam) setOrderNumber(orderParam)
    if (emailParam) setEmail(emailParam)
    if (deliveryParam) setDeliveryMethod(deliveryParam)
    if (pickupParam) {
      try {
        const parsed = JSON.parse(pickupParam)
        setPickupDetails(parsed)
      } catch (e) {
        console.error('Error parsing pickup details:', e)
      }
    }

    // Optional: Redirect to home if no order data after some time (for demo)
    // Removing automatic redirect to allow successful checkouts and manual testing
    // if (!orderParam && !emailParam && !deliveryParam) {
    //   setTimeout(() => router.push('/'), 5000) // Could redirect after 5 seconds if no data
    // }
  }, [searchParams, router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#6A41A1]/5 to-[#C8A882]/5 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Show demo notice if no order data */}
        {!orderNumber && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <p className="text-blue-800 text-sm text-center">
              📝 Demo Mode: This is how the thank you page looks after a successful order
            </p>
          </div>
        )}

        {/* Success Header */}
        <div className="text-center mb-12">
          <div className="mx-auto w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <CheckCircleIcon className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Thank You for Your Order!
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Your payment has been processed successfully. We're excited to get your order ready!
          </p>
        </div>

        {/* Order Details Card */}
        <div className="bg-white rounded-3xl shadow-lg border border-gray-200 overflow-hidden mb-8">
          <div className="bg-gradient-to-r from-[#6A41A1] to-[#8B5FBF] p-6 text-white">
            <h2 className="text-2xl font-semibold mb-2">Order Confirmation</h2>
            <div className="flex items-center space-x-4">
              <div>
                <p className="text-[#6A41A1]/20 text-sm">Order Number</p>
                <p className="text-2xl font-bold">{orderNumber || 'BZ20241220001'}</p>
              </div>
              {(email || !orderNumber) && (
                <div className="border-l border-white/20 pl-4">
                  <p className="text-[#6A41A1]/20 text-sm">Email</p>
                  <p className="font-medium">{email || 'customer@example.com'}</p>
                </div>
              )}
            </div>
          </div>

          <div className="p-6">
            {/* Delivery Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="bg-gray-50 rounded-2xl p-6">
                <div className="flex items-center space-x-3 mb-4">
                  {(deliveryMethod === 'pickup') ? (
                    <MapPinIcon className="w-6 h-6 text-[#6A41A1]" />
                  ) : (
                    <TruckIcon className="w-6 h-6 text-[#6A41A1]" />
                  )}
                  <h3 className="text-lg font-semibold text-gray-900">
                    {(deliveryMethod === 'pickup') ? 'Store Pickup' : 'Home Delivery'}
                  </h3>
                </div>

                {(deliveryMethod === 'pickup' && pickupDetails) ? (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <ClockIcon className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-600">
                        {new Date(pickupDetails.date).toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <ClockIcon className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-600">
                        {pickupDetails.time || 'Time to be confirmed'}
                      </span>
                    </div>
                    <div className="mt-4 p-3 bg-[#6A41A1]/5 rounded-xl">
                      <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location:</p>
                      <p className="text-sm text-gray-600">
                        Bedz&Buttunz Store<br />
                        123 Victoria Island, Lagos<br />
                        +234 801 234 5678
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Your order will be delivered to your specified address within 3-5 business days.
                    </p>
                    <div className="p-3 bg-[#6A41A1]/5 rounded-xl">
                      <p className="text-sm font-medium text-gray-900">
                        📦 We'll send you tracking information once your order ships!
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 rounded-2xl p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <EnvelopeIcon className="w-6 h-6 text-[#6A41A1]" />
                  <h3 className="text-lg font-semibold text-gray-900">What's Next?</h3>
                </div>
                <div className="space-y-3 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-[#6A41A1] rounded-full"></div>
                    <span>Order confirmation email sent</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                    <span>Order processing (1-2 business days)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                    <span>
                      {(deliveryMethod === 'pickup') 
                        ? 'Ready for pickup notification' 
                        : 'Shipping notification with tracking'
                      }
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                    <span>
                      {(deliveryMethod === 'pickup') 
                        ? 'Pickup your order' 
                        : 'Delivery (3-5 business days)'
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Important Notes */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
              <h4 className="font-medium text-yellow-800 mb-2">Important Notes:</h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• Keep your order number for reference</li>
                <li>• Check your email for order confirmation and updates</li>
                {(deliveryMethod === 'pickup') && (
                  <li>• Bring a valid ID when picking up your order</li>
                )}
                <li>• Contact us if you have any questions about your order</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href={`/track-order${orderNumber ? `?order=${orderNumber}` : ''}`}
                className="flex-1 bg-[#6A41A1] text-white py-4 px-6 rounded-2xl font-semibold text-center hover:bg-[#6A41A1]/90 transition-all duration-300 flex items-center justify-center space-x-2"
              >
                <TruckIcon className="w-5 h-5" />
                <span>Track Your Order</span>
              </Link>
              <Link
                href="/products"
                className="flex-1 border-2 border-[#6A41A1] text-[#6A41A1] py-4 px-6 rounded-2xl font-semibold text-center hover:bg-[#6A41A1] hover:text-white transition-all duration-300"
              >
                Continue Shopping
              </Link>
              <Link
                href="/contact"
                className="flex-1 border-2 border-gray-300 text-gray-700 py-4 px-6 rounded-2xl font-semibold text-center hover:bg-gray-50 transition-all duration-300"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 text-center">
            <div className="w-12 h-12 bg-[#6A41A1]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <TruckIcon className="w-6 h-6 text-[#6A41A1]" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Fast Delivery</h3>
            <p className="text-sm text-gray-600">Quick and reliable delivery across Nigeria</p>
          </div>
          
          <div className="bg-white rounded-2xl p-6 text-center">
            <div className="w-12 h-12 bg-[#6A41A1]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="w-6 h-6 text-[#6A41A1]" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Quality Guarantee</h3>
            <p className="text-sm text-gray-600">100% satisfaction with premium bedding</p>
          </div>
          
          <div className="bg-white rounded-2xl p-6 text-center">
            <div className="w-12 h-12 bg-[#6A41A1]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <EnvelopeIcon className="w-6 h-6 text-[#6A41A1]" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">24/7 Support</h3>
            <p className="text-sm text-gray-600">We're here to help with any questions</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Loading fallback component
function ThankYouPageFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#6A41A1]/5 to-[#C8A882]/5 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="mx-auto w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <CheckCircleIcon className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Thank You for Your Order!
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Loading your order details...
          </p>
        </div>
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6A41A1]"></div>
        </div>
      </div>
    </div>
  )
}

// Main page component with Suspense boundary
export default function ThankYouPage() {
  return (
    <Suspense fallback={<ThankYouPageFallback />}>
      <ThankYouPageContent />
    </Suspense>
  )
} 