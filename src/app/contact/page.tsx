'use client'

import { useState } from 'react'
import Navbar from '@/components/Navbar'
import Link from 'next/link'

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    
    // Simulate form submission
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    setShowSuccess(true)
    setIsSubmitting(false)
    
    // Reset form
    setFormData({
      name: '',
      email: '',
      phone: '',
      subject: '',
      message: ''
    })

    // Hide success message after 5 seconds
    setTimeout(() => setShowSuccess(false), 5000)
  }

  return (
    <>
      <Navbar />
      
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-[#f3e8ff] via-[#fffbe6] to-[#fff] pt-8 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#6A41A1] mb-6">
              Contact Us
            </h1>
            <p className="text-lg sm:text-xl text-[#4F4032]/80 max-w-3xl mx-auto leading-relaxed">
              We'd love to hear from you. Send us a message and we'll respond as soon as possible.
            </p>
            
            {/* Breadcrumb */}
            <div className="flex items-center justify-center mt-6 text-sm text-[#4F4032]/60">
              <Link href="/" className="hover:text-[#6A41A1] transition-colors">Home</Link>
              <span className="mx-2">/</span>
              <span className="text-[#6A41A1] font-medium">Contact</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        
        {/* Contact Information Cards */}
        <div className="grid md:grid-cols-3 gap-10 mb-32">
          <div className="text-center p-10 rounded-2xl bg-white shadow-lg border border-[#6A41A1]/10 hover:shadow-xl transition-all duration-300">
            <div className="w-16 h-16 bg-gradient-to-br from-[#6A41A1] to-[#FFD84D] rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-[#6A41A1] mb-4">Call Us</h3>
            <p className="text-[#4F4032]/70 mb-3">+234 (0) 80 1234 5678</p>
            <p className="text-[#4F4032]/70 mb-3">+234 (0) 70 9876 5432</p>
            <p className="text-sm text-[#4F4032]/60 mt-3">Mon - Fri, 9AM - 6PM</p>
          </div>
          
          <div className="text-center p-10 rounded-2xl bg-white shadow-lg border border-[#6A41A1]/10 hover:shadow-xl transition-all duration-300">
            <div className="w-16 h-16 bg-gradient-to-br from-[#6A41A1] to-[#FFD84D] rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-[#6A41A1] mb-4">Email Us</h3>
            <p className="text-[#4F4032]/70 mb-3">hello@bedznbuttunz.com</p>
            <p className="text-[#4F4032]/70 mb-3">support@bedznbuttunz.com</p>
            <p className="text-sm text-[#4F4032]/60 mt-3">We reply within 24 hours</p>
          </div>
          
          <div className="text-center p-10 rounded-2xl bg-white shadow-lg border border-[#6A41A1]/10 hover:shadow-xl transition-all duration-300">
            <div className="w-16 h-16 bg-gradient-to-br from-[#6A41A1] to-[#FFD84D] rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-[#6A41A1] mb-4">Visit Us</h3>
            <p className="text-[#4F4032]/70 mb-3">15 Victoria Island Road</p>
            <p className="text-[#4F4032]/70 mb-3">Lagos, Nigeria</p>
            <p className="text-sm text-[#4F4032]/60 mt-3">Mon - Sat, 10AM - 7PM</p>
          </div>
        </div>

        {/* Contact Form and Information */}
        <div className="grid lg:grid-cols-2 gap-20 mb-32">
          
          {/* Contact Form */}
          <div>
            <div className="mb-12">
              <h2 className="text-3xl font-bold text-[#6A41A1] mb-6">Send us a Message</h2>
              <p className="text-lg text-[#4F4032]/80 leading-relaxed">
                Have a question about our products or need assistance with your order? 
                We're here to help!
              </p>
            </div>

            {/* Success Message */}
            {showSuccess && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-green-800 font-medium">
                    Message sent successfully! We'll get back to you soon.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-[#4F4032] mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-300"
                    placeholder="Your full name"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-[#4F4032] mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-300"
                    placeholder="your.email@example.com"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-[#4F4032] mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-300"
                    placeholder="+234 XXX XXX XXXX"
                  />
                </div>
                <div>
                  <label htmlFor="subject" className="block text-sm font-medium text-[#4F4032] mb-2">
                    Subject *
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-300"
                  >
                    <option value="">Select a subject</option>
                    <option value="product-inquiry">Product Inquiry</option>
                    <option value="order-support">Order Support</option>
                    <option value="shipping">Shipping & Delivery</option>
                    <option value="returns">Returns & Exchanges</option>
                    <option value="wholesale">Wholesale Inquiry</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-[#4F4032] mb-2">
                  Message *
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={6}
                  value={formData.message}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#6A41A1] focus:border-transparent transition-all duration-300"
                  placeholder="Tell us how we can help you..."
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-[#6A41A1] to-[#FFD84D] text-white py-4 px-6 rounded-xl font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Sending Message...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    Send Message
                    <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </div>
                )}
              </button>
            </form>
          </div>

                    {/* Store Information */}
          <div>
            <div className="mb-12">
              <h2 className="text-3xl font-bold text-[#6A41A1] mb-6">Visit Our Showroom</h2>
              <p className="text-lg text-[#4F4032]/80 leading-relaxed">
                Experience our premium bedding collection in person at our Lagos showroom.
              </p>
            </div>

            {/* Map Placeholder */}
            <div className="bg-gradient-to-br from-[#6A41A1]/10 to-[#FFD84D]/10 rounded-2xl p-12 h-80 flex items-center justify-center mb-12">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-[#6A41A1] to-[#FFD84D] rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-[#6A41A1] mb-3">Interactive Map</h3>
                <p className="text-[#4F4032]/70 text-sm">Click to view directions</p>
              </div>
            </div>

            {/* Store Details */}
            <div className="space-y-8">
              <div className="flex items-start space-x-6">
                <div className="w-12 h-12 bg-[#6A41A1]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-[#6A41A1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-[#6A41A1] mb-3">Store Hours</h4>
                  <div className="text-[#4F4032]/70 text-sm space-y-2">
                    <p>Monday - Friday: 9:00 AM - 6:00 PM</p>
                    <p>Saturday: 10:00 AM - 7:00 PM</p>
                    <p>Sunday: 12:00 PM - 5:00 PM</p>
                  </div>
                </div>
              </div>

              <div className="flex items-start space-x-6">
                <div className="w-12 h-12 bg-[#6A41A1]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-[#6A41A1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-[#6A41A1] mb-3">Parking Available</h4>
                  <p className="text-[#4F4032]/70 text-sm leading-relaxed">
                    Free parking available in our dedicated lot. Wheelchair accessible entrance.
                  </p>
                </div>
              </div>

 
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div>
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-[#6A41A1] mb-6">Frequently Asked Questions</h2>
            <p className="text-lg text-[#4F4032]/80 max-w-2xl mx-auto leading-relaxed">
              Quick answers to common questions about our products and services
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-10">
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-[#6A41A1]/10">
              <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">What is your return policy?</h3>
              <p className="text-[#4F4032]/70 leading-relaxed">
                We offer a 30-day return policy for all unopened items in original condition. 
                Please contact us to initiate a return.
              </p>
            </div>
            
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-[#6A41A1]/10">
              <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Do you offer wholesale pricing?</h3>
              <p className="text-[#4F4032]/70 leading-relaxed">
                Yes! We offer competitive wholesale pricing for bulk orders. 
                Contact us for a custom quote based on your requirements.
              </p>
            </div>
            
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-[#6A41A1]/10">
              <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">How long does delivery take?</h3>
              <p className="text-[#4F4032]/70 leading-relaxed">
                Standard delivery takes 3-7 business days within Lagos and 5-10 days 
                for other Nigerian cities. Express delivery options available.
              </p>
            </div>
            
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-[#6A41A1]/10">
              <h3 className="text-lg font-semibold text-[#6A41A1] mb-4">Are your products authentic Egyptian cotton?</h3>
              <p className="text-[#4F4032]/70 leading-relaxed">
                Absolutely! All our Egyptian cotton products are certified authentic 
                and sourced directly from premium Egyptian mills.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
} 