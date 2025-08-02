'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Tables } from '@/lib/types/database'
import { PlusIcon, TrashIcon, PencilIcon } from '@heroicons/react/24/outline'
import { useCustomModal } from '@/hooks/useCustomModal'
import CustomModal from '@/components/ui/CustomModal'
import ImageEditor from './ImageEditor'

interface ProductVariant {
  id?: string
  title: string
  sku: string
  price: number
  compare_at_price?: number
  cost_price?: number
  inventory_quantity: number
  size?: string
  color?: string
  material?: string
  pattern?: string
  weight?: number
  dimensions?: {
    length?: number
    width?: number
    height?: number
    fitted_depth?: number
  }
  is_active: boolean
  is_default: boolean
  sort_order: number
}

interface ProductFormWithVariantsProps {
  product?: any
  categories: Tables<'categories'>[]
  collections: Tables<'collections'>[]
}

export default function ProductFormWithVariants({ product, categories, collections }: ProductFormWithVariantsProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { modalState, closeModal, error: showError } = useCustomModal()
  
  // Basic product form data
  const [formData, setFormData] = useState({
    title: product?.title || '',
    slug: product?.slug || '',
    description: product?.description || '',
    short_description: product?.short_description || '',
    material: product?.material || '',
    care_instructions: product?.care_instructions || '',
    seo_title: product?.seo_title || '',
    seo_description: product?.seo_description || '',
    is_active: product?.is_active !== undefined ? product.is_active : true,
    is_featured: product?.is_featured || false,
    selectedCategories: product?.product_categories?.map((pc: any) => pc.category_id) || [],
    selectedCollections: product?.product_collections?.map((pc: any) => pc.collection_id) || [],
  })

  // Variant management
  const [variants, setVariants] = useState<ProductVariant[]>([])
  const [hasVariants, setHasVariants] = useState(false)
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null)
  const [showVariantForm, setShowVariantForm] = useState(false)

  // Variant options for dropdowns
  const [availableSizes] = useState(['Twin', 'Full', 'Queen', 'King', 'California King', 'Custom'])
  const [availableColors] = useState(['White', 'Gray', 'Navy', 'Beige', 'Black', 'Blue', 'Green', 'Pink', 'Custom'])
  const [availableMaterials] = useState(['100% Cotton', 'Bamboo Blend', 'Microfiber', 'Linen', 'Polyester', 'Custom'])

  // Image handling states
  const [featuredImage, setFeaturedImage] = useState<File | null>(null)
  const [featuredImagePreview, setFeaturedImagePreview] = useState<string>(product?.featured_image || '')
  const [additionalImages, setAdditionalImages] = useState<File[]>([])
  const [additionalImagePreviews, setAdditionalImagePreviews] = useState<string[]>(product?.images || [])
  const [uploadingImages, setUploadingImages] = useState(false)

  // Load existing variants if editing
  useEffect(() => {
    if (product?.id) {
      loadProductVariants(product.id)
    }
  }, [product])

  const loadProductVariants = async (productId: string) => {
    try {
      const { data: existingVariants, error } = await supabase
        .from('product_variants')
        .select('*')
        .eq('product_id', productId)
        .eq('is_active', true)
        .order('sort_order')

      if (error) throw error

      if (existingVariants && existingVariants.length > 0) {
        setVariants(existingVariants.map(v => ({
          id: v.id,
          title: v.title,
          sku: v.sku,
          price: v.price,
          compare_at_price: v.compare_at_price || undefined,
          cost_price: v.cost_price || undefined,
          inventory_quantity: v.inventory_quantity,
          size: v.size || undefined,
          color: v.color || undefined,
          material: v.material || undefined,
          pattern: v.pattern || undefined,
          weight: v.weight || undefined,
          dimensions: v.dimensions ? JSON.parse(v.dimensions) : undefined,
          is_active: v.is_active,
          is_default: false, // Will be determined by sort_order
          sort_order: 0
        })))
        setHasVariants(true)
      }
    } catch (error) {
      console.error('Error loading variants:', error)
    }
  }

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

  // Variant Management Functions
  const generateVariantSKU = (baseTitle: string, size?: string, color?: string) => {
    const base = baseTitle
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
    const sizeCode = size?.substring(0, 2).toUpperCase() || ''
    const colorCode = color?.substring(0, 3).toUpperCase() || ''
    const random = Math.random().toString(36).substr(2, 3).toUpperCase()
    return `${base}-${sizeCode}${colorCode}-${random}`
  }

  const generateVariantTitle = (size?: string, color?: string, material?: string) => {
    const parts = [size, color, material].filter(Boolean)
    return parts.length > 0 ? parts.join(' - ') : 'Default Variant'
  }

  const addNewVariant = () => {
    const newVariant: ProductVariant = {
      title: '',
      sku: generateVariantSKU(formData.title),
      price: 0,
      inventory_quantity: 0,
      is_active: true,
      is_default: variants.length === 0,
      sort_order: variants.length
    }
    setEditingVariant(newVariant)
    setShowVariantForm(true)
  }

  const editVariant = (variant: ProductVariant) => {
    setEditingVariant(variant)
    setShowVariantForm(true)
  }

  const saveVariant = (variant: ProductVariant) => {
    if (variant.id) {
      // Update existing variant
      setVariants(prev => prev.map(v => v.id === variant.id ? variant : v))
    } else {
      // Add new variant
      setVariants(prev => [...prev, { ...variant, sort_order: prev.length }])
    }
    setShowVariantForm(false)
    setEditingVariant(null)
  }

  const removeVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index))
  }

  const calculateTotalInventory = () => {
    return variants.reduce((total, variant) => total + variant.inventory_quantity, 0)
  }

  const calculatePriceRange = () => {
    if (variants.length === 0) return { min: 0, max: 0 }
    const prices = variants.map(v => v.price)
    return { min: Math.min(...prices), max: Math.max(...prices) }
  }

  // Bulk variant creation for common scenarios
  const createSizeVariants = () => {
    const sizes = ['Twin', 'Full', 'Queen', 'King']
    const basePrice = 89.99
    const newVariants = sizes.map((size, index) => ({
      title: generateVariantTitle(size),
      sku: generateVariantSKU(formData.title, size),
      price: basePrice + (index * 20), // Price increases with size
      inventory_quantity: 10,
      size,
      is_active: true,
      is_default: index === 0,
      sort_order: variants.length + index
    }))
    setVariants(prev => [...prev, ...newVariants])
  }

  const createColorVariants = () => {
    const colors = ['White', 'Gray', 'Navy']
    const basePrice = variants[0]?.price || 99.99
    const newVariants = colors.map((color, index) => ({
      title: generateVariantTitle(undefined, color),
      sku: generateVariantSKU(formData.title, undefined, color),
      price: basePrice,
      inventory_quantity: 15,
      color,
      is_active: true,
      is_default: index === 0 && variants.length === 0,
      sort_order: variants.length + index
    }))
    setVariants(prev => [...prev, ...newVariants])
  }

  // Image handling functions (reusing from original ProductForm)
  const handleFeaturedImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showError('File Too Large', 'Image size must be less than 5MB')
        return
      }
      if (!file.type.startsWith('image/')) {
        showError('Invalid File Type', 'Please select a valid image file')
        return
      }
      setFeaturedImage(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setFeaturedImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
    e.target.value = ''
  }

  const uploadImageToSupabase = async (file: File, path: string): Promise<string | null> => {
    try {
      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(path, file)

      if (error) {
        console.error('Storage upload error:', error)
        // If bucket doesn't exist, return null instead of throwing
        if (error.message.includes('Bucket not found')) {
          console.warn('product-images bucket not found. Please run setup-supabase-storage.sql')
          return null
        }
        throw error
      }

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(path)

      return publicUrl
    } catch (error) {
      console.error('Image upload failed:', error)
      return null
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (formData.selectedCategories.length === 0) {
      showError('Missing Category', 'Please select at least one category')
      return
    }
    
    if (hasVariants && variants.length === 0) {
      showError('Missing Variants', 'Please add at least one variant or disable variant mode')
      return
    }

    if (!hasVariants && variants.length === 0) {
      // Create a default variant
      const defaultVariant: ProductVariant = {
        title: 'Default',
        sku: generateVariantSKU(formData.title),
        price: 99.99,
        inventory_quantity: 0,
        is_active: true,
        is_default: true,
        sort_order: 0
      }
      setVariants([defaultVariant])
    }
    
    setIsSubmitting(true)
    setUploadingImages(true)

    try {
      let featuredImageUrl = featuredImagePreview
      let additionalImageUrls = [...additionalImagePreviews]

      // Skip image upload for now - just save product without images
      // This allows testing the variant system without storage setup
      if (featuredImage && featuredImagePreview.startsWith('data:')) {
        console.log('Skipping image upload - using placeholder')
        featuredImageUrl = null // Don't store base64 data URLs in database
      }

      setUploadingImages(false)

      // Calculate product-level data from variants
      const priceRange = calculatePriceRange()
      const totalInventory = calculateTotalInventory()

      // Prepare product data
      const productData = {
        title: formData.title,
        slug: formData.slug,
        description: formData.description || null,
        short_description: formData.short_description || null,
        sku: variants[0]?.sku || generateVariantSKU(formData.title), // Use first variant SKU as main
        price: priceRange.min, // Show starting price
        compare_at_price: priceRange.max > priceRange.min ? priceRange.max : null,
        inventory_quantity: totalInventory,
        low_stock_threshold: Math.max(5, Math.floor(totalInventory * 0.1)), // 10% of total or minimum 5
        material: formData.material || null,
        care_instructions: formData.care_instructions || null,
        featured_image: featuredImageUrl || null,
        images: additionalImageUrls.filter(url => url && url.trim()),
        seo_title: formData.seo_title || null,
        seo_description: formData.seo_description || null,
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        track_inventory: false, // Track at variant level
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

      // Handle variants
      if (product) {
        // Delete existing variants
        await supabase
          .from('product_variants')
          .delete()
          .eq('product_id', productId)
      }

      // Insert new variants
      if (variants.length > 0) {
        const variantInserts = variants.map((variant, index) => ({
          product_id: productId,
          title: variant.title,
          sku: variant.sku,
          price: variant.price,
          compare_at_price: variant.compare_at_price || null,
          cost_price: variant.cost_price || null,
          inventory_quantity: variant.inventory_quantity,
          size: variant.size || null,
          color: variant.color || null,
          material: variant.material || null,
          pattern: variant.pattern || null,
          weight: variant.weight || null,
          dimensions: variant.dimensions ? JSON.stringify(variant.dimensions) : null,
          is_active: variant.is_active,
          sort_order: index
        }))

        const { error: variantError } = await supabase
          .from('product_variants')
          .insert(variantInserts)

        if (variantError) throw variantError
      }

      // Update product categories
      if (product) {
        await supabase.from('product_categories').delete().eq('product_id', productId)
      }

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
        await supabase.from('product_collections').delete().eq('product_id', productId)
      }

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

        {/* Variant Management Toggle */}
        <div>
          <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Product Variations</h3>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={hasVariants}
                onChange={(e) => setHasVariants(e.target.checked)}
                className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50"
              />
              <span className="ml-2 text-sm font-medium text-[#4F4032]">
                This product has multiple variations (sizes, colors, etc.)
              </span>
            </label>
            <p className="text-xs text-[#4F4032]/60 mt-2">
              Enable this for products that come in different sizes, colors, or other variations with separate inventory tracking.
            </p>
          </div>

          {hasVariants && (
            <div className="space-y-6">
              {/* Variant Summary */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-[#6A41A1]">{variants.length}</div>
                    <div className="text-sm text-[#4F4032]/60">Variants</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">{calculateTotalInventory()}</div>
                    <div className="text-sm text-[#4F4032]/60">Total Stock</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">
                      ₦{calculatePriceRange().min.toLocaleString()}
                      {calculatePriceRange().max > calculatePriceRange().min && 
                        ` - ₦${calculatePriceRange().max.toLocaleString()}`
                      }
                    </div>
                    <div className="text-sm text-[#4F4032]/60">Price Range</div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={addNewVariant}
                  className="inline-flex items-center px-4 py-2 bg-[#6A41A1] text-white rounded-lg hover:bg-[#6A41A1]/90 transition-colors text-sm"
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Add Variant
                </button>
                <button
                  type="button"
                  onClick={createSizeVariants}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  Create Size Variants
                </button>
                <button
                  type="button"
                  onClick={createColorVariants}
                  className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  Create Color Variants
                </button>
              </div>

              {/* Variants List */}
              <div className="space-y-3">
                {variants.map((variant, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 bg-white">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <div className="font-medium text-[#4F4032]">{variant.title}</div>
                          <div className="text-sm text-[#4F4032]/60">{variant.sku}</div>
                        </div>
                        <div>
                          <div className="text-sm text-[#4F4032]/60">Price</div>
                          <div className="font-medium">₦{variant.price.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-sm text-[#4F4032]/60">Stock</div>
                          <div className={`font-medium ${variant.inventory_quantity <= 5 ? 'text-red-600' : 'text-green-600'}`}>
                            {variant.inventory_quantity} units
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-[#4F4032]/60">Attributes</div>
                          <div className="text-sm">
                            {[variant.size, variant.color, variant.material].filter(Boolean).join(', ') || 'No attributes'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          type="button"
                          onClick={() => editVariant(variant)}
                          className="text-blue-600 hover:text-blue-700"
                          title="Edit Variant"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeVariant(index)}
                          className="text-red-600 hover:text-red-700"
                          title="Remove Variant"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Images */}
        <div>
          <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Product Images</h3>
          
          <div className="mb-8">
            <label className="block text-sm font-medium text-[#4F4032] mb-2">
              Main Product Image <span className="text-xs text-gray-500">(Optional - storage setup required)</span>
            </label>
            <div className="flex items-center space-x-4">
              {featuredImagePreview && (
                <div className="relative">
                  <img
                    src={featuredImagePreview}
                    alt="Featured product image"
                    className="w-24 h-24 object-cover rounded-lg border border-gray-200"
                  />
                </div>
              )}
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFeaturedImageChange}
                  className="hidden"
                  id="featured-image"
                />
                <label
                  htmlFor="featured-image"
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-[#4F4032] hover:bg-gray-50 cursor-pointer"
                >
                  {featuredImagePreview ? 'Change Image' : 'Upload Image'}
                </label>
                <p className="text-xs text-[#4F4032]/60 mt-1">PNG, JPG up to 5MB</p>
              </div>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div>
          <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Organization</h3>
          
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

          {/* Collections */}
          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-3">
              Collections (Optional)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {collections.map((collection) => (
                <label key={collection.id} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.selectedCollections.includes(collection.id)}
                    onChange={() => handleCollectionChange(collection.id)}
                    className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-[#4F4032]">{collection.name}</span>
                </label>
              ))}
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

      {/* Variant Form Modal */}
      {showVariantForm && editingVariant && (
        <VariantFormModal
          variant={editingVariant}
          onSave={saveVariant}
          onCancel={() => {
            setShowVariantForm(false)
            setEditingVariant(null)
          }}
          availableSizes={availableSizes}
          availableColors={availableColors}
          availableMaterials={availableMaterials}
          productTitle={formData.title}
        />
      )}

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
    </>
  )
}

// Variant Form Modal Component
interface VariantFormModalProps {
  variant: ProductVariant
  onSave: (variant: ProductVariant) => void
  onCancel: () => void
  availableSizes: string[]
  availableColors: string[]
  availableMaterials: string[]
  productTitle: string
}

function VariantFormModal({ 
  variant, 
  onSave, 
  onCancel, 
  availableSizes, 
  availableColors, 
  availableMaterials,
  productTitle 
}: VariantFormModalProps) {
  const [formData, setFormData] = useState(variant)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : 
               type === 'number' ? parseFloat(value) || 0 : value
    }))
  }

  const generateSKU = () => {
    const base = productTitle
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
    const sizeCode = formData.size?.substring(0, 2).toUpperCase() || ''
    const colorCode = formData.color?.substring(0, 3).toUpperCase() || ''
    const random = Math.random().toString(36).substr(2, 3).toUpperCase()
    return `${base}-${sizeCode}${colorCode}-${random}`
  }

  const generateTitle = () => {
    const parts = [formData.size, formData.color, formData.material].filter(Boolean)
    return parts.length > 0 ? parts.join(' - ') : 'Default Variant'
  }

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      title: generateTitle(),
      sku: prev.sku || generateSKU()
    }))
  }, [formData.size, formData.color, formData.material])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">
          {variant.id ? 'Edit Variant' : 'Add New Variant'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#4F4032] mb-1">Size</label>
              <select
                name="size"
                value={formData.size || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              >
                <option value="">Select Size</option>
                {availableSizes.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#4F4032] mb-1">Color</label>
              <select
                name="color"
                value={formData.color || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              >
                <option value="">Select Color</option>
                {availableColors.map(color => (
                  <option key={color} value={color}>{color}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#4F4032] mb-1">Material</label>
              <select
                name="material"
                value={formData.material || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              >
                <option value="">Select Material</option>
                {availableMaterials.map(material => (
                  <option key={material} value={material}>{material}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#4F4032] mb-1">Pattern</label>
              <input
                type="text"
                name="pattern"
                value={formData.pattern || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                placeholder="e.g., Solid, Striped"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-1">Variant Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="Auto-generated from attributes"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-1">SKU</label>
            <input
              type="text"
              name="sku"
              value={formData.sku}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              placeholder="Unique SKU"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#4F4032] mb-1">Price (₦) *</label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                required
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#4F4032] mb-1">Compare At Price (₦)</label>
              <input
                type="number"
                name="compare_at_price"
                value={formData.compare_at_price || ''}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#4F4032] mb-1">Cost Price (₦)</label>
              <input
                type="number"
                name="cost_price"
                value={formData.cost_price || ''}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-1">Inventory Quantity *</label>
            <input
              type="number"
              name="inventory_quantity"
              value={formData.inventory_quantity}
              onChange={handleInputChange}
              required
              min="0"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4F4032] mb-1">Weight (kg)</label>
            <input
              type="number"
              name="weight"
              value={formData.weight || ''}
              onChange={handleInputChange}
              min="0"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
            />
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                name="is_active"
                checked={formData.is_active}
                onChange={handleInputChange}
                className="rounded border-gray-300 text-[#6A41A1] shadow-sm focus:border-[#6A41A1] focus:ring focus:ring-[#6A41A1] focus:ring-opacity-50"
              />
              <span className="ml-2 text-sm text-[#4F4032]">Variant is active</span>
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-[#4F4032] bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#6A41A1] text-white rounded-lg hover:bg-[#6A41A1]/90 transition-colors"
            >
              {variant.id ? 'Update Variant' : 'Add Variant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
} 