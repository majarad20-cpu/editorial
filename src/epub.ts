import JSZip from 'jszip'
import { compilar, textoLegal } from './compilar'
import { estiloEpub } from './estiloLibro'
import { isbnValido, limpiarIsbn } from './isbn'
import type { Libro } from './tipos'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

const pagina = (titulo: string, cuerpo: string, tipo = '') => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="es" xml:lang="es">
<head><title>${esc(titulo)}</title><link rel="stylesheet" type="text/css" href="libro.css"/></head>
<body${tipo ? ` epub:type="${tipo}"` : ''}>${cuerpo}</body>
</html>`

/** Serializa los hijos como XHTML y saca las imágenes incrustadas a archivos. */
function aXhtml(raiz: HTMLElement, guardarImagen: (datos: string) => string | null): string {
  raiz.querySelectorAll('img').forEach((img) => {
    const ruta = guardarImagen(img.getAttribute('src') ?? '')
    if (!ruta) return img.remove()
    img.setAttribute('src', ruta)
    if (!img.hasAttribute('alt')) img.setAttribute('alt', '')
    img.removeAttribute('width'); img.removeAttribute('height')
  })
  raiz.querySelectorAll('*').forEach((e) => {
    for (const a of [...e.attributes]) if (a.name.startsWith('data-') || ((a.name === 'colspan' || a.name === 'rowspan') && a.value === '1') || a.name === 'colwidth' || a.name === 'target') e.removeAttribute(a.name)
  })
  const ser = new XMLSerializer()
  return [...raiz.childNodes].map((n) => ser.serializeToString(n)).join('').replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, '')
}

export async function crearEpub(libro: Libro, portadaPng?: Uint8Array): Promise<Uint8Array> {
  const zip = new JSZip()
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })
  zip.file('META-INF/container.xml', `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/libro.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`)
  const manifiesto: string[] = [], lomo: string[] = []
  const agregar = (id: string, archivo: string, contenido: string, extra = '') => {
    zip.file(`OEBPS/${archivo}`, contenido)
    manifiesto.push(`<item id="${id}" href="${archivo}" media-type="application/xhtml+xml"${extra}/>`)
    lomo.push(`<itemref idref="${id}"/>`)
  }
  zip.file('OEBPS/libro.css', estiloEpub(libro.diseno))
  manifiesto.push('<item id="css" href="libro.css" media-type="text/css"/>')
  if (portadaPng) {
    zip.file('OEBPS/portada.png', portadaPng)
    manifiesto.push('<item id="img-portada" href="portada.png" media-type="image/png" properties="cover-image"/>')
    agregar('portada', 'portada.xhtml', pagina('Portada', `<div style="text-align:center"><img src="portada.png" alt="${esc('Portada de ' + libro.titulo)}"/></div>`, 'cover'))
  }
  agregar('titular', 'titular.xhtml', pagina(libro.titulo, `<div class="portadilla"><p>${esc(libro.autor)}</p><h1>${esc(libro.titulo)}</h1><p>${esc(libro.subtitulo)}</p><p>${esc(libro.sello)}</p></div>`))
  agregar('legal', 'legal.xhtml', pagina('Créditos', `<div class="legal">${textoLegal(libro).map((t) => `<p>${esc(t)}</p>`).join('')}</div>`))

  let nImg = 0
  const vistas = new Map<string, string>()
  const guardarImagen = (datos: string) => {
    const m = /^data:image\/(png|jpeg|gif|webp);base64,(.+)$/s.exec(datos)
    if (!m) return null // las imágenes externas no se pueden incluir en el libro
    if (vistas.has(datos)) return vistas.get(datos)!
    const ruta = `imagen-${++nImg}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`
    zip.file(`OEBPS/${ruta}`, m[2], { base64: true })
    manifiesto.push(`<item id="imagen-${nImg}" href="${ruta}" media-type="image/${m[1]}"/>`)
    vistas.set(datos, ruta)
    return ruta
  }

  const entradas: { archivo: string; titulo: string }[] = []
  for (const s of compilar(libro)) {
    const notas: string[] = []
    const doc = s.cuerpo.ownerDocument
    s.cuerpo.querySelectorAll<HTMLElement>('[data-nota]').forEach((n) => {
      notas.push(n.dataset.nota ?? '')
      const sup = doc.createElement('sup'), a = doc.createElement('a')
      a.setAttribute('href', `#nota-${notas.length}`)
      a.id = `ref-${notas.length}`
      a.className = 'llamada'
      a.textContent = String(notas.length)
      sup.append(a)
      n.replaceWith(sup)
    })
    const cuerpo = aXhtml(s.cuerpo, guardarImagen).replace(/<a ([^>]*class="llamada")/g, '<a epub:type="noteref" $1')
    const num = s.numero && libro.diseno.numerarCapitulos ? `Capítulo ${s.numero}` : ''
    const pie = notas.map((t, i) => `<aside epub:type="footnote" id="nota-${i + 1}"><p><a href="#ref-${i + 1}">${i + 1}.</a> ${esc(t)}</p></aside>`).join('')
    const cab = (num ? `<p class="numero-cap">${num}</p>` : '') + (s.titulo ? `<h1>${esc(s.titulo)}</h1>` : '')
    const bajada = s.bajada ? `<div class="bajada">${aXhtml(s.bajada, guardarImagen)}</div>` : ''
    const archivo = `${s.id}.xhtml`
    agregar(s.id, archivo, pagina(s.titulo || libro.titulo, `<div class="apertura">${cab}${bajada}</div><div class="cuerpo">${cuerpo}</div>${pie}`))
    if (s.enIndice) entradas.push({ archivo, titulo: num ? `${s.numero}. ${s.titulo}` : s.titulo })
  }
  if (!entradas.length) entradas.push({ archivo: 'titular.xhtml', titulo: libro.titulo })

  zip.file('OEBPS/indice.xhtml', pagina('Índice', `<nav epub:type="toc" id="toc"><h1>Índice</h1><ol>${entradas.map((e) => `<li><a href="${e.archivo}">${esc(e.titulo)}</a></li>`).join('')}</ol></nav>`))
  manifiesto.push('<item id="indice" href="indice.xhtml" media-type="application/xhtml+xml" properties="nav"/>')
  if (libro.diseno.indice) lomo.splice(portadaPng ? 3 : 2, 0, '<itemref idref="indice"/>')
  const ident = isbnValido(libro.isbn) ? `urn:isbn:${limpiarIsbn(libro.isbn)}` : `urn:editorial:${libro.id}`
  zip.file('OEBPS/libro.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="ident" xml:lang="es">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="ident">${ident}</dc:identifier>
<dc:title>${esc(libro.titulo.trim() || 'Libro sin título')}</dc:title>
<dc:language>es</dc:language>
${libro.autor.trim() ? `<dc:creator>${esc(libro.autor)}</dc:creator>` : ''}
${libro.sello.trim() ? `<dc:publisher>${esc(libro.sello)}</dc:publisher>` : ''}
${libro.contraportada.trim() ? `<dc:description>${esc(libro.contraportada)}</dc:description>` : ''}
<meta property="dcterms:modified">${new Date(libro.modificado).toISOString().slice(0, 19)}Z</meta>
</metadata>
<manifest>${manifiesto.join('\n')}</manifest>
<spine>${lomo.join('\n')}</spine>
</package>`)
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/epub+zip' })
}
