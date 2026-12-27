import { createStore, del, get, set, values } from 'idb-keyval'
import { crearLibro } from './plantillas'
import { nuevoId, type Libro } from './tipos'

const almacen = createStore('editorial', 'libros')
export const guardarLibro = (l: Libro) => set(l.id, l, almacen)
export const leerLibro = (id: string) => get<Libro>(id, almacen)
export const borrarLibro = (id: string) => del(id, almacen)
export const todosLosLibros = async () => (await values<Libro>(almacen)).sort((a, b) => b.modificado - a.modificado)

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
      capitulos: l.capitulos.map((c) => ({
        id: nuevoId(), titulo: String(c.titulo ?? ''), html: String(c.html ?? ''),
        zona: ['preliminar', 'cuerpo', 'final'].includes(c.zona) ? c.zona : 'cuerpo',
      })),
    }
  })
}
export const crearRespaldo = (libros: Libro[]) => JSON.stringify({ app: 'editorial', version: 1, libros })

export function descargar(contenido: Blob, nombre: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(contenido)
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000)
}
export const nombreArchivo = (titulo: string) =>
  titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'libro'
