import { createStore, del, get, set, values } from 'idb-keyval'
import { enClaude, explicar, usar, type Coleccion } from './claude'
import { olvidarAqui, type Lectura } from './lectura'
import { crearLibro } from './plantillas'
import { nuevoId, type Capitulo, type Libro } from './tipos'

/** Lo que muestra la biblioteca: el libro sin el texto de sus capítulos. */
export type Resumen = Omit<Libro, 'capitulos'>
type Ficha = Resumen & { capitulos: (Omit<Capitulo, 'html'> & { partes: number })[]; imagenes: string[] }
interface Almacen { nube: boolean; listar(): Promise<Resumen[]>; leer(id: string): Promise<Libro | undefined>; guardar(l: Libro): Promise<void>; borrar(id: string): Promise<void>; leerPunto(id: string): Promise<Lectura | undefined>; guardarPunto(id: string, p: Lectura): Promise<void> }

// ── Navegador ──────────────────────────────────────────────────────────────
function almacenLocal(): Almacen {
  const s = createStore('editorial', 'libros')
  const puntos = createStore('editorial-lectura', 'puntos')
  return {
    nube: false, listar: () => values<Libro>(s), leer: (id) => get<Libro>(id, s), guardar: (l) => set(l.id, l, s),
    borrar: async (id) => { await del(id, s); await del(id, puntos) },
    leerPunto: (id) => get<Lectura>(id, puntos), guardarPunto: (id, p) => set(id, p, puntos),
  }
}

// ── Cuenta de Claude ───────────────────────────────────────────────────────
const TROZO = 50_000 // caracteres; el tope de un documento es 256 KiB
const DATOS = /data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+/g
const BLOB = /\/_blob\/([\w-]+)/g

export function trocear(t: string): string[] {
  const r: string[] = []
  for (let i = 0; i < t.length || !r.length; i += TROZO) r.push(t.slice(i, i + TROZO))
  return r
}
export function aBlob(url: string): Blob {
  const [, tipo, b64] = /^data:([^;]+);base64,(.*)$/s.exec(url)!
  return new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: tipo })
}

