'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useCartStore } from '@/lib/store/cartStore'
import { supabase } from '@/lib/supabase/client'
import { getProductImage } from '@/lib/utils/imageUtils'
import { usePaystack } from '@/hooks/usePaystack'
import {
  ShoppingBagIcon,
  CreditCardIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'

interface ShippingAddress {
  first_name: string
  last_name: string
  email: string
  phone: string
  address_line_1: string
  address_line_2: string
  city: string
  state: string
  postal_code: string
  country: string
}

export default function CheckoutPage() {
  const { items, clearCart, getSubtotal, getTaxAmount, getTotalItems } = useCartStore()
  const { initializePayment } = usePaystack()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address_line_1: '',
    address_line_2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'Nigeria'
  })

  const [billingIsSame, setBillingIsSame] = useState(true)
  const [billingAddress, setBillingAddress] = useState<ShippingAddress>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address_line_1: '',
    address_line_2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'Nigeria'
  })

  const [user, setUser] = useState<any>(null)
  const [deliveryMethod, setDeliveryMethod] = useState<'shipping' | 'pickup'>('shipping')
  const [pickupDate, setPickupDate] = useState('')
  const [pickupTime, setPickupTime] = useState('')
  const [saveAddress, setSaveAddress] = useState(false)
  const [savedAddresses, setSavedAddresses] = useState<any[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string>('')

  useEffect(() => {
    setMounted(true)
    
    // Get current user and load saved addresses
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      
      if (user) {
        // Pre-fill email from user account
        setShippingAddress(prev => ({
          ...prev,
          email: user.email || ''
        }))
        setBillingAddress(prev => ({
          ...prev,
          email: user.email || ''
        }))

        // Load saved addresses
        try {
          const { data: addresses, error } = await supabase
            .from('addresses')
            .select('*')
            .eq('user_id', user.id)
            .order('is_default', { ascending: false })
            .order('created_at', { ascending: false })

          if (!error && addresses) {
            setSavedAddresses(addresses)
            
            // Auto-select default address if exists
            const defaultAddress = addresses.find(addr => addr.is_default)
            if (defaultAddress) {
              setSelectedAddressId(defaultAddress.id)
              loadAddressData(defaultAddress)
            }
          }
        } catch (error) {
          console.error('Error loading saved addresses:', error)
        }
      }
    }
    
    getCurrentUser()
  }, [])

  const loadAddressData = (address: any) => {
    console.log('📍 Loading address data:', address)
    console.log('🚚 Current delivery method:', deliveryMethod)
    
    if (deliveryMethod === 'shipping' && address.address_line_1 !== 'Store Pickup - Contact Info Only') {
      // Load full shipping address
      setShippingAddress(prev => ({
        ...prev,
        first_name: address.first_name || '',
        last_name: address.last_name || '',
        phone: address.phone || prev.phone,
        address_line_1: address.address_line_1 || '',
        address_line_2: address.address_line_2 || '',
        city: address.city || '',
        state: address.state || '',
        postal_code: address.postal_code || '',
        country: address.country || 'Nigeria'
      }))
      console.log('✅ Loaded full shipping address')
    } else {
      // For pickup or contact info, just load contact details
      setShippingAddress(prev => ({
        ...prev,
        first_name: address.first_name || '',
        last_name: address.last_name || '',
        phone: address.phone || prev.phone,
        email: prev.email // Preserve email from user profile
      }))
      console.log('✅ Loaded contact info only')
    }
  }

  const handleAddressSelection = (addressId: string) => {
    setSelectedAddressId(addressId)
    
    if (addressId === '') {
      // Clear form for new address entry
      console.log('🆕 User selected "Enter new address"')
      if (deliveryMethod === 'shipping') {
        setShippingAddress(prev => ({
          ...prev,
          address_line_1: '',
          address_line_2: '',
          city: '',
          state: '',
          postal_code: '',
          country: 'Nigeria'
          // Keep first_name, last_name, email, phone
        }))
      }
    } else {
      // Load selected address
      const address = savedAddresses.find(addr => addr.id === addressId)
      if (address) {
        console.log('📋 User selected saved address:', address.id)
        loadAddressData(address)
      }
    }
  }

  useEffect(() => {
    if (billingIsSame) {
      setBillingAddress(shippingAddress)
    }
  }, [billingIsSame, shippingAddress])

  // Redirect if cart is empty
  useEffect(() => {
    if (mounted && items.length === 0) {
      router.push('/cart')
    }
  }, [mounted, items.length, router])

  const handleInputChange = (
    field: keyof ShippingAddress,
    value: string,
    addressType: 'shipping' | 'billing' = 'shipping'
  ) => {
    if (addressType === 'shipping') {
      setShippingAddress(prev => ({ ...prev, [field]: value }))
    } else {
      setBillingAddress(prev => ({ ...prev, [field]: value }))
    }
  }

  const validateForm = () => {
    // Always required fields for contact
    const basicFields = ['first_name', 'last_name', 'email', 'phone']
    
    for (const field of basicFields) {
      if (!shippingAddress[field as keyof ShippingAddress]) {
        setError(`Please fill in ${field.replace('_', ' ')}`)
        return false
      }
    }

    // Additional fields required for shipping
    if (deliveryMethod === 'shipping') {
      const shippingFields = ['address_line_1', 'city', 'state', 'postal_code']
      for (const field of shippingFields) {
        if (!shippingAddress[field as keyof ShippingAddress]) {
          setError(`Please fill in ${field.replace('_', ' ')}`)
          return false
        }
      }

      if (!billingIsSame) {
        const allFields = [...basicFields, ...shippingFields]
        for (const field of allFields) {
          if (!billingAddress[field as keyof ShippingAddress]) {
            setError(`Please fill in billing ${field.replace('_', ' ')}`)
            return false
          }
        }
      }
    }

    // Validate pickup details for pickup orders
    if (deliveryMethod === 'pickup') {
      if (!pickupDate) {
        setError('Please select a pickup date')
        return false
      }
      if (!pickupTime) {
        setError('Please select a pickup time')
        return false
      }
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(shippingAddress.email)) {
      setError('Please enter a valid email address')
      return false
    }

    return true
  }

  const handlePaystackPayment = async () => {
    console.log('🛒 Starting Paystack payment with items:', items)
    console.log('📋 Cart validation - items count:', items.length)
    
    if (items.length === 0) {
      setError('Your cart is empty. Please add items before checkout.')
      return
    }

    if (!validateForm()) {
      return
    }

    // Refresh inventory to ensure stock is still available
    try {
      const { refreshInventory } = useCartStore.getState()
      await refreshInventory()
      
      // Check if any items were removed due to insufficient stock
      const updatedItems = useCartStore.getState().items
      if (updatedItems.length !== items.length) {
        setError('Some items in your cart are no longer available. Please review your cart and try again.')
        return
      }
    } catch (error) {
      console.warn('Could not refresh inventory, proceeding with current stock levels')
    }

    // Check Paystack key is configured
    const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY
    if (!publicKey) {
      setError('Paystack is not configured. Please check environment variables.')
      return
    }

    setLoading(true)
    setError('')

    try {
      // First create the order
      const orderItems = items.map(item => ({
        product_id: item.product_id,
        title: item.title,
        sku: item.sku,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity
      }))

      const orderData = {
        items: orderItems,
        shippingAddress: deliveryMethod === 'shipping' ? shippingAddress : {
          first_name: shippingAddress.first_name,
          last_name: shippingAddress.last_name,
          email: shippingAddress.email,
          phone: shippingAddress.phone,
          address_line_1: 'Store Pickup',
          city: 'Lagos',
          state: 'Lagos',
          postal_code: '100001',
          country: 'Nigeria'
        },
        billingAddress: billingIsSame || deliveryMethod === 'pickup' ? 
          (deliveryMethod === 'shipping' ? shippingAddress : {
            first_name: shippingAddress.first_name,
            last_name: shippingAddress.last_name,
            email: shippingAddress.email,
            phone: shippingAddress.phone,
            address_line_1: 'Store Pickup',
            city: 'Lagos',
            state: 'Lagos',
            postal_code: '100001',
            country: 'Nigeria'
          }) : billingAddress,
        email: shippingAddress.email,
        deliveryMethod,
        pickupDate: deliveryMethod === 'pickup' ? pickupDate : null,
        pickupTime: deliveryMethod === 'pickup' ? pickupTime : null,
        customerPhone: shippingAddress.phone,
        specialInstructions: null
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      })

      const result = await response.json()
      console.log('📝 Order API response:', { status: response.status, result })

      if (!response.ok) {
        console.error('❌ Order creation failed:', result)
        throw new Error(result.error || 'Failed to create order')
      }

      console.log('✅ Order created successfully, now opening Paystack:', result)

      // Now initialize Paystack payment popup
      const total = getTotal()
      console.log('💳 Initializing Paystack payment:', {
        email: shippingAddress.email,
        amount: Math.round(total * 100),
        publicKey: publicKey.substring(0, 10) + '...',
        orderId: result.id
      })

      // This will open the actual Paystack popup
      initializePayment({
        email: shippingAddress.email,
        amount: Math.round(total * 100), // Convert to kobo
        publicKey,
        metadata: {
          orderId: result.id,
          orderNumber: result.order_number,
          custom_fields: [
            {
              display_name: "Order Number",
              variable_name: "order_number", 
              value: result.order_number
            }
          ]
        },
        onSuccess: async (reference: any) => {
          console.log('💳 Paystack payment successful:', reference)
          await handlePaymentSuccess(reference.reference, result, false) // false = real payment
        },
        onClose: () => {
          console.log('💳 Paystack payment popup closed by user')
          setError('Payment was cancelled. You can try again.')
          setLoading(false)
        }
      })

      // Don't set loading to false here - let the popup handle it

    } catch (error: any) {
      console.error('💥 Paystack checkout error details:', {
        message: error.message,
        stack: error.stack,
        error: error
      })
      setError(error.message || 'Failed to initialize payment. Please try again.')
      setLoading(false)
    }
  }

  const handleTestPayment = async () => {
    console.log('🧪 Starting test payment process')
    
    if (items.length === 0) {
      setError('Your cart is empty. Please add items before checkout.')
      return
    }

    if (!validateForm()) {
      return
    }

    // Refresh inventory to ensure stock is still available
    try {
      const { refreshInventory } = useCartStore.getState()
      await refreshInventory()
      
      // Check if any items were removed due to insufficient stock
      const updatedItems = useCartStore.getState().items
      if (updatedItems.length !== items.length) {
        setError('Some items in your cart are no longer available. Please review your cart and try again.')
        return
      }
    } catch (error) {
      console.warn('Could not refresh inventory, proceeding with current stock levels')
    }

    setLoading(true)
    setError('')

    try {
      // Create order first
      const orderItems = items.map(item => ({
        product_id: item.product_id,
        title: item.title,
        sku: item.sku,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity
      }))

      const orderData = {
        items: orderItems,
        shippingAddress: deliveryMethod === 'shipping' ? shippingAddress : {
          first_name: shippingAddress.first_name,
          last_name: shippingAddress.last_name,
          email: shippingAddress.email,
          phone: shippingAddress.phone,
          address_line_1: 'Store Pickup',
          city: 'Lagos',
          state: 'Lagos',
          postal_code: '100001',
          country: 'Nigeria'
        },
        billingAddress: billingIsSame || deliveryMethod === 'pickup' ? 
          (deliveryMethod === 'shipping' ? shippingAddress : {
            first_name: shippingAddress.first_name,
            last_name: shippingAddress.last_name,
            email: shippingAddress.email,
            phone: shippingAddress.phone,
            address_line_1: 'Store Pickup',
            city: 'Lagos',
            state: 'Lagos',
            postal_code: '100001',
            country: 'Nigeria'
          }) : billingAddress,
        email: shippingAddress.email,
        deliveryMethod,
        pickupDate: deliveryMethod === 'pickup' ? pickupDate : null,
        pickupTime: deliveryMethod === 'pickup' ? pickupTime : null,
        customerPhone: shippingAddress.phone,
        specialInstructions: null
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      })

      const result = await response.json()
      console.log('📝 Test Order API response:', { status: response.status, result })

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create order')
      }

      console.log('✅ Test order created successfully:', result)

      // Simulate successful payment
      const testPaymentReference = `TEST_${Date.now()}`
      await handlePaymentSuccess(testPaymentReference, result, true) // true = isTestPayment

    } catch (error: any) {
      console.error('💥 Test checkout error:', error)
      setError(error.message || 'Failed to process test order.')
      setLoading(false)
    }
  }

  const handlePaymentSuccess = async (paymentReference: string, order: any, isTestPayment: boolean = false) => {
    try {
      console.log('🔍 Verifying payment:', paymentReference, 'isTest:', isTestPayment)
      
      let verifyResult
      
      if (isTestPayment) {
        // Skip Paystack verification for test payments
        console.log('🧪 Using test payment - skipping Paystack verification')
        verifyResult = { success: true }
      } else {
        // Verify real payment with Paystack API
        const verifyResponse = await fetch('/api/paystack/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reference: paymentReference })
        })

        verifyResult = await verifyResponse.json()
        
        if (!verifyResponse.ok || !verifyResult.success) {
          throw new Error(verifyResult.error || 'Payment verification failed')
        }
      }

      console.log('✅ Payment verified successfully')

      // Update order with payment details
      console.log('🔄 Updating order payment status for order:', order.id)
      const paymentUpdate = await supabase
        .from('orders')
        .update({ 
          payment_status: 'paid',
          payment_method: isTestPayment ? 'Test Payment' : 'Paystack',
          payment_reference: paymentReference,
          status: 'confirmed'
        })
        .eq('id', order.id)
        .select() // Add select to see the updated data

      console.log('💳 Payment update result:', paymentUpdate)

      if (paymentUpdate.error) {
        console.error('❌ Payment update failed:', paymentUpdate.error)
        throw new Error(`Failed to update payment status: ${paymentUpdate.error.message}`)
      } else {
        console.log('✅ Payment status updated successfully:', paymentUpdate.data)
      }

      // Save address if user requested it and is logged in
      console.log('💾 Save address checkbox checked:', saveAddress)
      console.log('👤 Current user:', user?.email || 'Not logged in')
      
      if (saveAddress && user) {
        console.log('💾 Starting address save process for logged in user...')
        try {
          if (deliveryMethod === 'shipping') {
            // Check if similar address already exists to avoid duplicates
            const { data: existingAddresses } = await supabase
              .from('addresses')
              .select('*')
              .eq('user_id', user.id)
              .eq('address_line_1', shippingAddress.address_line_1)
              .eq('city', shippingAddress.city)
              .eq('postal_code', shippingAddress.postal_code)

            if (existingAddresses && existingAddresses.length > 0) {
              console.log('ℹ️ Similar address already exists, skipping save')
            } else {
              // Save full shipping address
              const { data: addressResult, error: addressError } = await supabase
                .from('addresses')
                .insert({
                  user_id: user.id,
                  type: 'shipping',
                  is_default: false,
                  first_name: shippingAddress.first_name,
                  last_name: shippingAddress.last_name,
                  address_line_1: shippingAddress.address_line_1,
                  address_line_2: shippingAddress.address_line_2 || null,
                  city: shippingAddress.city,
                  state: shippingAddress.state,
                  postal_code: shippingAddress.postal_code,
                  country: shippingAddress.country,
                  phone: shippingAddress.phone || null
                })
                .select()

              if (addressError) {
                console.error('❌ Error saving shipping address:', addressError)
              } else {
                console.log('✅ Shipping address saved successfully:', addressResult)
              }
            }
          } else {
            // For pickup orders, save contact info if it doesn't exist
            const { data: existingContacts } = await supabase
              .from('addresses')
              .select('*')
              .eq('user_id', user.id)
              .eq('first_name', shippingAddress.first_name)
              .eq('last_name', shippingAddress.last_name)
              .eq('phone', shippingAddress.phone)

            if (existingContacts && existingContacts.length > 0) {
              console.log('ℹ️ Similar contact info already exists, skipping save')
            } else {
              // Save contact info for pickup orders
              const { data: addressResult, error: addressError } = await supabase
                .from('addresses')
                .insert({
                  user_id: user.id,
                  type: 'both',
                  is_default: false,
                  first_name: shippingAddress.first_name,
                  last_name: shippingAddress.last_name,
                  address_line_1: 'Store Pickup - Contact Info Only',
                  city: 'Lagos',
                  state: 'Lagos',
                  postal_code: '100001',
                  country: 'Nigeria',
                  phone: shippingAddress.phone || null
                })
                .select()

              if (addressError) {
                console.error('❌ Error saving contact info:', addressError)
              } else {
                console.log('✅ Contact info saved successfully:', addressResult)
              }
            }
          }
        } catch (addressError) {
          console.error('❌ Error saving address (non-blocking):', addressError)
          // Don't block checkout if address saving fails
        }
      } else if (saveAddress && !user) {
        console.log('⚠️ Address save requested but user not logged in - skipping')
      } else {
        console.log('⏭️ Address save skipped - checkbox not checked')
      }

      console.log('🧹 Clearing cart...')
      clearCart()
      console.log('✅ Cart cleared')

      // Redirect to thank you page with order details
      const thankYouParams = new URLSearchParams({
        order: order.order_number,
        email: shippingAddress.email,
        delivery: deliveryMethod,
        payment: paymentReference
      })

      if (deliveryMethod === 'pickup' && pickupDate && pickupTime) {
        const pickupDetails = {
          date: pickupDate,
          time: pickupTime // Use short time value instead of full label
        }
        thankYouParams.append('pickup', JSON.stringify(pickupDetails)) // Remove encoding for shorter URL
      }

      const redirectUrl = `/thank-you?${thankYouParams.toString()}`
      console.log('🔄 Redirecting to thank you page:', redirectUrl)
      console.log('📦 Order result:', order)
      
      // Use window.location.href for more reliable redirect
      console.log('🌐 Using window.location.href for redirect')
      window.location.href = redirectUrl

    } catch (error: any) {
      console.error('💥 Payment verification error:', error)
      setError(error.message || 'Payment verification failed')
    } finally {
      console.log('🏁 Payment process completed')
      setLoading(false)
    }
  }

  // Generate pickup dates (next 7 days, excluding Sundays)
  const getPickupDates = () => {
    const dates = []
    const today = new Date()
    let count = 0
    let currentDate = new Date(today)
    currentDate.setDate(currentDate.getDate() + 1) // Start from tomorrow

    while (count < 7) {
      if (currentDate.getDay() !== 0) { // Exclude Sundays
        dates.push({
          value: currentDate.toISOString().split('T')[0],
          label: currentDate.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })
        })
        count++
      }
      currentDate.setDate(currentDate.getDate() + 1)
    }
    return dates
  }

  // Pickup time slots
  const pickupTimeSlots = [
    { value: '09:00', label: '9:00 AM - 10:00 AM' },
    { value: '10:00', label: '10:00 AM - 11:00 AM' },
    { value: '11:00', label: '11:00 AM - 12:00 PM' },
    { value: '12:00', label: '12:00 PM - 1:00 PM' },
    { value: '14:00', label: '2:00 PM - 3:00 PM' },
    { value: '15:00', label: '3:00 PM - 4:00 PM' },
    { value: '16:00', label: '4:00 PM - 5:00 PM' },
    { value: '17:00', label: '5:00 PM - 6:00 PM' },
  ]

  // Check if address is complete enough to calculate shipping
  const isAddressComplete = () => {
    if (deliveryMethod === 'pickup') return true
    return shippingAddress.city && shippingAddress.state && shippingAddress.country
  }

  // Calculate shipping based on address (this should be done after address input)
  const getShippingAmount = () => {
    if (deliveryMethod === 'pickup' || !isAddressComplete()) return 0
    const subtotal = getSubtotal()
    // Free shipping for orders over 50,000 Naira
    return subtotal >= 50000 ? 0 : 5000
  }

  const getTotal = () => {
    const subtotal = getSubtotal()
    const tax = getTaxAmount()
    const shipping = getShippingAmount()
    return subtotal + tax + shipping
  }

  // Prevent rendering on server
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="h-64 bg-gray-200 rounded-2xl"></div>
                <div className="h-64 bg-gray-200 rounded-2xl"></div>
              </div>
              <div className="h-96 bg-gray-200 rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }



  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-[#6A41A1] mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Forms */}
          <div className="space-y-8">
            {/* Delivery Method */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-6">Delivery Method</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div 
                  className={`p-4 border-2 rounded-2xl cursor-pointer transition-all duration-300 ${
                    deliveryMethod === 'shipping' 
                      ? 'border-[#6A41A1] bg-[#6A41A1]/5' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setDeliveryMethod('shipping')}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      deliveryMethod === 'shipping' ? 'border-[#6A41A1]' : 'border-gray-300'
                    }`}>
                      {deliveryMethod === 'shipping' && (
                        <div className="w-3 h-3 rounded-full bg-[#6A41A1]"></div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Home Delivery</h3>
                      <p className="text-sm text-gray-600">Delivered to your address</p>
                    </div>
                  </div>
                </div>

                <div 
                  className={`p-4 border-2 rounded-2xl cursor-pointer transition-all duration-300 ${
                    deliveryMethod === 'pickup' 
                      ? 'border-[#6A41A1] bg-[#6A41A1]/5' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setDeliveryMethod('pickup')}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      deliveryMethod === 'pickup' ? 'border-[#6A41A1]' : 'border-gray-300'
                    }`}>
                      {deliveryMethod === 'pickup' && (
                        <div className="w-3 h-3 rounded-full bg-[#6A41A1]"></div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Store Pickup</h3>
                      <p className="text-sm text-gray-600">Pick up from our store</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pickup Options */}
              {deliveryMethod === 'pickup' && (
                <div className="mt-6 p-4 bg-[#6A41A1]/5 rounded-2xl">
                  <h4 className="font-semibold text-gray-900 mb-3">Store Location</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    📍 Bedz&Buttunz Store<br/>
                    123 Main Street, Victoria Island<br/>
                    Lagos, Nigeria<br/>
                    📞 +234 123 456 7890
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Pickup Date *
                      </label>
                                             <select
                         value={pickupDate}
                         onChange={(e) => setPickupDate(e.target.value)}
                         className="w-full appearance-none bg-white border-2 border-gray-300 rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-200"
                         style={{
                           background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                           backgroundImage: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%), url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e\")",
                           backgroundPosition: "0% 0%, right 0.75rem center",
                           backgroundRepeat: "no-repeat, no-repeat",
                           backgroundSize: "100% 100%, 1.5em 1.5em"
                         }}
                       >
                        <option value="">Select a date</option>
                        {getPickupDates().map((date) => (
                          <option key={date.value} value={date.value}>
                            {date.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Pickup Time *
                      </label>
                                             <select
                         value={pickupTime}
                         onChange={(e) => setPickupTime(e.target.value)}
                         className="w-full appearance-none bg-white border-2 border-gray-300 rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-200 disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
                         style={{
                           background: pickupDate ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)" : "#f3f4f6",
                           backgroundImage: pickupDate ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%), url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e\")" : "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239CA3AF' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e\")",
                           backgroundPosition: pickupDate ? "0% 0%, right 0.75rem center" : "right 0.75rem center",
                           backgroundRepeat: "no-repeat, no-repeat",
                           backgroundSize: pickupDate ? "100% 100%, 1.5em 1.5em" : "1.5em 1.5em"
                         }}
                         disabled={!pickupDate}
                       >
                        <option value="">Select a time</option>
                        {pickupTimeSlots.map((slot) => (
                          <option key={slot.value} value={slot.value}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                    <p className="text-sm text-blue-700">
                      ℹ️ Store Hours: Monday - Saturday: 9:00 AM - 6:00 PM (Closed Sundays)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Contact Information */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-6">Contact Information</h2>
              
              {/* Saved Addresses Selector */}
              {user && savedAddresses.length > 0 && (
                <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <h3 className="text-sm font-medium text-blue-900 mb-3">Use saved information</h3>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="new-address"
                        name="address-selection"
                        checked={selectedAddressId === ''}
                        onChange={() => setSelectedAddressId('')}
                        className="text-[#6A41A1] focus:ring-[#6A41A1]"
                      />
                      <label htmlFor="new-address" className="text-sm text-gray-700">
                        Enter new information
                      </label>
                    </div>
                    {savedAddresses.map((address) => (
                      <div key={address.id} className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id={`address-${address.id}`}
                          name="address-selection"
                          checked={selectedAddressId === address.id}
                          onChange={() => handleAddressSelection(address.id)}
                          className="text-[#6A41A1] focus:ring-[#6A41A1]"
                        />
                        <label htmlFor={`address-${address.id}`} className="text-sm text-gray-700 flex-1">
                          <span className="font-medium">
                            {address.first_name} {address.last_name}
                          </span>
                          {address.type === 'shipping' && address.address_line_1 !== 'Store Pickup - Contact Info Only' && (
                            <span className="text-gray-500 ml-2">
                              - {address.address_line_1}, {address.city}
                            </span>
                          )}
                          {address.phone && (
                            <span className="text-gray-500 ml-2">
                              - {address.phone}
                            </span>
                          )}
                          {address.is_default && (
                            <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                              Default
                            </span>
                          )}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.first_name}
                    onChange={(e) => handleInputChange('first_name', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.last_name}
                    onChange={(e) => handleInputChange('last_name', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={shippingAddress.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    value={shippingAddress.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                  />
                </div>
              </div>

              {/* Save Address Option for Future Use - Only show if user is logged in */}
              {user && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                      className="rounded border-gray-300 text-[#6A41A1] focus:ring-[#6A41A1]"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900">Save contact information</span>
                      <p className="text-xs text-gray-600">Save to your account for faster checkout next time</p>
                    </div>
                  </label>
                </div>
              )}
            </div>

            {/* Shipping Address */}
            {deliveryMethod === 'shipping' && (
              <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-2xl font-semibold text-gray-900 mb-6">Shipping Address</h2>
                
                {/* Saved Shipping Addresses Selector */}
                {user && savedAddresses.length > 0 && savedAddresses.some(addr => addr.type === 'shipping' || addr.type === 'both') && (
                  <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
                    <h3 className="text-sm font-medium text-blue-900 mb-3">Use saved shipping address</h3>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="new-shipping-address"
                          name="shipping-address-selection"
                          checked={selectedAddressId === ''}
                          onChange={() => setSelectedAddressId('')}
                          className="text-[#6A41A1] focus:ring-[#6A41A1]"
                        />
                        <label htmlFor="new-shipping-address" className="text-sm text-gray-700">
                          Enter new shipping address
                        </label>
                      </div>
                      {savedAddresses
                        .filter(addr => (addr.type === 'shipping' || addr.type === 'both') && addr.address_line_1 !== 'Store Pickup - Contact Info Only')
                        .map((address) => (
                          <div key={address.id} className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id={`shipping-address-${address.id}`}
                              name="shipping-address-selection"
                              checked={selectedAddressId === address.id}
                              onChange={() => handleAddressSelection(address.id)}
                              className="text-[#6A41A1] focus:ring-[#6A41A1]"
                            />
                            <label htmlFor={`shipping-address-${address.id}`} className="text-sm text-gray-700 flex-1">
                              <span className="font-medium">
                                {address.first_name} {address.last_name}
                              </span>
                              <span className="text-gray-500 ml-2">
                                - {address.address_line_1}, {address.city}, {address.state}
                              </span>
                              {address.is_default && (
                                <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                                  Default
                                </span>
                              )}
                            </label>
                          </div>
                      ))}
                    </div>
                  </div>
                )}
              
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address Line 1 *
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.address_line_1}
                      onChange={(e) => handleInputChange('address_line_1', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address Line 2
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.address_line_2}
                      onChange={(e) => handleInputChange('address_line_2', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State *
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.state}
                      onChange={(e) => handleInputChange('state', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Postal Code *
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.postal_code}
                      onChange={(e) => handleInputChange('postal_code', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Country *
                    </label>
                    <select
                      value={shippingAddress.country}
                      onChange={(e) => handleInputChange('country', e.target.value)}
                      className="w-full appearance-none bg-white border border-gray-300 rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-200"
                      style={{
                        backgroundImage: "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e\")",
                        backgroundPosition: "right 0.75rem center",
                        backgroundRepeat: "no-repeat",
                        backgroundSize: "1.5em 1.5em"
                      }}
                    >
                      <option value="Nigeria">Nigeria</option>
                      <option value="Ghana">Ghana</option>
                      <option value="Kenya">Kenya</option>
                    </select>
                  </div>
                </div>

                {/* Save Address Option - Only show if user is logged in */}
                {user && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                        className="rounded border-gray-300 text-[#6A41A1] focus:ring-[#6A41A1]"
                      />
                      <div>
                        <span className="text-sm font-medium text-gray-900">Save this address</span>
                        <p className="text-xs text-gray-600">Save to your account for faster checkout next time</p>
                      </div>
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Billing Address */}
            {deliveryMethod === 'shipping' && (
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold text-gray-900">Billing Address</h2>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={billingIsSame}
                    onChange={(e) => setBillingIsSame(e.target.checked)}
                    className="rounded border-gray-300 text-[#6A41A1] focus:ring-[#6A41A1]"
                  />
                  <span className="text-sm text-gray-700">Same as shipping</span>
                </label>
              </div>

              {!billingIsSame && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={billingAddress.first_name}
                      onChange={(e) => handleInputChange('first_name', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={billingAddress.last_name}
                      onChange={(e) => handleInputChange('last_name', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      value={billingAddress.email}
                      onChange={(e) => handleInputChange('email', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      value={billingAddress.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address Line 1 *
                    </label>
                    <input
                      type="text"
                      value={billingAddress.address_line_1}
                      onChange={(e) => handleInputChange('address_line_1', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address Line 2
                    </label>
                    <input
                      type="text"
                      value={billingAddress.address_line_2}
                      onChange={(e) => handleInputChange('address_line_2', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      value={billingAddress.city}
                      onChange={(e) => handleInputChange('city', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State *
                    </label>
                    <input
                      type="text"
                      value={billingAddress.state}
                      onChange={(e) => handleInputChange('state', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Postal Code *
                    </label>
                    <input
                      type="text"
                      value={billingAddress.postal_code}
                      onChange={(e) => handleInputChange('postal_code', e.target.value, 'billing')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Country *
                    </label>
                    <select
                      value={billingAddress.country}
                      onChange={(e) => handleInputChange('country', e.target.value, 'billing')}
                      className="w-full appearance-none bg-white border border-gray-300 rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-200"
                      style={{
                        backgroundImage: "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e\")",
                        backgroundPosition: "right 0.75rem center",
                        backgroundRepeat: "no-repeat",
                        backgroundSize: "1.5em 1.5em"
                      }}
                    >
                      <option value="Nigeria">Nigeria</option>
                      <option value="Ghana">Ghana</option>
                      <option value="Kenya">Kenya</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
            )}

            {/* Test Payment */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-6">Payment</h2>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
                <div className="flex items-start">
                  <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-medium text-yellow-800">Test Mode</h3>
                    <p className="text-sm text-yellow-700 mt-1">
                      This is a test checkout. Click "I Have Paid" to simulate a successful payment.
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}

              {/* Payment Buttons */}
              <div className="space-y-3">
                <button
                  onClick={handleTestPayment}
                  disabled={loading}
                  className="w-full bg-gray-600 text-white py-4 px-6 rounded-2xl font-semibold hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      🧪 Test Payment - ₦{getTotal().toLocaleString()}
                    </>
                  )}
                </button>

                <button
                  onClick={handlePaystackPayment}
                  disabled={loading}
                  className="w-full bg-[#6A41A1] text-white py-4 px-6 rounded-2xl font-semibold hover:bg-[#6A41A1]/90 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      💳 Pay with Paystack - ₦{getTotal().toLocaleString()}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:sticky lg:top-6 lg:h-fit">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-6">Order Summary</h2>

              {/* Items */}
              <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-4">
                    <div className="relative w-16 h-16 bg-gray-200 rounded-xl overflow-hidden flex-shrink-0">
                      {item.featured_image && getProductImage(item.featured_image, []) ? (
                        <Image
                          src={item.featured_image}
                          alt={item.title}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBagIcon className="w-8 h-8 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {item.title}
                      </h4>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">
                      ₦{(item.price * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-3 border-t border-gray-200 pt-6">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Subtotal ({getTotalItems()} items)</span>
                  <span className="font-semibold">₦{getSubtotal().toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Tax (7.5%)</span>
                  <span className="font-semibold">₦{getTaxAmount().toLocaleString()}</span>
                </div>
                
                {/* Delivery/Shipping Info */}
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">
                    {deliveryMethod === 'pickup' ? 'Pickup' : 'Shipping'}
                  </span>
                  <span className="font-semibold">
                    {deliveryMethod === 'pickup' ? (
                      <span className="text-green-600">Free</span>
                    ) : !isAddressComplete() ? (
                      <span className="text-gray-400">Enter address</span>
                    ) : getShippingAmount() === 0 ? (
                      <span className="text-green-600">Free</span>
                    ) : (
                      `₦${getShippingAmount().toLocaleString()}`
                    )}
                  </span>
                </div>

                {/* Pickup Details */}
                {deliveryMethod === 'pickup' && pickupDate && pickupTime && (
                  <div className="text-sm text-gray-600 bg-[#6A41A1]/5 p-3 rounded-xl">
                    <p><strong>Pickup Date:</strong> {new Date(pickupDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    <p><strong>Pickup Time:</strong> {pickupTimeSlots.find(slot => slot.value === pickupTime)?.label}</p>
                  </div>
                )}
                
                <div className="flex items-center justify-between text-lg font-bold border-t border-gray-200 pt-3">
                  <span>Total</span>
                  <span className="text-[#6A41A1]">₦{getTotal().toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 