import { marked } from 'marked'
import type { DatosAsiento } from './asiento'
import { usar } from './claude'
import { aDom } from './compilar'

/** La bóveda se lee desde Google Drive con el conector de cada persona. Nunca se escribe en ella. */
export interface NotaLista { id: string; titulo: string; modificada: string }
export interface Seccion { titulo: string; nivel: number; html: string }
export interface NotaBoveda extends NotaLista { estado: string; vigencia: string; articulos: string[]; fuentes: string[]; dudas: number; secciones: Seccion[]; html: string }
/** Lo que el libro recuerda de cada nota usada, para avisar si después cambia. */
export interface FuenteBoveda { titulo: string; modificada: string; usada: number; borrador: boolean; cambio?: 'cambio' | 'falta' }

const DRIVE = 'Google Drive', CARPETA = 'MATRIZ DE NOTAS'
// Mismo criterio que Atlas: lo personal no entra en los libros.
const PERSONAL = /estoic|stoic|marco aurelio|s[eé]neca|epicteto|^mis |^diario\b|diario personal|proyectos? personal|moc - personal|^📋 REPORTE/i
const ETIQUETA_PERSONAL = /^(personal|estoicismo|estoico|diario|vida-personal)$/i

const ERRORES: Record<string, string> = {
  needs_reauth: 'Google Drive necesita reconectarse: en Claude, abre Ajustes y luego Conectores.',
  server_not_connected: 'Conecta Google Drive en Claude: abre Ajustes y luego Conectores.',
  server_not_found: 'Conecta Google Drive en Claude: abre Ajustes y luego Conectores.',
  selection_required: 'Tienes más de un Google Drive conectado. Elige cuál usar en el aviso de Claude.',
  not_in_manifest: 'Editorial no tiene permiso para leer Google Drive. Actívalo en el menú de permisos del artefacto.',
  approval_required: 'Falta tu permiso para leer Google Drive. Inténtalo de nuevo y acepta el aviso.',
  blocked_by_policy: 'Google Drive no está disponible para esta app en tu cuenta.',
}
async function drive(tool: string, input: object): Promise<Record<string, unknown>> {
  const mcp = await usar('mcp')
  if (!mcp) throw new Error('La bóveda solo se puede abrir desde el artefacto en Claude, con Google Drive conectado.')
  const pedir = async () => { const r = await mcp.callTool(DRIVE, tool, input, { cache: false }); return (r.payload ?? r) as Record<string, unknown> }
  try { return await pedir() } catch (e) {
    let x = e as { code?: string; retryable?: boolean; retryAfterMs?: number }
    if (x.retryable) {
      await new Promise((ok) => setTimeout(ok, x.retryAfterMs ?? 1500))
      try { return await pedir() } catch (e2) { x = e2 as typeof x }
    }
    throw new Error(ERRORES[x.code ?? ''] ?? 'Google Drive no respondió. Inténtalo de nuevo en un momento.')
  }
}

interface Archivo { id: string; title: string; modifiedTime?: string; createdTime?: string }
const entre = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
let carpeta: Promise<string> | undefined
/** Existe una copia antigua de la carpeta con el mismo nombre: la vigente es la que se creó después. */
const idCarpeta = () => {
  carpeta ??= drive('search_files', { query: `title = ${entre(CARPETA)} and mimeType = 'application/vnd.google-apps.folder'`, excludeContentSnippets: true }).then((r) => {
    const f = ((r.files ?? []) as Archivo[]).sort((a, b) => (b.createdTime ?? '').localeCompare(a.createdTime ?? ''))[0]
    if (!f) throw new Error(`No encontré la carpeta «${CARPETA}» en tu Google Drive.`)
    return f.id
  })
  carpeta.catch(() => { carpeta = undefined })
  return carpeta
}

