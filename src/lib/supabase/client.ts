import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

export function createClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (!supabaseUrl || !supabaseAnonKey) {
        console.warn('Supabase credentials not configured. Using mock client.')
        // Return a mock client for development
        return {
          auth: {
            signUp: () => Promise.resolve({ data: { user: null }, error: { message: 'Supabase not configured' } }),
            signIn: () => Promise.resolve({ data: { user: null }, error: { message: 'Supabase not configured' } }),
            signInWithPassword: () => Promise.resolve({ data: { user: null, session: null }, error: { message: 'Supabase not configured' } }),
            signOut: () => Promise.resolve({ error: null }),
            getUser: () => Promise.resolve({ data: { user: null }, error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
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
          }),
          channel: (name: string) => ({
            on: (event: string, callback: (...args: unknown[]) => void) => ({
              subscribe: () => Promise.resolve({ status: 'SUBSCRIBED' })
            })
          }),
          storage: {
            from: () => ({
              upload: () => Promise.resolve({ data: null, error: { message: 'Supabase not configured' } }),
              getPublicUrl: () => ({ data: { publicUrl: '' } }),
              createSignedUploadUrl: () => Promise.resolve({ data: null, error: { message: 'Supabase not configured' } })
            })
          }
        } as unknown as SupabaseClient
      }

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}
