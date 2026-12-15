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
  location: Record<string, unknown> | null
  age_range: string
  condition: string
  brand: string
  tags: string[]
  is_featured: boolean
  premium_until: string | null
  view_count: number
  like_count: number
  created_at: string
  profiles: {
    display_name: string
    avatar_url: string | null
  }
}

export default function FeedPage() {
  const [toys, setToys] = useState<Toy[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const { user } = useContext(AuthContext)
  const supabase = createClient()

  const categories = [
    'Building & Construction',
    'Arts & Crafts',
    'Vehicles & Transportation',
    'Puzzles & Games',
    'Musical Toys',
    'Science & Learning',
    'Dolls & Accessories',
    'Sports & Outdoor',
    'Board Games',
    'Other'
  ]

  useEffect(() => {
    fetchToys()
  }, [searchQuery, selectedCategory, sortBy])

  const fetchToys = async () => {
    setLoading(true)
    
    let query = supabase
      .from('toys')
      .select(`
        *,
        profiles:owner_id (
          display_name,
          avatar_url
        )
      `)
      .eq('status', 'available')
      .order(sortBy === 'created_at' ? 'created_at' : 'like_count', { ascending: false })

    if (searchQuery) {
      query = query.textSearch('search_vector', searchQuery)
    }

    if (selectedCategory) {
      query = query.eq('category', selectedCategory)
    }

    const { data, error } = await query.limit(20)

    if (error) {
      console.error('Error fetching toys:', error)
    } else {
      setToys(data || [])
    }
    
    setLoading(false)
  }

  const handleLike = async (toyId: string) => {
    if (!user) return

    const { data: existingLike } = await supabase
      .from('likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('toy_id', toyId)
      .single()

    if (existingLike) {
      // Unlike
      await supabase
        .from('likes')
        .delete()
        .eq('id', existingLike.id)
    } else {
      // Like
      await supabase
        .from('likes')
        .insert({
          user_id: user.id,
          toy_id: toyId
        })
    }

    // Refresh toys to update like counts
    fetchToys()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search toys..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
            
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="created_at">Newest First</option>
              <option value="like_count">Most Popular</option>
            </select>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow-sm p-4 animate-pulse">
                <div className="w-full h-48 bg-gray-200 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : toys.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No toys found</h3>
            <p className="text-gray-600 mb-6">
              {searchQuery || selectedCategory 
                ? 'Try adjusting your search criteria' 
                : 'Be the first to list a toy in your area!'
              }
            </p>
            {user && (
              <Link
                href="/toys/new"
                className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
              >
                List Your First Toy
              </Link>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {toys.map((toy) => (
              <div key={toy.id} className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <Link href={`/toys/${toy.id}`}>
                  <div className="relative">
                    {toy.images && toy.images.length > 0 ? (
                      <Image
                        src={toy.images[0]}
                        alt={toy.title}
                        width={300}
                        height={200}
                        className="w-full h-48 object-cover"
                      />
                    ) : (
                      <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                        <span className="text-gray-400 text-4xl">🧸</span>
                      </div>
                    )}
                    
                    {toy.is_featured && (
                      <div className="absolute top-2 left-2 bg-yellow-400 text-yellow-900 px-2 py-1 rounded text-xs font-semibold">
                        Featured
                      </div>
                    )}
                    
                    {toy.premium_until && new Date(toy.premium_until) > new Date() && (
                      <div className="absolute top-2 right-2 bg-purple-500 text-white px-2 py-1 rounded text-xs font-semibold">
                        Premium
                      </div>
                    )}
                  </div>
                </Link>
                
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 line-clamp-2">{toy.title}</h3>
                    <button
                      onClick={() => handleLike(toy.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      ❤️ {toy.like_count}
                    </button>
                  </div>
                  
                  <p className="text-gray-600 text-sm line-clamp-2 mb-3">{toy.description}</p>
                  
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                    <span>{toy.category}</span>
                    <span>{toy.age_range}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      {toy.profiles.avatar_url ? (
                        <Image
                          src={toy.profiles.avatar_url}
                          alt={toy.profiles.display_name}
                          width={24}
                          height={24}
                          className="rounded-full"
                        />
                      ) : (
                        <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
                          <span className="text-xs text-gray-600">
                            {toy.profiles.display_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                      <span className="ml-2 text-sm text-gray-600">{toy.profiles.display_name}</span>
                    </div>
                    
                    <Link
                      href={`/toys/${toy.id}`}
                      className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
