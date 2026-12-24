import { Link, Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'
import { useAsync } from '../hooks/useAsync'
import { getSettings } from '../services/catalog'
import { WhatsAppIcon } from './Icons'
import { createContext, useContext } from 'react'
import { DEFAULT_IVA } from '../lib/orders'
import { useCart } from '../hooks/useCart'
import { money } from '../lib/pricing'
import Icon from './Icons'

export const SettingsCtx = createContext({})
export const useSettings = () => useContext(SettingsCtx)
/** % de IVA a desglosar (Configuración → Pagos). 0 = los precios se muestran como finales, sin desglose. */
export const useIva = () => { const { payments = {} } = useSettings(); return Number(payments.iva_pct ?? DEFAULT_IVA) }

/** Barra fija en celular con el total del carrito: un toque para terminar la compra desde cualquier página. */
function CartBar() {
  const { count, total } = useCart()
  const { pathname } = useLocation()
  if (!count || /^\/(carrito|pago)/.test(pathname)) return null
  return (
    <Link to="/carrito" className="cartbar">
      <Icon name="cart" size={20} />
      <span className="num">{count} {count === 1 ? 'producto' : 'productos'} · <b>{money(total)}</b></span>
      <strong>Ver carrito</strong>
    </Link>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const { data } = useAsync(getSettings, [])
  const settings = data || {}
  const wa = settings.contact?.whatsapp
  return (
    <SettingsCtx.Provider value={settings}>
      <Header />
      <main className={pathname === '/' ? undefined : 'tienda'}><Outlet /></main>
      <Footer />
      <CartBar />
      {wa && (
        <a className="wa" href={`https://wa.me/${wa}?text=${encodeURIComponent('Hola, quiero información de Ferre Vertikal')}`} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp">
          <WhatsAppIcon />
        </a>
      )}
    </SettingsCtx.Provider>
  )
}
