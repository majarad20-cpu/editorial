import { PDFDocument } from 'pdf-lib'
import { DURAZNO, MARINO, destellos, dibujar } from './dibujos'
import { sobre } from './estiloLibro'
import { cargarFuentes } from './fuentes'
import { isbnValido, limpiarIsbn, modulosEan13 } from './isbn'
import type { Resumen } from './datos'
import { FORMATOS } from './tipos'

type Ctx = CanvasRenderingContext2D
const PT = 72 / 25.4

function lineas(ctx: Ctx, texto: string, ancho: number): string[] {
  const salida: string[] = []
  for (const parrafo of texto.split('\n')) {
    let actual = ''
    for (const p of parrafo.split(/\s+/)) {
      const prueba = actual ? `${actual} ${p}` : p
      if (actual && ctx.measureText(prueba).width > ancho) { salida.push(actual); actual = p } else actual = prueba
    }
    salida.push(actual)
  }
  return salida
}

/** Busca el cuerpo de letra más grande con el que el texto cabe en la caja. */
function ajustar(ctx: Ctx, texto: string, fuente: (t: number) => string, ancho: number, alto: number, max: number, inter: number) {
  let t = max
  for (; t > 2; t *= 0.95) {
    ctx.font = fuente(t)
    const ls = lineas(ctx, texto, ancho)
    if (ls.length * t * inter <= alto && ls.every((l) => ctx.measureText(l).width <= ancho)) return { t, ls }
  }
  return { t, ls: lineas(ctx, texto, ancho) }
}

