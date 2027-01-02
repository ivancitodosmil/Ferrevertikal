import { Link, NavLink, useLocation } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { useAsync } from '../hooks/useAsync'
import { listCategories } from '../services/catalog'
import { useCart } from '../hooks/useCart'
import SearchBox from './SearchBox'
import { useSettings } from './Layout'
import { comoLlegar, waLink } from '../lib/orders'
import Icon, { WhatsAppIcon } from './Icons'
import { useTheme } from '../hooks/useTheme'

const links = [
  ['/catalogo', 'Catálogo', 'catalogo'], ['/cotizar-foto', 'Cotizar por foto', 'camera'], ['/promociones', 'Promociones', 'oferta'], ['/contacto', 'Contacto', 'chat'],
]

export default function Header() {
  const { count } = useCart()
  const { contact = {} } = useSettings()
  const [open, setOpen] = useState(false)
  const { isDark, toggle } = useTheme()
  return (
    <>
      <header className="header">
        <div className="wrap">
          <Link to="/" className="header__logo" aria-label="Ferre Vertikal G&L, inicio">
            <img src="/images/logo.png" alt="Ferre Vertikal G&L" />
          </Link>
          <SearchBox id="buscar-header" placeholder="Busca cemento, varilla 12 mm, breaker" />
          <nav className="nav" aria-label="Principal">
            {links.map(([to, label, icono]) => <NavLink key={to} to={to}><Icon name={icono} size={22} />{label}</NavLink>)}
          </nav>
          <button className="theme" onClick={toggle} aria-label={isDark ? 'Activar tema claro' : 'Activar tema oscuro'} title={isDark ? 'Tema claro' : 'Tema oscuro'}>
            <Icon name={isDark ? 'sun' : 'moon'} />
          </button>
          {contact.whatsapp && <a className="btn btn--wa btn--sm header__wa" href={waLink(contact.whatsapp, 'Hola, quiero información de Ferre Vertikal')} target="_blank" rel="noreferrer"><WhatsAppIcon /> WhatsApp</a>}
          <Link to="/carrito" className="btn btn--carbon btn--sm header__quote" aria-label={`Carrito, ${count} productos`}>
            <Icon name="cart" size={18} /><span className="txt">Carrito</span>
            {count > 0 && <span className="cnt num">{count}</span>}
          </Link>
          <button className="burger" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span /><span /><span />
          </button>
        </div>
        <div className="drawer" hidden={!open}>
          <NavLink to="/" end onClick={() => setOpen(false)}>Inicio</NavLink>
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>)}
          <NavLink to="/carrito" onClick={() => setOpen(false)}>Carrito {count > 0 && `(${count})`}</NavLink>
          {contact.address && <a className="drawer__dir" href={comoLlegar(contact)} target="_blank" rel="noreferrer"><Icon name="pin" size={20} /><span>{contact.address}</span></a>}
        </div>
      </header>
      <CatBar />
    </>
  )
}

/** Dirección con la ruta en Google Maps (en el celular solo la calle); el texto sale de Configuración, Contacto */
export function Direccion({ contact = {}, className }) {
  if (!contact.address) return null
  const [calle, ...resto] = contact.address.split(',')
  return <a className={className} href={comoLlegar(contact)} target="_blank" rel="noreferrer" title={`${contact.address}. Cómo llegar`}><Icon name="pin" size={18} /><span>{calle}{resto.length > 0 && <span className="dir__x">,{resto.join(',')}</span>}</span></a>
}

/** Barra de categorías bajo el menú; la abierta queda siempre a la vista. El botón de la izquierda las muestra todas juntas. */
function CatBar() {
  const { data } = useAsync(listCategories, [])
  const { pathname } = useLocation()
  const ref = useRef(null), barra = useRef(null)
  const [todas, setTodas] = useState(false)
  useEffect(() => { setTodas(false) }, [pathname])
  useEffect(() => {
    if (!todas) return
    const cerrar = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !barra.current?.contains(e.target)) setTodas(false) }
    document.addEventListener('pointerdown', cerrar); document.addEventListener('keydown', cerrar)
    return () => { document.removeEventListener('pointerdown', cerrar); document.removeEventListener('keydown', cerrar) }
  }, [todas])
  useEffect(() => {
    const el = ref.current, a = el?.querySelector('.active')
    if (el) el.scrollLeft = a ? a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2 : 0
  }, [pathname, data])
  if (/^\/(carrito|pago)/.test(pathname)) return null
  return (
    <nav className="catbar" aria-label="Categorías" ref={barra}>
      <div className="wrap">
        <button type="button" className="catbar__b" aria-expanded={todas} aria-label="Ver todas las categorías" onClick={() => setTodas((v) => !v)}><Icon name="menu" size={22} strokeWidth={2.4} /></button>
        <div className="catbar__c" ref={ref}>{(data || []).map((c) => <NavLink key={c.id} to={`/catalogo/${c.slug}`}>{c.name}</NavLink>)}</div>
      </div>
      {todas && <div className="catbar__p"><div className="wrap">{(data || []).map((c) => <Link key={c.id} to={`/catalogo/${c.slug}`} onClick={() => setTodas(false)}><Icon name={c.icon} size={22} />{c.name}</Link>)}</div></div>}
    </nav>
  )
}
