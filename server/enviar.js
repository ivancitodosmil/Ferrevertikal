// Envío de correos con la cuenta de Gmail de la tienda.
// Variables en Vercel: GMAIL_USER, GMAIL_APP_PASSWORD (secreta) y PEDIDOS_CORREOS (destinatarios, separados por coma).
import nodemailer from 'nodemailer'

const destinos = () => (process.env.PEDIDOS_CORREOS || '').split(',').map((c) => c.trim()).filter(Boolean)
const clave = () => process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '')
export const correoListo = () => !!(process.env.GMAIL_USER && clave() && destinos().length)
export const esCorreo = (t) => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(t || '')

/** Envía { subject, html, text } a los jefes, con hasta 3 intentos. Responder le escribe al cliente si dejó su correo. */
export async function enviar({ nombre, cliente, ref, ...contenido }) {
  const user = process.env.GMAIL_USER
  const correo = { from: { name: nombre, address: user }, to: destinos(), ...contenido, ...(esCorreo(cliente) ? { replyTo: cliente } : {}) }
  const gmail = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass: clave() }, connectionTimeout: 10_000, socketTimeout: 15_000 })
  for (let intento = 1; ; intento++) {
    try { await gmail.sendMail(correo); return true } catch (e) {
      console.error(`[correo] ${ref} intento ${intento}:`, e.code, e.responseCode)
      if (intento === 3 || e.code === 'EAUTH') return false
      await new Promise((ok) => setTimeout(ok, 1500 * intento))
    }
  }
}
