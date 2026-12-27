import { useEffect, useRef, useState } from 'react'
import type { PropsVista } from '../App'
import { incrustar } from '../datos'

/** Pide a la maqueta el PDF de las páginas que ya tiene compuestas. */
export const pedirPdf = (marco: HTMLIFrameElement, avance: (t: string) => void) => new Promise<Uint8Array>((ok, mal) => {
  const v = marco.contentWindow!
  const f = (e: MessageEvent) => {
    if (e.source !== v) return
    if (e.data?.tipo === 'pdf-avance') avance(`${e.data.n} de ${e.data.total}`)
    if (e.data?.tipo === 'pdf' || e.data?.tipo === 'pdf-error') {
      removeEventListener('message', f)
      if (e.data.tipo === 'pdf') ok(e.data.bytes)
      else mal(new Error(`No se pudo generar el PDF: ${e.data.mensaje}`))
    }
  }
  addEventListener('message', f)
  v.postMessage({ tipo: 'pdf' }, '*')
})

/** Vista de páginas reales. Se recompone sola un momento después de cada cambio. */
export function Maqueta({ libro, cambiar, marco, alEstar }: PropsVista & { marco: React.RefObject<HTMLIFrameElement | null>; alEstar?: (lista: boolean) => void }) {
  const [vuelta, setVuelta] = useState(0)
  const [estado, setEstado] = useState('')
  const clave = JSON.stringify([libro.capitulos, libro.diseno, libro.titulo, libro.subtitulo, libro.autor, libro.sello, libro.isbn, libro.creditos, libro.anio, libro.edicion, libro.ciudad])
  const ultimo = useRef(libro), primera = useRef(true)
  ultimo.current = libro
  useEffect(() => {
    setEstado('Componiendo las páginas…'); alEstar?.(false)
    if (primera.current) { primera.current = false; setVuelta((n) => n + 1); return }
    const t = setTimeout(() => setVuelta((n) => n + 1), 700)
    return () => clearTimeout(t)
  }, [clave, alEstar])
  useEffect(() => {
    const f = (e: MessageEvent) => {
      const v = marco.current?.contentWindow
      if (!v || e.source !== v) return
      if (e.data?.tipo === 'lista') incrustar(ultimo.current).then((l) => v.postMessage({ tipo: 'libro', libro: l }, '*'), (x) => setEstado(x.message))
      if (e.data?.tipo === 'maqueta') {
        setEstado(`${e.data.paginas} páginas`); alEstar?.(true)
        if (e.data.paginas !== ultimo.current.paginas) cambiar((l) => ({ ...l, paginas: e.data.paginas }))
      }
      if (e.data?.tipo === 'maqueta-error') setEstado('No se pudo componer el libro.')
    }
    addEventListener('message', f)
    return () => removeEventListener('message', f)
  }, [cambiar, marco, alEstar])
  return (
    <section className="maqueta" aria-label="Vista de páginas">
      <p role="status">{estado}</p>
      {vuelta > 0 && <iframe key={vuelta} ref={marco} src="maqueta.html" title="Páginas del libro" />}
    </section>
  )
}
