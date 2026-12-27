import DOMPurify from 'dompurify'
import { leerAsiento, tablaAsiento } from './asiento'
import type { Libro } from './tipos'

export const RECUADROS = {
  ejemplo: 'Ejemplo', importante: 'Importante', definicion: 'Definición', 'base-legal': 'Base legal', ejercicio: 'Ejercicio', solucion: 'Solución',
  aprende: 'En este capítulo', resumen: 'En resumen', incorrecto: 'Así no', correcto: 'Así sí', bajada: 'Cinta del título',
} as const
export type TipoRecuadro = keyof typeof RECUADROS

export interface Seccion { id: string; clase: 'preliminar' | 'cuerpo' | 'final'; numero?: number; titulo: string; bajada?: HTMLElement; cuerpo: HTMLElement; enIndice: boolean }

/** El HTML puede venir de un respaldo o de un Word ajeno: se limpia siempre antes de usarlo. */
export function aDom(html: string): HTMLElement {
  const doc = document.implementation.createHTMLDocument('')
  const div = doc.createElement('div')
  div.innerHTML = DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'video', 'audio'], FORBID_ATTR: ['style'] })
  return div
}

const vacio = (el: Element) => !el.textContent?.trim() && !el.querySelector('img,[data-asiento],hr,[data-nota]')

const CIFRA = /^[−–-]?\s?\$?\s?\d[\d.]*(,\d+)?(\s?%)?$/
/** Marca las columnas de cifras para alinearlas a la derecha. Los códigos sueltos, como 502 o 33, no cuentan como cifras. */
function alinearCifras(tabla: HTMLTableElement) {
  const filas = [...tabla.rows]
  if (tabla.querySelector('[colspan]:not([colspan="1"]),[rowspan]:not([rowspan="1"])')) return
  for (let c = 1; c < (filas[0]?.cells.length ?? 0); c++) {
    const textos = filas.filter((f) => f.cells[c]?.tagName === 'TD').map((f) => f.cells[c].textContent!.replace(/\u00a0/g, ' ').trim()).filter(Boolean)
    if (textos.length && textos.every((t) => CIFRA.test(t)) && textos.some((t) => /[.,%]/.test(t))) filas.forEach((f) => f.cells[c]?.classList.add('cifra'))
  }
}

/** Reconoce por su contenido las filas de total (todo en negrita) y las que solo titulan un grupo. */
function marcarFilas(tabla: HTMLTableElement) {
  for (const f of tabla.rows) {
    const llenas = [...f.cells].filter((c) => c.textContent!.trim())
    if (!llenas.length || llenas.some((c) => c.tagName === 'TH')) continue
    if (f.cells.length > 1 && llenas.every((c) => c.textContent!.trim() === [...c.querySelectorAll('strong')].map((s) => s.textContent).join('').trim())) f.classList.add('total')
    else if (f.cells.length > 1 && llenas.length === 1 && llenas[0] === f.cells[0]) f.classList.add('grupo')
  }
}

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

    let bajada: HTMLElement | undefined
    if (cuerpo.firstElementChild?.getAttribute('data-recuadro') === 'bajada') {
      bajada = cuerpo.firstElementChild as HTMLElement
      bajada.remove(); bajada.removeAttribute('data-recuadro'); bajada.className = 'bajada'
      bajada.querySelectorAll('img').forEach((i) => i.classList.add('icono'))
    }
    cuerpo.querySelectorAll('table').forEach((t) => { alinearCifras(t); marcarFilas(t) })
    // «Figura 1. …» debajo de una imagen es su pie, y va siempre con ella.
    cuerpo.querySelectorAll<HTMLElement>('img + p').forEach((p) => {
      if (!/^Figura\s\d/.test(p.textContent!.trim())) return
      const junto = doc.createElement('div')
      junto.className = 'junto figura'
      p.classList.add('pie-figura')
      p.previousElementSibling!.before(junto)
      junto.append(junto.nextElementSibling!, p)
    })
    // La frase que anuncia una tabla o un asiento, y el subtítulo que la precede, no se separan de él.
    cuerpo.querySelectorAll('p + table, p + [data-asiento], h2 + table, h3 + table').forEach((el) => {
      const frase = el.previousElementSibling!, antes = frase.previousElementSibling
      const titulo = /^H[23]$/.test(frase.tagName)
      if (!titulo && !frase.textContent!.trim().endsWith(':') || el.querySelectorAll('tr').length > 14) return
      const junto = doc.createElement('div')
      junto.className = 'junto'
      frase.before(junto)
      junto.append(...(!titulo && antes && /^H[23]$/.test(antes.tagName) ? [antes] : []), frase, el)
    })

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
      if (tipo === 'bajada') return
      const r = doc.createElement('p')
      r.className = 'rotulo'
      r.textContent = rotulo
      el.prepend(r)
    })

    // «Así no» seguido de «Así sí» (o al revés) se muestran lado a lado.
    cuerpo.querySelectorAll('.incorrecto + .correcto, .correcto + .incorrecto').forEach((b) => {
      const a = b.previousElementSibling
      if (!a?.classList.contains('recuadro')) return
      const par = doc.createElement('div')
      par.className = 'comparacion'
      a.before(par); par.append(a, b)
    })

    // Los párrafos vacíos al final producirían páginas en blanco.
    while (cuerpo.lastElementChild?.tagName === 'P' && vacio(cuerpo.lastElementChild)) cuerpo.lastElementChild.remove()
    const sinTitulo = !cap.titulo.trim()
    secciones.push({ id: `cap-${cap.id}`, clase: cap.zona, numero: num, titulo: cap.titulo.trim(), bajada, cuerpo, enIndice: !sinTitulo && cap.titulo.trim() !== 'Dedicatoria' })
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
