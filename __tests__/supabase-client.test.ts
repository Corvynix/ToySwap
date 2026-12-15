import { createClient } from '@/lib/supabase/client'

// Covers the no-configuration path the README advertises: the app must render
// (with empty data) before anyone has created a Supabase project.
describe('createClient without Supabase env', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    jest.restoreAllMocks()
  })

  it('resolves queries to empty data instead of throwing', async () => {
    const supabase = createClient()

    const { data, error } = await supabase.from('toys').select('*')

    expect(data).toEqual([])
    expect(error).toBeNull()
  })

  it('reports a clear error for auth calls', async () => {
    const supabase = createClient()

    const { error } = await supabase.auth.signInWithPassword({
      email: 'test@example.com',
      password: 'password123',
    })

    expect(error?.message).toMatch(/not configured/i)
  })

  it('does not throw when signing out or subscribing to changes', async () => {
    const supabase = createClient()

    await expect(supabase.auth.signOut()).resolves.toEqual({ error: null })
    expect(() =>
      supabase
        .channel('impact_counter_changes')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'impact_counter' }, () => {})
        .subscribe()
    ).not.toThrow()
  })
})
