import { compilar, textoLegal } from './compilar'
import type { Libro } from './tipos'

/** Arma el libro completo como un fragmento para paginar. */
export function armarInterior(libro: Libro): DocumentFragment {
  const secciones = compilar(libro)
  const f = document.createDocumentFragment()
  const el = (tag: string, clase = '', texto = '') => {
    const e = document.createElement(tag)
    if (clase) e.className = clase
    if (texto) e.textContent = texto
    return e
  }
  const falsa = el('section', 'falsa sin-folio')
  falsa.append(el('div', 'para-cabecera', libro.titulo), el('p', '', libro.titulo))
  const tit = el('section', 'titular sin-folio')
  if (libro.autor) tit.append(el('p', 'autor', libro.autor))
  tit.append(el('p', 'titulo', libro.titulo))
  if (libro.subtitulo) tit.append(el('p', 'subtitulo', libro.subtitulo))
  if (libro.sello) tit.append(el('p', 'sello', libro.sello))
  const legal = el('section', 'legal sin-folio')
  textoLegal(libro).forEach((t) => legal.append(el('p', '', t)))
  f.append(falsa, tit, legal)

  if (libro.diseno.indice) {
    const ind = el('section', 'indice sin-folio')
    const ol = el('ol')
    for (const s of secciones.filter((s) => s.enIndice)) {
      const li = el('li'), a = el('a') as HTMLAnchorElement
      a.setAttribute('href', `#${s.id}`)
      if (libro.diseno.numerarCapitulos) a.append(el('span', 'n', s.numero ? String(s.numero) : ''))
      a.append(el('span', 't', s.titulo))
      li.append(a)
      ol.append(li)
    }
    ind.append(el('h1', '', 'Índice'), ol)
    f.append(ind)
  }

  for (const s of secciones) {
    const sec = el('section', `cuerpo-libro cap-${s.clase}`)
    sec.id = s.id
    if (s === secciones[0]) sec.classList.add('primera')
    const ap = el('div', 'apertura')
    if (s.numero && libro.diseno.numerarCapitulos) ap.append(el('span', 'numero-cap', `Capítulo ${s.numero}`))
    if (s.titulo) ap.append(el('h1', '', s.titulo))
    sec.append(ap)
    const cuerpo = el('div', 'cuerpo')
    cuerpo.append(...document.adoptNode(s.cuerpo).childNodes)
    cuerpo.querySelectorAll<HTMLElement>('[data-nota]').forEach((n) => n.replaceWith(el('span', 'nota-pie', n.dataset.nota)))
    const primero = cuerpo.firstElementChild
    if (libro.diseno.capitular && s.clase === 'cuerpo' && primero?.tagName === 'P' && /^\p{L}/u.test(primero.textContent ?? '')) primero.classList.add('con-capitular')
    sec.append(cuerpo)
    f.append(sec)
  }
  return f
}
