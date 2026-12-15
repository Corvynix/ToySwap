// Script to create the first admin user
// Run with: node scripts/seed_admin.js

const { createClient } = require('@supabase/supabase-js')
require('dotenv').config()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function createAdminUser() {
  const email = process.env.FIRST_ADMIN_EMAIL || 'admin@toyswap.com'
  const password = process.env.FIRST_ADMIN_PASSWORD

  if (!password) {
    console.error('FIRST_ADMIN_PASSWORD is required (min 6 characters).')
    process.exit(1)
  }

  const displayName = process.env.FIRST_ADMIN_NAME || 'Admin User'

  try {
    console.log('Creating admin user...')
    
    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        display_name: displayName
      }
    })

    if (authError) {
      console.error('Error creating auth user:', authError)
      return
    }

    console.log('Auth user created:', authData.user.id)

    // Update profile to admin role
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ 
        role: 'admin',
        display_name: displayName
      })
      .eq('id', authData.user.id)

    if (profileError) {
      console.error('Error updating profile:', profileError)
      return
    }

    console.log('✅ Admin user created successfully!')
    console.log('Email:', email)
    console.log('User ID:', authData.user.id)
    console.log('')
    console.log('You can now sign in to the admin dashboard at /admin')

  } catch (error) {
    console.error('Error creating admin user:', error)
  }
}

// Run the script
createAdminUser()
