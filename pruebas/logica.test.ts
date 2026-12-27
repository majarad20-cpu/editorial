import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { leerAsiento, totales } from '../src/asiento'
import { compilar, contarPalabras } from '../src/compilar'
import { crearRespaldo, leerRespaldo, nombreArchivo } from '../src/datos'
import { libroEjemplo } from '../src/ejemplo'
import { crearEpub } from '../src/epub'
import { armarInterior } from '../src/imprimir'
import { isbnValido, modulosEan13 } from '../src/isbn'
import { crearLibro } from '../src/plantillas'
import { liquidar } from '../src/regalias'
import { revisar } from '../src/revision'
import { convertirNotas, dividirEnCapitulos } from '../src/word'

describe('ISBN', () => {
  it('valida el dígito de control', () => {
    expect(isbnValido('978-3-16-148410-0')).toBe(true)
    expect(isbnValido('978-3-16-148410-1')).toBe(false)
    expect(isbnValido('123')).toBe(false)
  })
  it('codifica el EAN-13 de referencia', () => {
    // Generado con python-barcode, una implementación independiente
    expect(modulosEan13('4003994155486')).toBe('10100011010100111011110100010110010111001110101010110011010011101001110101110010010001010000101')
    expect(modulosEan13('9783161484100')).toHaveLength(95)
  })
})
describe('contabilidad y regalías', () => {
  it('detecta asientos descuadrados', () => {
    expect(totales(leerAsiento('{"filas":[{"debe":119,"haber":0},{"debe":0,"haber":119}]}')).cuadra).toBe(true)
    expect(totales(leerAsiento('{"filas":[{"debe":119,"haber":0},{"debe":0,"haber":100}]}')).cuadra).toBe(false)
    expect(totales(leerAsiento('no es json')).cuadra).toBe(false)
  })
  it('descuenta el anticipo sin saldo negativo', () => {
    const c = { externo: true, contacto: '', notas: '', porcentaje: 10, anticipo: 100000, ventas: [{ id: 'a', periodo: '', unidades: 50, base: 12000 }] }
    expect(liquidar(c)).toEqual({ unidades: 50, devengado: 60000, porPagar: 0, anticipoPendiente: 40000 })
    c.ventas.push({ id: 'b', periodo: '', unidades: 100, base: 12000 })
    expect(liquidar(c)).toMatchObject({ devengado: 180000, porPagar: 80000, anticipoPendiente: 0 })
  })
})
describe('compilar', () => {
  it('numera ejercicios y junta las soluciones al final', () => {
    const s = compilar(libroEjemplo())
    expect(s.map((x) => x.titulo)).toEqual(['Presentación', 'La partida doble', 'Una venta con IVA', 'Glosario', 'Solucionario'])
    expect(s[2].cuerpo.textContent).toContain('Ejercicio 2.1')
    expect(s[2].cuerpo.textContent).not.toContain('$297.500')
    expect(s[4].cuerpo.textContent).toMatch(/Ejercicio 1\.1.*Ejercicio 2\.1.*\$297\.500/s)
  })
  it('elimina código peligroso de textos importados', () => {
    const l = crearLibro('literatura')
    l.capitulos = [{ id: 'x', zona: 'cuerpo', titulo: '<b>T', html: '<p onclick="a()">Hola<script>mal()</script><img src=x onerror=mal()></p>' }]
    const div = document.createElement('div')
    div.append(armarInterior(l))
    expect(div.innerHTML).not.toMatch(/onclick|onerror|<script/)
    expect(div.querySelector('.apertura h1')!.textContent).toBe('<b>T')
  })
  it('cuenta palabras sin pegar párrafos', () => expect(contarPalabras('<p>uno dos</p><p>tres</p>')).toBe(3))
})
describe('revisión', () => {
  it('el libro de ejemplo no tiene problemas graves', () => expect(revisar(libroEjemplo()).filter((a) => a.grave)).toEqual([]))
  it('señala lo que falta', () => {
    const l = crearLibro('tecnico', { isbn: '978-0' })
    l.capitulos = [{ id: 'a', zona: 'cuerpo', titulo: 'Uno', html: `<div data-asiento='{"filas":[{"debe":5,"haber":0}]}'></div><div data-recuadro="ejercicio"><p>x</p></div>` }]
    const t = revisar(l).map((a) => a.texto).join(' ')
    expect(t).toMatch(/no cuadra/); expect(t).toMatch(/1 ejercicio sin/); expect(t).toMatch(/ISBN no es válido/)
  })
})
describe('respaldo y Word', () => {
  it('recupera como copia nueva', async () => {
    const l = libroEjemplo(), [r] = leerRespaldo(await (await crearRespaldo([l])).text())
    expect(r.id).not.toBe(l.id)
    expect(r.capitulos.map((c) => c.html)).toEqual(l.capitulos.map((c) => c.html))
    expect(() => leerRespaldo('{}')).toThrow()
  })
  it('divide por Título 1 y convierte notas al pie', () => {
    const h = convertirNotas('<h1>A</h1><p>Hola<sup><a href="#footnote-1" id="footnote-ref-1">[1]</a></sup></p><h1>B</h1><p>Fin</p><ol><li id="footnote-1"><p>La nota <a href="#footnote-ref-1">↑</a></p></li></ol>')
    const c = dividirEnCapitulos(h)
    expect(c.map((x) => x.titulo)).toEqual(['A', 'B'])
    expect(c[0].html).toContain('data-nota="La nota"')
    expect(c[1].html).toBe('<p>Fin</p>')
  })
  it('nombra archivos sin tildes', () => expect(nombreArchivo('¿Qué año, señor?')).toBe('que-ano-senor'))
})
describe('EPUB', () => {
  it('produce XHTML bien formado y mimetype primero', async () => {
    const l = libroEjemplo()
    l.titulo = 'Pérdidas & ganancias <2>'
    const zip = await JSZip.loadAsync(await crearEpub(l))
    expect(Object.keys(zip.files)[0]).toBe('mimetype')
    for (const n of Object.keys(zip.files).filter((n) => /\.(xhtml|opf|xml)$/.test(n))) {
      const d = new DOMParser().parseFromString(await zip.file(n)!.async('string'), 'application/xml')
      expect(d.querySelector('parsererror'), n).toBeNull()
    }
  })
})
describe('tablas', () => {
  const tabla = (...f: string[][]) => `<p>Así queda:</p><table><tbody>${f.map((r, i) => `<tr>${r.map((x) => (i ? `<td><p>${x}</p></td>` : `<th><p>${x}</p></th>`)).join('')}</tr>`).join('')}</tbody></table>`
  const ver = (h: string) => { const l = libroEjemplo(); l.capitulos = [{ id: 'a', zona: 'cuerpo', titulo: 'T', html: h }]; return compilar(l)[0].cuerpo }
  it('alinea las cifras y deja los códigos y los textos como están', () => {
    const c = ver(tabla(['Concepto', 'Código', 'Valor', 'Nota'], ['IVA', '89', '1.330.000', 'sí'], ['Tasa', '115', '−0,25 %', '2 días'], ['Vacío', '', '', '']))
    expect([...c.querySelectorAll('tr')].map((f) => [...f.children].map((x) => x.classList.contains('cifra')))).toEqual(Array(4).fill([false, false, true, false]))
    expect(c.querySelector('.junto')!.textContent).toContain('Así queda:Concepto')
  })
  it('mantiene juntos el subtítulo, la frase y la tabla, salvo si es larga', () => {
    const f = [['a', 'b'], ['c', 'd']]
    expect(ver('<h2>Sub</h2>' + tabla(...f)).querySelector('.junto')!.children.length).toBe(3)
    expect(ver(tabla(...Array(15).fill(['a', 'b']))).querySelector('.junto')).toBeNull()
  })
  it('no toca las tablas con celdas unidas', () => expect(ver('<table><tbody><tr><td colspan="2"><p>1.000</p></td></tr><tr><td><p>a</p></td><td><p>1.000</p></td></tr></tbody></table>').querySelector('.cifra')).toBeNull())
})

