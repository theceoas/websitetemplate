import Link from 'next/link'

interface Product {
  id: string
  title: string
  sku: string
  inventory_quantity: number
  low_stock_threshold: number
}

interface LowStockProductsProps {
  products: Product[]
}

export default function LowStockProducts({ products }: LowStockProductsProps) {
  return (
    <div className="bg-white/80 backdrop-blur-sm shadow-lg rounded-3xl overflow-hidden">
      <div className="px-8 py-6 border-b border-[#6A41A1]/10">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#FFD84D] rounded-xl">
            <svg className="w-5 h-5 text-[#6A41A1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-[#6A41A1]">Low Stock Alert</h3>
        </div>
      </div>
      <div className="overflow-hidden">
        {products.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-[#4F4032]/60 font-medium">All products are well-stocked!</p>
            <p className="text-[#4F4032]/40 text-sm mt-1">Your inventory levels look great</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#6A41A1]/5">
            {products.map((product) => (
              <li key={product.id} className="p-6 hover:bg-[#FFD84D]/5 transition-colors duration-300">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0 mr-4">
                    <div className="text-sm font-bold text-[#6A41A1] truncate">
                      {product.title}
                    </div>
                    <div className="text-sm text-[#4F4032]/70 mt-1">
                      SKU: {product.sku}
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <div className={`text-lg font-bold ${
                        product.inventory_quantity === 0 ? 'text-red-600' : 'text-[#FFD84D]'
                      }`}>
                        {product.inventory_quantity} left
                      </div>
                      <div className="text-xs text-[#4F4032]/50">
                        Alert at {product.low_stock_threshold}
                      </div>
                    </div>
                    <div
                      className={`inline-flex px-3 py-1 text-xs font-semibold rounded-xl border ${
                        product.inventory_quantity === 0
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-[#FFD84D]/20 text-[#6A41A1] border-[#FFD84D]/40'
                      }`}
                    >
                      {product.inventory_quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {products.length > 0 && (
          <div className="px-8 py-4 bg-gradient-to-r from-[#FFD84D]/5 to-[#6A41A1]/5">
            <Link
              href="/admin/products"
              className="inline-flex items-center text-sm font-medium text-[#6A41A1] hover:text-[#FFD84D] transition-colors duration-300"
            >
              Manage inventory
              <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        )}
      </div>
    </div>
  )
} 