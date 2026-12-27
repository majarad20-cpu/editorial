import { nuevoId, type Capitulo } from './tipos'

/** Divide el manuscrito en capítulos: cada «Título 1» de Word abre uno nuevo. */
export function dividirEnCapitulos(html: string): Capitulo[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const caps: Capitulo[] = []
  let actual: Capitulo | null = null
  for (const nodo of [...doc.body.children]) {
    if (nodo.tagName === 'H1') {
      actual = { id: nuevoId(), zona: 'cuerpo', titulo: nodo.textContent?.trim() ?? '', html: '' }
      caps.push(actual)
    } else {
      if (!actual) caps.push((actual = { id: nuevoId(), zona: 'cuerpo', titulo: '', html: '' }))
      actual.html += nodo.outerHTML
    }
  }
  return caps.filter((c) => c.titulo || c.html.replace(/<[^>]+>/g, '').trim() || /<img/.test(c.html))
}

/** Pasa las notas al pie de Word (que mammoth deja en una lista final) a notas de la app. */
export function convertirNotas(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const listas = new Set<Element>()
  doc.querySelectorAll('a[id*="footnote-ref-"],a[id*="endnote-ref-"]').forEach((a) => {
    const li = doc.getElementById(a.id.replace('note-ref-', 'note-'))
    if (!li) return
    listas.add(li.parentElement!)
    li.querySelectorAll('a[href*="note-ref-"]').forEach((x) => x.remove())
    const n = doc.createElement('span')
    n.dataset.nota = li.textContent?.trim() ?? ''
    ;(a.closest('sup') ?? a).replaceWith(n)
  })
  listas.forEach((l) => l.remove())
  return doc.body.innerHTML
}

export async function importarWord(archivo: File): Promise<Capitulo[]> {
  const { default: mammoth } = await import('mammoth')
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await archivo.arrayBuffer() }, { styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Título'] => h1:fresh"] })
  const caps = dividirEnCapitulos(convertirNotas(value))
  if (!caps.length) throw new Error('El documento no tiene texto.')
  return caps
}
