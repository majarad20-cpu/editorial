import { buscar, marcar, trozo, type Hallado } from './buscar'
import { Handler, Previewer, registerHandlers } from 'pagedjs'
import { estiloImpreso } from './estiloLibro'
import { cargarFuentes } from './fuentes'
import { armarInterior } from './imprimir'
import { hojaDe, pliegos, puntoDe, type Punto } from './lectura'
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
  if (lector) return mostrar()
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

// ── Lector: muestra una o dos hojas a la vez, ajustadas a la ventana ────────
interface Ajustes { dobles: boolean; zoom: number }
interface Lector extends Ajustes { hojas: HTMLElement[]; secciones: string[]; hoja: number; hallados: Hallado[] }
let lector: Lector | undefined

function abrirLector(portada: string, punto: Punto, ajustes: Ajustes) {
  const tapa = document.createElement('div'), img = document.createElement('img')
  tapa.className = 'hoja-portada'; img.src = portada; img.alt = `Portada de ${libro!.titulo}`
  const r = paginas[0].getBoundingClientRect()
  tapa.style.width = `${r.width}px`; tapa.style.height = `${r.height}px`
  tapa.append(img); destino.querySelector('.pagedjs_pages')!.prepend(tapa)
  const secciones = ['', ...paginas.map((p) => p.querySelector<HTMLElement>('section.cuerpo-libro')?.dataset.id ?? '')]
  // Una página en blanco pertenece a lo que viene antes.
  secciones.forEach((s, i) => { if (!s && i) secciones[i] = secciones[i - 1] })
  lector = { ...ajustes, hojas: [tapa, ...paginas], secciones, hoja: hojaDe(secciones, punto), hallados: [] }
  document.body.classList.add('lector')
  addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, PageUp: -1 }[e.key]
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (paso) mover(paso); else if (e.key === 'Home') ir(0); else if (e.key === 'End') ir(paginas.length); else return
    e.preventDefault()
  })
  let x = 0, y = 0
  addEventListener('touchstart', (e) => { x = e.touches.length === 1 ? e.touches[0].clientX : NaN; y = e.touches[0].clientY }, { passive: true })
  addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y
    if (lector!.zoom === 1 && Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy) && getSelection()?.isCollapsed !== false) mover(dx < 0 ? 1 : -1)
  })
  destino.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a')
    if (!a) return
    e.preventDefault() // el índice del libro lleva a la página; los enlaces externos no se abren desde aquí
    const i = lector!.secciones.indexOf(a.getAttribute('href')?.slice(1) ?? '-')
    if (i > 0) ir(i)
  })
}
const deDos = () => lector!.dobles && innerWidth >= 700
function mover(paso: number) {
  const ps = pliegos(paginas.length, deDos()), i = ps.findIndex((p) => p.includes(lector!.hoja)) + paso
  if (ps[i]) ir(ps[i][0])
}
function ir(hoja: number) { lector!.hoja = Math.min(paginas.length, Math.max(0, hoja)); mostrar(); scrollTo(0, 0) }
function mostrar() {
  const l = lector!, vista = pliegos(paginas.length, deDos()).find((p) => p.includes(l.hoja))!
  l.hojas.forEach((h, i) => h.classList.toggle('vista', vista.includes(i)))
  destino.style.setProperty('--zoom', '1')
  const r = l.hojas[vista[0]].getBoundingClientRect(), aire = innerWidth < 700 ? 16 : 40
  destino.style.setProperty('--zoom', String(Math.min((innerWidth - aire) / (r.width * vista.length), (innerHeight - aire) / r.height) * l.zoom))
  responder({ tipo: 'hoja', vista, ...puntoDe(l.secciones, l.hoja) })
}

async function componer(l: Libro, leer?: { portada: string; punto: Punto; ajustes: Ajustes }) {
  libro = l
  if (leer) document.body.classList.add('en-obra')
  await cargarFuentes([l.diseno.fuente, l.diseno.fuenteTitulos])
  await new Previewer().preview(armarInterior(l), [{ 'libro.css': estiloImpreso(l.diseno) }], destino)
  paginas = [...destino.querySelectorAll<HTMLElement>('.pagedjs_page')]
  numerar(l)
  const inicios = Object.fromEntries([...destino.querySelectorAll<HTMLElement>('section.cuerpo-libro')].reverse().map((s) => [s.dataset.id, paginas.findIndex((p) => p.contains(s)) + 1]))
  if (leer) abrirLector(leer.portada, leer.punto, leer.ajustes)
  document.body.classList.remove('en-obra')
  aviso.remove()
  ajustarZoom()
  addEventListener('resize', ajustarZoom)
  document.body.dataset.listo = String(paginas.length)
  responder({ tipo: 'maqueta', paginas: paginas.length, inicios })
}

async function pdf() {
  document.body.classList.remove('lector') // hay que tener todas las páginas a la vista para medirlas
  if (lector) document.body.classList.add('en-obra')
  destino.style.setProperty('--zoom', '1') // las medidas se toman a tamaño real
  try {
    const { exportarPdf } = await import('./pdfInterior')
    const f = FORMATOS[libro!.diseno.formato] ?? FORMATOS['170x240']
    const b = await exportarPdf(paginas, f, libro!.titulo, libro!.autor, (n) => responder({ tipo: 'pdf-avance', n, total: paginas.length }))
    responder({ tipo: 'pdf', bytes: b }, [b.buffer])
  } finally {
    document.body.classList.remove('en-obra')
    if (lector) document.body.classList.add('lector')
    ajustarZoom()
  }
}

addEventListener('message', (e) => {
  if (e.source !== parent) return
  const fallo = (tipo: string) => (x: Error) => { console.error(x); if (tipo === 'maqueta-error') aviso.textContent = `No se pudo componer el libro: ${x.message}`; responder({ tipo, mensaje: x.message }) }
  if (e.data?.tipo === 'libro' && !libro) componer(e.data.libro, e.data.leer).catch(fallo('maqueta-error'))
  if (lector) {
    const l = lector, d = e.data
    if (d?.tipo === 'mover') mover(d.paso)
    if (d?.tipo === 'ir') ir(d.hoja ?? hojaDe(l.secciones, d.punto))
    if (d?.tipo === 'ajustes') { l.dobles = d.ajustes.dobles; l.zoom = d.ajustes.zoom; mostrar() }
    if (d?.tipo === 'buscar') {
      l.hallados = buscar(paginas, d.texto, '.folio,.cabecera')
      marcar(l.hallados.map((h) => h.rango))
      responder({ tipo: 'hallados', texto: d.texto, lista: l.hallados.map((h) => ({ ...trozo(h), donde: `Página ${h.raiz + 1}` })) })
    }
    if (d?.tipo === 'hallado' && l.hallados[d.n]) {
      const h = l.hallados[d.n]
      ir(h.raiz + 1); marcar(l.hallados.map((x) => x.rango), h.rango)
      if (l.zoom > 1) h.rango.startContainer.parentElement?.scrollIntoView({ block: 'center', inline: 'center' })
    }
  }
  if (e.data?.tipo === 'pdf' && paginas.length) pdf().catch(fallo('pdf-error'))
})
responder({ tipo: 'lista' })