const imagenes = new Map<string, Promise<HTMLImageElement>>()
function cargarImagen(src: string) {
  if (!imagenes.has(src)) {
    imagenes.clear()
    imagenes.set(src, new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la imagen de portada.')); i.src = src }))
  }
  return imagenes.get(src)!
}

const PESO: Partial<Record<Resumen['portada']['fuente'], string>> = { Anton: '400', Montserrat: '900' }

/** Título enorme, cinta con el subtítulo y los íconos abajo: la composición de las publicaciones de Creando Gestión. */
function cinta(ctx: Ctx, l: Resumen, W: number, H: number, sang: number) {
  const p = l.portada, m = W * 0.085, chica = p.fuente === 'Anton' ? 'Archivo' : p.fuente
  const letra = (t: number) => `${PESO[p.fuente] ?? '700'} ${t}px "${p.fuente}"`, inter = p.fuente === 'Anton' ? 1.14 : 0.97
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = p.tinta
  if (l.autor) { ctx.font = `700 ${W * 0.034}px "${chica}"`; ctx.fillText(l.autor, m, m + W * 0.028) }
  const arriba = l.autor ? H * 0.125 : H * 0.065
  const { t, ls } = ajustar(ctx, (l.titulo || ' ').toLocaleUpperCase('es'), letra, W - 2 * m, H * 0.36, W * 0.2, inter)
  ctx.font = letra(t)
  ls.forEach((x, i) => ctx.fillText(x, m - t * 0.03, arriba + t * 0.76 + i * t * inter))
  let y = arriba + ls.length * t * inter + W * 0.025
  if (l.subtitulo) {
    const s = ajustar(ctx, l.subtitulo, (n) => `700 ${n}px "${chica}"`, W * 0.72, H * 0.11, W * 0.043, 1.62)
    ctx.font = `700 ${s.t}px "${chica}"`
    for (const x of s.ls) {
      ctx.fillStyle = p.acento; ctx.fillRect(m, y, ctx.measureText(x).width + s.t * 1.3, s.t * 1.64)
      ctx.fillStyle = sobre(p.acento); ctx.fillText(x, m + s.t * 0.65, y + s.t * 1.17)
      y += s.t * 1.62
    }
  }
  // Bloques rectos y los tres íconos del trabajo del mes.
  const u = W / 17
  ctx.fillStyle = DURAZNO; ctx.fillRect(8 * u, H - 9 * u, 4 * u, 9 * u + sang)
  ctx.fillStyle = p.acento; ctx.fillRect(10 * u, H - 7.4 * u, 7 * u + sang, 7.4 * u + sang)
  ctx.fillStyle = MARINO; ctx.fillRect(14.3 * u, H - 2.4 * u, 2.7 * u + sang, 2.4 * u + sang)
  dibujar(ctx, 'formulario', 8.3 * u, H - 8.7 * u, 7 * u, p.acento, 3.4)
  dibujar(ctx, 'calculadora', 6 * u, H - 5 * u, 4.2 * u, p.acento, 4.4)
  dibujar(ctx, 'calendario', 12.3 * u, H - 4.7 * u, 4 * u, p.acento, 4.6)
  destellos(ctx, 14.6 * u, H - 8.2 * u, -45, u * 0.8)
  destellos(ctx, 6.2 * u, H - 5.1 * u, -135, u * 0.65)
  if (l.sello) { ctx.fillStyle = '#5c4a24'; ctx.font = `600 ${W * 0.03}px "${chica}"`; ctx.fillText(l.sello, m, H - m * 0.9) }
}

/** Dibuja el frente. Unidades en mm; `sang` amplía el fondo hacia arriba, abajo y la derecha. */
function frente(ctx: Ctx, l: Resumen, W: number, H: number, sang: number, img?: HTMLImageElement) {
  const p = l.portada, m = W * 0.09
  ctx.save()
  ctx.beginPath(); ctx.rect(0, -sang, W + sang, H + 2 * sang); ctx.clip()
  ctx.fillStyle = p.fondo; ctx.fillRect(0, -sang, W + sang, H + 2 * sang)
  if (p.composicion === 'cinta') { cinta(ctx, l, W, H, sang); ctx.restore(); return }
  const peso = PESO[p.fuente] ?? '700'
  const letra = (t: number) => `${peso} ${t}px "${p.fuente}"`
  const alto = p.fuente === 'Anton' ? 1.14 : 1.02
  let caja = { x: m, y: H * 0.2, w: W - 2 * m, h: H * 0.42 }, tinta = p.tinta, max = W * 0.21, autorY = m

  if (p.composicion === 'tipografica') {
    caja = { x: m, y: H * 0.16, w: W - 2 * m, h: H * 0.6 }; max = W * 0.27
    ctx.fillStyle = p.acento; ctx.fillRect(m, H * 0.85, W * 0.16, W * 0.018)
  } else if (p.composicion === 'franja') {
    ctx.fillStyle = p.acento; ctx.fillRect(0, H * 0.58, W + sang, H * 0.42 + sang)
    caja = { x: m, y: H * 0.13, w: W - 2 * m, h: H * 0.42 }
  } else if (p.composicion === 'geometrica') {
    const c = W / 4
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      const x = i * c, y = H - (j + 1) * c, forma = (i * 3 + j * 2) % 4
      ctx.fillStyle = (i + j) % 2 ? p.acento : p.tinta
      ctx.beginPath()
      if (forma === 0) ctx.arc(x + c / 2, y + c / 2, c / 2, 0, 7)
      else if (forma === 1) { ctx.moveTo(x, y + c); ctx.arc(x, y + c, c, -Math.PI / 2, 0) }
      else if (forma === 2) { ctx.moveTo(x, y); ctx.lineTo(x + c, y + c); ctx.lineTo(x, y + c) }
      else ctx.rect(x, y, c, c)
      ctx.fill()
    }
    ctx.fillStyle = p.acento; ctx.fillRect(0, H, W + sang, sang)
    caja = { x: m, y: H * 0.13, w: W - 2 * m, h: H - 2 * c - H * 0.13 - H * 0.12 }
  } else if (p.composicion === 'columnas') {
    // Barras crecientes: el gesto de una hoja de cálculo sin dibujar una.
    const n = 7, bw = (W + sang) / n
    for (let i = 0; i < n; i++) {
      const h = H * (0.08 + 0.28 * Math.pow(i / (n - 1), 1.5))
      ctx.globalAlpha = 0.35 + 0.65 * (i / (n - 1))
      ctx.fillStyle = p.acento; ctx.fillRect((i + 0.14) * bw, H - h, bw * 0.86, h + sang)
    }
    ctx.globalAlpha = 1
    caja = { x: m, y: H * 0.13, w: W - 2 * m, h: H * 0.38 }
  } else {
    if (img) {
      const e = Math.max((W + sang) / img.width, (H + 2 * sang) / img.height)
      ctx.drawImage(img, (W + sang - img.width * e) / 2, (H - img.height * e) / 2, img.width * e, img.height * e)
    }
    ctx.fillStyle = p.fondo; ctx.fillRect(0, H * 0.6, W + sang, H * 0.4 + sang)
    caja = { x: m, y: H * 0.64, w: W - 2 * m, h: H * 0.16 }; max = W * 0.13; autorY = H * 0.93 - W * 0.02
    tinta = p.tinta
  }

  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = tinta
  const { t, ls } = ajustar(ctx, l.titulo || ' ', letra, caja.w, caja.h, max, alto)
  ctx.font = letra(t)
  ls.forEach((x, i) => ctx.fillText(x, caja.x, caja.y + t * 0.86 + i * t * alto))
  let y = caja.y + ls.length * t * alto
  const chica = p.fuente === 'Anton' ? 'Archivo' : p.fuente
  if (l.subtitulo) {
    const s = ajustar(ctx, l.subtitulo, (n) => `400 ${n}px "${chica}"`, caja.w, H * 0.09, W * 0.052, 1.25)
    ctx.font = `400 ${s.t}px "${chica}"`
    y += W * 0.05
    s.ls.forEach((x, i) => ctx.fillText(x, caja.x, y + s.t * 0.6 + i * s.t * 1.25))
  }
  if (l.autor) {
    const a = ajustar(ctx, l.autor, (n) => `600 ${n}px "${chica}"`, caja.w, W * 0.12, W * 0.05, 1.15)
    ctx.font = `600 ${a.t}px "${chica}"`
    a.ls.forEach((x, i) => ctx.fillText(x, m, autorY + a.t * 0.8 + i * a.t * 1.15))
  }
  if (l.sello && (p.composicion === 'tipografica' || p.composicion === 'franja')) {
    ctx.font = `600 ${W * 0.034}px "${chica}"`
    ctx.fillText(l.sello, m, H - m)
  }
  ctx.restore()
}