export function almacenNube(raiz: Coleccion, assets: { upload(b: Blob): Promise<{ id: string }>; delete(id: string): Promise<unknown> } | null): Almacen {
  const escrito = new Map<string, string>() // capítulo → último html guardado
  const partes = new Map<string, number>()
  const base = new Map<string, number>() // libro → fecha de la versión que conocemos
  const subidas = new Map<string, Promise<string>>()

  /** Las imágenes van al almacén de archivos del artefacto; en el texto queda solo su dirección. */
  const subir = (url: string) => {
    if (!subidas.has(url)) {
      const p = assets!.upload(aBlob(url)).then((r) => `/_blob/${r.id}`)
      p.catch(() => subidas.delete(url))
      subidas.set(url, p)
    }
    return subidas.get(url)!
  }
  const externalizar = async (texto: string) => {
    if (!assets) return texto
    for (const u of new Set(texto.match(DATOS) ?? [])) texto = texto.replaceAll(u, await subir(u))
    return texto
  }
  const fichas = async () => {
    const r = await raiz.limit(1000).get()
    if (r.metadata.fromCache && !r.docs.length) throw { code: 'unavailable' }
    return r.docs.map((d) => structuredClone(d.data()) as unknown as Ficha).filter((f) => f?.id && Array.isArray(f.capitulos))
  }
  const clave = (l: string, c: string) => `${l}/${c}`
  const punto = (id: string) => raiz.doc(id).collection('lectura').doc('punto')

  return {
    nube: true,
    listar: fichas,
    async leer(id) {
      const doc = raiz.doc(id), foto = await doc.get()
      if (!foto.exists) { if (foto.metadata.fromCache) throw { code: 'unavailable' }; return undefined }
      const { imagenes: _, ...f } = structuredClone(foto.data()) as unknown as Ficha
      const textos = new Map((await doc.collection('textos').limit(1000).get()).docs.map((d) => [d.id, String(d.data()?.t ?? '')]))
      const capitulos = f.capitulos.map(({ partes: n, ...c }) => {
        const trozos = Array.from({ length: n }, (_, i) => textos.get(`${c.id}-${i}`))
        // Antes que mostrar un capítulo mutilado (y guardarlo así), es mejor detenerse.
        if (trozos.some((t) => t === undefined)) throw new Error('El libro no terminó de cargarse. Inténtalo de nuevo.')
        const html = trozos.join('')
        escrito.set(clave(id, c.id), html); partes.set(clave(id, c.id), n)
        return { ...c, html }
      })
      base.set(id, f.modificado)
      return { ...f, capitulos }
    },
    async guardar(l) {
      const doc = raiz.doc(l.id), previa = await doc.get(), ficha = previa.data() as unknown as Ficha | undefined
      const conocida = base.get(l.id)
      if (ficha ? conocida !== ficha.modificado : conocida !== undefined)
        throw new Error('Este libro cambió en otra ventana o dispositivo. Descarga un respaldo de esta versión y vuelve a abrirlo desde la biblioteca.')
      const textos = doc.collection('textos'), sobrantes: string[] = [], imagenes = new Set<string>()
      const capitulos: Ficha['capitulos'] = []
      for (const { html: original, ...c } of l.capitulos) {
        const html = await externalizar(original), k = clave(l.id, c.id), trozos = trocear(html), antes = partes.get(k) ?? 0
        for (const m of html.matchAll(BLOB)) imagenes.add(m[1])
        if (escrito.get(k) !== html) {
          const viejos = trocear(escrito.get(k) ?? '')
          for (const [i, t] of trozos.entries()) if (i >= antes || viejos[i] !== t) await textos.doc(`${c.id}-${i}`).set({ t })
          for (let i = trozos.length; i < antes; i++) sobrantes.push(`${c.id}-${i}`)
          escrito.set(k, html); partes.set(k, trozos.length)
        }
        capitulos.push({ ...c, partes: trozos.length })
      }
      for (const c of ficha?.capitulos ?? []) if (!l.capitulos.some((x) => x.id === c.id)) {
        for (let i = 0; i < c.partes; i++) sobrantes.push(`${c.id}-${i}`)
        escrito.delete(clave(l.id, c.id)); partes.delete(clave(l.id, c.id))
      }
      const portada = { ...l.portada, ...(l.portada.imagen ? { imagen: await externalizar(l.portada.imagen) } : {}) }
      for (const m of (portada.imagen ?? '').matchAll(BLOB)) imagenes.add(m[1])
      await doc.set(JSON.parse(JSON.stringify({ ...l, portada, capitulos, imagenes: [...imagenes] })))
      base.set(l.id, l.modificado)
      for (const s of sobrantes) await textos.doc(s).delete() // al final: un corte a medias no pierde texto
    },
    // Aparte del libro: leer no cuenta como editar ni choca con otra ventana abierta.
    async leerPunto(id) { return (await punto(id).get()).data() as unknown as Lectura | undefined },
    async guardarPunto(id, p) { await punto(id).set({ ...p }) },
    async borrar(id) {
      const todas = await fichas(), f = todas.find((x) => x.id === id)
      await raiz.doc(id).delete()
      await punto(id).delete()
      base.delete(id)
      for (const c of f?.capitulos ?? []) for (let i = 0; i < c.partes; i++) await raiz.doc(id).collection('textos').doc(`${c.id}-${i}`).delete()
      const enUso = new Set(todas.filter((x) => x.id !== id).flatMap((x) => x.imagenes ?? []))
      for (const i of f?.imagenes ?? []) if (assets && !enUso.has(i)) await assets.delete(i).catch(() => {})
      subidas.clear()
    },
  }
}

let elegido: Promise<Almacen> | undefined
export const almacen = () => (elegido ??= (async () => {
  if (!enClaude()) return almacenLocal()
  const [db, user, assets] = await Promise.all([usar('db'), usar('user'), usar('assets')])
  const id = await user?.id()
  return db && id ? almacenNube(db.collection(`data/users/${id}`), assets) : almacenLocal()
})())

