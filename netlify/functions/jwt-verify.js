// JWT verification helper for Netlify Functions
const { supabase } = require('./_shared/supabase')

async function verifyJWT(event) {
  const authHeader = event.headers.authorization || event.headers.Authorization
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false, error: 'No authorization header' }
  }
  
  const token = authHeader.substring(7)
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      return { valid: false, error: 'Invalid token' }
    }
    
    // Get user profile with role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    if (profileError || !profile) {
      return { valid: false, error: 'User profile not found' }
    }
    
    return { 
      valid: true, 
      user: { 
        ...user, 
        profile 
      } 
    }
  } catch (error) {
    console.error('JWT verification error:', error)
    return { valid: false, error: 'Token verification failed' }
  }
}

async function requireAuth(event) {
  const result = await verifyJWT(event)
  
  if (!result.valid) {
    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
      },
      body: JSON.stringify({ error: result.error })
    }
  }
  
  return { user: result.user }
}

async function requireAdmin(event) {
  const authResult = await requireAuth(event)
  
  if (authResult.statusCode) {
    return authResult // Return error response
  }
  
  const user = authResult.user
  
  if (!user.profile || !['admin', 'moderator'].includes(user.profile.role)) {
    return {
      statusCode: 403,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
      },
      body: JSON.stringify({ error: 'Admin access required' })
    }
  }
  
  return { user }
}

module.exports = {
  verifyJWT,
  requireAuth,
  requireAdmin
}
