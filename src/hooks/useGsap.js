import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
// En equipos lentos cada cuadro puede tardar; sin esto GSAP 'frena' el tiempo y las animaciones parecen congeladas.
gsap.ticker.lagSmoothing(0)
export { gsap, ScrollTrigger }

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Desliza los hijos `[data-reveal]` del contenedor al entrar en pantalla.
 *  Nunca se ocultan: si la animación no llega a correr, el contenido se ve igual. */
export function useReveal(deps = []) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (!ref.current || reduced()) return
    // Lo que ya se reveló no se vuelve a animar cuando cambian los datos (p. ej. "Mostrar más")
    const items = ref.current.querySelectorAll('[data-reveal]:not([data-revealed])')
    if (!items.length) return
    const ctx = gsap.context(() => {
      gsap.set(items, { y: 28 })
      ScrollTrigger.batch(items, {
        start: 'top 96%',
        onEnter: (batch) => gsap.to(batch, { onStart: () => batch.forEach((el) => { el.dataset.revealed = '' }), y: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out', overwrite: true }),
        once: true,
      })
    }, ref)
    return () => ctx.revert()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}

/** Parallax suave para una imagen dentro de un contenedor con overflow hidden. */
export function useParallax(amount = 12) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (!ref.current || reduced()) return
    const img = ref.current.querySelector('img')
    const ctx = gsap.context(() => {
      gsap.fromTo(img, { yPercent: -amount }, { yPercent: amount, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } })
    }, ref)
    return () => ctx.revert()
  }, [amount])
  return ref
}

/** Cuenta números desde 0 hasta data-count al entrar en pantalla. */
export function useCounters(deps = []) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current || reduced()) return
    const els = ref.current.querySelectorAll('[data-count]')
    const ctx = gsap.context(() => {
      els.forEach((el) => {
        const end = Number(el.dataset.count), suffix = el.dataset.suffix || ''
        const obj = { v: 0 }
        gsap.to(obj, { v: end, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('es-EC') + suffix } })
      })
    }, ref)
    return () => ctx.revert()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}

/** El producto "vuela" desde su foto hasta el carrito y el contador rebota. */
export function flyToCart(from) {
  const cart = document.querySelector('.header__quote')
  const img = from?.querySelector?.('img')
  if (!cart || reduced()) return
  const bump = () => gsap.fromTo(cart, { scale: 1.16 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'transform' })
  if (!img) return bump()
  const a = img.getBoundingClientRect(), b = cart.getBoundingClientRect()
  const ghost = img.cloneNode()
  ghost.removeAttribute('id'); ghost.alt = ''; ghost.className = 'vuela'
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` })
  document.body.append(ghost)
  const x = b.left + b.width / 2 - (a.left + a.width / 2), y = b.top + b.height / 2 - (a.top + a.height / 2)
  gsap.timeline({ onComplete: () => { ghost.remove(); bump() } })
    .to(ghost, { x, duration: 0.65, ease: 'power1.in' }, 0)
    .to(ghost, { y, duration: 0.65, ease: 'power2.out' }, 0)
    .to(ghost, { scale: 0.08, borderRadius: 200, duration: 0.65, ease: 'power2.in' }, 0)
    .to(ghost, { autoAlpha: 0, duration: 0.12 }, 0.55)
}
