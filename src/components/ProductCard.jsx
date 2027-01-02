import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { money, plural } from '../lib/pricing'
import { useCart } from '../hooks/useCart'
import { flyToCart } from '../hooks/useGsap'
import Icon from './Icons'
import { useToast } from './Toast'
import { useIva } from './Layout'

/** Agrega al carrito con la foto volando hacia él. `ref` va en el contenedor que tiene la foto. */
export function useAgregar(p) {
  const { add } = useCart()
  const toast = useToast()
  const ref = useRef(null)
  const [added, setAdded] = useState(false)
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(false), 1400); return () => clearTimeout(t) }, [added])
  const onAdd = () => { add(p, 1); flyToCart(ref.current); setAdded(true); toast(`${p.name} agregado`, { to: '/carrito', label: 'Ver carrito' }) }
  return { ref, added, onAdd }
}

export default function ProductCard({ p }) {
  const ivaPct = useIva()
  const { ref, added, onAdd } = useAgregar(p)
  const img = p.images?.[0]
  const stock = Number(p.stock)
  const quedan = stock >= 1 && stock <= 5 && Number.isInteger(stock) ? stock : 0 // pocas unidades reales en bodega
  const tier = p.volume_tiers?.[0] // primer escalón de precio por volumen, si lo hay
  return (
    <article className="pc" data-reveal ref={ref}>
      <div className="pc__f">
        <Link to={`/producto/${p.slug}`} tabIndex={-1} aria-hidden="true">
          {img ? <img src={img.url} alt="" width="880" height="660" loading="lazy" decoding="async" /> : <span className="pc__nada"><Icon name="materiales" size={48} /></span>}
        </Link>
        {p.discount_pct > 0 && <span className="badge">{p.badge || `-${p.discount_pct} %`}</span>}
        {(stock <= 0 || quedan > 0) && <span className="pc__stock">{stock <= 0 ? 'Bajo pedido' : `Quedan ${quedan}`}</span>}
        <button type="button" className={`mas-btn ${added ? 'mas-btn--ok' : ''}`} onClick={onAdd} aria-label={`Agregar ${p.name} al carrito`}><Icon name={added ? 'check' : 'plus'} size={22} strokeWidth={2.4} /></button>
      </div>
      <div className="pc__p num"><b>{money(p.final_price)}</b>{p.discount_pct > 0 && <s>{money(p.price)}</s>}</div>
      <Link to={`/producto/${p.slug}`} className="pc__n">{p.name}</Link>
      <span className="pc__u">{p.brand && !p.name.toLowerCase().includes(p.brand.toLowerCase()) ? `${p.brand}, ` : ''}por {p.unit}{ivaPct > 0 ? ', incluye IVA' : ''}</span>
      {tier && <span className="pc__v num">Desde {tier.min_qty} {plural(p.unit, tier.min_qty)}: {money(tier.unit_price)} c/u</span>}
    </article>
  )
}
