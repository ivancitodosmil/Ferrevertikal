import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap, useReveal, useParallax } from '../hooks/useGsap'
import { useAsync } from '../hooks/useAsync'
import { listCategories, searchProducts, getCatalogCounts, listActivePromotions } from '../services/catalog'
import { useSettings } from '../components/Layout'
import ProductCard from '../components/ProductCard'
import SearchBox from '../components/SearchBox'
import Icon from '../components/Icons'
import MapView from '../components/MapView'
import Lightbox from '../components/Lightbox'
import Escena, { Pasos } from '../components/Escena'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Home() {
  const { home = {}, contact = {} } = useSettings()
  const cats = useAsync(listCategories, [])
  const featured = useAsync(async () => (await searchProducts({ featured: true, limit: 8 })).rows, [])
  const counts = useAsync(getCatalogCounts, [])
  const promos = useAsync(listActivePromotions, [])
  const nPromo = useAsync(async () => (await searchProducts({ promo: true, limit: 1 })).total, []).data || 0

  return (
    <>
      <Hero home={home} nProds={counts.data?.total} products={featured.data} />
      <Pasos />
      <Categories cats={cats.data} />
      <Featured products={featured.data} />
      <Marcas />
      <Bodega />
      <Delivery note={home.delivery_note} contact={contact} />
      {nPromo > 0 && <PromoTeaser n={nPromo} promo={(promos.data || [])[0]} />}
      <Visit contact={contact} />
    </>
  )
}

/** 3 001 → 3000: cifra redonda para mostrar "3 000+". Nunca baja de los 500 productos que hay en bodega. */
const redondo = (n) => Math.max(500, Math.floor((n || 0) / 100) * 100)

const POPULARES = ['Cemento', 'Varilla', 'Pintura', 'Taladro', 'Breaker']

function Hero({ home, nProds, products }) {
  return (
    <section className="portada">
      <div className="wrap portada__in">
        <div className="portada__txt">
          <h1>Todo para tu obra, <em>en Loja.</em></h1>
          <p>{home.tagline || 'Tu proyecto, nuestro compromiso'}. Más de {redondo(nProds).toLocaleString('es-EC')} productos con precio a la vista.</p>
          <SearchBox id="buscar-hero" className="hero__buscar" placeholder="¿Qué necesitas hoy?" buttonLabel="Buscar" />
          <div className="portada__pop"><span>Lo más buscado:</span>{POPULARES.map((t) => <Link key={t} to={`/catalogo?q=${encodeURIComponent(t.toLowerCase())}`}>{t}</Link>)}</div>
          <div className="portada__cta"><Link to="/catalogo" className="btn btn--lg">Ver productos</Link></div>
        </div>
        <Escena products={products} />
      </div>
    </section>
  )
}

/* Categorías que tienen foto en public/images/categorias; una nueva creada desde el panel usa su icono */
export const CAT_FOTOS = new Set(['cemento', 'hierro', 'herramientas', 'materiales-para-obra', 'pinturas', 'electricos', 'plomeria-sanitarios', 'cubiertas', 'tornilleria', 'cerrajeria', 'adhesivos', 'seguridad', 'jardin-hogar'])

function Categories({ cats }) {
  const ref = useReveal([cats])
  return (
    <section className="section" ref={ref}>
      <div className="wrap">
        <div className="titulo"><h2>Compra por categoría</h2></div>
        <div className="mosaico">
          {(cats || []).map((c) => (
            <Link key={c.id} to={`/catalogo/${c.slug}`} className="pieza" data-reveal>
              <span className="pieza__img">{CAT_FOTOS.has(c.slug) ? <img src={`/images/categorias/${c.slug}.webp`} alt="" width="900" height="900" loading="lazy" /> : <Icon name={c.icon || 'materiales'} size={40} />}</span>
              <strong>{c.name}</strong>
            </Link>
          ))}
          {cats && <Link to="/catalogo" className="pieza pieza--todo" data-reveal><span className="pieza__img"><Icon name="next" size={40} /></span><strong>Ver todo</strong></Link>}
        </div>
      </div>
    </section>
  )
}

