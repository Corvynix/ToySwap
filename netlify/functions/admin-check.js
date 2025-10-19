// Admin check endpoint
const { requireAdmin } = require('./jwt-verify')
const { checkRateLimit, getClientIP } = require('./_shared/rateLimiter')

exports.handler = async (event, context) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
      },
      body: ''
    }
  }

  try {
    // Rate limiting
    const ip = getClientIP(event)
    const rateLimitResult = await checkRateLimit(null, ip, '/admin-check')
    
    if (!rateLimitResult.allowed) {
      return {
        statusCode: 429,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: rateLimitResult.reason })
      }
    }

    // Verify admin access
    const authResult = await requireAdmin(event)
    
    if (authResult.statusCode) {
      return authResult
    }

    const user = authResult.user

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
      },
      body: JSON.stringify({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          role: user.profile.role,
          display_name: user.profile.display_name
        }
      })
    }
  } catch (error) {
    console.error('Admin check error:', error)
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: 'Internal server error' })
    }
  }
}
