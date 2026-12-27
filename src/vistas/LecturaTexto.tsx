import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { buscar, marcar, trozo, type Hallado } from '../buscar'
import { compilar, textoLegal } from '../compilar'
import { estiloContenido } from '../estiloLibro'
import { cargarFuentes } from '../fuentes'
import type { Punto } from '../lectura'
import { aPng, dibujarFrente } from '../portada'
import type { Libro } from '../tipos'
import type { Encontrado } from './Lector'

export interface ManejoTexto { ir(p: Punto): void; buscar(t: string): Encontrado[]; hallado(n: number): void }

/** El libro como texto continuo. Va en un árbol aparte para que los estilos del libro y los de la app no se mezclen. */
export function LecturaTexto({ libro, letra, inicio, alMover, manejo }: { libro: Libro; letra: number; inicio: Punto; alMover: (p: Punto) => void; manejo: Ref<ManejoTexto> }) {
  const caja = useRef<HTMLDivElement>(null), anfitrion = useRef<HTMLDivElement>(null)
  const punto = useRef(inicio), hallados = useRef<Hallado[]>([])
  const partes = () => [...(anfitrion.current?.shadowRoot?.querySelectorAll<HTMLElement>('[data-parte]') ?? [])]
  const ir = (p: Punto) => {
    const c = caja.current!, s = partes().find((x) => x.dataset.parte === p.seccion) ?? partes()[0]
    if (!s) return
    punto.current = p
    c.scrollTop += s.getBoundingClientRect().top - c.getBoundingClientRect().top + p.avance * s.offsetHeight
  }
  useImperativeHandle(manejo, () => ({
    ir,
    buscar(t) {
      const ps = partes()
      hallados.current = buscar(ps, t, 'style,button')
      marcar(hallados.current.map((h) => h.rango))
      return hallados.current.map((h) => ({ ...trozo(h), donde: ps[h.raiz].dataset.titulo || 'Inicio del libro' }))
    },
    hallado(n) {
      const h = hallados.current[n], c = caja.current!
      if (!h) return
      marcar(hallados.current.map((x) => x.rango), h.rango)
      c.scrollTop += h.rango.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientHeight / 3
    },
  }))

  useEffect(() => {
    const raiz = anfitrion.current!.shadowRoot ?? anfitrion.current!.attachShadow({ mode: 'open' }), d = libro.diseno
    const el = (tag: string, clase = '', texto = '') => { const e = document.createElement(tag); if (clase) e.className = clase; e.textContent = texto; return e }
    const art = el('article'), estilo = el('style', '', `${estiloContenido(d)}
article { font-family: "${d.fuente}", Georgia, serif; line-height: 1.6; color: #16202b; max-width: 34em; margin: 0 auto; padding: 0 1.25em 6em; overflow-wrap: break-word; }
p { orphans: 1; widows: 1; }
h1 { font-size: 1.75em; margin: 0 0 1em; text-wrap: balance; }
section { padding-top: 3em; }
.inicio { text-align: center; padding: 2.5em 0 0; } .inicio h1 { margin: 1.2em 0 .3em; } .inicio p { text-indent: 0; } .inicio img { width: min(230px, 60%); box-shadow: 0 10px 24px -8px #16202b80; }
.tabla { overflow-x: auto; } td, th { overflow-wrap: normal; min-width: 4.5em; }
.legal { font-size: .8em; color: #55636f; } .legal p { text-indent: 0; margin-bottom: .6em; }
.llamada { font: 700 .72em Archivo, Arial, sans-serif; color: #00566a; background: #d9eef3; border: 0; border-radius: 3px; padding: .15em .45em; margin: 0 .1em; vertical-align: super; line-height: 1; cursor: pointer; }
.nota { display: block; font-size: .88em; line-height: 1.45; border-left: 3px solid #00748f; padding: .3em .8em; margin: .4em 0 .9em; text-indent: 0; }
.importante .llamada + .nota { border-color: currentColor; }
:focus-visible { outline: 2px solid #00748f; outline-offset: 2px; }
::highlight(hallado) { background: #ffe58a; color: #111; }
::highlight(hallado-actual) { background: #ff9f43; color: #111; }`)
    const ini = el('section', 'inicio'), img = document.createElement('img')
    ini.dataset.parte = ''
    img.alt = `Portada de ${libro.titulo}`; img.width = 460; img.height = 650; img.style.height = 'auto'
    ini.append(img, el('h1', '', libro.titulo))
    for (const t of [libro.subtitulo, libro.autor, libro.sello]) if (t) ini.append(el('p', t === libro.subtitulo ? 'bajada' : '', t))
    art.append(ini)
    let vigente = true, url = '', notas = 0
    for (const s of compilar(libro)) {
      const sec = el('section')
      sec.dataset.parte = s.id; sec.dataset.titulo = s.titulo
      const ap = el('div', 'apertura')
      if (s.numero && d.numerarCapitulos) ap.append(el('span', 'numero-cap', `Capítulo ${s.numero}`))
      if (s.titulo) ap.append(el('h1', '', s.titulo))
      if (s.bajada) ap.append(document.adoptNode(s.bajada))
      sec.append(ap)
      const cuerpo = el('div', 'cuerpo')
      cuerpo.append(...document.adoptNode(s.cuerpo).childNodes)
      cuerpo.querySelectorAll('table').forEach((t) => { const c = el('div', 'tabla'); t.replaceWith(c); c.append(t) })
      cuerpo.querySelectorAll<HTMLElement>('[data-nota]').forEach((n) => {
        const b = el('button', 'llamada', String(++notas)), nota = el('span', 'nota', n.dataset.nota)
        b.setAttribute('type', 'button'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', `Nota ${notas}`)
        b.onclick = () => { const abierta = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', String(!abierta)); if (abierta) nota.remove(); else b.after(nota) }
        n.replaceWith(b)
      })
      cuerpo.querySelectorAll('a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener' })
      sec.append(cuerpo); art.append(sec)
    }
    const legal = el('section', 'legal')
    legal.dataset.parte = 'creditos'; legal.dataset.titulo = 'Créditos'
    textoLegal(libro).forEach((t) => legal.append(el('p', '', t)))
    art.append(legal)
    raiz.replaceChildren(estilo, art)
    ir(punto.current)
    cargarFuentes([d.fuente, d.fuenteTitulos]).then(() => { if (vigente) ir(punto.current) }, () => {})
    dibujarFrente(libro, 460).then(aPng).then((b) => { if (vigente) img.src = url = URL.createObjectURL(new Blob([b as BlobPart], { type: 'image/png' })) }).catch(() => img.remove())
    return () => { vigente = false; if (url) URL.revokeObjectURL(url); marcar([]) }
  }, [libro]) // eslint-disable-line

  // Al cambiar la letra o el ancho se vuelve al mismo punto del texto.
  useEffect(() => { ir(punto.current) }, [letra])
  useEffect(() => {
    let ancho = caja.current!.clientWidth
    const o = new ResizeObserver(() => { const w = caja.current?.clientWidth ?? 0; if (w && w !== ancho) { ancho = w; ir(punto.current) } })
    o.observe(caja.current!)
    return () => o.disconnect()
  }, [])
  const alDesplazar = () => {
    const c = caja.current!, y = c.getBoundingClientRect().top
    let actual = partes()[0]
    for (const s of partes()) if (s.getBoundingClientRect().top <= y + 1) actual = s
    if (c.scrollTop + c.clientHeight >= c.scrollHeight - 2) actual = partes().at(-1)!
    const avance = Math.min(1, Math.max(0, (y - actual.getBoundingClientRect().top) / actual.offsetHeight))
    // Tras un salto, el navegador redondea la posición: se conserva la pedida si es prácticamente la misma.
    const p = punto.current
    if (p.seccion !== actual.dataset.parte || Math.abs(p.avance - avance) * actual.offsetHeight > 2) punto.current = { seccion: actual.dataset.parte!, avance }
    alMover(punto.current)
  }
  return <div ref={caja} className="lectura-texto" onScroll={alDesplazar} tabIndex={0} aria-label="Texto del libro" role="region"><div ref={anfitrion} style={{ fontSize: letra }} /></div>
}
