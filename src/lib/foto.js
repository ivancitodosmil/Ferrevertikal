/** Reduce la foto antes de subirla (una de celular pesa 5 a 10 MB) y respeta su orientación. Si el navegador no puede leerla, sube la original. */
export async function shrinkPhoto(file, lado = 1600) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const k = Math.min(1, lado / Math.max(bmp.width, bmp.height))
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) })
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.85))
    if (!blob || (k === 1 && blob.size >= file.size)) return file
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${blob.type === 'image/webp' ? 'webp' : 'png'}`, { type: blob.type })
  } catch { return file }
}

const base64 = (file) => new Promise((ok, no) => {
  const r = new FileReader()
  r.onload = () => ok(String(r.result).split(',')[1])
  r.onerror = no
  r.readAsDataURL(file)
})

/** Envía la foto a /api/foto y devuelve { estado, nombre, iguales, alternativas, consejo, pregunta }.
 *  Si la foto es una lista escrita: { estado: 'lista', recortada, lineas: [{ texto, cantidad, opciones, aviso }] }. */
export async function buscarPorFoto(original, nota = '') {
  const file = await shrinkPhoto(original, 1600) // la letra de una lista necesita más detalle que una pieza
  let r, d
  try {
    r = await fetch('/api/foto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: await base64(file), mime: file.type, nota }) })
    d = await r.json()
  } catch { throw new Error('No pudimos revisar tu foto. Revisa tu conexión y vuelve a intentarlo.') }
  if (!r.ok) throw new Error(d.error || 'No pudimos revisar tu foto. Vuelve a intentarlo.')
  return d
}
