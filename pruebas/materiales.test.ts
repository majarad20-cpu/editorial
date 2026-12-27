import { afterEach, describe, expect, it, vi } from 'vitest'
import { aDom } from '../src/compilar'
import { anotar, comoSeccion, comprobarMateriales, leerMaterial, listarMateriales, type MaterialLista } from '../src/materiales'
import { crearLibro } from '../src/plantillas'
import { revisar } from '../src/revision'

const m: MaterialLista = { id: '1', archivo: 'Guía · Libro', titulo: 'Guía', tipo: 'Libro', modificada: '2026-12-01' }
const archivo = (cuerpo: string, ficha: object = {}) => `<!doctype html><html><head><meta name="cuadernos-editorial" content="${JSON.stringify({ v: 1, clase: 'publicacion', tipo: 'Libro', titulo: 'Guía «A»', revisado: false, ...ficha }).replace(/"/g, '&quot;')}"></head><body>${cuerpo}</body></html>`
const CUERPO = `<h1 data-revisado="ok">Uno</h1><p>Hola<span data-nota="Fuente: X."></span></p><h2>Parte</h2><div data-recuadro="ejercicio"><p>1</p></div>
<h1 data-revisado="no">Dos</h1><p onclick="x()">texto</p><img src="https://malo.cl/x.png"><img src="data:image/png;base64,AAAA"><script>1</script><h1 data-zona="final">Fuentes</h1><ul><li><p>X</p></li></ul><h1>Vacío</h1>`

describe('materiales de Cuadernos', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('separa capítulos y limpia lo que no corresponde', () => {
    const x = leerMaterial(m, archivo(CUERPO))
    expect(x.partes.map((p) => [p.titulo, p.zona, p.revisado])).toEqual([['Uno', 'cuerpo', true], ['Dos', 'cuerpo', false], ['Fuentes', 'final', true]])
    expect(x.titulo).toBe('Guía «A»')
    expect(x.partes[0].html).toMatch(/data-nota="Fuente: X\."/)
    expect(x.partes[0].html).toMatch(/data-recuadro="ejercicio"/)
    expect(x.partes[1].html).not.toMatch(/onclick|malo|script/)
    expect(x.partes[1].html).toContain('data:image/png')
  })
  it('rechaza archivos que no son de Cuadernos o vienen vacíos', () => {
    expect(() => leerMaterial(m, '<h1>a</h1><p>b</p>')).toThrow('no lo envió Cuadernos')
    expect(() => leerMaterial(m, archivo('<h1>a</h1>'))).toThrow('no tiene contenido')
  })
  it('baja los títulos al insertar dentro de un capítulo', () => {
    const d = aDom(comoSeccion(leerMaterial(m, archivo(CUERPO)).partes[0]))
    expect([...d.querySelectorAll('h2,h3')].map((h) => h.tagName + h.textContent)).toEqual(['H2Uno', 'H3Parte'])
  })
  it('recuerda lo usado sin revisar y avisa antes de publicar', () => {
    const x = leerMaterial(m, archivo(CUERPO))
    let u = anotar([], x, [x.partes[0]])
    expect(u[0].revisado).toBe(true)
    u = anotar(anotar(u, x, [x.partes[1]]), x, [x.partes[0]])
    expect(u).toHaveLength(1)
    expect(u[0].revisado).toBe(false)
    expect(revisar(crearLibro('tecnico', { materiales: u })).some((a) => a.grave && a.texto.includes('no estaba revisado'))).toBe(true)
  })
  it('lista desde la carpeta más nueva y nota las versiones nuevas', async () => {
    const callTool = async (_: string, _t: string, i: { query: string }) => {
      if (i.query.startsWith('title')) return { payload: { files: [{ id: 'a', title: 'Cuadernos - materiales para Editorial', createdTime: '1' }, { id: 'b', title: 'Cuadernos - materiales para Editorial', createdTime: '2' }] } }
      expect(i.query).toBe("parentId = 'b'")
      return { payload: { files: [{ id: '7', title: 'Renta · básica · Cuestionario.html', modifiedTime: '2026-12-20' }, { id: '8', title: 'otro.pdf' }] } }
    }
    vi.stubGlobal('claude', { use: async (n: string) => (n === 'mcp' ? { callTool } : null) })
    expect((await listarMateriales()).lista).toEqual([{ id: '7', archivo: 'Renta · básica · Cuestionario', titulo: 'Renta · básica', tipo: 'Cuestionario', modificada: '2026-12-20' }])
    const u = (archivo: string, modificada: string) => ({ archivo, titulo: archivo, modificada, usado: 1, revisado: true })
    expect((await comprobarMateriales([u('Renta · básica · Cuestionario', '2026-12-01'), u('No está', '1')])).map((x) => x.cambio)).toEqual(['cambio', 'falta'])
  })
})
