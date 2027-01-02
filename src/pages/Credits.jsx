import creditos from '../data/creditos.json'

export default function Credits() {
  return (
    <section className="section">
      <div className="wrap" style={{ maxWidth: 820 }}>
        <h1>Créditos de fotos</h1>
        <p className="muted">Las fotos marcadas como «Imagen referencial» muestran el tipo de producto, no la marca exacta. Unas se generaron con inteligencia artificial y otras provienen de Unsplash, Pexels y Wikimedia Commons. Las de Wikimedia se recortaron, a las de pinturas, cintas y sprays se les cambió el color, y se usan con estas licencias:</p>
        <ul style={{ lineHeight: 2, paddingLeft: '1.2em' }} className="creditos">
          {creditos.map((c) => (
            <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer">{c.titulo}</a>, de {c.autor}. {c.lic_url ? <a href={c.lic_url} target="_blank" rel="noreferrer">{c.licencia}</a> : c.licencia}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}
