import { describe, expect, it } from 'vitest'
import { buscar, plano, trozo } from '../src/buscar'
import { anotarAqui, hojaDe, masReciente, olvidarAqui, pliegos, puntoDe } from '../src/lectura'

const dom = (h: string) => { const d = document.createElement('div'); d.innerHTML = h; return d }
describe('búsqueda del lector', () => {
  it('ignora tildes y mayúsculas y cruza negritas', () => {
    const r = buscar([dom('<p>El <strong>créd</strong>ito fiscal. Crédito.</p>'), dom('<p>CREDITO</p>')], 'credito')
    expect(r.map((h) => [h.raiz, h.rango.toString()])).toEqual([[0, 'crédito'], [0, 'Crédito'], [1, 'CREDITO']])
  })
  it('no une dos párrafos, omite lo que se le pide y exige dos letras', () => {
    expect(buscar([dom('<p>uno</p><p>dos</p>')], 'unodos')).toHaveLength(0)
    expect(buscar([dom('<div class="folio">12</div><p>12</p>')], '12', '.folio')).toHaveLength(1)
    expect(buscar([dom('<p>aaa</p>')], 'a')).toHaveLength(0)
  })
  it('conserva el largo del texto y muestra el contexto', () => {
    for (const s of ['İstanbul ½ ﬁn 😀', 'ñandú\u00a0á']) expect(plano(s)).toHaveLength(s.length)
    expect(trozo(buscar([dom('<p>Antes del IVA después</p>')], 'iva')[0])).toEqual({ antes: 'Antes del ', texto: 'IVA', despues: ' después' })
  })
})
describe('hojas del lector', () => {
  it('retoma lo último leído, sea de este equipo o de la cuenta', () => {
    const p = (avance: number, cuando: number) => ({ seccion: 'a', avance, cuando })
    expect(masReciente('x', p(0.1, 5))?.avance).toBe(0.1)
    anotarAqui('x', p(0.2, 7))
    expect(masReciente('x', p(0.1, 5))?.avance).toBe(0.2)
    expect(masReciente('x', p(0.3, 9))?.avance).toBe(0.3)
    olvidarAqui('x')
    expect(masReciente('x')).toBeUndefined()
  })
  it('deja sola la portada y la primera página', () => {
    expect(pliegos(4, true)).toEqual([[0], [1], [2, 3], [4]])
    expect(pliegos(3, true)).toEqual([[0], [1], [2, 3]])
    expect(pliegos(2, false)).toEqual([[0], [1], [2]])
  })
  it('cada hoja vuelve a sí misma', () => {
    const s = ['', '', '', 'a', 'a', 'a', 'b', 'c', 'c', 'c', 'c', 'c', 'c', 'c']
    s.forEach((_, i) => expect(hojaDe(s, puntoDe(s, i))).toBe(i))
    expect(hojaDe(s, { seccion: 'a', avance: 1 })).toBe(5)
    expect(hojaDe(s, { seccion: 'no-existe', avance: 0.5 })).toBe(0)
  })
})
