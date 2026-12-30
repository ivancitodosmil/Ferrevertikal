// Correo a los jefes por cada pedido. Lo llama la base de datos (trigger orders_avisar) con el código del pedido.
// Aquí no se confía en quien llama: el pedido se lee de la base y claim_order_notice lo entrega una sola vez,
// así nadie puede repetir correos ni inventar pedidos.
// Variables en Vercel: GMAIL_USER, GMAIL_APP_PASSWORD (secreta) y PEDIDOS_CORREOS (separados por coma).
import nodemailer from 'nodemailer'
import { correoPedido } from '../server/correo.js'

const env = (...names) => names.map((n) => process.env[n]).find(Boolean)
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request) {
  const user = env('GMAIL_USER')
  const pass = env('GMAIL_APP_PASSWORD')?.replace(/\s/g, '')
  const to = (env('PEDIDOS_CORREOS') || '').split(',').map((c) => c.trim()).filter(Boolean)
  if (!user || !pass || !to.length) return json({ error: 'El correo de pedidos no está configurado.' }, 503)
  const { code } = (await request.json().catch(() => null)) || {}
  if (typeof code !== 'string' || !/^FV-[A-Z0-9-]{4,24}$/.test(code)) return json({ error: 'Código no válido.' }, 400)

  const url = env('VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL')
  const key = env('VITE_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
  const r = await fetch(`${url}/rest/v1/rpc/claim_order_notice`, {
    method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code }), signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  if (!r?.ok) {
    console.error('[aviso] Supabase', r?.status)
    return json({ error: 'No se pudo leer el pedido.' }, 502)
  }
  const pedido = await r.json()
  if (!pedido) return json({ ok: true, enviado: false }) // no existe, ya se avisó o aún no está pagado

  const correo = { from: { name: 'Pedidos Ferre Vertikal', address: user }, to, ...correoPedido(pedido) }
  if (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(pedido.email || '')) correo.replyTo = pedido.email
  const gmail = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass }, connectionTimeout: 10_000, socketTimeout: 15_000 })
  for (let intento = 1; ; intento++) {
    try {
      await gmail.sendMail(correo)
      return json({ ok: true, enviado: true })
    } catch (e) {
      console.error(`[aviso] ${code} intento ${intento}:`, e.code, e.responseCode)
      if (intento === 3 || e.code === 'EAUTH') return json({ error: 'No se pudo enviar el correo.' }, 502)
      await new Promise((ok) => setTimeout(ok, 1500 * intento))
    }
  }
}
