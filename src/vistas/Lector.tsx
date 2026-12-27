import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ruta } from '../App'
import type { Trozo } from '../buscar'
import { compilar } from '../compilar'
import { descargar, guardarPunto, incrustar, leerLibro, leerPunto, nombreArchivo } from '../datos'
import { anotarAqui, masReciente, type Lectura, type Modo, type Punto } from '../lectura'
import { dibujarFrente, pdfConPortada } from '../portada'
import type { Libro } from '../tipos'
import { capituloAbierto } from './Escribir'
import { LecturaTexto, type ManejoTexto } from './LecturaTexto'
import { pedirPdf } from './Maqueta'

export type Encontrado = Trozo & { donde: string }
const ZOOMS = [1, 1.25, 1.5, 2, 2.5, 3], LETRAS = [15, 17, 19, 21, 24, 28]
const paso = (lista: number[], v: number, d: number) => lista[Math.min(lista.length - 1, Math.max(0, lista.indexOf(v) + d))] ?? lista[1]

export function Lector({ id, avisar }: { id: string; avisar: (m: string) => void }) {
  const [abierto, setAbierto] = useState<{ libro: Libro; lectura?: Lectura } | null>()
  const [fallo, setFallo] = useState('')
  useEffect(() => {
    leerLibro(id).then(async (libro) => setAbierto(libro ? { libro, lectura: masReciente(id, await leerPunto(id).catch(() => undefined)) } : null)).catch((e) => setFallo(e.message))
  }, [id])
  if (abierto) return <Abierto {...abierto} avisar={avisar} />
  return <div className="cargando"><p>{fallo || (abierto === null ? 'Este libro no está en tu biblioteca.' : 'Abriendo el libro…')}</p>{(fallo || abierto === null) && <a className="b" href="#biblioteca">Volver a la biblioteca</a>}</div>
}

