'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Tables } from '@/lib/types/database'
import ProductFilterSelector from './ProductFilterSelector'
import { useCustomModal } from '@/hooks/useCustomModal'
import CustomModal from '@/components/ui/CustomModal'
import ImageEditor from './ImageEditor'

interface ProductFormProps {
  product?: any
  categories: Tables<'categories'>[]
  collections: Tables<'collections'>[]
}

export default function ProductForm({ product, categories, collections }: ProductFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { modalState, closeModal, error: showError } = useCustomModal()
  const [formData, setFormData] = useState({
    title: product?.title || '',
    slug: product?.slug || '',
    description: product?.description || '',
    short_description: product?.short_description || '',
    sku: product?.sku || '',
    price: product?.price || '',
    compare_at_price: product?.compare_at_price || '',
    cost_price: product?.cost_price || '',
    inventory_quantity: product?.inventory_quantity || 0,
    low_stock_threshold: product?.low_stock_threshold || 5,
    weight: product?.weight || '',
    dimensions: product?.dimensions || '',
    material: product?.material || '',
    care_instructions: product?.care_instructions || '',
    seo_title: product?.seo_title || '',
    seo_description: product?.seo_description || '',
    is_active: product?.is_active !== undefined ? product.is_active : true,
    is_featured: product?.is_featured || false,
    track_inventory: product?.track_inventory !== undefined ? product.track_inventory : true,
    selectedCategories: product?.product_categories?.map((pc: any) => pc.category_id) || [],
    selectedCollections: product?.product_collections?.map((pc: any) => pc.collection_id) || [],
    productFilters: [] as Array<{filterId: string, filterOptionId: string, value: string}>,
  })

  // Image handling states
  const [featuredImage, setFeaturedImage] = useState<File | null>(null)
  const [featuredImagePreview, setFeaturedImagePreview] = useState<string>(product?.featured_image || '')
  const [additionalImages, setAdditionalImages] = useState<File[]>([])
  const [additionalImagePreviews, setAdditionalImagePreviews] = useState<string[]>(product?.images || [])
  const [uploadingImages, setUploadingImages] = useState(false)

  // Image Editor states
  const [isImageEditorOpen, setIsImageEditorOpen] = useState(false)
  const [editingImageFile, setEditingImageFile] = useState<File | null>(null)
  const [editingImageType, setEditingImageType] = useState<'featured' | 'additional'>('featured')
  const [editingImageIndex, setEditingImageIndex] = useState<number>(-1)

  // Auto-generate slug from title
  useEffect(() => {
    if (formData.title && !product) {
      const slug = formData.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
      setFormData(prev => ({ ...prev, slug }))
    }
  }, [formData.title, product])

  // Auto-generate SKU from title
  useEffect(() => {
    if (formData.title && !product) {
      const sku = formData.title
        .split(' ')
        .map(word => word.charAt(0).toUpperCase())
        .join('') + '-' + Math.random().toString(36).substr(2, 3).toUpperCase()
      setFormData(prev => ({ ...prev, sku }))
    }
  }, [formData.title, product])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))
  }

  const handleCategoryChange = (categoryId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedCategories: prev.selectedCategories.includes(categoryId)
        ? prev.selectedCategories.filter(id => id !== categoryId)
        : [...prev.selectedCategories, categoryId]
    }))
  }

  const handleCollectionChange = (collectionId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedCollections: prev.selectedCollections.includes(collectionId)
        ? prev.selectedCollections.filter(id => id !== collectionId)
        : [...prev.selectedCollections, collectionId]
    }))
  }

  // Image handling functions
  // Image Editor functions
  const openImageEditor = (file: File, type: 'featured' | 'additional', index: number = -1) => {
    setEditingImageFile(file)
    setEditingImageType(type)
    setEditingImageIndex(index)
    setIsImageEditorOpen(true)
  }

  const handleEditedImageSave = (editedFile: File) => {
    if (editingImageType === 'featured') {
      setFeaturedImage(editedFile)
      const reader = new FileReader()
      reader.onload = (e) => {
        setFeaturedImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(editedFile)
    } else if (editingImageType === 'additional' && editingImageIndex >= 0) {
      // Replace the specific additional image
      setAdditionalImages(prev => {
        const newImages = [...prev]
        newImages[editingImageIndex] = editedFile
        return newImages
      })
      
      // Update the preview
      const reader = new FileReader()
      reader.onload = (e) => {
        setAdditionalImagePreviews(prev => {
          const newPreviews = [...prev]
          newPreviews[editingImageIndex] = e.target?.result as string
          return newPreviews
        })
      }
      reader.readAsDataURL(editedFile)
    }
    
    setIsImageEditorOpen(false)
    setEditingImageFile(null)
  }

  const handleImageEditorClose = () => {
    // If this was a new additional image that was cancelled, remove the placeholder
    if (editingImageType === 'additional' && editingImageIndex >= 0) {
      const currentPreview = additionalImagePreviews[editingImageIndex]
      if (currentPreview === '') {
        // This was a placeholder, remove it
        setAdditionalImages(prev => prev.filter((_, i) => i !== editingImageIndex))
        setAdditionalImagePreviews(prev => prev.filter((_, i) => i !== editingImageIndex))
      }
    }
    
    setIsImageEditorOpen(false)
    setEditingImageFile(null)
  }

  const handleFeaturedImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showError('File Too Large', 'Image size must be less than 5MB')
        return
      }
      if (!file.type.startsWith('image/')) {
        showError('Invalid File Type', 'Please select a valid image file')
        return
      }
      // Open image editor instead of directly setting the image
      openImageEditor(file, 'featured')
    }
    // Clear the input so the same file can be selected again
    e.target.value = ''
  }

  const handleAdditionalImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    if (additionalImages.length + files.length > 10) {
      showError('Too Many Images', 'You can only upload up to 10 additional images')
      return
    }

    const validFiles = files.filter(file => {
      if (file.size > 5 * 1024 * 1024) {
        showError('File Too Large', `${file.name} is too large. Maximum size is 5MB`)
        return false
      }
      if (!file.type.startsWith('image/')) {
        showError('Invalid File Type', `${file.name} is not a valid image file`)
        return false
      }
      return true
    })

    if (validFiles.length > 0) {
      // Process files one by one through the image editor
      processAdditionalImages(validFiles, 0)
    }
    
    // Clear the input so the same files can be selected again
    e.target.value = ''
  }

  const processAdditionalImages = (files: File[], currentIndex: number) => {
    if (currentIndex >= files.length) return
    
    const file = files[currentIndex]
    const imageIndex = additionalImages.length // This will be the index for the new image
    
    // Add placeholder
    setAdditionalImages(prev => [...prev, file])
    setAdditionalImagePreviews(prev => [...prev, '']) // Temporary placeholder
    
    // Open editor for this image
    setEditingImageFile(file)
    setEditingImageType('additional')
    setEditingImageIndex(imageIndex)
    setIsImageEditorOpen(true)
    
    // Note: The next image will be processed when the current one is saved or cancelled
  }

  const removeAdditionalImage = (index: number) => {
    setAdditionalImages(prev => prev.filter((_, i) => i !== index))
    setAdditionalImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  const uploadImageToSupabase = async (file: File, path: string): Promise<string> => {
    const { data, error } = await supabase.storage
      .from('product-images')
      .upload(path, file)

    if (error) throw error

    const { data: { publicUrl } } = supabase.storage
      .from('product-images')
      .getPublicUrl(path)

    return publicUrl
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate mandatory fields
    if (formData.selectedCategories.length === 0) {
      showError('Missing Category', 'Please select at least one category')
      return
    }
    
    if (formData.productFilters.length === 0) {
      showError('Missing Filter Values', 'Please add at least one filter value')
      return
    }
    
    setIsSubmitting(true)
    setUploadingImages(true)

    try {
      let featuredImageUrl = featuredImagePreview
      let additionalImageUrls = [...additionalImagePreviews]

      // Upload featured image if new file selected
      if (featuredImage) {
        const timestamp = Date.now()
        const featuredPath = `${formData.slug || 'product'}-featured-${timestamp}.${featuredImage.name.split('.').pop()}`
        featuredImageUrl = await uploadImageToSupabase(featuredImage, featuredPath)
      }

      // Upload additional images if any new files selected
      if (additionalImages.length > 0) {
        const timestamp = Date.now()
        const uploadPromises = additionalImages.map((file, index) => {
          const imagePath = `${formData.slug || 'product'}-${timestamp}-${index}.${file.name.split('.').pop()}`
          return uploadImageToSupabase(file, imagePath)
        })
        
        const newImageUrls = await Promise.all(uploadPromises)
        // Replace the preview URLs with actual uploaded URLs
        const startIndex = additionalImagePreviews.length - additionalImages.length
        additionalImageUrls = [
          ...additionalImagePreviews.slice(0, startIndex),
          ...newImageUrls
        ]
      }

      setUploadingImages(false)

      // Prepare product data
      const productData = {
        title: formData.title,
        slug: formData.slug,
        description: formData.description || null,
        short_description: formData.short_description || null,
        sku: formData.sku,
        price: parseFloat(formData.price.toString()),
        compare_at_price: formData.compare_at_price ? parseFloat(formData.compare_at_price.toString()) : null,
        cost_price: formData.cost_price ? parseFloat(formData.cost_price.toString()) : null,
        inventory_quantity: parseInt(formData.inventory_quantity.toString()),
        low_stock_threshold: parseInt(formData.low_stock_threshold.toString()),
        weight: formData.weight ? parseFloat(formData.weight.toString()) : null,
        dimensions: formData.dimensions || null,
        material: formData.material || null,
        care_instructions: formData.care_instructions || null,
        featured_image: featuredImageUrl || null,
        images: additionalImageUrls.filter(url => url && url.trim()),
        seo_title: formData.seo_title || null,
        seo_description: formData.seo_description || null,
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        track_inventory: formData.track_inventory,
      }

      let productId: string

      if (product) {
        // Update existing product
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', product.id)

        if (error) throw error
        productId = product.id
      } else {
        // Create new product
        const { data, error } = await supabase
          .from('products')
          .insert(productData)
          .select('id')
          .single()

        if (error) throw error
        productId = data.id
      }

      // Update product categories
      if (product) {
        // Remove existing categories
        await supabase
          .from('product_categories')
          .delete()
          .eq('product_id', productId)
      }

      // Add new categories
      if (formData.selectedCategories.length > 0) {
        const categoryInserts = formData.selectedCategories.map(categoryId => ({
          product_id: productId,
          category_id: categoryId
        }))

        const { error: categoryError } = await supabase
          .from('product_categories')
          .insert(categoryInserts)

        if (categoryError) throw categoryError
      }

      // Update product collections
      if (product) {
        // Remove existing collections
        await supabase
          .from('product_collections')
          .delete()
          .eq('product_id', productId)
      }

      // Add new collections
      if (formData.selectedCollections.length > 0) {
        const collectionInserts = formData.selectedCollections.map(collectionId => ({
          product_id: productId,
          collection_id: collectionId
        }))

        const { error: collectionError } = await supabase
          .from('product_collections')
          .insert(collectionInserts)

        if (collectionError) throw collectionError
      }

      // Update product filter values
      if (product) {
        // Remove existing filter values
        await supabase
          .from('product_filter_values')
          .delete()
          .eq('product_id', productId)
      }

      // Add new filter values
      if (formData.productFilters.length > 0) {
        const filterInserts = formData.productFilters.map(filter => ({
          product_id: productId,
          filter_id: filter.filterId,
          filter_option_id: filter.filterOptionId
        }))

        const { error: filterError } = await supabase
          .from('product_filter_values')
          .insert(filterInserts)

        if (filterError) throw filterError
      }

      router.push('/admin/products')
      router.refresh()
    } catch (error) {
      console.error('Error saving product:', error)
      showError('Save Failed', 'Error saving product. Please try again.')
    } finally {
      setIsSubmitting(false)
      setUploadingImages(false)
    }
  }

  return (
    <>
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Basic Information */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Basic Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Product Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="Enter product title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Slug *
            </label>
            <input
              type="text"
              name="slug"
              value={formData.slug}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="product-slug"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              SKU *
            </label>
            <input
              type="text"
              name="sku"
              value={formData.sku}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="Product SKU"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Material
            </label>
            <input
              type="text"
              name="material"
              value={formData.material}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="e.g., Egyptian Cotton"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-[#4F4032] mb-2">
            Short Description
          </label>
          <textarea
            name="short_description"
            value={formData.short_description}
            onChange={handleInputChange}
            rows={2}
            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            placeholder="Brief product description for listings"
          />
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-[#4F4032] mb-2">
            Full Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows={4}
            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            placeholder="Detailed product description"
          />
        </div>
      </div>

      {/* Pricing */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Pricing</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Price (₦) *
            </label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleInputChange}
              required
              min="0"
              step="0.01"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Compare At Price (₦)
            </label>
            <input
              type="number"
              name="compare_at_price"
              value={formData.compare_at_price}
              onChange={handleInputChange}
              min="0"
              step="0.01"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Cost Price (₦)
            </label>
            <input
              type="number"
              name="cost_price"
              value={formData.cost_price}
              onChange={handleInputChange}
              min="0"
              step="0.01"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="0.00"
            />
          </div>
        </div>
      </div>

      {/* Inventory */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Inventory</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Quantity
            </label>
            <input
              type="number"
              name="inventory_quantity"
              value={formData.inventory_quantity}
              onChange={handleInputChange}
              min="0"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Low Stock Threshold
            </label>
            <input
              type="number"
              name="low_stock_threshold"
              value={formData.low_stock_threshold}
              onChange={handleInputChange}
              min="0"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="5"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              name="track_inventory"
              checked={formData.track_inventory}
              onChange={handleInputChange}
              className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50"
            />
            <span className="ml-2 text-sm text-[#4F4032]">Track inventory for this product</span>
          </label>
        </div>
      </div>

      {/* Physical Properties */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Physical Properties</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Weight (kg)
            </label>
            <input
              type="number"
              name="weight"
              value={formData.weight}
              onChange={handleInputChange}
              min="0"
              step="0.01"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Dimensions
            </label>
            <input
              type="text"
              name="dimensions"
              value={formData.dimensions}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="L x W x H (cm)"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-[#4F4032] mb-2">
            Care Instructions
          </label>
          <textarea
            name="care_instructions"
            value={formData.care_instructions}
            onChange={handleInputChange}
            rows={3}
            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            placeholder="Care and maintenance instructions"
          />
        </div>
      </div>

      {/* Images */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Product Images</h3>
        
        {/* Featured Image */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-[#4F4032] mb-2">
            Main Product Image (Thumbnail) *
          </label>
          <div className="space-y-4">
            <input
              type="file"
              accept="image/*"
              onChange={handleFeaturedImageChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            />
            
            {featuredImagePreview && (
              <div className="relative inline-block group">
                <div className="w-48 h-48 bg-gray-100 rounded-lg border-2 border-[#6A41A1] overflow-hidden">
                  <img 
                    src={featuredImagePreview} 
                    alt="Featured image preview"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="absolute -top-2 -right-2 bg-[#6A41A1] text-white text-xs px-2 py-1 rounded-full">
                  Main
                </div>
                {featuredImage && (
                  <>
                    <button
                      type="button"
                      onClick={() => openImageEditor(featuredImage, 'featured')}
                      className="absolute inset-0 bg-black bg-opacity-50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <svg className="w-6 h-6 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit Image
                    </button>
                    <div className="absolute bottom-2 left-2 right-2">
                      <button
                        type="button"
                        onClick={() => openImageEditor(featuredImage, 'featured')}
                        className="w-full bg-[#6A41A1] text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ✏️ Edit Image
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          <p className="text-xs text-[#4F4032]/60 mt-1">
            This will be the main image shown in product listings. The full image is preserved - hover over the preview to edit it (zoom, crop, rotate, filters). Max size: 5MB.
          </p>
        </div>

        {/* Additional Images */}
        <div>
          <label className="block text-sm font-medium text-[#4F4032] mb-2">
            Additional Images ({additionalImagePreviews.length}/10)
          </label>
          <div className="space-y-4">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleAdditionalImagesChange}
              disabled={additionalImagePreviews.length >= 10}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent disabled:opacity-50"
            />
            
            {additionalImagePreviews.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {additionalImagePreviews.map((preview, index) => (
                  <div key={index} className="relative group">
                    <div className="w-full h-32 bg-gray-100 rounded-lg border border-gray-200 overflow-hidden">
                      <img 
                        src={preview} 
                        alt={`Additional image ${index + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAdditionalImage(index)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 transition-colors z-10"
                    >
                      ×
                    </button>
                    {additionalImages[index] && preview && (
                      <button
                        type="button"
                        onClick={() => openImageEditor(additionalImages[index], 'additional', index)}
                        className="absolute inset-0 bg-black bg-opacity-50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                      </button>
                    )}
                    <div className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded">
                      {index + 1}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="text-xs text-[#4F4032]/60 mt-1">
            Upload up to 10 additional product images. Max size: 5MB each. Hover over images to edit them.
          </p>
        </div>

        {uploadingImages && (
          <div className="mt-4 p-4 bg-[#6A41A1]/10 border border-[#6A41A1]/20 rounded-lg">
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#6A41A1]"></div>
              <span className="text-sm text-[#6A41A1]">Uploading images...</span>
            </div>
          </div>
        )}
      </div>

      {/* Categories & Collections */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Organization</h3>
        
        {/* Categories */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-[#4F4032] mb-3">
            Categories *
          </label>
          {formData.selectedCategories.length === 0 && (
            <p className="text-sm text-red-600 mb-2">Please select at least one category</p>
          )}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {categories.map((category) => (
              <label key={category.id} className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.selectedCategories.includes(category.id)}
                  onChange={() => handleCategoryChange(category.id)}
                  className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50"
                />
                <span className="ml-2 text-sm text-[#4F4032]">{category.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Product Filters */}
        {formData.selectedCategories.length > 0 && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-[#4F4032] mb-3">
              Product Filters *
            </label>
            <p className="text-xs text-[#4F4032]/60 mb-3">
              Add filter values to help customers find this product
            </p>
            {formData.productFilters.length === 0 && (
              <p className="text-sm text-red-600 mb-2">Please add at least one filter value</p>
            )}
            <ProductFilterSelector 
              selectedCategories={formData.selectedCategories}
              productFilters={formData.productFilters}
              onFiltersChange={(filters) => setFormData(prev => ({ ...prev, productFilters: filters }))}
            />
          </div>
        )}

        {/* Collections */}
        <div>
          <label className="block text-sm font-medium text-[#4F4032] mb-3">
            Collections
            <span className="text-xs text-[#4F4032]/60 ml-2">(Optional - organize your product)</span>
          </label>
          <p className="text-xs text-[#4F4032]/60 mb-4">
            Add this product to collections to help customers discover it. Collections are featured on your homepage.
          </p>
          
          {collections.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <div className="text-[#4F4032]/60">
                <svg className="mx-auto h-12 w-12 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
                </svg>
                <h4 className="font-medium mb-2">No Collections Available</h4>
                <p className="text-sm mb-4">Create collections first to organize your products</p>
                <a 
                  href="/admin/collections/new"
                  target="_blank"
                  className="inline-flex items-center px-4 py-2 bg-[#6A41A1] text-white rounded-lg hover:bg-[#6A41A1]/90 transition-colors text-sm"
                >
                  Create First Collection
                  <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
                  </svg>
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {collections.map((collection) => {
                const isSelected = formData.selectedCollections.includes(collection.id)
                return (
                  <div 
                    key={collection.id} 
                    className={`relative border-2 rounded-xl p-4 cursor-pointer transition-all duration-200 ${
                      isSelected 
                        ? 'border-[#6A41A1] bg-[#6A41A1]/5 shadow-md' 
                        : 'border-gray-200 hover:border-[#6A41A1]/50 hover:shadow-sm'
                    }`}
                    onClick={() => handleCollectionChange(collection.id)}
                  >
                    {/* Selection Indicator */}
                    <div className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                      isSelected 
                        ? 'border-[#6A41A1] bg-[#6A41A1]' 
                        : 'border-gray-300'
                    }`}>
                      {isSelected && (
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                        </svg>
                      )}
                    </div>

                    {/* Collection Image */}
                    <div className="w-full h-24 mb-3 rounded-lg overflow-hidden bg-gray-100">
                      {collection.image_url ? (
                        <img 
                          src={collection.image_url} 
                          alt={collection.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#6A41A1]/20 to-[#FFD84D]/20 flex items-center justify-center">
                          <svg className="w-8 h-8 text-[#6A41A1]/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Collection Info */}
                    <div>
                      <h4 className="font-medium text-[#4F4032] mb-1">{collection.name}</h4>
                      <p className="text-xs text-[#4F4032]/60 line-clamp-2">
                        {collection.description || 'No description'}
                      </p>
                      
                      {/* Collection Badges */}
                      <div className="flex items-center gap-2 mt-2">
                        {collection.is_featured && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[#FFD84D]/20 text-[#6A41A1]">
                            ✨ Featured
                          </span>
                        )}
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          collection.is_active 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {collection.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    {/* Hidden Input for Form Submission */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleCollectionChange(collection.id)}
                      className="sr-only"
                    />
                  </div>
                )
              })}
            </div>
          )}
          
          {/* Selected Collections Summary */}
          {formData.selectedCollections.length > 0 && (
            <div className="mt-4 p-4 bg-[#6A41A1]/5 border border-[#6A41A1]/20 rounded-lg">
              <h5 className="text-sm font-medium text-[#6A41A1] mb-2">
                Selected Collections ({formData.selectedCollections.length})
              </h5>
              <div className="flex flex-wrap gap-2">
                {collections
                  .filter(collection => formData.selectedCollections.includes(collection.id))
                  .map(collection => (
                    <span 
                      key={collection.id}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-[#6A41A1]/10 text-[#6A41A1]"
                    >
                      {collection.name}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleCollectionChange(collection.id)
                        }}
                        className="ml-2 text-[#6A41A1]/60 hover:text-[#6A41A1] transition-colors"
                      >
                        ×
                      </button>
                    </span>
                  ))
                }
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SEO */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">SEO</h3>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              SEO Title
            </label>
            <input
              type="text"
              name="seo_title"
              value={formData.seo_title}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="SEO optimized title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              SEO Description
            </label>
            <textarea
              name="seo_description"
              value={formData.seo_description}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="SEO meta description"
            />
          </div>
        </div>
      </div>

      {/* Status */}
      <div>
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Status</h3>
        <div className="space-y-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              name="is_active"
              checked={formData.is_active}
              onChange={handleInputChange}
              className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50"
            />
            <span className="ml-2 text-sm text-[#4F4032]">Product is active</span>
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              name="is_featured"
              checked={formData.is_featured}
              onChange={handleInputChange}
              className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50"
            />
            <span className="ml-2 text-sm text-[#4F4032]">Featured product</span>
          </label>
        </div>
      </div>

      {/* Submit Buttons */}
      <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-3 text-[#4F4032] bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || uploadingImages}
          className="px-6 py-3 bg-[#6A41A1] text-white rounded-lg hover:bg-[#6A41A1]/90 transition-colors disabled:opacity-50"
        >
          {uploadingImages ? 'Uploading Images...' : isSubmitting ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
        </button>
      </div>
    </form>
    
    {/* Custom Modal */}
    <CustomModal
      isOpen={modalState.isOpen}
      onClose={closeModal}
      onConfirm={modalState.onConfirm}
      onCancel={modalState.onCancel}
      title={modalState.title}
      message={modalState.message}
      type={modalState.type}
      confirmText={modalState.confirmText}
      cancelText={modalState.cancelText}
    />
    
    {/* Image Editor Modal */}
    <ImageEditor
      isOpen={isImageEditorOpen}
      onClose={handleImageEditorClose}
      onSave={handleEditedImageSave}
      imageFile={editingImageFile}
      title={editingImageType === 'featured' ? 'Edit Main Product Image' : 'Edit Additional Image'}
    />
    </>
  )
} 