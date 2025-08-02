'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  HomeIcon, 
  ShoppingBagIcon, 
  TagIcon, 
  UserGroupIcon, 
  ClipboardDocumentListIcon,
  RectangleGroupIcon,
  ChevronRightIcon,
  SparklesIcon 
} from '@heroicons/react/24/outline'

export default function AdminSidebar() {
  const pathname = usePathname()

  const navigation = [
    { name: 'Dashboard', href: '/admin', icon: HomeIcon },
    { name: 'Products', href: '/admin/products', icon: ShoppingBagIcon },
    { name: 'Categories', href: '/admin/categories', icon: TagIcon },
    { name: 'Collections', href: '/admin/collections', icon: RectangleGroupIcon },
    { name: 'Orders', href: '/admin/orders', icon: ClipboardDocumentListIcon },
    { name: 'Custom Orders', href: '/admin/custom-orders', icon: SparklesIcon },
    { name: 'Customers', href: '/admin/customers', icon: UserGroupIcon },
  ]

  return (
    <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white/80 backdrop-blur-sm shadow-xl">
      {/* Logo */}
      <div className="flex items-center justify-center h-16 border-b border-gray-200/50">
        <h2 className="text-xl font-bold text-[#6A41A1]">Bedz&Buttunz</h2>
      </div>

      {/* Navigation */}
      <nav className="mt-8 px-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-300 ${
                    isActive
                      ? 'bg-[#6A41A1] text-white shadow-lg'
                      : 'text-[#4F4032] hover:bg-[#6A41A1]/10 hover:text-[#6A41A1]'
                  }`}
                >
                  <item.icon
                    className={`mr-3 h-5 w-5 ${
                      isActive ? 'text-white' : 'text-[#4F4032]/60 group-hover:text-[#6A41A1]'
                    }`}
                  />
                  {item.name}
                  {isActive && (
                    <ChevronRightIcon className="ml-auto h-4 w-4 text-white" />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200/50">
        <div className="text-center">
          <p className="text-xs text-[#4F4032]/60">Admin Panel v1.0</p>
        </div>
      </div>
    </div>
  )
} 