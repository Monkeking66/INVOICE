import { NextRequest, NextResponse } from 'next/server'

// Debug: log env variables (do not log secrets in production!)
console.log('SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
console.log('SERVICE_ROLE_KEY exists:', !!process.env.SUPABASE_SERVICE_ROLE_KEY)

export async function POST(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !service) {
    return NextResponse.json({ error: 'Missing Supabase environment variables on server.' }, { status: 500 })
  }
  const { email } = await req.json()
  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 })
  }

  const apiUrl = `${url}/auth/v1/admin/users?email=${encodeURIComponent(email)}`
  const res = await fetch(apiUrl, {
    headers: {
      apiKey: service,
      Authorization: `Bearer ${service}`,
    },
  })
  if (!res.ok) {
    const error = await res.text()
    console.error('Supabase REST Admin API error:', error)
    return NextResponse.json({ error }, { status: 500 })
  }
  const data = await res.json()
  const user = data.users?.[0]
  if (!user) {
    return NextResponse.json({ exists: false })
  }
  return NextResponse.json({ exists: true, confirmed: !!user.email_confirmed_at })
} 