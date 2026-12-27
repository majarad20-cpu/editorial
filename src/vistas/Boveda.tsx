import { useEffect, useRef, useState } from 'react'
import type { PropsVista } from '../App'
import { abrirNota, baseLegal, buscarNotas, comprobar, conCita, textoCita, type NotaBoveda, type NotaLista } from '../boveda'
import { leerAsiento, tablaAsiento } from '../asiento'
import { aDom } from '../compilar'

const muestra = (html: string) => {
  const d = aDom(html)
  d.querySelectorAll('[data-asiento]').forEach((e) => e.replaceWith(tablaAsiento(leerAsiento(e.getAttribute('data-asiento')), d.ownerDocument)))
  return d.innerHTML
}
const fecha = (iso: string) => (iso ? new Date(iso).toLocaleDateString('es-CL') : '')

/** Busca en la bóveda e inserta texto con su artículo. Todo lo insertado se puede editar después. */
export function Boveda({ libro, cambiar, avisar, insertar, cerrar }: PropsVista & { insertar?: (html: string) => void; cerrar: () => void }) {
  const [q, setQ] = useState(''), [lista, setLista] = useState<NotaLista[] | null>(null), [sigue, setSigue] = useState<string>()
  const [nota, setNota] = useState<NotaBoveda | null>(null), [ocupado, setOcupado] = useState(''), [fallo, setFallo] = useState('')
  const turno = useRef(0), panel = useRef<HTMLElement>(null)
  const hacer = async (que: string, f: (vigente: () => boolean) => Promise<void>) => {
    const t = ++turno.current, vigente = () => t === turno.current
    setOcupado(que); setFallo('')
    try { await f(vigente) } catch (e) { if (vigente()) setFallo((e as Error).message) }
    if (vigente()) setOcupado('')
  }
  const buscar = (pagina?: string) => hacer('Buscando en la bóveda…', async (vigente) => {
    const r = await buscarNotas(q, pagina)
    if (!vigente()) return
    setLista((l) => (pagina ? [...(l ?? []), ...r.notas.filter((n) => !l?.some((x) => x.id === n.id))] : r.notas)); setSigue(r.sigue)
  })
  useEffect(() => { buscar(); return () => { turno.current++ } }, [])
  useEffect(() => { panel.current?.scrollTo(0, 0) }, [nota])
  const poner = (html: string, cita?: string) => {
    if (!nota) return
    if (!insertar) return avisar('Abre un capítulo para insertar texto.')
    insertar(cita ? conCita(html, cita) : html)
    const f = { titulo: nota.titulo, modificada: nota.modificada, usada: Date.now(), borrador: /borrador/i.test(nota.estado) }
    cambiar((l) => ({ ...l, fuentes: [...(l.fuentes ?? []).filter((x) => x.titulo !== f.titulo), f] }))
    avisar(cita ? `Insertado con su cita al pie: ${cita}.` : cita === '' ? 'Insertado sin cita: ese texto no nombra ningún artículo de la nota.' : 'Insertado en el capítulo.')
  }
  const usadas = libro.fuentes ?? []
  return (
    <aside className="boveda" ref={panel} aria-label="Bóveda">
      <div className="fila-entre"><h2>Bóveda</h2><button className="b-texto" onClick={cerrar}>Cerrar</button></div>
      {nota ? <button className="b-texto" onClick={() => setNota(null)}>Volver a los resultados</button> : (
        <form className="buscar" onSubmit={(e) => { e.preventDefault(); buscar() }}>
          <input type="search" aria-label="Buscar en la bóveda" placeholder="Tema, ley o artículo" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="b">Buscar</button>
        </form>
      )}
      <p role="status" className="nota-panel">{ocupado}</p>
      {fallo && <p role="alert" className="descuadra">{fallo}</p>}
      {nota ? <Ficha nota={nota} poner={poner} /> : (
        <>
          {lista && (lista.length
            ? <ul className="notas">{lista.map((n) => <li key={n.id}><button onClick={() => hacer('Abriendo la nota…', async (vigente) => { const x = await abrirNota(n); if (vigente()) setNota(x) })}>{n.titulo}<small>{fecha(n.modificada)}</small></button></li>)}</ul>
            : !ocupado && <p>Ninguna nota tiene esas palabras. Prueba con menos.</p>)}
          {sigue && !ocupado && <button className="b" onClick={() => buscar(sigue)}>Ver más notas</button>}
          {usadas.length > 0 && (
            <section>
              <h3>Notas usadas en este libro</h3>
              <ul className="usadas">{usadas.map((f) => (
                <li key={f.titulo}>{f.titulo}
                  <small className={f.cambio ? 'descuadra' : ''}>{f.cambio === 'cambio' ? 'Cambió en la bóveda después de usarla' : f.cambio === 'falta' ? 'Ya no está en la bóveda con ese título' : `Versión del ${fecha(f.modificada)}`}</small>
                  <button className="b-texto" onClick={() => cambiar((l) => ({ ...l, fuentes: (l.fuentes ?? []).filter((x) => x.titulo !== f.titulo) }))}>Quitar de esta lista</button>
                </li>))}</ul>
              <button className="b" disabled={!!ocupado} onClick={() => hacer('Comparando con la bóveda…', async () => {
                const r = await comprobar(usadas), por = new Map(r.map((f) => [f.titulo, f]))
                cambiar((l) => ({ ...l, fuentes: (l.fuentes ?? []).map((f) => { const n = por.get(f.titulo); return n && n.usada === f.usada ? n : f }) }))
                avisar(r.some((f) => f.cambio) ? 'Hay notas que cambiaron. Revisa lo que tomaste de ellas.' : 'Todas las notas siguen iguales.')
              })}>Comprobar si cambiaron</button>
            </section>
          )}
        </>
      )}
    </aside>
  )
}

