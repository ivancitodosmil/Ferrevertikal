import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap, flyToCart } from '../hooks/useGsap'
import { money } from '../lib/pricing'
import { useCart } from '../hooks/useCart'
import { useToast } from './Toast'
import Icon from './Icons'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const CAJAS = 3 // con tres cajas el camión sale a entregar y vuelve vacío

function Camion({ cajas }) {
  return (
    <svg className="camion" viewBox="0 0 250 112" aria-hidden="true">
      {[22, 64, 106].map((x, n) => (
        <g key={x} className={`caja ${n < cajas ? 'caja--on' : ''}`}>
          <rect x={x} y="20" width="38" height="34" rx="4" fill="#e0a768" /><path d={`M${x + 15} 20h8v13h-8z`} fill="#c98c49" />
        </g>
      ))}
      <rect x="8" y="50" width="146" height="32" rx="6" fill="#f26a1b" />
      <path d="M8 62h146" stroke="#ff9a5e" strokeWidth="3" />
      <text x="81" y="77" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#fff" letterSpacing=".6">FERRE VERTIKAL</text>
      <path d="M160 82V34a8 8 0 0 1 8-8h30c5 0 9 2 12 6l17 23c2 3 3 5 3 9v18z" fill="#fff" stroke="#e4d9d0" strokeWidth="2" />
      <path d="M172 36h24c3 0 5 1 7 4l11 16h-42z" fill="#bfe0ee" />
      <rect x="4" y="80" width="230" height="9" rx="4.5" fill="#4a4f57" /><circle cx="228" cy="72" r="4" fill="#ffd27a" />
      {[48, 196].map((x) => (
        <g key={x} className="rueda"><circle cx={x} cy="92" r="16" fill="#363a41" /><circle cx={x} cy="92" r="7" fill="#d9dde2" /><path d={`M${x} 86v12M${x - 6} 92h12`} stroke="#8d949d" strokeWidth="2" /></g>
      ))}
    </svg>
  )
}

/** Vitrina animada de la portada: muestra productos reales; cada uno baja al camión y entra el siguiente.
 *  Se detiene al pasar el cursor, al enfocar con teclado, con el botón de pausa o si el equipo pide menos movimiento. */
export default function Escena({ products }) {
  const { add } = useCart()
  const toast = useToast()
  const root = useRef(null), quieto = useRef(false), ocupado = useRef(false)
  const [i, setI] = useState(0)
  const [cajas, setCajas] = useState(0)
  const [pausa, setPausa] = useState(reduced)
  const list = products || []
  const p = list[i % (list.length || 1)]

  const avanzar = () => {
    if (list.length < 2 || ocupado.current) return
    if (reduced()) { setI((n) => n + 1); return }
    const $ = (s) => root.current.querySelector(s)
    const card = $('.vit'), camion = $('.camion'), a = card.getBoundingClientRect(), b = camion.getBoundingClientRect(), panel = root.current.getBoundingClientRect()
    const lleno = cajas + 1 >= CAJAS
    ocupado.current = true
    const tl = gsap.timeline({ onComplete: () => { ocupado.current = false } })
    tl.to(card, { x: b.left + b.width * (0.16 + cajas * 0.17) - (a.left + a.width / 2), y: b.top + b.height * 0.32 - (a.top + a.height / 2), scale: 0.1, rotation: -8, duration: 0.55, ease: 'power2.in' })
      .add(() => { setCajas((n) => n + 1); setI((n) => n + 1) })
      .fromTo(camion, { y: 0 }, { y: 6, duration: 0.1, yoyo: true, repeat: 1 })
      .fromTo(card, { x: 0, y: -36, scale: 0.86, rotation: 0 }, { x: 0, y: 0, scale: 1, duration: 0.6, ease: 'back.out(1.7)' }, '<')
    if (lleno) {
      tl.to(camion, { x: panel.right - b.left + 20, duration: 1, ease: 'power2.in' }, '+=0.15')
        .to('.rueda', { rotation: '+=900', transformOrigin: '50% 50%', duration: 1, ease: 'power2.in' }, '<')
        .add(() => setCajas(0))
        .set(camion, { x: panel.left - b.right - 20 })
        .to(camion, { x: 0, duration: 1.1, ease: 'power2.out' })
        .to('.rueda', { rotation: '+=900', transformOrigin: '50% 50%', duration: 1.1, ease: 'power2.out' }, '<')
    }
  }
  const fn = useRef(avanzar); fn.current = avanzar

  useEffect(() => {
    if (pausa || list.length < 2) return
    const t = setInterval(() => { if (!quieto.current && !document.hidden) fn.current() }, 4200)
    return () => clearInterval(t)
  }, [pausa, list.length])

  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => { gsap.from('.camion', { x: -260, duration: 1.3, ease: 'power3.out' }) }, root)
    return () => ctx.revert()
  }, [])
  useEffect(() => () => gsap.killTweensOf('.vit, .camion, .rueda'), [])

  const comprar = () => { add(p, 1); flyToCart(root.current.querySelector('.vit')); toast(`${p.name} agregado`, { to: '/carrito', label: 'Ver carrito' }) }
  const img = p?.images?.[0]
  return (
    <div className="esc" ref={root} role="group" aria-label="Productos de la bodega" onMouseEnter={() => { quieto.current = true }} onMouseLeave={() => { quieto.current = false }}
      onFocus={() => { quieto.current = true }} onBlur={() => { quieto.current = false }}>
      <svg className="esc__fondo" viewBox="0 0 640 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="500" cy="120" r="64" className="f-sol" />
        <path className="f-lejos" d="M0 470V300h70v-60h80v90h60V210h90v110h70v-70h80v100h60V260h70v60h60v150z" />
        <path className="f-cerca" d="M0 470V380l60-46 60 46v90zM150 470V350h100v120zM420 470V370l70-52 70 52v100zM570 470V340h70v130z" />
        <rect className="f-via" y="462" width="640" height="58" /><path className="f-raya" d="M0 492h640" />
      </svg>
      {p && (
        <article className="vit">
          <Link to={`/producto/${p.slug}`} className="vit__img" aria-label={p.name}>{img && <img src={img.url} alt="" width="880" height="660" />}</Link>
          <div className="vit__pie">
            <Link to={`/producto/${p.slug}`} className="vit__n">{p.name}</Link>
            <span className="vit__p num">{money(p.final_price)} <small>por {p.unit}</small></span>
            <button className="card__add" onClick={comprar}><Icon name="cart" /> Agregar al carrito</button>
          </div>
        </article>
      )}
      <Camion cajas={cajas} />
      {list.length > 1 && (
        <div className="esc__ctl">
          <button onClick={() => setPausa((v) => !v)} aria-label={pausa ? 'Reproducir animación' : 'Pausar animación'}><Icon name={pausa ? 'play' : 'pause'} size={18} /></button>
          <button onClick={avanzar} aria-label="Siguiente producto"><Icon name="next" size={18} /></button>
        </div>
      )}
    </div>
  )
}

