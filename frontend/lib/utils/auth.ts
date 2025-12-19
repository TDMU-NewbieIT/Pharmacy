// app/lib/utils/auth.ts
import { NextRequest, NextResponse } from 'next/server'

// API Key validation for crawler endpoints
const VALID_API_KEYS = process.env.API_KEYS?.split(',') || []
const ADMIN_API_KEY = process.env.ADMIN_API_KEY

export async function verifyApiKey(request: NextRequest): Promise<NextResponse | null> {
  // Skip authentication in development mode for easier testing
  if (process.env.NODE_ENV === 'development' && process.env.SKIP_AUTH === 'true') {
    return null
  }

  // Get API key from headers or query params
  const apiKey = 
    request.headers.get('x-api-key') || 
    request.headers.get('authorization')?.replace('Bearer ', '') ||
    request.nextUrl.searchParams.get('apiKey')

  if (!apiKey) {
    return NextResponse.json(
      { 
        status: 'error', 
        message: 'API key required',
        hint: 'Add x-api-key header or apiKey query parameter'
      },
      { status: 401 }
    )
  }

  // Check if API key is valid
  if (!VALID_API_KEYS.includes(apiKey) && apiKey !== ADMIN_API_KEY) {
    return NextResponse.json(
      { 
        status: 'error', 
        message: 'Invalid API key',
        hint: 'Check your API key or contact administrator'
      },
      { status: 403 }
    )
  }

  return null
}

// Rate limiting implementation
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()
const RATE_LIMIT_WINDOW = 15 * 60 * 1000 // 15 minutes
const MAX_REQUESTS = 100 // Max requests per window

export function checkRateLimit(ip: string): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now()
  const windowStart = now - RATE_LIMIT_WINDOW

  // Clean up old entries
  for (const [key, value] of rateLimitStore.entries()) {
    if (value.resetTime < windowStart) {
      rateLimitStore.delete(key)
    }
  }

  const clientData = rateLimitStore.get(ip) || { 
    count: 0, 
    resetTime: now + RATE_LIMIT_WINDOW 
  }

  if (clientData.count >= MAX_REQUESTS) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: clientData.resetTime
    }
  }

  // Increment request count
  clientData.count++
  rateLimitStore.set(ip, clientData)

  return {
    allowed: true,
    remaining: MAX_REQUESTS - clientData.count,
    resetTime: clientData.resetTime
  }
}

// IP address extraction
export function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0] ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

// User role management (simple version)
export enum UserRole {
  ADMIN = 'admin',
  CRAWLER = 'crawler',
  READONLY = 'readonly'
}

export function getUserRole(apiKey: string): UserRole {
  if (apiKey === ADMIN_API_KEY) return UserRole.ADMIN
  if (VALID_API_KEYS.includes(apiKey)) return UserRole.CRAWLER
  return UserRole.READONLY
}

// Permission checking
export function hasPermission(role: UserRole, requiredRole: UserRole): boolean {
  const roleHierarchy = {
    [UserRole.ADMIN]: 3,
    [UserRole.CRAWLER]: 2,
    [UserRole.READONLY]: 1
  }

  return roleHierarchy[role] >= roleHierarchy[requiredRole]
}

// Audit logging
export async function logAudit(
  action: string,
  details: Record<string, any>,
  request?: NextRequest
): Promise<void> {
  const logEntry = {
    timestamp: new Date().toISOString(),
    action,
    ip: request ? getClientIp(request) : 'system',
    userAgent: request?.headers.get('user-agent'),
    ...details
  }

  // In production, you would save to database
  console.log('🔐 Audit Log:', JSON.stringify(logEntry, null, 2))

  // Example: Save to Supabase
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      )

      await supabase
        .from('audit_logs')
        .insert([logEntry])
        .match(console.error)
    }
  } catch (error) {
    console.error('Failed to save audit log:', error)
  }
}