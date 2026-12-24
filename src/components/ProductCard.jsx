import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { money, plural } from '../lib/pricing'
import { useCart } from '../hooks/useCart'
import { flyToCart } from '../hooks/useGsap'
import Icon from './Icons'
import { useToast } from './Toast'
import { useIva } from './Layout'

export default function ProductCard({ p }) {
  const { add } = useCart()
  const toast = useToast()
  const ivaPct = useIva()
  const ref = useRef(null)
  const [added, setAdded] = useState(false)
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(false), 1400); return () => clearTimeout(t) }, [added])
  const img = p.images?.[0]
  const quedan = Number(p.stock) >= 1 && Number(p.stock) <= 5 && Number.isInteger(Number(p.stock)) ? Number(p.stock) : 0 // pocas unidades reales en bodega
  const tier = p.volume_tiers?.[0] // primer escalón de precio por volumen, si lo hay
  const onAdd = () => { add(p, 1); flyToCart(ref.current); setAdded(true); toast(`${p.name} agregado`, { to: '/carrito', label: 'Ver carrito' }) }
  return (
    <article className="card" data-reveal ref={ref}>
      <Link to={`/producto/${p.slug}`} className="card__img" aria-label={p.name}>
        {img ? <img src={img.url} alt={img.alt || p.name} width="880" height="660" loading="lazy" decoding="async" /> : <div className="card__sinfoto"><Icon name="materiales" size={48} /></div>}
        {p.discount_pct > 0 && <span className="badge">{p.badge || `-${p.discount_pct} %`}</span>}
        <span className={`stock ${p.stock <= 0 ? 'stock--no' : quedan ? 'stock--poco' : 'stock--ok'}`}>{p.stock <= 0 ? 'Bajo pedido' : quedan ? `Quedan ${quedan}` : 'En stock'}</span>
      </Link>
      <div className="card__body">
        <span className="card__cat">{p.category_name}</span>
        <Link to={`/producto/${p.slug}`} className="card__name">{p.name}</Link>
        <span className="card__meta">{[p.brand, p.sku].filter(Boolean).join(' · ')}</span>
      </div>
      <div className="card__foot">
        <div className="precio num">
          <span className="precio__final">{money(p.final_price)}</span>
          {p.discount_pct > 0 && <span className="precio__antes">{money(p.price)}</span>}
          <span className="precio__unidad">por {p.unit}{ivaPct > 0 ? ', incluye IVA' : ''}</span>
          {tier && <span className="precio__vol">Desde {tier.min_qty} {plural(p.unit, tier.min_qty)}: {money(tier.unit_price)} c/u</span>}
        </div>
        <button className={`card__add ${added ? 'card__add--ok' : ''}`} onClick={onAdd}><Icon name={added ? 'check' : 'plus'} /> {added ? 'Agregado' : 'Agregar al carrito'}</button>
      </div>
    </article>
  )
}