/* Cómo comprar: tres dibujos que se animan una vez al verse y se repiten al pasar el cursor */
const PASOS = [
  { t: 'Busca y elige', d: 'Precio y stock a la vista en cada producto.', a: (q) => gsap.timeline()
    .fromTo(q('.d-txt'), { scaleX: 0 }, { scaleX: 1, transformOrigin: '0 50%', duration: 0.8, ease: 'steps(9)' })
    .fromTo(q('.d-res'), { y: 26, scale: 0.7 }, { y: 0, scale: 1, transformOrigin: '50% 50%', duration: 0.5, stagger: 0.12, ease: 'back.out(2)' }, 0.5),
    svg: <><rect x="20" y="16" width="160" height="32" rx="16" className="d-b" /><rect x="38" y="28" width="84" height="8" rx="4" className="d-g d-txt" /><circle cx="162" cy="32" r="11" className="d-o" />
      {[26, 78, 130].map((x, n) => <g key={x} className="d-res"><rect x={x} y="62" width="44" height="46" rx="8" className="d-b" /><rect x={x + 7} y="69" width="30" height="18" rx="4" className={n === 1 ? 'd-o' : 'd-s'} /><rect x={x + 7} y="94" width="20" height="6" rx="3" className="d-g" /></g>)}</> },
  { t: 'Agrega al carrito', d: 'Paga con tarjeta o cierra el pedido por WhatsApp.', a: (q) => gsap.timeline()
    .fromTo(q('.d-cae'), { y: -46 }, { y: 0, duration: 0.6, stagger: 0.16, ease: 'bounce.out' })
    .fromTo(q('.d-ok'), { scale: 0.2 }, { scale: 1, transformOrigin: '50% 50%', duration: 0.45, ease: 'back.out(3)' }, 0.75),
    svg: <><rect x="70" y="32" width="28" height="28" rx="5" className="d-s d-cae" /><rect x="102" y="26" width="34" height="34" rx="5" className="d-c d-cae" /><path d="M34 34h16l12 50h76l14-40H56" className="d-l" /><circle cx="74" cy="100" r="8" className="d-n" /><circle cx="126" cy="100" r="8" className="d-n" /><g className="d-ok"><circle cx="158" cy="36" r="16" className="d-v" /><path d="M151 36l5 5 9-10" className="d-w" /></g></> },
  { t: 'Recíbelo en tu obra', d: 'Entrega en Loja en 24 h o retiro en bodega sin costo.', a: (q) => gsap.timeline()
    .fromTo(q('.d-cam'), { x: -120 }, { x: 0, duration: 1, ease: 'power3.out' })
    .fromTo(q('.d-pin'), { y: -26 }, { y: 0, duration: 0.6, ease: 'bounce.out' }, 0.6),
    svg: <><path d="M10 106h180" className="d-via" /><path d="M136 106V70l24-20 24 20v36z" className="d-s" /><g className="d-pin"><path d="M160 46c-9-11-14-17-14-24a14 14 0 0 1 28 0c0 7-5 13-14 24z" className="d-o" /><circle cx="160" cy="22" r="5" fill="#fff" /></g><g className="d-cam"><rect x="22" y="58" width="56" height="36" rx="5" className="d-o" /><path d="M82 94V68h18l14 14v12z" className="d-b" /><circle cx="42" cy="98" r="9" className="d-n" /><circle cx="96" cy="98" r="9" className="d-n" /></g></> },
]
function Paso({ p, n }) {
  const ref = useRef(null)
  const tocar = () => { if (!reduced() && ref.current) p.a(gsap.utils.selector(ref.current)) }
  useEffect(() => {
    if (!ref.current || reduced()) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setTimeout(tocar, n * 350) } }, { threshold: 0.5 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <li className="paso" ref={ref} onMouseEnter={tocar}>
      <svg viewBox="0 0 200 120" aria-hidden="true">{p.svg}</svg>
      <div><strong>{n + 1}. {p.t}</strong><span>{p.d}</span></div>
    </li>
  )
}
export function Pasos() {
  return <section className="pasos-s" aria-label="Cómo comprar"><ol className="wrap pasos">{PASOS.map((p, n) => <Paso key={p.t} p={p} n={n} />)}</ol></section>
}
