import { useEffect, useState } from 'react'
import { useAsync } from '../hooks/useAsync'
import { adminListOrders, setOrderStatus, adminListMessages, setMessageStatus } from '../services/admin'
import { money } from '../lib/pricing'
import { ORDER_STATUS, PENDING, DELIVERY, CHANNEL, mapsLink } from '../lib/orders'
import { useToast } from '../components/Toast'
import { WhatsAppIcon } from '../components/Icons'

const CHIP = { nuevo: 'chip--naranja', pendiente_pago: '', pagado: 'chip--ok', pago_por_verificar: 'chip--naranja', pago_fallido: 'chip--no', en_preparacion: 'chip--naranja', entregado: 'chip--ok', cancelado: 'chip--no' }
const FILTERS = [
  ['atender', 'Por atender', PENDING], ['despachados', 'Despachados', ['entregado']],
  ['cancelados', 'Cancelados', ['cancelado', 'pago_fallido']], ['todos', 'Todos', null], ['mensajes', 'Mensajes', null],
]
// Regla del negocio: se le escribe al cliente y, si confirma, el pedido pasa a despachado (en la base: entregado)
const NEXT = {
  nuevo: ['entregado', 'Confirmó, marcar despachado'], pagado: ['entregado', 'Marcar despachado'],
  pago_por_verificar: ['pagado', 'Ya revisé el pago'], en_preparacion: ['entregado', 'Marcar despachado'],
}
const wa = (phone) => { const d = String(phone || '').replace(/\D/g, '').replace(/^0/, '593'); return d.length >= 11 && !/^5930+$/.test(d) ? d : null }

