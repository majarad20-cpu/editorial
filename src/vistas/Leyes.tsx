import { useDeferredValue, useMemo, useState } from 'react'
import { aDom } from '../compilar'
import { ATLAS, citaDe, citasDeHtml, nombreCita, nombreLey, urlAtlas, type Cita } from '../leyes'
import type { Capitulo } from '../tipos'

const Abrir = ({ c }: { c: Cita }) => <a href={urlAtlas(c)} target="_blank" rel="noopener">{nombreCita(c)}</a>

/** Los artículos que cita el capítulo, cada uno con su enlace a Atlas. Los enlaces no pasan al libro. */
export function Leyes({ capitulo, cerrar }: { capitulo?: Capitulo; cerrar: () => void }) {
  const [q, setQ] = useState('')
  const html = useDeferredValue(capitulo?.html ?? ''), citas = useMemo(() => citasDeHtml(aDom(html)), [html])
  const pedida = citaDe(q)
  return (
    <aside className="boveda leyes" aria-label="Leyes">
      <div className="fila-entre"><h2>Leyes</h2><button className="b-texto" onClick={cerrar}>Cerrar</button></div>
      <form className="buscar" onSubmit={(e) => { e.preventDefault(); if (pedida) window.open(urlAtlas(pedida), '_blank', 'noopener') }}>
        <input type="search" aria-label="Artículo que quieres abrir" placeholder="Por ejemplo: LIR 31" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      <p role="status" className="nota-panel">{q.trim() && (pedida ? <>Abrir en Atlas: <Abrir c={pedida} /></> : 'Escribe la ley y el número del artículo, como «CdT 162» o «Ley 19.983 art. 2».')}</p>
      <section>
        <h3>Artículos citados en este capítulo</h3>
        {citas.length
          ? <ul className="notas">{citas.map((c) => <li key={urlAtlas(c)}><Abrir c={c} /><small>{nombreLey(c)}{c.veces > 1 && `, ${c.veces} veces`}</small></li>)}</ul>
          : <p>Ninguno todavía. Aparecen aquí cuando el texto nombra el artículo junto con su ley, como «art. 31 de la LIR».</p>}
      </section>
      <section>
        <h3>Insertar el texto de un artículo</h3>
        <p>En <a href={ATLAS} target="_blank" rel="noopener">Atlas</a>, abre el artículo y toca «Copiar texto». Vuelve aquí y pégalo en el capítulo: queda como cita, con la ley y su versión en una nota al pie.</p>
      </section>
    </aside>
  )
}
