import { useCallback, useMemo, useState } from 'react'
import type { PropsVista } from '../App'
import { contarPalabras } from '../compilar'
import { Editor, type MirarSeleccion } from '../editor/Editor'
import { Boveda } from './Boveda'
import { Hallazgo } from './Hallazgo'
import { Leyes } from './Leyes'
import { Materiales } from './Materiales'
import { nuevoId, type Capitulo, type Zona } from '../tipos'

/** Qué capítulo estaba abierto en cada libro, para volver a él al cambiar de pestaña. */
export const capituloAbierto = new Map<string, string>()
const ZONAS: Record<Zona, string> = { preliminar: 'Antes del texto', cuerpo: 'Capítulos', final: 'Después del texto' }

export function Escribir(p: PropsVista) {
  const { libro, cambiar, avisar } = p
  const [panel, setPanel] = useState<'' | 'boveda' | 'materiales' | 'leyes' | 'hallazgo'>('')
  const [insertar, setInsertar] = useState<(html: string) => void>()
  const [mirar, setMirar] = useState<MirarSeleccion>()
  const alListo = useCallback((f?: (html: string) => void, m?: MirarSeleccion) => { setInsertar(() => f); setMirar(() => m) }, [])
  const [sel, setSel] = useState(() => capituloAbierto.get(libro.id) ?? '')
  const cap = libro.capitulos.find((c) => c.id === sel) ?? libro.capitulos.find((c) => c.zona === 'cuerpo') ?? libro.capitulos[0]
  const [borrando, setBorrando] = useState('')
  const elegir = (id: string) => { setSel(id); setBorrando(''); capituloAbierto.set(libro.id, id) }
  const poner = (id: string, d: Partial<Capitulo>) => cambiar((l) => ({ ...l, capitulos: l.capitulos.map((c) => (c.id === id ? { ...c, ...d } : c)) }))
  const agregar = (zona: Zona) => { const c = { id: nuevoId(), zona, titulo: '', html: '' }; cambiar((l) => ({ ...l, capitulos: [...l.capitulos, c] })); elegir(c.id) }
  const mover = (id: string, paso: number) => cambiar((l) => {
    const cs = [...l.capitulos], i = cs.findIndex((c) => c.id === id)
    let j = i + paso
    while (cs[j] && cs[j].zona !== cs[i].zona) j += paso
    if (!cs[j]) return l
    ;[cs[i], cs[j]] = [cs[j], cs[i]]
    return { ...l, capitulos: cs }
  })
  const palabras = useMemo(() => new Map(libro.capitulos.map((c) => [c.id, contarPalabras(c.html)])), [libro.capitulos])
  const total = [...palabras.values()].reduce((a, b) => a + b, 0)
  const n = (x: number) => `${x.toLocaleString('es-CL')} ${x === 1 ? 'palabra' : 'palabras'}`
  const deZona = (z: Zona) => libro.capitulos.filter((c) => c.zona === z)

  return (
    <div className={panel ? 'escribir con-boveda' : 'escribir'}>
      <aside aria-label="Contenido del libro">
        {(Object.keys(ZONAS) as Zona[]).map((z) => (
          <section key={z}>
            <h2>{ZONAS[z]}</h2>
            <ol>{deZona(z).map((c, i) => <li key={c.id}><button aria-current={c.id === cap?.id ? 'true' : undefined} onClick={() => elegir(c.id)}>{z === 'cuerpo' && <span>{i + 1}</span>}{c.titulo || 'Sin título'}</button></li>)}</ol>
            <button className="b-texto" onClick={() => agregar(z)}>{z === 'cuerpo' ? 'Agregar capítulo' : 'Agregar sección'}</button>
          </section>
        ))}
        <p className="total">{n(total)} en el libro</p>
      </aside>
      {cap ? (
        <main className="hoja">
          <div className="hoja-cabeza">
            <input className="titulo-cap" aria-label="Título del capítulo" placeholder="Título del capítulo" value={cap.titulo} onChange={(e) => poner(cap.id, { titulo: e.target.value })} />
            <div className="acciones">
              <span>{n(palabras.get(cap.id) ?? 0)}</span>
              <button className="b-texto" disabled={deZona(cap.zona)[0].id === cap.id} onClick={() => mover(cap.id, -1)}>Subir</button>
              <button className="b-texto" disabled={deZona(cap.zona).at(-1)!.id === cap.id} onClick={() => mover(cap.id, 1)}>Bajar</button>
              {panel !== 'boveda' && <button className="b-texto" onClick={() => setPanel('boveda')}>Bóveda</button>}
              {panel !== 'materiales' && <button className="b-texto" onClick={() => setPanel('materiales')}>Materiales</button>}
              {panel !== 'leyes' && <button className="b-texto" onClick={() => setPanel('leyes')}>Leyes</button>}
              {panel !== 'hallazgo' && <button className="b-texto" onClick={() => setPanel('hallazgo')}>Enviar a Enfoque</button>}
              {borrando === cap.id
                ? <button className="b peligro" onBlur={() => setBorrando('')} autoFocus onClick={() => { cambiar((l) => ({ ...l, capitulos: l.capitulos.filter((c) => c.id !== cap.id) })); setBorrando('') }}>Confirmar: eliminar</button>
                : <button className="b-texto" onClick={() => setBorrando(cap.id)}>Eliminar</button>}
            </div>
          </div>
          <Editor key={cap.id} capitulo={cap} tipo={libro.tipo} alCambiar={(html) => poner(cap.id, { html })} avisar={avisar} alListo={alListo} />
        </main>
      ) : <p className="cargando">Agrega un capítulo para empezar a escribir.</p>}
      {panel === 'boveda' && <Boveda {...p} insertar={insertar} cerrar={() => setPanel('')} />}
      {panel === 'materiales' && <Materiales {...p} insertar={insertar} abrir={elegir} cerrar={() => setPanel('')} />}
      {panel === 'leyes' && <Leyes capitulo={cap} cerrar={() => setPanel('')} />}
      {panel === 'hallazgo' && <Hallazgo libro={libro} capitulo={cap} mirar={mirar} cerrar={() => setPanel('')} />}
    </div>
  )
}
