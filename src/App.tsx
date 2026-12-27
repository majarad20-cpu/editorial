import { createElement, useCallback, useEffect, useRef, useState } from 'react'
import { BotonApps } from './BotonApps'
import { guardarLibro, leerLibro } from './datos'
import type { Libro } from './tipos'
import { Autor } from './vistas/Autor'
import { Biblioteca } from './vistas/Biblioteca'
import { DisenoVista } from './vistas/Diseno'
import { Escribir } from './vistas/Escribir'
import { Lector } from './vistas/Lector'
import { Ficha } from './vistas/Ficha'
import { PortadaVista } from './vistas/Portada'
import { Publicar } from './vistas/Publicar'

const PESTANAS = { escribir: 'Escribir', diseno: 'Diseño', portada: 'Portada', ficha: 'Ficha', autor: 'Autor', publicar: 'Publicar' } as const
export type Pestana = keyof typeof PESTANAS
export interface PropsVista { libro: Libro; cambiar: (c: (l: Libro) => Libro) => void; avisar: (m: string) => void; guardarYa: () => Promise<void> }

const leerRuta = () => {
  // El visor de artefactos solo admite anclas simples, sin barras.
  const [, id = '', p = ''] = /^#libro-(\w+)-(\w+)$/.exec(location.hash) ?? []
  return { id, leer: p === 'leer', pestana: (p in PESTANAS ? p : 'escribir') as Pestana }
}
export const ruta = (id: string, p: Pestana | 'leer' = 'escribir') => `#libro-${id}-${p}`
export const irA = (id: string, p: Pestana = 'escribir') => { location.hash = ruta(id, p) }

export function App() {
  const [donde, setRuta] = useState(leerRuta)
  const [mensaje, setMensaje] = useState('')
  useEffect(() => { const f = () => setRuta(leerRuta()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { if (!mensaje) return; const t = setTimeout(() => setMensaje(''), 7000); return () => clearTimeout(t) }, [mensaje])
  return (
    <>
      {donde.id && donde.leer ? <Lector key={`leer-${donde.id}`} id={donde.id} avisar={setMensaje} /> : donde.id ? <Mesa key={donde.id} id={donde.id} pestana={donde.pestana} avisar={setMensaje} /> : <Biblioteca avisar={setMensaje} />}
      <div className="aviso-flotante" role="status">{mensaje && <p>{mensaje} <button className="b-texto" onClick={() => setMensaje('')}>Cerrar</button></p>}</div>
    </>
  )
}

function Mesa({ id, pestana, avisar }: { id: string; pestana: Pestana; avisar: (m: string) => void }) {
  const [libro, setLibro] = useState<Libro | null | undefined>()
  const [estado, setEstado] = useState<'guardado' | 'guardando' | 'error'>('guardado')
  const [fallo, setFallo] = useState('')
  const pendiente = useRef<Libro | null>(null)
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)

  const guardarYa = useCallback(async () => {
    clearTimeout(reloj.current)
    const l = pendiente.current
    if (!l) return
    try {
      await guardarLibro(l)
      if (pendiente.current === l) { pendiente.current = null; setEstado('guardado') }
    } catch (e) { setEstado('error'); throw e }
  }, [])

  useEffect(() => { leerLibro(id).then((l) => setLibro(l ?? null), (e) => setFallo(e.message)) }, [id])
  useEffect(() => {
    const salir = () => { guardarYa().catch(() => {}) }
    const cerrar = (e: BeforeUnloadEvent) => { if (pendiente.current) { salir(); e.preventDefault() } }
    document.addEventListener('visibilitychange', salir)
    addEventListener('beforeunload', cerrar)
    return () => { document.removeEventListener('visibilitychange', salir); removeEventListener('beforeunload', cerrar); salir() }
  }, [guardarYa])

  const cambiar = useCallback((c: (l: Libro) => Libro) => {
    setLibro((l) => {
      if (!l) return l
      const n = { ...c(l), modificado: Date.now() }
      pendiente.current = n
      return n
    })
    setEstado('guardando')
    clearTimeout(reloj.current)
    reloj.current = setTimeout(() => { guardarYa().catch((e) => avisar(e.message)) }, 1200)
  }, [guardarYa, avisar])

  if (fallo) return <div className="cargando"><p>{fallo}</p><a className="b" href="#biblioteca">Volver a la biblioteca</a></div>
  if (libro === undefined) return <p className="cargando">Abriendo el libro…</p>
  if (libro === null) return <div className="cargando"><p>Este libro no está en tu biblioteca.</p><a className="b" href="#biblioteca">Volver a la biblioteca</a></div>
  const Vista = { escribir: Escribir, diseno: DisenoVista, portada: PortadaVista, ficha: Ficha, autor: Autor, publicar: Publicar }[pestana]
  return (
    <div className="mesa">
      <header className="cabecera">
        <div className="acciones"><BotonApps /><a href="#biblioteca" className="volver">Biblioteca</a><a href={ruta(id, 'leer')} className="volver">Leer</a></div>
        <h1>{libro.titulo}</h1>
        <span className={`guardado ${estado}`} role="status">{{ guardado: 'Guardado', guardando: 'Guardando…', error: 'Sin guardar' }[estado]}</span>
        {createElement('claude-share')}
        <nav aria-label="Secciones del libro">
          {(Object.keys(PESTANAS) as Pestana[]).map((p) => <a key={p} href={ruta(id, p)} aria-current={p === pestana ? 'page' : undefined}>{PESTANAS[p]}</a>)}
        </nav>
      </header>
      <Vista libro={libro} cambiar={cambiar} avisar={avisar} guardarYa={guardarYa} />
    </div>
  )
}
