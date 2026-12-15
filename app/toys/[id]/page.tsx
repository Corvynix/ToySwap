'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import { AuthContext } from '@/components/auth/AuthProvider'
import { useContext } from 'react'
import Header from '@/components/Header'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'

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
    id: string
    display_name: string
    avatar_url: string | null
  }
}

interface Comment {
  id: string
  body: string
  created_at: string
  profiles: {
    display_name: string
    avatar_url: string | null
  }
}

export default function ToyDetailPage() {
  const [toy, setToy] = useState<Toy | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [newComment, setNewComment] = useState('')
  const [isLiked, setIsLiked] = useState(false)
  const [showSwapModal, setShowSwapModal] = useState(false)
  const [swapMessage, setSwapMessage] = useState('')
  const { user } = useContext(AuthContext)
  const params = useParams()
  const toyId = params.id as string
  const supabase = createClient()

  useEffect(() => {
    if (toyId) {
      fetchToy()
      fetchComments()
      checkIfLiked()
      incrementViewCount()
    }
  }, [toyId, user])

  const fetchToy = async () => {
    const { data, error } = await supabase
      .from('toys')
      .select(`
        *,
        profiles:owner_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('id', toyId)
      .single()

    if (error) {
      console.error('Error fetching toy:', error)
    } else {
      setToy(data)
    }
    setLoading(false)
  }

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select(`
        id,
        body,
        created_at,
        profiles:user_id (
          display_name,
          avatar_url
        )
      `)
      .eq('toy_id', toyId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching comments:', error)
    } else {
      setComments((data || []) as unknown as Comment[])
    }
  }

  const checkIfLiked = async () => {
    if (!user) return

    const { data } = await supabase
      .from('likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('toy_id', toyId)
      .single()

    setIsLiked(!!data)
  }

  const incrementViewCount = async () => {
    if (toy) {
      await supabase
        .from('toys')
        .update({ view_count: toy.view_count + 1 })
        .eq('id', toyId)
    }
  }

  const handleLike = async () => {
    if (!user) return

    if (isLiked) {
      await supabase
        .from('likes')
        .delete()
        .eq('user_id', user.id)
        .eq('toy_id', toyId)
    } else {
      await supabase
        .from('likes')
        .insert({
          user_id: user.id,
          toy_id: toyId
        })
    }

    setIsLiked(!isLiked)
    fetchToy() // Refresh toy data
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newComment.trim()) return

    const { error } = await supabase
      .from('comments')
      .insert({
        user_id: user.id,
        toy_id: toyId,
        body: newComment.trim()
      })

    if (error) {
      console.error('Error adding comment:', error)
    } else {
      setNewComment('')
      fetchComments()
    }
  }

  const handleSwapRequest = async () => {
    if (!user || !toy || !swapMessage.trim()) return

    const { error } = await supabase
      .from('swaps')
      .insert({
        from_user: user.id,
        to_user: toy.profiles.id,
        toy_id: toyId,
        message: swapMessage.trim()
      })

    if (error) {
      console.error('Error creating swap request:', error)
    } else {
      setShowSwapModal(false)
      setSwapMessage('')
      // Show success message
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="h-96 bg-gray-200 rounded"></div>
              <div className="space-y-4">
                <div className="h-6 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!toy) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Toy not found</h1>
            <Link href="/feed" className="text-indigo-600 hover:text-indigo-700">
              Back to Browse Toys
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Images */}
          <div>
            {toy.images && toy.images.length > 0 ? (
              <div className="space-y-4">
                <div className="aspect-square relative">
                  <Image
                    src={toy.images[0]}
                    alt={toy.title}
                    fill
                    className="object-cover rounded-lg"
                  />
                </div>
                {toy.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {toy.images.slice(1, 5).map((image, index) => (
                      <div key={index} className="aspect-square relative">
                        <Image
                          src={image}
                          alt={`${toy.title} ${index + 2}`}
                          fill
                          className="object-cover rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-square bg-gray-200 rounded-lg flex items-center justify-center">
                <span className="text-gray-400 text-6xl">🧸</span>
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-3xl font-bold text-gray-900">{toy.title}</h1>
              <button
                onClick={handleLike}
                className={`text-2xl ${isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'}`}
              >
                ❤️ {toy.like_count}
              </button>
            </div>

            <div className="flex items-center mb-4">
              {toy.profiles.avatar_url ? (
                <Image
                  src={toy.profiles.avatar_url}
                  alt={toy.profiles.display_name}
                  width={40}
                  height={40}
                  className="rounded-full"
                />
              ) : (
                <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-sm text-gray-600">
                    {toy.profiles.display_name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <span className="ml-3 text-lg text-gray-700">{toy.profiles.display_name}</span>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center">
                <span className="font-semibold text-gray-700 w-20">Category:</span>
                <span className="text-gray-600">{toy.category}</span>
              </div>
              <div className="flex items-center">
                <span className="font-semibold text-gray-700 w-20">Age:</span>
                <span className="text-gray-600">{toy.age_range}</span>
              </div>
              <div className="flex items-center">
                <span className="font-semibold text-gray-700 w-20">Condition:</span>
                <span className="text-gray-600">{toy.condition}</span>
              </div>
              {toy.brand && (
                <div className="flex items-center">
                  <span className="font-semibold text-gray-700 w-20">Brand:</span>
                  <span className="text-gray-600">{toy.brand}</span>
                </div>
              )}
            </div>

            <div className="mb-6">
              <h3 className="font-semibold text-gray-700 mb-2">Description</h3>
              <p className="text-gray-600 leading-relaxed">{toy.description}</p>
            </div>

            {toy.tags && toy.tags.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-700 mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {toy.tags.map((tag, index) => (
                    <span key={index} className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {user && user.id !== toy.profiles.id && (
              <button
                onClick={() => setShowSwapModal(true)}
                className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
              >
                Request Swap
              </button>
            )}
          </div>
        </div>

        {/* Comments Section */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Comments</h2>
          
          {user && (
            <form onSubmit={handleComment} className="mb-8">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                rows={3}
              />
              <button
                type="submit"
                disabled={!newComment.trim()}
                className="mt-2 bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                Add Comment
              </button>
            </form>
          )}

          <div className="space-y-4">
            {comments.map((comment) => (
              <div key={comment.id} className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center mb-2">
                  {comment.profiles.avatar_url ? (
                    <Image
                      src={comment.profiles.avatar_url}
                      alt={comment.profiles.display_name}
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <span className="text-xs text-gray-600">
                        {comment.profiles.display_name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className="ml-3 font-semibold text-gray-700">{comment.profiles.display_name}</span>
                  <span className="ml-auto text-sm text-gray-500">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-gray-600">{comment.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Swap Request Modal */}
      {showSwapModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Request Swap</h3>
            <textarea
              value={swapMessage}
              onChange={(e) => setSwapMessage(e.target.value)}
              placeholder="Tell the owner why you'd like to swap for this toy..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              rows={4}
            />
            <div className="flex justify-end space-x-3 mt-4">
              <button
                onClick={() => setShowSwapModal(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSwapRequest}
                disabled={!swapMessage.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