function barras(ctx: Ctx, isbn: string, x: number, y: number) {
  const mod = 0.33, w = 95 * mod, h = 19 // tamaño EAN nominal
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w + 8, h + 9)
  ctx.fillStyle = '#000'
  ;[...modulosEan13(isbn)].forEach((b, i) => { if (b === '1') ctx.fillRect(x + 4 + i * mod, y + 4.5, mod, h - 1.5) })
  ctx.font = '400 2.5px Archivo'; ctx.textAlign = 'center'
  ctx.fillText(`ISBN ${isbn}`, x + 4 + w / 2, y + 3.2, w + 5)
  ctx.font = '400 3px Archivo'
  ctx.fillText(limpiarIsbn(isbn), x + 4 + w / 2, y + h + 6.5)
  ctx.textAlign = 'left'
}

export const anchoLomo = (l: Resumen) => ((l.paginas ?? 0) / 2) * l.portada.grosorHoja
const medidas = (l: Resumen) => FORMATOS[l.diseno.formato] ?? FORMATOS['170x240']

async function preparar(l: Resumen) {
  await cargarFuentes([l.portada.fuente, 'Archivo'])
  await document.fonts.load('600 16px "Archivo"')
  return l.portada.composicion === 'imagen' && l.portada.imagen ? cargarImagen(l.portada.imagen) : undefined
}
function lienzo(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.round(w); c.height = Math.round(h)
  return c
}

export async function dibujarFrente(l: Resumen, anchoPx: number): Promise<HTMLCanvasElement> {
  const img = await preparar(l), { ancho, alto } = medidas(l), e = anchoPx / ancho
  const c = lienzo(anchoPx, alto * e), ctx = c.getContext('2d')!
  ctx.scale(c.width / ancho, c.height / alto)
  frente(ctx, l, ancho, alto, 0, img)
  return c
}