const aNotas = (r: Record<string, unknown>): NotaLista[] => ((r.files ?? []) as Archivo[])
  .filter((f) => /\.md$/i.test(f.title) && !PERSONAL.test(f.title))
  .map((f) => ({ id: f.id, titulo: f.title.replace(/\.md$/i, ''), modificada: f.modifiedTime ?? '' }))

export async function buscarNotas(texto: string, pagina?: string): Promise<{ notas: NotaLista[]; sigue?: string }> {
  const padre = `parentId = ${entre(await idCarpeta())}`
  const palabras = texto.trim().split(/\s+/).filter(Boolean).slice(0, 8)
  const query = [padre, ...palabras.map((p) => `(title contains ${entre(p)} or fullText contains ${entre(p)})`)].join(' and ')
  const r = await drive('search_files', { query, pageSize: 25, excludeContentSnippets: true, ...(palabras.length ? {} : { orderBy: 'modifiedTime desc' }), ...(pagina ? { pageToken: pagina } : {}) })
  return { notas: aNotas(r), sigue: (r.files as unknown[] | undefined)?.length ? (r.nextPageToken as string | undefined) : undefined }
}

export async function abrirNota(n: NotaLista): Promise<NotaBoveda> {
  const r = await drive('download_file_content', { fileId: n.id })
  if (typeof r.content !== 'string') throw new Error('No se pudo leer esa nota.')
  return interpretar(n, new TextDecoder().decode(Uint8Array.from(atob(r.content), (c) => c.charCodeAt(0))))
}

/** Compara las notas usadas con las de hoy. Al corregir una nota su archivo puede ser otro: se busca por título. */
export async function comprobar(fuentes: FuenteBoveda[]): Promise<FuenteBoveda[]> {
  const padre = `parentId = ${entre(await idCarpeta())}`
  const res: FuenteBoveda[] = []
  for (const { cambio: _, ...f } of fuentes) {
    const r = await drive('search_files', { query: `${padre} and title = ${entre(f.titulo + '.md')}`, excludeContentSnippets: true })
    const hoy = aNotas(r).filter((x) => x.titulo === f.titulo).map((x) => x.modificada).sort().at(-1)
    res.push(!hoy ? { ...f, cambio: 'falta' } : hoy > f.modificada ? { ...f, cambio: 'cambio' } : f)
  }
  return res
}

