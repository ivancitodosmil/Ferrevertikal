import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icons'
import ProductCard from '../components/ProductCard'
import ListaCotizada from '../components/ListaCotizada'
import { buscarPorFoto } from '../lib/foto'

// Cotizar por foto: el cliente sube su lista o una pieza, /api/foto la compara con el catálogo y aquí elige.
const TITULO = {
  hay: (n) => `Lo tenemos: ${n}`,
  parecidos: (n) => `No tenemos ${n}, pero esto te puede servir`,
  no_hay: (n) => `No tenemos ${n}`,
  no_claro: () => 'No alcanzamos a ver qué producto es',
}

const SIN_CAMARA = {
  NotAllowedError: 'El navegador no dio permiso para usar la cámara. Actívalo en el candado junto a la dirección de la página y vuelve a intentar, o sube una foto.',
  NotFoundError: 'No encontramos una cámara en este equipo. Puedes subir una foto.',
  NotReadableError: 'Otro programa está usando la cámara. Ciérralo y vuelve a intentar, o sube una foto.',
}

export default function PhotoQuote() {
  const [foto, setFoto] = useState(null) // { file, url }
  const [nota, setNota] = useState('')
  const [estado, setEstado] = useState({}) // { cargando } | { error } | { res }
  const turno = useRef(0)
  const salida = useRef(null)
  const camara = useRef(null)
  const galeria = useRef(null)
  const [vivo, setVivo] = useState(null) // cámara abierta en la página: null | 'abriendo' | MediaStream
  const video = useRef(null)
  const pedido = useRef(0)
  const stream = vivo instanceof Object ? vivo : null
  useEffect(() => {
    if (!stream) return
    video.current.srcObject = stream
    return () => stream.getTracks().forEach((t) => t.stop())
  }, [stream])
  useEffect(() => () => { pedido.current++ }, []) // si sale de la página antes de dar permiso, la cámara no queda prendida
  const cerrar = () => { pedido.current++; setVivo(null) }
  const tomar = async () => {
    // En el celular se usa su propia cámara (enfoca mejor); en computadora se abre aquí mismo
    if (matchMedia('(pointer: coarse)').matches || !navigator.mediaDevices?.getUserMedia) return camara.current.click()
    const n = ++pedido.current
    setVivo('abriendo'); setEstado({}); turno.current++
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } })
      if (n === pedido.current) setVivo(s)
      else s.getTracks().forEach((t) => t.stop())
    } catch (err) {
      if (n !== pedido.current) return
      setVivo(null); setEstado({ error: SIN_CAMARA[err.name] || 'No pudimos abrir la cámara. Puedes subir una foto.' })
    }
  }
  const capturar = () => {
    const v = video.current
    if (!v?.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    c.getContext('2d').drawImage(v, 0, 0)
    c.toBlob((b) => { if (b) elegir(new File([b], 'foto.jpg', { type: 'image/jpeg' })) }, 'image/jpeg', 0.92)
  }
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto.url) }, [foto])
  useEffect(() => { if (estado.res) salida.current?.focus() }, [estado.res])

  const elegir = (file) => {
    if (!file) return
    turno.current++; cerrar()
    if (!file.type.startsWith('image/')) return setEstado({ error: 'Ese archivo no es una foto.' })
    setFoto({ file, url: URL.createObjectURL(file) }); setNota(''); setEstado({})
  }
  const leer = (e) => { elegir(e.target.files[0]); e.target.value = '' }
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
      <p className="pfoto__l">Toma o sube una foto de tu lista de materiales y te armamos el carrito. También sirve la foto de una pieza que no sabes cómo se llama.</p>
      <form className="pfoto__caja" onSubmit={buscar}>
        <div className="pfoto__foto">
          <div className={`pfoto__drop ${foto || stream ? 'pfoto__drop--ok' : ''}`} onClick={() => { if (!vivo) galeria.current.click() }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); elegir(e.dataTransfer.files[0]) }}>
            {stream ? <video ref={video} autoPlay playsInline muted aria-label="Vista de tu cámara" />
              : vivo ? <><Icon name="camera" size={48} /><strong>Abriendo la cámara…</strong><span>Si el navegador pregunta, elige Permitir.</span></>
              : foto ? <img src={foto.url} alt="Tu foto" />
              : <><Icon name="camera" size={48} /><strong>Muéstranos tu lista o la pieza</strong><span>De cerca y con luz. Que se lean las letras y las medidas.</span></>}
          </div>
          {/* capture abre la cámara directo en el celular; sin capture se elige de la galería */}
          <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={leer} />
          <input ref={galeria} type="file" accept="image/*" hidden onChange={leer} />
          <div className="pfoto__btns">
            {vivo ? <>
              <button type="button" className="pfoto__b pfoto__b--cam" key={stream ? 'lista' : 'abriendo'} autoFocus={!!stream} disabled={!stream} onClick={capturar}><Icon name="camera" size={22} /> Capturar</button>
              <button type="button" className="pfoto__b" key="cancelar" onClick={cerrar}>Cancelar</button>
            </> : <>
              <button type="button" className="pfoto__b pfoto__b--cam" onClick={tomar}><Icon name="camera" size={22} /> {foto ? 'Tomar otra' : 'Tomar foto'}</button>
              <button type="button" className="pfoto__b" onClick={() => galeria.current.click()}><Icon name="imagen" size={22} /> {foto ? 'Subir otra' : 'Subir foto'}</button>
            </>}
          </div>
        </div>
        <div className="pfoto__datos">
          <label htmlFor="pf-nota">{res?.pregunta || '¿Algo que debamos saber? (opcional)'}</label>
          <textarea id="pf-nota" rows="3" maxLength="300" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: la tubería es para agua caliente" />
          <button className="btn btn--lg" disabled={!foto || cargando || !!vivo}>{cargando ? 'Leyendo tu foto, espera unos segundos…' : res ? 'Buscar otra vez' : 'Buscar en el catálogo'}</button>
          <small>Tu foto se analiza con Gemini, de Google. La tienda no la guarda.</small>
          {error && <p className="aviso" role="alert">{error}</p>}
        </div>
      </form>
      {cargando && <div className="pcs pfoto__espera" role="status" aria-label="Buscando productos">{[1, 2, 3, 4].map((i) => <div className="sk" key={i} />)}</div>}
      {res?.estado === 'lista' && <ListaCotizada key={turno.current} res={res} foto={foto?.url} titulo={salida} />}
      {res && res.estado !== 'lista' && (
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
