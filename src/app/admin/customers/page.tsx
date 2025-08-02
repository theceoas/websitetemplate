'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { supabase } from '@/lib/supabase/client'
import SyncCustomersButton from './sync-button'
import { 
  MagnifyingGlassIcon,
  EyeIcon,
  PencilIcon,
  UserPlusIcon,
  FunnelIcon,
  ArrowDownTrayIcon,
  EnvelopeIcon,
  UserIcon,
  ShieldCheckIcon,
  CurrencyDollarIcon,
  ClockIcon,
  TagIcon,
  StarIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'

interface Customer {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  role: 'customer' | 'admin'
  phone?: string
  created_at: string
  updated_at: string
  email_verified?: boolean
  is_active?: boolean
  marketing_consent?: boolean
  last_login?: string
  // Computed fields
  total_orders: number
  total_spent: number
  last_order_date?: string
  favorite_categories: string[]
  customer_segment: 'vip' | 'new' | 'inactive' | 'regular'
}

interface CustomerStats {
  totalCustomers: number
  newCustomers: number
  vipCustomers: number
  inactiveCustomers: number
  totalRevenue: number
  averageOrderValue: number
}

const segmentColors = {
  vip: 'bg-purple-100 text-purple-800',
  new: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-800',
  regular: 'bg-blue-100 text-blue-800'
}

const segmentIcons = {
  vip: StarIcon,
  new: UserPlusIcon,
  inactive: ClockIcon,
  regular: UserIcon
}

export default function CustomersPage() {
  console.log('🚀 CustomersPage component loaded!')
  
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [segmentFilter, setSegmentFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [dateRange, setDateRange] = useState('all')
  const [spendingRange, setSpendingRange] = useState('all')
  const [orderCountRange, setOrderCountRange] = useState('all')
  const [stats, setStats] = useState<CustomerStats>({
    totalCustomers: 0,
    newCustomers: 0,
    vipCustomers: 0,
    inactiveCustomers: 0,
    totalRevenue: 0,
    averageOrderValue: 0
  })

  const sortOptions = [
    { id: 'newest', name: 'Most Recent' },
    { id: 'oldest', name: 'Oldest First' },
    { id: 'highest-spender', name: 'Highest Spender' },
    { id: 'most-orders', name: 'Most Orders' },
    { id: 'name-asc', name: 'Name A-Z' },
    { id: 'name-desc', name: 'Name Z-A' }
  ]

  useEffect(() => {
    fetchCustomers()
    fetchStats()
  }, [sortBy])

  const refreshData = () => {
    fetchCustomers()
    fetchStats()
  }

  const fetchCustomers = async () => {
    setLoading(true)
    
    try {
      console.log('🔍 Fetching customers from Supabase...')
      
      // Check current user permissions first
      const { data: { user } } = await supabase.auth.getUser()
      console.log('👤 Current user:', user?.email, 'Role check needed')
      
      // First, let's try to fetch ALL profiles to see what we have
      let { data: allProfiles, error: allError } = await supabase
        .from('profiles')
        .select('*')
      
      console.log('📋 ALL profiles data:', allProfiles)
      console.log('❌ All profiles error:', allError)
      console.log('🔢 Total profiles fetched:', allProfiles?.length || 0)
      
      // If we get permission errors, try a different approach
      if (allError && allError.code === 'PGRST301') {
        console.log('🔄 Permission error detected, trying admin query...')
        
        // Try to fetch as admin using service role if available
        const { data: adminProfiles, error: adminError } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'customer')
        
        console.log('🛡️ Admin query result:', { adminProfiles, adminError })
        
        if (adminError) {
          console.error('❌ Admin query also failed:', adminError)
          throw new Error('Unable to fetch customer data. Please check your admin permissions.')
        }
        
        // Use admin results if successful
        if (adminProfiles) {
          allProfiles = adminProfiles
          allError = adminError
        }
      }
      
      if (allError && !allProfiles) {
        console.error('❌ Error fetching profiles:', allError)
        throw allError
      }
      
      // Let's see what roles we actually have
      if (allProfiles) {
        console.log('🔍 Profile roles found:', allProfiles.map(p => ({ id: p.id, email: p.email, role: p.role })))
        console.log('📊 Role distribution:', allProfiles.reduce((acc, p) => {
          acc[p.role] = (acc[p.role] || 0) + 1
          return acc
        }, {} as Record<string, number>))
      }
      
      // Filter for customers only (but also check for null roles that should be customers)
      const profiles = allProfiles?.filter(profile => 
        profile.role === 'customer' || 
        (profile.role === null && profile.email && !profile.email.includes('admin'))
      ) || []
      
      console.log('👥 Filtered customer profiles:', profiles)
      
      // If no customers found, show helpful message
      if (profiles.length === 0) {
        console.log('⚠️ No customer profiles found!')
        if (allProfiles && allProfiles.length > 0) {
          console.log('📋 Available profiles:', allProfiles.map(p => ({ email: p.email, role: p.role })))
        } else {
          console.log('❓ No profiles found at all. You may need to:')
          console.log('  1. Run the customer sync script')
          console.log('  2. Create some test customers')
          console.log('  3. Check RLS policies')
        }
        setCustomers([])
        return
      }

      // Fetch order data for each customer
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('user_id, total, created_at, status')
        .in('user_id', profiles.map(p => p.id))

      if (ordersError) {
        console.error('⚠️ Error fetching orders (non-blocking):', ordersError)
      }
      
      console.log('📦 Orders data:', orders)

      // Calculate customer metrics from orders
      const enhancedCustomers = profiles.map(profile => {
        const customerOrders = orders?.filter(order => order.user_id === profile.id) || []
        const total_orders = customerOrders.length
        const total_spent = customerOrders.reduce((sum, order) => sum + order.total, 0)
        const last_order_date = customerOrders.length > 0 
          ? customerOrders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0].created_at
          : null

        // Determine customer segment based on orders
        let customer_segment: 'vip' | 'new' | 'inactive' | 'regular' = 'new'
        if (total_spent > 200000) customer_segment = 'vip'
        else if (total_orders > 0) customer_segment = 'regular'
        else if (last_order_date && new Date(last_order_date) < new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)) customer_segment = 'inactive'

        return {
          ...profile,
          total_orders,
          total_spent,
          last_order_date,
          favorite_categories: [],
          customer_segment,
          email_verified: true,
          is_active: profile.is_active !== false,
          marketing_consent: profile.marketing_consent || false
        }
      })

      // Sort customers based on sortBy
      let sortedCustomers = [...enhancedCustomers]
      switch (sortBy) {
        case 'newest':
          sortedCustomers.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          break
        case 'oldest':
          sortedCustomers.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
          break
        case 'name-asc':
          sortedCustomers.sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email))
          break
        case 'name-desc':
          sortedCustomers.sort((a, b) => (b.full_name || b.email).localeCompare(a.full_name || a.email))
          break
      }

      console.log('✅ Final sorted customers:', sortedCustomers)
      setCustomers(sortedCustomers)
      
    } catch (error) {
      console.error('❌ Error fetching customers:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      console.log('📊 Fetching customer stats...')
      
      // Get all profiles first
      const { data: allProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, created_at, role')

      console.log('📋 Stats profiles data:', allProfiles)
      console.log('❌ Stats profiles error:', profilesError)

      if (profilesError) {
        console.error('Error fetching profiles for stats:', profilesError)
        return
      }

      // Filter for customers only
      const profiles = allProfiles?.filter(p => p.role === 'customer') || []
      
      const totalCustomers = profiles.length
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const newCustomers = profiles.filter(p => 
        new Date(p.created_at) > thirtyDaysAgo
      ).length

      console.log('📊 Stats calculated:', { totalCustomers, newCustomers })

      // Fetch orders for revenue calculations
      const { data: allOrders } = await supabase
        .from('orders')
        .select('total, user_id')

      const totalRevenue = allOrders?.reduce((sum, order) => sum + order.total, 0) || 0
      const averageOrderValue = allOrders?.length ? totalRevenue / allOrders.length : 0

      // Calculate VIP customers (those who spent > 200k)
      const customerSpending = new Map()
      allOrders?.forEach(order => {
        customerSpending.set(order.user_id, (customerSpending.get(order.user_id) || 0) + order.total)
      })
      const vipCustomers = Array.from(customerSpending.values()).filter(spending => spending > 200000).length

      // Calculate inactive customers (no orders in last 90 days)
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
      const recentOrders = allOrders?.filter(order => 
        profiles.some(p => p.id === order.user_id)
      ) || []
      const activeCustomerIds = new Set(recentOrders.map(order => order.user_id))
      const inactiveCustomers = profiles.length - activeCustomerIds.size

      setStats({
        totalCustomers,
        newCustomers,
        vipCustomers,
        inactiveCustomers,
        totalRevenue,
        averageOrderValue
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = 
      customer.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesSegment = segmentFilter === 'all' || customer.customer_segment === segmentFilter
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && customer.is_active) ||
      (statusFilter === 'inactive' && !customer.is_active)

    // Date range filter
    let matchesDateRange = true
    if (dateRange !== 'all') {
      const registrationDate = new Date(customer.created_at)
      const now = new Date()
      const daysDiff = Math.floor((now.getTime() - registrationDate.getTime()) / (1000 * 60 * 60 * 24))
      
      switch (dateRange) {
        case 'last-7-days':
          matchesDateRange = daysDiff <= 7
          break
        case 'last-30-days':
          matchesDateRange = daysDiff <= 30
          break
        case 'last-90-days':
          matchesDateRange = daysDiff <= 90
          break
        case 'last-year':
          matchesDateRange = daysDiff <= 365
          break
      }
    }

    // Spending range filter
    let matchesSpendingRange = true
    if (spendingRange !== 'all') {
      switch (spendingRange) {
        case '0':
          matchesSpendingRange = customer.total_spent === 0
          break
        case '1-50000':
          matchesSpendingRange = customer.total_spent > 0 && customer.total_spent <= 50000
          break
        case '50001-100000':
          matchesSpendingRange = customer.total_spent > 50000 && customer.total_spent <= 100000
          break
        case '100001-200000':
          matchesSpendingRange = customer.total_spent > 100000 && customer.total_spent <= 200000
          break
        case '200001+':
          matchesSpendingRange = customer.total_spent > 200000
          break
      }
    }

    // Order count range filter
    let matchesOrderCountRange = true
    if (orderCountRange !== 'all') {
      switch (orderCountRange) {
        case '0':
          matchesOrderCountRange = customer.total_orders === 0
          break
        case '1-5':
          matchesOrderCountRange = customer.total_orders >= 1 && customer.total_orders <= 5
          break
        case '6-10':
          matchesOrderCountRange = customer.total_orders >= 6 && customer.total_orders <= 10
          break
        case '11+':
          matchesOrderCountRange = customer.total_orders >= 11
          break
      }
    }

    return matchesSearch && matchesSegment && matchesStatus && matchesDateRange && matchesSpendingRange && matchesOrderCountRange
  })

  const toggleCustomerSelection = (customerId: string) => {
    setSelectedCustomers(prev => 
      prev.includes(customerId) 
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    )
  }

  const selectAllCustomers = () => {
    setSelectedCustomers(
      selectedCustomers.length === filteredCustomers.length 
        ? [] 
        : filteredCustomers.map(customer => customer.id)
    )
  }

  const exportCustomers = () => {
    const csvContent = [
      ['Name', 'Email', 'Phone', 'Role', 'Registered', 'Total Orders', 'Total Spent', 'Segment', 'Last Order', 'Status', 'Marketing Consent'].join(','),
      ...filteredCustomers.map(customer => [
        customer.full_name || '',
        customer.email,
        customer.phone || '',
        customer.role,
        new Date(customer.created_at).toLocaleDateString(),
        customer.total_orders,
        customer.total_spent,
        customer.customer_segment,
        customer.last_order_date ? new Date(customer.last_order_date).toLocaleDateString() : '',
        customer.is_active ? 'Active' : 'Inactive',
        customer.marketing_consent ? 'Yes' : 'No'
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `customers-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const bulkUpdateStatus = async (isActive: boolean) => {
    if (selectedCustomers.length === 0) return

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: isActive })
        .in('id', selectedCustomers)

      if (error) throw error

      // Update local state
      setCustomers(customers.map(customer => 
        selectedCustomers.includes(customer.id) 
          ? { ...customer, is_active: isActive }
          : customer
      ))

      setSelectedCustomers([])
      await fetchStats() // Refresh stats
    } catch (error) {
      console.error('Error updating customer status:', error)
    }
  }

  const bulkUpdateMarketingConsent = async (consent: boolean) => {
    if (selectedCustomers.length === 0) return

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ marketing_consent: consent })
        .in('id', selectedCustomers)

      if (error) throw error

      // Update local state
      setCustomers(customers.map(customer => 
        selectedCustomers.includes(customer.id) 
          ? { ...customer, marketing_consent: consent }
          : customer
      ))

      setSelectedCustomers([])
    } catch (error) {
      console.error('Error updating marketing consent:', error)
    }
  }

  const sendBulkEmail = async (type: 'welcome' | 'promotional' | 'newsletter') => {
    if (selectedCustomers.length === 0) return

    // This would integrate with your email service (e.g., SendGrid, Mailgun)
    console.log(`Sending ${type} email to ${selectedCustomers.length} customers`)
    
    // For now, just show confirmation
    const selectedEmails = customers
      .filter(c => selectedCustomers.includes(c.id))
      .map(c => c.email)
    
    alert(`Would send ${type} email to:\n${selectedEmails.join('\n')}`)
    setSelectedCustomers([])
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-[#6A41A1]">Customer Management</h1>
        <div className="flex items-center space-x-4">
          <button
            onClick={exportCustomers}
            className="flex items-center px-4 py-2 border border-[#6A41A1] text-[#6A41A1] rounded-lg hover:bg-[#6A41A1]/5 transition-colors"
          >
            <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
            Export CSV
          </button>
          <Link
            href="/admin/customers/new"
            className="flex items-center px-4 py-2 bg-[#6A41A1] text-white rounded-lg hover:bg-[#6A41A1]/90 transition-colors"
          >
            <UserPlusIcon className="w-5 h-5 mr-2" />
            Add Customer
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Customers</p>
              <p className="text-3xl font-bold text-[#6A41A1]">{stats.totalCustomers}</p>
            </div>
            <div className="w-12 h-12 bg-[#6A41A1]/10 rounded-lg flex items-center justify-center">
              <UserIcon className="w-6 h-6 text-[#6A41A1]" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">New Customers</p>
              <p className="text-3xl font-bold text-green-600">{stats.newCustomers}</p>
              <p className="text-xs text-gray-500">Last 30 days</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <UserPlusIcon className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">VIP Customers</p>
              <p className="text-3xl font-bold text-purple-600">{stats.vipCustomers}</p>
              <p className="text-xs text-gray-500">₦200k+ spent</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <StarIcon className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Order Value</p>
              <p className="text-3xl font-bold text-blue-600">₦{stats.averageOrderValue.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <CurrencyDollarIcon className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Customer Sync Section */}
      <SyncCustomersButton onSyncComplete={refreshData} />

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search customers..."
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
          <div className="hidden lg:flex items-center flex-wrap gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              <option value="all">All Segments</option>
              <option value="vip">VIP</option>
              <option value="new">New</option>
              <option value="regular">Regular</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              <option value="all">All Time</option>
              <option value="last-7-days">Last 7 Days</option>
              <option value="last-30-days">Last 30 Days</option>
              <option value="last-90-days">Last 90 Days</option>
              <option value="last-year">Last Year</option>
            </select>

            <select
              value={spendingRange}
              onChange={(e) => setSpendingRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              <option value="all">All Spending</option>
              <option value="0">₦0</option>
              <option value="1-50000">₦1 - ₦50k</option>
              <option value="50001-100000">₦50k - ₦100k</option>
              <option value="100001-200000">₦100k - ₦200k</option>
              <option value="200001+">₦200k+</option>
            </select>

            <select
              value={orderCountRange}
              onChange={(e) => setOrderCountRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              <option value="all">All Orders</option>
              <option value="0">0 Orders</option>
              <option value="1-5">1-5 Orders</option>
              <option value="6-10">6-10 Orders</option>
              <option value="11+">11+ Orders</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
            >
              {sortOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                setStatusFilter('all')
                setSegmentFilter('all')
                setDateRange('all')
                setSpendingRange('all')
                setOrderCountRange('all')
                setSortBy('newest')
                setSearchTerm('')
              }}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Clear Filters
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
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              <select
                value={segmentFilter}
                onChange={(e) => setSegmentFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
              >
                <option value="all">All Segments</option>
                <option value="vip">VIP</option>
                <option value="new">New</option>
                <option value="regular">Regular</option>
                <option value="inactive">Inactive</option>
              </select>

              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
              >
                <option value="all">All Time</option>
                <option value="last-7-days">Last 7 Days</option>
                <option value="last-30-days">Last 30 Days</option>
                <option value="last-90-days">Last 90 Days</option>
                <option value="last-year">Last Year</option>
              </select>

              <select
                value={spendingRange}
                onChange={(e) => setSpendingRange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
              >
                <option value="all">All Spending</option>
                <option value="0">₦0</option>
                <option value="1-50000">₦1 - ₦50k</option>
                <option value="50001-100000">₦50k - ₦100k</option>
                <option value="100001-200000">₦100k - ₦200k</option>
                <option value="200001+">₦200k+</option>
              </select>

              <select
                value={orderCountRange}
                onChange={(e) => setOrderCountRange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
              >
                <option value="all">All Orders</option>
                <option value="0">0 Orders</option>
                <option value="1-5">1-5 Orders</option>
                <option value="6-10">6-10 Orders</option>
                <option value="11+">11+ Orders</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6A41A1]"
              >
                {sortOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setStatusFilter('all')
                setSegmentFilter('all')
                setDateRange('all')
                setSpendingRange('all')
                setOrderCountRange('all')
                setSortBy('newest')
                setSearchTerm('')
              }}
              className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedCustomers.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <span className="text-blue-800 font-medium">
              {selectedCustomers.length} customer{selectedCustomers.length !== 1 ? 's' : ''} selected
            </span>
            
            <div className="flex flex-wrap items-center gap-2">
              {/* Email Actions */}
              <div className="relative inline-block">
                <button 
                  onClick={() => sendBulkEmail('promotional')}
                  className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
                >
                  <EnvelopeIcon className="w-4 h-4 inline mr-1" />
                  Send Email
                </button>
              </div>

              {/* Status Actions */}
              <div className="flex space-x-1">
                <button 
                  onClick={() => bulkUpdateStatus(true)}
                  className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors"
                >
                  <CheckCircleIcon className="w-4 h-4 inline mr-1" />
                  Activate
                </button>
                <button 
                  onClick={() => bulkUpdateStatus(false)}
                  className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors"
                >
                  <XCircleIcon className="w-4 h-4 inline mr-1" />
                  Deactivate
                </button>
              </div>

              {/* Marketing Actions */}
              <div className="flex space-x-1">
                <button 
                  onClick={() => bulkUpdateMarketingConsent(true)}
                  className="px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700 transition-colors"
                >
                  <TagIcon className="w-4 h-4 inline mr-1" />
                  Opt In Marketing
                </button>
                <button 
                  onClick={() => bulkUpdateMarketingConsent(false)}
                  className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 transition-colors"
                >
                  Opt Out Marketing
                </button>
              </div>

              {/* Export */}
              <button 
                onClick={() => {
                  // Export only selected customers
                  const selectedCustomerData = customers.filter(c => selectedCustomers.includes(c.id))
                  const csvContent = [
                    ['Name', 'Email', 'Phone', 'Role', 'Registered', 'Total Orders', 'Total Spent', 'Segment', 'Last Order', 'Status', 'Marketing Consent'].join(','),
                    ...selectedCustomerData.map(customer => [
                      customer.full_name || '',
                      customer.email,
                      customer.phone || '',
                      customer.role,
                      new Date(customer.created_at).toLocaleDateString(),
                      customer.total_orders,
                      customer.total_spent,
                      customer.customer_segment,
                      customer.last_order_date ? new Date(customer.last_order_date).toLocaleDateString() : '',
                      customer.is_active ? 'Active' : 'Inactive',
                      customer.marketing_consent ? 'Yes' : 'No'
                    ].join(','))
                  ].join('\n')

                  const blob = new Blob([csvContent], { type: 'text/csv' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `selected-customers-${new Date().toISOString().split('T')[0]}.csv`
                  document.body.appendChild(a)
                  a.click()
                  document.body.removeChild(a)
                  URL.revokeObjectURL(url)
                }}
                className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 transition-colors"
              >
                <ArrowDownTrayIcon className="w-4 h-4 inline mr-1" />
                Export Selected
              </button>

              {/* Clear Selection */}
              <button 
                onClick={() => setSelectedCustomers([])}
                className="px-3 py-1 border border-gray-300 text-gray-700 rounded text-sm hover:bg-gray-50 transition-colors"
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customers Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A41A1] mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading customers...</p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-8 text-center">
            <UserIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No customers found</h3>
            <p className="text-gray-600">
              {searchTerm || segmentFilter !== 'all' || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'No customers have registered yet'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left">
                    <input
                      type="checkbox"
                      checked={selectedCustomers.length === filteredCustomers.length}
                      onChange={selectAllCustomers}
                      className="rounded border-gray-300 text-[#6A41A1] focus:ring-[#6A41A1]"
                    />
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Contact</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Role & Status</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Orders & Spending</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Segment</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Registered</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredCustomers.map((customer) => {
                  const SegmentIcon = segmentIcons[customer.customer_segment]
                  
                  return (
                    <tr key={customer.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedCustomers.includes(customer.id)}
                          onChange={() => toggleCustomerSelection(customer.id)}
                          className="rounded border-gray-300 text-[#6A41A1] focus:ring-[#6A41A1]"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="relative w-10 h-10 bg-gray-200 rounded-full overflow-hidden flex-shrink-0">
                            {customer.avatar_url ? (
                              <Image
                                src={customer.avatar_url}
                                alt={customer.full_name || customer.email}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <UserIcon className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                          </div>
                          <div className="ml-3">
                            <Link
                              href={`/admin/customers/${customer.id}`}
                              className="text-sm font-medium text-gray-900 hover:text-[#6A41A1]"
                            >
                              {customer.full_name || 'Unnamed Customer'}
                            </Link>
                            <p className="text-sm text-gray-600">{customer.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <p className="text-gray-900">{customer.email}</p>
                          <p className="text-gray-600">{customer.phone || 'No phone'}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col space-y-1">
                          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            customer.role === 'admin' 
                              ? 'bg-purple-100 text-purple-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {customer.role === 'admin' ? (
                              <>
                                <ShieldCheckIcon className="w-3 h-3 mr-1" />
                                Admin
                              </>
                            ) : (
                              <>
                                <UserIcon className="w-3 h-3 mr-1" />
                                Customer
                              </>
                            )}
                          </span>
                          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            customer.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {customer.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <p className="text-gray-900">{customer.total_orders} orders</p>
                          <p className="text-gray-600">₦{customer.total_spent.toLocaleString()}</p>
                          {customer.total_orders > 0 && (
                            <p className="text-xs text-gray-500">
                              Avg: ₦{Math.round(customer.total_spent / customer.total_orders).toLocaleString()}
                            </p>
                          )}
                          {customer.last_order_date && (
                            <p className="text-xs text-gray-500">
                              Last: {new Date(customer.last_order_date).toLocaleDateString()}
                            </p>
                          )}
                          {customer.favorite_categories.length > 0 && (
                            <p className="text-xs text-gray-500">
                              Likes: {customer.favorite_categories.slice(0, 2).join(', ')}
                              {customer.favorite_categories.length > 2 && '...'}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${segmentColors[customer.customer_segment]}`}>
                          <SegmentIcon className="w-3 h-3 mr-1" />
                          {customer.customer_segment.charAt(0).toUpperCase() + customer.customer_segment.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <p className="text-gray-900">
                            {new Date(customer.created_at).toLocaleDateString()}
                          </p>
                          <p className="text-gray-600">
                            {new Date(customer.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <Link
                            href={`/admin/customers/${customer.id}`}
                            className="text-[#6A41A1] hover:text-[#6A41A1]/80"
                          >
                            <EyeIcon className="w-5 h-5" />
                          </Link>
                          <Link
                            href={`/admin/customers/${customer.id}/edit`}
                            className="text-gray-600 hover:text-gray-800"
                          >
                            <PencilIcon className="w-5 h-5" />
                          </Link>
                          <button className="text-blue-600 hover:text-blue-800">
                            <EnvelopeIcon className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-gray-600">
        <p>
          Showing {filteredCustomers.length} of {customers.length} customers
        </p>
        <p>
          Total selected: {selectedCustomers.length}
        </p>
      </div>
    </div>
  )
} 