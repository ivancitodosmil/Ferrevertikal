import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAsync } from '../hooks/useAsync'
import { adminGetMargins, applyMargins, undoMargins, NO_CATEGORY } from '../services/admin'
import { money, salePrice } from '../lib/pricing'
import { Modal, plural, miles } from './shared'
import Icon from '../components/Icons'

const pct = (n) => `${Number(n).toLocaleString('es-EC', { maximumFractionDigits: 2 })} %`
const valid = (v) => v !== '' && Number(v) >= 0 && Number(v) <= 500

/** Ganancia por categoría: precio = costo + ganancia %. Nada cambia hasta revisar y aplicar. */
export default function MarginsAdmin() {
  const m = useAsync(adminGetMargins, [])
  const [draft, setDraft] = useState({})      // { id de categoría: texto del campo }
  const [all, setAll] = useState('')
  const [review, setReview] = useState(false)
  const [undoing, setUndoing] = useState(false)
  const [msg, setMsg] = useState(null)        // { ok, text }

  const cats = m.data?.categories || []
  const now = (c) => Number(c.markup_pct || 0)
  const changed = cats.filter((c) => c.products > 0 && draft[c.id] !== undefined && draft[c.id] !== '' && Number(draft[c.id]) !== now(c))
  const wrong = changed.some((c) => !valid(draft[c.id]))
  const total = changed.reduce((n, c) => n + c.products, 0)
  const last = m.data?.last_run
  const step = (c, d) => setDraft((s) => ({ ...s, [c.id]: String(Math.min(500, Math.max(0, (Number(s[c.id] ?? now(c)) || 0) + d))) }))

  useEffect(() => {
    if (!changed.length) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed.length])

  const undo = async () => {
    try {
      const n = await undoMargins(last.id)
      setMsg({ ok: true, text: `Listo: ${plural(n, 'producto volvió', 'productos volvieron')} a su precio anterior.` })
    } catch (ex) { setMsg({ ok: false, text: ex.message }) }
    setUndoing(false); setDraft({}); m.reload()
  }

  return (
    <>
      <div className="admin__head"><h1>Ganancia por categoría</h1></div>
      <p className="admin__intro">Escribe cuánto quieres ganar sobre lo que te cuesta y el precio de toda la categoría se calcula solo. No cambia nada hasta que toques <b>Revisar y aplicar</b>.</p>
      {msg && <p className={msg.ok ? 'aviso aviso--ok' : 'error'} role="status">{msg.text}</p>}
      {m.error && <p className="error">No se pudieron cargar las ganancias: {m.error.message}</p>}
      {m.loading && !m.data && <p className="estado">Cargando categorías…</p>}

      {cats.length > 0 && (<>
        <form className="gan__todas" onSubmit={(e) => { e.preventDefault(); if (valid(all)) setDraft(Object.fromEntries(cats.map((c) => [c.id, all]))) }}>
          <label htmlFor="gan-todas">¿La misma ganancia para todas?</label>
          <span className="gan__pct"><input id="gan-todas" type="number" inputMode="decimal" min="0" max="500" step="0.1" placeholder="25" value={all} onChange={(e) => setAll(e.target.value)} /><i>%</i></span>
          <button className="btn btn--outline btn--sm" disabled={!valid(all)}>Poner en todas</button>
        </form>

        <ul className="gan">
          {cats.map((c) => {
            const val = draft[c.id] ?? (c.markup_pct == null ? '' : String(now(c)))
            const isNew = changed.includes(c)
            const bad = val !== '' && !valid(val)
            const price = c.example && !bad ? salePrice(c.example.cost, Number(val || 0)) : null
            return (
              <li key={c.id} className={`gan__fila ${isNew ? 'is-new' : ''}`}>
                <span className="gan__ico"><Icon name={c.icon || 'materiales'} size={22} /></span>
                <div className="gan__cat">
                  <strong>{c.name}</strong>
                  <small>
                    {c.markup_pct != null ? `Hoy: ${pct(c.markup_pct)}` : c.by_hand < c.products ? <b className="gan__costo">Sin ganancia, al costo</b> : 'Sin ganancia puesta'}
                    {' · '}<Link to={`/admin/productos?categoria=${c.id === NO_CATEGORY ? 'sin' : c.id}`}>{plural(c.products + c.no_cost, 'producto', 'productos')}</Link>
                    {c.by_hand > 0 && ` · ${miles(c.by_hand)} con precio a mano`}
                    {c.no_cost > 0 && ` · ${miles(c.no_cost)} sin costo`}
                  </small>
                </div>
                <div className="gan__ctl">
                  <button type="button" onClick={() => step(c, -1)} aria-label={`Bajar la ganancia de ${c.name}`}>−</button>
                  <span className="gan__pct"><input type="number" inputMode="decimal" min="0" max="500" step="0.1" placeholder="0" aria-label={`Ganancia de ${c.name} en porcentaje`} aria-invalid={bad} value={val} onChange={(e) => setDraft((s) => ({ ...s, [c.id]: e.target.value }))} /><i>%</i></span>
                  <button type="button" onClick={() => step(c, 1)} aria-label={`Subir la ganancia de ${c.name}`}>+</button>
                </div>
                <div className="gan__ej num">
                  {bad ? <span className="gan__mal">Pon un número entre 0 y 500</span> : c.example && (<>
                    <span className="gan__nombre">{c.example.name}</span>
                    <span>Cuesta {money(c.example.cost)} → vendes a <b>{money(price)}</b>{price - Number(c.example.cost) >= 0.005 && <em> ganas {money(price - Number(c.example.cost))}</em>}</span>
                  </>)}
                </div>
              </li>
            )
          })}
        </ul>
      </>)}

      {last && changed.length === 0 && (
        <div className="gan__ultimo">
          <span>Último cambio: {new Date(last.created_at).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })}, {plural(last.changed, 'producto', 'productos')}.</span>
          <button className="btn btn--outline btn--sm" onClick={() => { setMsg(null); setUndoing(true) }}>Deshacer ese cambio</button>
        </div>
      )}

      {changed.length > 0 && (
        <div className="gan__barra" role="status">
          <span><b>{plural(changed.length, 'categoría cambiada', 'categorías cambiadas')}</b><small>Hasta {plural(total, 'producto', 'productos')}</small></span>
          <button className="btn btn--blanco btn--sm" onClick={() => setDraft({})}>Descartar</button>
          <button className="btn btn--sm" disabled={wrong} onClick={() => { setMsg(null); setReview(true) }}>Revisar y aplicar</button>
        </div>
      )}

      {review && <Review rows={changed} draft={draft} now={now} onClose={() => setReview(false)} onDone={(r) => {
        setReview(false); setDraft({}); setAll('')
        setMsg({ ok: true, text: r.changed ? `Listo: ${plural(r.changed, 'producto tiene', 'productos tienen')} precio nuevo en la tienda. Si algo no te gusta, puedes deshacerlo abajo.` : 'Ganancia guardada. Ningún precio cambió.' })
        m.reload(); window.scrollTo({ top: 0 })
      }} />}
      {undoing && (
        <Modal title="Deshacer el último cambio" onClose={() => setUndoing(false)}>
          <p>{plural(last.changed, 'producto volverá', 'productos volverán')} al precio que tenía{last.changed === 1 ? '' : 'n'} antes. Los que editaste después a mano se quedan como están.</p>
          <div className="row"><button className="btn" onClick={undo}>Sí, deshacer</button><button className="btn btn--outline" onClick={() => setUndoing(false)}>No, dejarlo así</button></div>
        </Modal>
      )}
    </>
  )
}

