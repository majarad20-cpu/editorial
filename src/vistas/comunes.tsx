import { useEffect, useId, useRef, useState } from 'react'
import { leerAsiento, tablaAsiento } from '../asiento'
import { aDom } from '../compilar'
import { enlazarLeyes } from '../leyes'
import { dibujarFrente } from '../portada'
import type { Resumen } from '../datos'

export function Campo({ rotulo, ayuda, children }: { rotulo: string; ayuda?: React.ReactNode; children: (id: string) => React.ReactNode }) {
  const id = useId()
  return <div className="campo"><label htmlFor={id}>{rotulo}</label>{children(id)}{ayuda && <small>{ayuda}</small>}</div>
}
export function Texto({ rotulo, valor, alCambiar, ayuda, largo, ...x }: { rotulo: string; valor: string; alCambiar: (v: string) => void; ayuda?: React.ReactNode; largo?: number; placeholder?: string; inputMode?: 'numeric' }) {
  return <Campo rotulo={rotulo} ayuda={ayuda}>{(id) => largo ? <textarea id={id} rows={largo} value={valor} onChange={(e) => alCambiar(e.target.value)} {...x} /> : <input id={id} value={valor} onChange={(e) => alCambiar(e.target.value)} {...x} />}</Campo>
}
export function Numero({ rotulo, valor, alCambiar, min, max, paso = 1, ayuda, unidad }: { rotulo: string; valor: number; alCambiar: (n: number) => void; min: number; max: number; paso?: number; ayuda?: string; unidad?: string }) {
  return (
    <Campo rotulo={unidad ? `${rotulo} (${unidad})` : rotulo} ayuda={ayuda}>
      {(id) => <input id={id} type="number" key={valor} defaultValue={valor} min={min} max={max} step={paso}
        onBlur={(e) => { const n = e.target.valueAsNumber; const v = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : valor; e.target.value = String(v); if (v !== valor) alCambiar(v) }}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />}
    </Campo>
  )
}
export function Opcion({ rotulo, valor, alCambiar }: { rotulo: string; valor: boolean; alCambiar: (v: boolean) => void }) {
  return <label className="opcion"><input type="checkbox" checked={valor} onChange={(e) => alCambiar(e.target.checked)} />{rotulo}</label>
}

export function Tapa({ libro, ancho }: { libro: Resumen; ancho: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const clave = JSON.stringify([libro.titulo, libro.subtitulo, libro.autor, libro.sello, libro.diseno.formato, libro.portada])
  useEffect(() => {
    let vigente = true
    dibujarFrente(libro, ancho * 2).then((c) => {
      const d = ref.current
      if (!vigente || !d) return
      d.width = c.width; d.height = c.height
      d.getContext('2d')!.drawImage(c, 0, 0)
    }).catch(() => {})
    return () => { vigente = false }
  }, [clave, ancho])
  return <canvas ref={ref} className="tapa" width={ancho * 2} height={ancho * 3} role="img" aria-label={`Portada de ${libro.titulo}`} />
}

/** Vista previa de un trozo de libro, ya limpio, con sus asientos dibujados y sus artículos enlazados a Atlas. */
export const muestra = (html: string) => {
  const d = aDom(html)
  d.querySelectorAll('[data-asiento]').forEach((e) => e.replaceWith(tablaAsiento(leerAsiento(e.getAttribute('data-asiento')), d.ownerDocument)))
  enlazarLeyes(d)
  return d.innerHTML
}
export const fecha = (iso: string) => (iso ? new Date(iso).toLocaleDateString('es-CL') : '')

/** Una consulta a la vez: si se pide otra, la respuesta de la anterior se ignora. */
export function useTarea() {
  const [ocupado, setOcupado] = useState(''), [fallo, setFallo] = useState('')
  const turno = useRef(0)
  useEffect(() => () => { turno.current++ }, [])
  const hacer = async (que: string, f: (vigente: () => boolean) => Promise<void>) => {
    const t = ++turno.current, vigente = () => t === turno.current
    setOcupado(que); setFallo('')
    try { await f(vigente) } catch (e) { if (vigente()) setFallo((e as Error).message) }
    if (vigente()) setOcupado('')
  }
  return { ocupado, fallo, hacer }
}
