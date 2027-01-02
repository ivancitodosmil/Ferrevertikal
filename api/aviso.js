// Correo a los jefes por cada pedido directo (entrega o retiro). Los de WhatsApp no se envían. Lo llama la base de datos (trigger orders_avisar) con el código del pedido.
// Aquí no se confía en quien llama: el pedido se lee de la base y claim_order_notice lo entrega una sola vez,
// así nadie puede repetir correos ni inventar pedidos.
import { correoPedido } from '../server/correo.js'
import { correoListo, enviar } from '../server/enviar.js'

const env = (...names) => names.map((n) => process.env[n]).find(Boolean)
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request) {
  if (!correoListo()) return json({ error: 'El correo de pedidos no está configurado.' }, 503)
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

  if (pedido.channel === 'whatsapp') return json({ ok: true, enviado: false }) // ese pedido ya le llega a Mónica por WhatsApp
  const ok = await enviar({ nombre: 'Pedidos Ferre Vertikal', cliente: pedido.email, ref: code, ...correoPedido(pedido) })
  return ok ? json({ ok: true, enviado: true }) : json({ error: 'No se pudo enviar el correo.' }, 502)
}
