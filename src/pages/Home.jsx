import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap, ScrollTrigger, useReveal } from '../hooks/useGsap'
import { useAsync } from '../hooks/useAsync'
import { listCategories, searchProducts, getCatalogCounts, listProductsBySlugs } from '../services/catalog'
import { useSettings } from '../components/Layout'
import ProductCard, { useAgregar } from '../components/ProductCard'
import Icon, { WhatsAppIcon } from '../components/Icons'
import { Direccion } from '../components/Header'
import MapView from '../components/MapView'
import { money } from '../lib/pricing'
import { waLink, comoLlegar, wazeLink } from '../lib/orders'
import { VITRINA, ESTANTES, MARCAS, CAT_IMG } from '../data/portada'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const SLUGS = [...new Set([...VITRINA.flat(), ...ESTANTES.flatMap((e) => e.slugs)])]

export default function Home() {
  const { contact = {} } = useSettings()
  const cats = useAsync(listCategories, [])
  const counts = useAsync(getCatalogCounts, [])
  const nPromo = useAsync(async () => (await searchProducts({ promo: true, limit: 1 })).total, []).data || 0
  const prods = useAsync(async () => {
    const rows = await listProductsBySlugs(SLUGS)
    return rows.length ? rows : (await searchProducts({ limit: 12 })).rows // catálogo sin los productos elegidos: muestra los que haya
  }, [])
  const bySlug = Object.fromEntries((prods.data || []).map((p) => [p.slug, p]))
  const pick = (slugs) => slugs.map((s) => bySlug[s]).filter(Boolean)
  const estantes = ESTANTES.map((e) => ({ ...e, rows: pick(e.slugs) })).filter((e) => e.rows.length)

  return (
    <div className="inicio">
      <h1 className="sr-only">Ferre Vertikal, ferretería y materiales de construcción en Loja</h1>
      <Portada contact={contact} grupos={VITRINA.map(pick)} loading={prods.loading} total={counts.data?.total} />
      <Categorias cats={cats.data} promo={nPromo > 0} />
      {estantes.slice(0, 2).map((e) => <Estante key={e.t} {...e} />)}
      <Marcas />
      {estantes.slice(2).map((e) => <Estante key={e.t} {...e} />)}
      {!prods.loading && !estantes.length && prods.data?.length > 0 && <Estante t="Nuestros productos" to="/catalogo" rows={prods.data.slice(0, 10)} />}
      <Entrega contact={contact} />
      <Visita contact={contact} />
    </div>
  )
}

/* Primera pantalla: la bodega y cuatro productos que se pueden comprar ya. Los productos van rotando de a uno. */
function Portada({ contact, grupos, loading, total }) {
  const ref = useRef(null)
  const [turno, setTurno] = useState(0)
  const [pausa, setPausa] = useState(reduced)
  const [visible, setVisible] = useState(true)
  const [encima, setEncima] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 })
    o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    if (pausa || !visible || encima || loading) return
    const t = setInterval(() => setTurno((n) => n + 1), 2600)
    return () => clearInterval(t)
  }, [pausa, visible, encima, loading])
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .fromTo('.port__cartel', { yPercent: 105 }, { yPercent: 0, duration: 0.9 }, 0.1)
        .fromTo('.port__l span', { yPercent: 110 }, { yPercent: 0, duration: 0.8, stagger: 0.1 }, 0.35)
        .fromTo('.port__cartel .btn', { scale: 0.7 }, { scale: 1, duration: 0.7, ease: 'back.out(2)', clearProps: 'transform' }, 0.75)
      gsap.fromTo('.port__foto img', { scale: 1.14 }, { scale: 1, duration: 2.4, ease: 'power3.out' })
      gsap.fromTo('.port__foto img', { yPercent: 0 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } })
    }, ref)
    return () => ctx.revert()
  }, [])
  useLayoutEffect(() => {
    if (loading || reduced()) return
    const ctx = gsap.context(() => { gsap.from('.vit', { y: 46, scale: 0.94, duration: 0.8, stagger: 0.09, ease: 'back.out(1.5)', clearProps: 'transform' }) }, ref)
    return () => ctx.revert()
  }, [loading])
  return (
    <section className="wrap port" ref={ref} onPointerEnter={(e) => e.pointerType === 'mouse' && setEncima(true)} onPointerLeave={() => setEncima(false)} onFocus={() => setEncima(true)} onBlur={() => setEncima(false)}>
      <div className="port__foto">
        <img src="/images/camion-bodega.jpg" alt="Bodega de Ferre Vertikal con camión, varilla, malla y cemento" fetchpriority="high" />
        <div className="port__cartel">
          <h2><span className="port__l"><span>Todo para tu obra,</span></span>{' '}<span className="port__l"><span>en un solo lugar.</span></span></h2>
          <Link className="btn btn--carbon" to="/catalogo">Ver {total ? `los ${total.toLocaleString('es-EC')}` : 'todos los'} productos</Link>
        </div>
        <Direccion contact={contact} className="port__dir" />
        <button type="button" className="port__pausa" onClick={() => setPausa((v) => !v)} aria-label={pausa ? 'Reanudar la rotación de productos' : 'Pausar la rotación de productos'}><Icon name={pausa ? 'play' : 'pause'} size={18} /></button>
      </div>
      {grupos.map((g, n) => (g.length ? <Vitrina key={n} rows={g} i={Math.floor((turno + 3 - n) / 4)} /> : <div className="vit sk" key={n} />))}
    </section>
  )
}

