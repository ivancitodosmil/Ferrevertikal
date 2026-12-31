import { Link } from 'react-router-dom'
import { useAsync } from '../hooks/useAsync'
import { adminListProducts, adminListPromotions, adminListOrders, adminGetMargins } from '../services/admin'
import { money } from '../lib/pricing'
import { PENDING, CHANNEL } from '../lib/orders'
import { miles, plural } from './shared'
import Icon from '../components/Icons'

const accesos = [
  ['/admin/pedidos', 'truck', 'Ver pedidos', 'Escríbele al cliente y despacha'],
  ['/admin/ganancias', 'percent', 'Cambiar ganancias', 'Sube o baja los precios por categoría'],
  ['/admin/productos?nuevo=1', 'plus', 'Agregar producto', 'Nombre, costo, precio y foto'],
  ['/admin/promociones', 'star', 'Crear promoción', 'Descuentos por producto o categoría'],
]

export default function Dashboard() {
  const prods = useAsync(adminListProducts, [])
  const promos = useAsync(adminListPromotions, [])
  const orders = useAsync(adminListOrders, [])
  const margins = useAsync(adminGetMargins, [])
  const P = (prods.data || []).filter((p) => p.is_active)
  const pend = (orders.data || []).filter((o) => PENDING.includes(o.status))
  const alCosto = (margins.data?.categories || []).filter((c) => c.products > c.by_hand && !(Number(c.markup_pct) > 0))
  const agotados = P.filter((p) => p.price > 0 && p.stock <= 0).length
  const pocos = P.filter((p) => p.stock > 0 && p.stock <= 10)
  const num = (s, n) => (s.data ? miles(n) : '…')
  return (
    <>
      <div className="admin__head"><h1>Inicio</h1></div>

      <section className="panel">
        <div className="admin__head"><h2>{!orders.data ? 'Pedidos por atender' : pend.length ? `${plural(pend.length, 'pedido', 'pedidos')} por atender` : 'No hay pedidos por atender'}</h2>{pend.length > 0 && <Link className="btn btn--sm" to="/admin/pedidos">Atender pedidos</Link>}</div>
        {orders.error && <p className="error">No se pudieron cargar los pedidos: {orders.error.message}</p>}
        {pend.length > 0 ? (
          <ul className="ini__pedidos">
            {pend.slice(0, 5).map((o) => <li key={o.id}><Link to="/admin/pedidos"><strong>{o.customer_name}</strong><span>{new Date(o.created_at).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })}, {CHANNEL[o.channel] || o.channel}</span><b className="num">{money(o.total)}</b></Link></li>)}
          </ul>
        ) : orders.data && <p className="muted">Cuando entre uno, aparecerá aquí y llegará al correo.</p>}
      </section>

      {alCosto.length > 0 && (
        <section className="ini__alerta">
          <div><h2>{alCosto.length === 1 ? `${alCosto[0].name} se vende al costo` : `${alCosto.length} categorías se venden al costo`}</h2><p>Todavía no tienen ganancia puesta. Ponla una vez y se calculan todos los precios.</p></div>
          <Link className="btn btn--carbon" to="/admin/ganancias">Poner ganancia</Link>
        </section>
      )}

      <nav className="ini__accesos" aria-label="Accesos rápidos">
        {accesos.map(([to, icon, t, d]) => <Link key={to} to={to}><Icon name={icon} size={26} /><strong>{t}</strong><span>{d}</span></Link>)}
      </nav>

      <div className="kpis">
        <Link className="kpi" to="/admin/productos?estado=visibles"><strong className="num">{num(prods, P.filter((p) => p.price > 0).length)}</strong><span>productos a la venta</span></Link>
        <Link className="kpi" to="/admin/productos?estado=sin-stock"><strong className="num">{num(prods, agotados)}</strong><span>agotados</span></Link>
        <Link className="kpi" to="/admin/promociones"><strong className="num">{num(promos, (promos.data || []).filter((p) => p.is_active).length)}</strong><span>promociones activas</span></Link>
      </div>

      {pocos.length > 0 && (
        <section className="panel">
          <h2>Se están acabando</h2>
          <p className="muted">{plural(pocos.length, 'producto tiene', 'productos tienen')} 10 unidades o menos{pocos.length > 8 ? '. Estos son los de menor cantidad.' : '.'}</p>
          <table className="tabla"><tbody>{[...pocos].sort((a, b) => a.stock - b.stock).slice(0, 8).map((p) => <tr key={p.id}><td>{p.name}</td><td className="num" style={{ whiteSpace: 'nowrap' }}>{miles(p.stock)} {p.unit}</td></tr>)}</tbody></table>
        </section>
      )}
    </>
  )
}
