import { afterEach, describe, expect, it, vi } from 'vitest'
import { aDom } from '../src/compilar'
import { citar, comprobar, conCita, interpretar, leerAsientos, separarFicha, textoCita } from '../src/boveda'

// Nota inventada, con la misma forma que las de la bóveda.
const NOTA = `---
tipo: normativa
area: tributario
moc: "[[Mapa]]"
fuentes:
  - "Ley de Prueba: texto oficial, art. 1"
articulos: ["DS55 36", "DS55 37", "LIR 17", DL 825 27 bis]
estado: borrador
vigencia: "Verificada: dic-2026"
---
# Título de la nota
**Idea central:** ver [[Otra nota|otra cosa]] y [[Carpeta/Tercera]].

---
## Tabla de Contenidos
- [Uno](#uno)

## Reglas
| Tema | Art. |
|:--|:--:|
| Aumento | 36 |
| Rebaja | 37 |

### Detalle ⚠️
Lo dice el art. 17 N° 8 de la LIR y el **art. 8 letra c)** del DL 825.

> [!tip] Consejo
> Guardar los papeles.

> [!info] Actualizado 2026-12-01
> Bitácora interna.

\`\`\`text
------------- Asiento 1 -------------
Caja                          $ 1.190
    a Ventas                             $ 1.000
    a IVA Débito Fiscal                  $   190
Glosa: Venta al
contado.
-------------------------------------
\`\`\`

\`\`\`mermaid
graph TD; A-->B
\`\`\`

## Enlaces y Relaciones
- [[Mapa]]
`
const nota = () => interpretar({ id: '1', titulo: 'Nota', modificada: '2026-12-01T00:00:00Z' }, NOTA)

describe('lectura de notas de la bóveda', () => {
  it('lee la ficha', () => {
    const { ficha } = separarFicha(NOTA)
    expect(ficha.articulos).toEqual(['DS55 36', 'DS55 37', 'LIR 17', 'DL 825 27 bis'])
    expect(ficha.fuentes).toEqual(['Ley de Prueba: texto oficial, art. 1'])
    expect(nota()).toMatchObject({ estado: 'borrador', vigencia: 'Verificada: dic-2026', dudas: 1 })
  })
  it('separa secciones y deja fuera lo que es de uso interno', () => {
    const n = nota()
    expect(n.secciones.map((s) => s.titulo)).toEqual(['', 'Reglas', 'Detalle ⚠️'])
    expect(n.html).not.toMatch(/Bitácora|graph TD|\[\[|Mapa|Tabla de Contenidos|\[!/)
    expect(n.html).toContain('otra cosa y Tercera')
    expect(n.html.match(/Guardar los papeles/g)).toHaveLength(1)
    expect(aDom(n.html).querySelector('[data-recuadro=importante]')?.textContent).toContain('Consejo')
  })
  it('convierte los asientos escritos como texto', () => {
    const a = JSON.parse(aDom(nota().html).querySelector('[data-asiento]')!.getAttribute('data-asiento')!)
    expect(a.filas).toEqual([{ cuenta: 'Caja', debe: 1190, haber: 0 }, { cuenta: 'Ventas', debe: 0, haber: 1000 }, { cuenta: 'IVA Débito Fiscal', debe: 0, haber: 190 }])
    expect(a.glosa).toBe('Venta al contado.')
    expect(leerAsientos('IVA = Neto × 19%')).toBeNull()
  })
  it('no abre notas personales ni ejecuta código de la nota', () => {
    expect(() => interpretar({ id: '1', titulo: 'x', modificada: '' }, '---\narea: personal\n---\nhola')).toThrow('personal')
    expect(interpretar({ id: '1', titulo: 'x', modificada: '' }, '<img src=x onerror=alert(1)><script>1</script>hola').html).not.toMatch(/onerror|script|img/)
  })
})

describe('citas', () => {
  const cita = (html: string, articulos = ['DS55 36', 'DS55 37', 'DS55 38', 'LIR 17', 'DL 825 27', 'DL 825 27 bis']) => textoCita({ ...nota(), articulos }, html)
  it('cita solo lo que el texto nombra', () => {
    const [, reglas, detalle] = nota().secciones
    expect(textoCita(nota(), detalle.html)).toBe('Ley sobre Impuesto a la Renta, art. 17; Ley sobre Impuesto a las Ventas y Servicios (DL 825), art. 8')
    expect(textoCita(nota(), reglas.html)).toContain('DS 55, arts. 36 y 37')
    expect(cita('<p>El DL 825 fija la tasa.</p>')).toBe('')
    expect(cita('<p>Ver arts. 36 a 38.</p>')).toBe('DS 55, arts. 36, 37 y 38')
    expect(cita('<p>Ver art. 27 bis.</p>')).toBe('Ley sobre Impuesto a las Ventas y Servicios (DL 825), art. 27 bis')
  })
  it('no confunde artículos de leyes distintas', () => {
    expect(cita('<p>El art. 17 del Código Tributario.</p>')).toBe('Código Tributario, art. 17')
    expect(cita('<p>El art. 36 de la ley.</p>')).toBe('')
    expect(cita('<p>El art. 17.</p>', ['LIR 17', 'CT 17'])).toBe('')
  })
  it('escribe leyes y agrega la nota al pie', () => {
    expect(citar(['L21713 4', 'DFL 2 24 bis', 'Oficio 12 del SII'])).toBe('Ley 21.713, art. 4; DFL 2, art. 24 bis; Oficio 12 del SII')
    expect(aDom(conCita('<h2>A</h2><p>uno</p><ul><li><p>dos</p></li></ul>', 'LIR, art. 1')).querySelector('li p [data-nota]')?.getAttribute('data-nota')).toBe('LIR, art. 1.')
    expect(aDom(conCita('<table><tr><td>1</td></tr></table>', 'LIR, art. 1')).querySelectorAll('[data-nota]')).toHaveLength(1)
  })
})

describe('comprobar notas usadas', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('avisa si una nota cambió o ya no está', async () => {
    const callTool = async (_: string, tool: string, i: { query: string }) => {
      expect(tool).toBe('search_files')
      if (i.query.includes('MATRIZ')) return { payload: { files: [{ id: 'vieja', title: 'MATRIZ DE NOTAS', createdTime: '2026-06-05' }, { id: 'nueva', title: 'MATRIZ DE NOTAS', createdTime: '2026-06-17' }] } }
      expect(i.query).toContain("parentId = 'nueva'")
      const t = /title = '(.*)'$/.exec(i.query)![1].replace(/\\'/g, "'")
      return { payload: { files: t === 'Falta.md' ? [] : [{ id: '9', title: t, modifiedTime: t.startsWith("O'") ? '2026-12-20' : '2026-12-01' }] } }
    }
    vi.stubGlobal('claude', { use: async (n: string) => (n === 'mcp' ? { callTool } : null) })
    const f = (titulo: string) => ({ titulo, modificada: '2026-12-01', usada: 1, borrador: false })
    expect((await comprobar([f("O'Higgins"), f('Igual'), f('Falta')])).map((x) => x.cambio)).toEqual(['cambio', undefined, 'falta'])
  })
})
