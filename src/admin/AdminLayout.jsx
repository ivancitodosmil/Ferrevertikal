import { useEffect } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useAsync } from '../hooks/useAsync'
import { isDemo } from '../lib/supabase'
import { countPendingOrders } from '../services/admin'
import Icon from '../components/Icons'

const nav = [
  ['/admin', 'Inicio', 'home', true], ['/admin/pedidos', 'Pedidos', 'truck'], ['/admin/productos', 'Productos', 'materiales'],
  ['/admin/ganancias', 'Ganancias', 'percent'], ['/admin/promociones', 'Promociones', 'star'], ['/admin/categorias', 'Categorías', 'list'],
  ['/admin/configuracion', 'Configuración', 'herramientas'],
]
const ROLE = { superadmin: 'Administrador principal', admin: 'Administrador' }

export default function AdminLayout() {
  const { user, loading, isAdmin } = useAuth()
  if (loading) return <p className="estado">Verificando sesión…</p>
  if (!user || !isAdmin) return <Navigate to="/admin/login" replace />
  return <Panel />
}

function Panel() {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const pending = useAsync(() => countPendingOrders().catch(() => 0), [pathname])
  const { reload } = pending
  // Los pedidos nuevos aparecen solos: se consulta cada minuto y al volver a la pestaña
  useEffect(() => {
    const tick = () => { if (!document.hidden) reload() }
    const t = setInterval(tick, 60000)
    window.addEventListener('focus', tick); window.addEventListener('fv:pedidos', tick)
    return () => { clearInterval(t); window.removeEventListener('focus', tick); window.removeEventListener('fv:pedidos', tick) }
  }, [reload])
  const n = pending.data || 0
  return (
    <div className="admin">
      <aside className="admin__side">
        <Link className="admin__logo" to="/admin"><img src="/images/logo.png" alt="Ferre Vertikal, inicio del panel" /></Link>
        <nav className="admin__nav" aria-label="Panel">
          {nav.map(([to, label, icon, end]) => (
            <NavLink key={to} to={to} end={!!end}>
              <Icon name={icon} size={20} /><span>{label}</span>
              {to === '/admin/pedidos' && n > 0 && <b className="admin__num" aria-label={`${n} por atender`}>{n}</b>}
            </NavLink>
          ))}
          <Link to="/" className="admin__tienda"><Icon name="cart" size={20} /><span>Ver la tienda</span></Link>
        </nav>
        <div className="admin__user">
          {isDemo && <span className="chip chip--naranja">Modo demostración (sin Supabase)</span>}
          <span>{user.profile?.full_name || user.email}<small>{ROLE[user.profile?.role]}</small></span>
          <button className="admin__salir" onClick={signOut}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="admin__main"><Outlet /></main>
    </div>
  )
}
