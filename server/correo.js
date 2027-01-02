// Contenido del correo que reciben los jefes por cada pedido. Todo dato del cliente se escapa.
const SITIO = 'https://ferrevertikal.vercel.app'
const CANAL = { whatsapp: 'Por WhatsApp', tarjeta: 'Tarjeta', contraentrega: 'Pago al recibir' }
const ESTADO = { pagado: 'Pagado con tarjeta', pago_por_verificar: 'Pago por verificar en PayPhone Business' }
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const usd = (n) => `$${Number(n || 0).toFixed(2).replace('.', ',')}`

/** Celular ecuatoriano a formato internacional, o null si no parece un teléfono. */
export function celular(t) {
  const n = String(t || '').replace(/\D/g, '').replace(/^0(?=\d{9}$)/, '593')
  return /^\d{10,15}$/.test(n) ? n : null
}

export function correoPedido(o) {
  const tel = celular(o.phone)
  const mapa = o.delivery_lat != null && o.delivery_lng != null ? `https://www.google.com/maps?q=${Number(o.delivery_lat)},${Number(o.delivery_lng)}` : null
  const entrega = o.delivery === 'entrega' ? 'Entrega en obra' : 'Retiro en bodega'
  const aviso = ESTADO[o.status] || ''
  const datos = [
    ['Cliente', o.customer_name], ['Teléfono', o.phone || 'No lo dejó'], ['Correo', o.email], ['Forma', CANAL[o.channel] || o.channel],
    ['Entrega', o.address ? `${entrega}: ${o.address}` : entrega], ['Nota', o.notes],
    ['Fecha', new Date(o.created_at).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short' })],
  ].filter(([, v]) => v)
  const items = o.items || []
  const boton = (href, t, fondo, color) => `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;border-radius:10px;background:${fondo};color:${color};font-weight:bold;text-decoration:none">${t}</a>`
  const td = 'padding:10px 0;border-bottom:1px solid #e6e8eb;vertical-align:top'
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:20px 12px;background:#f1f2f4;font-family:Arial,Helvetica,sans-serif;color:#1b1d21;font-size:15px;line-height:1.45">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden">
<div style="background:#f26b1d;padding:20px 24px"><div style="font-size:14px">Pedido ${esc(o.code)}</div><div style="font-size:26px;font-weight:bold">Nuevo pedido de ${usd(o.total)}</div></div>
<div style="padding:20px 24px">
${aviso ? `<p style="margin:0 0 16px;padding:12px 14px;background:#fff1e8;border-radius:10px">${esc(aviso)}</p>` : ''}
<table role="presentation" style="width:100%;border-collapse:collapse;margin-bottom:18px">${datos.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#5c626b;width:80px;vertical-align:top">${k}</td><td style="padding:4px 0;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>
<div>${tel ? boton(`https://wa.me/${tel}`, 'Escribir al cliente', '#25d366', '#0b2e17') : ''}${boton(`${SITIO}/admin/pedidos`, 'Ver en el panel', '#1b1d21', '#ffffff')}${mapa ? boton(mapa, 'Ver en el mapa', '#e6e8eb', '#1b1d21') : ''}</div>
<table style="width:100%;border-collapse:collapse;margin-top:10px">${items.map((i) => `<tr><td style="${td}"><b>${Number(i.qty)} ${esc(i.unit)}</b> ${esc(i.name)}${i.sku ? `<br><span style="color:#5c626b;font-size:13px">Código ${esc(i.sku)}</span>` : ''}</td><td style="${td};text-align:right;white-space:nowrap">${usd(i.qty * i.price)}</td></tr>`).join('')}
${Number(o.tax) > 0 ? `<tr><td style="padding:10px 0 2px;text-align:right">Subtotal</td><td style="padding:10px 0 2px;text-align:right">${usd(o.subtotal)}</td></tr><tr><td style="text-align:right">IVA</td><td style="text-align:right">${usd(o.tax)}</td></tr>` : ''}
<tr><td style="padding-top:8px;text-align:right;font-weight:bold;font-size:18px">Total</td><td style="padding-top:8px;text-align:right;font-weight:bold;font-size:18px">${usd(o.total)}</td></tr></table>
</div></div></body></html>`
  const text = [`Nuevo pedido ${o.code}: ${usd(o.total)}`, aviso, '', ...datos.map(([k, v]) => `${k}: ${v}`), ...(mapa ? [`Mapa: ${mapa}`] : []), '',
    ...items.map((i) => `- ${i.qty} ${i.unit} x ${i.name}: ${usd(i.qty * i.price)}`), '', `Total: ${usd(o.total)}`, `Panel: ${SITIO}/admin/pedidos`].join('\n')
  return { subject: `Nuevo pedido de ${usd(o.total)}: ${String(o.customer_name).slice(0, 60)} (${o.code})`, html, text }
}

/** Mensaje del formulario de Contacto. */
export function correoMensaje(m) {
  const tel = celular(m.phone)
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:20px 12px;background:#f1f2f4;font-family:Arial,Helvetica,sans-serif;color:#1b1d21;font-size:15px;line-height:1.45">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden">
<div style="background:#f26b1d;padding:20px 24px"><div style="font-size:14px">Mensaje desde la página de Contacto</div><div style="font-size:24px;font-weight:bold">${esc(m.customer_name)}</div></div>
<div style="padding:20px 24px">
<p style="margin:0 0 18px;font-size:17px;white-space:pre-wrap">${esc(m.message)}</p>
<p style="margin:0 0 18px"><span style="color:#5c626b">Teléfono:</span> <b>${esc(m.phone)}</b>${m.email ? `<br><span style="color:#5c626b">Correo:</span> <b>${esc(m.email)}</b>` : ''}</p>
${tel ? `<a href="https://wa.me/${tel}" style="display:inline-block;padding:12px 18px;border-radius:10px;background:#25d366;color:#0b2e17;font-weight:bold;text-decoration:none">Responder por WhatsApp</a>` : ''}
</div></div></body></html>`
  const text = [`Mensaje de ${m.customer_name}`, '', m.message, '', `Teléfono: ${m.phone}`, ...(m.email ? [`Correo: ${m.email}`] : [])].join('\n')
  return { subject: `Mensaje de ${m.customer_name}`, html, text }
}
