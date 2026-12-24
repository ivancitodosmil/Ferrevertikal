import { useParams, NavLink, useSearchParams, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAsync } from '../hooks/useAsync'
import { useReveal } from '../hooks/useGsap'
import { listCategories, searchProducts, getCatalogCounts, PAGE_SIZE } from '../services/catalog'
import { useSettings } from '../components/Layout'
import ProductCard from '../components/ProductCard'
import Icon from '../components/Icons'

const CAT_FOTOS = new Set(['cemento', 'hierro', 'herramientas', 'materiales-para-obra', 'pinturas', 'electricos', 'plomeria-sanitarios', 'cubiertas', 'tornilleria', 'cerrajeria', 'adhesivos', 'seguridad', 'jardin-hogar'])

const SORTS = { relevancia: 'Más pedidos primero', 'precio-asc': 'Precio: menor a mayor', 'precio-desc': 'Precio: mayor a menor', nombre: 'Nombre A–Z' }
const MAX_PAGES = Math.floor(1000 / PAGE_SIZE) // Supabase entrega como máximo 1000 filas por consulta
const TIPOS = 12

export default function Catalog() {
  const { category } = useParams()
  const [params, setParams] = useSearchParams()
  const search = params.get('q') || ''
  const sort = SORTS[params.get('orden')] ? params.get('orden') : 'relevancia'
  const tipo = params.get('tipo') || ''
  const promo = params.get('promo') === '1'
  const page = Math.min(MAX_PAGES, Math.max(1, Number(params.get('pag')) || 1)) // queda en la URL: al volver atrás se conserva la lista
  const [q, setQ] = useState(search)
  const [allTipos, setAllTipos] = useState(false)
  useEffect(() => setQ(search), [search])
  useEffect(() => setAllTipos(false), [category])
  const { contact = {} } = useSettings()
  const cats = useAsync(listCategories, [])
  const counts = useAsync(getCatalogCounts, [])
  const key = [category, search, sort, tipo, promo].join('|')
  const prods = useAsync(async () => ({ ...(await searchProducts({ category, search, sort, tipo, promo, limit: page * PAGE_SIZE })), key }), [key, page])
  const ref = useReveal([prods.data])
  const current = (cats.data || []).find((c) => c.slug === category)
  const conFoto = category && !search && CAT_FOTOS.has(category)
  const rows = prods.data?.rows || []
  const total = prods.data?.total ?? 0
  const loading = prods.loading && prods.data?.key !== key // cambió el filtro; con "Mostrar más" se conserva la lista
  const tipos = category ? counts.data?.tipos[category] || [] : []
  const shown = allTipos ? tipos : tipos.slice(0, TIPOS)
  const n = (v) => (v ?? 0).toLocaleString('es-EC')

  // Cualquier cambio de filtro vuelve a la primera página
  const setParam = (k, v) => { const next = new URLSearchParams(params); if (v) next.set(k, v); else next.delete(k); if (k !== 'pag') next.delete('pag'); setParams(next, { replace: k === 'pag', preventScrollReset: true }) }
  const submit = (e) => { e.preventDefault(); setParam('q', q.trim()) }
  const withSearch = (path) => `${path}${search ? `?q=${encodeURIComponent(search)}` : ''}`

  return (
    <section className="section--tight" ref={ref}>
      <div className="wrap">
        <nav className="migas" aria-label="Ruta"><Link to="/">Inicio</Link> / <Link to="/catalogo">Catálogo</Link>{current && <> / <span>{current.name}</span></>}</nav>
        <div className={`titulo ${conFoto ? 'titulo--foto' : ''}`} >
          {conFoto && <img src={`/images/categorias/${category}.webp`} alt="" width="900" height="900" />}
          <div className="titulo__row"><h2>{search ? `Resultados para “${search}”` : current ? current.name : 'Catálogo'}</h2></div>
          <p className="titulo__lead">{current?.description ? `${current.description}. ` : ''}Precios por unidad de venta. Agrega lo que necesites y te confirmamos stock y fecha de entrega.</p>
        </div>
        <div className="catalogo">
          <aside className="filtros">
            <form className="buscar" onSubmit={submit} role="search">
              <input id="buscar" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto, marca o código" aria-label="Buscar en esta sección" />
              <button type="submit" aria-label="Buscar"><Icon name="search" size={20} /></button>
            </form>
            <div>
              <h3>Categorías</h3>
              <ul>
                <li><NavLink to={withSearch('/catalogo')} end>Todas <span className="n num">{counts.data ? n(counts.data.total) : ''}</span></NavLink></li>
                {(cats.data || []).map((c) => <li key={c.id}><NavLink to={withSearch(`/catalogo/${c.slug}`)}>{c.name} <span className="n num">{counts.data ? n(counts.data.categories[c.slug]) : ''}</span></NavLink></li>)}
              </ul>
            </div>
            <div className="ayuda">
              <strong>¿No encuentras algo?</strong>
              <p>Tenemos más productos en bodega de los que ves aquí. Escríbenos y te cotizamos.</p>
              <a className="btn btn--wa btn--sm" href={`https://wa.me/${contact.whatsapp || ''}?text=${encodeURIComponent('Hola, busco un producto que no veo en el catálogo')}`} target="_blank" rel="noreferrer">Preguntar por WhatsApp</a>
            </div>
          </aside>
          <div>
            {tipos.length > 1 && (
              <div className="chips tipos" role="group" aria-label="Tipo de producto">
                <button type="button" className={tipo ? '' : 'active'} aria-pressed={!tipo} onClick={() => setParam('tipo', '')}>Todo</button>
                {shown.map((t) => <button type="button" key={t.tipo} className={tipo === t.tipo ? 'active' : ''} aria-pressed={tipo === t.tipo} onClick={() => setParam('tipo', tipo === t.tipo ? '' : t.tipo)}>{t.tipo} <small className="num">{n(t.n)}</small></button>)}
                {tipos.length > TIPOS && <button type="button" className="tipos__mas" onClick={() => setAllTipos((v) => !v)}>{allTipos ? 'Ver menos' : `${tipos.length - TIPOS} tipos más`}</button>}
              </div>
            )}
            <div className="toolbar">
              <span className="toolbar__count" role="status">{prods.data && !loading ? <><b>{n(total)}</b> producto{total === 1 ? '' : 's'}{tipo ? ` de tipo ${tipo}` : ''}</> : 'Cargando…'}</span>
              <div className="toolbar__ctl">
                <label className="toggle"><input type="checkbox" checked={promo} onChange={(e) => setParam('promo', e.target.checked ? '1' : '')} /> Solo en promoción</label>
                <label className="sr-only" htmlFor="orden">Ordenar por</label>
                <select id="orden" value={sort} onChange={(e) => setParam('orden', e.target.value === 'relevancia' ? '' : e.target.value)}>
                  {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
              </div>
            </div>
            {loading && !prods.error && <div className="grid grid--3">{[...Array(6)].map((_, i) => <div className="sk-card" key={i}><div className="sk sk-img" /><div className="sk sk-l" style={{ width: '40%' }} /><div className="sk sk-l" /><div className="sk sk-l" style={{ width: '60%' }} /></div>)}</div>}
            {prods.error && <div className="vacio"><h3>No pudimos cargar el catálogo</h3><p className="muted">Revisa tu conexión e intenta otra vez.</p><button className="btn btn--sm" onClick={prods.reload}>Reintentar</button></div>}
            {prods.data && !loading && rows.length === 0 && (
              <div className="vacio">
                <h3>No encontramos productos{search ? ` para “${search}”` : ''}</h3>
                <p className="muted">Prueba con otra palabra o escríbenos: seguro lo tenemos en bodega.</p>
                <div className="row">
                  {search && category && <Link to={`/catalogo?q=${encodeURIComponent(search)}`} className="btn btn--sm">Buscar en todas las categorías</Link>}
                  <Link to="/catalogo" className="btn btn--outline btn--sm">Ver todo el catálogo</Link>
                  <a className="btn btn--wa btn--sm" href={`https://wa.me/${contact.whatsapp || ''}${search ? `?text=${encodeURIComponent(`Hola, busco: ${search}. ¿Lo tienen?`)}` : ''}`} target="_blank" rel="noreferrer">Preguntar por WhatsApp</a>
                </div>
              </div>
            )}
            {rows.length > 0 && !loading && (<>
              <div className="grid grid--3">{rows.map((p) => <ProductCard key={p.id} p={p} />)}</div>
              <div className="mas">
                <span className="muted num">Ves {n(rows.length)} de {n(total)}</span>
                {rows.length < total && (page < MAX_PAGES
                  ? <button className="btn btn--outline" onClick={() => setParam('pag', String(page + 1))} disabled={prods.loading}>{prods.loading ? 'Cargando…' : 'Mostrar más productos'}</button>
                  : <span className="muted">Usa el buscador o un tipo de producto para encontrar el resto.</span>)}
              </div>
            </>)}
          </div>
        </div>
      </div>
    </section>
  )
}
