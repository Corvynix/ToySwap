'use client'

import { AuthContext } from '@/components/auth/AuthProvider'
import { useContext } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Header() {
  const { user, profile, signOut } = useContext(AuthContext)
  const pathname = usePathname()

  const isActive = (path: string) => pathname === path

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">T</span>
              </div>
              <span className="ml-2 text-xl font-bold text-gray-900">ToySwap</span>
            </Link>
          </div>

          <nav className="hidden md:flex space-x-8">
            <Link
              href="/feed"
              className={`px-3 py-2 rounded-md text-sm font-medium ${
                isActive('/feed') 
                  ? 'text-indigo-600 bg-indigo-50' 
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              Browse Toys
            </Link>
            {user && (
              <Link
                href="/toys/new"
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  isActive('/toys/new') 
                    ? 'text-indigo-600 bg-indigo-50' 
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                List a Toy
              </Link>
            )}
            {user && (
              <Link
                href="/swaps"
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  isActive('/swaps') 
                    ? 'text-indigo-600 bg-indigo-50' 
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                My Swaps
              </Link>
            )}
            {profile?.role === 'admin' && (
              <Link
                href="/admin"
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  pathname.startsWith('/admin') 
                    ? 'text-indigo-600 bg-indigo-50' 
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                Admin
              </Link>
            )}
          </nav>

          <div className="flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <Link
                  href="/profile"
                  className="text-sm text-gray-700 hover:text-gray-900"
                >
                  {profile?.display_name || user.email}
                </Link>
                <button
                  onClick={signOut}
                  className="text-sm text-gray-700 hover:text-gray-900"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  href="/auth/sign-in"
                  className="text-sm text-gray-700 hover:text-gray-900"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/sign-up"
                  className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
