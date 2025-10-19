'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import { AuthContext } from '@/components/auth/AuthProvider'
import { useContext } from 'react'
import Header from '@/components/Header'
import Link from 'next/link'

interface DashboardStats {
  totalUsers: number
  activeUsers24h: number
  newSignups7d: number
  totalToys: number
  swapsCompleted30d: number
  toysSaved: number
  totalAds: number
  adRevenue: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeUsers24h: 0,
    newSignups7d: 0,
    totalToys: 0,
    swapsCompleted30d: 0,
    toysSaved: 0,
    totalAds: 0,
    adRevenue: 0
  })
  const [loading, setLoading] = useState(true)
  const { user, profile } = useContext(AuthContext)
  const supabase = createClient()

  useEffect(() => {
    if (profile?.role === 'admin' || profile?.role === 'moderator') {
      fetchDashboardStats()
    }
  }, [profile])

  const fetchDashboardStats = async () => {
    try {
      // Total users
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })

      // Active users (24h)
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const { count: activeUsers24h } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('last_active', yesterday.toISOString())

      // New signups (7d)
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      const { count: newSignups7d } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', weekAgo.toISOString())

      // Total toys
      const { count: totalToys } = await supabase
        .from('toys')
        .select('*', { count: 'exact', head: true })

      // Swaps completed (30d)
      const monthAgo = new Date()
      monthAgo.setDate(monthAgo.getDate() - 30)
      const { count: swapsCompleted30d } = await supabase
        .from('swaps')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'completed')
        .gte('created_at', monthAgo.toISOString())

      // Toys saved (impact counter)
      const { data: impactData } = await supabase
        .from('impact_counter')
        .select('count_value')
        .eq('metric_name', 'toys_saved')
        .single()

      // Total ads
      const { count: totalAds } = await supabase
        .from('ads')
        .select('*', { count: 'exact', head: true })

      // Ad revenue (simplified calculation)
      const { data: adsData } = await supabase
        .from('ads')
        .select('spent_daily')
        .eq('active', true)

      const adRevenue = adsData?.reduce((sum, ad) => sum + (ad.spent_daily || 0), 0) || 0

      setStats({
        totalUsers: totalUsers || 0,
        activeUsers24h: activeUsers24h || 0,
        newSignups7d: newSignups7d || 0,
        totalToys: totalToys || 0,
        swapsCompleted30d: swapsCompleted30d || 0,
        toysSaved: impactData?.count_value || 0,
        totalAds: totalAds || 0,
        adRevenue
      })
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!profile || !['admin', 'moderator'].includes(profile.role)) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
            <p className="text-gray-600">You don't have permission to access the admin dashboard.</p>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-8"></div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg shadow-sm p-6">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {profile.display_name}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <span className="text-2xl">👥</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalUsers.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <span className="text-2xl">🟢</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active (24h)</p>
                <p className="text-2xl font-bold text-gray-900">{stats.activeUsers24h.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <span className="text-2xl">📈</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">New Signups (7d)</p>
                <p className="text-2xl font-bold text-gray-900">{stats.newSignups7d.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <span className="text-2xl">🧸</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Toys</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalToys.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <span className="text-2xl">🤝</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Swaps (30d)</p>
                <p className="text-2xl font-bold text-gray-900">{stats.swapsCompleted30d.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <span className="text-2xl">🌱</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Toys Saved</p>
                <p className="text-2xl font-bold text-gray-900">{stats.toysSaved.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <span className="text-2xl">📢</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Ads</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalAds.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <span className="text-2xl">💰</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Ad Revenue</p>
                <p className="text-2xl font-bold text-gray-900">${stats.adRevenue.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">User Management</h3>
            <p className="text-gray-600 mb-4">Manage users, roles, and permissions</p>
            <Link
              href="/admin/users"
              className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Manage Users →
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Toy Moderation</h3>
            <p className="text-gray-600 mb-4">Review and moderate toy listings</p>
            <Link
              href="/admin/toys"
              className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Moderate Toys →
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Swap Management</h3>
            <p className="text-gray-600 mb-4">Monitor and manage swap requests</p>
            <Link
              href="/admin/swaps"
              className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Manage Swaps →
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Ad Management</h3>
            <p className="text-gray-600 mb-4">Create and manage advertisements</p>
            <Link
              href="/admin/ads"
              className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Manage Ads →
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Analytics</h3>
            <p className="text-gray-600 mb-4">View detailed analytics and reports</p>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
            >
              View Analytics →
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Security</h3>
            <p className="text-gray-600 mb-4">Monitor security and rate limiting</p>
            <Link
              href="/admin/security"
              className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Security Dashboard →
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          <div className="text-center py-8 text-gray-500">
            <p>Recent activity will be displayed here</p>
            <p className="text-sm">This feature will show recent user actions, new toys, and swap requests</p>
          </div>
        </div>
      </div>
    </div>
  )
}
