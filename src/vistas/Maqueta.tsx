import { useEffect, useRef, useState } from 'react'
import type { PropsVista } from '../App'

/** Vista de páginas reales. Se recompone sola un momento después de cada cambio. */
export function Maqueta({ libro, cambiar, guardarYa, marco }: PropsVista & { marco: React.RefObject<HTMLIFrameElement | null> }) {
  const [src, setSrc] = useState('')
  const [estado, setEstado] = useState('Componiendo las páginas…')
  const clave = JSON.stringify([libro.capitulos, libro.diseno, libro.titulo, libro.subtitulo, libro.autor, libro.sello, libro.isbn, libro.creditos, libro.anio, libro.edicion, libro.ciudad])
  const primera = useRef(true)
  useEffect(() => {
    setEstado('Componiendo las páginas…')
    const t = setTimeout(() => { guardarYa().then(() => setSrc(`maqueta.html?libro=${libro.id}&v=${Date.now()}`), (e) => setEstado(e.message)) }, primera.current ? 0 : 700)
    primera.current = false
    return () => clearTimeout(t)
  }, [clave, libro.id, guardarYa])
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== marco.current?.contentWindow) return
      if (e.data?.tipo === 'maqueta') {
        setEstado(`${e.data.paginas} páginas`)
        if (e.data.paginas !== libro.paginas) cambiar((l) => ({ ...l, paginas: e.data.paginas }))
      }
      if (e.data?.tipo === 'maqueta-error') setEstado('No se pudo componer el libro.')
    }
    addEventListener('message', f)
    return () => removeEventListener('message', f)
  }, [libro.paginas, cambiar, marco])
  return (
    <section className="maqueta" aria-label="Vista de páginas">
      <p role="status">{estado}</p>
      {src && <iframe key={src} ref={marco} src={src} title="Páginas del libro" />}
    </section>
  )
}
