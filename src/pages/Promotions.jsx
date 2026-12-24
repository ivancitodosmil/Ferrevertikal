import { useState } from 'react'
import { useAsync } from '../hooks/useAsync'
import { useReveal } from '../hooks/useGsap'
import { listPromotedProducts, listActivePromotions, PAGE_SIZE } from '../services/catalog'
import ProductCard from '../components/ProductCard'

export default function Promotions() {
  const [page, setPage] = useState(1)
  const prods = useAsync(() => listPromotedProducts(page * PAGE_SIZE), [page])
  const rows = prods.data?.rows || []
  const promos = useAsync(listActivePromotions, [])
  const ref = useReveal([prods.data])
  return (
    <section className="section--tight" ref={ref}>
      <div className="wrap">
        <div className="titulo">
          <div className="titulo__row"><h2>Promociones</h2></div>
          <p className="titulo__lead">Descuentos vigentes esta semana. El precio grande es el que pagas; el tachado es el de lista.</p>
        </div>
        {promos.data?.length > 0 && (
          <div className="row" style={{ marginBottom: 28 }}>
            {promos.data.map((pr) => (
              <div key={pr.id} className="aviso">
                <strong>{pr.badge} {pr.name}.</strong>{pr.description ? ` ${pr.description}.` : ''}
                {pr.min_qty > 1 ? ` Llevando ${pr.min_qty} o más del mismo producto.` : ''}
                {pr.ends_at ? ` Hasta el ${new Date(pr.ends_at).toLocaleDateString('es-EC')}.` : ''}
              </div>
            ))}
          </div>
        )}
        {prods.loading && !prods.data && <p className="estado">Cargando…</p>}
        {prods.error && <p className="error">No pudimos cargar las promociones. Recarga la página.</p>}
        {prods.data && rows.length === 0 && <div className="vacio"><h3>Hoy no hay promociones activas</h3><p className="muted">Vuelve pronto o escríbenos para precios por volumen.</p></div>}
        <div className="grid grid--4">{rows.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        {rows.length > 0 && rows.length < prods.data.total && <div className="mas"><span className="muted num">Ves {rows.length} de {prods.data.total}</span><button className="btn btn--outline" onClick={() => setPage((n) => n + 1)} disabled={prods.loading}>{prods.loading ? 'Cargando…' : 'Mostrar más'}</button></div>}
      </div>
    </section>
  )
}
