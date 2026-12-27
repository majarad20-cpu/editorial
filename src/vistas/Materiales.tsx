import { useEffect, useRef, useState } from 'react'
import type { PropsVista } from '../App'
import { aCapitulo, abrirMaterial, anotar, comoSeccion, comprobarMateriales, listarMateriales, type Material, type MaterialLista, type Parte } from '../materiales'
import { fecha, muestra, useTarea } from './comunes'

export function ListaMateriales({ tarea: { ocupado, fallo, hacer }, elegir }: { tarea: ReturnType<typeof useTarea>; elegir: (m: MaterialLista) => void }) {
  const [lista, setLista] = useState<MaterialLista[] | null>(null), [sigue, setSigue] = useState<string>()
  const cargar = (pagina?: string) => hacer('Buscando lo que enviaste desde Cuadernos…', async (vigente) => {
    const r = await listarMateriales(pagina)
    if (!vigente()) return
    setLista((l) => (pagina ? [...(l ?? []), ...r.lista.filter((m) => !l?.some((x) => x.id === m.id))] : r.lista)); setSigue(r.sigue)
  })
  useEffect(() => { cargar() }, [])
  return (
    <>
      <p role="status" className="nota-panel">{ocupado}</p>
      {fallo && <p role="alert" className="descuadra">{fallo}</p>}
      {lista && (lista.length
        ? <ul className="notas">{lista.map((m) => <li key={m.id}><button disabled={!!ocupado} onClick={() => elegir(m)}>{m.titulo}<small>{[m.tipo, fecha(m.modificada)].filter(Boolean).join(' · ')}</small></button></li>)}</ul>
        : !ocupado && <p>Todavía no hay materiales. En Cuadernos, abre una publicación o un material y pulsa «Enviar a Editorial».</p>)}
      {!ocupado && <button className="b" onClick={() => cargar()}>Volver a buscar</button>}
      {sigue && !ocupado && <button className="b" onClick={() => cargar(sigue)}>Ver más</button>}
    </>
  )
}

