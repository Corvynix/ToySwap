// Generate signed upload URLs for Supabase Storage
const { supabase } = require('./_shared/supabase')
const { requireAuth } = require('./jwt-verify')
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
    const rateLimitResult = await checkRateLimit(null, ip, '/signed-upload')
    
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

    // Verify authentication
    const authResult = await requireAuth(event)
    
    if (authResult.statusCode) {
      return authResult
    }

    const user = authResult.user
    const { filePath, fileType } = JSON.parse(event.body || '{}')

    if (!filePath || !fileType) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'filePath and fileType are required' })
      }
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(fileType)) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Invalid file type' })
      }
    }

    // Generate signed URL for upload
    const { data, error } = await supabase.storage
      .from('toys')
      .createSignedUploadUrl(filePath)

    if (error) {
      console.error('Signed URL generation error:', error)
      return {
        statusCode: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Failed to generate signed URL' })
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
        signedUrl: data.signedUrl,
        path: data.path,
        token: data.token
      })
    }
  } catch (error) {
    console.error('Signed upload error:', error)
    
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
