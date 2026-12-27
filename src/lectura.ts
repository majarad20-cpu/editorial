/** Dónde va la lectura: la sección y qué parte de ella se ha leído (de 0 a 1). Sirve igual para páginas y para texto. */
export interface Punto { seccion: string; avance: number }
export type Modo = 'paginas' | 'texto'
export interface Lectura extends Punto { modo?: Modo; letra?: number; cuando?: number }

/** Copia inmediata en el equipo: si se cierra de golpe, el guardado en la cuenta no alcanza a salir. */
const clave = (id: string) => `editorial-lectura-${id}`
export const anotarAqui = (id: string, p: Lectura) => { try { localStorage.setItem(clave(id), JSON.stringify(p)) } catch { /* sin almacenamiento local */ } }
export const olvidarAqui = (id: string) => { try { localStorage.removeItem(clave(id)) } catch { /* sin almacenamiento local */ } }
/** Entre lo guardado en la cuenta y lo de este equipo, vale lo último que se leyó. */
export function masReciente(id: string, cuenta?: Lectura): Lectura | undefined {
  let aqui: Lectura | null = null
  try { aqui = JSON.parse(localStorage.getItem(clave(id)) ?? 'null') } catch { /* sin almacenamiento local */ }
  return aqui && typeof aqui.seccion === 'string' && typeof aqui.avance === 'number' && (aqui.cuando ?? 0) > (cuenta?.cuando ?? 0) ? aqui : cuenta
}

/** Lo que se ve a la vez: la portada sola y después de a una o de a dos páginas, con las pares a la izquierda. */
export function pliegos(total: number, dobles: boolean): number[][] {
  const r = [[0]] // 0 es la portada; las páginas del interior van de 1 a total
  if (!dobles) { for (let i = 1; i <= total; i++) r.push([i]); return r }
  if (total) r.push([1])
  for (let i = 2; i <= total; i += 2) r.push(i < total ? [i, i + 1] : [i])
  return r
}
/** `secciones[i]` es la sección de la hoja i. La portada y las páginas iniciales no tienen: ''. */
export const puntoDe = (secciones: string[], hoja: number): Punto => {
  const s = secciones[hoja] ?? '', ini = secciones.indexOf(s), n = secciones.lastIndexOf(s) - ini + 1
  return { seccion: s, avance: (hoja - ini) / n }
}
export const hojaDe = (secciones: string[], p: Punto): number => {
  const ini = secciones.indexOf(p.seccion)
  if (ini < 0) return 0
  const n = secciones.lastIndexOf(p.seccion) - ini + 1
  return ini + Math.min(n - 1, Math.max(0, Math.floor(p.avance * n + 1e-6)))
}
