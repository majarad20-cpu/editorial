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
  falsa.append(el('p', '', libro.titulo))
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
      a.append(el('span', 't', s.titulo), el('span', 'p', '000'))
      li.append(a)
      ol.append(li)
    }
    ind.append(el('h1', '', 'Índice'), ol)
    f.append(ind)
  }

  let notas = 0
  for (const s of secciones) {
    const sec = el('section', `cuerpo-libro cap-${s.clase}`)
    sec.id = s.id
    sec.dataset.titulo = s.titulo
    if (s === secciones[0]) sec.classList.add('primera')
    const ap = el('div', 'apertura')
    if (s.numero && libro.diseno.numerarCapitulos) ap.append(el('span', 'numero-cap', `Capítulo ${s.numero}`))
    if (s.titulo) ap.append(el('h1', '', s.titulo))
    if (s.bajada) {
      if (s.bajada.querySelector('img')) ap.classList.add('con-icono')
      ap.append(document.adoptNode(s.bajada))
    }
    sec.append(ap)
    const cuerpo = el('div', 'cuerpo')
    cuerpo.append(...document.adoptNode(s.cuerpo).childNodes)
    cuerpo.querySelectorAll<HTMLElement>('[data-nota]').forEach((n) => {
      notas++
      n.replaceWith(el('span', 'llamada-nota', String(notas)), el('span', 'nota-pie', `${notas}. ${n.dataset.nota}`))
    })
    cuerpo.querySelectorAll('table').forEach((t) => { if (t.rows.length <= 12) t.classList.add('entera') })
    // Viñetas, números y separadores como texto real, no como adornos del navegador.
    cuerpo.querySelectorAll('hr').forEach((h) => h.replaceWith(el('p', 'separador', '* * *')))
    cuerpo.querySelectorAll('ul > li').forEach((li) => li.prepend(el('span', 'vineta', '•')))
    cuerpo.querySelectorAll('ol').forEach((ol) => [...ol.children].forEach((li, i) => li.prepend(el('span', 'vineta', `${ol.start + i}.`))))
    const primero = cuerpo.firstElementChild
    if (libro.diseno.capitular && s.clase === 'cuerpo' && primero?.tagName === 'P' && /^\p{L}/u.test(primero.textContent ?? '')) capitular(primero)
    sec.append(cuerpo)
    f.append(sec)
  }
  return f
}

function capitular(p: Element) {
  const texto = document.createTreeWalker(p, NodeFilter.SHOW_TEXT).nextNode() as Text | null
  if (!texto || !/^\p{L}/u.test(texto.data)) return
  const s = document.createElement('span')
  s.className = 'capitular'
  s.textContent = texto.data[0]
  texto.data = texto.data.slice(1)
  p.prepend(s)
}
