import { useEffect, useState } from 'react'
import { useAsync } from '../hooks/useAsync'
import { adminSearchProducts, setPricesByMarkup, adminListCategories, saveProduct, deleteProduct, uploadProductImage, addImageByUrl, setPrimaryImage, deleteImage } from '../services/admin'
import { money, marginPct } from '../lib/pricing'
import { MargenChip, Modal, Confirm } from './shared'
import Icon from '../components/Icons'

const empty = { name: '', sku: '', brand: '', category_id: '', unit: 'unidad', cost: '', price: '', stock: 0, description: '', is_active: true, is_featured: false }

const SIZE = 50

export default function ProductsAdmin() {
  const [f, setF] = useState({ search: '', category: '', estado: '', page: 1 })
  const [pricing, setPricing] = useState(false)
  const filter = (k) => (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v, page: 1 })) }
  const prods = useAsync(() => adminSearchProducts({ ...f, size: SIZE }), [f])
  const cats = useAsync(adminListCategories, [])
  const [editing, setEditing] = useState(null)   // null | {} | producto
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
          <button className="btn btn--outline btn--sm" onClick={() => setPricing(true)}>Poner precios por ganancia</button>
          <button className="btn btn--sm" onClick={() => setEditing({ ...empty })}>Nuevo producto</button>
        </div>
      </div>
      <div className="toolbar">
        <div className="toolbar__ctl">
          <input id="p-buscar" type="search" className="toolbar__q" placeholder="Nombre, código o marca" aria-label="Buscar producto" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Categoría" value={f.category} onChange={filter('category')}><option value="">Todas las categorías</option>{(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select aria-label="Estado" value={f.estado} onChange={filter('estado')}><option value="">Todos los estados</option><option value="visibles">Visibles</option><option value="ocultos">Ocultos</option><option value="sin-precio">Sin precio</option><option value="sin-stock">Sin stock</option></select>
        </div>
        <span className="toolbar__count num"><b>{total.toLocaleString('es-EC')}</b> productos</span>
      </div>
      <div className="panel tabla-scroll">
        {prods.error && <p className="error">{String(prods.error.message)}</p>}
        <table className="tabla">
          <thead><tr><th></th><th>Producto</th><th>Categoría</th><th>Costo</th><th>Precio</th><th>Margen</th><th>Precio final</th><th>Stock</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>{p.images?.[0] ? <img src={p.images[0].url} alt="" /> : <div style={{ width: 52, height: 40, background: 'var(--concreto)' }} />}</td>
                <td><strong>{p.name}</strong><br /><small className="muted">{p.sku} {p.brand && `· ${p.brand}`}</small></td>
                <td>{p.category_name}</td>
                <td className="num">{money(p.cost)}</td>
                <td className="num">{money(p.price)}</td>
                <td><MargenChip v={p.margin_pct} /></td>
                <td className="num">{p.promotion_id ? <><strong>{money(p.final_price)}</strong><br /><span className="chip chip--naranja">{p.badge || p.promotion_name}</span></> : <span className="muted">—</span>}</td>
                <td className="num">{p.stock}</td>
                <td>{p.is_active && p.price > 0 ? <span className="chip chip--ok">Activo</span> : p.is_active ? <span className="chip chip--no">Falta precio</span> : <span className="chip chip--no">Oculto</span>} {p.is_featured && <span className="chip">Destacado</span>}</td>
                <td><div className="acciones">
                  <button className="btn btn--outline btn--sm btn--icon" onClick={() => setEditing(p)} aria-label="Editar"><Icon name="edit" size={16} /></button>
                  <button className="btn btn--outline btn--sm btn--icon" onClick={() => setConfirm(p)} aria-label="Eliminar"><Icon name="trash" size={16} /></button>
                </div></td>
              </tr>
            ))}
            {rows.length === 0 && !prods.loading && <tr><td colSpan="10" className="estado">No hay productos con estos filtros.</td></tr>}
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
      {pricing && <PricingForm categories={cats.data || []} initialCategory={f.category} onClose={(changed) => { setPricing(false); if (changed) prods.reload() }} />}
      {editing && <ProductForm initial={editing} categories={cats.data || []} onClose={() => { setEditing(null); prods.reload() }} />}
      {confirm && <Confirm text={`¿Eliminar "${confirm.name}" y sus imágenes?`} onNo={() => setConfirm(null)} onYes={async () => { await deleteProduct(confirm.id); setConfirm(null); prods.reload() }} />}
    </>
  )
}