function Review({ rows, draft, now, onClose, onDone }) {
  const [byHand, setByHand] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const hand = rows.reduce((n, c) => n + c.by_hand, 0)
  const total = rows.reduce((n, c) => n + c.products, 0) - (byHand ? 0 : hand)
  const down = rows.filter((c) => Number(draft[c.id]) < now(c))
  const high = rows.filter((c) => Number(draft[c.id]) > 100)
  const names = (list) => list.map((c) => c.name).join(', ')
  const apply = async () => {
    setBusy(true); setErr(null)
    try { onDone(await applyMargins(Object.fromEntries(rows.map((c) => [c.id, Number(draft[c.id])])), byHand)) }
    catch (ex) { setErr(ex.message); setBusy(false) }
  }
  return (
    <Modal title="Revisa antes de aplicar" onClose={() => !busy && onClose()}>
      <table className="tabla num gan__tabla">
        <thead><tr><th>Categoría</th><th>Antes</th><th>Ahora</th><th>Productos</th></tr></thead>
        <tbody>{rows.map((c) => <tr key={c.id}><td><strong>{c.name}</strong></td><td>{c.markup_pct == null ? 'Sin ganancia' : pct(c.markup_pct)}</td><td><strong>{pct(draft[c.id])}</strong></td><td>{miles(c.products)}</td></tr>)}</tbody>
      </table>
      {high.length > 0 && <p className="error">Más del doble del costo en: {names(high)}. Confirma que no sea un error de tecleo.</p>}
      {down.length > 0 && <p className="aviso">Bajarán los precios en: {names(down)}.</p>}
      {hand > 0 && <label className="campo campo--check"><input type="checkbox" checked={byHand} onChange={(e) => setByHand(e.target.checked)} />Cambiar también {plural(hand, 'precio que pusiste', 'precios que pusiste')} a mano</label>}
      <p className="muted">Los precios cambian de inmediato en la tienda. Las promociones se calculan sobre el precio nuevo.</p>
      {err && <p className="error">{err}</p>}
      <div className="row">
        <button className="btn" disabled={busy} onClick={apply}>{busy ? 'Aplicando…' : total ? `Cambiar ${plural(total, 'precio', 'precios')}` : 'Guardar sin cambiar precios'}</button>
        <button className="btn btn--outline" disabled={busy} onClick={onClose}>Volver</button>
      </div>
    </Modal>
  )
}
