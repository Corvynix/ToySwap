import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { SupabaseClient } from '@supabase/supabase-js'

export async function createClient(): Promise<SupabaseClient> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (!supabaseUrl || !supabaseAnonKey) {
        console.warn('Supabase credentials not configured. Using mock client.')
        // Return a mock client for development
        return {
          auth: {
            getUser: () => Promise.resolve({ data: { user: null }, error: null }),
            exchangeCodeForSession: () => Promise.resolve({ data: { session: null }, error: { message: 'Supabase not configured' } })
          },
          from: (table: string) => ({
            select: (columns = '*') => ({
              data: [],
              error: null,
              eq: function(column: string, value: unknown) { return this },
              single: () => ({ data: null, error: { message: 'Supabase not configured' } }),
              order: function(column: string, options?: unknown) { return this },
              limit: function(count: number) { return this },
              range: function(from: number, to: number) { return this }
            }),
            insert: () => ({ data: null, error: { message: 'Supabase not configured' } }),
            update: () => ({ data: null, error: { message: 'Supabase not configured' } }),
            delete: () => ({ data: null, error: { message: 'Supabase not configured' } }),
            eq: function(column: string, value: unknown) { return this },
            single: () => ({ data: null, error: { message: 'Supabase not configured' } })
          })
        } as unknown as SupabaseClient
      }

  const cookieStore = await cookies()

  return createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
}
