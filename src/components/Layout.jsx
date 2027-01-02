import { Link, Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'
import { useAsync } from '../hooks/useAsync'
import { getSettings } from '../services/catalog'
import { WhatsAppIcon } from './Icons'
import { createContext, useContext, useEffect, useState } from 'react'
import { DEFAULT_IVA, waLink } from '../lib/orders'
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
      <span className="num">{count} {count === 1 ? 'producto' : 'productos'}, <b>{money(total)}</b></span>
      <strong>Ver carrito</strong>
    </Link>
  )
}

let yaSaludo = false
/** Botón de WhatsApp siempre a mano. En una ficha, el mensaje ya lleva el enlace del producto. */
function WhatsAppFlotante({ numero, nombre }) {
  const { pathname } = useLocation()
  const [saludo, setSaludo] = useState(false)
  // En una ficha el saludo sale al entrar. En las demás, una vez por visita y cuando ya bajó: arriba taparía el título y los filtros.
  useEffect(() => {
    const ficha = pathname.startsWith('/producto/')
    if (pathname === '/cotizar-foto' || (!ficha && yaSaludo)) return
    let desde = null, cierra
    const abrir = () => { desde = window.scrollY; yaSaludo = true; setSaludo(true); cierra = setTimeout(() => setSaludo(false), 8000) }
    const abre = ficha ? setTimeout(abrir, 900) : null
    const mover = () => {
      if (desde == null) { if (!ficha && window.scrollY > 500) abrir() } else if (Math.abs(window.scrollY - desde) > 700) setSaludo(false)
    }
    window.addEventListener('scroll', mover, { passive: true })
    return () => { clearTimeout(abre); clearTimeout(cierra); window.removeEventListener('scroll', mover); setSaludo(false) }
  }, [pathname])
  const texto = pathname.startsWith('/producto/')
    ? `Hola, me interesa este producto: ${window.location.origin}${pathname}`
    : 'Hola, quiero información de Ferre Vertikal'
  return (
    <a className={`wa ${saludo ? 'wa--on' : ''}`} href={waLink(numero, texto)} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp">
      <span className="wa__t" aria-hidden="true"><b>¿Necesitas ayuda?</b>Escríbele a {nombre || 'un asesor'}</span>
      <span className="wa__i"><WhatsAppIcon /></span>
    </a>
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
      {wa && <WhatsAppFlotante numero={wa} nombre={settings.contact?.whatsapp_name} />}
    </SettingsCtx.Provider>
  )
}
