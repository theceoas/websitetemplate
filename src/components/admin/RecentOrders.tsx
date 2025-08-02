import Link from 'next/link'

interface Order {
  id: string
  order_number: string
  email: string
  status: string
  total: number
  created_at: string
}

interface RecentOrdersProps {
  orders: Order[]
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending':
      return 'bg-[#FFD84D]/20 text-[#6A41A1] border-[#FFD84D]/40'
    case 'confirmed':
      return 'bg-blue-50 text-blue-700 border-blue-200'
    case 'processing':
      return 'bg-[#6A41A1]/20 text-[#6A41A1] border-[#6A41A1]/40'
    case 'shipped':
      return 'bg-green-50 text-green-700 border-green-200'
    case 'delivered':
      return 'bg-green-50 text-green-700 border-green-200'
    case 'cancelled':
      return 'bg-red-50 text-red-700 border-red-200'
    default:
      return 'bg-gray-50 text-gray-700 border-gray-200'
  }
}

export default function RecentOrders({ orders }: RecentOrdersProps) {
  return (
    <div className="bg-white/80 backdrop-blur-sm shadow-lg rounded-3xl overflow-hidden">
      <div className="px-8 py-6 border-b border-[#6A41A1]/10">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#6A41A1] rounded-xl">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-[#6A41A1]">Recent Orders</h3>
        </div>
      </div>
      <div className="overflow-hidden">
        {orders.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-[#6A41A1]/10 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-[#6A41A1]/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-[#4F4032]/60 font-medium">No orders yet</p>
            <p className="text-[#4F4032]/40 text-sm mt-1">Orders will appear here once customers start shopping</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#6A41A1]/5">
            {orders.map((order) => (
              <li key={order.id} className="p-6 hover:bg-[#FFD84D]/5 transition-colors duration-300">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="h-12 w-12 bg-gradient-to-br from-[#6A41A1] to-[#8B5CD1] rounded-2xl flex items-center justify-center shadow-lg">
                        <span className="text-sm font-bold text-white">
                          #{order.order_number.slice(-4)}
                        </span>
                      </div>
                    </div>
                    <div className="ml-5">
                      <div className="text-sm font-bold text-[#6A41A1]">
                        {order.order_number}
                      </div>
                      <div className="text-sm text-[#4F4032]/70 mt-1">
                        {order.email}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span
                      className={`inline-flex px-3 py-1 text-xs font-semibold rounded-xl border ${getStatusColor(
                        order.status
                      )}`}
                    >
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                    <div className="text-right">
                      <div className="text-lg font-bold text-[#6A41A1]">
                        ₦{order.total.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {orders.length > 0 && (
          <div className="px-8 py-4 bg-gradient-to-r from-[#6A41A1]/5 to-[#FFD84D]/5">
            <Link
              href="/admin/orders"
              className="inline-flex items-center text-sm font-medium text-[#6A41A1] hover:text-[#FFD84D] transition-colors duration-300"
            >
              View all orders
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