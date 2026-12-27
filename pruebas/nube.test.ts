import { beforeEach, describe, expect, it } from 'vitest'
import type { Coleccion } from '../src/claude'
import { almacenNube } from '../src/datos'
import { libroEjemplo } from '../src/ejemplo'

const datos = new Map<string, string>()
const subidas: string[] = [], borradas: string[] = []
let escrituras = 0
const meta = { fromCache: false }
const coleccion = (p: string): Coleccion => ({
  limit: () => coleccion(p),
  get: async () => ({ metadata: meta, docs: [...datos.keys()].filter((k) => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map((k) => ({ id: k.slice(p.length + 1), exists: true, data: () => JSON.parse(datos.get(k)!), metadata: meta })) }),
  doc: (id) => ({
    get: async () => ({ id, exists: datos.has(`${p}/${id}`), data: () => (datos.has(`${p}/${id}`) ? JSON.parse(datos.get(`${p}/${id}`)!) : undefined), metadata: meta }),
    set: async (d) => { const t = JSON.stringify(d); if (new Blob([t]).size > 256 * 1024) throw { code: 'invalid_argument' }; escrituras++; datos.set(`${p}/${id}`, t) },
    delete: async () => { datos.delete(`${p}/${id}`) },
    collection: (q) => coleccion(`${p}/${id}/${q}`),
  }),
})
const assets = { upload: async () => { subidas.push('x'); return { id: `img${subidas.length}` } }, delete: async (id: string) => { borradas.push(id) } }
const abrir = () => almacenNube(coleccion('data/users/u'), assets)
const PNG = 'data:image/png;base64,iVBORw0KGgo='

describe('biblioteca en la cuenta de Claude', () => {
  beforeEach(() => { datos.clear(); subidas.length = borradas.length = escrituras = 0 })

  it('guarda y recupera un capítulo que no cabe en un documento', async () => {
    const l = libroEjemplo()
    l.capitulos[1].html = '<p>' + 'ñ"á '.repeat(120_000) + '</p>'
    await abrir().guardar(l)
    expect((await abrir().leer(l.id))!.capitulos).toEqual(l.capitulos)
  })
  it('al acortar un capítulo borra lo que sobra y solo escribe lo que cambió', async () => {
    const a = abrir(), l = libroEjemplo()
    l.capitulos[1].html = 'x'.repeat(120_000)
    await a.guardar(l)
    escrituras = 0
    const m = { ...l, modificado: l.modificado + 1, capitulos: l.capitulos.map((c, i) => (i === 1 ? { ...c, html: 'corto' } : c)) }
    await a.guardar(m)
    expect(escrituras).toBe(2)
    expect((await abrir().leer(l.id))!.capitulos[1].html).toBe('corto')
    expect([...datos.keys()].filter((k) => k.includes(l.capitulos[1].id))).toHaveLength(1)
  })
  it('sube cada imagen una vez y la borra solo cuando ningún libro la usa', async () => {
    const a = abrir(), l = libroEjemplo(), k = libroEjemplo()
    l.capitulos[0].html = k.capitulos[0].html = `<p><img src="${PNG}"><img src="${PNG}"></p>`
    await a.guardar(l); await a.guardar(k)
    expect(subidas).toHaveLength(1)
    expect((await a.leer(l.id))!.capitulos[0].html).toContain('src="/_blob/img1"')
    await a.borrar(l.id); expect(borradas).toEqual([])
    await a.borrar(k.id); expect(borradas).toEqual(['img1'])
    expect(datos.size).toBe(0)
  })
  it('no pisa cambios hechos en otro dispositivo', async () => {
    const a = abrir(), b = abrir(), l = libroEjemplo()
    await a.guardar(l)
    const enB = (await b.leer(l.id))!
    await b.guardar({ ...enB, titulo: 'Desde B', modificado: l.modificado + 5 })
    await expect(a.guardar({ ...l, titulo: 'Desde A', modificado: l.modificado + 9 })).rejects.toThrow(/otra ventana/)
    expect((await a.listar())[0].titulo).toBe('Desde B')
  })
  it('recuerda la lectura sin tocar el libro y la borra con él', async () => {
    const a = abrir(), l = libroEjemplo()
    await a.guardar(l)
    expect(await a.leerPunto(l.id)).toBeUndefined()
    await a.guardarPunto(l.id, { seccion: 'cap-x', avance: 0.5, modo: 'texto' })
    expect(await abrir().leerPunto(l.id)).toEqual({ seccion: 'cap-x', avance: 0.5, modo: 'texto' })
    expect(await a.listar()).toHaveLength(1)
    expect((await a.leer(l.id))!.modificado).toBe(l.modificado)
    await a.borrar(l.id)
    expect(datos.size).toBe(0)
  })
  it('no resucita un libro eliminado en otra ventana', async () => {
    const a = abrir(), b = abrir(), l = libroEjemplo()
    await a.guardar(l); await b.borrar(l.id)
    await expect(a.guardar({ ...l, modificado: l.modificado + 1 })).rejects.toThrow()
  })
})
