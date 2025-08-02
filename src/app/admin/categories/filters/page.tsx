'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeftIcon, PlusIcon, PencilIcon, TrashIcon, TagIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { supabase } from '@/lib/supabase/client'
import { useCustomModal } from '@/hooks/useCustomModal'
import CustomModal from '@/components/ui/CustomModal'

interface Filter {
  id: string
  name: string
  slug: string
  color: string
  is_active: boolean
  sort_order: number
  created_at: string
}

interface FilterOption {
  id: string
  filter_id: string
  name: string
  slug: string
  sort_order: number
  is_active: boolean
}

interface FilterWithOptions extends Filter {
  options: FilterOption[]
}

export default function CategoryFiltersPage() {
  const [filters, setFilters] = useState<FilterWithOptions[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [editingFilter, setEditingFilter] = useState<FilterWithOptions | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    color: '#6366f1',
    options: [''] // Start with one empty option
  })
  
  // Temporarily commenting out to debug loading issue
  // const { modalState, closeModal, confirm, error: showError } = useCustomModal()
  
  const showError = (title: string, message: string) => {
    console.error(title, message)
    alert(`${title}: ${message}`)
  }
  
  const confirm = async (title: string, message: string) => {
    return window.confirm(`${title}\n${message}`)
  }

  useEffect(() => {
    fetchFilters()
  }, [])

  const fetchFilters = async () => {
    try {
      console.log('Fetching filters...')
      
      // Fetch filters with their options
      const { data: filtersData, error: filtersError } = await supabase
        .from('category_filters')
        .select('*')
        .order('sort_order', { ascending: true })

      console.log('Filters data:', filtersData, 'Error:', filtersError)
      
      if (filtersError) throw filtersError

      // Fetch all filter options
      const { data: optionsData, error: optionsError } = await supabase
        .from('category_filter_options')
        .select('*')
        .order('sort_order', { ascending: true })

      console.log('Options data:', optionsData, 'Error:', optionsError)
      
      if (optionsError) throw optionsError

      // Combine filters with their options
      const filtersWithOptions: FilterWithOptions[] = (filtersData || []).map(filter => ({
        ...filter,
        options: (optionsData || []).filter(option => option.filter_id === filter.id)
      }))

      console.log('Combined filters:', filtersWithOptions)
      setFilters(filtersWithOptions)
    } catch (error) {
      console.error('Error fetching filters:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const slug = formData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')

      const filterData = {
        name: formData.name,
        slug,
        color: formData.color,
        is_active: true,
        sort_order: filters.length
      }

      let filterId: string

      if (editingFilter) {
        // Update existing filter
        const { error } = await supabase
          .from('category_filters')
          .update(filterData)
          .eq('id', editingFilter.id)

        if (error) throw error
        filterId = editingFilter.id

        // Delete existing options
        await supabase
          .from('category_filter_options')
          .delete()
          .eq('filter_id', filterId)
      } else {
        // Create new filter
        const { data, error } = await supabase
          .from('category_filters')
          .insert(filterData)
          .select('id')
          .single()

        if (error) throw error
        filterId = data.id
      }

      // Add new options
      const validOptions = formData.options.filter(option => option.trim() !== '')
      if (validOptions.length > 0) {
        const optionsData = validOptions.map((option, index) => ({
          filter_id: filterId,
          name: option.trim(),
          slug: option.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          sort_order: index,
          is_active: true
        }))

        const { error: optionsError } = await supabase
          .from('category_filter_options')
          .insert(optionsData)

        if (optionsError) throw optionsError
      }

      // Reset form and refresh data
      setFormData({ name: '', color: '#6366f1', options: [''] })
      setIsCreating(false)
      setEditingFilter(null)
      fetchFilters()
    } catch (error) {
      console.error('Error saving filter:', error)
      showError('Save Failed', 'Failed to save filter. Please try again.')
    }
  }

  const handleEdit = (filter: FilterWithOptions) => {
    setEditingFilter(filter)
    setFormData({
      name: filter.name,
      color: filter.color,
      options: filter.options.length > 0 ? filter.options.map(opt => opt.name) : ['']
    })
    setIsCreating(true)
  }

  const handleDelete = async (filterId: string) => {
    const confirmed = await confirm(
      'Delete Filter',
      'Are you sure you want to delete this filter? This will also delete all its options and remove it from all products. This action cannot be undone.'
    )
    
    if (!confirmed) return

    try {
      const { error } = await supabase
        .from('category_filters')
        .delete()
        .eq('id', filterId)

      if (error) throw error
      fetchFilters()
    } catch (error) {
      console.error('Error deleting filter:', error)
      showError('Delete Failed', 'Failed to delete filter. Please try again.')
    }
  }

  const toggleFilterStatus = async (filter: FilterWithOptions) => {
    try {
      const { error } = await supabase
        .from('category_filters')
        .update({ is_active: !filter.is_active })
        .eq('id', filter.id)

      if (error) throw error
      fetchFilters()
    } catch (error) {
      console.error('Error updating filter status:', error)
    }
  }

  const addOption = () => {
    setFormData({
      ...formData,
      options: [...formData.options, '']
    })
  }

  const removeOption = (index: number) => {
    if (formData.options.length > 1) {
      const newOptions = formData.options.filter((_, i) => i !== index)
      setFormData({ ...formData, options: newOptions })
    }
  }

  const updateOption = (index: number, value: string) => {
    const newOptions = [...formData.options]
    newOptions[index] = value
    setFormData({ ...formData, options: newOptions })
  }

  const cancelEdit = () => {
    setFormData({ name: '', color: '#6366f1', options: [''] })
    setIsCreating(false)
    setEditingFilter(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6A41A1]"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            href="/admin/categories"
            className="inline-flex items-center text-[#4F4032]/60 hover:text-[#6A41A1] transition-colors"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Back to Categories
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-[#6A41A1]">Filter Management</h1>
            <p className="text-[#4F4032]/80 mt-1">Create filter types with predefined options for products</p>
          </div>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="inline-flex items-center px-6 py-3 bg-[#6A41A1] text-white rounded-2xl hover:bg-[#6A41A1]/90 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Filter Type
        </button>
      </div>

      {/* Create/Edit Form */}
      {isCreating && (
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-[#6A41A1]">
              {editingFilter ? 'Edit Filter Type' : 'Create New Filter Type'}
            </h2>
            <button
              onClick={cancelEdit}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-[#4F4032] mb-2">
                  Filter Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                  placeholder="e.g., Size, Color, Material"
                />
                <p className="text-xs text-[#4F4032]/60 mt-1">
                  This is the filter category (e.g., "Color", "Size")
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4F4032] mb-2">
                  Color Theme
                </label>
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-full h-12 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                />
                <p className="text-xs text-[#4F4032]/60 mt-1">
                  Used for filter button styling
                </p>
              </div>
            </div>

            {/* Filter Options */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-[#4F4032]">
                  Filter Options *
                </label>
                <button
                  type="button"
                  onClick={addOption}
                  className="px-3 py-1 text-sm bg-[#6A41A1] text-white rounded-md hover:bg-[#6A41A1]/90 transition-colors"
                >
                  Add Option
                </button>
              </div>
              <div className="space-y-3">
                {formData.options.map((option, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                      className="flex-1 px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                      placeholder={`Option ${index + 1} (e.g., Red, Blue, Green)`}
                    />
                    {formData.options.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        className="p-2 text-red-500 hover:text-red-700 transition-colors"
                      >
                        <XMarkIcon className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#4F4032]/60 mt-2">
                Add the specific options customers can choose from (e.g., for "Color": Red, Blue, Green)
              </p>
            </div>

            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={cancelEdit}
                className="px-6 py-3 border border-gray-200 text-[#4F4032] rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-3 bg-[#6A41A1] text-white rounded-lg hover:bg-[#6A41A1]/90 transition-colors"
              >
                {editingFilter ? 'Update Filter' : 'Create Filter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters List */}
      <div className="space-y-4">
        {filters.length === 0 ? (
          <div className="text-center py-12">
            <TagIcon className="h-16 w-16 text-[#6A41A1]/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[#6A41A1] mb-2">No filters created yet</h3>
            <p className="text-[#4F4032]/60 mb-6">Create your first filter type to start organizing products</p>
            <button
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center px-6 py-3 bg-[#6A41A1] text-white rounded-2xl hover:bg-[#6A41A1]/90 transition-colors"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Create First Filter
            </button>
          </div>
        ) : (
          filters.map((filter) => (
            <div
              key={filter.id}
              className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-md hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: filter.color }}
                    />
                    <h3 className="text-lg font-semibold text-[#6A41A1]">{filter.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      filter.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {filter.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  
                  {/* Filter Options */}
                  <div className="mb-4">
                    <p className="text-sm text-[#4F4032]/60 mb-2">Options ({filter.options.length}):</p>
                    <div className="flex flex-wrap gap-2">
                      {filter.options.map((option) => (
                        <span
                          key={option.id}
                          className="px-3 py-1 text-sm border rounded-md"
                          style={{ 
                            borderColor: filter.color,
                            color: filter.color,
                            backgroundColor: `${filter.color}10`
                          }}
                        >
                          {option.name}
                        </span>
                      ))}
                      {filter.options.length === 0 && (
                        <span className="text-sm text-[#4F4032]/40 italic">No options defined</span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#4F4032]/60">
                    Created: {new Date(filter.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => toggleFilterStatus(filter)}
                    className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                      filter.is_active
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    {filter.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleEdit(filter)}
                    className="p-2 text-[#6A41A1] hover:bg-[#6A41A1]/10 rounded-lg transition-colors"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(filter.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* Custom Modal temporarily disabled for debugging */}
      {/* <CustomModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        onConfirm={modalState.onConfirm}
        onCancel={modalState.onCancel}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        confirmText={modalState.confirmText}
        cancelText={modalState.cancelText}
      /> */}
    </div>
  )
} 