'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import { AuthContext } from '@/components/auth/AuthProvider'
import { useContext } from 'react'
import Header from '@/components/Header'
import Link from 'next/link'
import Image from 'next/image'

interface Toy {
  id: string
  title: string
  description: string
  category: string
  images: string[]
  status: string
  created_at: string
  view_count: number
  like_count: number
}

interface Swap {
  id: string
  status: string
  message: string
  created_at: string
  toys: {
    id: string
    title: string
    images: string[]
  }
  profiles: {
    display_name: string
    avatar_url: string | null
  }
}

export default function ProfilePage() {
  const [toys, setToys] = useState<Toy[]>([])
  const [swaps, setSwaps] = useState<Swap[]>([])
  const [loading, setLoading] = useState(true)
  const { user, profile } = useContext(AuthContext)
  const supabase = createClient()

  useEffect(() => {
    if (user) {
      fetchUserData()
    }
  }, [user])

  const fetchUserData = async () => {
    if (!user) return

    // Fetch user's toys
    const { data: toysData } = await supabase
      .from('toys')
      .select('*')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })

    // Fetch user's swaps
    const { data: swapsData } = await supabase
      .from('swaps')
      .select(`
        id,
        status,
        message,
        created_at,
        toys:toy_id (
          id,
          title,
          images
        ),
        profiles:from_user (
          display_name,
          avatar_url
        )
      `)
      .eq('to_user', user.id)
      .order('created_at', { ascending: false })

    setToys(toysData || [])
    setSwaps((swapsData || []) as unknown as Swap[])
    setLoading(false)
  }

  const handleSwapAction = async (swapId: string, action: 'accepted' | 'rejected' | 'completed') => {
    const { error } = await supabase
      .from('swaps')
      .update({ 
        status: action,
        updated_at: new Date().toISOString()
      })
      .eq('id', swapId)

    if (!error) {
      fetchUserData() // Refresh data
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-8"></div>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
              <div className="space-y-4">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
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
          <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
          <p className="text-gray-600 mt-2">
            Welcome back, {profile?.display_name || user?.email}!
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Profile Info */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center mb-4">
                {profile?.avatar_url ? (
                  <Image
                    src={profile.avatar_url}
                    alt={profile.display_name}
                    width={64}
                    height={64}
                    className="rounded-full"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-xl text-gray-600">
                      {(profile?.display_name || user?.email || 'U').charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="ml-4">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {profile?.display_name || 'User'}
                  </h2>
                  <p className="text-gray-600">{user?.email}</p>
                </div>
              </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div>Member since: {new Date(profile?.created_at || '').toLocaleDateString()}</div>
                <div>Toys listed: {toys.length}</div>
                <div>Swaps completed: {swaps.filter(s => s.status === 'completed').length}</div>
              </div>

              <Link
                href="/profile/edit"
                className="mt-4 block w-full text-center bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors"
              >
                Edit Profile
              </Link>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* My Toys */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">My Toys</h2>
                <Link
                  href="/toys/new"
                  className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  List New Toy
                </Link>
              </div>

              {toys.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">🧸</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No toys listed yet</h3>
                  <p className="text-gray-600 mb-4">Start by listing your first toy!</p>
                  <Link
                    href="/toys/new"
                    className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
                  >
                    List Your First Toy
                  </Link>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {toys.map((toy) => (
                    <div key={toy.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start space-x-4">
                        {toy.images && toy.images.length > 0 ? (
                          <Image
                            src={toy.images[0]}
                            alt={toy.title}
                            width={80}
                            height={80}
                            className="rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                            <span className="text-gray-400 text-2xl">🧸</span>
                          </div>
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 truncate">{toy.title}</h3>
                          <p className="text-sm text-gray-600 line-clamp-2">{toy.description}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              toy.status === 'available' ? 'bg-green-100 text-green-800' :
                              toy.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              toy.status === 'swapped' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {toy.status}
                            </span>
                            <div className="flex items-center space-x-2 text-sm text-gray-500">
                              <span>👁️ {toy.view_count}</span>
                              <span>❤️ {toy.like_count}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-3 flex justify-end space-x-2">
                        <Link
                          href={`/toys/${toy.id}`}
                          className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                        >
                          View
                        </Link>
                        <Link
                          href={`/toys/${toy.id}/edit`}
                          className="text-gray-600 hover:text-gray-700 text-sm font-medium"
                        >
                          Edit
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Swap Requests */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Swap Requests</h2>
                <Link
                  href="/swaps"
                  className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                >
                  View All
                </Link>
              </div>

              {swaps.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">🤝</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No swap requests yet</h3>
                  <p className="text-gray-600">When someone requests to swap for your toys, you'll see them here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {swaps.slice(0, 3).map((swap) => (
                    <div key={swap.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start space-x-4">
                        {swap.toys.images && swap.toys.images.length > 0 ? (
                          <Image
                            src={swap.toys.images[0]}
                            alt={swap.toys.title}
                            width={60}
                            height={60}
                            className="rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-15 h-15 bg-gray-200 rounded-lg flex items-center justify-center">
                            <span className="text-gray-400 text-xl">🧸</span>
                          </div>
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-2">
                            {swap.profiles.avatar_url ? (
                              <Image
                                src={swap.profiles.avatar_url}
                                alt={swap.profiles.display_name}
                                width={24}
                                height={24}
                                className="rounded-full"
                              />
                            ) : (
                              <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
                                <span className="text-xs text-gray-600">
                                  {swap.profiles.display_name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <span className="font-semibold text-gray-900">{swap.profiles.display_name}</span>
                            <span className="text-sm text-gray-500">
                              wants to swap for
                            </span>
                            <span className="font-medium text-gray-900">{swap.toys.title}</span>
                          </div>
                          
                          {swap.message && (
                            <p className="text-sm text-gray-600 mb-3">"{swap.message}"</p>
                          )}
                          
                          <div className="flex items-center justify-between">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              swap.status === 'requested' ? 'bg-yellow-100 text-yellow-800' :
                              swap.status === 'accepted' ? 'bg-green-100 text-green-800' :
                              swap.status === 'rejected' ? 'bg-red-100 text-red-800' :
                              swap.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {swap.status}
                            </span>
                            
                            {swap.status === 'requested' && (
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleSwapAction(swap.id, 'accepted')}
                                  className="bg-green-600 text-white px-3 py-1 rounded text-sm font-medium hover:bg-green-700"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={() => handleSwapAction(swap.id, 'rejected')}
                                  className="bg-red-600 text-white px-3 py-1 rounded text-sm font-medium hover:bg-red-700"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            
                            {swap.status === 'accepted' && (
                              <button
                                onClick={() => handleSwapAction(swap.id, 'completed')}
                                className="bg-blue-600 text-white px-3 py-1 rounded text-sm font-medium hover:bg-blue-700"
                              >
                                Mark Complete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
