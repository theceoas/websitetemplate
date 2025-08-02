'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase/client'
import { 
  MagnifyingGlassIcon,
  EyeIcon,
  PencilIcon,
  CheckCircleIcon,
  TruckIcon,
  XCircleIcon,
  FunnelIcon,
  ChevronDownIcon,
  ClockIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline'

interface OrderItem {
  id: string
  product_id: string
  title: string
  variant_title?: string
  sku: string
  quantity: number
  price: number
  total: number
  products?: {
    title: string
    featured_image?: string
  }
}

interface Order {
  id: string
  order_number: string
  user_id?: string
  email: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'
  payment_method?: string
  subtotal: number
  tax_amount: number
  shipping_amount: number
  discount_amount: number
  total: number
  currency: string
  shipping_address: any
  billing_address: any
  tracking_number?: string
  notes?: string
  delivery_method: 'shipping' | 'pickup'
  pickup_date?: string
  pickup_time?: string
  customer_phone?: string
  special_instructions?: string
  created_at: string
  updated_at: string
  order_items: OrderItem[]
}

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-green-100 text-green-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800'
}

const paymentStatusColors = {
  pending: 'bg-yellow-100 text-yellow-800',
  paid: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800'
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [selectedOrders, setSelectedOrders] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [groupByStatus, setGroupByStatus] = useState(false)
  const [totalStats, setTotalStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    todayOrders: 0
  })

  useEffect(() => {
    fetchOrders()
    fetchStats()
  }, [])

  const fetchOrders = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            products (
              title,
              featured_image
            )
          )
        `)
        .order('created_at', { ascending: false })

      const { data, error } = await query

      if (error) throw error
      setOrders(data || [])
    } catch (error) {
      console.error('Error fetching orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      // Get all orders
      const { data: allOrders } = await supabase
        .from('orders')
        .select('status, total, created_at')

      if (allOrders) {
        const today = new Date().toISOString().split('T')[0]
        const todayOrders = allOrders.filter(order => 
          order.created_at.split('T')[0] === today
        )

        setTotalStats({
          totalOrders: allOrders.length,
          totalRevenue: allOrders.reduce((sum, order) => sum + order.total, 0),
          pendingOrders: allOrders.filter(order => order.status === 'pending').length,
          todayOrders: todayOrders.length
        })
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update order status')
      }

      setOrders(prev => prev.map(order => 
        order.id === orderId ? { ...order, status } : order
      ))
    } catch (error) {
      console.error('Error updating order status:', error)
    }
  }

  const updatePaymentStatus = async (orderId: string, paymentStatus: string) => {
    try {
      console.log('🔄 Updating payment status for order:', orderId, 'to:', paymentStatus)
      
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          payment_status: paymentStatus,
          // If marking as paid and order is still pending, also confirm it
          status: paymentStatus === 'paid' ? 'confirmed' : undefined
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update payment status')
      }

      const updatedOrder = await response.json()
      console.log('✅ Payment status updated successfully:', updatedOrder)

      setOrders(prev => prev.map(order => 
        order.id === orderId ? { 
          ...order, 
          payment_status: paymentStatus,
          status: paymentStatus === 'paid' && order.status === 'pending' ? 'confirmed' : order.status
        } : order
      ))
      
      // Refresh stats
      fetchStats()
    } catch (error) {
      console.error('💥 Error updating payment status:', error)
    }
  }

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.order_items.some(item => 
        item.title.toLowerCase().includes(searchTerm.toLowerCase())
      )

    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const matchesPayment = paymentFilter === 'all' || order.payment_status === paymentFilter

    return matchesSearch && matchesStatus && matchesPayment
  })

  // Group orders by status if groupByStatus is enabled
  const groupedOrders = groupByStatus 
    ? filteredOrders.reduce((groups, order) => {
        const status = order.status
        if (!groups[status]) {
          groups[status] = []
        }
        groups[status].push(order)
        return groups
      }, {} as Record<string, Order[]>)
    : { all: filteredOrders }

  // Sort groups by status priority
  const statusOrder = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']
  const sortedGroupKeys = groupByStatus 
    ? Object.keys(groupedOrders).sort((a, b) => statusOrder.indexOf(a) - statusOrder.indexOf(b))
    : ['all']

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrders(prev => 
      prev.includes(orderId) 
        ? prev.filter(id => id !== orderId)
        : [...prev, orderId]
    )
  }

  const selectAllOrders = () => {
    setSelectedOrders(
      selectedOrders.length === filteredOrders.length 
        ? [] 
        : filteredOrders.map(order => order.id)
    )
  }

  const bulkUpdateStatus = async (status: string) => {
    if (selectedOrders.length === 0) return

    try {
      // Update each order individually to ensure proper inventory management
      const updatePromises = selectedOrders.map(orderId => 
        fetch(`/api/orders/${orderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status })
        })
      )

      const results = await Promise.all(updatePromises)
      
      // Check if any updates failed
      const failedUpdates = results.filter(result => !result.ok)
      if (failedUpdates.length > 0) {
        console.error('Some bulk updates failed:', failedUpdates.length)
      }

      // Update local state
      setOrders(orders.map(order => 
        selectedOrders.includes(order.id) ? { ...order, status } : order
      ))

      setSelectedOrders([])
      fetchStats()
    } catch (error) {
      console.error('Error bulk updating orders:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-[#6A41A1]">Order Management</h1>
        <div className="flex items-center space-x-4">
          <Link
            href="/admin/orders/export"
            className="bg-white border border-[#6A41A1] text-[#6A41A1] px-4 py-2 rounded-lg hover:bg-[#6A41A1]/5 transition-colors"
          >
            Export Orders
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Orders</p>
              <p className="text-3xl font-bold text-[#6A41A1]">{totalStats.totalOrders}</p>
            </div>
            <div className="w-12 h-12 bg-[#6A41A1]/10 rounded-lg flex items-center justify-center">
              <CurrencyDollarIcon className="w-6 h-6 text-[#6A41A1]" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-3xl font-bold text-green-600">₦{totalStats.totalRevenue.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CurrencyDollarIcon className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending Orders</p>
              <p className="text-3xl font-bold text-yellow-600">{totalStats.pendingOrders}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <ClockIcon className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Today's Orders</p>
              <p className="text-3xl font-bold text-blue-600">{totalStats.todayOrders}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <TruckIcon className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="lg:hidden flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <FunnelIcon className="w-5 h-5 mr-2" />
            Filters
          </button>

          {/* Desktop Filters */}
          <div className="hidden lg:flex items-center space-x-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              <option value="all">All Payments</option>
              <option value="pending">Payment Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>

            <button
              onClick={() => setGroupByStatus(!groupByStatus)}
              className={`px-4 py-2 border rounded-lg transition-colors ${
                groupByStatus 
                  ? 'bg-[#6A41A1] text-white border-[#6A41A1]' 
                  : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              {groupByStatus ? '📋 List View' : '📊 Group by Status'}
            </button>
          </div>
        </div>

        {/* Mobile Filters */}
        {showFilters && (
          <div className="lg:hidden mt-4 pt-4 border-t border-gray-200 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
              >
                <option value="all">All Payments</option>
                <option value="pending">Payment Pending</option>
                <option value="paid">Paid</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            
            <button
              onClick={() => setGroupByStatus(!groupByStatus)}
              className={`w-full px-4 py-2 border rounded-lg transition-colors ${
                groupByStatus 
                  ? 'bg-[#6A41A1] text-white border-[#6A41A1]' 
                  : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              {groupByStatus ? '📋 List View' : '📊 Group by Status'}
            </button>
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedOrders.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-blue-800">
              {selectedOrders.length} order{selectedOrders.length !== 1 ? 's' : ''} selected
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => bulkUpdateStatus('confirmed')}
                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
              >
                Mark Confirmed
              </button>
              <button
                onClick={() => bulkUpdateStatus('processing')}
                className="px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700"
              >
                Mark Processing
              </button>
              <button
                onClick={() => bulkUpdateStatus('shipped')}
                className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
              >
                Mark Shipped
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A41A1] mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-8 text-center">
            <CurrencyDollarIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
            <p className="text-gray-600">
              {searchTerm || statusFilter !== 'all' || paymentFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Orders will appear here as customers make purchases'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed">
              <colgroup>
                <col style={{width: '40px'}} />
                <col style={{width: '120px'}} />
                <col style={{width: '180px'}} />
                <col style={{width: '100px'}} />
                <col style={{width: '80px'}} />
                <col style={{width: '140px'}} />
                <col style={{width: '120px'}} />
                <col style={{width: '100px'}} />
                <col style={{width: '100px'}} />
                <col style={{width: '80px'}} />
              </colgroup>
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-2 py-2 text-left">
                    <input
                      type="checkbox"
                      checked={selectedOrders.length === filteredOrders.length}
                      onChange={selectAllOrders}
                      className="rounded border-gray-300 text-[#6A41A1] focus:ring-[#6A41A1]"
                    />
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Order</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Customer</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Delivery</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Items</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Status</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Payment</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Total</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Date</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedGroupKeys.map((groupKey) => (
                  groupedOrders[groupKey].map((order, index) => (
                    <React.Fragment key={order.id}>
                      {groupByStatus && index === 0 && (
                        <tr className="bg-gray-100">
                          <td colSpan={10} className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wide">
                            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${statusColors[groupKey as keyof typeof statusColors]}`}>
                              {groupKey.charAt(0).toUpperCase() + groupKey.slice(1)} ({groupedOrders[groupKey].length})
                            </span>
                          </td>
                        </tr>
                      )}
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-2 py-2">
                      <input
                        type="checkbox"
                        checked={selectedOrders.includes(order.id)}
                        onChange={() => toggleOrderSelection(order.id)}
                        className="rounded border-gray-300 text-[#6A41A1] focus:ring-[#6A41A1]"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-xs font-medium text-[#6A41A1] hover:underline truncate block"
                        title={order.order_number}
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <div className="truncate">
                        <p className="text-xs font-medium text-gray-900 truncate" title={order.email}>
                          {order.email}
                        </p>
                        <p className="text-xs text-gray-600 truncate">
                          {order.shipping_address?.first_name} {order.shipping_address?.last_name}
                        </p>
                        {order.customer_phone && (
                          <p className="text-xs text-gray-500 truncate">{order.customer_phone}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex px-1 py-0.5 text-xs font-medium rounded ${
                        order.delivery_method === 'pickup' 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {order.delivery_method === 'pickup' ? '📦' : '🚚'}
                      </span>
                      {order.delivery_method === 'pickup' && order.pickup_date && (
                        <div className="text-xs text-gray-600 mt-0.5 truncate">
                          {new Date(order.pickup_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-xs text-gray-900 font-medium">
                        {order.order_items.length}
                      </div>
                      <div className="text-xs text-gray-600 truncate" title={order.order_items.map(item => item.title).join(', ')}>
                        {order.order_items[0]?.title}
                        {order.order_items.length > 1 && ` +${order.order_items.length - 1}`}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={order.status}
                        onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                        className={`inline-flex px-1 py-0.5 text-xs font-medium rounded-full border-0 cursor-pointer focus:ring-2 focus:ring-[#6A41A1] ${statusColors[order.status]}`}
                        style={{ appearance: 'none', backgroundImage: 'none' }}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex px-1 py-0.5 text-xs font-medium rounded-full ${paymentStatusColors[order.payment_status]}`}>
                        {order.payment_status.charAt(0).toUpperCase() + order.payment_status.slice(1)}
                      </span>
                      {order.payment_method && (
                        <div className="text-xs text-gray-600 mt-0.5 truncate">
                          {order.payment_method}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-xs font-medium text-gray-900">
                        ₦{order.total.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-xs text-gray-900">
                        {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                      <div className="text-xs text-gray-600">
                        {new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center space-x-1">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-[#6A41A1] hover:text-[#6A41A1]/80"
                          title="View"
                        >
                          <EyeIcon className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/admin/orders/${order.id}/edit`}
                          className="text-gray-600 hover:text-gray-800"
                          title="Edit"
                        >
                          <PencilIcon className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                    </React.Fragment>
                  ))
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
} 