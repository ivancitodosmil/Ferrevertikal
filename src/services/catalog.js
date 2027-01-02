import { supabase } from '../lib/supabase'
import { priceProduct } from '../lib/pricing'
import * as seed from '../data/seed'

// ---------- Lectura pública (web) ----------
// En producción consulta la vista catalog_public (ya trae precio final y promoción).
// Sin Supabase, calcula lo mismo en el navegador con los datos de ejemplo.

function demoCatalog() {
  const cats = Object.fromEntries(seed.categories.map((c) => [c.id, c]))
  return seed.products
    .filter((p) => p.is_active)
    .map((p) => ({ ...priceProduct(p, seed.promotions), category_name: cats[p.category_id]?.name, category_slug: cats[p.category_id]?.slug }))
}

export async function listCategories() {
  if (!supabase) return seed.categories
  const { data, error } = await supabase.from('categories').select('*').eq('is_active', true).order('sort_order')
  if (error) throw error
  return data
}

/** Minúsculas y sin tildes, igual que normalize_text() en la base de datos. */
export const normalize = (t = '') => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'por', 'con', 'en', 'y', 'un', 'una'])
/** Palabras de búsqueda: sin tildes, sin conectores y en singular ("focos" encuentra "foco"). */
export function searchTerms(text) {
  return normalize(text).split(/[^a-z0-9/.-]+/).filter((w) => w && !VACIAS.has(w))
    .map((w) => (w.length > 4 ? w.replace(/([lnrdz])es$|s$/, '$1') : w)).slice(0, 6)
}

export const PAGE_SIZE = 24
const ORDER = {
  relevancia: [['is_featured', false], ['name', true]],
  'precio-asc': [['final_price', true], ['name', true]],
  'precio-desc': [['final_price', false], ['name', true]],
  nombre: [['name', true]],
}

/** Productos visibles con filtros, orden y paginación en el servidor. Devuelve { rows, total }. */
export async function searchProducts({ category, tipo, search, promo, featured, sort = 'relevancia', limit = PAGE_SIZE, exclude, marcas = [], min, max, unidad } = {}) {
  const words = searchTerms(search)
  const order = ORDER[sort] || ORDER.relevancia
  if (!supabase) {
    const rows = demoCatalog().filter((p) => {
      const text = normalize(`${p.name} ${p.sku} ${p.brand} ${p.tipo || ''}`)
      return (!category || p.category_slug === category) && (!tipo || p.tipo === tipo) && (!promo || p.discount_pct > 0)
        && (!featured || p.is_featured) && p.id !== exclude && (!marcas.length || marcas.includes(p.brand)) && (!min || p.final_price >= min) && (!max || p.final_price <= max)
        && (!unidad || p.unit === unidad) && words.every((w) => text.includes(w))
    }).sort((x, y) => {
      for (const [k, asc] of order) {
        const d = typeof x[k] === 'string' ? x[k].localeCompare(y[k]) : Number(x[k]) - Number(y[k])
        if (d) return asc ? d : -d
      }
      return 0
    })
    return { rows: rows.slice(0, limit), total: rows.length }
  }
  let q = supabase.from('catalog_public').select('*', { count: 'exact' })
  if (category) q = q.eq('category_slug', category)
  if (tipo) q = q.eq('tipo', tipo)
  if (promo) q = q.gt('discount_pct', 0)
  if (featured) q = q.eq('is_featured', true)
  if (exclude) q = q.neq('id', exclude)
  if (marcas.length) q = q.in('brand', marcas)
  if (min) q = q.gte('final_price', min)
  if (max) q = q.lte('final_price', max)
  if (unidad) q = q.eq('unit', unidad)
  for (const w of words) q = q.ilike('search_text', `%${w}%`)
  for (const [k, asc] of order) q = q.order(k, { ascending: asc })
  const { data, error, count } = await q.order('id').range(0, limit - 1)
  if (error) throw error
  return { rows: data, total: count ?? data.length }
}

/** Cuántos productos visibles hay: { total, categories: {slug: n}, tipos: {slug: [{ tipo, n }]} }. */
export async function getCatalogCounts() {
  let rows
  if (!supabase) rows = demoCatalog().map((p) => ({ category_slug: p.category_slug, tipo: p.tipo || null, n: 1 }))
  else {
    const { data, error } = await supabase.from('catalog_counts').select('*')
    if (error) throw error
    rows = data
  }
  const out = { total: 0, categories: {}, tipos: {} }
  for (const r of rows) {
    out.total += r.n
    out.categories[r.category_slug] = (out.categories[r.category_slug] || 0) + r.n
    if (r.tipo) (out.tipos[r.category_slug] ||= []).push({ tipo: r.tipo, n: r.n })
  }
  Object.values(out.tipos).forEach((l) => l.sort((a, b) => b.n - a.n || a.tipo.localeCompare(b.tipo)))
  return out
}

/** Marcas y unidades de venta disponibles (para los filtros), de una categoría o de todo el catálogo. */
const facetCache = {}
export function getFacets(category = '') {
  return (facetCache[category] ||= loadFacets(category).catch((e) => { delete facetCache[category]; throw e }))
}
async function loadFacets(category) {
  let rows = []
  if (!supabase) rows = demoCatalog().filter((p) => !category || p.category_slug === category)
  else {
    // Supabase entrega hasta 1000 filas por consulta
    const page = async (n) => {
      let q = supabase.from('catalog_public').select('brand, unit').order('id').range(n * 1000, n * 1000 + 999)
      if (category) q = q.eq('category_slug', category)
      const { data, error } = await q
      if (error) throw error
      return data
    }
    for (let n = 0; ; n++) { const d = await page(n); rows.push(...d); if (d.length < 1000) break }
  }
  const count = (k) => Object.entries(rows.reduce((m, r) => { if (r[k]) m[r[k]] = (m[r[k]] || 0) + 1; return m }, {})).map(([v, n]) => ({ v, n })).sort((a, b) => b.n - a.n || a.v.localeCompare(b.v))
  return { marcas: count('brand'), unidades: count('unit') }
}

