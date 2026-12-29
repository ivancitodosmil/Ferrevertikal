import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icons'
import ProductCard from '../components/ProductCard'
import { buscarPorFoto } from '../lib/foto'

// Cotizar por foto: el cliente sube la foto, /api/foto la compara con el catálogo y aquí elige.
const TITULO = {
  hay: (n) => `Lo tenemos: ${n}`,
  parecidos: (n) => `No tenemos ${n}, pero esto te puede servir`,
  no_hay: (n) => `No tenemos ${n}`,
  no_claro: () => 'No alcanzamos a ver qué producto es',
}

export default function PhotoQuote() {
  const [foto, setFoto] = useState(null) // { file, url }
  const [nota, setNota] = useState('')
  const [estado, setEstado] = useState({}) // { cargando } | { error } | { res }
  const turno = useRef(0)
  const salida = useRef(null)
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto.url) }, [foto])
  useEffect(() => { if (estado.res) salida.current?.focus() }, [estado.res])

  const elegir = (file) => {
    if (!file) return
    turno.current++
    if (!file.type.startsWith('image/')) return setEstado({ error: 'Ese archivo no es una foto.' })
    setFoto({ file, url: URL.createObjectURL(file) }); setNota(''); setEstado({})
  }
  const buscar = async (e) => {
    e.preventDefault()
    const n = ++turno.current
    setEstado({ cargando: true })
    try { const res = await buscarPorFoto(foto.file, nota); if (n === turno.current) setEstado({ res }) }
    catch (err) { if (n === turno.current) setEstado({ error: err.message }) }
  }
  const { cargando, error, res } = estado

  return (
    <section className="wrap pfoto">
      <h1>Cotiza por foto</h1>
      <p className="pfoto__l">¿Tienes la pieza pero no sabes cómo se llama? Sube una foto y la buscamos en nuestro catálogo.</p>
      <form className="pfoto__caja" onSubmit={buscar}>
        <label className={`pfoto__drop ${foto ? 'pfoto__drop--ok' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); elegir(e.dataTransfer.files[0]) }}>
          <input type="file" accept="image/*" className="pfoto__in" onChange={(e) => { elegir(e.target.files[0]); e.target.value = '' }} />
          {foto ? <><img src={foto.url} alt="Tu foto" /><span className="pfoto__otra"><Icon name="camera" size={18} /> Cambiar foto</span></>
            : <><Icon name="camera" size={48} /><strong>Sube o toma una foto</strong><span>De cerca y con luz. Si tiene etiqueta o medida, que se lea.</span></>}
        </label>
        <div className="pfoto__datos">
          <label htmlFor="pf-nota">{res?.pregunta || '¿Algo que debamos saber? (opcional)'}</label>
          <textarea id="pf-nota" rows="3" maxLength="300" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: es para tubo de media pulgada" />
          <button className="btn btn--lg" disabled={!foto || cargando}>{cargando ? 'Buscando en el catálogo…' : res ? 'Buscar otra vez' : 'Buscar en el catálogo'}</button>
          <small>Tu foto se analiza con Gemini, de Google. La tienda no la guarda.</small>
          {error && <p className="aviso" role="alert">{error}</p>}
        </div>
      </form>
      {cargando && <div className="pcs pfoto__espera" role="status" aria-label="Buscando productos">{[1, 2, 3, 4].map((i) => <div className="sk" key={i} />)}</div>}
      {res && (
        <div className="pfoto__res">
          <h2 ref={salida} tabIndex={-1}>{TITULO[res.estado](res.nombre || 'ese producto')}</h2>
          <p className="pfoto__l">{res.estado === 'no_claro' ? 'Prueba con otra foto, más cerca y con un solo producto.' : res.consejo || (res.estado === 'no_hay' ? 'Tampoco encontramos algo parecido en el catálogo.' : '')}</p>
          {res.iguales.length > 0 && <div className="pcs">{res.iguales.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
          {res.alternativas.length > 0 && <>{res.iguales.length > 0 && <h3>También te puede servir</h3>}<div className="pcs">{res.alternativas.map((p) => <ProductCard key={p.id} p={p} />)}</div></>}
          <Link className="link" to="/catalogo">Ver todo el catálogo</Link>
        </div>
      )}
    </section>
  )
}
