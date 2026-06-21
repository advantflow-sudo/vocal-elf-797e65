// Edge function: notify-recruiting-application
// Sends an admin email when a new recruiting application is submitted.
// Gracefully no-ops (returns 200) if email infrastructure isn't set up yet,
// so the form submission still succeeds.
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface Payload {
  applicationId?: string
  name: string
  email: string
  phone: string
  city?: string | null
  country?: string | null
  experience_years: number
  specialties?: string | null
  portfolio?: string | null
  bio: string
}

const ADMIN_RECIPIENT = 'bsmarter931@gmail.com'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = (await req.json()) as Payload
    if (!body?.name || !body?.email || !body?.phone || !body?.bio) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, serviceKey)

    const subject = `New barber application — ${body.name}`
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #111;">
        <div style="background:#0a0a0a; padding:24px; text-align:center; color:#f5f5f5;">
          <h1 style="margin:0; font-family: Georgia, serif; color:#d4a73a;">New Recruiting Application</h1>
          <p style="margin:8px 0 0; opacity:0.8;">Barber Smart Official — CutRun</p>
        </div>
        <div style="padding:24px; background:#ffffff;">
          <h2 style="margin:0 0 12px;">${escapeHtml(body.name)}</h2>
          <p style="margin:0 0 4px;"><strong>Email:</strong> <a href="mailto:${escapeAttr(body.email)}">${escapeHtml(body.email)}</a></p>
          <p style="margin:0 0 4px;"><strong>Phone:</strong> <a href="tel:${escapeAttr(body.phone.replace(/\s+/g, ''))}">${escapeHtml(body.phone)}</a></p>
          <p style="margin:0 0 4px;"><strong>Location:</strong> ${escapeHtml([body.city, body.country].filter(Boolean).join(', ') || '—')}</p>
          <p style="margin:0 0 4px;"><strong>Experience:</strong> ${Number(body.experience_years)} years</p>
          ${body.specialties ? `<p style="margin:12px 0 4px;"><strong>Specialties:</strong> ${escapeHtml(body.specialties)}</p>` : ''}
          ${body.portfolio ? `<p style="margin:4px 0;"><strong>Portfolio:</strong> <a href="${escapeAttr(absoluteUrl(body.portfolio))}">${escapeHtml(body.portfolio)}</a></p>` : ''}
          <p style="margin:16px 0 6px;"><strong>About:</strong></p>
          <p style="margin:0; white-space:pre-wrap; line-height:1.5;">${escapeHtml(body.bio)}</p>
        </div>
        <div style="padding:16px; background:#f4f4f4; text-align:center; font-size:12px; color:#555;">
          Review in dashboard → Recruiting
        </div>
      </div>
    `

    let emailStatus: 'sent' | 'skipped' | 'failed' = 'skipped'
    let emailError: string | null = null

    // Try the Lovable transactional email pipeline if it's set up.
    // If not, silently skip so submissions still succeed.
    try {
      const { error } = await supabase.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'recruiting-notification',
          recipientEmail: ADMIN_RECIPIENT,
          idempotencyKey: `recruiting-${body.applicationId ?? crypto.randomUUID()}`,
          templateData: { ...body, html, subject },
        },
      })
      if (error) throw error
      emailStatus = 'sent'
    } catch (err: any) {
      const msg = String(err?.message || err || '')
      // If the email function doesn't exist or template missing, fall back silently
      if (msg.includes('not found') || msg.includes('404') || msg.includes('template')) {
        emailStatus = 'skipped'
      } else {
        emailStatus = 'failed'
        emailError = msg.slice(0, 500)
      }
    }

    return new Response(
      JSON.stringify({ ok: true, emailStatus, emailError, applicationId: body.applicationId ?? null }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message ?? 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttr(input: string): string {
  return escapeHtml(input)
}

function absoluteUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url
  if (url.startsWith('@')) return `https://instagram.com/${url.slice(1)}`
  return `https://${url}`
}
