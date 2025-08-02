import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { PlusIcon, PencilIcon, EyeIcon, TagIcon } from '@heroicons/react/24/outline'
import DeleteCategoryButton from '@/components/admin/DeleteCategoryButton'

export default async function AdminCategoriesPage() {
  const supabase = await createClient()
  
  // Optimize: Get categories and filters in parallel with minimal data
  const [categoriesResult, filtersResult] = await Promise.all([
    supabase
    .from('categories')
    .select(`
        id,
        name,
        slug,
        description,
        image_url,
        is_active,
        sort_order,
      product_categories (count)
    `)
      .order('sort_order', { ascending: true }),
    
    supabase
      .from('category_filters')
      .select('id, name, color, is_active')
      .eq('is_active', true)
      .order('sort_order')
      .limit(20) // Limit for faster loading
  ])

  const { data: categories, error } = categoriesResult
  const { data: categoryFilters, error: filtersError } = filtersResult

  if (error) {
    console.error('Error fetching categories:', error)
  }

  if (filtersError) {
    console.error('Error fetching category filters:', filtersError)
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#6A41A1]">Categories</h1>
          <p className="text-[#4F4032]/80 mt-1">Organize your products into categories</p>
        </div>
        <div className="flex items-center space-x-4">
          <Link
            href="/admin/categories/filters"
            className="inline-flex items-center px-4 py-2 bg-[#FFD84D] text-[#4F4032] rounded-xl hover:bg-[#FFD84D]/90 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <TagIcon className="h-5 w-5 mr-2" />
            Manage Filters
          </Link>
        <Link
          href="/admin/categories/new"
          className="inline-flex items-center px-6 py-3 bg-[#6A41A1] text-white rounded-2xl hover:bg-[#6A41A1]/90 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Category
        </Link>
        </div>
      </div>

      {/* Category Filters Section */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-[#6A41A1]">Category Filters</h2>
          <span className="text-sm text-[#4F4032]/60">
            {categoryFilters?.length || 0} filters available
          </span>
        </div>
        
        {categoryFilters && categoryFilters.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {categoryFilters.map((filter) => (
              <span 
                key={filter.id}
                className="inline-flex items-center px-3 py-1 bg-[#6A41A1]/10 text-[#6A41A1] rounded-full text-sm font-medium"
              >
                <TagIcon className="h-3 w-3 mr-1" />
                {filter.name}
              </span>
            ))}
          </div>
        ) : (
          <div className="text-center py-4">
            <TagIcon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-[#4F4032]/60 text-sm">No filters created yet</p>
            <Link
              href="/admin/categories/filters"
              className="text-[#6A41A1] hover:underline text-sm mt-1 inline-block"
            >
              Create your first filter
            </Link>
          </div>
        )}
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories?.map((category) => (
          <div 
            key={category.id} 
            className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 hover:scale-105"
          >
            {/* Category Image */}
            <div className="h-32 bg-gradient-to-br from-[#6A41A1]/20 to-[#FFD84D]/20 rounded-xl mb-4 overflow-hidden">
              {category.image_url ? (
                <img 
                  src={category.image_url} 
                  alt={category.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-[#6A41A1]/40 text-sm font-medium">No Image</span>
                </div>
              )}
            </div>

            {/* Category Details */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#4F4032]">{category.name}</h3>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                  category.is_active
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {category.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <p className="text-sm text-[#4F4032]/60">/{category.slug}</p>
              
              {category.description && (
                <p className="text-sm text-[#4F4032]/80 line-clamp-2">{category.description}</p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-sm text-[#4F4032]/60">
                  {Array.isArray(category.product_categories) 
                    ? category.product_categories.length 
                    : 0} products
                </span>
                
                <div className="flex items-center space-x-2">
                  <Link
                    href={`/products?category=${category.slug}`}
                    className="text-[#4F4032]/60 hover:text-[#6A41A1] transition-colors p-1"
                    title="View Category"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </Link>
                  <Link
                    href={`/admin/categories/${category.id}/edit`}
                    className="text-[#4F4032]/60 hover:text-[#6A41A1] transition-colors p-1"
                    title="Edit Category"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </Link>
                  <DeleteCategoryButton categoryId={category.id} categoryName={category.name} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {(!categories || categories.length === 0) && (
        <div className="text-center py-16">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-12">
            <div className="text-[#4F4032]/60 text-lg mb-2">No categories found</div>
            <p className="text-[#4F4032]/40 mb-6">Start organizing your products by creating categories</p>
            <Link
              href="/admin/categories/new"
              className="inline-flex items-center px-6 py-3 bg-[#6A41A1] text-white rounded-2xl hover:bg-[#6A41A1]/90 transition-all duration-300 shadow-lg"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Create First Category
            </Link>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Category Management Tips</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[#4F4032]/80">
          <div>
            <h4 className="font-medium text-[#4F4032] mb-2">Organization</h4>
            <ul className="space-y-1">
              <li>• Use descriptive category names</li>
              <li>• Keep category names short and clear</li>
              <li>• Use SEO-friendly slugs</li>
              <li>• Create filters to further organize products</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-[#4F4032] mb-2">Navigation</h4>
            <ul className="space-y-1">
              <li>• Active categories appear in navigation</li>
              <li>• Sort order determines menu position</li>
              <li>• Add images for better visual appeal</li>
              <li>• Assign filters to help customers find products</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
} 