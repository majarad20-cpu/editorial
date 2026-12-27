import { useEffect, useMemo, useState } from 'react'
import { enviarHallazgo } from '../hallazgo'
import type { MirarSeleccion } from '../editor/Editor'
import type { Capitulo, Libro } from '../tipos'
import { muestra, Texto, useTarea } from './comunes'

const ENFOQUE = 'https://claude.ai/artifact/W73Q6DtGvaxFVwfhEo2FS6'

/** Manda a Enfoque una idea o un texto del capítulo, como nota en borrador. En la bóveda no se escribe nada desde aquí. */
export function Hallazgo({ libro, capitulo, mirar, cerrar }: { libro: Libro; capitulo?: Capitulo; mirar?: MirarSeleccion; cerrar: () => void }) {
  const { ocupado, fallo, hacer } = useTarea()
  const [titulo, setTitulo] = useState(''), [idea, setIdea] = useState(''), [html, setHtml] = useState(''), [enviado, setEnviado] = useState('')
  useEffect(() => {
    setHtml('')
    return mirar?.(setHtml)
  }, [mirar])
  const vista = useMemo(() => (html ? muestra(html) : ''), [html])
  const listo = !!titulo.trim() && !!(idea.trim() || html)
  return (
    <aside className="boveda hallazgo" aria-label="Enviar a Enfoque">
      <div className="fila-entre"><h2>Enviar a Enfoque</h2><button className="b-texto" onClick={cerrar}>Cerrar</button></div>
      <p>Guarda en tu bóveda algo que descubriste al escribir. Llega a la Bandeja de Enfoque como borrador y ahí decides si se convierte en nota.</p>
      <form className="nota-boveda" onSubmit={(e) => {
        e.preventDefault()
        if (!listo || ocupado) return
        setEnviado('')
        hacer('Enviando a Enfoque…', async (vigente) => { await enviarHallazgo({ titulo, idea, html }, libro, capitulo?.titulo ?? ''); if (vigente()) { setEnviado(titulo.trim()); setTitulo(''); setIdea('') } })
      }}>
        <Texto rotulo="Título de la nota" valor={titulo} alCambiar={setTitulo} />
        <Texto rotulo="Qué quieres recordar" valor={idea} alCambiar={setIdea} largo={5} ayuda="Con tus palabras. Puedes dejarlo vacío si envías un texto del capítulo." />
        <h3>Texto del capítulo</h3>
        {vista ? <div className="muestra" dangerouslySetInnerHTML={{ __html: vista }} /> : <p>Selecciona en el capítulo el texto que quieras incluir.</p>}
        <button className="b" disabled={!listo || !!ocupado}>Enviar a Enfoque</button>
      </form>
      <p role="status" className="nota-panel">{ocupado || (enviado && <>Enviado: «{enviado}». <a href={ENFOQUE} target="_blank" rel="noopener">Abrir Enfoque</a> y mira la Bandeja.</>)}</p>
      {fallo && <p role="alert" className="descuadra">{fallo}</p>}
    </aside>
  )
}
