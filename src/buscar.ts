export interface Hallado { raiz: number; rango: Range }
export interface Trozo { antes: string; texto: string; despues: string }

/** Sin tildes ni mayúsculas, y con el mismo largo, para que las posiciones coincidan con el texto original. */
export const plano = (s: string) => Array.from({ length: s.length }, (_, i) => { const c = s[i].normalize('NFD')[0].toLowerCase(); return c.length !== 1 ? s[i] : /\s/.test(c) ? ' ' : c }).join('')

const BLOQUE = 'p,h1,h2,h3,li,td,th,div,section'
/** Busca dentro de cada raíz aunque la frase cruce negritas o cursivas. Deja fuera lo que calce con `omitir`. */
export function buscar(raices: Element[], consulta: string, omitir = '', tope = 300): Hallado[] {
  const q = plano(consulta.trim()).replace(/ +/g, ' '), res: Hallado[] = []
  if (q.length < 2) return res
  for (const [raiz, el] of raices.entries()) {
    const nodos: { n: Text; desde: number }[] = []
    let todo = '', bloque: Element | null = null
    const w = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
      if (!n.data || (omitir && n.parentElement?.closest(omitir))) continue
      const b = n.parentElement!.closest(BLOQUE)
      if (bloque && b !== bloque) todo += '\n' // dos párrafos seguidos no forman una frase
      bloque = b
      nodos.push({ n, desde: todo.length })
      todo += plano(n.data)
    }
    const lugar = (i: number) => { let k = nodos.length - 1; while (nodos[k].desde > i) k--; return [nodos[k].n, i - nodos[k].desde] as const }
    for (let i = todo.indexOf(q); i >= 0; i = todo.indexOf(q, i + q.length)) {
      const rango = el.ownerDocument.createRange(), [a, x] = lugar(i), [b, y] = lugar(i + q.length - 1)
      rango.setStart(a, x); rango.setEnd(b, y + 1)
      res.push({ raiz, rango })
      if (res.length >= tope) return res
    }
  }
  return res
}

/** Las palabras que rodean lo encontrado, para reconocerlo en la lista. */
export function trozo({ rango }: Hallado): Trozo {
  const b = rango.startContainer.parentElement!.closest(BLOQUE) ?? rango.startContainer.parentElement!, d = b.ownerDocument
  const antes = d.createRange(), despues = d.createRange()
  antes.setStart(b, 0); antes.setEnd(rango.startContainer, rango.startOffset)
  despues.setStart(rango.endContainer, rango.endOffset); despues.setEnd(b, b.childNodes.length)
  const a = antes.toString(), z = despues.toString()
  return { antes: a.length > 40 ? '…' + a.slice(-40).replace(/^\S*\s/, '') : a, texto: rango.toString(), despues: z.length > 50 ? z.slice(0, 50).replace(/\s\S*$/, '') + '…' : z }
}

/** Marca lo encontrado sin tocar el texto. En navegadores antiguos no se marca, pero igual se llega al lugar. */
export function marcar(todos: Range[], actual?: Range) {
  if (typeof Highlight === 'undefined' || !CSS.highlights) return
  CSS.highlights.set('hallado', new Highlight(...todos))
  CSS.highlights.set('hallado-actual', new Highlight(...(actual ? [actual] : [])))
}
