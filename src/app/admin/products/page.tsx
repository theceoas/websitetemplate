import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { PlusIcon, PencilIcon, TrashIcon, EyeIcon } from '@heroicons/react/24/outline'
import DeleteProductButton from '@/components/admin/DeleteProductButton'

export default async function AdminProductsPage() {
  const supabase = await createClient()
  
  // Include variant data for accurate inventory display
  const { data: products, error } = await supabase
    .from('products')
    .select(`
      id,
      title,
      slug,
      sku,
      price,
      compare_at_price,
      inventory_quantity,
      low_stock_threshold,
      featured_image,
      is_active,
      track_inventory,
      created_at,
      product_categories (
        categories (
          id,
          name,
          slug
        )
      ),
      product_collections (
        collections (
          id,
          name,
          slug,
          is_featured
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
        is_active
      )
    `)
    .order('created_at', { ascending: false })
    .limit(50) // Limit for faster loading

  if (error) {
    console.error('Error fetching products:', error)
  }

  return (
    <div className="space-y-8">
      {/* Show error if query failed */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-2 text-red-800">❌ Products Loading Error</h2>
          <p className="text-red-700 font-mono text-sm">{error.message}</p>
          <div className="mt-4 text-sm text-red-600">
            <p><strong>Most likely cause:</strong> RLS permissions issue</p>
            <p><strong>Fix:</strong> Run <code className="bg-red-100 px-2 py-1 rounded">UPDATE profiles SET role = 'admin' WHERE email = 'your-email@example.com'</code> in Supabase SQL Editor</p>
          </div>
        </div>
      )}
      
      <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#6A41A1]">Products</h1>
          <p className="text-[#4F4032]/80 mt-1">Manage your product catalog</p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center px-6 py-3 bg-[#6A41A1] text-white rounded-2xl hover:bg-[#6A41A1]/90 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Product
        </Link>
      </div>

      {/* Products Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#6A41A1]/10">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[#6A41A1]">Product</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[#6A41A1]">SKU</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[#6A41A1]">Price</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[#6A41A1]">Stock</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[#6A41A1]">Categories</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[#6A41A1]">Collections</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[#6A41A1]">Status</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-[#6A41A1]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {products?.map((product) => (
                <tr key={product.id} className="hover:bg-[#FFD84D]/5 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="h-12 w-12 bg-gray-200 rounded-lg mr-4 overflow-hidden">
                        {product.featured_image ? (
                          <img 
                            src={product.featured_image} 
                            alt={product.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full bg-gradient-to-br from-[#6A41A1]/20 to-[#FFD84D]/20"></div>
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-[#4F4032]">{product.title}</div>
                        <div className="text-sm text-[#4F4032]/60">{product.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-[#4F4032]">{product.sku}</td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-[#4F4032]">
                      ₦{product.price.toLocaleString()}
                    </div>
                    {product.compare_at_price && (
                      <div className="text-xs text-[#4F4032]/60 line-through">
                        ₦{product.compare_at_price.toLocaleString()}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {(() => {
                      // Calculate total inventory (product level or sum of variants)
                      const totalInventory = product.product_variants && product.product_variants.length > 0
                        ? product.product_variants
                            .filter((variant: any) => variant.is_active)
                            .reduce((sum: number, variant: any) => sum + variant.inventory_quantity, 0)
                        : product.inventory_quantity;
                      
                      const hasVariants = product.product_variants && product.product_variants.length > 0;
                      
                      return (
                        <div className="space-y-1">
                          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            totalInventory <= product.low_stock_threshold
                              ? 'bg-red-100 text-red-800'
                              : totalInventory <= product.low_stock_threshold * 2
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {totalInventory} units
                          </span>
                          {hasVariants && (
                            <div className="text-xs text-gray-500">
                              {product.product_variants.filter((v: any) => v.is_active).length} variants
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {product.product_categories?.map((pc: any, index: number) => (
                        <span 
                          key={index}
                          className="inline-flex px-2 py-1 text-xs font-medium bg-[#6A41A1]/10 text-[#6A41A1] rounded-full"
                        >
                          {pc.categories.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {product.product_collections?.length > 0 ? (
                        product.product_collections.map((pc: any, index: number) => (
                          <span 
                            key={index}
                            className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
                              pc.collections.is_featured 
                                ? 'bg-[#FFD84D]/20 text-[#6A41A1] border border-[#FFD84D]/40' 
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {pc.collections.is_featured && <span className="mr-1">✨</span>}
                            {pc.collections.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#4F4032]/40 italic">No collections</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      product.is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {product.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center space-x-2">
                      <Link
                        href={`/products/${product.slug}`}
                        className="text-[#4F4032]/60 hover:text-[#6A41A1] transition-colors"
                        title="View Product"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </Link>
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        className="text-[#4F4032]/60 hover:text-[#6A41A1] transition-colors"
                        title="Edit Product"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </Link>
                      <DeleteProductButton productId={product.id} productTitle={product.title} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {(!products || products.length === 0) && (
          <div className="text-center py-16">
            <div className="text-[#4F4032]/60 text-lg">No products found</div>
            <p className="text-[#4F4032]/40 mt-2">Start by adding your first product</p>
            <Link
              href="/admin/products/new"
              className="inline-flex items-center px-6 py-3 bg-[#6A41A1] text-white rounded-2xl hover:bg-[#6A41A1]/90 transition-all duration-300 shadow-lg mt-4"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Add Product
            </Link>
          </div>
        )}
      </div>
      </div>
    </div>
  )
} 