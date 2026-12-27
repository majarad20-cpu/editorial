import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, PDFName, PDFOperator, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib'
import { urlFuente, type Familia, type Juego } from './fuentes'

/**
 * Pasa a PDF las páginas ya compuestas en pantalla: lee la posición de cada palabra, línea, fondo e imagen y las
 * dibuja en el mismo lugar, con las letras incrustadas y el texto seleccionable. No necesita la ventana de impresión.
 */
const PX = 0.75 // puntos por píxel CSS
interface Letra { hasGlyphForCodePoint(c: number): boolean; ascent: number; unitsPerEm: number; layout(t: string, f?: object): { glyphs: { advanceWidth: number }[]; positions: { xAdvance: number }[] } }
interface Tipo { pdf: PDFFont; kit: Letra; rasgos?: object }

const color = (c: string) => {
  const n = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]
  return { r: n[0] / 255, g: n[1] / 255, b: n[2] / 255, a: n[3] ?? 1 }
}
/** Letra por letra, para que cada una siga en la misma posición que en el texto original. */
const mayusculas = (t: string) => t.replace(/./gsu, (c) => { const m = c.toLocaleUpperCase('es'); return m.length === c.length ? m : c })
const esLetra = (c: string | undefined) => !!c && /\p{L}/u.test(c)

