import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon, { WhatsAppIcon } from './Icons'
import { useSettings } from './Layout'
import { useCart } from '../hooks/useCart'
import { money, plural, unitPriceFor } from '../lib/pricing'
import { waLink } from '../lib/orders'
import { searchProducts } from '../services/catalog'

/** Otras opciones para un renglón: las que recomendó la foto y un buscador en todo el catálogo. */
function Cambiar({ id, linea, onElegir }) {
  const [q, setQ] = useState('')
  const [hallados, setHallados] = useState(null)
  useEffect(() => {
    if (q.trim().length < 2) return setHallados(null)
    let vigente = true
    const t = setTimeout(() => searchProducts({ search: q, limit: 8 }).then((r) => vigente && setHallados(r.rows)).catch(() => vigente && setHallados([])), 300)
    return () => { vigente = false; clearTimeout(t) }
  }, [q])
  const ops = hallados || linea.opciones.filter((p) => p.id !== linea.p?.id)
  return (
    <div className="lis__ops" id={id}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar otro producto" aria-label={`Buscar otro producto para ${linea.texto}`} />
      {ops.map((p) => (
        <button type="button" key={p.id} onClick={() => onElegir(p)}>
          {p.images?.[0] ? <img src={p.images[0].url} alt="" loading="lazy" /> : <span />}
          <span>{p.name}{Number(p.stock) <= 0 && <small>Bajo pedido</small>}</span><b className="num">{money(p.final_price)}</b>
        </button>
      ))}
      {!ops.length && <p>{hallados ? 'No encontramos nada con ese nombre.' : 'Escribe el nombre del producto para buscarlo.'}</p>}
    </div>
  )
}

/** Carrito armado con la foto de una lista: cada renglón con su producto recomendado, que el cliente puede cambiar. */
export default function ListaCotizada({ res, foto, titulo }) {
  const { add } = useCart()
  const { contact = {} } = useSettings()
  const nav = useNavigate()
  const [lineas, setLineas] = useState(() => res.lineas.map((l, n) => ({ ...l, n, p: l.opciones[0] || null, qty: l.cantidad })))
  const [abierta, setAbierta] = useState(null)
  const poner = (n, cambio) => setLineas((ls) => ls.map((l) => (l.n === n ? { ...l, ...cambio } : l)))
  const listas = lineas.filter((l) => l.p)
  const faltan = lineas.filter((l) => !l.p)
  const total = listas.reduce((s, l) => s + Math.round(l.qty * unitPriceFor(l.p, l.qty).unit_price * 100) / 100, 0)
  const seguir = () => { listas.forEach((l) => add(l.p, l.qty, l.texto)); nav('/carrito') }

  return (
    <div className="lis">
      <h2 ref={titulo} tabIndex={-1}>{listas.length ? 'Armamos tu carrito con la lista' : 'No encontramos estos productos'}</h2>
      <p className="pfoto__l">Revisa que cada producto sea el que pediste. Puedes cambiarlo, ajustar la cantidad o quitarlo.</p>
      {res.recortada && <p className="aviso">Tu lista es larga y leímos los primeros {res.lineas.length} renglones. Manda otra foto con el resto.</p>}
      <div className="lis__cols">
        <ol className="lis__l">
          {lineas.map((l) => (
            <li key={l.n} className={l.p ? '' : 'lis__no'}>
              <p className="lis__pide"><span>En tu lista</span> {l.texto}</p>
              <div className="lis__fila">
                {l.p?.images?.[0] ? <img src={l.p.images[0].url} alt="" /> : <span className="lis__sin"><Icon name={l.p ? 'materiales' : 'search'} size={26} /></span>}
                <div className="lis__n">
                  <strong>{l.p ? l.p.name : 'No lo encontramos en el catálogo'}</strong>
                  {l.p && <small className="num">{money(unitPriceFor(l.p, l.qty).unit_price)} por {l.p.unit}{Number(l.p.stock) <= 0 ? ', bajo pedido' : ''}</small>}
                </div>
                {l.p && <div className="cantidad">
                  <button type="button" onClick={() => poner(l.n, { qty: Math.max(1, l.qty - 1) })} aria-label="Menos">−</button>
                  <input type="number" min="1" value={l.qty} onChange={(e) => poner(l.n, { qty: Math.max(1, Math.floor(e.target.value) || 1) })} aria-label={`Cantidad de ${l.p.name}`} />
                  <button type="button" onClick={() => poner(l.n, { qty: l.qty + 1 })} aria-label="Más">+</button>
                </div>}
                {l.p && <b className="lis__t num">{money(l.qty * unitPriceFor(l.p, l.qty).unit_price)}</b>}
              </div>
              {l.aviso && <p className="lis__ojo">{l.aviso}</p>}
              <div className="lis__acc">
                <button type="button" aria-expanded={abierta === l.n} aria-controls={`ops-${l.n}`} onClick={() => setAbierta(abierta === l.n ? null : l.n)}><Icon name={l.p ? 'edit' : 'search'} size={18} /> {l.p ? 'Cambiar' : 'Buscar'}</button>
                <button type="button" onClick={() => setLineas((ls) => ls.filter((x) => x.n !== l.n))} aria-label={`Quitar ${l.texto}`}><Icon name="trash" size={18} /> Quitar</button>
              </div>
              {abierta === l.n && <Cambiar id={`ops-${l.n}`} linea={l} onElegir={(p) => { poner(l.n, { p, aviso: '' }); setAbierta(null) }} />}
            </li>
          ))}
          {!lineas.length && <li>Quitaste todos los productos. Busca otra vez o manda otra foto.</li>}
        </ol>
        <aside className="lis__r">
          {foto && <a href={foto} target="_blank" rel="noreferrer" aria-label="Ver tu lista en grande"><img src={foto} alt="Foto de tu lista" /></a>}
          <p className="lis__total"><span>{listas.length} {plural('producto', listas.length)}</span><b className="num">{money(total)}</b></p>
          <button type="button" className="btn btn--lg" disabled={!listas.length} onClick={seguir}><Icon name="cart" /> Continuar con mi pedido</button>
          {faltan.length > 0 && contact.whatsapp && <a className="btn btn--wa" target="_blank" rel="noreferrer" href={waLink(contact.whatsapp, `Hola, no encontré esto en la web. ¿Lo tienen?\n${faltan.map((l) => `- ${l.texto}`).join('\n')}`)}><WhatsAppIcon /> Preguntar por {faltan.length === 1 ? 'el que falta' : `los ${faltan.length} que faltan`}</a>}
        </aside>
      </div>
    </div>
  )
}