/** Productos por su dirección, en el mismo orden pedido (portada). */
export async function listProductsBySlugs(slugs = []) {
  let rows
  if (!supabase) rows = demoCatalog()
  else {
    const { data, error } = await supabase.from('catalog_public').select('*').in('slug', slugs)
    if (error) throw error
    rows = data
  }
  return slugs.map((s) => rows.find((r) => r.slug === s)).filter(Boolean)
}

/** Productos parecidos: primero del mismo tipo y, si faltan, de la misma categoría. */
export async function listRelated(p, limit = 4) {
  const same = p.tipo ? (await searchProducts({ category: p.category_slug, tipo: p.tipo, exclude: p.id, limit })).rows : []
  if (same.length >= limit) return same
  const more = (await searchProducts({ category: p.category_slug, exclude: p.id, limit: limit * 2 })).rows
  return [...same, ...more.filter((x) => !same.some((y) => y.id === x.id))].slice(0, limit)
}

export async function getProduct(slug) {
  if (!supabase) return demoCatalog().find((p) => p.slug === slug) ?? null
  const { data, error } = await supabase.from('catalog_public').select('*').eq('slug', slug).maybeSingle()
  if (error) throw error
  return data
}

/** Productos del carrito por id (para refrescar precios y escalones por volumen). */
export async function listProductsByIds(ids = []) {
  if (!ids.length) return []
  if (!supabase) return demoCatalog().filter((p) => ids.includes(p.id))
  const { data, error } = await supabase.from('catalog_public').select('*').in('id', ids)
  if (error) throw error
  return data
}

/** Productos con descuento directo o con precio por volumen. Devuelve { rows, total }. */
export async function listPromotedProducts(limit = PAGE_SIZE) {
  if (!supabase) {
    const rows = demoCatalog().filter((p) => p.discount_pct > 0 || (p.volume_tiers || []).length > 0)
    return { rows: rows.slice(0, limit), total: rows.length }
  }
  const { data, error, count } = await supabase.from('catalog_public').select('*', { count: 'exact' })
    .or('discount_pct.gt.0,has_volume.is.true').order('discount_pct', { ascending: false }).order('name').range(0, limit - 1)
  if (error) throw error
  return { rows: data, total: count ?? data.length }
}

export async function listActivePromotions() {
  if (!supabase) return seed.promotions
  const { data, error } = await supabase.from('promotions_public').select('*')
  if (error) throw error
  return data
}

export async function getSettings() {
  if (!supabase) return seed.settings
  const { data, error } = await supabase.from('site_settings').select('key, value')
  if (error) throw error
  const out = { ...seed.settings }
  for (const row of data) out[row.key] = { ...(out[row.key] || {}), ...row.value }
  return out
}

// ---------- Pedidos (carrito) ----------

/** Registra el pedido. La base de datos calcula precios, descuentos, total y código a partir de los
 *  productos y cantidades: lo que llegue del navegador sobre precios se ignora. */
export async function createOrder(order) {
  if (!supabase) {
    const row = { ...order, id: String(Date.now()), created_at: new Date().toISOString() }
    seed.orders.unshift(row)
    return row
  }
  const { items, customer_name, phone, email, delivery, address, delivery_lat, delivery_lng, notes, channel } = order
  const { data, error } = await supabase.rpc('create_order', {
    p_order: { items: items.map(({ id, qty }) => ({ id, qty })), customer_name, phone, email, delivery, address, delivery_lat, delivery_lng, notes, channel },
  })
  if (error) throw error
  const row = data?.[0] || data
  return { ...row, notes }
}

export async function getOrder(code) {
  if (!supabase) return seed.orders.find((o) => o.code === code) || null
  const { data, error } = await supabase.rpc('get_order_public', { p_code: code })
  if (error) throw error
  return data?.[0] || data || null
}

/** Confirma el pago con PayPhone desde la base de datos (función SQL con el token del comercio).
 *  Si la verificación automática no está disponible, deja el pedido como "pago por verificar". */
export async function confirmPayment(code, payphoneId) {
  if (!supabase) {
    const o = seed.orders.find((x) => x.code === code)
    if (o) { o.status = 'pagado'; o.payment = { provider: 'payphone', transaction_id: payphoneId, authorization_code: 'DEMO123', card_brand: 'Visa', last_digits: '4242', confirmed_at: new Date().toISOString() } }
    return o
  }
  const { data, error } = await supabase.rpc('confirm_order_payment', { p_code: code, p_payphone_id: Number(payphoneId) })
  if (error) throw error
  return data?.[0] || data || null
}

// ---------- Mensajes del formulario de contacto ----------
/** Llega por correo a los jefes (api/contacto.js). Si falla, lanza el motivo para mostrarlo. */
export async function sendMessage(msg) {
  const r = await fetch('/api/contacto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg) }).catch(() => null)
  const d = await r?.json().catch(() => null)
  if (!r?.ok || !d?.ok) throw new Error(d?.error || 'No se pudo enviar. Revisa tu conexión o escríbenos por WhatsApp.')
}
