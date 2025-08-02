import { createClient } from '@/lib/supabase/server'
import DashboardStats from '@/components/admin/DashboardStats'
import RecentOrders from '@/components/admin/RecentOrders'
import LowStockProducts from '@/components/admin/LowStockProducts'

export default async function AdminDashboard() {
  const supabase = await createClient()

  // Get dashboard statistics
  const [
    { count: totalProducts },
    { count: totalOrders },
    { count: totalCustomers },
    { data: recentOrders },
    { data: lowStockProducts }
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer'),
    supabase
      .from('orders')
      .select('id, order_number, email, status, total, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('products')
      .select('id, title, sku, inventory_quantity, low_stock_threshold')
      .lte('inventory_quantity', 10)
      .order('inventory_quantity', { ascending: true })
      .limit(5)
  ])

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[#6A41A1] rounded-2xl shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-[#6A41A1]">Bedz&Buttunz Dashboard</h1>
            <p className="text-[#4F4032]/80 text-lg mt-1">Manage your beautiful bedding business</p>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <DashboardStats 
        totalProducts={totalProducts || 0}
        totalOrders={totalOrders || 0}
        totalCustomers={totalCustomers || 0}
      />

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <RecentOrders orders={recentOrders || []} />
        <LowStockProducts products={lowStockProducts || []} />
      </div>
    </div>
  )
} 