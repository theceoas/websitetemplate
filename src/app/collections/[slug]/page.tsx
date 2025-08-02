'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { Collection } from '@/types/product'
import AddToCartButton from '@/components/cart/AddToCartButton'
import { formatPrice } from '@/lib/utils/formatPrice'

interface Product {
  id: string
  title: string
  slug: string
  price: number
  compare_at_price?: number
  featured_image?: string
  short_description?: string
  is_active: boolean
}

export default function CollectionPage() {
  const params = useParams()
  const slug = params.slug as string
  
  const [collection, setCollection] = useState<Collection | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [productsLoading, setProductsLoading] = useState(false)

  useEffect(() => {
    if (slug) {
      fetchCollectionAndProducts()
    }
  }, [slug])

  const fetchCollectionAndProducts = async () => {
    try {
      // First fetch all collections to find the one with this slug
      const collectionsResponse = await fetch('/api/collections')
      const collectionsResult = await collectionsResponse.json()
      
      if (!collectionsResponse.ok) {
        throw new Error(collectionsResult.error || 'Failed to fetch collections')
      }
      
      const foundCollection = collectionsResult.collections?.find((c: Collection) => c.slug === slug)
      
      if (!foundCollection) {
        throw new Error('Collection not found')
      }
      
      setCollection(foundCollection)
      
      // Now fetch products for this collection
      setProductsLoading(true)
      await fetchCollectionProducts(foundCollection.id)
      
    } catch (error) {
      console.error('Error fetching collection:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCollectionProducts = async (collectionId: string) => {
    try {
      // Fetch products specifically for this collection
      const response = await fetch(`/api/collections/${collectionId}/products`)
      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch collection products')
      }
      
      setProducts(result.products || [])
    } catch (error) {
      console.error('Error fetching collection products:', error)
      setProducts([])
    } finally {
      setProductsLoading(false)
    }
  }



  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-[#6A41A1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-[#6A41A1]">Loading collection...</p>
          </div>
        </div>
      </>
    )
  }

  if (!collection) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">😕</div>
            <h1 className="text-3xl font-bold text-[#4F4032] mb-2">Collection Not Found</h1>
            <p className="text-[#4F4032] opacity-70 mb-6">
              The collection you're looking for doesn't exist or has been removed.
            </p>
            <a
              href="/collections"
              className="bg-[#6A41A1] text-white px-6 py-3 rounded-xl font-medium hover:bg-[#6A41A1]/90 transition-colors"
            >
              Back to Collections
            </a>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Navbar />
      
      {/* Collection Header */}
      <div className="pt-32 pb-16 px-6 bg-gradient-to-br from-[#f3e8ff] via-[#fffbe6] to-[#fff]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Collection Info */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <a
                  href="/collections"
                  className="text-[#6A41A1] hover:text-[#4F4032] transition-colors"
                >
                  ← Back to Collections
                </a>
                {collection.is_featured && (
                  <span className="bg-[#6A41A1] text-white px-3 py-1 rounded-full text-sm font-semibold">
                    Featured
                  </span>
                )}
              </div>
              
              <h1 className="text-5xl font-bold text-[#6A41A1] mb-6">
                {collection.name}
              </h1>
              
              {collection.description && (
                <p className="text-xl text-[#4F4032] mb-6 leading-relaxed">
                  {collection.description}
                </p>
              )}
              
              <div className="flex items-center gap-4 text-[#4F4032] opacity-70">
                <span>{products.length} Products</span>
              </div>
            </div>
            
            {/* Collection Image */}
            <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-xl">
              {collection.image_url ? (
                <img
                  src={collection.image_url}
                  alt={collection.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#f3e8ff] to-[#fffbe6] flex items-center justify-center">
                  <div className="text-[#6A41A1] text-8xl font-bold opacity-20">
                    {collection.name.charAt(0)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          {productsLoading ? (
            <div className="text-center py-20">
              <div className="w-8 h-8 border-2 border-[#6A41A1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-[#6A41A1]">Loading products...</p>
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-[#4F4032] mb-4">
                  Products in this Collection
                </h2>
                <p className="text-[#4F4032] opacity-70">
                  Discover our carefully curated selection
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  >
                    {/* Product Image */}
                    <div className="aspect-square bg-gray-100 relative overflow-hidden">
                      {product.featured_image ? (
                        <img
                          src={product.featured_image}
                          alt={product.title}
                          className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#f3e8ff] to-[#fffbe6] flex items-center justify-center">
                          <div className="text-[#6A41A1] text-6xl font-bold opacity-20">
                            {product.title.charAt(0)}
                          </div>
                        </div>
                      )}
                      {product.compare_at_price && product.compare_at_price > product.price && (
                        <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                          {Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)}% OFF
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="p-6">
                      <h3 className="text-xl font-semibold text-[#4F4032] mb-2 line-clamp-2">
                        {product.title}
                      </h3>
                      
                      {product.short_description && (
                        <p className="text-[#4F4032] opacity-70 text-sm mb-4 line-clamp-2">
                          {product.short_description}
                        </p>
                      )}

                      {/* Price */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-bold text-[#6A41A1]">
                            {formatPrice(product.price)}
                          </span>
                          {product.compare_at_price && product.compare_at_price > product.price && (
                            <span className="text-sm text-gray-500 line-through">
                              {formatPrice(product.compare_at_price)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Buttons */}
                      <div className="flex gap-3">
                        <a
                          href={`/products/${product.slug}`}
                          className="flex-1 bg-gray-100 text-[#4F4032] px-4 py-2 rounded-xl text-center font-medium hover:bg-gray-200 transition-colors"
                        >
                          View Details
                        </a>
                        <AddToCartButton 
                          product={{
                            id: product.id,
                            title: product.title,
                            price: product.price,
                            image: product.featured_image || '',
                            slug: product.slug
                          }}
                          className="flex-1 bg-[#6A41A1] text-white px-4 py-2 rounded-xl font-medium hover:bg-[#6A41A1]/90 transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">📦</div>
              <h3 className="text-2xl font-semibold text-[#4F4032] mb-2">No Products Yet</h3>
              <p className="text-[#4F4032] opacity-70 mb-6">
                This collection doesn't have any products yet, but we're working on it!
              </p>
              <a
                href="/collections"
                className="bg-[#6A41A1] text-white px-6 py-3 rounded-xl font-medium hover:bg-[#6A41A1]/90 transition-colors"
              >
                Explore Other Collections
              </a>
            </div>
          )}
        </div>
      </section>
    </>
  )
} 