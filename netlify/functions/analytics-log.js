// Analytics logging endpoint
const { supabase } = require('./_shared/supabase')
const { verifyJWT } = require('./jwt-verify')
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
    const rateLimitResult = await checkRateLimit(null, ip, '/analytics-log')
    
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

    const { eventType, meta = {} } = JSON.parse(event.body || '{}')

    if (!eventType) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'eventType is required' })
      }
    }

    // Try to get user from JWT (optional)
    let userId = null
    const authResult = await verifyJWT(event)
    if (authResult.valid) {
      userId = authResult.user.id
    }

    // Log analytics event
    const { data, error } = await supabase
      .from('analytics')
      .insert({
        event_type: eventType,
        user_id: userId,
        meta: meta,
        ip_address: ip,
        user_agent: event.headers['user-agent'],
        referrer: event.headers.referer,
        page_url: meta.page_url || 'unknown'
      })
      .select()
      .single()

    if (error) {
      console.error('Analytics logging error:', error)
      return {
        statusCode: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Failed to log analytics event' })
      }
    }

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
        event_id: data.event_id
      })
    }
  } catch (error) {
    console.error('Analytics log error:', error)
    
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
