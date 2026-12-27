import DOMPurify from 'dompurify'
import { leerAsiento, tablaAsiento } from './asiento'
import type { Libro } from './tipos'

export const RECUADROS = {
  ejemplo: 'Ejemplo', importante: 'Importante', definicion: 'Definición', 'base-legal': 'Base legal', ejercicio: 'Ejercicio', solucion: 'Solución',
} as const
export type TipoRecuadro = keyof typeof RECUADROS

export interface Seccion { id: string; clase: 'preliminar' | 'cuerpo' | 'final'; numero?: number; titulo: string; cuerpo: HTMLElement; enIndice: boolean }

/** El HTML puede venir de un respaldo o de un Word ajeno: se limpia siempre antes de usarlo. */
export function aDom(html: string): HTMLElement {
  const doc = document.implementation.createHTMLDocument('')
  const div = doc.createElement('div')
  div.innerHTML = DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'video', 'audio'], FORBID_ATTR: ['style'] })
  return div
}

const vacio = (el: Element) => !el.textContent?.trim() && !el.querySelector('img,[data-asiento],hr,[data-nota]')

/** Convierte los capítulos guardados en secciones listas para PDF o EPUB. */
export function compilar(libro: Libro): Seccion[] {
  const secciones: Seccion[] = []
  const soluciones: { rotulo: string; contenido: Element }[] = []
  let n = 0, asientoN = 0
  const zonas = ['preliminar', 'cuerpo', 'final'] as const
  for (const cap of zonas.flatMap((z) => libro.capitulos.filter((c) => c.zona === z))) {
    const cuerpo = aDom(cap.html)
    const doc = cuerpo.ownerDocument
    if (cap.zona !== 'cuerpo' && vacio(cuerpo)) continue // preliminares y finales sin escribir no se imprimen
    const num = cap.zona === 'cuerpo' ? ++n : undefined

    cuerpo.querySelectorAll('[data-asiento]').forEach((el) => {
      asientoN++
      const datos = leerAsiento(el.getAttribute('data-asiento'))
      const caja = doc.createElement('div')
      caja.className = 'asiento-numerado'
      const rot = doc.createElement('p')
      rot.className = 'rotulo-asiento'
      rot.textContent = `Asiento ${asientoN}`
      caja.append(rot, tablaAsiento(datos, doc))
      el.replaceWith(caja)
    })

    let ejercicio = 0
    cuerpo.querySelectorAll<HTMLElement>('[data-recuadro]').forEach((el) => {
      const tipo = (el.dataset.recuadro ?? 'ejemplo') as TipoRecuadro
      let rotulo: string = RECUADROS[tipo] ?? 'Nota'
      if (tipo === 'ejercicio') rotulo += ` ${num ? num + '.' : ''}${++ejercicio}`
      if (tipo === 'solucion') {
        const ref = `${num ? num + '.' : ''}${Math.max(1, ejercicio)}`
        if (libro.diseno.solucionario) {
          soluciones.push({ rotulo: `Ejercicio ${ref}`, contenido: el })
          el.remove()
          return
        }
        rotulo += ` ${ref}`
      }
      el.className = `recuadro ${tipo}`
      const r = doc.createElement('p')
      r.className = 'rotulo'
      r.textContent = rotulo
      el.prepend(r)
    })

    // Los párrafos vacíos al final producirían páginas en blanco.
    while (cuerpo.lastElementChild?.tagName === 'P' && vacio(cuerpo.lastElementChild)) cuerpo.lastElementChild.remove()
    const sinTitulo = !cap.titulo.trim()
    secciones.push({ id: `cap-${cap.id}`, clase: cap.zona, numero: num, titulo: cap.titulo.trim(), cuerpo, enIndice: !sinTitulo && cap.titulo.trim() !== 'Dedicatoria' })
  }
  if (soluciones.length) {
    const cuerpo = aDom('')
    for (const s of soluciones) {
      const d = cuerpo.ownerDocument.createElement('div')
      d.className = 'respuesta'
      const h = cuerpo.ownerDocument.createElement('h3')
      h.textContent = s.rotulo
      d.append(h, ...cuerpo.ownerDocument.adoptNode(s.contenido).childNodes)
      cuerpo.append(d)
    }
    secciones.push({ id: 'solucionario', clase: 'final', titulo: 'Solucionario', cuerpo, enIndice: true })
  }
  return secciones
}

export const textoLegal = (l: Libro): string[] =>
  [
    [l.titulo, l.subtitulo].filter(Boolean).join('. '),
    l.autor && `© ${l.anio} ${l.autor}`,
    [l.sello, l.ciudad].filter(Boolean).join(', '),
    [l.edicion, l.anio].filter(Boolean).join(', '),
    l.isbn && `ISBN ${l.isbn}`,
    ...l.creditos.split('\n'),
    'Todos los derechos reservados. Queda prohibida la reproducción total o parcial de esta obra sin autorización previa y por escrito de sus titulares.',
  ].map((s) => (s || '').trim()).filter(Boolean)

export const contarPalabras = (html: string) => {
  const t = new DOMParser().parseFromString(html.replace(/<\/(p|h\d|li|td|th|div)>/g, ' $&'), 'text/html').body.textContent ?? ''
  return t.trim() ? t.trim().split(/\s+/).length : 0
}
