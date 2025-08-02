'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import Navbar from '@/components/Navbar'
import { supabase } from '@/lib/supabase/client'
import { 
  ShoppingBagIcon, 
  HeartIcon,
  ArrowLeftIcon,
  StarIcon,
  TruckIcon,
  ShieldCheckIcon,
  ArrowsRightLeftIcon
} from '@heroicons/react/24/outline'

interface Product {
  id: string
  title: string
  slug: string
  description: string
  short_description: string
  price: number
  compare_at_price?: number
  cost_price?: number
  featured_image: string
  images: string[]
  sku: string
  inventory_quantity: number
  is_active: boolean
  is_featured: boolean
  weight?: number
  dimensions?: string
  material?: string
  care_instructions?: string
  seo_title?: string
  seo_description?: string
  created_at: string
  product_categories: {
    categories: {
      id: string
      name: string
      slug: string
    }
  }[]
}

export default function ProductPage() {
  const params = useParams()
  const slug = params.slug as string

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    if (slug) {
      fetchProduct()
    }
  }, [slug])

  const fetchProduct = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          product_categories (
            categories (
              id,
              name,
              slug
            )
          )
        `)
        .eq('slug', slug)
        .eq('is_active', true)
        .single()

      if (error) throw error
      
      setProduct(data)
      
      // Set the first image as selected if product has images
      if (data?.featured_image || (data?.images && data.images.length > 0)) {
        setSelectedImage(0)
      }
    } catch (error) {
      console.error('Error fetching product:', error)
      setProduct(null)
    } finally {
      setLoading(false)
    }
  }

  const addToCart = async () => {
    if (!product) return
    // TODO: Implement cart functionality
    console.log('Add to cart:', product.id, 'quantity:', quantity)
  }

  const addToWishlist = async () => {
    if (!product) return
    // TODO: Implement wishlist functionality
    console.log('Add to wishlist:', product.id)
  }

  const getDisplayImages = () => {
    if (!product) return []
    
    const images = []
    if (product.featured_image) {
      images.push(product.featured_image)
    }
    if (product.images && product.images.length > 0) {
      // Add other images, avoiding duplicates
      product.images.forEach(img => {
        if (img !== product.featured_image) {
          images.push(img)
        }
      })
    }
    return images
  }

  const displayImages = getDisplayImages()

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6A41A1]"></div>
          </div>
        </div>
      </>
    )
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-[#6A41A1]/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <ShoppingBagIcon className="w-12 h-12 text-[#6A41A1]/60" />
            </div>
            <h3 className="text-2xl font-bold text-[#6A41A1] mb-2">Product not found</h3>
            <p className="text-[#4F4032]/60 mb-6">The product you're looking for doesn't exist or has been removed.</p>
            <Link
              href="/products"
              className="inline-flex items-center px-6 py-3 bg-[#6A41A1] text-white rounded-2xl hover:bg-[#6A41A1]/90 transition-all duration-300"
            >
              <ArrowLeftIcon className="w-5 h-5 mr-2" />
              Back to Products
            </Link>
          </div>
        </div>
      </>
    )
  }

  const discountPercentage = product.compare_at_price && product.compare_at_price > product.price 
    ? Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)
    : 0

  return (
    <>
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center mb-8 text-sm text-[#4F4032]/60">
          <Link href="/" className="hover:text-[#6A41A1] transition-colors">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/products" className="hover:text-[#6A41A1] transition-colors">Products</Link>
          {product.product_categories && product.product_categories.length > 0 && (
            <>
              <span className="mx-2">/</span>
              <Link 
                href={`/products?category=${product.product_categories[0].categories.slug}`}
                className="hover:text-[#6A41A1] transition-colors"
              >
                {product.product_categories[0].categories.name}
              </Link>
            </>
          )}
          <span className="mx-2">/</span>
          <span className="text-[#6A41A1] font-medium">{product.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Product Images */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="aspect-square bg-gray-100 rounded-3xl overflow-hidden">
              {displayImages.length > 0 ? (
                <Image
                  src={displayImages[selectedImage]}
                  alt={product.title}
                  width={600}
                  height={600}
                  className="w-full h-full object-cover"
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
              <div className="fallback-icon w-full h-full flex items-center justify-center" style={{ display: displayImages.length === 0 ? 'flex' : 'none' }}>
                <ShoppingBagIcon className="w-24 h-24 text-gray-400" />
              </div>
            </div>

            {/* Image Thumbnails */}
            {displayImages.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {displayImages.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-all duration-300 ${
                      selectedImage === index 
                        ? 'border-[#6A41A1] ring-2 ring-[#6A41A1]/20' 
                        : 'border-gray-200 hover:border-[#6A41A1]/50'
                    }`}
                  >
                    <Image
                      src={image}
                      alt={`${product.title} ${index + 1}`}
                      width={150}
                      height={150}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // If thumbnail fails to load, hide the button
                        const button = e.currentTarget.closest('button') as HTMLElement
                        if (button) {
                          button.style.display = 'none'
                        }
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Categories */}
            {product.product_categories && product.product_categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.product_categories.map((pc, index) => (
                  <Link
                    key={index}
                    href={`/products?category=${pc.categories.slug}`}
                    className="text-xs bg-[#6A41A1]/10 text-[#6A41A1] px-3 py-1 rounded-full hover:bg-[#6A41A1]/20 transition-colors"
                  >
                    {pc.categories.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Title */}
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-[#6A41A1] mb-2">
                {product.title}
              </h1>
              {product.short_description && (
                <p className="text-xl text-[#4F4032]/80">
                  {product.short_description}
                </p>
              )}
            </div>

            {/* Price */}
            <div className="flex items-center space-x-4">
              <span className="text-4xl font-bold text-[#6A41A1]">
                ₦{product.price.toLocaleString()}
              </span>
              {product.compare_at_price && product.compare_at_price > product.price && (
                <>
                  <span className="text-2xl text-[#4F4032]/50 line-through">
                    ₦{product.compare_at_price.toLocaleString()}
                  </span>
                  <span className="bg-[#FFD84D] text-[#6A41A1] px-3 py-1 rounded-full text-sm font-bold">
                    {discountPercentage}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Stock Status */}
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${product.inventory_quantity > 0 ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className={`font-medium ${product.inventory_quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {product.inventory_quantity > 0 ? 'In Stock' : 'Out of Stock'}
              </span>
            </div>

            {/* Quantity and Add to Cart */}
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <label htmlFor="quantity" className="text-[#4F4032] font-medium">Quantity:</label>
                <div className="flex items-center border border-gray-300 rounded-xl">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-4 py-2 text-[#6A41A1] hover:bg-[#6A41A1]/10 transition-colors"
                    disabled={quantity <= 1}
                  >
                    -
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max={product.inventory_quantity}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Math.min(product.inventory_quantity, parseInt(e.target.value) || 1)))}
                    className="w-16 py-2 text-center border-0 focus:ring-0"
                  />
                  <button
                    onClick={() => setQuantity(Math.min(product.inventory_quantity, quantity + 1))}
                    className="px-4 py-2 text-[#6A41A1] hover:bg-[#6A41A1]/10 transition-colors"
                    disabled={quantity >= product.inventory_quantity}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={addToCart}
                  disabled={product.inventory_quantity === 0}
                  className="flex-1 bg-[#6A41A1] text-white py-4 px-6 rounded-2xl font-semibold hover:bg-[#FFD84D] hover:text-[#6A41A1] transition-all duration-300 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                >
                  <ShoppingBagIcon className="w-6 h-6" />
                  <span>{product.inventory_quantity > 0 ? 'Add to Cart' : 'Out of Stock'}</span>
                </button>
                
                <button
                  onClick={addToWishlist}
                  className="p-4 border-2 border-[#6A41A1] text-[#6A41A1] rounded-2xl hover:bg-[#6A41A1] hover:text-white transition-all duration-300"
                >
                  <HeartIcon className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Product Features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-gray-200">
              <div className="flex items-center space-x-3 p-4 bg-[#6A41A1]/5 rounded-xl">
                <TruckIcon className="w-8 h-8 text-[#6A41A1]" />
                <div>
                  <div className="font-medium text-[#6A41A1]">Free Shipping</div>
                  <div className="text-xs text-[#4F4032]/60">On orders over ₦50,000</div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-4 bg-[#6A41A1]/5 rounded-xl">
                <ShieldCheckIcon className="w-8 h-8 text-[#6A41A1]" />
                <div>
                  <div className="font-medium text-[#6A41A1]">Quality Guarantee</div>
                  <div className="text-xs text-[#4F4032]/60">Premium materials</div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-4 bg-[#6A41A1]/5 rounded-xl">
                <ArrowsRightLeftIcon className="w-8 h-8 text-[#6A41A1]" />
                <div>
                  <div className="font-medium text-[#6A41A1]">Easy Returns</div>
                  <div className="text-xs text-[#4F4032]/60">30-day return policy</div>
                </div>
              </div>
            </div>

            {/* Product Details */}
            {(product.sku || product.weight || product.dimensions || product.material) && (
              <div className="pt-6 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-[#6A41A1] mb-3">Product Details</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {product.sku && (
                    <div>
                      <span className="text-[#4F4032]/60">SKU:</span>
                      <span className="ml-2 font-medium">{product.sku}</span>
                    </div>
                  )}
                  {product.weight && (
                    <div>
                      <span className="text-[#4F4032]/60">Weight:</span>
                      <span className="ml-2 font-medium">{product.weight}kg</span>
                    </div>
                  )}
                  {product.dimensions && (
                    <div>
                      <span className="text-[#4F4032]/60">Dimensions:</span>
                      <span className="ml-2 font-medium">{product.dimensions}</span>
                    </div>
                  )}
                  {product.material && (
                    <div>
                      <span className="text-[#4F4032]/60">Material:</span>
                      <span className="ml-2 font-medium">{product.material}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Product Description */}
        {product.description && (
          <div className="mt-16 pt-8 border-t border-gray-200">
            <h2 className="text-2xl font-bold text-[#6A41A1] mb-6">Description</h2>
            <div className="prose prose-lg max-w-none text-[#4F4032]/80 leading-relaxed">
              <p>{product.description}</p>
            </div>
          </div>
        )}

        {/* Care Instructions */}
        {product.care_instructions && (
          <div className="mt-8">
            <h3 className="text-xl font-semibold text-[#6A41A1] mb-4">Care Instructions</h3>
            <div className="bg-[#6A41A1]/5 p-6 rounded-2xl">
              <p className="text-[#4F4032]/80">{product.care_instructions}</p>
            </div>
          </div>
        )}
      </div>
    </>
  )
} 