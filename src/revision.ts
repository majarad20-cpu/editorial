import { leerAsiento, totales } from './asiento'
import { aDom } from './compilar'
import { dudasEn } from './boveda'
import { isbnValido } from './isbn'
import type { Libro } from './tipos'

export interface Aviso { grave: boolean; texto: string; capitulo?: string; ir?: 'ficha' | 'portada' | 'autor' }

export function revisar(l: Libro): Aviso[] {
  const a: Aviso[] = []
  if (!l.titulo.trim() || l.titulo === 'Libro sin título') a.push({ grave: true, texto: 'El libro no tiene título.', ir: 'ficha' })
  if (!l.autor.trim()) a.push({ grave: true, texto: 'Falta el nombre del autor.', ir: 'ficha' })
  if (l.isbn.trim() && !isbnValido(l.isbn)) a.push({ grave: true, texto: 'El ISBN no es válido: revisa los dígitos.', ir: 'ficha' })
  if (!l.isbn.trim()) a.push({ grave: false, texto: 'El libro aún no tiene ISBN. La tapa saldrá sin código de barras.', ir: 'ficha' })
  if (!l.contraportada.trim()) a.push({ grave: false, texto: 'El texto de contraportada está vacío.', ir: 'ficha' })
  if (l.portada.composicion === 'imagen' && !l.portada.imagen) a.push({ grave: true, texto: 'La portada con imagen no tiene imagen.', ir: 'portada' })
  if (!l.capitulos.some((c) => c.zona === 'cuerpo')) a.push({ grave: true, texto: 'El libro no tiene capítulos.' })
  for (const c of l.capitulos) {
    const d = aDom(c.html), nombre = c.titulo.trim() || 'Sin título', con = { capitulo: c.id }
    if (c.zona === 'cuerpo' && !d.textContent?.trim() && !d.querySelector('img,[data-asiento]')) a.push({ grave: true, texto: `«${nombre}» está vacío.`, ...con })
    if (c.zona === 'cuerpo' && !c.titulo.trim()) a.push({ grave: false, texto: 'Hay un capítulo sin título: no aparecerá en el índice.', ...con })
    d.querySelectorAll('[data-asiento]').forEach((el) => {
      const as = leerAsiento(el.getAttribute('data-asiento')), t = totales(as)
      if (!t.cuadra) a.push({ grave: true, texto: `En «${nombre}» hay un asiento que no cuadra${as.glosa ? ` («${as.glosa}»)` : ''}.`, ...con })
    })
    const dudas = dudasEn(c.html)
    if (dudas) a.push({ grave: true, texto: `En «${nombre}» hay ${dudas} ${dudas === 1 ? 'punto' : 'puntos'} por verificar (⚠️ o [VERIFICAR]).`, ...con })
    let pendiente = false, sin = 0
    d.querySelectorAll<HTMLElement>('[data-recuadro]').forEach((el) => {
      if (el.dataset.recuadro === 'ejercicio') { if (pendiente) sin++; pendiente = true }
      if (el.dataset.recuadro === 'solucion') pendiente = false
    })
    if (pendiente) sin++
    if (sin) a.push({ grave: false, texto: `En «${nombre}» hay ${sin} ${sin === 1 ? 'ejercicio' : 'ejercicios'} sin solución.`, ...con })
  }
  for (const f of l.fuentes ?? []) {
    if (f.cambio === 'cambio') a.push({ grave: true, texto: `La nota «${f.titulo}» cambió en la bóveda después de usarla.` })
    if (f.cambio === 'falta') a.push({ grave: false, texto: `La nota «${f.titulo}» ya no está en la bóveda con ese título.` })
    if (f.borrador) a.push({ grave: false, texto: `La nota «${f.titulo}» estaba en borrador cuando la usaste.` })
  }
  for (const m of l.materiales ?? []) {
    if (m.cambio === 'cambio') a.push({ grave: true, texto: `Cuadernos envió una versión más nueva de «${m.titulo}» después de usarlo.` })
    if (!m.revisado) a.push({ grave: true, texto: `«${m.titulo}» no estaba revisado en Cuadernos cuando lo usaste. Comprueba sus datos y márcalo como revisado en Escribir, Materiales.` })
  }
  return a.sort((x, y) => Number(y.grave) - Number(x.grave))
}