function Featured({ products }) {
  const ref = useReveal([products])
  return (
    <section className="section section--concreto" ref={ref}>
      <div className="wrap">
        <div className="titulo">
          <div className="titulo__row" data-reveal><h2>Directo de la bodega</h2><Link to="/catalogo" className="link">Ver catálogo completo</Link></div>
          <p className="titulo__lead" data-reveal>Productos en stock, listos para entregar en tu obra.</p>
        </div>
        <div className="grid grid--4 destacados">
          {(products || []).map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </div>
    </section>
  )
}

/* Marquesina de marcas: una sola línea en movimiento continuo */
const MARCAS = ['Adelca', 'Plastigama', 'Edesa', 'Cóndor', 'Siemens', 'Techolit', 'Orso', 'Wavin', 'Pegatanke']
function Marcas() {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      const tw = gsap.to('.marcas__track', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 })
      const el = ref.current
      const slow = () => gsap.to(tw, { timeScale: 0.15, duration: 0.6 }), fast = () => gsap.to(tw, { timeScale: 1, duration: 0.6 })
      el.addEventListener('mouseenter', slow); el.addEventListener('mouseleave', fast)
      return () => { el.removeEventListener('mouseenter', slow); el.removeEventListener('mouseleave', fast) }
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <div className="marcas" ref={ref} aria-label="Marcas que trabajamos">
      <p className="marcas__t">Las marcas que pide tu maestro, en stock</p>
      <div className="marcas__track">
        {[...MARCAS, ...MARCAS].map((m, n) => <span key={n} aria-hidden={n >= MARCAS.length}>{m}</span>)}
      </div>
    </div>
  )
}

/* Mosaico de la bodega: fotos reales en mosaico, con revelado y parallax por pieza */
const FOTOS = [
  { k: 'a', src: '/images/bodega-frente.jpg', t: 'Bodega principal', d: 'Cemento, bloques y hierro listos para cargar en tu camioneta.', v: 5 },
  { k: 'b', src: '/images/bodega-tanques.jpg', t: 'Tanques y varilla', v: -8 },
  { k: 'c', src: '/images/pasillo-pinturas.jpg', t: 'Pinturas y acabados', v: 7 },
  { k: 'd', src: '/images/sanitarios.jpg', t: 'Sanitarios y grifería', v: -6 },
  { k: 'e', src: '/images/pasillo-electricos.jpg', t: 'Eléctricos y herramientas', v: 9 },
  { k: 'f', src: '/images/obra-entrega.jpg', t: 'Entrega en obra', d: 'Nuestros camiones descargan donde estás construyendo.', v: -5 },
  { k: 'g', src: '/images/camion-varillas.jpg', t: 'Carga directa', v: 8 },
]
function Bodega() {
  const ref = useRef(null)
  const [lb, setLb] = useState(null) // índice de la foto ampliada
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      const tiles = gsap.utils.toArray('.foto')
      gsap.set('.titulo [data-reveal]', { y: 30 })
      gsap.to('.titulo [data-reveal]', { y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true } })
      gsap.fromTo(tiles, { clipPath: 'inset(22% 0 0 0 round 12px)' }, { clipPath: 'inset(0% 0 0 0 round 12px)', duration: 1.1, ease: 'power4.out', stagger: 0.09, scrollTrigger: { trigger: '.bodega', start: 'top 82%', once: true } })
      gsap.fromTo('.foto img', { scale: 1.3 }, { scale: 1, duration: 1.4, ease: 'power3.out', stagger: 0.09, clearProps: 'transform', scrollTrigger: { trigger: '.bodega', start: 'top 82%', once: true } })
      const k = window.innerWidth < 760 ? 0.4 : 1 // en celular el parallax es más suave para que las piezas no se monten
      tiles.forEach((t) => {
        const v = (Number(t.dataset.v) || 0) * k
        gsap.fromTo(t, { yPercent: -v }, { yPercent: v, ease: 'none', scrollTrigger: { trigger: '.bodega', start: 'top bottom', end: 'bottom top', scrub: true } })
      })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <section className="section" ref={ref} aria-label="Nuestra bodega">
      <div className="wrap">
        <div className="titulo">
          <div className="titulo__row" data-reveal><h2>Así es nuestra bodega</h2><Link to="/catalogo" className="link">Ver catálogo</Link></div>
          <p className="titulo__lead" data-reveal>Más de 500 productos en físico. Lo ves, lo cargas o te lo llevamos. Sin intermediarios.</p>
        </div>
        <div className="bodega">
          {FOTOS.map((f, n) => (
            <figure className={`foto foto--${f.k}`} key={f.src} data-v={f.v} onClick={() => setLb(n)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLb(n) } }} aria-label={`Ampliar foto: ${f.t}`}>
              <img src={f.src} alt={f.t} loading="lazy" />
              <figcaption className="foto__cap"><strong>{f.t}</strong>{f.d && <span>{f.d}</span>}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      {lb != null && <Lightbox items={FOTOS.map((f) => ({ src: f.src, t: f.t, d: f.d }))} index={lb} onIndex={setLb} onClose={() => setLb(null)} />}
    </section>
  )
}