describe('estilo Creando Gestión', () => {
  const con = (h: string, d = {}) => { const l = libroEjemplo(); l.diseno = { ...l.diseno, ...d }; l.capitulos = [{ id: 'a', zona: 'cuerpo', titulo: 'T', html: h }]; return l }
  const r = (t: string, h: string) => `<div data-recuadro="${t}">${h}</div>`
  it('lleva la cinta al título y la quita del texto', async () => {
    const h = r('bajada', '<p>En fácil</p>') + '<p>Uno.</p>', s = compilar(con(h))[0]
    expect(s.bajada!.textContent).toBe('En fácil')
    expect(s.cuerpo.textContent).toBe('Uno.')
    const zip = await JSZip.loadAsync(await crearEpub(con(h, { estilo: 'cinta' })))
    const textos = await Promise.all(zip.file(/\.xhtml$/).map((f) => f.async('string')))
    expect(textos.filter((t) => t.includes('class="bajada"')).length).toBe(1)
  })
  it('pone lado a lado lo incorrecto y lo correcto', () => {
    const c = compilar(con(r('incorrecto', '<p>x</p>') + r('correcto', '<p>y</p>')))[0].cuerpo.querySelector('.comparacion')!
    expect([...c.children].map((e) => e.querySelector('.rotulo')!.textContent)).toEqual(['Así no', 'Así sí'])
  })
  it('reconoce totales, grupos y pies de figura', () => {
    const f = (...c: string[]) => `<tr>${c.map((x) => `<td><p>${x}</p></td>`).join('')}</tr>`
    const c = compilar(con(`<table><tbody>${f('Ventas', '')}${f('a', '1')}${f('<strong>Total</strong>', '<strong>1</strong>')}</tbody></table><img src="data:image/png;base64,AA=="><p>Figura 1. Algo.</p>`))[0].cuerpo
    expect([...c.querySelectorAll('tr')].map((x) => x.className)).toEqual(['grupo', '', 'total'])
    expect(c.querySelector('.figura > .pie-figura')!.textContent).toBe('Figura 1. Algo.')
  })
})