/** Contraportada + lomo + frente, con sangrado. */
export async function dibujarExtendida(l: Resumen, pxPorMm: number): Promise<HTMLCanvasElement> {
  const img = await preparar(l), { ancho: W, alto: H } = medidas(l), s = l.portada.sangrado, lomo = anchoLomo(l), p = l.portada
  const c = lienzo((2 * W + lomo + 2 * s) * pxPorMm, (H + 2 * s) * pxPorMm), ctx = c.getContext('2d')!
  ctx.scale(pxPorMm, pxPorMm); ctx.translate(s, s)
  ctx.fillStyle = p.fondo; ctx.fillRect(-s, -s, 2 * W + lomo + 2 * s, H + 2 * s)
  ctx.save(); ctx.translate(W + lomo, 0); frente(ctx, l, W, H, s, img); ctx.restore()
  const chica = p.fuente === 'Anton' ? 'Archivo' : p.fuente, m = W * 0.11
  ctx.fillStyle = p.tinta
  if (l.contraportada.trim()) {
    const t = ajustar(ctx, l.contraportada, (n) => `400 ${n}px "${chica}"`, W - 2 * m, H * 0.6, 5, 1.45)
    ctx.font = `400 ${t.t}px "${chica}"`
    t.ls.forEach((x, i) => ctx.fillText(x, m, m + t.t + i * t.t * 1.45))
  }
  const deCinta = p.composicion === 'cinta'
  if (deCinta) { ctx.fillStyle = p.acento; ctx.fillRect(W, -s, lomo, H + 2 * s); ctx.fillRect(m, m * 0.55, W * 0.14, W * 0.018); ctx.fillStyle = '#5c4a24' }
  if (l.sello) { ctx.font = `600 4px "${chica}"`; ctx.fillText(l.sello, m, H - m) }
  if (isbnValido(l.isbn)) barras(ctx, l.isbn, W - m - 39.35, H - m - 28)
  if (lomo >= 5) { // con menos de 5 mm el texto se correría hacia las tapas
    ctx.save(); ctx.translate(W + lomo / 2, 0); ctx.rotate(Math.PI / 2)
    ctx.fillStyle = deCinta ? sobre(p.acento) : p.tinta; ctx.textBaseline = 'middle'
    const texto = [l.titulo, l.autor].filter(Boolean).join('   ·   ')
    let t = Math.min(lomo * 0.5, 9)
    do { ctx.font = `700 ${t}px "${chica}"`; t *= 0.95 } while (ctx.measureText(texto).width > H - 30 && t > 1)
    ctx.fillText(texto, 15, 0)
    ctx.restore()
  }
  return c
}

export const aPng = (c: HTMLCanvasElement) =>
  new Promise<Uint8Array>((ok, mal) => c.toBlob(async (b) => (b ? ok(new Uint8Array(await b.arrayBuffer())) : mal(new Error('No se pudo generar la imagen.'))), 'image/png'))

/** Pone la portada delante del interior: es el PDF para leer o enviar, no el de imprenta. */
export async function pdfConPortada(interior: Uint8Array, l: Resumen): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(interior, { updateMetadata: false }), { width, height } = pdf.getPage(0).getSize()
  const img = await pdf.embedPng(await aPng(await dibujarFrente(l, 1600)))
  pdf.insertPage(0, [width, height]).drawImage(img, { x: 0, y: 0, width, height })
  return pdf.save()
}

/** PDF de la tapa abierta a 300 ppp, con caja de corte y de sangrado para la imprenta. */
export async function pdfPortada(l: Resumen): Promise<Uint8Array> {
  const c = await dibujarExtendida(l, 300 / 25.4)
  const pdf = await PDFDocument.create()
  const img = await pdf.embedPng(await aPng(c))
  const { ancho, alto } = medidas(l), s = l.portada.sangrado
  const w = (2 * ancho + anchoLomo(l) + 2 * s) * PT, h = (alto + 2 * s) * PT
  const pag = pdf.addPage([w, h])
  pag.drawImage(img, { x: 0, y: 0, width: w, height: h })
  pag.setBleedBox(0, 0, w, h)
  pag.setTrimBox(s * PT, s * PT, w - 2 * s * PT, h - 2 * s * PT)
  pdf.setTitle(`Tapa — ${l.titulo}`)
  return pdf.save()
}