/* Un recuadro de la portada: la foto nueva sube como una persiana sobre la anterior */
function Vitrina({ rows, i }) {
  const p = rows[i % rows.length]
  const { ref, added, onAdd } = useAgregar(p)
  const antes = useRef(p)
  const previo = antes.current
  useLayoutEffect(() => {
    if (antes.current.id === p.id) return
    antes.current = p
    if (reduced()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.vit__f--on', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.75, ease: 'power4.inOut' })
      gsap.fromTo('.vit__f--on img', { scale: 1.25 }, { scale: 1, duration: 1.1, ease: 'power3.out' })
      gsap.fromTo('.vit__e > span', { y: 14 }, { y: 0, duration: 0.5, delay: 0.35, ease: 'back.out(2)' })
    }, ref)
    return () => ctx.revert()
  }, [p, ref])
  const foto = (x) => x.images?.[0]?.url
  return (
    <article className="vit" ref={ref}>
      {previo.id !== p.id && <div className="vit__f"><span style={{ backgroundImage: `url("${foto(previo)}")` }} /></div>}
      <Link to={`/producto/${p.slug}`} className="vit__f vit__f--on" tabIndex={-1} aria-hidden="true"><img src={foto(p)} alt="" /></Link>
      <div className="vit__e">
        <span><b className="num">{money(p.final_price)}</b><Link to={`/producto/${p.slug}`}>{p.name}</Link></span>
        <button type="button" className={`mas-btn ${added ? 'mas-btn--ok' : ''}`} onClick={onAdd} aria-label={`Agregar ${p.name} al carrito`}><Icon name={added ? 'check' : 'plus'} size={22} strokeWidth={2.4} /></button>
      </div>
      {rows.slice(1).map((x) => <link key={x.id} rel="prefetch" as="image" href={foto(x)} />)}
    </article>
  )
}

function Categorias({ cats, promo }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (!cats || reduced()) return
    const ctx = gsap.context(() => {
      gsap.from('.catg', { y: 40, rotate: (n) => (n % 2 ? 2.5 : -2.5), duration: 0.7, stagger: 0.035, ease: 'back.out(1.7)', clearProps: 'transform', scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true } })
    }, ref)
    return () => ctx.revert()
  }, [cats])
  return (
    <section className="wrap estante" ref={ref}>
      <div className="estante__t"><h2>Entra directo a lo tuyo</h2><Link to="/catalogo">Ver todo</Link></div>
      <div className="catgs">
        {(cats || []).map((c) => (
          <Link key={c.id} to={`/catalogo/${c.slug}`} className="catg">
            <span className="catg__f">{CAT_IMG[c.slug] ? <img src={`/images/productos/${CAT_IMG[c.slug]}.webp`} alt="" width="880" height="660" loading="lazy" decoding="async" /> : <Icon name={c.icon || 'materiales'} size={36} />}</span>
            {c.name}
          </Link>
        ))}
        {promo && <Link to="/promociones" className="catg"><span className="catg__f catg__f--promo" aria-hidden="true">%</span>Promociones</Link>}
      </div>
    </section>
  )
}