function Abierto({ libro, lectura, avisar }: { libro: Libro; lectura?: Lectura; avisar: (m: string) => void }) {
  const [modo, setModo] = useState<Modo>(() => lectura?.modo ?? (innerWidth < 700 ? 'texto' : 'paginas'))
  const [letra, setLetra] = useState(() => (LETRAS.includes(lectura?.letra ?? 0) ? lectura!.letra! : 19))
  const [ajustes, setAjustes] = useState({ dobles: true, zoom: 1 })
  const [panel, setPanel] = useState<'' | 'indice' | 'buscar'>('')
  const [punto, setPunto] = useState<Punto>(() => ({ seccion: lectura?.seccion ?? '', avance: lectura?.avance ?? 0 }))
  const [maqueta, setMaqueta] = useState<{ paginas: number; inicios: Record<string, number> } | null>(null)
  const [conPaginas, setConPaginas] = useState(modo === 'paginas') // las páginas se componen solo si hacen falta
  const [vista, setVista] = useState<number[]>([])
  const [estado, setEstado] = useState('')
  const [consulta, setConsulta] = useState(''), [buscado, setBuscado] = useState(''), [hallados, setHallados] = useState<Encontrado[]>([]), [elegido, setElegido] = useState(-1)
  const [pdf, setPdf] = useState<'' | 'pedido' | 'generando'>(''), [avance, setAvance] = useState('')
  const marco = useRef<HTMLIFrameElement>(null), texto = useRef<ManejoTexto>(null), todo = useRef<HTMLDivElement>(null)
  const indice = useMemo(() => compilar(libro).filter((s) => s.enIndice).map(({ id, titulo, numero }) => ({ id, titulo, numero })), [libro])
  const ultimo = useRef({ punto, modo, ajustes, buscado }); ultimo.current = { punto, modo, ajustes, buscado }
  const decir = useCallback((m: object) => marco.current?.contentWindow?.postMessage(m, '*'), [])
  const enPaginas = modo === 'paginas'

  // Recuerda dónde iba la lectura, un momento después de moverse y al salir.
  const guardado = useRef(JSON.stringify([punto, modo, letra])), porGuardar = useRef<Lectura | null>(null)
  const anotar = useCallback(() => { const p = porGuardar.current; porGuardar.current = null; if (p) guardarPunto(libro.id, p).catch(() => {}) }, [libro.id])
  useEffect(() => {
    const clave = JSON.stringify([punto, modo, letra])
    if (clave === guardado.current) return
    guardado.current = clave; porGuardar.current = { ...punto, modo, letra, cuando: Date.now() }
    anotarAqui(libro.id, porGuardar.current)
    const t = setTimeout(anotar, 2500)
    return () => clearTimeout(t)
  }, [punto, modo, letra, anotar, libro.id])
  useEffect(() => { document.addEventListener('visibilitychange', anotar); return () => { document.removeEventListener('visibilitychange', anotar); anotar() } }, [anotar])

  useEffect(() => {
    const f = async (e: MessageEvent) => {
      const v = marco.current?.contentWindow, d = e.data
      if (!v || e.source !== v) return
      if (d?.tipo === 'lista') try {
        const [l, tapa] = await Promise.all([incrustar(libro), dibujarFrente(libro, 1200)])
        const { punto, ajustes } = ultimo.current
        v.postMessage({ tipo: 'libro', libro: l, leer: { portada: tapa.toDataURL('image/png'), punto, ajustes } }, '*')
      } catch (x) { setEstado((x as Error).message); setPdf('') }
      if (d?.tipo === 'maqueta') setMaqueta({ paginas: d.paginas, inicios: d.inicios })
      if (d?.tipo === 'maqueta-error') { setEstado('No se pudieron componer las páginas.'); setPdf('') }
      if (d?.tipo === 'hoja') { setVista(d.vista); if (ultimo.current.modo === 'paginas') setPunto({ seccion: d.seccion, avance: d.avance }) }
      if (d?.tipo === 'hallados' && ultimo.current.modo === 'paginas' && d.texto === ultimo.current.buscado) setHallados(d.lista)
    }
    addEventListener('message', f)
    return () => removeEventListener('message', f)
  }, [libro])
  useEffect(() => { decir({ tipo: 'ajustes', ajustes }) }, [ajustes, decir])
  // La búsqueda se rehace al pasar de páginas a texto, porque los lugares son otros.
  useEffect(() => {
    setElegido(-1); setHallados([])
    if (modo === 'texto') { decir({ tipo: 'buscar', texto: '' }); setHallados(texto.current?.buscar(buscado) ?? []) }
    else if (maqueta) decir({ tipo: 'buscar', texto: buscado })
  }, [buscado, modo, maqueta, decir])
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel('')
      if (!enPaginas || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('input')) return
      const p = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]
      if (p) { decir({ tipo: 'mover', paso: p }); e.preventDefault() }
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [enPaginas, decir])
  useEffect(() => {
    if (pdf !== 'pedido' || !maqueta) return
    setPdf('generando')
    pedirPdf(marco.current!, setAvance).then((b) => pdfConPortada(b, libro)).then((b) => descargar(new Blob([b as BlobPart], { type: 'application/pdf' }), `${nombreArchivo(libro.titulo)}.pdf`))
      .catch((e) => avisar(e.message)).finally(() => { setPdf(''); setAvance('') })
  }, [pdf, maqueta, libro, avisar])

  const cambiarModo = (m: Modo) => {
    if (m === modo) return
    if (m === 'paginas') { setConPaginas(true); decir({ tipo: 'ir', punto }) }
    setModo(m)
  }
  const alElegir = () => { if (innerWidth < 860) setPanel('') }
  const ir = (p: Punto) => { if (enPaginas) decir({ tipo: 'ir', punto: p }); else texto.current?.ir(p); alElegir() }
  const verHallado = (n: number) => { setElegido(n); if (enPaginas) decir({ tipo: 'hallado', n }); else texto.current?.hallado(n); alElegir() }
  const alMover = useCallback((p: Punto) => setPunto(p), [])
  const actual = indice.find((s) => s.id === punto.seccion)
  const nombre = (s: { numero?: number; titulo: string }) => (s.numero && libro.diseno.numerarCapitulos ? `${s.numero}. ${s.titulo}` : s.titulo)
  const lista = enPaginas && maqueta, total = maqueta?.paginas ?? 0
  const verPanel = (p: 'indice' | 'buscar') => setPanel((x) => (x === p ? '' : p))

  return (
    <div className="lector" ref={todo}>
      <header>
        <a href="#biblioteca" className="volver">Biblioteca</a>
        <h1>{libro.titulo}</h1>
        <div className="modos" role="group" aria-label="Forma de leer">
          <button aria-pressed={enPaginas} onClick={() => cambiarModo('paginas')}>Páginas</button>
          <button aria-pressed={!enPaginas} onClick={() => cambiarModo('texto')}>Texto</button>
        </div>
        <div className="herramientas">
          <button aria-expanded={panel === 'indice'} onClick={() => verPanel('indice')}>Índice</button>
          <button aria-expanded={panel === 'buscar'} onClick={() => verPanel('buscar')}>Buscar</button>
          <i />
          {enPaginas ? <>
            <button aria-label="Alejar" disabled={ajustes.zoom === ZOOMS[0]} onClick={() => setAjustes((a) => ({ ...a, zoom: paso(ZOOMS, a.zoom, -1) }))}>−</button>
            <button aria-label="Acercar" disabled={ajustes.zoom === ZOOMS.at(-1)} onClick={() => setAjustes((a) => ({ ...a, zoom: paso(ZOOMS, a.zoom, 1) }))}>+</button>
            <button className="solo-ancho" aria-pressed={ajustes.dobles} onClick={() => setAjustes((a) => ({ ...a, dobles: !a.dobles }))}>Dos páginas</button>
          </> : <>
            <button aria-label="Letra más chica" disabled={letra === LETRAS[0]} onClick={() => setLetra((l) => paso(LETRAS, l, -1))}>A−</button>
            <button aria-label="Letra más grande" disabled={letra === LETRAS.at(-1)} onClick={() => setLetra((l) => paso(LETRAS, l, 1))}>A+</button>
          </>}
          {document.fullscreenEnabled && <button className="solo-ancho" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : todo.current!.requestFullscreen()).catch(() => {})}>Pantalla completa</button>}
          <i />
          <button disabled={!!pdf} onClick={() => { setConPaginas(true); setPdf('pedido') }}>{pdf ? `Generando PDF… ${avance}` : 'Descargar PDF'}</button>
          <a href={ruta(libro.id)} onClick={() => { if (punto.seccion.startsWith('cap-')) capituloAbierto.set(libro.id, punto.seccion.slice(4)) }}>Editar</a>
        </div>
      </header>
      <div className={panel ? 'lector-cuerpo con-panel' : 'lector-cuerpo'}>
        {panel && (
          <aside aria-label={panel === 'indice' ? 'Índice' : 'Buscar en el libro'}>
            <div className="fila-entre"><h2>{panel === 'indice' ? 'Índice' : 'Buscar'}</h2><button className="b-texto" onClick={() => setPanel('')}>Cerrar</button></div>
            {panel === 'indice' ? (
              <ol>
                <li><button aria-current={!punto.seccion || undefined} onClick={() => ir({ seccion: '', avance: 0 })}><span>Portada</span></button></li>
                {indice.map((s) => <li key={s.id}><button aria-current={s.id === punto.seccion || undefined} onClick={() => ir({ seccion: s.id, avance: 0 })}><span>{nombre(s)}</span>{lista && <small>{maqueta.inicios[s.id]}</small>}</button></li>)}
              </ol>
            ) : <>
              <form className="buscar" onSubmit={(e) => { e.preventDefault(); setBuscado(consulta.trim()) }}>
                <input autoFocus type="search" aria-label="Palabra o frase" value={consulta} onChange={(e) => { setConsulta(e.target.value); if (!e.target.value) setBuscado('') }} />
                <button className="b">Buscar</button>
              </form>
              {buscado && <p role="status">{buscado.length < 2 ? 'Escribe al menos dos letras.' : enPaginas && !maqueta ? 'Componiendo las páginas…' : !hallados.length ? `No aparece «${buscado}».` : hallados.length === 1 ? 'Aparece 1 vez.' : hallados.length >= 300 ? 'Primeras 300 veces que aparece.' : `Aparece ${hallados.length} veces.`}</p>}
              <ol className="hallados">{hallados.map((h, i) => <li key={i}><button aria-current={i === elegido || undefined} onClick={() => verHallado(i)}><span>{h.antes}<mark>{h.texto}</mark>{h.despues}</span><small>{h.donde}</small></button></li>)}</ol>
            </>}
          </aside>
        )}
        <main>
          {conPaginas && <iframe ref={marco} src="maqueta.html" title="Páginas del libro" className={enPaginas ? '' : 'escondido'} tabIndex={enPaginas ? 0 : -1} aria-hidden={!enPaginas || undefined} />}
          {!enPaginas && <LecturaTexto libro={libro} letra={letra} inicio={punto} alMover={alMover} manejo={texto} />}
        </main>
      </div>
      <footer>
        {enPaginas ? <>
          <button className="b" disabled={!lista || vista.includes(0)} onClick={() => decir({ tipo: 'mover', paso: -1 })}>Anterior</button>
          {lista ? (
            <form onSubmit={(e) => { e.preventDefault(); const n = (e.currentTarget.elements.namedItem('pagina') as HTMLInputElement).valueAsNumber; if (Number.isFinite(n)) decir({ tipo: 'ir', hoja: Math.round(n) }) }}>
              {vista.includes(0) ? <span>Portada</span> : null}
              <label>Página <input key={vista.join()} name="pagina" type="number" min={1} max={total} defaultValue={vista[0] || ''} /> de {total}</label>
            </form>
          ) : <span role="status">{estado || 'Componiendo las páginas…'}</span>}
          <button className="b" disabled={!lista || vista.includes(total)} onClick={() => decir({ tipo: 'mover', paso: 1 })}>Siguiente</button>
        </> : <span>{punto.seccion === 'creditos' ? 'Fin del libro' : actual ? `${nombre(actual)} · ${Math.round(punto.avance * 100)} %` : 'Inicio del libro'}</span>}
      </footer>
    </div>
  )
}
