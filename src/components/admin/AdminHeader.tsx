'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'

export default function AdminHeader() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      setLoading(false)
    }

    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [supabase.auth])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <header className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-[#6A41A1]/10">
        <div className="flex items-center justify-between px-8 py-6">
          <div className="flex items-center space-x-4">
            <div className="w-2 h-8 bg-gradient-to-b from-[#6A41A1] to-[#FFD84D] rounded-full"></div>
            <div>
              <h1 className="text-2xl font-bold text-[#6A41A1]">Admin Dashboard</h1>
              <p className="text-[#4F4032]/60 text-sm">Manage your bedding empire</p>
            </div>
          </div>
          <div className="w-10 h-10 bg-gray-200 rounded-2xl animate-pulse"></div>
        </div>
      </header>
    )
  }

  if (!user) {
    return (
      <header className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-[#6A41A1]/10">
        <div className="flex items-center justify-between px-8 py-6">
          <div className="flex items-center space-x-4">
            <div className="w-2 h-8 bg-gradient-to-b from-[#6A41A1] to-[#FFD84D] rounded-full"></div>
            <div>
              <h1 className="text-2xl font-bold text-[#6A41A1]">Admin Dashboard</h1>
              <p className="text-[#4F4032]/60 text-sm">Please sign in</p>
            </div>
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-[#6A41A1]/10">
      <div className="flex items-center justify-between px-8 py-6">
        <div className="flex items-center space-x-4">
          <div className="w-2 h-8 bg-gradient-to-b from-[#6A41A1] to-[#FFD84D] rounded-full"></div>
          <div>
            <h1 className="text-2xl font-bold text-[#6A41A1]">Admin Dashboard</h1>
            <p className="text-[#4F4032]/60 text-sm">Manage your bedding empire</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-6">
          {/* Quick Actions */}
          <div className="hidden lg:flex items-center space-x-3">
            <button
              onClick={() => router.push('/')}
              className="flex items-center space-x-2 px-4 py-2 bg-[#FFD84D]/20 text-[#6A41A1] rounded-xl hover:bg-[#FFD84D]/40 transition-all duration-300 hover:scale-105"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span className="text-sm font-medium">View Store</span>
            </button>
          </div>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center space-x-3 text-sm font-medium text-[#4F4032] hover:text-[#6A41A1] transition-colors duration-300"
            >
              <div className="w-10 h-10 bg-gradient-to-br from-[#6A41A1] to-[#8B5CD1] rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-lg font-bold text-white">
                  {user.email?.charAt(0).toUpperCase() || 'A'}
                </span>
              </div>
              <div className="hidden md:block text-left">
                <div className="font-medium text-[#6A41A1]">{user.email?.split('@')[0] || 'Admin'}</div>
                <div className="text-xs text-[#4F4032]/60">Administrator</div>
              </div>
              <svg className="w-4 h-4 text-[#4F4032]/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {isDropdownOpen && (
              <div className="absolute right-0 mt-3 w-56 bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl py-2 z-50 border border-[#6A41A1]/10">
                <div className="px-4 py-3 border-b border-[#6A41A1]/10">
                  <p className="text-sm font-medium text-[#6A41A1]">{user.email || 'admin@bedzbuttunz.com'}</p>
                  <p className="text-xs text-[#4F4032]/60">Administrator Account</p>
                </div>
                <button
                  onClick={() => router.push('/')}
                  className="flex items-center w-full px-4 py-3 text-sm text-[#4F4032] hover:bg-[#FFD84D]/20 hover:text-[#6A41A1] transition-all duration-300"
                >
                  <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  View Store
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-all duration-300"
                >
                  <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
} 