function Estante({ t, to, rows }) {
  const ref = useReveal([rows.length])
  return (
    <section className="wrap estante" ref={ref}>
      <div className="estante__t" data-reveal><h2>{t}</h2><Link to={to}>Ver todo</Link></div>
      <div className="estante__g">{rows.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  )
}

/* Cinta naranja de marcas: avanza sola y acelera con el desplazamiento de la página */
function Marcas() {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      const tw = gsap.to('.cinta__t', { xPercent: -50, duration: 30, ease: 'none', repeat: -1 })
      const freno = gsap.to(tw, { timeScale: 1, duration: 0.9, paused: true })
      ScrollTrigger.create({
        trigger: ref.current, start: 'top bottom', end: 'bottom top',
        onToggle: (s) => (s.isActive ? tw.play() : tw.pause()),
        onUpdate: (s) => { tw.timeScale(1 + Math.min(5, Math.abs(s.getVelocity()) / 350)); freno.invalidate().restart() },
      })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <div className="cinta" ref={ref}>
      <div className="cinta__t">
        {[0, 1].map((v) => <span key={v} aria-hidden={v === 1}>{MARCAS.map((m) => <Link key={m} to={`/catalogo?marca=${encodeURIComponent(m)}`} tabIndex={v ? -1 : undefined}>{m}</Link>)}</span>)}
      </div>
    </div>
  )
}

const PASOS = ['Entregamos en tu obra en Loja', 'Pagas al recibir tu pedido', 'También puedes retirarlo en nuestra bodega']
function Entrega({ contact }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      const st = { trigger: ref.current, start: 'top 72%', once: true }
      gsap.from('.ent__f', { clipPath: 'inset(0 100% 0 0)', duration: 1.1, ease: 'power4.inOut', scrollTrigger: st })
      gsap.from('.ent__t > *', { y: 30, duration: 0.7, stagger: 0.08, delay: 0.2, ease: 'power3.out', scrollTrigger: st })
      gsap.fromTo('.ent li path', { strokeDasharray: 30, strokeDashoffset: 30 }, { strokeDashoffset: 0, duration: 0.6, stagger: 0.2, delay: 0.6, ease: 'power2.out', scrollTrigger: st })
      gsap.fromTo('.ent__f img', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <section className="wrap" ref={ref}>
      <div className="ent">
        <div className="ent__f"><img src="/images/obra-entrega.jpg" alt="Camión de Ferre Vertikal descargando material en una obra" loading="lazy" /></div>
        <div className="ent__t">
          <h2>Tú construyes, nosotros lo llevamos</h2>
          <ul>{PASOS.map((t) => <li key={t}><Icon name="check" size={22} strokeWidth={2.4} />{t}</li>)}</ul>
          <div>{contact.whatsapp && <a className="btn btn--wa" href={waLink(contact.whatsapp, 'Hola, quiero coordinar una entrega en obra')} target="_blank" rel="noreferrer"><WhatsAppIcon /> Coordinar por WhatsApp</a>}</div>
        </div>
      </div>
    </section>
  )
}

function Visita({ contact }) {
  if (contact.lat == null) return null
  return (
    <section className="wrap estante visit">
      <div className="visit__t">
        <h2>Visítanos en Loja</h2>
        <p>{contact.address}</p>
        <p><strong>{contact.hours}</strong></p>
        <div className="row">
          <a className="btn" href={comoLlegar(contact)} target="_blank" rel="noreferrer"><Icon name="pin" /> Cómo llegar</a>
          <a className="btn btn--outline" href={wazeLink(contact)} target="_blank" rel="noreferrer">Abrir en Waze</a>
        </div>
      </div>
      <div className="visit__m"><MapView lat={Number(contact.lat)} lng={Number(contact.lng)} address={contact.address} height={380} /></div>
    </section>
  )
}
