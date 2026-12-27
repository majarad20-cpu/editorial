export interface Fila { cuenta: string; debe: number; haber: number }
export interface DatosAsiento { fecha: string; glosa: string; filas: Fila[] }

export const asientoVacio = (): DatosAsiento => ({ fecha: '', glosa: '', filas: [{ cuenta: '', debe: 0, haber: 0 }, { cuenta: '', debe: 0, haber: 0 }] })

export function leerAsiento(json: string | null | undefined): DatosAsiento {
  try {
    const d = JSON.parse(json ?? '')
    return {
      fecha: String(d.fecha ?? ''), glosa: String(d.glosa ?? ''),
      filas: (Array.isArray(d.filas) ? d.filas : []).map((f: Partial<Fila>) => ({ cuenta: String(f.cuenta ?? ''), debe: Number(f.debe) || 0, haber: Number(f.haber) || 0 })),
    }
  } catch { return asientoVacio() }
}
export function totales(a: DatosAsiento) {
  const debe = a.filas.reduce((s, f) => s + f.debe, 0)
  const haber = a.filas.reduce((s, f) => s + f.haber, 0)
  return { debe, haber, cuadra: debe === haber && debe > 0 }
}
export const numero = (n: number) => (n ? new Intl.NumberFormat('es-CL').format(n) : '')

export function tablaAsiento(a: DatosAsiento, doc: Document): HTMLElement {
  const t = doc.createElement('table')
  t.className = 'asiento'
  const fila = (padre: Element, celdas: [string, string][], etiqueta = 'td') => {
    const tr = doc.createElement('tr')
    for (const [texto, clase] of celdas) {
      const c = doc.createElement(etiqueta)
      c.textContent = texto
      if (clase) c.className = clase
      tr.append(c)
    }
    padre.append(tr)
  }
  const cab = doc.createElement('thead'), cuerpo = doc.createElement('tbody')
  fila(cab, [[a.fecha || 'Cuenta', ''], ['Debe', 'num'], ['Haber', 'num']], 'th')
  for (const f of a.filas) fila(cuerpo, [[f.cuenta, f.haber && !f.debe ? 'al-haber' : ''], [numero(f.debe), 'num'], [numero(f.haber), 'num']])
  const s = totales(a)
  fila(cuerpo, [['Sumas iguales', ''], [numero(s.debe), 'num'], [numero(s.haber), 'num']])
  cuerpo.lastElementChild!.className = 'sumas'
  if (!s.cuadra) cuerpo.lastElementChild!.firstElementChild!.textContent = 'Sumas'
  t.append(cab, cuerpo)
  if (!a.glosa) return t
  const caja = doc.createElement('div')
  caja.className = 'caja-asiento'
  const g = doc.createElement('p')
  g.className = 'glosa'
  g.textContent = a.glosa
  caja.append(t, g)
  return caja
}
