import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAsync } from '../hooks/useAsync'
import { adminSearchProducts, adminGetMargins, NO_CATEGORY, adminListCategories, saveProduct, deleteProduct, uploadProductImage, addImageByUrl, setPrimaryImage, deleteImage } from '../services/admin'
import { money, salePrice } from '../lib/pricing'
import { GananciaChip, Modal, Confirm } from './shared'
import Icon from '../components/Icons'

const empty = { name: '', sku: '', brand: '', category_id: '', unit: 'unidad', cost: '', price: '', description: '', is_active: true, is_featured: false }

const SIZE = 50

export default function ProductsAdmin() {
  const [params] = useSearchParams()
  const [f, setF] = useState({ search: '', category: params.get('categoria') || '', estado: params.get('estado') || '', page: 1 })
  const filter = (k) => (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v, page: 1 })) }
  const prods = useAsync(() => adminSearchProducts({ ...f, size: SIZE }), [f])
  const cats = useAsync(adminListCategories, [])
  const margins = useAsync(() => adminGetMargins().catch(() => null), [])   // sin margenes.sql la pantalla sigue funcionando
  const [editing, setEditing] = useState(params.get('nuevo') ? { ...empty } : null)   // null | {} | producto
  const [confirm, setConfirm] = useState(null)
  const [q, setQ] = useState('')
  useEffect(() => { const t = setTimeout(() => setF((s) => (s.search === q ? s : { ...s, search: q, page: 1 })), 300); return () => clearTimeout(t) }, [q])
  const rows = prods.data?.rows || []
  const total = prods.data?.total || 0
  const pages = Math.max(1, Math.ceil(total / SIZE))

  return (
    <>
      <div className="admin__head">
        <h1>Productos</h1>
        <div className="row">
          <Link className="btn btn--outline btn--sm" to="/admin/ganancias">Ganancia por categoría</Link>
          <button className="btn btn--sm" onClick={() => setEditing({ ...empty })}>Nuevo producto</button>
        </div>
      </div>
      <div className="toolbar">
        <div className="toolbar__ctl">
          <input id="p-buscar" type="search" className="toolbar__q" placeholder="Nombre, código o marca" aria-label="Buscar producto" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Categoría" value={f.category} onChange={filter('category')}><option value="">Todas las categorías</option>{(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="sin">Sin categoría</option></select>
          <select aria-label="Estado" value={f.estado} onChange={filter('estado')}><option value="">Todos los estados</option><option value="visibles">Visibles</option><option value="ocultos">Ocultos</option><option value="sin-precio">Sin precio</option></select>
        </div>
        <span className="toolbar__count num"><b>{total.toLocaleString('es-EC')}</b> productos</span>
      </div>
      <div className="panel tabla-scroll">
        {prods.error && <p className="error">{String(prods.error.message)}</p>}
        <table className="tabla tabla--prod">
          <thead><tr><th></th><th>Producto</th><th>Categoría</th><th>Costo</th><th>Precio</th><th>Ganancia</th><th>Con promoción</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>{p.images?.[0] ? <img src={p.images[0].url} alt="" /> : <div style={{ width: 52, height: 40, background: 'var(--concreto)' }} />}</td>
                <td><strong>{p.name}</strong><br /><small className="muted">{[p.sku, p.brand].filter(Boolean).join(', ')}</small></td>
                <td data-t="Categoría">{p.category_name || 'Sin categoría'}</td>
                <td className="num" data-t="Costo">{money(p.cost)}</td>
                <td className="num" data-t="Precio"><strong>{money(p.price)}</strong></td>
                <td data-t="Ganancia"><GananciaChip cost={p.cost} price={p.price} /></td>
                <td className={`num ${p.promotion_id ? '' : 'solo-pc'}`} data-t="Con promoción">{p.promotion_id ? <><strong>{money(p.final_price)}</strong><br /><span className="chip chip--naranja">{p.badge || p.promotion_name}</span></> : <span className="muted">—</span>}</td>
                <td data-t="Estado">{p.is_active && p.price > 0 ? <span className="chip chip--ok">Activo</span> : p.is_active ? <span className="chip chip--no">Falta precio</span> : <span className="chip chip--no">Oculto</span>} {p.is_featured && <span className="chip">Destacado</span>}</td>
                <td><div className="acciones">
                  <button className="btn btn--outline btn--sm btn--icon" onClick={() => setEditing(p)} aria-label="Editar"><Icon name="edit" size={16} /></button>
                  <button className="btn btn--outline btn--sm btn--icon" onClick={() => setConfirm(p)} aria-label="Eliminar"><Icon name="trash" size={16} /></button>
                </div></td>
              </tr>
            ))}
            {rows.length === 0 && !prods.loading && <tr><td colSpan="9" className="estado">No hay productos con estos filtros.</td></tr>}
          </tbody>
        </table>
        {pages > 1 && (
          <div className="paginas">
            <button className="btn btn--outline btn--sm" disabled={f.page <= 1} onClick={() => setF((s) => ({ ...s, page: s.page - 1 }))}>Anterior</button>
            <span className="num">Página {f.page} de {pages}</span>
            <button className="btn btn--outline btn--sm" disabled={f.page >= pages} onClick={() => setF((s) => ({ ...s, page: s.page + 1 }))}>Siguiente</button>
          </div>
        )}
      </div>
      {editing && <ProductForm initial={editing} categories={cats.data || []} margins={margins.data?.categories || []} onClose={() => { setEditing(null); prods.reload() }} />}
      {confirm && <Confirm text={`¿Eliminar "${confirm.name}" y sus imágenes?`} onNo={() => setConfirm(null)} onYes={async () => { await deleteProduct(confirm.id); setConfirm(null); prods.reload() }} />}
    </>
  )
}

