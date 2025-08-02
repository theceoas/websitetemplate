'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useCartStore } from '@/lib/store/cartStore'
import { getProductImage } from '@/lib/utils/imageUtils'
import {
  MinusIcon,
  PlusIcon,
  ShoppingBagIcon,
  TrashIcon,
  ArrowRightIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline'

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    getTotalItems,
    getSubtotal,
    getTaxAmount,
    refreshInventory
  } = useCartStore()

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    
    // Refresh inventory when cart page loads
    if (items.length > 0) {
      refreshInventory()
    }
  }, [])

  // Prevent rendering on server
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-2xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-[#6A41A1] mb-2">Shopping Cart</h1>
          <p className="text-gray-600">
            {getTotalItems()} {getTotalItems() === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>

        {items.length === 0 ? (
          /* Empty Cart */
          <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-12 text-center">
            <ShoppingBagIcon className="w-24 h-24 text-gray-300 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Your cart is empty</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Looks like you haven't added any items to your cart yet. Start shopping to fill it up!
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 bg-[#6A41A1] text-white px-8 py-4 rounded-2xl font-semibold hover:bg-[#FFD84D] hover:text-[#6A41A1] transition-all duration-300"
            >
              <ArrowLeftIcon className="w-5 h-5" />
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6">
                {/* Clear Cart Button */}
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Cart Items</h2>
                  <button
                    onClick={clearCart}
                    className="text-red-600 hover:text-red-700 text-sm font-medium"
                  >
                    Clear All
                  </button>
                </div>

                {/* Items List */}
                <div className="space-y-6">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-6 p-6 bg-gray-50 rounded-2xl"
                    >
                      {/* Product Image */}
                      <div className="relative w-24 h-24 bg-gray-200 rounded-2xl overflow-hidden flex-shrink-0">
                        {item.featured_image && getProductImage(item.featured_image, []) ? (
                          <Image
                            src={item.featured_image}
                            alt={item.title}
                            fill
                            className="object-cover"
                            onError={(e) => {
                              const target = e.currentTarget
                              target.style.display = 'none'
                              // Show fallback
                              const fallback = target.parentElement?.querySelector('.fallback-icon') as HTMLElement
                              if (fallback) {
                                fallback.style.display = 'flex'
                              }
                            }}
                          />
                        ) : null}
                        
                        {/* Fallback icon - always rendered but hidden unless needed */}
                        <div className="fallback-icon w-full h-full flex items-center justify-center" style={{ display: !item.featured_image || !getProductImage(item.featured_image, []) ? 'flex' : 'none' }}>
                          <ShoppingBagIcon className="w-12 h-12 text-gray-400" />
                        </div>
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          className="text-lg font-semibold text-gray-900 hover:text-[#6A41A1] transition-colors"
                        >
                          {item.title}
                        </Link>
                        <p className="text-gray-600 mt-1">SKU: {item.sku}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className={`w-2 h-2 rounded-full ${item.inventory_quantity > 10 ? 'bg-green-500' : item.inventory_quantity > 0 ? 'bg-yellow-500' : 'bg-red-500'}`} />
                          <span className={`text-sm ${item.inventory_quantity > 10 ? 'text-green-600' : item.inventory_quantity > 0 ? 'text-yellow-600' : 'text-red-600'}`}>
                            {item.inventory_quantity > 10 ? 'In Stock' : 
                             item.inventory_quantity > 0 ? 'Low Stock' : 'Out of stock'}
                          </span>
                        </div>
                        <p className="text-2xl font-bold text-[#6A41A1] mt-2">
                          ₦{item.price.toLocaleString()}
                        </p>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-4">
                        <div className="flex items-center bg-white rounded-2xl border border-gray-200">
                          <button
                            onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                            className="p-3 text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-l-2xl transition-colors"
                            disabled={item.quantity <= 1}
                          >
                            <MinusIcon className="w-5 h-5" />
                          </button>
                          <span className="px-4 py-3 text-lg font-semibold text-gray-900 min-w-[4rem] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                            className="p-3 text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-r-2xl transition-colors"
                            disabled={item.quantity >= item.inventory_quantity}
                          >
                            <PlusIcon className="w-5 h-5" />
                          </button>
                        </div>

                        {/* Item Total */}
                        <div className="text-right min-w-[6rem]">
                          <p className="text-lg font-bold text-gray-900">
                            ₦{(item.price * item.quantity).toLocaleString()}
                          </p>
                        </div>

                        {/* Remove Button */}
                        <button
                          onClick={() => removeItem(item.product_id)}
                          className="p-3 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-2xl transition-colors"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Continue Shopping */}
              <Link
                href="/products"
                className="inline-flex items-center gap-2 text-[#6A41A1] hover:text-[#6A41A1]/80 font-medium"
              >
                <ArrowLeftIcon className="w-5 h-5" />
                Continue Shopping
              </Link>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 sticky top-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Order Summary</h2>

                {/* Summary Details */}
                <div className="space-y-4 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Subtotal ({getTotalItems()} items)</span>
                    <span className="font-semibold text-gray-900">
                      ₦{getSubtotal().toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Tax (7.5%)</span>
                    <span className="font-semibold text-gray-900">
                      ₦{getTaxAmount().toLocaleString()}
                    </span>
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-semibold text-gray-900">Total</span>
                      <span className="text-2xl font-bold text-[#6A41A1]">
                        ₦{getSubtotal().toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Checkout Button */}
                <Link
                  href="/checkout"
                  className="w-full bg-[#6A41A1] text-white py-4 px-6 rounded-2xl font-semibold hover:bg-[#FFD84D] hover:text-[#6A41A1] transition-all duration-300 flex items-center justify-center gap-2"
                >
                  Proceed to Checkout
                  <ArrowRightIcon className="w-5 h-5" />
                </Link>

                {/* Security Badge */}
                <div className="mt-6 text-center">
                  <p className="text-sm text-gray-600 mb-2">Secure Checkout</p>
                  <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                    <span>🔒 SSL Encrypted</span>
                    <span>•</span>
                    <span>💳 Secure Payment</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 