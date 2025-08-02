import { ShoppingBagIcon, UsersIcon, ClipboardDocumentListIcon } from '@heroicons/react/24/outline'

interface DashboardStatsProps {
  totalProducts: number
  totalOrders: number
  totalCustomers: number
}

export default function DashboardStats({
  totalProducts,
  totalOrders,
  totalCustomers,
}: DashboardStatsProps) {
  const stats = [
    {
      name: 'Total Products',
      value: totalProducts,
      icon: ShoppingBagIcon,
      gradient: 'from-[#6A41A1] to-[#8B5CD1]',
      bgColor: 'bg-[#6A41A1]',
    },
    {
      name: 'Total Orders',
      value: totalOrders,
      icon: ClipboardDocumentListIcon,
      gradient: 'from-[#FFD84D] to-[#FFC107]',
      bgColor: 'bg-[#FFD84D]',
    },
    {
      name: 'Total Customers',
      value: totalCustomers,
      icon: UsersIcon,
      gradient: 'from-[#4F4032] to-[#6B5B47]',
      bgColor: 'bg-[#4F4032]',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {stats.map((stat) => (
        <div
          key={stat.name}
          className="bg-white/80 backdrop-blur-sm overflow-hidden shadow-lg rounded-3xl transition-transform duration-300 hover:scale-105"
        >
          <div className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className={`${stat.bgColor} rounded-2xl p-4 shadow-lg`}>
                  <stat.icon className="h-8 w-8 text-white" aria-hidden="true" />
                </div>
              </div>
              <div className="ml-6 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-[#4F4032]/80 truncate">
                    {stat.name}
                  </dt>
                  <dd className="text-3xl font-bold text-[#6A41A1] mt-1">
                    {stat.value.toLocaleString()}
                  </dd>
                </dl>
              </div>
            </div>
            {/* Gradient background decoration */}
            <div className={`absolute inset-0 bg-gradient-to-r ${stat.gradient} opacity-5 rounded-3xl`}></div>
          </div>
        </div>
      ))}
    </div>
  )
} 