'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { Collection } from '@/types/product'

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Fetch all collections on mount
  useEffect(() => {
    fetchCollections()
  }, [])

  const fetchCollections = async () => {
    try {
      const response = await fetch('/api/collections')
      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch collections')
      }
      
      setCollections(result.collections || [])
    } catch (error) {
      console.error('Error fetching collections:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCollectionClick = (collection: Collection) => {
    router.push(`/collections/${collection.slug}`)
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-[#6A41A1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-[#6A41A1]">Loading collections...</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Navbar />
      
      {/* Header Section */}
      <div className="pt-32 pb-16 px-6 bg-gradient-to-br from-[#f3e8ff] via-[#fffbe6] to-[#fff]">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-[#6A41A1] mb-6">
            Our <span className="animated-gradient-text">Collections</span>
          </h1>
          <p className="text-xl text-[#4F4032] max-w-3xl mx-auto">
            Discover our curated collections of premium Egyptian cotton bedding and home accessories.
          </p>
        </div>
      </div>

      {/* Collections Grid */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          {collections.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  onClick={() => handleCollectionClick(collection)}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer group"
                >
                  {/* Collection Image */}
                  <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
                    {collection.image_url ? (
                      <img
                        src={collection.image_url}
                        alt={collection.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#f3e8ff] to-[#fffbe6] flex items-center justify-center">
                        <div className="text-[#6A41A1] text-6xl font-bold opacity-20">
                          {collection.name.charAt(0)}
                        </div>
                      </div>
                    )}
                    
                    {/* Featured Badge */}
                    {collection.is_featured && (
                      <div className="absolute top-4 left-4 bg-[#6A41A1] text-white px-3 py-1 rounded-full text-sm font-semibold">
                        Featured
                      </div>
                    )}

                    {/* Product Count */}
                    <div className="absolute bottom-4 right-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm">
                      {(collection as any).product_count || 0} Products
                    </div>
                  </div>

                  {/* Collection Info */}
                  <div className="p-6">
                    <h3 className="text-2xl font-semibold text-[#4F4032] mb-3 group-hover:text-[#6A41A1] transition-colors">
                      {collection.name}
                    </h3>
                    
                    {collection.description && (
                      <p className="text-[#4F4032] opacity-70 text-sm mb-4 line-clamp-3">
                        {collection.description}
                      </p>
                    )}

                    {/* View Collection Button */}
                    <div className="flex items-center text-[#6A41A1] font-medium group-hover:text-[#4F4032] transition-colors">
                      <span>View Collection</span>
                      <svg 
                        className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🛏️</div>
              <h3 className="text-2xl font-semibold text-[#4F4032] mb-2">No Collections Found</h3>
              <p className="text-[#4F4032] opacity-70">
                We're working on adding collections to our store.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  )
} 