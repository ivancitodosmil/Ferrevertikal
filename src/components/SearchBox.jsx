import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { searchProducts } from '../services/catalog'
import { money } from '../lib/pricing'
import Icon from './Icons'

/** Buscador del catálogo con sugerencias mientras se escribe.
 *  Enter o "Ver todos" navegan a /catalogo?q=…, donde están los filtros. */
export default function SearchBox({ id, className = 'hsearch', placeholder = 'Buscar cemento, varilla, breaker…', onDone, buttonLabel }) {
  const [params] = useSearchParams()
  const current = params.get('q') || ''
  const [q, setQ] = useState(current)
  const [found, setFound] = useState(null) // { rows, total, text }
  const [open, setOpen] = useState(false)
  const [sel, setSel] = useState(-1)
  const box = useRef(null)
  const nav = useNavigate()
  const text = q.trim()
  useEffect(() => setQ(current), [current])

  useEffect(() => {
    if (!open || text.length < 2) { setFound(null); return }
    let alive = true
    const t = setTimeout(() => {
      searchProducts({ search: text, limit: 6 }).then((r) => { if (alive) { setFound({ ...r, text }); setSel(-1) } }).catch(() => alive && setFound(null))
    }, 220)
    return () => { alive = false; clearTimeout(t) }
  }, [text, open])

  useEffect(() => {
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [])

  const close = () => { setOpen(false); onDone?.() }
  const go = (to) => { close(); nav(to) }
  const all = text ? `/catalogo?q=${encodeURIComponent(text)}` : '/catalogo'
  const rows = open && found ? found.rows : []
  const submit = (e) => { e.preventDefault(); go(rows[sel] ? `/producto/${rows[sel].slug}` : all) }
  const onKey = (e) => {
    if (e.key === 'Escape') setOpen(false)
    if (!rows.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
    e.preventDefault()
    setSel((n) => (e.key === 'ArrowDown' ? (n + 1) % rows.length : (n <= 0 ? rows.length : n) - 1))
  }
  const listId = `${id}-lista`
  return (
    <form className={className} role="search" onSubmit={submit} ref={box}>
      <input id={id} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        placeholder={placeholder} aria-label="Buscar en el catálogo" autoComplete="off" enterKeyHint="search"
        role="combobox" aria-expanded={rows.length > 0} aria-controls={listId} aria-activedescendant={sel >= 0 ? `${listId}-${sel}` : undefined} />
      <button type="submit" aria-label="Buscar"><Icon name="search" size={18} />{buttonLabel && <span>{buttonLabel}</span>}</button>
      {open && found && text.length >= 2 && (
        <div className="sug">
          {rows.length > 0 ? (<>
            <ul id={listId} role="listbox">
              {rows.map((p, n) => (
                <li key={p.id} id={`${listId}-${n}`} role="option" aria-selected={n === sel} className={n === sel ? 'on' : ''}>
                  <Link to={`/producto/${p.slug}`} onClick={close} tabIndex={-1}>
                    {p.images?.[0] ? <img src={p.images[0].url} alt="" /> : <span className="sug__nada" />}
                    <span className="sug__n">{p.name}<small>{p.category_name}</small></span>
                    <b className="num">{money(p.final_price)}</b>
                  </Link>
                </li>
              ))}
            </ul>
            <button type="button" className="sug__todos" onClick={() => go(all)}>Ver {found.total === 1 ? 'el resultado' : `los ${found.total.toLocaleString('es-EC')} resultados`}</button>
          </>) : <p>No hay resultados para “{found.text}”. Prueba con otra palabra.</p>}
        </div>
      )}
    </form>
  )
}
