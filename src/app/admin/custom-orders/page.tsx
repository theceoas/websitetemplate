'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils/formatPrice'
import { 
  SparklesIcon,
  EyeIcon,
  PencilIcon,
  PhotoIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  CurrencyDollarIcon,
  UserIcon,
  PhoneIcon,
  EnvelopeIcon,
  CalendarIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline'

interface CustomOrder {
  id: string
  order_number: string
  customer_name: string
  customer_email: string
  customer_phone?: string
  product_type: string
  description: string
  budget_range?: string
  timeline?: string
  special_requirements?: string
  reference_images?: string[]
  status: string
  priority: string
  ai_analysis?: any
  ai_generated_quote?: number
  ai_confidence_score?: number
  admin_notes?: string
  admin_response?: string
  quoted_price?: number
  estimated_delivery_date?: string
  assigned_to?: string
  internal_notes?: string
  created_at: string
  updated_at: string
  reviewed_at?: string
  completed_at?: string
}

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  reviewing: 'bg-blue-100 text-blue-800 border-blue-200',
  quoted: 'bg-purple-100 text-purple-800 border-purple-200',
  approved: 'bg-green-100 text-green-800 border-green-200',
  in_production: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200'
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-100 text-blue-600',
  high: 'bg-orange-100 text-orange-600',
  urgent: 'bg-red-100 text-red-600'
}

