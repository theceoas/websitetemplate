'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { 
  SparklesIcon,
  PhotoIcon,
  XMarkIcon,
  CloudArrowUpIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'

export default function CustomOrderPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    product_type: '',
    description: '',
    budget_range: '',
    timeline: '',
    special_requirements: ''
  })

  const productTypes = [
    'Custom Bedsheets',
    'Custom Pillows',
    'Custom Duvet Covers',
    'Custom Bed Set',
    'Custom Curtains',
    'Custom Throw Pillows',
    'Other Custom Design'
  ]

  const budgetRanges = [
    '₦20,000 - ₦50,000',
    '₦50,000 - ₦100,000',
    '₦100,000 - ₦200,000',
    '₦200,000 - ₦500,000',
    '₦500,000+'
  ]

  const timelines = [
    '1 week',
    '2 weeks',
    '3 weeks',
    '1 month',
    '2 months',
    '3+ months'
  ]

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const maxFiles = 5
    
    if (selectedImages.length + files.length > maxFiles) {
      alert(`You can only upload up to ${maxFiles} images`)
      return
    }

    // Validate file types and sizes
    const validFiles = files.filter(file => {
      const isValidType = file.type.startsWith('image/')
      const isValidSize = file.size <= 5 * 1024 * 1024 // 5MB limit
      
      if (!isValidType) {
        alert(`${file.name} is not a valid image file`)
        return false
      }
      
      if (!isValidSize) {
        alert(`${file.name} is too large. Maximum size is 5MB`)
        return false
      }
      
      return true
    })

    if (validFiles.length > 0) {
      setSelectedImages(prev => [...prev, ...validFiles])
      
      // Create preview URLs
      validFiles.forEach(file => {
        const reader = new FileReader()
        reader.onload = (e) => {
          setImagePreviews(prev => [...prev, e.target?.result as string])
        }
        reader.readAsDataURL(file)
      })
    }
  }

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index))
    setImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const submitData = new FormData()
      
      // Add form fields
      Object.entries(formData).forEach(([key, value]) => {
        submitData.append(key, value)
      })

      // Add images
      selectedImages.forEach((file) => {
        submitData.append('reference_images', file)
      })

      const response = await fetch('/api/custom-orders', {
        method: 'POST',
        body: submitData
      })

      const result = await response.json()

      if (response.ok) {
        setSubmitted(true)
      } else {
        throw new Error(result.error || 'Failed to submit custom order')
      }
    } catch (error) {
      console.error('Error submitting custom order:', error)
      alert('Failed to submit your custom order request. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-[#f3e8ff] via-[#fffbe6] to-[#fff] pt-32">
          <div className="max-w-2xl mx-auto px-6 text-center">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-12">
              <CheckCircleIcon className="w-20 h-20 text-green-500 mx-auto mb-6" />
              <h1 className="text-3xl font-bold text-[#6A41A1] mb-4">
                Custom Order Submitted!
              </h1>
              <p className="text-lg text-[#4F4032] mb-8">
                Thank you for your custom order request. Our team will review your requirements and get back to you within 24-48 hours with a detailed quote and timeline.
              </p>
              <div className="space-y-4">
                <p className="text-[#4F4032]/80">
                  You'll receive updates via email at: <strong>{formData.customer_email}</strong>
                </p>
                <div className="flex justify-center gap-4">
                  <button
                    onClick={() => router.push('/')}
                    className="bg-[#6A41A1] text-white px-6 py-3 rounded-xl font-medium hover:bg-[#6A41A1]/90 transition-colors"
                  >
                    Return Home
                  </button>
                  <button
                    onClick={() => {
                      setSubmitted(false)
                      setFormData({
                        customer_name: '',
                        customer_email: '',
                        customer_phone: '',
                        product_type: '',
                        description: '',
                        budget_range: '',
                        timeline: '',
                        special_requirements: ''
                      })
                      setSelectedImages([])
                      setImagePreviews([])
                    }}
                    className="bg-gray-100 text-[#4F4032] px-6 py-3 rounded-xl font-medium hover:bg-gray-200 transition-colors"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Navbar />
      
      {/* Hero Section */}
      <div className="pt-32 pb-16 px-6 bg-gradient-to-br from-[#f3e8ff] via-[#fffbe6] to-[#fff]">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-[#6A41A1] mb-6 flex items-center justify-center">
            <SparklesIcon className="h-12 w-12 mr-4" />
            Custom Order Request
          </h1>
          <p className="text-xl text-[#4F4032] max-w-3xl mx-auto">
            Have something specific in mind? Tell us about your dream bedding or home accessory, 
            and our team will create a custom solution just for you.
          </p>
        </div>
      </div>

      {/* Form Section */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-8 space-y-8">
            
            {/* Customer Information */}
            <div>
              <h2 className="text-2xl font-bold text-[#6A41A1] mb-6">Your Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#4F4032] mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="customer_name"
                    value={formData.customer_name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    placeholder="Enter your full name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-[#4F4032] mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="customer_email"
                    value={formData.customer_email}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    placeholder="Enter your email"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-[#4F4032] mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="customer_phone"
                    value={formData.customer_phone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    placeholder="+234 xxx xxx xxxx"
                  />
                </div>
              </div>
            </div>

            {/* Product Details */}
            <div>
              <h2 className="text-2xl font-bold text-[#6A41A1] mb-6">Product Details</h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-[#4F4032] mb-2">
                    Product Type *
                  </label>
                  <select
                    name="product_type"
                    value={formData.product_type}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                  >
                    <option value="">Select product type</option>
                    {productTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4F4032] mb-2">
                    Detailed Description *
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    rows={6}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    placeholder="Describe your custom product in detail. Include size, color preferences, materials, design elements, and any specific requirements..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-[#4F4032] mb-2">
                      Budget Range
                    </label>
                    <select
                      name="budget_range"
                      value={formData.budget_range}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    >
                      <option value="">Select budget range</option>
                      {budgetRanges.map((range) => (
                        <option key={range} value={range}>{range}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#4F4032] mb-2">
                      Timeline
                    </label>
                    <select
                      name="timeline"
                      value={formData.timeline}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    >
                      <option value="">Select timeline</option>
                      {timelines.map((timeline) => (
                        <option key={timeline} value={timeline}>{timeline}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4F4032] mb-2">
                    Special Requirements
                  </label>
                  <textarea
                    name="special_requirements"
                    value={formData.special_requirements}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent"
                    placeholder="Any special requirements, allergies, care instructions, or other notes..."
                  />
                </div>
              </div>
            </div>

            {/* Reference Images */}
            <div>
              <h2 className="text-2xl font-bold text-[#6A41A1] mb-6">Reference Images</h2>
              <p className="text-[#4F4032]/80 mb-4">
                Upload images that show what you have in mind. This helps us understand your vision better.
              </p>
              
              <div className="space-y-4">
                {/* Upload Area */}
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-[#6A41A1] transition-colors">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="image-upload"
                  />
                  <label htmlFor="image-upload" className="cursor-pointer">
                    <CloudArrowUpIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-lg font-medium text-[#4F4032] mb-2">
                      Click to upload reference images
                    </p>
                    <p className="text-sm text-[#4F4032]/60">
                      PNG, JPG, GIF up to 5MB each (Maximum 5 images)
                    </p>
                  </label>
                </div>

                {/* Image Previews */}
                {imagePreviews.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative group">
                        <img 
                          src={preview} 
                          alt={`Preview ${index + 1}`}
                          className="w-full h-24 object-cover rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <XMarkIcon className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-6 border-t border-gray-200">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#6A41A1] text-white py-4 px-8 rounded-xl font-medium text-lg hover:bg-[#6A41A1]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
                    Submitting Request...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="w-5 h-5 mr-2" />
                    Submit Custom Order Request
                  </>
                )}
              </button>
              
              <p className="text-sm text-[#4F4032]/60 text-center mt-4">
                Our team will review your request and get back to you within 24-48 hours with a detailed quote.
              </p>
            </div>
          </form>
        </div>
      </section>
    </>
  )
} 