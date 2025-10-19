// Rate limiting middleware for Netlify Functions
const { supabase } = require('./supabase')

const RATE_LIMITS = {
  per_user: { requests: 10, window: 60 * 1000 }, // 10 requests per minute per user
  per_ip: { requests: 30, window: 60 * 1000 },   // 30 requests per minute per IP
}

async function checkRateLimit(userId, ip, endpoint) {
  const now = new Date()
  const windowStart = new Date(now.getTime() - RATE_LIMITS.per_user.window)
  
  try {
    // Check user rate limit
    if (userId) {
      const { data: userViolations } = await supabase
        .from('rate_limit_violations')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', windowStart.toISOString())
      
      if (userViolations && userViolations.length >= RATE_LIMITS.per_user.requests) {
        await logViolation(userId, ip, endpoint, 'user_rate_limit_exceeded')
        return { allowed: false, reason: 'User rate limit exceeded' }
      }
    }
    
    // Check IP rate limit
    const { data: ipViolations } = await supabase
      .from('rate_limit_violations')
      .select('*')
      .eq('ip', ip)
      .gte('created_at', windowStart.toISOString())
    
    if (ipViolations && ipViolations.length >= RATE_LIMITS.per_ip.requests) {
      await logViolation(userId, ip, endpoint, 'ip_rate_limit_exceeded')
      return { allowed: false, reason: 'IP rate limit exceeded' }
    }
    
    return { allowed: true }
  } catch (error) {
    console.error('Rate limit check error:', error)
    return { allowed: true } // Fail open
  }
}

async function logViolation(userId, ip, endpoint, reason) {
  try {
    await supabase
      .from('rate_limit_violations')
      .insert({
        user_id: userId,
        ip: ip,
        endpoint: endpoint,
        reason: reason
      })
  } catch (error) {
    console.error('Failed to log rate limit violation:', error)
  }
}

function getClientIP(event) {
  return event.headers['x-forwarded-for']?.split(',')[0] || 
         event.headers['x-real-ip'] || 
         event.headers['client-ip'] ||
         'unknown'
}

module.exports = {
  checkRateLimit,
  logViolation,
  getClientIP,
  RATE_LIMITS
}