export default function OrdersAdmin() {
  const orders = useAsync(adminListOrders, [])
  const msgs = useAsync(adminListMessages, [])
  const toast = useToast()
  const [filter, setFilter] = useState('atender')
  const [err, setErr] = useState(null)
  const { reload } = orders
  useEffect(() => {
    const tick = () => { if (!document.hidden) reload() }
    const t = setInterval(tick, 60000)
    window.addEventListener('focus', tick)
    return () => { clearInterval(t); window.removeEventListener('focus', tick) }
  }, [reload])

  const states = FILTERS.find(([k]) => k === filter)[2]
  const list = (orders.data || []).filter((o) => !states || states.includes(o.status))
  const count = (k, st) => (k === 'mensajes' ? (msgs.data || []).filter((m) => m.status === 'nuevo').length : st ? (orders.data || []).filter((o) => st.includes(o.status)).length : null)
  const move = async (o, status, undoable = true) => {
    const before = o.status
    setErr(null)
    try {
      await setOrderStatus(o.id, status)
      reload(); window.dispatchEvent(new Event('fv:pedidos'))
      toast(`Pedido de ${o.customer_name}: ${ORDER_STATUS[status].toLowerCase()}`, undoable ? { label: 'Deshacer', onClick: () => move(o, before, false) } : undefined)
    } catch (ex) { setErr(`No se pudo cambiar el pedido: ${ex.message}`) }
  }
  return (
    <>
      <div className="admin__head"><h1>Pedidos</h1></div>
      <div className="filtros" role="group" aria-label="Filtrar pedidos">
        {FILTERS.map(([k, l, st]) => { const n = count(k, st); return <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}{n > 0 && <b>{n}</b>}</button> })}
      </div>
      {(err || orders.error) && <p className="error">{err || `No se pudieron cargar los pedidos: ${orders.error.message}`}</p>}
      {filter === 'mensajes' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {(msgs.data || []).map((m) => (
            <div className="panel" key={m.id}>
              <div className="admin__head" style={{ marginBottom: 0 }}>
                <div><strong>{m.customer_name}</strong> · {m.phone} {m.email && `· ${m.email}`} <span className={`chip ${m.status === 'nuevo' ? 'chip--naranja' : 'chip--ok'}`}>{m.status === 'nuevo' ? 'Nuevo' : 'Atendido'}</span><br /><small className="muted">{new Date(m.created_at).toLocaleString('es-EC')}</small></div>
                <button className="btn btn--sm btn--outline" onClick={async () => { await setMessageStatus(m.id, m.status === 'nuevo' ? 'atendido' : 'nuevo'); msgs.reload() }}>{m.status === 'nuevo' ? 'Marcar atendido' : 'Marcar nuevo'}</button>
              </div>
              <p>{m.message}</p>
              <a className="btn btn--sm" style={{ justifySelf: 'start' }} href={`https://wa.me/${String(m.phone).replace(/\D/g, '').replace(/^0/, '593')}`} target="_blank" rel="noreferrer">Responder por WhatsApp</a>
            </div>
          ))}
          {msgs.data && msgs.data.length === 0 && <p className="estado">Aún no llegan mensajes desde la web.</p>}
        </div>
      )}
      {filter !== 'mensajes' && <div style={{ display: 'grid', gap: 14 }}>
        {list.map((o) => (
          <div className="panel" key={o.id}>
            <div className="admin__head" style={{ marginBottom: 0 }}>
              <div>
                <strong className="num">{o.code}</strong> <span className={`chip ${CHIP[o.status] || ''}`}>{ORDER_STATUS[o.status] || o.status}</span> <span className="chip">{CHANNEL[o.channel] || o.channel}</span><br />
                <strong>{o.customer_name}</strong> · {o.phone || 'sin teléfono'} {o.email && `· ${o.email}`}<br />
                <small className="muted">{new Date(o.created_at).toLocaleString('es-EC')} · {DELIVERY[o.delivery]}{o.address ? `: ${o.address}` : ''}{o.delivery_lat != null && <> · <a href={mapsLink(o.delivery_lat, o.delivery_lng)} target="_blank" rel="noreferrer"><b>Ver punto de entrega en Google Maps</b></a></>}</small>
              </div>
              <strong className="ped__total num">{money(o.total)}</strong>
            </div>
            {o.notes && <p className="aviso">{o.notes}</p>}
            {o.payment && (
              <p className="muted" style={{ fontSize: '0.88rem' }}>
                PayPhone #{o.payment.transaction_id}{o.payment.authorization_code && ` · autorización ${o.payment.authorization_code}`}{o.payment.card_brand && ` · ${o.payment.card_brand} •••• ${o.payment.last_digits}`}
                {o.payment.verified === false && <> · <b>no verificado automáticamente</b>{o.payment.reason ? ` (${o.payment.reason})` : ''}. Revisa en PayPhone Business antes de despachar.</>}
              </p>
            )}
            <table className="tabla"><tbody>
              {(o.items || []).map((i, n) => <tr key={n}><td>{i.qty} {i.unit}</td><td>{i.name}<br /><small className="muted">{[i.sku, i.promotion].filter(Boolean).join(' · ')}</small></td><td className="num">{money(i.price)}</td><td className="num">{money(i.qty * i.price)}</td></tr>)}
              {Number(o.tax) > 0 && (<>
                <tr><td colSpan="3" className="num" style={{ textAlign: 'right' }}>Subtotal</td><td className="num">{money(o.subtotal)}</td></tr>
                <tr><td colSpan="3" className="num" style={{ textAlign: 'right' }}>IVA</td><td className="num">{money(o.tax)}</td></tr>
              </>)}
              <tr><td colSpan="3" style={{ textAlign: 'right' }}><strong>Total</strong></td><td className="num"><strong>{money(o.total)}</strong></td></tr>
            </tbody></table>
            <div className="ped__acc">
              {wa(o.phone) && <a className="btn btn--wa" href={`https://wa.me/${wa(o.phone)}?text=${encodeURIComponent(`Hola ${o.customer_name}, te escribimos de Ferre Vertikal por tu pedido ${o.code}.`)}`} target="_blank" rel="noreferrer"><WhatsAppIcon />Escribir al cliente</a>}
              {NEXT[o.status] && <button className="btn" onClick={() => move(o, NEXT[o.status][0])}>{NEXT[o.status][1]}</button>}
              {!['entregado', 'cancelado'].includes(o.status) && <button className="btn btn--outline" onClick={() => move(o, 'cancelado')}>{o.status === 'nuevo' ? 'No confirmó, cancelar' : 'Cancelar pedido'}</button>}
              <label className="ped__estado">Otro estado<select value={o.status} onChange={(e) => move(o, e.target.value)}>
                {Object.entries(ORDER_STATUS).filter(([k]) => k !== 'en_preparacion' || o.status === k).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select></label>
            </div>
          </div>
        ))}
        {orders.data && list.length === 0 && <p className="estado">{filter === 'atender' ? 'Todo al día: no hay pedidos por atender.' : 'No hay pedidos en esta lista.'}</p>}
      </div>}
    </>
  )
}