export async function exportarPdf(paginas: HTMLElement[], medidas: { ancho: number; alto: number }, titulo: string, autor: string, progreso: (n: number) => void): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(titulo); if (autor) pdf.setAuthor(autor); pdf.setLanguage('es')
  const W = (medidas.ancho * 72) / 25.4, H = (medidas.alto * 72) / 25.4
  const tipos = new Map<string, Promise<Tipo | null>>(), imagenes = new Map<string, Promise<PDFImage>>()

  const tipo = (familia: string, peso: number, cursiva: boolean, tabular: boolean, juego: Juego) => {
    const k = [familia, peso, cursiva, tabular, juego].join()
    if (!tipos.has(k)) tipos.set(k, (async () => {
      const url = urlFuente(familia as Familia, peso, cursiva, juego)
      if (!url) return null
      const res = await fetch(new URL(url, document.baseURI))
      if (!res.ok) throw new Error('No se pudo cargar una de las letras del libro.')
      const rasgos = tabular ? { tnum: true, lnum: true } : undefined
      const f = await pdf.embedFont(await res.arrayBuffer(), { subset: true, features: rasgos })
      return { pdf: f, kit: (f as unknown as { embedder: { font: Letra } }).embedder.font, rasgos }
    })())
    return tipos.get(k)!
  }
  const imagen = (img: HTMLImageElement) => {
    if (!imagenes.has(img.src)) imagenes.set(img.src, (async () => {
      if (/^data:image\/jpeg/.test(img.src)) return pdf.embedJpg(img.src)
      const c = document.createElement('canvas')
      c.width = img.naturalWidth; c.height = img.naturalHeight
      c.getContext('2d')!.drawImage(img, 0, 0)
      return pdf.embedPng(c.toDataURL('image/png'))
    })())
    return imagenes.get(img.src)!
  }

  for (const [n, el] of paginas.entries()) {
    const pag = pdf.addPage([W, H]), o = el.getBoundingClientRect()
    const x = (v: number) => (v - o.left) * PX, y = (v: number) => H - (v - o.top) * PX
    const recursos = new Map<PDFFont, string>()

    const escribir = async (texto: string, r: DOMRect, cs: CSSStyleDeclaration, sigue: boolean) => {
      const tam = parseFloat(cs.fontSize), familia = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim()
      const cursiva = cs.fontStyle === 'italic', w = Number(cs.fontWeight), tab = /tabular/.test(cs.fontVariantNumeric)
      const peso = w >= 800 && urlFuente(familia as Familia, 900, cursiva, 'latin') ? 900 : w >= 600 ? 700 : 400
      const c = color(cs.color)
      for (const juego of ['latin', 'latin-ext'] as const) {
        const t = await tipo(familia, peso, cursiva, tab, juego)
        if (!t || ![...texto].every((ch) => t.kit.hasGlyphForCodePoint(ch.codePointAt(0)!))) continue
        const base = r.top + Math.round((t.kit.ascent * tam) / t.kit.unitsPerEm) // el navegador redondea el ascenso
        const cadena = sigue && t.kit.hasGlyphForCodePoint(32) ? texto + ' ' : texto
        const { glyphs, positions } = t.kit.layout(cadena, t.rasgos)
        const hex = t.pdf.encodeText(cadena).asString().match(/.{4}/g) ?? []
        // Ajuste entre pares de letras (kerning), que pdf-lib no aplica por su cuenta.
        const tj = hex.map((h, i) => { const d = Math.round(((glyphs[i].advanceWidth - positions[i].xAdvance) * 1000) / t.kit.unitsPerEm); return `<${h}>${d ? ` ${d} ` : ''}` }).join('')
        if (!recursos.has(t.pdf)) recursos.set(t.pdf, recurso(pag, t.pdf))
        const op = (nombre: string, ...a: (string | number)[]) => PDFOperator.of(nombre as never, a.map((v) => (typeof v === 'number' ? v.toFixed(3) : v)))
        pag.pushOperators(op('BT'), op('rg', c.r, c.g, c.b), op('Tf', recursos.get(t.pdf)!, tam * PX), op('Tm', '1', '0', '0', '1', x(r.left), y(base)), op('TJ', `[${tj}]`), op('ET'))
        return
      }
      // Un signo que las letras del libro no tienen (≤, →, emoji): se dibuja como imagen.
      const e = 5, lienzo = document.createElement('canvas'), g = lienzo.getContext('2d')!
      lienzo.width = Math.ceil((r.width + 4) * e); lienzo.height = Math.ceil(r.height * 1.4 * e)
      g.scale(e, e); g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = cs.color; g.textBaseline = 'alphabetic'
      const b = r.height * 1.05
      g.fillText(texto, 2, b)
      const lat = await tipo(familia, peso, cursiva, tab, 'latin')
      const base = r.top + (lat ? Math.round((lat.kit.ascent * tam) / lat.kit.unitsPerEm) : r.height * 0.8)
      pag.drawImage(await pdf.embedPng(lienzo.toDataURL()), { x: x(r.left - 2), y: y(base - b + lienzo.height / e), width: (lienzo.width / e) * PX, height: (lienzo.height / e) * PX })
    }

    const caja = async (e: Element, cs: CSSStyleDeclaration) => {
      const r = e.getBoundingClientRect(), f = color(cs.backgroundColor)
      if (!r.width) return
      if (f.a > 0 && e !== el) pag.drawRectangle({ x: x(r.left), y: y(r.bottom), width: r.width * PX, height: r.height * PX, color: rgb(f.r, f.g, f.b), opacity: f.a })
      for (const [lado, horizontal, pos] of [['Top', true, r.top], ['Bottom', true, r.bottom], ['Left', false, r.left], ['Right', false, r.right]] as const) {
        const a = parseFloat(cs[`border${lado}Width`]), estilo = cs[`border${lado}Style`], c = color(cs[`border${lado}Color`])
        if (!a || estilo === 'none' || estilo === 'hidden' || !c.a) continue
        const dentro = lado === 'Top' || lado === 'Left' ? 1 : -1, colapsada = cs.borderCollapse === 'collapse' && /^T[DH]$/.test(e.tagName)
        const linea = (centro: number, grosor: number) => horizontal
          ? pag.drawRectangle({ x: x(r.left), y: y(centro) - (grosor * PX) / 2, width: r.width * PX, height: grosor * PX, color: rgb(c.r, c.g, c.b) })
          : pag.drawRectangle({ x: x(centro) - (grosor * PX) / 2, y: y(r.bottom), width: grosor * PX, height: r.height * PX, color: rgb(c.r, c.g, c.b) })
        const medio = colapsada ? pos : pos + (dentro * a) / 2
        if (estilo === 'double') { linea(medio - a / 3, a / 3); linea(medio + a / 3, a / 3) } else linea(medio, a)
      }
      if (e instanceof HTMLImageElement && e.naturalWidth) pag.drawImage(await imagen(e), { x: x(r.left), y: y(r.bottom), width: r.width * PX, height: r.height * PX })
    }

    const recorrer = async (e: Element): Promise<void> => {
      const cs = getComputedStyle(e)
      if (cs.display === 'none') return
      if (cs.visibility !== 'hidden') await caja(e, cs)
      for (const h of e.childNodes) {
        if (h instanceof Element) await recorrer(h)
        else if (h.nodeType === Node.TEXT_NODE && cs.visibility !== 'hidden') await texto(h as Text, cs)
      }
    }
    const texto = async (nodo: Text, cs: CSSStyleDeclaration) => {
      const t = cs.textTransform === 'uppercase' ? mayusculas(nodo.data) : nodo.data, rango = document.createRange()
      for (const m of t.matchAll(/\S+/g)) {
        const i = m.index, fin = i + m[0].length, sigue = /\s/.test(t[fin] ?? '')
        rango.setStart(nodo, i); rango.setEnd(nodo, fin)
        const rs = [...rango.getClientRects()].filter((r) => r.width > 0)
        if (!rs.length) continue
        if (rs.every((r) => Math.abs(r.top - rs[0].top) < 1)) { await escribir(m[0], rs[0], cs, sigue); continue }
        // La palabra quedó partida entre dos líneas: se arma letra a letra y se repone el guion.
        const partes: { t: string; r: DOMRect }[] = []
        for (let j = i; j < fin;) {
          const largo = t.codePointAt(j)! > 0xffff ? 2 : 1
          rango.setStart(nodo, j); rango.setEnd(nodo, j + largo)
          const r = [...rango.getClientRects()].at(-1), u = partes.at(-1)
          if (r) { if (u && Math.abs(u.r.top - r.top) < 1) u.t += t.slice(j, j + largo); else partes.push({ t: t.slice(j, j + largo), r }) }
          j += largo
        }
        for (const [k, p] of partes.entries()) {
          const guion = partes[k + 1] && esLetra(p.t.at(-1)) && esLetra(partes[k + 1].t[0])
          await escribir(guion ? p.t + '-' : p.t, p.r, cs, !partes[k + 1] && sigue)
        }
      }
    }
    await recorrer(el)
    if (n % 8 === 7) { progreso(n + 1); await new Promise((ok) => setTimeout(ok)) }
  }
  return pdf.save()
}

function recurso(pag: PDFPage, f: PDFFont): string {
  const k = (pag.node as unknown as { newFontDictionary(n: string, r: unknown): PDFName }).newFontDictionary(f.name, f.ref)
  return k.toString()
}
