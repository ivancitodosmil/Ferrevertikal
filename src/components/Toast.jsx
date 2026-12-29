import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const Ctx = createContext(() => {})
/** toast(mensaje, { to, label }) agrega un enlace, p. ej. "Ver carrito"; con { onClick, label } agrega un botón, p. ej. "Deshacer". */
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const show = useCallback((text, action) => setMsg({ text, action }), [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), msg.action?.onClick ? 8000 : msg.action ? 3600 : 2600); return () => clearTimeout(t) }, [msg])
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <div className="toast" role="status">
          <span>{msg.text}</span>
          {msg.action?.onClick && <button type="button" onClick={() => { msg.action.onClick(); setMsg(null) }}>{msg.action.label}</button>}
          {msg.action?.to && <Link to={msg.action.to} onClick={() => setMsg(null)}>{msg.action.label}</Link>}
        </div>
      )}
    </Ctx.Provider>
  )
}
