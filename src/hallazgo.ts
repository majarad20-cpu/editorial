import { leerAsiento, tablaAsiento } from './asiento'
import { aDom, RECUADROS, type TipoRecuadro } from './compilar'
import { archivoNuevo } from './drive'
import type { Libro } from './tipos'

/**
 * Lo que vuelve a la bóveda: un texto del libro o una idea suelta, como nota en borrador.
 * Queda en una carpeta de paso de Google Drive; en Enfoque la persona la ve en su Bandeja y decide si entra.
 * La misma ficha la escribe Cuadernos y la lee Enfoque.
 */
export const CARPETA_NOTAS = 'Notas para Enfoque - por revisar'

/** El texto con formato del libro, en Markdown. Las notas al pie quedan al final. */
export function aMarkdown(html: string): string {
  const pies: string[] = []
  const linea = (n: Node): string => [...n.childNodes].map((h): string => {
    if (h.nodeType === 3) return (h.textContent ?? '').replace(/\s+/g, ' ').replace(/([\\*_`[\]])/g, '\\$1')
    if (!(h instanceof Element)) return ''
    if (h.hasAttribute('data-nota')) return h.getAttribute('data-nota')!.trim() ? `[^${pies.push(h.getAttribute('data-nota')!.replace(/\s+/g, ' ').trim())}]` : ''
    const marca = /^(STRONG|B)$/.test(h.tagName) ? '**' : /^(EM|I)$/.test(h.tagName) ? '*' : /^(S|DEL)$/.test(h.tagName) ? '~~' : ''
    if (h.tagName === 'BR') return ' '
    if (h.tagName === 'IMG') return ''
    const t = linea(h)
    if (h.tagName === 'A' && /^https?:/.test(h.getAttribute('href') ?? '')) return `[${t}](${h.getAttribute('href')!.replace(/[()\s]/g, encodeURIComponent)})`
    // Las marcas van pegadas al texto: «** hola**» no es negrita.
    return marca && t.trim() ? t.replace(/^(\s*)([\s\S]*?)(\s*)$/, `$1${marca}$2${marca}$3`) : t
  }).join('')
  const sangrar = (t: string, con: string) => t.split('\n').map((l) => (con + l).trimEnd()).join('\n')
  const bloques = (n: Element): string => {
    const res: string[] = []
    let suelto = n.ownerDocument.createElement('p')
    const cerrar = () => { const t = linea(suelto).trim(); if (t) res.push(t); suelto = n.ownerDocument.createElement('p') }
    for (const h of [...n.childNodes]) {
      if (!(h instanceof Element) || !/^(P|H\d|UL|OL|BLOCKQUOTE|TABLE|DIV|HR|FIGURE|SECTION)$/.test(h.tagName)) { suelto.append(h.cloneNode(true)); continue }
      cerrar()
      if (h.hasAttribute('data-asiento')) res.push(tabla(tablaAsiento(leerAsiento(h.getAttribute('data-asiento')), h.ownerDocument)))
      else if (h.hasAttribute('data-recuadro')) res.push(sangrar(`[!note] ${RECUADROS[h.getAttribute('data-recuadro') as TipoRecuadro] ?? 'Nota'}\n${bloques(h)}`, '> '))
      else if (/^H\d$/.test(h.tagName)) res.push(`${'#'.repeat(Math.max(2, +h.tagName[1]))} ${linea(h).trim()}`)
      else if (/^[UO]L$/.test(h.tagName)) res.push([...h.children].map((li, i) => { const m = h.tagName === 'OL' ? `${i + 1}. ` : '- '; return m + sangrar(bloques(li).replace(/\n\n/g, '\n'), ' '.repeat(m.length)).trimStart() }).join('\n'))
      else if (h.tagName === 'BLOCKQUOTE') res.push(sangrar(bloques(h), '> '))
      else if (h.tagName === 'TABLE') res.push(tabla(h))
      else if (h.tagName === 'HR') res.push('---')
      else if (h.tagName === 'P') { const t = linea(h).trim(); if (t) res.push(t) }
      else { const t = bloques(h); if (t) res.push(t) }
    }
    cerrar()
    return res.join('\n\n')
  }
  const tabla = (t: Element) => {
    const filas = [...t.querySelectorAll('tr')].map((r) => [...r.children].map((c) => linea(c).trim().replace(/\|/g, '\\|')))
    const ancho = Math.max(1, ...filas.map((f) => f.length)), fila = (f: string[]) => `| ${Array.from({ length: ancho }, (_, i) => f[i] ?? '').join(' | ')} |`
    return [fila(filas[0] ?? []), `|${' --- |'.repeat(ancho)}`, ...filas.slice(1).map(fila)].join('\n')
  }
  const cuerpo = bloques(aDom(html))
  return pies.length ? `${cuerpo}\n\n${pies.map((p, i) => `[^${i + 1}]: ${p}`).join('\n')}` : cuerpo
}

export interface Hallazgo { titulo: string; idea: string; html: string }
const entreComillas = (s: string) => `"${s.replace(/\s+/g, ' ').replace(/\\/g, '/').replace(/"/g, "'").trim()}"`

export function comoNota(h: Hallazgo, libro: Pick<Libro, 'titulo' | 'autor'>, capitulo: string, hoy = new Date()): string {
  const donde = `libro «${libro.titulo.trim() || 'Sin título'}»${capitulo.trim() ? `, capítulo «${capitulo.trim()}»` : ''}`
  const texto = h.html ? aMarkdown(h.html) : ''
  const dia = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  const cita = texto && h.idea.trim() ? `## Texto del libro\n\n${texto}` : texto
  return [
    '---', `origen: ${entreComillas(`Editorial, ${donde}`)}`, 'fuentes:', `  - ${entreComillas(`${libro.autor.trim() ? `${libro.autor.trim()}, ` : ''}${donde}`)}`, 'estado: borrador', `creada: ${dia}`, '---',
    `# ${h.titulo.replace(/\s+/g, ' ').trim()}`, '', [h.idea.trim(), cita].filter(Boolean).join('\n\n'), '',
  ].join('\n')
}

export async function enviarHallazgo(h: Hallazgo, libro: Libro, capitulo: string) {
  await archivoNuevo(CARPETA_NOTAS, `${h.titulo.replace(/\s+/g, ' ').trim().slice(0, 120)} · Editorial.md`, 'text/markdown', comoNota(h, libro, capitulo))
}
