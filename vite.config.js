import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/** En desarrollo atiende /api/foto y /api/contacto con el mismo código que usa Vercel, leyendo las claves de .env. */
const apiLocal = (mode) => ({
  name: 'api-local',
  configureServer(server) {
    for (const ruta of ['/api/foto', '/api/contacto']) server.middlewares.use(ruta, async (req, res) => {
      // Solo valores con contenido: uno vacío taparía la clave cuando se pegue después en .env
      for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) if (v) process.env[k] = v
      const chunks = []
      for await (const c of req) chunks.push(c)
      const { POST } = await server.ssrLoadModule(`${ruta}.js`)
      const r = req.method === 'POST'
        ? await POST(new Request(`http://${req.headers.host}${ruta}`, { method: 'POST', headers: req.headers, body: Buffer.concat(chunks) }))
        : new Response(null, { status: 405 })
      res.writeHead(r.status, Object.fromEntries(r.headers))
      res.end(Buffer.from(await r.arrayBuffer()))
    })
  },
})

export default defineConfig(({ mode }) => ({
  plugins: [react(), apiLocal(mode)],
  server: { port: 5173, host: true },
  // Variables que llegan al navegador: las propias (VITE_) y las públicas que crea la
  // integración Supabase ↔ Vercel (NEXT_PUBLIC_). Nunca SUPABASE_*, POSTGRES_* ni GEMINI_*: esas son secretas.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
}))
