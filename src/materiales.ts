import { aDom } from './compilar'
import { archivoTexto, carpeta, drive, entre, type Archivo } from './drive'
import { nuevoId, type Capitulo, type Zona } from './tipos'

/** Lo que Cuadernos envía queda como un archivo HTML por material en esta carpeta de Drive. */
export const CARPETA = 'Cuadernos - materiales para Editorial'

export interface MaterialLista { id: string; archivo: string; titulo: string; tipo: string; modificada: string }
export interface Parte { titulo: string; zona: Zona; html: string; revisado: boolean }
export interface Material extends MaterialLista { subtitulo: string; cuaderno: string; revisado: boolean; faltan: number; partes: Parte[] }
/** Lo que el libro recuerda de cada material usado. */
export interface MaterialUsado { archivo: string; titulo: string; modificada: string; usado: number; revisado: boolean; cambio?: 'cambio' | 'falta' }

const aLista = (r: Record<string, unknown>): MaterialLista[] => ((r.files ?? []) as Archivo[]).filter((f) => /\.html$/i.test(f.title)).map((f) => {
  const archivo = f.title.replace(/\.html$/i, ''), i = archivo.lastIndexOf(' · ')
  return { id: f.id, archivo, titulo: i > 0 ? archivo.slice(0, i) : archivo, tipo: i > 0 ? archivo.slice(i + 3) : '', modificada: f.modifiedTime ?? '' }
})

export async function listarMateriales(pagina?: string): Promise<{ lista: MaterialLista[]; sigue?: string }> {
  const id = await carpeta(CARPETA)
  if (!id) return { lista: [] }
  const r = await drive('search_files', { query: `parentId = ${entre(id)}`, pageSize: 50, orderBy: 'modifiedTime desc', excludeContentSnippets: true, ...(pagina ? { pageToken: pagina } : {}) })
  return { lista: aLista(r), sigue: (r.files as unknown[] | undefined)?.length ? (r.nextPageToken as string | undefined) : undefined }
}
export const abrirMaterial = async (m: MaterialLista): Promise<Material> => leerMaterial(m, await archivoTexto(m.id))

/** Separa el archivo en capítulos y lo limpia: solo pasa lo que el editor conoce. */
export function leerMaterial(m: MaterialLista, archivo: string): Material {
  const doc = new DOMParser().parseFromString(archivo, 'text/html')
  let f: Record<string, unknown> | undefined
  try { f = JSON.parse(doc.querySelector('meta[name="cuadernos-editorial"]')?.getAttribute('content') ?? '') } catch { /* no es de Cuadernos */ }
  if (!f || typeof f !== 'object') throw new Error('Ese archivo no lo envió Cuadernos, o está incompleto. Envíalo otra vez desde Cuadernos.')
  const texto = (k: string) => (typeof f![k] === 'string' ? f![k] as string : '')
  const partes: Parte[] = [], trozos: Parte[] = []
  for (const e of doc.body.children) {
    if (e.tagName === 'H1') trozos.push({ titulo: e.textContent?.trim() ?? '', zona: e.getAttribute('data-zona') === 'final' ? 'final' : 'cuerpo', revisado: (e.getAttribute('data-revisado') ?? 'ok') === 'ok', html: '' })
    else if (trozos.length) trozos.at(-1)!.html += e.outerHTML
  }
  for (const t of trozos) {
    const d = aDom(t.html)
    d.querySelectorAll('img').forEach((i) => { if (!/^data:image\/(png|jpeg|gif|webp);base64,/.test(i.getAttribute('src') ?? '')) i.remove() })
    if (d.textContent?.trim() || d.querySelector('img')) partes.push({ ...t, html: d.innerHTML })
  }
  if (!partes.length) throw new Error('Ese material no tiene contenido. Envíalo otra vez desde Cuadernos.')
  return { ...m, titulo: texto('titulo') || m.titulo, tipo: texto('tipo') || m.tipo, subtitulo: texto('subtitulo'), cuaderno: texto('cuaderno'), revisado: f.revisado === true, faltan: Number(f.faltan) || 0, partes }
}

export const aCapitulo = (p: Parte): Capitulo => ({ id: nuevoId(), zona: p.zona, titulo: p.titulo, html: p.html })
/** Dentro de un capítulo ya empezado, el título pasa a subtítulo y sus secciones bajan un nivel. */
export function comoSeccion(p: Parte): string {
  const d = aDom(p.html), doc = d.ownerDocument, h = doc.createElement('h2')
  d.querySelectorAll('h2,h3').forEach((x) => { const n = doc.createElement('h3'); n.append(...x.childNodes); x.replaceWith(n) })
  h.textContent = p.titulo
  d.prepend(h)
  return d.innerHTML
}
/** Suma el material a la lista del libro. Si ya se había usado una parte sin revisar, sigue sin revisar. */
export function anotar(usados: MaterialUsado[] = [], m: Material, partes: Parte[]): MaterialUsado[] {
  const antes = usados.find((u) => u.archivo === m.archivo)
  return [...usados.filter((u) => u !== antes), { archivo: m.archivo, titulo: m.titulo, modificada: m.modificada, usado: Date.now(), revisado: partes.every((p) => p.revisado) && (antes?.revisado ?? true) }]
}
/** Al reenviar un material su archivo es otro: se compara por el nombre. */
export async function comprobarMateriales(usados: MaterialUsado[]): Promise<MaterialUsado[]> {
  const hoy = new Map<string, string>()
  let pagina: string | undefined
  do {
    const r = await listarMateriales(pagina)
    for (const m of r.lista) if (m.modificada > (hoy.get(m.archivo) ?? '')) hoy.set(m.archivo, m.modificada)
    pagina = r.sigue
  } while (pagina)
  return usados.map(({ cambio: _, ...u }) => { const f = hoy.get(u.archivo); return !f ? { ...u, cambio: 'falta' } : f > u.modificada ? { ...u, cambio: 'cambio' } : u })
}