export default function CustomOrdersPage() {
  const [orders, setOrders] = useState<CustomOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<CustomOrder | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    fetchCustomOrders()
  }, [statusFilter, priorityFilter])

  const fetchCustomOrders = async () => {
    try {
      let query = supabase
        .from('custom_orders')
        .select('*')
        .order('created_at', { ascending: false })

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }

      if (priorityFilter !== 'all') {
        query = query.eq('priority', priorityFilter)
      }

      const { data, error } = await query

      if (error) throw error
      setOrders(data || [])
    } catch (error) {
      console.error('Error fetching custom orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    setUpdating(orderId)
    try {
      const { error } = await supabase
        .from('custom_orders')
        .update({ 
          status,
          reviewed_at: status === 'reviewing' ? new Date().toISOString() : undefined,
          completed_at: status === 'completed' ? new Date().toISOString() : undefined
        })
        .eq('id', orderId)

      if (error) throw error

      // Update local state
      setOrders(orders.map(order => 
        order.id === orderId 
          ? { ...order, status }
          : order
      ))

      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status })
      }
    } catch (error) {
      console.error('Error updating order status:', error)
    } finally {
      setUpdating(null)
    }
  }

  const updateOrderPriority = async (orderId: string, priority: string) => {
    setUpdating(orderId)
    try {
      const { error } = await supabase
        .from('custom_orders')
        .update({ priority })
        .eq('id', orderId)

      if (error) throw error

      setOrders(orders.map(order => 
        order.id === orderId 
          ? { ...order, priority }
          : order
      ))

      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, priority })
      }
    } catch (error) {
      console.error('Error updating order priority:', error)
    } finally {
      setUpdating(null)
    }
  }



  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <ClockIcon className="w-4 h-4" />
      case 'reviewing': return <EyeIcon className="w-4 h-4" />
      case 'quoted': return <CurrencyDollarIcon className="w-4 h-4" />
      case 'approved': return <CheckCircleIcon className="w-4 h-4" />
      case 'completed': return <CheckCircleIcon className="w-4 h-4" />
      case 'cancelled': return <XCircleIcon className="w-4 h-4" />
      default: return <SparklesIcon className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-2 border-[#6A41A1] border-t-transparent rounded-full animate-spin"></div>
        <span className="ml-3 text-[#6A41A1]">Loading custom orders...</span>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#6A41A1] flex items-center">
            <SparklesIcon className="h-8 w-8 mr-3" />
            Custom Orders
          </h1>
          <p className="text-[#4F4032]/80 mt-1">Manage customer custom order requests and AI analysis</p>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-[#4F4032]/60">
            {orders.length} total orders
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-6">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewing">Reviewing</option>
              <option value="quoted">Quoted</option>
              <option value="approved">Approved</option>
              <option value="in_production">In Production</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            >
              <option value="all">All Priorities</option>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders Grid */}
      {orders.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg hover:shadow-xl transition-all duration-300 p-6 cursor-pointer hover:scale-105"
              onClick={() => setSelectedOrder(order)}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-[#4F4032] text-lg">{order.order_number}</h3>
                  <p className="text-sm text-[#4F4032]/60">{order.product_type}</p>
                </div>
                <div className="flex flex-col items-end space-y-2">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${statusColors[order.status as keyof typeof statusColors]}`}>
                    {getStatusIcon(order.status)}
                    <span className="ml-1 capitalize">{order.status.replace('_', ' ')}</span>
                  </span>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${priorityColors[order.priority as keyof typeof priorityColors]}`}>
                    {order.priority.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Customer Info */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-[#4F4032]/80">
                  <UserIcon className="w-4 h-4 mr-2" />
                  {order.customer_name}
                </div>
                <div className="flex items-center text-sm text-[#4F4032]/80">
                  <EnvelopeIcon className="w-4 h-4 mr-2" />
                  {order.customer_email}
                </div>
                {order.customer_phone && (
                  <div className="flex items-center text-sm text-[#4F4032]/80">
                    <PhoneIcon className="w-4 h-4 mr-2" />
                    {order.customer_phone}
                  </div>
                )}
              </div>

              {/* Description */}
              <p className="text-sm text-[#4F4032] mb-4 line-clamp-3">
                {order.description}
              </p>

              {/* Details */}
              <div className="space-y-2 mb-4">
                {order.budget_range && (
                  <div className="text-sm">
                    <span className="text-[#4F4032]/60">Budget: </span>
                    <span className="text-[#6A41A1] font-medium">{order.budget_range}</span>
                  </div>
                )}
                {order.timeline && (
                  <div className="text-sm">
                    <span className="text-[#4F4032]/60">Timeline: </span>
                    <span className="text-[#4F4032]">{order.timeline}</span>
                  </div>
                )}
              </div>

              {/* Reference Images */}
              {order.reference_images && order.reference_images.length > 0 && (
                <div className="flex items-center mb-4">
                  <PhotoIcon className="w-4 h-4 mr-2 text-[#4F4032]/60" />
                  <span className="text-sm text-[#4F4032]/60">
                    {order.reference_images.length} reference image{order.reference_images.length !== 1 ? 's' : ''}
                  </span>
                </div>
              )}

              {/* AI Analysis */}
              {order.ai_analysis && (
                <div className="bg-gradient-to-r from-[#6A41A1]/5 to-[#FFD84D]/5 rounded-xl p-3 mb-4">
                  <div className="flex items-center mb-2">
                    <SparklesIcon className="w-4 h-4 mr-2 text-[#6A41A1]" />
                    <span className="text-sm font-medium text-[#6A41A1]">AI Analysis Available</span>
                  </div>
                  {order.ai_confidence_score && (
                    <div className="text-xs text-[#4F4032]/60">
                      Confidence: {(order.ai_confidence_score * 100).toFixed(0)}%
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="flex space-x-2">
                  <select
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                    disabled={updating === order.id}
                    className="text-xs px-2 py-1 border border-gray-200 rounded focus:ring-1 focus:ring-[#6A41A1] focus:border-transparent"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="pending">Pending</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="quoted">Quoted</option>
                    <option value="approved">Approved</option>
                    <option value="in_production">In Production</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  
                  <select
                    value={order.priority}
                    onChange={(e) => updateOrderPriority(order.id, e.target.value)}
                    disabled={updating === order.id}
                    className="text-xs px-2 py-1 border border-gray-200 rounded focus:ring-1 focus:ring-[#6A41A1] focus:border-transparent"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                
                <div className="text-xs text-[#4F4032]/60">
                  {formatDate(order.created_at)}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-12 shadow-lg max-w-md mx-auto">
            <SparklesIcon className="w-16 h-16 text-[#6A41A1]/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[#6A41A1] mb-2">No Custom Orders</h3>
            <p className="text-[#4F4032]/60">
              {statusFilter !== 'all' || priorityFilter !== 'all'
                ? 'No orders match your current filters.'
                : 'No custom order requests have been submitted yet.'}
            </p>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              {/* Modal Header */}
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-[#6A41A1] flex items-center">
                    <SparklesIcon className="w-6 h-6 mr-2" />
                    {selectedOrder.order_number}
                  </h2>
                  <p className="text-[#4F4032]/60">{selectedOrder.product_type}</p>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-[#4F4032]/60 hover:text-[#4F4032] transition-colors"
                >
                  <XCircleIcon className="w-6 h-6" />
                </button>
              </div>

              {/* Customer Information */}
              <div className="bg-gray-50 rounded-2xl p-6 mb-6">
                <h3 className="font-semibold text-[#4F4032] mb-4 flex items-center">
                  <UserIcon className="w-5 h-5 mr-2" />
                  Customer Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-[#4F4032]/60">Name</label>
                    <p className="font-medium text-[#4F4032]">{selectedOrder.customer_name}</p>
                  </div>
                  <div>
                    <label className="text-sm text-[#4F4032]/60">Email</label>
                    <p className="font-medium text-[#4F4032]">{selectedOrder.customer_email}</p>
                  </div>
                  {selectedOrder.customer_phone && (
                    <div>
                      <label className="text-sm text-[#4F4032]/60">Phone</label>
                      <p className="font-medium text-[#4F4032]">{selectedOrder.customer_phone}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Details */}
              <div className="bg-gray-50 rounded-2xl p-6 mb-6">
                <h3 className="font-semibold text-[#4F4032] mb-4 flex items-center">
                  <ChatBubbleLeftRightIcon className="w-5 h-5 mr-2" />
                  Order Details
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-[#4F4032]/60">Description</label>
                    <p className="text-[#4F4032] whitespace-pre-wrap">{selectedOrder.description}</p>
                  </div>
                  {selectedOrder.special_requirements && (
                    <div>
                      <label className="text-sm text-[#4F4032]/60">Special Requirements</label>
                      <p className="text-[#4F4032] whitespace-pre-wrap">{selectedOrder.special_requirements}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedOrder.budget_range && (
                      <div>
                        <label className="text-sm text-[#4F4032]/60">Budget Range</label>
                        <p className="font-medium text-[#6A41A1]">{selectedOrder.budget_range}</p>
                      </div>
                    )}
                    {selectedOrder.timeline && (
                      <div>
                        <label className="text-sm text-[#4F4032]/60">Timeline</label>
                        <p className="font-medium text-[#4F4032]">{selectedOrder.timeline}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Reference Images */}
              {selectedOrder.reference_images && selectedOrder.reference_images.length > 0 && (
                <div className="bg-gray-50 rounded-2xl p-6 mb-6">
                  <h3 className="font-semibold text-[#4F4032] mb-4 flex items-center">
                    <PhotoIcon className="w-5 h-5 mr-2" />
                    Reference Images ({selectedOrder.reference_images.length})
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {selectedOrder.reference_images.map((imageUrl, index) => (
                      <div key={index} className="relative group">
                        <img 
                          src={imageUrl} 
                          alt={`Reference ${index + 1}`}
                          className="w-full h-32 object-cover rounded-xl cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => window.open(imageUrl, '_blank')}
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                          <EyeIcon className="w-6 h-6 text-white" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Analysis */}
              {selectedOrder.ai_analysis && (
                <div className="bg-gradient-to-r from-[#6A41A1]/5 to-[#FFD84D]/5 rounded-2xl p-6 mb-6">
                  <h3 className="font-semibold text-[#6A41A1] mb-4 flex items-center">
                    <SparklesIcon className="w-5 h-5 mr-2" />
                    AI Analysis
                  </h3>
                  <div className="space-y-4">
                    <pre className="text-sm text-[#4F4032] whitespace-pre-wrap font-mono bg-white/50 p-4 rounded-xl">
                      {JSON.stringify(selectedOrder.ai_analysis, null, 2)}
                    </pre>
                    {selectedOrder.ai_confidence_score && (
                      <div className="flex items-center">
                        <span className="text-sm text-[#4F4032]/60 mr-2">Confidence Score:</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                          <div 
                            className="bg-[#6A41A1] h-2 rounded-full"
                            style={{ width: `${selectedOrder.ai_confidence_score * 100}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium text-[#6A41A1]">
                          {(selectedOrder.ai_confidence_score * 100).toFixed(0)}%
                        </span>
                      </div>
                    )}
                    {selectedOrder.ai_generated_quote && (
                      <div>
                        <span className="text-sm text-[#4F4032]/60">AI Generated Quote: </span>
                        <span className="font-semibold text-[#6A41A1]">
                          {formatPrice(selectedOrder.ai_generated_quote)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Timestamps */}
              <div className="bg-gray-50 rounded-2xl p-6">
                <h3 className="font-semibold text-[#4F4032] mb-4 flex items-center">
                  <CalendarIcon className="w-5 h-5 mr-2" />
                  Timeline
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-[#4F4032]/60">Created</label>
                    <p className="font-medium text-[#4F4032]">{formatDate(selectedOrder.created_at)}</p>
                  </div>
                  <div>
                    <label className="text-[#4F4032]/60">Last Updated</label>
                    <p className="font-medium text-[#4F4032]">{formatDate(selectedOrder.updated_at)}</p>
                  </div>
                  {selectedOrder.reviewed_at && (
                    <div>
                      <label className="text-[#4F4032]/60">Reviewed</label>
                      <p className="font-medium text-[#4F4032]">{formatDate(selectedOrder.reviewed_at)}</p>
                    </div>
                  )}
                  {selectedOrder.completed_at && (
                    <div>
                      <label className="text-[#4F4032]/60">Completed</label>
                      <p className="font-medium text-[#4F4032]">{formatDate(selectedOrder.completed_at)}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
} 