function Delivery({ note, contact }) {
  const img = useParallax(10)
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      const sec = ref.current
      const items = sec.querySelectorAll('.entrega__txt > *')
      gsap.set(items, { y: 34 })
      gsap.to(items, { y: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 70%', once: true } })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <section className="section section--tight" ref={ref}>
      <div className="wrap entrega">
        <div className="entrega__img" ref={img}><img src="/images/camion-carga.jpg" alt="Camión de Ferre Vertikal cargando varillas en bodega" /></div>
        <div className="entrega__txt">
          <h2>Te lo llevamos a la obra</h2>
          <p>{note || 'Entregamos en obra con nuestros camiones.'} Hierro, cemento, tejas y materiales pesados sin que tengas que moverte del proyecto.</p>
          <div>
            <a className="btn" href={`https://wa.me/${contact.whatsapp || ''}`} target="_blank" rel="noreferrer">Coordinar una entrega</a>
          </div>
        </div>
      </div>
    </section>
  )
}

function PromoTeaser({ n, promo }) {
  const ends = promo?.ends_at ? new Date(promo.ends_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'long' }) : null
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.promo__big', { xPercent: -10, autoAlpha: 0.4 }, { xPercent: 4, autoAlpha: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.to('.promo__sello', { rotate: 360, duration: 16, ease: 'none', repeat: -1 })
      gsap.fromTo('.promo__txt > *', { y: 30 }, { y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: ref.current, start: 'top 72%', once: true } })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <section className="section" ref={ref}>
      <div className="wrap promo">
        <div className="promo__big">
          {promo?.badge || 'Ofertas'}
          <small>{promo?.name || 'en productos seleccionados'}</small>
          <svg className="promo__sello" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="58" />
            <defs><path id="sello-circ" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" /></defs>
            <text><textPath href="#sello-circ" textLength="276" lengthAdjust="spacing">OFERTAS DE LA SEMANA · PRECIO DE OBRA · </textPath></text>
            <text className="pct" x="60" y="74" textAnchor="middle">%</text>
          </svg>
        </div>
        <div className="promo__txt">
          <h3>Precios especiales para constructores y maestros de obra.</h3>
          <p className="muted">
            {promo?.description ? `${promo.description}. ` : ''}
            {n > 0 ? `Hoy aplica a ${n} producto${n === 1 ? '' : 's'} del catálogo` : 'Consulta los productos con descuento vigente'}
            {ends ? ` y dura hasta el ${ends}.` : '. Las promociones cambian cada semana.'}
          </p>
          <div><Link to="/promociones" className="btn btn--carbon">Ver promociones</Link></div>
        </div>
      </div>
    </section>
  )
}

function Visit({ contact }) {
  const ref = useReveal([contact.lat])
  if (contact.lat == null) return null
  return (
    <section className="section section--concreto" ref={ref}>
      <div className="wrap visita">
        <div className="visita__txt" data-reveal>
          <h2>Visítanos en Loja</h2>
          <p className="muted">Av. 8 de Diciembre, junto a la Clínica Nataly. Parqueadero para camionetas y carga directa desde bodega.</p>
          <dl>
            <dt>Horario</dt><dd>{contact.hours}</dd>
            <dt>Teléfono</dt><dd>{contact.phone}</dd>
            <dt>Correo</dt><dd>{contact.email}</dd>
          </dl>
          <div><a className="link" href={contact.maps_url} target="_blank" rel="noreferrer">Abrir en Google Maps</a></div>
        </div>
        <div className="mapa-wrap" data-reveal><MapView lat={Number(contact.lat)} lng={Number(contact.lng)} address={contact.address} height={420} /></div>
      </div>
    </section>
  )
}
