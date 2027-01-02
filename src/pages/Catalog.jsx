import { useParams, useSearchParams, Link } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useAsync } from '../hooks/useAsync'
import { useReveal } from '../hooks/useGsap'
import { listCategories, searchProducts, getCatalogCounts, getFacets, PAGE_SIZE } from '../services/catalog'
import { useSettings } from '../components/Layout'
import { waLink } from '../lib/orders'
import ProductCard from '../components/ProductCard'
import Icon, { WhatsAppIcon } from '../components/Icons'

const SORTS = { relevancia: 'Más pedidos primero', 'precio-asc': 'Precio: menor a mayor', 'precio-desc': 'Precio: mayor a menor', nombre: 'Nombre A–Z' }
const MAX_PAGES = Math.floor(1000 / PAGE_SIZE) // Supabase entrega como máximo 1000 filas por consulta
const TIPOS = 10
const MARCAS = 7
const CATEGORIAS = 8
const n = (v) => (v ?? 0).toLocaleString('es-EC')

export default function Catalog() {
  const { category } = useParams()
  const [params, setParams] = useSearchParams()
  const search = params.get('q') || ''
  const sort = SORTS[params.get('orden')] ? params.get('orden') : 'relevancia'
  const tipo = params.get('tipo') || ''
  const promo = params.get('promo') === '1'
  const unidad = params.get('unidad') || ''
  const marcas = params.getAll('marca')
  const min = Math.max(0, Number(params.get('min')) || 0)
  const max = Math.max(0, Number(params.get('max')) || 0)
  const page = Math.min(MAX_PAGES, Math.max(1, Number(params.get('pag')) || 1)) // queda en la URL: al volver atrás se conserva la lista
  const [allTipos, setAllTipos] = useState(false)
  const [panel, setPanel] = useState(false) // filtros abiertos en celular
  useEffect(() => { setAllTipos(false); setPanel(false) }, [category])
  const { contact = {} } = useSettings()
  const cats = useAsync(listCategories, [])
  const counts = useAsync(getCatalogCounts, [])
  const facets = useAsync(() => getFacets(category), [category])
  const key = [category, search, sort, tipo, promo, unidad, marcas, min, max].join('|')
  const prods = useAsync(async () => ({ ...(await searchProducts({ category, search, sort, tipo, promo, unidad, marcas, min, max, limit: page * PAGE_SIZE })), key }), [key, page])
  const ref = useReveal([prods.data])
  const current = (cats.data || []).find((c) => c.slug === category)
  const rows = prods.data?.rows || []
  const total = prods.data?.total ?? 0
  const loading = prods.loading && prods.data?.key !== key // cambió el filtro; con "Mostrar más" se conserva la lista
  const tipos = category ? counts.data?.tipos[category] || [] : []
  const shown = allTipos ? tipos : tipos.slice(0, TIPOS)

  // Cualquier cambio de filtro vuelve a la primera página
  const change = (fn, opts) => { const next = new URLSearchParams(params); next.delete('pag'); fn(next); setParams(next, { preventScrollReset: true, ...opts }) }
  const setParam = (k, v) => change((p) => (v ? p.set(k, v) : p.delete(k)))
  const toggleMarca = (m) => change((p) => { p.delete('marca'); (marcas.includes(m) ? marcas.filter((x) => x !== m) : [...marcas, m]).forEach((x) => p.append('marca', x)) })
  const money = (v) => `$${v.toLocaleString('es-EC')}`

  // Filtros puestos, cada uno se quita con un toque
  const activos = [
    ...marcas.map((m) => [m, () => toggleMarca(m)]),
    (min || max) && [min && max ? `${money(min)} a ${money(max)}` : min ? `Desde ${money(min)}` : `Hasta ${money(max)}`, () => change((p) => { p.delete('min'); p.delete('max') })],
    promo && ['En promoción', () => setParam('promo', '')],
    unidad && [`Por ${unidad}`, () => setParam('unidad', '')],
  ].filter(Boolean)
  const limpiar = () => change((p) => ['marca', 'min', 'max', 'promo', 'unidad'].forEach((k) => p.delete(k)))
  // Cambiar de categoría conserva la búsqueda y los demás filtros; el tipo es propio de cada categoría
  const irA = (slug) => { const p = new URLSearchParams(params); p.delete('pag'); p.delete('tipo'); return { pathname: slug ? `/catalogo/${slug}` : '/catalogo', search: p.toString() } }
  const filtros = { cats: cats.data || [], cuantos: counts.data, category, irA, facets: facets.data, marcas, toggleMarca, min, max, setPrecio: (a, b) => change((p) => { a ? p.set('min', a) : p.delete('min'); b ? p.set('max', b) : p.delete('max') }), promo, unidad, setParam }

  return (
    <section className="wrap cata" ref={ref}>
      <nav className="migas" aria-label="Ruta"><Link to="/">Inicio</Link> / {current ? <><Link to="/catalogo">Catálogo</Link> / <span>{current.name}</span></> : <span>Catálogo</span>}</nav>
      <h1 key={category || 'todo'}>{search ? `Resultados para “${search}”` : current ? current.name : 'Todo el catálogo'}</h1>
      {tipos.length > 1 && (
        <div className="pildoras" role="group" aria-label="Tipo de producto">
          <button type="button" aria-pressed={!tipo} onClick={() => setParam('tipo', '')}>Todo</button>
          {shown.map((t) => <button type="button" key={t.tipo} aria-pressed={tipo === t.tipo} onClick={() => setParam('tipo', tipo === t.tipo ? '' : t.tipo)}>{t.tipo} <small className="num">{n(t.n)}</small></button>)}
          {tipos.length > TIPOS && <button type="button" className="pildoras__mas" onClick={() => setAllTipos((v) => !v)}>{allTipos ? 'Ver menos' : `Ver ${tipos.length - TIPOS} más`}</button>}
        </div>
      )}
      <div className="cata__g">
        <Filtros {...filtros} abierto={panel} cerrar={() => setPanel(false)} total={loading ? null : total} limpiar={activos.length ? limpiar : null} />
        <div className="cata__r">
          <div className="cata__bar">
            <span role="status">{prods.data && !loading ? <><b className="num">{n(total)}</b> producto{total === 1 ? '' : 's'}</> : 'Cargando…'}</span>
            <button type="button" className="btn btn--outline cata__abrir" onClick={() => setPanel(true)}><Icon name="list" /> Filtrar{activos.length ? ` (${activos.length})` : ''}</button>
            <label className="cata__orden"><span>Ordenar por</span>
              <select value={sort} onChange={(e) => setParam('orden', e.target.value === 'relevancia' ? '' : e.target.value)}>
                {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
          </div>
          {activos.length > 0 && (
            <div className="activos">
              {activos.map(([label, quitar]) => <button type="button" key={label} onClick={quitar} aria-label={`Quitar filtro ${label}`}>{label}<span aria-hidden="true">×</span></button>)}
              <button type="button" className="activos__todo" onClick={limpiar}>Quitar todos</button>
            </div>
          )}
          {loading && !prods.error && <div className="pcs">{[...Array(8)].map((_, i) => <div className="pc" key={i}><div className="pc__f sk" /><div className="sk sk--l" /><div className="sk sk--l sk--c" /></div>)}</div>}
          {prods.error && <div className="vacio"><h3>No pudimos cargar el catálogo</h3><p className="muted">Revisa tu conexión e intenta otra vez.</p><button className="btn btn--sm" onClick={prods.reload}>Reintentar</button></div>}
          {prods.data && !loading && rows.length === 0 && (
            <div className="vacio">
              <h3>No encontramos productos{search ? ` para “${search}”` : ' con esos filtros'}</h3>
              <p className="muted">Prueba con otra palabra o escríbenos y te lo conseguimos.</p>
              <div className="row">
                {activos.length > 0 && <button type="button" className="btn btn--sm" onClick={limpiar}>Quitar filtros</button>}
                {search && category && <Link to={`/catalogo?q=${encodeURIComponent(search)}`} className="btn btn--sm">Buscar en todas las categorías</Link>}
                <Link to="/catalogo" className="btn btn--outline btn--sm">Ver todo el catálogo</Link>
                {contact.whatsapp && <a className="btn btn--wa btn--sm" href={waLink(contact.whatsapp, search ? `Hola, busco: ${search}. ¿Lo tienen?` : 'Hola, busco un producto que no veo en el catálogo')} target="_blank" rel="noreferrer"><WhatsAppIcon /> Preguntar por WhatsApp</a>}
              </div>
            </div>
          )}
          {rows.length > 0 && !loading && (<>
            <div className="pcs">{rows.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            <div className="mas">
              <span className="muted num">Ves {n(rows.length)} de {n(total)}</span>
              {rows.length < total && (page < MAX_PAGES
                ? <button className="btn btn--carbon" onClick={() => change((p) => p.set('pag', String(page + 1)), { replace: true })} disabled={prods.loading}>{prods.loading ? 'Cargando…' : 'Mostrar más productos'}</button>
                : <span className="muted">Usa el buscador o los filtros para encontrar el resto.</span>)}
            </div>
          </>)}
        </div>
      </div>
    </section>
  )
}

/* En computadora es la columna izquierda; en celular, un panel a pantalla completa */
function Filtros({ cats, cuantos, category, irA, facets, marcas, toggleMarca, min, max, setPrecio, promo, unidad, setParam, abierto, cerrar, total, limpiar }) {
  const [todas, setTodas] = useState(false)
  const [todasCats, setTodasCats] = useState(false)
  const caja = useRef(null)
  useEffect(() => {
    if (!abierto) return
    const antes = document.activeElement
    const onKey = (e) => {
      if (e.key === 'Escape') cerrar()
      if (e.key !== 'Tab') return // el foco no sale del panel mientras está abierto
      const f = [...caja.current.querySelectorAll('a, button, input')].filter((x) => x.offsetParent)
      const [a, b] = [f[0], f[f.length - 1]]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus() } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus() }
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    caja.current.querySelector('button')?.focus()
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); antes?.focus?.() }
  }, [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  const lista = facets?.marcas || []
  const extra = marcas.filter((m) => !lista.slice(0, MARCAS).some((x) => x.v === m)).map((v) => ({ v, n: lista.find((x) => x.v === v)?.n || 0 }))
  const visibles = todas ? lista : [...lista.slice(0, MARCAS), ...extra]
  const unidades = facets?.unidades || []
  const precio = (e) => { e.preventDefault(); const d = new FormData(e.currentTarget); const num = (k) => Math.max(0, Number(String(d.get(k)).replace(',', '.')) || 0); let [a, b] = [num('min'), num('max')]; if (a && b && a > b) [a, b] = [b, a]; if (a !== min || b !== max) setPrecio(a, b) }
  return (
    <aside className={`filt ${abierto ? 'filt--on' : ''}`} ref={caja} aria-label="Filtros" {...(abierto ? { role: 'dialog', 'aria-modal': true } : {})}>
      <div className="filt__top"><strong>Filtrar</strong><button type="button" onClick={cerrar} aria-label="Cerrar filtros">×</button></div>
      <div className="filt__c">
        {cats.length > 0 && (
          <fieldset className="filt__cat"><legend>Categorías</legend>
            <Link to={irA('')} aria-current={!category ? 'page' : undefined} onClick={cerrar}>Todas<small className="num">{cuantos && n(cuantos.total)}</small></Link>
            {(todasCats ? cats : cats.filter((c, i) => i < CATEGORIAS || c.slug === category)).map((c) => <Link key={c.id} to={irA(c.slug)} aria-current={c.slug === category ? 'page' : undefined} onClick={cerrar}>{c.name}<small className="num">{cuantos && n(cuantos.categories[c.slug])}</small></Link>)}
            {cats.length > CATEGORIAS && <button type="button" className="filt__mas" onClick={() => setTodasCats((v) => !v)}>{todasCats ? 'Ver menos categorías' : `Ver las ${cats.length} categorías`}</button>}
          </fieldset>
        )}
        {visibles.length > 0 && (
          <fieldset><legend>Marca</legend>
            {visibles.map((m) => <label key={m.v}><input type="checkbox" checked={marcas.includes(m.v)} onChange={() => toggleMarca(m.v)} />{m.v}<small className="num">{n(m.n)}</small></label>)}
            {lista.length > MARCAS && <button type="button" className="filt__mas" onClick={() => setTodas((v) => !v)}>{todas ? 'Ver menos marcas' : `Ver las ${lista.length} marcas`}</button>}
          </fieldset>
        )}
        <fieldset><legend>Precio</legend>
          <form key={`${min}-${max}`} className="filt__precio" onSubmit={precio} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.requestSubmit() }}>
            <input name="min" inputMode="decimal" defaultValue={min || ''} placeholder="Mín." aria-label="Precio mínimo en dólares" /><span>a</span>
            <input name="max" inputMode="decimal" defaultValue={max || ''} placeholder="Máx." aria-label="Precio máximo en dólares" />
            <button type="submit" aria-label="Aplicar precio"><Icon name="next" size={18} /></button>
          </form>
        </fieldset>
        <fieldset><legend>Ofertas</legend>
          <label><input type="checkbox" checked={promo} onChange={(e) => setParam('promo', e.target.checked ? '1' : '')} />En promoción</label>
        </fieldset>
        {unidades.length > 1 && (
          <fieldset><legend>Se vende por</legend>
            <div className="filt__u">{unidades.slice(0, 7).map((u) => <button type="button" key={u.v} aria-pressed={unidad === u.v} onClick={() => setParam('unidad', unidad === u.v ? '' : u.v)}>{u.v}</button>)}</div>
          </fieldset>
        )}
      </div>
      <div className="filt__pie">
        {limpiar && <button type="button" className="btn btn--outline" onClick={limpiar}>Quitar filtros</button>}
        <button type="button" className="btn" onClick={cerrar}>{total == null ? 'Cargando…' : `Ver ${n(total)} productos`}</button>
      </div>
    </aside>
  )
}
