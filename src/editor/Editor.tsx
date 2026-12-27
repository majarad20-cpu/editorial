import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import { DOMSerializer } from '@tiptap/pm/model'
import { closeHistory } from '@tiptap/pm/history'
import { useEffect, useRef } from 'react'
import { RECUADROS, type TipoRecuadro } from '../compilar'
import { citaLiteral } from '../boveda'
import { textoDeAtlas } from '../leyes'
import type { Capitulo, TipoLibro } from '../tipos'
import { extensiones, insertarImagen } from './extensiones'

/** Avisa el texto seleccionado, ahora y cada vez que cambia. Sigue valiendo aunque el foco pase a un panel. Devuelve cómo dejar de avisar. */
export type MirarSeleccion = (ver: (html: string) => void) => () => void

export function Editor({ capitulo, tipo, alCambiar, avisar, alListo }: { capitulo: Capitulo; tipo: TipoLibro; alCambiar: (html: string) => void; avisar: (m: string) => void; alListo: (poner?: (html: string) => void, mirar?: MirarSeleccion) => void }) {
  const cambiar = useRef(alCambiar)
  cambiar.current = alCambiar
  const ponerBloques = useRef<(html: string) => void>(() => {})
  const archivo = useRef<HTMLInputElement>(null)
  const ed = useEditor({
    extensions: extensiones, content: capitulo.html,
    editorProps: { attributes: { 'aria-label': 'Texto del capítulo', lang: 'es', spellcheck: 'true' },
      handlePaste: (_, e) => {
        const ley = textoDeAtlas(e.clipboardData?.getData('text/plain') ?? '')
        if (!ley) return false
        ponerBloques.current(citaLiteral(ley))
        avisar(`Texto de la ley insertado como cita, con su fuente al pie: ${ley.cita}.`)
        return true
      } },
    onUpdate: ({ editor }) => cambiar.current(editor.getHTML()),
  }, [capitulo.id])
  useEffect(() => {
    // Lo que viene de la bóveda, de Cuadernos o de Atlas entra como bloques completos, después del párrafo donde está el cursor.
    ponerBloques.current = (html) => {
      ed.view.dispatch(closeHistory(ed.state.tr)) // cada inserción se deshace por separado
      const { $from } = ed.state.selection, bloque = $from.depth ? $from.node(1) : null
      const vacio = bloque?.type.name === 'paragraph' && !bloque.content.size
      const en = bloque ? (vacio ? { from: $from.before(1), to: $from.after(1) } : $from.after(1)) : ed.state.selection.to
      ed.chain().focus().insertContentAt(en, html).scrollIntoView().run()
    }
    alListo((html) => ponerBloques.current(html), (ver) => {
      const leer = () => {
        const d = document.createElement('div')
        if (!ed.state.selection.empty) d.append(DOMSerializer.fromSchema(ed.schema).serializeFragment(ed.state.selection.content().content))
        ver(d.innerHTML)
      }
      leer()
      ed.on('transaction', leer)
      return () => { ed.off('transaction', leer) }
    })
    return () => alListo(undefined)
  }, [ed, alListo])
  const s = useEditorState({
    editor: ed,
    selector: ({ editor: e }) => ({
      negrita: e.isActive('bold'), cursiva: e.isActive('italic'), t2: e.isActive('heading', { level: 2 }), t3: e.isActive('heading', { level: 3 }),
      lista: e.isActive('bulletList'), num: e.isActive('orderedList'), cita: e.isActive('blockquote'), tabla: e.isActive('table'),
      recuadro: (e.isActive('recuadro') ? e.getAttributes('recuadro').tipo : '') as string, atras: e.can().undo(), adelante: e.can().redo(),
    }),
  })
  const c = () => ed.chain().focus()
  const B = ({ t, on, act, off, children }: { t: string; on?: boolean; act: () => void; off?: boolean; children: React.ReactNode }) => (
    <button type="button" title={t} aria-label={t} aria-pressed={on} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={act}>{children}</button>
  )
  const ponerRecuadro = (v: string) => {
    if (!v) { if (s.recuadro) c().lift('recuadro').run() }
    else if (s.recuadro) c().updateAttributes('recuadro', { tipo: v }).run()
    else c().wrapIn('recuadro', { tipo: v }).run()
  }
  return (
    <>
      <div className="barra" role="toolbar" aria-label="Formato">
        <B t="Deshacer" off={!s.atras} act={() => c().undo().run()}>↶</B>
        <B t="Rehacer" off={!s.adelante} act={() => c().redo().run()}>↷</B>
        <i />
        <B t="Negrita" on={s.negrita} act={() => c().toggleBold().run()}><b>N</b></B>
        <B t="Cursiva" on={s.cursiva} act={() => c().toggleItalic().run()}><em>K</em></B>
        <B t="Subtítulo" on={s.t2} act={() => c().toggleHeading({ level: 2 }).run()}>Subtítulo</B>
        <B t="Subtítulo menor" on={s.t3} act={() => c().toggleHeading({ level: 3 }).run()}>Menor</B>
        <i />
        <B t="Lista" on={s.lista} act={() => c().toggleBulletList().run()}>Lista</B>
        <B t="Lista numerada" on={s.num} act={() => c().toggleOrderedList().run()}>1. 2. 3.</B>
        <B t="Cita" on={s.cita} act={() => c().toggleBlockquote().run()}>Cita</B>
        <B t="Separador de escena" act={() => c().setHorizontalRule().run()}>* * *</B>
        <i />
        <B t="Nota al pie" act={() => c().insertContent({ type: 'nota' }).run()}>Nota al pie</B>
        <B t="Imagen" act={() => archivo.current?.click()}>Imagen</B>
        <B t="Tabla" act={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>Tabla</B>
        {tipo !== 'literatura' && <B t="Asiento contable" act={() => c().insertContent({ type: 'asiento' }).run()}>Asiento</B>}
        <select aria-label="Recuadro" value={s.recuadro} onChange={(e) => ponerRecuadro(e.target.value)}>
          <option value="">{s.recuadro ? 'Sacar del recuadro' : 'Recuadro…'}</option>
          {(Object.keys(RECUADROS) as TipoRecuadro[]).map((k) => <option key={k} value={k}>{RECUADROS[k]}</option>)}
        </select>
        <input ref={archivo} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) insertarImagen(ed, f).catch((x) => avisar(x.message)); e.target.value = '' }} />
      </div>
      {s.tabla && (
        <div className="barra barra-tabla" role="toolbar" aria-label="Tabla">
          <B t="Agregar fila" act={() => c().addRowAfter().run()}>Agregar fila</B>
          <B t="Agregar columna" act={() => c().addColumnAfter().run()}>Agregar columna</B>
          <B t="Quitar fila" act={() => c().deleteRow().run()}>Quitar fila</B>
          <B t="Quitar columna" act={() => c().deleteColumn().run()}>Quitar columna</B>
          <B t="Quitar tabla" act={() => c().deleteTable().run()}>Quitar tabla</B>
        </div>
      )}
      <EditorContent editor={ed} className="papel-texto" />
    </>
  )
}