function Ficha({ nota, poner }: { nota: NotaBoveda; poner: (html: string, cita?: string) => void }) {
  const borrador = /borrador/i.test(nota.estado)
  const [abierta, setAbierta] = useState(-1)
  return (
    <article className="nota-boveda">
      <h3>{nota.titulo}</h3>
      {borrador && <p className="descuadra">Esta nota está en borrador. Verifícala antes de publicarla en un libro.</p>}
      {nota.dudas > 0 && <p className="descuadra">Tiene {nota.dudas} {nota.dudas === 1 ? 'punto marcado' : 'puntos marcados'} por verificar.</p>}
      <dl>
        <dt>Vigencia</dt><dd>{nota.vigencia || 'La nota no la indica'}</dd>
        {nota.articulos.length > 0 && <><dt>Artículos</dt><dd>{nota.articulos.join(' · ')}</dd></>}
        {nota.fuentes.length > 0 && <><dt>Fuentes</dt><dd>{nota.fuentes.map((f, i) => <span key={i}>{f}</span>)}</dd></>}
      </dl>
      <div className="acciones">
        {nota.articulos.length > 0 && <button className="b" onClick={() => poner(baseLegal(nota))}>Insertar base legal</button>}
        {nota.html && <button className="b" onClick={() => poner(nota.html, textoCita(nota, nota.html))}>Insertar nota completa</button>}
      </div>
      <ul className="partes">
        {nota.secciones.map((s, i) => (
          <li key={i} className={s.nivel === 3 ? 'menor' : ''}>
            <button className="ver" aria-expanded={abierta === i} onClick={() => setAbierta(abierta === i ? -1 : i)}>{s.titulo || 'Introducción'}</button>
            <button className="b-texto" aria-label={`Insertar ${s.titulo || 'Introducción'}`} onClick={() => poner(s.html, textoCita(nota, s.html))}>Insertar</button>
            {abierta === i && <div className="muestra" dangerouslySetInnerHTML={{ __html: muestra(s.html) }} />}
          </li>
        ))}
      </ul>
    </article>
  )
}