function ProductForm({ initial, categories, margins, onClose }) {
  const [v, setV] = useState({ ...empty, ...initial })
  const [images, setImages] = useState(initial.images || [])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [over, setOver] = useState(false)
  const [url, setUrl] = useState('')
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  // Precio que sale de la ganancia de la categoría. Al cambiar el costo o la categoría, el precio lo sigue
  // salvo que se haya puesto a mano.
  const auto = (s) => {
    const m = margins.find((c) => c.id === (s.category_id || NO_CATEGORY))?.markup_pct
    return m == null || !(Number(s.cost) > 0) ? null : { pct: Number(m), price: salePrice(s.cost, m) }
  }
  const setAuto = (k) => (e) => setV((s) => {
    const next = { ...s, [k]: e.target.value }
    const was = auto(s), now = auto(next)
    const follows = s.price === '' || Number(s.price) === 0 || (was && Number(s.price) === was.price)
    return follows && now ? { ...next, price: now.price } : next
  })
  const sug = auto(v)

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try { const saved = await saveProduct(v); setV((s) => ({ ...s, id: saved.id })); if (!initial.id) { /* seguir editando para subir imágenes */ } else onClose() }
    catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  const upload = async (files) => {
    if (!v.id) { setErr('Guarda el producto primero y luego sube las imágenes.'); return }
    setBusy(true); setErr(null)
    try {
      // La primera foto real pasa a ser la principal; la imagen referencial queda detrás
      let first = !images.some((i) => i.is_primary && !i.is_reference)
      for (const f of files) {
        const isPrimary = first
        const img = await uploadProductImage(v.id, f, { isPrimary })
        setImages((cur) => [...(isPrimary ? cur.map((i) => ({ ...i, is_primary: false })) : cur), img])
        first = false
      }
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const quitar = async (im) => {
    setErr(null)
    try {
      await deleteImage(im)
      const quedan = images.filter((x) => x.id !== im.id)
      const sigue = im.is_primary && quedan[0] // siempre queda una foto principal
      if (sigue) await setPrimaryImage(sigue)
      setImages(quedan.map((x) => (sigue && x.id === sigue.id ? { ...x, is_primary: true } : x)))
    } catch (ex) { setErr(`No se pudo quitar la imagen: ${ex.message}`) }
  }
  const addUrl = async () => {
    if (!url || !v.id) return
    const img = await addImageByUrl(v.id, url, images.length === 0); setImages((c) => [...c, img]); setUrl('')
  }

  return (
    <Modal title={v.id ? 'Editar producto' : 'Nuevo producto'} onClose={onClose}>
      <form onSubmit={save} style={{ display: 'grid', gap: 16 }}>
        <div className="form-grid">
          <label className="campo full">Nombre<input id="f-name" required value={v.name} onChange={set('name')} /></label>
          <label className="campo">Código / SKU<input id="f-sku" value={v.sku || ''} onChange={set('sku')} /></label>
          <label className="campo">Marca<input id="f-brand" value={v.brand || ''} onChange={set('brand')} /></label>
          <label className="campo">Categoría<select id="f-cat" value={v.category_id || ''} onChange={setAuto('category_id')}><option value="">Sin categoría</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="campo">Unidad de venta<input id="f-unit" value={v.unit} onChange={set('unit')} placeholder="unidad, saco, quintal, metro…" /></label>
          <label className="campo">Costo (USD)<input id="f-cost" type="number" step="any" min="0" value={v.cost} onChange={setAuto('cost')} /><small>Lo que te cuesta, con IVA. Nunca se muestra al público.</small></label>
          <label className="campo">Precio de venta (USD)<input id="f-price" type="number" step="0.01" min="0" required value={v.price} onChange={set('price')} /><small>Ganancia: <GananciaChip cost={v.cost} price={v.price} />{sug && Number(v.price) !== sug.price && <>, <button type="button" className="enlace" onClick={() => setV((s) => ({ ...s, price: sug.price }))}>Usar {money(sug.price)} (con {sug.pct} % de la categoría)</button></>}</small></label>
          <label className="campo full">Descripción<textarea id="f-desc" rows="3" value={v.description || ''} onChange={set('description')} /></label>
          <label className="campo campo--check"><input id="f-active" type="checkbox" checked={!!v.is_active} onChange={set('is_active')} />Visible en la web</label>
          <label className="campo campo--check"><input id="f-feat" type="checkbox" checked={!!v.is_featured} onChange={set('is_featured')} />Destacado en inicio</label>
        </div>
        {err && <p className="error">{err}</p>}
        <div className="row"><button className="btn" disabled={busy}>{busy ? 'Guardando…' : v.id ? 'Guardar cambios' : 'Guardar y continuar con imágenes'}</button></div>
      </form>

      <div style={{ display: 'grid', gap: 12 }}>
        <h3>Imágenes</h3>
        {!v.id && <p className="muted">Guarda el producto para habilitar la carga de imágenes.</p>}
        {v.id && (
          <>
            <div className="imgs">
              {images.map((im) => (
                <figure key={im.id} className={im.is_primary ? 'primary' : ''}>
                  <img src={im.url} alt="" />
                  <figcaption>
                    {!im.is_primary && <button type="button" onClick={async () => { await setPrimaryImage(im); setImages((c) => c.map((x) => ({ ...x, is_primary: x.id === im.id }))) }}>Principal</button>}
                    {im.is_primary && <span className="chip chip--naranja">Principal</span>}
                    {im.is_reference && <span className="chip">Referencial</span>}
                    <button type="button" className="imgs__q" onClick={() => quitar(im)}><Icon name="trash" size={16} /> Quitar</button>
                  </figcaption>
                </figure>
              ))}
            </div>
            <label className={`dropzone ${over ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); upload([...e.dataTransfer.files]) }}>
              <Icon name="plus" size={28} />
              <span>Arrastra fotos aquí o haz clic para elegir (JPG, PNG o WebP). Las del celular se ajustan solas.</span>
              <input id="f-files" type="file" accept="image/*" multiple hidden onChange={(e) => upload([...e.target.files])} />
            </label>
            <div className="row">
              <input id="f-url" placeholder="o pega la URL de una imagen" value={url} onChange={(e) => setUrl(e.target.value)} style={{ flex: 1, padding: 9, border: '1.5px solid var(--linea)', minWidth: 200 }} />
              <button type="button" className="btn btn--outline btn--sm" onClick={addUrl}>Agregar URL</button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
