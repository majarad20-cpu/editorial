import { mergeAttributes, Node, type Editor } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { TableKit } from '@tiptap/extension-table'
import Image from '@tiptap/extension-image'
import Typography from '@tiptap/extension-typography'
import { Placeholder } from '@tiptap/extensions'
import { useEffect, useRef, useState } from 'react'
import { asientoVacio, leerAsiento, totales, type DatosAsiento } from '../asiento'
import { RECUADROS } from '../compilar'
import { pesos } from '../regalias'

export const Recuadro = Node.create({
  name: 'recuadro', group: 'block', content: 'block+', defining: true,
  addAttributes: () => ({ tipo: { default: 'ejemplo', parseHTML: (e: HTMLElement) => (e.dataset.recuadro! in RECUADROS ? e.dataset.recuadro : 'ejemplo'), renderHTML: (a: Record<string, string>) => ({ 'data-recuadro': a.tipo }) } }),
  parseHTML: () => [{ tag: 'div[data-recuadro]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes), 0],
})

function Monto({ valor, alCambiar, etiqueta }: { valor: number; alCambiar: (n: number) => void; etiqueta: string }) {
  return <input aria-label={etiqueta} inputMode="numeric" className="monto" placeholder="0" value={valor ? new Intl.NumberFormat('es-CL').format(valor) : ''} onChange={(e) => alCambiar(Number(e.target.value.replace(/\D/g, '').slice(0, 15)))} />
}

function VistaAsiento({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const a = leerAsiento(node.attrs.datos), t = totales(a)
  const cambiar = (d: Partial<DatosAsiento>) => updateAttributes({ datos: JSON.stringify({ ...a, ...d }) })
  const fila = (i: number, c: Partial<DatosAsiento['filas'][0]>) => cambiar({ filas: a.filas.map((f, j) => (j === i ? { ...f, ...c } : f)) })
  return (
    <NodeViewWrapper className={`ed-asiento${selected ? ' elegido' : ''}`} contentEditable={false}>
      <div className="fila-entre">
        <input aria-label="Fecha del asiento" className="fecha" placeholder="Fecha" value={a.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} />
        <button type="button" className="b-texto" onClick={deleteNode}>Quitar asiento</button>
      </div>
      <table>
        <thead><tr><th>Cuenta</th><th>Debe</th><th>Haber</th><th><span className="oculto">Quitar</span></th></tr></thead>
        <tbody>
          {a.filas.map((f, i) => (
            <tr key={i}>
              <td><input aria-label={`Cuenta ${i + 1}`} placeholder="Nombre de la cuenta" value={f.cuenta} onChange={(e) => fila(i, { cuenta: e.target.value })} /></td>
              <td><Monto etiqueta={`Debe ${i + 1}`} valor={f.debe} alCambiar={(debe) => fila(i, { debe })} /></td>
              <td><Monto etiqueta={`Haber ${i + 1}`} valor={f.haber} alCambiar={(haber) => fila(i, { haber })} /></td>
              <td><button type="button" className="b-texto" aria-label={`Quitar cuenta ${i + 1}`} disabled={a.filas.length <= 2} onClick={() => cambiar({ filas: a.filas.filter((_, j) => j !== i) })}>×</button></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td><button type="button" className="b-texto" onClick={() => cambiar({ filas: [...a.filas, { cuenta: '', debe: 0, haber: 0 }] })}>Agregar cuenta</button></td><td>{pesos(t.debe)}</td><td>{pesos(t.haber)}</td><td /></tr></tfoot>
      </table>
      <input aria-label="Glosa" placeholder="Glosa" value={a.glosa} onChange={(e) => cambiar({ glosa: e.target.value })} />
      <p className={t.cuadra ? 'cuadra' : 'descuadra'} role="status">{t.cuadra ? 'El asiento cuadra' : t.debe || t.haber ? `Diferencia de ${pesos(Math.abs(t.debe - t.haber))}` : 'Faltan los montos'}</p>
    </NodeViewWrapper>
  )
}
export const Asiento = Node.create({
  name: 'asiento', group: 'block', atom: true, draggable: false,
  addAttributes: () => ({ datos: { default: JSON.stringify(asientoVacio()), parseHTML: (e: HTMLElement) => JSON.stringify(leerAsiento(e.getAttribute('data-asiento'))), renderHTML: (a: Record<string, string>) => ({ 'data-asiento': a.datos }) } }),
  parseHTML: () => [{ tag: 'div[data-asiento]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VistaAsiento, { stopEvent: ({ event }) => (event.target as HTMLElement).closest?.('input,button') != null }),
})

function VistaNota({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const [abierta, setAbierta] = useState(!node.attrs.texto)
  const campo = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { if (abierta) setTimeout(() => campo.current?.focus(), 30) }, [abierta])
  const cerrar = () => (node.attrs.texto.trim() ? setAbierta(false) : deleteNode())
  return (
    <NodeViewWrapper as="span" className="ed-nota" contentEditable={false}>
      <button type="button" className="llamada" title={node.attrs.texto} aria-label={`Nota al pie: ${node.attrs.texto}`} aria-expanded={abierta} onClick={() => (abierta ? cerrar() : setAbierta(true))} />
      {abierta && (
        <span className="globo">
          <textarea ref={campo} aria-label="Texto de la nota al pie" rows={3} placeholder="Texto de la nota al pie" value={node.attrs.texto} onChange={(e) => updateAttributes({ texto: e.target.value })} onKeyDown={(e) => { if (e.key === 'Escape') cerrar() }} />
          <span className="fila-entre"><button type="button" className="b-texto" onClick={deleteNode}>Quitar</button><button type="button" className="b" onClick={cerrar}>Listo</button></span>
        </span>
      )}
    </NodeViewWrapper>
  )
}
export const Nota = Node.create({
  name: 'nota', group: 'inline', inline: true, atom: true,
  addAttributes: () => ({ texto: { default: '', parseHTML: (e: HTMLElement) => e.dataset.nota ?? '', renderHTML: (a: Record<string, string>) => ({ 'data-nota': a.texto }) } }),
  parseHTML: () => [{ tag: 'span[data-nota]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VistaNota, { as: 'span', stopEvent: ({ event }) => (event.target as HTMLElement).closest?.('textarea,button') != null }),
})

export const extensiones = [
  StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, code: false, link: { openOnClick: false } }),
  TableKit.configure({ table: { resizable: false } }),
  Image.configure({ allowBase64: true }),
  // Comillas latinas; sin fracciones ni potencias automáticas, que estropean montos y artículos de ley.
  Typography.configure({ openDoubleQuote: '«', closeDoubleQuote: '»', oneHalf: false, oneQuarter: false, threeQuarters: false, multiplication: false, superscriptTwo: false, superscriptThree: false, laquo: false, raquo: false }),
  Placeholder.configure({ placeholder: 'Escribe aquí o pega tu texto…' }),
  Recuadro, Asiento, Nota,
]

export async function insertarImagen(ed: Editor, archivo: File) {
  const src = await reducirImagen(archivo, 1800)
  const alt = archivo.name.replace(/\.\w+$/, '')
  ed.chain().focus().setImage({ src, alt }).run()
}
/** Reduce la imagen y la deja incrustada, para que el libro no dependa de archivos sueltos. */
export async function reducirImagen(archivo: Blob, max: number): Promise<string> {
  const mapa = await createImageBitmap(archivo).catch(() => { throw new Error('Ese archivo no es una imagen que se pueda leer.') })
  const e = Math.min(1, max / Math.max(mapa.width, mapa.height))
  const c = document.createElement('canvas')
  c.width = Math.round(mapa.width * e); c.height = Math.round(mapa.height * e)
  c.getContext('2d')!.drawImage(mapa, 0, 0, c.width, c.height)
  return archivo.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88)
}
