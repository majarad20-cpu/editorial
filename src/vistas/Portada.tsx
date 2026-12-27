import { useEffect, useRef, useState } from 'react'
import type { PropsVista } from '../App'
import { reducirImagen } from '../editor/extensiones'
import { anchoLomo, dibujarExtendida } from '../portada'
import type { Composicion, Portada } from '../tipos'
import { Campo, Numero } from './comunes'

const COMPOSICIONES: Record<Composicion, string> = { tipografica: 'Solo tipografía', franja: 'Dos bloques', geometrica: 'Formas geométricas', columnas: 'Barras crecientes', cinta: 'Cinta e íconos', imagen: 'Con imagen' }
const COLORES: [string, string, string, string][] = [
  ['Azul y ámbar', '#12324a', '#ffffff', '#f2b233'], ['Bosque', '#1f3d36', '#eef3ea', '#e58a6b'], ['Amarillo', '#f4c430', '#1b1b1b', '#d6401f'],
  ['Celeste', '#bfe0ec', '#16202b', '#1d5fa8'], ['Berenjena', '#3b1c3f', '#fbe9f1', '#ff7a59'], ['Crema y ámbar', '#fcf0c4', '#14110a', '#f8b028'], ['Blanco', '#ffffff', '#16202b', '#c4155a'],
]

export function PortadaVista({ libro, cambiar, avisar }: PropsVista) {
  const p = libro.portada, ref = useRef<HTMLCanvasElement>(null)
  const [cargando, setCargando] = useState(false)
  const poner = (x: Partial<Portada>) => cambiar((l) => ({ ...l, portada: { ...l.portada, ...x } }))
  useEffect(() => {
    let vigente = true
    dibujarExtendida(libro, 4).then((c) => { const d = ref.current; if (!vigente || !d) return; d.width = c.width; d.height = c.height; d.getContext('2d')!.drawImage(c, 0, 0) }).catch((e) => avisar(e.message))
    return () => { vigente = false }
  }, [libro, avisar])
  const color = (k: 'fondo' | 'tinta' | 'acento', rotulo: string) => <Campo rotulo={rotulo}>{(id) => <input id={id} type="color" value={p[k]} onChange={(e) => poner({ [k]: e.target.value })} />}</Campo>
  const lomo = anchoLomo(libro)
  return (
    <div className="dos">
      <div className="panel">
        <h2>Composición</h2>
        <div className="elegir">{(Object.keys(COMPOSICIONES) as Composicion[]).map((c) => <button key={c} aria-pressed={p.composicion === c} onClick={() => poner({ composicion: c })}>{COMPOSICIONES[c]}</button>)}</div>
        {p.composicion === 'imagen' && (
          <Campo rotulo="Imagen" ayuda="Usa una imagen propia o con licencia para portadas. Para imprimir bien, de al menos 1.800 píxeles de ancho.">
            {(id) => <input id={id} type="file" accept="image/*" disabled={cargando} onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setCargando(true); try { poner({ imagen: await reducirImagen(f, 3000) }) } catch (x) { avisar((x as Error).message) } setCargando(false) }} />}
          </Campo>
        )}
        <h2>Letra y color</h2>
        <Campo rotulo="Letra del título">{(id) => <select id={id} value={p.fuente} onChange={(e) => poner({ fuente: e.target.value as Portada['fuente'] })}>{['EB Garamond', 'Literata', 'Archivo', 'Montserrat', 'Anton'].map((f) => <option key={f}>{f}</option>)}</select>}</Campo>
        <div className="paletas">{COLORES.map(([n, fondo, tinta, acento]) => <button key={n} title={n} aria-label={n} onClick={() => poner({ fondo, tinta, acento })} style={{ background: `linear-gradient(90deg, ${fondo} 60%, ${tinta} 60% 78%, ${acento} 78%)` }} />)}</div>
        <div className="par tres">{color('fondo', 'Fondo')}{color('tinta', 'Texto')}{color('acento', 'Acento')}</div>
        <h2>Imprenta</h2>
        <div className="par">
          <Numero rotulo="Grosor de cada hoja" unidad="mm" min={0.04} max={0.4} paso={0.01} valor={p.grosorHoja} alCambiar={(grosorHoja) => poner({ grosorHoja })} />
          <Numero rotulo="Sangrado" unidad="mm" min={0} max={10} valor={p.sangrado} alCambiar={(sangrado) => poner({ sangrado })} />
        </div>
        <p className="nota-panel">{libro.paginas ? `Lomo de ${lomo.toLocaleString('es-CL', { maximumFractionDigits: 1 })} mm para ${libro.paginas} páginas.${lomo < 5 ? ' Es muy angosto para llevar texto.' : ''} Confirma el grosor del papel con tu imprenta.` : 'El lomo se calcula cuando el libro se compone por primera vez en Diseño o Publicar.'}</p>
        <p className="nota-panel">El título, el autor y el texto de contraportada se editan en Ficha.</p>
      </div>
      <section className="lienzo" aria-label="Tapa extendida"><canvas ref={ref} role="img" aria-label="Contraportada, lomo y portada" /><p>Contraportada, lomo y portada, con sangrado incluido</p></section>
    </div>
  )
}
