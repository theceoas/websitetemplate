'use client'

import { useState } from 'react'
import { useCartStore } from '@/lib/store/cartStore'
import { ShoppingCartIcon, CheckIcon } from '@heroicons/react/24/outline'

interface Product {
  id: string
  title: string
  slug: string
  price: number
  featured_image?: string
  sku: string
  inventory_quantity: number
  track_inventory: boolean
}

interface AddToCartButtonProps {
  product: Product
  quantity?: number
  variant?: 'primary' | 'secondary' | 'minimal'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  className?: string
  showQuantitySelector?: boolean
}

export default function AddToCartButton({
  product,
  quantity = 1,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  showQuantitySelector = false
}: AddToCartButtonProps) {
  const { addItem, openCart } = useCartStore()
  const [selectedQuantity, setSelectedQuantity] = useState(quantity)
  const [isAdding, setIsAdding] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  const isOutOfStock = product.track_inventory && product.inventory_quantity <= 0
  const isLowStock = product.track_inventory && product.inventory_quantity < 5
  const maxQuantity = product.track_inventory ? product.inventory_quantity : 99

  const handleAddToCart = async () => {
    if (disabled || isOutOfStock) return

    setIsAdding(true)

    try {
      addItem({
        product_id: product.id,
        title: product.title,
        slug: product.slug,
        price: product.price,
        quantity: selectedQuantity,
        featured_image: product.featured_image,
        sku: product.sku,
        inventory_quantity: product.inventory_quantity
      })

      setShowSuccess(true)
      
      // Show success state for 2 seconds, then return to normal
      setTimeout(() => {
        setShowSuccess(false)
      }, 2000)

    } catch (error) {
      console.error('Error adding to cart:', error)
    } finally {
      setIsAdding(false)
    }
  }

  // Mobile-optimized button size classes
  const sizeClasses = {
    sm: 'px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm',
    md: 'px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm',
    lg: 'px-4 py-2.5 sm:px-6 sm:py-3 text-sm sm:text-base'
  }

  // Button variant classes
  const variantClasses = {
    primary: 'bg-[#6A41A1] text-white hover:bg-[#FFD84D] hover:text-[#6A41A1] disabled:bg-gray-300 disabled:text-gray-500',
    secondary: 'border-2 border-[#6A41A1] text-[#6A41A1] bg-white hover:bg-[#6A41A1] hover:text-white disabled:border-gray-300 disabled:text-gray-400',
    minimal: 'text-[#6A41A1] hover:text-[#6A41A1]/80 underline disabled:text-gray-400'
  }

  // Success state
  if (showSuccess) {
    return (
      <button
        disabled
        className={`${sizeClasses[size]} ${variantClasses[variant]} rounded-2xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 bg-green-500 text-white hover:bg-green-500 ${className}`}
      >
        <CheckIcon className="w-3 h-3 sm:w-5 sm:h-5" />
        <span className="hidden sm:inline">Added to Cart!</span>
        <span className="sm:hidden">Added!</span>
      </button>
    )
  }

  return (
    <div className="space-y-3">
      {/* Quantity Selector */}
      {showQuantitySelector && !isOutOfStock && (
        <div className="flex items-center space-x-3">
          <label className="text-sm font-medium text-gray-700">Quantity:</label>
          <select
            value={selectedQuantity}
            onChange={(e) => setSelectedQuantity(parseInt(e.target.value))}
            className="dropdown-select-sm"
          >
            {Array.from({ length: Math.min(maxQuantity, 10) }, (_, i) => i + 1).map((num) => (
              <option key={num} value={num}>
                {num}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Add to Cart Button */}
      <button
        onClick={handleAddToCart}
        disabled={disabled || isOutOfStock || isAdding}
        className={`${sizeClasses[size]} ${variantClasses[variant]} rounded-2xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 disabled:cursor-not-allowed ${className}`}
      >
        {isAdding ? (
          <>
            <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-2 border-current border-t-transparent"></div>
            <span className="hidden sm:inline">Adding...</span>
            <span className="sm:hidden">...</span>
          </>
        ) : isOutOfStock ? (
          <>
            <span className="hidden sm:inline">Out of Stock</span>
            <span className="sm:hidden">Out</span>
          </>
        ) : (
          <>
            <ShoppingCartIcon className="w-3 h-3 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">Add to Cart</span>
            <span className="sm:hidden">Add</span>
            {showQuantitySelector && selectedQuantity > 1 && (
              <span className="ml-1">({selectedQuantity})</span>
            )}
          </>
        )}
      </button>
    </div>
  )
} 