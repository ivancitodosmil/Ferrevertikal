// Formulario de Contacto: el mensaje llega por correo a los jefes. No se guarda en el panel, porque no es un pedido.
import { correoMensaje } from '../server/correo.js'
import { correoListo, enviar, esCorreo } from '../server/enviar.js'

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

// Freno básico por visitante, en la memoria de cada instancia
const visitas = new Map()
function pasoLimite(ip, max = 5, ms = 10 * 60_000) {
  const now = Date.now()
  if (visitas.size > 5000) visitas.clear()
  const v = (visitas.get(ip) || []).filter((t) => now - t < ms)
  if (v.length >= max) return true
  visitas.set(ip, [...v, now])
  return false
}

export async function POST(request) {
  const origen = request.headers.get('origin')
  if (!origen || URL.parse(origen)?.host !== request.headers.get('host')) return json({ error: 'Petición no permitida.' }, 403)
  const b = (await request.json().catch(() => null)) || {}
  const campo = (k, max) => (typeof b[k] === 'string' ? b[k].trim().slice(0, max) : '')
  const m = { customer_name: campo('customer_name', 80).replace(/\s+/g, ' '), phone: campo('phone', 30), email: campo('email', 120), message: campo('message', 2000) }
  if (campo('web', 10)) return json({ ok: true }) // casilla oculta: solo la llenan los robots
  if (!m.customer_name || !m.message) return json({ error: 'Escribe tu nombre y qué necesitas.' }, 400)
  if (m.phone.replace(/\D/g, '').length < 7) return json({ error: 'Revisa tu teléfono para poder llamarte.' }, 400)
  if (m.email && !esCorreo(m.email)) return json({ error: 'Revisa tu correo, parece incompleto.' }, 400)
  if (pasoLimite((request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim())) return json({ error: 'Ya enviaste varios mensajes. Escríbenos por WhatsApp.' }, 429)

  const ok = correoListo() && await enviar({ nombre: 'Mensajes Ferre Vertikal', cliente: m.email, ref: 'contacto', ...correoMensaje(m) })
  return ok ? json({ ok: true }) : json({ error: 'No se pudo enviar tu mensaje. Escríbenos por WhatsApp.' }, 502)
}