let cola: Promise<unknown> = Promise.resolve()
/** Una escritura a la vez: dos guardados cruzados podrían dejar el libro a medias. */
const enCola = <T,>(f: () => Promise<T>): Promise<T> => {
  const p = cola.then(f).catch((e) => { throw new Error(explicar(e)) })
  cola = p.catch(() => {})
  return p
}
export const guardarLibro = (l: Libro) => enCola(async () => (await almacen()).guardar(l))
export const leerLibro = (id: string) => enCola(async () => (await almacen()).leer(id))
export const borrarLibro = (id: string) => enCola(async () => { await (await almacen()).borrar(id); olvidarAqui(id) })
export const leerPunto = (id: string) => enCola(async () => (await almacen()).leerPunto(id))
export const guardarPunto = (id: string, p: Lectura) => enCola(async () => (await almacen()).guardarPunto(id, p))
export const todosLosLibros = () => enCola(async () => (await (await almacen()).listar()).sort((a, b) => b.modificado - a.modificado))

/** Deja las imágenes dentro del libro, para exportarlo o respaldarlo sin depender del artefacto. */
export async function incrustar(l: Libro): Promise<Libro> {
  const texto = JSON.stringify([l.capitulos, l.portada])
  let r = texto
  for (const [u] of new Map([...texto.matchAll(BLOB)].map((m) => [m[0], 1]))) {
    const res = await fetch(u)
    if (!res.ok) throw new Error('No se pudo leer una de las imágenes del libro.')
    const b = await res.blob()
    const datos = await new Promise<string>((ok, mal) => { const f = new FileReader(); f.onload = () => ok(f.result as string); f.onerror = () => mal(new Error('No se pudo leer una de las imágenes del libro.')); f.readAsDataURL(b) })
    r = r.replaceAll(u, datos)
  }
  const [capitulos, portada] = JSON.parse(r)
  return { ...l, capitulos, portada }
}

/** Lee un respaldo y completa lo que falte. El libro entra siempre como copia nueva: nunca pisa otro. */
export function leerRespaldo(texto: string): Libro[] {
  const datos = JSON.parse(texto)
  const lista: unknown[] = Array.isArray(datos?.libros) ? datos.libros : []
  if (!lista.length) throw new Error('El archivo no contiene libros de esta app.')
  return lista.map((x) => {
    const l = x as Libro
    if (!l || typeof l.titulo !== 'string' || !Array.isArray(l.capitulos)) throw new Error('El respaldo está dañado o incompleto.')
    const tipo = ['tecnico', 'educativo', 'literatura'].includes(l.tipo) ? l.tipo : 'tecnico'
    const base = crearLibro(tipo)
    return {
      ...base, ...l, tipo, id: nuevoId(),
      diseno: { ...base.diseno, ...l.diseno }, portada: { ...base.portada, ...l.portada }, contrato: { ...base.contrato, ...l.contrato },
      fuentes: (Array.isArray(l.fuentes) ? l.fuentes : []).filter((f) => typeof f?.titulo === 'string' && typeof f.modificada === 'string'),
      capitulos: l.capitulos.map((c) => ({
        id: nuevoId(), titulo: String(c.titulo ?? ''), html: String(c.html ?? ''),
        zona: ['preliminar', 'cuerpo', 'final'].includes(c.zona) ? c.zona : 'cuerpo',
      })),
    }
  })
}
export const crearRespaldo = async (libros: Libro[]) =>
  new Blob([JSON.stringify({ app: 'editorial', version: 1, libros: await Promise.all(libros.map(incrustar)) })], { type: 'application/json' })

export async function descargar(contenido: Blob, nombre: string) {
  if (enClaude()) {
    const d = await usar('downloads')
    if (!d) throw new Error('Este visor no permite descargar archivos.')
    await d.save({ filename: nombre, data: contenido }).catch((e) => { throw new Error(explicar(e)) })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(contenido)
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000)
}
export const nombreArchivo = (titulo: string) =>
  titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'libro'
