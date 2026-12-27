import { Handler, Previewer, registerHandlers } from 'pagedjs'
import { estiloImpreso } from './estiloLibro'
import { cargarFuentes } from './fuentes'
import { armarInterior } from './imprimir'
import './maqueta.css'
import { FORMATOS, type Libro } from './tipos'

const aviso = document.getElementById('aviso')!
const destino = document.getElementById('paginas')!
const responder = (m: object, transferir: Transferable[] = []) => parent.postMessage(m, { targetOrigin: '*', transfer: transferir })
let libro: Libro | undefined, paginas: HTMLElement[] = []

/**
 * Paged.js corta mal las palabras al cambiar de página («reg-istros»), porque no conoce las sílabas.
 * Si el corte cae dentro de una palabra, la palabra entera pasa a la página siguiente.
 */
class PalabrasEnteras extends Handler {
  onOverflow(corte: Range | undefined) {
    if (!corte || corte.startContainer.nodeType !== Node.TEXT_NODE) return
    const texto = corte.startContainer.textContent ?? '', i = corte.startOffset
    if (!/^[\p{L}\p{N}]/u.test(texto.slice(i))) return
    const inicio = i - (/[^\s\u2014-]+$/u.exec(texto.slice(0, i))?.[0].length ?? 0)
    if (inicio > 0 && inicio < i) corte.setStart(corte.startContainer, inicio)
    return corte
  }
}
registerHandlers(PalabrasEnteras)

function ajustarZoom() {
  if (!paginas.length) return
  const una = innerWidth < 600
  document.body.classList.toggle('una', una)
  destino.style.setProperty('--zoom', '1')
  const ancho = paginas[0].getBoundingClientRect().width
  destino.style.setProperty('--zoom', String(Math.min(1, (innerWidth - 72) / (ancho * (una ? 1 : 2)))))
}

/** Cabeceras, folios y números del índice se escriben como texto real: el PDF los lee igual que el resto. */
function numerar(l: Libro) {
  const poner = (p: HTMLElement, clase: string, texto: string) => { const d = document.createElement('div'); d.className = clase; d.textContent = texto; p.append(d) }
  paginas.forEach((p, i) => {
    const seccion = p.querySelector<HTMLElement>('section.cuerpo-libro')
    if (!seccion) return
    const lado = p.classList.contains('pagedjs_left_page') ? 'izq' : 'der'
    poner(p, `folio ${lado}`, String(i + 1))
    if (!p.querySelector('.apertura')) poner(p, `cabecera ${lado}`, lado === 'izq' ? l.titulo : seccion.dataset.titulo ?? '')
  })
  destino.querySelectorAll<HTMLElement>('.indice a').forEach((a) => {
    const i = paginas.findIndex((p) => p.querySelector(`section[data-id="${a.getAttribute('href')!.slice(1)}"]`))
    a.querySelector('.p')!.textContent = i < 0 ? '' : String(i + 1)
  })
}

async function componer(l: Libro) {
  libro = l
  await cargarFuentes([l.diseno.fuente, l.diseno.fuenteTitulos])
  await new Previewer().preview(armarInterior(l), [{ 'libro.css': estiloImpreso(l.diseno) }], destino)
  paginas = [...destino.querySelectorAll<HTMLElement>('.pagedjs_page')]
  numerar(l)
  aviso.remove()
  ajustarZoom()
  addEventListener('resize', ajustarZoom)
  document.body.dataset.listo = String(paginas.length)
  responder({ tipo: 'maqueta', paginas: paginas.length })
}

async function pdf() {
  destino.style.setProperty('--zoom', '1') // las medidas se toman a tamaño real
  try {
    const { exportarPdf } = await import('./pdfInterior')
    const f = FORMATOS[libro!.diseno.formato] ?? FORMATOS['170x240']
    const b = await exportarPdf(paginas, f, libro!.titulo, libro!.autor, (n) => responder({ tipo: 'pdf-avance', n, total: paginas.length }))
    responder({ tipo: 'pdf', bytes: b }, [b.buffer])
  } finally { ajustarZoom() }
}

addEventListener('message', (e) => {
  if (e.source !== parent) return
  const fallo = (tipo: string) => (x: Error) => { console.error(x); if (tipo === 'maqueta-error') aviso.textContent = `No se pudo componer el libro: ${x.message}`; responder({ tipo, mensaje: x.message }) }
  if (e.data?.tipo === 'libro' && !libro) componer(e.data.libro).catch(fallo('maqueta-error'))
  if (e.data?.tipo === 'pdf' && paginas.length) pdf().catch(fallo('pdf-error'))
})
responder({ tipo: 'lista' })