// ── Lectura de la nota ─────────────────────────────────────────────────────
const sinComillas = (s: string) => s.trim().replace(/^(["'])(.*)\1$/s, '$2').trim()
function lista(s: string): string[] {
  return (s.match(/"[^"]*"|'[^']*'|[^,]+/g) ?? []).map(sinComillas).filter(Boolean)
}
/** La ficha de las notas usa un YAML sencillo: textos, listas en línea y listas con guiones. */
export function separarFicha(md: string): { ficha: Record<string, string | string[]>; cuerpo: string } {
  const t = md.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), m = /^\s*---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(t)
  if (!m) return { ficha: {}, cuerpo: t }
  const ficha: Record<string, string | string[]> = {}
  let clave = ''
  for (const l of m[1].split('\n')) {
    const k = /^([\p{L}\w-]+):[ \t]*(.*)$/u.exec(l), i = /^\s*-\s+(.*)$/.exec(l)
    if (k) { clave = k[1].toLowerCase(); const v = k[2].trim(); ficha[clave] = /^\[(?!\[)[\s\S]*\]$/.test(v) ? lista(v.slice(1, -1)) : sinComillas(v) }
    else if (i && clave) ficha[clave] = [...(Array.isArray(ficha[clave]) ? ficha[clave] as string[] : []), sinComillas(i[1])]
  }
  return { ficha, cuerpo: t.slice(m[0].length) }
}

const INTERNAS = /^(tabla de contenidos?|[íi]ndice$|enlaces|relacionad[oa]s$|relaciones$|notas relacionadas|conexiones$|v[ée]ase tambi[ée]n|historial|registro de cambios|fuentes?$|referencias$|recursos$)/i
const conTexto = (e: Element) => !!e.textContent?.trim() || e.matches('[data-asiento]') || !!e.querySelector('[data-asiento]')
/** Asientos escritos en la nota como texto alineado: «Cuenta  $ 1.000» al debe y «a Cuenta  $ 1.000» al haber. */
export function leerAsientos(texto: string): DatosAsiento[] | null {
  const res: DatosAsiento[] = []
  for (const trozo of texto.split(/^[ \t]*-{5,}.*$/m)) {
    if (!trozo.trim()) continue
    const a: DatosAsiento = { fecha: '', filas: [], glosa: '' }
    let glosa = false
    for (const l of trozo.split('\n').filter((x) => x.trim())) {
      const g = /^\s*Glosa:\s*(.*)$/i.exec(l), m = /^\s*(a\s+)?(\S.*?)\s{2,}\$\s*([\d.]+)\s*$/.exec(l)
      if (g) { glosa = true; a.glosa = g[1].trim() }
      else if (glosa) a.glosa += ' ' + l.trim()
      else if (m) { const n = Number(m[3].replace(/\./g, '')); a.filas.push({ cuenta: m[2], debe: m[1] ? 0 : n, haber: m[1] ? n : 0 }) }
      else return null
    }
    if (a.filas.length < 2) return null
    res.push(a)
  }
  return res.length ? res : null
}
const lineal = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : [])

export function interpretar(n: NotaLista, md: string): NotaBoveda {
  const { ficha, cuerpo } = separarFicha(md)
  if ([...lineal(ficha.area), ...lineal(ficha.tags)].some((x) => ETIQUETA_PERSONAL.test(x))) throw new Error('Esa nota es personal y no se usa en los libros.')
  const texto = cuerpo
    .replace(/%%[\s\S]*?%%/g, '')
    .replace(/!\[\[[^\]\n]*\]\]/g, '')
    .replace(/\[\[([^\]|\n]+)(?:\\?\|([^\]\n]+))?\]\]/g, (_, a: string, b?: string) => (b ?? a.replace(/^.*\//, '').replace(/#/g, ', ')).trim())
    .replace(/\[([^\]\n]+)\]\(#[^)\n]*\)/g, '$1')
    .replace(/[ \t]\^[\w-]+$/gm, '')
  const raiz = aDom(marked.parse(texto, { async: false, gfm: true }))
  const doc = raiz.ownerDocument
  raiz.querySelectorAll('img').forEach((i) => i.remove())
  raiz.querySelectorAll('blockquote').forEach((b) => {
    const m = /^\s*\[!(\w+)\][+-]?[ \t]*([^\n]*)/.exec(b.textContent ?? '')
    if (!m) return
    if (/^(actualizad|corregid|revisad|verificad)/i.test(m[2])) return b.remove() // bitácora de la nota, no contenido
    const caja = doc.createElement('div'), p = b.querySelector('p')
    caja.dataset.recuadro = /example/i.test(m[1]) ? 'ejemplo' : 'importante'
    if (p) { p.innerHTML = p.innerHTML.replace(/^\s*\[!\w+\][+-]?[ \t]*/, ''); if (!p.textContent?.trim()) p.remove() }
    caja.append(...b.childNodes)
    if (caja.textContent?.trim()) b.replaceWith(caja); else b.remove()
  })
  raiz.querySelectorAll('hr').forEach((h) => h.remove())
  raiz.querySelectorAll('h1').forEach((h) => h.remove()) // el título de la nota ya se ve aparte
  raiz.querySelectorAll('h4,h5,h6').forEach((h) => { const p = doc.createElement('p'), b = doc.createElement('strong'); b.append(...h.childNodes); p.append(b); h.replaceWith(p) })
  raiz.querySelectorAll('pre').forEach((p) => {
    if (/language-(mermaid|dataview|dataviewjs|query|button)\b/.test(p.querySelector('code')?.className ?? '')) return p.remove() // no se pueden imprimir
    const t = (p.textContent ?? '').replace(/\s+$/, ''), asientos = leerAsientos(t)
    if (asientos) return p.replaceWith(...asientos.map((a) => { const e = doc.createElement('div'); e.dataset.asiento = JSON.stringify(a); return e }))
    const e = doc.createElement('p')
    t.split('\n').forEach((l, i) => e.append(...(i ? [doc.createElement('br')] : []), l))
    p.replaceWith(e)
  })
  raiz.querySelectorAll('code').forEach((c) => c.replaceWith(...c.childNodes))

  const secciones: Seccion[] = [], hijos = [...raiz.children]
  const nivel = (e: Element) => (e.tagName === 'H2' ? 2 : e.tagName === 'H3' ? 3 : 9)
  const unir = (es: Element[]) => es.map((e) => e.outerHTML).join('')
  const inicio = hijos.findIndex((e) => nivel(e) < 9), entrada = inicio < 0 ? hijos : hijos.slice(0, inicio)
  if (entrada.some(conTexto)) secciones.push({ titulo: '', nivel: 2, html: unir(entrada) })
  let saltar = 9
  hijos.forEach((e, i) => {
    const nv = nivel(e)
    if (nv === 9) return
    if (nv > saltar) return
    saltar = 9
    const titulo = e.textContent?.trim() ?? ''
    if (INTERNAS.test(titulo.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''))) { saltar = nv; return }
    const fin = hijos.findIndex((x, j) => j > i && nivel(x) <= nv), propio = hijos.slice(i + 1, fin < 0 ? undefined : fin)
    if (propio.some(conTexto)) secciones.push({ titulo, nivel: nv, html: unir([e, ...propio]) })
  })
  // La nota completa es la suma de las secciones mayores: así tampoco arrastra el índice ni los enlaces.
  let dentro = false
  const html = secciones.filter((s) => { if (s.nivel === 2) { dentro = !!s.titulo; return true } return !dentro }).map((s) => s.html).join('')
  return {
    ...n, estado: lineal(ficha.estado).join(', '), vigencia: lineal(ficha.vigencia).join(' '), articulos: lineal(ficha.articulos), fuentes: lineal(ficha.fuentes),
    dudas: dudasEn(html), secciones, html,
  }
}
export const dudasEn = (t: string) => (t.match(/⚠|\[VERIFICAR[^\]]*\]/g) ?? []).length

// ── Cita ───────────────────────────────────────────────────────────────────
const SIGLAS: Record<string, string> = {
  LIR: 'Ley sobre Impuesto a la Renta', CDT: 'Código del Trabajo', CdT: 'Código del Trabajo', CT: 'Código Tributario', DL825: 'Ley sobre Impuesto a las Ventas y Servicios (DL 825)', DL830: 'Código Tributario',
}
/** Separa «DL 825 27 bis» en ley y artículo. */
const partir = (a: string): [string, string] | null => {
  const m = /^(LIR|CdT|CDT|CT|(?:DFL|DL|DS|DTO|Ley|L) ?\d[\d.]*[A-Z]*|[A-Z]{2,6})(?:,?\s+(?:[Aa]rts?\.?\s*)?)(\d.*)$/.exec(a.trim())
  return m && [m[1], m[2]]
}
/** «LIR 17», «DFL 2 24 bis» → «Ley sobre Impuesto a la Renta, art. 17», «DFL 2, art. 24 bis». Lo que no se reconoce se deja igual. */
export function citar(articulos: string[]): string {
  const grupos = new Map<string, string[]>()
  for (const a of articulos) {
    const m = partir(a)
    const ley = m ? SIGLAS[m[0].replace(' ', '')] ?? m[0].replace(/^(?:Ley|L) ?([\d.]+)$/, (_, n) => `Ley ${Number(n.replace(/\./g, '')).toLocaleString('es-CL')}`).replace(/^(DFL|DL|DS)(?=\d)/, '$1 ') : a.trim()
    grupos.set(ley, [...(grupos.get(ley) ?? []), ...(m ? [m[1]] : [])])
  }
  return [...grupos].map(([ley, n]) => {
    if (!n.length) return ley
    const u = [...new Set(n)]
    return `${ley}, ${u.length > 1 ? `arts. ${u.slice(0, -1).join(', ')} y ${u.at(-1)}` : `art. ${u[0]}`}`
  }).join('; ')
}
// Para no atribuir un artículo a otra ley, se mira qué ley nombra el texto junto al número.
const LEYES: [string, RegExp][] = [
  ['DL825', /D\.?\s?L\.?\s*(?:N\s?[°º]\s*)?825|LIVS|ley (?:de|del|sobre) (?:el )?(?:IVA|impuesto a las ventas)/i],
  ['CT', /D\.?\s?L\.?\s*(?:N\s?[°º]\s*)?830|C[óo]digo Tributario|\bCT\b/],
  ['LIR', /D\.?\s?L\.?\s*(?:N\s?[°º]\s*)?824|\bLIR\b|ley (?:de|sobre) (?:el )?impuesto a la renta/i],
  ['CDT', /C[óo]digo del Trabajo|\bCdT\b/],
  ['', /\b(D\.?\s?F\.?\s?L|D\.?\s?L|D\.?\s?S|Ley|L)\b\.?\s*(?:N\s?[°º]\s*)?(\d[\d.]*)/],
]
function leyEn(t: string): { ley: string; en: number } | null {
  let mejor: { ley: string; en: number } | null = null
  for (const [ley, re] of LEYES) {
    const m = re.exec(t)
    if (m && (!mejor || m.index < mejor.en)) mejor = { ley: ley || m[1].replace(/[.\s]/g, '').toUpperCase().replace(/^LEY$/, 'L') + m[2].replace(/\./g, ''), en: m.index }
  }
  return mejor
}
const SUFIJO = '(?:\\s+(?:bis|ter|qu[áa]ter|quinquies|sexies)\\b)?(?:\\s+(?!N\\s?[°º])[A-ZÑ](?![\\wáéíóúñÁÉÍÓÚÑ]))?', NUM = `\\d{1,4}${SUFIJO}`
const CITAS = new RegExp(`\\b[Aa]rt(?:[íi]culos?|s?\\.)\\s*(${NUM}(?:[°º])?(?:\\s*(?:,|y|e|a|al|o)\\s+${NUM}(?:[°º])?)*)((?:(?!\\b[Aa]rt(?:[íi]culos?|s?\\.))(?:[^\\n;)]|(?<=\\s[a-zñ])\\))){0,70})`, 'g')
const clave = (n: string) => n.toLowerCase().replace(/[°º]/g, '').replace('quater', 'quáter').replace(/\s+/g, ' ').trim()

/** Texto con un salto por bloque; las tablas con columna «Art.» dan cada número como cita. */
function textoPlano(raiz: Element): string {
  const lineas: string[] = []
  raiz.querySelectorAll('h2,h3,p,li').forEach((e) => {
    if (e.closest('table')) return
    const c = e.cloneNode(true) as Element
    c.querySelectorAll('p,ul,ol').forEach((x) => x.remove())
    lineas.push(c.textContent ?? '')
  })
  raiz.querySelectorAll('[data-asiento]').forEach((e) => lineas.push(String(JSON.parse(e.getAttribute('data-asiento')!).glosa)))
  raiz.querySelectorAll('table').forEach((t) => {
    const col = [...(t.querySelector('tr')?.children ?? [])].findIndex((c) => /^(arts?\.?|art[íi]culos?)$/i.test(c.textContent?.trim() ?? ''))
    t.querySelectorAll('tr').forEach((f) => [...f.children].forEach((c, i) => lineas.push((i === col && /^\d/.test(c.textContent?.trim() ?? '') ? 'art. ' : '') + (c.textContent?.trim() ?? ''))))
  })
  return lineas.join('\n')
}

/** Los artículos que el texto nombra. Vacío si no nombra ninguno: no se le atribuye lo que no dice. */
export function articulosDe(html: string, articulos: string[]): string[] {
  const texto = textoPlano(aDom(html))
  const propios = articulos.flatMap((a) => {
    const m = partir(a), num = m && new RegExp('^' + NUM).exec(m[1])
    return m && num ? [{ a, sigla: m[0], ley: leyEn(m[0])?.ley ?? m[0], num: clave(num[0]) }] : []
  })
  const hallados = new Set<string>(), otros = new Set<string>()
  for (const p of propios) { // forma corta: «LIR 17»
    if (new RegExp(`(^|[^\\wáéíóúñ])${(p.sigla + ' ' + p.num).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?!\\s+(?:bis|ter|qu[áa]ter|quinquies|sexies)\\b)(?![\\d.]*\\d)`, 'i').test(texto)) hallados.add(p.a)
  }
  for (const m of texto.matchAll(CITAS)) {
    const nums = [...m[1].matchAll(new RegExp(NUM, 'g'))].map((x) => clave(x[0]))
    const rangos = [...m[1].matchAll(/(\d+)[°º]?\s*al?\s+(\d+)/g)].map((x) => [Number(x[1]), Number(x[2])])
    const cola = m[2].split(/\.\s+(?=[A-ZÁÉÍÓÚ])/)[0]
    if (/^\s*transitori/i.test(cola)) continue
    const l = leyEn(cola), dicha = l?.ley, ajena = !dicha && /^[^,]{0,40}\bde (?:la|dicha|esa) ley\b/i.test(cola)
    const calzan = propios.filter((p) => nums.includes(p.num) || rangos.some(([a, b]) => /^\d+$/.test(p.num) && Number(p.num) > a && Number(p.num) < b))
    for (const p of calzan) {
      if (dicha ? p.ley === dicha : !(ajena && /^(DS|DTO)/.test(p.ley)) && calzan.filter((x) => x.num === p.num).length === 1) hallados.add(p.a)
    }
    // Si el texto dice la ley junto al número, vale aunque la nota no lo tenga en su lista.
    if (l && /^[\s,()]*(?:(?:letras?|N\s?[°º]|inciso)\s*[\p{L}\d]{1,8}\)?[\s,]*)*(?:de(?:l| la)?\s+)?(?:\()?$/u.test(cola.slice(0, l.en))) {
      for (const n of nums) if (!propios.some((p) => p.ley === l.ley && p.num === n)) otros.add(`${l.ley} ${n.replace(/ [a-zñ]$/, (x) => x.toUpperCase())}`)
    }
  }
  return [...articulos.filter((a) => hallados.has(a)), ...otros]
}
export const textoCita = (n: NotaBoveda, html: string) => citar(articulosDe(html, n.articulos))

/** Prepara el texto para el libro: si se conoce su artículo, queda como nota al pie al final. */
export function conCita(html: string, cita: string): string {
  const d = aDom(html)
  if (!cita) return d.innerHTML
  const ps = [...d.querySelectorAll('p,li')].filter((p) => !p.closest('table') && !p.querySelector('p,ul,ol'))
  let p = ps.at(-1)
  if (!p) { p = d.ownerDocument.createElement('p'); p.textContent = 'Fuente legal'; d.append(p) }
  const s = d.ownerDocument.createElement('span')
  s.dataset.nota = cita.replace(/\.?$/, '.')
  p.append(s)
  return d.innerHTML
}
export function baseLegal(n: NotaBoveda): string {
  const d = aDom(''), caja = d.ownerDocument.createElement('div')
  caja.dataset.recuadro = 'base-legal'
  for (const c of citar(n.articulos).split('; ')) { const p = d.ownerDocument.createElement('p'); p.textContent = c + '.'; caja.append(p) }
  d.append(caja)
  return d.innerHTML
}
