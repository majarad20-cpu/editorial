import { useRef } from 'react'
import type { PropsVista } from '../App'
import { FORMATOS, type Diseno, type Fuente } from '../tipos'
import { CINTA, CLASICO } from '../plantillas'
import { Campo, Numero, Opcion } from './comunes'
import { Maqueta } from './Maqueta'

const FUENTES: Fuente[] = ['EB Garamond', 'Literata', 'Source Sans 3', 'Archivo', 'Montserrat']

export function DisenoVista(p: PropsVista) {
  const { libro, cambiar } = p, d = libro.diseno
  const marco = useRef<HTMLIFrameElement>(null)
  const poner = (x: Partial<Diseno>) => cambiar((l) => ({ ...l, diseno: { ...l.diseno, ...x } }))
  const vestir = (e: typeof CINTA) => cambiar((l) => ({ ...l, diseno: { ...l.diseno, ...e.diseno }, portada: { ...l.portada, ...e.portada } }))
  const margen = (k: keyof Diseno['margenes'], rotulo: string) => <Numero rotulo={rotulo} unidad="mm" min={8} max={45} valor={d.margenes[k]} alCambiar={(n) => poner({ margenes: { ...d.margenes, [k]: n } })} />
  const fuente = (k: 'fuente' | 'fuenteTitulos', rotulo: string) => <Campo rotulo={rotulo}>{(id) => <select id={id} value={d[k]} onChange={(e) => poner({ [k]: e.target.value as Fuente })}>{FUENTES.map((f) => <option key={f}>{f}</option>)}</select>}</Campo>
  return (
    <div className="dos">
      <div className="panel">
        <h2>Estilo</h2>
        <div className="elegir">
          <button aria-pressed={d.estilo !== 'cinta'} onClick={() => d.estilo === 'cinta' && vestir(CLASICO(libro.tipo))}>Clásico</button>
          <button aria-pressed={d.estilo === 'cinta'} onClick={() => d.estilo !== 'cinta' && vestir(CINTA)}>Creando Gestión</button>
        </div>
        <p className="nota-panel">Cambia letras, colores y portada de una vez. El texto y los márgenes no se tocan.</p>
        <h2>Página</h2>
        <Campo rotulo="Tamaño">{(id) => <select id={id} value={d.formato} onChange={(e) => poner({ formato: e.target.value })}>{Object.entries(FORMATOS).map(([k, f]) => <option key={k} value={k}>{f.nombre}</option>)}</select>}</Campo>
        <div className="par">{margen('sup', 'Margen superior')}{margen('inf', 'Margen inferior')}{margen('int', 'Margen interior')}{margen('ext', 'Margen exterior')}</div>
        <h2>Texto</h2>
        <div className="par">
          {fuente('fuente', 'Letra del texto')}{fuente('fuenteTitulos', 'Letra de los títulos')}
          <Numero rotulo="Tamaño de letra" unidad="pt" min={7} max={18} paso={0.5} valor={d.cuerpo} alCambiar={(cuerpo) => poner({ cuerpo })} />
          <Numero rotulo="Interlineado" min={1.1} max={2} paso={0.05} valor={d.interlinea} alCambiar={(interlinea) => poner({ interlinea })} />
        </div>
        <Campo rotulo="Separación de párrafos">{(id) => <select id={id} value={d.parrafo} onChange={(e) => poner({ parrafo: e.target.value as Diseno['parrafo'] })}><option value="sangria">Con sangría, como en una novela</option><option value="espacio">Con espacio, como en un manual</option></select>}</Campo>
        <Campo rotulo="Color de acento">{(id) => <input id={id} type="color" value={d.acento} onChange={(e) => poner({ acento: e.target.value })} />}</Campo>
        <h2>Capítulos</h2>
        <Opcion rotulo="Numerar los capítulos" valor={d.numerarCapitulos} alCambiar={(v) => poner({ numerarCapitulos: v })} />
        <Opcion rotulo="Empezar siempre en página derecha" valor={d.aperturaDerecha} alCambiar={(v) => poner({ aperturaDerecha: v })} />
        <Opcion rotulo="Letra capitular al inicio" valor={d.capitular} alCambiar={(v) => poner({ capitular: v })} />
        <Opcion rotulo="Incluir índice" valor={d.indice} alCambiar={(v) => poner({ indice: v })} />
        <Opcion rotulo="Juntar las soluciones al final" valor={d.solucionario} alCambiar={(v) => poner({ solucionario: v })} />
      </div>
      <Maqueta {...p} marco={marco} />
    </div>
  )
}