/** Pone precio de venta a muchos productos a la vez a partir del costo (que se guarda con IVA). */
function PricingForm({ categories, initialCategory, onClose }) {
  const [v, setV] = useState({ markup: '', category: initialCategory, onlyMissing: true, publish: true })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [done, setDone] = useState(null)
  const set = (k) => (e) => { const x = e.target.type === 'checkbox' ? e.target.checked : e.target.value; setV((s) => ({ ...s, [k]: x })) }
  const markup = Number(v.markup)
  const ok = v.markup !== '' && markup >= 0 && markup <= 500
  const ejemplo = Math.round(10 * (1 + markup / 100) * 100) / 100
  const save = async (e) => {
    e.preventDefault(); if (!ok) return
    setBusy(true); setErr(null)
    try { setDone(await setPricesByMarkup({ ...v, markup })) } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  return (
    <Modal title="Poner precios por ganancia" onClose={() => onClose(done != null)}>
      {done != null ? (<>
        <p><b className="num">{done.toLocaleString('es-EC')}</b> producto{done === 1 ? '' : 's'} con precio nuevo{v.publish ? ' y a la venta en la web' : '. Siguen ocultos hasta que los marques como visibles'}.</p>
        <div className="row"><button className="btn" onClick={() => onClose(true)}>Listo</button></div>
      </>) : (
        <form onSubmit={save} style={{ display: 'grid', gap: 16 }}>
          <div className="form-grid">
            <label className="campo">Ganancia sobre el costo (%)<input id="g-markup" type="number" min="0" max="500" step="0.1" required autoFocus value={v.markup} onChange={set('markup')} placeholder="Ej.: 30" /><small>Los costos ya incluyen IVA.</small></label>
            <label className="campo">Productos<select id="g-cat" value={v.category} onChange={set('category')}><option value="">Todas las categorías</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="campo campo--check full"><input id="g-missing" type="checkbox" checked={v.onlyMissing} onChange={set('onlyMissing')} />Solo los que todavía no tienen precio</label>
            <label className="campo campo--check full"><input id="g-publish" type="checkbox" checked={v.publish} onChange={set('publish')} />Mostrarlos en la web al terminar</label>
          </div>
          {ok && <p className="aviso num">Un producto que cuesta {money(10)} se venderá en <b>{money(ejemplo)}</b>.</p>}
          {!v.onlyMissing && <p className="error">También se reemplazarán los precios que ya pusiste a mano{v.category ? ' en esta categoría' : ''}.</p>}
          {err && <p className="error">{err}</p>}
          <div className="row"><button className="btn" disabled={busy || !ok}>{busy ? 'Calculando…' : 'Poner precios'}</button></div>
        </form>
      )}
    </Modal>
  )
}

function ProductForm({ initial, categories, onClose }) {
  const [v, setV] = useState({ ...empty, ...initial })
  const [images, setImages] = useState(initial.images || [])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [over, setOver] = useState(false)
  const [url, setUrl] = useState('')
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const margin = marginPct(Number(v.cost || 0), Number(v.price || 0))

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
          <label className="campo">Categoría<select id="f-cat" value={v.category_id || ''} onChange={set('category_id')}><option value="">Sin categoría</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="campo">Unidad de venta<input id="f-unit" value={v.unit} onChange={set('unit')} placeholder="unidad, saco, quintal, metro…" /></label>
          <label className="campo">Costo (USD)<input id="f-cost" type="number" step="any" min="0" value={v.cost} onChange={set('cost')} /><small>Lo que te cuesta, con IVA. Nunca se muestra al público.</small></label>
          <label className="campo">Precio de venta (USD)<input id="f-price" type="number" step="0.01" min="0" required value={v.price} onChange={set('price')} /><small>Margen: <MargenChip v={margin} /></small></label>
          <label className="campo">Stock<input id="f-stock" type="number" min="0" step="any" value={v.stock} onChange={set('stock')} /></label>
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
                    <button type="button" onClick={async () => { await deleteImage(im); setImages((c) => c.filter((x) => x.id !== im.id)) }}>Quitar</button>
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
