'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import Navbar from '@/components/Navbar'
import { supabase } from '@/lib/supabase/client'
import { getProductImage } from '@/lib/utils/imageUtils'
import AddToCartButton from '@/components/cart/AddToCartButton'
import { 
  MagnifyingGlassIcon, 
  ShoppingBagIcon, 
  HeartIcon,
  XMarkIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline'

interface Product {
  id: string
  title: string
  slug: string
  description: string
  short_description: string
  sku: string
  price: number
  compare_at_price?: number
  featured_image: string
  images: string[]
  inventory_quantity: number
  track_inventory: boolean
  is_active: boolean
  is_featured: boolean
  created_at: string
  product_categories: {
    categories: {
      id: string
      name: string
      slug: string
    }
  }[]
  product_variants?: {
    id: string
    title: string
    sku: string
    price: number
    inventory_quantity: number
    size?: string
    color?: string
    material?: string
    is_active: boolean
  }[]
  product_filter_values?: {
    filter_id: string
    filter_option_id: string
    category_filters: {
      name: string
      color: string
      slug: string
    }
    category_filter_options: {
      name: string
      slug: string
    }
  }[]
}

interface Category {
  id: string
  name: string
  slug: string
  is_active: boolean
  sort_order: number
}

interface FilterOption {
  id: string
  name: string
  filter_id: string
  filter_name: string
  filter_color: string
  count: number
}

// Separate component for handling search params
function ProductsPageContent() {
  const searchParams = useSearchParams()
  const categorySlug = searchParams?.get('category')

  const [products, setProducts] = useState<Product[]>([])
  const [allProducts, setAllProducts] = useState<Product[]>([]) // Store unfiltered products
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [currentCategoryName, setCurrentCategoryName] = useState('All Products')
  const [isMounted, setIsMounted] = useState(false)
  
  // Simple filter states
  const [availableFilters, setAvailableFilters] = useState<FilterOption[]>([])
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]) // Just store selected option IDs
  const [expandedFilters, setExpandedFilters] = useState<string[]>([]) // Track which filter groups are expanded

  const sortOptions = [
    { id: 'newest', name: 'Newest First' },
    { id: 'price-low', name: 'Price: Low to High' },
    { id: 'price-high', name: 'Price: High to Low' },
    { id: 'popular', name: 'Most Popular' },
  ]

  // Set mounted state and load categories
  useEffect(() => {
    setIsMounted(true)
    fetchCategories()
  }, [])

  // Handle URL category parameter
  useEffect(() => {
    if (!isMounted) return
    
    if (categorySlug) {
      setSelectedCategory(categorySlug)
      const category = categories.find(cat => cat.slug === categorySlug)
      setCurrentCategoryName(category?.name || 'Category')
    } else {
      setSelectedCategory('all')
      setCurrentCategoryName('All Products')
    }
    setSelectedFilters([]) // Clear filters when category changes
  }, [categorySlug, categories, isMounted])

  // Fetch products when category or sort changes
  useEffect(() => {
    fetchProducts()
  }, [selectedCategory, sortBy])

  // Update filtered products when filters change
  useEffect(() => {
    applyFilters()
  }, [selectedFilters, allProducts, searchTerm])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      if (!error && data) {
        setCategories(data)
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
      setCategories([])
    }
  }

  const fetchProducts = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('products')
        .select(`
          *,
          product_categories (
            categories (
              id,
              name,
              slug
            )
          ),
          product_filter_values (
            filter_id,
            filter_option_id,
            category_filters (
              name,
              color,
              slug
            ),
            category_filter_options (
              name,
              slug
            )
          ),
          product_variants (
            id,
            title,
            sku,
            price,
            inventory_quantity,
            size,
            color,
            material,
            is_active
          )
        `)
        .eq('is_active', true)

      // Filter by category if selected
      if (selectedCategory !== 'all') {
        // Get category ID first
        const { data: categoryData } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', selectedCategory)
          .single()

        if (categoryData) {
          // Get product IDs for this category
          const { data: productCategories } = await supabase
            .from('product_categories')
            .select('product_id')
            .eq('category_id', categoryData.id)

          if (productCategories && productCategories.length > 0) {
            const productIds = productCategories.map(pc => pc.product_id)
            query = query.in('id', productIds)
          } else {
            // No products in this category
            setAllProducts([])
            setProducts([])
            setAvailableFilters([])
            setLoading(false)
            return
          }
        }
      }

      // Apply sorting
      switch (sortBy) {
        case 'price-low':
          query = query.order('price', { ascending: true })
          break
        case 'price-high':
          query = query.order('price', { ascending: false })
          break
        case 'popular':
          query = query.order('inventory_quantity', { ascending: false })
          break
        default:
          query = query.order('created_at', { ascending: false })
      }

      const { data, error } = await query

      if (error) throw error
      
      const fetchedProducts = data || []
      console.log('🛍️ Fetched products:', fetchedProducts.length)
      console.log('📦 Products with variants:', fetchedProducts.filter(p => p.product_variants?.length > 0).length)
      setAllProducts(fetchedProducts)
      
      // Build available filters from fetched products
      await buildAvailableFilters(fetchedProducts)
      
    } catch (error) {
      console.error('Error fetching products:', error)
      setAllProducts([])
      setProducts([])
      setAvailableFilters([])
    } finally {
      setLoading(false)
    }
  }

  const buildAvailableFilters = async (products: Product[]) => {
    try {
      if (selectedCategory === 'all') {
        // For "all" category, show filters based on products
        const filterOptionsMap = new Map<string, FilterOption>()
        
        products.forEach(product => {
          product.product_filter_values?.forEach(pfv => {
            const key = pfv.filter_option_id
            if (filterOptionsMap.has(key)) {
              filterOptionsMap.get(key)!.count++
            } else {
              filterOptionsMap.set(key, {
                id: pfv.filter_option_id,
                name: pfv.category_filter_options.name,
                filter_id: pfv.filter_id,
                filter_name: pfv.category_filters.name,
                filter_color: pfv.category_filters.color,
                count: 1
              })
            }
          })
        })

        const filters = Array.from(filterOptionsMap.values())
        setAvailableFilters(filters)
      } else {
        // For specific category, show ALL filter options assigned to that category
        // Get category ID
        const { data: categoryData } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', selectedCategory)
          .single()

        if (!categoryData) {
          setAvailableFilters([])
          return
        }

        // Get all filters assigned to this category
        const { data: assignedFilters } = await supabase
          .from('category_filter_assignments')
          .select(`
            filter_id,
            category_filters!inner (
              id,
              name,
              slug,
              color
            )
          `)
          .eq('category_id', categoryData.id)
          .eq('category_filters.is_active', true)

        if (!assignedFilters || assignedFilters.length === 0) {
          setAvailableFilters([])
          return
        }

        // Get ALL filter options for these filters (not just ones used by products)
        const filterIds = assignedFilters.map(af => af.filter_id)
        const { data: allFilterOptions } = await supabase
          .from('category_filter_options')
          .select('*')
          .in('filter_id', filterIds)
          .eq('is_active', true)
          .order('sort_order', { ascending: true })

        if (!allFilterOptions) {
          setAvailableFilters([])
          return
        }

        // Count how many products use each filter option
        const productCounts = new Map<string, number>()
        products.forEach(product => {
          product.product_filter_values?.forEach(pfv => {
            const count = productCounts.get(pfv.filter_option_id) || 0
            productCounts.set(pfv.filter_option_id, count + 1)
          })
        })

        // Build filter options with counts
        const filters: FilterOption[] = allFilterOptions.map(option => {
          const filterInfo = assignedFilters.find(af => af.filter_id === option.filter_id)
          return {
            id: option.id,
            name: option.name,
            filter_id: option.filter_id,
            filter_name: filterInfo?.category_filters.name || 'Unknown',
            filter_color: filterInfo?.category_filters.color || '#6366f1',
            count: productCounts.get(option.id) || 0
          }
        })

        setAvailableFilters(filters)
      }
    } catch (error) {
      console.error('Error building available filters:', error)
      setAvailableFilters([])
    }
  }

  const applyFilters = () => {
    let filtered = allProducts

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (product.short_description && product.short_description.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    }

    // Apply selected filters
    if (selectedFilters.length > 0) {
      filtered = filtered.filter(product => {
        // Get all filter option IDs for this product
        const productFilterOptionIds = product.product_filter_values?.map(pfv => pfv.filter_option_id) || []
        
        // Check if product has ANY of the selected filter options
        return selectedFilters.some(selectedOptionId => 
          productFilterOptionIds.includes(selectedOptionId)
        )
      })
    }

    setProducts(filtered)
  }

  const toggleFilter = (optionId: string) => {
    setSelectedFilters(prev => 
      prev.includes(optionId)
        ? prev.filter(id => id !== optionId)
        : [...prev, optionId]
    )
  }

  const clearAllFilters = () => {
    setSelectedFilters([])
  }

  const toggleFilterExpansion = (filterId: string) => {
    setExpandedFilters(prev => 
      prev.includes(filterId)
        ? prev.filter(id => id !== filterId)
        : [...prev, filterId]
    )
  }

  const addToWishlist = async (productId: string) => {
    console.log('Add to wishlist:', productId)
  }

  // Calculate total inventory for products with variants
  const getTotalInventory = (product: any) => {
    if (product.product_variants && product.product_variants.length > 0) {
      // Product has variants - sum up active variant inventory
      return product.product_variants
        .filter((variant: any) => variant.is_active)
        .reduce((total: number, variant: any) => total + variant.inventory_quantity, 0)
    } else {
      // Regular product without variants
      return product.inventory_quantity
    }
  }

  // Get price range for products with variants
  const getPriceDisplay = (product: any) => {
    if (product.product_variants && product.product_variants.length > 0) {
      const activeVariants = product.product_variants.filter((variant: any) => variant.is_active)
      if (activeVariants.length > 0) {
        const prices = activeVariants.map((variant: any) => variant.price)
        const minPrice = Math.min(...prices)
        const maxPrice = Math.max(...prices)
        
        if (minPrice === maxPrice) {
          return { price: minPrice, priceText: `₦${minPrice.toLocaleString()}` }
        } else {
          return { 
            price: minPrice, 
            priceText: `₦${minPrice.toLocaleString()} - ₦${maxPrice.toLocaleString()}` 
          }
        }
      }
    }
    return { price: product.price, priceText: `₦${product.price.toLocaleString()}` }
  }

  const getStockUrgencyMessage = (product: any) => {
    const quantity = getTotalInventory(product)
    
    if (quantity <= 0) {
      return { message: 'Out of Stock', color: 'text-red-600', bgColor: 'bg-red-50' }
    } else if (quantity <= 3) {
      return { message: 'Few left!', color: 'text-red-600', bgColor: 'bg-red-50' }
    } else if (quantity <= 10) {
      return { message: 'Low stock', color: 'text-orange-600', bgColor: 'bg-orange-50' }
    } else if (quantity <= 20) {
      return { message: 'Popular', color: 'text-yellow-600', bgColor: 'bg-yellow-50' }
    } else {
      return { message: 'In Stock', color: 'text-green-600', bgColor: 'bg-green-50' }
    }
  }

  // Group filters by filter type for better display
  const groupedFilters = availableFilters.reduce((groups, filter) => {
    const key = filter.filter_id
    if (!groups[key]) {
      groups[key] = []
    }
    groups[key].push(filter)
    return groups
  }, {} as Record<string, FilterOption[]>)

  return (
    <>
      <Navbar />
      
      {/* Hero Section - Mobile Optimized */}
      <div className="bg-gradient-to-br from-[#f3e8ff] via-[#fffbe6] to-[#fff] pt-4 pb-6 sm:pt-8 sm:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl lg:text-5xl font-bold text-[#6A41A1] mb-2 sm:mb-4">
              {currentCategoryName}
            </h1>
            <p className="text-sm sm:text-lg lg:text-xl text-[#4F4032]/80 max-w-2xl mx-auto px-2">
              {selectedCategory === 'all' 
                ? 'Discover our complete collection of premium Egyptian cotton bedding'
                : `Explore our ${currentCategoryName.toLowerCase()} collection`
              }
            </p>
            
            {/* Breadcrumb */}
            <div className="flex items-center justify-center mt-3 sm:mt-6 text-xs sm:text-sm text-[#4F4032]/60">
              <Link href="/" className="hover:text-[#6A41A1] transition-colors">Home</Link>
              <span className="mx-1 sm:mx-2">/</span>
              <Link href="/products" className="hover:text-[#6A41A1] transition-colors">Products</Link>
              {selectedCategory !== 'all' && (
                <>
                  <span className="mx-1 sm:mx-2">/</span>
                  <span className="text-[#6A41A1] font-medium">{currentCategoryName}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Navigation - Mobile Optimized */}
      {categories.length > 0 && (
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-4">
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              <Link
                href="/products"
                className={`px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 ${
                  selectedCategory === 'all'
                    ? 'bg-[#6A41A1] text-white shadow-md'
                    : 'bg-gray-100 text-[#4F4032] hover:bg-[#6A41A1]/10 hover:text-[#6A41A1]'
                }`}
              >
                All
              </Link>
              {categories.slice(0, 6).map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className={`px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 ${
                    selectedCategory === category.slug
                      ? 'bg-[#6A41A1] text-white shadow-md'
                      : 'bg-gray-100 text-[#4F4032] hover:bg-[#6A41A1]/10 hover:text-[#6A41A1]'
                  }`}
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          {/* Mobile-Optimized Sidebar Filters */}
          <div className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-6">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <h3 className="text-base sm:text-lg font-semibold text-[#4F4032]">Filters</h3>
                {selectedFilters.length > 0 && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs sm:text-sm text-[#6A41A1] hover:text-[#6A41A1]/80 transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Search - Mobile Optimized */}
              <div className="mb-4 sm:mb-6">
                <label className="block text-xs sm:text-sm font-medium text-[#4F4032] mb-1 sm:mb-2">Search</label>
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-2.5 sm:left-3 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 sm:pl-10 pr-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Sort - Mobile Optimized */}
              <div className="mb-4 sm:mb-6">
                <label className="block text-xs sm:text-sm font-medium text-[#4F4032] mb-1 sm:mb-2">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-2.5 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent text-xs sm:text-sm"
                >
                  {sortOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mobile-Optimized Collapsible Filter Options */}
              {Object.entries(groupedFilters).map(([filterId, filterOptions]) => {
                const isExpanded = expandedFilters.includes(filterId)
                const selectedCount = filterOptions.filter(option => selectedFilters.includes(option.id)).length
                
                return (
                  <div key={filterId} className="mb-2 sm:mb-3 border border-gray-200 rounded-lg overflow-hidden">
                    {/* Filter Header - Mobile Optimized */}
                    <button
                      onClick={() => toggleFilterExpansion(filterId)}
                      className="w-full px-3 py-2 sm:px-4 sm:py-3 bg-gray-50 hover:bg-gray-100 transition-colors flex items-center justify-between text-left"
                    >
                      <div className="flex items-center">
                        <div 
                          className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full mr-2 sm:mr-3"
                          style={{ backgroundColor: filterOptions[0].filter_color }}
                        />
                        <span className="text-xs sm:text-sm font-medium text-[#4F4032]">
                          {filterOptions[0].filter_name}
                        </span>
                        {selectedCount > 0 && (
                          <span className="ml-1.5 sm:ml-2 px-1.5 py-0.5 sm:px-2 sm:py-1 bg-[#6A41A1] text-white text-xs rounded-full">
                            {selectedCount}
                          </span>
                        )}
                      </div>
                      {isExpanded ? (
                        <ChevronUpIcon className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400" />
                      ) : (
                        <ChevronDownIcon className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400" />
                      )}
                    </button>
                    
                    {/* Filter Options - Mobile Optimized */}
                    {isExpanded && (
                      <div className="px-3 py-2 sm:px-4 sm:py-3 bg-white max-h-48 sm:max-h-60 overflow-y-auto">
                        <div className="space-y-1.5 sm:space-y-2">
                          {filterOptions.map((option) => (
                            <label key={option.id} className="flex items-center hover:bg-gray-50 rounded p-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedFilters.includes(option.id)}
                                onChange={() => toggleFilter(option.id)}
                                className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50 w-3 h-3 sm:w-4 sm:h-4"
                              />
                              <span className="ml-2 text-xs sm:text-sm text-[#4F4032] flex-1">
                                {option.name}
                              </span>
                              <span className="text-xs text-gray-400">
                                ({option.count})
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}

              {availableFilters.length === 0 && !loading && (
                <p className="text-xs sm:text-sm text-[#4F4032]/60 text-center py-3 sm:py-4">
                  No filters available for this selection
                </p>
              )}
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Mobile-Optimized Results Header */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold text-[#4F4032]">
                  {loading ? 'Loading...' : `${products.length} Products`}
                </h2>
                {selectedFilters.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-2">
                    {selectedFilters.map(optionId => {
                      const option = availableFilters.find(f => f.id === optionId)
                      if (!option) return null
                      return (
                        <span
                          key={optionId}
                          className="inline-flex items-center px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-xs font-medium bg-[#6A41A1]/10 text-[#6A41A1]"
                        >
                          {option.name}
                          <button
                            onClick={() => toggleFilter(optionId)}
                            className="ml-1 sm:ml-2 hover:text-[#6A41A1]/70"
                          >
                            <XMarkIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          </button>
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Mobile-Optimized Products Grid */}
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 animate-pulse">
                    <div className="aspect-square bg-gray-200 rounded-t-lg"></div>
                    <div className="p-2 sm:p-4 space-y-2 sm:space-y-3">
                      <div className="h-3 sm:h-4 bg-gray-200 rounded"></div>
                      <div className="h-3 sm:h-4 bg-gray-200 rounded w-2/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <ShoppingBagIcon className="mx-auto h-8 w-8 sm:h-12 sm:w-12 text-gray-400" />
                <h3 className="mt-3 sm:mt-4 text-base sm:text-lg font-medium text-[#4F4032]">No products found</h3>
                <p className="mt-2 text-sm sm:text-base text-[#4F4032]/60 px-4">
                  {selectedFilters.length > 0 || searchTerm 
                    ? 'Try adjusting your filters or search terms'
                    : 'No products available in this category'
                  }
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {products.map((product) => {
                  const stockInfo = getStockUrgencyMessage(product)
                  const priceDisplay = getPriceDisplay(product)
                  const imageUrl = getProductImage(product.featured_image)
                  
                  return (
                    <div key={product.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-300 group">
                      <div className="relative aspect-square">
                        <Image
                          src={imageUrl}
                          alt={product.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
                        />
                        
                        {/* Mobile-Optimized Wishlist Button */}
                        <button
                          onClick={() => addToWishlist(product.id)}
                          className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 p-1 sm:p-2 rounded-full bg-white/80 hover:bg-white shadow-sm transition-all duration-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <HeartIcon className="h-3 w-3 sm:h-5 sm:w-5 text-[#4F4032] hover:text-red-500 transition-colors" />
                        </button>

                        {/* Mobile-Optimized Stock Badge */}
                        <div className={`absolute top-1.5 left-1.5 sm:top-3 sm:left-3 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded text-xs font-medium ${stockInfo.color} ${stockInfo.bgColor}`}>
                          {stockInfo.message}
                        </div>

                        {/* Mobile-Optimized Sale Badge */}
                        {product.compare_at_price && product.compare_at_price > priceDisplay.price && (
                          <div className="absolute bottom-1.5 left-1.5 sm:bottom-3 sm:left-3 bg-red-500 text-white px-1.5 py-0.5 sm:px-2 sm:py-1 rounded text-xs font-bold">
                            SALE
                          </div>
                        )}
                      </div>

                      <div className="p-2 sm:p-4">
                        <div className="flex items-start justify-between mb-1 sm:mb-2">
                          <h3 className="text-xs sm:text-sm font-medium text-[#4F4032] group-hover:text-[#6A41A1] transition-colors line-clamp-2">
                            <Link href={`/products/${product.slug}`}>
                              {product.title}
                            </Link>
                          </h3>
                        </div>

                        {/* Hide description on mobile for space */}
                        {product.short_description && (
                          <p className="hidden sm:block text-xs text-[#4F4032]/60 mb-3 line-clamp-2">
                            {product.short_description}
                          </p>
                        )}

                        <div className="flex items-center justify-between mb-2 sm:mb-3">
                          <div className="flex items-center space-x-1 sm:space-x-2">
                            <span className="text-sm sm:text-lg font-bold text-[#6A41A1]">
                              {priceDisplay.priceText}
                            </span>
                            {product.compare_at_price && product.compare_at_price > priceDisplay.price && (
                              <span className="text-xs sm:text-sm text-gray-400 line-through">
                                ₦{product.compare_at_price.toLocaleString()}
                              </span>
                            )}
                          </div>
                          {/* Hide SKU on mobile for space */}
                          <span className="hidden sm:block text-xs text-[#4F4032]/60">
                            SKU: {product.sku}
                          </span>
                        </div>

                        {/* Mobile-Optimized Product Categories - Show only 1 on mobile */}
                        {product.product_categories && product.product_categories.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2 sm:mb-3">
                            {/* Show only first category on mobile, first 2 on desktop */}
                            <span className="inline-block px-1.5 py-0.5 sm:px-2 sm:py-1 text-xs bg-[#6A41A1]/10 text-[#6A41A1] rounded">
                              {product.product_categories[0].categories.name}
                            </span>
                            {product.product_categories.length > 1 && (
                              <span className="hidden sm:inline-block px-2 py-1 text-xs bg-[#6A41A1]/10 text-[#6A41A1] rounded">
                                {product.product_categories[1].categories.name}
                              </span>
                            )}
                          </div>
                        )}

                        <AddToCartButton
                          product={{
                            id: product.id,
                            title: product.title,
                            price: product.price,
                            image: imageUrl,
                            slug: product.slug,
                            sku: product.sku,
                            inventory_quantity: product.inventory_quantity,
                            track_inventory: product.track_inventory
                          }}
                          className="w-full text-xs sm:text-sm py-1.5 sm:py-2"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

function ProductsPageFallback() {
  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A41A1] mx-auto mb-4"></div>
          <p className="text-[#4F4032]/60">Loading products...</p>
        </div>
      </div>
    </>
  )
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsPageFallback />}>
      <ProductsPageContent />
    </Suspense>
  )
} 