/** Lo que se envió desde Cuadernos, para insertarlo en el capítulo abierto o sumarlo como capítulo. */
export function Materiales({ libro, cambiar, avisar, insertar, abrir, cerrar }: PropsVista & { insertar?: (html: string) => void; abrir: (id: string) => void; cerrar: () => void }) {
  const tarea = useTarea(), { ocupado, hacer } = tarea
  const [mat, setMat] = useState<Material | null>(null), panel = useRef<HTMLElement>(null)
  useEffect(() => { panel.current?.scrollTo(0, 0) }, [mat])
  const usados = libro.materiales ?? []
  const poner = (m: Material, p: Parte) => {
    if (!insertar) return avisar('Abre un capítulo para insertar texto.')
    insertar(comoSeccion(p))
    cambiar((l) => ({ ...l, materiales: anotar(l.materiales, m, [p]) }))
    avisar('Insertado en el capítulo.')
  }
  const agregar = (m: Material, partes: Parte[]) => {
    const caps = partes.map(aCapitulo)
    cambiar((l) => ({ ...l, capitulos: [...l.capitulos, ...caps], materiales: anotar(l.materiales, m, partes) }))
    abrir(caps[0].id)
    avisar(caps.length === 1 ? 'Agregado como capítulo.' : `Agregados ${caps.length} capítulos.`)
  }
  return (
    <aside className="boveda" ref={panel} aria-label="Materiales">
      <div className="fila-entre"><h2>Materiales</h2><button className="b-texto" onClick={cerrar}>Cerrar</button></div>
      {mat ? <><button className="b-texto" onClick={() => setMat(null)}>Volver a la lista</button><Detalle m={mat} poner={poner} agregar={agregar} /></> : (
        <>
          <p>Lo que enviaste desde Cuadernos.</p>
          <ListaMateriales tarea={tarea} elegir={(m) => hacer('Abriendo el material…', async (vigente) => { const x = await abrirMaterial(m); if (vigente()) setMat(x) })} />
          {usados.length > 0 && (
            <section>
              <h3>Materiales usados en este libro</h3>
              <ul className="usadas">{usados.map((u) => (
                <li key={u.archivo}>{u.titulo}
                  <small className={u.cambio || !u.revisado ? 'descuadra' : ''}>{u.cambio === 'cambio' ? 'Hay una versión más nueva en Cuadernos' : u.cambio === 'falta' ? 'Ya no está entre los materiales enviados' : `Versión del ${fecha(u.modificada)}`}{!u.revisado && '. Sin revisar'}</small>
                  <span className="acciones">
                    {!u.revisado && <button className="b-texto" onClick={() => cambiar((l) => ({ ...l, materiales: (l.materiales ?? []).map((x) => (x.archivo === u.archivo ? { ...x, revisado: true } : x)) }))}>Ya lo revisé</button>}
                    <button className="b-texto" onClick={() => cambiar((l) => ({ ...l, materiales: (l.materiales ?? []).filter((x) => x.archivo !== u.archivo) }))}>Quitar de esta lista</button>
                  </span>
                </li>))}</ul>
              <button className="b" disabled={!!ocupado} onClick={() => hacer('Comparando con Cuadernos…', async () => {
                const r = await comprobarMateriales(usados), por = new Map(r.map((u) => [u.archivo, u.cambio]))
                cambiar((l) => ({ ...l, materiales: (l.materiales ?? []).map(({ cambio: _, ...u }) => (por.get(u.archivo) ? { ...u, cambio: por.get(u.archivo) } : u)) }))
                avisar(r.some((u) => u.cambio) ? 'Hay materiales que cambiaron. Revisa lo que tomaste de ellos.' : 'Todos los materiales siguen iguales.')
              })}>Comprobar si cambiaron</button>
            </section>
          )}
        </>
      )}
    </aside>
  )
}

function Detalle({ m, poner, agregar }: { m: Material; poner: (m: Material, p: Parte) => void; agregar: (m: Material, p: Parte[]) => void }) {
  const [abierta, setAbierta] = useState(m.partes.length === 1 ? 0 : -1)
  return (
    <article className="nota-boveda">
      <h3>{m.titulo}</h3>
      <p>{[m.tipo, m.cuaderno && `Cuaderno «${m.cuaderno}»`].filter(Boolean).join(' · ')}</p>
      {!m.revisado && <p className="descuadra">Tiene partes sin revisar en Cuadernos. Comprueba leyes, tasas y plazos antes de publicarlas.</p>}
      {m.faltan > 0 && <p className="descuadra">En Cuadernos {m.faltan === 1 ? 'queda 1 capítulo' : `quedan ${m.faltan} capítulos`} sin escribir.</p>}
      {m.partes.length > 1 && <div className="acciones"><button className="b" onClick={() => agregar(m, m.partes)}>Agregar los {m.partes.length} como capítulos</button></div>}
      <ul className="partes capitulos">
        {m.partes.map((p, i) => (
          <li key={i}>
            <button className="ver" aria-expanded={abierta === i} onClick={() => setAbierta(abierta === i ? -1 : i)}>{p.titulo || 'Sin título'}{!p.revisado && <small className="descuadra">Sin revisar</small>}</button>
            <span className="acciones">
              <button className="b-texto" aria-label={`Insertar aquí ${p.titulo}`} onClick={() => poner(m, p)}>Insertar aquí</button>
              <button className="b-texto" aria-label={`Agregar como capítulo ${p.titulo}`} onClick={() => agregar(m, [p])}>Agregar como capítulo</button>
            </span>
            {abierta === i && <div className="muestra" dangerouslySetInnerHTML={{ __html: muestra(p.html) }} />}
          </li>
        ))}
      </ul>
    </article>
  )
}
