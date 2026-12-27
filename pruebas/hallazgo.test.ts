import { afterEach, describe, expect, it, vi } from 'vitest'
import { aMarkdown, comoNota, enviarHallazgo } from '../src/hallazgo'
import { crearLibro } from '../src/plantillas'

describe('notas para Enfoque', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })
  it('pasa el texto del libro a Markdown', () => {
    expect(aMarkdown('<h2>Regla</h2><p>El <strong>art. 31 </strong>de la <em>LIR</em><span data-nota="DL 824."></span>.</p>')).toBe('## Regla\n\nEl **art. 31** de la *LIR*[^1].\n\n[^1]: DL 824.')
    expect(aMarkdown('<ol><li><p>uno</p><ul><li><p>a</p></li></ul></li><li><p>dos</p></li></ol>')).toBe('1. uno\n   - a\n2. dos')
    expect(aMarkdown('<blockquote><p>cita</p><p>más</p></blockquote>')).toBe('> cita\n>\n> más')
    expect(aMarkdown('<div data-recuadro="ejemplo"><p>x</p></div>')).toMatch(/^> \[!note\] .+\n> x$/)
    expect(aMarkdown('<table><tr><th><p>A</p></th><th><p>B</p></th></tr><tr><td><p>1|2</p></td><td></td></tr></table>')).toBe('| A | B |\n| --- | --- |\n| 1\\|2 |  |')
    expect(aMarkdown('texto suelto <b>sin</b> párrafo')).toBe('texto suelto **sin** párrafo')
    expect(aMarkdown('<p>[[enlace]] y 5 * 3</p>')).toBe('\\[\\[enlace\\]\\] y 5 \\* 3')
  })
  it('incluye los asientos contables como tabla', () => {
    const a = JSON.stringify({ fecha: '1', glosa: 'Venta', filas: [{ cuenta: 'Caja', debe: 1000, haber: 0 }, { cuenta: 'Ventas', debe: 0, haber: 1000 }] })
    const d = document.createElement('div'); d.setAttribute('data-asiento', a)
    const t = aMarkdown(d.outerHTML)
    expect(t).toMatch(/\| Caja \| 1\.000 \|/)
    expect(t).toMatch(/Ventas/)
  })
  it('dice de dónde viene y queda en borrador', () => {
    const t = comoNota({ titulo: ' Uso  "real" ', idea: 'Idea.', html: '<p>Hola</p>' }, { titulo: 'Guía "X"', autor: 'Ana' }, 'Uno', new Date(2026, 11, 27))
    expect(t).toBe('---\norigen: "Editorial, libro «Guía \'X\'», capítulo «Uno»"\nfuentes:\n  - "Ana, libro «Guía \'X\'», capítulo «Uno»"\nestado: borrador\ncreada: 2026-12-27\n---\n# Uso "real"\n\nIdea.\n\n## Texto del libro\n\nHola\n')
  })
  it('crea la carpeta una sola vez y nunca repite una escritura que falló', async () => {
    const pedidos: [string, Record<string, string>][] = []
    let falla = false
    vi.stubGlobal('claude', { use: async () => ({ callTool: async (_: string, t: string, i: Record<string, string>) => {
      pedidos.push([t, i])
      if (falla && t === 'create_file') throw { code: 'server_unavailable', retryable: true, retryAfterMs: 1 }
      return { payload: t === 'create_file' ? { id: 'n' + pedidos.length } : { files: [] } }
    } }) })
    const l = crearLibro('literatura'), h = { titulo: 'T', idea: 'i', html: '' }
    await enviarHallazgo(h, l, ''); await enviarHallazgo(h, l, '')
    expect(pedidos.map((p) => p[1].title ?? p[0])).toEqual(['search_files', 'Notas para Enfoque - por revisar', 'T · Editorial.md', 'T · Editorial.md'])
    falla = true
    const antes = pedidos.length
    await expect(enviarHallazgo(h, l, '')).rejects.toThrow(/no respondió/)
    expect(pedidos.length - antes).toBe(1)
  })
})
