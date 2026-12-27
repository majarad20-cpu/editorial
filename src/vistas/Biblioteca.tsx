import { createElement, useEffect, useRef, useState } from 'react'
import { BotonApps } from '../BotonApps'
import { irA, ruta } from '../App'
import { almacen, borrarLibro, crearRespaldo, descargar, guardarLibro, leerRespaldo, leerLibro, nombreArchivo, todosLosLibros, type Resumen } from '../datos'
import { libroEjemplo } from '../ejemplo'
import { crearLibro, PLANTILLAS } from '../plantillas'
import type { Libro, TipoLibro } from '../tipos'
import { aCapitulo, abrirMaterial, anotar } from '../materiales'
import { importarWord } from '../word'
import { Tapa, useTarea } from './comunes'
import { ListaMateriales } from './Materiales'

export function Biblioteca({ avisar }: { avisar: (m: string) => void }) {
  const [libros, setLibros] = useState<Resumen[] | null>(null)
  const [borrar, setBorrar] = useState<Resumen | null>(null)
  const [nube, setNube] = useState(false)
  const [fallo, setFallo] = useState('')
  const [manuscrito, setManuscrito] = useState<Partial<Libro> & Pick<Libro, 'titulo' | 'capitulos'> | null>(null)
  const nuevo = useRef<HTMLDialogElement>(null), confirma = useRef<HTMLDialogElement>(null), cuadernos = useRef<HTMLDialogElement>(null)
  const [trae, setTrae] = useState(false), traer = useTarea()
  const word = useRef<HTMLInputElement>(null), respaldo = useRef<HTMLInputElement>(null)
  const recargar = () => { setFallo(''); return todosLosLibros().then(setLibros, (e) => setFallo(e.message)) }
  useEffect(() => { recargar(); almacen().then((a) => setNube(a.nube)) }, [])

  const intentar = async (f: () => Promise<unknown>) => { try { await f() } catch (e) { avisar((e as Error).message) } }
  const respaldar = (ids: string[], nombre: string) => intentar(async () => {
    const lista: Libro[] = []
    for (const id of ids) { const l = await leerLibro(id); if (l) lista.push(l) }
    await descargar(await crearRespaldo(lista), nombre)
  })
  const crear = (l: Libro) => intentar(async () => { await guardarLibro(l); irA(l.id) })
  const traerWord = (f: File) => intentar(async () => {
    setManuscrito({ titulo: f.name.replace(/\.docx$/i, ''), capitulos: await importarWord(f) })
    nuevo.current?.showModal()
  })
  const traerRespaldo = (f: File) => intentar(async () => {
    let lista: Libro[]
    try { lista = leerRespaldo(await f.text()) } catch (e) { throw new Error(e instanceof SyntaxError ? 'Ese archivo no es un respaldo de la app.' : (e as Error).message) }
    for (const l of lista) await guardarLibro(l)
    await recargar()
    avisar(lista.length === 1 ? 'Se recuperó 1 libro.' : `Se recuperaron ${lista.length} libros.`)
  })

  return (
    <main className="biblioteca">
      <header>
        <div className="acciones"><BotonApps /><h1>Editorial</h1></div>
        <div className="acciones">
          <button className="b" onClick={() => word.current?.click()}>Importar Word</button>
          <button className="b" onClick={() => { setTrae(true); cuadernos.current?.showModal() }}>Traer de Cuadernos</button>
          <button className="b primario" onClick={() => nuevo.current?.showModal()}>Nuevo libro</button>
          {createElement('claude-share')}
        </div>
      </header>
      {fallo ? <div className="vacia"><p>{fallo}</p><div className="acciones"><button className="b" onClick={recargar}>Reintentar</button></div></div> : !libros && <p>Abriendo tu biblioteca…</p>}
      {libros?.length === 0 && (
        <section className="vacia">
          <h2>Tu primer libro empieza aquí</h2>
          <p>Crea uno desde una plantilla, trae un manuscrito en Word o abre el libro de ejemplo para ver qué se puede hacer.</p>
          <div className="acciones"><button className="b primario" onClick={() => nuevo.current?.showModal()}>Nuevo libro</button><button className="b" onClick={() => crear(libroEjemplo())}>Abrir libro de ejemplo</button></div>
        </section>
      )}
      {!!libros?.length && (
        <ul className="estante">
          {libros.map((l) => (
            <li key={l.id}>
              <a href={ruta(l.id)}><Tapa libro={l} ancho={190} /><strong>{l.titulo}</strong></a>
              <p>{l.autor || 'Sin autor'}<br />{l.estado}</p>
              <div className="acciones">
                <a className="b-texto" href={ruta(l.id, 'leer')} aria-label={`Leer ${l.titulo}`}>Leer</a>
                <button className="b-texto" onClick={() => respaldar([l.id], `${nombreArchivo(l.titulo)}.respaldo.json`)}>Respaldar</button>
                <button className="b-texto" onClick={() => { setBorrar(l); confirma.current?.showModal() }}>Eliminar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <footer>
        <p>{nube ? 'Tus libros se guardan en tu cuenta de Claude y los puedes abrir desde cualquier equipo. Nadie más ve tu biblioteca, aunque compartas la app.' : 'Los libros se guardan solo en este navegador. Descarga un respaldo de vez en cuando, sobre todo antes de borrar los datos del navegador o cambiar de equipo.'}</p>
        <div className="acciones">
          {!!libros?.length && <button className="b" onClick={() => respaldar(libros.map((l) => l.id), 'editorial.respaldo.json')}>Respaldar todo</button>}
          <button className="b" onClick={() => respaldo.current?.click()}>Recuperar respaldo</button>
          {!!libros?.length && <button className="b" onClick={() => crear(libroEjemplo())}>Abrir libro de ejemplo</button>}
        </div>
      </footer>
      <input ref={word} type="file" hidden accept=".docx" onChange={(e) => { const f = e.target.files?.[0]; if (f) traerWord(f); e.target.value = '' }} />
      <input ref={respaldo} type="file" hidden accept=".json,application/json" onChange={(e) => { const f = e.target.files?.[0]; if (f) traerRespaldo(f); e.target.value = '' }} />

      <dialog ref={nuevo} aria-labelledby="t-nuevo" onClose={() => setManuscrito(null)}>
        <h2 id="t-nuevo">{manuscrito ? '¿Qué tipo de libro es el manuscrito?' : '¿Qué vas a publicar?'}</h2>
        {manuscrito && <p>«{manuscrito.titulo}» trae {manuscrito.capitulos.length} {manuscrito.capitulos.length === 1 ? 'capítulo' : 'capítulos'}.</p>}
        <div className="plantillas">
          {(Object.keys(PLANTILLAS) as TipoLibro[]).map((t) => <button key={t} onClick={() => { nuevo.current?.close(); crear(crearLibro(t, manuscrito ? { estado: 'Recibido', ...manuscrito } : {})) }}><strong>{PLANTILLAS[t].nombre}</strong><span>{PLANTILLAS[t].detalle}</span></button>)}
        </div>
        <p>Si es la obra de otro autor, elige el tipo que corresponda y después completa sus datos y regalías en la pestaña Autor.</p>
        <form method="dialog"><button className="b">Cancelar</button></form>
      </dialog>
      <dialog ref={cuadernos} aria-labelledby="t-cuadernos" className="traer" onClose={() => setTrae(false)}>
        <h2 id="t-cuadernos">Traer de Cuadernos</h2>
        <p>Elige lo que será la base de un libro nuevo. Para sumar algo a un libro que ya existe, ábrelo y entra a Materiales.</p>
        {trae && <ListaMateriales tarea={traer} elegir={(m) => traer.hacer('Abriendo el material…', async (vigente) => {
          const x = await abrirMaterial(m)
          if (!vigente() || !cuadernos.current?.open) return
          setManuscrito({ titulo: x.titulo, subtitulo: x.subtitulo, capitulos: x.partes.map(aCapitulo), materiales: anotar([], x, x.partes), estado: 'En edición' })
          cuadernos.current.close(); nuevo.current?.showModal()
        })} />}
        <form method="dialog"><button className="b">Cancelar</button></form>
      </dialog>
      <dialog ref={confirma} aria-labelledby="t-borrar">
        <h2 id="t-borrar">¿Eliminar «{borrar?.titulo}»?</h2>
        <p>Se borra de tu biblioteca y no se puede deshacer. Si tienes dudas, descarga antes un respaldo.</p>
        <form method="dialog" className="acciones"><button className="b">Cancelar</button><button className="b peligro" onClick={() => borrar && intentar(async () => { await borrarLibro(borrar.id); await recargar() })}>Eliminar libro</button></form>
      </dialog>
    </main>
  )
}
